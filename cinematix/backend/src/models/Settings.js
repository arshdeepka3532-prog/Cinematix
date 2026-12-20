const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    platformFeePercent: {
      type: Number,
      default: 10,
      min: 0,
      max: 100
    },
    platformName: {
      type: String,
      default: "CinemaTix"
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  {
    timestamps: true
  }
);

// Helper to get or create singleton settings
settingsSchema.statics.getSettings = async function () {
  let settings = await this.findOne();
  if (!settings) {
    const envFee = Number(process.env.PLATFORM_FEE_PERCENT);
    const fee = !isNaN(envFee) && envFee >= 0 && envFee <= 100 ? envFee : 10;
    settings = await this.create({ platformFeePercent: fee });
  }
  return settings;
};

module.exports = mongoose.model("Settings", settingsSchema);
