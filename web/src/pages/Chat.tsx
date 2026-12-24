
import { useEffect, useRef, useState } from "react";

import {
  initializeNotifications,
  listenForMessages,
} from "../services/firebase";

import { fridaySocket } from "../services/websocket";
import { fridayAudio } from "../services/audio";

import Transcript from "../components/Transcript";
import StatusPanel from "../components/StatusPanel";
import VoiceControl from "../components/VoiceControl";
import JarvisCore from "../components/JarvisCore";
import { fridayVisual } from "../services/visual";

type TranscriptItem = {
  speaker: string;
  text: string;
};

interface ChatProps {
  setCurr_session: React.Dispatch<React.SetStateAction<string>>;
  rightOpen: boolean;
}

export default function Chat({setCurr_session, rightOpen,}: ChatProps) {
  const [listening, setListening] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const [micLevel, setMicLevel] = useState(0);
  const [aiLevel, setAiLevel] = useState(0);

  const [messages, setMessages] = useState<TranscriptItem[]>([]);
  const [sessionTitles, setSessionTitles] = useState<string[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);

  const [screenRequestPending, setScreenRequestPending] = useState(false);
  const [captureMode, setCaptureMode] = useState<"camera" | "screen" | null>(null);
  const [captureError, setCaptureError] = useState("");

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    async function setupNotifications() {
      await initializeNotifications();

      if (!cancelled) {
        unsubscribe = listenForMessages();
      }
    }

    void setupNotifications();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    const removeMessageListener = fridaySocket.onMessage((message) => {
      switch (message.type) {
        case "title_list": {
          const titles = message.titles;
          const incomingTitle = message.curr_session_title;

          setCurr_session(
            typeof incomingTitle === "string" && incomingTitle.trim()
              ? incomingTitle
              : "New Conversation"
          );

          if (Array.isArray(titles)) {
            const validTitles = titles.filter(
              (title): title is string =>
                typeof title === "string" && title.trim().length > 0
            );

            setSessionTitles([...new Set(validTitles)]);
          }

          break;
        }

        case "prev_feed": {
          const prevMessages = message.messages;

          if (Array.isArray(prevMessages)) {
            setMessages(
              prevMessages
                .filter(
                  (item): item is { speaker: string; text: string } =>
                    typeof item === "object" &&
                    item !== null &&
                    "speaker" in item &&
                    "text" in item &&
                    typeof item.speaker === "string" &&
                    typeof item.text === "string"
                )
                .map((item) => ({
                  speaker: item.speaker === "user" ? "YOU" : "FRIDAY",
                  text: item.text,
                }))
            );
          }

          break;
        }

        case "transcript": {
          const speaker =
            message.speaker === "user" ? "YOU" : "FRIDAY";

          const text =
            typeof message.text === "string" ? message.text : "";

          if (text) {
            setMessages((previous) => [
              ...previous,
              { speaker, text },
            ]);
          }

          break;
        }

        case "session_title_updated": {
          const session = message.session;

          if (
            typeof session === "object" &&
            session !== null &&
            "title" in session &&
            "curr_session_title" in session
          ) {
            const title = session.title;

            if (typeof title === "string" && title.trim()) {
              setCurr_session(title);

              setSessionTitles((previous) => {
                const updated = previous.filter(
                  (item) =>
                    item !== title && item !== "New Conversation"
                );

                return [title, ...updated];
              });
            }
          }

          break;
        }

        case "start_camera": {
          const facing =
            typeof message.facing === "string"
              ? message.facing
              : "front";

          setCaptureError("");

          void fridayVisual
            .startCamera(
              facing,
              (data) => fridaySocket.sendJson(data),
              videoRef.current
            )
            .then(() => {
              setCaptureMode("camera");
            })
            .catch((error) => {
              console.error("Camera error:", error);

              setCaptureError(
                error instanceof Error
                  ? error.message
                  : "Camera could not start."
              );
            });

          break;
        }

        case "stop_camera": {
          fridayVisual.stopCamera();
          setCaptureMode(null);
          break;
        }

        case "start_screen": {
          console.log("START SCREEN MESSAGE RECEIVED");
          setScreenRequestPending(true);
          setCaptureError("");
          void handleStartScreen();
          break;
        }

        case "stop_screen": {
          fridayVisual.stopScreen();
          setCaptureMode(null);
          setScreenRequestPending(false);
          break;
        }

        default:
          console.log("Friday message:", message);
      }
    });

    const removeAudioListener = fridaySocket.onAudio((audio) => {
      void fridayAudio.playAudio(audio, (volume) => {
        setAiLevel(volume);
      });
    });

    return () => {
      removeMessageListener();
      removeAudioListener();
    };
  }, []);

  useEffect(() => {
    return () => {
      fridaySocket.disconnect();
      fridayVisual.stopLocal();
      void fridayAudio.stopMicrophone();
    };
  }, []);

  const handleVoiceToggle = async () => {
    if (connecting) return;

    if (listening) {
      await fridayAudio.stopMicrophone();
      setMicLevel(0);
      setAiLevel(0);
      setListening(false);
      return;
    }

    try {
      setConnecting(true);

      if (!fridaySocket.isConnected()) {
        const apiUrl =
          import.meta.env.VITE_API_URL || "http://localhost:8000";

        const wsUrl =
          apiUrl
            .replace(/^https:/, "wss:")
            .replace(/^http:/, "ws:")
            .replace(/\/$/, "") + "/ws/live";

        await fridaySocket.connect(wsUrl);
      }

      setConnected(true);

      await fridayAudio.startMicrophone(
        (audio) => {
          fridaySocket.sendAudio(audio);
        },
        (volume) => {
          setMicLevel(volume);
        }
      );

      setListening(true);
    } catch (error) {
      console.error("Friday voice connection error:", error);

      setConnected(fridaySocket.isConnected());
      setListening(false);

      await fridayAudio.stopMicrophone();
    } finally {
      setConnecting(false);
    }
  };

  const handleStartScreen = async () => {
    try {
      setCaptureError("");

      await fridayVisual.startScreen(
        (data) => fridaySocket.sendJson(data),
        videoRef.current
      );

      setScreenRequestPending(false);
      setCaptureMode("screen");
    } catch (error) {
      console.error("Screen sharing error:", error);

      setCaptureError(
        error instanceof Error
          ? error.message
          : "Screen sharing could not start."
      );
    }
  };

  
