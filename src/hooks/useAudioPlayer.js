// ---------------------------------------------------------------------------
// useAudioPlayer — persistent, app-wide bottom audio player for podcasts
// play/pause, scrubbing, ±15s skip and a 1x/1.25x/1.5x/2x speed toggle.
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPlayerPrefs, savePlayerPrefs } from '../lib/storage';

export const PLAYBACK_RATES = [1, 1.25, 1.5, 2];

export function useAudioPlayer() {
  const audioRef = useRef(null);
  const [current, setCurrent] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(() => loadPlayerPrefs().rate || 1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [error, setError] = useState('');

  // Create one long-lived <audio> instance for the whole session.
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onMeta = () => setDuration(audio.duration || 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => setPlaying(false);
    const onWaiting = () => setBuffering(true);
    const onPlaying = () => setBuffering(false);
    const onCanPlay = () => setBuffering(false);
    const onError = () => {
      setBuffering(false);
      setPlaying(false);
      setError('Could not load this episode’s audio.');
    };

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('durationchange', onMeta);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('durationchange', onMeta);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('error', onError);
    };
  }, []);

  // Keep the media element's playbackRate in sync with the chosen speed.
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = rate;
    savePlayerPrefs({ rate });
  }, [rate]);

  const play = useCallback((item) => {
    const audio = audioRef.current;
    if (!audio || !item || !item.audioUrl) return;
    setError('');
    if (current && current.id === item.id) {
      if (audio.paused) audio.play();
      else audio.pause();
      return;
    }
    setCurrent(item);
    setCurrentTime(0);
    setDuration(item.duration || 0);
    setBuffering(true);
    audio.src = item.audioUrl;
    audio.playbackRate = rate;
    audio.play().catch(() => {
      setBuffering(false);
      setError('Playback was blocked — press play again.');
    });
  }, [current, rate]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !current) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  }, [current]);

  const seek = useCallback((time) => {
    const audio = audioRef.current;
    if (!audio) return;
    const t = Math.max(0, Math.min(time, audio.duration || duration || 0));
    audio.currentTime = t;
    setCurrentTime(t);
  }, [duration]);

  const skip = useCallback(
    (delta) => {
      const audio = audioRef.current;
      if (!audio) return;
      seek((audio.currentTime || 0) + delta);
    },
    [seek]
  );

  const cycleRate = useCallback(() => {
    setRate((r) => {
      const idx = PLAYBACK_RATES.indexOf(r);
      return PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    });
  }, []);

  const close = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.src = '';
    }
    setCurrent(null);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError('');
  }, []);

  return {
    current,
    playing,
    rate,
    currentTime,
    duration,
    buffering,
    error,
    play,
    toggle,
    seek,
    skip,
    cycleRate,
    close,
  };
}
