const https = require("https");
const dns = require("dns");
const Movie = require("../models/Movie");
const { getCache, setCache, invalidateCache } = require("../utils/cache");

const normalizeTitle = (str) =>
  String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const getReleaseYear = (dateStr) => {
  const match = String(dateStr || "").match(/^(\d{4})/);
  return match ? match[1] : "";
};

const extractYouTubeId = (url) => {
  const raw = String(url || "").trim();
  if (!raw) return "";
  if (raw.includes("v=")) return raw.split("v=")[1]?.split("&")[0] || "";
  if (raw.includes("youtu.be/")) return raw.split("youtu.be/")[1]?.split("?")[0] || "";
  if (raw.includes("embed/")) return raw.split("embed/")[1]?.split("?")[0] || "";
  return "";
};

const isTmdbMovieMatch = (tmdbMovie, targetTitle, targetYear) => {
  if (!tmdbMovie) return false;
  const cleanTarget = normalizeTitle(targetTitle);
  const tmdbTitles = [
    normalizeTitle(tmdbMovie.title),
    normalizeTitle(tmdbMovie.original_title)
  ].filter(Boolean);

  if (!cleanTarget || !tmdbTitles.includes(cleanTarget)) {
    return false;
  }

  if (targetYear) {
    const tmdbYear = getReleaseYear(tmdbMovie.release_date);
    if (!tmdbYear) return false;
    if (Math.abs(Number(tmdbYear) - Number(targetYear)) > 1) {
      return false;
    }
  }

  return true;
};

const getVerifiedYouTubeTrailers = (videos = []) => {
  const trailers = videos.filter(
    (v) => v && v.site === "YouTube" && v.type === "Trailer" && v.key
  );
  // Prefer official trailers first, then remaining trailers
  return [
    ...trailers.filter((v) => v.official === true),
    ...trailers.filter((v) => v.official !== true)
  ];
};

const pickOfficialTrailerKey = (videos = []) => {
  const trailers = getVerifiedYouTubeTrailers(videos);
  return trailers[0]?.key || "";
};

const getTmdbToken = () => {
  const raw = String(process.env.TMDB_TOKEN || "").trim();
  if (!raw) return "";
  return raw.replace(/^Bearer\s+/i, "").trim();
};

const TRAILER_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h for verified trailers
const UNAVAILABLE_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6h when confirmed unavailable
const MEMORY_CACHE_TTL_MS = 30 * 60 * 1000; // 30m in-memory fast cache

const trailerMemoryCache = new Map();
const inflightTrailerRequests = new Map();

const getCachedTrailerEntry = (cacheKey) => {
  const entry = trailerMemoryCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    trailerMemoryCache.delete(cacheKey);
    return null;
  }
  return entry.value;
};

const setCachedTrailerEntry = (cacheKey, value) => {
  if (trailerMemoryCache.size > 500) {
    const oldestKey = trailerMemoryCache.keys().next().value;
    if (oldestKey) trailerMemoryCache.delete(oldestKey);
  }
  trailerMemoryCache.set(cacheKey, {
    value,
    expiresAt: Date.now() + MEMORY_CACHE_TTL_MS
  });
};

const TMDB_PRIMARY_HOST = "api.tmdb.org";
const TMDB_FALLBACK_HOST = "api.themoviedb.org";
const DNS_CACHE_TTL_MS = 5 * 60 * 1000;
const tmdbDnsCache = new Map();

const publicDnsResolver = new dns.Resolver();
try {
  publicDnsResolver.setServers(["1.1.1.1", "8.8.8.8"]);
} catch {
  // Ignore if resolver configuration is restricted
}

