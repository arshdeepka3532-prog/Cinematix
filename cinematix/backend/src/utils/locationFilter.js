const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isAllOption = (value, type) => {
  if (!value || !String(value).trim()) return true;
  const normalized = String(value).trim().toLowerCase();
  return normalized === "all" || normalized === `all ${type}`;
};

/**
 * Builds MongoDB query conditions for Theatre location filtering.
 */
const buildTheatreLocationConditions = ({ state, district, city }) => {
  const conditions = [];

  if (!isAllOption(state, "states")) {
    conditions.push({
      state: new RegExp(`^${escapeRegex(state.trim())}$`, "i")
    });
  }

  if (!isAllOption(district, "districts")) {
    conditions.push({
      district: new RegExp(`^${escapeRegex(district.trim())}$`, "i")
    });
  }

  if (!isAllOption(city, "cities")) {
    const cleanCity = escapeRegex(city.trim());
    const exactCityRegex = new RegExp(`^${cleanCity}$`, "i");
    const wordBoundaryLocationRegex = new RegExp(`\\b${cleanCity}\\b`, "i");

    conditions.push({
      $or: [
        { city: exactCityRegex },
        {
          $and: [
            { $or: [{ city: { $exists: false } }, { city: "" }, { city: null }] },
            { location: wordBoundaryLocationRegex }
          ]
        }
      ]
    });
  }

  return conditions;
};

/**
 * Checks whether a theatre object matches the requested State / District / City filters.
 */
const matchesTheatreLocation = (theatre, { state, district, city }) => {
  if (!theatre) return false;

  if (!isAllOption(state, "states")) {
    const tState = (theatre.state || "").trim().toLowerCase();
    if (!tState || tState !== state.trim().toLowerCase()) {
      return false;
    }
  }

  if (!isAllOption(district, "districts")) {
    const tDistrict = (theatre.district || "").trim().toLowerCase();
    if (!tDistrict || tDistrict !== district.trim().toLowerCase()) {
      return false;
    }
  }

  if (!isAllOption(city, "cities")) {
    const targetCity = city.trim().toLowerCase();
    const tCity = (theatre.city || "").trim().toLowerCase();
    if (tCity) {
      if (tCity !== targetCity) return false;
    } else {
      const tLoc = (theatre.location || "").trim();
      const locRegex = new RegExp(`\\b${escapeRegex(city.trim())}\\b`, "i");
      if (!tLoc || !locRegex.test(tLoc)) return false;
    }
  }

  return true;
};

module.exports = {
  escapeRegex,
  isAllOption,
  buildTheatreLocationConditions,
  matchesTheatreLocation
};
