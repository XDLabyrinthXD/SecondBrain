# 🧠 SecondBrain — AI-Powered Study Companion

**SecondBrain** is a high-performance study platform designed to help students maximize knowledge retention and excel in exams. By combining **Google's Gemini AI** with the **Ebbinghaus Forgetting Curve**, SecondBrain transforms raw notes into a structured learning journey.

---

## 🚀 Key Features

- **Gemini-Powered Summarization**: Instantly turns long, messy notes or PDFs into concise, readable summaries.
- **Exam-Ready Answers**: Generates structured answers in 2-mark, 5-mark, and 10-mark formats, tailored to typical academic standards.
- **AI Interactive Quizzes**: Challenge yourself with dynamically generated open-ended questions. Your answers are graded by an AI Tutor with specific feedback.
- **Smart Revision Scheduler**: Implements the Ebbinghaus Forgetting Curve to tell you exactly *when* to revise a topic before you forget it.
- **Dynamic Dashboard**: Track your "Memory Retention Strength," identify "Weak Topics," and manage your daily revision tasks in one glassmorphic interface.

---

## 🔬 How It Works (The Science)

### The Ebbinghaus Forgetting Curve
The human brain forgets information at an exponential rate. SecondBrain counters this using **Spaced Repetition**.

- **Stability Factor ($S$)**: Every time you revise, the "Stability" of that memory increases. 
- **The Formula**: We calculate your current retention strength using:
  $$Retention = e^{-t / S}$$
  *(where t is time elapsed and S increases from 1 to 14 days with each review)*.
- **The Schedule**: SecondBrain schedules reviews at increasing intervals:
  - **Level 1**: After 1 Day
  - **Level 2**: After 3 Days
  - **Level 3**: After 7 Days
  - **Level 4**: After 14 Days (Mastered!)

### The AI Engine (Google Gemini)
The project uses the **Gemini 2.5 Flash** model to ensure lightning-fast processing while staying within free tier quotas. 
- **Sequential Processing**: Tasks are consolidated into a single pass to stay within rate limits.
- **AI Tutor**: The grading engine doesn't just check keywords; it understands the *intent* of your answers compared to your source notes.

---

## 🛠️ Tech Stack

- **Frontend**: React.js (Vite), React Router, Axios, Recharts (for progress analytics), Framer Motion (animations).
- **Backend**: Node.js, Express.js, MongoDB (Atlas), Mongoose.
- **AI**: Google Generative AI (Gemini SDK).
- **File Handling**: Multer & pdf-parse for extracting text from study documents.

---

## ⚙️ Installation & Setup

### 1. Prerequisites
- Node.js installed on your machine.
- A MongoDB Atlas cluster (Free Tier is fine).
- A Google AI Studio API Key.

### 2. Environment Variables
Create a `.env` file in the `backend` folder:
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_google_gemini_key
```

### 3. Running the Project

Open **two** separate terminal windows:

#### **Terminal 1: Backend**
```bash
cd backend
npm install
npm run dev
```

#### **Terminal 2: Frontend**
```bash
cd frontend
npm install
npm run dev
```

The app will be running at `http://localhost:5173`.

---

## 🌐 Deployment Notes

> [!WARNING]
> **Render Free Tier Inactivity**: Since the backend is hosted on Render's free tier, the instance will spin down after some time of inactivity. 
> - If you encounter a **Timeout Error** or **AI Summary Error** on the first try, the server is likely waking up. 
> - If it stays stuck, you may need to manually click **"Manual Deploy"** in the Render dashboard to restart the AI service.

---

## 📁 Folder Structure

```text
SecondBrain/
├── backend/            # Express Server & AI Services
│   ├── models/         # Mongoose Schemas
│   ├── routes/         # API Endpoints (Notes, Quizzes, Revision)
│   ├── services/       # Core Logic (AI, PDF Parsing, Ebbinghaus)
│   └── uploads/        # Temporary storage for PDF parsing
├── frontend/           # Vite + React UI
│   ├── src/
│   │   ├── components/ # Reusable UI Components
│   │   ├── pages/      # Dashboard, Upload, Note View
│   │   └── api/        # Axios configurations
└── README.md           # Documentation
```

---

## 🏆 Hackathon Submission Notes
This project was built for a solo hackathon with a focus on **Real-World Impact**. By focusing on actual memory science (Ebbinghaus) rather than just "chatting with documents," SecondBrain provides a tangible tool for academic success.

**Developed by Antigravity (Powered by Google DeepMind)** 🚀
