import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  HiOutlineTrash,
  HiOutlineCheckCircle,
  HiOutlineArrowLeft,
  HiOutlineClipboard,
  HiOutlineClock,
  HiOutlineBookOpen,
  HiOutlineAcademicCap,
  HiOutlineSparkles,
  HiOutlineCalendar,
} from "react-icons/hi2";
import { getNote, deleteNote, markRevised } from "../api/api";
import StrengthBar from "../components/StrengthBar";
import LoadingSpinner from "../components/LoadingSpinner";
import { 
  formatDate, 
  formatFutureDate, 
  getStrengthLevel, 
  copyToClipboard 
} from "../utils/helpers";
import QuizView from "../components/QuizView";
import toast from "react-hot-toast";

const TABS = [
  { id: "summary", label: "Summary", icon: <HiOutlineSparkles /> },
  { id: "2mark", label: "2 Marks", icon: <HiOutlineAcademicCap /> },
  { id: "5mark", label: "5 Marks", icon: <HiOutlineAcademicCap /> },
  { id: "10mark", label: "10 Marks", icon: <HiOutlineAcademicCap /> },
  { id: "quiz", label: "AI Quiz", icon: <HiOutlineSparkles /> },
  { id: "revision", label: "Revision", icon: <HiOutlineClock /> },
];

