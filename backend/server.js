const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const notesRoutes = require("./routes/notes");
const revisionRoutes = require("./routes/revision");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Routes
app.use("/api/notes", notesRoutes);
app.use("/api/revision", revisionRoutes);

// Health check
app.get("/", (req, res) => {
  res.json({
    status: "running",
    message: "SecondBrain API is live 🧠",
    timestamp: new Date().toISOString(),
  });
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB Atlas");
    app.listen(PORT, () => {
      console.log(`🚀 SecondBrain server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  });
