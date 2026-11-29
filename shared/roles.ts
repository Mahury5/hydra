import type { LocalizedMessage, RoleDefinition, RoleId, GameSettings } from './types.ts';
import { createMsg } from './i18n.ts';

export const ROLE_ORDER: RoleId[] = [
  'vanilla',
  'doctor',
  'detective',
  'bodyguard',
  'vigilante',
  'escort',
  'mayor',
  'hunter',
  'mafia',
  'godfather',
  'consigliere',
  'framer',
  'jester',
  'serial_killer',
];

export const ROLES: Record<RoleId, RoleDefinition> = {
  vanilla: {
    id: 'vanilla',
    name: 'Vanilla',
    team: 'town',
    teamLabel: 'Town',
    actionTiming: 'Passive (No night action)',
    winCondition: 'Eliminate all Mafia and the Serial Killer.',
    oneLineAbility: 'No special ability—rely on sharp deduction and your vote.',
    detailedRules:
      'Plain civilian of the town. You have no night action, so pay close attention to voting patterns and alibis during Day discussion.',
    cardBg: '#191E26',
    cardText: '#EDE3D2',
    cardMuted: '#B8B0A2',
    cardGlow: 'rgba(200, 162, 82, 0.45)',
    hasNightAction: false,
  },
  doctor: {
    id: 'doctor',
    name: 'Doctor',
    team: 'town',
    teamLabel: 'Town',
    actionTiming: 'Every Night',
    winCondition: 'Eliminate all Mafia and the Serial Killer.',
    oneLineAbility: 'Save one player each night from lethal attacks.',
    detailedRules:
      'Choose one living player (including yourself) each night. If they are attacked by the Mafia, Vigilante, or Serial Killer, they survive.',
    cardBg: '#162226',
    cardText: '#EDE3D2',
    cardMuted: '#B5C5C4',
    cardGlow: 'rgba(94, 184, 168, 0.45)',
    hasNightAction: true,
  },
  detective: {
    id: 'detective',
    name: 'Detective',
    team: 'town',
    teamLabel: 'Town',
    actionTiming: 'Every Night',
    winCondition: 'Eliminate all Mafia and the Serial Killer.',
    oneLineAbility: 'Inspect one player each night to learn if they are Mafia.',
    detailedRules:
      'Investigate a player at night. Mafia roles register as Guilty—except the Godfather, who appears Innocent, and anyone framed by a Framer appears Guilty.',
    cardBg: '#171E2C',
    cardText: '#EDE3D2',
    cardMuted: '#B5BFCE',
    cardGlow: 'rgba(200, 162, 82, 0.5)',
    hasNightAction: true,
  },
  bodyguard: {
    id: 'bodyguard',
    name: 'Bodyguard',
    team: 'town',
    teamLabel: 'Town',
    actionTiming: 'Every Night',
    winCondition: 'Eliminate all Mafia and the Serial Killer.',
    oneLineAbility: 'Guard one player at night and take any lethal hit for them.',
    detailedRules:
      'Protect another player tonight. If your target is attacked, you intercept the strike and die in their place unless healed by a Doctor.',
    cardBg: '#1B2129',
    cardText: '#EDE3D2',
    cardMuted: '#B7BFC9',
    cardGlow: 'rgba(148, 163, 184, 0.45)',
    hasNightAction: true,
  },
  vigilante: {
    id: 'vigilante',
    name: 'Vigilante',
    team: 'town',
    teamLabel: 'Town',
    actionTiming: 'Night (Once per game)',
    winCondition: 'Eliminate all Mafia and the Serial Killer.',
    oneLineAbility: 'Take one secret night shot once per game.',
    detailedRules:
      'Armed with a single bullet for the entire match. You may choose to skip nights and fire only when you are sure of a target.',
    cardBg: '#161F24',
    cardText: '#EDE3D2',
    cardMuted: '#B3C0C4',
    cardGlow: 'rgba(200, 162, 82, 0.48)',
    hasNightAction: true,
  },
  escort: {
    id: 'escort',
    name: 'Escort',
    team: 'town',
    teamLabel: 'Town',
    actionTiming: 'Every Night',
    winCondition: 'Eliminate all Mafia and the Serial Killer.',
    oneLineAbility: 'Block one player from using their night ability tonight.',
    detailedRules:
      'Distract one target at night. Blocked players cannot complete their night action and receive no investigation or action result.',
    cardBg: '#1E1E28',
    cardText: '#EDE3D2',
    cardMuted: '#C0BAC4',
    cardGlow: 'rgba(200, 162, 82, 0.45)',
    hasNightAction: true,
  },
  mayor: {
    id: 'mayor',
    name: 'Mayor',
    team: 'town',
    teamLabel: 'Town',
    actionTiming: 'Day (One-time reveal)',
    winCondition: 'Eliminate all Mafia and the Serial Killer.',
    oneLineAbility: 'Reveal yourself publicly once; your Day votes count double.',
    detailedRules:
      'At any point during Day discussion or voting, reveal your Mayor badge to the room. Once revealed, every Day vote you cast counts as 2.',
    cardBg: '#1A202D',
    cardText: '#EDE3D2',
    cardMuted: '#C9C0AD',
    cardGlow: 'rgba(217, 155, 56, 0.55)',
    hasNightAction: false,
  },
  hunter: {
    id: 'hunter',
    name: 'Hunter',
    team: 'town',
    teamLabel: 'Town',
    actionTiming: 'On Elimination',
    winCondition: 'Eliminate all Mafia and the Serial Killer.',
    oneLineAbility: 'When eliminated, immediately take one player down with you.',
    detailedRules:
      'Whether voted out during the Day or killed at Night, your parting shot lets you eliminate one living player before play continues.',
    cardBg: '#18221E',
    cardText: '#EDE3D2',
    cardMuted: '#B7C4BC',
    cardGlow: 'rgba(134, 190, 154, 0.45)',
    hasNightAction: false,
  },
  mafia: {
    id: 'mafia',
    name: 'Mafia',
    team: 'mafia',
    teamLabel: 'Mafia',
    actionTiming: 'Every Night',
    winCondition: 'Equal or outnumber non-Mafia while Serial Killer is dead.',
    oneLineAbility: 'Coordinate with your team at night to eliminate a target.',
    detailedRules:
      'Knows all fellow Mafia members and shares the private Mafia night chat. Votes on the nightly Mafia kill.',
    cardBg: '#461016',
    cardText: '#F5EBE0',
    cardMuted: '#D9B6B2',
    cardGlow: 'rgba(168, 36, 44, 0.6)',
    hasNightAction: false,
  },
  godfather: {
    id: 'godfather',
    name: 'Godfather',
    team: 'mafia',
    teamLabel: 'Mafia',
    actionTiming: 'Every Night',
    winCondition: 'Equal or outnumber non-Mafia while Serial Killer is dead.',
    oneLineAbility: 'Appears innocent to the Detective and leads the Mafia.',
    detailedRules:
      'Leader of the syndicate. Detectives inspect you as Innocent. Depending on host settings, your kill vote can override your crew.',
    cardBg: '#360B10',
    cardText: '#F5EBE0',
    cardMuted: '#DEC4B2',
    cardGlow: 'rgba(200, 162, 82, 0.55)',
    hasNightAction: false,
  },
  consigliere: {
    id: 'consigliere',
    name: 'Consigliere',
    team: 'mafia',
    teamLabel: 'Mafia',
    actionTiming: 'Every Night',
    winCondition: 'Equal or outnumber non-Mafia while Serial Killer is dead.',
    oneLineAbility: 'Investigate one player each night to learn their exact role.',
    detailedRules:
      'Mafia strategist. Alongside participating in the Mafia kill vote, inspect one non-Mafia player each night to uncover their exact role.',
    cardBg: '#4D121D',
    cardText: '#F5EBE0',
    cardMuted: '#DFB9BE',
    cardGlow: 'rgba(168, 36, 44, 0.55)',
    hasNightAction: true,
  },
  framer: {
    id: 'framer',
    name: 'Framer',
    team: 'mafia',
    teamLabel: 'Mafia',
    actionTiming: 'Every Night',
    winCondition: 'Equal or outnumber non-Mafia while Serial Killer is dead.',
    oneLineAbility: 'Frame one player tonight so the Detective sees them as Guilty.',
    detailedRules:
      'Plant false evidence on a target each night. If the Detective inspects that player tonight, they receive a Guilty Mafia result.',
    cardBg: '#561814',
    cardText: '#F5EBE0',
    cardMuted: '#E0C0B0',
    cardGlow: 'rgba(180, 48, 36, 0.55)',
    hasNightAction: true,
  },
  jester: {
    id: 'jester',
    name: 'Jester',
    team: 'neutral',
    teamLabel: 'Neutral',
    actionTiming: 'Passive (Day Vote Goal)',
    winCondition: 'Get voted out during the Day (game continues for others).',
    oneLineAbility: 'Trick the town into voting you out to claim solo victory.',
    detailedRules:
      'You win if the room eliminates you during a Day vote. Once you secure your win, the remaining factions continue fighting.',
    cardBg: '#472B12',
    cardText: '#F6ECD9',
    cardMuted: '#D6BE96',
    cardGlow: 'rgba(217, 155, 56, 0.6)',
    hasNightAction: false,
  },
  serial_killer: {
    id: 'serial_killer',
    name: 'Serial Killer',
    team: 'neutral',
    teamLabel: 'Neutral',
    actionTiming: 'Every Night',
    winCondition: 'Be the last player standing.',
    oneLineAbility: 'Kill one player every night independently of all factions.',
    detailedRules:
      'Solo killer working against both Town and Mafia. You strike every night and only win when no one else remains.',
    cardBg: '#2A1019',
    cardText: '#F4E8EA',
    cardMuted: '#CEB2B8',
    cardGlow: 'rgba(168, 36, 44, 0.6)',
    hasNightAction: true,
  },
};

