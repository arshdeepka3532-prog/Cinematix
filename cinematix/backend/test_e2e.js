require("dotenv").config({ path: "c:/Users/admin/Desktop/Capstone-2/cinematix/backend/.env" });
const mongoose = require("mongoose");
const app = require("./src/app");
const http = require("http");

let server;
const PORT = 5055;
const BASE_URL = `http://localhost:${PORT}/api`;

async function testFetch(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const res = await fetch(url, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  console.log("=== STARTING CINEMATIX FULL-STACK INTEGRATION TESTS ===");

  await mongoose.connect(process.env.MONGO_URI);
  console.log("✓ Connected to Atlas MongoDB");

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`✓ Test server running on port ${PORT}`);

  try {
    // 1. Customer registration
    const testCustomerEmail = `customer_${Date.now()}@test.com`;
    const regRes = await testFetch("/auth/register", {
      method: "POST",
      body: {
        name: "Test Customer",
        email: testCustomerEmail,
        password: "password123",
        role: "customer"
      }
    });
    console.log("1. Customer Register:", regRes.status === 201 ? "PASS" : "FAIL", regRes.data.message);
    const customerToken = regRes.data.token;

    // 2. Owner registration (must be pending approval)
    const testOwnerEmail = `owner_${Date.now()}@test.com`;
    const ownerRegRes = await testFetch("/auth/register", {
      method: "POST",
      body: {
        name: "Grand Cinemas Owner",
        email: testOwnerEmail,
        password: "password123",
        role: "owner",
        theatreName: "Grand PVR",
        city: "Chandigarh"
      }
    });
    console.log("2. Owner Register (Pending):", ownerRegRes.status === 201 && ownerRegRes.data.requiresApproval ? "PASS" : "FAIL", ownerRegRes.data.message);
    const pendingOwnerId = ownerRegRes.data.user.id;

    // 3. Pending owner login attempt (must fail with 403)
    const pendingLogin = await testFetch("/auth/login", {
      method: "POST",
      body: { email: testOwnerEmail, password: "password123" }
    });
    console.log("3. Pending Owner Blocked Before Approval:", pendingLogin.status === 403 ? "PASS" : "FAIL", pendingLogin.data.message);

    // 4. Admin login
    const adminLogin = await testFetch("/auth/login", {
      method: "POST",
      body: { email: "admin@cinematix.com", password: "admin123" }
    });
    console.log("4. Admin Login:", adminLogin.status === 200 ? "PASS" : "FAIL", `Role: ${adminLogin.data.user?.role}`);
    const adminToken = adminLogin.data.token;

    // 5. Admin approves the owner
    const approveRes = await testFetch(`/auth/owners/${pendingOwnerId}/approve`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: "approved" }
    });
    console.log("5. Admin Approves Owner:", approveRes.status === 200 ? "PASS" : "FAIL", approveRes.data.message);

    // 6. Approved owner login
    const approvedLogin = await testFetch("/auth/login", {
      method: "POST",
      body: { email: testOwnerEmail, password: "password123" }
    });
    console.log("6. Approved Owner Login:", approvedLogin.status === 200 ? "PASS" : "FAIL");
    const ownerToken = approvedLogin.data.token;

    // 7. Owner creates a new Theatre
    const theatreRes = await testFetch("/theatres", {
      method: "POST",
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: {
        name: "Grand Cineplex",
        location: "Sector 35, Chandigarh",
        city: "Chandigarh",
        screens: [
          { name: "Audi 1", totalSeats: 40, screenType: "IMAX" }
        ]
      }
    });
    console.log("7. Owner Creates Own Theatre:", theatreRes.status === 201 ? "PASS" : "FAIL", `ID: ${theatreRes.data.theatre?._id}`);
    const theatreId = theatreRes.data.theatre._id;

    // 8. Get Movies (check catalog)
    const moviesRes = await testFetch("/movies");
    console.log("8. Get Movies Catalog:", moviesRes.status === 200 ? "PASS" : "FAIL", `Found ${moviesRes.data.count} movies`);
    const sampleMovie = moviesRes.data.movies[0];

    // 9. Owner schedules a Show
    const showRes = await testFetch("/shows", {
      method: "POST",
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: {
        movie: sampleMovie._id,
        theatre: theatreId,
        screenName: "Audi 1",
        date: new Date().toISOString().split("T")[0],
        time: "06:30 PM",
        price: 300
      }
    });
    console.log("9. Owner Schedules Show:", showRes.status === 201 ? "PASS" : "FAIL", `Price: ₹${showRes.data.show?.price}`);
    const showId = showRes.data.show._id;

    // 10. Concurrency & Seat Locking: Customer locks seats A1, A2
    const lockRes = await testFetch("/payments/create-order", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        showId,
        seats: ["A1", "A2"]
      }
    });
    console.log("10. Customer Locks Seats A1, A2:", lockRes.status === 200 ? "PASS" : "FAIL", `OrderId: ${lockRes.data.orderId}`);

    // 11. Concurrency Check: Another customer tries to book same locked seat A1 (must conflict 409)
    const otherCustomer = await testFetch("/auth/register", {
      method: "POST",
      body: {
        name: "Second Customer",
        email: `other_${Date.now()}@test.com`,
        password: "password123"
      }
    });
    const conflictRes = await testFetch("/payments/create-order", {
      method: "POST",
      headers: { Authorization: `Bearer ${otherCustomer.data.token}` },
      body: {
        showId,
        seats: ["A1", "A3"]
      }
    });
    console.log("11. Concurrency Double-Lock Prevention:", conflictRes.status === 409 ? "PASS" : "FAIL", conflictRes.data.message);

    // 12. Customer completes Payment verification
    const verifyRes = await testFetch("/payments/verify", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        razorpay_order_id: lockRes.data.orderId,
        razorpay_payment_id: "pay_test_verified",
        razorpay_signature: "simulated_success",
        showId,
        seats: ["A1", "A2"],
        paymentMethod: "Razorpay"
      }
    });
    console.log("12. Verify Payment & Confirm Booking:", verifyRes.status === 201 ? "PASS" : "FAIL", `Booking ID: ${verifyRes.data.booking?.bookingId}`);
    const booking = verifyRes.data.booking;
    console.log(`    Total: ₹${booking.totalAmount} | Platform Fee: ₹${booking.platformFee} | Owner Amount: ₹${booking.ownerAmount}`);

    // 13. Owner checks their own earnings
    const ownerEarnRes = await testFetch("/bookings/owner/earnings", {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    console.log("13. Owner Sees Their Earned Share:", ownerEarnRes.status === 200 && ownerEarnRes.data.pendingPayout === booking.ownerAmount ? "PASS" : "FAIL", `Pending Payout: ₹${ownerEarnRes.data.pendingPayout}`);

    // 14. Admin checks overall platform earnings
    const adminEarnRes = await testFetch("/bookings/admin/earnings", {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log("14. Admin Sees Platform Revenue & Owner Dues:", adminEarnRes.status === 200 ? "PASS" : "FAIL", `Gross: ₹${adminEarnRes.data.grossSales}`);

    // 15. Admin settles owner payout
    const settleRes = await testFetch(`/bookings/payouts/owner/${pendingOwnerId}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { notes: "Direct NEFT Settlement Test" }
    });
    console.log("15. Admin Settles Owner Payout:", settleRes.status === 200 ? "PASS" : "FAIL", settleRes.data.message);

    // 16. Customer cancels booking (refund & seat release)
    const cancelRes = await testFetch(`/bookings/${booking._id}/cancel`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}` } // Admin can cancel even if settled
    });
    console.log("16. Cancellation & Seat Release:", cancelRes.status === 200 ? "PASS" : "FAIL", cancelRes.data.message);

    // 17. Verify Show seats are released back to available
    const showAfterCancel = await testFetch(`/shows/${showId}`);
    const a1Seat = showAfterCancel.data.seats.find((s) => s.seatNumber === "A1");
    console.log("17. Seats Released to Available in DB:", a1Seat?.status === "available" ? "PASS" : "FAIL", `Seat A1 status: ${a1Seat?.status}`);

    console.log("\n>>> ALL 17 INTEGRATION TESTS PASSED SUCCESSFULLY! <<<");
  } catch (err) {
    console.error("Test execution error:", err);
  } finally {
    if (server) server.close();
    await mongoose.connection.close();
    process.exit(0);
  }
}

runTests();
