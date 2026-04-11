import { Link } from "react-router-dom";

export default function StatsCard({ icon, value, label, color = "purple", to }) {
  const content = (
    <div className={`stat-card ${color} ${to ? "clickable" : ""}`}>
      <div className="stat-card-icon">{icon}</div>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-label">{label}</div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} style={{ textDecoration: "none", color: "inherit" }}>
        {content}
      </Link>
    );
  }

  return content;
}
