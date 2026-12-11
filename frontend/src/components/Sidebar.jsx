const items = [
  ["tasks", "Tasks"],
  ["workspaces", "Workspaces"],
  ["analytics", "Analytics"],
  ["settings", "Settings"]
];

const Sidebar = ({ page, setPage }) => (
  <nav className="sidebar" aria-label="Main navigation">
    <div className="sidebar-brand">PulseWorks</div>
    {items.map(([id, label]) => (
      <button
        key={id}
        className={page === id ? "active" : ""}
        onClick={() => setPage(id)}
        type="button"
      >
        {label}
      </button>
    ))}
  </nav>
);

export default Sidebar;
