import { useState } from 'react';
import { Music, Link, Sparkles, Loader2, ArrowRight, Key, AlertCircle } from 'lucide-react';
import type { SongAnalysis, LyriaPrompt } from '../types';
import { analyzeSong, generateLyriaPrompt, initializeGemini } from '../lib/gemini';

interface SetupPageProps {
  onComplete: (prompt: LyriaPrompt, analysis?: SongAnalysis, referenceUrl?: string, userPrompt?: string) => void;
  savedApiKey: string;
  onSaveApiKey: (key: string) => void;
}

export function SetupPage({ onComplete, savedApiKey, onSaveApiKey }: SetupPageProps) {
  const [apiKey, setApiKey] = useState(savedApiKey);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [userPrompt, setUserPrompt] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [analysis, setAnalysis] = useState<SongAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'api' | 'reference' | 'prompt'>('api');

  const handleApiKeySubmit = () => {
    if (!apiKey.trim()) {
      setError('Please enter your Gemini API key');
      return;
    }
    try {
      initializeGemini(apiKey.trim());
      onSaveApiKey(apiKey.trim());
      setStep('reference');
      setError(null);
    } catch {
      setError('Invalid API key');
    }
  };

  const handleAnalyze = async () => {
    if (!youtubeUrl.trim()) {
      setStep('prompt');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const result = await analyzeSong(youtubeUrl.trim());
      setAnalysis(result);
      setStep('prompt');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze song');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerate = async () => {
    if (!userPrompt.trim()) {
      setError('Please describe what kind of music you want');
      return;
    }

    if (userPrompt.split(/[.!?]+/).filter(Boolean).length > 5) {
      setError('Please keep your description to 1-5 sentences');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const lyriaPrompt = await generateLyriaPrompt(userPrompt, analysis ?? undefined);
      onComplete(lyriaPrompt, analysis ?? undefined, youtubeUrl || undefined, userPrompt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate prompts');
      setIsGenerating(false);
    }
  };

  const handleSkipReference = () => {
    setAnalysis(null);
    setStep('prompt');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500/20 mb-4">
            <Music className="w-8 h-8 text-indigo-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Radio from Song</h1>
          <p className="text-slate-400">Create an infinite AI radio based on your vibe</p>
        </div>

        <div className="flex gap-2 mb-8">
          {['api', 'reference', 'prompt'].map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i <= ['api', 'reference', 'prompt'].indexOf(step)
                  ? 'bg-indigo-500'
                  : 'bg-slate-700'
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <p className="text-red-300 text-sm">{error}</p>
          </div>
        )}

        {step === 'api' && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50">
              <div className="flex items-center gap-3 mb-4">
                <Key className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-semibold">Gemini API Key</h2>
              </div>
              <p className="text-sm text-slate-400 mb-4">
                Enter your Gemini API key to get started. Get one free at{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-400 hover:text-indigo-300 underline"
                >
                  aistudio.google.com
                </a>
              </p>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Enter your API key..."
                className="w-full px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-600/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50"
              />
            </div>

            <button
              onClick={handleApiKeySubmit}
              className="w-full py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              Continue
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {step === 'reference' && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50">
              <div className="flex items-center gap-3 mb-4">
                <Link className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-semibold">Reference Song (Optional)</h2>
              </div>
              <p className="text-sm text-slate-400 mb-4">
                Paste a YouTube link to a song that matches your vibe. The AI will analyze its style.
              </p>
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="w-full px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-600/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleSkipReference}
                className="flex-1 py-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold transition-colors"
              >
                Skip
              </button>
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="flex-1 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    Analyze
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {step === 'prompt' && (
          <div className="space-y-6">
            {analysis && (
              <div className="p-6 rounded-2xl bg-indigo-500/10 border border-indigo-500/30">
                <h3 className="text-sm font-semibold text-indigo-300 mb-3">Reference Analysis</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-slate-400">Genre:</span>{' '}
                    <span className="text-white">{analysis.genre}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Mood:</span>{' '}
                    <span className="text-white">{analysis.mood}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Energy:</span>{' '}
                    <span className="text-white capitalize">{analysis.energy}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">BPM:</span>{' '}
                    <span className="text-white">~{analysis.bpmEstimate}</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {analysis.descriptors.slice(0, 5).map((d) => (
                    <span
                      key={d}
                      className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700/50">
              <div className="flex items-center gap-3 mb-4">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-semibold">Describe Your Radio</h2>
              </div>
              <p className="text-sm text-slate-400 mb-4">
                In 1-5 sentences, describe the vibe you want. Be specific about mood, energy, and style.
              </p>
              <textarea
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                placeholder="e.g., Dark and moody electronic beats with deep bass, perfect for late night coding sessions..."
                rows={4}
                className="w-full px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-600/50 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 resize-none"
              />
              <p className="text-xs text-slate-500 mt-2">
                {userPrompt.split(/[.!?]+/).filter(Boolean).length}/5 sentences
              </p>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isGenerating || !userPrompt.trim()}
              className="w-full py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating Prompts...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Start Radio
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
