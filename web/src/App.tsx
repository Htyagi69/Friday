import { useState } from "react";

import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import "./index.css";
import Search from "./pages/Search";
import Chat from "./pages/Chat";

export default function App() {
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);

  const [curr_session,setCurr_session]=useState<string>("New Conversation")
  const [activeSection, setActiveSection] = useState<string>("Chat");

  return (
    <>
      <input
        type="checkbox"
        id="toggle-left"
        hidden
        checked={leftOpen}
        onChange={(e) => setLeftOpen(e.target.checked)}
      />

      <input
        type="checkbox"
        id="toggle-right"
        hidden
        checked={rightOpen}
        onChange={(e) => setRightOpen(e.target.checked)}
      />

      <label
        htmlFor="toggle-left"
        className={`drawer-backdrop backdrop-left ${
          leftOpen ? "visible" : ""
        }`}
      />

      <label
        htmlFor="toggle-right"
        className={`drawer-backdrop backdrop-right ${
          rightOpen ? "visible" : ""
        }`}
      />

      <div className="hud">
        <Header
          onOpenLeft={() => setLeftOpen(true)}
          onOpenRight={() => setRightOpen(true)}
          curr_session={curr_session}
        />

        <Sidebar activeSection={activeSection}
           setActiveSection={setActiveSection}/>
        
        {activeSection=== "Chat" && <Chat setCurr_session={setCurr_session}/>}
        {activeSection === "Search" && <Search/>}

  {activeSection === "System" && (
    <main className="center-stage">
      <h2>System Control</h2>
      <p>Browser automation and device controls will appear here.</p>
    </main>
  )}

  {activeSection === "Notes" && (
    <main className="center-stage">
      <h2>Notes</h2>
      <p>Your saved notes will appear here.</p>
    </main>
  )}

  {activeSection === "Reminders" && (
    <main className="center-stage">
      <h2>Reminders</h2>
      <p>Your scheduled reminders will appear here.</p>
    </main>
  )}

  {activeSection === "Settings" && (
    <main className="center-stage">
      <h2>Settings</h2>
      <p>Friday preferences and configuration.</p>
    </main>
  )}
</div>
    </>
  );
}

