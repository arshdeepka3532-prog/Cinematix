import { Film } from "lucide-react";

export default function Poster({ movie, className = "", style = {} }) {
  const poster = movie?.posterPath;

  if (!poster) {
    return (
      <div
        className={className}
        style={{
          background: "linear-gradient(135deg, #182236 0%, #0f172a 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-dim)",
          padding: "16px",
          textAlign: "center",
          ...style
        }}
      >
        <Film size={28} style={{ marginBottom: "8px", opacity: 0.6 }} />
        <span style={{ fontSize: "12px", fontWeight: "600" }}>{movie?.title || "CinemaTix"}</span>
      </div>
    );
  }

  return (
    <img
      src={poster}
      alt={movie?.title || "Movie poster"}
      className={className}
      style={style}
      loading="lazy"
      onError={(e) => {
        e.target.style.display = "none";
      }}
    />
  );
}
