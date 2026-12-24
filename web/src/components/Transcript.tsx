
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
    <section className="mx-2 mb-4 box-border flex w-[calc(100%-16px)] min-w-0 flex-col rounded-xl border border-[rgba(0,151,232,0.31)] bg-[linear-gradient(180deg,rgba(3,20,34,0.84),rgba(2,13,25,0.66))] p-[17px_18px] shadow-[inset_0_0_28px_rgba(0,112,198,0.035)]">
      <div className="flex shrink-0 items-center gap-5 text-[15px] font-medium text-[#edf5fa]">
        <span className="ml-1 h-2.5 w-2.5 shrink-0 translate-x-2 rounded-full bg-[#00efb0] shadow-[0_0_10px_#00efb0]" />
        <span>{title}</span>
        <span className="ml-auto text-[11px] text-[#63839d]">
          {status}
        </span>
     </div>

      <div className="mt-3 box-border h-28.75 min-h-28.75 w-full min-w-0 overflow-x-hidden overflow-y-auto rounded-xl border border-[rgba(0,143,224,0.25)] bg-[rgba(0,8,18,0.22)] p-0 scrollbar-thin [scrollbar-color:rgba(88,221,249,0.4)_transparent] [&::-webkit-scrollbar]:w-1.25 [&::-webkit-scrollbar-thumb]:rounded-[10px] [&::-webkit-scrollbar-thumb]:bg-[rgba(88,221,249,0.4)]">

        {items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-3 text-center opacity-85">
            <div className="mb-1.25 flex h-6.25 items-center justify-center gap-1">
              {Array.from({ length: 15 }, (_, i) => (
                <i
                  key={i}
                  className="block h-1.5 w-0.75 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(0,207,255,0.6)]"
                />
              ))}
            </div>

            <div className="text-[13px] font-medium tracking-[0.5px] text-[#bdefff]">
              {emptyHeading}
            </div>

            <div className="text-[11px] text-[#63839d]">
              {emptySubtitle}
            </div>

            <div className="mt-0.75 flex items-center gap-1.5 text-[8px] tracking-[1.3px] text-[#00bfa5]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00efb0] shadow-[0_0_8px_#00efb0]" />
              {indicator}
            </div>
          </div>
        ) : (

<div className="flex w-full min-w-0 flex-col items-center gap-3">
  {items.map((item, index) => (
    <div
      key={index}
      className={`w-[calc(100%-32px)] min-w-0 shrink-0 ${
        isSessionHistory
          ? "border-b border-[rgba(0,143,224,0.15)] py-2.5 first:pt-0.5 last:border-0"
          : ""
      }`}
    >
      {!isSessionHistory && (
        <span className="mb-1 block text-[11px] font-bold tracking-[1.2px] text-[#58ddf9]">
          {item.speaker}
        </span>
      )}

      <p className={`m-0 w-full whitespace-pre-wrap wrap-anywhere text-[14px] leading-[1.55] text-[#e8f5ff] ${
        isSessionHistory
          ? "font-medium hover:text-cyan-400"
          : item.speaker.toLowerCase() === "you"
            ? ""
            : "text-[#d6e8f5]"
      }`}>
        {item.text}
      </p>
    </div>
  ))}
</div>
        )}
      </div>
    </section>
  );
}
