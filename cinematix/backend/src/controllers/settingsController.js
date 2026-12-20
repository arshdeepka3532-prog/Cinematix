const Settings = require("../models/Settings");

const getSettings = async (req, res) => {
  try {
    const settings = await Settings.getSettings();
    res.status(200).json({ settings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateSettings = async (req, res) => {
  try {
    const { platformFeePercent, platformName } = req.body;
    let settings = await Settings.getSettings();

    if (platformFeePercent !== undefined) {
      const num = Number(platformFeePercent);
      if (isNaN(num) || num < 0 || num > 100) {
        return res.status(400).json({
          message: "Platform commission must be between 0% and 100%"
        });
      }
      settings.platformFeePercent = num;
    }

    if (platformName) {
      settings.platformName = platformName.trim();
    }

    settings.updatedBy = req.user._id;
    await settings.save();

    res.status(200).json({
      message: "Platform settings updated successfully",
      settings
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getSettings,
  updateSettings
};
