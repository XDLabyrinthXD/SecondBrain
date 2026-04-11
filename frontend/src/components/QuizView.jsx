import { useState } from "react";
import { 
  HiOutlinePlay, 
  HiOutlineCheckCircle, 
  HiOutlineAcademicCap,
  HiOutlineLightBulb,
  HiOutlineSparkles,
  HiOutlineArrowPath
} from "react-icons/hi2";
import { getQuiz, submitQuiz } from "../api/api";
import LoadingSpinner from "./LoadingSpinner";
import toast from "react-hot-toast";

export default function QuizView({ noteId, onProgressUpdate }) {
  const [status, setStatus] = useState("idle"); // idle | loading | active | grading | result
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  async function startQuiz() {
    setStatus("loading");
    try {
      const data = await getQuiz(noteId);
      setQuestions(data);
      setAnswers(new Array(data.length).fill(""));
      setStatus("active");
    } catch (err) {
      toast.error("Failed to generate quiz questions.");
      setStatus("idle");
    }
  }

  async function handleSubmit() {
    if (answers.some(a => !a.trim())) {
      toast.error("Please answer all questions before submitting.");
      return;
    }

    setStatus("grading");
    try {
      const data = await submitQuiz(noteId, { questions, userAnswers: answers });
      setResult(data);
      setStatus("result");
      if (onProgressUpdate) onProgressUpdate(data.updatedStats);
      toast.success(data.message);
    } catch (err) {
      toast.error("Failed to grade quiz.");
      setStatus("active");
    }
  }

  const handleAnswerChange = (index, value) => {
    const newAnswers = [...answers];
    newAnswers[index] = value;
    setAnswers(newAnswers);
  };

  if (status === "loading") return <LoadingSpinner text="Generating your personalized quiz..." />;
  if (status === "grading") return <LoadingSpinner text="Your AI Tutor is grading your answers..." />;

  if (status === "idle") {
    return (
      <div className="card animate-fade-in" style={{ textAlign: "center", padding: "3rem" }}>
        <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>🎓</div>
        <h3>Test Your Knowledge</h3>
        <p style={{ color: "var(--text-secondary)", marginBottom: "2rem", maxWidth: "450px", margin: "0 auto 2rem" }}>
          Interactive AI-powered quiz tailored to these notes. Completing it successfully 
          will automatically level up your revision status!
        </p>
        <button className="btn btn-primary btn-lg" onClick={startQuiz}>
          <HiOutlinePlay /> Start Quiz
        </button>
      </div>
    );
  }

  if (status === "active") {
    return (
      <div className="animate-fade-in">
        <div className="section-header">
          <div className="section-title">
            <HiOutlineAcademicCap /> Active Quiz Session
          </div>
          <span className="badge badge-purple">{questions.length} Questions</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {questions.map((q, i) => (
            <div key={q.id} className="card" style={{ padding: "1.5rem" }}>
              <div style={{ fontWeight: 600, marginBottom: "0.75rem", fontSize: "1.05rem" }}>
                {i + 1}. {q.question}
              </div>
              <textarea
                className="form-textarea"
                placeholder="Type your answer based on what you remember..."
                value={answers[i]}
                onChange={(e) => handleAnswerChange(i, e.target.value)}
                style={{ minHeight: "100px", background: "rgba(15, 23, 42, 0.3)" }}
              />
            </div>
          ))}

          <button className="btn btn-primary btn-lg" onClick={handleSubmit} style={{ width: "100%", marginTop: "1rem" }}>
            <HiOutlineCheckCircle /> Submit Answers for AI Grading
          </button>
        </div>
      </div>
    );
  }

  if (status === "result") {
    const isPassing = result.score >= 70;
    const isCrisis = result.score < 40;

    return (
      <div className="animate-fade-in">
        <div className="card" style={{ 
          textAlign: "center", 
          padding: "2.5rem", 
          border: `2px solid ${isPassing ? "var(--accent-emerald)" : isCrisis ? "var(--accent-rose)" : "var(--accent-amber)"}`,
          background: "var(--gradient-card)",
          marginBottom: "2rem"
        }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>
            {isPassing ? "🔥" : isCrisis ? "📉" : "📚"}
          </div>
          <h2 style={{ fontSize: "2.5rem", fontWeight: 800, margin: "0.5rem 0" }}>{result.score}%</h2>
          <div style={{ fontWeight: 600, marginBottom: "1rem", color: isPassing ? "var(--accent-emerald)" : isCrisis ? "var(--accent-rose)" : "var(--accent-amber)" }}>
            {result.message}
          </div>
          <p style={{ color: "var(--text-secondary)", fontStyle: "italic" }}>
            "{result.feedback}"
          </p>
        </div>

        <div className="section-header">
          <div className="section-title"><HiOutlineLightBulb /> Detailed Feedback</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {result.grades.map((g, i) => (
            <div key={g.id} className="card" style={{ padding: "1.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                <div style={{ fontWeight: 600 }}>Q{i + 1}. {questions[i].question}</div>
                <span className="badge" style={{ background: g.score >= 7 ? "rgba(16, 185, 129, 0.2)" : "rgba(244, 63, 94, 0.2)", minWidth: "40px", textAlign: "center" }}>
                  {g.score}/10
                </span>
              </div>
              <div style={{ fontSize: "0.9rem", color: "var(--text-secondary)", background: "rgba(255,255,255,0.03)", padding: "0.75rem", borderRadius: "8px" }}>
                <strong>Tutor Feedback:</strong> {g.explanation}
              </div>
            </div>
          ))}
        </div>

        <button 
          className="btn btn-secondary btn-lg" 
          onClick={startQuiz} 
          style={{ width: "100%", marginTop: "2rem" }}
        >
          <HiOutlineArrowPath /> Retake Quiz
        </button>
      </div>
    );
  }

  return null;
}
