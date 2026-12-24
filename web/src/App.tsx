
import { useState } from "react";

import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
// import Search from "./pages/Search";
import Chat from "./pages/Chat";

export default function App() {
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);

  const [curr_session, setCurr_session] =
    useState<string>("New Conversation");

  const [activeSection, setActiveSection] = useState("Chat");

  const closeDrawers = () => {
    setLeftOpen(false);
    setRightOpen(false);
  };

  const placeholderPages: Record<
    string,
    { title: string; description: string }
  > = {
    Search: {
      title: "Search",
      description: "Search the web, discover information and explore ideas with Friday.",
    },
    System: {
      title: "System Control",
      description: "Browser automation and device controls will appear here.",
    },
    Notes: {
      title: "Notes",
      description: "Your saved notes will appear here.",
    },
    Reminders: {
      title: "Reminders",
      description: "Your scheduled reminders will appear here.",
    },
    Settings: {
      title: "Settings",
      description: "Friday preferences and configuration.",
    },
  };

  return (
    <div className="relative isolate h-screen w-full overflow-hidden bg-[#020812] text-[#e8f5ff]">

      <Header
        onOpenLeft={() => {
          setRightOpen(false);
          setLeftOpen(true);
        }}
        onOpenRight={() => {
          setLeftOpen(false);
          setRightOpen(true);
        }}
        curr_session={curr_session}
      />

      {(leftOpen || rightOpen) && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={closeDrawers}
          className="fixed inset-0 z-40 bg-black/60 min-[881px]:hidden"
        />
      )}

      <aside
        className={`
          absolute left-7 top-37.25 bottom-0 z-12 w-85
          overflow-hidden rounded-t-[19px]
          border border-[rgba(0,151,232,0.33)]
          bg-[linear-gradient(180deg,rgba(4,23,40,0.86),rgba(2,13,25,0.70))]
          shadow-[inset_0_0_35px_rgba(0,112,198,0.035)]
          max-[1100px]:w-72.5  max-[880px]:fixed  max-[880px]:left-0  max-[880px]:top-0  max-[880px]:bottom-0  max-[880px]:z-50  max-[880px]:w-71.25  max-[880px]:rounded-r-[20px]  max-[880px]:rounded-t-none  max-[880px]:border-l-0  max-[880px]:border-t-0  max-[880px]:border-b-0  max-[880px]:border-r  max-[880px]:border-r-cyan-400/40  max-[880px]:bg-[rgba(2,13,25,0.98)]  max-[880px]:pt-16.25  max-[880px]:shadow-[10px_0_30px_rgba(0,0,0,0.8)]  max-[880px]:transition-transform  max-[880px]:duration-300  max-[880px]:ease-out

          ${leftOpen ? "max-[880px]:translate-x-0" : "max-[880px]:-translate-x-full"}
        `}
      >
        <Sidebar
          activeSection={activeSection}
          setActiveSection={(section) => {
            setActiveSection(section);
            closeDrawers();
          }}
        />
      </aside>

      {activeSection === "Chat" && (
        <Chat
          setCurr_session={setCurr_session}
          rightOpen={rightOpen}
        />
      )}

      {/* {activeSection === "Search" && <Search />} */}

      {placeholderPages[activeSection] && (
        <main className="absolute left-92 right-92 top-31.5 bottom-0 z-5 flex flex-col items-center justify-center text-center max-[1100px]:left-77.5 max-[1100px]:right-77.5 max-[880px]:left-0 max-[880px]:right-0">
          <h2 className="text-2xl font-light tracking-[3px] text-[#e8f8ff]">
            {placeholderPages[activeSection].title}
          </h2>

          <p className="mt-3 max-w-md text-sm text-[#829aaa]">
            {placeholderPages[activeSection].description}
          </p>
          <p className="text-4xl">COMING SOON ***</p>
        </main>
      )}
    </div>
  );
}
