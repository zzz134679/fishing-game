// config.js — Golden Hook Lake 《金钩湖》: tuning, species, palette.
// One screen: sky + dock above, water in depth bands below. A 90-second
// day runs morning -> noon -> dusk; the time of day and the depth of the
// cast decide which fish will bite.
const CFG = {
  W: 1280,
  H: 720,
  WATER_TOP: 208,          // y where the water surface starts
  WATER_BOTTOM: 700,
  DOCK_X: 150,             // angler stands here, rod tip casts from here
  DOCK_Y: 196,
  DAY_LENGTH: 90,          // seconds in one day
  TARGET_SCORE: 400,       // reach this to win the day
  BITE_WINDOW: 1.4,        // seconds to strike after the big bite
  REEL_SNAP_T: 0.7,        // seconds over the red line before the line snaps
  REEL_SLACK_T: 1.2,       // seconds too slack before the fish escapes
  PHASES: [
    { name: '清晨', sky: ['#ffd9a0', '#ffe9c4', '#a8d8e8'], sun: '#ffcf5c', water: '#3fa7a0' },
    { name: '正午', sky: ['#7ec8f2', '#bfe6f7', '#dff3fb'], sun: '#fff3a0', water: '#2f8fb5' },
    { name: '黄昏', sky: ['#ff9e6e', '#ffc98a', '#7e6aa8'], sun: '#ff7a3c', water: '#2a5f8f' },
  ],
};

// depth: 0 = surface, 1 = lake bed. phases: 0 morning, 1 noon, 2 dusk.
// fight: how hard the fish pulls while reeling (0..1). weight: bite weight.
const SPECIES = [
  { id: 'baitiao', name: '白条', en: 'Bleak', depth: [0.05, 0.30], points: 10, coins: 5,
    size: 26, color: '#cfd8dc', belly: '#f4f7f8', fight: 0.15, weight: 10, phases: [0, 1, 2], rarity: 0 },
  { id: 'jiyu', name: '鲫鱼', en: 'Crucian', depth: [0.10, 0.45], points: 20, coins: 8,
    size: 34, color: '#b0a06a', belly: '#e8ddb0', fight: 0.25, weight: 9, phases: [0, 1, 2], rarity: 0 },
  { id: 'liyu', name: '鲤鱼', en: 'Carp', depth: [0.30, 0.60], points: 35, coins: 14,
    size: 44, color: '#d97b2f', belly: '#f2c184', fight: 0.40, weight: 7, phases: [0, 1, 2], rarity: 1,
    whiskers: true },
  { id: 'caoyu', name: '草鱼', en: 'Grass Carp', depth: [0.35, 0.65], points: 50, coins: 20,
    size: 52, color: '#7a9a4d', belly: '#d8e2b0', fight: 0.50, weight: 6, phases: [1, 2], rarity: 1 },
  { id: 'luyu', name: '鲈鱼', en: 'Bass', depth: [0.45, 0.75], points: 70, coins: 28,
    size: 48, color: '#5d7a52', belly: '#cfe0c0', fight: 0.60, weight: 5, phases: [0, 1], rarity: 1,
    stripes: true },
  { id: 'guiyu', name: '鳜鱼', en: 'Mandarin Fish', depth: [0.60, 0.90], points: 100, coins: 40,
    size: 50, color: '#8a7a3a', belly: '#e8e0a0', fight: 0.70, weight: 4, phases: [0, 2], rarity: 2,
    stripes: true },
  { id: 'jinli', name: '金鲤', en: 'Golden Koi', depth: [0.55, 0.85], points: 200, coins: 80,
    size: 46, color: '#ffb400', belly: '#ffe9a0', fight: 0.80, weight: 2, phases: [0, 2], rarity: 2,
    glow: true, whiskers: true },
  { id: 'jinlong', name: '金龙鱼', en: 'Golden Dragonfish', depth: [0.70, 0.95], points: 400, coins: 160,
    size: 62, color: '#ff9d00', belly: '#fff0b0', fight: 0.95, weight: 1, phases: [2], rarity: 3,
    glow: true, whiskers: true },
];

// Gear sold in the lakeside shop. Each changes how the cast or the fight plays.
const GEAR = [
  { id: 'longrod', name: '长抛竿', desc: '抛得更远，够到深水区', cost: 50,
    apply: (g) => { g.castRange += 0.35; } },
  { id: 'carbon', name: '碳素鱼线', desc: '不断线宽限更长，收线更快', cost: 60,
    apply: (g) => { g.snapTime += 0.7; g.reelRate += 0.15; } },
  { id: 'spinner', name: '亮片拟饵', desc: '稀有鱼咬钩几率 ×2.5', cost: 80,
    apply: (g) => { g.rareBoost *= 2.5; } },
];

const TUNING = {
  fishCount: 14,           // fish swimming in the lake at once
  castMinDist: 120,        // px from the angler at minimum power
  castMaxDist: 780,        // px at full power (before long-rod bonus)
  reelBaseRate: 26,        // metres of line reeled per second while holding
  reelTensionUp: 30,       // tension gained per second while holding
  reelTensionDown: 38,     // tension lost per second while released
  fishRegain: 6,           // metres the fish takes back per second when slack
  pullInterval: [1.4, 2.8],// seconds between fish pulls while reeling
};
