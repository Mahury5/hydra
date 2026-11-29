import React from 'react';

interface AtmosphereSkyProps {
  mode: 'noir' | 'day' | 'night';
  reducedMotion?: boolean;
}

const STARS = [
  { x: '8%', y: '14%', size: 2.5, delay: '0s' },
  { x: '19%', y: '26%', size: 1.8, delay: '1.2s' },
  { x: '31%', y: '9%', size: 2.2, delay: '2.4s' },
  { x: '47%', y: '18%', size: 1.6, delay: '0.7s' },
  { x: '62%', y: '11%', size: 2.4, delay: '3.1s' },
  { x: '74%', y: '22%', size: 1.8, delay: '1.9s' },
  { x: '88%', y: '15%', size: 2.6, delay: '0.4s' },
  { x: '14%', y: '52%', size: 1.6, delay: '2.8s' },
  { x: '82%', y: '48%', size: 2.0, delay: '1.5s' },
  { x: '91%', y: '68%', size: 1.7, delay: '3.7s' },
  { x: '25%', y: '74%', size: 2.1, delay: '2.1s' },
  { x: '54%', y: '62%', size: 1.5, delay: '0.9s' },
];

export const AtmosphereSky: React.FC<AtmosphereSkyProps> = ({
  mode,
  reducedMotion = false,
}) => {
  const transitionClass = reducedMotion
    ? 'transition-opacity duration-300'
    : 'transition-opacity duration-[1500ms] ease-in-out';

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* Emerald Felt & Mahogany Parlor Base */}
      <div
        className={`absolute inset-0 bg-[#09281B] ${transitionClass} ${
          mode === 'noir' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 28%, rgba(22, 92, 62, 0.55), transparent 62%), radial-gradient(circle at 82% 16%, rgba(212, 168, 83, 0.14), transparent 44%), radial-gradient(circle at 15% 88%, rgba(153, 27, 27, 0.2), transparent 48%)',
          }}
        />
        {/* Mahogany table-rail outer vignette */}
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 130px 24px rgba(24, 10, 6, 0.88)',
          }}
        />
        {/* Subtle brass poker-table hairline arc */}
        <svg
          viewBox="0 0 1200 800"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-[0.12]"
        >
          <ellipse
            cx="600"
            cy="400"
            rx="540"
            ry="340"
            fill="none"
            stroke="#D4A853"
            strokeWidth="1.5"
          />
          <ellipse
            cx="600"
            cy="400"
            rx="528"
            ry="328"
            fill="none"
            stroke="#D4A853"
            strokeWidth="0.75"
            strokeDasharray="6 6"
          />
        </svg>
      </div>

      {/* Sunlit Parlor Linen Day Layer */}
      <div
        className={`absolute inset-0 bg-[#ECE2CC] ${transitionClass} ${
          mode === 'day' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 85% 12%, rgba(212, 168, 83, 0.26), transparent 52%), radial-gradient(circle at 12% 88%, rgba(14, 72, 48, 0.14), transparent 50%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 90px rgba(72, 44, 24, 0.18)',
          }}
        />
        <div className="absolute -top-14 -right-10 sm:top-6 sm:right-12 opacity-90">
          <svg viewBox="0 0 140 140" className="w-36 h-36 sm:w-44 sm:h-44">
            <circle cx="70" cy="70" r="29" fill="#D4A853" opacity="0.22" />
            <circle cx="70" cy="70" r="20" fill="#C98A2B" opacity="0.9" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="70"
                y1="25"
                x2="70"
                y2="36"
                stroke="#9E6215"
                strokeWidth="3"
                strokeLinecap="round"
                transform={`rotate(${deg} 70 70)`}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Midnight Emerald Felt Night Layer */}
      <div
        className={`absolute inset-0 bg-[#051B12] ${transitionClass} ${
          mode === 'night' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 35%, rgba(14, 65, 44, 0.45), transparent 64%), radial-gradient(circle at 20% 80%, rgba(127, 29, 29, 0.22), transparent 52%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 140px 28px rgba(15, 6, 3, 0.92)',
          }}
        />
        <div className="absolute top-6 right-8 sm:top-8 sm:right-14 opacity-90">
          <svg viewBox="0 0 120 120" className="w-24 h-24 sm:w-32 sm:h-32">
            <path
              d="M72 20 A36 36 0 1 0 100 80 A28 28 0 1 1 72 20 Z"
              fill="#EFE4CA"
            />
          </svg>
        </div>
        {STARS.map((star, idx) => (
          <span
            key={idx}
            className={`absolute rounded-full bg-amber-100/80 ${
              reducedMotion ? '' : 'animate-star-drift'
            }`}
            style={{
              left: star.x,
              top: star.y,
              width: `${star.size * 2}px`,
              height: `${star.size * 2}px`,
              animationDelay: star.delay,
              opacity: 0.65,
            }}
          />
        ))}
      </div>

      {/* Tactile Casino Baize Felt / Linen Micro-Grain Overlay */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.055]" aria-hidden="true">
        <filter id="table-felt-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#table-felt-grain)" />
      </svg>
    </div>
  );
};
