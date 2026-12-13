import React, { useEffect, useRef, useState } from "react";
import { ListMusic, Pause, Play, Radio, Volume2, VolumeX, X } from "lucide-react";
import type { RadioStation, RadioTrack } from "../types/niexcord";

interface RadioPlayerProps {
  stations: RadioStation[];
  tracks: RadioTrack[];
  activeStationId: string | null;
  isPlaying: boolean;
  onSelectStation: (stationId: string) => void;
  onTogglePlay: () => void;
}

export const RadioPlayer: React.FC<RadioPlayerProps> = ({
  stations,
  tracks,
  activeStationId,
  isPlaying,
  onSelectStation,
  onTogglePlay,
}) => {
  const [tracksDrawerOpen, setTracksDrawerOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(42);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);

  const activeStation =
    stations.find((s) => s.id === activeStationId) ?? stations[0];

  useEffect(() => {
    if (!isPlaying) {
      if (oscRef.current) {
        try {
          oscRef.current.stop();
        } catch {
          // already stopped
        }
        oscRef.current = null;
      }
      return;
    }

    const timer = window.setInterval(() => {
      setElapsedSec((prev) => (prev + 1) % 240);
    }, 1000);

    try {
      const AudioCtx = window.AudioContext;
      if (AudioCtx && !muted) {
        const ctx = audioCtxRef.current ?? new AudioCtx();
        audioCtxRef.current = ctx;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = activeStation.baseFreq;
        gain.gain.value = 0.015;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        oscRef.current = osc;
        gainRef.current = gain;
      }
    } catch {
      // Browser audio context may require user gesture or be absent in test DOM
    }

    return () => {
      window.clearInterval(timer);
      if (oscRef.current) {
        try {
          oscRef.current.stop();
        } catch {
          // ignore
        }
        oscRef.current = null;
      }
    };
  }, [isPlaying, activeStation.baseFreq, muted]);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = muted ? 0 : 0.015;
    }
  }, [muted]);

  const formatSec = (total: number) => {
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  return (
    <section aria-label="Niexcord Radio" className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-neutral-950 dark:text-white" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Niexcord Radio
            </h2>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Live stations. Drop in, everyone hears the same second.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTracksDrawerOpen(true)}
          aria-label="Browse all radio tracks"
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-950 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:bg-[#121212] dark:text-white dark:hover:bg-[#191919]"
        >
          <ListMusic className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Browse all tracks</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stations.map((station) => {
          const selected = activeStationId === station.id;
          return (
            <button
              key={station.id}
              type="button"
              onClick={() => onSelectStation(station.id)}
              aria-pressed={selected}
              aria-label={`Tune into ${station.name} playing ${station.currentTrack}`}
              className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                selected
                  ? "border-neutral-950 bg-neutral-100 dark:border-white dark:bg-[#191919]"
                  : "border-neutral-200 bg-white hover:border-neutral-400 dark:border-[#262626] dark:bg-[#121212] dark:hover:border-neutral-600"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-neutral-950 dark:text-white">
                    {station.name}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
                    LIVE
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {station.subtitle}
                </p>
              </div>
              <p className="mt-3 text-xs text-neutral-700 dark:text-neutral-300">
                On now: <span className="font-medium">{station.currentTrack}</span>
              </p>
            </button>
          );
        })}
      </div>

      {activeStationId && (
        <div
          role="region"
          aria-label="Active radio mini player"
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 dark:border-[#262626] dark:bg-[#121212]"
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Pause radio" : "Play radio"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-950 text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <div>
              <p className="text-xs font-semibold text-neutral-950 dark:text-white">
                {activeStation.name} — {activeStation.currentTrack}
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {activeStation.artist} · Synchronized Live ·{" "}
                <span className="font-mono-tabular">{formatSec(elapsedSec)}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
            aria-label={muted ? "Unmute radio" : "Mute radio"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-200 dark:text-neutral-400 dark:hover:bg-neutral-800"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      )}

      {tracksDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Niexcord Radio track catalog"
          className="fixed inset-0 z-50 flex justify-end bg-black/70"
        >
          <div className="flex h-full w-full max-w-md flex-col border-l border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]">
            <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3 dark:border-[#262626]">
              <div>
                <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                  All Radio Tracks
                </h3>
                <p className="text-xs text-neutral-500">
                  Curated rotation across 4 live channels
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTracksDrawerOpen(false)}
                aria-label="Close tracks drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ul className="flex-1 space-y-2 overflow-y-auto">
              {tracks.map((track) => {
                const matchingStation = stations.find(
                  (s) => s.name === track.stationName
                );
                return (
                  <li
                    key={track.id}
                    className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2.5 dark:border-[#262626] dark:bg-black"
                  >
                    <div>
                      <p className="text-sm font-medium text-neutral-950 dark:text-white">
                        {track.title}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {track.artist} · {track.stationName}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-xs text-neutral-500">
                        {track.duration}
                      </span>
                      {matchingStation && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectStation(matchingStation.id);
                            setTracksDrawerOpen(false);
                          }}
                          aria-label={`Play ${track.title} on ${track.stationName}`}
                          className="rounded-md border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-neutral-900"
                        >
                          Tune
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
};
