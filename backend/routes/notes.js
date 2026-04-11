const express = require("express");
const router = express.Router();
const Note = require("../models/Note");
const upload = require("../middleware/upload");
const {
  processNotes,
  generateQuiz,
  gradeQuiz,
} = require("../services/aiService");
const { extractTextFromPDF } = require("../services/pdfService");
const {
  getNextRevisionDate,
  calculateStrength,
  completeRevision,
  getRevisionStatus,
} = require("../services/revisionService");

/**
 * POST /api/notes
 * Create a new note from text input
 */
router.post("/", async (req, res) => {
  try {
    const { userId, title, subject, content } = req.body;

    if (!userId || !title || !content) {
      return res.status(400).json({
        error: "userId, title, and content are required",
      });
    }

    // Process with AI first (synchronous - wait for results)
    const { summary, keyPoints, answers } = await processNotes(
      content.trim(),
      title.trim()
    );

    // Create note with AI-processed content
    const note = new Note({
      userId,
      title: title.trim(),
      subject: subject?.trim() || "General",
      rawContent: content.trim(),
      summary,
      keyPoints,
      answers,
      isProcessed: true,
      nextRevisionDate: getNextRevisionDate(0),
      revisionLevel: 0,
      revisionHistory: [{ date: new Date(), completed: true }],
    });

    await note.save();
    console.log(`✅ Note "${title}" created and processed`);

    res.status(201).json({
      message: "Note created and processed!",
      note: {
        _id: note._id,
        title: note.title,
        subject: note.subject,
        isProcessed: true,
      },
    });
  } catch (err) {
    console.error("Create Note Error:", err.message);
    res.status(500).json({ error: "Failed to create note" });
  }
});

/**
 * POST /api/notes/upload
 * Create a new note from PDF upload
 */
router.post("/upload", upload.single("pdf"), async (req, res) => {
  try {
    const { userId, title, subject } = req.body;

    if (!userId || !title || !req.file) {
      return res.status(400).json({
        error: "userId, title, and PDF file are required",
      });
    }

    // Extract text from PDF
    const { text, pages } = await extractTextFromPDF(req.file.buffer);

    // Process with AI first (synchronous)
    const { summary, keyPoints, answers } = await processNotes(
      text,
      title.trim()
    );

    // Create note with AI content
    const note = new Note({
      userId,
      title: title.trim(),
      subject: subject?.trim() || "General",
      rawContent: text,
      summary,
      keyPoints,
      answers,
      isProcessed: true,
      nextRevisionDate: getNextRevisionDate(0),
      revisionLevel: 0,
      revisionHistory: [{ date: new Date(), completed: true }],
    });

    await note.save();
    console.log(`✅ PDF Note "${title}" processed (${pages} pages)`);

    res.status(201).json({
      message: `PDF uploaded and processed (${pages} pages)!`,
      note: {
        _id: note._id,
        title: note.title,
        subject: note.subject,
        pages,
        isProcessed: true,
      },
    });
  } catch (err) {
    console.error("PDF Upload Error:", err.message);
    res.status(500).json({ error: "Failed to process PDF: " + err.message });
  }
});

/**
 * GET /api/notes?userId=xxx
 * Get all notes for a user
 */
router.get("/", async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    const notes = await Note.find({ userId })
      .select("-rawContent") // Don't send full content in list view
      .sort({ createdAt: -1 });

    // Update strength dynamically for each note
    const notesWithStrength = notes.map((note) => {
      const noteObj = note.toObject();
      const lastRevisionDate =
        note.revisionHistory?.length > 0
          ? note.revisionHistory[note.revisionHistory.length - 1].date
          : note.createdAt;

      noteObj.strength = calculateStrength(note.revisionLevel, lastRevisionDate);
      noteObj.revisionStatus = getRevisionStatus(note.revisionLevel);
      return noteObj;
    });

    res.json(notesWithStrength);
  } catch (err) {
    console.error("Get Notes Error:", err.message);
    res.status(500).json({ error: "Failed to fetch notes" });
  }
});

/**
 * GET /api/notes/:id
 * Get a single note with all details
 */
