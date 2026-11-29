import React, { useEffect, useState } from 'react';

interface TimerRingProps {
  phaseEndsAt: number | null;
  phaseDurationSec: number;
  paused: boolean;
  remainingMsWhenPaused: number | null;
  isNight: boolean;
}

export const TimerRing: React.FC<TimerRingProps> = ({
  phaseEndsAt,
  phaseDurationSec,
  paused,
  remainingMsWhenPaused,
  isNight,
}) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (paused || !phaseEndsAt) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [paused, phaseEndsAt]);

  if (!phaseEndsAt && remainingMsWhenPaused === null) return null;

  const remainingMs = paused
    ? (remainingMsWhenPaused ?? 0)
    : Math.max(0, (phaseEndsAt ?? now) - now);
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const totalMs = Math.max(1000, phaseDurationSec * 1000);
  const progress = Math.max(0, Math.min(1, remainingMs / totalMs));

  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const urgent = secondsLeft <= 8 && !paused;

  return (
    <div className="flex items-center gap-2 shrink-0" aria-label={`${secondsLeft} seconds remaining`}>
      <div className="relative w-11 h-11 flex items-center justify-center">
        <svg viewBox="0 0 44 44" className="w-11 h-11 -rotate-90">
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={isNight ? 'rgba(255,255,255,0.14)' : 'rgba(24,24,27,0.12)'}
            strokeWidth="3.5"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={urgent ? '#EF4444' : isNight ? '#818CF8' : '#D97706'}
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
                ? 'text-slate-100'
                : 'text-zinc-900'
          }`}
        >
          {paused ? 'II' : secondsLeft}
        </span>
      </div>
    </div>
  );
};
