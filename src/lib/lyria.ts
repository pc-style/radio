import { GoogleGenAI, MusicGenerationMode, Scale, type LiveMusicServerMessage } from '@google/genai';
import type { MusicGenerationConfig } from '../types';

interface WeightedPrompt {
  text: string;
  weight: number;
}

interface LyriaCallbacks {
  onAudioChunk: (audioData: Float32Array) => void;
  onError: (error: Error) => void;
  onClose: () => void;
  onStateChange: (state: 'connecting' | 'connected' | 'playing' | 'paused' | 'stopped' | 'error') => void;
}

class LyriaSession {
  private session: Awaited<ReturnType<typeof this.connect>> | null = null;
  private audioCtx: AudioContext | null = null;
  private nextStartTime = 0;
  private callbacks: LyriaCallbacks;
  private apiKey: string;

  constructor(apiKey: string, callbacks: LyriaCallbacks) {
    this.apiKey = apiKey;
    this.callbacks = callbacks;
  }

  private async connect(model: string) {
    const ai = new GoogleGenAI({
      apiKey: this.apiKey,
      apiVersion: 'v1alpha',
    });

    return ai.live.music.connect({
      model,
      callbacks: {
        onmessage: (message: LiveMusicServerMessage) => {
          if (message.serverContent?.audioChunks) {
            for (const chunk of message.serverContent.audioChunks) {
              if (chunk.data) {
                const binaryString = atob(chunk.data);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                  bytes[i] = binaryString.charCodeAt(i);
                }
                const int16Array = new Int16Array(bytes.buffer);
                const floatArray = new Float32Array(int16Array.length);
                for (let i = 0; i < int16Array.length; i++) {
                  floatArray[i] = int16Array[i] / 32768;
                }
                this.callbacks.onAudioChunk(floatArray);
                this.playAudio(floatArray);
              }
            }
          }
        },
        onerror: (error) => {
          this.callbacks.onError(new Error(error.message));
          this.callbacks.onStateChange('error');
        },
        onclose: () => {
          this.callbacks.onClose();
          this.callbacks.onStateChange('stopped');
        },
      },
    });
  }

  private playAudio(audioData: Float32Array) {
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new AudioContext({ sampleRate: 48000 });
      this.nextStartTime = this.audioCtx.currentTime;
    }

    const numChannels = 2;
    const samplesPerChannel = audioData.length / numChannels;
    const audioBuffer = this.audioCtx.createBuffer(numChannels, samplesPerChannel, 48000);

    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = audioBuffer.getChannelData(channel);
      for (let i = 0; i < samplesPerChannel; i++) {
        channelData[i] = audioData[i * numChannels + channel];
      }
    }

    const source = this.audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.audioCtx.destination);

    if (this.nextStartTime < this.audioCtx.currentTime) {
      this.nextStartTime = this.audioCtx.currentTime;
    }

    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;
  }

  async start(
    prompts: WeightedPrompt[],
    config: MusicGenerationConfig
  ): Promise<void> {
    this.callbacks.onStateChange('connecting');

    try {
      this.session = await this.connect('models/lyria-realtime-exp');
      this.callbacks.onStateChange('connected');

      await this.session.setMusicGenerationConfig({
        musicGenerationConfig: {
          bpm: config.bpm,
          density: config.density,
          brightness: config.brightness,
          temperature: config.temperature,
          guidance: config.guidance,
          muteBass: config.muteBass,
          muteDrums: config.muteDrums,
          onlyBassAndDrums: config.onlyBassAndDrums,
          musicGenerationMode: MusicGenerationMode[config.musicGenerationMode],
          ...(config.scale !== 'SCALE_UNSPECIFIED' && { scale: Scale[config.scale as keyof typeof Scale] }),
        },
      });

      await this.session.setWeightedPrompts({
        weightedPrompts: prompts,
      });

      this.session.play();
      this.callbacks.onStateChange('playing');
    } catch (error) {
      this.callbacks.onError(error instanceof Error ? error : new Error(String(error)));
      this.callbacks.onStateChange('error');
    }
  }

  async updatePrompts(prompts: WeightedPrompt[]): Promise<void> {
    if (!this.session) return;
    await this.session.setWeightedPrompts({ weightedPrompts: prompts });
  }

  async updateConfig(config: MusicGenerationConfig, resetContext = false): Promise<void> {
    if (!this.session) return;
    await this.session.setMusicGenerationConfig({
      musicGenerationConfig: {
        bpm: config.bpm,
        density: config.density,
        brightness: config.brightness,
        temperature: config.temperature,
        guidance: config.guidance,
        muteBass: config.muteBass,
        muteDrums: config.muteDrums,
        onlyBassAndDrums: config.onlyBassAndDrums,
        musicGenerationMode: MusicGenerationMode[config.musicGenerationMode],
        ...(config.scale !== 'SCALE_UNSPECIFIED' && { scale: Scale[config.scale as keyof typeof Scale] }),
      },
    });
    if (resetContext) {
      this.session.resetContext();
    }
  }

  play(): void {
    if (!this.session) return;
    this.session.play();
    this.callbacks.onStateChange('playing');
  }

  pause(): void {
    if (!this.session) return;
    this.session.pause();
    this.callbacks.onStateChange('paused');
  }

  stop(): void {
    if (!this.session) return;
    this.session.stop();
    this.callbacks.onStateChange('stopped');
  }

  close(): void {
    if (this.session) {
      this.session.close();
      this.session = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }
    this.callbacks.onStateChange('stopped');
  }

  resetContext(): void {
    if (!this.session) return;
    this.session.resetContext();
  }
}

export { LyriaSession };
export type { WeightedPrompt, LyriaCallbacks };
