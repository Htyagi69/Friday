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
    <div className="voice-area">
      <div className="voice-pill">
        <div className="voice-copy">
          <div className="voice-title">
            {listening ? "I'm listening" : "Yes, Sir?"}
          </div>

          <div className="voice-subtitle">
            {listening ? "Listening..." : "I'm listening..."}
          </div>
        </div>

        <button
          className={`mic-button ${listening ? "active" : ""}`}
          onClick={onToggle}
          disabled={disabled}
          aria-label={
            listening
              ? "Deactivate microphone"
              : "Activate microphone"
          }
        >
          <span className="mic-glyph">♟</span>
        </button>
      </div>

      <div className="voice-help">
        Press <kbd>Space</kbd> to talk
      </div>
    </div>
  );
}