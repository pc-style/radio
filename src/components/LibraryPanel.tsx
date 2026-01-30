import { useState } from 'react';
import { X, Library, Trash2, Play, Pencil, Check } from 'lucide-react';
import type { SavedRadio } from '../types';

interface LibraryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  library: SavedRadio[];
  onSelect: (item: SavedRadio) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
}

export function LibraryPanel({
  isOpen,
  onClose,
  library,
  onSelect,
  onDelete,
  onRename,
}: LibraryPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  if (!isOpen) return null;

  const handleStartEdit = (item: SavedRadio) => {
    setEditingId(item.id);
    setEditName(item.name);
  };

  const handleSaveEdit = () => {
    if (editingId && editName.trim()) {
      onRename(editingId, editName.trim());
    }
    setEditingId(null);
    setEditName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-700/50">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Library className="w-5 h-5 text-indigo-400" />
            My Radio Library
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {library.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <Library className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No saved radios yet</p>
              <p className="text-sm mt-1">Save your favorite radios to access them anytime</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {library.map((item) => (
                <div
                  key={item.id}
                  className="p-4 hover:bg-slate-800/50 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => {
                        onSelect(item);
                        onClose();
                      }}
                      className="p-2 rounded-full bg-indigo-600 hover:bg-indigo-500 transition-colors shrink-0"
                      title="Play this radio"
                    >
                      <Play className="w-4 h-4" />
                    </button>

                    <div className="flex-1 min-w-0">
                      {editingId === item.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit();
                              if (e.key === 'Escape') {
                                setEditingId(null);
                                setEditName('');
                              }
                            }}
                            className="flex-1 px-2 py-1 bg-slate-800 border border-slate-600 rounded text-white text-sm focus:outline-none focus:border-indigo-500"
                            autoFocus
                          />
                          <button
                            onClick={handleSaveEdit}
                            className="p-1.5 rounded-lg bg-green-600 hover:bg-green-500 transition-colors"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <p className="text-white font-medium truncate">{item.name}</p>
                      )}
                      {item.analysis && (
                        <p className="text-sm text-slate-400 mt-1">
                          {item.analysis.genre} &bull; {item.lyriaPrompts.config.bpm} BPM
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
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleStartEdit(item)}
                        className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                        title="Rename"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(item.id)}
                        className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 mt-2 ml-11">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
