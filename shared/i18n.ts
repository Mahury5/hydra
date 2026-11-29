import type { Language, LocalizedMessage, Phase, RoleId, Team } from './types.ts';

export interface PokerDeckMeta {
  rank: string;
  suit: 'spade' | 'heart' | 'diamond';
  suitSymbol: '♠' | '♥' | '♦';
}

export const ROLE_POKER_META: Record<RoleId, PokerDeckMeta> = {
  vanilla: { rank: '7', suit: 'spade', suitSymbol: '♠' },
  escort: { rank: '9', suit: 'spade', suitSymbol: '♠' },
  hunter: { rank: '8', suit: 'spade', suitSymbol: '♠' },
  vigilante: { rank: '10', suit: 'spade', suitSymbol: '♠' },
  bodyguard: { rank: 'J', suit: 'spade', suitSymbol: '♠' },
  detective: { rank: 'Q', suit: 'spade', suitSymbol: '♠' },
  mayor: { rank: 'K', suit: 'spade', suitSymbol: '♠' },
  doctor: { rank: 'A', suit: 'spade', suitSymbol: '♠' },
  mafia: { rank: '10', suit: 'heart', suitSymbol: '♥' },
  framer: { rank: 'J', suit: 'heart', suitSymbol: '♥' },
  consigliere: { rank: 'Q', suit: 'heart', suitSymbol: '♥' },
  godfather: { rank: 'K', suit: 'heart', suitSymbol: '♥' },
  jester: { rank: '★', suit: 'diamond', suitSymbol: '♦' },
  serial_killer: { rank: 'A', suit: 'diamond', suitSymbol: '♦' },
};

export interface RoleCopy {
  name: string;
  teamLabel: string;
  actionTiming: string;
  winCondition: string;
  oneLineAbility: string;
  detailedRules: string;
}

