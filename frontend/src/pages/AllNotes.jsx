import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { HiOutlineBookOpen, HiOutlineMagnifyingGlass, HiOutlinePlusCircle } from "react-icons/hi2";
import NoteCard from "../components/NoteCard";
import LoadingSpinner from "../components/LoadingSpinner";
import { getAllNotes } from "../api/api";
import toast from "react-hot-toast";

const FILTER_LABELS = {
  all: "All Notes",
  due: "Due for Revision",
  mastered: "Mastered",
  weak: "Weak Topics",
};

export default function AllNotes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();

  const filterParam = searchParams.get("filter") || "all";
  const [subjectFilter, setSubjectFilter] = useState("all");

  useEffect(() => {
    loadNotes();
  }, []);

  async function loadNotes() {
    try {
      const data = await getAllNotes();
      setNotes(data);
    } catch (err) {
      console.error("Load notes error:", err);
      toast.error("Failed to load notes");
    } finally {
      setLoading(false);
    }
  }

  // Get unique subjects
  const subjects = [...new Set(notes.map((n) => n.subject))];

  // Apply filters
  const filteredNotes = notes.filter((note) => {
    // Text search
    const matchesSearch =
      search === "" ||
      note.title.toLowerCase().includes(search.toLowerCase()) ||
      note.subject.toLowerCase().includes(search.toLowerCase());

    // Subject filter
    const matchesSubject = subjectFilter === "all" || note.subject === subjectFilter;

    // Status filter from URL
    let matchesStatus = true;
    if (filterParam === "due") {
      matchesStatus =
        note.nextRevisionDate &&
        new Date(note.nextRevisionDate) <= new Date() &&
        note.revisionLevel < 4;
    } else if (filterParam === "mastered") {
      matchesStatus = note.revisionLevel >= 4;
    } else if (filterParam === "weak") {
      matchesStatus = (note.strength ?? 100) < 40 && note.revisionLevel < 4;
    }

    return matchesSearch && matchesSubject && matchesStatus;
  });

  function setFilter(f) {
    if (f === "all") {
      searchParams.delete("filter");
    } else {
      searchParams.set("filter", f);
    }
    setSearchParams(searchParams);
  }

  if (loading) return <LoadingSpinner text="Loading your notes..." />;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1>
          <HiOutlineBookOpen
            style={{ display: "inline", verticalAlign: "middle", marginRight: 8 }}
          />
          {FILTER_LABELS[filterParam] || "My Notes"}
        </h1>
        <p>
          {filteredNotes.length} {filteredNotes.length === 1 ? "note" : "notes"}
          {filterParam !== "all" ? ` · Filtered: ${FILTER_LABELS[filterParam]}` : " in your collection"}
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="tabs" style={{ marginBottom: "1.5rem" }}>
        {Object.entries(FILTER_LABELS).map(([key, label]) => (
          <button
            key={key}
            className={`tab ${filterParam === key ? "active" : ""}`}
            onClick={() => setFilter(key)}
          >
            {label}
            {key === "due" && notes.filter(n => n.nextRevisionDate && new Date(n.nextRevisionDate) <= new Date() && n.revisionLevel < 4).length > 0 && (
              <span style={{ marginLeft: 4, fontSize: "0.7rem", background: "rgba(245,158,11,0.3)", padding: "1px 6px", borderRadius: 10 }}>
                {notes.filter(n => n.nextRevisionDate && new Date(n.nextRevisionDate) <= new Date() && n.revisionLevel < 4).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {notes.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            marginBottom: "1.5rem",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          {/* Search */}
          <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
            <HiOutlineMagnifyingGlass
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)",
              }}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Search notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
              id="search-notes"
            />
          </div>

          {/* Subject Filter */}
          {subjects.length > 1 && (
            <select
              className="form-select"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              style={{ width: "auto", minWidth: 150 }}
              id="filter-subject"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          <Link to="/upload" className="btn btn-primary">
            <HiOutlinePlusCircle /> Add Notes
          </Link>
        </div>
      )}

      {filteredNotes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📚</div>
          <div className="empty-state-title">
            {notes.length === 0
              ? "No notes yet"
              : filterParam !== "all"
              ? `No ${FILTER_LABELS[filterParam].toLowerCase()} notes`
              : "No matching notes"}
          </div>
          <div className="empty-state-text">
            {notes.length === 0
              ? "Upload your first study notes to get started with AI-powered summaries and smart revision."
              : filterParam !== "all"
              ? "Try changing the filter or upload more notes."
              : "Try a different search term or filter."}
          </div>
          {notes.length === 0 && (
            <Link
              to="/upload"
              className="btn btn-primary"
              style={{ marginTop: "0.5rem" }}
            >
              <HiOutlinePlusCircle /> Upload Notes
            </Link>
          )}
        </div>
      ) : (
        <div className="notes-grid stagger-children">
          {filteredNotes.map((note) => (
            <NoteCard key={note._id} note={note} />
          ))}
        </div>
      )}
    </div>
  );
}
