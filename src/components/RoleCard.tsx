import React, { useId } from 'react';
import { ROLE_POKER_META } from '../../shared/i18n.ts';
import { ROLES } from '../../shared/roles.ts';
import { useLanguage } from '../contexts/LanguageContext.tsx';
import type { AbilityEffectType, CardState, RoleId, Team } from '../../shared/types.ts';
import { RolePortrait } from './RolePortrait.tsx';

interface RoleCardProps {
  roleId: RoleId;
  state: CardState;
  reducedMotion?: boolean;
  activeEffect?: AbilityEffectType | null;
  interactive?: boolean;
  onFlip?: () => void;
  size?: 'sm' | 'md' | 'lg';
  replayKey?: number;
  spotlight?: boolean;
}

function TeamBadgeGlyph({ team }: { team: Team }) {
  if (team === 'town') {
    return (
      <svg viewBox="0 0 16 16" className="w-3 h-3 shrink-0" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  }
  if (team === 'mafia') {
    return (
      <svg viewBox="0 0 16 16" className="w-3 h-3 shrink-0" fill="none" aria-hidden="true">
        <polygon points="8,2 14,8 8,14 2,8" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-3 h-3 shrink-0" fill="none" aria-hidden="true">
      <polygon points="8,2 14,13 2,13" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function RoleGlyph({
  roleId,
  className = 'w-20 h-20',
  drawAnimate = false,
}: {
  roleId: RoleId;
  className?: string;
  drawAnimate?: boolean;
}) {
  const strokeProps = {
    stroke: 'currentColor',
    strokeWidth: 3.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  const animClass = drawAnimate ? 'animate-draw-stroke' : '';

  switch (roleId) {
    case 'vanilla':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <circle cx="40" cy="40" r="22" {...strokeProps} />
        </svg>
      );
    case 'doctor':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <circle cx="40" cy="40" r="24" {...strokeProps} />
          <line x1="40" y1="26" x2="40" y2="54" {...strokeProps} />
          <line x1="26" y1="40" x2="54" y2="40" {...strokeProps} />
        </svg>
      );
    case 'detective':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <circle cx="35" cy="35" r="17" {...strokeProps} />
          <circle cx="35" cy="35" r="7" {...strokeProps} />
          <line x1="48" y1="48" x2="63" y2="63" {...strokeProps} />
        </svg>
      );
    case 'bodyguard':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <path d="M40 14 L60 22 V39 C60 52 51 61 40 66 C29 61 20 52 20 39 V22 Z" {...strokeProps} />
          <line x1="40" y1="24" x2="40" y2="56" {...strokeProps} />
        </svg>
      );
    case 'vigilante':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <circle cx="40" cy="40" r="20" {...strokeProps} />
          <line x1="40" y1="12" x2="40" y2="27" {...strokeProps} />
          <line x1="40" y1="53" x2="40" y2="68" {...strokeProps} />
          <line x1="12" y1="40" x2="27" y2="40" {...strokeProps} />
          <line x1="53" y1="40" x2="68" y2="40" {...strokeProps} />
        </svg>
      );
    case 'escort':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <polygon points="28,15 52,15 65,28 65,52 52,65 28,65 15,52 15,28" {...strokeProps} />
          <line x1="27" y1="40" x2="53" y2="40" {...strokeProps} />
        </svg>
      );
    case 'mayor':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <polygon points="40,14 44,25 56,25 46,32 50,43 40,36 30,43 34,32 24,25 36,25" {...strokeProps} />
          <rect x="22" y="51" width="36" height="13" rx="2" {...strokeProps} />
          <line x1="16" y1="64" x2="64" y2="64" {...strokeProps} />
        </svg>
      );
    case 'hunter':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <path d="M26 16 C44 26 44 54 26 64" {...strokeProps} />
          <line x1="26" y1="16" x2="26" y2="64" {...strokeProps} />
          <line x1="16" y1="40" x2="62" y2="40" {...strokeProps} />
          <polyline points="52,31 63,40 52,49" {...strokeProps} />
        </svg>
      );
    case 'mafia':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <polygon points="56,16 64,24 38,50 30,42" {...strokeProps} />
          <line x1="25" y1="37" x2="43" y2="55" {...strokeProps} />
          <line x1="31" y1="49" x2="20" y2="60" {...strokeProps} />
        </svg>
      );
    case 'godfather':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <polyline points="20,33 25,18 40,27 55,18 60,33" {...strokeProps} />
          <line x1="20" y1="33" x2="60" y2="33" {...strokeProps} />
          <line x1="40" y1="41" x2="40" y2="66" {...strokeProps} />
          <line x1="30" y1="49" x2="50" y2="49" {...strokeProps} />
        </svg>
      );
    case 'consigliere':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <path d="M14 40 C24 23 56 23 66 40 C56 57 24 57 14 40 Z" {...strokeProps} />
          <circle cx="40" cy="40" r="8" {...strokeProps} />
          <line x1="40" y1="16" x2="40" y2="22" {...strokeProps} />
        </svg>
      );
    case 'framer':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <rect x="18" y="18" width="44" height="44" rx="4" {...strokeProps} />
          <line x1="26" y1="40" x2="51" y2="40" {...strokeProps} />
          <polyline points="43,32 52,40 43,48" {...strokeProps} />
        </svg>
      );
    case 'jester':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <path d="M18 55 L16 28 L31 40 L40 18 L49 40 L64 28 L62 55 Z" {...strokeProps} />
          <line x1="18" y1="55" x2="62" y2="55" {...strokeProps} />
          <circle cx="40" cy="16" r="2.5" {...strokeProps} />
        </svg>
      );
    case 'serial_killer':
      return (
        <svg viewBox="0 0 80 80" className={`${className} ${animClass}`} aria-hidden="true">
          <polyline points="20,62 34,42 29,38 48,18" {...strokeProps} />
          <polyline points="35,64 49,44 44,40 62,21" {...strokeProps} />
        </svg>
      );
  }
}