export const ROLES_I18N: Record<Language, Record<RoleId, RoleCopy>> = {
  en: {
    vanilla: {
      name: 'Vanilla',
      teamLabel: 'Town',
      actionTiming: 'Passive (No night action)',
      winCondition: 'Eliminate all Mafia and the Serial Killer.',
      oneLineAbility: 'No special ability—rely on sharp deduction and your vote.',
      detailedRules:
        'Plain civilian of the town. You have no night action, so pay close attention to voting patterns and alibis during Day discussion.',
    },
    doctor: {
      name: 'Doctor',
      teamLabel: 'Town',
      actionTiming: 'Every Night',
      winCondition: 'Eliminate all Mafia and the Serial Killer.',
      oneLineAbility: 'Save one player each night from lethal attacks.',
      detailedRules:
        'Choose one living player (including yourself) each night. If they are attacked by the Mafia, Vigilante, or Serial Killer, they survive.',
    },
    detective: {
      name: 'Detective',
      teamLabel: 'Town',
      actionTiming: 'Every Night',
      winCondition: 'Eliminate all Mafia and the Serial Killer.',
      oneLineAbility: 'Inspect one player each night to learn if they are Mafia.',
      detailedRules:
        'Investigate a player at night. Mafia roles register as Guilty—except the Godfather, who appears Innocent, and anyone framed by a Framer appears Guilty.',
    },
    bodyguard: {
      name: 'Bodyguard',
      teamLabel: 'Town',
      actionTiming: 'Every Night',
      winCondition: 'Eliminate all Mafia and the Serial Killer.',
      oneLineAbility: 'Guard one player at night and take any lethal hit for them.',
      detailedRules:
        'Protect another player tonight. If your target is attacked, you intercept the strike and die in their place unless healed by a Doctor.',
    },
    vigilante: {
      name: 'Vigilante',
      teamLabel: 'Town',
      actionTiming: 'Night (Once per game)',
      winCondition: 'Eliminate all Mafia and the Serial Killer.',
      oneLineAbility: 'Take one secret night shot once per game.',
      detailedRules:
        'Armed with a single bullet for the entire match. You may choose to skip nights and fire only when you are sure of a target.',
    },
    escort: {
      name: 'Escort',
      teamLabel: 'Town',
      actionTiming: 'Every Night',
      winCondition: 'Eliminate all Mafia and the Serial Killer.',
      oneLineAbility: 'Block one player from using their night ability tonight.',
      detailedRules:
        'Distract one target at night. Blocked players cannot complete their night action and receive no investigation or action result.',
    },
    mayor: {
      name: 'Mayor',
      teamLabel: 'Town',
      actionTiming: 'Day (One-time reveal)',
      winCondition: 'Eliminate all Mafia and the Serial Killer.',
      oneLineAbility: 'Reveal yourself publicly once; your Day votes count double.',
      detailedRules:
        'At any point during Day discussion or voting, reveal your Mayor badge to the room. Once revealed, every Day vote you cast counts as 2.',
    },
    hunter: {
      name: 'Hunter',
      teamLabel: 'Town',
      actionTiming: 'On Elimination',
      winCondition: 'Eliminate all Mafia and the Serial Killer.',
      oneLineAbility: 'When eliminated, immediately take one player down with you.',
      detailedRules:
        'Whether voted out during the Day or killed at Night, your parting shot lets you eliminate one living player before play continues.',
    },
    mafia: {
      name: 'Mafia',
      teamLabel: 'Mafia',
      actionTiming: 'Every Night',
      winCondition: 'Equal or outnumber non-Mafia while Serial Killer is dead.',
      oneLineAbility: 'Coordinate with your team at night to eliminate a target.',
      detailedRules:
        'Knows all fellow Mafia members and shares the private Mafia night chat. Votes on the nightly Mafia kill.',
    },
    godfather: {
      name: 'Godfather',
      teamLabel: 'Mafia',
      actionTiming: 'Every Night',
      winCondition: 'Equal or outnumber non-Mafia while Serial Killer is dead.',
      oneLineAbility: 'Appears innocent to the Detective and leads the Mafia.',
      detailedRules:
        'Leader of the syndicate. Detectives inspect you as Innocent. Depending on host settings, your kill vote can override your crew.',
    },
    consigliere: {
      name: 'Consigliere',
      teamLabel: 'Mafia',
      actionTiming: 'Every Night',
      winCondition: 'Equal or outnumber non-Mafia while Serial Killer is dead.',
      oneLineAbility: 'Investigate one player each night to learn their exact role.',
      detailedRules:
        'Mafia strategist. Alongside participating in the Mafia kill vote, inspect one non-Mafia player each night to uncover their exact role.',
    },
    framer: {
      name: 'Framer',
      teamLabel: 'Mafia',
      actionTiming: 'Every Night',
      winCondition: 'Equal or outnumber non-Mafia while Serial Killer is dead.',
      oneLineAbility: 'Frame one player tonight so the Detective sees them as Guilty.',
      detailedRules:
        'Plant false evidence on a target each night. If the Detective inspects that player tonight, they receive a Guilty Mafia result.',
    },
    jester: {
      name: 'Jester',
      teamLabel: 'Neutral',
      actionTiming: 'Passive (Day Vote Goal)',
      winCondition: 'Get voted out during the Day (game continues for others).',
      oneLineAbility: 'Trick the town into voting you out to claim solo victory.',
      detailedRules:
        'You win if the room eliminates you during a Day vote. Once you secure your win, the remaining factions continue fighting.',
    },
    serial_killer: {
      name: 'Serial Killer',
      teamLabel: 'Neutral',
      actionTiming: 'Every Night',
      winCondition: 'Be the last player standing.',
      oneLineAbility: 'Kill one player every night independently of all factions.',
      detailedRules:
        'Solo killer working against both Town and Mafia. You strike every night and only win when no one else remains.',
    },
  },
  ar: {
    vanilla: {
      name: 'مواطن عادي',
      teamLabel: 'المدينة',
      actionTiming: 'دور سلبي (دون قدرة ليلية)',
      winCondition: 'إقصاء جميع أعضاء المافيا والقاتل المتسلسل.',
      oneLineAbility: 'لا تملك قدرة خاصة — اعتمد على الاستنتاج الحاد وصوتك.',
      detailedRules:
        'أحد سكان المدينة الأبرياء. ليس لديك قدرة ليلية، لذا راقب أنماط التصويت والحجج بدقة أثناء نقاش النهار.',
    },
    doctor: {
      name: 'الطبيب',
      teamLabel: 'المدينة',
      actionTiming: 'كل ليلة',
      winCondition: 'إقصاء جميع أعضاء المافيا والقاتل المتسلسل.',
      oneLineAbility: 'أنقذ لاعباً واحداً كل ليلة من الهجمات القاتلة.',
      detailedRules:
        'اختر لاعباً حياً واحداً كل ليلة (بمن فيهم نفسك). إذا تعرض لهجوم من المافيا أو المنتقم أو القاتل المتسلسل، سينجو.',
    },
    detective: {
      name: 'المحقق',
      teamLabel: 'المدينة',
      actionTiming: 'كل ليلة',
      winCondition: 'إقصاء جميع أعضاء المافيا والقاتل المتسلسل.',
      oneLineAbility: 'افحص لاعباً واحداً كل ليلة لتعرف إن كان من المافيا.',
      detailedRules:
        'تحقق من لاعب ليلاً. يظهر أعضاء المافيا كمذنبين — باستثناء العرّاب الذي يظهر بريئاً، وأي شخص يزوّره المزوّر يظهر مذنباً.',
    },
    bodyguard: {
      name: 'الحارس الشخصي',
      teamLabel: 'المدينة',
      actionTiming: 'كل ليلة',
      winCondition: 'إقصاء جميع أعضاء المافيا والقاتل المتسلسل.',
      oneLineAbility: 'احرس لاعباً ليلاً وتلقَّ أي ضربة قاتلة نيابةً عنه.',
      detailedRules:
        'احمِ لاعباً آخر هذه الليلة. إذا استُهدف، تعترض الهجوم وتموت بدلاً منه ما لم يعالجك الطبيب.',
    },
    vigilante: {
      name: 'المنتقم',
      teamLabel: 'المدينة',
      actionTiming: 'ليلاً (مرة واحدة في المباراة)',
      winCondition: 'إقصاء جميع أعضاء المافيا والقاتل المتسلسل.',
      oneLineAbility: 'أطلق رصاصة ليلية سرية مرة واحدة طوال المباراة.',
      detailedRules:
        'تمتلك رصاصة واحدة فقط طوال الجولة. يمكنك تخطي الليالي وإطلاق النار فقط حين تتأكد من هدفك.',
    },
    escort: {
      name: 'المُشتِّت',
      teamLabel: 'المدينة',
      actionTiming: 'كل ليلة',
      winCondition: 'إقصاء جميع أعضاء المافيا والقاتل المتسلسل.',
      oneLineAbility: 'امنع لاعباً واحداً من استخدام قدرته الليلية.',
      detailedRules:
        'شغّل هدفاً واحداً في الليل. لا يستطيع اللاعب المعطَّل إتمام قدرته الليلية ولا يحصل على أي نتيجة تحقيق.',
    },
    mayor: {
      name: 'العمدة',
      teamLabel: 'المدينة',
      actionTiming: 'نهاراً (كشف لمرة واحدة)',
      winCondition: 'إقصاء جميع أعضاء المافيا والقاتل المتسلسل.',
      oneLineAbility: 'اكشف هويتك علناً مرة واحدة ليُحسب صوتك النهاري بصوتين.',
      detailedRules:
        'في أي لحظة خلال نقاش النهار أو التصويت، اكشف شارة العمدة للطاولة. بعد الكشف يُحتسب صوتك النهاري بوزن مضاعف (2×).',
    },
    hunter: {
      name: 'الصياد',
      teamLabel: 'المدينة',
      actionTiming: 'عند الإقصاء',
      winCondition: 'إقصاء جميع أعضاء المافيا والقاتل المتسلسل.',
      oneLineAbility: 'عند إقصائك، أسقط لاعباً واحداً معك فوراً.',
      detailedRules:
        'سواء أُقصيت بتصويت النهار أم قُتلت ليلاً، تتيح لك رصاصتك الأخيرة إقصاء لاعب حي واحد قبل استمرار اللعب.',
    },
    mafia: {
      name: 'عضو مافيا',
      teamLabel: 'المافيا',
      actionTiming: 'كل ليلة',
      winCondition: 'مساواة أو تجاوز عدد غير المافيا مع موت القاتل المتسلسل.',
      oneLineAbility: 'نسّق مع فريقك ليلاً لاغتيال هدف.',
      detailedRules:
        'يعرف جميع أعضاء المافيا ويشارك في دردشة المافيا السرية ليلاً، ويصوّت على ضحية الاغتيال الليلية.',
    },
    godfather: {
      name: 'العرّاب',
      teamLabel: 'المافيا',
      actionTiming: 'كل ليلة',
      winCondition: 'مساواة أو تجاوز عدد غير المافيا مع موت القاتل المتسلسل.',
      oneLineAbility: 'يظهر بريئاً أمام المحقق ويقود عصابة المافيا.',
      detailedRules:
        'زعيم العصابة. يراك المحقق بريئاً عند الفحص. وحسب إعدادات المضيف، يمكن لصوتك حسم ضحية المافيا.',
    },
    consigliere: {
      name: 'المستشار',
      teamLabel: 'المافيا',
      actionTiming: 'كل ليلة',
      winCondition: 'مساواة أو تجاوز عدد غير المافيا مع موت القاتل المتسلسل.',
      oneLineAbility: 'تحقّق من لاعب واحد كل ليلة لمعرفة دوره الحقيقي.',
      detailedRules:
        'مخطط المافيا. إلى جانب التصويت على الاغتيال، تفحص لاعباً غير مافيا كل ليلة لكشف دوره بدقة.',
    },
    framer: {
      name: 'المزوّر',
      teamLabel: 'المافيا',
      actionTiming: 'كل ليلة',
      winCondition: 'مساواة أو تجاوز عدد غير المافيا مع موت القاتل المتسلسل.',
      oneLineAbility: 'لفّق تهمة للاعب ليلاً ليظهر مذنباً أمام المحقق.',
      detailedRules:
        'ازرع أدلة مزيفة على هدف كل ليلة. إذا فحصه المحقق في نفس الليلة سيحصل على نتيجة مذنب (مافيا).',
    },
    jester: {
      name: 'المهرّج',
      teamLabel: 'محايد',
      actionTiming: 'هدف سلبي (تصويت النهار)',
      winCondition: 'اجعل المدينة تصوّت لإقصائك نهاراً (وتستمر اللعبة للبقية).',
      oneLineAbility: 'اخدع الطاولة للتصويت ضدك لتحقق فوزاً فردياً.',
      detailedRules:
        'تفوز فوراً إذا أقصتك الغرفة في تصويت النهار. وبعد تحقيق فوزك، يستمر الصراع بين بقية الفرق.',
    },
    serial_killer: {
      name: 'القاتل المتسلسل',
      teamLabel: 'محايد',
      actionTiming: 'كل ليلة',
      winCondition: 'كن آخر لاعب على قيد الحياة.',
      oneLineAbility: 'اقتل لاعباً واحداً كل ليلة بشكل مستقل عن الجميع.',
      detailedRules:
        'قاتل منفرد يعمل ضد المدينة والمافيا معاً. تهاجم كل ليلة ولا تفوز إلا حين لا يبقى سواك.',
    },
  },
};

