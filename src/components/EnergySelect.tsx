import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Flame, Skull } from 'lucide-react';
import type { EnergyLevel } from '../types';
import { ENERGY_OPTIONS } from '../types';

interface EnergySelectProps {
  value: EnergyLevel;
  onChange: (value: EnergyLevel) => void;
  disabled?: boolean;
}

export function EnergySelect({ value, onChange, disabled = false }: EnergySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = ENERGY_OPTIONS.find((opt) => opt.value === value);
  const isAggressive = value === 'aggressive';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  const getEnergyColor = (energy: EnergyLevel) => {
    switch (energy) {
      case 'very-calm':
        return 'text-sky-400';
      case 'calm':
        return 'text-emerald-400';
      case 'medium':
        return 'text-amber-400';
      case 'high':
        return 'text-orange-400';
      case 'very-high':
        return 'text-red-400';
      case 'aggressive':
        return 'text-red-600';
      default:
        return 'text-slate-400';
    }
  };

  const getEnergyBars = (energy: EnergyLevel) => {
    const levels: Record<EnergyLevel, number> = {
      'very-calm': 1,
      calm: 2,
      medium: 3,
      high: 4,
      'very-high': 5,
      aggressive: 6,
    };
    return levels[energy];
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          w-full px-4 py-3 rounded-xl text-left flex items-center justify-between gap-3
          transition-all duration-200
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          ${
            isAggressive
              ? 'bg-gradient-to-r from-red-950/80 via-red-900/60 to-red-950/80 border-2 border-red-600/70 shadow-[0_0_20px_rgba(220,38,38,0.3)]'
              : 'bg-slate-900/50 border border-slate-600/50 hover:border-slate-500/50'
          }
          ${isOpen ? 'ring-2 ring-indigo-500/50 border-indigo-500/50' : ''}
        `}
      >
        <div className="flex items-center gap-3">
          {isAggressive && (
            <div className="flex items-center gap-1 animate-pulse">
              <Skull className="w-5 h-5 text-red-500" />
              <Flame className="w-4 h-4 text-orange-500" />
            </div>
          )}
          <div>
            <div
              className={`font-medium ${isAggressive ? 'text-red-400 font-bold tracking-wider' : 'text-white'}`}
            >
              {selectedOption?.label}
            </div>
            <div className={`text-xs ${isAggressive ? 'text-red-300/70' : 'text-slate-500'}`}>
              {selectedOption?.description}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-end gap-0.5 h-4">
            {[1, 2, 3, 4, 5, 6].map((bar) => (
              <div
                key={bar}
                className={`w-1 rounded-t transition-all ${
                  bar <= getEnergyBars(value)
                    ? isAggressive && bar >= 5
                      ? 'bg-red-500 animate-pulse'
                      : getEnergyColor(value).replace('text-', 'bg-')
                    : 'bg-slate-700'
                }`}
                style={{ height: `${bar * 2.5 + 4}px` }}
              />
            ))}
          </div>
          <ChevronDown
            className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''} ${
              isAggressive ? 'text-red-400' : 'text-slate-400'
            }`}
          />
        </div>
      </button>

      {isOpen && (
        <div
          className="absolute z-50 w-full mt-2 py-2 rounded-xl bg-slate-900 border border-slate-700/50 shadow-2xl overflow-hidden"
          style={{ animation: 'fadeIn 0.15s ease-out' }}
        >
          {ENERGY_OPTIONS.map((option) => {
            const isAggressiveOption = option.value === 'aggressive';
            const isSelected = option.value === value;

            return (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`
                  w-full px-4 py-3 text-left flex items-center justify-between gap-3
                  transition-colors
                  ${
                    isAggressiveOption
                      ? 'bg-gradient-to-r from-red-950/50 via-transparent to-red-950/50 hover:from-red-900/70 hover:to-red-900/70 border-t border-red-800/50'
                      : isSelected
                        ? 'bg-indigo-500/20'
                        : 'hover:bg-slate-800'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  {isAggressiveOption && (
                    <div className="flex items-center gap-1">
                      <Skull className="w-5 h-5 text-red-500" />
                      <Flame className="w-4 h-4 text-orange-500" />
                    </div>
                  )}
                  <div>
                    <div
                      className={`font-medium ${
                        isAggressiveOption
                          ? 'text-red-400 font-bold tracking-wider uppercase'
                          : isSelected
                            ? 'text-indigo-300'
                            : 'text-white'
                      }`}
                    >
                      {option.label}
                    </div>
                    <div
                      className={`text-xs ${isAggressiveOption ? 'text-red-300/60' : 'text-slate-500'}`}
                    >
                      {option.description}
                    </div>
                  </div>
                </div>

                <div className="flex items-end gap-0.5 h-4">
                  {[1, 2, 3, 4, 5, 6].map((bar) => (
                    <div
                      key={bar}
                      className={`w-1 rounded-t transition-all ${
                        bar <= getEnergyBars(option.value)
                          ? isAggressiveOption && bar >= 5
                            ? 'bg-red-500'
                            : getEnergyColor(option.value).replace('text-', 'bg-')
                          : 'bg-slate-700'
                      }`}
                      style={{ height: `${bar * 2.5 + 4}px` }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
