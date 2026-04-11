const express = require("express");
const router = express.Router();
const Note = require("../models/Note");
const {
  calculateStrength,
  getRevisionStatus,
  isDueForRevision,
} = require("../services/revisionService");

/**
 * GET /api/revision/today?userId=xxx
 * Get all notes due for revision today
 */
router.get("/today", async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    const now = new Date();
    now.setHours(23, 59, 59, 999); // End of today

    const notes = await Note.find({
      userId,
      nextRevisionDate: { $lte: now },
      revisionLevel: { $lt: 4 }, // Not yet mastered
    })
      .select("title subject revisionLevel nextRevisionDate createdAt revisionHistory")
      .sort({ nextRevisionDate: 1 });

    const dueNotes = notes.map((note) => {
      const noteObj = note.toObject();
      const lastRevisionDate =
        note.revisionHistory?.length > 0
          ? note.revisionHistory[note.revisionHistory.length - 1].date
          : note.createdAt;

      noteObj.strength = calculateStrength(note.revisionLevel, lastRevisionDate);
      noteObj.revisionStatus = getRevisionStatus(note.revisionLevel);
      return noteObj;
    });

    res.json(dueNotes);
  } catch (err) {
    console.error("Get Today's Revisions Error:", err.message);
    res.status(500).json({ error: "Failed to fetch revisions" });
  }
});

/**
 * GET /api/revision/stats?userId=xxx
 * Get revision statistics for dashboard
 */
router.get("/stats", async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    const allNotes = await Note.find({ userId });

    const now = new Date();
    now.setHours(23, 59, 59, 999);

    let totalNotes = allNotes.length;
    let mastered = 0;
    let dueToday = 0;
    let weakTopics = 0;
    let totalStrength = 0;

    const subjectStats = {};

    allNotes.forEach((note) => {
      const lastRevisionDate =
        note.revisionHistory?.length > 0
          ? note.revisionHistory[note.revisionHistory.length - 1].date
          : note.createdAt;

      const strength = calculateStrength(note.revisionLevel, lastRevisionDate);
      totalStrength += strength;

      // Count mastered
      if (note.revisionLevel >= 4) {
        mastered++;
      }

      // Count due today
      if (
        note.nextRevisionDate &&
        new Date(note.nextRevisionDate) <= now &&
        note.revisionLevel < 4
      ) {
        dueToday++;
      }

      // Count weak (strength < 40)
      if (strength < 40 && note.revisionLevel < 4) {
        weakTopics++;
      }

      // Subject-wise stats
      const subject = note.subject || "General";
      if (!subjectStats[subject]) {
        subjectStats[subject] = {
          count: 0,
          totalStrength: 0,
          mastered: 0,
        };
      }
      subjectStats[subject].count++;
      subjectStats[subject].totalStrength += strength;
      if (note.revisionLevel >= 4) {
        subjectStats[subject].mastered++;
      }
    });

    // Calculate averages for subjects
    const subjects = Object.entries(subjectStats).map(([name, stats]) => ({
      name,
      count: stats.count,
      avgStrength: Math.round(stats.totalStrength / stats.count),
      mastered: stats.mastered,
    }));

    res.json({
      totalNotes,
      mastered,
      dueToday,
      weakTopics,
      avgStrength: totalNotes > 0 ? Math.round(totalStrength / totalNotes) : 0,
      subjects,
    });
  } catch (err) {
    console.error("Get Stats Error:", err.message);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

module.exports = router;
