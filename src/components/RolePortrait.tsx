import React, { useId } from 'react';
import type { RoleId } from '../../shared/types.ts';

interface RolePortraitProps {
  roleId: RoleId;
  className?: string;
  drawAnimate?: boolean;
}

/**
 * Custom engraved noir playing-card portraits for all 14 Syndicate roles.
 * Shares one unified Charcoal Slate, Dried Crimson, Bone Ivory, and Aged Gold artistic language.
 */
export const RolePortrait: React.FC<RolePortraitProps> = ({
  roleId,
  className = 'w-28 h-28',
  drawAnimate = false,
}) => {
  const uid = useId();
  const clipId = `${uid}-cameo`;
  const gradId = `${uid}-bg`;
  const animClass = drawAnimate ? 'animate-draw-stroke' : '';

  const ink = '#EDE3D2';
  const shadow = '#0B0D12';
  const gold = '#C8A252';
  const crimson = '#A8242C';
  const darkCrimson = '#641319';

  const renderCharacterArt = () => {
    switch (roleId) {
      case 'vanilla':
        return (
          <g>
            {/* Trench coat & vest */}
            <path d="M22 108 C24 84 36 74 50 74 C64 74 76 84 78 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            <path d="M40 75 L50 95 L60 75" fill="none" stroke={gold} strokeWidth="1.6" />
            {/* Pocket watch chain */}
            <path d="M35 88 Q50 96 65 88" fill="none" stroke={gold} strokeWidth="1.4" strokeDasharray="2 2" />
            {/* Head & Flat cap */}
            <ellipse cx="50" cy="54" rx="13" ry="15" fill={shadow} stroke={ink} strokeWidth="2" />
            <path d="M34 45 C36 33 65 32 69 44 L74 47 L33 47 Z" fill="#1C222D" stroke={ink} strokeWidth="2" />
            <line x1="34" y1="47" x2="73" y2="47" stroke={gold} strokeWidth="1.6" />
            {/* Subtle crimson lapel pin */}
            <circle cx="40" cy="83" r="2.3" fill={crimson} />
          </g>
        );

      case 'doctor':
        return (
          <g>
            {/* Physician cloak */}
            <path d="M20 108 C22 82 35 73 50 73 C65 73 78 82 80 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            {/* Crimson medical seal on chest */}
            <circle cx="50" cy="91" r="8.5" fill={darkCrimson} stroke={gold} strokeWidth="1.4" />
            <line x1="50" y1="86" x2="50" y2="96" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            <line x1="45" y1="91" x2="55" y2="91" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            {/* Hooded head + surgical mask + headlamp mirror */}
            <path d="M33 64 C32 36 42 28 50 28 C58 28 68 36 67 64 Z" fill="#152024" stroke={ink} strokeWidth="2" />
            <path d="M39 54 L50 66 L61 54 L58 67 L42 67 Z" fill={ink} opacity="0.88" />
            <circle cx="50" cy="39" r="5" fill={gold} stroke={shadow} strokeWidth="1.5" />
            <circle cx="50" cy="39" r="2" fill={ink} />
            <circle cx="44" cy="49" r="1.4" fill={ink} />
            <circle cx="56" cy="49" r="1.4" fill={ink} />
          </g>
        );

      case 'detective':
        return (
          <g>
            {/* Upturned trench collar */}
            <path d="M21 108 C24 83 34 74 50 74 C66 74 76 83 79 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            <path d="M34 74 L43 92 L50 84 L57 92 L66 74" fill="#192130" stroke={gold} strokeWidth="1.5" />
            {/* Face in shadow + Fedora */}
            <ellipse cx="50" cy="54" rx="12" ry="14" fill={shadow} stroke={ink} strokeWidth="1.8" />
            <path d="M26 44 L74 44" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M35 44 L39 30 L50 32 L61 30 L65 44 Z" fill="#1B2333" stroke={ink} strokeWidth="2" />
            <line x1="36" y1="41" x2="64" y2="41" stroke={crimson} strokeWidth="2.2" />
            {/* Magnifying glass held over eye */}
            <circle cx="62" cy="56" r="10.5" fill="rgba(200,162,82,0.16)" stroke={gold} strokeWidth="2.4" />
            <circle cx="62" cy="56" r="3" fill={ink} />
            <line x1="70" y1="64" x2="80" y2="76" stroke={gold} strokeWidth="3.2" strokeLinecap="round" />
          </g>
        );

      case 'bodyguard':
        return (
          <g>
            {/* Broad armored shoulders */}
            <path d="M16 108 C18 79 31 70 50 70 C69 70 82 79 84 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            {/* Head + dark glasses */}
            <ellipse cx="50" cy="49" rx="13" ry="15" fill={shadow} stroke={ink} strokeWidth="2" />
            <rect x="39" y="45" width="9" height="4.5" rx="1.2" fill={gold} />
            <rect x="52" y="45" width="9" height="4.5" rx="1.2" fill={gold} />
            <line x1="48" y1="47" x2="52" y2="47" stroke={gold} strokeWidth="1.5" />
            {/* Foreground Heraldic Iron & Brass Shield */}
            <path
              d="M34 69 L50 64 L66 69 V84 C66 94 59 101 50 105 C41 101 34 94 34 84 Z"
              fill="#1E2530"
              stroke={gold}
              strokeWidth="2.2"
            />
            <line x1="50" y1="68" x2="50" y2="101" stroke={crimson} strokeWidth="2.4" />
            <line x1="38" y1="81" x2="62" y2="81" stroke={gold} strokeWidth="1.6" />
          </g>
        );

      case 'vigilante':
        return (
          <g>
            {/* Coat & crimson scarf */}
            <path d="M21 108 C24 84 35 75 50 75 C65 75 76 84 79 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            <path d="M35 72 Q50 83 65 72 L62 84 Q50 90 38 84 Z" fill={darkCrimson} stroke={crimson} strokeWidth="1.5" />
            {/* Masked head + brimmed hat */}
            <ellipse cx="50" cy="52" rx="12.5" ry="14.5" fill={shadow} stroke={ink} strokeWidth="2" />
            <path d="M38 48 L62 48 L60 56 L50 53 L40 56 Z" fill="#14181E" stroke={gold} strokeWidth="1.3" />
            <line x1="28" y1="42" x2="72" y2="42" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M37 42 L41 30 L59 30 L63 42 Z" fill={shadow} stroke={ink} strokeWidth="1.8" />
            {/* Raised revolver & crosshair */}
            <path d="M63 85 L78 73 L81 77 L70 87 L73 95 L66 96 Z" fill="#2A303B" stroke={gold} strokeWidth="1.6" />
            <circle cx="77" cy="64" r="7" fill="none" stroke={crimson} strokeWidth="1.5" />
            <line x1="77" y1="54" x2="77" y2="74" stroke={crimson} strokeWidth="1.2" />
            <line x1="67" y1="64" x2="87" y2="64" stroke={crimson} strokeWidth="1.2" />
          </g>
        );

      case 'escort':
        return (
          <g>
            {/* Velvet shoulders & necklace */}
            <path d="M23 108 C26 84 36 76 50 76 C64 76 74 84 77 108 Z" fill={shadow} stroke={ink} strokeWidth="2" />
            <path d="M39 76 Q50 86 61 76" fill="none" stroke={gold} strokeWidth="1.6" />
            <circle cx="50" cy="83" r="2.2" fill={crimson} />
            {/* Veiled fascinator & silhouette */}
            <ellipse cx="50" cy="54" rx="12" ry="14" fill={shadow} stroke={ink} strokeWidth="2" />
            <path d="M34 45 C36 33 56 30 68 38 C64 46 46 47 34 45 Z" fill={darkCrimson} stroke={gold} strokeWidth="1.6" />
            {/* Lacy veil arc */}
            <path d="M36 45 Q50 59 66 44" fill="none" stroke={ink} strokeWidth="1.2" strokeDasharray="2.5 2.5" opacity="0.75" />
            {/* Crimson rose & fan */}
            <path d="M58 96 L79 83 L74 103 Z" fill={darkCrimson} stroke={gold} strokeWidth="1.5" />
            <circle cx="34" cy="91" r="5" fill={crimson} stroke={gold} strokeWidth="1.2" />
          </g>
        );

      case 'mayor':
        return (
          <g>
            {/* Tailcoat + sash */}
            <path d="M20 108 C23 82 34 74 50 74 C66 74 77 82 80 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            <path d="M33 77 L63 106 L54 108 L28 84 Z" fill={darkCrimson} stroke={gold} strokeWidth="1.5" />
            <polygon points="50,82 52,87 57,87 53,90 54,95 50,92 46,95 47,90 43,87 48,87" fill={gold} />
            {/* Head + Top Hat */}
            <ellipse cx="50" cy="55" rx="12" ry="13.5" fill={shadow} stroke={ink} strokeWidth="2" />
            <line x1="29" y1="44" x2="71" y2="44" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
            <rect x="37" y="24" width="26" height="20" rx="2" fill={shadow} stroke={ink} strokeWidth="2" />
            <line x1="37" y1="40" x2="63" y2="40" stroke={gold} strokeWidth="2.6" />
          </g>
        );

      case 'hunter':
        return (
          <g>
            {/* Hooded cloak */}
            <path d="M20 108 C22 80 34 72 50 72 C66 72 78 80 80 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            <path d="M31 66 C29 36 41 27 50 27 C59 27 71 36 69 66 Z" fill="#18221E" stroke={ink} strokeWidth="2" />
            <ellipse cx="50" cy="52" rx="10" ry="12" fill={shadow} stroke={gold} strokeWidth="1.4" />
            {/* Recurve bow & crimson-fletched arrow */}
            <path d="M72 34 C83 50 83 78 72 94" fill="none" stroke={gold} strokeWidth="2.6" strokeLinecap="round" />
            <line x1="72" y1="34" x2="72" y2="94" stroke={ink} strokeWidth="1.2" opacity="0.8" />
            <line x1="40" y1="64" x2="86" y2="64" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            <polyline points="79,59 87,64 79,69" fill="none" stroke={crimson} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      case 'mafia':
        return (
          <g>
            {/* Pinstripe suit */}
            <path d="M20 108 C22 82 34 74 50 74 C66 74 78 82 80 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            <line x1="35" y1="78" x2="33" y2="108" stroke={ink} strokeWidth="0.9" opacity="0.3" />
            <line x1="65" y1="78" x2="67" y2="108" stroke={ink} strokeWidth="0.9" opacity="0.3" />
            <path d="M43 75 L50 96 L57 75" fill={crimson} opacity="0.85" />
            {/* Tilted Fedora */}
            <ellipse cx="50" cy="54" rx="12" ry="14" fill={shadow} stroke={ink} strokeWidth="2" />
            <path d="M27 45 L72 41" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M35 44 L38 30 L61 28 L65 42 Z" fill={darkCrimson} stroke={ink} strokeWidth="1.8" />
            {/* Stiletto dagger */}
            <polygon points="78,48 83,52 67,82 62,78" fill={ink} stroke={gold} strokeWidth="1.3" />
            <circle cx="80" cy="52" r="2" fill={crimson} />
            <line x1="59" y1="74" x2="70" y2="85" stroke={gold} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );

      case 'godfather':
        return (
          <g>
            {/* Overcoat & crimson lapel rose */}
            <path d="M18 108 C20 80 33 72 50 72 C67 72 80 80 82 108 Z" fill={shadow} stroke={gold} strokeWidth="2.2" />
            <path d="M41 73 L50 96 L59 73" fill="none" stroke={gold} strokeWidth="1.8" />
            <circle cx="62" cy="83" r="4.2" fill={crimson} stroke={gold} strokeWidth="1.2" />
            {/* Homburg hat + crown emblem above */}
            <ellipse cx="50" cy="54" rx="12.5" ry="14" fill={shadow} stroke={ink} strokeWidth="2" />
            <line x1="27" y1="44" x2="73" y2="44" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M36 44 L40 31 L60 31 L64 44 Z" fill={darkCrimson} stroke={gold} strokeWidth="1.8" />
            {/* Floating gold crown */}
            <polyline points="37,24 41,15 50,21 59,15 63,24" fill="none" stroke={gold} strokeWidth="2.2" strokeLinejoin="round" />
            <line x1="37" y1="24" x2="63" y2="24" stroke={gold} strokeWidth="2" />
            {/* Glowing cigar ember */}
            <line x1="54" y1="62" x2="67" y2="66" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="68" cy="66.5" r="2.2" fill="#E65A38" />
          </g>
        );

      case 'consigliere':
        return (
          <g>
            {/* Tailored vest & ledger */}
            <path d="M21 108 C24 83 34 74 50 74 C66 74 76 83 79 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            <rect x="33" y="83" width="34" height="22" rx="2" fill={darkCrimson} stroke={gold} strokeWidth="1.6" />
            <line x1="50" y1="83" x2="50" y2="105" stroke={gold} strokeWidth="1.4" />
            <line x1="37" y1="90" x2="46" y2="90" stroke={ink} strokeWidth="1.2" />
            <line x1="54" y1="90" x2="63" y2="90" stroke={ink} strokeWidth="1.2" />
            {/* Head + pince-nez glasses */}
            <ellipse cx="50" cy="52" rx="12.5" ry="14.5" fill={shadow} stroke={ink} strokeWidth="2" />
            <circle cx="44.5" cy="50" r="4.2" fill="none" stroke={gold} strokeWidth="1.8" />
            <circle cx="55.5" cy="50" r="4.2" fill="none" stroke={gold} strokeWidth="1.8" />
            <line x1="48.5" y1="50" x2="51.5" y2="50" stroke={gold} strokeWidth="1.5" />
            {/* All-seeing strategist eye */}
            <path d="M35 28 Q50 18 65 28 Q50 38 35 28 Z" fill={shadow} stroke={gold} strokeWidth="1.6" />
            <circle cx="50" cy="28" r="3" fill={crimson} />
          </g>
        );

      case 'framer':
        return (
          <g>
            {/* Forger silhouette */}
            <path d="M22 108 C25 84 35 75 50 75 C65 75 75 84 78 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            <ellipse cx="50" cy="53" rx="12" ry="14" fill={shadow} stroke={ink} strokeWidth="2" />
            <path d="M36 46 Q50 32 64 46" fill={darkCrimson} stroke={gold} strokeWidth="1.6" />
            {/* Forged dossier document & wax seal stamp */}
            <rect x="31" y="79" width="38" height="26" rx="2" fill="#2A1614" stroke={gold} strokeWidth="1.6" />
            <line x1="36" y1="86" x2="54" y2="86" stroke={ink} strokeWidth="1.4" opacity="0.8" />
            <line x1="36" y1="92" x2="49" y2="92" stroke={ink} strokeWidth="1.4" opacity="0.6" />
            <circle cx="60" cy="95" r="6.5" fill={crimson} stroke={gold} strokeWidth="1.4" />
          </g>
        );

      case 'jester':
        return (
          <g>
            {/* Jester collar */}
            <path d="M21 108 C24 84 34 76 50 76 C66 76 76 84 79 108 Z" fill={shadow} stroke={gold} strokeWidth="2" />
            <polygon points="34,76 41,89 49,77 57,89 66,76" fill={darkCrimson} stroke={gold} strokeWidth="1.4" />
            {/* Split porcelain mask + jester horns with bells */}
            <ellipse cx="50" cy="55" rx="13" ry="15" fill={ink} stroke={shadow} strokeWidth="2" />
            <path d="M50 40 A13 15 0 0 1 50 70 Z" fill={darkCrimson} />
            <path d="M39 46 C31 32 23 29 20 35 C27 39 33 45 36 52 Z" fill={gold} stroke={shadow} strokeWidth="1.5" />
            <path d="M61 46 C69 32 77 29 80 35 C73 39 67 45 64 52 Z" fill={crimson} stroke={shadow} strokeWidth="1.5" />
            <circle cx="19" cy="36" r="3" fill={gold} />
            <circle cx="81" cy="36" r="3" fill={gold} />
            {/* Cracked grin */}
            <circle cx="44" cy="51" r="2" fill={shadow} />
            <circle cx="56" cy="51" r="2" fill={gold} />
            <path d="M42 60 Q50 66 58 60" fill="none" stroke={crimson} strokeWidth="2" strokeLinecap="round" />
          </g>
        );

      case 'serial_killer':
        return (
          <g>
            {/* High-collared dark coat */}
            <path d="M18 108 C21 80 33 72 50 72 C67 72 79 80 82 108 Z" fill={shadow} stroke={ink} strokeWidth="2.2" />
            <path d="M34 73 L39 58 L50 77 L61 58 L66 73" fill="#1A0B12" stroke={crimson} strokeWidth="1.6" />
            {/* Shadowed visage with piercing eyes */}
            <ellipse cx="50" cy="51" rx="12" ry="14" fill={shadow} stroke={ink} strokeWidth="1.8" />
            <line x1="43" y1="49" x2="47" y2="50" stroke={crimson} strokeWidth="2.2" strokeLinecap="round" />
            <line x1="57" y1="49" x2="53" y2="50" stroke={crimson} strokeWidth="2.2" strokeLinecap="round" />
            {/* Twin crossed blood-tipped blades */}
            <polygon points="24,88 30,93 68,45 64,41" fill={ink} stroke={gold} strokeWidth="1.2" />
            <polygon points="76,88 70,93 32,45 36,41" fill={ink} stroke={gold} strokeWidth="1.2" />
            <circle cx="66" cy="43" r="2.2" fill={crimson} />
            <circle cx="34" cy="43" r="2.2" fill={crimson} />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 100 116"
      className={`${className} ${animClass} select-none`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M12 108 V46 C12 22 28 8 50 8 C72 8 88 22 88 46 V108 Z" />
        </clipPath>
        <radialGradient id={gradId} cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor="rgba(200, 162, 82, 0.24)" />
          <stop offset="65%" stopColor="rgba(140, 29, 36, 0.16)" />
          <stop offset="100%" stopColor="rgba(8, 10, 14, 0.72)" />
        </radialGradient>
      </defs>

      {/* Cameo Backdrop */}
      <path
        d="M12 108 V46 C12 22 28 8 50 8 C72 8 88 22 88 46 V108 Z"
        fill={`url(#${gradId})`}
      />

      {/* Fine Noir Crosshatch Rim */}
      <g clipPath={`url(#${clipId})`}>
        <line x1="10" y1="26" x2="90" y2="26" stroke={gold} strokeWidth="0.5" opacity="0.22" />
        <line x1="10" y1="42" x2="90" y2="42" stroke={gold} strokeWidth="0.5" opacity="0.16" />
        <line x1="10" y1="58" x2="90" y2="58" stroke={gold} strokeWidth="0.5" opacity="0.16" />
        {renderCharacterArt()}
      </g>

      {/* Brass Arched Playing-Card Cameo Frame */}
      <path
        d="M12 108 V46 C12 22 28 8 50 8 C72 8 88 22 88 46 V108 Z"
        fill="none"
        stroke={gold}
        strokeWidth="1.6"
        opacity="0.75"
      />
      <path
        d="M16 105 V47 C16 25 30 12 50 12 C70 12 84 25 84 47 V105 Z"
        fill="none"
        stroke={crimson}
        strokeWidth="0.9"
        opacity="0.65"
      />
    </svg>
  );
};
