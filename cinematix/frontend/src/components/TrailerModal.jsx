import { useEffect, useState, useCallback } from "react";
import { X, Film, AlertCircle, RefreshCw } from "lucide-react";
import { api } from "../api";

const extractYouTubeId = (rawUrl) => {
  const raw = String(rawUrl || "").trim();
  if (!raw) return "";
  if (raw.includes("v=")) return raw.split("v=")[1]?.split("&")[0] || "";
  if (raw.includes("youtu.be/")) return raw.split("youtu.be/")[1]?.split("?")[0] || "";
  if (raw.includes("embed/")) return raw.split("embed/")[1]?.split("?")[0] || "";
  return "";
};

export default function TrailerModal({
  isOpen,
  onClose,
  trailerUrl,
  title,
  movie,
  prefetchedTrailer
}) {
  // If isOpen is explicitly passed as false, do not render
  if (isOpen === false) return null;

  const movieTitle = title || movie?.title || "Movie Trailer";
  const initialUrl = trailerUrl !== undefined ? trailerUrl : (movie?.trailerUrl || movie?.trailer || "");
  const isAlreadyVerified = Boolean(movie?.trailerVerified) && !prefetchedTrailer;

  const [verifiedUrl, setVerifiedUrl] = useState(
    prefetchedTrailer
      ? (prefetchedTrailer.available ? prefetchedTrailer.trailerUrl : "")
      : initialUrl
  );
  const [checking, setChecking] = useState(
    Boolean(movie?._id) && !prefetchedTrailer && !isAlreadyVerified
  );
  const [errorInfo, setErrorInfo] = useState(
    prefetchedTrailer?.tmdbUnavailable
      ? prefetchedTrailer.message || "Trailer service (TMDB) is temporarily unavailable. Please try again in a moment."
      : ""
  );
  const [retryCount, setRetryCount] = useState(0);

  const loadVerifiedTrailer = useCallback(async (signalRef) => {
    if (!movie?._id) {
      setChecking(false);
      return;
    }

    setChecking(true);
    setErrorInfo("");
    try {
      const data = await api(`/movies/${movie._id}/trailer`);
      if (signalRef.cancelled) return;
      if (data?.tmdbUnavailable) {
        setVerifiedUrl("");
        setErrorInfo(
          data.message || "Trailer service (TMDB) is temporarily unavailable. Please try again in a moment."
        );
      } else {
        setVerifiedUrl(data?.available === false ? "" : (data?.trailerUrl || ""));
      }
    } catch (err) {
      if (signalRef.cancelled) return;
      setVerifiedUrl("");
      setErrorInfo(
        err?.data?.message ||
          err?.message ||
          "Trailer service (TMDB) is temporarily unavailable. Please try again in a moment."
      );
    } finally {
      if (!signalRef.cancelled) setChecking(false);
    }
  }, [movie?._id]);

  useEffect(() => {
    if (retryCount === 0 && prefetchedTrailer) {
      setVerifiedUrl(prefetchedTrailer.available ? (prefetchedTrailer.trailerUrl || "") : "");
      setErrorInfo(
        prefetchedTrailer.tmdbUnavailable
          ? prefetchedTrailer.message || "Trailer service (TMDB) is temporarily unavailable. Please try again in a moment."
          : ""
      );
      setChecking(false);
      return;
    }

    if (retryCount === 0 && isAlreadyVerified) {
      setVerifiedUrl(initialUrl);
      setErrorInfo("");
      setChecking(false);
      return;
    }

    setVerifiedUrl(initialUrl);
    setErrorInfo("");
    if (!movie?._id) {
      setChecking(false);
      return;
    }

    const signalRef = { cancelled: false };
    loadVerifiedTrailer(signalRef);

    return () => {
      signalRef.cancelled = true;
    };
  }, [movie?._id, initialUrl, prefetchedTrailer, isAlreadyVerified, retryCount, loadVerifiedTrailer]);

  const videoId = extractYouTubeId(verifiedUrl);
  const embedUrl = videoId
    ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`
    : "";

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "16px"
      }}
    >
      <div
        className="modal-card"
        style={{
          width: "100%",
          maxWidth: "850px",
          background: "#0c101b",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          borderRadius: "14px",
          overflow: "hidden",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.75)"
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 20px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            background: "rgba(255, 255, 255, 0.02)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                background: "var(--red-primary, #e50914)",
                color: "#fff",
                fontSize: "10px",
                fontWeight: "800",
                letterSpacing: "0.5px",
                padding: "3px 7px",
                borderRadius: "4px",
                textTransform: "uppercase"
              }}
            >
              HD Trailer
            </span>
            <h3 style={{ color: "#fff", fontSize: "16px", fontWeight: "700", margin: 0 }}>
              {movieTitle} — Official Trailer
            </h3>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              onClick={onClose}
              aria-label="Close trailer"
              style={{
                background: "rgba(255, 255, 255, 0.08)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: "50%",
                width: "32px",
                height: "32px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--red-primary, #e50914)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.08)";
              }}
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <div
          style={{
            position: "relative",
            paddingBottom: "56.25%",
            height: 0,
            background: "#000"
          }}
        >
          {checking ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-muted, #94a3b8)",
                gap: "10px",
                padding: "24px",
                textAlign: "center"
              }}
            >
              <Film size={36} style={{ opacity: 0.6 }} />
              <div style={{ fontSize: "14px", fontWeight: 600 }}>Verifying official trailer...</div>
            </div>
          ) : embedUrl ? (
            <iframe
              src={embedUrl}
              title={`${movieTitle} Trailer`}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                border: "none"
              }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : errorInfo ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-muted, #94a3b8)",
                gap: "12px",
                padding: "24px",
                textAlign: "center",
                background: "#090d16"
              }}
            >
              <AlertCircle size={44} color="#f59e0b" />
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#fff" }}>
                Unable to Load Trailer
              </div>
              <div style={{ fontSize: "13px", maxWidth: "400px", lineHeight: 1.5 }}>
                {errorInfo}
              </div>
              {movie?._id && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setRetryCount((c) => c + 1)}
                  style={{ marginTop: "4px" }}
                >
                  <RefreshCw size={14} /> Retry
                </button>
              )}
            </div>
          ) : (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-muted, #94a3b8)",
                gap: "10px",
                padding: "24px",
                textAlign: "center",
                background: "#090d16"
              }}
            >
              <Film size={44} color="var(--red-primary, #e50914)" style={{ opacity: 0.85 }} />
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#fff" }}>
                Trailer Not Available
              </div>
              <div style={{ fontSize: "13px", maxWidth: "380px", lineHeight: 1.5 }}>
                An official trailer for {movieTitle} is currently unavailable.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