const resolveHealthyTmdbIps = async (hostname, preferPublicDns = false) => {
  const cached = tmdbDnsCache.get(hostname);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.ips;
  }

  const queryOsDns = () =>
    new Promise((resolve) => {
      dns.lookup(hostname, { family: 4, all: true }, (err, addrs) => {
        if (err || !Array.isArray(addrs)) resolve([]);
        else resolve(addrs.map((a) => a.address).filter(Boolean));
      });
    });

  const queryPublicDns = () =>
    new Promise((resolve) => {
      const timer = setTimeout(() => resolve([]), 2500);
      publicDnsResolver.resolve4(hostname, (err, addresses) => {
        clearTimeout(timer);
        if (err || !Array.isArray(addresses) || addresses.length === 0) {
          resolve([]);
        } else {
          resolve(addresses);
        }
      });
    });

  // Skip known ISP sinkhole IPs (e.g., 49.44.79.236)
  const filterSinkholes = (ips) => ips.filter((ip) => ip !== "49.44.79.236");

  let ips = [];
  if (!preferPublicDns) {
    ips = filterSinkholes(await queryOsDns());
  }
  if (ips.length === 0) {
    ips = filterSinkholes(await queryPublicDns());
  }
  if (ips.length === 0 && preferPublicDns) {
    ips = filterSinkholes(await queryOsDns());
  }

  if (ips.length > 0) {
    tmdbDnsCache.set(hostname, { ips, expiresAt: Date.now() + DNS_CACHE_TTL_MS });
  }
  return ips;
};

const normalizeTmdbPath = (urlOrPath) => {
  const raw = String(urlOrPath || "").trim();
  if (!raw) return "/3/";
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    const parsed = new URL(raw);
    return `${parsed.pathname}${parsed.search}`;
  }
  return raw.startsWith("/3/") ? raw : `/3${raw.startsWith("/") ? raw : `/${raw}`}`;
};

const singleTmdbHttpCall = ({ connectHost, tlsHost, apiPath, token, timeoutMs }) =>
  new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadlineTimer);
      fn(val);
    };

    const req = https.request(
      {
        hostname: connectHost,
        port: 443,
        path: apiPath,
        method: "GET",
        family: 4,
        agent: false,
        servername: tlsHost,
        timeout: timeoutMs,
        headers: {
          Host: tlsHost,
          Authorization: `Bearer ${token}`,
          accept: "application/json",
          "User-Agent": "CinemaTix/1.0",
          Connection: "close"
        }
      },
      (resp) => {
        let data = "";
        resp.on("data", (chunk) => (data += chunk));
        resp.on("end", () => {
          let parsed = {};
          try {
            parsed = JSON.parse(data || "{}");
          } catch {
            parsed = {};
          }
          finish(resolve, {
            ok: resp.statusCode >= 200 && resp.statusCode < 300,
            status: resp.statusCode,
            data: parsed
          });
        });
      }
    );

    const deadlineTimer = setTimeout(() => {
      const timeoutErr = new Error(`TMDB request timed out after ${timeoutMs}ms`);
      timeoutErr.code = "ETIMEDOUT";
      req.destroy(timeoutErr);
    }, timeoutMs);

    req.on("timeout", () => {
      const timeoutErr = new Error("TMDB socket timeout");
      timeoutErr.code = "ETIMEDOUT";
      req.destroy(timeoutErr);
    });

    req.on("error", (err) => finish(reject, err));
    req.end();
  });

