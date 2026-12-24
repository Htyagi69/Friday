import { useEffect, useState } from "react";

type Props = {
  onOpenLeft: () => void;
  onOpenRight: () => void;
  curr_session: any;
};

export default function Header({
  onOpenLeft,
  onOpenRight,
  curr_session,
}: Props) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="absolute top-0 left-0 right-0 z-20 h-31.5 max-[880px]:h-22.5">
      <button
        onClick={onOpenLeft}
        aria-label="Open navigation"
        className="hidden max-[880px]:flex absolute top-4.5 left-4 z-30 h-10.5 w-10.5 items-center justify-center rounded-xl border border-cyan-400/40 bg-[#031422]/85 text-xl text-cyan-400 shadow-[0_0_12px_rgba(0,207,255,0.2)]"
      >
        ☰
      </button>

      <button
        onClick={onOpenRight}
        aria-label="Open information"
        className="hidden max-[880px]:flex absolute top-4.5 right-4 z-30 h-10.5 w-10.5 items-center justify-center rounded-xl border border-cyan-400/40 bg-[#031422]/85 text-xl text-cyan-400 shadow-[0_0_12px_rgba(0,207,255,0.2)]"
      >
        ▦
      </button>

      {/* Clock */}
      <div className="absolute left-6 top-5.25 flex items-center gap-4.25 max-[880px]:hidden">
        <div className="flex h-15.5 w-15.5 items-center justify-center rounded-full border-2 border-cyan-400 text-xs text-cyan-50 shadow-[0_0_10px_rgba(0,207,255,0.8),inset_0_0_14px_rgba(0,139,255,0.18)]">
          {String(now.getSeconds()).padStart(2, "0")}
        </div>

        <div>
          <div className="text-xl leading-none text-[#eef8ff]">
            {now.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>

          <div className="mt-1.25 text-xs leading-snug text-[#5f8aa7]">
            {now.toLocaleDateString([], {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </div>
        </div>
      </div>

      <div className="absolute left-1/2 top-5.25 -translate-x-1/2 text-center max-[880px]:top-4.5">
        <h1 className="pl-3 text-[39px] font-light leading-none tracking-[12px] text-[#e8f8ff] [text-shadow:0_0_22px_rgba(0,182,255,0.3)] max-[880px]:pl-1.5 max-[880px]:text-[26px] max-[880px]:tracking-[6px]">
          JARVIS
        </h1>

        <p className="mt-2.75 text-[13px] text-[#6595b7] max-[880px]:mt-1 max-[880px]:text-[11px]">
          Your Personal AI Assistant
        </p>
      </div>

      <div className="absolute right-22.75 top-25.75 text-base font-bold text-cyan-400 max-[880px]:hidden">
        {curr_session}
      </div>
    </header>
  );
}
