
type TranscriptItem = {
  speaker: string;
  text: string;
};

type Props = {
  title: string;
  status: string;
  emptyHeading: string;
  emptySubtitle: string;
  indicator: string;
  items?: TranscriptItem[];
};

export default function Transcript({
  title,
  status,
  emptyHeading,
  emptySubtitle,
  indicator,
  items = [],
}: Props) {
  const isSessionHistory = title === "Session History";

  return (
    <section
      className={`panel transcript live-transcript-panel ${
        isSessionHistory ? "session-history-panel" : "conversation-panel"
      }`}
    >
      <div className="panel-title">
        <span className="dot" />
        <span>{title}</span>
        <span className="transcript-status">{status}</span>
      </div>

      <div className="transcript-box">
        {items.length === 0 ? (
          <div className="transcript-empty">
            <div className="empty-wave">
              {Array.from({ length: 15 }, (_, i) => (
                <i key={i} />
              ))}
            </div>

            <div className="empty-heading">{emptyHeading}</div>
            <div className="empty-subtitle">{emptySubtitle}</div>

            <div className="empty-indicator">
              <span />
              {indicator}
            </div>
          </div>
        ) : (
          <div className="transcript-messages">
            {items.map((item, index) => (
              <div
                className={`transcript-message ${
                  isSessionHistory
                    ? "session-message"
                    : item.speaker.toLowerCase() === "you"
                      ? "user-message"
                      : "friday-message"
                }`}
                key={index}
              >
                {!isSessionHistory && (
                  <span className="transcript-speaker">
                    {item.speaker}
                  </span>
                )}

                <p>{item.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
