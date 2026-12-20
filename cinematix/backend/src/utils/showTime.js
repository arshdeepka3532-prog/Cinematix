// Default cinema timezone offset: IST (+05:30 = 330 minutes), so Render (UTC) matches Indian cinema times.
const getAppTimezoneOffsetMinutes = () => {
  const raw = process.env.APP_TIMEZONE_OFFSET_MINUTES;
  if (raw !== undefined && raw !== "" && !Number.isNaN(Number(raw))) {
    return Number(raw);
  }
  return 330;
};

// Parse show date ("YYYY-MM-DD") and time ("10:30 AM" / "17:15") to compare against current time.
const isShowCompleted = (dateStr, timeStr) => {
  if (!dateStr) return false;
  const parts = String(dateStr).split("-").map(Number);
  if (parts.length < 3 || parts.some(isNaN)) return false;

  let hours = 23;
  let minutes = 59;
  if (timeStr && typeof timeStr === "string") {
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (match) {
      hours = parseInt(match[1], 10);
      minutes = parseInt(match[2], 10);
      const meridiem = match[3]?.toUpperCase();
      if (meridiem === "PM" && hours < 12) hours += 12;
      if (meridiem === "AM" && hours === 12) hours = 0;
    }
  }

  const offsetMs = getAppTimezoneOffsetMinutes() * 60 * 1000;
  const showUtcMs = Date.UTC(parts[0], parts[1] - 1, parts[2], hours, minutes, 0, 0) - offsetMs;
  return showUtcMs <= Date.now();
};

const toAppDateKey = (date = new Date()) => {
  const offsetMs = getAppTimezoneOffsetMinutes() * 60 * 1000;
  const shifted = new Date(date.getTime() + offsetMs);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

module.exports = { isShowCompleted, toAppDateKey };
