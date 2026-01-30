export interface SongAnalysis {
  genre: string;
  subGenres: string[];
  mood: string;
  energy: string;
  instruments: string[];
  bpmEstimate: number;
  keySignature: string;
  style: string;
  era: string;
  descriptors: string[];
}

export interface LyriaPrompt {
  weightedPrompts: Array<{ text: string; weight: number }>;
  config: MusicGenerationConfig;
}

export interface MusicGenerationConfig {
  bpm: number;
  density: number;
  brightness: number;
  temperature: number;
  scale: string;
  guidance: number;
  muteBass: boolean;
  muteDrums: boolean;
  onlyBassAndDrums: boolean;
  musicGenerationMode: 'QUALITY' | 'DIVERSITY' | 'VOCALIZATION';
}

export interface PromptHistoryItem {
  id: string;
  timestamp: number;
  userPrompt: string;
  referenceUrl?: string;
  analysis?: SongAnalysis;
  lyriaPrompts: LyriaPrompt;
}

export interface SavedRadio {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  userPrompt: string;
  referenceUrl?: string;
  analysis?: SongAnalysis;
  lyriaPrompts: LyriaPrompt;
}

export type AppView = 'setup' | 'dashboard';

export type PlaybackState = 'stopped' | 'playing' | 'paused';

export type EnergyLevel = 'very-calm' | 'calm' | 'medium' | 'high' | 'very-high' | 'aggressive';

export const ENERGY_OPTIONS: { value: EnergyLevel; label: string; description: string }[] = [
  { value: 'very-calm', label: 'Very Calm', description: 'Ambient, meditative' },
  { value: 'calm', label: 'Calm', description: 'Relaxed, chill' },
  { value: 'medium', label: 'Medium', description: 'Balanced energy' },
  { value: 'high', label: 'High', description: 'Upbeat, energetic' },
  { value: 'very-high', label: 'Very High', description: 'Intense, powerful' },
  { value: 'aggressive', label: 'AGGRESSIVE++', description: 'Brutal, relentless' },
];

export const DEFAULT_CONFIG: MusicGenerationConfig = {
  bpm: 120,
  density: 0.5,
  brightness: 0.5,
  temperature: 1.0,
  scale: 'SCALE_UNSPECIFIED',
  guidance: 4.0,
  muteBass: false,
  muteDrums: false,
  onlyBassAndDrums: false,
  musicGenerationMode: 'QUALITY',
};

export const SCALE_OPTIONS = [
  { value: 'SCALE_UNSPECIFIED', label: 'Auto (Model decides)' },
  { value: 'C_MAJOR_A_MINOR', label: 'C Major / A Minor' },
  { value: 'D_FLAT_MAJOR_B_FLAT_MINOR', label: 'D♭ Major / B♭ Minor' },
  { value: 'D_MAJOR_B_MINOR', label: 'D Major / B Minor' },
  { value: 'E_FLAT_MAJOR_C_MINOR', label: 'E♭ Major / C Minor' },
  { value: 'E_MAJOR_D_FLAT_MINOR', label: 'E Major / C♯ Minor' },
  { value: 'F_MAJOR_D_MINOR', label: 'F Major / D Minor' },
  { value: 'G_FLAT_MAJOR_E_FLAT_MINOR', label: 'G♭ Major / E♭ Minor' },
  { value: 'G_MAJOR_E_MINOR', label: 'G Major / E Minor' },
  { value: 'A_FLAT_MAJOR_F_MINOR', label: 'A♭ Major / F Minor' },
  { value: 'A_MAJOR_G_FLAT_MINOR', label: 'A Major / F♯ Minor' },
  { value: 'B_FLAT_MAJOR_G_MINOR', label: 'B♭ Major / G Minor' },
  { value: 'B_MAJOR_A_FLAT_MINOR', label: 'B Major / G♯ Minor' },
];
