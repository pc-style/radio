import { useEffect, useCallback } from 'react';

interface MediaSessionConfig {
  title: string;
  artist?: string;
  album?: string;
  artwork?: string;
}

interface MediaSessionHandlers {
  onPlay?: () => void;
  onPause?: () => void;
  onStop?: () => void;
}

export function useMediaSession(
  config: MediaSessionConfig,
  handlers: MediaSessionHandlers,
  isPlaying: boolean
) {
  const updatePositionState = useCallback(() => {
    if ('mediaSession' in navigator && 'setPositionState' in navigator.mediaSession) {
      try {
        navigator.mediaSession.setPositionState({
          duration: Infinity,
          playbackRate: 1,
          position: 0,
        });
      } catch {
        // Some browsers don't support infinite duration
      }
    }
  }, []);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: config.title,
      artist: config.artist || 'AI Radio',
      album: config.album || 'Radio from Song',
      artwork: config.artwork
        ? [
            { src: config.artwork, sizes: '512x512', type: 'image/png' },
          ]
        : [
            { src: '/favicon.svg', sizes: '512x512', type: 'image/svg+xml' },
          ],
    });
  }, [config.title, config.artist, config.album, config.artwork]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    if (isPlaying) {
      updatePositionState();
    }
  }, [isPlaying, updatePositionState]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    const { onPlay, onPause, onStop } = handlers;

    const actionHandlers: Array<[MediaSessionAction, MediaSessionActionHandler | null]> = [
      ['play', onPlay ? () => onPlay() : null],
      ['pause', onPause ? () => onPause() : null],
      ['stop', onStop ? () => onStop() : null],
    ];

    for (const [action, handler] of actionHandlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Some actions may not be supported
      }
    }

    return () => {
      for (const [action] of actionHandlers) {
        try {
          navigator.mediaSession.setActionHandler(action, null);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [handlers]);
}
