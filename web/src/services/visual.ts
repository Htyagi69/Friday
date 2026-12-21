
type JsonSender = (data: object) => void;

class FridayVisual {
  private stream: MediaStream | null = null;
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private interval: ReturnType<typeof setInterval> | null = null;
  private sendingFrame = false;

  private async attachStream(
    stream: MediaStream,
    sender: JsonSender,
    videoElement: HTMLVideoElement | null,
    frameType: "camera_frame" | "screen_frame"
  ): Promise<void> {
    this.stopLocal();

    this.stream = stream;
    this.video = videoElement ?? document.createElement("video");
    this.canvas = document.createElement("canvas");

    this.video.srcObject = stream;
    this.video.muted = true;
    this.video.playsInline = true;

    await this.video.play();

    this.interval = setInterval(() => {
      void this.sendFrame(sender, frameType);
    }, 200);
  }

  async startCamera(
    facing: string,
    sender: JsonSender,
    videoElement: HTMLVideoElement | null
  ): Promise<void> {
    const facingMode =
      facing === "back" ? "environment" : "user";

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 640 },
        height: { ideal: 480 }
      }
    });

    await this.attachStream(
      stream,
      sender,
      videoElement,
      "camera_frame"
    );
  }

  async startScreen(
    sender: JsonSender,
    videoElement: HTMLVideoElement | null
  ): Promise<void> {
    // Must be called directly from a user click.
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 5, max: 10 }
      },
      audio: false
    });

    await this.attachStream(
      stream,
      sender,
      videoElement,
      "screen_frame"
    );

    stream.getVideoTracks()[0].addEventListener("ended", () => {
      this.stopLocal();
    });
  }

  private async sendFrame(
    sender: JsonSender,
    frameType: "camera_frame" | "screen_frame"
  ): Promise<void> {
    if (
      this.sendingFrame ||
      !this.video ||
      !this.canvas ||
      !this.stream ||
      this.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
      !this.video.videoWidth
    ) {
      return;
    }

    this.sendingFrame = true;

    try {
      const maxWidth = 640;
      const scale = Math.min(
        1,
        maxWidth / this.video.videoWidth
      );

      this.canvas.width = Math.round(
        this.video.videoWidth * scale
      );

      this.canvas.height = Math.round(
        this.video.videoHeight * scale
      );

      const context = this.canvas.getContext("2d");

      if (!context) return;

      context.drawImage(
        this.video,
        0,
        0,
        this.canvas.width,
        this.canvas.height
      );

      const blob = await new Promise<Blob | null>((resolve) => {
        this.canvas?.toBlob(resolve, "image/jpeg", 0.65);
      });

      if (!blob) return;

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
          if (typeof reader.result === "string") {
            resolve(reader.result);
          } else {
            reject(new Error("Could not read captured frame."));
          }
        };

        reader.onerror = () => reject(
          new Error("Could not encode captured frame.")
        );

        reader.readAsDataURL(blob);
      });

      // Backend expects Base64 without the data:image prefix.
      sender({
        type: frameType,
        data: dataUrl.split(",")[1]
      });
    } catch (error) {
      console.error("Frame capture error:", error);
    } finally {
      this.sendingFrame = false;
    }
  }

  stopLocal(): void {
    if (this.interval !== null) {
      clearInterval(this.interval);
      this.interval = null;
    }

    this.stream?.getTracks().forEach(track => track.stop());

    if (this.video) {
      this.video.pause();
      this.video.srcObject = null;
    }

    this.stream = null;
    this.video = null;
    this.canvas = null;
    this.sendingFrame = false;
  }

  stopCamera(): void {
    this.stopLocal();
  }

  stopScreen(): void {
    this.stopLocal();
  }
}

export const fridayVisual = new FridayVisual();