function AbilityEffectOverlay({ effect }: { effect: AbilityEffectType }) {
  if (effect === 'shield') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <svg viewBox="0 0 80 80" className="w-24 h-24 text-teal-200 animate-shield-pulse drop-shadow-lg" fill="none">
          <path
            d="M40 12 L62 21 V40 C62 54 52 63 40 68 C28 63 18 54 18 40 V21 Z"
            stroke="currentColor"
            strokeWidth="3.5"
            fill="rgba(45, 212, 191, 0.2)"
          />
        </svg>
      </div>
    );
  }
  if (effect === 'lens') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <svg viewBox="0 0 80 80" className="w-24 h-24 text-amber-200 animate-lens-sweep drop-shadow-lg" fill="none">
          <circle cx="35" cy="35" r="18" stroke="currentColor" strokeWidth="3.5" fill="rgba(200, 162, 82, 0.18)" />
          <line x1="48" y1="48" x2="64" y2="64" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  if (effect === 'arrow') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <svg viewBox="0 0 80 80" className="w-24 h-24 text-red-200 animate-arrow-shot drop-shadow-lg" fill="none">
          <line x1="14" y1="62" x2="62" y2="18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <polyline points="46,18 63,17 62,34" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }
  if (effect === 'stop') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <svg viewBox="0 0 80 80" className="w-24 h-24 text-amber-200 animate-hand-stop drop-shadow-lg" fill="none">
          <polygon
            points="28,15 52,15 65,28 65,52 52,65 28,65 15,52 15,28"
            stroke="currentColor"
            strokeWidth="3.5"
            fill="rgba(245, 158, 11, 0.25)"
          />
          <line x1="27" y1="40" x2="53" y2="40" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  if (effect === 'gavel') {
    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        <svg viewBox="0 0 80 80" className="w-24 h-24 text-amber-100 animate-gavel-strike drop-shadow-lg" fill="none">
          <rect x="22" y="18" width="32" height="16" rx="3" stroke="currentColor" strokeWidth="3.5" fill="rgba(200,162,82,0.22)" />
          <line x1="38" y1="34" x2="38" y2="62" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <line x1="20" y1="64" x2="56" y2="64" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  return null;
}

