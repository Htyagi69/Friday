import {useEffect, useRef, useState } from "react";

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

import "../index.css";


type TranscriptItem = {
  speaker: string;
  text: string;
};

interface ChatProps {
  setCurr_session: React.Dispatch<React.SetStateAction<string>>;
}

export default function Chat({setCurr_session}:ChatProps){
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

      // Firebase notifications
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
      
        // Listen for messages from Friday backend
        useEffect(() => {
          const removeMessageListener = fridaySocket.onMessage((message) => {
            
            switch (message.type) {
              case "title_list": {
                const titles = message.titles;
                const incomingTitle=message.curr_session_title
                setCurr_session(typeof incomingTitle==="string" && incomingTitle.trim()!==""? incomingTitle:"New Conversation" )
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
                         text: item.text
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
                const session=message.session
                if(typeof session==="object" && session!=null && "title" in session &&"curr_session_title" in session){
                  const title = session.title;
                  if(typeof title==="string" && title.trim())  setCurr_session(title)
                  if (typeof title === "string" && title.trim()) {
                    setSessionTitles((previous) => {
                    const updated = previous.filter(
                          (item) => item !== title && item !== "New Conversation"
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
               
                 void fridayVisual.startCamera(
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
                       error instanceof Error ? error.message : "Camera could not start."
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
                 // Wait for the user's click to open the browser screen picker.
                 console.log("START SCREEN MESSAGE RECEIVED");
                 setScreenRequestPending(true);
                 void handleStartScreen()
                 setCaptureError("");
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
      
        // Cleanup
        useEffect(() => {
          return () => {
            fridaySocket.disconnect();
            fridayVisual.stopLocal();
            void fridayAudio.stopMicrophone();
          };
        }, []);
      
        // Microphone button
        const handleVoiceToggle = async () => {
          if (connecting) return;
      
          // Stop microphone
          if (listening) {
            await fridayAudio.stopMicrophone();
            setMicLevel(0);
            setAiLevel(0);
            setListening(false);
            return;
          }
      
          try {
            setConnecting(true);
      
            // Connect to Friday backend
            if (!fridaySocket.isConnected()) {
              const apiUrl =
                import.meta.env.VITE_API_URL || "http://localhost:8000";
      
              const wsUrl = apiUrl
                .replace(/^https:/, "wss:")
                .replace(/^http:/, "ws:")
                .replace(/\/$/, "") + "/ws/live";
      
              await fridaySocket.connect(wsUrl);
            }
      
            setConnected(true);
      
            // Start microphone and stream audio
            await fridayAudio.startMicrophone((audio) => {
              fridaySocket.sendAudio(audio);
            },
            (volume) => {
          setMicLevel(volume);
        });
      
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
      
    return(
        <>
                  <aside className="right-column">
        
                  {/* Live conversation */}
                  <Transcript
                    title="Live Transcript"
                    status={listening ? "LISTENING" : "AWAITING INPUT"}
                    emptyHeading="Friday is listening"
                    emptySubtitle="Your conversation will appear here"
                    indicator="VOICE CHANNEL READY"
                    items={messages}
                  />
        
                  {/* Session history */}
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
        
                  {/* Stream */}
                <section
                  className="panel transcript stream-panel"
                  // hidden={!captureMode && !screenRequestPending && !captureError}
                >
                  <div className="panel-title">
                    <span className="dot" />
                    <span>
                      {captureMode === "camera"
                        ? "Camera"
                        : captureMode === "screen"
                          ? "Screen Sharing"
                          : "Visual Access"}
                    </span>
                  </div>
                
                  <div className="transcript-box">
                    {screenRequestPending && (
                      <div className="visual-request">
                        <p>Friday wants to see your screen.</p>
                      </div>
                    )}
                
                    {captureError && (
                      <p className="visual-error">{captureError}</p>
                    )}
                
                    <div className="stream-video-wrapper">
                      <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline
                        />
                    </div>
                  </div>
                </section>
        
                  <StatusPanel
                    listening={listening}
                    connected={connected}
                    />
        
                </aside>
        
                <main className="center-stage">
                  <JarvisCore listening={listening} micLevel={micLevel} aiLevel={aiLevel}/>
        
                  <VoiceControl
                    listening={listening}
                    onToggle={handleVoiceToggle}
                    disabled={connecting}
                  />
        
                  <div className="quote">
                    JARVIS - ADVANCED PERSONAL ASSISTANT
                  </div>
                </main>
         </>
    );
}

