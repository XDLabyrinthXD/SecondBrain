import { Link } from "react-router-dom";
import StrengthBar from "./StrengthBar";
import { formatDate } from "../utils/helpers";

export default function NoteCard({ note }) {
  const isProcessing = !note.isProcessed;
  const isDue =
    note.nextRevisionDate &&
    new Date(note.nextRevisionDate) <= new Date() &&
    note.revisionLevel < 4;

  return (
    <Link to={`/notes/${note._id}`} className="note-card" id={`note-${note._id}`}>
      <div className="note-card-header">
        <div className="note-card-title">{note.title}</div>
        <div className="note-card-subject">{note.subject}</div>
      </div>

      <StrengthBar strength={note.strength ?? 100} />

      <div className="note-card-meta">
        <span>{formatDate(note.createdAt)}</span>
        <div className="note-card-status">
          {isProcessing ? (
            <>
              <span className="status-dot processing" />
              <span style={{ color: "var(--accent-amber)" }}>Processing...</span>
            </>
          ) : isDue ? (
            <>
              <span className="status-dot due" />
              <span style={{ color: "var(--accent-rose)" }}>Revision Due</span>
            </>
          ) : (
            <>
              <span className="status-dot ready" />
              <span style={{ color: "var(--accent-emerald)" }}>
                {note.revisionStatus || "Ready"}
              </span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
