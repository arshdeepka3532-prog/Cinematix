require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const Location = require("./models/Location");
const Movie = require("./models/Movie");
const Theatre = require("./models/Theatre");
const { setCache } = require("./utils/cache");

const PORT = process.env.PORT || 5000;

const warmUpCaches = async () => {
  try {
    const [locations, movies, theatres] = await Promise.all([
      Location.find({}).sort({ state: 1 }).lean(),
      Movie.find({}).sort({ createdAt: -1 }).lean(),
      Theatre.find({ status: "active", approvalStatus: "approved" })
        .populate("owner", "name email phone")
        .sort({ createdAt: -1 })
        .lean()
    ]);

    setCache("locations:all", { locations }, 10 * 60 * 1000);

    const genresSet = new Set();
    const languagesSet = new Set(["English", "Hindi"]);
    movies.forEach((m) => {
      (m.genres || []).forEach((g) => genresSet.add(g));
      if (m.language) languagesSet.add(m.language);
    });
    setCache(
      `movies:list:${JSON.stringify({ search: "", genre: "", status: "", language: "", minRating: "" })}`,
      { count: movies.length, genres: Array.from(genresSet), languages: Array.from(languagesSet), movies },
      60 * 1000
    );

    const citiesSet = new Set();
    const districtsSet = new Set();
    const statesSet = new Set();
    theatres.forEach((t) => {
      const c = t.city || (t.location ? t.location.split(",")[0].trim() : "");
      if (c) citiesSet.add(c);
      if (t.district) districtsSet.add(t.district);
      if (t.state) statesSet.add(t.state);
    });
    setCache(
      `theatres:list:${JSON.stringify({ city: "", state: "", district: "", search: "" })}`,
      {
        count: theatres.length,
        cities: Array.from(citiesSet),
        districts: Array.from(districtsSet),
        states: Array.from(statesSet),
        theatres
      },
      60 * 1000
    );
  } catch (err) {
    console.warn("Cache warmup warning:", err.message);
  }
};

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(
      `Server running on http://localhost:${PORT}`
    );
    warmUpCaches();
  });
};

startServer();