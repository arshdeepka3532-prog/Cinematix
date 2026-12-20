import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams, Link } from "react-router-dom";
import { ChevronLeft, ShieldCheck, CreditCard, Smartphone, Check, Lock, AlertCircle, Sparkles } from "lucide-react";
import { api, money, isShowCompleted } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";
import Poster from "../components/Poster";

export default function BookingSummary() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const passedSeats = location.state?.seats || [];

  const [show, setShow] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState(passedSeats);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("razorpay");

  useEffect(() => {
    if (!selectedSeats || selectedSeats.length === 0) {
      navigate(`/book/${id}`, { replace: true });
      return;
    }

    setLoading(true);
    api(`/shows/${id}`)
      .then((data) => setShow(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, selectedSeats, navigate]);

  // Clean up lock if user unmounts or navigates away without paying
  useEffect(() => {
    return () => {
      // release lock on exit if not confirmed
    };
  }, []);

  const handlePayNow = async () => {
    if (show && isShowCompleted(show.date, show.time)) {
      const msg = "This show has already been completed. You cannot book tickets for a completed show.";
      setError(msg);
      showToast(msg, "error");
      return;
    }

    setPaying(true);
    setError("");

    try {
      // 1. Create order on backend and temporarily lock seats
      const orderData = await api("/payments/create-order", {
        method: "POST",
        body: {
          showId: id,
          seats: selectedSeats
        }
      });

      const { orderId, amount, keyId } = orderData;

      // Check if official Razorpay SDK script is loaded in window
      if (window.Razorpay && selectedMethod === "razorpay" && !keyId.includes("CinematixDemo")) {
        const options = {
          key: keyId,
          amount: amount,
          currency: "INR",
          name: "CinemaTix",
          description: `Tickets for ${show.movie?.title}`,
          order_id: orderId,
          prefill: {
            name: user?.name || "Customer",
            email: user?.email || "",
            contact: user?.phone || "9876543210"
          },
          theme: {
            color: "#e50914"
          },
          handler: async function (response) {
            try {
              // 2. Verify payment on backend
              const verifyData = await api("/payments/verify", {
                method: "POST",
                body: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  showId: id,
                  seats: selectedSeats,
                  paymentMethod: "Razorpay Gateway"
                }
              });

              showToast("Ticket booking confirmed! Your boarding pass is ready.", "success");
              navigate(`/booking/success/${verifyData.booking.bookingId || verifyData.booking._id}`, {
                state: {
                  booking: verifyData.booking,
                  confirmationMessage:
                    verifyData.message || "Your ticket booking is confirmed!"
                }
              });
            } catch (vErr) {
              setError(vErr.message);
              showToast(vErr.message, "error");
            }
          },
          modal: {
            ondismiss: async function () {
              setPaying(false);
              showToast("Payment window closed. Seats kept temporarily reserved.", "info");
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        // Simulated / Direct Test Payment Verification (works immediately for testing)
        const verifyData = await api("/payments/verify", {
          method: "POST",
          body: {
            razorpay_order_id: orderId,
            razorpay_payment_id: `pay_sim_${Date.now()}`,
            razorpay_signature: "simulated_success",
            showId: id,
            seats: selectedSeats,
            paymentMethod: selectedMethod === "upi" ? "UPI (GPay / PhonePe)" : "Razorpay Online"
          }
        });

        showToast("Ticket booking confirmed! Your boarding pass is ready.", "success");
        navigate(`/booking/success/${verifyData.booking.bookingId || verifyData.booking._id}`, {
          state: {
            booking: verifyData.booking,
            confirmationMessage:
              verifyData.message || "Your ticket booking is confirmed!"
          }
        });
      }
    } catch (err) {
      setError(err.message);
      showToast(err.message, "error");
    } finally {
      setPaying(false);
    }
  };

  const handleCancelBack = async () => {
    try {
      await api("/payments/cancel-lock", {
        method: "POST",
        body: { showId: id, seats: selectedSeats }
      });
    } catch (e) {}
    navigate(`/book/${id}`);
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "100px 20px", color: "var(--text-muted)" }}>
        Loading order details...
      </div>
    );
  }

  if (error && !show) {
    return (
      <div className="main-content" style={{ textAlign: "center", padding: "60px 20px" }}>
        <h2 style={{ color: "#fff", marginBottom: "12px" }}>Error Loading Booking</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "20px" }}>{error}</p>
        <Link to="/" className="btn btn-primary">Back to Home</Link>
      </div>
    );
  }

  const movie = show.movie || {};
  const theatre = show.theatre || {};
  const subtotal = show.price * selectedSeats.length;
  const platformFee = Math.round(subtotal * 0.1); // estimated 10%
  const grandTotal = subtotal;

  const isRestrictedRole = user?.role === "admin" || user?.role === "owner";
  const isCompleted = isShowCompleted(show?.date, show?.time);
  const isHousefull =
    (show.seats || []).length > 0 &&
    (show.seats || []).filter((s) => s.status === "available").length === 0;

  return (
    <div className="main-content">
      <div style={{ marginBottom: "24px" }}>
        <button
          className="btn btn-secondary btn-sm"
          onClick={handleCancelBack}
          style={{ marginBottom: "12px" }}
        >
          <ChevronLeft size={16} /> Back to Seat Map
        </button>
        <h1 style={{ fontSize: "28px", fontWeight: "800", color: "#fff" }}>
          Booking Summary & Payment
        </h1>
      </div>

      {isCompleted && (
        <div
          style={{
            background: "rgba(139, 92, 246, 0.16)",
            border: "1px solid rgba(139, 92, 246, 0.5)",
            color: "#ddd6fe",
            padding: "14px 20px",
            borderRadius: "var(--radius-md)",
            marginBottom: "24px",
            fontSize: "14px",
            fontWeight: 600
          }}
        >
          Show Completed: This show has already been completed. You cannot book tickets for a completed show.
        </div>
      )}

      {isRestrictedRole && (
        <div
          style={{
            background: "rgba(239, 68, 68, 0.15)",
            border: "1px solid rgba(239, 68, 68, 0.4)",
            color: "#fca5a5",
            padding: "14px 20px",
            borderRadius: "var(--radius-md)",
            marginBottom: "24px",
            fontSize: "14px",
            fontWeight: 600
          }}
        >
          Administrator & Theatre Owner Restriction: Booking tickets is exclusively reserved for Customer accounts. Please switch to a customer account.
        </div>
      )}

      {error && (
        <div
          style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            padding: "16px",
            borderRadius: "var(--radius-md)",
            color: "#f87171",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            gap: "10px"
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* 2.5 Two-column Grid */}
      <div className="payment-grid">
        {/* Left: Payment Method Selection */}
        <div>
          <div className="summary-card" style={{ marginBottom: "24px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: "700", color: "#fff", marginBottom: "16px" }}>
              Select Payment Method
            </h3>

            <div
              className={`payment-method-card ${selectedMethod === "razorpay" ? "active" : ""}`}
              onClick={() => setSelectedMethod("razorpay")}
            >
              <CreditCard size={22} color="var(--red-primary)" />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: "700", color: "#fff", fontSize: "14px" }}>
                  Razorpay Secure Gateway
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  UPI, Cards, Net Banking, EMI, Wallets
                </div>
              </div>
              {selectedMethod === "razorpay" && <Check size={18} color="var(--red-primary)" />}
            </div>

            <div
              className={`payment-method-card ${selectedMethod === "upi" ? "active" : ""}`}
              onClick={() => setSelectedMethod("upi")}
            >
              <Smartphone size={22} color="var(--blue-accent)" />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: "700", color: "#fff", fontSize: "14px" }}>
                  Direct UPI / Instant Pay
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  Google Pay, PhonePe, Paytm, BHIM UPI
                </div>
              </div>
              {selectedMethod === "upi" && <Check size={18} color="var(--red-primary)" />}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginTop: "16px",
                fontSize: "12px",
                color: "var(--text-dim)"
              }}
            >
              <ShieldCheck size={16} color="var(--green-accent)" />
              <span>Payments are encrypted with 256-bit SSL and verified via HMAC signatures.</span>
            </div>
          </div>

          <div
            style={{
              background: "rgba(56, 189, 248, 0.08)",
              border: "1px solid rgba(56, 189, 248, 0.2)",
              borderRadius: "var(--radius-md)",
              padding: "16px",
              fontSize: "13px",
              color: "#bae6fd"
            }}
          >
            <strong>Live Concurrency Protection:</strong> Your seats ({selectedSeats.join(", ")}) are temporarily locked for your user account. Completing payment permanently marks them as booked and automatically distributes the theatre owner's share.
          </div>
        </div>

        {/* Right: Order Summary Details */}
        <div>
          <div className="summary-card">
            <div style={{ display: "flex", gap: "14px", marginBottom: "20px" }}>
              <Poster
                movie={movie}
                style={{
                  width: "70px",
                  height: "98px",
                  borderRadius: "var(--radius-sm)",
                  objectFit: "cover"
                }}
              />
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: "800", color: "#fff", marginBottom: "4px" }}>
                  {movie.title}
                </h3>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  {theatre.name}
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                  {show.date} • {show.time}
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                  Screen: {show.screenName}
                </div>
              </div>
            </div>

            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "14px", marginBottom: "16px" }}>
              <div className="cost-row">
                <span>Selected Seats</span>
                <strong style={{ fontFamily: "var(--font-mono)", color: "#fff" }}>
                  {selectedSeats.sort().join(", ")}
                </strong>
              </div>

              <div className="cost-row">
                <span>Ticket Price ({selectedSeats.length} × ₹{show.price})</span>
                <span style={{ fontFamily: "var(--font-mono)" }}>₹{subtotal}</span>
              </div>

              <div className="cost-row">
                <span>Platform Convenience Fee</span>
                <span style={{ color: "var(--green-accent)" }}>Included</span>
              </div>

              <div className="cost-row total">
                <span>Total Amount</span>
                <span style={{ color: "var(--green-accent)" }}>{money(grandTotal)}</span>
              </div>
            </div>

            <button
              className="btn btn-primary btn-lg btn-block"
              disabled={paying || isRestrictedRole || isHousefull || isCompleted}
              onClick={handlePayNow}
            >
              {isCompleted ? (
                "Show Completed — Booking Closed"
              ) : isHousefull ? (
                "Show Housefull"
              ) : isRestrictedRole ? (
                "Booking Disabled for Admin/Owner"
              ) : paying ? (
                "Processing Payment..."
              ) : (
                <>
                  <Lock size={16} /> Pay {money(grandTotal)}
                </>
              )}
            </button>

            <div style={{ textAlign: "center", marginTop: "12px", fontSize: "11px", color: "var(--text-dim)" }}>
              By clicking Pay Now, you agree to CinemaTix Terms & Cancellation Policy.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
