const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: String,
      default: "General",
      trim: true,
    },
    rawContent: {
      type: String,
      required: true,
    },
    summary: {
      type: String,
      default: "",
    },
    keyPoints: {
      type: [String],
      default: [],
    },
    answers: {
      twoMark: { type: String, default: "" },
      fiveMark: { type: String, default: "" },
      tenMark: { type: String, default: "" },
    },
    strength: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    revisionLevel: {
      type: Number,
      default: 0, // 0=new, 1=day1, 2=day3, 3=day7, 4=mastered
    },
    nextRevisionDate: {
      type: Date,
      default: null,
    },
    revisionHistory: [
      {
        date: { type: Date, default: Date.now },
        completed: { type: Boolean, default: false },
      },
    ],
    isProcessed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Note", noteSchema);
