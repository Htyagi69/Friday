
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
    <nav className="flex flex-col gap-2 p-2.25">
      {items.map(([icon, title, subtitle]) => {
        const active = activeSection === title;

        return (
          <button
            type="button"
            key={title}
            onClick={() => setActiveSection(title)}
            className={`
              group flex h-16.25 w-full shrink-0 items-center gap-12 
              rounded-[10px] border px-3.5 py-3 text-left
              transition-all duration-200 

              ${
                active
                  ? "border-cyan-400/30 bg-cyan-400/12 shadow-[inset_3px_0_0_#00d9ff]"
                  : "border-transparent bg-transparent hover:border-cyan-400/15 hover:bg-cyan-400/[0.07]"
              }
            `}
          >
            <span className="flex w-7 shrink-0 items-center justify-center text-[21px] text-[#00d9ff] ">
              {icon}
            </span>

            <span className="flex flex-col gap-0.75">
              <strong className="text-sm font-semibold text-[#e5f5ff]">
                {title}
              </strong>

              <small className="text-[11px] text-[#829aaa]">
                {subtitle}
              </small>
            </span>
          </button>
        );
      })}
    </nav>
  );
}
