require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const mongoose = require("mongoose");
const Theatre = require("../models/Theatre");
const Movie = require("../models/Movie");
const Show = require("../models/Show");
const User = require("../models/User");
const Feedback = require("../models/Feedback");

const generateSeats = (totalSeats = 60) => {
  const seats = [];
  const cols = 10;
  for (let i = 0; i < totalSeats; i++) {
    const rowNumber = Math.floor(i / cols);
    const row = String.fromCharCode(65 + rowNumber);
    const seatNumber = (i % cols) + 1;
    // Pre-book ~10% of seats to display realistic availability
    const isBooked = i % 7 === 0;
    seats.push({
      seatNumber: `${row}${seatNumber}`,
      status: isBooked ? "booked" : "available",
      lockedBy: null,
      lockedUntil: null
    });
  }
  return seats;
};

const hpTheatres = [
  {
    name: "Shimla Cine Grand",
    state: "Himachal Pradesh",
    district: "Shimla",
    city: "Shimla",
    location: "Mall Road, Shimla",
    address: "Opposite Town Hall, The Mall, Shimla, HP 171001",
    screens: [
      { name: "Audi 1 (Dolby Atmos)", totalSeats: 60, screenType: "Dolby Atmos" },
      { name: "Audi 2 (4K Laser)", totalSeats: 80, screenType: "2D" }
    ]
  },
  {
    name: "Dharamshala Mountain Cinemas",
    state: "Himachal Pradesh",
    district: "Kangra",
    city: "Dharamshala",
    location: "Kotwali Bazaar, Dharamshala",
    address: "Near Cricket Stadium, Dharamshala, Kangra, HP 176215",
    screens: [
      { name: "Screen 1 - 4DX", totalSeats: 70, screenType: "4DX" },
      { name: "Screen 2 - Atmos", totalSeats: 60, screenType: "2D" }
    ]
  },
  {
    name: "Manali Alpine Multiplex",
    state: "Himachal Pradesh",
    district: "Kullu",
    city: "Manali",
    location: "Model Town, Manali",
    address: "Near Circuit House Road, Manali, Kullu, HP 175131",
    screens: [
      { name: "Screen 1 (Laser 3D)", totalSeats: 60, screenType: "3D" }
    ]
  },
  {
    name: "Solan Valley Cineplex",
    state: "Himachal Pradesh",
    district: "Solan",
    city: "Solan",
    location: "Mall Road, Solan",
    address: "Upper Bazaar, Solan, HP 173212",
    screens: [
      { name: "Screen 1", totalSeats: 60, screenType: "2D" }
    ]
  },
  {
    name: "Mandi Heritage Cinema",
    state: "Himachal Pradesh",
    district: "Mandi",
    city: "Mandi",
    location: "Seri Bazaar, Mandi",
    address: "Near Indira Market, Mandi, HP 175001",
    screens: [
      { name: "Audi 1", totalSeats: 60, screenType: "2D" }
    ]
  },
  {
    name: "Hamirpur Cine Dome",
    state: "Himachal Pradesh",
    district: "Hamirpur",
    city: "Hamirpur",
    location: "Main Chowk, Hamirpur",
    address: "Gandhi Chowk, Hamirpur, HP 177001",
    screens: [
      { name: "Main Hall", totalSeats: 60, screenType: "2D" }
    ]
  },
  {
    name: "Bilaspur Lakeview Cinemas",
    state: "Himachal Pradesh",
    district: "Bilaspur",
    city: "Bilaspur",
    location: "Lake Road, Bilaspur",
    address: "Near Govind Sagar, Bilaspur, HP 174001",
    screens: [
      { name: "Screen 1", totalSeats: 60, screenType: "2D" }
    ]
  },
  {
    name: "Una Royal Multiplex",
    state: "Himachal Pradesh",
    district: "Una",
    city: "Una",
    location: "Rotary Chowk, Una",
    address: "Chandigarh Road, Una, HP 174303",
    screens: [
      { name: "Audi 1", totalSeats: 60, screenType: "2D" }
    ]
  },
  {
    name: "Chamba Pine View Cinema",
    state: "Himachal Pradesh",
    district: "Chamba",
    city: "Chamba",
    location: "Chaugan, Chamba",
    address: "Court Road, Chamba, HP 176310",
    screens: [
      { name: "Screen 1", totalSeats: 60, screenType: "2D" }
    ]
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for HP Theatres & Shows Seeding");

    // 1. Find or pick owner user
    const owner = await User.findOne({ role: "owner" }) || await User.findOne({ role: "admin" });
    const ownerId = owner ? owner._id : null;

    // 2. Update existing theatres to have state and district
    const existing = await Theatre.find({});
    for (const t of existing) {
      if (t.name.includes("HIMACHAL") || (t.location && t.location.includes("H.P"))) {
        t.state = "Himachal Pradesh";
        t.district = "Shimla";
        t.city = "Shimla";
      } else if (t.city === "Ludhiana" || (t.location && t.location.includes("Ludhiana"))) {
        t.state = "Punjab";
        t.district = "Ludhiana";
      } else if (t.city === "Chandigarh" || (t.location && t.location.includes("Chandigarh"))) {
        t.state = "Punjab";
        t.district = "Chandigarh";
      } else {
        t.state = "Punjab";
        t.district = "Chandigarh";
      }
      t.approvalStatus = "approved";
      t.status = "active";
      await t.save();
    }
    console.log(`✅ Updated ${existing.length} existing theatres with states & districts`);

    // 3. Upsert HP Theatres
    const allTheatres = [...existing];
    for (const data of hpTheatres) {
      let t = await Theatre.findOne({ name: data.name });
      if (!t) {
        t = await Theatre.create({
          ...data,
          owner: ownerId,
          approvalStatus: "approved",
          status: "active"
        });
        console.log(`✅ Created HP Theatre: ${t.name} in ${t.district}, ${t.state}`);
      } else {
        t.state = data.state;
        t.district = data.district;
        t.city = data.city;
        t.location = data.location;
        t.approvalStatus = "approved";
        t.status = "active";
        await t.save();
        console.log(`✅ Refreshed HP Theatre: ${t.name}`);
      }
      allTheatres.push(t);
    }

    // 4. Fetch movies to create shows
    const movies = await Movie.find({});
    console.log(`Found ${movies.length} movies to attach shows`);

    // Date keys for next 7 days (YYYY-MM-DD)
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      dates.push(`${y}-${m}-${day}`);
    }

    const showTimes = ["10:30 AM", "01:45 PM", "05:15 PM", "08:45 PM"];
    let showsCreated = 0;

    // Attach shows to HP theatres for the first 4 movies
    const featuredMovies = movies.slice(0, 6);

    for (const theatre of allTheatres) {
      const screen = theatre.screens?.[0] || { name: "Screen 1", totalSeats: 60 };
      const screenName = screen.name;

      for (const movie of featuredMovies) {
        for (const date of dates.slice(0, 4)) {
          // Check if show already exists
          const existingShow = await Show.findOne({
            theatre: theatre._id,
            movie: movie._id,
            date
          });

          if (!existingShow) {
            const time = showTimes[Math.floor(Math.random() * showTimes.length)];
            await Show.create({
              movie: movie._id,
              theatre: theatre._id,
              screenName,
              date,
              time,
              price: Math.floor(Math.random() * 80) + 180, // ₹180 - ₹260
              seats: generateSeats(screen.totalSeats || 60)
            });
            showsCreated++;
          }
        }
      }
    }

    console.log(`🎉 Created ${showsCreated} new scheduled shows across HP & partner cinemas!`);

    // 5. Seed sample customer feedback if none exists
    const feedbackCount = await Feedback.countDocuments({});
    if (feedbackCount === 0) {
      const customer = await User.findOne({ role: "customer" }) || owner;
      if (customer) {
        await Feedback.create([
          {
            user: customer._id,
            overallRating: 5,
            bookingRating: 5,
            paymentRating: 5,
            platformRating: 5,
            category: "General",
            comment: "CinemaTix makes booking tickets across Himachal Pradesh smooth and hassle-free! Love the clear seat maps and fast payments."
          },
          {
            user: customer._id,
            overallRating: 4,
            bookingRating: 5,
            paymentRating: 4,
            platformRating: 5,
            category: "Booking",
            comment: "Seat locking feature is wonderful. It prevents double-booking while you are completing payment."
          },
          {
            user: customer._id,
            overallRating: 5,
            bookingRating: 5,
            paymentRating: 5,
            platformRating: 5,
            category: "App UI",
            comment: "The BookMyShow dark cinema aesthetic with high-definition trailers is incredible!"
          }
        ]);
        console.log("✅ Seeded sample customer feedback reviews for Admin Dashboard!");
      }
    }

  } catch (err) {
    console.error("Seeding error:", err);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  }
}

seed();
