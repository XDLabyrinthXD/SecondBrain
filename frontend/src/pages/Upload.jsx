import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  HiOutlineDocumentText,
  HiOutlineDocumentArrowUp,
  HiOutlineSparkles,
  HiOutlineXMark,
  HiOutlineCloudArrowUp,
} from "react-icons/hi2";
import { createNote, uploadPDF } from "../api/api";
import toast from "react-hot-toast";

export default function Upload() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [mode, setMode] = useState("text"); // "text" or "pdf"
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!title.trim()) {
      toast.error("Please enter a title");
      return;
    }

    if (mode === "text" && !content.trim()) {
      toast.error("Please enter your notes");
      return;
    }

    if (mode === "pdf" && !file) {
      toast.error("Please upload a PDF file");
      return;
    }

    setLoading(true);

    try {
      let result;

      if (mode === "text") {
        result = await createNote({
          title: title.trim(),
          subject: subject.trim() || "General",
          content: content.trim(),
        });
      } else {
        const formData = new FormData();
        formData.append("title", title.trim());
        formData.append("subject", subject.trim() || "General");
        formData.append("pdf", file);
        result = await uploadPDF(formData);
      }

      toast.success("Notes uploaded! AI is processing... 🧠");
      navigate(`/notes/${result.note._id}`);
    } catch (err) {
      console.error("Upload error:", err);
      toast.error(err.response?.data?.error || "Failed to upload notes");
    } finally {
      setLoading(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile?.type === "application/pdf") {
      setFile(droppedFile);
      setMode("pdf");
    } else {
      toast.error("Only PDF files are supported");
    }
  }

  function handleDragOver(e) {
    e.preventDefault();
    setDragging(true);
  }

  function handleDragLeave() {
    setDragging(false);
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1>
          <HiOutlineCloudArrowUp
            style={{ display: "inline", verticalAlign: "middle", marginRight: 8 }}
          />
          Upload Notes
        </h1>
        <p>Add your study material and let AI do the heavy lifting</p>
      </div>

      <div className="upload-layout">
        {/* Mode Toggle */}
        <div className="upload-type-toggle">
          <button
            className={`btn ${mode === "text" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setMode("text")}
            type="button"
            id="mode-text"
          >
            <HiOutlineDocumentText /> Paste Text
          </button>
          <button
            className={`btn ${mode === "pdf" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setMode("pdf")}
            type="button"
            id="mode-pdf"
          >
            <HiOutlineDocumentArrowUp /> Upload PDF
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Title Input */}
          <div className="form-group">
            <label className="form-label" htmlFor="note-title">
              Title *
            </label>
            <input
              type="text"
              id="note-title"
              className="form-input"
              placeholder="e.g. Newton's Laws of Motion"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
            />
          </div>

          {/* Subject Input */}
          <div className="form-group">
            <label className="form-label" htmlFor="note-subject">
              Subject
            </label>
            <input
              type="text"
              id="note-subject"
              className="form-input"
              placeholder="e.g. Physics, Computer Science, Maths"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={100}
            />
          </div>

          {/* Text Input */}
          {mode === "text" && (
            <div className="form-group">
              <label className="form-label" htmlFor="note-content">
                Your Notes *
              </label>
              <textarea
                id="note-content"
                className="form-textarea"
                placeholder="Paste your study notes here...&#10;&#10;Example:&#10;Newton's First Law states that an object at rest stays at rest, and an object in motion stays in motion, unless acted upon by an external force..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                style={{ minHeight: 300 }}
              />
              <div
                style={{
                  textAlign: "right",
                  color: "var(--text-muted)",
                  fontSize: "0.8rem",
                  marginTop: 4,
                }}
              >
                {content.length} characters
              </div>
            </div>
          )}

          {/* PDF Upload */}
          {mode === "pdf" && (
            <div className="form-group">
              <label className="form-label">PDF File *</label>
              <div
                className={`upload-zone ${dragging ? "dragging" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                id="pdf-dropzone"
              >
                <div className="upload-zone-icon">📄</div>
                <div className="upload-zone-text">
                  <strong>Click to browse</strong> or drag & drop your PDF here
                  <br />
                  <span style={{ fontSize: "0.8rem" }}>Maximum file size: 10MB</span>
                </div>

                {file && (
                  <div className="upload-zone-file">
                    📎 {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--accent-rose)",
                        cursor: "pointer",
                        padding: 2,
                      }}
                    >
                      <HiOutlineXMark />
                    </button>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    if (e.target.files[0]) setFile(e.target.files[0]);
                  }}
                />
              </div>
            </div>
          )}

          {/* What will happen */}
          <div
            className="card"
            style={{ marginBottom: "1.5rem", background: "var(--gradient-card)" }}
          >
            <div
              style={{
                fontWeight: 700,
                marginBottom: "0.5rem",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <HiOutlineSparkles style={{ color: "var(--accent-purple)" }} />
              What happens next?
            </div>
            <div
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.9rem",
                lineHeight: 1.7,
              }}
            >
              Our AI will instantly process your notes and generate:
              <ul style={{ marginTop: 6, paddingLeft: 20 }}>
                <li>📝 Concise summary with key points</li>
                <li>✍️ Exam-ready answers (2, 5, and 10 marks)</li>
                <li>⏰ Smart revision schedule (Ebbinghaus Forgetting Curve)</li>
              </ul>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={loading}
            style={{ width: "100%" }}
            id="submit-notes"
          >
            {loading ? (
              <>
                <div
                  className="loading-spinner"
                  style={{ width: 20, height: 20, borderWidth: 2 }}
                />
                Processing with AI...
              </>
            ) : (
              <>
                <HiOutlineSparkles /> Upload & Process with AI
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