// Helper: Reliable IPv4 HTTPS GET with endpoint failover, public DNS recovery, and retry
const tmdbGet = async (urlOrPath, options = {}) => {
  const retriesPerHost = typeof options === "number" ? Math.min(options, 2) : (options.retries ?? 2);
  const timeoutMs = typeof options === "number" ? 5000 : (options.timeoutMs ?? 5000);
  const token = getTmdbToken();

  if (!token) {
    const err = new Error("TMDB API Bearer token is missing");
    err.code = "TMDB_TOKEN_MISSING";
    err.isAuthError = true;
    throw err;
  }

  const apiPath = normalizeTmdbPath(urlOrPath);
  const tryEndpoints = async (endpoints) => {
    let lastErr = null;
    for (const endpoint of endpoints) {
      for (let attempt = 1; attempt <= retriesPerHost; attempt++) {
        try {
          const res = await singleTmdbHttpCall({
            connectHost: endpoint.connectHost,
            tlsHost: endpoint.tlsHost,
            apiPath,
            token,
            timeoutMs
          });

          if (res.status === 401 || res.status === 403) {
            const authErr = new Error("TMDB authentication failed (invalid or expired Bearer token)");
            authErr.status = res.status;
            authErr.isAuthError = true;
            throw authErr;
          }

          if (res.status === 429 || res.status >= 500) {
            const apiErr = new Error(`TMDB service returned status ${res.status}`);
            apiErr.status = res.status;
            lastErr = apiErr;
            if (attempt < retriesPerHost) {
              await new Promise((r) => setTimeout(r, 200 * attempt));
              continue;
            }
            break;
          }

          return { ok: true, res };
        } catch (err) {
          lastErr = err;
          if (err.isAuthError) throw err;
          if (attempt < retriesPerHost) {
            await new Promise((r) => setTimeout(r, 200 * attempt));
          }
        }
      }
    }
    return { ok: false, err: lastErr };
  };

  // 1. Primary: api.tmdb.org (fast OS DNS + multiple CloudFront IPv4s)
  const primaryIps = await resolveHealthyTmdbIps(TMDB_PRIMARY_HOST, false);
  const primaryEndpoints = primaryIps.length > 0
    ? primaryIps.slice(0, 2).map((ip) => ({ connectHost: ip, tlsHost: TMDB_PRIMARY_HOST }))
    : [{ connectHost: TMDB_PRIMARY_HOST, tlsHost: TMDB_PRIMARY_HOST }];

  const primaryAttempt = await tryEndpoints(primaryEndpoints);
  if (primaryAttempt.ok) return primaryAttempt.res;

  // 2. Lazy Failover: api.themoviedb.org via public DNS (bypasses ISP DNS sinkholes)
  const fallbackIps = await resolveHealthyTmdbIps(TMDB_FALLBACK_HOST, true);
  if (fallbackIps.length > 0) {
    const fallbackEndpoints = fallbackIps
      .slice(0, 2)
      .map((ip) => ({ connectHost: ip, tlsHost: TMDB_FALLBACK_HOST }));
    const fallbackAttempt = await tryEndpoints(fallbackEndpoints);
    if (fallbackAttempt.ok) return fallbackAttempt.res;
    throw fallbackAttempt.err || primaryAttempt.err || new Error("TMDB request failed");
  }

  throw primaryAttempt.err || new Error("TMDB request failed");
};

// Map TMDB genre IDs to human-readable names
const TMDB_GENRE_MAP = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western"
};

// ==========================================
// GET ALL MOVIES (PUBLIC)
// Supports ?search=, ?genre=, ?status=
// ==========================================
const getMovies = async (req, res) => {
  try {
    const { search, genre, status, language, minRating } = req.query;
    const cacheKey = `movies:list:${JSON.stringify({ search: search || "", genre: genre || "", status: status || "", language: language || "", minRating: minRating || "" })}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const filter = {};

    if (search && search.trim()) {
      filter.title = new RegExp(search.trim(), "i");
    }

    if (genre && genre.trim() && genre.toLowerCase() !== "all") {
      filter.genres = new RegExp(genre.trim(), "i");
    }

    if (status && ["now_showing", "upcoming"].includes(status)) {
      filter.status = status;
    }

    if (language && language.trim() && language.toLowerCase() !== "all") {
      filter.language = new RegExp(language.trim(), "i");
    }

    if (minRating) {
      const min = Number(minRating);
      if (!isNaN(min) && min > 0) {
        filter.rating = { $gte: min };
      }
    }

    const movies = await Movie.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    // Reuse loaded list when unfiltered to avoid a second MongoDB roundtrip
    const allMovies =
      Object.keys(filter).length === 0
        ? movies
        : await Movie.find({}, "genres language").lean();

    const genresSet = new Set();
    const languagesSet = new Set(["English", "Hindi"]);
    allMovies.forEach((m) => {
      (m.genres || []).forEach((g) => genresSet.add(g));
      if (m.language) languagesSet.add(m.language);
    });

    const payload = {
      count: movies.length,
      genres: Array.from(genresSet),
      languages: Array.from(languagesSet),
      movies
    };
    setCache(cacheKey, payload, 60 * 1000);
    res.status(200).json(payload);
  } catch (error) {
    console.error("Get movies error:", error.message);
    res.status(500).json({
      message: "Failed to fetch movies",
      error: error.message
    });
  }
};

// ==========================================
// GET SINGLE MOVIE
// ==========================================
const getMovie = async (req, res) => {
  try {
    const cacheKey = `movies:item:${req.params.id}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const movie = await Movie.findById(req.params.id).lean();

    if (!movie) {
      return res.status(404).json({
        message: "Movie not found"
      });
    }

    setCache(cacheKey, movie, 60 * 1000);
    res.status(200).json(movie);
  } catch (error) {
    console.error("Get movie error:", error.message);
    res.status(500).json({
      message: "Failed to fetch movie",
      error: error.message
    });
  }
};

