import { NavLink } from "react-router-dom";
import { HiOutlineHome, HiOutlinePlusCircle, HiOutlineBookOpen } from "react-icons/hi2";

export default function Navbar() {
  return (
    <nav className="navbar" id="main-navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="navbar-logo">
          <div className="navbar-logo-icon">🧠</div>
          <div className="navbar-logo-text">
            Second<span>Brain</span>
          </div>
        </NavLink>

        <div className="navbar-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            id="nav-dashboard"
          >
            <HiOutlineHome />
            Dashboard
          </NavLink>
          <NavLink
            to="/upload"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            id="nav-upload"
          >
            <HiOutlinePlusCircle />
            Upload Notes
          </NavLink>
          <NavLink
            to="/notes"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            id="nav-notes"
          >
            <HiOutlineBookOpen />
            My Notes
          </NavLink>
        </div>
      </div>
    </nav>
  );
}
