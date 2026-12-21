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

      <div className="status-row">
        <span>Microphone</span>
        <span className="status-value">
          {listening ? "Active" : "Ready"}
        </span>

        <span>Connection</span>
        <span className="status-value cyan">
          {connected ? "Connected" : "Offline"}
        </span>

        <span>Assistant</span>
        <span className="status-value cyan">
          {listening ? "Listening" : "Ready"}
        </span>
      </div>
    </section>
  );
}