export function createEmptyRoleCounts(): Record<RoleId, number> {
  return {
    vanilla: 0,
    doctor: 0,
    detective: 0,
    bodyguard: 0,
    vigilante: 0,
    escort: 0,
    mayor: 0,
    hunter: 0,
    mafia: 0,
    godfather: 0,
    consigliere: 0,
    framer: 0,
    jester: 0,
    serial_killer: 0,
  };
}

export function buildPresetRoleCounts(
  preset: 'classic' | 'chaos' | 'minimal',
  playerCount: number
): Record<RoleId, number> {
  const count = Math.max(4, playerCount);
  const roles = createEmptyRoleCounts();

  if (preset === 'minimal') {
    const mafiaCount = Math.max(1, Math.floor((count - 1) / 3));
    roles.mafia = mafiaCount;
    if (count >= 5) roles.doctor = 1;
    if (count >= 6) roles.detective = 1;
    const assigned = Object.values(roles).reduce((a, b) => a + b, 0);
    roles.vanilla = Math.max(0, count - assigned);
    return roles;
  }

  if (preset === 'classic') {
    const totalMafia = count >= 10 ? 3 : count >= 7 ? 2 : 1;
    if (totalMafia >= 2) {
      roles.godfather = 1;
      roles.mafia = totalMafia - 1;
    } else {
      roles.mafia = 1;
    }
    roles.doctor = 1;
    roles.detective = 1;
    if (count >= 7) roles.bodyguard = 1;
    if (count >= 8) roles.jester = 1;
    if (count >= 9) roles.mayor = 1;
    if (count >= 11) roles.hunter = 1;
    const assigned = Object.values(roles).reduce((a, b) => a + b, 0);
    roles.vanilla = Math.max(0, count - assigned);
    return roles;
  }

  // Chaos preset
  const maxMafia = Math.max(1, Math.floor((count - 1) / 2) - (count >= 7 ? 1 : 0));
  if (maxMafia >= 3) {
    roles.godfather = 1;
    roles.consigliere = 1;
    roles.framer = 1;
    if (maxMafia > 3) roles.mafia = maxMafia - 3;
  } else if (maxMafia === 2) {
    roles.godfather = 1;
    roles.framer = 1;
  } else {
    roles.godfather = 1;
  }

  if (count >= 6) roles.serial_killer = 1;
  if (count >= 5) roles.jester = 1;

  const chaosTownPool: RoleId[] = [
    'detective',
    'doctor',
    'vigilante',
    'escort',
    'hunter',
    'bodyguard',
    'mayor',
  ];
  let idx = 0;
  let assigned = Object.values(roles).reduce((a, b) => a + b, 0);
  while (assigned < count && idx < chaosTownPool.length) {
    roles[chaosTownPool[idx]] = 1;
    assigned++;
    idx++;
  }
  if (assigned < count) {
    roles.vanilla = count - assigned;
  }
  return roles;
}

