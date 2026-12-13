// fish.js — the lake's fish: swimming, depth bands, and which fish a cast
// can reach. A fish is a species plus a position, a heading and a mood;
// the fight behaviour lives in main.js, the drawing in render.js.
const Fish = (() => {
  const rand = (a, b) => a + Math.random() * (b - a);

  function depthY(depth) {
    return CFG.WATER_TOP + 14 + depth * (CFG.WATER_BOTTOM - CFG.WATER_TOP - 28);
  }

  function makeFish(species, x) {
    const depth = rand(species.depth[0], species.depth[1]);
    return {
      species,
      x: x !== undefined ? x : rand(60, CFG.W - 60),
      y: depthY(depth),
      depth,
      dir: Math.random() < 0.5 ? 1 : -1,
      speed: rand(14, 34) * (1.6 - species.size / 90),
      phase: rand(0, Math.PI * 2),
      interested: false,   // swimming toward the bobber
      hooked: false,
    };
  }

  // Pick the species a bite will be, from the cast depth and the time of
  // day. Deeper water and the right hour favour the rarer fish; the spinner
  // lure multiplies the rare weights.
  function pickBiteSpecies(castDepth, phaseIndex, gear) {
    const pool = [];
    for (const s of SPECIES) {
      if (!s.phases.includes(phaseIndex)) continue;
      const inBand = castDepth >= s.depth[0] - 0.12 && castDepth <= s.depth[1] + 0.12;
      if (!inBand) continue;
      let w = s.weight;
      if (s.rarity >= 2) w *= gear.rareBoost;
      // A cast right into the middle of a species' band is likelier to find it.
      const mid = (s.depth[0] + s.depth[1]) / 2;
      w *= 1.4 - Math.min(0.6, Math.abs(castDepth - mid));
      pool.push({ s, w });
    }
    if (!pool.length) return SPECIES[0];
    let total = 0;
    for (const p of pool) total += p.w;
    let roll = Math.random() * total;
    for (const p of pool) {
      roll -= p.w;
      if (roll <= 0) return p.s;
    }
    return pool[pool.length - 1].s;
  }

  function update(f, dt, t, bobber) {
    if (f.hooked) return;
    if (f.interested && bobber) {
      // Swim toward the bobber, slowing as it closes in.
      const dx = bobber.x - f.x;
      const dy = bobber.y - f.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = Math.min(120, 40 + d * 0.6);
      f.x += (dx / d) * sp * dt;
      f.y += (dy / d) * sp * dt * 0.6;
      f.dir = dx >= 0 ? 1 : -1;
      if (d < 26) f.arrived = true;
      return;
    }
    // Idle wandering: steady cruise with a gentle sine bob.
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(t * 1.3 + f.phase) * 12 * dt;
    if (f.x < 40) { f.x = 40; f.dir = 1; }
    if (f.x > CFG.W - 40) { f.x = CFG.W - 40; f.dir = -1; }
    if (Math.random() < dt * 0.06) f.dir *= -1;
  }

  // Keep the school full: top up to TUNING.fishCount with random species.
  function topUp(school) {
    while (school.length < TUNING.fishCount) {
      const s = SPECIES[Math.floor(Math.random() * 6)]; // commons fill the lake
      school.push(makeFish(s));
    }
  }

  return { makeFish, pickBiteSpecies, update, topUp, depthY, rand };
})();
