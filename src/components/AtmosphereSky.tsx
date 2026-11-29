import React from 'react';

interface AtmosphereSkyProps {
  mode: 'noir' | 'day' | 'night';
  reducedMotion?: boolean;
}

const STARS = [
  { x: '8%', y: '14%', size: 2.3, delay: '0s' },
  { x: '19%', y: '26%', size: 1.7, delay: '1.2s' },
  { x: '31%', y: '9%', size: 2.0, delay: '2.4s' },
  { x: '47%', y: '18%', size: 1.5, delay: '0.7s' },
  { x: '62%', y: '11%', size: 2.2, delay: '3.1s' },
  { x: '74%', y: '22%', size: 1.7, delay: '1.9s' },
  { x: '88%', y: '15%', size: 2.4, delay: '0.4s' },
  { x: '14%', y: '52%', size: 1.5, delay: '2.8s' },
  { x: '82%', y: '48%', size: 1.9, delay: '1.5s' },
  { x: '91%', y: '68%', size: 1.6, delay: '3.7s' },
  { x: '25%', y: '74%', size: 2.0, delay: '2.1s' },
  { x: '54%', y: '62%', size: 1.4, delay: '0.9s' },
];

export const AtmosphereSky: React.FC<AtmosphereSkyProps> = ({
  mode,
  reducedMotion = false,
}) => {
  const transitionClass = reducedMotion
    ? 'transition-opacity duration-300'
    : 'transition-opacity duration-[1350ms] ease-in-out';

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0C0E13]" aria-hidden="true">
      {/* Charcoal Slate & Dried Crimson Parlor Base (Lobby / Home / Game Over) */}
      <div
        className={`absolute inset-0 bg-[#0C0E13] ${transitionClass} ${
          mode === 'noir' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 24%, rgba(36, 42, 56, 0.55), transparent 64%), radial-gradient(circle at 82% 14%, rgba(140, 29, 36, 0.22), transparent 46%), radial-gradient(circle at 16% 86%, rgba(200, 162, 82, 0.12), transparent 50%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 140px 28px rgba(4, 5, 8, 0.9)',
          }}
        />
        <svg
          viewBox="0 0 1200 800"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-[0.1]"
        >
          <ellipse cx="600" cy="400" rx="540" ry="340" fill="none" stroke="#C8A252" strokeWidth="1.4" />
          <ellipse
            cx="600"
            cy="400"
            rx="526"
            ry="326"
            fill="none"
            stroke="#8C1D24"
            strokeWidth="0.9"
            strokeDasharray="6 6"
          />
        </svg>
      </div>

      {/* Candlelit Day Layer (Warm Amber Candlelight Over the Same Dark Slate Table) */}
      <div
        className={`absolute inset-0 bg-[#101116] ${transitionClass} ${
          mode === 'day' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 24%, rgba(217, 138, 43, 0.22), rgba(140, 29, 36, 0.12) 48%, transparent 74%), radial-gradient(circle at 84% 12%, rgba(226, 174, 82, 0.20), transparent 42%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 140px 26px rgba(8, 6, 6, 0.88)',
          }}
        />
        {/* Subtle Candle Flame / Brass Sconce Glow */}
        <div className="absolute top-6 right-8 sm:top-8 sm:right-14 opacity-80">
          <svg viewBox="0 0 120 120" className="w-24 h-24 sm:w-28 sm:h-28">
            <circle cx="60" cy="54" r="36" fill="#D98A2B" opacity="0.12" />
            <circle cx="60" cy="54" r="20" fill="#E2A444" opacity="0.18" />
            <path
              d="M60 28 C67 42 70 50 67 59 C65 65 55 65 53 59 C50 50 53 42 60 28 Z"
              fill="#E5A94C"
              opacity="0.72"
            />
            <rect x="52" y="66" width="16" height="24" rx="2" fill="#2A1D17" stroke="#C8A252" strokeWidth="1.4" opacity="0.75" />
          </svg>
        </div>
      </div>

      {/* Obsidian Night Layer */}
      <div
        className={`absolute inset-0 bg-[#07090D] ${transitionClass} ${
          mode === 'night' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 34%, rgba(28, 35, 50, 0.38), transparent 64%), radial-gradient(circle at 18% 82%, rgba(120, 20, 28, 0.24), transparent 54%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 150px 32px rgba(3, 4, 7, 0.94)',
          }}
        />
        <div className="absolute top-6 right-8 sm:top-8 sm:right-14 opacity-85">
          <svg viewBox="0 0 120 120" className="w-20 h-20 sm:w-28 sm:h-28">
            <path
              d="M72 20 A34 34 0 1 0 98 76 A26 26 0 1 1 72 20 Z"
              fill="#EDE3D2"
              opacity="0.85"
            />
          </svg>
        </div>
        {STARS.map((star, idx) => (
          <span
            key={idx}
            className={`absolute rounded-full bg-[#EDE3D2]/70 ${
              reducedMotion ? '' : 'animate-star-drift'
            }`}
            style={{
              left: star.x,
              top: star.y,
              width: `${star.size * 2}px`,
              height: `${star.size * 2}px`,
              animationDelay: star.delay,
              opacity: 0.55,
            }}
          />
        ))}
      </div>

      {/* Tactile Charcoal Felt Micro-Grain Overlay */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.05]" aria-hidden="true">
        <filter id="table-felt-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#table-felt-grain)" />
      </svg>
    </div>
  );
};