router.get("/:id", async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ error: "Note not found" });
    }

    const noteObj = note.toObject();
    const lastRevisionDate =
      note.revisionHistory?.length > 0
        ? note.revisionHistory[note.revisionHistory.length - 1].date
        : note.createdAt;

    noteObj.strength = calculateStrength(note.revisionLevel, lastRevisionDate);
    noteObj.revisionStatus = getRevisionStatus(note.revisionLevel);

    res.json(noteObj);
  } catch (err) {
    console.error("Get Note Error:", err.message);
    res.status(500).json({ error: "Failed to fetch note" });
  }
});

/**
 * PATCH /api/notes/:id/revise
 * Mark a note as revised
 */
router.patch("/:id/revise", async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ error: "Note not found" });
    }

    const { newLevel, nextRevisionDate, strength } = completeRevision(
      note.revisionLevel
    );

    note.revisionLevel = newLevel;
    note.nextRevisionDate = nextRevisionDate;
    note.strength = strength;
    note.revisionHistory.push({ date: new Date(), completed: true });

    await note.save();

    res.json({
      message: `Revision completed! Level: ${getRevisionStatus(newLevel)}`,
      note: {
        _id: note._id,
        revisionLevel: newLevel,
        revisionStatus: getRevisionStatus(newLevel),
        nextRevisionDate,
        strength,
      },
    });
  } catch (err) {
    console.error("Revise Note Error:", err.message);
    res.status(500).json({ error: "Failed to update revision" });
  }
});

/**
 * DELETE /api/notes/:id
 * Delete a note
 */
router.delete("/:id", async (req, res) => {
  try {
    const note = await Note.findByIdAndDelete(req.params.id);

    if (!note) {
      return res.status(404).json({ error: "Note not found" });
    }

    res.json({ message: "Note deleted successfully" });
  } catch (err) {
    console.error("Delete Note Error:", err.message);
    res.status(500).json({ error: "Failed to delete note" });
  }
});

/**
 * GET /api/notes/:id/quiz
 * Generate questions for a note
 */
router.get("/:id/quiz", async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ error: "Note not found" });

    const questions = await generateQuiz(note.rawContent, note.title);
    res.json(questions);
  } catch (err) {
    console.error("Quiz Route Error:", err.message);
    res.status(500).json({ error: "Failed to generate quiz" });
  }
});

/**
 * POST /api/notes/:id/quiz/grade
 * Submit answers and get a grade
 */
router.post("/:id/quiz/grade", async (req, res) => {
  try {
    const { questions, userAnswers } = req.body;
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ error: "Note not found" });

    const result = await gradeQuiz(questions, userAnswers, note.rawContent);

    // Update progress based on score
    let message = `Quiz complete! Score: ${result.score}%`;
    
    if (result.score >= 70) {
      // Good score -> Level up revision
      const { newLevel, nextRevisionDate, strength } = completeRevision(note.revisionLevel);
      note.revisionLevel = newLevel;
      note.nextRevisionDate = nextRevisionDate;
      note.strength = strength;
      note.revisionHistory.push({ date: new Date(), completed: true, type: "quiz", score: result.score });
      message += ". Excellent! You've leveled up.";
    } else if (result.score < 40) {
      // Poor score -> Penalty
      note.strength = Math.max(10, (note.strength || 100) - 30);
      note.revisionHistory.push({ date: new Date(), completed: false, type: "quiz", score: result.score });
      message += ". You should review these notes again soon.";
    } else {
      // Average score -> Just log it
      note.revisionHistory.push({ date: new Date(), completed: true, type: "quiz", score: result.score });
      message += ". Decent progress, keep it up!";
    }

    await note.save();

    res.json({
      ...result,
      message,
      updatedStats: {
        strength: note.strength,
        revisionLevel: note.revisionLevel,
        revisionStatus: getRevisionStatus(note.revisionLevel)
      }
    });
  } catch (err) {
    console.error("Grade Route Error:", err.message);
    res.status(500).json({ error: "Failed to grade quiz" });
  }
});

module.exports = router;
