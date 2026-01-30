import { GoogleGenAI, Type } from '@google/genai';
import type { SongAnalysis, LyriaPrompt, MusicGenerationConfig, EnergyLevel } from '../types';

let ai: GoogleGenAI | null = null;

export function initializeGemini(apiKey: string): GoogleGenAI {
  ai = new GoogleGenAI({ apiKey });
  return ai;
}

export function getGemini(): GoogleGenAI {
  if (!ai) {
    const storedKey = localStorage.getItem('gemini_api_key');
    if (storedKey) {
      ai = new GoogleGenAI({ apiKey: storedKey });
    } else {
      throw new Error('Gemini API not initialized. Please provide an API key.');
    }
  }
  return ai;
}

const SONG_ANALYSIS_PROMPT = `You are a music analysis expert. Analyze this song and extract its musical characteristics.

IMPORTANT: For newer or niche genres (like "Brazilian phonk", "Phonk", "Drift phonk", "Hardwave", "Dariacore", etc.), use Google Search to research and understand the genre properly before analyzing.

Analyze the song for:
1. Primary genre and sub-genres (be specific - e.g., "Brazilian phonk" not just "electronic")
2. Mood and emotional feel
3. Energy level (low/medium/high/intense)
4. Key instruments and sounds
5. Estimated BPM
6. Musical key/scale if detectable
7. Overall style and era
8. Descriptive words that capture the vibe

Be specific and accurate. If you don't recognize a genre, search for it first.`;

const songAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    genre: { type: Type.STRING, description: 'Primary music genre' },
    subGenres: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Sub-genres or related genres',
    },
    mood: { type: Type.STRING, description: 'Overall mood/emotional feel' },
    energy: {
      type: Type.STRING,
      enum: ['low', 'medium', 'high', 'intense'],
      description: 'Energy level',
    },
    instruments: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Key instruments and sounds',
    },
    bpmEstimate: { type: Type.NUMBER, description: 'Estimated BPM (60-200)' },
    keySignature: { type: Type.STRING, description: 'Musical key if detectable' },
    style: { type: Type.STRING, description: 'Overall musical style' },
    era: { type: Type.STRING, description: 'Musical era or time period feel' },
    descriptors: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Descriptive words capturing the vibe',
    },
  },
  required: ['genre', 'subGenres', 'mood', 'energy', 'instruments', 'bpmEstimate', 'style', 'descriptors'],
};

export async function analyzeSong(youtubeUrl: string): Promise<SongAnalysis> {
  const client = getGemini();

  const response = await client.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        parts: [
          { fileData: { fileUri: youtubeUrl } },
          { text: SONG_ANALYSIS_PROMPT },
        ],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: songAnalysisSchema,
      tools: [{ googleSearch: {} }],
    },
  });

  const text = response.text ?? '';
  return JSON.parse(text) as SongAnalysis;
}

const LYRIA_PROMPT_GENERATION = `You are an expert at crafting prompts for Lyria RealTime music generation.

## CRITICAL: Prompts must be SHORT (2-5 words max)
Lyria works best with concise tags, NOT sentences. 

GOOD examples: "Minimal Techno", "Deep Bass", "808 Hip Hop Beat", "Dreamy", "Afrobeat", "TR-909 Drum Machine"
BAD examples: "Aggressive Brazilian Phonk with heavy distorted 808 bass" (too long!)

## Prompt Categories (pick from these styles):
- Instruments: "303 Acid Bass", "808 Beat", "Rhodes Piano", "Sitar", "TR-909 Drums", "Synth Pads", "Harmonica"
- Genres: "Minimal Techno", "Lo-Fi Hip Hop", "Afrobeat", "Deep House", "Trap Beat", "Bossa Nova", "Psytrance"
- Moods: "Dreamy", "Dark", "Upbeat", "Chill", "Ethereal", "Aggressive", "Melancholic"
- Descriptors: "Fat Beats", "Tight Groove", "Lo-fi", "Live Performance", "Danceable"

## For unknown/new genres:
Use Google Search to understand the genre, then translate to SHORT Lyria-compatible tags.
Example: "Brazilian phonk" → prompts like "Phonk", "808 Bass", "Dark", "Aggressive"

## Output Requirements:
- Create 3-5 weighted prompts, each 2-5 words MAX
- Set appropriate BPM (60-200)
- Set density (0.0-1.0) based on how busy the music should be
- Set brightness (0.0-1.0) based on tonal quality
- Set guidance (0.0-6.0) - higher = stricter prompt adherence`;

const lyriaPromptSchema = {
  type: Type.OBJECT,
  properties: {
    weightedPrompts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING, description: 'Prompt text for Lyria' },
          weight: { type: Type.NUMBER, description: 'Weight from 0.1 to 2.0' },
        },
        required: ['text', 'weight'],
      },
      description: 'Array of weighted prompts for Lyria',
    },
    suggestedBpm: { type: Type.NUMBER, description: 'Suggested BPM (60-200)' },
    suggestedDensity: { type: Type.NUMBER, description: 'Suggested density (0.0-1.0)' },
    suggestedBrightness: { type: Type.NUMBER, description: 'Suggested brightness (0.0-1.0)' },
    suggestedScale: { type: Type.STRING, description: 'Suggested scale enum value' },
    suggestedGuidance: { type: Type.NUMBER, description: 'Suggested guidance (0.0-6.0)' },
  },
  required: ['weightedPrompts', 'suggestedBpm', 'suggestedDensity', 'suggestedBrightness', 'suggestedGuidance'],
};

