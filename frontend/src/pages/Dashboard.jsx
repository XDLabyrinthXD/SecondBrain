import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineBookOpen,
  HiOutlineClock,
  HiOutlineTrophy,
  HiOutlineExclamationTriangle,
  HiOutlineArrowRight,
  HiOutlineCheckCircle,
  HiOutlineSparkles,
} from "react-icons/hi2";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import StatsCard from "../components/StatsCard";
import StrengthBar from "../components/StrengthBar";
import LoadingSpinner from "../components/LoadingSpinner";
import { getRevisionStats, getTodayRevisions, markRevised } from "../api/api";
import { formatFutureDate } from "../utils/helpers";
import toast from "react-hot-toast";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [dueNotes, setDueNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      const [statsData, dueData] = await Promise.all([
        getRevisionStats(),
        getTodayRevisions(),
      ]);
      setStats(statsData);
      setDueNotes(dueData);
    } catch (err) {
      console.error("Dashboard load error:", err);
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }

  async function handleRevise(noteId) {
    try {
      await markRevised(noteId);
      toast.success("Revision completed! 🎉");
      loadDashboard();
    } catch (err) {
      toast.error("Failed to mark revision");
    }
  }

  if (loading) return <LoadingSpinner text="Loading your study dashboard..." />;

  const chartData =
    stats?.subjects?.map((s) => ({
      name: s.name.length > 10 ? s.name.substring(0, 10) + "…" : s.name,
      strength: s.avgStrength,
      notes: s.count,
    })) || [];

  const barColors = ["#8b5cf6", "#3b82f6", "#06b6d4", "#10b981", "#f59e0b", "#f43f5e"];

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <h1>
          <HiOutlineSparkles style={{ display: "inline", verticalAlign: "middle", marginRight: 8 }} />
          Dashboard
        </h1>
        <p>Track your learning progress and stay on top of revisions</p>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid stagger-children">
        <StatsCard
          icon={<HiOutlineBookOpen />}
          value={stats?.totalNotes || 0}
          label="Total Notes"
          color="purple"
          to="/notes"
        />
        <StatsCard
          icon={<HiOutlineClock />}
          value={stats?.dueToday || 0}
          label="Due Today"
          color="amber"
          to="/notes?filter=due"
        />
        <StatsCard
          icon={<HiOutlineTrophy />}
          value={stats?.mastered || 0}
          label="Mastered"
          color="emerald"
          to="/notes?filter=mastered"
        />
        <StatsCard
          icon={<HiOutlineExclamationTriangle />}
          value={stats?.weakTopics || 0}
          label="Weak Topics"
          color="rose"
          to="/notes?filter=weak"
        />
      </div>

      <div className="two-col">
        {/* Revise Today Section */}
        <div>
          <div className="section-header">
            <div className="section-title">
              <HiOutlineClock /> Revise Today
            </div>
            {dueNotes.length > 0 && (
              <span className="badge badge-amber">{dueNotes.length} due</span>
            )}
          </div>

          {dueNotes.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "2.5rem" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>✨</div>
              <div style={{ fontWeight: 600, marginBottom: "0.25rem" }}>
                All caught up!
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
                No revisions due today. Great job!
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {dueNotes.slice(0, 5).map((note) => (
                <div key={note._id} className="revision-card">
                  <div className="revision-card-info">
                    <Link
                      to={`/notes/${note._id}`}
                      className="revision-card-title"
                      style={{ color: "inherit", textDecoration: "none" }}
                    >
                      {note.title}
                    </Link>
                    <div className="revision-card-subject">
                      {note.subject} · {note.revisionStatus}
                    </div>
                  </div>
                  <StrengthBar strength={note.strength} showLabel={false} />
                  <button
                    className="btn btn-success btn-sm"
                    onClick={() => handleRevise(note._id)}
                    title="Mark as revised"
                  >
                    <HiOutlineCheckCircle /> Done
                  </button>
                </div>
              ))}
              {dueNotes.length > 5 && (
                <Link
                  to="/notes"
                  className="btn btn-ghost"
                  style={{ alignSelf: "center", marginTop: "0.5rem" }}
                >
                  View all {dueNotes.length} notes <HiOutlineArrowRight />
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Subject Strength Chart */}
        <div>
          <div className="section-header">
            <div className="section-title">
              <HiOutlineBookOpen /> Subject Strength
            </div>
            {stats?.avgStrength !== undefined && (
              <span className="badge badge-purple">Avg: {stats.avgStrength}%</span>
            )}
          </div>

          {chartData.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "2.5rem" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>📊</div>
              <div style={{ fontWeight: 600, marginBottom: "0.25rem" }}>
                No data yet
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "1rem" }}>
                Upload some notes to see your progress
              </div>
              <Link to="/upload" className="btn btn-primary btn-sm">
                Upload Notes
              </Link>
            </div>
          ) : (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={chartData} barCategoryGap="20%">
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#94a3b8", fontSize: 12 }}
                    axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#1e293b",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 8,
                      color: "#f1f5f9",
                      fontSize: 13,
                    }}
                    cursor={{ fill: "rgba(139, 92, 246, 0.05)" }}
                    formatter={(value, name) => [
                      `${value}%`,
                      name === "strength" ? "Avg Strength" : name,
                    ]}
                  />
                  <Bar dataKey="strength" radius={[6, 6, 0, 0]}>
                    {chartData.map((_, index) => (
                      <Cell key={index} fill={barColors[index % barColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      {stats?.totalNotes === 0 && (
        <div
          className="card animate-fade-in"
          style={{
            textAlign: "center",
            padding: "3rem",
            marginTop: "2rem",
            background: "var(--gradient-card)",
          }}
        >
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🧠</div>
          <h2 style={{ marginBottom: "0.5rem", fontSize: "1.5rem" }}>
            Welcome to SecondBrain
          </h2>
          <p
            style={{
              color: "var(--text-secondary)",
              maxWidth: 500,
              margin: "0 auto 1.5rem",
              lineHeight: 1.7,
            }}
          >
            Upload your study notes and let AI transform them into summaries,
            exam-ready answers, and a smart revision schedule powered by the
            Ebbinghaus Forgetting Curve.
          </p>
          <Link to="/upload" className="btn btn-primary btn-lg">
            <HiOutlineSparkles /> Upload Your First Notes
          </Link>
        </div>
      )}
    </div>
  );
}
