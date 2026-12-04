import React, { useEffect, useRef, useState } from "react";
import { Music2, Volume2, VolumeX } from "lucide-react";

const MUSIC_PREFERENCE_KEY = "dkaryawans:bgm-enabled";
const MUSIC_VOLUME = 0.12;
const MUSIC_SOURCE = new URL("../../pinjamduluseratus.mpeg.mp3", import.meta.url).href;

function readMusicPreference(): boolean {
  try {
    return window.localStorage.getItem(MUSIC_PREFERENCE_KEY) === "true";
  } catch {
    return false;
  }
}

function saveMusicPreference(enabled: boolean): void {
  try {
    window.localStorage.setItem(MUSIC_PREFERENCE_KEY, String(enabled));
  } catch {
    return;
  }
}

export function BackgroundMusicControl() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);

  useEffect(() => {
    const audio = new Audio(MUSIC_SOURCE);
    audio.loop = true;
    audio.volume = MUSIC_VOLUME;
    audio.preload = "auto";
    audioRef.current = audio;
    setEnabled(readMusicPreference());

    const handlePlay = (): void => setIsPlaying(true);
    const handlePause = (): void => setIsPlaying(false);
    const handleError = (): void => {
      setAudioError(true);
      setIsPlaying(false);
    };

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);

    return () => {
      audio.pause();
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!enabled || isPlaying || audioError) return;

    const resumeAfterInteraction = (event: Event): void => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-bgm-control]")) return;

      const audio = audioRef.current;
      if (!audio || !audio.paused) return;

      void audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setAudioError(true));
    };

    window.addEventListener("pointerdown", resumeAfterInteraction);
    window.addEventListener("keydown", resumeAfterInteraction);
    return () => {
      window.removeEventListener("pointerdown", resumeAfterInteraction);
      window.removeEventListener("keydown", resumeAfterInteraction);
    };
  }, [audioError, enabled, isPlaying]);

  async function toggleMusic(): Promise<void> {
    const audio = audioRef.current;
    if (!audio || audioError) return;

    if (enabled) {
      audio.pause();
      setEnabled(false);
      saveMusicPreference(false);
      return;
    }

    try {
      await audio.play();
      setEnabled(true);
      setIsPlaying(true);
      saveMusicPreference(true);
    } catch {
      setAudioError(true);
      setIsPlaying(false);
    }
  }

  const statusLabel = audioError ? "Audio tidak tersedia" : enabled ? "Musik Aktif" : "Musik Mati";
  const detailLabel = audioError
    ? "File musik tidak dapat diputar"
    : isPlaying
      ? "Volume lembut · 12%"
      : enabled
        ? "Siap dilanjutkan setelah interaksi"
        : "Nyalakan kapan saja";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-end px-4 lg:inset-auto lg:bottom-[220px] lg:left-4 lg:block lg:w-[240px] lg:px-0">
      <div
        data-bgm-control="true"
        className="pointer-events-auto w-full max-w-[280px] rounded-2xl border border-[#e8b84f]/30 bg-[#0a1b37]/95 p-3 text-[#fff7ec] shadow-[0_18px_40px_-20px_rgba(5,15,34,0.9)] backdrop-blur-md"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1a3560] text-[#f3c96b]">
            <Music2 aria-hidden="true" className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold">Musik Latar</p>
            <p className="truncate text-[11px] text-[#e8ded0]" aria-live="polite">
              {statusLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void toggleMusic()}
            disabled={audioError}
            aria-pressed={enabled}
            aria-label={enabled ? "Matikan musik latar" : "Nyalakan musik latar"}
            className={`flex h-9 min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl px-2 text-[10px] font-extrabold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
              enabled ? "bg-[#e8b84f] text-[#07152f]" : "bg-[#10264b] text-[#e8ded0] hover:bg-[#1a3560]"
            }`}
          >
            {enabled ? <Volume2 aria-hidden="true" className="h-3.5 w-3.5" /> : <VolumeX aria-hidden="true" className="h-3.5 w-3.5" />}
            {enabled ? "ON" : "OFF"}
          </button>
        </div>
        <p className="mt-2 pl-12 text-[10px] text-[#8290a6]">{detailLabel}</p>
      </div>
    </div>
  );
}