export const RoleCard: React.FC<RoleCardProps> = ({
  roleId,
  state,
  reducedMotion = false,
  activeEffect = null,
  interactive = false,
  onFlip,
  size = 'lg',
  replayKey = 0,
  spotlight = false,
}) => {
  const { t, tRole, isRtl } = useLanguage();
  const role = ROLES[roleId];
  const roleCopy = tRole(roleId);
  const pokerMeta = ROLE_POKER_META[roleId];
  const isFaceUp = state !== 'hidden';
  const isDead = state === 'dead';
  const uid = useId();
  const grainId = `${uid}-grain`;
  const latticeId = `${uid}-lattice`;

  const sizeClasses =
    size === 'sm'
      ? 'w-32 rounded-xl'
      : size === 'md'
        ? 'w-44 sm:w-48 rounded-2xl'
        : 'w-60 sm:w-64 rounded-2xl';

  const portraitSizes =
    size === 'sm'
      ? 'w-[4.1rem] h-[4.7rem]'
      : size === 'md'
        ? 'w-24 h-[6.9rem]'
        : 'w-32 h-[9.2rem]';

  const backIconSizes =
    size === 'sm' ? 'w-9 h-9' : size === 'md' ? 'w-12 h-12' : 'w-16 h-16';

  const titleSizes =
    size === 'sm' ? 'text-xs' : size === 'md' ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl';

  const descSizes =
    size === 'sm'
      ? 'text-[9px] leading-tight'
      : size === 'md'
        ? 'text-[10.5px] leading-snug'
        : 'text-xs leading-relaxed';

  const paddingSizes = size === 'sm' ? 'px-2.5 py-2.5' : size === 'md' ? 'px-4 py-3.5' : 'px-5 py-4.5';
  const frameInset = size === 'sm' ? 'inset-1.5 rounded-[9px]' : 'inset-2 rounded-[11px]';
  const pipTextSize = size === 'sm' ? 'text-[10.5px]' : size === 'md' ? 'text-xs' : 'text-sm';
  const pipSuitSize = size === 'sm' ? 'text-[10.5px]' : size === 'md' ? 'text-sm' : 'text-base';
  const pipCornerOffset = size === 'sm' ? 'top-2 left-2' : 'top-3 left-3';
  const pipCornerBottomOffset = size === 'sm' ? 'bottom-2 right-2' : 'bottom-3 right-3';

  const suitAccentColor =
    pokerMeta.suit === 'heart'
      ? '#E45C65'
      : pokerMeta.suit === 'diamond'
        ? '#E2BE74'
        : '#EDE3D2';

  const WrapperTag = interactive ? 'button' : 'div';

  return (
    <div
      className={`relative card-perspective aspect-[2/3] ${sizeClasses} ${
        isFaceUp && !isDead && !reducedMotion ? 'animate-card-idle' : ''
      } ${reducedMotion ? 'reduced-motion' : ''}`}
      style={{ '--card-glow': role.cardGlow } as React.CSSProperties}
    >
      {spotlight && isFaceUp && !isDead && (
        <div
          className="pointer-events-none absolute -inset-6 -z-10 rounded-full blur-2xl opacity-40"
          style={{ backgroundColor: role.cardGlow }}
          aria-hidden="true"
        />
      )}

      <WrapperTag
        type={interactive ? 'button' : undefined}
        onClick={interactive ? onFlip : undefined}
        aria-label={
          interactive
            ? isFaceUp
              ? t('cardFrontRevealedAria', { role: roleCopy.name })
              : t('cardBackHiddenAria')
            : t('cardStaticAria', { role: roleCopy.name })
        }
        className={`relative block w-full h-full text-start focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A252] rounded-[inherit] ${
          interactive ? 'cursor-pointer' : ''
        } ${isDead ? 'animate-card-death' : ''}`}
      >
        <div
          key={replayKey}
          className={`card-inner-3d ${isFaceUp ? 'is-flipped' : ''}`}
        >
          {/* Card Back: Charcoal Slate & Dried Crimson Diamond-Lattice Back */}
          <div
            className={`card-face card-face-back rounded-[inherit] bg-[#12141B] border border-[#C8A252]/40 shadow-2xl flex flex-col items-center justify-center overflow-hidden ${paddingSizes}`}
          >
            <div
              className={`pointer-events-none absolute ${frameInset} bg-[#180A0D] border border-[#C8A252]/35 overflow-hidden`}
              aria-hidden="true"
            >
              <svg className="w-full h-full opacity-40" aria-hidden="true">
                <defs>
                  <pattern id={latticeId} width="16" height="16" patternUnits="userSpaceOnUse">
                    <path
                      d="M8 0 L16 8 L8 16 L0 8 Z"
                      fill="none"
                      stroke="#8C1D24"
                      strokeWidth="0.9"
                    />
                    <circle cx="8" cy="8" r="1.1" fill="#C8A252" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill={`url(#${latticeId})`} />
              </svg>
            </div>
            <svg className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.05]" aria-hidden="true">
              <filter id={`${grainId}-back`}>
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
              </filter>
              <rect width="100%" height="100%" filter={`url(#${grainId}-back)`} />
            </svg>

            <div className="relative z-10 flex flex-col items-center justify-center rounded-full bg-[#101218]/95 border border-[#C8A252]/55 p-2.5 shadow-lg">
              <svg
                viewBox="0 0 80 80"
                className={`${backIconSizes} text-[#E2BE74]`}
                fill="none"
                aria-hidden="true"
              >
                <circle cx="40" cy="40" r="30" stroke="#8C1D24" strokeWidth="2.5" opacity="0.7" />
                <path
                  d="M31 31 C31 24 49 24 49 32 C49 38 40 39 40 46"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <circle cx="40" cy="55" r="2.2" fill="currentColor" />
              </svg>
            </div>
            {size !== 'sm' && (
              <div
                className="relative z-10 mt-2.5 flex items-center gap-1.5 text-[10px] tracking-[0.25em] text-[#C8A252]/80"
                dir="ltr"
                aria-hidden="true"
              >
                <span>♠</span>
                <span className="text-[#D94B54]">♥</span>
                <span>♦</span>
              </div>
            )}
            {interactive && size !== 'sm' && (
              <span className="mt-2 px-2.5 py-0.5 rounded bg-[#0C0E13]/90 border border-[#C8A252]/25 text-[11px] font-medium tracking-wide text-[#EDE3D2] relative z-10">
                {t('cardBackPrompt')}
              </span>
            )}
          </div>

          {/* Card Front: Full Illustrated Poker Card */}
          <div
            className={`card-face card-face-front rounded-[inherit] border border-[#C8A252]/40 shadow-2xl flex flex-col justify-between overflow-hidden ${paddingSizes} ${
              isFaceUp && !isDead ? 'animate-reveal-glow' : ''
            }`}
            style={{ backgroundColor: role.cardBg, color: role.cardText }}
          >
            <svg className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.06]" aria-hidden="true">
              <filter id={`${grainId}-front`}>
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
              </filter>
              <rect width="100%" height="100%" filter={`url(#${grainId}-front)`} />
            </svg>
            {/* Inner aged-gold hairline frame */}
            <div
              className={`pointer-events-none absolute ${frameInset} border border-[#C8A252]/35`}
              aria-hidden="true"
            />

            {/* Top-Left Poker Index */}
            <div
              dir="ltr"
              className={`pointer-events-none absolute ${pipCornerOffset} z-10 flex flex-col items-center font-mono-nums font-bold leading-none select-none`}
              style={{ color: suitAccentColor }}
              aria-hidden="true"
            >
              <span className={pipTextSize}>{pokerMeta.rank}</span>
              <span className={pipSuitSize}>{pokerMeta.suitSymbol}</span>
            </div>

            {/* Bottom-Right Rotated Poker Index */}
            <div
              dir="ltr"
              className={`pointer-events-none absolute ${pipCornerBottomOffset} rotate-180 z-10 flex flex-col items-center font-mono-nums font-bold leading-none select-none`}
              style={{ color: suitAccentColor }}
              aria-hidden="true"
            >
              <span className={pipTextSize}>{pokerMeta.rank}</span>
              <span className={pipSuitSize}>{pokerMeta.suitSymbol}</span>
            </div>

            {/* Top Centered Team Tag */}
            <div
              className="relative z-10 flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-semibold tracking-wide px-4"
              style={{ color: role.cardMuted }}
            >
              <TeamBadgeGlyph team={role.team} />
              <span>{roleCopy.teamLabel}</span>
            </div>

            {/* Custom Illustrated Character Cameo Portrait */}
            <div className="relative z-10 flex items-center justify-center my-auto">
              <RolePortrait
                roleId={roleId}
                className={portraitSizes}
                drawAnimate={isFaceUp && !reducedMotion}
              />
            </div>

            {/* Bottom Role Name + One-line Ability Description */}
            <div
              dir={isRtl ? 'rtl' : 'ltr'}
              className="relative z-10 space-y-0.5 text-center px-3 pb-0.5"
            >
              <h3 className={`font-display font-bold tracking-tight ${titleSizes}`}>
                {roleCopy.name}
              </h3>
              <p className={`${descSizes} line-clamp-2`} style={{ color: role.cardMuted }}>
                {roleCopy.oneLineAbility}
              </p>
            </div>

            {/* Death Crack + Crimson Blood Fracture Overlay */}
            {isDead && (
              <svg
                viewBox="0 0 200 300"
                className="pointer-events-none absolute inset-0 w-full h-full animate-crack-lines z-20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M110 0 L95 58 L122 104 L88 164 L118 228 L102 300"
                  stroke="rgba(220,38,38,0.8)"
                  strokeWidth="2.4"
                />
                <path
                  d="M95 58 L48 88 L16 74"
                  stroke="rgba(237,227,210,0.55)"
                  strokeWidth="1.8"
                />
                <path
                  d="M88 164 L145 190 L188 176"
                  stroke="rgba(237,227,210,0.55)"
                  strokeWidth="1.8"
                />
              </svg>
            )}

            {activeEffect && <AbilityEffectOverlay effect={activeEffect} />}
          </div>
        </div>
      </WrapperTag>
    </div>
  );
};
