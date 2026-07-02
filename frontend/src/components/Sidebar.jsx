export default function Sidebar({ isOpen, onClose, activeView, onNavigate }) {
  const items = [
    { key: "chatt",     icon: "💬", label: "Chatt" },
    { key: "företag",  icon: "🏢", label: "Företag" },
    { key: "kunskapsbas", icon: "📚", label: "Kunskapsbas" },
    { key: "rapporter", icon: "📊", label: "Rapporter" },
  ];

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? "sidebar-backdrop--visible" : ""}`}
        onClick={onClose}
      />
      <nav className={`sidebar ${isOpen ? "sidebar--open" : ""}`}>
        <div className="sidebar-header">
          <span className="sidebar-title">Admin</span>
          <button className="sidebar-close" onClick={onClose} aria-label="Stäng meny">✕</button>
        </div>
        <ul className="sidebar-nav">
          {items.map(({ key, icon, label }) => (
            <li
              key={key}
              className={`sidebar-nav-item ${activeView === key ? "sidebar-nav-item--active" : ""}`}
              onClick={() => { onNavigate(key); onClose(); }}
            >
              <span className="sidebar-nav-icon">{icon}</span>
              {label}
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
