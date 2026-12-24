type Props = {
  listening: boolean;
  connected: boolean;
};

export default function StatusPanel({
  listening,
  connected,
}: Props) {
  return (
    <section className="panel status-panel">
      <div className="panel-title">
        <span className="dot" />
        <span>Status</span>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-4">
        <span className="text-xs text-[#829aaa]">Microphone</span>
        <span className="text-right text-xs font-semibold text-[#e5f5ff]">
          {listening ? "Active" : "Ready"}
        </span>

        <span className="text-xs text-[#829aaa]">Connection</span>
        <span className="text-right text-xs font-semibold text-cyan-400">
          {connected ? "Connected" : "Offline"}
        </span>

        <span className="text-xs text-[#829aaa]">Assistant</span>
        <span className="text-right text-xs font-semibold text-cyan-400">
          {listening ? "Listening" : "Ready"}
        </span>
      </div>
    </section>
  );
}