import { X, Clock, Trash2 } from 'lucide-react';
import type { PromptHistoryItem } from '../types';

interface HistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  history: PromptHistoryItem[];
  onSelect: (item: PromptHistoryItem) => void;
  onClear: () => void;
}

export function HistoryPanel({
  isOpen,
  onClose,
  history,
  onSelect,
  onClear,
}: HistoryPanelProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-400" />
            Prompt History
          </h2>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                onClick={onClear}
                className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
                title="Clear history"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {history.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No history yet</p>
              <p className="text-sm mt-1">Your radio sessions will appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {history.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="w-full p-4 text-left hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">{item.userPrompt}</p>
                      {item.analysis && (
                        <p className="text-sm text-slate-400 mt-1">
                          Based on: {item.analysis.genre}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {item.lyriaPrompts.weightedPrompts.slice(0, 3).map((p, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-full bg-slate-700 text-slate-300 text-xs"
                          >
                            {p.text}
                          </span>
                        ))}
                        {item.lyriaPrompts.weightedPrompts.length > 3 && (
                          <span className="text-xs text-slate-500">
                            +{item.lyriaPrompts.weightedPrompts.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 shrink-0">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
