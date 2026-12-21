
import type { Dispatch, SetStateAction } from "react";

const items = [
  ["◌", "Chat", "Talk with JARVIS"],
  ["⌕", "Search", "Find anything"],
  ["▣", "System", "Control your PC"],
  ["▤", "Notes", "Take quick notes"],
  ["♧", "Reminders", "Set a reminder"],
  ["⚙", "Settings", "Customize JARVIS"],
];

type SidebarProps = {
  activeSection: string;
  setActiveSection: Dispatch<SetStateAction<string>>;
};

export default function Sidebar({
  activeSection,
  setActiveSection,
}: SidebarProps) {
  return (
    <aside className="left-panel">
      <nav className="nav">
        {items.map(([icon, title, subtitle]) => (
          <button
            type="button"
            className={`nav-item ${
              activeSection === title ? "active" : ""
            }`}
            key={title}
            onClick={() => setActiveSection(title)}
          >
            <div className="nav-icon">{icon}</div>

            <div className="nav-copy">
              <strong>{title}</strong>
              <small>{subtitle}</small>
            </div>
          </button>
        ))}
      </nav>
    </aside>
  );
}