// ==========================================
// CREATE MOVIE MANUALLY (ADMIN ONLY)
// ==========================================
const createMovie = async (req, res) => {
  try {
    const {
      tmdbId,
      title,
      overview,
      posterPath,
      backdropPath,
      releaseDate,
      rating,
      genres,
      duration,
      language,
      trailerUrl,
      cast,
      status
    } = req.body;

    if (!title) {
      return res.status(400).json({
        message: "Movie title is required"
      });
    }

    const movie = await Movie.create({
      tmdbId,
      title: title.trim(),
      overview: overview || "",
      posterPath: posterPath || "",
      backdropPath: backdropPath || "",
      releaseDate: releaseDate || "",
      rating: rating || 0,
      genres: Array.isArray(genres) ? genres : ["Action", "Drama"],
      duration: duration || "2h 15m",
      language: language?.trim() || "English",
      trailerUrl: trailerUrl || "",
      cast: Array.isArray(cast) ? cast : [],
      status: status || "now_showing"
    });

    invalidateCache("movies:");
    invalidateCache("shows:");
    trailerMemoryCache.clear();

    res.status(201).json({
      message: "Movie created successfully",
      movie
    });
  } catch (error) {
    console.error("Create movie error:", error.message);
    res.status(400).json({
      message: "Failed to create movie",
      error: error.message
    });
  }
};

// ==========================================
// UPDATE MOVIE (ADMIN ONLY)
// ==========================================
const updateMovie = async (req, res) => {
  try {
    const updates = { ...req.body };
    if (
      updates.title !== undefined ||
      updates.releaseDate !== undefined ||
      updates.tmdbId !== undefined ||
      updates.trailerUrl !== undefined
    ) {
      updates.trailerVerified = false;
      updates.trailerVerifiedAt = null;
    }

    const movie = await Movie.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!movie) {
      return res.status(404).json({
        message: "Movie not found"
      });
    }

    // Invalidate memory cache entries for this movie
    for (const key of trailerMemoryCache.keys()) {
      if (key.startsWith(`${movie._id}:`)) {
        trailerMemoryCache.delete(key);
      }
    }
    invalidateCache(`movies:trailer:${movie._id}`);

    invalidateCache("movies:");
    invalidateCache("shows:");
    trailerMemoryCache.clear();

    res.status(200).json({
      message: "Movie updated successfully",
      movie
    });
  } catch (error) {
    console.error("Update movie error:", error.message);
    res.status(400).json({
      message: "Failed to update movie",
      error: error.message
    });
  }
};

// ==========================================
// DELETE MOVIE (ADMIN ONLY)
// ==========================================
const deleteMovie = async (req, res) => {
  try {
    const movie = await Movie.findByIdAndDelete(req.params.id);

    if (!movie) {
      return res.status(404).json({
        message: "Movie not found"
      });
    }

    invalidateCache("movies:");
    invalidateCache("shows:");
    trailerMemoryCache.clear();

    res.status(200).json({
      message: "Movie deleted successfully"
    });
  } catch (error) {
    console.error("Delete movie error:", error.message);
    res.status(500).json({
      message: "Failed to delete movie",
      error: error.message
    });
  }
};