export async function generateLyriaPrompt(
  userPrompt: string,
  analysis?: SongAnalysis,
  energy?: EnergyLevel,
  bpm?: number
): Promise<LyriaPrompt> {
  const client = getGemini();

  const energyDescriptions: Record<EnergyLevel, string> = {
    'very-calm': 'very calm, ambient, meditative',
    calm: 'calm, relaxed, chill',
    medium: 'balanced, moderate energy',
    high: 'high energy, upbeat, driving',
    'very-high': 'very high energy, intense, powerful',
    aggressive: 'extremely aggressive, brutal, relentless, chaotic',
  };

  let contextPrompt = LYRIA_PROMPT_GENERATION + '\n\n';

  if (analysis) {
    contextPrompt += `## Reference Song Analysis:
- Genre: ${analysis.genre}
- Sub-genres: ${analysis.subGenres.join(', ')}
- Mood: ${analysis.mood}
- Energy: ${analysis.energy}
- Instruments: ${analysis.instruments.join(', ')}
- BPM: ~${analysis.bpmEstimate}
- Key: ${analysis.keySignature || 'Unknown'}
- Style: ${analysis.style}
- Era: ${analysis.era}
- Descriptors: ${analysis.descriptors.join(', ')}

`;
  }

  contextPrompt += `## User Settings:
- Target BPM: ${bpm || 120}
- Energy Level: ${energy ? energyDescriptions[energy] : 'medium'}

## User's Request:
${userPrompt}

Generate optimal Lyria prompts that capture this vision${analysis ? ', influenced by the reference song' : ''}.`;

  const response = await client.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{ parts: [{ text: contextPrompt }] }],
    config: {
      responseMimeType: 'application/json',
      responseSchema: lyriaPromptSchema,
      tools: [{ googleSearch: {} }],
    },
  });

  const text = response.text ?? '';
  const result = JSON.parse(text);

  const densityFromEnergy: Record<EnergyLevel, number> = {
    'very-calm': 0.2,
    calm: 0.35,
    medium: 0.5,
    high: 0.65,
    'very-high': 0.8,
    aggressive: 0.95,
  };

  const config: MusicGenerationConfig = {
    bpm: bpm ? Math.min(200, Math.max(60, bpm)) : Math.min(200, Math.max(60, result.suggestedBpm || 120)),
    density: energy ? densityFromEnergy[energy] : Math.min(1, Math.max(0, result.suggestedDensity ?? 0.5)),
    brightness: Math.min(1, Math.max(0, result.suggestedBrightness ?? 0.5)),
    temperature: 1.0,
    scale: result.suggestedScale || 'SCALE_UNSPECIFIED',
    guidance: energy === 'aggressive' ? 5.5 : Math.min(6, Math.max(0, result.suggestedGuidance ?? 4.0)),
    muteBass: false,
    muteDrums: false,
    onlyBassAndDrums: false,
    musicGenerationMode: 'QUALITY',
  };

  return {
    weightedPrompts: result.weightedPrompts,
    config,
  };
}

const PROMPT_SUGGESTION_TEMPLATE = `You are helping a user create an AI music radio station. Based on the given context, suggest a creative 1-3 sentence description of the radio vibe they might want.

Be creative and specific about:
- Mood and atmosphere
- Use cases (coding, working out, relaxing, driving, etc.)
- Specific sounds or textures they might want

Keep it natural and conversational. Output ONLY the suggestion text, no quotes or explanation.`;

const promptSuggestionSchema = {
  type: Type.OBJECT,
  properties: {
    suggestion: { type: Type.STRING, description: 'The suggested prompt text' },
  },
  required: ['suggestion'],
};

export async function generatePromptSuggestion(
  analysis: SongAnalysis | null,
  energy: EnergyLevel,
  bpm: number
): Promise<string> {
  const client = getGemini();

  const energyDescriptions: Record<EnergyLevel, string> = {
    'very-calm': 'very calm and ambient',
    calm: 'calm and relaxed',
    medium: 'balanced and moderate energy',
    high: 'high energy and upbeat',
    'very-high': 'very high energy and intense',
    aggressive: 'extremely aggressive, brutal, and relentless',
  };

  let context = PROMPT_SUGGESTION_TEMPLATE + '\n\n';

  if (analysis) {
    context += `Reference Song Analysis:
- Genre: ${analysis.genre}
- Mood: ${analysis.mood}
- Style: ${analysis.style}
- Descriptors: ${analysis.descriptors.join(', ')}

`;
  }

  context += `User Settings:
- Energy Level: ${energyDescriptions[energy]}
- BPM: ${bpm}

Generate a creative prompt suggestion that matches these settings${analysis ? ' and the reference song' : ''}.`;

  const response = await client.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{ parts: [{ text: context }] }],
    config: {
      responseMimeType: 'application/json',
      responseSchema: promptSuggestionSchema,
    },
  });

  const text = response.text ?? '';
  const result = JSON.parse(text);
  return result.suggestion;
}