export function createMsg(
  key: string,
  text: string,
  params?: Record<string, string | number>
): LocalizedMessage {
  return params ? { key, params, text } : { key, text };
}

function getAttackerLabel(lang: Language, attackerKey: string): string {
  if (lang === 'en') {
    if (attackerKey === 'mafia') return 'Mafia';
    if (attackerKey === 'vigilante') return 'Vigilante';
    if (attackerKey === 'serial_killer') return 'Serial Killer';
    return attackerKey;
  }
  if (attackerKey === 'mafia') return 'المافيا';
  if (attackerKey === 'vigilante') return 'المنتقم';
  if (attackerKey === 'serial_killer') return 'القاتل المتسلسل';
  return attackerKey;
}

export function resolveServerMessage(
  lang: Language,
  msg: LocalizedMessage | null | undefined,
  fallback = ''
): string {
  if (!msg) return fallback;
  if (lang === 'en') return msg.text || fallback;

  const p = msg.params || {};
  const roleName = (id: unknown) => {
    const rid = String(id || '') as RoleId;
    return ROLES_I18N.ar[rid]?.name || String(id || '');
  };
  const name = String(p.name || '');
  const target = String(p.target || '');
  const actor = String(p.actor || '');

  switch (msg.key) {
    case 'room_not_found':
      return `الغرفة "${p.code}" غير موجودة.`;
    case 'match_already_started':
      return 'بدأت هذه المباراة بالفعل. أعد الاتصال من نافذتك الأصلية للعودة.';
    case 'kicked_by_host':
      return 'تم إخراجك من الطاولة بواسطة المضيف.';
    case 'player_removed_by_host':
      return `تمت إزالة ${name} من المباراة بواسطة المضيف.`;
    case 'timeline_player_kicked':
      return `أخرج المضيف اللاعب ${name}.`;
    case 'roles_dealt_announce':
      return 'تم توزيع الأدوار سراً. اضغط على بطاقتك للكشف عنها ثم أخفها مجدداً.';
    case 'timeline_match_started':
      return 'بدأت المباراة وتم توزيع الأدوار السرية.';
    case 'mayor_revealed_announce':
      return `كشف ${name} عن هويته بصفته العمدة! أصبح صوته يُحسب بصوتين.`;
    case 'timeline_mayor_revealed':
      return `أعلن ${name} عن نفسه علناً بصفته العمدة.`;
    case 'night_falls_announce':
      return `يحل الليل رقم ${p.round} على المدينة. على أصحاب الأدوار الخاصة اختيار أهدافهم.`;
    case 'blocked_by_escort_result':
      return 'تم تعطيلك بواسطة المُشتِّت الليلة الماضية — فشلت قدرتك.';
    case 'fx_blocked_by_escort':
      return 'تم التعطيل بواسطة المُشتِّت';
    case 'timeline_escort_blocked':
      return `عطّل المُشتِّت اللاعب ${target}.`;
    case 'timeline_framer_framed':
      return `لفّق ${actor} (المزوّر) تهمة ضد ${target}.`;
    case 'timeline_doctor_treated':
      return `عالج ${actor} (الطبيب) اللاعب ${target}.`;
    case 'timeline_bodyguard_guarded':
      return `حرس ${actor} (الحارس الشخصي) اللاعب ${target}.`;
    case 'fx_bodyguard_intercepted':
      return `اعترض الحارس الشخصي هجوماً على ${target}`;
    case 'saved_night_strike_announce':
      return 'تم إنقاذ أحد اللاعبين من ضربة قاتلة في جوف الليل.';
    case 'timeline_bodyguard_saved':
      return `اعترض ${actor} (الحارس الشخصي) هجوم ${getAttackerLabel('ar', String(p.attackerKey))} على ${target} ونجا بعلاج الطبيب.`;
    case 'timeline_bodyguard_died':
      return `قُتل ${actor} (الحارس الشخصي) أثناء تصدّيه لهجوم ${getAttackerLabel('ar', String(p.attackerKey))} على ${target}.`;
    case 'fx_doctor_saved':
      return 'أنقذ الطبيب أحد اللاعبين الليلة';
    case 'doctor_saved_announce':
      return 'تدخّل الطبيب في اللحظة الأخيرة — نجا أحدهم من هجوم الليلة.';
    case 'timeline_doctor_saved':
      return `أنقذ الطبيب اللاعب ${target} من هجوم ${getAttackerLabel('ar', String(p.attackerKey))}.`;
    case 'timeline_killed_by':
      return `قُتل ${target} (${roleName(p.targetRoleId)}) على يد ${getAttackerLabel('ar', String(p.attackerKey))}.`;
    case 'detective_guilty_result':
      return `نتيجة فحص ${target}: مذنب (مافيا).`;
    case 'detective_innocent_result':
      return `نتيجة فحص ${target}: بريء (ليس من المافيا).`;
    case 'timeline_detective_check':
      return `فحص ${actor} (المحقق) اللاعب ${target} ← ${p.guilty ? 'مذنب' : 'بريء'}.`;
    case 'consigliere_result':
      return `دور ${target} الحقيقي هو: ${roleName(p.roleId)}.`;
    case 'timeline_consigliere_check':
      return `كشف ${actor} (المستشار) أن ${target} هو ${roleName(p.roleId)}.`;
    case 'dawn_died_reveal':
      return `لم ينجُ ${name} من الليل. كان دوره: ${roleName(p.roleId)}.`;
    case 'dawn_died_no_reveal':
      return `لم ينجُ ${name} من الليل.`;
    case 'fx_eliminated':
      return `تم إقصاء ${name}`;
    case 'dawn_peaceful':
      return 'بزغ الفجر بسلام — نجا الجميع هذه الليلة.';
    case 'day_discussion_announce':
      return `بدأ نقاش النهار ${p.round}. تبادلوا الأدلة وناقشوا المشتبه بهم.`;
    case 'day_voting_announce':
      return 'التصويت مفتوح الآن. ضع فيشتك لإقصاء مشتبه به أو تخطَّ التصويت.';
    case 'no_votes_announce':
      return 'لم تُوضع أي أصوات ضد أي مشتبه به. لم يُقصَ أحد اليوم.';
    case 'fx_no_elimination':
      return 'لا إقصاء اليوم';
    case 'timeline_no_elimination':
      return 'انتهى تصويت النهار دون إقصاء.';
    case 'tie_revote_announce':
      return `تعادل في الأصوات بين (${p.names})! تبدأ جولة إعادة تصويت حاسمة الآن.`;
    case 'fx_tie_revote':
      return 'تعادل — إعادة تصويت حاسمة';
    case 'tie_no_elim_announce':
      return 'انتهى التصويت بالتعادل. لم يُقصَ أحد اليوم.';
    case 'fx_tie_no_elim':
      return 'تعادل — لا إقصاء';
    case 'timeline_tie_no_elim':
      return 'تعادل تصويت النهار دون إقصاء.';
    case 'day_voted_out_reveal':
      return `تم إقصاء ${name} بتصويت المدينة. كان دوره: ${roleName(p.roleId)}.`;
    case 'day_voted_out_no_reveal':
      return `تم إقصاء ${name} بتصويت المدينة.`;
    case 'day_voted_out_tie_reveal':
      return `حسم القدر التعادل: تم إقصاء ${name} بتصويت المدينة. كان دوره: ${roleName(p.roleId)}.`;
    case 'day_voted_out_tie_no_reveal':
      return `حسم القدر التعادل: تم إقصاء ${name} بتصويت المدينة.`;
    case 'fx_verdict_eliminated':
      return `الحكم: إقصاء ${name}`;
    case 'fx_eliminated_short':
      return `أُقصي ${name}`;
    case 'timeline_voted_out':
      return `تم إقصاء ${name} (${roleName(p.roleId)}) في تصويت النهار ${p.round}.`;
    case 'jester_win_announce':
      return `كان ${name} هو المهرّج وحقق فوزاً فردياً! تستمر المباراة لبقية اللاعبين.`;
    case 'timeline_jester_win':
      return `فاز ${name} (المهرّج) منفرداً بعد إقصائه بالتصويت!`;
    case 'hunter_pending_announce':
      return `كان ${name} هو الصياد! إنه يوجّه طلقته الأخيرة قبل السقوط...`;
    case 'hunter_held_fire_announce':
      return `أمسك ${name} عن إطلاق النار قبل سقوطه.`;
    case 'hunter_shot_reveal':
      return `أخذ ${actor} (الصياد) اللاعب ${target} معه بطلقته الأخيرة! كان دوره: ${roleName(p.roleId)}.`;
    case 'hunter_shot_no_reveal':
      return `أخذ ${actor} (الصياد) اللاعب ${target} معه بطلقته الأخيرة!`;
    case 'fx_hunter_shot':
      return `أطلق الصياد النار على ${target}`;
    case 'fx_eliminated_by_hunter':
      return `أقصى الصياد اللاعب ${target}`;
    case 'timeline_hunter_shot':
      return `أقصى ${actor} (الصياد) اللاعب ${target} (${roleName(p.roleId)}) عند خروجه.`;
    case 'win_sk_headline':
      return 'فوز القاتل المتسلسل';
    case 'win_sk_sub':
      return `تغلّب ${name} على جميع الفصائل وبقي الناجي الأخير.`;
    case 'timeline_sk_win':
      return `فاز ${name} (القاتل المتسلسل) بصفته الناجي الأخير.`;
    case 'win_jester_crown':
      return 'المهرّج يظفر بالتاج';
    case 'win_no_survivors':
      return 'لم يبقَ أي ناجين';
    case 'win_all_fell_sub':
      return 'سقط جميع المتنافسين في المواجهة الأخيرة.';
    case 'timeline_zero_survivors':
      return 'انتهت المباراة دون أي ناجين.';
    case 'win_town_headline':
      return 'انتصار المدينة';
    case 'win_town_sub':
      return 'تم القضاء على جميع أفراد المافيا والقتلة.';
    case 'timeline_town_win':
      return 'طهّرت المدينة الصفوف من التهديدات وفازت بالمباراة.';
    case 'win_mafia_headline':
      return 'انتصار المافيا';
    case 'win_mafia_sub':
      return 'سيطرت العصابة على الطاولة ولم يعد بالإمكان التصويت ضدها.';
    case 'timeline_mafia_win':
      return 'حققت المافيا الأغلبية وسيطرت على المدينة.';
    case 'err_min_players':
      return `يلزم 4 لاعبين على الأقل لبدء اللعب (${p.count}/4).`;
    case 'err_assign_more':
      return `وزّع ${p.diff} بطاقة إضافية لتطابق ${p.count} لاعبين.`;
    case 'err_remove_roles':
      return `أزل ${p.diff} بطاقة لتطابق ${p.count} لاعبين.`;
    case 'err_need_threat':
      return 'أدرج بطاقة مافيا أو قاتل متسلسل واحدة على الأقل.';
    case 'err_mafia_half':
      return 'يجب أن يبقى عدد المافيا أقل من نصف اللاعبين النشطين.';
    case 'err_need_town':
      return 'أدرج بطاقة مدينة واحدة على الأقل.';
    default:
      return msg.text || fallback;
  }
}