// ==========================================
// SYNC MOVIES FROM TMDB (ADMIN ONLY)
// Fetches Hindi, English/International Now Playing & Upcoming movies from TMDB API
// with real runtime, trailers, and cast profiles!
// ==========================================
const syncTMDBMovies = async (req, res) => {
  try {
    if (!process.env.TMDB_TOKEN) {
      return res.status(500).json({
        message: "TMDB_TOKEN is missing in .env"
      });
    }

    // Fetch Hindi popular/now-playing, Global now-playing, and Upcoming movies in parallel
    const [hindiRes, nowPlayingRes, upcomingRes] = await Promise.all([
      tmdbGet("/discover/movie?with_original_language=hi&region=IN&sort_by=popularity.desc&page=1").catch(() => ({ ok: false, data: { results: [] } })),
      tmdbGet("/movie/now_playing?language=en-US&page=1").catch(() => ({ ok: false, data: { results: [] } })),
      tmdbGet("/movie/upcoming?region=IN&language=en-US&page=1").catch(() => ({ ok: false, data: { results: [] } }))
    ]);

    if (!hindiRes.ok && !nowPlayingRes.ok) {
      return res.status(502).json({
        message: "TMDB API request failed",
        status: hindiRes.status
      });
    }

    const hindiData = hindiRes.ok ? hindiRes.data : { results: [] };
    const nowPlayingData = nowPlayingRes.ok ? nowPlayingRes.data : { results: [] };
    const upcomingData = upcomingRes.ok ? upcomingRes.data : { results: [] };

    // Combine with status tag and deduplicate by TMDB movie ID
    const candidateMap = new Map();

    for (const m of (hindiData.results || []).slice(0, 10)) {
      if (m.poster_path) candidateMap.set(m.id, { ...m, _syncStatus: "now_showing" });
    }
    for (const m of (nowPlayingData.results || []).slice(0, 10)) {
      if (m.poster_path && !candidateMap.has(m.id)) {
        candidateMap.set(m.id, { ...m, _syncStatus: "now_showing" });
      }
    }
    for (const m of (upcomingData.results || []).slice(0, 6)) {
      if (m.poster_path && !candidateMap.has(m.id)) {
        candidateMap.set(m.id, { ...m, _syncStatus: "upcoming" });
      }
    }

    const rawMovies = Array.from(candidateMap.values());

    if (rawMovies.length === 0) {
      return res.status(404).json({
        message: "No movies received from TMDB"
      });
    }

    const LANG_MAP = {
      en: "English",
      hi: "Hindi",
      pa: "Punjabi",
      es: "Spanish",
      fr: "French",
      ja: "Japanese",
      ko: "Korean",
      ta: "Tamil",
      te: "Telugu",
      ml: "Malayalam",
      kn: "Kannada",
      mr: "Marathi",
      bn: "Bengali"
    };

    const syncedMovies = [];
    const BATCH_SIZE = 4;

    const processMovieSync = async (movie) => {
      const genreNames = (movie.genre_ids || [])
        .map((gid) => TMDB_GENRE_MAP[gid])
        .filter(Boolean);

      let trailerUrl = "";
      let duration = "2h 15m";
      let castList = [];

      // Fetch full TMDB movie details + videos + credits in one call
      try {
        const detailRes = await tmdbGet(
          `/movie/${movie.id}?append_to_response=videos,credits`
        );
        if (detailRes.ok) {
          const detail = detailRes.data;

          if (detail.runtime && detail.runtime > 0) {
            const hrs = Math.floor(detail.runtime / 60);
            const mins = detail.runtime % 60;
            duration = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
          }

          const videos = detail.videos?.results || [];
          const trailerKey = pickOfficialTrailerKey(videos);
          if (trailerKey) {
            trailerUrl = `https://www.youtube.com/watch?v=${trailerKey}`;
          }

          const rawCast = detail.credits?.cast || [];
          castList = rawCast.slice(0, 8).map((c) => ({
            name: c.name || "",
            role: c.character || "Cast",
            profilePath: c.profile_path
              ? `https://image.tmdb.org/t/p/w185${c.profile_path}`
              : ""
          }));
        }
      } catch (err) {
        // Continue with base metadata if detail fetch fails
      }

      const movieLang =
        LANG_MAP[movie.original_language] ||
        (movie.original_language ? movie.original_language.toUpperCase() : "English");

      return Movie.findOneAndUpdate(
        { tmdbId: movie.id },
        {
          tmdbId: movie.id,
          title: movie.title || "",
          overview: movie.overview || "",
          posterPath: movie.poster_path
            ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
            : "",
          backdropPath: movie.backdrop_path
            ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`
            : "",
          releaseDate: movie.release_date || "",
          rating: movie.vote_average ? Math.round(movie.vote_average * 10) / 10 : 0,
          genres: genreNames.length > 0 ? genreNames : ["Drama"],
          duration,
          language: movieLang,
          trailerUrl,
          trailerVerified: true,
          trailerVerifiedAt: new Date(),
          cast: castList,
          status: movie._syncStatus || "now_showing"
        },
        {
          upsert: true,
          new: true,
          runValidators: true
        }
      );
    };

    for (let i = 0; i < rawMovies.length; i += BATCH_SIZE) {
      const batch = rawMovies.slice(i, i + BATCH_SIZE);
      const batchSaved = await Promise.all(batch.map(processMovieSync));
      syncedMovies.push(...batchSaved);
    }

    invalidateCache("movies:");
    invalidateCache("shows:");
    trailerMemoryCache.clear();

    res.status(200).json({
      message: "TMDB Hindi & English movies synced and enriched successfully",
      count: syncedMovies.length,
      movies: syncedMovies
    });
  } catch (error) {
    console.error("TMDB sync error:", error.message);
    res.status(500).json({
      message: "Failed to sync TMDB movies",
      error: error.message
    });
  }
};

// ==========================================
// SEARCH TMDB DIRECTLY (FOR ADDING MOVIES)
// ==========================================
const searchTMDB = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(400).json({ message: "Search query is required" });
    }

    const response = await tmdbGet(
      `/search/movie?query=${encodeURIComponent(
        query
      )}&include_adult=false&language=en-US&page=1`
    );

    if (!response.ok) {
      return res.status(502).json({ message: "TMDB Search failed" });
    }

    res.status(200).json({ results: response.data.results || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// VERIFY & FETCH OFFICIAL MOVIE TRAILER FROM TMDB
// Matches strictly by TMDB ID, movie title, and release year.
// Uses caching + retry logic and never uses unrelated fallback videos.
// ==========================================
const findVerifiedTMDBTrailer = async (movie) => {
  const targetTitle = movie.title || "";
  const targetYear = getReleaseYear(movie.releaseDate);
  let matchedDetail = null;
  let hadNetworkError = false;
  let authError = false;

  // 1. Verify via movie.tmdbId when present
  if (movie.tmdbId) {
    try {
      const detailRes = await tmdbGet(
        `/movie/${movie.tmdbId}?append_to_response=videos`,
        { retries: 2, timeoutMs: 5500 }
      );
      if (
        detailRes?.ok &&
        isTmdbMovieMatch(detailRes.data, targetTitle, targetYear)
      ) {
        matchedDetail = detailRes.data;
      }
    } catch (e) {
      if (e.isAuthError) authError = true;
      else hadNetworkError = true;
      console.error("TMDB ID verification error:", e.message);
    }
  }

  // 2. Fallback: search TMDB by exact title & release year ONLY when TMDB was reachable
  if (!matchedDetail && !authError && !hadNetworkError && targetTitle) {
    try {
      const yearParam = targetYear ? `&year=${encodeURIComponent(targetYear)}` : "";
      let searchRes = await tmdbGet(
        `/search/movie?query=${encodeURIComponent(
          targetTitle
        )}&include_adult=false${yearParam}&page=1`,
        { retries: 2, timeoutMs: 5500 }
      );
      let results = searchRes?.ok ? searchRes.data?.results || [] : [];

      if (results.length === 0 && yearParam) {
        searchRes = await tmdbGet(
          `/search/movie?query=${encodeURIComponent(
            targetTitle
          )}&include_adult=false&page=1`,
          { retries: 2, timeoutMs: 5500 }
        );
        results = searchRes?.ok ? searchRes.data?.results || [] : [];
      }

      const exactYearMatch = results.find(
        (r) =>
          isTmdbMovieMatch(r, targetTitle, targetYear) &&
          (!targetYear || getReleaseYear(r.release_date) === targetYear)
      );
      const bestMatch =
        exactYearMatch ||
        results.find((r) => isTmdbMovieMatch(r, targetTitle, targetYear));

      if (bestMatch?.id) {
        const detailRes = await tmdbGet(
          `/movie/${bestMatch.id}?append_to_response=videos`,
          { retries: 2, timeoutMs: 5500 }
        );
        if (
          detailRes?.ok &&
          isTmdbMovieMatch(detailRes.data, targetTitle, targetYear)
        ) {
          matchedDetail = detailRes.data;
        }
      }
    } catch (e) {
      if (e.isAuthError) authError = true;
      else hadNetworkError = true;
      console.error("TMDB title/year search error:", e.message);
    }
  }

  if (!matchedDetail) {
    return {
      verified: false,
      networkError: hadNetworkError,
      authError,
      tmdbId: null,
      trailerKeys: [],
      primaryKey: ""
    };
  }

  const trailers = getVerifiedYouTubeTrailers(matchedDetail.videos?.results || []);
  const trailerKeys = trailers.map((v) => v.key);
  return {
    verified: true,
    networkError: false,
    authError: false,
    tmdbId: matchedDetail.id,
    trailerKeys,
    primaryKey: trailerKeys[0] || ""
  };
};

const isDbTrailerCacheFresh = (movie, existingVideoId) => {
  if (!movie.trailerVerified || !movie.trailerVerifiedAt) return false;
  const ageMs = Date.now() - new Date(movie.trailerVerifiedAt).getTime();
  if (Number.isNaN(ageMs) || ageMs < 0) return false;

  const isKnownFallback =
    existingVideoId === "YoHD9XEInc0" && Number(movie.tmdbId) !== 27205;
  if (isKnownFallback) return false;

  const ttl = existingVideoId ? TRAILER_CACHE_TTL_MS : UNAVAILABLE_CACHE_TTL_MS;
  return ageMs < ttl;
};

const resolveMovieTrailer = async (movie) => {
  const existingVideoId = extractYouTubeId(movie.trailerUrl);
  const cacheKey = `${movie._id}:${movie.tmdbId || ""}:${movie.title}:${movie.releaseDate || ""}:${existingVideoId}`;

  // 1. Check in-memory cache
  const memCached = getCachedTrailerEntry(cacheKey);
  if (memCached) {
    return { statusCode: 200, body: { ...memCached, cached: true } };
  }

  // 2. Check MongoDB verified cache
  if (isDbTrailerCacheFresh(movie, existingVideoId)) {
    const payload = existingVideoId
      ? {
          trailerUrl: `https://www.youtube.com/watch?v=${existingVideoId}`,
          available: true,
          verified: true,
          title: movie.title
        }
      : {
          trailerUrl: "",
          available: false,
          verified: true,
          message: "Trailer Not Available",
          title: movie.title
        };
    setCachedTrailerEntry(cacheKey, payload);
    setCache(`movies:trailer:${movie._id}`, payload, 5 * 60 * 1000);
    return { statusCode: 200, body: { ...payload, cached: true } };
  }

  // 3. Deduplicate concurrent live TMDB verification calls per movie
  if (inflightTrailerRequests.has(String(movie._id))) {
    return inflightTrailerRequests.get(String(movie._id));
  }

  const workPromise = (async () => {
    const verification = await findVerifiedTMDBTrailer(movie);

    if (verification.verified) {
      if (!movie.tmdbId && verification.tmdbId) {
        movie.tmdbId = verification.tmdbId;
      }

      let resolvedKey = "";
      if (existingVideoId && verification.trailerKeys.includes(existingVideoId)) {
        resolvedKey = existingVideoId;
      } else if (verification.primaryKey) {
        resolvedKey = verification.primaryKey;
      }

      const nextUrl = resolvedKey ? `https://www.youtube.com/watch?v=${resolvedKey}` : "";
      movie.trailerUrl = nextUrl;
      movie.trailerVerified = true;
      movie.trailerVerifiedAt = new Date();
      await movie.save();

      const payload = nextUrl
        ? {
            trailerUrl: nextUrl,
            available: true,
            verified: true,
            title: movie.title
          }
        : {
            trailerUrl: "",
            available: false,
            verified: true,
            message: "Trailer Not Available",
            title: movie.title
          };

      const updatedCacheKey = `${movie._id}:${movie.tmdbId || ""}:${movie.title}:${movie.releaseDate || ""}:${resolvedKey}`;
      setCachedTrailerEntry(cacheKey, payload);
      setCachedTrailerEntry(updatedCacheKey, payload);
      invalidateCache("movies:list:");
      invalidateCache(`movies:item:${movie._id}`);
      setCache(`movies:trailer:${movie._id}`, payload, 5 * 60 * 1000);
      return { statusCode: 200, body: { ...payload, cached: false } };
    }

    // If TMDB is temporarily unavailable or auth fails, serve previously verified DB trailer if present, else friendly 503
    if (verification.networkError || verification.authError) {
      const isKnownFallback =
        existingVideoId === "YoHD9XEInc0" && Number(movie.tmdbId) !== 27205;
      if (movie.trailerVerified && existingVideoId && !isKnownFallback) {
        const payload = {
          trailerUrl: `https://www.youtube.com/watch?v=${existingVideoId}`,
          available: true,
          verified: true,
          title: movie.title
        };
        return { statusCode: 200, body: { ...payload, cached: true } };
      }

      return {
        statusCode: 503,
        body: {
          trailerUrl: "",
          available: false,
          tmdbUnavailable: true,
          message:
            "Trailer service (TMDB) is temporarily unavailable. Please try again in a moment.",
          title: movie.title
        }
      };
    }

    // TMDB reachable, but movie did not match TMDB ID/title/year
    if (movie.trailerUrl) {
      movie.trailerUrl = "";
    }
    movie.trailerVerified = true;
    movie.trailerVerifiedAt = new Date();
    await movie.save();

    const payload = {
      trailerUrl: "",
      available: false,
      verified: false,
      message: "Trailer Not Available",
      title: movie.title
    };
    setCachedTrailerEntry(cacheKey, payload);
    invalidateCache("movies:list:");
    invalidateCache(`movies:item:${movie._id}`);
    setCache(`movies:trailer:${movie._id}`, payload, 5 * 60 * 1000);
    return { statusCode: 200, body: { ...payload, cached: false } };
  })();

  inflightTrailerRequests.set(String(movie._id), workPromise);
  try {
    return await workPromise;
  } finally {
    inflightTrailerRequests.delete(String(movie._id));
  }
};

const getMovieTrailer = async (req, res) => {
  try {
    const fastCached = getCache(`movies:trailer:${req.params.id}`);
    if (fastCached) {
      return res.status(200).json({ ...fastCached, cached: true });
    }

    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      return res.status(404).json({ message: "Movie not found" });
    }

    const result = await resolveMovieTrailer(movie);
    return res.status(result.statusCode).json(result.body);
  } catch (error) {
    console.error("Get trailer error:", error.message);
    res.status(503).json({
      trailerUrl: "",
      available: false,
      tmdbUnavailable: true,
      message: "Trailer service (TMDB) is temporarily unavailable. Please try again in a moment."
    });
  }
};

module.exports = {
  getMovies,
  getMovie,
  getMovieTrailer,
  createMovie,
  updateMovie,
  deleteMovie,
  syncTMDBMovies,
  searchTMDB,
  findVerifiedTMDBTrailer
};