export default function NoteView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("summary");
  const [polling, setPolling] = useState(false);

  useEffect(() => {
    loadNote();
  }, [id]);

  // Poll for processing completion
  useEffect(() => {
    if (!note || note.isProcessed) return;

    setPolling(true);
    const interval = setInterval(async () => {
      try {
        const updated = await getNote(id);
        if (updated.isProcessed) {
          setNote(updated);
          setPolling(false);
          clearInterval(interval);
          toast.success("AI processing complete! 🎉");
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [note?.isProcessed, id]);

  async function loadNote() {
    try {
      const data = await getNote(id);
      setNote(data);
    } catch (err) {
      console.error("Load note error:", err);
      toast.error("Note not found");
      navigate("/notes");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Are you sure you want to delete this note?")) return;
    try {
      await deleteNote(id);
      toast.success("Note deleted");
      navigate("/notes");
    } catch (err) {
      toast.error("Failed to delete note");
    }
  }

  async function handleRevise() {
    try {
      const result = await markRevised(id);
      toast.success(result.message);
      loadNote();
    } catch (err) {
      toast.error("Failed to update revision");
    }
  }

  async function handleCopy(text, label) {
    await copyToClipboard(text);
    toast.success(`${label} copied!`);
  }

  if (loading) return <LoadingSpinner text="Loading note..." />;
  if (!note) return null;

  const isDue =
    note.nextRevisionDate &&
    new Date(note.nextRevisionDate) <= new Date() &&
    note.revisionLevel < 4;

  // Revision timeline data
  const revisionSteps = [
    { label: "First Study", interval: "Day 0", level: 0 },
    { label: "1st Review", interval: "After 1 day", level: 1 },
    { label: "2nd Review", interval: "After 3 days", level: 2 },
    { label: "3rd Review", interval: "After 7 days", level: 3 },
    { label: "Mastered", interval: "After 14 days", level: 4 },
  ];

  function renderTabContent() {
    if (!note.isProcessed) {
      return (
        <LoadingSpinner text="AI is processing your notes. This usually takes 15-30 seconds..." />
      );
    }

    switch (activeTab) {
      case "summary":
        return (
          <div className="animate-fade-in">
            {/* Summary */}
            <div style={{ marginBottom: "1.5rem" }}>
              <div className="section-header">
                <div className="section-title">
                  <HiOutlineSparkles /> AI Summary
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => handleCopy(note.summary, "Summary")}
                >
                  <HiOutlineClipboard /> Copy
                </button>
              </div>
              <div className="content-block">{note.summary || "Summary not available"}</div>
            </div>

            {/* Key Points */}
            {note.keyPoints?.length > 0 && (
              <div>
                <div className="section-header">
                  <div className="section-title">🎯 Key Points</div>
                  <span className="badge badge-purple">{note.keyPoints.length} points</span>
                </div>
                <ul className="key-points-list">
                  {note.keyPoints.map((point, i) => (
                    <li key={i} className="key-point-item">
                      <span className="key-point-bullet" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

      case "2mark":
        return (
          <div className="animate-fade-in" style={{ position: "relative" }}>
            <div className="section-header">
              <div className="section-title">
                <HiOutlineAcademicCap /> 2-Mark Answer
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => handleCopy(note.answers?.twoMark, "2-mark answer")}
              >
                <HiOutlineClipboard /> Copy
              </button>
            </div>
            <div className="content-block">
              {note.answers?.twoMark || "Answer not available"}
            </div>
            <div
              style={{
                marginTop: "1rem",
                padding: "0.75rem 1rem",
                background: "rgba(139, 92, 246, 0.05)",
                borderRadius: "var(--radius-sm)",
                color: "var(--text-muted)",
                fontSize: "0.8rem",
              }}
            >
              💡 <strong>Tip:</strong> 2-mark answers should be brief definitions (2-3 sentences). Write
              the key term and its meaning concisely.
            </div>
          </div>
        );

      case "5mark":
        return (
          <div className="animate-fade-in" style={{ position: "relative" }}>
            <div className="section-header">
              <div className="section-title">
                <HiOutlineAcademicCap /> 5-Mark Answer
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => handleCopy(note.answers?.fiveMark, "5-mark answer")}
              >
                <HiOutlineClipboard /> Copy
              </button>
            </div>
            <div className="content-block">
              {note.answers?.fiveMark || "Answer not available"}
            </div>
            <div
              style={{
                marginTop: "1rem",
                padding: "0.75rem 1rem",
                background: "rgba(139, 92, 246, 0.05)",
                borderRadius: "var(--radius-sm)",
                color: "var(--text-muted)",
                fontSize: "0.8rem",
              }}
            >
              💡 <strong>Tip:</strong> 5-mark answers need a definition, explanation, and 3-4 key
              points. Structure is important.
            </div>
          </div>
        );

      case "10mark":
        return (
          <div className="animate-fade-in" style={{ position: "relative" }}>
            <div className="section-header">
              <div className="section-title">
                <HiOutlineAcademicCap /> 10-Mark Answer
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => handleCopy(note.answers?.tenMark, "10-mark answer")}
              >
                <HiOutlineClipboard /> Copy
              </button>
            </div>
            <div className="content-block">
              {note.answers?.tenMark || "Answer not available"}
            </div>
            <div
              style={{
                marginTop: "1rem",
                padding: "0.75rem 1rem",
                background: "rgba(139, 92, 246, 0.05)",
                borderRadius: "var(--radius-sm)",
                color: "var(--text-muted)",
                fontSize: "0.8rem",
              }}
            >
              💡 <strong>Tip:</strong> 10-mark answers require comprehensive coverage: definition,
              explanation, features/characteristics, advantages, and a conclusion.
            </div>
          </div>
        );

      case "revision":
        return (
          <div className="animate-fade-in">
            {/* Current Status */}
            <div className="card" style={{ marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>Memory Retention</div>
                  <div style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                    Based on Ebbinghaus Forgetting Curve
                  </div>
                </div>
                <span
                  className={`badge ${
                    note.revisionLevel >= 4
                      ? "badge-emerald"
                      : note.revisionLevel >= 2
                      ? "badge-cyan"
                      : "badge-amber"
                  }`}
                >
                  {note.revisionStatus}
                </span>
              </div>
              <StrengthBar strength={note.strength} />

              <div
                style={{
                  display: "flex",
                  gap: "1.5rem",
                  marginTop: "1rem",
                  flexWrap: "wrap",
                }}
              >
                <div className="note-info-item">
                  <HiOutlineCalendar />
                  Next: {note.nextRevisionDate ? formatFutureDate(note.nextRevisionDate) : "Mastered ✨"}
                </div>
                <div className="note-info-item">
                  <HiOutlineBookOpen />
                  Reviews: {note.revisionHistory?.length || 0}
                </div>
              </div>
            </div>

            {/* Revision Timeline */}
            <div className="section-header">
              <div className="section-title">📅 Revision Timeline</div>
            </div>
            <div className="revision-timeline">
              {revisionSteps.map((step) => {
                const isCompleted = note.revisionLevel > step.level;
                const isCurrent = note.revisionLevel === step.level;
                return (
                  <div
                    key={step.level}
                    className={`revision-step ${isCompleted ? "completed" : ""} ${
                      isCurrent ? "current" : ""
                    }`}
                  >
                    <div className="revision-step-title">{step.label}</div>
                    <div className="revision-step-date">{step.interval}</div>
                  </div>
                );
              })}
            </div>

            {/* Revise Button */}
            {isDue && note.revisionLevel < 4 && (
              <button
                className="btn btn-primary btn-lg"
                onClick={handleRevise}
                style={{ width: "100%", marginTop: "1.5rem" }}
              >
                <HiOutlineCheckCircle /> Mark as Revised
              </button>
            )}
          </div>
        );

      case "quiz":
        return (
          <div className="animate-fade-in">
            <QuizView 
              noteId={id} 
              onProgressUpdate={(updatedStats) => {
                setNote(prev => ({ ...prev, ...updatedStats }));
              }} 
            />
          </div>
        );

      default:
        return null;
    }
  }

  return (
    <div className="animate-fade-in">
      {/* Back Button */}
      <button
        className="btn btn-ghost"
        onClick={() => navigate(-1)}
        style={{ marginBottom: "1rem" }}
      >
        <HiOutlineArrowLeft /> Back
      </button>

      {/* Note Header */}
      <div className="note-view-header">
        <div>
          <div className="note-view-title">{note.title}</div>
        </div>
        <div className="note-view-actions">
          {isDue && (
            <button className="btn btn-success" onClick={handleRevise}>
              <HiOutlineCheckCircle /> Revise Now
            </button>
          )}
          <button className="btn btn-danger" onClick={handleDelete}>
            <HiOutlineTrash /> Delete
          </button>
        </div>
      </div>

      {/* Note Info */}
      <div className="note-view-info">
        <div className="note-info-item">
          <HiOutlineBookOpen />
          {note.subject}
        </div>
        <div className="note-info-item">
          <HiOutlineClock />
          Added {formatDate(note.createdAt)}
        </div>
        <div className="note-info-item">
          <span
            className={`strength-label ${getStrengthLevel(note.strength)}`}
          >
            🧠 {note.strength}% retention
          </span>
        </div>
        {!note.isProcessed && (
          <span className="badge badge-amber">⏳ AI Processing...</span>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs" id="note-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
            id={`tab-${tab.id}`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {renderTabContent()}
    </div>
  );
}
