import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  Square,
  Settings,
  Home,
  Clock,
  RotateCcw,
  Wifi,
  WifiOff,
  Volume2,
  RefreshCw,
  Library,
  Save,
} from 'lucide-react';
import { LyriaSession } from '../lib/lyria';
import { Slider } from './Slider';
import { SettingsModal } from './SettingsModal';
import { HistoryPanel } from './HistoryPanel';
import { LibraryPanel } from './LibraryPanel';
import { useMediaSession } from '../hooks/useMediaSession';
import { useKeyboardControls } from '../hooks/useKeyboardControls';
import type {
  SongAnalysis,
  LyriaPrompt,
  MusicGenerationConfig,
  PromptHistoryItem,
  PlaybackState,
  SavedRadio,
} from '../types';
import { DEFAULT_CONFIG } from '../types';

interface DashboardProps {
  initialPrompt: LyriaPrompt;
  analysis?: SongAnalysis;
  referenceUrl?: string;
  userPrompt?: string;
  apiKey: string;
  history: PromptHistoryItem[];
  library: SavedRadio[];
  onHistoryAdd: (item: PromptHistoryItem) => void;
  onHistoryClear: () => void;
  onLibrarySave: (radio: SavedRadio) => void;
  onLibraryDelete: (id: string) => void;
  onLibraryRename: (id: string, name: string) => void;
  onGoHome: () => void;
}

type ConnectionState = 'connecting' | 'connected' | 'playing' | 'paused' | 'stopped' | 'error';

