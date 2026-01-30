import { useState } from 'react';
import { X, Settings2, Sliders } from 'lucide-react';
import { Slider } from './Slider';
import type { MusicGenerationConfig } from '../types';
import { SCALE_OPTIONS } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: MusicGenerationConfig;
  onConfigChange: (config: MusicGenerationConfig, resetContext?: boolean) => void;
  isPlaying: boolean;
}

type Tab = 'basic' | 'advanced';

export function SettingsModal({
  isOpen,
  onClose,
  config,
  onConfigChange,
  isPlaying,
}: SettingsModalProps) {
  const [tab, setTab] = useState<Tab>('basic');
  const [localConfig, setLocalConfig] = useState(config);
  const [pendingBpm, setPendingBpm] = useState(false);
  const [pendingScale, setPendingScale] = useState(false);

  if (!isOpen) return null;

  const handleChange = <K extends keyof MusicGenerationConfig>(
    key: K,
    value: MusicGenerationConfig[K]
  ) => {
    const newConfig = { ...localConfig, [key]: value };
    setLocalConfig(newConfig);

    if (key === 'bpm') {
      setPendingBpm(true);
    } else if (key === 'scale') {
      setPendingScale(true);
    } else {
      onConfigChange(newConfig, false);
    }
  };

  const applyBpmOrScale = () => {
    onConfigChange(localConfig, true);
    setPendingBpm(false);
    setPendingScale(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-indigo-400" />
            Music Settings
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-700/50">
          <button
            onClick={() => setTab('basic')}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              tab === 'basic'
                ? 'text-indigo-400 border-b-2 border-indigo-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              <Sliders className="w-4 h-4" />
              Basic
            </span>
          </button>
          <button
            onClick={() => setTab('advanced')}
            className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
              tab === 'advanced'
                ? 'text-indigo-400 border-b-2 border-indigo-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              <Settings2 className="w-4 h-4" />
              Advanced
            </span>
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
          {tab === 'basic' && (
            <>
              <div className="space-y-4">
                <Slider
                  label="BPM (Tempo)"
                  value={localConfig.bpm}
                  min={60}
                  max={200}
                  step={1}
                  onChange={(v) => handleChange('bpm', Math.round(v))}
                  formatValue={(v) => Math.round(v).toString()}
                />
                {pendingBpm && (
                  <p className="text-xs text-amber-400">
                    Click "Apply BPM/Scale" to apply - this will reset context
                  </p>
                )}
              </div>

              <Slider
                label="Density"
                value={localConfig.density}
                min={0}
                max={1}
                onChange={(v) => handleChange('density', v)}
                formatValue={(v) => `${Math.round(v * 100)}%`}
              />

              <Slider
                label="Brightness"
                value={localConfig.brightness}
                min={0}
                max={1}
                onChange={(v) => handleChange('brightness', v)}
                formatValue={(v) => `${Math.round(v * 100)}%`}
              />

              <div className="space-y-2">
                <label className="block text-sm text-slate-400">Scale / Key</label>
                <select
                  value={localConfig.scale}
                  onChange={(e) => handleChange('scale', e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-600/50 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                >
                  {SCALE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {pendingScale && (
                  <p className="text-xs text-amber-400">
                    Click "Apply BPM/Scale" to apply - this will reset context
                  </p>
                )}
              </div>

              {(pendingBpm || pendingScale) && (
                <button
                  onClick={applyBpmOrScale}
                  disabled={!isPlaying}
                  className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Apply BPM/Scale (Reset Context)
                </button>
              )}
            </>
          )}

          {tab === 'advanced' && (
            <>
              <Slider
                label="Guidance"
                value={localConfig.guidance}
                min={0}
                max={6}
                step={0.1}
                onChange={(v) => handleChange('guidance', v)}
                formatValue={(v) => v.toFixed(1)}
              />
              <p className="text-xs text-slate-500 -mt-4">
                Higher = stricter prompt adherence, more abrupt transitions
              </p>

              <Slider
                label="Temperature"
                value={localConfig.temperature}
                min={0}
                max={3}
                step={0.1}
                onChange={(v) => handleChange('temperature', v)}
                formatValue={(v) => v.toFixed(1)}
              />
              <p className="text-xs text-slate-500 -mt-4">
                Higher = more creative/random output
              </p>

              <div className="space-y-2">
                <label className="block text-sm text-slate-400">Generation Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['QUALITY', 'DIVERSITY', 'VOCALIZATION'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => handleChange('musicGenerationMode', mode)}
                      className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                        localConfig.musicGenerationMode === mode
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {mode.charAt(0) + mode.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-sm text-slate-400">Track Controls</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localConfig.muteBass}
                      onChange={(e) => handleChange('muteBass', e.target.checked)}
                      className="w-4 h-4 rounded bg-slate-800 border-slate-600 text-indigo-600 focus:ring-indigo-500/50"
                    />
                    <span className="text-sm text-slate-300">Mute Bass</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localConfig.muteDrums}
                      onChange={(e) => handleChange('muteDrums', e.target.checked)}
                      className="w-4 h-4 rounded bg-slate-800 border-slate-600 text-indigo-600 focus:ring-indigo-500/50"
                    />
                    <span className="text-sm text-slate-300">Mute Drums</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localConfig.onlyBassAndDrums}
                      onChange={(e) => handleChange('onlyBassAndDrums', e.target.checked)}
                      className="w-4 h-4 rounded bg-slate-800 border-slate-600 text-indigo-600 focus:ring-indigo-500/50"
                    />
                    <span className="text-sm text-slate-300">Only Bass & Drums</span>
                  </label>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
