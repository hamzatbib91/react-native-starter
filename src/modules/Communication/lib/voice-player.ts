import AudioRecorderPlayer from 'react-native-audio-recorder-player';

/**
 * Global voice-note playback singleton — only one note plays at a time.
 * Components subscribe per message id; when another note starts, the previous stops.
 */
export type PlaybackProgress = {
  positionMs: number;
  durationMs: number;
  playing: boolean;
};

type Listener = (progress: PlaybackProgress) => void;

class VoicePlayerManager {
  private player = new AudioRecorderPlayer();
  private activeId: number | null = null;
  private listeners = new Map<number, Listener>();

  subscribe(messageId: number, listener: Listener): () => void {
    this.listeners.set(messageId, listener);
    return () => {
      this.listeners.delete(messageId);
    };
  }

  private emit(messageId: number, progress: PlaybackProgress) {
    this.listeners.get(messageId)?.(progress);
  }

  isActive(messageId: number): boolean {
    return this.activeId === messageId;
  }

  async play(messageId: number, url: string): Promise<void> {
    if (this.activeId === messageId) {
      return;
    }
    await this.stop();
    this.activeId = messageId;
    this.player.addPlayBackListener((meta: { currentPosition: number; duration: number }) => {
      if (this.activeId !== messageId) return;
      const finished = meta.duration > 0 && meta.currentPosition >= meta.duration;
      this.emit(messageId, {
        positionMs: meta.currentPosition,
        durationMs: meta.duration,
        playing: !finished,
      });
      if (finished) {
        void this.stop();
      }
    });
    try {
      await this.player.startPlayer(url);
      this.player.setVolume(1.0);
      this.emit(messageId, { positionMs: 0, durationMs: 0, playing: true });
    } catch {
      this.activeId = null;
      this.emit(messageId, { positionMs: 0, durationMs: 0, playing: false });
    }
  }

  async pause(): Promise<void> {
    if (this.activeId === null) return;
    const id = this.activeId;
    try {
      await this.player.pausePlayer();
      this.listeners.get(id)?.({ positionMs: -1, durationMs: -1, playing: false });
    } catch {
      // already stopped
    }
  }

  async resume(): Promise<void> {
    if (this.activeId === null) return;
    const id = this.activeId;
    try {
      await this.player.resumePlayer();
      this.listeners.get(id)?.({ positionMs: -1, durationMs: -1, playing: true });
    } catch {
      // ignore
    }
  }

  async stop(): Promise<void> {
    if (this.activeId === null) return;
    const id = this.activeId;
    this.activeId = null;
    try {
      this.player.removePlayBackListener();
      await this.player.stopPlayer();
    } catch {
      // already stopped
    }
    this.emit(id, { positionMs: 0, durationMs: 0, playing: false });
  }
}

export const voicePlayer = new VoicePlayerManager();
export const audioRecorder = new AudioRecorderPlayer();