export function Dashboard({
  initialPrompt,
  analysis,
  referenceUrl,
  userPrompt,
  apiKey,
  history,
  library,
  onHistoryAdd,
  onHistoryClear,
  onLibrarySave,
  onLibraryDelete,
  onLibraryRename,
  onGoHome,
}: DashboardProps) {
  const [playbackState, setPlaybackState] = useState<PlaybackState>('stopped');
  const [connectionState, setConnectionState] = useState<ConnectionState>('stopped');
  const [config, setConfig] = useState<MusicGenerationConfig>(() => ({
    ...DEFAULT_CONFIG,
    ...initialPrompt.config,
  }));
  const [prompts, setPrompts] = useState(initialPrompt.weightedPrompts);
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSessionActive, setIsSessionActive] = useState(false);

  const sessionRef = useRef<LyriaSession | null>(null);
  const hasAddedToHistory = useRef(false);

  const isPlaying = playbackState === 'playing';
  const isPaused = playbackState === 'paused';
  const isConnecting = connectionState === 'connecting';

  const handleStateChange = useCallback((state: ConnectionState) => {
    setConnectionState(state);
    if (state === 'playing') {
      setPlaybackState('playing');
    } else if (state === 'paused') {
      setPlaybackState('paused');
    } else if (state === 'stopped' || state === 'error') {
      setPlaybackState('stopped');
    }
  }, []);

  const handleError = useCallback((err: Error) => {
    setError(err.message);
    console.error('Lyria error:', err);
  }, []);

  const startSession = useCallback(async () => {
    if (sessionRef.current) {
      sessionRef.current.close();
    }

    setError(null);

    sessionRef.current = new LyriaSession(apiKey, {
      onAudioChunk: () => {},
      onError: handleError,
      onClose: () => {
        setIsSessionActive(false);
        handleStateChange('stopped');
      },
      onStateChange: handleStateChange,
    });

    setIsSessionActive(true);
    await sessionRef.current.start(prompts, config);

    if (!hasAddedToHistory.current && userPrompt) {
      hasAddedToHistory.current = true;
      onHistoryAdd({
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        userPrompt,
        referenceUrl,
        analysis,
        lyriaPrompts: { weightedPrompts: prompts, config },
      });
    }
  }, [apiKey, prompts, config, handleError, handleStateChange, userPrompt, referenceUrl, analysis, onHistoryAdd]);

  const handlePlay = useCallback(() => {
    if (!isSessionActive) {
      startSession();
    } else {
      sessionRef.current?.play();
    }
  }, [isSessionActive, startSession]);

  const handlePause = useCallback(() => {
    sessionRef.current?.pause();
  }, []);

  const handleStop = useCallback(() => {
    sessionRef.current?.stop();
  }, []);

  const handleConfigChange = async (newConfig: MusicGenerationConfig, resetContext = false) => {
    setConfig(newConfig);
    if (sessionRef.current && isSessionActive) {
      await sessionRef.current.updateConfig(newConfig, resetContext);
    }
  };

  const handlePromptWeightChange = async (index: number, weight: number) => {
    const newPrompts = prompts.map((p, i) => (i === index ? { ...p, weight } : p));
    setPrompts(newPrompts);
    if (sessionRef.current && isSessionActive) {
      await sessionRef.current.updatePrompts(newPrompts);
    }
  };

  const handleResetContext = () => {
    sessionRef.current?.resetContext();
  };

  const handleHistorySelect = (item: PromptHistoryItem) => {
    setPrompts(item.lyriaPrompts.weightedPrompts);
    setConfig({ ...DEFAULT_CONFIG, ...item.lyriaPrompts.config });
    if (sessionRef.current && isSessionActive) {
      sessionRef.current.close();
      setIsSessionActive(false);
    }
  };

  const handleLibrarySelect = (item: SavedRadio) => {
    setPrompts(item.lyriaPrompts.weightedPrompts);
    setConfig({ ...DEFAULT_CONFIG, ...item.lyriaPrompts.config });
    if (sessionRef.current && isSessionActive) {
      sessionRef.current.close();
      setIsSessionActive(false);
    }
  };

  const handleSaveToLibrary = () => {
    const name = userPrompt || analysis?.genre || 'Untitled Radio';
    const radio: SavedRadio = {
      id: crypto.randomUUID(),
      name,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      userPrompt: userPrompt || '',
      referenceUrl,
      analysis,
      lyriaPrompts: { weightedPrompts: prompts, config },
    };
    onLibrarySave(radio);
  };

  const handleTogglePlayback = useCallback(() => {
    if (isPlaying) {
      handlePause();
    } else {
      handlePlay();
    }
  }, [isPlaying, handlePause, handlePlay]);

  useMediaSession(
    {
      title: userPrompt || analysis?.genre || 'AI Radio',
      artist: analysis?.genre,
      album: 'Radio from Song',
    },
    {
      onPlay: handlePlay,
      onPause: handlePause,
      onStop: handleStop,
    },
    isPlaying
  );

  useKeyboardControls({
    onToggle: handleTogglePlayback,
    onStop: handleStop,
    enabled: !showSettings && !showHistory && !showLibrary,
  });

  useEffect(() => {
    return () => {
      sessionRef.current?.close();
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between p-4 border-b border-slate-800">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
        >
          <Home className="w-4 h-4" />
          <span className="text-sm">New Radio</span>
        </button>

        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
              connectionState === 'playing' || connectionState === 'paused'
                ? 'bg-green-500/20 text-green-400'
                : connectionState === 'connecting' || connectionState === 'connected'
                  ? 'bg-amber-500/20 text-amber-400'
                  : connectionState === 'error'
                    ? 'bg-red-500/20 text-red-400'
                    : 'bg-slate-700 text-slate-400'
            }`}
          >
            {connectionState === 'playing' || connectionState === 'paused' || connectionState === 'connected' ? (
              <Wifi className="w-3 h-3" />
            ) : connectionState === 'error' ? (
              <WifiOff className="w-3 h-3" />
            ) : null}
            {connectionState.charAt(0).toUpperCase() + connectionState.slice(1)}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSaveToLibrary}
            className="p-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
            title="Save to Library"
          >
            <Save className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowLibrary(true)}
            className="p-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
            title="My Library"
          >
            <Library className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowHistory(true)}
            className="p-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
            title="History"
          >
            <Clock className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-white"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 overflow-auto">
        <div className="max-w-2xl mx-auto space-y-8">
          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              {error}
            </div>
          )}

          <div
            className={`relative p-8 rounded-3xl bg-gradient-to-br from-indigo-900/40 to-purple-900/40 border border-indigo-500/30 ${
              isPlaying ? 'playing-glow' : ''
            }`}
          >
            <div className="text-center mb-8">
              {isPlaying ? (
                <div className="flex items-end justify-center gap-1 h-8 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="w-2 bg-indigo-400 rounded-full eq-bar"
                    />
                  ))}
                </div>
              ) : (
                <Volume2 className="w-8 h-8 mx-auto mb-4 text-indigo-400" />
              )}
              <h2 className="text-xl font-semibold text-white mb-2">
                {isPlaying ? 'Now Playing' : isPaused ? 'Paused' : 'Ready to Play'}
              </h2>
              {analysis && (
                <p className="text-slate-400 text-sm">
                  {analysis.genre} Radio &bull; {config.bpm} BPM
                </p>
              )}
            </div>

            <div className="flex items-center justify-center gap-4">
              {isPlaying ? (
                <button
                  onClick={handlePause}
                  className="p-4 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <Pause className="w-8 h-8" />
                </button>
              ) : (
                <button
                  onClick={handlePlay}
                  disabled={isConnecting}
                  className="p-4 rounded-full bg-indigo-600 hover:bg-indigo-500 transition-colors disabled:opacity-50"
                >
                  <Play className="w-8 h-8" />
                </button>
              )}

              <button
                onClick={handleStop}
                disabled={!isSessionActive}
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-30"
              >
                <Square className="w-6 h-6" />
              </button>

              <button
                onClick={handleResetContext}
                disabled={!isSessionActive}
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-30"
                title="Reset context (hard transition)"
              >
                <RotateCcw className="w-5 h-5" />
              </button>

              <button
                onClick={() => {
                  if (sessionRef.current) {
                    sessionRef.current.close();
                  }
                  startSession();
                }}
                disabled={isConnecting}
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-30"
                title="Restart session"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide">
              Active Prompts
            </h3>
            <div className="space-y-4 p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
              {prompts.map((prompt, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-white truncate flex-1 mr-4">
                      {prompt.text}
                    </span>
                    <span className="text-xs text-slate-400 font-mono shrink-0">
                      {prompt.weight.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={2}
                    step={0.1}
                    value={prompt.weight}
                    onChange={(e) =>
                      handlePromptWeightChange(index, parseFloat(e.target.value))
                    }
                    className="w-full"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide">
              Quick Controls
            </h3>
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 space-y-6">
              <Slider
                label="Density"
                value={config.density}
                min={0}
                max={1}
                onChange={(v) => handleConfigChange({ ...config, density: v })}
                formatValue={(v) => `${Math.round(v * 100)}%`}
              />
              <Slider
                label="Brightness"
                value={config.brightness}
                min={0}
                max={1}
                onChange={(v) => handleConfigChange({ ...config, brightness: v })}
                formatValue={(v) => `${Math.round(v * 100)}%`}
              />
              <Slider
                label="Guidance"
                value={config.guidance}
                min={0}
                max={6}
                step={0.1}
                onChange={(v) => handleConfigChange({ ...config, guidance: v })}
                formatValue={(v) => v.toFixed(1)}
              />
            </div>
          </div>
        </div>
      </main>

      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        config={config}
        onConfigChange={handleConfigChange}
        isPlaying={isSessionActive}
      />

      <HistoryPanel
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        history={history}
        onSelect={handleHistorySelect}
        onClear={onHistoryClear}
      />

      <LibraryPanel
        isOpen={showLibrary}
        onClose={() => setShowLibrary(false)}
        library={library}
        onSelect={handleLibrarySelect}
        onDelete={onLibraryDelete}
        onRename={onLibraryRename}
      />
    </div>
  );
}