export function randomizeRoleCounts(playerCount: number): Record<RoleId, number> {
  const count = Math.max(4, playerCount);
  const roles = createEmptyRoleCounts();

  const maxMafia = Math.max(1, Math.floor((count - 1) / 2));
  const targetMafia = Math.max(1, Math.min(maxMafia, Math.round(count * 0.27)));

  const mafiaOptions: RoleId[] = ['godfather', 'consigliere', 'framer', 'mafia'];
  let mafiaAssigned = 0;
  if (targetMafia >= 2 && Math.random() > 0.3) {
    roles.godfather = 1;
    mafiaAssigned++;
  }
  while (mafiaAssigned < targetMafia) {
    const pick = mafiaOptions[Math.floor(Math.random() * mafiaOptions.length)];
    if (pick === 'godfather' && roles.godfather >= 1) {
      roles.mafia++;
    } else if (pick === 'consigliere' && roles.consigliere >= 1) {
      roles.mafia++;
    } else if (pick === 'framer' && roles.framer >= 1) {
      roles.mafia++;
    } else {
      roles[pick]++;
    }
    mafiaAssigned++;
  }

  let remaining = count - mafiaAssigned;

  if (remaining >= 4 && Math.random() > 0.45) {
    roles.jester = 1;
    remaining--;
  }
  if (remaining >= 5 && Math.random() > 0.55) {
    roles.serial_killer = 1;
    remaining--;
  }

  const townSpecials: RoleId[] = [
    'doctor',
    'detective',
    'bodyguard',
    'vigilante',
    'escort',
    'mayor',
    'hunter',
  ].sort(() => Math.random() - 0.5) as RoleId[];

  const specialTarget = Math.min(remaining, Math.max(2, Math.floor(remaining * 0.65)));
  for (let i = 0; i < specialTarget && i < townSpecials.length; i++) {
    roles[townSpecials[i]] = 1;
    remaining--;
  }

  roles.vanilla = Math.max(0, remaining);
  return roles;
}