return (
  <>
    <aside
      className={` absolute right-7 top-37.25 bottom-0 z-12 flex flex-col gap-4 w-85 overflow-y-auto overflow-x-hidden pb-6.25 scrollbar-none
        max-[1100px]:w-72.5 max-[880px]:fixed max-[880px]:right-0 max-[880px]:top-0 max-[880px]:bottom-0 max-[880px]:z-50 max-[880px]:w-77.5 max-[880px]:bg-[rgba(2,13,25,0.98)] max-[880px]:px-3.75 max-[880px]:pt-16.25 max-[880px]:pb-5 max-[880px]:shadow-[-10px_0_30px_rgba(0,0,0,0.8)] max-[880px]:border-l max-[880px]:border-cyan-400/40 max-[880px]:transition-transform max-[880px]:duration-300 max-[880px]:ease-out
        ${
          rightOpen
            ? "max-[880px]:translate-x-0"
            : "max-[880px]:translate-x-full"
        }
      `}
    >
      <Transcript
        title="Live Transcript"
        status={listening ? "LISTENING" : "AWAITING INPUT"}
        emptyHeading="Friday is listening"
        emptySubtitle="Your conversation will appear here"
        indicator="VOICE CHANNEL READY"
        items={messages}
      />

      <Transcript
        title="Session History"
        status="PREVIOUS SESSIONS"
        emptyHeading="No conversations yet"
        emptySubtitle="Your previous conversations will appear here"
        indicator="SESSION HISTORY"
        items={sessionTitles.map((title) => ({
          speaker: "SESSION",
          text: title,
        }))}
      />

      <section className="mx-2 mb-3 flex w-[calc(100%-16px)] min-w-0 flex-col rounded-[19px] border border-[rgba(0,151,232,0.31)] bg-[linear-gradient(180deg,rgba(3,20,34,0.84),rgba(2,13,25,0.66))] p-[17px_18px] shadow-[inset_0_0_28px_rgba(0,112,198,0.035)]">

        <div className="flex shrink-0 items-center gap-6 text-[15px] font-medium text-[#edf5fa]">
          <span className="h-2.5 w-2.5 ml-1 translate-x-3 shrink-0 rounded-full bg-[#00efb0] shadow-[0_0_10px_#00efb0]" />

          <span>
            {captureMode === "camera"
              ? "Camera"
              : captureMode === "screen"
                ? "Screen Sharing"
                : "Visual Access"}
          </span>

          {captureMode && (
            <span className="ml-auto text-[10px] font-semibold tracking-wider text-cyan-400">
              LIVE
            </span>
          )}
        </div>

        <div className="relative mt-3 flex min-h-32.5 w-full min-w-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-[rgba(0,143,224,0.25)] bg-[rgba(0,8,18,0.22)] p-3">

          {screenRequestPending && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#020812]/90 p-5 text-center backdrop-blur-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-2xl text-cyan-400">
                ◉
              </div>

              <p className="text-sm text-[#e5f5ff]">
                Friday wants to see your screen.
              </p>

              <p className="text-xs text-[#829aaa]">
                Waiting for screen sharing permission...
              </p>
            </div>
          )}

          {captureError && (
            <div className="absolute inset-x-3 top-3 z-20 rounded-lg border border-red-400/30 bg-red-500/10 p-3 text-xs text-red-300">
              {captureError}
            </div>
          )}

          <div className="relative flex h-full min-h-32.5 w-full items-center justify-center overflow-hidden rounded-lg bg-[#01050b]">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-contain"
            />

            {!captureMode && !screenRequestPending && !captureError && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
                <span className="text-3xl text-cyan-400/50">◉</span>
                <span className="text-[10px] tracking-[2px] text-[#63839d]">
                  VISUAL ACCESS STANDBY
                </span>
              </div>
            )}

            {captureMode && (
              <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded-full border border-cyan-400/20 bg-black/70 px-3 py-1">
                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
                <span className="text-[10px] text-cyan-300">
                  {captureMode === "camera"
                    ? "CAMERA ACTIVE"
                    : "SCREEN SHARING"}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      <StatusPanel
        listening={listening}
        connected={connected}
      />
    </aside>

    <main className="absolute left-92 right-92 top-31.5 bottom-0 z-5 pointer-events-none max-[1100px]:left-77.5 max-[1100px]:right-77.5 max-[880px]:left-0 max-[880px]:right-0 max-[880px]:top-22.5 max-[700px]:top-22.5">
      <div className="pointer-events-none absolute inset-0 z-2">
        <JarvisCore
          listening={listening}
          micLevel={micLevel}
          aiLevel={aiLevel}
        />
      </div>

      <div className="pointer-events-auto absolute left-1/2 top-82.25 z-8 w-117.5 -translate-x-1/2 max-[1100px]:w-105 max-[880px]:top-auto max-[880px]:bottom-8.75 max-[880px]:w-[90%] max-[880px]:max-w-90 max-[700px]:bottom-8.75">
        <VoiceControl
          listening={listening}
          onToggle={handleVoiceToggle}
          disabled={connecting}
        />
      </div>

      <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-center text-[11px] tracking-[0.5px] text-[#45677d] max-[880px]:hidden">
        JARVIS - ADVANCED PERSONAL ASSISTANT
      </div>
    </main>
  </>
)
};
