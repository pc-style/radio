import { GoogleGenAI, Type } from '@google/genai';
import type { SongAnalysis, LyriaPrompt, MusicGenerationConfig } from '../types';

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

Based on the user's description and optionally a reference song analysis, create optimal weighted prompts for Lyria.

## Lyria Prompting Tips:
- Use descriptive adjectives for mood, genre, and instrumentation
- Combine multiple prompts with different weights to blend influences
- Weights typically range from 0.1 to 2.0 (1.0 is standard)
- Be specific with instruments: "303 Acid Bass", "TR-909 Drum Machine", "Rhodes Piano"
- Include mood descriptors: "Dreamy", "Upbeat", "Ominous Drone", "Ethereal Ambience"
- Use genre-specific terms: "Minimal Techno", "Lo-Fi Hip Hop", "Afrobeat", "Synthpop"

## Known Genre Examples:
- Acid Jazz, Afrobeat, Bluegrass, Bossa Nova, Breakbeat, Celtic Folk, Chillout, Chiptune
- Deep House, Disco Funk, Drum & Bass, Dubstep, EDM, Electro Swing, G-funk
- Glitch Hop, Grime, Hyperpop, Indie Folk, Jam Band, Jazz Fusion, Lo-Fi Hip Hop
- Minimal Techno, Neo-Soul, Psytrance, Reggaeton, Shoegaze, Ska, Synthpop, Trap Beat
- Trip Hop, Vaporwave, Witch house

## For unknown/new genres:
Use Google Search to understand the genre characteristics before prompting.
For example, "Brazilian phonk" has specific bass-heavy, aggressive characteristics.

## Output Requirements:
- Create 2-5 weighted prompts that capture the essence
- Set appropriate BPM (60-200)
- Set density (0.0-1.0) based on how busy the music should be
- Set brightness (0.0-1.0) based on tonal quality
- Choose appropriate scale if the reference had a clear key
- Set guidance (0.0-6.0) - higher = stricter prompt adherence but more abrupt transitions`;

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
  analysis?: SongAnalysis
): Promise<LyriaPrompt> {
  const client = getGemini();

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

  contextPrompt += `## User's Request:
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

  const config: MusicGenerationConfig = {
    bpm: Math.min(200, Math.max(60, result.suggestedBpm || 120)),
    density: Math.min(1, Math.max(0, result.suggestedDensity ?? 0.5)),
    brightness: Math.min(1, Math.max(0, result.suggestedBrightness ?? 0.5)),
    temperature: 1.0,
    scale: result.suggestedScale || 'SCALE_UNSPECIFIED',
    guidance: Math.min(6, Math.max(0, result.suggestedGuidance ?? 4.0)),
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
