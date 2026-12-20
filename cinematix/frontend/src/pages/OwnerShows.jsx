import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2, Calendar, MapPin, Film, Clock, ChevronLeft } from "lucide-react";
import { api, toDateKey } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";

export default function OwnerShows() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [theatres, setTheatres] = useState([]);
  const [movies, setMovies] = useState([]);
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    movie: "",
    theatre: "",
    screenName: "Screen 1",
    date: toDateKey(new Date()),
    time: "10:00 AM",
    price: 250
  });

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [tRes, mRes, sRes] = await Promise.all([
        api("/theatres/mine"),
        api("/movies"),
        api("/shows")
      ]);

      const myTheatres = tRes.theatres || [];
      setTheatres(myTheatres);
      setMovies(mRes.movies || []);

      const myTheatreIds = new Set(myTheatres.map((t) => t._id));
      const myShows = (sRes.shows || []).filter((s) => s.theatre && myTheatreIds.has(s.theatre._id));
      setShows(myShows);

      if (myTheatres.length > 0 && !form.theatre) {
        setForm((prev) => ({
          ...prev,
          theatre: myTheatres[0]._id,
          screenName: myTheatres[0].screens?.[0]?.name || "Screen 1"
        }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api("/shows", {
        method: "POST",
        body: {
          movie: form.movie,
          theatre: form.theatre,
          screenName: form.screenName,
          date: form.date,
          time: form.time,
          price: Number(form.price)
        }
      });
      showToast("Show scheduled successfully!", "success");
      loadData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDelete = async (showId) => {
    if (!window.confirm("Delete this show?")) return;
    try {
      await api(`/shows/${showId}`, { method: "DELETE" });
      showToast("Show deleted", "success");
      loadData();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div className="main-content">
      <div style={{ marginBottom: "24px" }}>
        <Link to="/owner" className="btn btn-secondary btn-sm" style={{ marginBottom: "12px" }}>
          <ChevronLeft size={16} /> Back to Owner Dashboard
        </Link>
        <h1 style={{ fontSize: "28px", fontWeight: "800", color: "#fff" }}>
          Manage Theatre Shows
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
          Schedule and manage showtimes across your cinema screens.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: "28px" }}>
        <div>
          <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#fff", marginBottom: "16px" }}>
            Scheduled Showtimes ({shows.length})
          </h2>

          {loading ? (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
              Loading shows...
            </div>
          ) : shows.length === 0 ? (
            <div className="summary-card" style={{ textAlign: "center", padding: "40px 20px" }}>
              <Calendar size={36} color="var(--text-dim)" style={{ marginBottom: "12px" }} />
              <h3 style={{ color: "#fff", marginBottom: "6px" }}>No Shows Scheduled</h3>
              <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
                Use the form on the right to add showtimes for your screens.
              </p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Movie</th>
                    <th>Theatre</th>
                    <th>Screen</th>
                    <th>Date & Time</th>
                    <th>Ticket Price</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shows.map((s) => (
                    <tr key={s._id}>
                      <td style={{ fontWeight: "700", color: "#fff" }}>{s.movie?.title}</td>
                      <td>{s.theatre?.name}</td>
                      <td>{s.screenName}</td>
                      <td>{s.date} • {s.time}</td>
                      <td style={{ fontFamily: "var(--font-mono)" }}>₹{s.price}</td>
                      <td>
                        <button
                          className="btn btn-outline btn-sm"
                          style={{ color: "#f87171", borderColor: "#7f1d1d" }}
                          onClick={() => handleDelete(s._id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="summary-card">
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#fff", marginBottom: "16px" }}>
            Add Showtime
          </h3>

          {theatres.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "13px" }}>
              No theatres found under your account. Register a theatre in the Owner Dashboard first.
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Movie</label>
                <select
                  className="form-input"
                  value={form.movie}
                  onChange={(e) => setForm({ ...form, movie: e.target.value })}
                  required
                >
                  <option value="">-- Select Movie --</option>
                  {movies.map((m) => (
                    <option key={m._id} value={m._id}>{m.title}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Theatre</label>
                <select
                  className="form-input"
                  value={form.theatre}
                  onChange={(e) => {
                    const tId = e.target.value;
                    const th = theatres.find((x) => x._id === tId);
                    const firstScreen = th?.screens?.[0]?.name || "Screen 1";
                    setForm({ ...form, theatre: tId, screenName: firstScreen });
                  }}
                  required
                >
                  {theatres.map((t) => (
                    <option key={t._id} value={t._id}>{t.name} ({t.city})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Auditorium Screen</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.screenName}
                  onChange={(e) => setForm({ ...form, screenName: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Showtime</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 05:00 PM"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Ticket Price (₹)</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  min={50}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block">
                <Plus size={16} /> Schedule Show
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
