import type { Page } from "../App";

interface SidebarProps {
  page: Page;
  onNavigate: (page: Page) => void;
  worldName: string;
}

const NAV_ITEMS: { id: Page; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "◆" },
  { id: "routines", label: "Routines", icon: "◈" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

export default function Sidebar({ page, onNavigate, worldName }: SidebarProps) {
  return (
    <nav className="sidebar">
      <div>
        <p className="brand">Lumicidate</p>
        <p style={{ margin: "-1rem 0.5rem 1.5rem", fontSize: 12, color: "var(--text-secondary)" }}>
          {worldName}
        </p>
      </div>
      {NAV_ITEMS.map((item) => (
        <button
          key={item.id}
          className={`nav-item${page === item.id ? " active" : ""}`}
          onClick={() => onNavigate(item.id)}
        >
          <span aria-hidden>{item.icon}</span>
          {item.label}
        </button>
      ))}
    </nav>
  );
}
