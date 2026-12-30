import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { roleLabel } from "../roles.js";

export default function Topbar({ crumbs = [] }) {
  const { user, roleId, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const displayName = user?.username || user?.nama || "Pengguna";
  const initials = displayName
    .split(" ")
    .filter((w) => w.length > 1)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="topbar">
      <div className="breadcrumb">
        {crumbs.map((c, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="sep">/</span>}
            <span className={i === crumbs.length - 1 ? "current" : ""}>{c}</span>
          </React.Fragment>
        ))}
      </div>
      <div className="topbar-right">
        <span className="bell">🔔</span>
        <div className="user-chip">
          <div className="user-avatar">{initials || "U"}</div>
          <div className="user-meta">
            <div className="name">{displayName}</div>
            <div className="role">{roleLabel(roleId)}</div>
          </div>
        </div>
        <button className="btn btn-outline" onClick={handleLogout} title="Keluar">
          ⎋ Logout
        </button>
      </div>
    </div>
  );
}
