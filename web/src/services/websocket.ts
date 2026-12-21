export type FridayMessage = {
  type: string;
  [key: string]: unknown;
};

type MessageHandler = (message: FridayMessage) => void;
type AudioHandler = (audio: ArrayBuffer) => void;

class FridayWebSocket {
  private socket: WebSocket | null = null;
  private messageHandlers: MessageHandler[] = [];
  private audioHandlers: AudioHandler[] = [];

  connect(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }

      const socket = new WebSocket(url);
      this.socket = socket;
      socket.binaryType = "arraybuffer";

      socket.onopen = () => resolve();

      socket.onerror = () => {
        reject(new Error("Could not connect to Friday server."));
      };

      socket.onclose = () => {
        console.log("Friday WebSocket disconnected");
      };

      socket.onmessage = async (event) => {
        if (event.data instanceof ArrayBuffer) {
          this.audioHandlers.forEach(handler => handler(event.data));
          return;
        }

        if (event.data instanceof Blob) {
          const buffer = await event.data.arrayBuffer();
          this.audioHandlers.forEach(handler => handler(buffer));
          return;
        }

        try {
          const message = JSON.parse(event.data) as FridayMessage;
          this.messageHandlers.forEach(handler => handler(message));
        } catch (error) {
          console.error("Invalid Friday message:", error);
        }
      };
    });
  }

  sendAudio(audio: ArrayBuffer): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(audio);
    }
  }

  sendJson(data: object): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
    }
  }

  onMessage(handler: MessageHandler): () => void {
    this.messageHandlers.push(handler);

    return () => {
      this.messageHandlers = this.messageHandlers.filter(
        item => item !== handler
      );
    };
  }

  onAudio(handler: AudioHandler): () => void {
    this.audioHandlers.push(handler);

    return () => {
      this.audioHandlers = this.audioHandlers.filter(
        item => item !== handler
      );
    };
  }

  disconnect(): void {
    this.socket?.close();
    this.socket = null;
  }

  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}

export const fridaySocket = new FridayWebSocket();