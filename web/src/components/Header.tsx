import { useEffect, useState } from "react";

type Props = { onOpenLeft: () => void; onOpenRight: () => void;curr_session:any };

export default function Header({ onOpenLeft, onOpenRight,curr_session }: Props) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="topbar">
      <button className="mobile-btn mobile-btn-left" onClick={onOpenLeft} aria-label="Open navigation">☰</button>
      <button className="mobile-btn mobile-btn-right" onClick={onOpenRight} aria-label="Open information">▦</button>

      <div className="clock-wrap">
        <div className="clock-ring">{String(now.getSeconds()).padStart(2, "0")}</div>
        <div className="clock-info">
          <div className="time">{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
          <div className="date">{now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</div>
        </div>
      </div>

      <div className="brand">
        <h1>JARVIS</h1>
        <p>Your Personal AI Assistant</p>
      </div>

      {/* <div className="window-controls" aria-hidden="true"><span>—</span><span>↗</span><span>×</span></div> */}
      {/* <div className="header-wave">{Array.from({ length: 48 }, (_, i) => <i key={i} />)}</div> */}
      <div className="header-ready">{curr_session}</div>
    </header>
  );
}
