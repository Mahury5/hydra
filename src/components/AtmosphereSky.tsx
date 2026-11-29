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
      {/* Noir Parlor Base */}
      <div
        className={`absolute inset-0 bg-[#0B0D12] ${transitionClass} ${
          mode === 'noir' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 80% 15%, rgba(153, 27, 27, 0.24), transparent 48%), radial-gradient(circle at 18% 85%, rgba(180, 130, 50, 0.14), transparent 52%)',
          }}
        />
      </div>

      {/* Warm Vintage Day Sky Layer */}
      <div
        className={`absolute inset-0 bg-[#F3EBDC] ${transitionClass} ${
          mode === 'day' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 85% 12%, rgba(217, 119, 6, 0.18), transparent 50%)',
          }}
        />
        <div className="absolute -top-14 -right-10 sm:top-6 sm:right-12 opacity-90">
          <svg viewBox="0 0 140 140" className="w-36 h-36 sm:w-44 sm:h-44">
            <circle cx="70" cy="70" r="29" fill="#D97706" opacity="0.2" />
            <circle cx="70" cy="70" r="20" fill="#D97706" opacity="0.92" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="70"
                y1="25"
                x2="70"
                y2="36"
                stroke="#B45309"
                strokeWidth="3"
                strokeLinecap="round"
                transform={`rotate(${deg} 70 70)`}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Deep Midnight Night Sky Layer */}
      <div
        className={`absolute inset-0 bg-[#070910] ${transitionClass} ${
          mode === 'night' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 20% 80%, rgba(127, 29, 29, 0.18), transparent 52%)',
          }}
        />
        <div className="absolute top-6 right-8 sm:top-8 sm:right-14 opacity-90">
          <svg viewBox="0 0 120 120" className="w-24 h-24 sm:w-32 sm:h-32">
            <path
              d="M72 20 A36 36 0 1 0 100 80 A28 28 0 1 1 72 20 Z"
              fill="#E5DEC9"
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

      {/* Tactile Felt / Linen Micro-Grain Overlay */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.045]" aria-hidden="true">
        <filter id="table-felt-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#table-felt-grain)" />
      </svg>
    </div>
  );
};
