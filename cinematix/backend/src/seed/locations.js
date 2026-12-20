// Location seed script – run with: node backend/src/seed/locations.js
// Seeds all 12 HP districts + major Indian states into MongoDB

require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const mongoose = require("mongoose");
const Location = require("../models/Location");

const locationData = [
  {
    state: "Himachal Pradesh",
    districts: [
      { name: "Bilaspur",         cities: ["Bilaspur", "Gehrwin", "Swarghat"] },
      { name: "Chamba",           cities: ["Chamba", "Dalhousie", "Khajjiar", "Bharmour"] },
      { name: "Hamirpur",         cities: ["Hamirpur", "Nadaun", "Barsar"] },
      { name: "Kangra",           cities: ["Dharamshala", "Palampur", "Baijnath", "Nurpur", "Shahpur", "Dehra"] },
      { name: "Kinnaur",          cities: ["Reckong Peo", "Sangla", "Kalpa"] },
      { name: "Kullu",            cities: ["Kullu", "Manali", "Banjar", "Anni"] },
      { name: "Lahaul & Spiti",   cities: ["Keylong", "Kaza", "Udaipur"] },
      { name: "Mandi",            cities: ["Mandi", "Sundernagar", "Jogindernagar", "Rewalsar"] },
      { name: "Shimla",           cities: ["Shimla", "Solan", "Kasauli", "Narkanda", "Rampur"] },
      { name: "Sirmaur",          cities: ["Nahan", "Paonta Sahib", "Rajgarh"] },
      { name: "Solan",            cities: ["Solan", "Baddi", "Nalagarh", "Kasauli"] },
      { name: "Una",              cities: ["Una", "Mehatpur", "Bangana"] }
    ]
  },
  {
    state: "Punjab",
    districts: [
      { name: "Amritsar",   cities: ["Amritsar", "Majitha", "Ajnala"] },
      { name: "Chandigarh", cities: ["Chandigarh"] },
      { name: "Jalandhar",  cities: ["Jalandhar", "Phagwara", "Nakodar"] },
      { name: "Ludhiana",   cities: ["Ludhiana", "Khanna", "Samrala"] },
      { name: "Patiala",    cities: ["Patiala", "Nabha", "Rajpura"] },
      { name: "Mohali",     cities: ["Mohali", "Kharar", "Derabassi"] },
      { name: "Bathinda",   cities: ["Bathinda", "Mansa", "Rampura Phul"] },
      { name: "Gurdaspur",  cities: ["Gurdaspur", "Pathankot", "Batala"] }
    ]
  },
  {
    state: "Delhi",
    districts: [
      { name: "New Delhi",          cities: ["Connaught Place", "Dwarka", "Rohini"] },
      { name: "South Delhi",        cities: ["Saket", "Hauz Khas", "Greater Kailash"] },
      { name: "North Delhi",        cities: ["Model Town", "Civil Lines", "Pitampura"] },
      { name: "East Delhi",         cities: ["Laxmi Nagar", "Preet Vihar", "Mayur Vihar"] },
      { name: "West Delhi",         cities: ["Rajouri Garden", "Janakpuri", "Punjabi Bagh"] },
      { name: "Central Delhi",      cities: ["Karol Bagh", "Paharganj", "Daryaganj"] }
    ]
  },
  {
    state: "Maharashtra",
    districts: [
      { name: "Mumbai",       cities: ["Andheri", "Bandra", "Dadar", "Borivali", "Thane"] },
      { name: "Pune",         cities: ["Pune", "Pimpri-Chinchwad", "Hadapsar", "Kothrud"] },
      { name: "Nagpur",       cities: ["Nagpur", "Wardha", "Amravati"] },
      { name: "Aurangabad",   cities: ["Aurangabad", "Jalna", "Nanded"] },
      { name: "Nashik",       cities: ["Nashik", "Trimbakeshwar", "Igatpuri"] }
    ]
  },
  {
    state: "Karnataka",
    districts: [
      { name: "Bangalore Urban",  cities: ["Bangalore", "Whitefield", "Electronic City", "Jayanagar"] },
      { name: "Mysuru",           cities: ["Mysore", "Nanjangud", "Hunsur"] },
      { name: "Hubli-Dharwad",    cities: ["Hubli", "Dharwad"] },
      { name: "Mangaluru",        cities: ["Mangalore", "Udupi", "Puttur"] },
      { name: "Belagavi",         cities: ["Belgaum", "Chikodi", "Dharwad"] }
    ]
  },
  {
    state: "Tamil Nadu",
    districts: [
      { name: "Chennai",    cities: ["Chennai", "Tambaram", "Avadi", "Ambattur"] },
      { name: "Coimbatore", cities: ["Coimbatore", "Tirupur", "Pollachi"] },
      { name: "Madurai",    cities: ["Madurai", "Dindigul", "Sivakasi"] },
      { name: "Salem",      cities: ["Salem", "Namakkal", "Attur"] },
      { name: "Tiruchirappalli", cities: ["Trichy", "Srirangam", "Lalgudi"] }
    ]
  },
  {
    state: "Uttar Pradesh",
    districts: [
      { name: "Lucknow",    cities: ["Lucknow", "Chinhat", "Gomti Nagar"] },
      { name: "Agra",       cities: ["Agra", "Firozabad", "Mathura"] },
      { name: "Varanasi",   cities: ["Varanasi", "Mirzapur", "Jaunpur"] },
      { name: "Kanpur",     cities: ["Kanpur", "Unnao", "Bhognipur"] },
      { name: "Prayagraj",  cities: ["Prayagraj", "Phulpur", "Kaushambi"] },
      { name: "Noida",      cities: ["Noida", "Greater Noida", "Dadri"] }
    ]
  },
  {
    state: "Rajasthan",
    districts: [
      { name: "Jaipur",     cities: ["Jaipur", "Sanganer", "Amber"] },
      { name: "Jodhpur",    cities: ["Jodhpur", "Pali", "Barmer"] },
      { name: "Udaipur",    cities: ["Udaipur", "Nathdwara", "Chittorgarh"] },
      { name: "Kota",       cities: ["Kota", "Bundi", "Baran"] },
      { name: "Bikaner",    cities: ["Bikaner", "Nokha", "Sri Ganganagar"] }
    ]
  },
  {
    state: "Gujarat",
    districts: [
      { name: "Ahmedabad",  cities: ["Ahmedabad", "Gandhinagar", "Sanand"] },
      { name: "Surat",      cities: ["Surat", "Sachin", "Olpad"] },
      { name: "Vadodara",   cities: ["Vadodara", "Karjan", "Padra"] },
      { name: "Rajkot",     cities: ["Rajkot", "Gondal", "Jetpur"] }
    ]
  },
  {
    state: "West Bengal",
    districts: [
      { name: "Kolkata",    cities: ["Kolkata", "Howrah", "Salt Lake", "New Town"] },
      { name: "Siliguri",   cities: ["Siliguri", "Darjeeling", "Jalpaiguri"] },
      { name: "Durgapur",   cities: ["Durgapur", "Asansol", "Bankura"] }
    ]
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    for (const data of locationData) {
      await Location.findOneAndUpdate(
        { state: data.state },
        { $set: { districts: data.districts } },
        { upsert: true }
      );
      console.log(`✅ Seeded: ${data.state}`);
    }

    console.log("\n🎉 Location seeding complete!");
    console.log(`Total states: ${locationData.length}`);
  } catch (err) {
    console.error("Seed error:", err);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
