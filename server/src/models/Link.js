const mongoose = require("mongoose");

const C = [
  "social",
  "tools",
  "photography",
  "Internet",
  "shopping and food",
  "games",
  "travel",
  "lifestyle and health",
  "office",
  "finance",
  "education",
  "info and reading",
  "others",
];

const linkSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    rawLink: { type: String, required: true, trim: true },
    normalizedKey: { type: String, trim: true, lowercase: true, index: true },
    category: { type: String, enum: C, default: "others" },
    description: { type: String, trim: true, default: "" },
    note: { type: String, trim: true, default: "" },
    tags: { type: [String], default: [] },
    favicon: { type: String, trim: true, default: "" },
    isPinned: { type: Boolean, default: false },
    clickCount: { type: Number, default: 0 },
    lastOpenedAt: { type: Date, default: null },
    healthStatus: {
      type: String,
      enum: ["LIVE", "DEAD", "BLOCKED", "UNCHECKED"],
      default: "UNCHECKED",
    },
    statusCode: { type: Number, default: null },
    lastCheckedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const Link = mongoose.models.Link || mongoose.model("Link", linkSchema);

module.exports = { Link, C, linkSchema };