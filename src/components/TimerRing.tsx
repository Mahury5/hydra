import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../utils/audio.ts';

interface TimerRingProps {
  phaseEndsAt: number | null;
  phaseDurationSec: number;
  paused: boolean;
  remainingMsWhenPaused: number | null;
  isNight: boolean;
  reducedMotion?: boolean;
  enableHeartbeat?: boolean;
}

export const TimerRing: React.FC<TimerRingProps> = ({
  phaseEndsAt,
  phaseDurationSec,
  paused,
  remainingMsWhenPaused,
  isNight,
  reducedMotion = false,
  enableHeartbeat = true,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const lastBeatSecRef = useRef<number | null>(null);

  useEffect(() => {
    if (paused || !phaseEndsAt) {
      lastBeatSecRef.current = null;
      return;
    }
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [paused, phaseEndsAt]);

  const remainingMs = paused
    ? (remainingMsWhenPaused ?? 0)
    : Math.max(0, (phaseEndsAt ?? now) - now);
  const secondsLeft = Math.ceil(remainingMs / 1000);

  useEffect(() => {
    if (!enableHeartbeat || paused || !phaseEndsAt) return;
    if (secondsLeft >= 1 && secondsLeft <= 5 && lastBeatSecRef.current !== secondsLeft) {
      lastBeatSecRef.current = secondsLeft;
      soundEngine.playHeartbeat();
    }
  }, [secondsLeft, enableHeartbeat, paused, phaseEndsAt]);

  if (!phaseEndsAt && remainingMsWhenPaused === null) return null;

  const totalMs = Math.max(1000, phaseDurationSec * 1000);
  const progress = Math.max(0, Math.min(1, remainingMs / totalMs));

  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const urgent = secondsLeft <= 5 && !paused;

  return (
    <div
      className="flex items-center gap-2 shrink-0"
      dir="ltr"
      aria-label={`${secondsLeft} seconds remaining`}
    >
      <div
        className={`relative w-11 h-11 flex items-center justify-center ${
          urgent && !reducedMotion ? 'animate-timer-urgent' : ''
        }`}
      >
        <svg viewBox="0 0 44 44" className="w-11 h-11 -rotate-90">
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={isNight ? 'rgba(212,168,83,0.2)' : 'rgba(36,22,14,0.16)'}
            strokeWidth="3.5"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={urgent ? '#DC2626' : isNight ? '#D4A853' : '#991B1B'}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-200 ease-linear"
          />
        </svg>
        <span
          className={`absolute font-mono-nums text-xs font-bold ${
            urgent
              ? 'text-red-500'
              : isNight
                ? 'text-[#F7F0DF]'
                : 'text-[#24160E]'
          }`}
        >
          {paused ? 'II' : secondsLeft}
        </span>
      </div>
    </div>
  );
};
