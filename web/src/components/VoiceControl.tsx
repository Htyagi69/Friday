type Props = {
  listening: boolean;
  onToggle: () => void;
  disabled?: boolean;
};

export default function VoiceControl({
  listening,
  onToggle,
  disabled = false,
}: Props) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex justify-around items-center gap-5 w-[50%] rounded-full border border-cyan-400/20 bg-[#031422]/80 px-6 py-3 shadow-[0_0_25px_rgba(0,207,255,0.08)]">
        <div className="flex flex-col gap-1">
          <div className="text-sm font-semibold text-[#e5f5ff]">
            {listening ? "I'm listening" : "Yes, Sir?"}
          </div>  

          <div className="text-xs text-[#829aaa]">
            {listening ? "Listening..." : "I'm listening..."}
          </div>
        </div>

        <button
          onClick={onToggle}
          disabled={disabled}
          aria-label={
            listening
              ? "Deactivate microphone"
              : "Activate microphone"
          }
          className={`flex h-14 w-14 items-center justify-center rounded-full border transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${
            listening
              ? "border-cyan-300 bg-cyan-400/20 text-cyan-300 shadow-[0_0_25px_rgba(0,207,255,0.5)]"
              : "border-cyan-400/40 bg-[#061c2e] text-cyan-400 hover:bg-cyan-400/10 hover:shadow-[0_0_20px_rgba(0,207,255,0.3)]"
          }`}
        >
          <span className="text-xl">♟</span>
        </button>
      </div>

      <div className="text-[11px] text-[#63839d]">
        Press <kbd className="rounded border border-cyan-400/20 bg-[#031422] px-2 py-1 text-cyan-300">Space</kbd> to talk
      </div>
    </div>
  );
}