export function getTeamDisplay(lang: Language, team: Team): string {
  if (lang === 'en') {
    if (team === 'town') return 'Town';
    if (team === 'mafia') return 'Mafia';
    return 'Neutral';
  }
  if (team === 'town') return 'المدينة';
  if (team === 'mafia') return 'المافيا';
  return 'محايد';
}

export function getPhaseTitle(lang: Language, phase: Phase, round: number): string {
  if (lang === 'en') {
    switch (phase) {
      case 'ROLE_REVEAL':
        return 'Deal & Reveal';
      case 'NIGHT':
        return `Night ${round}`;
      case 'DAWN_REPORT':
        return `Dawn · Day ${round}`;
      case 'DAY_DISCUSSION':
        return `Day ${round} Council`;
      case 'DAY_VOTING':
        return `Day ${round} Trial`;
      case 'REVOTE':
        return 'Sudden-Death Revote';
      case 'LAST_WORDS':
        return 'Last Words';
      case 'HUNTER_REVENGE':
        return "Hunter's Parting Shot";
      default:
        return 'Match';
    }
  }
  switch (phase) {
    case 'ROLE_REVEAL':
      return 'توزيع وكشف البطاقات';
    case 'NIGHT':
      return `الليل ${round}`;
    case 'DAWN_REPORT':
      return `الفجر · اليوم ${round}`;
    case 'DAY_DISCUSSION':
      return `مجلس النهار ${round}`;
    case 'DAY_VOTING':
      return `محاكمة النهار ${round}`;
    case 'REVOTE':
      return 'إعادة التصويت الحاسمة';
    case 'LAST_WORDS':
      return 'الكلمات الأخيرة';
    case 'HUNTER_REVENGE':
      return 'طلقة الصياد الأخيرة';
    default:
      return 'المباراة';
  }
}

