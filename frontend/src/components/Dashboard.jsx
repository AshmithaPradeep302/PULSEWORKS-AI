import { useState } from "react";
import Analytics from "./Analytics";
import Settings from "./Settings";
import Sidebar from "./Sidebar";
import Tasks from "./Tasks";
import Workspaces from "./Workspaces";

const Dashboard = ({ user, onLogout }) => {
  const [page, setPage] = useState(() => (
    new URLSearchParams(window.location.search).has("invite") ? "workspaces" : "tasks"
  ));
  const [search, setSearch] = useState("");

  return (
    <div className="app-layout">
      <Sidebar page={page} setPage={setPage} />
      <main className="main-content">
        <header className="topbar">
          <span className="topbar-brand">PulseWorks</span>
          <div className="topbar-right">
            <input
              className="search-input"
              aria-label="Search tasks"
              placeholder="Search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <span className="avatar" aria-label={`Signed in as ${user.name}`}>
              {user.name.charAt(0).toUpperCase()}
            </span>
            <button className="button button-secondary" onClick={onLogout} type="button">
              Log out
            </button>
          </div>
        </header>
        {page === "tasks" && <Tasks search={search} />}
        {page === "workspaces" && <Workspaces user={user} />}
        {page === "analytics" && <Analytics />}
        {page === "settings" && <Settings />}
      </main>
    </div>
  );
};

export default Dashboard;
