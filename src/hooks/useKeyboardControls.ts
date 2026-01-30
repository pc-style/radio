import { useEffect, useCallback } from 'react';

interface KeyboardControlsConfig {
  onPlay?: () => void;
  onPause?: () => void;
  onToggle?: () => void;
  onStop?: () => void;
  enabled?: boolean;
}

export function useKeyboardControls({
  onPlay,
  onPause,
  onToggle,
  onStop,
  enabled = true,
}: KeyboardControlsConfig) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      const target = event.target as HTMLElement;
      const isInputField =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;

      if (isInputField) return;

      switch (event.key) {
        case ' ':
        case 'Enter':
          event.preventDefault();
          onToggle?.();
          break;
        case 'p':
        case 'P':
          event.preventDefault();
          onPlay?.();
          break;
        case 's':
        case 'S':
          event.preventDefault();
          onStop?.();
          break;
        case 'Escape':
          event.preventDefault();
          onPause?.();
          break;
      }
    },
    [enabled, onPlay, onPause, onToggle, onStop]
  );

  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [enabled, handleKeyDown]);
}
