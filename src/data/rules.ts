// Core and Spearhead rules most often looked up during a game.
// PARAPHRASED summaries written by us from the Core Rules (Apr 2025) and the
// Spearhead reference sheet: check the official rules for exact wording.

export interface CoreRule {
  id: string;
  title: string;
  text: string;
  /** Extra words that should find this rule. */
  tags?: string;
}

export const CORE_RULES: CoreRule[] = [
  {
    id: 'vp',
    title: 'Victory points (Spearhead)',
    text: 'At the end of each of your turns: 1 VP if you control at least 1 objective, 1 VP if you control 2 or more, 1 VP if you control more objectives than your opponent, and 1 VP per battle tactic completed that turn.',
    tags: 'score scoring points end of turn',
  },
  {
    id: 'tactics',
    title: 'Battle tactic cards',
    text: 'Start of the first round: draw 3. Start of each later round: discard any cards you want, then draw back up to 3. Each card is either scored as a battle tactic at the end of your turn or played as a command, never both.',
    tags: 'cards hand draw discard command',
  },
  {
    id: 'seize',
    title: 'Seizing the initiative',
    text: 'If the player who went second last round wins priority and chooses to go first, they draw no battle tactic cards this round, unless they are the underdog and 5 or more VP behind.',
    tags: 'priority first turn draw',
  },
  {
    id: 'underdog',
    title: 'Underdog',
    text: 'At the start of each battle round, the player with fewer victory points is the underdog. If the scores are tied (as in round 1), there is no underdog.',
    tags: 'fewer points behind',
  },
  {
    id: 'round-start',
    title: 'Start of battle round sequence',
    text: 'Round 1: the attacker chooses who goes first; later rounds: priority roll. Then work out the underdog, draw the twist card, draw battle tactic cards, and use Start of Battle Round abilities (active player first).',
    tags: 'twist priority order',
  },
  {
    id: 'pre-battle',
    title: 'Pre-battle sequence',
    text: 'Roll off: the winner picks attacker or defender. The attacker picks regiment ability and enhancement, then the defender. The defender picks the realm side, the deployment map and their territory. Each player sets up 1 large and 1 small terrain feature (defender first): wholly in their territory, more than 6" from other terrain, more than 3" from the long edges and enemy territory, never on objectives.',
    tags: 'setup terrain attacker defender realm',
  },
  {
    id: 'deployment',
    title: 'Deployment',
    text: 'The attacker sets up their whole army first, then the defender. Each unit must be wholly within friendly territory and more than 6" from enemy territory.',
    tags: 'deploy setup territory',
  },
  {
    id: 'reinforcements',
    title: 'Call for Reinforcements',
    text: 'Once per turn, in your movement phase: pick a destroyed friendly REINFORCEMENTS unit and set up an identical replacement wholly within friendly territory, wholly within 6" of the battlefield edge and not in combat. Each unit can be replaced once; replacements can’t be replaced.',
    tags: 'reinforcement replace destroyed',
  },
  {
    id: 'objectives',
    title: 'Objectives and control',
    text: 'A model on an objective circle (wholly or partly) contests it. Each player adds up the Control characteristics of their contesting models; a unit’s score can’t drop below 1. The higher total takes control, and keeps it until the opponent takes it (a tie changes nothing).',
    tags: 'control contest objective',
  },
  {
    id: 'cover',
    title: 'Cover (terrain)',
    text: 'Subtract 1 from hit rolls for attacks targeting a unit behind or wholly on the terrain feature, unless that unit charged this turn or can FLY.',
    tags: 'terrain hit -1',
  },
  {
    id: 'behind-terrain',
    title: 'Behind terrain (Spearhead)',
    text: 'A target is behind a terrain feature for an attack if you can’t draw a straight line from the closest point of the attacking model’s base to the closest point of a target model’s base without crossing that terrain feature. (Rules Updates, November 2026.)',
    tags: 'terrain cover line errata',
  },
  {
    id: 'obscuring',
    title: 'Obscuring (large terrain)',
    text: 'A unit behind or wholly on the terrain feature can’t be targeted by shooting attacks, unless it can FLY.',
    tags: 'terrain shooting line of sight',
  },
  {
    id: 'unstable',
    title: 'Unstable (terrain)',
    text: 'Models can move across it but can’t be set up or end a move on any part more than 1" tall.',
    tags: 'terrain move',
  },
  {
    id: 'hit-wound',
    title: 'Hit, wound and save rolls',
    text: 'An unmodified 1 always fails and an unmodified 6 is a critical hit. Modifiers to hit and wound rolls are capped at +1/−1. Positive modifiers to save rolls are capped at +1; Rend is subtracted from save rolls without a cap.',
    tags: 'modifier crit critical rend save attack sequence',
  },
  {
    id: 'ward',
    title: 'Ward',
    text: 'After saves, roll a dice for each damage point in the damage pool: on the ward value or more, that damage point is removed. Works against mortal damage too.',
    tags: 'damage save mortal',
  },
  {
    id: 'mortal',
    title: 'Mortal damage',
    text: 'Goes straight into the damage pool: no wound or save roll. Ward rolls still apply.',
    tags: 'damage',
  },
  {
    id: 'crit-2',
    title: 'Crit (2 Hits)',
    text: 'A critical hit scores 2 hits instead of 1; make a wound roll for each.',
    tags: 'weapon ability critical 6',
  },
  {
    id: 'crit-auto',
    title: 'Crit (Auto-wound)',
    text: 'A critical hit wounds automatically; the target still makes its save roll.',
    tags: 'weapon ability critical 6',
  },
  {
    id: 'crit-mortal',
    title: 'Crit (Mortal)',
    text: 'A critical hit inflicts mortal damage equal to the weapon’s Damage, and that attack sequence ends (no wound or save roll).',
    tags: 'weapon ability critical 6',
  },
  {
    id: 'anti',
    title: 'Anti-X (+1 Rend)',
    text: '+1 Rend if the target has the keyword (or meets the condition) after “Anti-”. Several Anti- abilities add up.',
    tags: 'weapon ability rend anti-charge anti-infantry anti-monster anti-hero anti-cavalry',
  },
  {
    id: 'charge-dmg',
    title: 'Charge (+1 Damage)',
    text: '+1 to the weapon’s Damage if the attacking unit charged this turn.',
    tags: 'weapon ability damage charged',
  },
  {
    id: 'companion',
    title: 'Companion',
    text: 'The weapon isn’t affected by friendly abilities that change weapon characteristics or the attack sequence, except ones that apply negative modifiers.',
    tags: 'weapon ability mount beast',
  },
  {
    id: 'shoot-combat',
    title: 'Shoot in Combat',
    text: 'The weapon can make shooting attacks even while its unit is in combat.',
    tags: 'weapon ability shooting',
  },
  {
    id: 'strike',
    title: 'Strike-first / Strike-last',
    text: 'Strike-first units in combat must all fight before other units can be picked to fight. Strike-last units can’t be picked while any other unit in combat hasn’t fought yet. A unit that wasn’t in combat at the start of the phase ignores Strike-first.',
    tags: 'combat fight order',
  },
  {
    id: 'run',
    title: 'Run',
    text: 'A unit not in combat moves up to its Move plus a D6 run roll, and can’t move into combat. It can’t shoot or charge later that turn.',
    tags: 'movement move',
  },
  {
    id: 'retreat',
    title: 'Retreat',
    text: 'A unit in combat suffers D3 mortal damage, then moves up to its Move; it can pass through enemy combat ranges but can’t end within them. It can’t charge or shoot later that turn.',
    tags: 'movement move combat',
  },
  {
    id: 'fly',
    title: 'Fly',
    text: 'While moving, ignores other models, terrain and enemy combat ranges, but can’t end in combat unless the move allows it. Vertical distance is ignored.',
    tags: 'movement move',
  },
  {
    id: 'within',
    title: 'Within / wholly within',
    text: 'Within: any part of a model’s base is within the distance. Wholly within: every part of the base (of every model in the unit) is within the distance.',
    tags: 'measure distance range',
  },
];