export const UI_TEXT = {
  en: {
    brand: 'Mafia 3ZZ0',
    motionFull: 'Motion: Full',
    motionReduced: 'Motion: Reduced',
    motionShort: 'Motion',
    reducedShort: 'Reduced',
    cardGallery: 'Card Gallery',
    kickerHome: 'Underground Syndicate Poker · 14 Roles',
    heroTitle: 'Trust no alibi. Play your hand until dawn.',
    heroBody:
      'Open a private syndicate poker table from any phone or desktop. Secret illustrated cards are dealt by the server, Night shifts seamlessly into candlelit Day, and every whisper stays sealed.',
    aliasLabel: 'Your Alias',
    aliasPlaceholder: 'Enter your name',
    openNewTable: 'Open New Table',
    codePlaceholder: 'Code',
    joinTable: 'Join',
    enterCodeError: 'Enter a room code to join.',
    inspectCardsLink: 'Inspect All 14 Poker Role Cards & Animations',
    playersMeta: '4–20+ Players',
    serverMeta: 'Server-Narrated WebSockets',
    tapCardFlipHint: 'Tap any card to test the 3D privacy flip',
    // Card Gallery
    back: 'Back',
    galleryTitle: 'Syndicate Card Deck',
    tapToggleCard: 'Tap the card directly to toggle face-down / revealed',
    cardState: 'Card State',
    hiddenBack: 'Hidden Back',
    replayReveal: 'Replay 3D Reveal',
    testDeath: 'Test Death Sequence',
    reset: 'Reset',
    abilityAnimations: 'Ability Micro-Animations',
    shieldAnim: 'Doctor / Bodyguard Shield',
    lensAnim: 'Detective Lens',
    arrowAnim: 'Hunter Shot',
    stopAnim: 'Escort Block',
    gavelAnim: 'Vote Gavel',
    all14Cards: 'All 14 Poker Role Cards',
    selectCardHint: 'Select any deck card above to preview its reveal and animations.',
    all: 'All',
    winConditionLabel: 'Win Condition',
    // Lobby
    tableLabel: 'Table',
    roleGuide: 'Role Guide',
    leave: 'Leave',
    secretTableCode: 'Secret Table Code',
    inviteCopied: 'Invite Copied',
    copyTableLink: 'Copy Table Link',
    seatedPlayers: 'Seated Players',
    hostPlaying: 'Host: Playing',
    hostModerator: 'Host: Moderator Only',
    bossLabel: 'Boss',
    modShort: '(Mod)',
    youTag: '(You)',
    parlorChat: 'Parlor Chat',
    parlorQuiet: 'The parlor is quiet...',
    whisperPlaceholder: 'Whisper to the table...',
    send: 'Send',
    deckSetupTitle: 'Syndicate Setup & Deck',
    deckSetupHostHint: 'Deal the exact balance of Town, Mafia, and Neutral cards.',
    deckSetupWaitHint: 'Waiting for the Host to deal the cards.',
    cardsAssigned: 'Cards Assigned',
    presets: 'Presets:',
    presetClassic: 'Classic',
    presetChaos: 'Chaos',
    presetMinimal: 'Minimal',
    randomize: 'Randomize',
    phaseTimers: 'Phase Timers (seconds)',
    dealRevealLabel: 'Deal & Reveal',
    nightLabel: 'Night',
    discussLabel: 'Discuss',
    voteLabel: 'Vote',
    mafiaKillRule: 'Mafia Night Kill Rule',
    sharedVote: 'Shared Vote',
    godfatherOverride: 'Godfather Override',
    tieVoteRule: 'Tie-Vote Rule',
    revoteThenNone: 'Brief Revote then None',
    noElimination: 'No Elimination',
    randomTiebreak: 'Random Tiebreak',
    ballotsOpen: 'Ballots: Open (Poker Chips)',
    ballotsSecret: 'Ballots: Secret',
    tableModeInPerson: 'Table Mode: In-Person (No Chat)',
    tableModeChat: 'Table Mode: Built-In Chat',
    revealOnDeathOn: 'Killed Card Role: Revealed',
    revealOnDeathOff: 'Killed Card Role: Hidden (Name Only)',
    revealKilledTitle: 'Reveal Killed Card Role',
    revealKilledOnDesc: 'Announce the victim’s name and flip their role card.',
    revealKilledOffDesc: 'Announce only the victim’s name — their role stays secret.',
    lastWordsOn: 'Last Words: On',
    lastWordsOff: 'Last Words: Off',
    dealCards: 'Deal the Cards',
    // Game View
    nightFallsTitle: 'Night {round} Falls',
    nightFallsSub: 'The parlor dims — covert operatives move in darkness.',
    gazetteTitle: 'The Morning Gazette',
    gazetteSub: 'Day {round} Dispatch · Parlor Bulletin',
    gazetteEdition: 'Day {round} Edition',
    eliminatedTitle: 'You were eliminated',
    lastWordsOpenPrompt: 'Last Words are open — leave a final message for the table:',
    lastWordsPlaceholder: 'Your final words...',
    speakBtn: 'Speak',
    spectatorDescInPerson:
      'You now enter Spectator Mode and can view all roles on the tabletop.',
    spectatorDescChat:
      'You now enter Spectator Mode. You can see all roles and speak in Dead Chat, but cannot talk in Day chat or vote.',
    enterSpectator: 'Enter Spectator Mode',
    inPersonBadge: 'In-Person',
    pausedBadge: 'Paused',
    modBadge: 'Moderator',
    spectatorBadge: 'Spectator',
    readinessReady: '{ready} / {total} seated players ready',
    readinessBallots: '{ready} / {total} ballots cast',
    jesterVictoryLock: 'You fooled the town—your Jester solo victory is locked in!',
    modControlTitle: 'Moderator Control Screen',
    modControlDesc:
      'You are narrating this match. View every role on the tabletop, monitor votes, and pause or skip phases anytime.',
    tapHide: 'Tap to Hide',
    revealMyRole: 'Reveal My Role',
    readyForNight: 'Ready for Night 1',
    syndicateAllies: 'Syndicate Allies:',
    syndicateHit: 'Syndicate Hit',
    finalSay: '(Final Say)',
    markedBy: 'Marked:',
    holdFire: 'Hold Fire Tonight',
    abilitySuffix: 'Ability',
    bulletsLeft: '{n} bullet left',
    bulletSpent: 'You have already fired your single bullet.',
    selfTag: '(Self)',
    skipNightAction: 'Skip Night Action',
    noNightWait: 'No night action required. Wait quietly until dawn.',
    mayorRevealBtn: 'Reveal as Mayor (2× Chip Weight)',
    castVerdict: 'Place Your Vote Chip',
    suddenDeathRevote: 'Sudden-Death Revote',
    abstained: 'Abstained',
    voteLocked: 'Chip locked',
    selectSuspect: 'Select suspect',
    skipVote: 'Skip / Abstain Vote',
    hunterShotTitle: "Hunter's Final Shot",
    hunterShotDesc: 'You were eliminated—choose one living player to take down with you!',
    shootPrefix: 'Shoot',
    hunterAimingWait: 'The fallen Hunter is aiming their parting shot...',
    tabletopTitle: 'Tabletop',
    aliveCount: '{n} alive',
    tapSeatVote: 'Tap a seat to place vote chip',
    tapSeatHunter: 'Tap a seat to fire final shot',
    tapSeatKill: 'Tap a seat to mark hit',
    tapSeatAbility: 'Tap a seat for {role}',
    majorityLabel: 'Majority: {n}',
    modViewTag: 'Mod View',
    secretBallotsTag: 'Secret ballots',
    allRolesVisible: 'All roles visible',
    eliminatedRoundTag: 'Eliminated R{n}',
    mayorDoubleTag: 'Mayor · 2× Chip',
    jesterWonTag: 'Jester Won',
    seatedTag: 'Seated',
    reconnectingTag: 'Reconnecting',
    chatDay: 'Day',
    chatMafia: 'Mafia',
    chatDead: 'Dead',
    readOnlyTag: '(Read)',
    noMessagesYet: 'No messages in {channel} chat yet.',
    messagePlaceholder: 'Message {channel} chat...',
    dayChatSilenced: 'Day chat is silenced while the city sleeps.',
    readOnlyNow: 'Read-only in this channel right now.',
    tabTable: 'Table',
    tabSeats: 'Seats',
    tabChat: 'Chat',
    // Cheat Sheet
    dossierTitle: 'Syndicate Role Dossier',
    dossierOrder: 'Night order: Blocks · Framing · Protections · Kills · Investigations',
    all14RolesTab: 'All 14 Roles',
    winShort: 'Win',
    // Game Over
    playAgain: 'Play Again',
    exitBtn: 'Exit',
    matchComplete: 'Match Complete',
    jesterSoloWin: 'Jester Solo Victory:',
    allRolesRevealed: 'All Roles Revealed',
    survivedTag: 'Survived',
    eliminatedRoundFull: 'Eliminated Round {n}',
    timelineReplayTitle: 'Match Timeline Replay',
    timelineReplaySub: 'Step through every night block, frame, save, kill, and day vote.',
    replayAll: 'Replay All',
    playBtn: 'Play',
    pauseBtn: 'Pause',
    timelineEmpty: 'Press Play or Next to begin replaying the match timeline.',
    roundLabel: 'Round {n}',
    cardBackPrompt: 'Tap to reveal',
    cardFrontRevealedAria: '{role} card revealed, tap to hide',
    cardBackHiddenAria: 'Hidden role card, tap to reveal',
    cardStaticAria: '{role} role card',
    drawerComms: 'Comms',
    drawerDispatches: 'Dispatches',
    openDrawer: 'Comms & Log',
    closeDrawer: 'Close drawer',
    yourHand: 'Your Card',
    noDispatchesYet: 'No table dispatches recorded yet.',
  },
  ar: {
    brand: 'مافيا 3ZZ0',
    motionFull: 'الحركة: كاملة',
    motionReduced: 'الحركة: مخففة',
    motionShort: 'الحركة',
    reducedShort: 'مخففة',
    cardGallery: 'معرض البطاقات',
    kickerHome: 'طاولة البوكر السرية للعصابة · 14 دوراً',
    heroTitle: 'لا تثق بأي ذريعة. العب أوراقك حتى الفجر.',
    heroBody:
      'افتح طاولة بوكر سرية من أي هاتف أو حاسوب. يوزّع الخادم بطاقات الشخصيات المصوّرة سراً، وينتقل الليل بسلاسة إلى نهار مضاء بالشموع مع حماية تامة لدردشات كل فريق.',
    aliasLabel: 'اسمك على الطاولة',
    aliasPlaceholder: 'أدخل اسمك',
    openNewTable: 'فتح طاولة جديدة',
    codePlaceholder: 'الرمز',
    joinTable: 'انضمام',
    enterCodeError: 'أدخل رمز الغرفة للانضمام.',
    inspectCardsLink: 'استعرض جميع بطاقات البوكر الـ 14 وحركاتها',
    playersMeta: '4–20+ لاعباً',
    serverMeta: 'مزامنة فورية عبر الخادم',
    tapCardFlipHint: 'اضغط على أي بطاقة لتجربة حركة الكشف ثلاثية الأبعاد',
    // Card Gallery
    back: 'رجوع',
    galleryTitle: 'مجموعة أوراق العصابة',
    tapToggleCard: 'اضغط على البطاقة مباشرة للتبديل بين الإخفاء والكشف',
    cardState: 'حالة البطاقة',
    hiddenBack: 'مقلوبة (مخفية)',
    replayReveal: 'إعادة حركة الكشف',
    testDeath: 'تجربة حركة الإقصاء',
    reset: 'إعادة ضبط',
    abilityAnimations: 'مؤثرات القدرات',
    shieldAnim: 'درع الطبيب / الحارس',
    lensAnim: 'عدسة المحقق',
    arrowAnim: 'طلقة الصياد',
    stopAnim: 'تعطيل المُشتِّت',
    gavelAnim: 'مطرقة التصويت',
    all14Cards: 'جميع بطاقات البوكر الـ 14',
    selectCardHint: 'اختر أي بطاقة أدناه لمعاينة كشفها ومؤثراتها في الأعلى.',
    all: 'الكل',
    winConditionLabel: 'شرط الفوز',
    // Lobby
    tableLabel: 'طاولة',
    roleGuide: 'دليل الأدوار',
    leave: 'مغادرة',
    secretTableCode: 'رمز الطاولة السري',
    inviteCopied: 'تم نسخ الرابط',
    copyTableLink: 'نسخ رابط الدعوة',
    seatedPlayers: 'اللاعبون الجالسون',
    hostPlaying: 'المضيف: لاعب مشارك',
    hostModerator: 'المضيف: مُدير فقط',
    bossLabel: 'الزعيم',
    modShort: '(مُدير)',
    youTag: '(أنت)',
    parlorChat: 'دردشة الصالة',
    parlorQuiet: 'تسود السكينة في الصالة...',
    whisperPlaceholder: 'اهمس للطاولة...',
    send: 'إرسال',
    deckSetupTitle: 'تجهيز الطاولة وتوزيع الأوراق',
    deckSetupHostHint: 'وزّع التوازن الدقيق بين أوراق المدينة والمافيا والمحايدين.',
    deckSetupWaitHint: 'بانتظار قيام المضيف بتوزيع الأوراق.',
    cardsAssigned: 'بطاقة موزّعة',
    presets: 'تشكيلات جاهزة:',
    presetClassic: 'كلاسيكي',
    presetChaos: 'فوضى',
    presetMinimal: 'مُبسّط',
    randomize: 'توزيع عشوائي',
    phaseTimers: 'مؤقتات المراحل (بالثواني)',
    dealRevealLabel: 'التوزيع والكشف',
    nightLabel: 'الليل',
    discussLabel: 'النقاش',
    voteLabel: 'التصويت',
    mafiaKillRule: 'قاعدة اغتيال المافيا ليلاً',
    sharedVote: 'تصويت مشترك',
    godfatherOverride: 'أولوية العرّاب',
    tieVoteRule: 'قاعدة تعادل الأصوات',
    revoteThenNone: 'إعادة تصويت سريعة ثم لا إقصاء',
    noElimination: 'لا إقصاء',
    randomTiebreak: 'قرعة عشوائية',
    ballotsOpen: 'الأصوات: مكشوفة (فيشات بوكر)',
    ballotsSecret: 'الأصوات: سرية',
    tableModeInPerson: 'وضع اللعب: حضوري (بلا دردشة)',
    tableModeChat: 'وضع اللعب: دردشة مدمجة',
    revealOnDeathOn: 'ورقة اللاعب المقتول: مكشوفة',
    revealOnDeathOff: 'ورقة اللاعب المقتول: مخفية (الاسم فقط)',
    revealKilledTitle: 'كشف بطاقة اللاعب المقتول',
    revealKilledOnDesc: 'يُعلن اسم الضحية مع كشف ورقة دوره للطاولة.',
    revealKilledOffDesc: 'يُعلن اسم الضحية فقط ويبقى دوره سرياً لإشعال الشك.',
    lastWordsOn: 'الكلمات الأخيرة: مفعّلة',
    lastWordsOff: 'الكلمات الأخيرة: معطّلة',
    dealCards: 'وزّع الأوراق',
    // Game View
    nightFallsTitle: 'حلّ الليل {round}',
    nightFallsSub: 'تخفت أضواء الصالة — يتحرك العملاء في الظلام.',
    gazetteTitle: 'جريدة الصباح',
    gazetteSub: 'نشرة اليوم {round} · بيان المدينة',
    gazetteEdition: 'طبعة اليوم {round}',
    eliminatedTitle: 'تم إقصاؤك',
    lastWordsOpenPrompt: 'الكلمات الأخيرة متاحة — اترك رسالة وداع للطاولة:',
    lastWordsPlaceholder: 'كلماتك الأخيرة...',
    speakBtn: 'إرسال',
    spectatorDescInPerson: 'أصبحت الآن في وضع المشاهد ويمكنك رؤية جميع الأدوار على الطاولة.',
    spectatorDescChat:
      'أصبحت الآن في وضع المشاهد. يمكنك رؤية جميع الأدوار والتحدث في دردشة الموتى، دون التصويت أو التحدث نهاراً.',
    enterSpectator: 'الدخول إلى وضع المشاهد',
    inPersonBadge: 'حضوري',
    pausedBadge: 'متوقف مؤقتاً',
    modBadge: 'مُدير',
    spectatorBadge: 'مشاهد',
    readinessReady: '{ready} / {total} لاعبين جاهزون',
    readinessBallots: '{ready} / {total} فيشة تصويت موضوعة',
    jesterVictoryLock: 'لقد خدعت المدينة — ضمنت فوز المهرّج الفردي!',
    modControlTitle: 'شاشة تحكم المُدير',
    modControlDesc:
      'أنت تدير هذه المباراة. يمكنك رؤية جميع الأدوار على الطاولة ومراقبة الأصوات وإيقاف المراحل أو تخطيها في أي وقت.',
    tapHide: 'اضغط للإخفاء',
    revealMyRole: 'اكشف دوري',
    readyForNight: 'جاهز لليل الأول',
    syndicateAllies: 'حلفاء العصابة:',
    syndicateHit: 'هدف الاغتيال',
    finalSay: '(القرار النهائي)',
    markedBy: 'مُحدَّد:',
    holdFire: 'إيقاف إطلاق النار الليلة',
    abilitySuffix: 'قدرة',
    bulletsLeft: 'متبقٍ {n} رصاصة',
    bulletSpent: 'لقد استهلكت رصاصتك الوحيدة بالفعل.',
    selfTag: '(نفسك)',
    skipNightAction: 'تخطي القدرة الليلية',
    noNightWait: 'لا توجد قدرة ليلية مطلوبة. انتظر بهدوء حتى الفجر.',
    mayorRevealBtn: 'اكشف بصفتك العمدة (فيشة مزدوجة 2×)',
    castVerdict: 'ضع فيشة التصويت',
    suddenDeathRevote: 'إعادة التصويت الحاسمة',
    abstained: 'امتنعت عن التصويت',
    voteLocked: 'تم تثبيت الفيشة',
    selectSuspect: 'اختر مشتبهاً به',
    skipVote: 'تخطي / امتناع عن التصويت',
    hunterShotTitle: 'طلقة الصياد الأخيرة',
    hunterShotDesc: 'تم إقصاؤك — اختر لاعباً حياً واحداً لتُسقطه معك!',
    shootPrefix: 'أطلق النار على',
    hunterAimingWait: 'الصياد الساقط يصوّب طلقته الأخيرة...',
    tabletopTitle: 'طاولة اللعب',
    aliveCount: '{n} أحياء',
    tapSeatVote: 'اضغط على مقعد لوضع فيشة التصويت',
    tapSeatHunter: 'اضغط على مقعد لإطلاق الرصاصة الأخيرة',
    tapSeatKill: 'اضغط على مقعد لتحديد الهدف',
    tapSeatAbility: 'اضغط على مقعد لاستخدام قدرة {role}',
    majorityLabel: 'الأغلبية: {n}',
    modViewTag: 'عرض المُدير',
    secretBallotsTag: 'تصويت سري',
    allRolesVisible: 'جميع الأدوار مكشوفة',
    eliminatedRoundTag: 'أُقصي ج{n}',
    mayorDoubleTag: 'العمدة · 2×',
    jesterWonTag: 'فاز المهرّج',
    seatedTag: 'جالس',
    reconnectingTag: 'يعيد الاتصال',
    chatDay: 'النهار',
    chatMafia: 'المافيا',
    chatDead: 'الموتى',
    readOnlyTag: '(قراءة)',
    noMessagesYet: 'لا توجد رسائل في دردشة {channel} بعد.',
    messagePlaceholder: 'اكتب في دردشة {channel}...',
    dayChatSilenced: 'دردشة النهار صامتة بينما المدينة نائمة.',
    readOnlyNow: 'القراءة فقط متاحة في هذه القناة الآن.',
    tabTable: 'الطاولة',
    tabSeats: 'المقاعد',
    tabChat: 'الدردشة',
    // Cheat Sheet
    dossierTitle: 'ملف أدوار العصابة',
    dossierOrder: 'ترتيب الليل: التعطيل · التلفيق · الحماية · الاغتيال · التحقيق',
    all14RolesTab: 'جميع الأدوار (14)',
    winShort: 'الفوز',
    // Game Over
    playAgain: 'العب مجدداً',
    exitBtn: 'خروج',
    matchComplete: 'انتهت المباراة',
    jesterSoloWin: 'فوز المهرّج الفردي:',
    allRolesRevealed: 'كشف جميع الأدوار',
    survivedTag: 'نجا',
    eliminatedRoundFull: 'أُقصي في الجولة {n}',
    timelineReplayTitle: 'إعادة عرض أحداث المباراة',
    timelineReplaySub: 'تتبّع كل تعطيل ليلي وتلفيق وإنقاذ واغتيال وتصويت نهاري.',
    replayAll: 'عرض الكل',
    playBtn: 'تشغيل',
    pauseBtn: 'إيقاف',
    timelineEmpty: 'اضغط تشغيل أو التالي لبدء استعراض تسلسل المباراة.',
    roundLabel: 'الجولة {n}',
    cardBackPrompt: 'اضغط للكشف',
    cardFrontRevealedAria: 'بطاقة {role} مكشوفة، اضغط للإخفاء',
    cardBackHiddenAria: 'بطاقة دور مخفية، اضغط للكشف',
    cardStaticAria: 'بطاقة دور {role}',
    drawerComms: 'الدردشة',
    drawerDispatches: 'النشرة',
    openDrawer: 'الدردشة والسجل',
    closeDrawer: 'إغلاق اللوحة',
    yourHand: 'ورقتك السرية',
    noDispatchesYet: 'لا توجد بيانات مسجلة على الطاولة بعد.',
  },
} as const;

export type UiKey = keyof typeof UI_TEXT.en;

export function interpolate(
  template: string,
  params?: Record<string, string | number>
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_m, k) =>
    params[k] !== undefined ? String(params[k]) : ''
  );
}
