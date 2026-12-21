
type AudioSender = (audio: ArrayBuffer) => void;
type VolumeHandler = (volume: number) => void;

class FridayAudio {
  private context: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private muteGain: GainNode | null = null;

  private playbackAnalyser: AnalyserNode | null = null;
  private playbackData: Float32Array<ArrayBuffer> | null = null;
  private playbackFrame: number | null = null;
  private playbackVolume = 0;
  private playbackVolumeHandler?: VolumeHandler;

  private nextPlaybackTime = 0;
  private smoothedVolume = 0;

  // Track currently playing audio sources
  private activePlaybackSources = new Set<AudioBufferSourceNode>();

  // Voice activity detection
  private speechFrames = 0;
  private readonly speechThreshold = 0.045;
  private readonly requiredSpeechFrames = 3;


async startMicrophone(
  sendAudio: AudioSender,
  onVolume?: VolumeHandler
): Promise<void> {
  if (this.stream) return;

  // Reuse the existing AudioContext.
  // Create a new one only if it doesn't exist or was closed.
  if (!this.context || this.context.state === "closed") {
    this.context = new AudioContext();

    // Old playback nodes cannot be reused with a new context.
    this.playbackAnalyser = null;
    this.playbackData = null;
    this.playbackFrame = null;
    this.nextPlaybackTime = 0;
  }

  await this.context.resume();

  this.stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  });

  this.source = this.context.createMediaStreamSource(this.stream);

  this.processor = this.context.createScriptProcessor(4096, 1, 1);

  this.muteGain = this.context.createGain();
  this.muteGain.gain.value = 0;

  this.processor.onaudioprocess = (event) => {
    if (!this.context) return;

    const input = event.inputBuffer.getChannelData(0);

    let sum = 0;

    for (let i = 0; i < input.length; i++) {
      sum += input[i] * input[i];
    }

    const rms = Math.sqrt(sum / input.length);

    const volume = Math.min(1, rms * 5);

    this.smoothedVolume =
      this.smoothedVolume * 0.7 + volume * 0.3;

    onVolume?.(this.smoothedVolume);

    // Barge-in detection
    if (this.activePlaybackSources.size > 0) {
      if (rms > this.speechThreshold) {
        this.speechFrames++;

        if (this.speechFrames >= this.requiredSpeechFrames) {
          console.log("User interrupted Friday!");
          this.interruptPlayback();
        }
      } else {
        this.speechFrames = 0;
      }
    } else {
      this.speechFrames = 0;
    }

    const pcm = this.convertToPCM16(
      input,
      this.context.sampleRate,
      16000
    );

    sendAudio(pcm);
  };

  this.source.connect(this.processor);
  this.processor.connect(this.muteGain);
  this.muteGain.connect(this.context.destination);

  console.log("Microphone started. AudioContext:", this.context.state);
}


  private convertToPCM16(
    input: Float32Array,
    inputRate: number,
    outputRate: number
  ): ArrayBuffer {
    const ratio = inputRate / outputRate;

    const outputLength = Math.floor(input.length / ratio);

    const buffer = new ArrayBuffer(outputLength * 2);

    const view = new DataView(buffer);

    for (let i = 0; i < outputLength; i++) {
      const position = i * ratio;

      const index = Math.floor(position);
      const fraction = position - index;

      const first = input[index] ?? 0;

      const second =
        input[Math.min(index + 1, input.length - 1)] ?? first;

      const sample = first + (second - first) * fraction;

      const clamped = Math.max(-1, Math.min(1, sample));

      const pcmValue =
        clamped < 0 ? clamped * 32768 : clamped * 32767;

      view.setInt16(i * 2, pcmValue, true);
    }

    return buffer;
  }

  async playAudio(
    audioData: ArrayBuffer,
    onVolume?: VolumeHandler
  ): Promise<void> {
    if (!this.context) return;

    const int16 = new Int16Array(audioData);

    if (int16.length === 0) return;

    const audioBuffer = this.context.createBuffer(
      1,
      int16.length,
      24000
    );

    const channel = audioBuffer.getChannelData(0);

    for (let i = 0; i < int16.length; i++) {
      channel[i] = int16[i] / 32768;
    }

    if (!this.playbackAnalyser) {
      this.playbackAnalyser = this.context.createAnalyser();

      this.playbackAnalyser.fftSize = 1024;

      this.playbackData = new Float32Array(
        this.playbackAnalyser.fftSize
      );

      this.playbackAnalyser.connect(this.context.destination);
    }

    this.playbackVolumeHandler = onVolume;

    const source = this.context.createBufferSource();

    source.buffer = audioBuffer;

    // Track this source so it can be stopped during interruption
    this.activePlaybackSources.add(source);

    source.onended = () => {
      this.activePlaybackSources.delete(source);
    };

    source.connect(this.playbackAnalyser);

    const startTime = Math.max(
      this.context.currentTime,
      this.nextPlaybackTime
    );

    source.start(startTime);

    this.nextPlaybackTime = startTime + audioBuffer.duration;

    // Monitor playback volume
    if (this.playbackFrame === null) {
      const monitorPlayback = () => {
        if (!this.playbackAnalyser || !this.playbackData) {
          this.playbackFrame = null;
          return;
        }

        this.playbackAnalyser.getFloatTimeDomainData(
          this.playbackData
        );

        let sum = 0;

        for (let i = 0; i < this.playbackData.length; i++) {
          sum += this.playbackData[i] * this.playbackData[i];
        }

        const rms = Math.sqrt(
          sum / this.playbackData.length
        );

        const volume = Math.min(1, rms * 6);

        const smoothing =
          volume > this.playbackVolume ? 0.35 : 0.12;

        this.playbackVolume +=
          (volume - this.playbackVolume) * smoothing;

        this.playbackVolumeHandler?.(this.playbackVolume);

        this.playbackFrame = requestAnimationFrame(
          monitorPlayback
        );
      };

      this.playbackFrame = requestAnimationFrame(
        monitorPlayback
      );
    }
  }

  // Stop all currently playing and scheduled audio
  interruptPlayback(): void {
    for (const source of this.activePlaybackSources) {
      try {
        source.stop();
      } catch {
        // Source may already have stopped
      }
    }

    this.activePlaybackSources.clear();

    this.nextPlaybackTime = this.context?.currentTime ?? 0;

    this.playbackVolume = 0;

    this.speechFrames = 0;

    this.playbackVolumeHandler?.(0);
  }

  async stopMicrophone(): Promise<void> {
  this.speechFrames = 0;
  this.smoothedVolume = 0;

  // Disconnect microphone processing
  this.processor?.disconnect();
  this.source?.disconnect();
  this.muteGain?.disconnect();

  // Stop microphone hardware
  this.stream?.getTracks().forEach(track => track.stop());

  // Clear microphone references
  this.processor = null;
  this.source = null;
  this.muteGain = null;
  this.stream = null;
}
}

export const fridayAudio = new FridayAudio();
