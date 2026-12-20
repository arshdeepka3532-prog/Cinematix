const express = require("express");
const { getStates, getDistricts, getCities, getAll } = require("../controllers/locationController");

const router = express.Router();

// Fixed routes BEFORE wildcard
router.get("/all", getAll);
router.get("/", getStates);
router.get("/:state", getDistricts);
router.get("/:state/:district", getCities);

module.exports = router;
