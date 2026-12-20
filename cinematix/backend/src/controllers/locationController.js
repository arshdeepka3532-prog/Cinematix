const Location = require("../models/Location");
const { getCache, setCache } = require("../utils/cache");

const LOCATIONS_TTL_MS = 10 * 60 * 1000;

// GET /api/locations  → all states (names only)
const getStates = async (req, res) => {
  try {
    const locations = await Location.find({}, "state -_id").sort({ state: 1 });
    const states = locations.map((l) => l.state);
    res.json({ states });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch states" });
  }
};

// GET /api/locations/:state  → districts for that state
const getDistricts = async (req, res) => {
  try {
    const loc = await Location.findOne({ state: req.params.state });
    if (!loc) return res.status(404).json({ message: "State not found" });
    const districts = loc.districts.map((d) => d.name).sort();
    res.json({ state: loc.state, districts });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch districts" });
  }
};

// GET /api/locations/:state/:district  → cities for that district
const getCities = async (req, res) => {
  try {
    const loc = await Location.findOne({ state: req.params.state });
    if (!loc) return res.status(404).json({ message: "State not found" });
    const district = loc.districts.find((d) => d.name === req.params.district);
    if (!district) return res.status(404).json({ message: "District not found" });
    res.json({ state: loc.state, district: district.name, cities: district.cities.sort() });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch cities" });
  }
};

// GET /api/locations/all  → full hierarchy
const getAll = async (req, res) => {
  try {
    const cached = getCache("locations:all");
    if (cached) return res.json(cached);

    const locations = await Location.find({}).sort({ state: 1 }).lean();
    const payload = { locations };
    setCache("locations:all", payload, LOCATIONS_TTL_MS);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch locations" });
  }
};

module.exports = { getStates, getDistricts, getCities, getAll };