export function validateRoleSetupLocalized(
  activePlayerCount: number,
  roleCounts: Record<RoleId, number>
): LocalizedMessage[] {
  const errors: LocalizedMessage[] = [];
  const totalRoles = ROLE_ORDER.reduce((sum, id) => sum + (roleCounts[id] || 0), 0);
  const mafiaCount =
    (roleCounts.mafia || 0) +
    (roleCounts.godfather || 0) +
    (roleCounts.consigliere || 0) +
    (roleCounts.framer || 0);
  const townCount =
    (roleCounts.vanilla || 0) +
    (roleCounts.doctor || 0) +
    (roleCounts.detective || 0) +
    (roleCounts.bodyguard || 0) +
    (roleCounts.vigilante || 0) +
    (roleCounts.escort || 0) +
    (roleCounts.mayor || 0) +
    (roleCounts.hunter || 0);
  const skCount = roleCounts.serial_killer || 0;

  if (activePlayerCount < 4) {
    errors.push(
      createMsg(
        'err_min_players',
        `Need at least 4 active players to start (${activePlayerCount}/4).`,
        { count: activePlayerCount }
      )
    );
  }

  if (totalRoles !== activePlayerCount) {
    const diff = activePlayerCount - totalRoles;
    if (diff > 0) {
      errors.push(
        createMsg(
          'err_assign_more',
          `Assign ${diff} more role${diff === 1 ? '' : 's'} to match ${activePlayerCount} players.`,
          { diff, count: activePlayerCount }
        )
      );
    } else {
      errors.push(
        createMsg(
          'err_remove_roles',
          `Remove ${Math.abs(diff)} role${Math.abs(diff) === 1 ? '' : 's'} to match ${activePlayerCount} players.`,
          { diff: Math.abs(diff), count: activePlayerCount }
        )
      );
    }
  }

  if (mafiaCount === 0 && skCount === 0) {
    errors.push(
      createMsg('err_need_threat', 'Include at least 1 Mafia or Serial Killer role.')
    );
  }

  if (activePlayerCount >= 4 && mafiaCount >= activePlayerCount / 2) {
    errors.push(
      createMsg(
        'err_mafia_half',
        'Mafia count must stay strictly below half of active players.'
      )
    );
  }

  if (townCount === 0) {
    errors.push(createMsg('err_need_town', 'Include at least 1 Town role.'));
  }

  return errors;
}

export function validateRoleSetup(
  activePlayerCount: number,
  roleCounts: Record<RoleId, number>
): string[] {
  return validateRoleSetupLocalized(activePlayerCount, roleCounts).map((m) => m.text);
}

export function createDefaultSettings(): GameSettings {
  return {
    hostPlays: true,
    roleCounts: buildPresetRoleCounts('classic', 6),
    roleRevealSec: 25,
    nightSec: 45,
    discussionSec: 90,
    votingSec: 45,
    mafiaKillRule: 'SHARED_VOTE',
    tieRule: 'REVOTE_THEN_NONE',
    revealOnDeath: true,
    lastWordsEnabled: true,
    openBallots: true,
    inPersonMode: false,
  };
}
