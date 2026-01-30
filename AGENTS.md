# Radio from Song

AI-powered infinite radio generator based on reference songs and text prompts.

## Commands

- `bun dev` - Start development server
- `bun run build` - Build for production
- `bun run typecheck` - TypeScript type checking
- `bun run lint` - Run ESLint
- `bun run preview` - Preview production build

## Stack

- React 19 + TypeScript
- Vite 7
- Tailwind CSS 4
- @google/genai SDK (Gemini + Lyria RealTime)
- Lucide React icons

## Architecture

- `/src/components/` - React components
- `/src/lib/gemini.ts` - Gemini API integration for song analysis & prompt generation
- `/src/lib/lyria.ts` - Lyria RealTime WebSocket session management
- `/src/hooks/` - Custom React hooks
- `/src/types.ts` - TypeScript types and constants

## Notes

- Lyria RealTime uses WebSocket with v1alpha API version
- Audio output is 48kHz stereo 16-bit PCM
- BPM and Scale changes require context reset
- Gemini uses Google Search grounding for newer genres
