import { DEFAULT_AUDIO_SETTINGS, effectiveMusicMultiplier, effectiveSfxMultiplier, effectiveVoiceMultiplier, type AudioSettings } from './game/audioSettings';
import { HERO_SKILL_IDS } from './game/config';
import { assetUrl } from './game/assets';
import type { CharacterId, SkillId } from './game/types';

export type ClickVariant = 'soft' | 'toggle' | 'cta' | 'danger' | 'canvas';

/**
 * Tactile cues for controls the delegated click deliberately skips
 * (`data-sfx="none"` / `"custom"` opt-outs, and range inputs, which the
 * selector never matches). Synth-only — no asset files.
 */
export type UiCue =
  | 'detent'
  | 'press'
  | 'dismiss'
  | 'lift'
  | 'drop'
  | 'retry'
  | 'card'
  | 'purchase'
  | 'equip'
  | 'salvage'
  | 'pip'
  | 'sweep-back'
  | 'stamp';
export type SkillSfxSlot = 'basic' | 'skill1' | 'skill2' | 'skill3' | 'ult';

interface ElementVoice {
  baseFreq: number;
  endFreq: number;
  harmonicFreq: number;
  type: OscillatorType;
  noiseFreq: number;
  volume: number;
}

const HUNTER_VOICES: Record<CharacterId, ElementVoice> = {
  yuki: { baseFreq: 980, endFreq: 1480, harmonicFreq: 1960, type: 'sine', noiseFreq: 4200, volume: 0.042 },
  ren: { baseFreq: 250, endFreq: 660, harmonicFreq: 520, type: 'sawtooth', noiseFreq: 1400, volume: 0.036 },
  zeko: { baseFreq: 680, endFreq: 1380, harmonicFreq: 2040, type: 'square', noiseFreq: 3400, volume: 0.024 },
  lumi: { baseFreq: 784, endFreq: 1175, harmonicFreq: 1568, type: 'triangle', noiseFreq: 3600, volume: 0.042 },
  theo: { baseFreq: 138, endFreq: 74, harmonicFreq: 276, type: 'triangle', noiseFreq: 620, volume: 0.055 },
  vexa: { baseFreq: 340, endFreq: 185, harmonicFreq: 680, type: 'sawtooth', noiseFreq: 2100, volume: 0.03 },
  hana: { baseFreq: 880, endFreq: 1319, harmonicFreq: 1760, type: 'sine', noiseFreq: 4200, volume: 0.038 },
  jorux: { baseFreq: 420, endFreq: 880, harmonicFreq: 1260, type: 'triangle', noiseFreq: 3100, volume: 0.04 },
  asta: { baseFreq: 698, endFreq: 1046, harmonicFreq: 1397, type: 'sine', noiseFreq: 3800, volume: 0.04 },
  gwyn: { baseFreq: 185, endFreq: 98, harmonicFreq: 370, type: 'sawtooth', noiseFreq: 1900, volume: 0.036 },
};

/**
 * ── YUKI SFX TUNING SPEC ─────────────────────────────────────────────────
 * Every Yuki combat sound + voice behaviour is built from these numbers.
 * To retune her kit, edit values HERE only — recipes below read from this
 * spec. Frequencies are Hz, durations are seconds, volumes are pre-master
 * gain (0.01–0.15 is the usable range; the settings SFX volume scales all).
 * `stormDurationSec` must stay matched to the Blizzard Tempest skill
 * duration (3s) in config.ts.
 */
export const YUKI_SFX = {
  slash: {
    noiseFrom: 5200, noiseTo: 1400, noiseQ: 1.4, noiseDur: 0.1, noiseVol: 0.075,
    tickFrom: 2900, tickTo: 2100, tickDur: 0.04, tickVol: 0.022,
    bodyFrom: 260, bodyTo: 118, bodyDur: 0.09, bodyVol: 0.055,
    comboPitchStep: 1.059463, // × per combo step (+1 semitone): steps 1→2→3 climb
    comboSteps: 3,
  },
  crescent: {
    launchNoiseFrom: 3600, launchNoiseTo: 1100, launchNoiseQ: 1.2, launchNoiseDur: 0.24, launchNoiseVol: 0.085,
    launchThumpFrom: 210, launchThumpTo: 72, launchThumpDur: 0.2, launchThumpVol: 0.06, launchThumpDelaySec: 0.02,
    echoNoiseFrom: 1500, echoNoiseTo: 3400, echoNoiseQ: 1.0, echoDelaySec: 0.05, echoDur: 0.3, echoVol: 0.045, echoAttackSec: 0.06,
    travelNoiseFrom: 1700, travelNoiseTo: 2700, travelNoiseQ: 1.4, travelDelaySec: 0.07, travelDur: 0.36, travelVol: 0.018, travelAttackSec: 0.12,
    crackTicks: 4, crackFreq: 6200, crackQ: 3.2, crackDur: 0.045, crackVol: 0.032,
    crackDelaySec: 0.16, crackStepSec: 0.08,
  },
  spire: {
    eruptions: 5, eruptionGapSec: 0.065, // one rumble+body+crack+ticks per ice spire
    rumbleFrom: 320, rumbleTo: 90, rumbleDur: 0.22, rumbleVol: 0.12, // lowpass noise
    bodyFrom: 150, bodyTo: 46, bodyDur: 0.18, bodyVol: 0.055,
    crackFrom: 4200, crackTo: 6200, crackQ: 2.4, crackDur: 0.16, crackVol: 0.07, crackDelaySec: 0.02,
    tickFreq: 3800, tickDur: 0.05, tickVol: 0.028, tickDelaySec: 0.05,
    lingerFrom: 2600, lingerTo: 900, lingerQ: 1.2, lingerDelaySec: 0.05, lingerDur: 0.55, lingerVol: 0.025,
  },
  tempest: {
    gustFrom: 1700, gustTo: 3600, gustQ: 0.9, gustDur: 0.55, gustVol: 0.095,
    gust2From: 4400, gust2To: 2400, gust2DelaySec: 0.08, gust2Dur: 0.45, gust2Vol: 0.05,
    crystalTicks: 4, crystalFreq: 5200, crystalDur: 0.05, crystalVol: 0.026, crystalStepSec: 0.09,
    debrisTicks: 5, debrisFreq: 5000, debrisDur: 0.04, debrisVol: 0.02, debrisStartSec: 0.3, debrisStepSec: 0.5,
    stormDurationSec: 3.0, stormFadeSec: 0.35, // sustained storm bed (matches skill duration)
    stormFilterFrom: 700, stormFilterTo: 1600, stormQ: 0.6, stormVol: 0.11,
  },
  nova: {
    swellFrom: 240, swellTo: 1800, swellQ: 0.7, swellDur: 0.55, swellVol: 0.09, swellAttackSec: 0.4, // lowpass noise swell (no bandpass whistle)
    subFrom: 92, subTo: 30, subDur: 1.05, subVol: 0.15, subDelaySec: 0.45,
    thumpFrom: 1150, thumpTo: 90, thumpDur: 1.05, thumpVol: 0.12, thumpDelaySec: 0.45, // lowpass noise
    afterFrom: 1300, afterTo: 240, afterDur: 1.7, afterVol: 0.055, afterDelaySec: 0.52, afterAttackSec: 0.12, // settling ice/rubble tail (lowpass)
    mistFrom: 2600, mistTo: 700, mistQ: 0.8, mistDur: 1.25, mistVol: 0.022, mistDelaySec: 0.58, mistAttackSec: 0.2, // cold mist linger (bandpass)
    rollFrom: 88, rollTo: 30, rollDur: 0.95, rollVol: 0.07, rollDelaySec: 0.6, // secondary shockwave roll
    crackFrom: 3800, crackTo: 700, crackQ: 0.9, crackDur: 0.18, crackVol: 0.085, crackDelaySec: 0.47,
    shatterTicks: 9, shatterFreq: 4200, shatterDur: 0.05, shatterVol: 0.026, // noise ticks, not sine pings
    shatterStartSec: 0.5, shatterSpreadSec: 0.95,
    sizzleFreq: 6500, sizzleDur: 0.55, sizzleVol: 0.018, sizzleDelaySec: 0.48, sizzleAttackSec: 0.05, // highpass noise
    voiceDelaySec: 0.45, // the fierce Nova line lands on the boom
    reverbWet: 0.12, reverbDecaySec: 1.4, // light bright hall on the Nova line only
  },
  freeze: {
    // Glass-freeze snap: bright crack transient + descending crystal ticks + soft body.
    crackFrom: 5200, crackTo: 2600, crackQ: 2.6, crackDur: 0.14, crackVol: 0.09,
    ticks: 5, tickFreq: 6400, tickDur: 0.05, tickVol: 0.03, tickStepSec: 0.045,
    bodyFrom: 420, bodyTo: 180, bodyDur: 0.16, bodyVol: 0.045,
  },
  shatter: {
    // Ice shatter: hard crack + cascading shard ticks + short noise wash.
    crackFrom: 4600, crackTo: 1400, crackQ: 1.8, crackDur: 0.2, crackVol: 0.11,
    ticks: 8, tickFreq: 5600, tickDur: 0.045, tickVol: 0.032, tickStepSec: 0.035,
    washFrom: 3000, washTo: 900, washQ: 0.9, washDur: 0.22, washVol: 0.05, washDelaySec: 0.02,
    bodyFrom: 300, bodyTo: 110, bodyDur: 0.14, bodyVol: 0.05,
  },
  renUlt: {
    voiceDelaySec: 0.12, // Solar Inferno line lands just after the detonation transient
    reverbWet: 0.12, // slight warm hall on the ult line (guide: 10–15%)
  },
  shadowArtReady: {
    notes: [1568, 2093], noteDur: 0.13, noteVol: 0.04, noteGapSec: 0.07,
    tickFreq: 6200, tickQ: 3.0, tickDur: 0.035, tickVol: 0.015,
  },
  voice: {
    volume: 0.7, // select / battle-start lines (HTMLAudio volume 0..1)
    skillVolume: 0.52, // skill-cast lines sit crisply with the skill SFX through the spirit bus
    hurtVolume: 0.34, // short hurt barks — reactive, never louder than the hit SFX
    deathVolume: 0.55, // final line: present but fading, below select volume
    lowHpVolume: 0.42, // low-HP warning line (≤30% HP crossing; rare, priority moment)
    victoryVolume: 0.95, // run-won line as results arrive (once per victory)
    announcerVolume: 1.0, // fight/victory/defeat callouts own their moment: full voice gain
    cooldownMs: 1500, // minimum gap between any two voice lines
    hurtCooldownMs: 4500, // hurt barks are heavily gated (damage ticks would spam them)
    idleCooldownMs: 20000, // idle barks: menu-linger only, kept sparse
  },
};

/** Voice line buckets for Yuki (files live in public/resources/voice/yuki/). */
/**
 * ── REN SFX TUNING SPEC ──────────────────────────────────────────────────
 * Layered fire recipes per the Ren sound-design sheet: timings are
 * start→peak→tail in seconds, volumes pre-master gain. Notes: the ult
 * detonation stays at cast (the Solar Inferno visual bursts instantly —
 * a silent build-up would boom after the explosion on screen); the
 * Dragon's Breath roar is lowpass so the 1–3 kHz voice band stays clear
 * (spectral ducking); Flame Wheel's rush pans left→right.
 */
export const REN_SFX = {
  emberSlash: {
    noiseFrom: 3200, noiseTo: 900, noiseQ: 1.3, noiseDur: 0.09, noiseVol: 0.055,
    tickFrom: 2600, tickTo: 1900, tickDur: 0.035, tickVol: 0.018,
    bodyFrom: 220, bodyTo: 95, bodyDur: 0.08, bodyVol: 0.04,
  },
  lunge: { // Skill 1 — Blazing Lunge (~1.0s): draw → ignite → whoosh → ember tail
    drawTicks: 2, drawFreq: 5200, drawDur: 0.03, drawVol: 0.022, drawStepSec: 0.05,
    igniteFrom: 500, igniteTo: 2600, igniteQ: 1.0, igniteDur: 0.22, igniteVol: 0.07, igniteAttackSec: 0.05,
    whooshFrom: 900, whooshTo: 3200, whooshQ: 1.0, whooshDur: 0.34, whooshVol: 0.09, whooshDelaySec: 0.18, whooshAttackSec: 0.05,
    crackTicks: 3, crackFreq: 4600, crackDur: 0.04, crackVol: 0.028, crackDelaySec: 0.28, crackStepSec: 0.09,
    emberFrom: 2400, emberTo: 700, emberQ: 0.9, emberDur: 0.5, emberVol: 0.04, emberDelaySec: 0.5, emberAttackSec: 0.08,
  },
  wheel: { // Skill 2 — Flame Wheel (~1.2s): jet pop → rushing pan → skid thud + sparks
    popFrom: 150, popTo: 55, popDur: 0.16, popVol: 0.11, // lowpass noise burst
    popBodyFrom: 180, popBodyTo: 60, popBodyDur: 0.14, popBodyVol: 0.07,
    rushFrom: 700, rushTo: 3800, rushQ: 0.9, rushDur: 0.55, rushVol: 0.1, rushDelaySec: 0.14, rushAttackSec: 0.08, rushPan: -0.3,
    rush2From: 3200, rush2To: 1400, rush2Q: 1.2, rush2Dur: 0.45, rush2Vol: 0.055, rush2DelaySec: 0.3, rush2Pan: 0.3,
    skidFrom: 210, skidTo: 58, skidDur: 0.22, skidVol: 0.09, skidDelaySec: 0.7, // lowpass thud
    sparkTicks: 4, sparkFreq: 5400, sparkDur: 0.04, sparkVol: 0.024, sparkDelaySec: 0.72, sparkStepSec: 0.09,
  },
  breath: { // Skill 3 — Dragon's Breath (~1.8s): sub rumble → charge → roar → embers/ash tail
    rumbleFrom: 130, rumbleTo: 52, rumbleDur: 0.35, rumbleVol: 0.09,
    chargeFrom: 300, chargeTo: 1500, chargeDur: 0.3, chargeVol: 0.07, chargeAttackSec: 0.18, // lowpass whirl
    roarFrom: 950, roarTo: 240, roarDur: 0.85, roarVol: 0.12, roarDelaySec: 0.28, roarAttackSec: 0.12, // lowpass furnace roar
    columnFrom: 1800, columnTo: 600, columnQ: 0.8, columnDur: 0.6, columnVol: 0.05, columnDelaySec: 0.35, columnAttackSec: 0.15,
    emberTicks: 6, emberFreq: 4800, emberDur: 0.045, emberVol: 0.024, emberStartSec: 0.85, emberStepSec: 0.14,
    ashFrom: 3000, ashTo: 800, ashQ: 0.9, ashDur: 0.8, ashVol: 0.03, ashDelaySec: 0.95, ashAttackSec: 0.2,
    tailFrom: 112, tailTo: 44, tailDur: 0.7, tailVol: 0.06, tailDelaySec: 1.0,
  },
  inferno: { // Ult — Solar Inferno (~2.8s): hum/charge → detonation → roar → firestorm wash → cinders
    humFrom: 48, humTo: 96, humDur: 0.22, humVol: 0.055,
    chargeFrom: 260, chargeTo: 1700, chargeDur: 0.25, chargeVol: 0.08, chargeAttackSec: 0.18, // lowpass swell
    boomSubFrom: 118, boomSubTo: 30, boomSubDur: 0.95, boomSubVol: 0.15, boomDelaySec: 0.1,
    boomThumpFrom: 1400, boomThumpTo: 120, boomThumpDur: 0.9, boomThumpVol: 0.13, // lowpass, shares boomDelaySec
    roarFrom: 1000, roarTo: 220, roarDur: 1.35, roarVol: 0.11, roarDelaySec: 0.16, roarAttackSec: 0.15, // lowpass furnace roar
    sparkTicks: 7, sparkFreq: 5600, sparkDur: 0.04, sparkVol: 0.028, sparkStartSec: 0.25, sparkStepSec: 0.12,
    washFrom: 1600, washTo: 350, washQ: 0.7, washDur: 1.5, washVol: 0.055, washDelaySec: 1.15, washAttackSec: 0.35,
    cinderTicks: 6, cinderFreq: 4300, cinderDur: 0.05, cinderVol: 0.02, cinderStartSec: 1.7, cinderStepSec: 0.17,
  },
};

/**
 * ── ZEKO SFX TUNING SPEC ─────────────────────────────────────────────────
 * Layered lightning recipes per the Zeko sound-design sheet (start → peak
 * → tail, seconds; volumes pre-master). Ult detonation stays at cast —
 * the Tempest Fang Overdrive visual bursts instantly, so the sheet's
 * silent build-up is compressed to a quick charge swell.
 */
export const ZEKO_SFX = {
  sparkJab: { // basic attack: electric snap jab
    noiseFrom: 4200, noiseTo: 1800, noiseQ: 1.8, noiseDur: 0.07, noiseVol: 0.05,
    tickFrom: 3400, tickTo: 2400, tickDur: 0.03, tickVol: 0.016,
    bodyFrom: 300, bodyTo: 130, bodyDur: 0.06, bodyVol: 0.032,
  },
  voltDash: { // Skill 1 — Volt Dash (~0.8s): snap → plasma zip + crackle → ozone fizzle
    snapFreq: 5200, snapQ: 2.8, snapDur: 0.05, snapVol: 0.07,
    snapToneFrom: 2400, snapToneTo: 1600, snapToneDur: 0.04, snapToneVol: 0.02,
    zipFrom: 1200, zipTo: 4200, zipQ: 1.2, zipDur: 0.38, zipVol: 0.085, zipDelaySec: 0.08, zipAttackSec: 0.03,
    crackleTicks: 5, crackleFreq: 6000, crackleDur: 0.03, crackleVol: 0.02, crackleStartSec: 0.12, crackleStepSec: 0.07,
    fizzleFreq: 5200, fizzleDur: 0.35, fizzleVol: 0.03, fizzleDelaySec: 0.45, fizzleAttackSec: 0.06, // highpass hiss
  },
  stormbell: { // Skill 2 — Stormbell Spin (~1.2s): FM bell strike → L/R swirling vortex → thunderbolt crack + sub → rumble & ozone
    coilNoiseFrom: 750, coilNoiseTo: 3200, coilNoiseQ: 1.8, coilNoiseDur: 0.22, coilNoiseVol: 0.068, coilAttackSec: 0.03,
    coilToneFrom: 330, coilToneTo: 659, coilToneDur: 0.2, coilToneVol: 0.028,
    crackFrom: 3000, crackTo: 620, crackQ: 1.0, crackDur: 0.34, crackVol: 0.145, crackDelaySec: 0.18,
    arcFrom: 4200, arcTo: 1350, arcQ: 1.5, arcDur: 0.32, arcVol: 0.095, arcDelaySec: 0.22,
    rumbleFrom: 360, rumbleTo: 100, rumbleDur: 0.65, rumbleVol: 0.085, rumbleDelaySec: 0.48, rumbleAttackSec: 0.06, // lowpass
    staticTicks: 7, staticFreq: 5600, staticDur: 0.036, staticVol: 0.034, staticStartSec: 0.28, staticStepSec: 0.08,
    lowFrom: 120, lowTo: 36, lowDur: 0.55, lowVol: 0.11, lowDelaySec: 0.18,
  },
  barrage: { // Skill 3 — Crackling Barrage (~1.65s): Tesla coil charge → 6 panning lightning arcs + snaps → crescendo & ozone tail
    igniteFrom: 800, igniteTo: 3800, igniteQ: 1.3, igniteDur: 0.22, igniteVol: 0.082, igniteAttackSec: 0.025,
    zapTicks: 6, zapFrom: 4400, zapTo: 1200, zapQ: 1.6, zapDur: 0.15, zapVol: 0.115, zapStartSec: 0.18, zapStepSec: 0.125,
    zapPans: [-0.5, 0.45, -0.35, 0.4, -0.25, 0.5],
    humFreq: 120, humDur: 0.6, humVol: 0.028, humDelaySec: 0.92,
    sizzleFreq: 6200, sizzleDur: 0.55, sizzleVol: 0.034, sizzleDelaySec: 0.92, sizzleAttackSec: 0.08, // highpass
    sparkTicks: 6, sparkFreq: 5400, sparkDur: 0.035, sparkVol: 0.032, sparkStartSec: 0.94, sparkStepSec: 0.095,
  },
  overdrive: { // Ult — Tempest Fang Overdrive (~2.8s): charge → detonation → rolling thunder → storm wash → ground arcs
    chargeFrom: 500, chargeTo: 2600, chargeQ: 1.0, chargeDur: 0.22, chargeVol: 0.07, chargeAttackSec: 0.1,
    windFrom: 700, windTo: 1800, windQ: 0.8, windDur: 0.3, windVol: 0.05, windAttackSec: 0.12,
    boomSubFrom: 115, boomSubTo: 30, boomSubDur: 1.0, boomSubVol: 0.15, boomDelaySec: 0.18,
    crackFrom: 3000, crackTo: 500, crackQ: 1.0, crackDur: 0.35, crackVol: 0.12, crackDelaySec: 0.18,
    thumpFrom: 1200, thumpTo: 110, thumpDur: 0.95, thumpVol: 0.12, thumpDelaySec: 0.18, // lowpass
    rollFrom: 420, rollTo: 110, rollDur: 1.1, rollVol: 0.09, rollDelaySec: 0.35, rollAttackSec: 0.2, // lowpass rolling thunder
    sparkTicks: 6, sparkFreq: 5800, sparkDur: 0.04, sparkVol: 0.026, sparkStartSec: 0.3, sparkStepSec: 0.13,
    washFrom: 1500, washTo: 320, washQ: 0.7, washDur: 1.3, washVol: 0.045, washDelaySec: 1.45, washAttackSec: 0.4,
    arcTicks: 5, arcFreq: 4200, arcDur: 0.05, arcVol: 0.02, arcStartSec: 1.6, arcStepSec: 0.2,
    tailFrom: 72, tailTo: 34, tailDur: 1.0, tailVol: 0.05, tailDelaySec: 1.5,
    voiceDelaySec: 0.18, // the ult line lands on the detonation
  },
};

/**
 * ── LUMI SFX TUNING SPEC ─────────────────────────────────────────────────
 * Layered celestial-light recipes per the Lumi sound-design sheet
 * (start → peak → tail, seconds; volumes pre-master). Her ult unfolds
 * over ~1.33s on screen, so the sheet's build-up / hush / eruption shape
 * survives intact: hush gap at ~0.6s, eruption + voice line at ~0.65s.
 */
export const LUMI_SFX = {
  spiritArrow: { // basic attack: bowstring twang + whistling zip + sparkle head
    twangFrom: 420, twangTo: 215, twangDur: 0.09, twangVol: 0.03,
    zipFrom: 2600, zipTo: 5200, zipQ: 2.2, zipDur: 0.12, zipVol: 0.022, zipDelaySec: 0.015, zipAttackSec: 0.02,
    sparkFrom: 1568, sparkTo: 2093, sparkDur: 0.1, sparkVol: 0.012, sparkDelaySec: 0.03,
  },
  bloomBarrage: { // Skill 1 — Spirit Bloom Barrage (~0.9s): harp draw → arrow zips → bloom detonation
    drawNotes: [659, 784, 988, 1318], drawDur: 0.18, drawVol: 0.016, drawStepSec: 0.04,
    zipTicks: 3, zipFrom: 2400, zipTo: 4600, zipQ: 2.0, zipDur: 0.16, zipVol: 0.05, zipStartSec: 0.1, zipStepSec: 0.11, zipPans: [-0.3, 0, 0.3],
    trailFreq: 5200, trailDur: 0.3, trailVol: 0.018, trailDelaySec: 0.15, trailAttackSec: 0.08, // highpass sparkle trail
    bloomNotes: [1046, 1318, 1568, 2093], bloomDur: 0.3, bloomVol: 0.016, bloomDelaySec: 0.38, bloomStepSec: 0.03,
    bloomThumpFrom: 180, bloomThumpTo: 70, bloomThumpDur: 0.25, bloomThumpVol: 0.04, bloomThumpDelaySec: 0.38,
    bloomNoiseFrom: 500, bloomNoiseTo: 180, bloomNoiseDur: 0.25, bloomNoiseVol: 0.04, bloomNoiseDelaySec: 0.38, // lowpass
  },
  lattice: { // Skill 2 — Spirit Lattice (~1.3s): thread-weave gliss → shimmer ticks → bind chime → shatter sparkles
    weaveNotes: [523, 659, 784, 988, 1175, 1568], weaveDur: 0.25, weaveVol: 0.018, weaveStepSec: 0.05,
    shimmerTicks: 6, shimmerFreq: 4600, shimmerDur: 0.05, shimmerVol: 0.016, shimmerStartSec: 0.1, shimmerStepSec: 0.09, shimmerPans: [-0.4, 0.4, -0.3, 0.3, -0.2, 0.2],
    bindNotes: [1175, 1568], bindDur: 0.3, bindVol: 0.02, bindDelaySec: 0.45,
    shatterTicks: 4, shatterFreq: 5400, shatterDur: 0.06, shatterVol: 0.02, shatterStartSec: 0.75, shatterStepSec: 0.06,
    shatterNotes: [1760, 2093], shatterNoteDur: 0.25, shatterNoteVol: 0.014, shatterNoteDelaySec: 0.75,
    tailFrom: 1800, tailTo: 900, tailQ: 0.9, tailDur: 0.5, tailVol: 0.016, tailDelaySec: 0.8, tailAttackSec: 0.15,
  },
  faerieWard: { // Skill 3 — Faerie Ward (~1.8s): choir-pad swell + bell → harmonic bloom → flutter chimes → aura tail
    padFrom: 400, padTo: 900, padDur: 0.7, padVol: 0.05, padAttackSec: 0.3, // lowpass pad swell
    bellFrom: 1175, bellTo: 1760, bellDur: 0.8, bellVol: 0.02, bellDelaySec: 0.05,
    bell2From: 1760, bell2Dur: 0.6, bell2Vol: 0.012, bell2DelaySec: 0.12,
    chordNotes: [523, 659, 784], chordDur: 1.1, chordVol: 0.02, chordDelaySec: 0.25, chordStepSec: 0.04,
    flutterTicks: 3, flutterNotes: [2093, 2349, 2637], flutterDur: 0.18, flutterVol: 0.01, flutterStartSec: 0.5, flutterStepSec: 0.18,
    warmFrom: 196, warmTo: 147, warmDur: 1.2, warmVol: 0.02, warmDelaySec: 0.2,
    auraFreq: 5000, auraDur: 0.9, auraVol: 0.012, auraDelaySec: 0.9, auraAttackSec: 0.3, // highpass aura tail
  },
  soulWeaver: { // Ult — Celestial Soul Weaver (~2.9s): rise → hush ~0.6s → eruption 0.65s → stardust wash
    riseFrom: 600, riseTo: 2200, riseQ: 0.9, riseDur: 0.55, riseVol: 0.06, riseAttackSec: 0.2,
    haloNotes: [392, 587, 784], haloDur: 0.5, haloVol: 0.016, haloStepSec: 0.08, haloRise: 1.5,
    roarFrom: 1200, roarTo: 3000, roarQ: 0.8, roarDur: 1.0, roarVol: 0.1, roarDelaySec: 0.65, roarAttackSec: 0.03,
    lanceTicks: 5, lanceFrom: 3000, lanceTo: 5200, lanceQ: 2.0, lanceDur: 0.12, lanceVol: 0.04, lanceStartSec: 0.7, lanceStepSec: 0.12, lancePans: [-0.5, -0.25, 0, 0.25, 0.5],
    chimeNotes: [1046, 1318, 1568, 2093], chimeDur: 0.9, chimeVol: 0.02, chimeDelaySec: 0.65, chimeStepSec: 0.05,
    overtoneNotes: [523, 659, 784], overtoneDur: 1.2, overtoneVol: 0.016, overtoneDelaySec: 0.7,
    boomSubFrom: 110, boomSubTo: 32, boomSubDur: 0.8, boomSubVol: 0.12, boomSubDelaySec: 0.78,
    boomNoiseFrom: 900, boomNoiseTo: 120, boomNoiseDur: 0.7, boomNoiseVol: 0.1, boomNoiseDelaySec: 0.78, // lowpass sunburst thump
    washFreq: 4500, washDur: 1.2, washVol: 0.03, washDelaySec: 1.7, washAttackSec: 0.4, // highpass stardust wash
    sparkleTicks: 5, sparkleFreq: 5600, sparkleDur: 0.06, sparkleVol: 0.018, sparkleStartSec: 1.8, sparkleStepSec: 0.2,
    voiceDelaySec: 0.62, // the ult line lands on the eruption
  },
};

/**
 * ── THEO SFX TUNING SPEC ─────────────────────────────────────────────────
 * Layered earth recipes per the Theo sound-design sheet (start → peak →
 * tail, seconds; volumes pre-master). Pebble's stone-chitter is voiced by
 * short pitched tick layers. His ult visual runs ~1.07s with the quake
 * frame at ~0.5s, so the sheet's rise/hush/eruption shape is compressed
 * to land the detonation + voice line on the quake frame.
 */
export const THEO_SFX = {
  stoneFist: { // basic attack: heavy spirit-fist palm thud + tick
    bodyFrom: 175, bodyTo: 62, bodyDur: 0.1, bodyVol: 0.05,
    noiseFrom: 980, noiseTo: 420, noiseQ: 1.2, noiseDur: 0.06, noiseVol: 0.03,
    tickFrom: 2400, tickTo: 1600, tickDur: 0.03, tickVol: 0.014, tickDelaySec: 0.01,
  },
  fistBarrage: { // Skill 1 — Spirit Fist Barrage (~1.0s): Pebble chirp → flurry thuds → finisher slam → pebble rattle
    chirpTicks: 3, chirpFreq: 2600, chirpDur: 0.05, chirpVol: 0.03, chirpStartSec: 0.02, chirpStepSec: 0.06, // pitched stone chitter
    dragFrom: 500, dragTo: 1400, dragDur: 0.2, dragVol: 0.045, dragDelaySec: 0.02, dragAttackSec: 0.04, // lowpass rock-drag whoosh
    punchTicks: 4, punchFrom: 200, punchTo: 70, punchDur: 0.09, punchVol: 0.05,
    punchNoiseFrom: 1100, punchNoiseDur: 0.05, punchNoiseVol: 0.03, punchStartSec: 0.08, punchStepSec: 0.08,
    finisherSubFrom: 120, finisherSubTo: 36, finisherSubDur: 0.4, finisherSubVol: 0.11, finisherDelaySec: 0.42,
    crackFrom: 2400, crackTo: 700, crackQ: 1.2, crackDur: 0.16, crackVol: 0.07, crackDelaySec: 0.42,
    rattleTicks: 5, rattleFreq: 2000, rattleDur: 0.04, rattleVol: 0.022, rattleStartSec: 0.55, rattleStepSec: 0.09,
    dustFrom: 700, dustTo: 240, dustDur: 0.4, dustVol: 0.028, dustDelaySec: 0.5, dustAttackSec: 0.08, // lowpass settling dust
  },
  seismicCounter: { // Skill 2 — Seismic Counter (~1.4s): tectonic groan → slab-lock clacks → seismic hum → mineral tail
    groanFrom: 160, groanTo: 90, groanDur: 0.5, groanVol: 0.06, groanAttackSec: 0.12, // lowpass sub-bass groan
    groanToneFrom: 82, groanToneTo: 49, groanToneDur: 0.45, groanToneVol: 0.06,
    slabTicks: 3, slabFrom: 1500, slabTo: 700, slabQ: 1.4, slabDur: 0.12, slabVol: 0.07, slabStartSec: 0.15, slabStepSec: 0.14,
    slabThudFrom: 150, slabThudTo: 60, slabThudDur: 0.18, slabThudVol: 0.06, slabThudStartSec: 0.15, slabThudStepSec: 0.14,
    humFreq: 55, humDur: 0.7, humVol: 0.035, humDelaySec: 0.3,
    grindFrom: 800, grindTo: 300, grindDur: 0.4, grindVol: 0.03, grindDelaySec: 0.35, grindAttackSec: 0.1, // lowpass stone grinding
    tailFrom: 1100, tailTo: 500, tailQ: 1.6, tailDur: 0.5, tailVol: 0.02, tailDelaySec: 0.85, tailAttackSec: 0.15, // mineral resonance
  },
  earthAegis: { // Skill 3 — Earth-Spirit Aegis (~1.6s): groan → rising slab locks → warm hum chord → dome shimmer tail
    groanFrom: 180, groanTo: 110, groanDur: 0.45, groanVol: 0.05, groanAttackSec: 0.1, // lowpass
    slabTicks: 4, slabFrom: 1200, slabTo: 2000, slabQ: 1.3, slabDur: 0.14, slabVol: 0.065, slabStartSec: 0.12, slabStepSec: 0.13,
    slabThudFrom: 140, slabThudTo: 55, slabThudDur: 0.2, slabThudVol: 0.055, slabThudStartSec: 0.12, slabThudStepSec: 0.13,
    chordNotes: [196, 294, 392], chordDur: 1.0, chordVol: 0.024, chordDelaySec: 0.35, chordStepSec: 0.05,
    humFreq: 98, humDur: 0.9, humVol: 0.03, humDelaySec: 0.3,
    shimmerTicks: 4, shimmerFreq: 3200, shimmerDur: 0.05, shimmerVol: 0.016, shimmerStartSec: 0.55, shimmerStepSec: 0.16,
    tailFrom: 900, tailTo: 400, tailQ: 1.2, tailDur: 0.6, tailVol: 0.018, tailDelaySec: 1.0, tailAttackSec: 0.2, // mineral resonance tail
  },
  golemAwakening: { // Ult — Colossal Golem Awakening (~2.6s): rumble rise → hush ~0.45s → eruption at quake frame 0.5s → landslide/canyon tail
    riseFrom: 120, riseTo: 300, riseDur: 0.45, riseVol: 0.08, riseAttackSec: 0.15, // lowpass subterranean rumble
    riseToneFrom: 65, riseToneTo: 98, riseToneDur: 0.45, riseToneVol: 0.07,
    chirpTicks: 4, chirpFreq: 2800, chirpDur: 0.05, chirpVol: 0.028, chirpStartSec: 0.18, chirpStepSec: 0.07, // Pebble echo-chirp
    grindFrom: 600, grindTo: 1600, grindQ: 0.9, grindDur: 0.4, grindVol: 0.05, grindAttackSec: 0.12, // stone-grinding crescendo
    boomSubFrom: 105, boomSubTo: 28, boomSubDur: 1.0, boomSubVol: 0.15, boomSubDelaySec: 0.5,
    crackFrom: 2000, crackTo: 500, crackQ: 1.0, crackDur: 0.35, crackVol: 0.12, crackDelaySec: 0.5,
    thumpFrom: 1100, thumpTo: 100, thumpDur: 0.9, thumpVol: 0.12, thumpDelaySec: 0.5, // lowpass bass shockwave
    slideFrom: 900, slideTo: 250, slideQ: 0.8, slideDur: 0.8, slideVol: 0.07, slideDelaySec: 0.6, slideAttackSec: 0.15, // landslide
    boulderTicks: 5, boulderFrom: 300, boulderTo: 120, boulderDur: 0.12, boulderVol: 0.05, boulderStartSec: 0.85, boulderStepSec: 0.16, boulderPans: [-0.45, 0.4, -0.25, 0.3, 0],
    canyonFrom: 500, canyonTo: 140, canyonDur: 0.9, canyonVol: 0.05, canyonDelaySec: 1.3, canyonAttackSec: 0.25, // lowpass echoing canyon rumble
    gravelTicks: 6, gravelFreq: 1800, gravelDur: 0.04, gravelVol: 0.02, gravelStartSec: 1.5, gravelStepSec: 0.12,
    tailFrom: 60, tailTo: 30, tailDur: 0.8, tailVol: 0.05, tailDelaySec: 1.6,
    voiceDelaySec: 0.48, // the ult line lands on the eruption (quake frame ~0.5s)
  },
};

/**
 * ── VEXA SFX TUNING SPEC ─────────────────────────────────────────────────
 * Layered shadow recipes per the Vexa sound-design sheet (start → peak →
 * tail, seconds; volumes pre-master). Grim's presence is voiced by short
 * shadow-chitter/shriek tick layers. Her ult detonates screen-wide at
 * cast, so the sheet's build-up compresses to a quick swell with the
 * detonation (and voice line) at ~0.15s.
 */
export const VEXA_SFX = {
  hexDart: { // basic attack: dark-glass hex dart (ping + tick + body)
    pingFrom: 880, pingTo: 520, pingDur: 0.08, pingVol: 0.02,
    tickFreq: 3600, tickDur: 0.04, tickVol: 0.016, tickDelaySec: 0.01,
    bodyFrom: 240, bodyTo: 140, bodyDur: 0.07, bodyVol: 0.028,
  },
  shadowBlink: { // Skill 1 — Shadow Blink (~0.9s): whisper whoosh + crackle → warp snap → decoy chime → smoky hiss
    whooshFrom: 900, whooshTo: 2400, whooshQ: 1.1, whooshDur: 0.18, whooshVol: 0.05, whooshAttackSec: 0.05,
    crackleTicks: 4, crackleFreq: 4800, crackleDur: 0.03, crackleVol: 0.018, crackleStartSec: 0.02, crackleStepSec: 0.04, // highpass
    chitterTicks: 2, chitterFreq: 3000, chitterDur: 0.05, chitterVol: 0.02, chitterStartSec: 0.05, chitterStepSec: 0.07, // Grim chitter
    warpFrom: 720, warpTo: 160, warpDur: 0.22, warpVol: 0.04, warpDelaySec: 0.12,
    snapFrom: 1400, snapTo: 4200, snapQ: 1.6, snapDur: 0.14, snapVol: 0.055, snapDelaySec: 0.12,
    chimeNotes: [1568, 2093], chimeDur: 0.25, chimeVol: 0.016, chimeDelaySec: 0.2, chimeStepSec: 0.04,
    hissFreq: 5000, hissDur: 0.5, hissVol: 0.02, hissDelaySec: 0.45, hissAttackSec: 0.12, // highpass smoky tail
  },
  crescentSweep: { // Skill 2 — Crescent Sweep (~1.3s): void groan → crescent slash → claw snare ticks → hex chime → whisper tail
    groanFrom: 200, groanTo: 90, groanDur: 0.5, groanVol: 0.06, groanAttackSec: 0.1, // lowpass
    groanToneFrom: 98, groanToneTo: 55, groanToneDur: 0.45, groanToneVol: 0.05,
    slashFrom: 2600, slashTo: 700, slashQ: 1.3, slashDur: 0.3, slashVol: 0.09, slashDelaySec: 0.1,
    clawTicks: 5, clawFrom: 1800, clawTo: 900, clawQ: 1.8, clawDur: 0.07, clawVol: 0.04, clawStartSec: 0.25, clawStepSec: 0.1, clawPans: [-0.35, 0.3, -0.25, 0.25, 0],
    lockFrom: 180, lockTo: 70, lockDur: 0.3, lockVol: 0.06, lockDelaySec: 0.45,
    lockNoiseFrom: 600, lockNoiseTo: 200, lockNoiseDur: 0.25, lockNoiseVol: 0.05, lockNoiseDelaySec: 0.45, // lowpass
    hexChime: 1318, hexChimeDur: 0.3, hexChimeVol: 0.018, hexChimeDelaySec: 0.5,
    whisperFrom: 1600, whisperTo: 800, whisperQ: 0.9, whisperDur: 0.6, whisperVol: 0.02, whisperDelaySec: 0.7, whisperAttackSec: 0.2, whisperPan: 0.2,
  },
  hallOfMirrors: { // Skill 3 — Hall of Mirrors (~1.6s): suction swell → splitting mirror chimes (panning) → decoy lock → shimmer tail
    swellFrom: 500, swellTo: 2600, swellQ: 1.2, swellDur: 0.3, swellVol: 0.05, swellAttackSec: 0.18,
    splitNotes: [1108, 1396, 1661, 2093], splitDur: 0.3, splitVol: 0.018, splitDelaySec: 0.15, splitStepSec: 0.06, splitPans: [-0.4, -0.15, 0.15, 0.4],
    humFreq: 110, humDur: 0.8, humVol: 0.02, humDelaySec: 0.25,
    echoTicks: 4, echoFreq: 5200, echoDur: 0.05, echoVol: 0.016, echoStartSec: 0.4, echoStepSec: 0.12, echoPans: [-0.3, 0.3, -0.2, 0.2], // highpass mirror echoes
    lockFrom: 880, lockDur: 0.25, lockVol: 0.02, lockDelaySec: 0.55,
    lock2From: 1320, lock2Dur: 0.3, lock2Vol: 0.014, lock2DelaySec: 0.6,
    shimmerFreq: 4800, shimmerDur: 0.6, shimmerVol: 0.016, shimmerDelaySec: 0.9, shimmerAttackSec: 0.25, // highpass tail
  },
  phantomEclipse: { // Ult — Phantom Eclipse (~2.8s): Grim shriek → gravity swell → void detonation + bell → drone/whisper tail
    shriekTicks: 3, shriekFrom: 3200, shriekTo: 1800, shriekQ: 2.4, shriekDur: 0.12, shriekVol: 0.035, shriekStartSec: 0.0, shriekStepSec: 0.07, // Grim echo-shriek chirps
    swellFrom: 400, swellTo: 1800, swellQ: 1.0, swellDur: 0.18, swellVol: 0.07, swellAttackSec: 0.08,
    boomSubFrom: 100, boomSubTo: 26, boomSubDur: 1.1, boomSubVol: 0.15, boomDelaySec: 0.15,
    crackFrom: 2600, crackTo: 500, crackQ: 1.0, crackDur: 0.35, crackVol: 0.12, crackDelaySec: 0.15,
    bellNotes: [196, 294, 392], bellDur: 1.6, bellVol: 0.03, bellDelaySec: 0.15, bellStepSec: 0.02, // dark cathedral toll
    roarFrom: 800, roarTo: 2400, roarQ: 0.9, roarDur: 0.9, roarVol: 0.08, roarDelaySec: 0.15, roarAttackSec: 0.05,
    droneFreq: 55, droneDur: 1.4, droneVol: 0.05, droneDelaySec: 1.2,
    washFrom: 1200, washTo: 400, washQ: 0.8, washDur: 1.2, washVol: 0.03, washDelaySec: 1.4, washAttackSec: 0.4,
    whisperTicks: 5, whisperFreq: 5000, whisperDur: 0.06, whisperVol: 0.018, whisperStartSec: 1.6, whisperStepSec: 0.22, whisperPans: [-0.35, 0.3, -0.2, 0.25, 0], // highpass ghost whispers
    voiceDelaySec: 0.15, // the ult line lands on the detonation
  },
};

/**
 * ── HANA SFX TUNING SPEC ─────────────────────────────────────────────────
 * Layered lunar-sakura recipes per Hana's sound-design sheet, locked to
 * her code hit frames (start → peak → tail, seconds; volumes
 * pre-master): snare snap at 0.14s, ribbon slice at 0.12s, blink burst
 * at 0.08s; the ult's cyclone peak sits inside its 0.2–1.05s active
 * window with the voice line landing at 0.2s.
 */
export const HANA_SFX = {
  petalBolt: { // basic attack: wooden staff flick + bead clink + petal zing + sparkle
    flickFrom: 180, flickTo: 90, flickDur: 0.08, flickVol: 0.045,
    flickNoiseFreq: 900, flickNoiseDur: 0.06, flickNoiseVol: 0.035,
    clinkNotes: [3200, 3800], clinkDur: 0.05, clinkVol: 0.012, clinkStepSec: 0.02,
    zingFrom: 3000, zingTo: 5200, zingQ: 2.0, zingDur: 0.14, zingVol: 0.035, zingAttackSec: 0.02,
    sparkFrom: 1568, sparkTo: 2093, sparkDur: 0.12, sparkVol: 0.014, sparkDelaySec: 0.03,
  },
  blossomSnare: { // Skill 1 — Blossom Snare (~1.05s): staff tap 0.0s → bloom chime → snare snap at hit 0.14s → harp chord → tether fade
    tapFrom: 180, tapTo: 90, tapDur: 0.08, tapVol: 0.06,
    tapNoiseFreq: 700, tapNoiseDur: 0.06, tapNoiseVol: 0.05,
    bloomNotes: [1318, 1760], bloomDur: 0.3, bloomVol: 0.016, bloomDelaySec: 0.02, bloomStepSec: 0.04,
    snapFrom: 2400, snapTo: 900, snapQ: 1.4, snapDur: 0.18, snapVol: 0.08, snapDelaySec: 0.14, // hit frame
    snapToneFrom: 520, snapToneTo: 260, snapToneDur: 0.15, snapToneVol: 0.04, snapToneDelaySec: 0.14,
    wrapTicks: 4, wrapFrom: 3200, wrapTo: 1800, wrapQ: 1.8, wrapDur: 0.07, wrapVol: 0.03, wrapStartSec: 0.18, wrapStepSec: 0.09, wrapPans: [-0.3, 0.3, -0.2, 0.2],
    chordNotes: [523, 659, 784], chordDur: 0.5, chordVol: 0.02, chordDelaySec: 0.2, chordStepSec: 0.03,
    tetherFreq: 196, tetherDur: 0.7, tetherVol: 0.018, tetherDelaySec: 0.3,
    fadeFreq: 4800, fadeDur: 0.5, fadeVol: 0.016, fadeDelaySec: 0.6, fadeAttackSec: 0.15, // highpass arcane tether fade
  },
  starfallRibbon: { // Skill 2 — Starfall Ribbon (~1.15s): moon shimmer → ribbon slice at hit 0.12s → cascading star bells → stardust + bead tinkle
    shimNotes: [2093, 2637], shimDur: 0.25, shimVol: 0.014, shimStepSec: 0.03,
    swishFrom: 1800, swishTo: 3400, swishQ: 1.2, swishDur: 0.18, swishVol: 0.05, swishAttackSec: 0.03,
    sliceFrom: 3200, sliceTo: 1200, sliceQ: 1.3, sliceDur: 0.25, sliceVol: 0.09, sliceDelaySec: 0.12, // hit frame
    sliceToneFrom: 880, sliceToneTo: 440, sliceToneDur: 0.2, sliceToneVol: 0.03, sliceToneDelaySec: 0.12,
    bellNotes: [2637, 3136, 3520, 4186, 4699], bellDur: 0.12, bellVol: 0.012, bellStartSec: 0.14, bellStepSec: 0.08, bellPans: [-0.3, 0.3, -0.2, 0.2, 0],
    dustFreq: 5600, dustDur: 0.6, dustVol: 0.018, dustDelaySec: 0.5, dustAttackSec: 0.15, // highpass stardust trail
    tinkleTicks: 3, tinkleFreq: 4200, tinkleDur: 0.05, tinkleVol: 0.014, tinkleStartSec: 0.55, tinkleStepSec: 0.15, // highpass bead tinkle
  },
  dreamstepBloom: { // Skill 3 — Dreamstep Bloom (~0.85s): instant chime blink → petal burst at hit 0.08s → lunar ping → echo tail
    blinkFrom: 2637, blinkDur: 0.18, blinkVol: 0.02,
    blinkNoiseFreq: 6000, blinkNoiseDur: 0.08, blinkNoiseVol: 0.03, // highpass instant transient
    flutterFrom: 1200, flutterTo: 2400, flutterQ: 1.2, flutterDur: 0.12, flutterVol: 0.03, flutterAttackSec: 0.02,
    burstFrom: 2600, burstTo: 1400, burstQ: 1.3, burstDur: 0.2, burstVol: 0.06, burstDelaySec: 0.08, // hit frame
    pingFrom: 3136, pingTo: 3520, pingDur: 0.3, pingVol: 0.02, pingDelaySec: 0.08,
    petalTicks: 4, petalFreq: 3600, petalDur: 0.05, petalVol: 0.02, petalStartSec: 0.12, petalStepSec: 0.07, petalPans: [-0.35, 0.35, -0.2, 0.2],
    echoFrom: 1800, echoTo: 900, echoQ: 0.9, echoDur: 0.45, echoVol: 0.016, echoDelaySec: 0.4, echoAttackSec: 0.15, echoPan: 0.15,
  },
  thousandPetal: { // Ult — Thousand-Petal Eclipse (~2.0s): lunar bell → lotus swell → cyclone peak inside 0.2–1.05s active window → night-breeze tail
    bellFrom: 784, bellDur: 0.9, bellVol: 0.025,
    bell2From: 1175, bell2Dur: 0.8, bell2Vol: 0.016, bell2DelaySec: 0.02,
    swellFrom: 700, swellTo: 2000, swellQ: 1.0, swellDur: 0.25, swellVol: 0.05, swellAttackSec: 0.08,
    roarFrom: 1000, roarTo: 2800, roarQ: 0.8, roarDur: 0.85, roarVol: 0.09, roarDelaySec: 0.2, roarAttackSec: 0.03,
    subFrom: 98, subTo: 49, subDur: 0.8, subVol: 0.07, subDelaySec: 0.2,
    arpNotes: [659, 784, 988, 1175, 1318, 1568], arpDur: 0.35, arpVol: 0.016, arpDelaySec: 0.25, arpStepSec: 0.05,
    healNotes: [1318, 1760], healDur: 0.6, healVol: 0.018, healDelaySec: 0.35, healStepSec: 0.08,
    stormTicks: 6, stormFrom: 3400, stormTo: 1800, stormQ: 1.5, stormDur: 0.09, stormVol: 0.03, stormStartSec: 0.3, stormStepSec: 0.11, stormPans: [-0.4, 0.4, -0.3, 0.3, -0.15, 0.15],
    breezeFrom: 1500, breezeTo: 700, breezeQ: 0.8, breezeDur: 0.9, breezeVol: 0.03, breezeDelaySec: 1.1, breezeAttackSec: 0.3,
    templeNotes: [2093, 2637, 3136, 2637], templeDur: 0.25, templeVol: 0.014, templeStartSec: 1.25, templeStepSec: 0.18,
    driftTicks: 4, driftFreq: 5200, driftDur: 0.06, driftVol: 0.016, driftStartSec: 1.3, driftStepSec: 0.14, // highpass drifting petals
    voiceDelaySec: 0.2, // the ult line lands as the cyclone peaks (active window opens)
  },
};


/**
 * ── JORUX SFX TUNING SPEC ─────────────────────────────────────────────────
 * The Azure Dragon Fist: azure dragonfire per the Jorux sound sheet.
 * Timings are start→peak→tail in seconds, volumes pre-master gain. Skill ids
 * are unchanged (sigilSpread/rubyLance/crimsonSwap/scarletStarfall); display
 * names are the new kit. coreExplode fires from the runtime effect sync on
 * detonation (like other heroes' one-shot impact sounds); ignition is the
 * Azure Overdrive passive proc, triggered when the stack passive lands.
 */
export const JORUX_SFX = {
  coreCast: { // S1 Azure Dragon Sphere (~0.6s): flame suction -> compressed launch
    suctionFrom: 420, suctionTo: 2600, suctionQ: 2.2, suctionDur: 0.15, suctionVol: 0.09, suctionAttackSec: 0.02,
    chargeFrom: 170, chargeTo: 540, chargeDur: 0.15, chargeVol: 0.05, chargeReverb: 0.2,
    launchFrom: 1500, launchTo: 260, launchQ: 1.1, launchDur: 0.38, launchVol: 0.11, launchDelaySec: 0.15, launchAttackSec: 0.01,
    bodyFrom: 210, bodyTo: 62, bodyDur: 0.34, bodyVol: 0.09,
    subFrom: 84, subTo: 45, subDur: 0.4, subVol: 0.07,
    emberTicks: 4, emberFreq: 3200, emberStepFreq: 500, emberDur: 0.05, emberQ: 3.0, emberVol: 0.035, emberStartSec: 0.3, emberStepSec: 0.06,
  },
  coreExplode: { // S1 starburst detonation (~0.5s)
    crackDur: 0.07, crackFreq: 5200, crackQ: 1.2, crackVol: 0.14,
    snapFrom: 160, snapTo: 60, snapDur: 0.1, snapVol: 0.06,
    subFrom: 124, subTo: 30, subDur: 0.45, subVol: 0.16,
    bodyDur: 0.42, bodyFrom: 900, bodyTo: 160, bodyQ: 0.8, bodyVol: 0.12, bodyAttackSec: 0.005,
    emberTicks: 5, emberFreq: 3600, emberStepFreq: 420, emberDur: 0.06, emberQ: 3.2, emberVol: 0.04, emberStartSec: 0.06, emberStepSec: 0.07,
  },
  rush: { // S2 Coiling Dragon Rush (~0.55s)
    whooshFrom: 380, whooshTo: 3400, whooshQ: 1.3, whooshDur: 0.3, whooshVol: 0.12, whooshAttackSec: 0.015,
    tailFrom: 3000, tailTo: 500, tailQ: 1.1, tailDur: 0.26, tailVol: 0.07, tailDelaySec: 0.06, tailAttackSec: 0.01,
    bodyFrom: 150, bodyTo: 55, bodyDur: 0.22, bodyVol: 0.05, bodyDelaySec: 0.05,
    pillarTicks: 5, pillarFreq: 2100, pillarStepFreq: 260, pillarQ: 1.6, pillarDur: 0.12, pillarVol: 0.075, pillarStartSec: 0.12, pillarStepSec: 0.09, pillarTo: 700, pillarAttackSec: 0.008,
    thumpFrom: 170, thumpStepFrom: 18, thumpTo: 70, thumpDur: 0.14, thumpVol: 0.055,
  },
  roar: { // S3 Tri-Dragon Barrage (~0.9s): three panned growls + flame wall
    growlFreqs: [96, 118, 86], growlPans: [-0.65, 0, 0.65], growlDur: 0.72, growlVol: 0.1, growlStepSec: 0.045, growlReverb: 0.25,
    breathFrom: 1500, breathStepFreq: 220, breathTo: 420, breathQ: 1.4, breathDur: 0.66, breathVol: 0.075, breathAttackSec: 0.03,
    wallFrom: 520, wallTo: 1900, wallQ: 0.8, wallDur: 0.85, wallVol: 0.11, wallDelaySec: 0.02, wallAttackSec: 0.12,
    washFrom: 2400, washTo: 700, washQ: 0.9, washDur: 0.6, washVol: 0.06, washDelaySec: 0.05, washAttackSec: 0.05,
  },
  comet: { // the dragon's dive whistle (Phase 2, cast 0.4s -> touchdown 0.76s)
    whistleFrom: 1550, whistleQ: 2.4, whistleDur: 0.36, whistleVol: 0.05, whistleAttackSec: 0.01,
    diveRatio: 0.92, diveTo: 240, diveDur: 0.3, diveVol: 0.045,
    diveStartSec: 0.4,
  },
  surge: { // ult climax (~0.8s, on dive landing): sub rumble -> colossal roar -> inferno sweep
    rumbleFrom: 56, rumbleTo: 27, rumbleDur: 1.5, rumbleVol: 0.13, rumbleReverb: 0.2,
    roarFrom: 72, roarTo: 38, roarDur: 1.3, roarVol: 0.1, roarDelaySec: 0.05, roarReverb: 0.3,
    sweepFrom: 2100, sweepTo: 260, sweepQ: 0.9, sweepDur: 1.35, sweepVol: 0.11, sweepDelaySec: 0.05, sweepAttackSec: 0.09,
    washFrom: 480, washTo: 150, washQ: 0.7, washDur: 1.1, washVol: 0.12, washDelaySec: 0.1, washAttackSec: 0.06,
    atSec: 0.8,
  },
  ignition: { // Azure Overdrive passive proc (~0.5s): rune-seal chime -> flame pillar
    chimeNotes: [1975, 2637, 3136], chimeDurs: [0.32, 0.26, 0.2], chimeVols: [0.07, 0.05, 0.035], chimeStepSec: 0.05, chimeReverb: 0.3,
    pingFreq: 6200, pingQ: 2.4, pingDur: 0.08, pingVol: 0.07,
    pillarFrom: 320, pillarTo: 2200, pillarQ: 1.3, pillarDur: 0.38, pillarVol: 0.11, pillarDelaySec: 0.08, pillarAttackSec: 0.02,
    thumpFrom: 96, thumpTo: 44, thumpDur: 0.34, thumpVol: 0.09, thumpDelaySec: 0.08,
  },
};

/**
 * ── EVENT STING TUNING SPEC ──────────────────────────────────────────────
 * FIGHT / VICTORY / DEFEAT moment stingers (synthesized, UI-gain routed):
 * fight = stage-enter unsheathe → war drum + gong layers; victory = sub
 * thump → rising D-major arp → chord bloom + sparkle; defeat = sub drop →
 * descending minor notes → low wash + final toll. Hero voice lines keep
 * their existing slots (battleStart at enter, victory/death at the result
 * hook); these stings sit under them.
 */
export const EVENT_STING_SFX = {
  fight: { // battle start (~1.1s): unsheathe (playStageEnter) → drum + gong
    drumSubFrom: 98, drumSubTo: 49, drumSubDur: 0.55, drumSubVol: 0.1, drumDelaySec: 0.12,
    drumNoiseFreq: 420, drumNoiseDur: 0.3, drumNoiseVol: 0.05, drumNoiseDelaySec: 0.12, // lowpass
    gongNotes: [196, 293.66, 587.33], gongDur: 0.95, gongVol: 0.03, gongDelaySec: 0.14, gongStepSec: 0.03,
    tensionFrom: 800, tensionTo: 2400, tensionQ: 1.2, tensionDur: 0.55, tensionVol: 0.022, tensionDelaySec: 0.05, tensionAttackSec: 0.2,
    pingFreq: 1174.66, pingDur: 0.5, pingVol: 0.018, pingDelaySec: 0.3,
  },
  victory: { // run won (~1.6s): thump → rising arp → chord bloom + sparkle
    thumpFrom: 132, thumpTo: 44, thumpDur: 0.35, thumpVol: 0.12,
    riseNotes: [587.33, 739.99, 880, 1174.66], riseDur: 0.7, riseVol: 0.042, riseDelaySec: 0.05, riseStepSec: 0.09,
    chordNotes: [587.33, 739.99, 880], chordDur: 1.1, chordVol: 0.04, chordDelaySec: 0.45, chordStepSec: 0.04,
    sparkleFrom: 4200, sparkleTo: 6400, sparkleDur: 0.9, sparkleVol: 0.022, sparkleDelaySec: 0.3, sparkleAttackSec: 0.3, // highpass
  },
  defeat: { // run lost (~2.6s): sub drop → descending notes → wash + toll
    dropFrom: 110, dropTo: 36, dropDur: 1.2, dropVol: 0.06,
    fallNotes: [392, 311.13, 261.63, 196], fallDur: 0.8, fallVol: 0.032, fallDelaySec: 0.05, fallStepSec: 0.22,
    washFrom: 900, washTo: 220, washDur: 1.4, washVol: 0.03, washDelaySec: 0.1, washAttackSec: 0.25, // lowpass
    tollFreq: 65.41, tollDur: 1.6, tollVol: 0.045, tollDelaySec: 0.95,
  },
};


/**
 * ── CONTINUOUS BASIC COMBO SPEC ──────────────────────────────────────────
 * Per-hero 3-hit rhythmic basic combos + heavy finisher tiers (user sheet):
 * hit durations ~0.15–0.38s (Theo heaviest, Zeko snappiest), heavy
 * 0.40–0.58s. Layers are optional per tier; `totalDur` bounds the
 * polyphony registry (max 3 overlapping basic groups per hero, 40ms
 * steal fade). Micro-pitch jitter ±5.5% is applied in playBasicLayer.
 * Basics match skills in the mix: skillBoost (SKILL_SFX_GAIN) applies
 * inside playBasicSynth into the shared compressor bus.
 */
/** Dash whoosh (~0.24s): cloth snap → bandpass air-rush swell → highpass hiss tail + soft motion tone. */
export const DASH_SFX = {
  snapFreq: 900, snapDur: 0.03, snapVol: 0.03,
  rushFrom: 500, rushTo: 2800, rushQ: 1.6, rushDur: 0.22, rushVol: 0.075, rushAttackSec: 0.035,
  hissFreq: 4200, hissDur: 0.18, hissVol: 0.02, hissDelaySec: 0.02, hissAttackSec: 0.06, // highpass air tail
  toneFrom: 240, toneTo: 620, toneDur: 0.16, toneVol: 0.02,
};

/** Jump stomp: planted-foot take-off thud + landing ground thud. */
export const JUMP_STOMP_SFX = {
  // take-off push-off: sine thud drop + lowpass scuff + toe-scrape tick
  takeoffSubFrom: 130, takeoffSubTo: 48, takeoffSubDur: 0.13, takeoffSubVol: 0.14,
  takeoffNoiseFreq: 520, takeoffNoiseDur: 0.09, takeoffNoiseVol: 0.09,
  takeoffTickFreq: 2600, takeoffTickDur: 0.03, takeoffTickVol: 0.035,
  takeoffBodyFrom: 210, takeoffBodyTo: 90, takeoffBodyDur: 0.09, takeoffBodyVol: 0.05,
  // landing: deeper sine thud + lowpass impact + delayed crunch
  landSubFrom: 105, landSubTo: 36, landSubDur: 0.18, landSubVol: 0.17,
  landNoiseFreq: 340, landNoiseDur: 0.13, landNoiseVol: 0.11,
  landCrunchFreq: 1800, landCrunchDur: 0.05, landCrunchVol: 0.04, landCrunchDelaySec: 0.015,
  landBodyFrom: 170, landBodyTo: 70, landBodyDur: 0.11, landBodyVol: 0.055,
};

/** Terrifying boss roar (~1.1s): chest inhale -> guttural tremolo growl + detuned clipped sub-stack -> breathy BP body + screech partials -> sub tail boom. */
export const BOSS_ROAR_SFX = {
  inhaleDur: 0.16, inhaleVol: 0.035,
  growlFrom: 110, growlTo: 36, growlDur: 0.95, growlVol: 0.075, growlTremHz: 13,
  stackFreqs: [55, 58.27, 82.41, 110], stackDur: 0.9, stackVol: 0.05,
  subFrom: 55, subTo: 29, subDur: 1.05, subVol: 0.16, subDelaySec: 0.08,
  rumbleFreq: 95, rumbleDur: 0.9, rumbleVol: 0.06,
  breathFrom: 300, breathMid: 900, breathTo: 250, breathDur: 0.85, breathVol: 0.055,
  screechFrom: 740, screechTo: 480, screechDur: 0.45, screechDelaySec: 0.1, screechVol: 0.022,
  tailFrom: 72, tailTo: 26, tailDur: 0.7, tailDelaySec: 0.55, tailVol: 0.16,
};

/** Lumi arrow shot: bowstring release snap -> launch whoosh -> travelling whistle over the flight. */
export const ARROW_SHOT_SFX = {
  snapFreq: 1900, snapDur: 0.035, snapVol: 0.05,
  creakFrom: 300, creakTo: 170, creakDur: 0.06, creakVol: 0.03,
  launchFrom: 650, launchTo: 2400, launchDur: 0.14, launchVol: 0.055, launchAttackSec: 0.012, launchDelaySec: 0.01,
  flyFrom: 950, flyMid: 2300, flyTo: 800, flyDur: 0.32, flyVol: 0.038, flyDelaySec: 0.03,
  whistleFrom: 1900, whistleTo: 950, whistleDur: 0.26, whistleVol: 0.013, whistleDelaySec: 0.04,
};

/** Lumi ult arrow rain (Celestial Soul Weaver frames 4-7): descending whistle volleys + impact patter, frame-8 sunburst EXPLOSION. */
export const ARROW_RAIN_SFX = {
  volleyFrom: 2600, volleyTo: 750, volleyDur: 0.3, volleyVol: 0.04, volleyDelays: [0.33, 0.42, 0.5, 0.58],
  whistleFrom: 2100, whistleTo: 750, whistleDur: 0.28, whistleVol: 0.012,
  impactDelaySec: 0.18, impactFreq: 3200, impactVol: 0.02, thudFrom: 200, thudTo: 80, thudVol: 0.02,
  burstDelaySec: 0.67,
  boomFrom: 135, boomTo: 28, boomDur: 0.9, boomVol: 0.24,
  blastFrom: 4200, blastTo: 110, blastDur: 0.85, blastVol: 0.22,
  whooshFrom: 300, whooshMid: 2200, whooshTo: 350, whooshDur: 0.55, whooshVol: 0.07,
  rumbleFreq: 130, rumbleTo: 55, rumbleDur: 0.8, rumbleVol: 0.07,
  crackleFreq: 3800, crackleVol: 0.035,
};

interface BasicHitSpec {
  whooshFrom?: number; whooshTo?: number; whooshQ?: number; whooshDur?: number;
  whooshVol?: number; whooshDelaySec?: number; whooshAttackSec?: number;
  whooshFilter?: BiquadFilterType; whooshMidFreq?: number; whooshMidFrac?: number;
  bodyFrom?: number; bodyTo?: number; bodyDur?: number; bodyVol?: number; bodyType?: OscillatorType;
  subFrom?: number; subTo?: number; subDur?: number; subVol?: number; subDelaySec?: number;
  tickFrom?: number; tickTo?: number; tickDur?: number; tickVol?: number; tickDelaySec?: number;
  glissFrom?: number; glissTo?: number; glissDur?: number; glissVol?: number;
  glissType?: OscillatorType; glissDelaySec?: number;
  gliss2From?: number; gliss2To?: number; gliss2Dur?: number; gliss2Vol?: number;
  gliss2Type?: OscillatorType; gliss2DelaySec?: number;
  crackleTicks?: number; crackleFreq?: number; crackleDur?: number; crackleVol?: number;
  crackleStartSec?: number; crackleStepSec?: number; crackleFilter?: BiquadFilterType;
  chimeNotes?: number[]; chimeDur?: number; chimeVol?: number; chimeStepSec?: number; chimeDelaySec?: number;
  fmNotes?: number[]; fmDur?: number; fmVol?: number; fmDelaySec?: number; fmRatio?: number; fmIndex?: number;
  swellNotes?: number[]; swellDur?: number; swellVol?: number; swellDelaySec?: number; swellAttackSec?: number;
  shimmerFreq?: number; shimmerDur?: number; shimmerVol?: number; shimmerDelaySec?: number; shimmerAttackSec?: number;
  bodyClipK?: number;
  gateFreq?: number; gateLfoHz?: number; gateDur?: number; gateVol?: number; gateDelaySec?: number;
  totalDur?: number;
}


export const BASIC_COMBO_SFX: Record<CharacterId, { hit1: BasicHitSpec; hit2: BasicHitSpec; hit3: BasicHitSpec; heavy: BasicHitSpec }> = {
  yuki: { // Ice Katana: plays Ren's basic tiers verbatim at the user's request
    // (generated BASIC_SFX_FILES.yuki files still override per tier when dropped in)
    hit1: { whooshFrom: 300, whooshMidFreq: 1400, whooshMidFrac: 0.45, whooshTo: 200, whooshQ: 2, whooshDur: 0.16, whooshVol: 0.07, whooshAttackSec: 0.02, whooshFilter: 'lowpass', bodyFrom: 160, bodyTo: 55, bodyDur: 0.08, bodyVol: 0.06, bodyType: 'sine', crackleTicks: 6, crackleFreq: 1200, crackleDur: 0.03, crackleVol: 0.018, crackleStartSec: 0.03, crackleStepSec: 0.032, totalDur: 0.24 },
    hit2: { whooshFrom: 350, whooshMidFreq: 1700, whooshMidFrac: 0.45, whooshTo: 220, whooshQ: 2, whooshDur: 0.18, whooshVol: 0.08, whooshAttackSec: 0.02, whooshFilter: 'lowpass', bodyFrom: 150, bodyTo: 52, bodyDur: 0.09, bodyVol: 0.065, bodyType: 'sine', crackleTicks: 7, crackleFreq: 1300, crackleDur: 0.03, crackleVol: 0.02, crackleStartSec: 0.03, crackleStepSec: 0.03, totalDur: 0.28 },
    hit3: { whooshFrom: 300, whooshMidFreq: 2200, whooshMidFrac: 0.4, whooshTo: 180, whooshQ: 2, whooshDur: 0.2, whooshVol: 0.09, whooshAttackSec: 0.02, whooshFilter: 'lowpass', bodyFrom: 140, bodyTo: 48, bodyDur: 0.1, bodyVol: 0.07, bodyType: 'sine', crackleTicks: 8, crackleFreq: 1400, crackleDur: 0.03, crackleVol: 0.022, crackleStartSec: 0.04, crackleStepSec: 0.028, totalDur: 0.32 },
    heavy: { whooshFrom: 250, whooshMidFreq: 2200, whooshMidFrac: 0.4, whooshTo: 160, whooshQ: 1.8, whooshDur: 0.3, whooshVol: 0.11, whooshAttackSec: 0.04, whooshFilter: 'lowpass', bodyFrom: 120, bodyTo: 40, bodyDur: 0.18, bodyVol: 0.07, bodyType: 'sine', bodyClipK: 2.5, subFrom: 110, subTo: 36, subDur: 0.35, subVol: 0.09, subDelaySec: 0.02, crackleTicks: 8, crackleFreq: 1500, crackleDur: 0.035, crackleVol: 0.024, crackleStartSec: 0.06, crackleStepSec: 0.03, shimmerFreq: 6000, shimmerDur: 0.3, shimmerVol: 0.016, shimmerDelaySec: 0.18, shimmerAttackSec: 0.12, totalDur: 0.5 },
  },
  ren: { // Flame Blade v2: 3-point lowpass whoosh (300→peak→200) + sine punch + random-spike crackle
    hit1: { whooshFrom: 300, whooshMidFreq: 1400, whooshMidFrac: 0.45, whooshTo: 200, whooshQ: 2, whooshDur: 0.16, whooshVol: 0.07, whooshAttackSec: 0.02, whooshFilter: 'lowpass', bodyFrom: 160, bodyTo: 55, bodyDur: 0.08, bodyVol: 0.06, bodyType: 'sine', crackleTicks: 6, crackleFreq: 1200, crackleDur: 0.03, crackleVol: 0.018, crackleStartSec: 0.03, crackleStepSec: 0.032, totalDur: 0.24 },
    hit2: { whooshFrom: 350, whooshMidFreq: 1700, whooshMidFrac: 0.45, whooshTo: 220, whooshQ: 2, whooshDur: 0.18, whooshVol: 0.08, whooshAttackSec: 0.02, whooshFilter: 'lowpass', bodyFrom: 150, bodyTo: 52, bodyDur: 0.09, bodyVol: 0.065, bodyType: 'sine', crackleTicks: 7, crackleFreq: 1300, crackleDur: 0.03, crackleVol: 0.02, crackleStartSec: 0.03, crackleStepSec: 0.03, totalDur: 0.28 },
    hit3: { whooshFrom: 300, whooshMidFreq: 2200, whooshMidFrac: 0.4, whooshTo: 180, whooshQ: 2, whooshDur: 0.2, whooshVol: 0.09, whooshAttackSec: 0.02, whooshFilter: 'lowpass', bodyFrom: 140, bodyTo: 48, bodyDur: 0.1, bodyVol: 0.07, bodyType: 'sine', crackleTicks: 8, crackleFreq: 1400, crackleDur: 0.03, crackleVol: 0.022, crackleStartSec: 0.04, crackleStepSec: 0.028, totalDur: 0.32 },
    heavy: { whooshFrom: 250, whooshMidFreq: 2200, whooshMidFrac: 0.4, whooshTo: 160, whooshQ: 1.8, whooshDur: 0.3, whooshVol: 0.11, whooshAttackSec: 0.04, whooshFilter: 'lowpass', bodyFrom: 120, bodyTo: 40, bodyDur: 0.18, bodyVol: 0.07, bodyType: 'sine', bodyClipK: 2.5, subFrom: 110, subTo: 36, subDur: 0.35, subVol: 0.09, subDelaySec: 0.02, crackleTicks: 8, crackleFreq: 1500, crackleDur: 0.035, crackleVol: 0.024, crackleStartSec: 0.06, crackleStepSec: 0.03, shimmerFreq: 6000, shimmerDur: 0.3, shimmerVol: 0.016, shimmerDelaySec: 0.18, shimmerAttackSec: 0.12, totalDur: 0.5 },
  },
  zeko: { // Lightning Dagger v3: razor-sharp high air-cut + metallic edge tick + crisp spark crackle (no laser sawtooth)
    hit1: { whooshFrom: 3400, whooshMidFreq: 6200, whooshMidFrac: 0.32, whooshTo: 950, whooshQ: 2.2, whooshDur: 0.095, whooshVol: 0.085, whooshAttackSec: 0.008, whooshFilter: 'bandpass', tickFrom: 4200, tickTo: 2800, tickDur: 0.024, tickVol: 0.032, bodyFrom: 260, bodyTo: 105, bodyDur: 0.055, bodyVol: 0.048, bodyType: 'triangle', crackleTicks: 3, crackleFreq: 5200, crackleDur: 0.02, crackleVol: 0.018, crackleStartSec: 0.02, crackleStepSec: 0.024, totalDur: 0.16 },
    hit2: { whooshFrom: 3800, whooshMidFreq: 6800, whooshMidFrac: 0.3, whooshTo: 1100, whooshQ: 2.3, whooshDur: 0.1, whooshVol: 0.09, whooshAttackSec: 0.008, whooshFilter: 'bandpass', tickFrom: 4600, tickTo: 3100, tickDur: 0.026, tickVol: 0.036, bodyFrom: 290, bodyTo: 115, bodyDur: 0.06, bodyVol: 0.052, bodyType: 'triangle', crackleTicks: 4, crackleFreq: 5600, crackleDur: 0.02, crackleVol: 0.02, crackleStartSec: 0.018, crackleStepSec: 0.022, totalDur: 0.18 },
    hit3: { whooshFrom: 2800, whooshMidFreq: 5600, whooshMidFrac: 0.35, whooshTo: 700, whooshQ: 1.9, whooshDur: 0.13, whooshVol: 0.1, whooshAttackSec: 0.01, whooshFilter: 'bandpass', tickFrom: 4800, tickTo: 2400, tickDur: 0.032, tickVol: 0.04, bodyFrom: 220, bodyTo: 72, bodyDur: 0.085, bodyVol: 0.065, bodyType: 'sine', bodyClipK: 1.8, crackleTicks: 5, crackleFreq: 4800, crackleDur: 0.024, crackleVol: 0.024, crackleStartSec: 0.025, crackleStepSec: 0.024, shimmerFreq: 5800, shimmerDur: 0.12, shimmerVol: 0.014, shimmerDelaySec: 0.045, shimmerAttackSec: 0.025, totalDur: 0.24 },
    heavy: { glissFrom: 900, glissTo: 2600, glissDur: 0.08, glissVol: 0.018, glissType: 'triangle', whooshFrom: 2400, whooshMidFreq: 5800, whooshMidFrac: 0.28, whooshTo: 380, whooshQ: 1.6, whooshDur: 0.18, whooshVol: 0.11, whooshAttackSec: 0.012, whooshFilter: 'bandpass', whooshDelaySec: 0.075, tickFrom: 4400, tickTo: 2000, tickDur: 0.038, tickVol: 0.045, tickDelaySec: 0.075, bodyFrom: 185, bodyTo: 58, bodyDur: 0.12, bodyVol: 0.072, bodyType: 'sine', bodyClipK: 2.2, subFrom: 125, subTo: 42, subDur: 0.24, subVol: 0.085, subDelaySec: 0.08, crackleTicks: 7, crackleFreq: 4600, crackleDur: 0.026, crackleVol: 0.026, crackleStartSec: 0.09, crackleStepSec: 0.026, shimmerFreq: 5600, shimmerDur: 0.2, shimmerVol: 0.016, shimmerDelaySec: 0.12, shimmerAttackSec: 0.05, totalDur: 0.38 },
  },
  lumi: { // Spirit Bow v3: bowstring release snap + pluck + arrow launch whoosh; spirit FM bell steps C6→D6→G6 (lighter); heavy draw-rise then bigger release
    hit1: { tickFrom: 1500, tickTo: 520, tickDur: 0.03, tickVol: 0.032, bodyFrom: 420, bodyTo: 180, bodyDur: 0.05, bodyVol: 0.055, bodyType: 'triangle', fmNotes: [1046], fmDur: 0.18, fmVol: 0.016, fmDelaySec: 0.02, whooshFrom: 700, whooshTo: 2600, whooshQ: 1.8, whooshDur: 0.12, whooshVol: 0.05, whooshDelaySec: 0.008, whooshAttackSec: 0.01, shimmerFreq: 5000, shimmerDur: 0.14, shimmerVol: 0.01, shimmerDelaySec: 0.03, shimmerAttackSec: 0.05, totalDur: 0.22 },
    hit2: { tickFrom: 1550, tickTo: 540, tickDur: 0.03, tickVol: 0.034, bodyFrom: 430, bodyTo: 185, bodyDur: 0.05, bodyVol: 0.057, bodyType: 'triangle', fmNotes: [1175], fmDur: 0.18, fmVol: 0.017, fmDelaySec: 0.02, whooshFrom: 750, whooshTo: 2800, whooshQ: 1.8, whooshDur: 0.13, whooshVol: 0.054, whooshDelaySec: 0.008, whooshAttackSec: 0.01, shimmerFreq: 5000, shimmerDur: 0.16, shimmerVol: 0.011, shimmerDelaySec: 0.03, shimmerAttackSec: 0.05, totalDur: 0.26 },
    hit3: { tickFrom: 1600, tickTo: 560, tickDur: 0.03, tickVol: 0.036, bodyFrom: 440, bodyTo: 190, bodyDur: 0.055, bodyVol: 0.06, bodyType: 'triangle', fmNotes: [1568], fmDur: 0.2, fmVol: 0.018, fmDelaySec: 0.02, whooshFrom: 800, whooshTo: 3000, whooshQ: 1.8, whooshDur: 0.14, whooshVol: 0.058, whooshDelaySec: 0.008, whooshAttackSec: 0.01, shimmerFreq: 5200, shimmerDur: 0.18, shimmerVol: 0.012, shimmerDelaySec: 0.03, shimmerAttackSec: 0.05, crackleTicks: 2, crackleFreq: 5200, crackleDur: 0.03, crackleVol: 0.01, crackleStartSec: 0.05, crackleStepSec: 0.05, totalDur: 0.3 },
    heavy: { glissFrom: 300, glissTo: 900, glissDur: 0.16, glissVol: 0.03, glissType: 'triangle', tickFrom: 1400, tickTo: 480, tickDur: 0.035, tickVol: 0.045, tickDelaySec: 0.1, bodyFrom: 380, bodyTo: 150, bodyDur: 0.06, bodyVol: 0.04, bodyType: 'triangle', fmNotes: [1046, 1568], fmDur: 0.32, fmVol: 0.02, fmDelaySec: 0.14, whooshFrom: 600, whooshTo: 3200, whooshQ: 1.7, whooshDur: 0.2, whooshVol: 0.07, whooshDelaySec: 0.12, whooshAttackSec: 0.02, shimmerFreq: 5200, shimmerDur: 0.28, shimmerVol: 0.014, shimmerDelaySec: 0.18, shimmerAttackSec: 0.1, totalDur: 0.48 },
  },
  theo: { // Earth-Fist v3: crisp knuckle crack + clipped seismic punch + booming sub + flying granite chips (+ Pebble chirp on hit3)
    hit1: { tickFrom: 2100, tickTo: 720, tickDur: 0.032, tickVol: 0.042, subFrom: 115, subTo: 38, subDur: 0.16, subVol: 0.095, whooshFrom: 720, whooshTo: 180, whooshQ: 1.4, whooshDur: 0.15, whooshVol: 0.072, whooshFilter: 'lowpass', bodyFrom: 185, bodyTo: 58, bodyDur: 0.13, bodyVol: 0.078, bodyType: 'sine', bodyClipK: 1.8, crackleTicks: 3, crackleFreq: 1500, crackleDur: 0.038, crackleVol: 0.028, crackleStartSec: 0.03, crackleStepSec: 0.05, totalDur: 0.3 },
    hit2: { tickFrom: 2300, tickTo: 760, tickDur: 0.034, tickVol: 0.046, subFrom: 108, subTo: 34, subDur: 0.18, subVol: 0.105, whooshFrom: 780, whooshTo: 150, whooshQ: 1.3, whooshDur: 0.17, whooshVol: 0.08, whooshFilter: 'lowpass', bodyFrom: 170, bodyTo: 52, bodyDur: 0.15, bodyVol: 0.086, bodyType: 'sine', bodyClipK: 2.1, crackleTicks: 4, crackleFreq: 1700, crackleDur: 0.04, crackleVol: 0.03, crackleStartSec: 0.03, crackleStepSec: 0.046, totalDur: 0.34 },
    hit3: { tickFrom: 2600, tickTo: 640, tickDur: 0.038, tickVol: 0.052, subFrom: 98, subTo: 28, subDur: 0.24, subVol: 0.125, whooshFrom: 840, whooshTo: 110, whooshQ: 1.3, whooshDur: 0.21, whooshVol: 0.092, whooshFilter: 'lowpass', bodyFrom: 155, bodyTo: 44, bodyDur: 0.19, bodyVol: 0.096, bodyType: 'sine', bodyClipK: 2.4, crackleTicks: 5, crackleFreq: 1950, crackleDur: 0.038, crackleVol: 0.032, crackleStartSec: 0.035, crackleStepSec: 0.04, glissFrom: 680, glissTo: 1180, glissDur: 0.06, glissVol: 0.04, glissType: 'triangle', glissDelaySec: 0.075, totalDur: 0.42 },
    heavy: { glissFrom: 140, glissTo: 360, glissDur: 0.09, glissVol: 0.032, glissType: 'triangle', tickFrom: 2800, tickTo: 580, tickDur: 0.045, tickVol: 0.058, tickDelaySec: 0.075, subFrom: 96, subTo: 26, subDur: 0.48, subVol: 0.15, subDelaySec: 0.075, whooshFrom: 920, whooshTo: 90, whooshQ: 1.2, whooshDur: 0.34, whooshVol: 0.105, whooshDelaySec: 0.08, whooshFilter: 'lowpass', bodyFrom: 145, bodyTo: 40, bodyDur: 0.32, bodyVol: 0.11, bodyType: 'sine', bodyClipK: 2.8, crackleTicks: 7, crackleFreq: 2200, crackleDur: 0.042, crackleVol: 0.036, crackleStartSec: 0.095, crackleStepSec: 0.044, shimmerFreq: 3800, shimmerDur: 0.24, shimmerVol: 0.018, shimmerDelaySec: 0.14, shimmerAttackSec: 0.06, totalDur: 0.58 },
  },
  vexa: { // Shadow Hex Bolt v3: dark mirror flick + falling hex-bolt projectile whistle + eerie FM glass & wisps
    hit1: { whooshFrom: 1200, whooshMidFreq: 2100, whooshMidFrac: 0.3, whooshTo: 340, whooshQ: 2.2, whooshDur: 0.14, whooshVol: 0.08, whooshAttackSec: 0.015, whooshFilter: 'bandpass', glissFrom: 780, glissTo: 260, glissDur: 0.12, glissVol: 0.042, glissType: 'triangle', glissDelaySec: 0.01, tickFrom: 2400, tickTo: 1650, tickDur: 0.03, tickVol: 0.028, swellNotes: [220, 233], swellDur: 0.16, swellVol: 0.022, swellDelaySec: 0.02, swellAttackSec: 0.04, bodyFrom: 240, bodyTo: 110, bodyDur: 0.09, bodyVol: 0.046, crackleTicks: 2, crackleFreq: 3400, crackleDur: 0.028, crackleVol: 0.02, crackleStartSec: 0.03, crackleStepSec: 0.04, crackleFilter: 'highpass', totalDur: 0.24 },
    hit2: { whooshFrom: 1300, whooshMidFreq: 2400, whooshMidFrac: 0.3, whooshTo: 360, whooshQ: 2.4, whooshDur: 0.16, whooshVol: 0.085, whooshAttackSec: 0.015, whooshFilter: 'bandpass', glissFrom: 960, glissTo: 310, glissDur: 0.12, glissVol: 0.044, glissType: 'triangle', glissDelaySec: 0.01, gliss2From: 1180, gliss2To: 440, gliss2Dur: 0.09, gliss2Vol: 0.026, gliss2Type: 'sine', gliss2DelaySec: 0.045, tickFrom: 2800, tickTo: 1800, tickDur: 0.03, tickVol: 0.03, chimeNotes: [988], chimeDur: 0.16, chimeVol: 0.018, chimeDelaySec: 0.035, bodyFrom: 260, bodyTo: 105, bodyDur: 0.1, bodyVol: 0.048, crackleTicks: 3, crackleFreq: 3600, crackleDur: 0.03, crackleVol: 0.022, crackleStartSec: 0.03, crackleStepSec: 0.04, crackleFilter: 'highpass', totalDur: 0.28 },
    hit3: { whooshFrom: 1500, whooshMidFreq: 2900, whooshMidFrac: 0.32, whooshTo: 240, whooshQ: 2.0, whooshDur: 0.19, whooshVol: 0.095, whooshAttackSec: 0.018, whooshFilter: 'bandpass', glissFrom: 620, glissTo: 1180, glissDur: 0.055, glissVol: 0.038, glissType: 'triangle', glissDelaySec: 0.01, gliss2From: 1180, gliss2To: 340, gliss2Dur: 0.14, gliss2Vol: 0.046, gliss2Type: 'sawtooth', gliss2DelaySec: 0.055, fmNotes: [330], fmDur: 0.22, fmVol: 0.026, fmDelaySec: 0.05, fmRatio: 3.0, fmIndex: 2.4, bodyFrom: 220, bodyTo: 82, bodyDur: 0.12, bodyVol: 0.058, crackleTicks: 4, crackleFreq: 3400, crackleDur: 0.032, crackleVol: 0.024, crackleStartSec: 0.03, crackleStepSec: 0.038, crackleFilter: 'highpass', shimmerFreq: 4400, shimmerDur: 0.22, shimmerVol: 0.018, shimmerDelaySec: 0.07, shimmerAttackSec: 0.08, totalDur: 0.34 },
    heavy: { whooshFrom: 2400, whooshMidFreq: 1800, whooshMidFrac: 0.4, whooshTo: 280, whooshQ: 1.4, whooshDur: 0.32, whooshVol: 0.11, whooshAttackSec: 0.08, whooshFilter: 'bandpass', glissFrom: 1100, glissTo: 220, glissDur: 0.26, glissVol: 0.052, glissType: 'triangle', glissDelaySec: 0.08, subFrom: 98, subTo: 32, subDur: 0.34, subVol: 0.095, subDelaySec: 0.1, fmNotes: [294], fmDur: 0.36, fmVol: 0.036, fmDelaySec: 0.11, fmRatio: 3.0, fmIndex: 2.5, bodyFrom: 180, bodyTo: 65, bodyDur: 0.2, bodyVol: 0.06, crackleTicks: 5, crackleFreq: 3600, crackleDur: 0.032, crackleVol: 0.024, crackleStartSec: 0.12, crackleStepSec: 0.042, crackleFilter: 'highpass', shimmerFreq: 5000, shimmerDur: 0.3, shimmerVol: 0.02, shimmerDelaySec: 0.16, shimmerAttackSec: 0.1, totalDur: 0.5 },
  },
  hana: { // Sakura Petal Bolt v3: bright lotus pulse + rising airy petal-bolt zip + sparkling pentatonic chimes
    hit1: { whooshFrom: 1600, whooshMidFreq: 3600, whooshMidFrac: 0.4, whooshTo: 1400, whooshQ: 1.6, whooshDur: 0.15, whooshVol: 0.072, whooshAttackSec: 0.02, whooshFilter: 'bandpass', glissFrom: 1100, glissTo: 2400, glissDur: 0.13, glissVol: 0.04, glissType: 'sine', glissDelaySec: 0.012, bodyFrom: 260, bodyTo: 130, bodyDur: 0.085, bodyVol: 0.05, bodyType: 'triangle', chimeNotes: [1046, 1318], chimeDur: 0.18, chimeVol: 0.026, chimeStepSec: 0.025, chimeDelaySec: 0.02, crackleTicks: 2, crackleFreq: 4400, crackleDur: 0.026, crackleVol: 0.018, crackleStartSec: 0.035, crackleStepSec: 0.04, shimmerFreq: 5400, shimmerDur: 0.16, shimmerVol: 0.015, shimmerDelaySec: 0.04, shimmerAttackSec: 0.04, totalDur: 0.26 },
    hit2: { whooshFrom: 1900, whooshMidFreq: 4200, whooshMidFrac: 0.38, whooshTo: 1600, whooshQ: 1.6, whooshDur: 0.17, whooshVol: 0.078, whooshAttackSec: 0.022, whooshFilter: 'bandpass', glissFrom: 1320, glissTo: 2960, glissDur: 0.14, glissVol: 0.044, glissType: 'sine', glissDelaySec: 0.012, bodyFrom: 280, bodyTo: 135, bodyDur: 0.09, bodyVol: 0.052, bodyType: 'triangle', chimeNotes: [1175, 1568], chimeDur: 0.2, chimeVol: 0.028, chimeStepSec: 0.024, chimeDelaySec: 0.02, fmNotes: [1318], fmDur: 0.18, fmVol: 0.02, fmDelaySec: 0.03, fmRatio: 2.0, fmIndex: 1.8, crackleTicks: 3, crackleFreq: 4800, crackleDur: 0.028, crackleVol: 0.02, crackleStartSec: 0.035, crackleStepSec: 0.038, totalDur: 0.29 },
    hit3: { whooshFrom: 1700, whooshMidFreq: 4600, whooshMidFrac: 0.38, whooshTo: 1200, whooshQ: 1.5, whooshDur: 0.21, whooshVol: 0.088, whooshAttackSec: 0.025, whooshFilter: 'bandpass', glissFrom: 1568, glissTo: 3520, glissDur: 0.16, glissVol: 0.046, glissType: 'sine', glissDelaySec: 0.015, bodyFrom: 240, bodyTo: 95, bodyDur: 0.12, bodyVol: 0.06, bodyType: 'triangle', chimeNotes: [1046, 1318, 1568, 2093], chimeDur: 0.22, chimeVol: 0.03, chimeStepSec: 0.022, chimeDelaySec: 0.02, crackleTicks: 5, crackleFreq: 5200, crackleDur: 0.028, crackleVol: 0.022, crackleStartSec: 0.035, crackleStepSec: 0.035, shimmerFreq: 6000, shimmerDur: 0.22, shimmerVol: 0.018, shimmerDelaySec: 0.055, shimmerAttackSec: 0.05, totalDur: 0.36 },
    heavy: { whooshFrom: 1400, whooshMidFreq: 4800, whooshMidFrac: 0.42, whooshTo: 900, whooshQ: 1.2, whooshDur: 0.3, whooshVol: 0.1, whooshAttackSec: 0.045, whooshFilter: 'bandpass', whooshDelaySec: 0.02, glissFrom: 1760, glissTo: 3951, glissDur: 0.24, glissVol: 0.048, glissType: 'sine', glissDelaySec: 0.03, subFrom: 130, subTo: 48, subDur: 0.28, subVol: 0.07, subDelaySec: 0.04, bodyFrom: 240, bodyTo: 96, bodyDur: 0.18, bodyVol: 0.064, bodyType: 'triangle', chimeNotes: [880, 1175, 1568, 1976], chimeDur: 0.38, chimeVol: 0.034, chimeStepSec: 0.028, chimeDelaySec: 0.02, fmNotes: [1046], fmDur: 0.34, fmVol: 0.026, fmDelaySec: 0.06, fmRatio: 2.0, fmIndex: 1.6, crackleTicks: 6, crackleFreq: 5600, crackleDur: 0.03, crackleVol: 0.024, crackleStartSec: 0.07, crackleStepSec: 0.04, shimmerFreq: 6400, shimmerDur: 0.28, shimmerVol: 0.022, shimmerDelaySec: 0.1, shimmerAttackSec: 0.08, totalDur: 0.52 },
  },
  jorux: { // Scarlet Snap: crisp ruby glass chime + finger-snap rune pop + 3-sigil fan chord
    hit1: { whooshFrom: 1900, whooshMidFreq: 3200, whooshMidFrac: 0.35, whooshTo: 900, whooshQ: 2.2, whooshDur: 0.14, whooshVol: 0.068, whooshAttackSec: 0.014, whooshFilter: 'bandpass', glissFrom: 880, glissTo: 1760, glissDur: 0.11, glissVol: 0.036, glissType: 'sine', glissDelaySec: 0.01, bodyFrom: 240, bodyTo: 110, bodyDur: 0.08, bodyVol: 0.046, bodyType: 'triangle', chimeNotes: [1319, 1976], chimeDur: 0.16, chimeVol: 0.024, chimeStepSec: 0.02, chimeDelaySec: 0.015, crackleTicks: 2, crackleFreq: 4200, crackleDur: 0.024, crackleVol: 0.016, crackleStartSec: 0.025, crackleStepSec: 0.03, totalDur: 0.24 },
    hit2: { whooshFrom: 2100, whooshMidFreq: 3600, whooshMidFrac: 0.34, whooshTo: 980, whooshQ: 2.1, whooshDur: 0.16, whooshVol: 0.072, whooshAttackSec: 0.014, whooshFilter: 'bandpass', glissFrom: 1046, glissTo: 2093, glissDur: 0.12, glissVol: 0.04, glissType: 'sine', glissDelaySec: 0.01, bodyFrom: 260, bodyTo: 118, bodyDur: 0.085, bodyVol: 0.05, bodyType: 'triangle', chimeNotes: [1480, 2217], chimeDur: 0.17, chimeVol: 0.026, chimeStepSec: 0.02, chimeDelaySec: 0.015, crackleTicks: 2, crackleFreq: 4500, crackleDur: 0.024, crackleVol: 0.018, crackleStartSec: 0.025, crackleStepSec: 0.03, totalDur: 0.26 },
    hit3: { whooshFrom: 2400, whooshMidFreq: 4200, whooshMidFrac: 0.32, whooshTo: 650, whooshQ: 1.9, whooshDur: 0.2, whooshVol: 0.084, whooshAttackSec: 0.01, whooshFilter: 'highpass', glissFrom: 1319, glissTo: 2637, glissDur: 0.1, glissVol: 0.042, glissType: 'triangle', glissDelaySec: 0.01, bodyFrom: 220, bodyTo: 72, bodyDur: 0.14, bodyVol: 0.068, bodyType: 'triangle', chimeNotes: [1175, 1760, 2349], chimeDur: 0.22, chimeVol: 0.028, chimeStepSec: 0.024, chimeDelaySec: 0.075, crackleTicks: 4, crackleFreq: 5000, crackleDur: 0.022, crackleVol: 0.024, crackleStartSec: 0.0, crackleStepSec: 0.032, totalDur: 0.34 },
    heavy: { whooshFrom: 1600, whooshMidFreq: 3800, whooshMidFrac: 0.4, whooshTo: 520, whooshQ: 1.3, whooshDur: 0.28, whooshVol: 0.098, whooshAttackSec: 0.035, whooshFilter: 'bandpass', glissFrom: 740, glissTo: 1480, glissDur: 0.22, glissVol: 0.046, glissType: 'triangle', glissDelaySec: 0.02, subFrom: 120, subTo: 42, subDur: 0.28, subVol: 0.078, subDelaySec: 0.04, bodyFrom: 220, bodyTo: 82, bodyDur: 0.18, bodyVol: 0.062, bodyType: 'triangle', chimeNotes: [587, 880, 1175, 1760], chimeDur: 0.36, chimeVol: 0.032, chimeStepSec: 0.026, chimeDelaySec: 0.02, shimmerFreq: 5600, shimmerDur: 0.26, shimmerVol: 0.02, shimmerDelaySec: 0.09, shimmerAttackSec: 0.06, totalDur: 0.48 },
  },
  asta: {
    hit1: { whooshFrom: 1400, whooshMidFreq: 2800, whooshMidFrac: 0.4, whooshTo: 700, whooshQ: 1.4, whooshDur: 0.16, whooshVol: 0.065, whooshAttackSec: 0.025, whooshFilter: 'bandpass', glissFrom: 659, glissTo: 988, glissDur: 0.14, glissVol: 0.035, glissType: 'sine', glissDelaySec: 0.01, subFrom: 150, subTo: 75, subDur: 0.14, subVol: 0.035, subDelaySec: 0.02, bodyFrom: 294, bodyTo: 165, bodyDur: 0.12, bodyVol: 0.032, bodyType: 'triangle', chimeNotes: [659, 988], chimeDur: 0.22, chimeVol: 0.028, chimeStepSec: 0.024, chimeDelaySec: 0.01, shimmerFreq: 5200, shimmerDur: 0.16, shimmerVol: 0.016, shimmerDelaySec: 0.04, shimmerAttackSec: 0.04, totalDur: 0.28 },
    hit2: { whooshFrom: 1600, whooshMidFreq: 3100, whooshMidFrac: 0.4, whooshTo: 760, whooshQ: 1.4, whooshDur: 0.17, whooshVol: 0.068, whooshAttackSec: 0.025, whooshFilter: 'bandpass', glissFrom: 740, glissTo: 1109, glissDur: 0.15, glissVol: 0.036, glissType: 'sine', glissDelaySec: 0.01, subFrom: 155, subTo: 78, subDur: 0.15, subVol: 0.036, subDelaySec: 0.02, bodyFrom: 330, bodyTo: 185, bodyDur: 0.12, bodyVol: 0.034, bodyType: 'triangle', chimeNotes: [740, 1109], chimeDur: 0.24, chimeVol: 0.03, chimeStepSec: 0.024, chimeDelaySec: 0.01, shimmerFreq: 5400, shimmerDur: 0.17, shimmerVol: 0.018, shimmerDelaySec: 0.04, shimmerAttackSec: 0.04, totalDur: 0.3 },
    hit3: { whooshFrom: 1800, whooshMidFreq: 3400, whooshMidFrac: 0.4, whooshTo: 820, whooshQ: 1.3, whooshDur: 0.19, whooshVol: 0.072, whooshAttackSec: 0.025, whooshFilter: 'bandpass', glissFrom: 880, glissTo: 1319, glissDur: 0.16, glissVol: 0.04, glissType: 'sine', glissDelaySec: 0.01, subFrom: 160, subTo: 80, subDur: 0.16, subVol: 0.04, subDelaySec: 0.02, bodyFrom: 392, bodyTo: 220, bodyDur: 0.14, bodyVol: 0.038, bodyType: 'triangle', chimeNotes: [880, 1319, 1760], chimeDur: 0.28, chimeVol: 0.032, chimeStepSec: 0.024, chimeDelaySec: 0.01, shimmerFreq: 5800, shimmerDur: 0.2, shimmerVol: 0.02, shimmerDelaySec: 0.05, shimmerAttackSec: 0.04, totalDur: 0.34 },
    heavy: { whooshFrom: 1500, whooshMidFreq: 3600, whooshMidFrac: 0.4, whooshTo: 600, whooshQ: 1.3, whooshDur: 0.26, whooshVol: 0.088, whooshAttackSec: 0.03, whooshFilter: 'bandpass', glissFrom: 659, glissTo: 1319, glissDur: 0.22, glissVol: 0.044, glissType: 'triangle', glissDelaySec: 0.02, subFrom: 130, subTo: 55, subDur: 0.24, subVol: 0.062, subDelaySec: 0.03, bodyFrom: 262, bodyTo: 110, bodyDur: 0.16, bodyVol: 0.05, bodyType: 'triangle', chimeNotes: [523, 659, 988, 1319], chimeDur: 0.34, chimeVol: 0.034, chimeStepSec: 0.026, chimeDelaySec: 0.02, shimmerFreq: 5600, shimmerDur: 0.26, shimmerVol: 0.022, shimmerDelaySec: 0.07, shimmerAttackSec: 0.05, totalDur: 0.46 },
  },
  gwyn: {
    hit1: { whooshFrom: 900, whooshMidFreq: 1850, whooshMidFrac: 0.35, whooshTo: 310, whooshQ: 1.6, whooshDur: 0.18, whooshVol: 0.074, whooshAttackSec: 0.012, whooshFilter: 'bandpass', tickFrom: 3400, tickTo: 2500, tickDur: 0.03, tickVol: 0.016, tickDelaySec: 0.03, glissFrom: 340, glissTo: 165, glissDur: 0.14, glissVol: 0.036, glissType: 'sawtooth', glissDelaySec: 0.01, subFrom: 110, subTo: 48, subDur: 0.15, subVol: 0.052, subDelaySec: 0.02, bodyFrom: 220, bodyTo: 82, bodyDur: 0.12, bodyVol: 0.042, bodyType: 'triangle', chimeNotes: [440, 659], chimeDur: 0.18, chimeVol: 0.018, chimeStepSec: 0.02, chimeDelaySec: 0.02, shimmerFreq: 2400, shimmerDur: 0.18, shimmerVol: 0.008, shimmerDelaySec: 0.05, shimmerAttackSec: 0.06, totalDur: 0.28 },
    hit2: { whooshFrom: 1050, whooshMidFreq: 2150, whooshMidFrac: 0.35, whooshTo: 340, whooshQ: 1.7, whooshDur: 0.19, whooshVol: 0.078, whooshAttackSec: 0.012, whooshFilter: 'bandpass', tickFrom: 3600, tickTo: 2700, tickDur: 0.03, tickVol: 0.018, tickDelaySec: 0.03, glissFrom: 392, glissTo: 185, glissDur: 0.15, glissVol: 0.038, glissType: 'sawtooth', glissDelaySec: 0.01, subFrom: 115, subTo: 46, subDur: 0.16, subVol: 0.056, subDelaySec: 0.02, bodyFrom: 240, bodyTo: 78, bodyDur: 0.13, bodyVol: 0.045, bodyType: 'triangle', chimeNotes: [494, 740], chimeDur: 0.2, chimeVol: 0.02, chimeStepSec: 0.02, chimeDelaySec: 0.02, shimmerFreq: 2600, shimmerDur: 0.18, shimmerVol: 0.009, shimmerDelaySec: 0.05, shimmerAttackSec: 0.06, totalDur: 0.28 },
    hit3: { whooshFrom: 1100, whooshMidFreq: 3000, whooshMidFrac: 0.38, whooshTo: 260, whooshQ: 1.8, whooshDur: 0.26, whooshVol: 0.095, whooshAttackSec: 0.01, whooshFilter: 'highpass', glissFrom: 523, glissTo: 155, glissDur: 0.18, glissVol: 0.045, glissType: 'sawtooth', glissDelaySec: 0.01, gliss2From: 1046, gliss2To: 1568, gliss2Dur: 0.2, gliss2Vol: 0.02, gliss2Type: 'sine', gliss2DelaySec: 0.04, subFrom: 120, subTo: 38, subDur: 0.26, subVol: 0.085, subDelaySec: 0.02, bodyFrom: 262, bodyTo: 65, bodyDur: 0.16, bodyVol: 0.055, bodyType: 'triangle', chimeNotes: [523, 784, 1046, 1568], chimeDur: 0.26, chimeVol: 0.024, chimeStepSec: 0.022, chimeDelaySec: 0.03, totalDur: 0.38 },
    heavy: { whooshFrom: 820, whooshMidFreq: 2600, whooshMidFrac: 0.4, whooshTo: 220, whooshQ: 1.4, whooshDur: 0.28, whooshVol: 0.095, whooshAttackSec: 0.02, whooshFilter: 'bandpass', glissFrom: 440, glissTo: 110, glissDur: 0.24, glissVol: 0.052, glissType: 'sawtooth', glissDelaySec: 0.02, subFrom: 140, subTo: 36, subDur: 0.3, subVol: 0.088, subDelaySec: 0.03, bodyFrom: 196, bodyTo: 55, bodyDur: 0.22, bodyVol: 0.068, bodyType: 'triangle', chimeNotes: [392, 587, 784], chimeDur: 0.34, chimeVol: 0.026, chimeStepSec: 0.026, chimeDelaySec: 0.02, shimmerFreq: 4200, shimmerDur: 0.24, shimmerVol: 0.018, shimmerDelaySec: 0.06, shimmerAttackSec: 0.04, totalDur: 0.48 },
  },
};


/** Asta (Verdant Mender) synth recipes — skills, ultimate, Clover Mote cues. */
export const ASTA_SFX = {
  // S1 Herb Tonic Toss (~0.45s): guiding-breeze whoosh + ascending celesta pluck.
  tonicToss: { whooshDur: 0.3, whooshFrom: 900, whooshTo: 2600, whooshVol: 0.05, pluckNotes: [880, 1318], pluckDur: 0.22, pluckStepSec: 0.09, pluckVol: 0.045 },
  // S2 Vine Ward (~0.55s): three fluttering petal-dart whooshes + chime ticks.
  vineWard: { dartDur: 0.12, dartFrom: 1800, dartTo: 3200, dartVol: 0.04, dartStepSec: 0.11, chimeFrom: 2400, chimeStepFreq: 220, chimeVol: 0.025 },
  // S3 Clover Breeze (~0.75s): warm bloom chord + leaf rustle + emerald bell.
  cloverBreeze: { chordNotes: [392, 494, 587], chordDur: 0.6, chordVol: 0.038, rustleDur: 0.5, rustleFrom: 500, rustleTo: 1400, rustleVol: 0.032, bellFreq: 1175, bellDur: 0.45, bellVol: 0.05, bellDelaySec: 0.18 },
  // Ultimate Sanctuary of the First Bloom (~1.4s): chord swell + harp arp + heal shimmer.
  sanctuary: { chordNotes: [262, 330, 392, 523], chordDur: 1.1, chordVol: 0.042, arpNotes: [659, 784, 988, 1319], arpStepSec: 0.09, arpDur: 0.3, arpVol: 0.04, washDur: 1.2, washFrom: 600, washTo: 2400, washVol: 0.028, tailFreq: 1568, tailDur: 0.7, tailVol: 0.018, tailDelaySec: 0.7 },
  // Clover Mote spawn (~0.4s): sprouting pop + dewdrop plink + two-note golden chime.
  cloverSpawn: { popFreq: 520, popDur: 0.07, popVol: 0.04, notes: [1319, 1760], noteDur: 0.18, noteStepSec: 0.09, vol: 0.04 },
  // Clover Mote magnet zip (~0.3s): airy sparkle sweep rising in pitch.
  cloverMagnet: { zipFrom: 1200, zipTo: 2400, zipDur: 0.22, vol: 0.032, sparkleNotes: [2093, 2637], sparkleVol: 0.02 },
  // Clover Mote pickup burst (~0.55s): warm bell + chime cascade + breeze fade.
  cloverPickup: { bellFreq: 1047, bellDur: 0.4, bellVol: 0.05, cascadeNotes: [1319, 1047, 784], cascadeStepSec: 0.07, cascadeDur: 0.25, cascadeVol: 0.028, breezeDur: 0.45, breezeFrom: 900, breezeTo: 300, breezeVol: 0.022 },
};

/** Gwyn (Pale Monarch) synth recipes — skills, ultimate, projectiles, Soul Extraction cues.
 *  Cue names mirror the text-to-SFX prompt list (gwyn_basic_reap ... gwyn_clone_dissolve). */
export const GWYN_SFX = {
  // S1 Sovereign's Authority — gwyn_s1_authority (~0.55s): telekinetic shadow-pull snap.
  // Deep vacuum whoosh sucking inward + sub groan -> dark-glass crush + cyan resonance tail.
  authority: { swellDur: 0.34, swellFrom: 260, swellTo: 1900, swellVol: 0.05, groanFreq: 78, groanDur: 0.46, groanVol: 0.06, crackFreq: 3400, crackDur: 0.1, crackVol: 0.055, crackDelaySec: 0.34, resoFreq: 1568, resoDur: 0.3, resoVol: 0.022, subFrom: 66, subTo: 38, subDur: 0.24, subVol: 0.055 },
  // S2 Shadow Exchange — gwyn_s2_exchange (~0.40s): instant shadowy teleport blink.
  // Low-frequency phasing sweep -> smoky vanish pop + crisp blade-draw tick.
  exchange: { phaseFrom: 260, phaseTo: 70, phaseDur: 0.22, phaseVol: 0.035, wipeDur: 0.18, wipeFrom: 3000, wipeTo: 450, wipeVol: 0.055, popDelaySec: 0.24, popFreq: 210, popTo: 90, popDur: 0.14, popVol: 0.05, bladeFreq: 3400, bladeDur: 0.05, bladeVol: 0.03, bladeDelaySec: 0.18 },
  // S3 Domain of the Pale Monarch — gwyn_s3_domain (~1.0s): spectral territory deployment.
  // Deep tolling lantern bell (double toll) -> eerie obsidian drone + swirling ash wind.
  domain: { bellFreq: 98, bellDur: 1.0, bellVol: 0.07, bell2DelaySec: 0.28, bell2Vol: 0.035, droneFrom: 55, droneTo: 83, drone2From: 58, drone2To: 87, droneDur: 0.95, droneVol: 0.05, washDur: 0.9, washFrom: 350, washTo: 1500, washVol: 0.03, crownNotes: [1568, 2093, 2637], crownStepSec: 0.08, crownDelaySec: 0.18, crownDur: 0.32, crownVol: 0.022 },
  // Ultimate Command: Arise — gwyn_ult_arise (~1.6s): necromancer ultimate.
  // Rising spectral whoosh -> legion chord + toll -> obsidian ground slam (F06) ->
  // echoing armor clatter (F08) -> sweeping shadow cleave (F10) -> ash detonation tail (F11).
  arise: { riseDur: 0.85, riseFrom: 180, riseTo: 1700, riseVol: 0.042, chordNotes: [110, 131, 165, 220], chordDur: 1.1, chordVol: 0.042, chordDelaySec: 0.45, tollFreq: 196, tollDur: 0.9, tollVol: 0.045, tollDelaySec: 0.6, slamDelaySec: 0.85, slamFrom: 120, slamTo: 34, slamDur: 0.5, slamVol: 0.11, clatterFreq: 2900, clatterTicks: 4, clatterStepSec: 0.09, clatterDelaySec: 0.95, clatterVol: 0.028, cleaveDur: 0.3, cleaveFrom: 600, cleaveTo: 3200, cleaveVol: 0.045, cleaveDelaySec: 1.0, ashDur: 0.65, ashFrom: 900, ashTo: 2400, ashVol: 0.04, ashDelaySec: 0.95 },
  // Spectral Crescent projectile — gwyn_proj_fire/travel/hit (~0.5s gesture on the
  // phantomReapWave launch): icy-cyan launch zing + whispering travel hum with
  // ember crackle -> cold glass-tick impact pop.
  projLaunch: { fireDur: 0.16, fireFrom: 900, fireTo: 2800, fireVol: 0.04, zingFreq: 3200, zingDur: 0.12, zingVol: 0.02, humFreq: 620, humTo: 540, humDur: 0.34, humVol: 0.016, humDelaySec: 0.05, crackleFreq: 3600, crackleTicks: 2, crackleStepSec: 0.12, crackleVol: 0.012, hitDelaySec: 0.2, hitTickFreq: 2400, hitTickDur: 0.05, hitTickVol: 0.03, hitBurstVol: 0.03 },
  // Soul Remnant Drop — gwyn_remnant_drop (F01, ~0.35s): soft ghostly lantern chime
  // falling into a faint bubbling obsidian puddle; subtle spawn cue.
  remnantDrop: { chimeFreq: 1568, chimeTo: 1175, chimeDur: 0.3, chimeVol: 0.032, dropFrom: 880, dropTo: 440, dropDur: 0.28, dropVol: 0.022, bubbleFreq: 520, bubbleDur: 0.07, bubbleVol: 0.014, bubbleDelaySec: 0.18, bubbleStepSec: 0.09 },
  // Extraction Trigger — gwyn_clone_extract (F02-F03, ~0.55s): dark rune ring flaring
  // open with a rushing shadow-smoke column, rattling plate armor, cyan ignition.
  cloneExtract: { ringDur: 0.3, ringFrom: 300, ringTo: 1600, ringVol: 0.04, smokeDur: 0.45, smokeFrom: 700, smokeTo: 1800, smokeVol: 0.035, armorFreq: 2100, armorTicks: 4, armorStepSec: 0.07, armorDelaySec: 0.12, armorVol: 0.02, igniteFreq: 2637, igniteDur: 0.22, igniteVol: 0.036, igniteDelaySec: 0.3, subFrom: 140, subTo: 70, subDur: 0.3, subVol: 0.04, subDelaySec: 0.28 },
  // Clone Slash Hit 1 — gwyn_clone_slash_1 (F10, ~0.26s): short sharp ghostly greatsword
  // cleave, pitched higher and quieter than Gwyn's hero attacks.
  cloneSlash1: { whooshFrom: 1600, whooshTo: 500, whooshDur: 0.16, whooshVol: 0.034, hissFreq: 5200, hissDur: 0.12, hissVol: 0.012, ringFreq: 2489, ringDur: 0.14, ringVol: 0.012 },
  // Clone Follow-Through — gwyn_clone_slash_2 (F11, ~0.34s): compact dark crescent sweep
  // with cyan ember crackle and a brief muted sub-thump.
  cloneSlash2: { whooshFrom: 1400, whooshTo: 380, whooshDur: 0.22, whooshVol: 0.038, crackleFreq: 3600, crackleTicks: 3, crackleStepSec: 0.05, crackleVol: 0.016, crackleDelaySec: 0.04, subFrom: 150, subTo: 70, subDur: 0.16, subVol: 0.03, subDelaySec: 0.06 },
  // Clone Hit / Death — gwyn_clone_shatter (F13-F15, ~0.48s): hollow obsidian armor
  // cracking/shattering into smoky fragments + muffled spectral burst + ash wisps.
  cloneShatter: { crackFreq: 3800, crackDur: 0.07, crackVol: 0.05, crack2Freq: 3100, crack2DelaySec: 0.09, crack2Vol: 0.035, burstDur: 0.3, burstFrom: 500, burstTo: 120, burstVol: 0.045, burstDelaySec: 0.06, ashDur: 0.35, ashFrom: 2600, ashTo: 600, ashVol: 0.022, ashDelaySec: 0.14, subFrom: 130, subTo: 45, subDur: 0.3, subVol: 0.05, subDelaySec: 0.05 },
  // Clone Expiry Fade — gwyn_clone_dissolve (F16, ~0.35s): quiet exhaling puff of cold
  // wind with sparse tiny dying crystal sparks vanishing cleanly.
  cloneDissolve: { puffDur: 0.32, puffFrom: 1200, puffTo: 300, puffVol: 0.03, fallFrom: 700, fallTo: 180, fallDur: 0.3, fallVol: 0.018, sparkNotes: [2637, 2093, 1568], sparkStepSec: 0.07, sparkDelaySec: 0.12, sparkDur: 0.16, sparkVol: 0.016 },
  // PvP shadow-claim (~0.6s): cold toll + claim shimmer at 3 soldiers.
  shadowClaim: { tollFreq: 147, tollDur: 0.6, tollVol: 0.055, shimmerNotes: [1175, 1568], shimmerVol: 0.024, shimmerStepSec: 0.08 },
};

export type BasicTierKey = 'hit1' | 'hit2' | 'hit3' | 'heavy';

/**
 * Generated basic SFX files (text-to-SFX prompts in docs/BASIC_SFX_PROMPTS.md,
 * trimmed to 0.5–1.0s). playBasic tries the file first and falls back to the
 * synthesized BASIC_COMBO_SFX tier per-hit when the file is missing — drop a
 * generated MP3 in and that tier goes live with no code change.
 */
export const BASIC_SFX_FILES: Record<CharacterId, Record<BasicTierKey, string>> = {
  yuki: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
  ren: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
  zeko: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
  lumi: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
  theo: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
  vexa: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
  hana: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
  jorux: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
  asta: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
  gwyn: { hit1: 'hit-1.mp3', hit2: 'hit-2.mp3', hit3: 'hit-3.mp3', heavy: 'heavy.mp3' },
};

/** Generated basic files are peak-mastered; keep them under skills in the mix. */
export const BASIC_FILE_VOLUME = 1.0;

/** Optional MP3 override for UI clicks (resources/sfx/ui/…); the synth cinematic click is the fallback. */
export const UI_CLICK_FILES = {
  default: 'sfx/ui/click.mp3',
} as const;

/**
 * Per-cue rate-limit window (ms). `detent` fires on every slider step, so it
 * needs the widest gate; the rest are one-shot gestures.
 */
export const UI_CUE_GAP_MS: Record<UiCue, number> = {
  detent: 45,
  press: 30,
  dismiss: 90,
  lift: 60,
  drop: 60,
  retry: 200,
  card: 90,
  purchase: 90,
  equip: 60,
  salvage: 90,
  pip: 40,
  'sweep-back': 90,
  stamp: 120,
};

export type VoiceLineId =
  | 'select' | 'battleStart' | 'idle'
  | 'frostCrescent' | 'glacialSpire' | 'blizzardTempest' | 'glacialNova'
  | 'blazingLunge' | 'flameWheel' | 'dragonsBreath' | 'solarInferno'
  | 'voltDash' | 'stormbellSpin' | 'cracklingBarrage' | 'tempestFangOverdrive'
  | 'spiritBloomBarrage' | 'spiritLattice' | 'faerieWard' | 'celestialSoulWeaver'
  | 'spiritFistBarrage' | 'seismicCounter' | 'earthAegis' | 'golemAwakening'
  | 'shadowBlink' | 'crescentSweep' | 'hallOfMirrors' | 'phantomEclipse'
  | 'blossomSnare' | 'starfallRibbon' | 'dreamstepBloom' | 'thousandPetalEclipse'
  | 'sigilSpread' | 'rubyLance' | 'crimsonSwap' | 'scarletStarfall'
  | 'herbTonicToss' | 'vineWard' | 'cloverBreeze' | 'sanctuaryBloom'
  | 'dash' | 'cloverSpawn' | 'cloverPickup'
  | 'sovereignsAuthority' | 'shadowExchange' | 'paleDomain' | 'commandArise'
  | 'awaken' | 'soldierExpire' | 'shadowClaim'
  | 'atk1' | 'atk2' | 'atk3' | 'kb'
  | 'hurt' | 'death' | 'lowHp' | 'victory';

/** Heroes with recorded voice sets (files in public/resources/voice/<hero>/). */
export type VoiceHeroId = 'yuki' | 'ren' | 'zeko' | 'lumi' | 'theo' | 'vexa' | 'hana' | 'jorux' | 'asta' | 'gwyn';

export const HERO_VOICE_FILES: Record<VoiceHeroId, Partial<Record<VoiceLineId, string[]>>> = {
  yuki: {
    select: ['select-1.mp3', 'select-2.mp3'],
    battleStart: ['battle-start-1.mp3'],
    frostCrescent: ['crescent-1.mp3', 'crescent-2.mp3'],
    glacialSpire: ['spire-1.mp3', 'spire-2.mp3'],
    blizzardTempest: ['tempest-1.mp3', 'tempest-2.mp3'],
    glacialNova: ['nova-1.mp3'],
    hurt: ['hurt-1.mp3', 'hurt-2.mp3', 'hurt-3.mp3'],
    death: ['death-1.mp3', 'death-2.mp3'],
    lowHp: ['lowhp-1.mp3', 'lowhp-2.mp3'],
    victory: ['victory-1.mp3', 'victory-2.mp3'],
  },
  ren: {
    select: ['select-1.mp3', 'select-2.mp3'],
    battleStart: ['battle-start-1.mp3'],
    blazingLunge: ['blazing-lunge-1.mp3', 'blazing-lunge-2.mp3'],
    flameWheel: ['flame-wheel-1.mp3', 'flame-wheel-2.mp3'],
    dragonsBreath: ['dragons-breath-1.mp3', 'dragons-breath-2.mp3'],
    solarInferno: ['solar-inferno-1.mp3'],
    hurt: ['hurt-1.mp3', 'hurt-2.mp3', 'hurt-3.mp3'],
    lowHp: ['lowhp-1.mp3', 'lowhp-2.mp3'],
    victory: ['victory-1.mp3', 'victory-2.mp3'],
    death: ['death-1.mp3', 'death-2.mp3'],
    idle: ['idle-1.mp3', 'idle-2.mp3'],
  },
  zeko: {
    select: ['select-1.mp3', 'select-2.mp3'],
    battleStart: ['battle-start-1.mp3'],
    voltDash: ['volt-dash-1.mp3', 'volt-dash-2.mp3'],
    stormbellSpin: ['stormbell-spin-1.mp3', 'stormbell-spin-2.mp3'],
    cracklingBarrage: ['crackling-barrage-1.mp3', 'crackling-barrage-2.mp3'],
    tempestFangOverdrive: ['tempest-fang-overdrive-1.mp3'],
    hurt: ['hurt-1.mp3', 'hurt-2.mp3', 'hurt-3.mp3'],
    lowHp: ['lowhp-1.mp3', 'lowhp-2.mp3'],
    victory: ['victory-1.mp3', 'victory-2.mp3'],
    death: ['death-1.mp3', 'death-2.mp3'],
    idle: ['idle-1.mp3', 'idle-2.mp3'],
  },
  lumi: {
    select: ['select-1.mp3', 'select-2.mp3'],
    battleStart: ['battle-start-1.mp3'],
    spiritBloomBarrage: ['spirit-bloom-barrage-1.mp3', 'spirit-bloom-barrage-2.mp3'],
    spiritLattice: ['spirit-lattice-1.mp3', 'spirit-lattice-2.mp3'],
    faerieWard: ['faerie-ward-1.mp3', 'faerie-ward-2.mp3'],
    celestialSoulWeaver: ['celestial-soul-weaver-1.mp3'],
    hurt: ['hurt-1.mp3', 'hurt-2.mp3', 'hurt-3.mp3'],
    lowHp: ['lowhp-1.mp3', 'lowhp-2.mp3'],
    victory: ['victory-1.mp3', 'victory-2.mp3'],
    death: ['death-1.mp3', 'death-2.mp3'],
    idle: ['idle-1.mp3', 'idle-2.mp3'],
  },
  theo: {
    select: ['select-1.mp3', 'select-2.mp3'],
    battleStart: ['battle-start-1.mp3'],
    spiritFistBarrage: ['spirit-fist-barrage-1.mp3', 'spirit-fist-barrage-2.mp3'],
    seismicCounter: ['seismic-counter-1.mp3', 'seismic-counter-2.mp3'],
    earthAegis: ['earth-spirit-aegis-1.mp3', 'earth-spirit-aegis-2.mp3'],
    golemAwakening: ['colossal-golem-awakening-1.mp3'],
    hurt: ['hurt-1.mp3', 'hurt-2.mp3', 'hurt-3.mp3'],
    lowHp: ['lowhp-1.mp3', 'lowhp-2.mp3'],
    victory: ['victory-1.mp3', 'victory-2.mp3'],
    death: ['death-1.mp3', 'death-2.mp3'],
    idle: ['idle-1.mp3', 'idle-2.mp3'],
  },
  vexa: {
    select: ['select-1.mp3', 'select-2.mp3'],
    battleStart: ['battle-start-1.mp3'],
    shadowBlink: ['shadow-blink-1.mp3', 'shadow-blink-2.mp3'],
    crescentSweep: ['crescent-sweep-1.mp3', 'crescent-sweep-2.mp3'],
    hallOfMirrors: ['hall-of-mirrors-1.mp3', 'hall-of-mirrors-2.mp3'],
    phantomEclipse: ['phantom-eclipse-1.mp3'],
    hurt: ['hurt-1.mp3', 'hurt-2.mp3', 'hurt-3.mp3'],
    lowHp: ['lowhp-1.mp3', 'lowhp-2.mp3'],
    victory: ['victory-1.mp3', 'victory-2.mp3'],
    death: ['death-1.mp3', 'death-2.mp3'],
    idle: ['idle-1.mp3', 'idle-2.mp3'],
  },
  hana: {
    select: ['select-1.mp3', 'select-2.mp3'],
    battleStart: ['battle-start-1.mp3'],
    blossomSnare: ['blossom-snare-1.mp3', 'blossom-snare-2.mp3'],
    starfallRibbon: ['starfall-ribbon-1.mp3', 'starfall-ribbon-2.mp3'],
    dreamstepBloom: ['dreamstep-bloom-1.mp3', 'dreamstep-bloom-2.mp3'],
    thousandPetalEclipse: ['thousand-petal-eclipse-1.mp3'],
    hurt: ['hurt-1.mp3', 'hurt-2.mp3', 'hurt-3.mp3'],
    lowHp: ['lowhp-1.mp3', 'lowhp-2.mp3'],
    victory: ['victory-1.mp3', 'victory-2.mp3'],
    death: ['death-1.mp3', 'death-2.mp3'],
    idle: ['idle-1.mp3', 'idle-2.mp3'],
  },
  // Azure Dragon Fist set (user cue sheet). atk1-3 are the basic-combo
  // kiai fired from playBasic; idle has no recorded take yet.
  jorux: {
    select: ['select-1.mp3'],
    battleStart: ['battle-start-1.mp3'],
    atk1: ['atk-1.mp3'],
    atk2: ['atk-2.mp3'],
    atk3: ['atk-3.mp3'],
    sigilSpread: ['dragon-core-blast-1.mp3'],
    rubyLance: ['coiling-dragon-rush-1.mp3'],
    crimsonSwap: ['tri-dragon-roar-1.mp3'],
    scarletStarfall: ['inferno-dragon-descent-1.mp3'],
    hurt: ['hurt-1.mp3'],
    kb: ['knockback-1.mp3'],
    lowHp: ['lowhp-1.mp3'],
    victory: ['victory-1.mp3'],
    death: ['death-1.mp3'],
    idle: ['idle-1.mp3', 'idle-2.mp3'],
  },
  asta: {
    // Asta's full set, recorded in her finalized voice: common lines,
    // skills, basics, dash, and the Clover Mote passive.
    select: ['select-1.mp3', 'select-2.mp3'],
    battleStart: ['battle-start-1.mp3'],
    hurt: ['hurt-1.mp3', 'hurt-2.mp3', 'hurt-3.mp3'],
    lowHp: ['lowhp-1.mp3', 'lowhp-2.mp3'],
    victory: ['victory-1.mp3', 'victory-2.mp3'],
    death: ['death-1.mp3', 'death-2.mp3'],
    idle: ['idle-1.mp3', 'idle-2.mp3'],
    herbTonicToss: ['herb-tonic-toss-1.mp3', 'herb-tonic-toss-2.mp3'],
    vineWard: ['vine-ward-1.mp3', 'vine-ward-2.mp3'],
    cloverBreeze: ['clover-breeze-1.mp3', 'clover-breeze-2.mp3'],
    sanctuaryBloom: ['sanctuary-bloom-1.mp3'],
    atk1: ['atk-1.mp3'],
    atk2: ['atk-2.mp3'],
    atk3: ['atk-3.mp3'],
    dash: ['dash-1.mp3', 'dash-2.mp3'],
    cloverSpawn: ['clover-spawn-1.mp3'],
    cloverPickup: ['clover-pickup-1.mp3'],
  },
  gwyn: {
    select: ['select-1.mp3', 'select-2.mp3'],
    battleStart: ['battle-start-1.mp3'],
    sovereignsAuthority: ['sovereigns-authority-1.mp3', 'sovereigns-authority-2.mp3'],
    shadowExchange: ['shadow-exchange-1.mp3', 'shadow-exchange-2.mp3'],
    paleDomain: ['pale-domain-1.mp3', 'pale-domain-2.mp3'],
    commandArise: ['command-arise-1.mp3'],
    atk1: ['atk-1.mp3'],
    atk2: ['atk-2.mp3'],
    atk3: ['atk-3.mp3'],
    dash: ['dash-1.mp3', 'dash-2.mp3'],
    awaken: ['awaken-1.mp3', 'awaken-2.mp3'],
    soldierExpire: ['soldier-expire-1.mp3'],
    shadowClaim: ['shadow-claim-1.mp3'],
    hurt: ['hurt-1.mp3', 'hurt-2.mp3'],
    lowHp: ['lowhp-1.mp3', 'lowhp-2.mp3'],
    victory: ['victory-1.mp3', 'victory-2.mp3'],
    death: ['death-1.mp3', 'death-2.mp3'],
    idle: ['idle-1.mp3', 'idle-2.mp3'],
  },
};

/** Back-compat alias for Yuki's set. */
export const YUKI_VOICE_FILES = HERO_VOICE_FILES.yuki;

/** Announcer callouts for the fight/victory/defeat moments (voice/announcer/). */
export const ANNOUNCER_VOICE_FILES = {
  fight: ['fight-1.mp3', 'fight-2.mp3'],
  victory: ['victory-1.mp3', 'victory-2.mp3'],
  defeat: ['defeat-1.mp3', 'defeat-2.mp3'],
} as const;
export type AnnouncerLineId = keyof typeof ANNOUNCER_VOICE_FILES;

/** Skill cast → voice line, per hero (heroes without a set stay silent). */
export const HERO_CAST_VOICE: Partial<Record<VoiceHeroId, Partial<Record<SkillId, VoiceLineId>>>> = {
  yuki: {
    frostCrescent: 'frostCrescent',
    glacialSpire: 'glacialSpire',
    blizzardTempest: 'blizzardTempest',
  },
  ren: {
    blazingLunge: 'blazingLunge',
    flameWheel: 'flameWheel',
    dragonsBreath: 'dragonsBreath',
  },
  zeko: {
    voltDash: 'voltDash',
    stormbellSpin: 'stormbellSpin',
    cracklingBarrage: 'cracklingBarrage',
  },
  lumi: {
    spiritBloomBarrage: 'spiritBloomBarrage',
    spiritLattice: 'spiritLattice',
    faerieWard: 'faerieWard',
  },
  theo: {
    spiritFistBarrage: 'spiritFistBarrage',
    seismicCounter: 'seismicCounter',
    earthAegis: 'earthAegis',
  },
  vexa: {
    shadowBlink: 'shadowBlink',
    crescentSweep: 'crescentSweep',
    hallOfMirrors: 'hallOfMirrors',
  },
  hana: {
    blossomSnare: 'blossomSnare',
    starfallRibbon: 'starfallRibbon',
    dreamstepBloom: 'dreamstepBloom',
  },
  jorux: {
    sigilSpread: 'sigilSpread',
    rubyLance: 'rubyLance',
    crimsonSwap: 'crimsonSwap',
  },
  asta: {
    herbTonicToss: 'herbTonicToss',
    vineWard: 'vineWard',
    cloverBreeze: 'cloverBreeze',
  },
  gwyn: {
    sovereignsAuthority: 'sovereignsAuthority',
    shadowExchange: 'shadowExchange',
    paleDomain: 'paleDomain',
  },
};

/** Back-compat alias. */
export const YUKI_CAST_VOICE = HERO_CAST_VOICE.yuki ?? {};

/**
 * Global loudness multiplier for hero skill/ult SFX (all heroes; basics,
 * UI and voice lines unaffected). Bombastic passes: 1.6 → 2.5 → 4.0 after
 * repeated user feedback that skills still read low (~20% perceived).
 * Summed peaks are tamed by the shared compressor bus (getSfxBus).
 */
export const SKILL_SFX_GAIN = 4.0;

/** Enemy projectile sound families (runtime maps projectile style/color into these). */
export type EnemyShotFamily = 'fire' | 'frost' | 'venom' | 'shadow' | 'bolt' | 'crescent';

export class AudioManager {
  private context: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: AudioSettings;
  private lastClickAt = 0;
  private lastHoverAt = 0;
  /** Minimum ms between two of the same cue — a drag or a tap burst cannot machine-gun the mixer. */
  private lastUiCueAt = new Map<UiCue, number>();
  private voiceCache = new Map<string, HTMLAudioElement>();
  private voiceChainCache = new Map<string, { dry: GainNode; wet: GainNode; echo: GainNode }>();
  private activeVoiceEl: HTMLAudioElement | null = null;
  private reverbBuffer: AudioBuffer | null = null;
  private lastVoiceAt = 0;
  private lastCloverSfxAt: Record<'spawn' | 'magnet' | 'pickup', number> = { spawn: 0, magnet: 0, pickup: 0 };
  private lastGwynSfxAt: Record<'remnant' | 'extract' | 'slash1' | 'slash2' | 'shatter' | 'dissolve' | 'proj' | 'claim', number> = { remnant: 0, extract: 0, slash1: 0, slash2: 0, shatter: 0, dissolve: 0, proj: 0, claim: 0 };
  private lastHurtVoiceAt = 0;
  private lastAtkVoiceAt = 0;
  private lastKbVoiceAt = 0;
  private lastIdleVoiceAt = 0;
  private yukiStorm: { source: AudioBufferSourceNode; gain: GainNode; timer: number } | null = null;
  private resultLoopTimer: number | null = null;
  private resultLoopDelay: number | null = null;
  private resultLoopKind: 'victory' | 'defeat' | null = null;
  private resultLoopGains: GainNode[] = [];
  private resultLoopAudio: HTMLAudioElement | null = null;
  private resultLoopCustomFailed = new Set<'victory' | 'defeat'>();
  private levelUpAudio: HTMLAudioElement | null = null;
  private levelUpFailed = false;
  private waveClearAudio: HTMLAudioElement | null = null;
  private waveClearFailed = false;
  private transitionAudio: HTMLAudioElement | null = null;
  private transitionFailed = false;
  private bossDeathCache = new Map<'male' | 'female', HTMLAudioElement>();
  private sfxBus: GainNode | null = null;
  private sfxBusContext: AudioContext | null = null;
  private voiceBusInput: GainNode | null = null;
  private voiceBusVerbInput: GainNode | null = null;
  private voiceBusEchoInput: GainNode | null = null;
  private voiceBusContext: AudioContext | null = null;
  private basicGroupSink: GainNode[] | null = null;
  private basicVoices: { hero: CharacterId; gains: GainNode[]; endsAt: number }[] = [];
  private basicSfxUnavailable = new Set<string>();
  private lastSkillPlayedAt = new Map<SkillId, number>();
  private basicBufferCache = new Map<string, { buffer: AudioBuffer; startOffset: number }>();
  private basicBufferLoading = new Set<string>();
  private uiClickCache = new Map<string, HTMLAudioElement[]>();
  private uiClickPoolIndex = new Map<string, number>();
  private uiClickUnavailable = new Set<string>();
  private skillBoost = 1; // SKILL_SFX_GAIN while skill/ult recipes schedule their layers
  private sfxReverbNode: ConvolverNode | null = null;
  private sfxReverbContext: AudioContext | null = null;
  private readonly clipCurves = new Map<number, Float32Array>();
  /** BGM duck hook (App wires this to DungeonMusicEngine.duck). */
  onBgmDuck: ((targetGain: number, holdSec: number, recoverSec: number) => void) | null = null;

  constructor(mutedOrSettings: boolean | AudioSettings) {
    this.settings = typeof mutedOrSettings === 'boolean'
      ? { ...DEFAULT_AUDIO_SETTINGS, muted: mutedOrSettings }
      : { ...mutedOrSettings };
    // Browsers suspend/interrupt the AudioContext when the tab hides or
    // the OS interrupts audio (call, screen lock, headset switch); resume
    // when visible again instead of staying silent until reload. Acts on
    // an existing context only — never creates one here.
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden || !this.context) return;
        if (this.context.state === 'closed') this.discardContext();
        else if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
      });
    }
  }

  /** Drop a closed context plus everything bound to it (buffers, routed voice elements) so a fresh one can be created. */
  private discardContext(): void {
    this.context = null;
    this.noiseBuffer = null;
    this.reverbBuffer = null;
    this.voiceCache.clear();
    this.voiceChainCache.clear();
    this.activeVoiceEl = null;
    this.stopResultLoop();
    this.yukiStorm = null;
    this.sfxBus = null;
    this.sfxBusContext = null;
    this.voiceBusInput = null;
    this.voiceBusVerbInput = null;
    this.voiceBusEchoInput = null;
    this.voiceBusContext = null;
    this.sfxReverbNode = null;
    this.sfxReverbContext = null;
    this.basicGroupSink = null;
    this.basicVoices = [];
  }

  setMuted(muted: boolean): void {
    this.settings = { ...this.settings, muted };
    if (muted) {
      this.stopYukiStorm();
      this.stopVoice();
      this.stopResultLoop();
    }
  }

  applySettings(settings: AudioSettings): void {
    this.settings = { ...settings };
    if (this.resultLoopAudio) {
      this.resultLoopAudio.volume = Math.max(0, Math.min(1, effectiveMusicMultiplier(this.settings)));
    }
    if (settings.muted) {
      this.stopYukiStorm();
      this.stopVoice();
      this.stopResultLoop();
    }
  }

  /** Stop the currently playing hero voice line immediately (e.g. when switching heroes in the roster). */
  stopVoice(): void {
    if (!this.activeVoiceEl) return;
    try {
      this.activeVoiceEl.pause();
      this.activeVoiceEl.currentTime = 0;
    } catch {
      // Ignore media teardown errors.
    }
    this.activeVoiceEl = null;
  }

  /**
   * Explicitly unlock the AudioContext on the first user gesture. Mobile
   * browsers (iOS Safari, Android Chrome) start the AudioContext in a
   * 'suspended' state and require a user gesture to resume it. Call this
   * from the first pointerdown/touchstart so SFX and music work immediately
   * instead of silently failing until the user happens to trigger a sound.
   * Safe to call multiple times; no-op once the context is running.
   */
  unlockAudio(): void {
    try {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) return;
      if (this.context?.state === 'closed') this.discardContext();
      if (!this.context) this.context = new AudioContextConstructor();
      // Any non-running state ('suspended', iOS 'interrupted', ...): a
      // sound scheduled into a non-running context never plays.
      if (this.context.state !== 'running') {
        void this.context.resume().catch(() => undefined);
      }
      this.warmUiClickPools();
    } catch {
      // AudioContext unavailable — SFX will silently no-op, game continues.
    }
  }

  private gainFor(isUiClick: boolean): number {
    return effectiveSfxMultiplier(this.settings, isUiClick);
  }

  private ensureContext(isUiClick = false): AudioContext | null {
    if (this.gainFor(isUiClick) <= 0.0005) return null;
    try {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) return null;
      if (this.context?.state === 'closed') this.discardContext();
      if (!this.context) this.context = new AudioContextConstructor();
      if (this.context.state !== 'running') {
        void this.context.resume().catch(() => undefined);
      }
      return this.context;
    } catch {
      return null;
    }
  }

  /**
   * Shared synthesized-SFX bus: every tone/noise layer sums into one
   * DynamicsCompressor (threshold -14dB, ratio 10) with +1.7 makeup gain
   * before the destination. Recipe layer volumes are small amplitudes
   * (0.02–0.09) next to voice lines at 0.7–1.0, so this lifts perceived
   * SFX level across the board while the compressor — not hard clipping
   * — tames summed peaks. Voice elements bypass the bus (direct output).
   */
  private getSfxBus(ctx: AudioContext): AudioNode {
    if (this.sfxBus && this.sfxBusContext === ctx) return this.sfxBus;
    const input = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -9;
    compressor.knee.value = 14;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.14;
    const makeup = ctx.createGain();
    makeup.gain.value = 1.5;
    input.connect(compressor);
    compressor.connect(makeup);
    makeup.connect(ctx.destination);
    this.sfxBus = input;
    this.sfxBusContext = ctx;
    return input;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.max(1, ctx.sampleRate); // shared 1s white-noise buffer, generated once (never per hit)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private jitter(spread = 0.07): number {
    return 1 + (Math.random() * 2 - 1) * spread;
  }

  private tone(
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.035,
    endFrequency?: number,
    delay = 0,
    isUiClick = false,
    pan = 0,
    reverbSend = 0,
    clipK = 0,
  ): void {
    const scale = this.gainFor(isUiClick);
    if (scale <= 0.0005) return;
    const ctx = this.ensureContext(isUiClick);
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const scaledVol = Math.max(0.0002, volume * scale * (isUiClick ? 1 : this.skillBoost));
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(Math.max(24, frequency), now);
      if (endFrequency !== undefined) {
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(24, endFrequency), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(scaledVol, now + Math.min(0.006, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      if (clipK > 0) {
        const shaper = ctx.createWaveShaper();
        shaper.curve = this.softClipCurve(clipK);
        oscillator.connect(shaper);
        shaper.connect(gain);
      } else {
        oscillator.connect(gain);
      }
      if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        gain.connect(panner);
        panner.connect(this.getSfxBus(ctx));
      } else {
        gain.connect(this.getSfxBus(ctx));
      }
      if (reverbSend > 0) {
        const send = ctx.createGain();
        send.gain.value = Math.min(1.5, reverbSend);
        gain.connect(send);
        send.connect(this.getSfxReverb(ctx));
      }
      if (this.basicGroupSink) this.basicGroupSink.push(gain);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.025);
    } catch {
      // Audio is optional; gameplay must continue if a browser blocks it.
    }
  }

  private noiseBurst(
    duration: number,
    centerFreq: number,
    q = 1.6,
    volume = 0.02,
    delay = 0,
    endFreq?: number,
    isUiClick = false,
    filterType: BiquadFilterType = 'bandpass',
    attackSec = 0,
    pan = 0,
    midFreq?: number,
    midFrac = 0.45,
    reverbSend = 0,
    clipK = 0,
  ): void {
    const scale = this.gainFor(isUiClick);
    if (scale <= 0.0005) return;
    const ctx = this.ensureContext(isUiClick);
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const source = ctx.createBufferSource();
      source.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(80, centerFreq), now);
      if (midFreq !== undefined && endFreq !== undefined) {
        // 3-point sweep (e.g. Ren's whoosh 300→1400→200): rise to the peak, then fall.
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, midFreq), now + duration * midFrac);
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
      } else if (endFreq !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
      }
      filter.Q.setValueAtTime(q, now);
      const gain = ctx.createGain();
      const peak = Math.max(0.0002, volume * scale * (isUiClick ? 1 : this.skillBoost));
      if (attackSec > 0) {
        // Swell envelope (Nova riser, echo rushes): fade in, then decay out.
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + Math.min(attackSec, duration * 0.9));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      } else {
        gain.gain.setValueAtTime(peak, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      }
      source.connect(filter);
      if (clipK > 0) {
        const shaper = ctx.createWaveShaper();
        shaper.curve = this.softClipCurve(clipK);
        filter.connect(shaper);
        shaper.connect(gain);
      } else {
        filter.connect(gain);
      }
      if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        gain.connect(panner);
        panner.connect(this.getSfxBus(ctx));
      } else {
        gain.connect(this.getSfxBus(ctx));
      }
      if (reverbSend > 0) {
        const send = ctx.createGain();
        send.gain.value = Math.min(1.5, reverbSend);
        gain.connect(send);
        send.connect(this.getSfxReverb(ctx));
      }
      if (this.basicGroupSink) this.basicGroupSink.push(gain);
      source.start(now);
      source.stop(now + duration + 0.02);
    } catch {
      // Ignore blocked audio.
    }
  }

  previewSfx(kind: 'click' | 'slash' = 'slash'): void {
    if (kind === 'click') {
      const j = this.jitter(0.045);
      if (!this.tryPlayClickFile('soft', j, false)) this.cinematicClick('soft', j, false);
      return;
    }
    this.slash();
  }

  /** 3-element round-robin pool for an optional MP3 click file (UI_CLICK_FILES). */
  private uiClickPool(key: string): HTMLAudioElement[] {
    let pool = this.uiClickCache.get(key);
    if (pool) return pool;
    pool = [];
    for (let i = 0; i < 3; i += 1) {
      const el = new Audio(assetUrl(key));
      el.preload = 'auto';
      el.addEventListener('error', () => { this.uiClickUnavailable.add(key); }, { once: true });
      pool.push(el);
    }
    this.uiClickCache.set(key, pool);
    return pool;
  }

  /** Warm the click-file pools at audio unlock so the first tap never lags on load. */
  private warmUiClickPools(): void {
    try {
      this.uiClickPool(UI_CLICK_FILES.default);
    } catch {
      // No Audio element support here — the synth cinematic click remains.
    }
  }

  /**
   * Generated-file click tier: micro-pitch via playbackRate, volume follows the
   * UI/SFX gain. Returns false when muted or the file is known-missing so the
   * synthesized cinematic click plays instead.
   */
  private tryPlayClickFile(variant: 'soft' | 'toggle' | 'danger' | 'canvas', j: number, ui: boolean): boolean {
    if (variant === 'danger') return false;
    const gain = this.gainFor(ui);
    if (gain <= 0.0005) return false;
    // `danger` has no recorded override (see UI_CLICK_FILES) — it always takes
    // the synth path, which is the double sub boom the variant is designed for.
    const key = UI_CLICK_FILES.default;
    if (this.uiClickUnavailable.has(key)) return false;
    let pool: HTMLAudioElement[];
    try {
      pool = this.uiClickPool(key);
    } catch {
      return false;
    }
    const idx = (this.uiClickPoolIndex.get(key) ?? 0) % pool.length;
    this.uiClickPoolIndex.set(key, idx + 1);
    const el = pool[idx];
    el.playbackRate = j;
    el.volume = Math.max(0, Math.min(1, gain));
    try {
      el.currentTime = 0;
    } catch {
      // Not loaded yet — play() below still triggers the load.
    }
    const played = el.play();
    if (played) {
      void played.catch(() => {
        this.uiClickUnavailable.add(key);
        this.cinematicClick(variant, j, ui);
      });
    }
    return true;
  }

  /**
   * Cinematic UI click recipe: sub thump (timber knock) + metallic latch tick +
   * air-edge sheen + hall shimmer tail. `danger` goes deep (double sub boom +
   * dull tick), `canvas` stays a quiet tap, `toggle` latches brighter with a
   * second tick. All variants keep the organic jitter / pan-pitch bias.
   */
  private cinematicClick(variant: 'soft' | 'toggle' | 'danger' | 'canvas', j: number, ui: boolean): void {
    if (variant === 'danger') {
      this.tone(110 * j, 0.14, 'sine', 0.055, 48 * j, 0, ui, 0, 0.3, 2);
      this.tone(95 * j, 0.11, 'sine', 0.032, 44 * j, 0.09, ui, 0, 0.3, 2);
      this.noiseBurst(0.04, 900 * j, 1.4, 0.02, 0, undefined, ui, 'bandpass', 0.002);
      this.tone(220 * j, 0.08, 'triangle', 0.02, 160 * j, 0, ui);
      return;
    }
    if (variant === 'canvas') {
      this.tone(130 * j, 0.05, 'sine', 0.02, 70 * j, 0, ui, 0, 0.2);
      this.tone(520 * j, 0.03, 'triangle', 0.01, 700 * j, 0, ui);
      this.noiseBurst(0.018, 2400 * j, 2.5, 0.012, 0, undefined, ui, 'bandpass', 0.001);
      return;
    }
    const latch = variant === 'toggle';
    const jb = latch ? j * 1.12 : j;
    // sub thump — the cinematic knock under the tick
    this.tone((latch ? 165 : 150) * jb, latch ? 0.07 : 0.09, 'sine', latch ? 0.04 : 0.045, 62 * jb, 0, ui, 0, 0.25, 1.5);
    // warm ping rising through the click
    this.tone(660 * jb, 0.05, 'triangle', 0.024, 990 * jb, 0, ui);
    // metallic latch tick (+ a second latch snap on toggles)
    this.noiseBurst(0.03, 2600 * jb, 2.5, 0.026, 0, undefined, ui, 'bandpass', 0.001);
    if (latch) this.noiseBurst(0.025, 3100 * jb, 2.5, 0.015, 0.035, undefined, ui, 'bandpass', 0.001);
    // air-edge sheen
    this.noiseBurst(0.07, 800 * jb, 1.2, 0.011, 0.004, 2600 * jb, ui, 'bandpass', 0.008);
    // hall shimmer tail
    this.tone(1568 * jb, 0.12, 'sine', 0.008, 1568 * jb, 0.02, ui, 0, 0.5);
  }

  /**
   * Cinematic click for every control (global delegated handler + direct calls):
   * organic pitch jitter, optional horizontal pan-pitch shift (`panHint` in 0..1).
   * `cta` keeps the bigger `startHunt` unsheathe impact.
   */
  click(variant: ClickVariant = 'soft', panHint = 0.5): void {
    if (this.gainFor(true) <= 0.0005) return;
    const nowMs = performance.now();
    if (nowMs - this.lastClickAt < 28) return;
    this.lastClickAt = nowMs;

    const pitchBias = 0.92 + Math.max(0, Math.min(1, panHint)) * 0.16;
    const j = this.jitter(0.045) * pitchBias;

    if (variant === 'cta') {
      this.startHunt();
      return;
    }
    if (this.tryPlayClickFile(variant, j, true)) return;
    this.cinematicClick(variant, j, true);
  }

  /**
   * Small tactile cues for controls the delegated click skips on purpose
   * (`data-sfx="none"` / `"custom"` opt-outs, and range inputs, which the
   * selector never matches). Every cue rides the UI-click bus, so the "UI
   * Click & Hover Sounds" switch, the SFX switch and the master volume gate
   * them exactly like `click()`. Each cue has its own rate-limit window.
   */
  uiCue(cue: UiCue, value = 0.5): void {
    if (this.gainFor(true) <= 0.0005) return;
    const nowMs = performance.now();
    const gap = UI_CUE_GAP_MS[cue];
    if (nowMs - (this.lastUiCueAt.get(cue) ?? -Infinity) < gap) return;
    this.lastUiCueAt.set(cue, nowMs);
    const t = Math.max(0, Math.min(1, value));
    const j = this.jitter(0.03);
    switch (cue) {
      case 'detent':
        // woody tick + a short triangle pip whose pitch tracks the slider
        this.noiseBurst(0.012, (1800 + 900 * t) * j, 6, 0.01, 0, undefined, true, 'bandpass', 0.001);
        this.tone((420 + 260 * t) * j, 0.02, 'triangle', 0.008, (380 + 220 * t) * j, 0, true);
        return;
      case 'press':
        // 12 ms tick + low sine, quiet enough to sit under combat
        this.noiseBurst(0.012, 3000 * j, 3, 0.008, 0, undefined, true, 'bandpass', 0.001);
        this.tone(300 * j, 0.012, 'sine', 0.006, 220 * j, 0, true);
        return;
      case 'dismiss':
        // soft downward whoosh — a panel closing, not a button press
        this.noiseBurst(0.14, 1800 * j, 1.1, 0.01, 0, 400 * j, true, 'bandpass', 0.03);
        return;
      case 'lift':
        // grab: rising blip
        this.tone(300 * j, 0.04, 'sine', 0.012, 420 * j, 0, true);
        return;
      case 'drop':
        // settle: falling blip + a tiny tick
        this.tone(420 * j, 0.05, 'sine', 0.012, 260 * j, 0, true);
        this.noiseBurst(0.012, 1500 * j, 4, 0.006, 0, undefined, true, 'bandpass', 0.001);
        return;
      case 'retry':
        // soft double blip
        this.tone(660 * j, 0.04, 'sine', 0.014, 660 * j, 0, true);
        this.tone(660 * j, 0.04, 'sine', 0.012, 660 * j, 0.11, true);
        return;
      case 'card':
        // paper + low body — a mode card opening, not a button press
        this.noiseBurst(0.05, 1400 * j, 1.2, 0.012, 0, 700 * j, true, 'bandpass', 0.01);
        this.tone(180 * j, 0.06, 'sine', 0.02, 120 * j, 0, true);
        return;
      case 'purchase':
        // coin shimmer + confirm — money leaving the purse should sound like money
        this.noiseBurst(0.09, 5200 * j, 3, 0.012, 0, 7000 * j, true, 'highpass', 0.004);
        this.tone(1568 * j, 0.05, 'sine', 0.016, 1568 * j, 0, true);
        this.tone(2093 * j, 0.07, 'sine', 0.014, 2093 * j, 0.04, true);
        return;
      case 'equip':
        // metal clink + latch — the piece seats into its slot
        this.noiseBurst(0.02, 4200 * j, 8, 0.02, 0, undefined, true, 'bandpass', 0.001);
        this.tone(1240 * j, 0.04, 'triangle', 0.014, 980 * j, 0, true);
        this.noiseBurst(0.025, 3100 * j, 2.5, 0.012, 0.03, undefined, true, 'bandpass', 0.001);
        return;
      case 'salvage':
        // crunch + coin — breaking a piece down
        this.noiseBurst(0.07, 900 * j, 1.5, 0.02, 0, 300 * j, true, 'bandpass', 0.004);
        this.tone(1568 * j, 0.05, 'sine', 0.014, 1568 * j, 0.03, true);
        this.tone(2093 * j, 0.07, 'sine', 0.012, 2093 * j, 0.07, true);
        return;
      case 'pip': {
        // dry pitched stepper blip — value 1 is the up step, 0 the down step
        const v = 0.75 + 0.25 * t;
        this.tone(880 * v * j, 0.03, 'square', 0.012, 1320 * v * j, 0, true);
        this.noiseBurst(0.004, 2600 * v * j, 3, 0.006, 0, undefined, true, 'bandpass', 0.001);
        return;
      }
      case 'sweep-back':
        // descending air — undo, reset, back
        this.noiseBurst(0.12, 2600 * j, 1.4, 0.012, 0, 500 * j, true, 'bandpass', 0.02);
        return;
      case 'stamp':
        // thud + shimmer — a build is committed
        this.tone(120 * j, 0.12, 'sine', 0.05, 55 * j, 0, true, 0, 0.25, 1.5);
        this.tone(1568 * j, 0.16, 'sine', 0.008, 1568 * j, 0.03, true);
        return;
    }
  }

  hover(panHint = 0.5): void {
    if (this.gainFor(true) <= 0.0005) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 58) return;
    this.lastHoverAt = nowMs;
    const j = this.jitter(0.04) * (0.94 + Math.max(0, Math.min(1, panHint)) * 0.14);
    this.noiseBurst(0.018, 3800 * j, 3.5, 0.006, 0, undefined, true);
    this.tone(760 * j, 0.024, 'sine', 0.006, 940 * j, 0, true);
  }

  selectHunter(characterId: CharacterId): void {
    this.preloadBasicSfx(characterId);
    const v = HUNTER_VOICES[characterId];
    const j = this.jitter(0.035);
    this.noiseBurst(0.05, v.noiseFreq * j, 1.8, 0.018, 0, v.noiseFreq * 1.45 * j);
    this.tone(v.baseFreq * j, 0.14, v.type, v.volume, v.endFreq * j);
    this.tone(v.harmonicFreq * j, 0.16, 'sine', v.volume * 0.45, v.harmonicFreq * 1.12 * j, 0.03);
  }

  skillPreview(slot: SkillSfxSlot, characterId: CharacterId): void {
    if (slot === 'basic') {
      this.playBasic(characterId);
      return;
    }
    if (slot === 'ult') {
      this.playUltimate(characterId, false);
      return;
    }
    const idx = slot === 'skill1' ? 0 : slot === 'skill2' ? 1 : 2;
    const skillId = HERO_SKILL_IDS[characterId][idx];
    if (skillId) this.playSkill(skillId);
  }

  /** Cached tanh soft-clip curve (WaveShaper): Math.tanh(x * k). */
  private softClipCurve(k: number): Float32Array {
    const cached = this.clipCurves.get(k);
    if (cached) return cached;
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i += 1) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * k);
    }
    this.clipCurves.set(k, curve);
    return curve;
  }

  /**
   * Shared SFX reverb send: one convolver (1.8s exponentially decaying
   * filtered-noise IR) per context, wet 0.55 into the compressor bus.
   * Bell/gong/tail layers tap their bus gain into it; sub-bass stays dry.
   */
  private getSfxReverb(ctx: AudioContext): AudioNode {
    if (this.sfxReverbNode && this.sfxReverbContext === ctx) return this.sfxReverbNode;
    const length = Math.max(1, Math.floor(ctx.sampleRate * 1.8));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < length; i += 1) {
      const t = i / length;
      lp += ((Math.random() * 2 - 1) - lp) * 0.22; // one-pole lowpass smoothing
      data[i] = lp * Math.pow(1 - t, 2.6) * 0.9;
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = buffer;
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    convolver.connect(wet);
    wet.connect(this.getSfxBus(ctx));
    this.sfxReverbNode = convolver;
    this.sfxReverbContext = ctx;
    return convolver;
  }

  /** Noise burst chopped by a square LFO gate (Zeko static, boss/lord charge-up). Routes through the basic-group sink so steal-fades reach it during basics. */
  private gatedNoiseBurst(
    duration: number,
    centerFreq: number,
    q: number,
    volume: number,
    lfoHz: number,
    delay = 0,
    filterType: BiquadFilterType = 'highpass',
  ): void {
    const scale = this.gainFor(false);
    if (scale <= 0.0005) return;
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const source = ctx.createBufferSource();
      source.buffer = this.getNoiseBuffer(ctx);
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(80, centerFreq), now);
      filter.Q.setValueAtTime(q, now);
      const gate = ctx.createGain();
      gate.gain.value = 0.5;
      const lfo = ctx.createOscillator();
      lfo.type = 'square';
      lfo.frequency.setValueAtTime(lfoHz, now);
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.5;
      lfo.connect(lfoDepth);
      lfoDepth.connect(gate.gain);
      const env = ctx.createGain();
      const vol = Math.max(0.0002, volume * scale * this.skillBoost);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + Math.min(0.008, duration * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      source.connect(filter);
      filter.connect(gate);
      gate.connect(env);
      env.connect(this.getSfxBus(ctx));
      if (this.basicGroupSink) this.basicGroupSink.push(env);
      source.start(now);
      lfo.start(now);
      source.stop(now + duration + 0.03);
      lfo.stop(now + duration + 0.03);
    } catch {
      // Audio is optional; gameplay must continue if a browser blocks it.
    }
  }

  /** Pitch-collapse tone with sine tremolo on its gain (boss dying power-down, phase pulse). */
  private tremoloTone(
    from: number,
    to: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    tremHz: number,
    delay = 0,
    clipK = 0,
  ): void {
    const scale = this.gainFor(false);
    if (scale <= 0.0005) return;
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, from), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, to), now + duration);
      const gain = ctx.createGain();
      const vol = Math.max(0.0002, volume * scale * this.skillBoost);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.55, now + Math.min(0.006, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(tremHz, now);
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = vol * 0.45;
      lfo.connect(lfoDepth);
      lfoDepth.connect(gain.gain);
      if (clipK > 0) {
        const shaper = ctx.createWaveShaper();
        shaper.curve = this.softClipCurve(clipK);
        osc.connect(shaper);
        shaper.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(this.getSfxBus(ctx));
      if (this.basicGroupSink) this.basicGroupSink.push(gain);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + duration + 0.03);
      lfo.stop(now + duration + 0.03);
    } catch {
      // Audio is optional; gameplay must continue if a browser blocks it.
    }
  }

  /** Oscillator through a sweeping filter (dark-brass stacks, phase-3 screech chord). */
  private sweepTone(
    type: OscillatorType,
    freq: number,
    duration: number,
    volume: number,
    delay: number,
    filterType: BiquadFilterType,
    filterFrom: number,
    filterMid: number | undefined,
    filterTo: number,
    filterQ: number,
    clipK = 0,
    reverbSend = 0,
  ): void {
    const scale = this.gainFor(false);
    if (scale <= 0.0005) return;
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freq), now);
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.setValueAtTime(filterQ, now);
      filter.frequency.setValueAtTime(Math.max(80, filterFrom), now);
      if (filterMid !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterMid), now + duration * 0.45);
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterTo), now + duration);
      } else {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterTo), now + duration);
      }
      const gain = ctx.createGain();
      const vol = Math.max(0.0002, volume * scale * this.skillBoost);
      gain.gain.setValueAtTime(0.0001, now);
      const attack = Math.min(0.03, duration * 0.2);
      gain.gain.linearRampToValueAtTime(vol, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      if (clipK > 0) {
        const shaper = ctx.createWaveShaper();
        shaper.curve = this.softClipCurve(clipK);
        osc.connect(shaper);
        shaper.connect(filter);
      } else {
        osc.connect(filter);
      }
      filter.connect(gain);
      gain.connect(this.getSfxBus(ctx));
      if (reverbSend > 0) {
        const send = ctx.createGain();
        send.gain.value = Math.min(1.5, reverbSend);
        gain.connect(send);
        send.connect(this.getSfxReverb(ctx));
      }
      if (this.basicGroupSink) this.basicGroupSink.push(gain);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    } catch {
      // Audio is optional; gameplay must continue if a browser blocks it.
    }
  }

  /** FM bell voice (carrier + modulator, index decays over the ring) — Lumi bells, Vexa heavy clang. */
  private fmTone(carrierFreq: number, duration: number, volume: number, delay = 0, modRatio = 2, index = 3, reverbSend = 0): void {
    const scale = this.gainFor(false);
    if (scale <= 0.0005) return;
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(Math.max(24, carrierFreq), now);
      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(Math.max(24, carrierFreq * modRatio), now);
      const modGain = ctx.createGain();
      modGain.gain.setValueAtTime(carrierFreq * index, now);
      modGain.gain.exponentialRampToValueAtTime(Math.max(24, carrierFreq * 0.05), now + duration);
      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      const gain = ctx.createGain();
      const vol = Math.max(0.0002, volume * scale * this.skillBoost);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.006, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      carrier.connect(gain);
      gain.connect(this.getSfxBus(ctx));
      if (reverbSend > 0) {
        const send = ctx.createGain();
        send.gain.value = Math.min(1.5, reverbSend);
        gain.connect(send);
        send.connect(this.getSfxReverb(ctx));
      }
      if (this.basicGroupSink) this.basicGroupSink.push(gain);
      carrier.start(now);
      mod.start(now);
      carrier.stop(now + duration + 0.025);
      mod.stop(now + duration + 0.025);
    } catch {
      // Audio is optional; gameplay must continue if a browser blocks it.
    }
  }

  /** Slow-swell triangle (detuned pairs swell then cut — Vexa's reverse-reverb drone feel). */
  private swellTone(freq: number, duration: number, volume: number, delay = 0, attackSec = 0.09): void {
    const scale = this.gainFor(false);
    if (scale <= 0.0005) return;
    const ctx = this.ensureContext(false);
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(Math.max(24, freq), now);
      const gain = ctx.createGain();
      const vol = Math.max(0.0002, volume * scale * this.skillBoost);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + Math.min(attackSec, duration * 0.8));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.getSfxBus(ctx));
      if (this.basicGroupSink) this.basicGroupSink.push(gain);
      osc.start(now);
      osc.stop(now + duration + 0.025);
    } catch {
      // Audio is optional; gameplay must continue if a browser blocks it.
    }
  }

  /** One basic-combo tier layer stack (BASIC_COMBO_SFX), jittered by the caller's micro-pitch factor. */
  private playBasicLayer(t: BasicHitSpec, j: number): void {
    if (t.whooshVol) {
      this.noiseBurst(t.whooshDur ?? 0.12, (t.whooshFrom ?? 2000) * j, t.whooshQ ?? 1.3, t.whooshVol, t.whooshDelaySec ?? 0, (t.whooshTo ?? t.whooshFrom ?? 2000) * j, false, t.whooshFilter ?? 'bandpass', t.whooshAttackSec ?? 0, 0, t.whooshMidFreq !== undefined ? t.whooshMidFreq * j : undefined, t.whooshMidFrac ?? 0.45);
    }
    if (t.bodyVol) {
      this.tone((t.bodyFrom ?? 220) * j, t.bodyDur ?? 0.1, t.bodyType ?? 'triangle', t.bodyVol, (t.bodyTo ?? t.bodyFrom ?? 220) * j, 0, false, 0, 0, t.bodyClipK ?? 0);
    }
    if (t.subVol) {
      this.tone((t.subFrom ?? 110) * j, t.subDur ?? 0.3, 'sine', t.subVol, (t.subTo ?? 40) * j, t.subDelaySec ?? 0);
    }
    if (t.tickVol) {
      this.tone((t.tickFrom ?? 3000) * j, t.tickDur ?? 0.04, 'sine', t.tickVol, (t.tickTo ?? t.tickFrom ?? 3000) * j, t.tickDelaySec ?? 0);
    }
    if (t.glissVol) {
      this.tone((t.glissFrom ?? 800) * j, t.glissDur ?? 0.15, t.glissType ?? 'sine', t.glissVol, (t.glissTo ?? t.glissFrom ?? 800) * j, t.glissDelaySec ?? 0);
    }
    if (t.gliss2Vol) {
      this.tone((t.gliss2From ?? 800) * j, t.gliss2Dur ?? 0.1, t.gliss2Type ?? 'sawtooth', t.gliss2Vol, (t.gliss2To ?? t.gliss2From ?? 800) * j, t.gliss2DelaySec ?? 0);
    }
    if (t.crackleVol && t.crackleTicks) {
      const vol = t.crackleVol;
      const step = t.crackleStepSec ?? 0.05;
      for (let idx = 0; idx < t.crackleTicks; idx += 1) {
        // Random gain-spike timing (±30% of step) so crackle never ticks mechanically.
        const delay = Math.max(0, (t.crackleStartSec ?? 0) + idx * step + (Math.random() - 0.5) * step * 0.6);
        this.noiseBurst(t.crackleDur ?? 0.03, (t.crackleFreq ?? 5000) * j, 2.2, vol, delay, undefined, false, t.crackleFilter ?? 'bandpass');
      }
    }
    if (t.gateLfoHz) {
      this.gatedNoiseBurst(t.gateDur ?? 0.12, (t.gateFreq ?? 3500) * j, 1.2, t.gateVol ?? 0.03, t.gateLfoHz, t.gateDelaySec ?? 0.01, 'highpass');
    }
    if (t.chimeVol && t.chimeNotes && t.chimeNotes.length > 0) {
      const vol = t.chimeVol;
      const notes = t.chimeNotes;
      const dur = t.chimeDur ?? 0.15;
      const step = t.chimeStepSec ?? 0.04;
      const delay0 = t.chimeDelaySec ?? 0;
      notes.forEach((f, idx) => {
        this.tone(f * j, dur, 'sine', vol, f * 0.995 * j, delay0 + idx * step);
      });
    }
    if (t.fmVol && t.fmNotes && t.fmNotes.length > 0) {
      const vol = t.fmVol;
      const notes = t.fmNotes;
      const dur = t.fmDur ?? 0.2;
      const delay0 = t.fmDelaySec ?? 0;
      const ratio = t.fmRatio ?? 2;
      const index = t.fmIndex ?? 3;
      notes.forEach((f, idx) => {
        this.fmTone(f * j, dur, vol, delay0 + idx * 0.015, ratio, index);
      });
    }
    if (t.swellVol && t.swellNotes && t.swellNotes.length > 0) {
      const vol = t.swellVol;
      const notes = t.swellNotes;
      const dur = t.swellDur ?? 0.2;
      const delay0 = t.swellDelaySec ?? 0;
      const attack = t.swellAttackSec ?? 0.09;
      notes.forEach((f) => {
        this.swellTone(f * j, dur, vol, delay0, attack);
      });
    }
    if (t.shimmerVol) {
      this.noiseBurst(t.shimmerDur ?? 0.2, (t.shimmerFreq ?? 5200) * j, 1.4, t.shimmerVol, t.shimmerDelaySec ?? 0, undefined, false, 'highpass', t.shimmerAttackSec ?? 0.08);
    }
  }

  /**
   * Polyphony cap for basics (sheet: 2–3 overlapping voices per hero):
   * prune finished groups, then fade-steal the oldest group(s) at 40ms
   * so at most 3 basic groups per hero sound at once.
   */
  private stealBasicVoice(hero: CharacterId): void {
    const ctx = this.context;
    if (!ctx) return;
    const now = ctx.currentTime;
    this.basicVoices = this.basicVoices.filter((v) => v.endsAt > now);
    const active = this.basicVoices.filter((v) => v.hero === hero);
    while (active.length >= 6) {
      const oldest = active.shift();
      if (!oldest) break;
      this.basicVoices = this.basicVoices.filter((v) => v !== oldest);
      oldest.gains.forEach((g) => {
        try {
          g.gain.linearRampToValueAtTime(0.0001, now + 0.04);
        } catch {
          // Node already stopped — nothing to fade.
        }
      });
    }
  }

  /**
   * Continuous basic attacks: per-hero 3-hit rhythmic combo + heavy
   * finisher (BASIC_COMBO_SFX). comboStep cycles 1→2→3 in the sim;
   * isHeavy selects the finisher tier. Every hit gets ±5.5% micro-pitch
   * jitter so rapid mashing never sounds robotic.
   */
  /** Synthesized basic tier (fallback when no generated file exists for it). */
  private playBasicSynth(hero: CharacterId, tier: BasicHitSpec, j: number): void {
    this.stealBasicVoice(hero);
    const sink: GainNode[] = [];
    this.basicGroupSink = sink;
    const prevBoost = this.skillBoost;
    this.skillBoost = SKILL_SFX_GAIN;
    try {
      this.playBasicLayer(tier, j);
    } finally {
      this.skillBoost = prevBoost;
      this.basicGroupSink = null;
    }
    if (this.context && sink.length > 0) {
      this.basicVoices.push({ hero, gains: sink, endsAt: this.context.currentTime + (tier.totalDur ?? 0.35) });
    }
    return;
  }

  private preloadBasicBuffer(key: string): void {
    if (this.basicBufferCache.has(key) || this.basicBufferLoading.has(key) || this.basicSfxUnavailable.has(key)) return;
    const ctx = this.ensureContext();
    if (!ctx || typeof fetch !== 'function' || typeof ctx.decodeAudioData !== 'function') return;
    this.basicBufferLoading.add(key);
    void fetch(assetUrl(key))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        // Trim leading silence so the sound starts right at the first audible transient.
        let firstSample = 0;
        const threshold = 0.02;
        outer: for (let i = 0; i < buffer.length; i += 1) {
          for (let ch = 0; ch < buffer.numberOfChannels; ch += 1) {
            if (Math.abs(buffer.getChannelData(ch)[i]) >= threshold) {
              firstSample = i;
              break outer;
            }
          }
        }
        const backOff = Math.floor(buffer.sampleRate * 0.005);
        const startOffset = Math.max(0, firstSample - backOff) / buffer.sampleRate;
        this.basicBufferCache.set(key, { buffer, startOffset });
      })
      .catch(() => {
        this.basicSfxUnavailable.add(key);
      })
      .finally(() => {
        this.basicBufferLoading.delete(key);
      });
  }

  /**
   * Generated-file basic tier: prefers pre-decoded Web Audio AudioBuffer with
   * automatic leading-silence trim (zero latency & tight overlapping combos).
   * Falls back to synth while decoding or if missing.
   */
  private tryPlayBasicFile(hero: CharacterId, tierKey: BasicTierKey, _tier: BasicHitSpec, j: number): boolean {
    const key = `sfx/basic/${hero}/${BASIC_SFX_FILES[hero][tierKey]}`;
    if (this.basicSfxUnavailable.has(key)) return false;
    this.preloadBasicBuffer(key);
    const entry = this.basicBufferCache.get(key);
    if (!entry) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      const tierPitch =
        hero === 'yuki' || hero === 'ren'
          ? (tierKey === 'hit2' ? 1.14 : tierKey === 'hit3' ? 0.86 : tierKey === 'heavy' ? 0.78 : 1)
          : hero === 'lumi'
            ? (tierKey === 'hit2' ? 1.1 : tierKey === 'hit3' ? 0.92 : tierKey === 'heavy' ? 0.82 : 1)
            : hero === 'vexa' || hero === 'hana'
              ? (tierKey === 'hit2' ? 1.12 : tierKey === 'hit3' ? 0.88 : tierKey === 'heavy' ? 0.8 : 1)
              : hero === 'theo'
                ? (tierKey === 'hit2' ? 0.86 : tierKey === 'hit3' ? 0.74 : tierKey === 'heavy' ? 0.62 : 0.98)
                : 1;
      source.buffer = entry.buffer;
      source.playbackRate.value = j * tierPitch;
      const heroVol = hero === 'hana' ? 0.95 : 1;
      gain.gain.value = Math.max(0, Math.min(1, BASIC_FILE_VOLUME * heroVol * this.gainFor(false)));
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        try {
          source.disconnect();
          gain.disconnect();
        } catch {
          // Ignore teardown errors.
        }
      };
      source.start(ctx.currentTime, entry.startOffset);
      return true;
    } catch {
      return false;
    }
  }

  /** Warm the generated-basic buffers for a hero (missing files just mark unavailable). */
  preloadBasicSfx(hero: CharacterId): void {
    (Object.keys(BASIC_SFX_FILES[hero]) as BasicTierKey[]).forEach((tierKey) => {
      this.preloadBasicBuffer(`sfx/basic/${hero}/${BASIC_SFX_FILES[hero][tierKey]}`);
    });
    if (hero === 'lumi') this.preloadBasicBuffer('sfx/basic/lumi/impact.mp3');
  }

  playBasic(characterId: CharacterId, comboStep = 1, isHeavy = false): void {
    const j = this.jitter(0.05);
    const tiers = BASIC_COMBO_SFX[characterId];
    const tierKey: BasicTierKey = isHeavy ? 'heavy' : comboStep >= 3 ? 'hit3' : comboStep === 2 ? 'hit2' : 'hit1';
    const tier = tiers[tierKey];
    // Jorux's, Asta's, and Gwyn's basic combos carry recorded kiai (atk1/2/3 by tier)
    // over the punch SFX; heroes without a set stay silent here.
    const atkVoice = characterId === 'jorux' || characterId === 'asta' || characterId === 'gwyn'
      ? (tierKey === 'hit1' ? 'atk1' as const : tierKey === 'hit2' ? 'atk2' as const : 'atk3' as const)
      : undefined;
    if (this.tryPlayBasicFile(characterId, tierKey, tier, j)) {
      if (atkVoice) this.playVoice(atkVoice, 0, characterId);
      return;
    }
    this.playBasicSynth(characterId, tier, j);
    if (atkVoice) this.playVoice(atkVoice, 0, characterId);
  }

  /** Yuki Frostbite: a demon froze solid at 5 Chilled stacks (glass snap). */
  playYukiFreeze(): void {
    const t = YUKI_SFX.freeze;
    const j = this.jitter(0.045);
    this.noiseBurst(t.crackDur, t.crackFrom * j, t.crackQ, t.crackVol, 0, t.crackTo * j);
    for (let i = 0; i < t.ticks; i += 1) {
      this.noiseBurst(t.tickDur, t.tickFreq * j * (1 - i * 0.07), 3.0, t.tickVol * (1 - i * 0.12), i * t.tickStepSec, t.tickFreq * 0.7 * j);
    }
    this.tone(t.bodyFrom * j, t.bodyDur, 'triangle', t.bodyVol, t.bodyTo * j, 0);
  }

  /** Yuki Shatter passive: a strike detonated a frozen demon's ice shell. */
  playYukiShatter(): void {
    const t = YUKI_SFX.shatter;
    const j = this.jitter(0.045);
    this.noiseBurst(t.crackDur, t.crackFrom * j, t.crackQ, t.crackVol, 0, t.crackTo * j);
    for (let i = 0; i < t.ticks; i += 1) {
      this.noiseBurst(t.tickDur, t.tickFreq * j * (0.8 + Math.random() * 0.5), 3.0, t.tickVol, t.washDelaySec + i * t.tickStepSec, t.tickFreq * 0.6 * j);
    }
    this.noiseBurst(t.washDur, t.washFrom * j, t.washQ, t.washVol, t.washDelaySec, t.washTo * j);
    this.tone(t.bodyFrom * j, t.bodyDur, 'triangle', t.bodyVol, t.bodyTo * j, 0);
  }

  /** Asta Clover Mote spawn: sprouting pop + dewdrop plink + two-note chime. */
  playCloverSpawn(): void {
    const now = performance.now();
    if (now - this.lastCloverSfxAt.spawn < 180) return;
    this.lastCloverSfxAt.spawn = now;
    const t = ASTA_SFX.cloverSpawn;
    const j = this.jitter(0.04);
    this.tone(t.popFreq * j, t.popDur, 'triangle', t.popVol, t.popFreq * 0.6 * j, 0);
    t.notes.forEach((f, i) => this.tone(f * j, t.noteDur, 'sine', t.vol, undefined, 0.03 + i * t.noteStepSec));
  }

  /** Asta Clover Mote magnet zip: sparkle sweep rising toward the hero. */
  playCloverMagnet(): void {
    const now = performance.now();
    if (now - this.lastCloverSfxAt.magnet < 300) return;
    this.lastCloverSfxAt.magnet = now;
    const t = ASTA_SFX.cloverMagnet;
    const j = this.jitter(0.04);
    this.tone(t.zipFrom * j, t.zipDur, 'sine', t.vol, t.zipTo * j, 0);
    t.sparkleNotes.forEach((f, i) => this.tone(f * j, 0.12, 'sine', t.sparkleVol, undefined, 0.08 + i * 0.07));
  }

  /** Asta Clover Mote pickup: warm bell burst + chime cascade + breeze fade. */
  playCloverPickup(): void {
    const now = performance.now();
    if (now - this.lastCloverSfxAt.pickup < 200) return;
    this.lastCloverSfxAt.pickup = now;
    const t = ASTA_SFX.cloverPickup;
    const j = this.jitter(0.04);
    this.tone(t.bellFreq * j, t.bellDur, 'sine', t.bellVol, t.bellFreq * 0.995 * j, 0);
    this.tone(t.bellFreq * 2.76 * j, t.bellDur * 0.5, 'sine', t.bellVol * 0.32, undefined, 0);
    t.cascadeNotes.forEach((f, i) => this.tone(f * j, t.cascadeDur, 'sine', t.cascadeVol, undefined, 0.04 + i * t.cascadeStepSec));
    this.noiseBurst(t.breezeDur, t.breezeFrom * j, 0.8, t.breezeVol, 0.05, t.breezeTo * j, false, 'bandpass', 0.12);
  }

  /** Gwyn projectile launch (gwyn_proj_fire/travel/hit): spectral crescent zing +
   *  whispering travel hum with ember crackle -> cold glass-tick impact. */
  playGwynProjLaunch(): void {
    const now = performance.now();
    if (now - this.lastGwynSfxAt.proj < 160) return;
    this.lastGwynSfxAt.proj = now;
    const t = GWYN_SFX.projLaunch;
    const j = this.jitter(0.04);
    this.noiseBurst(t.fireDur, t.fireFrom * j, 1.6, t.fireVol, 0, t.fireTo * j, false, 'bandpass', 0.02);
    this.tone(t.zingFreq * j, t.zingDur, 'sine', t.zingVol, t.zingFreq * 1.3 * j, 0);
    this.tone(t.humFreq * j, t.humDur, 'triangle', t.humVol, t.humTo * j, t.humDelaySec);
    for (let i = 0; i < t.crackleTicks; i += 1) {
      this.noiseBurst(0.03, t.crackleFreq * j, 2.2, t.crackleVol, t.humDelaySec + 0.07 + i * t.crackleStepSec, undefined, false, 'highpass');
    }
    this.tone(t.hitTickFreq * j, t.hitTickDur, 'sine', t.hitTickVol, t.hitTickFreq * 0.7 * j, t.hitDelaySec);
    this.noiseBurst(0.09, 1100 * j, 0.9, t.hitBurstVol, t.hitDelaySec, 350 * j, false, 'lowpass', 0.01);
  }

  /** Gwyn remnant drop (F01): soft lantern chime falling into an obsidian puddle blip. */
  playGwynRemnantDrop(): void {
    const now = performance.now();
    if (now - this.lastGwynSfxAt.remnant < 180) return;
    this.lastGwynSfxAt.remnant = now;
    const t = GWYN_SFX.remnantDrop;
    const j = this.jitter(0.04);
    this.tone(t.chimeFreq * j, t.chimeDur, 'sine', t.chimeVol, t.chimeTo * j, 0);
    this.tone(t.dropFrom * j, t.dropDur, 'sine', t.dropVol, t.dropTo * j, 0.02);
    this.tone(t.bubbleFreq * j, t.bubbleDur, 'sine', t.bubbleVol, t.bubbleFreq * 1.4 * j, t.bubbleDelaySec);
    this.tone(t.bubbleFreq * 1.18 * j, t.bubbleDur, 'sine', t.bubbleVol * 0.8, t.bubbleFreq * 1.6 * j, t.bubbleDelaySec + t.bubbleStepSec);
  }

  /** Gwyn extraction trigger (F02-F03): rune ring flare + shadow-smoke column +
   *  rattling plate armor -> spectral cyan ignition. */
  playGwynCloneExtract(): void {
    const now = performance.now();
    if (now - this.lastGwynSfxAt.extract < 220) return;
    this.lastGwynSfxAt.extract = now;
    const t = GWYN_SFX.cloneExtract;
    const j = this.jitter(0.04);
    this.noiseBurst(t.ringDur, t.ringFrom * j, 1.2, t.ringVol, 0, t.ringTo * j, false, 'bandpass', 0.05);
    this.noiseBurst(t.smokeDur, t.smokeFrom * j, 0.7, t.smokeVol, 0.02, t.smokeTo * j, false, 'lowpass', 0.1);
    for (let i = 0; i < t.armorTicks; i += 1) {
      this.noiseBurst(0.035, (t.armorFreq + i * 260) * j, 2.6, t.armorVol, t.armorDelaySec + i * t.armorStepSec, undefined, false, 'bandpass');
    }
    this.tone(t.igniteFreq * j, t.igniteDur, 'sine', t.igniteVol, t.igniteFreq * 1.01 * j, t.igniteDelaySec);
    this.tone(t.subFrom * j, t.subDur, 'sine', t.subVol, t.subTo * j, t.subDelaySec);
  }

  /** Gwyn clone slash 1 (F10): short ghostly cleave, higher + quieter than hero basics. */
  playGwynCloneSlash1(): void {
    const now = performance.now();
    if (now - this.lastGwynSfxAt.slash1 < 120) return;
    this.lastGwynSfxAt.slash1 = now;
    const t = GWYN_SFX.cloneSlash1;
    const j = this.jitter(0.05);
    this.noiseBurst(t.whooshDur, t.whooshFrom * j, 1.8, t.whooshVol, 0, t.whooshTo * j, false, 'bandpass', 0.015);
    this.noiseBurst(t.hissDur, t.hissFreq * j, 1.2, t.hissVol, 0.02, t.hissFreq * 0.6 * j, false, 'highpass', 0.02);
    this.tone(t.ringFreq * j, t.ringDur, 'sine', t.ringVol, t.ringFreq * 0.94 * j, 0.03);
  }

  /** Gwyn clone slash 2 (F11): dark crescent sweep + cyan ember crackle + sub-thump. */
  playGwynCloneSlash2(): void {
    const now = performance.now();
    if (now - this.lastGwynSfxAt.slash2 < 140) return;
    this.lastGwynSfxAt.slash2 = now;
    const t = GWYN_SFX.cloneSlash2;
    const j = this.jitter(0.05);
    this.noiseBurst(t.whooshDur, t.whooshFrom * j, 1.6, t.whooshVol, 0, t.whooshTo * j, false, 'bandpass', 0.02);
    for (let i = 0; i < t.crackleTicks; i += 1) {
      this.noiseBurst(0.03, t.crackleFreq * j, 2.4, t.crackleVol, t.crackleDelaySec + i * t.crackleStepSec, undefined, false, 'highpass');
    }
    this.tone(t.subFrom * j, t.subDur, 'sine', t.subVol, t.subTo * j, t.subDelaySec);
  }

  /** Gwyn clone shatter (F13-F15, hp death): obsidian armor crack + spectral burst. */
  playGwynCloneShatter(): void {
    const now = performance.now();
    if (now - this.lastGwynSfxAt.shatter < 200) return;
    this.lastGwynSfxAt.shatter = now;
    const t = GWYN_SFX.cloneShatter;
    const j = this.jitter(0.05);
    this.noiseBurst(t.crackDur, t.crackFreq * j, 3.0, t.crackVol, 0, undefined, false, 'highpass');
    this.noiseBurst(t.crackDur, t.crack2Freq * j, 3.0, t.crack2Vol, t.crack2DelaySec, undefined, false, 'highpass');
    this.noiseBurst(t.burstDur, t.burstFrom * j, 0.8, t.burstVol, t.burstDelaySec, t.burstTo * j, false, 'lowpass', 0.02);
    this.noiseBurst(t.ashDur, t.ashFrom * j, 1.0, t.ashVol, t.ashDelaySec, t.ashTo * j, false, 'highpass', 0.08);
    this.tone(t.subFrom * j, t.subDur, 'sine', t.subVol, t.subTo * j, t.subDelaySec);
  }

  /** Gwyn clone dissolve (F16, natural expiry): exhaling cold puff + dying crystal sparks. */
  playGwynCloneDissolve(): void {
    const now = performance.now();
    if (now - this.lastGwynSfxAt.dissolve < 260) return;
    this.lastGwynSfxAt.dissolve = now;
    const t = GWYN_SFX.cloneDissolve;
    const j = this.jitter(0.04);
    this.noiseBurst(t.puffDur, t.puffFrom * j, 0.9, t.puffVol, 0, t.puffTo * j, false, 'lowpass', 0.08);
    this.tone(t.fallFrom * j, t.fallDur, 'sine', t.fallVol, t.fallTo * j, 0);
    t.sparkNotes.forEach((f, i) => this.tone(f * j, t.sparkDur, 'sine', t.sparkVol, f * 0.97 * j, t.sparkDelaySec + i * t.sparkStepSec));
  }


  /** Gwyn PvP shadow-claim: cold toll + claim shimmer at 3 soldiers. */
  playGwynShadowClaim(): void {
    const now = performance.now();
    if (now - this.lastGwynSfxAt.claim < 400) return;
    this.lastGwynSfxAt.claim = now;
    const t = GWYN_SFX.shadowClaim;
    const j = this.jitter(0.03);
    this.tone(t.tollFreq * j, t.tollDur, 'sine', t.tollVol, t.tollFreq * 0.99 * j, 0);
    t.shimmerNotes.forEach((f, i) => this.tone(f * j, 0.3, 'sine', t.shimmerVol, undefined, i * t.shimmerStepSec));
  }

  /** Unique Web Audio synthesis recipe for each of the 18 hunter skills. */
  playSkill(skill: SkillId): void {
    const nowMs = performance.now();
    const prevAt = this.lastSkillPlayedAt.get(skill) ?? 0;
    if (nowMs - prevAt < 45) return;
    this.lastSkillPlayedAt.set(skill, nowMs);
    const j = this.jitter(0.045);
    this.skillBoost = SKILL_SFX_GAIN;
    switch (skill) {
      // ── Yuki (Frostblade) ──
      case 'frostCrescent': {
        // Launch whoosh + low thump, airy echo swell, soft travel rush, ice-crackle ticks.
        const t = YUKI_SFX.crescent;
        this.noiseBurst(t.launchNoiseDur, t.launchNoiseFrom * j, t.launchNoiseQ, t.launchNoiseVol, 0, t.launchNoiseTo * j);
        this.tone(t.launchThumpFrom * j, t.launchThumpDur, 'triangle', t.launchThumpVol, t.launchThumpTo * j, t.launchThumpDelaySec);
        this.noiseBurst(t.echoDur, t.echoNoiseFrom * j, t.echoNoiseQ, t.echoVol, t.echoDelaySec, t.echoNoiseTo * j, false, 'bandpass', t.echoAttackSec);
        this.noiseBurst(t.travelDur, t.travelNoiseFrom * j, t.travelNoiseQ, t.travelVol, t.travelDelaySec, t.travelNoiseTo * j, false, 'bandpass', t.travelAttackSec);
        for (let i = 0; i < t.crackTicks; i += 1) {
          this.noiseBurst(t.crackDur, t.crackFreq * j * (0.85 + Math.random() * 0.35), t.crackQ, t.crackVol, t.crackDelaySec + i * t.crackStepSec);
        }
        break;
      }
      case 'glacialSpire': {
        // Five staggered eruptions: lowpass rumble + body drop + crack + ice ticks, + cold linger.
        const t = YUKI_SFX.spire;
        for (let i = 0; i < t.eruptions; i += 1) {
          const at = i * t.eruptionGapSec;
          this.noiseBurst(t.rumbleDur, t.rumbleFrom * j, 0.7, t.rumbleVol, at, t.rumbleTo * j, false, 'lowpass');
          this.tone(t.bodyFrom * j, t.bodyDur, 'triangle', t.bodyVol, t.bodyTo * j, at);
          this.noiseBurst(t.crackDur, t.crackFrom * j, t.crackQ, t.crackVol, at + t.crackDelaySec, t.crackTo * j);
          for (let k = 0; k < 2; k += 1) {
            this.noiseBurst(t.tickDur, t.tickFreq * j * (0.8 + Math.random() * 0.5), 3.0, t.tickVol, at + t.tickDelaySec + k * 0.03);
          }
        }
        this.noiseBurst(t.lingerDur, t.lingerFrom * j, t.lingerQ, t.lingerVol, t.lingerDelaySec, t.lingerTo * j);
        break;
      }
      case 'blizzardTempest': {
        // Gust front + ice-tick sparkle, then the sustained 3s storm bed underneath.
        const t = YUKI_SFX.tempest;
        this.noiseBurst(t.gustDur, t.gustFrom * j, t.gustQ, t.gustVol, 0, t.gustTo * j);
        this.noiseBurst(t.gust2Dur, t.gust2From * j, 1.6, t.gust2Vol, t.gust2DelaySec, t.gust2To * j);
        for (let i = 0; i < t.crystalTicks; i += 1) {
          this.noiseBurst(t.crystalDur, t.crystalFreq * j * (0.8 + Math.random() * 0.45), 3.0, t.crystalVol, i * t.crystalStepSec);
        }
        for (let i = 0; i < t.debrisTicks; i += 1) {
          this.noiseBurst(t.debrisDur, t.debrisFreq * j, 3.0, t.debrisVol, t.debrisStartSec + i * t.debrisStepSec + Math.random() * 0.15);
        }
        this.startYukiStorm();
        break;
      }

      // ── Ren (Flame Striker) ──
      case 'blazingLunge': {
        // Draw ticks -> ignition fwoosh -> flame whoosh (syncs "burn through!") -> ember tail.
        const t = REN_SFX.lunge;
        for (let i = 0; i < t.drawTicks; i += 1) {
          this.noiseBurst(t.drawDur, t.drawFreq * j * (0.9 + Math.random() * 0.25), 3.0, t.drawVol, i * t.drawStepSec);
        }
        this.noiseBurst(t.igniteDur, t.igniteFrom * j, t.igniteQ, t.igniteVol, 0, t.igniteTo * j, false, 'bandpass', t.igniteAttackSec);
        this.noiseBurst(t.whooshDur, t.whooshFrom * j, t.whooshQ, t.whooshVol, t.whooshDelaySec, t.whooshTo * j, false, 'bandpass', t.whooshAttackSec);
        for (let i = 0; i < t.crackTicks; i += 1) {
          this.noiseBurst(t.crackDur, t.crackFreq * j * (0.85 + Math.random() * 0.35), 2.8, t.crackVol, t.crackDelaySec + i * t.crackStepSec);
        }
        this.noiseBurst(t.emberDur, t.emberFrom * j, t.emberQ, t.emberVol, t.emberDelaySec, t.emberTo * j, false, 'bandpass', t.emberAttackSec);
        break;
      }
      case 'flameWheel': {
        // Jet-ignition pop -> rushing flame streak panning left-to-right -> skid thud + sparks.
        const t = REN_SFX.wheel;
        this.noiseBurst(t.popDur, t.popFrom * j, 0.7, t.popVol, 0, t.popTo * j, false, 'lowpass');
        this.tone(t.popBodyFrom * j, t.popBodyDur, 'sine', t.popBodyVol, t.popBodyTo * j);
        this.noiseBurst(t.rushDur, t.rushFrom * j, t.rushQ, t.rushVol, t.rushDelaySec, t.rushTo * j, false, 'bandpass', t.rushAttackSec, t.rushPan);
        this.noiseBurst(0.45, t.rush2From * j, t.rush2Q, t.rush2Vol, t.rush2DelaySec, t.rush2To * j, false, 'bandpass', 0.08, t.rush2Pan);
        this.noiseBurst(t.skidDur, t.skidFrom * j, 0.7, t.skidVol, t.skidDelaySec, t.skidTo * j, false, 'lowpass');
        for (let i = 0; i < t.sparkTicks; i += 1) {
          this.noiseBurst(t.sparkDur, t.sparkFreq * j * (0.8 + Math.random() * 0.45), 3.0, t.sparkVol, t.sparkDelaySec + i * t.sparkStepSec);
        }
        break;
      }
      case 'dragonsBreath': {
        // Sub rumble + charge whirl -> lowpass furnace roar (voice band stays clear) -> embers/ash tail.
        const t = REN_SFX.breath;
        this.tone(t.rumbleFrom * j, t.rumbleDur, 'sine', t.rumbleVol, t.rumbleTo * j);
        this.noiseBurst(t.chargeDur, t.chargeFrom * j, 0.7, t.chargeVol, 0, t.chargeTo * j, false, 'lowpass', t.chargeAttackSec);
        this.noiseBurst(t.roarDur, t.roarFrom * j, 0.7, t.roarVol, t.roarDelaySec, t.roarTo * j, false, 'lowpass', t.roarAttackSec);
        this.noiseBurst(t.columnDur, t.columnFrom * j, t.columnQ, t.columnVol, t.columnDelaySec, t.columnTo * j, false, 'bandpass', t.columnAttackSec);
        for (let i = 0; i < t.emberTicks; i += 1) {
          this.noiseBurst(t.emberDur, t.emberFreq * j * (0.8 + Math.random() * 0.45), 3.0, t.emberVol, t.emberStartSec + i * t.emberStepSec);
        }
        this.noiseBurst(t.ashDur, t.ashFrom * j, t.ashQ, t.ashVol, t.ashDelaySec, t.ashTo * j, false, 'bandpass', t.ashAttackSec);
        this.tone(t.tailFrom * j, t.tailDur, 'sine', t.tailVol, t.tailTo * j, t.tailDelaySec);
        break;
      }

      // ── Zeko (Thunder-Spark) ──
      case 'voltDash': {
        // Snap pop -> plasma zip whoosh + static crackle -> ozone fizzle tail.
        const t = ZEKO_SFX.voltDash;
        this.noiseBurst(t.snapDur, t.snapFreq * j, t.snapQ, t.snapVol);
        this.tone(t.snapToneFrom * j, t.snapToneDur, 'sine', t.snapToneVol, t.snapToneTo * j);
        this.noiseBurst(t.zipDur, t.zipFrom * j, t.zipQ, t.zipVol, t.zipDelaySec, t.zipTo * j, false, 'bandpass', t.zipAttackSec);
        for (let i = 0; i < t.crackleTicks; i += 1) {
          this.noiseBurst(t.crackleDur, t.crackleFreq * j * (0.85 + Math.random() * 0.35), 2.8, t.crackleVol, t.crackleStartSec + i * t.crackleStepSec);
        }
        this.noiseBurst(t.fizzleDur, t.fizzleFreq * j, 0.8, t.fizzleVol, t.fizzleDelaySec, undefined, false, 'highpass', t.fizzleAttackSec);
        break;
      }
      case 'stormbellSpin': {
        // FM bronze-electric bell strike -> L/R spinning vortex slices -> thunderbolt crack + sub slam -> static & rumble.
        const t = ZEKO_SFX.stormbell;
        this.fmTone(659.25 * j, 0.65, 0.042, 0, 2.4, 2.8);
        this.noiseBurst(t.coilNoiseDur, t.coilNoiseFrom * j, t.coilNoiseQ, t.coilNoiseVol, 0, t.coilNoiseTo * j, false, 'bandpass', t.coilAttackSec);
        this.tone(t.coilToneFrom * j, t.coilToneDur, 'triangle', t.coilToneVol, t.coilToneTo * j);
        // 3 swirling stereo blade-wind slices across the spin
        [-0.45, 0.45, -0.3].forEach((pan, idx) => {
          this.noiseBurst(0.14, (1400 + idx * 350) * j, 2.0, 0.072, 0.05 + idx * 0.11, (5200 + idx * 400) * j, false, 'bandpass', 0.015, pan);
        });
        this.noiseBurst(t.crackDur, t.crackFrom * j, t.crackQ, t.crackVol, t.crackDelaySec, t.crackTo * j);
        this.noiseBurst(t.arcDur, t.arcFrom * j, t.arcQ, t.arcVol, t.arcDelaySec, t.arcTo * j);
        this.tone(t.lowFrom * j, t.lowDur, 'sine', t.lowVol, t.lowTo * j, t.lowDelaySec);
        this.noiseBurst(t.rumbleDur, t.rumbleFrom * j, 0.7, t.rumbleVol, t.rumbleDelaySec, t.rumbleTo * j, false, 'lowpass', t.rumbleAttackSec);
        this.fmTone(987.77 * j, 0.55, 0.022, 0.24, 2.0, 1.8);
        for (let i = 0; i < t.staticTicks; i += 1) {
          this.noiseBurst(t.staticDur, t.staticFreq * j * (0.8 + Math.random() * 0.45), 3.0, t.staticVol, t.staticStartSec + i * t.staticStepSec);
        }
        break;
      }
      case 'cracklingBarrage': {
        // Tesla coil charge -> 6 stereo-panning lightning arcs (whip + snap tone + punch) -> static bed -> crescendo & ozone tail.
        const t = ZEKO_SFX.barrage;
        this.tone(420 * j, 0.2, 'triangle', 0.03, 1800 * j, 0);
        this.noiseBurst(t.igniteDur, t.igniteFrom * j, t.igniteQ, t.igniteVol, 0, t.igniteTo * j, false, 'bandpass', t.igniteAttackSec);
        this.gatedNoiseBurst(0.78, 3800 * j, 1.2, 0.032, 48, 0.16, 'highpass');
        for (let i = 0; i < t.zapTicks; i += 1) {
          const delay = t.zapStartSec + i * t.zapStepSec;
          const pan = t.zapPans[i % t.zapPans.length];
          const pitchLift = 1 + i * 0.06;
          this.noiseBurst(t.zapDur, t.zapFrom * j * pitchLift, t.zapQ, t.zapVol, delay, t.zapTo * j, false, 'bandpass', 0, pan);
          this.tone(2400 * j * pitchLift, 0.075, 'triangle', 0.034, 520 * j, delay, false, pan);
          this.tone(180 * j, 0.085, 'sine', 0.042, 64 * j, delay, false, pan);
        }
        // Final crescendo discharge
        this.tone(128 * j, 0.38, 'sine', 0.095, 38 * j, 0.9);
        this.tone(t.humFreq * j, t.humDur, 'sine', t.humVol, t.humFreq * 0.98 * j, t.humDelaySec);
        this.noiseBurst(t.sizzleDur, t.sizzleFreq * j, 0.8, t.sizzleVol, t.sizzleDelaySec, undefined, false, 'highpass', t.sizzleAttackSec);
        for (let i = 0; i < t.sparkTicks; i += 1) {
          this.noiseBurst(t.sparkDur, t.sparkFreq * j * (0.8 + Math.random() * 0.45), 3.0, t.sparkVol, t.sparkStartSec + i * t.sparkStepSec);
        }
        break;
      }

      // ── Lumi (Spirit Weaver) ──
      case 'spiritBloomBarrage': {
        // Harp draw gliss -> arrow zips (panning) -> bloom detonation chimes + soft thump.
        const t = LUMI_SFX.bloomBarrage;
        t.drawNotes.forEach((f, idx) => {
          this.tone(f * j, t.drawDur, 'triangle', t.drawVol, f * 1.03 * j, idx * t.drawStepSec);
        });
        for (let i = 0; i < t.zipTicks; i += 1) {
          const pan = t.zipPans[i % t.zipPans.length];
          this.noiseBurst(t.zipDur, t.zipFrom * j, t.zipQ, t.zipVol, t.zipStartSec + i * t.zipStepSec, t.zipTo * j, false, 'bandpass', 0.02, pan);
        }
        this.noiseBurst(t.trailDur, t.trailFreq * j, 0.8, t.trailVol, t.trailDelaySec, undefined, false, 'highpass', t.trailAttackSec);
        t.bloomNotes.forEach((f, idx) => {
          this.tone(f * j, t.bloomDur, 'sine', t.bloomVol, f * 1.01 * j, t.bloomDelaySec + idx * t.bloomStepSec);
        });
        this.tone(t.bloomThumpFrom * j, t.bloomThumpDur, 'triangle', t.bloomThumpVol, t.bloomThumpTo * j, t.bloomThumpDelaySec);
        this.noiseBurst(t.bloomNoiseDur, t.bloomNoiseFrom * j, 0.7, t.bloomNoiseVol, t.bloomNoiseDelaySec, t.bloomNoiseTo * j, false, 'lowpass');
        break;
      }
      case 'spiritLattice': {
        // Thread-weave glissando -> shimmering snare ticks -> bind chime -> shatter sparkles -> airy tail.
        const t = LUMI_SFX.lattice;
        t.weaveNotes.forEach((f, idx) => {
          this.tone(f * j, t.weaveDur, 'triangle', t.weaveVol, f * 1.02 * j, idx * t.weaveStepSec);
        });
        for (let i = 0; i < t.shimmerTicks; i += 1) {
          const pan = t.shimmerPans[i % t.shimmerPans.length];
          this.noiseBurst(t.shimmerDur, t.shimmerFreq * j * (0.9 + Math.random() * 0.2), 2.8, t.shimmerVol, t.shimmerStartSec + i * t.shimmerStepSec, undefined, false, 'highpass', 0, pan);
        }
        t.bindNotes.forEach((f) => {
          this.tone(f * j, t.bindDur, 'sine', t.bindVol, f * 0.99 * j, t.bindDelaySec);
        });
        for (let i = 0; i < t.shatterTicks; i += 1) {
          this.noiseBurst(t.shatterDur, t.shatterFreq * j * (0.85 + Math.random() * 0.3), 2.8, t.shatterVol, t.shatterStartSec + i * t.shatterStepSec, undefined, false, 'highpass');
        }
        t.shatterNotes.forEach((f, idx) => {
          this.tone(f * j, t.shatterNoteDur, 'sine', t.shatterNoteVol, f * 1.01 * j, t.shatterNoteDelaySec + idx * 0.04);
        });
        this.noiseBurst(t.tailDur, t.tailFrom * j, t.tailQ, t.tailVol, t.tailDelaySec, t.tailTo * j, false, 'bandpass', t.tailAttackSec);
        break;
      }
      case 'faerieWard': {
        // Choir-pad swell + bell ignition -> warm harmonic bloom -> flutter chimes -> aura tail. No harsh transients.
        const t = LUMI_SFX.faerieWard;
        this.noiseBurst(t.padDur, t.padFrom * j, 0.7, t.padVol, 0, t.padTo * j, false, 'lowpass', t.padAttackSec);
        this.tone(t.bellFrom * j, t.bellDur, 'sine', t.bellVol, t.bellTo * j, t.bellDelaySec);
        this.tone(t.bell2From * j, t.bell2Dur, 'sine', t.bell2Vol, t.bell2From * 1.01 * j, t.bell2DelaySec);
        t.chordNotes.forEach((f, idx) => {
          this.tone(f * j, t.chordDur, 'sine', t.chordVol, f * 1.005 * j, t.chordDelaySec + idx * t.chordStepSec);
        });
        this.tone(t.warmFrom * j, t.warmDur, 'triangle', t.warmVol, t.warmTo * j, t.warmDelaySec);
        for (let i = 0; i < t.flutterTicks; i += 1) {
          const f = t.flutterNotes[i % t.flutterNotes.length];
          this.tone(f * j, t.flutterDur, 'sine', t.flutterVol, f * 1.02 * j, t.flutterStartSec + i * t.flutterStepSec);
        }
        this.noiseBurst(t.auraDur, t.auraFreq * j, 0.8, t.auraVol, t.auraDelaySec, undefined, false, 'highpass', t.auraAttackSec);
        break;
      }

      // ── Theo (Spirit Fist) ──
      case 'spiritFistBarrage': {
        // Pebble chirp + rock-drag whoosh -> flurry thuds -> finisher slam thud + granite crack -> pebble rattle + dust.
        const t = THEO_SFX.fistBarrage;
        for (let i = 0; i < t.chirpTicks; i += 1) {
          this.noiseBurst(t.chirpDur, t.chirpFreq * j * (0.9 + Math.random() * 0.25), 3.0, t.chirpVol, t.chirpStartSec + i * t.chirpStepSec);
        }
        this.noiseBurst(t.dragDur, t.dragFrom * j, 0.7, t.dragVol, t.dragDelaySec, t.dragTo * j, false, 'lowpass', t.dragAttackSec);
        for (let i = 0; i < t.punchTicks; i += 1) {
          const d = t.punchStartSec + i * t.punchStepSec;
          this.tone((t.punchFrom + i * 18) * j, t.punchDur, 'triangle', t.punchVol, t.punchTo * j, d);
          this.noiseBurst(t.punchNoiseDur, (t.punchNoiseFrom + i * 160) * j, 1.3, t.punchNoiseVol, d);
        }
        this.tone(t.finisherSubFrom * j, t.finisherSubDur, 'sine', t.finisherSubVol, t.finisherSubTo * j, t.finisherDelaySec);
        this.noiseBurst(t.crackDur, t.crackFrom * j, t.crackQ, t.crackVol, t.crackDelaySec, t.crackTo * j);
        for (let i = 0; i < t.rattleTicks; i += 1) {
          this.noiseBurst(t.rattleDur, t.rattleFreq * j * (0.8 + Math.random() * 0.45), 2.8, t.rattleVol, t.rattleStartSec + i * t.rattleStepSec);
        }
        this.noiseBurst(t.dustDur, t.dustFrom * j, 0.7, t.dustVol, t.dustDelaySec, t.dustTo * j, false, 'lowpass', t.dustAttackSec);
        break;
      }
      case 'seismicCounter': {
        // Tectonic groan -> granite slab-lock clacks -> bent-knee seismic hum -> mineral resonance.
        const t = THEO_SFX.seismicCounter;
        this.noiseBurst(t.groanDur, t.groanFrom * j, 0.7, t.groanVol, 0, t.groanTo * j, false, 'lowpass', t.groanAttackSec);
        this.tone(t.groanToneFrom * j, t.groanToneDur, 'sine', t.groanToneVol, t.groanToneTo * j);
        for (let i = 0; i < t.slabTicks; i += 1) {
          const d = t.slabStartSec + i * t.slabStepSec;
          this.noiseBurst(t.slabDur, (t.slabFrom - i * 220) * j, t.slabQ, t.slabVol, d, t.slabTo * j);
          this.tone(t.slabThudFrom * j, t.slabThudDur, 'triangle', t.slabThudVol, t.slabThudTo * j, d);
        }
        this.tone(t.humFreq * j, t.humDur, 'sine', t.humVol, t.humFreq * 0.97 * j, t.humDelaySec);
        this.noiseBurst(t.grindDur, t.grindFrom * j, 0.7, t.grindVol, t.grindDelaySec, t.grindTo * j, false, 'lowpass', t.grindAttackSec);
        this.noiseBurst(t.tailDur, t.tailFrom * j, t.tailQ, t.tailVol, t.tailDelaySec, t.tailTo * j, false, 'bandpass', t.tailAttackSec);
        break;
      }
      case 'earthAegis': {
        // Tectonic groan -> rising granite slab locks -> warm hum chord bloom -> dome shimmer + mineral tail.
        const t = THEO_SFX.earthAegis;
        this.noiseBurst(t.groanDur, t.groanFrom * j, 0.7, t.groanVol, 0, t.groanTo * j, false, 'lowpass', t.groanAttackSec);
        for (let i = 0; i < t.slabTicks; i += 1) {
          const d = t.slabStartSec + i * t.slabStepSec;
          this.noiseBurst(t.slabDur, (t.slabFrom + i * 220) * j, t.slabQ, t.slabVol, d, t.slabTo * j);
          this.tone(t.slabThudFrom * j, t.slabThudDur, 'triangle', t.slabThudVol, t.slabThudTo * j, d);
        }
        this.tone(t.humFreq * j, t.humDur, 'sine', t.humVol, t.humFreq * 0.99 * j, t.humDelaySec);
        t.chordNotes.forEach((f, idx) => {
          this.tone(f * j, t.chordDur, 'triangle', t.chordVol, f * 1.005 * j, t.chordDelaySec + idx * t.chordStepSec);
        });
        for (let i = 0; i < t.shimmerTicks; i += 1) {
          this.noiseBurst(t.shimmerDur, t.shimmerFreq * j * (0.9 + Math.random() * 0.2), 2.8, t.shimmerVol, t.shimmerStartSec + i * t.shimmerStepSec, undefined, false, 'highpass');
        }
        this.noiseBurst(t.tailDur, t.tailFrom * j, t.tailQ, t.tailVol, t.tailDelaySec, t.tailTo * j, false, 'bandpass', t.tailAttackSec);
        break;
      }

      // ── Vexa (Mirage Trickster) ──
      case 'shadowBlink': {
        // Whisper-whoosh + dark crackle + Grim chitter -> vacuum warp snap -> decoy chime -> smoky hiss tail.
        const t = VEXA_SFX.shadowBlink;
        this.noiseBurst(t.whooshDur, t.whooshFrom * j, t.whooshQ, t.whooshVol, 0, t.whooshTo * j, false, 'bandpass', t.whooshAttackSec);
        for (let i = 0; i < t.crackleTicks; i += 1) {
          this.noiseBurst(t.crackleDur, t.crackleFreq * j * (0.85 + Math.random() * 0.35), 2.8, t.crackleVol, t.crackleStartSec + i * t.crackleStepSec, undefined, false, 'highpass');
        }
        for (let i = 0; i < t.chitterTicks; i += 1) {
          this.noiseBurst(t.chitterDur, t.chitterFreq * j * (0.9 + Math.random() * 0.25), 3.0, t.chitterVol, t.chitterStartSec + i * t.chitterStepSec);
        }
        this.tone(t.warpFrom * j, t.warpDur, 'sine', t.warpVol, t.warpTo * j, t.warpDelaySec);
        this.noiseBurst(t.snapDur, t.snapFrom * j, t.snapQ, t.snapVol, t.snapDelaySec, t.snapTo * j, false, 'bandpass', 0.01);
        t.chimeNotes.forEach((f, idx) => {
          this.tone(f * j, t.chimeDur, 'sine', t.chimeVol, f * 1.01 * j, t.chimeDelaySec + idx * t.chimeStepSec);
        });
        this.noiseBurst(t.hissDur, t.hissFreq * j, 0.8, t.hissVol, t.hissDelaySec, undefined, false, 'highpass', t.hissAttackSec);
        break;
      }
      case 'crescentSweep': {
        // Void groan -> crescent slash whoosh -> spectral claw ticks (panning) -> snare lock -> hex chime -> whisper tail.
        const t = VEXA_SFX.crescentSweep;
        this.noiseBurst(t.groanDur, t.groanFrom * j, 0.7, t.groanVol, 0, t.groanTo * j, false, 'lowpass', t.groanAttackSec);
        this.tone(t.groanToneFrom * j, t.groanToneDur, 'sine', t.groanToneVol, t.groanToneTo * j);
        this.noiseBurst(t.slashDur, t.slashFrom * j, t.slashQ, t.slashVol, t.slashDelaySec, t.slashTo * j);
        for (let i = 0; i < t.clawTicks; i += 1) {
          const pan = t.clawPans[i % t.clawPans.length];
          this.noiseBurst(t.clawDur, (t.clawFrom - i * 160) * j, t.clawQ, t.clawVol, t.clawStartSec + i * t.clawStepSec, t.clawTo * j, false, 'bandpass', 0, pan);
        }
        this.tone(t.lockFrom * j, t.lockDur, 'triangle', t.lockVol, t.lockTo * j, t.lockDelaySec);
        this.noiseBurst(t.lockNoiseDur, t.lockNoiseFrom * j, 0.7, t.lockNoiseVol, t.lockNoiseDelaySec, t.lockNoiseTo * j, false, 'lowpass');
        this.tone(t.hexChime * j, t.hexChimeDur, 'sine', t.hexChimeVol, t.hexChime * 0.99 * j, t.hexChimeDelaySec);
        this.noiseBurst(t.whisperDur, t.whisperFrom * j, t.whisperQ, t.whisperVol, t.whisperDelaySec, t.whisperTo * j, false, 'bandpass', t.whisperAttackSec, t.whisperPan);
        break;
      }
      case 'hallOfMirrors': {
        // Suction swell -> splitting mirror chimes panning L->R -> spectral hum -> mirror echoes -> decoy lock chimes -> shimmer tail.
        const t = VEXA_SFX.hallOfMirrors;
        this.noiseBurst(t.swellDur, t.swellFrom * j, t.swellQ, t.swellVol, 0, t.swellTo * j, false, 'bandpass', t.swellAttackSec);
        t.splitNotes.forEach((f, idx) => {
          const pan = t.splitPans[idx % t.splitPans.length];
          this.tone(f * j, t.splitDur, 'sine', t.splitVol, f * 0.98 * j, t.splitDelaySec + idx * t.splitStepSec, false, pan);
        });
        this.tone(t.humFreq * j, t.humDur, 'sine', t.humVol, t.humFreq * 0.98 * j, t.humDelaySec);
        for (let i = 0; i < t.echoTicks; i += 1) {
          const pan = t.echoPans[i % t.echoPans.length];
          this.noiseBurst(t.echoDur, t.echoFreq * j * (0.9 + Math.random() * 0.2), 2.8, t.echoVol, t.echoStartSec + i * t.echoStepSec, undefined, false, 'highpass', 0, pan);
        }
        this.tone(t.lockFrom * j, t.lockDur, 'sine', t.lockVol, t.lockFrom * 1.01 * j, t.lockDelaySec);
        this.tone(t.lock2From * j, t.lock2Dur, 'sine', t.lock2Vol, t.lock2From * 0.99 * j, t.lock2DelaySec);
        this.noiseBurst(t.shimmerDur, t.shimmerFreq * j, 0.8, t.shimmerVol, t.shimmerDelaySec, undefined, false, 'highpass', t.shimmerAttackSec);
        break;
      }

      // ── Hana (Sakura Arcanist) ──
      case 'blossomSnare': {
        // Staff butt-tap at 0.0s + lotus-bloom chime -> floral snare snap at hit 0.14s -> petal wraps + harp chord -> tether fade.
        const t = HANA_SFX.blossomSnare;
        this.tone(t.tapFrom * j, t.tapDur, 'triangle', t.tapVol, t.tapTo * j);
        this.noiseBurst(t.tapNoiseDur, t.tapNoiseFreq * j, 0.8, t.tapNoiseVol, 0, undefined, false, 'lowpass');
        t.bloomNotes.forEach((f, idx) => {
          this.tone(f * j, t.bloomDur, 'sine', t.bloomVol, f * 1.01 * j, t.bloomDelaySec + idx * t.bloomStepSec);
        });
        this.noiseBurst(t.snapDur, t.snapFrom * j, t.snapQ, t.snapVol, t.snapDelaySec, t.snapTo * j);
        this.tone(t.snapToneFrom * j, t.snapToneDur, 'triangle', t.snapToneVol, t.snapToneTo * j, t.snapToneDelaySec);
        for (let i = 0; i < t.wrapTicks; i += 1) {
          const pan = t.wrapPans[i % t.wrapPans.length];
          this.noiseBurst(t.wrapDur, (t.wrapFrom - i * 280) * j, t.wrapQ, t.wrapVol, t.wrapStartSec + i * t.wrapStepSec, t.wrapTo * j, false, 'bandpass', 0, pan);
        }
        t.chordNotes.forEach((f, idx) => {
          this.tone(f * j, t.chordDur, 'triangle', t.chordVol, f * 1.005 * j, t.chordDelaySec + idx * t.chordStepSec);
        });
        this.tone(t.tetherFreq * j, t.tetherDur, 'sine', t.tetherVol, t.tetherFreq * 0.99 * j, t.tetherDelaySec);
        this.noiseBurst(t.fadeDur, t.fadeFreq * j, 0.8, t.fadeVol, t.fadeDelaySec, undefined, false, 'highpass', t.fadeAttackSec);
        break;
      }
      case 'starfallRibbon': {
        // Crescent moon shimmer + silk swish -> ribbon slice at hit 0.12s layered with cascading star bells -> stardust trail + bead tinkle.
        const t = HANA_SFX.starfallRibbon;
        t.shimNotes.forEach((f, idx) => {
          this.tone(f * j, t.shimDur, 'sine', t.shimVol, f * 1.01 * j, idx * t.shimStepSec);
        });
        this.noiseBurst(t.swishDur, t.swishFrom * j, t.swishQ, t.swishVol, 0, t.swishTo * j, false, 'bandpass', t.swishAttackSec);
        this.noiseBurst(t.sliceDur, t.sliceFrom * j, t.sliceQ, t.sliceVol, t.sliceDelaySec, t.sliceTo * j);
        this.tone(t.sliceToneFrom * j, t.sliceToneDur, 'sine', t.sliceToneVol, t.sliceToneTo * j, t.sliceToneDelaySec);
        t.bellNotes.forEach((f, idx) => {
          const pan = t.bellPans[idx % t.bellPans.length];
          this.tone(f * j, t.bellDur, 'sine', t.bellVol, f * 1.01 * j, t.bellStartSec + idx * t.bellStepSec, false, pan);
        });
        this.noiseBurst(t.dustDur, t.dustFreq * j, 0.8, t.dustVol, t.dustDelaySec, undefined, false, 'highpass', t.dustAttackSec);
        for (let i = 0; i < t.tinkleTicks; i += 1) {
          this.noiseBurst(t.tinkleDur, t.tinkleFreq * j * (0.9 + Math.random() * 0.2), 3.0, t.tinkleVol, t.tinkleStartSec + i * t.tinkleStepSec, undefined, false, 'highpass');
        }
        break;
      }
      case 'dreamstepBloom': {
        // Instant wind-chime blink + cloth flutter -> plush petal burst at hit 0.08s + lunar bell ping -> dreamy echo tail.
        const t = HANA_SFX.dreamstepBloom;
        this.tone(t.blinkFrom * j, t.blinkDur, 'sine', t.blinkVol, t.blinkFrom * 1.01 * j);
        this.noiseBurst(t.blinkNoiseDur, t.blinkNoiseFreq * j, 0.8, t.blinkNoiseVol, 0, undefined, false, 'highpass');
        this.noiseBurst(t.flutterDur, t.flutterFrom * j, t.flutterQ, t.flutterVol, 0, t.flutterTo * j, false, 'bandpass', t.flutterAttackSec);
        this.noiseBurst(t.burstDur, t.burstFrom * j, t.burstQ, t.burstVol, t.burstDelaySec, t.burstTo * j);
        this.tone(t.pingFrom * j, t.pingDur, 'sine', t.pingVol, t.pingTo * j, t.pingDelaySec);
        for (let i = 0; i < t.petalTicks; i += 1) {
          const pan = t.petalPans[i % t.petalPans.length];
          this.noiseBurst(t.petalDur, t.petalFreq * j * (0.9 + Math.random() * 0.2), 2.8, t.petalVol, t.petalStartSec + i * t.petalStepSec, undefined, false, 'bandpass', 0, pan);
        }
        this.noiseBurst(t.echoDur, t.echoFrom * j, t.echoQ, t.echoVol, t.echoDelaySec, t.echoTo * j, false, 'bandpass', t.echoAttackSec, t.echoPan);
        break;
      }
      // ── Jorux (The Azure Dragon Fist) ──
      case 'sigilSpread': {
        // Azure Dragon Sphere: flame suction (0-150ms) -> compressed orb launch.
        const t = JORUX_SFX.coreCast;
        this.noiseBurst(t.suctionDur, t.suctionFrom * j, t.suctionQ, t.suctionVol, 0, t.suctionTo * j, false, 'bandpass', t.suctionAttackSec);
        this.tone(t.chargeFrom * j, t.chargeDur, 'sine', t.chargeVol, t.chargeTo * j, 0, false, 0, t.chargeReverb);
        this.noiseBurst(t.launchDur, t.launchFrom * j, t.launchQ, t.launchVol, t.launchDelaySec, t.launchTo * j, false, 'bandpass', t.launchAttackSec);
        this.tone(t.bodyFrom * j, t.bodyDur, 'triangle', t.bodyVol, t.bodyTo * j, t.launchDelaySec);
        this.tone(t.subFrom * j, t.subDur, 'sine', t.subVol, t.subTo * j, t.launchDelaySec);
        for (let i = 0; i < t.emberTicks; i += 1) {
          this.noiseBurst(t.emberDur, (t.emberFreq - i * t.emberStepFreq) * j, t.emberQ, t.emberVol, t.emberStartSec + i * t.emberStepSec, undefined, false, 'highpass');
        }
        break;
      }
      case 'rubyLance': {
        // Coiling Dragon Rush: velocity whoosh + crackling pillars in sequence.
        const t = JORUX_SFX.rush;
        this.noiseBurst(t.whooshDur, t.whooshFrom * j, t.whooshQ, t.whooshVol, 0, t.whooshTo * j, false, 'bandpass', t.whooshAttackSec);
        this.noiseBurst(t.tailDur, t.tailFrom * j, t.tailQ, t.tailVol, t.tailDelaySec, t.tailTo * j, false, 'bandpass', t.tailAttackSec);
        this.tone(t.bodyFrom * j, t.bodyDur, 'sawtooth', t.bodyVol, t.bodyTo * j, t.bodyDelaySec);
        for (let i = 0; i < t.pillarTicks; i += 1) {
          const at = t.pillarStartSec + i * t.pillarStepSec;
          this.noiseBurst(t.pillarDur, (t.pillarFreq - i * t.pillarStepFreq) * j, t.pillarQ, t.pillarVol, at, t.pillarTo * j, false, 'bandpass', t.pillarAttackSec);
          this.tone((t.thumpFrom - i * t.thumpStepFrom) * j, t.thumpDur, 'triangle', t.thumpVol, t.thumpTo * j, at);
        }
        break;
      }
      case 'crimsonSwap': {
        // Tri-Dragon Barrage: triple panned growls + wall-of-fire sweep.
        const t = JORUX_SFX.roar;
        for (let i = 0; i < 3; i += 1) {
          const at = i * t.growlStepSec;
          this.tone(t.growlFreqs[i] * j, t.growlDur, 'sawtooth', t.growlVol, t.growlFreqs[i] * 0.62 * j, at, false, t.growlPans[i], t.growlReverb);
          this.noiseBurst(t.breathDur, (t.breathFrom - i * t.breathStepFreq) * j, t.breathQ, t.breathVol, at, t.breathTo * j, false, 'bandpass', t.breathAttackSec, t.growlPans[i]);
        }
        this.noiseBurst(t.wallDur, t.wallFrom * j, t.wallQ, t.wallVol, t.wallDelaySec, t.wallTo * j, false, 'bandpass', t.wallAttackSec);
        this.noiseBurst(t.washDur, t.washFrom * j, t.washQ, t.washVol, t.washDelaySec, t.washTo * j, false, 'bandpass', t.washAttackSec);
        break;
      }

      // ── Gwyn (Pale Monarch) ──
      case 'sovereignsAuthority': {
        // Telekinetic shadow-pull snap: vacuum swell + sub groan -> dark-glass crush
        // + sub slam + faint cyan resonance (~0.55s).
        const t = GWYN_SFX.authority;
        this.noiseBurst(t.swellDur, t.swellFrom * j, 0.9, t.swellVol, 0, t.swellTo * j, false, 'bandpass', 0.18);
        this.tone(t.groanFreq * j, t.groanDur, 'sine', t.groanVol, t.groanFreq * 0.7 * j, 0);
        this.noiseBurst(t.crackDur, t.crackFreq * j, 2.5, t.crackVol, t.crackDelaySec, t.crackFreq * 0.5 * j, false, 'highpass');
        this.tone(t.subFrom * j, t.subDur, 'sine', t.subVol, t.subTo * j, t.crackDelaySec);
        this.tone(t.resoFreq * j, t.resoDur, 'sine', t.resoVol, t.resoFreq * 0.99 * j, t.crackDelaySec + 0.02);
        break;
      }
      case 'shadowExchange': {
        // Shadowy teleport blink: low phasing sweep + ink wipe -> blade-draw tick ->
        // smoky vanish pop (~0.40s).
        const t = GWYN_SFX.exchange;
        this.tone(t.phaseFrom * j, t.phaseDur, 'sawtooth', t.phaseVol, t.phaseTo * j, 0);
        this.noiseBurst(t.wipeDur, t.wipeFrom * j, 1.4, t.wipeVol, 0, t.wipeTo * j);
        this.noiseBurst(t.bladeDur, t.bladeFreq * j, 2.0, t.bladeVol, t.bladeDelaySec, t.bladeFreq * 0.6 * j, false, 'highpass');
        this.noiseBurst(t.popDur, 800 * j, 0.8, t.popVol, t.popDelaySec, 300 * j, false, 'lowpass', 0.03);
        this.tone(t.popFreq * j, t.popDur, 'triangle', t.popVol * 0.8, t.popTo * j, t.popDelaySec);
        break;
      }
      case 'paleDomain': {
        // Spectral territory deployment: double lantern-bell toll + eerie drone pair
        // + swirling ash wash + frost chime crown (~1.0s).
        const t = GWYN_SFX.domain;
        this.noiseBurst(t.washDur, t.washFrom * j, 0.7, t.washVol, 0, t.washTo * j, false, 'lowpass', 0.3);
        this.tone(t.bellFreq * j, t.bellDur, 'sine', t.bellVol, t.bellFreq * 0.99 * j, 0);
        this.tone(t.bellFreq * 1.5 * j, t.bellDur * 0.7, 'sine', t.bellVol * 0.35, undefined, 0);
        this.tone(t.bellFreq * j, t.bellDur * 0.7, 'sine', t.bell2Vol, t.bellFreq * 0.99 * j, t.bell2DelaySec);
        this.tone(t.droneFrom * j, t.droneDur, 'triangle', t.droneVol, t.droneTo * j, 0);
        this.tone(t.drone2From * j, t.droneDur, 'triangle', t.droneVol * 0.6, t.drone2To * j, 0);
        t.crownNotes.forEach((f, i) => this.tone(f * j, t.crownDur, 'sine', t.crownVol, undefined, t.crownDelaySec + i * t.crownStepSec));
        break;
      }



      // ── Asta (Verdant Mender) ──
      case 'herbTonicToss': {
        // Guiding breeze whoosh -> ascending celesta pluck pair.
        const t = ASTA_SFX.tonicToss;
        this.noiseBurst(t.whooshDur, t.whooshFrom * j, 1.1, t.whooshVol, 0, t.whooshTo * j, false, 'bandpass', 0.08);
        t.pluckNotes.forEach((f, i) => this.tone(f * j, t.pluckDur, 'sine', t.pluckVol, undefined, i * t.pluckStepSec));
        break;
      }
      case 'vineWard': {
        // Three fluttering petal-dart whooshes + wind-chime ticks.
        const t = ASTA_SFX.vineWard;
        for (let i = 0; i < 3; i += 1) {
          this.noiseBurst(t.dartDur, t.dartFrom * j * (1 + i * 0.08), 2.2, t.dartVol, i * t.dartStepSec, t.dartTo * j);
          this.tone((t.chimeFrom + i * t.chimeStepFreq) * j, 0.12, 'sine', t.chimeVol, undefined, i * t.dartStepSec + 0.03);
        }
        break;
      }
      case 'cloverBreeze': {
        // Warm bloom chord + spring-leaf rustle -> emerald bell ring.
        const t = ASTA_SFX.cloverBreeze;
        this.noiseBurst(t.rustleDur, t.rustleFrom * j, 0.7, t.rustleVol, 0, t.rustleTo * j, false, 'lowpass', 0.2);
        t.chordNotes.forEach((f, i) => this.tone(f * j, t.chordDur, 'triangle', t.chordVol, f * 1.003 * j, i * 0.06));
        this.tone(t.bellFreq * j, t.bellDur, 'sine', t.bellVol, t.bellFreq * 0.995 * j, t.bellDelaySec);
        this.tone(t.bellFreq * 2.76 * j, t.bellDur * 0.5, 'sine', t.bellVol * 0.35, undefined, t.bellDelaySec);
        break;
      }
    }
    this.skillBoost = 1;
  }

  /** Signature dramatic Ultimate sound per hunter. */
  playUltimate(characterId: CharacterId, includeVoice = true): void {
    const j = this.jitter(0.03);
    this.skillBoost = SKILL_SFX_GAIN;
    if (includeVoice) this.duckBgm(0.25, 1.8, 1.0);
    // Universal cinematic ultimate activation hit: bass drop + brief air vacuum.
    this.tone(110 * j, 0.34, 'sine', 0.085, 32 * j, 0);
    this.noiseBurst(0.18, 2200 * j, 1.4, 0.055, 0, 480 * j, false, 'bandpass', 0.02);
    switch (characterId) {
      case 'yuki': {
        // Glacial Nova v4: lowpass noise swell -> freeze beat -> sub drop + lowpass
        // thump, then a long settling tail (rubble aftermath, cold mist, shockwave
        // roll, glass ticks spread over ~1s) so the explosion reads huge. No tonal
        // elements left to squeak. The voice line lands on the boom.
        const t = YUKI_SFX.nova;
        this.noiseBurst(t.swellDur, t.swellFrom * j, t.swellQ, t.swellVol, 0, t.swellTo * j, false, 'lowpass', t.swellAttackSec);
        this.tone(t.subFrom * j, t.subDur, 'sine', t.subVol, t.subTo * j, t.subDelaySec);
        this.noiseBurst(t.thumpDur, t.thumpFrom * j, 0.7, t.thumpVol, t.thumpDelaySec, t.thumpTo * j, false, 'lowpass');
        this.noiseBurst(t.afterDur, t.afterFrom * j, 0.7, t.afterVol, t.afterDelaySec, t.afterTo * j, false, 'lowpass', t.afterAttackSec);
        this.noiseBurst(t.mistDur, t.mistFrom * j, t.mistQ, t.mistVol, t.mistDelaySec, t.mistTo * j, false, 'bandpass', t.mistAttackSec);
        this.tone(t.rollFrom * j, t.rollDur, 'sine', t.rollVol, t.rollTo * j, t.rollDelaySec);
        this.noiseBurst(t.crackDur, t.crackFrom * j, t.crackQ, t.crackVol, t.crackDelaySec, t.crackTo * j);
        for (let i = 0; i < t.shatterTicks; i += 1) {
          this.noiseBurst(t.shatterDur, t.shatterFreq * j * (0.75 + Math.random() * 0.6), 2.6, t.shatterVol, t.shatterStartSec + Math.random() * t.shatterSpreadSec);
        }
        this.noiseBurst(t.sizzleDur, t.sizzleFreq * j, 0.8, t.sizzleVol, t.sizzleDelaySec, undefined, false, 'highpass', t.sizzleAttackSec);
        if (includeVoice) this.playVoice('glacialNova', t.voiceDelaySec);
        break;
      }
      case 'ren': {
        // Solar Inferno: sub hum + charge swell -> detonation at cast (visual bursts
        // instantly) -> furnace roar + spark bursts -> firestorm wash -> cinders.
        const t = REN_SFX.inferno;
        this.tone(t.humFrom * j, t.humDur, 'sine', t.humVol, t.humTo * j);
        this.noiseBurst(t.chargeDur, t.chargeFrom * j, 0.7, t.chargeVol, 0, t.chargeTo * j, false, 'lowpass', t.chargeAttackSec);
        this.tone(t.boomSubFrom * j, t.boomSubDur, 'sine', t.boomSubVol, t.boomSubTo * j, t.boomDelaySec);
        this.noiseBurst(t.boomThumpDur, t.boomThumpFrom * j, 0.7, t.boomThumpVol, t.boomDelaySec, t.boomThumpTo * j, false, 'lowpass');
        this.noiseBurst(t.roarDur, t.roarFrom * j, 0.7, t.roarVol, t.roarDelaySec, t.roarTo * j, false, 'lowpass', t.roarAttackSec);
        for (let i = 0; i < t.sparkTicks; i += 1) {
          this.noiseBurst(t.sparkDur, t.sparkFreq * j * (0.8 + Math.random() * 0.45), 2.8, t.sparkVol, t.sparkStartSec + i * t.sparkStepSec);
        }
        this.noiseBurst(t.washDur, t.washFrom * j, t.washQ, t.washVol, t.washDelaySec, t.washTo * j, false, 'bandpass', t.washAttackSec);
        for (let i = 0; i < t.cinderTicks; i += 1) {
          this.noiseBurst(t.cinderDur, t.cinderFreq * j * (0.8 + Math.random() * 0.45), 3.0, t.cinderVol, t.cinderStartSec + i * t.cinderStepSec);
        }
        if (includeVoice) this.playVoice('solarInferno', YUKI_SFX.renUlt.voiceDelaySec, 'ren');
        break;
      }
      case 'zeko': {
        // Tempest Fang Overdrive: static charge + storm wind -> detonation at cast
        // (visual bursts instantly) -> rolling thunder -> storm wash + ground arcs.
        const t = ZEKO_SFX.overdrive;
        this.noiseBurst(t.chargeDur, t.chargeFrom * j, t.chargeQ, t.chargeVol, 0, t.chargeTo * j, false, 'bandpass', t.chargeAttackSec);
        this.noiseBurst(t.windDur, t.windFrom * j, t.windQ, t.windVol, 0, t.windTo * j, false, 'bandpass', t.windAttackSec);
        this.tone(t.boomSubFrom * j, t.boomSubDur, 'sine', t.boomSubVol, t.boomSubTo * j, t.boomDelaySec);
        this.noiseBurst(t.crackDur, t.crackFrom * j, t.crackQ, t.crackVol, t.crackDelaySec, t.crackTo * j);
        this.noiseBurst(t.thumpDur, t.thumpFrom * j, 0.7, t.thumpVol, t.thumpDelaySec, t.thumpTo * j, false, 'lowpass');
        this.noiseBurst(t.rollDur, t.rollFrom * j, 0.7, t.rollVol, t.rollDelaySec, t.rollTo * j, false, 'lowpass', t.rollAttackSec);
        for (let i = 0; i < t.sparkTicks; i += 1) {
          this.noiseBurst(t.sparkDur, t.sparkFreq * j * (0.8 + Math.random() * 0.45), 2.8, t.sparkVol, t.sparkStartSec + i * t.sparkStepSec);
        }
        this.noiseBurst(t.washDur, t.washFrom * j, t.washQ, t.washVol, t.washDelaySec, t.washTo * j, false, 'bandpass', t.washAttackSec);
        this.tone(t.tailFrom * j, t.tailDur, 'sine', t.tailVol, t.tailTo * j, t.tailDelaySec);
        for (let i = 0; i < t.arcTicks; i += 1) {
          this.noiseBurst(t.arcDur, t.arcFreq * j * (0.8 + Math.random() * 0.45), 3.0, t.arcVol, t.arcStartSec + i * t.arcStepSec);
        }
        if (includeVoice) this.playVoice('tempestFangOverdrive', t.voiceDelaySec, 'zeko');
        break;
      }
      case 'lumi': {
        // Celestial Soul Weaver: choir rise -> hush at ~0.6s -> radiant eruption at
        // 0.65s (lance rain + cathedral chimes over the sunburst) -> stardust wash.
        const t = LUMI_SFX.soulWeaver;
        this.noiseBurst(t.riseDur, t.riseFrom * j, t.riseQ, t.riseVol, 0, t.riseTo * j, false, 'bandpass', t.riseAttackSec);
        t.haloNotes.forEach((f, idx) => {
          this.tone(f * j, t.haloDur, 'sine', t.haloVol, f * t.haloRise * j, idx * t.haloStepSec);
        });
        // (deliberate hush: nothing scheduled ~0.58-0.63s)
        this.noiseBurst(t.roarDur, t.roarFrom * j, t.roarQ, t.roarVol, t.roarDelaySec, t.roarTo * j, false, 'bandpass', t.roarAttackSec);
        for (let i = 0; i < t.lanceTicks; i += 1) {
          const pan = t.lancePans[i % t.lancePans.length];
          this.noiseBurst(t.lanceDur, t.lanceFrom * j, t.lanceQ, t.lanceVol, t.lanceStartSec + i * t.lanceStepSec, t.lanceTo * j, false, 'bandpass', 0.01, pan);
        }
        t.chimeNotes.forEach((f, idx) => {
          this.tone(f * j, t.chimeDur, 'sine', t.chimeVol, f * 1.005 * j, t.chimeDelaySec + idx * t.chimeStepSec);
        });
        t.overtoneNotes.forEach((f, idx) => {
          this.tone(f * j, t.overtoneDur, 'triangle', t.overtoneVol, f * 1.01 * j, t.overtoneDelaySec + idx * 0.03);
        });
        this.tone(t.boomSubFrom * j, t.boomSubDur, 'sine', t.boomSubVol, t.boomSubTo * j, t.boomSubDelaySec);
        this.noiseBurst(t.boomNoiseDur, t.boomNoiseFrom * j, 0.7, t.boomNoiseVol, t.boomNoiseDelaySec, t.boomNoiseTo * j, false, 'lowpass');
        this.noiseBurst(t.washDur, t.washFreq * j, 0.8, t.washVol, t.washDelaySec, undefined, false, 'highpass', t.washAttackSec);
        for (let i = 0; i < t.sparkleTicks; i += 1) {
          this.noiseBurst(t.sparkleDur, t.sparkleFreq * j * (0.85 + Math.random() * 0.3), 2.8, t.sparkleVol, t.sparkleStartSec + i * t.sparkleStepSec, undefined, false, 'highpass');
        }
        if (includeVoice) this.playVoice('celestialSoulWeaver', t.voiceDelaySec, 'lumi');
        break;
      }
      case 'theo': {
        // Colossal Golem Awakening: subterranean rumble rise + Pebble chirp -> hush
        // at ~0.45s -> landslide detonation on the quake frame (0.5s) -> canyon tail.
        const t = THEO_SFX.golemAwakening;
        this.noiseBurst(t.riseDur, t.riseFrom * j, 0.7, t.riseVol, 0, t.riseTo * j, false, 'lowpass', t.riseAttackSec);
        this.tone(t.riseToneFrom * j, t.riseToneDur, 'sine', t.riseToneVol, t.riseToneTo * j);
        for (let i = 0; i < t.chirpTicks; i += 1) {
          this.noiseBurst(t.chirpDur, t.chirpFreq * j * (0.9 + Math.random() * 0.25), 3.0, t.chirpVol, t.chirpStartSec + i * t.chirpStepSec);
        }
        this.noiseBurst(t.grindDur, t.grindFrom * j, t.grindQ, t.grindVol, 0.05, t.grindTo * j, false, 'bandpass', t.grindAttackSec);
        this.tone(t.boomSubFrom * j, t.boomSubDur, 'sine', t.boomSubVol, t.boomSubTo * j, t.boomSubDelaySec);
        this.noiseBurst(t.crackDur, t.crackFrom * j, t.crackQ, t.crackVol, t.crackDelaySec, t.crackTo * j);
        this.noiseBurst(t.thumpDur, t.thumpFrom * j, 0.7, t.thumpVol, t.thumpDelaySec, t.thumpTo * j, false, 'lowpass');
        this.noiseBurst(t.slideDur, t.slideFrom * j, t.slideQ, t.slideVol, t.slideDelaySec, t.slideTo * j, false, 'lowpass', t.slideAttackSec);
        for (let i = 0; i < t.boulderTicks; i += 1) {
          const pan = t.boulderPans[i % t.boulderPans.length];
          this.noiseBurst(t.boulderDur, (t.boulderFrom - i * 30) * j, 0.9, t.boulderVol, t.boulderStartSec + i * t.boulderStepSec, t.boulderTo * j, false, 'lowpass', 0, pan);
        }
        this.noiseBurst(t.canyonDur, t.canyonFrom * j, 0.7, t.canyonVol, t.canyonDelaySec, t.canyonTo * j, false, 'lowpass', t.canyonAttackSec);
        this.tone(t.tailFrom * j, t.tailDur, 'sine', t.tailVol, t.tailTo * j, t.tailDelaySec);
        for (let i = 0; i < t.gravelTicks; i += 1) {
          this.noiseBurst(t.gravelDur, t.gravelFreq * j * (0.8 + Math.random() * 0.45), 2.8, t.gravelVol, t.gravelStartSec + i * t.gravelStepSec);
        }
        if (includeVoice) this.playVoice('golemAwakening', t.voiceDelaySec, 'theo');
        break;
      }
      case 'vexa': {
        // Phantom Eclipse: Grim echo-shriek + gravity swell -> void detonation
        // (sub + crack + tolling dark bell + rift roar) -> sub drone + ghost-whisper tail.
        const t = VEXA_SFX.phantomEclipse;
        for (let i = 0; i < t.shriekTicks; i += 1) {
          this.noiseBurst(t.shriekDur, (t.shriekFrom - i * 350) * j, t.shriekQ, t.shriekVol, t.shriekStartSec + i * t.shriekStepSec, t.shriekTo * j);
        }
        this.noiseBurst(t.swellDur, t.swellFrom * j, t.swellQ, t.swellVol, 0.05, t.swellTo * j, false, 'bandpass', t.swellAttackSec);
        this.tone(t.boomSubFrom * j, t.boomSubDur, 'sine', t.boomSubVol, t.boomSubTo * j, t.boomDelaySec);
        this.noiseBurst(t.crackDur, t.crackFrom * j, t.crackQ, t.crackVol, t.crackDelaySec, t.crackTo * j);
        t.bellNotes.forEach((f, idx) => {
          this.tone(f * j, t.bellDur, 'sine', t.bellVol, f * 0.995 * j, t.bellDelaySec + idx * t.bellStepSec);
        });
        this.noiseBurst(t.roarDur, t.roarFrom * j, t.roarQ, t.roarVol, t.roarDelaySec, t.roarTo * j, false, 'bandpass', t.roarAttackSec);
        this.tone(t.droneFreq * j, t.droneDur, 'sine', t.droneVol, t.droneFreq * 0.96 * j, t.droneDelaySec);
        this.noiseBurst(t.washDur, t.washFrom * j, t.washQ, t.washVol, t.washDelaySec, t.washTo * j, false, 'bandpass', t.washAttackSec);
        for (let i = 0; i < t.whisperTicks; i += 1) {
          const pan = t.whisperPans[i % t.whisperPans.length];
          this.noiseBurst(t.whisperDur, t.whisperFreq * j * (0.85 + Math.random() * 0.3), 2.8, t.whisperVol, t.whisperStartSec + i * t.whisperStepSec, undefined, false, 'highpass', 0, pan);
        }
        if (includeVoice) this.playVoice('phantomEclipse', t.voiceDelaySec, 'vexa');
        break;
      }
      case 'hana': {
        // Thousand-Petal Eclipse: lunar-bell toll + lotus swell -> sakura cyclone
        // peak inside the 0.2-1.05s active window (harp arpeggio + heal lantern
        // chime + sub bloom) -> night-breeze + temple-chime tail past 1.05s.
        const t = HANA_SFX.thousandPetal;
        this.tone(t.bellFrom * j, t.bellDur, 'sine', t.bellVol, t.bellFrom * 0.995 * j);
        this.tone(t.bell2From * j, t.bell2Dur, 'sine', t.bell2Vol, t.bell2From * 0.995 * j, t.bell2DelaySec);
        this.noiseBurst(t.swellDur, t.swellFrom * j, t.swellQ, t.swellVol, 0, t.swellTo * j, false, 'bandpass', t.swellAttackSec);
        this.noiseBurst(t.roarDur, t.roarFrom * j, t.roarQ, t.roarVol, t.roarDelaySec, t.roarTo * j, false, 'bandpass', t.roarAttackSec);
        this.tone(t.subFrom * j, t.subDur, 'sine', t.subVol, t.subTo * j, t.subDelaySec);
        t.arpNotes.forEach((f, idx) => {
          this.tone(f * j, t.arpDur, 'triangle', t.arpVol, f * 1.01 * j, t.arpDelaySec + idx * t.arpStepSec);
        });
        t.healNotes.forEach((f, idx) => {
          this.tone(f * j, t.healDur, 'sine', t.healVol, f * 1.005 * j, t.healDelaySec + idx * t.healStepSec);
        });
        for (let i = 0; i < t.stormTicks; i += 1) {
          const pan = t.stormPans[i % t.stormPans.length];
          this.noiseBurst(t.stormDur, (t.stormFrom - i * 220) * j, t.stormQ, t.stormVol, t.stormStartSec + i * t.stormStepSec, t.stormTo * j, false, 'bandpass', 0, pan);
        }
        this.noiseBurst(t.breezeDur, t.breezeFrom * j, t.breezeQ, t.breezeVol, t.breezeDelaySec, t.breezeTo * j, false, 'bandpass', t.breezeAttackSec);
        t.templeNotes.forEach((f, idx) => {
          this.tone(f * j, t.templeDur, 'sine', t.templeVol, f * 1.01 * j, t.templeStartSec + idx * t.templeStepSec);
        });
        for (let i = 0; i < t.driftTicks; i += 1) {
          this.noiseBurst(t.driftDur, t.driftFreq * j * (0.85 + Math.random() * 0.3), 2.8, t.driftVol, t.driftStartSec + i * t.driftStepSec, undefined, false, 'highpass');
        }
        if (includeVoice) this.playVoice('thousandPetalEclipse', t.voiceDelaySec, 'hana');
        break;
      }
      case 'jorux': {
        // Sky Dragon Descent: snap + portal tear -> dive whistle -> full-lane surge climax at 0.8s (dive landing).
        this.noiseBurst(0.05, 4800 * j, 2.2, 0.09, 0, undefined, false, 'highpass');
        this.tone(240 * j, 0.45, 'sawtooth', 0.06, 52 * j, 0.06);
        this.noiseBurst(0.55, 2200 * j, 0.9, 0.1, 0.08, 360 * j, false, 'bandpass', 0.08);
        const comet = JORUX_SFX.comet;
        this.noiseBurst(comet.whistleDur, comet.whistleFrom * j, comet.whistleQ, comet.whistleVol, comet.diveStartSec, comet.whistleFrom * 0.3 * j, false, 'bandpass', comet.whistleAttackSec);
        this.tone(comet.whistleFrom * comet.diveRatio * j, comet.diveDur, 'triangle', comet.diveVol, comet.diveTo * j, comet.diveStartSec);
        // Centerpiece slam (0.8s, dive landing) + full-lane Sky Dragon Surge
        this.tone(118 * j, 0.72, 'sine', 0.14, 30 * j, 0.8);
        this.noiseBurst(0.65, 1600 * j, 0.75, 0.12, 0.8, 180 * j, false, 'lowpass');
        const surge = JORUX_SFX.surge;
        this.tone(surge.rumbleFrom * j, surge.rumbleDur, 'sine', surge.rumbleVol, surge.rumbleTo * j, surge.atSec, false, 0, surge.rumbleReverb);
        this.tone(surge.roarFrom * j, surge.roarDur, 'sawtooth', surge.roarVol, surge.roarTo * j, surge.atSec + surge.roarDelaySec, false, 0, surge.roarReverb);
        this.noiseBurst(surge.sweepDur, surge.sweepFrom * j, surge.sweepQ, surge.sweepVol, surge.atSec + surge.sweepDelaySec, surge.sweepTo * j, false, 'bandpass', surge.sweepAttackSec);
        this.noiseBurst(surge.washDur, surge.washFrom * j, surge.washQ, surge.washVol, surge.atSec + surge.washDelaySec, surge.washTo * j, false, 'lowpass', surge.washAttackSec);
        if (includeVoice) this.playVoice('scarletStarfall', 0.06, 'jorux');
        break;
      }
      case 'asta': {
        // Sanctuary of the First Bloom: blessing chord swell -> harp arpeggio
        // -> airy heal shimmer tail (~1.4s); the voice lands over the swell.
        const t = ASTA_SFX.sanctuary;
        this.noiseBurst(t.washDur, t.washFrom * j, 0.7, t.washVol, 0, t.washTo * j, false, 'bandpass', 0.35);
        t.chordNotes.forEach((f, i) => this.tone(f * j, t.chordDur, i === 0 ? 'triangle' : 'sine', t.chordVol, f * 1.002 * j, i * 0.05));
        t.arpNotes.forEach((f, i) => this.tone(f * j, t.arpDur, 'sine', t.arpVol, undefined, 0.15 + i * t.arpStepSec));
        this.tone(t.tailFreq * j, t.tailDur, 'sine', t.tailVol, t.tailFreq * 1.01 * j, t.tailDelaySec);
        if (includeVoice) this.playVoice('sanctuaryBloom', 0.25, 'asta');
        break;
      }
      case 'gwyn': {
        // Command: Arise (~1.6s): spectral rise -> legion chord + toll -> ground
        // slam (F06) -> armor clatter (F08) -> shadow cleave (F10) -> ash tail (F11);
        // the voice lands over the rise.
        const t = GWYN_SFX.arise;
        this.noiseBurst(t.riseDur, t.riseFrom * j, 0.8, t.riseVol, 0, t.riseTo * j, false, 'bandpass', 0.4);
        t.chordNotes.forEach((f, i) => this.tone(f * j, t.chordDur, i === 3 ? 'triangle' : 'sine', t.chordVol, f * 1.001 * j, t.chordDelaySec + i * 0.07));
        this.tone(t.tollFreq * j, t.tollDur, 'sine', t.tollVol, t.tollFreq * 0.99 * j, t.tollDelaySec);
        this.tone(t.slamFrom * j, t.slamDur, 'sine', t.slamVol, t.slamTo * j, t.slamDelaySec);
        this.noiseBurst(0.22, 300 * j, 0.8, t.slamVol * 0.55, t.slamDelaySec, 90 * j, false, 'lowpass', 0.01);
        for (let i = 0; i < t.clatterTicks; i += 1) {
          this.noiseBurst(0.04, (t.clatterFreq + i * 350) * j, 3.0, t.clatterVol, t.clatterDelaySec + i * t.clatterStepSec, undefined, false, 'highpass');
          this.tone((t.clatterFreq * 0.72 + i * 210) * j, 0.07, 'triangle', t.clatterVol * 0.6, undefined, t.clatterDelaySec + i * t.clatterStepSec);
        }
        this.noiseBurst(t.cleaveDur, t.cleaveFrom * j, 1.1, t.cleaveVol, t.cleaveDelaySec, t.cleaveTo * j, false, 'bandpass', 0.05);
        this.noiseBurst(t.ashDur, t.ashFrom * j, 0.8, t.ashVol, t.ashDelaySec, t.ashTo * j, false, 'lowpass', 0.25);
        if (includeVoice) this.playVoice('commandArise', 0.3, 'gwyn');
        break;
      }
    }
    this.skillBoost = 1;
  }

  /** Yuki: two-note crystal chime when Shadow Art reaches full charge. */
  playShadowArtReady(): void {
    const t = YUKI_SFX.shadowArtReady;
    const j = this.jitter(0.03);
    t.notes.forEach((f, idx) => {
      this.tone(f * j, t.noteDur, 'sine', t.noteVol, f * 0.995 * j, idx * t.noteGapSec);
      this.noiseBurst(t.tickDur, t.tickFreq * j, t.tickQ, t.tickVol, idx * t.noteGapSec);
    });
  }

  /**
   * Play a hero voice line (random variant) through a plain audio element.
   * Voice follows the SFX enable/mute switch (see gainFor) and is rate
   * limited by YUKI_SFX.voice.cooldownMs so barks never machine-gun.
   */
  playVoice(line: VoiceLineId, delaySec = 0, hero: VoiceHeroId = 'yuki', variantIndex?: number): void {
    const voiceScale = effectiveVoiceMultiplier(this.settings);
    if (voiceScale <= 0.0005) return;
    const files = HERO_VOICE_FILES[hero]?.[line];
    if (!files || files.length === 0) return;
    const now = performance.now();
    // Hurt barks get a much longer dedicated cooldown (damage ticks would
    // otherwise spam them); the death, low-HP and victory lines always cut through —
    // a killing blow (or a one-shot warning) must never be swallowed by the
    // anti-spam gates.
    if (line === 'idle' && now - this.lastIdleVoiceAt < YUKI_SFX.voice.idleCooldownMs) return;
    if (line === 'hurt' && now - this.lastHurtVoiceAt < YUKI_SFX.voice.hurtCooldownMs) return;
    if (line === 'kb' && now - this.lastKbVoiceAt < YUKI_SFX.voice.hurtCooldownMs) return;
    // Basic-combo kiai (atk1-3) has its own short gate and never updates the
    // shared voice clock, so mashing basics can't swallow a skill bark.
    const isAtkVoice = line === 'atk1' || line === 'atk2' || line === 'atk3';
    if (isAtkVoice && now - this.lastAtkVoiceAt < 280) return;
    if (!isAtkVoice && line !== 'death' && line !== 'lowHp' && line !== 'victory' && line !== 'select' && now - this.lastVoiceAt < YUKI_SFX.voice.cooldownMs) return;
    if (line === 'select') this.stopVoice();
    if (line === 'hurt') this.lastHurtVoiceAt = now;
    if (line === 'kb') this.lastKbVoiceAt = now;
    if (line === 'idle') this.lastIdleVoiceAt = now;
    if (isAtkVoice) this.lastAtkVoiceAt = now;
    else this.lastVoiceAt = now;
    this.preloadHeroVoice(hero);
    const src = variantIndex !== undefined
      ? files[Math.max(0, Math.min(files.length - 1, variantIndex))]
      : files[Math.floor(Math.random() * files.length)];
    const key = `voice/${hero}/${src}`;
    let el = this.voiceCache.get(key);
    if (!el) {
      el = new Audio(assetUrl(key));
      el.preload = 'auto';
      this.voiceCache.set(key, el);
    }
    const baseVolume =
      line === 'hurt' || line === 'kb' ? YUKI_SFX.voice.hurtVolume
      : line === 'death' ? YUKI_SFX.voice.deathVolume
      : line === 'lowHp' ? YUKI_SFX.voice.lowHpVolume
      : line === 'victory' ? YUKI_SFX.voice.victoryVolume
      : line === 'select' || line === 'battleStart' || line === 'idle' ? YUKI_SFX.voice.volume
      : YUKI_SFX.voice.skillVolume;
    const targetVolume = Math.max(0, Math.min(1, baseVolume * voiceScale));
    el.volume = targetVolume;
    const isUlt = line === 'glacialNova' || line === 'solarInferno' || line === 'celestialSoulWeaver' || line === 'golemAwakening' || line === 'phantomEclipse' || line === 'thousandPetalEclipse' || line === 'sanctuaryBloom' || line === 'commandArise';
    const isSelectOrIdle = line === 'select' || line === 'battleStart' || line === 'idle';
    const isReactive = line === 'hurt' || line === 'lowHp' || line === 'kb';
    const isFinish = line === 'victory' || line === 'death';
    const reverbWet = isUlt ? 0.38 : isFinish ? 0.26 : isReactive ? 0.18 : isSelectOrIdle ? 0.14 : 0.28;
    const echoSend = isUlt ? 0.30 : isFinish ? 0.18 : isReactive ? 0.10 : isSelectOrIdle ? 0.08 : 0.24;
    const play = () => {
      if (this.activeVoiceEl && this.activeVoiceEl !== el) this.stopVoice();
      this.activeVoiceEl = el;
      if (this.routeCinematicVoice(key, el, targetVolume, reverbWet, echoSend)) return;
      try {
        el.currentTime = 0;
        void el.play().catch(() => undefined);
      } catch {
        // Voice is optional; gameplay continues silently.
      }
    };
    if (delaySec > 0) window.setTimeout(play, delaySec * 1000);
    else play();
  }

  /** Fetch a hero's voice files once (first select/cast) so lines never lag. */
  preloadHeroVoice(hero: VoiceHeroId = 'yuki'): void {
    const files = HERO_VOICE_FILES[hero];
    if (!files) return;
    Object.values(files).flat().forEach((src) => {
      const key = `voice/${hero}/${src}`;
      if (!this.voiceCache.has(key)) {
        const el = new Audio(assetUrl(key));
        el.preload = 'auto';
        this.voiceCache.set(key, el);
      }
    });
  }

  preloadYukiVoice(): void {
    this.preloadHeroVoice('yuki');
  }

  /** Announcer callout (random take; Voice Lines slider aware, no cooldown gate). */
  playAnnouncer(line: AnnouncerLineId, delaySec = 0): void {
    const voiceScale = effectiveVoiceMultiplier(this.settings);
    if (voiceScale <= 0.0005) return;
    const files = ANNOUNCER_VOICE_FILES[line];
    const src = files[Math.floor(Math.random() * files.length)];
    const key = `voice/announcer/${src}`;
    let el = this.voiceCache.get(key);
    if (!el) {
      el = new Audio(assetUrl(key));
      el.preload = 'auto';
      this.voiceCache.set(key, el);
    }
    const targetVolume = Math.max(0, Math.min(1, YUKI_SFX.voice.announcerVolume * voiceScale));
    el.volume = targetVolume;
    const play = () => {
      if (this.routeCinematicVoice(key, el, targetVolume, 0.38, 0.30)) return;
      try {
        el.currentTime = 0;
        void el.play().catch(() => undefined);
      } catch {
        // Announcer voice is optional; gameplay continues silently.
      }
    };
    if (delaySec > 0) window.setTimeout(play, delaySec * 1000);
    else play();
  }

  /** Fetch the announcer callouts once so the fight shout never lags. */
  preloadAnnouncerVoice(): void {
    Object.values(ANNOUNCER_VOICE_FILES).flat().forEach((src) => {
      const key = `voice/announcer/${src}`;
      if (!this.voiceCache.has(key)) {
        const el = new Audio(assetUrl(key));
        el.preload = 'auto';
        this.voiceCache.set(key, el);
      }
    });
  }

  /**
   * Shared cinematic spirit vocal bus:
   * - ONE dry chain: HPF (100 Hz) -> Warmth (+2 dB @ 200 Hz) -> Presence (+3.5 dB @ 3 kHz)
   *   -> Air high-shelf (+3 dB @ 6.5 kHz) -> gentle compressor
   * - ONE temple hall reverb chain: HPF (260 Hz) -> ConvolverNode (2.2s damped tail + 18ms pre-delay)
   * - ONE subtle spirit echo chain: Delay (135ms) -> LP (3.2 kHz) -> feedback (0.18) -> return (0.28)
   */
  private getVoiceBus(ctx: AudioContext): { input: GainNode; verbInput: GainNode; echoInput: GainNode } {
    if (this.voiceBusInput && this.voiceBusVerbInput && this.voiceBusEchoInput && this.voiceBusContext === ctx) {
      return { input: this.voiceBusInput, verbInput: this.voiceBusVerbInput, echoInput: this.voiceBusEchoInput };
    }
    const input = ctx.createGain();
    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 100;
    const warmth = ctx.createBiquadFilter();
    warmth.type = 'peaking';
    warmth.frequency.value = 200;
    warmth.Q.value = 1.0;
    warmth.gain.value = 2.0;
    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 3000;
    presence.Q.value = 1.1;
    presence.gain.value = 3.5;
    const air = ctx.createBiquadFilter();
    air.type = 'highshelf';
    air.frequency.value = 6500;
    air.gain.value = 3.0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.16;
    input.connect(hpf);
    hpf.connect(warmth);
    warmth.connect(presence);
    presence.connect(air);
    air.connect(comp);
    comp.connect(ctx.destination);

    // Single shared temple reverb return (HPF 260Hz keeps low rumble out of the hall).
    const verbInput = ctx.createGain();
    const verbHpf = ctx.createBiquadFilter();
    verbHpf.type = 'highpass';
    verbHpf.frequency.value = 260;
    const verb = ctx.createConvolver();
    verb.buffer = this.getReverbBuffer(ctx);
    verbInput.connect(verbHpf);
    verbHpf.connect(verb);
    verb.connect(ctx.destination);

    // Single shared spirit slapback echo (135ms, warm LP 3.2kHz, gentle feedback).
    const echoInput = ctx.createGain();
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.135;
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.value = 3200;
    const echoFb = ctx.createGain();
    echoFb.gain.value = 0.18;
    const echoReturn = ctx.createGain();
    echoReturn.gain.value = 0.28;
    echoInput.connect(delay);
    delay.connect(echoLp);
    echoLp.connect(echoFb);
    echoFb.connect(delay);
    echoLp.connect(echoReturn);
    echoReturn.connect(ctx.destination);

    this.voiceBusInput = input;
    this.voiceBusVerbInput = verbInput;
    this.voiceBusEchoInput = echoInput;
    this.voiceBusContext = ctx;
    return { input, verbInput, echoInput };
  }

  /**
   * Route any voice or announcer element through the shared cinematic spirit vocal bus
   * with per-line dry, temple-reverb, and spirit-echo send levels.
   */
  private routeCinematicVoice(
    key: string,
    el: HTMLAudioElement,
    targetVolume: number,
    reverbWet: number,
    echoSend = 0.14,
  ): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    try {
      let chain = this.voiceChainCache.get(key);
      if (!chain) {
        const bus = this.getVoiceBus(ctx);
        const srcNode = ctx.createMediaElementSource(el);
        const dry = ctx.createGain();
        const wet = ctx.createGain();
        const echo = ctx.createGain();
        srcNode.connect(dry);
        dry.connect(bus.input);
        srcNode.connect(wet);
        wet.connect(bus.verbInput);
        srcNode.connect(echo);
        echo.connect(bus.echoInput);
        chain = { dry, wet, echo };
        this.voiceChainCache.set(key, chain);
      }
      chain.dry.gain.value = Math.max(0.0002, targetVolume);
      chain.wet.gain.value = Math.max(0, reverbWet * targetVolume);
      chain.echo.gain.value = Math.max(0, echoSend * targetVolume);
      el.volume = 1;
      el.currentTime = 0;
      void el.play().catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  }

  /** Warm 2.2s shrine/temple hall impulse with 18ms pre-delay and damped tail. */
  private getReverbBuffer(ctx: AudioContext): AudioBuffer {
    if (this.reverbBuffer && this.reverbBuffer.sampleRate === ctx.sampleRate) {
      return this.reverbBuffer;
    }
    const decaySec = 2.2;
    const preDelaySamples = Math.floor(ctx.sampleRate * 0.018);
    const length = Math.max(1, Math.floor(ctx.sampleRate * decaySec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lp = 0;
    for (let i = preDelaySamples; i < length; i += 1) {
      const t = (i - preDelaySamples) / Math.max(1, length - preDelaySamples);
      const raw = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.1);
      // Gentle one-pole low-pass damping so the hall blooms warmly instead of hissing.
      lp = lp * 0.55 + raw * 0.45;
      data[i] = lp;
    }
    this.reverbBuffer = buffer;
    return buffer;
  }

  /** Sustained Blizzard Tempest wind bed; auto-stops after the skill ends. */
  private startYukiStorm(): void {
    const scale = this.gainFor(false);
    if (scale <= 0.0005) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopYukiStorm(0.05);
    const t = YUKI_SFX.tempest;
    try {
      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = this.getNoiseBuffer(ctx);
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(t.stormQ, now);
      filter.frequency.setValueAtTime(t.stormFilterFrom, now);
      filter.frequency.linearRampToValueAtTime(t.stormFilterTo, now + t.stormDurationSec * 0.35);
      filter.frequency.linearRampToValueAtTime(t.stormFilterFrom * 0.8, now + t.stormDurationSec);
      const gain = ctx.createGain();
      const peak = Math.max(0.0002, t.stormVol * scale);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.25);
      gain.gain.linearRampToValueAtTime(peak * 0.7, now + t.stormDurationSec * 0.55);
      gain.gain.linearRampToValueAtTime(peak * 1.05, now + t.stormDurationSec * 0.8);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t.stormDurationSec + t.stormFadeSec);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);
      const timer = window.setTimeout(
        () => this.stopYukiStorm(),
        (t.stormDurationSec + t.stormFadeSec) * 1000,
      );
      this.yukiStorm = { source, gain, timer };
    } catch {
      // Storm bed is optional; the one-shot gust layers still play.
    }
  }

  /** Fade out + tear down the Tempest storm bed (battle exit, mute, recast). */
  stopYukiStorm(fadeSec = 0.12): void {
    if (!this.yukiStorm) return;
    const { source, gain, timer } = this.yukiStorm;
    this.yukiStorm = null;
    window.clearTimeout(timer);
    try {
      const ctx = this.context;
      if (ctx) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.02, fadeSec));
        source.stop(now + fadeSec + 0.05);
      } else {
        source.stop();
      }
    } catch {
      // Already stopped.
    }
  }

  startHunt(): void {
    const j = this.jitter(0.02);
    // Steel blade unsheathe shimmer + crisp sub impact
    this.noiseBurst(0.22, 2400 * j, 1.3, 0.032, 0, 5200 * j);
    this.tone(128 * j, 0.28, 'triangle', 0.055, 62 * j);
    this.tone(392 * j, 0.24, 'sawtooth', 0.028, 784 * j, 0.03);
    this.tone(1175 * j, 0.26, 'sine', 0.024, 1568 * j, 0.06);
  }

  slash(): void {
    const j = this.jitter(0.08);
    this.noiseBurst(0.075, 2200 * j, 1.3, 0.018, 0, 950 * j);
    this.tone(260 * j, 0.09, 'sawtooth', 0.025, 620 * j);
  }

  heavy(): void {
    const j = this.jitter(0.07);
    this.noiseBurst(0.14, 1300 * j, 1.1, 0.028, 0, 480 * j);
    this.tone(150 * j, 0.16, 'sawtooth', 0.035, 420 * j);
  }

  hit(): void {
    const j = this.jitter(0.09);
    this.noiseBurst(0.05, 900 * j, 1.5, 0.022);
    this.tone(120 * j, 0.08, 'square', 0.032, 65 * j);
  }

  /** Dash whoosh (DASH_SFX): air rush matched to the 0.18s dash, panned toward travel direction. */
  dash(pan = 0): void {
    const t = DASH_SFX;
    const j = this.jitter(0.05);
    this.noiseBurst(t.snapDur, t.snapFreq * j, 1.8, t.snapVol, 0, undefined, false, 'bandpass', 0, pan);
    this.noiseBurst(t.rushDur, t.rushFrom * j, t.rushQ, t.rushVol, 0, t.rushTo * j, false, 'bandpass', t.rushAttackSec, pan);
    this.noiseBurst(t.hissDur, t.hissFreq * j, 1.2, t.hissVol, t.hissDelaySec, undefined, false, 'highpass', t.hissAttackSec, pan);
    this.tone(t.toneFrom * j, t.toneDur, 'triangle', t.toneVol, t.toneTo * j, 0, false, pan);
  }

  /** Jump take-off stomp (JUMP_STOMP_SFX): punchy push-off thud + dash-like upward air rush. */
  jumpStomp(): void {
    const t = JUMP_STOMP_SFX;
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 2.4;
    try {
      this.tone(t.takeoffSubFrom * j, t.takeoffSubDur, 'sine', t.takeoffSubVol, t.takeoffSubTo * j);
      this.tone(t.takeoffBodyFrom * j, t.takeoffBodyDur, 'triangle', t.takeoffBodyVol, t.takeoffBodyTo * j);
      this.noiseBurst(t.takeoffNoiseDur, t.takeoffNoiseFreq * j, 0.9, t.takeoffNoiseVol, 0, t.takeoffNoiseFreq * 0.5 * j, false, 'lowpass');
      this.noiseBurst(t.takeoffTickDur, t.takeoffTickFreq * j, 2.2, t.takeoffTickVol, 0, undefined, false, 'bandpass');
      // Dash-like upward air-rush lift so jump reads clearly in combat.
      this.noiseBurst(0.18, 460 * j, 1.5, 0.085, 0, 2400 * j, false, 'bandpass', 0.02);
      this.tone(200 * j, 0.14, 'triangle', 0.024, 520 * j);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Jump landing thud (JUMP_STOMP_SFX): deeper ground impact + crunch. */
  landStomp(): void {
    const t = JUMP_STOMP_SFX;
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 2.2;
    try {
      this.tone(t.landSubFrom * j, t.landSubDur, 'sine', t.landSubVol, t.landSubTo * j);
      this.tone(t.landBodyFrom * j, t.landBodyDur, 'triangle', t.landBodyVol, t.landBodyTo * j);
      this.noiseBurst(t.landNoiseDur, t.landNoiseFreq * j, 0.9, t.landNoiseVol, 0, t.landNoiseFreq * 0.55 * j, false, 'lowpass');
      this.noiseBurst(t.landCrunchDur, t.landCrunchFreq * j, 1.6, t.landCrunchVol, t.landCrunchDelaySec, undefined, false, 'bandpass');
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Lane-swap hop (▲/▼): snappy jump-style push-off + dash-like air rush. */
  laneHop(dir: 'up' | 'down' = 'up'): void {
    const t = JUMP_STOMP_SFX;
    const bias = dir === 'up' ? 1.08 : 0.92;
    const j = this.jitter(0.05) * bias;
    const prevBoost = this.skillBoost;
    this.skillBoost = 2.4;
    try {
      this.tone(t.takeoffSubFrom * j, t.takeoffSubDur * 0.85, 'sine', t.takeoffSubVol * 0.85, t.takeoffSubTo * j);
      this.tone(t.takeoffBodyFrom * j, t.takeoffBodyDur * 0.85, 'triangle', t.takeoffBodyVol * 0.9, t.takeoffBodyTo * j);
      this.noiseBurst(t.takeoffNoiseDur * 0.85, t.takeoffNoiseFreq * j, 0.9, t.takeoffNoiseVol * 0.85, 0, t.takeoffNoiseFreq * 0.5 * j, false, 'lowpass');
      this.noiseBurst(t.takeoffTickDur, t.takeoffTickFreq * j, 2.2, t.takeoffTickVol, 0, undefined, false, 'bandpass');
      const fromFreq = dir === 'up' ? 480 : 1200;
      const toFreq = dir === 'up' ? 2400 : 420;
      this.noiseBurst(0.16, fromFreq * j, 1.5, 0.08, 0, toFreq * j, false, 'bandpass', 0.018);
      this.tone((dir === 'up' ? 210 : 320) * j, 0.12, 'triangle', 0.022, (dir === 'up' ? 500 : 150) * j);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Duck the BGM engine to a fraction of its target gain, hold, then recover. Wired by App to DungeonMusicEngine.duck; no-op when unwired. */
  duckBgm(targetGain: number, holdSec: number, recoverSec: number): void {
    try {
      this.onBgmDuck?.(targetGain, holdSec, recoverSec);
    } catch {
      // BGM ducking is optional; cues must never break gameplay.
    }
  }

  /** Boss entrance (~2.1s): rising rumble -> dead air -> taiko drop + dark brass -> rumble/shimmer tail. Ducks BGM to 0.3. */
  playBossEntrance(): void {
    this.duckBgm(0.3, 2.2, 1.3);
    // 0.00-0.45s rising lowpass noise + sub swell (45->65Hz)
    this.noiseBurst(0.45, 200, 2, 0.06, 0, 1600, false, 'lowpass', 0.12);
    this.tone(45, 0.45, 'sine', 0.09, 65);
    // timpani roll tightening into the silence (accelerating low hits)
    [0, 0.13, 0.24, 0.33, 0.41].forEach((d, i) => {
      this.tone(95, 0.12, 'sine', 0.055 + i * 0.013, 42, d);
    });
    // 0.45-0.50s: 50ms dead silence (nothing scheduled)
    // 0.50s taiko/impact drop + soft-clipped dark brass stack (55/82.4/110Hz, LP 2200->280Hz)
    this.tone(120, 0.35, 'sine', 0.19, 28, 0.5);
    this.tone(110, 0.3, 'sine', 0.1, 30, 0.58); // echo drop — double-beat impact
    [55, 82.4, 110].forEach((f) => {
      this.sweepTone('sawtooth', f, 0.85, 0.055, 0.5, 'lowpass', 2200, undefined, 280, 0.7, 2.5);
    });
    this.noiseBurst(0.3, 900, 1.2, 0.045, 0.5, 300, false, 'lowpass');
    this.noiseBurst(0.18, 5200, 1, 0.03, 0.5, undefined, false, 'highpass'); // metallic crash
    this.sweepTone('sawtooth', 587, 0.5, 0.022, 0.5, 'bandpass', 900, 2600, 1200, 4, 2.5); // brass shriek
    // 1.35-2.10s lowpass rumble + faint metallic FM shimmer to reverb
    this.noiseBurst(0.75, 120, 0.8, 0.045, 1.35, undefined, false, 'lowpass', 0.2);
    [110, 130.8, 164.8].forEach((f) => { // dark minor pad swell under the tail
      this.swellTone(f, 0.75, 0.02, 1.35, 0.3);
    });
    this.fmTone(3400, 0.7, 0.012, 1.4, 2.7, 2, 0.8);
    // final door-slam boom as the title lands
    this.tone(58, 0.35, 'sine', 0.11, 29, 1.95);
    this.noiseBurst(0.2, 300, 1, 0.04, 1.95, 120, false, 'lowpass');
  }

  /** Lord entrance (~3.2s, Sovereign Kurokage): cathedral bell -> vacuum rise -> silence -> clipped sub drop + minor-sixth brass + gated static -> abyssal drone. Ducks BGM to 0.3. */
  playLordEntrance(): void {
    this.duckBgm(0.3, 3.2, 1.6);
    // 0.00-0.85s dark cathedral bell (FM 110/264Hz) to reverb + rising vacuum bandpass
    this.fmTone(110, 1.4, 0.11, 0, 2.4, 4, 0.9);
    this.noiseBurst(0.85, 180, 3, 0.055, 0, 2600, false, 'bandpass', 0.3);
    [0.15, 0.35, 0.55, 0.72].forEach((d, i) => { // war-drum tolls under the vacuum rise
      this.tone(80, 0.15, 'sine', 0.05 + i * 0.012, 40, d);
    });
    // 0.85-0.92s: 70ms dead silence
    // 0.92s soft-clipped sub drop (140->24Hz, dry) + minor-sixth brass (55/55.6/82.4/103.8Hz) + 35Hz gated HP static
    this.tone(140, 1.0, 'sine', 0.2, 24, 0.92, false, 0, 0, 3);
    this.tone(120, 0.7, 'sine', 0.1, 26, 1.04, false, 0, 0, 3); // echo drop
    this.fmTone(110, 1.6, 0.07, 0.92, 2.4, 4, 0.9); // second cathedral-bell strike on the drop
    [55, 55.6, 82.4, 103.8].forEach((f) => {
      this.sweepTone('sawtooth', f, 1.28, 0.045, 0.92, 'lowpass', 2000, undefined, 350, 0.7, 3);
    });
    this.gatedNoiseBurst(1.28, 3000, 1, 0.032, 35, 0.92, 'highpass');
    // dissonant high screech pair bleeding in over the brass (1.70s)
    [1046, 1108.7].forEach((f) => {
      this.sweepTone('sawtooth', f, 0.7, 0.016, 1.7, 'bandpass', 1200, 2400, 1400, 6, 3);
    });
    // 2.20-3.20s wide abyssal sub-drone (root + fifth) fading into the battle BGM
    this.tone(45, 1.05, 'sine', 0.09, 45, 2.2);
    this.tone(67.5, 1.0, 'sine', 0.04, 67.5, 2.2);
  }

  /** Boss dying (~2.0s): power-down collapse + fracture pops -> collapse thud + crumble -> hollow wind. Ducks BGM to 0.3. */
  /** Play the male or female boss/lord death MP3 (layered over the collapse SFX). */
  playBossDeathVoice(gender: 'male' | 'female'): void {
    const scale = effectiveVoiceMultiplier(this.settings);
    if (scale <= 0.0005 || typeof Audio !== 'function') return;
    try {
      let el = this.bossDeathCache.get(gender);
      if (!el) {
        el = new Audio(assetUrl(gender === 'female' ? 'sfx/boss/death-female.mp3' : 'sfx/boss/death-male.mp3'));
        el.preload = 'auto';
        this.bossDeathCache.set(gender, el);
      }
      el.volume = Math.max(0, Math.min(1, scale));
      el.currentTime = 0;
      void el.play().catch(() => undefined);
    } catch {
      // Optional death vocal; collapse SFX still plays.
    }
  }

  /** Play the bespoke 3-act boss defeat sound (power collapse + shatter burst + fading gong). */
  playBossDying(): void {
    this.duckBgm(0.3, 2.1, 1.3);
    // 0.00-0.55s power-down pitch collapse (saw + triangle, 18Hz tremolo) + 3 fracture pops
    this.tremoloTone(300, 45, 0.55, 'sawtooth', 0.07, 18, 0);
    this.tremoloTone(300, 45, 0.55, 'triangle', 0.06, 18, 0);
    [0.1, 0.28, 0.44].forEach((d) => {
      this.noiseBurst(0.04, 1800, 2, 0.06, d, undefined, false, 'bandpass');
    });
    // 0.55-1.25s collapse thud (90->28Hz) + crumbling highpass noise
    this.tone(90, 0.45, 'sine', 0.19, 28, 0.55);
    this.noiseBurst(0.5, 3000, 0.9, 0.09, 0.55, 120, false, 'lowpass', 0.02, 0, undefined, 0.45, 0, 2.5); // collapse detonation
    this.noiseBurst(0.7, 2600, 1, 0.065, 0.55, 700, false, 'highpass', 0.05);
    for (let i = 0; i < 6; i += 1) { // falling debris ticks through the crumble
      this.noiseBurst(0.03, 2400, 2, 0.018, 0.62 + i * 0.09 + Math.random() * 0.03, undefined, false, 'bandpass');
    }
    // 1.25-2.00s hollow wind exhale (bandpass 500Hz Q5) fading out
    this.noiseBurst(0.75, 500, 5, 0.05, 1.25, 300, false, 'bandpass', 0.25);
    this.tone(70, 0.3, 'sine', 0.08, 30, 1.85); // final echo boom under the wind
  }

  /** Lord dying (~3.8s, Sovereign Kurokage): accelerating ruptures + rising whine -> vacuum -> clipped sub detonation + death gong -> ash + resolving fifth. Ducks BGM to 0.3. */
  playLordDying(): void {
    this.duckBgm(0.3, 3.8, 1.7);
    // 0.00-1.10s 4 accelerating ruptures (400->80Hz drops + BP bursts) under a rising unstable whine
    [0, 0.35, 0.65, 0.88].forEach((d) => {
      this.tone(400, 0.22, 'sine', 0.11, 80, d);
      this.noiseBurst(0.12, 1400, 2, 0.055, d, undefined, false, 'bandpass');
    });
    this.tone(220, 1.1, 'triangle', 0.04, 1200, 0);
    // 1.10-1.20s: 100ms vacuum silence
    // 1.20s distorted sub-drop (150->22Hz, dry) + wide noise detonation (6000->160Hz) + FM death gong (98/235Hz) to reverb
    this.tone(150, 1.1, 'sine', 0.21, 22, 1.2, false, 0, 0, 3);
    this.tone(110, 0.8, 'sine', 0.1, 24, 1.78, false, 0, 0, 3); // echo sub-drop
    this.noiseBurst(1.3, 6000, 0.9, 0.115, 1.2, 160, false, 'lowpass', 0.03, 0, undefined, 0.45, 0, 3);
    this.sweepTone('sawtooth', 65, 1.3, 0.05, 1.2, 'lowpass', 320, undefined, 90, 0.8, 3); // collapsing-tower groan
    this.fmTone(98, 1.6, 0.1, 1.25, 2.4, 4, 0.9);
    // 2.60-3.80s airy ash dissipation + soft resolving sine fifth (220+330Hz)
    this.noiseBurst(1.2, 4000, 1, 0.04, 2.6, undefined, false, 'highpass', 0.3);
    this.tone(220, 1.1, 'sine', 0.035, 220, 2.65, false, 0, 0.5);
    this.tone(330, 1.1, 'sine', 0.03, 330, 2.65, false, 0, 0.5);
    this.fmTone(55, 2.0, 0.06, 2.7, 2.76, 3, 0.8); // final deep toll over the ash
  }

  /** Kurokage Phase 2 escalation (~1.4s, matches his 1.4s bossTransition): rising BP noise -> mid-bass impact + blade-ring FM -> dark aura hum. */
  playPhase2Escalation(): void {
    this.noiseBurst(0.35, 400, 3, 0.05, 0, 2000, false, 'bandpass', 0.08);
    this.tone(110, 0.4, 'sine', 0.14, 38, 0.35);
    this.fmTone(220, 0.6, 0.035, 0.35, 2.5, 3, 0.5); // blade ring 220/550Hz
    this.swellTone(55, 0.4, 0.045, 1.0, 0.15); // brief dark aura hum
  }

  /** Kurokage Phase 3 transition (~2.8s, matches the Six-Seal Shatter): reverse-rise -> gravity pull -> silence ping -> clipped shatter drop + screech chord + shadow lightning -> pulse + blink telegraph. Ducks BGM to 0.25. */
  playPhase3Transition(): void {
    this.duckBgm(0.25, 2.6, 1.4);
    // 0.00-0.65s reverse-envelope BP noise (1200->220Hz, swell then hard cut) + sub-gravity pull (80->34Hz)
    this.noiseBurst(0.65, 1200, 3, 0.07, 0, 220, false, 'bandpass', 0.6);
    this.tone(80, 0.65, 'sine', 0.1, 34, 0);
    // 0.65-0.75s 100ms silence + faint 4200Hz ping (~-24dB)
    this.tone(4200, 0.3, 'sine', 0.02, 4200, 0.7, false, 0, 0.5);
    // 0.75s soft-clipped shatter bass drop (160->26Hz) + blade-screech chord (saws 110/116.5Hz through BP 400->3200->900Hz + FM ring 220/616Hz) + 48Hz gated shadow lightning
    this.tone(160, 0.45, 'sine', 0.16, 26, 0.75, false, 0, 0, 3);
    [110, 116.5].forEach((f) => {
      this.sweepTone('sawtooth', f, 1.0, 0.04, 0.75, 'bandpass', 400, 3200, 900, 8, 3);
    });
    this.fmTone(220, 0.9, 0.03, 0.75, 2.8, 3, 0.4);
    this.gatedNoiseBurst(1.0, 3500, 1.2, 0.032, 48, 0.75, 'highpass');
    // 1.75-2.80s pulsing 55Hz triangle (6Hz tremolo) + blink-step telegraph sting at 2.20s (1800->240Hz saw zip)
    this.tremoloTone(55, 55, 1.05, 'triangle', 0.05, 6, 1.75);
    this.tone(1800, 0.05, 'sawtooth', 0.045, 240, 2.2);
  }

  /** Phase-3 blink-step micro SFX (~0.18s): departure rush/drop -> metallic shing + low thump. ±6% pitch jitter, repeatable. */
  blinkStep(): void {
    const j = this.jitter(0.06);
    // 0.00-0.07s departure: BP noise 2400->600Hz Q4 + triangle drop 900->180Hz
    this.noiseBurst(0.07, 2400 * j, 4, 0.05, 0, 600 * j, false, 'bandpass');
    this.tone(900 * j, 0.07, 'triangle', 0.05, 180 * j);
    // 0.07-0.18s reappearance: crisp shing (BP 5500Hz Q8) + low thump 110->45Hz
    this.noiseBurst(0.06, 5500 * j, 8, 0.05, 0.07, undefined, false, 'bandpass');
    this.tone(110 * j, 0.05, 'sine', 0.07, 45 * j, 0.07);
  }

  /** Enemy projectile launch sound by family (monster casters + boss shots). */
  playEnemyProjectile(family: EnemyShotFamily, pan = 0): void {
    const j = this.jitter(0.07);
    if (family === 'fire') {
      // firebolt launch: igniting whoosh + crackle + falling burn buzz + thump
      this.noiseBurst(0.22, 400 * j, 1.6, 0.06, 0, 1700 * j, false, 'bandpass', 0.03, pan);
      this.tone(700 * j, 0.18, 'sawtooth', 0.026, 180 * j, 0, false, pan);
      this.tone(140 * j, 0.12, 'sine', 0.04, 60 * j, 0, false, pan);
      [0.03, 0.09, 0.15, 0.2].forEach((d) => {
        this.noiseBurst(0.03, 2400 * j, 2.5, 0.02, d, undefined, false, 'bandpass', 0, pan);
      });
    } else if (family === 'frost') {
      // ice shard launch: bright shing + crystal tink
      this.noiseBurst(0.14, 3000 * j, 4, 0.045, 0, 6500 * j, false, 'bandpass', 0.02, pan);
      this.tone(3200 * j, 0.08, 'sine', 0.022, 2600 * j, 0, false, pan);
      this.noiseBurst(0.05, 7000 * j, 3, 0.016, 0.05, undefined, false, 'highpass', 0, pan);
    } else if (family === 'venom') {
      // venom spit: wet lowpass squelch + falling bubble blips
      this.noiseBurst(0.2, 900 * j, 1.2, 0.06, 0, 300 * j, false, 'lowpass', 0.04, pan);
      this.tone(500 * j, 0.18, 'sine', 0.03, 140 * j, 0, false, pan);
      [0.03, 0.1, 0.16].forEach((d) => {
        this.noiseBurst(0.035, 700 * j, 3, 0.025, d, undefined, false, 'bandpass', 0, pan);
      });
    } else if (family === 'shadow') {
      // soul bolt: reverse-swell breath + FM soul ping
      this.noiseBurst(0.25, 1800 * j, 2, 0.05, 0, 500 * j, false, 'bandpass', 0.12, pan);
      this.fmTone(392 * j, 0.3, 0.016, 0.02, 2.76, 2.5);
      this.tone(330 * j, 0.22, 'triangle', 0.024, 180 * j, 0, false, pan);
    } else if (family === 'crescent') {
      // crescent wave shot: airy slice swell out and back
      this.noiseBurst(0.2, 900 * j, 1.8, 0.055, 0, 700 * j, false, 'bandpass', 0.02, pan, 2400 * j, 0.4);
      this.tone(600 * j, 0.16, 'sawtooth', 0.02, 180 * j, 0, false, pan);
      this.noiseBurst(0.12, 4800 * j, 2, 0.014, 0.04, undefined, false, 'highpass', 0, pan);
    } else {
      // generic bolt / talisman zip: fast pitch-drop zap + static tick
      this.tone(1600 * j, 0.12, 'sawtooth', 0.03, 300 * j, 0, false, pan);
      this.noiseBurst(0.1, 4000 * j, 1.4, 0.03, 0, undefined, false, 'highpass', 0, pan);
      this.tone(900 * j, 0.05, 'square', 0.018, 500 * j, 0, false, pan);
    }
  }

  /** Enemy slash swing: airy bandpass cut (heavy = boss swing, lower + clipped + sub growl). */
  enemySlash(pan = 0, heavy = false, volScale = 1): void {
    const j = this.jitter(0.08);
    const v = Math.max(0.05, Math.min(1.2, volScale));
    if (heavy) {
      this.noiseBurst(0.24, 700 * j, 1.4, 0.07 * v, 0, 300 * j, false, 'bandpass', 0.02, pan, 1800 * j, 0.45, 0, 2.5);
      this.tone(220 * j, 0.18, 'sawtooth', 0.03 * v, 70 * j, 0, false, pan);
    } else {
      this.noiseBurst(0.16, 1400 * j, 1.6, 0.05 * v, 0, 500 * j, false, 'bandpass', 0.015, pan, 2600 * j, 0.45);
      this.noiseBurst(0.04, 3200 * j, 3, 0.015 * v, 0.05, undefined, false, 'bandpass', 0, pan);
    }
  }

  /** Lumi arrow projectile sound (ARROW_SHOT_SFX): release snap + string creak -> launch whoosh -> flight whistle. Heavy arrows release bigger. */
  arrowShot(pan = 0, heavy = false): void {
    const t = ARROW_SHOT_SFX;
    const j = this.jitter(0.06);
    const v = heavy ? 1.35 : 1;
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.0;
    try {
      this.noiseBurst(t.snapDur, t.snapFreq * j, 3, t.snapVol * v, 0, undefined, false, 'bandpass', 0, pan);
      this.tone(t.creakFrom * j, t.creakDur, 'triangle', t.creakVol * v, t.creakTo * j, 0, false, pan);
      this.noiseBurst(t.launchDur, t.launchFrom * j, 1.7, t.launchVol * v, t.launchDelaySec, t.launchTo * j, false, 'bandpass', t.launchAttackSec, pan);
      this.noiseBurst(t.flyDur, t.flyFrom * j, 2.2, t.flyVol * v, t.flyDelaySec, t.flyTo * j, false, 'bandpass', 0.05, pan, t.flyMid * j, 0.45);
      this.tone(t.whistleFrom * j, t.whistleDur, 'sine', t.whistleVol * v, t.whistleTo * j, t.whistleDelaySec, false, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Lumi Spirit Arrow impact: plays `sfx/basic/lumi/impact.mp3` (auto-trimmed buffer) with celestial synth fallback. */
  lumiArrowHit(pan = 0): void {
    const key = 'sfx/basic/lumi/impact.mp3';
    this.preloadBasicBuffer(key);
    const entry = this.basicBufferCache.get(key);
    const scale = this.gainFor(false);
    if (entry && scale > 0.0005) {
      const ctx = this.ensureContext();
      if (ctx) {
        try {
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = entry.buffer;
          source.playbackRate.value = this.jitter(0.06);
          gain.gain.value = Math.max(0, Math.min(1, BASIC_FILE_VOLUME * scale));
          source.connect(gain);
          if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
            const panner = ctx.createStereoPanner();
            panner.pan.value = Math.max(-1, Math.min(1, pan));
            gain.connect(panner);
            panner.connect(ctx.destination);
          } else {
            gain.connect(ctx.destination);
          }
          source.start(ctx.currentTime, entry.startOffset);
          return;
        } catch {
          // Fall through to synth impact.
        }
      }
    }
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.2;
    try {
      this.tone(195 * j, 0.09, 'triangle', 0.058, 86 * j, 0, false, pan);
      this.noiseBurst(0.065, 2900 * j, 2.0, 0.068, 0, 1200 * j, false, 'bandpass', 0, pan);
      this.fmTone(1568 * j, 0.2, 0.028, 0.005, 2.0, 1.6);
      this.tone(2093 * j, 0.18, 'sine', 0.022, 2080 * j, 0.02, false, pan);
      this.noiseBurst(0.04, 5800 * j, 1.8, 0.022, 0.02, undefined, false, 'highpass', 0, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Jorux starburst detonation (S1): pop-crack transient + sub bloom + ember scatter. */
  playJoruxCoreExplode(pan = 0): void {
    const t = JORUX_SFX.coreExplode;
    const j = this.jitter(0.05);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.2;
    try {
      this.noiseBurst(t.crackDur, t.crackFreq * j, t.crackQ, t.crackVol, 0, undefined, false, 'highpass', 0, pan);
      this.tone(t.snapFrom * j, t.snapDur, 'square', t.snapVol, t.snapTo * j, 0, false, pan);
      this.tone(t.subFrom * j, t.subDur, 'sine', t.subVol, t.subTo * j, 0, false, pan);
      this.noiseBurst(t.bodyDur, t.bodyFrom * j, t.bodyQ, t.bodyVol, 0, t.bodyTo * j, false, 'lowpass', t.bodyAttackSec, pan);
      for (let i = 0; i < t.emberTicks; i += 1) {
        this.noiseBurst(t.emberDur, (t.emberFreq - i * t.emberStepFreq) * j, t.emberQ, t.emberVol, t.emberStartSec + i * t.emberStepSec, undefined, false, 'highpass', 0, pan * (1 - i * 0.12));
      }
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Jorux Azure Overdrive proc (passive): rune-seal chime -> flame pillar. Trigger lands with the stack passive. */
  playJoruxIgnition(): void {
    const t = JORUX_SFX.ignition;
    const j = this.jitter(0.03);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.2;
    try {
      t.chimeNotes.forEach((f, idx) => {
        this.tone(f * j, t.chimeDurs[idx], 'sine', t.chimeVols[idx], f * j, idx * t.chimeStepSec, false, 0, t.chimeReverb);
      });
      this.noiseBurst(t.pingDur, t.pingFreq * j, t.pingQ, t.pingVol, 0, undefined, false, 'highpass');
      this.noiseBurst(t.pillarDur, t.pillarFrom * j, t.pillarQ, t.pillarVol, t.pillarDelaySec, t.pillarTo * j, false, 'bandpass', t.pillarAttackSec);
      this.tone(t.thumpFrom * j, t.thumpDur, 'triangle', t.thumpVol, t.thumpTo * j, t.thumpDelaySec);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Vexa Hex Bolt in flight: hollow shadow-veil whoosh + falling spectral whistle. */
  hexBoltFly(pan = 0): void {
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.2;
    try {
      this.noiseBurst(0.24, 1350 * j, 2.0, 0.065, 0.01, 260 * j, false, 'bandpass', 0.035, pan, 680 * j, 0.45);
      this.tone(720 * j, 0.2, 'triangle', 0.036, 280 * j, 0.01, false, pan);
      this.noiseBurst(0.18, 3200 * j, 1.4, 0.02, 0.03, undefined, false, 'highpass', 0.05, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Vexa Hex Bolt impact: mirror-glass crack + shadow thump + eerie FM ping + wisps. */
  hexBoltHit(pan = 0): void {
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.2;
    try {
      this.noiseBurst(0.09, 2800 * j, 2.2, 0.075, 0, 900 * j, false, 'bandpass', 0, pan);
      this.noiseBurst(0.035, 3900 * j, 3.0, 0.04, 0, undefined, false, 'highpass', 0, pan);
      this.tone(155 * j, 0.14, 'sine', 0.068, 48 * j, 0, false, pan);
      this.fmTone(330 * j, 0.18, 0.026, 0.01, 3.0, 2.2);
      this.noiseBurst(0.035, 3400 * j, 2.2, 0.024, 0.04, undefined, false, 'highpass', 0, pan);
      this.noiseBurst(0.035, 2900 * j, 2.0, 0.02, 0.085, undefined, false, 'highpass', 0, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Hana Petal Bolt in flight: airy blossom whoosh + rising crystalline flute-zip + shimmer. */
  petalBoltFly(pan = 0): void {
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.2;
    try {
      this.noiseBurst(0.22, 1800 * j, 1.7, 0.06, 0.01, 1500 * j, false, 'bandpass', 0.03, pan, 4200 * j, 0.4);
      this.tone(1240 * j, 0.18, 'sine', 0.032, 2640 * j, 0.01, false, pan);
      this.noiseBurst(0.18, 5600 * j, 1.3, 0.018, 0.03, undefined, false, 'highpass', 0.05, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Hana Petal Bolt impact: luminous floral pop + dual sakura chime + petal-dust sparkle. */
  petalBoltHit(pan = 0): void {
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.2;
    try {
      this.tone(220 * j, 0.11, 'triangle', 0.058, 110 * j, 0, false, pan);
      this.noiseBurst(0.1, 2100 * j, 1.8, 0.065, 0, 4400 * j, false, 'bandpass', 0.008, pan);
      this.tone(1318 * j, 0.2, 'sine', 0.03, 1310 * j, 0.005, false, pan);
      this.tone(1760 * j, 0.22, 'sine', 0.026, 1750 * j, 0.03, false, pan);
      this.noiseBurst(0.04, 5400 * j, 1.8, 0.022, 0.025, undefined, false, 'highpass', 0, pan);
      this.noiseBurst(0.04, 6200 * j, 1.6, 0.018, 0.065, undefined, false, 'highpass', 0, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  // ── Vexa's pet: Grimm (Shadow Fox) ──

  /** Grimm assist pounce: shadow-blink snap + razor claw swipe + dark yip. */
  grimmPounce(pan = 0): void {
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.0;
    try {
      this.noiseBurst(0.06, 2200 * j, 2.0, 0.06, 0, 520 * j, false, 'bandpass', 0, pan);
      this.noiseBurst(0.11, 3400 * j, 2.4, 0.072, 0.03, 950 * j, false, 'bandpass', 0.008, pan);
      this.tone(420 * j, 0.09, 'triangle', 0.038, 190 * j, 0.02, false, pan);
      this.tone(160 * j, 0.1, 'sine', 0.055, 62 * j, 0.03, false, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Grimm hex burst: eerie mirror-hex pop + descending FM ring + spectral hiss. */
  grimmHexBurst(pan = 0): void {
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.0;
    try {
      this.tone(140 * j, 0.18, 'sine', 0.065, 42 * j, 0, false, pan);
      this.noiseBurst(0.14, 2400 * j, 1.8, 0.06, 0, 620 * j, false, 'bandpass', 0.01, pan);
      this.fmTone(392 * j, 0.24, 0.028, 0.01, 2.7, 2.4);
      this.noiseBurst(0.14, 3800 * j, 1.4, 0.022, 0.04, undefined, false, 'highpass', 0.02, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Grimm S3 sync (Eclipse Howl): ghostly shadow-wolf howl + cold wind swell. */
  grimmEclipseHowl(pan = 0): void {
    const j = this.jitter(0.04);
    const prevBoost = this.skillBoost;
    this.skillBoost = 2.8;
    try {
      // Rising-then-falling minor harmonic howl
      this.tone(330 * j, 0.24, 'triangle', 0.032, 622 * j, 0, false, pan);
      this.tone(622 * j, 0.42, 'sine', 0.036, 440 * j, 0.22, false, pan);
      this.tone(466 * j, 0.36, 'sine', 0.018, 330 * j, 0.26, false, pan);
      this.noiseBurst(0.55, 680 * j, 1.3, 0.048, 0, 1400 * j, false, 'bandpass', 0.14, pan);
      this.tone(110 * j, 0.45, 'sine', 0.05, 58 * j, 0.08, false, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Grimm ult/decoy empower pulse: arcane surge + dark-violet bell chord + crackle. */
  grimmEmpower(pan = 0): void {
    const j = this.jitter(0.05);
    const prevBoost = this.skillBoost;
    this.skillBoost = 2.8;
    try {
      this.noiseBurst(0.2, 900 * j, 1.5, 0.055, 0, 2600 * j, false, 'bandpass', 0.04, pan);
      this.fmTone(440 * j, 0.28, 0.026, 0.02, 2.0, 2.1);
      this.tone(523 * j, 0.26, 'sine', 0.022, 518 * j, 0.05, false, pan);
      this.noiseBurst(0.035, 3600 * j, 2.0, 0.022, 0.06, undefined, false, 'highpass', 0, pan);
      this.noiseBurst(0.035, 4200 * j, 2.0, 0.018, 0.12, undefined, false, 'highpass', 0, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  // ── Theo's pet: Pebble (Earth-Sprite Guardian) ──

  /** Pebble toss cast: cheerful earth-sprite chirp + quick sling whoosh. */
  pebbleStoneCast(pan = 0): void {
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.0;
    try {
      this.tone(680 * j, 0.065, 'triangle', 0.034, 1120 * j, 0, false, pan);
      this.tone(980 * j, 0.06, 'sine', 0.026, 1380 * j, 0.045, false, pan);
      this.noiseBurst(0.11, 1400 * j, 1.6, 0.05, 0.02, 620 * j, false, 'bandpass', 0.015, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Pebble crystal stone flying through the air. */
  pebbleStoneFly(pan = 0): void {
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 2.8;
    try {
      this.noiseBurst(0.18, 1600 * j, 2.2, 0.042, 0.01, 820 * j, false, 'bandpass', 0.03, pan);
      this.tone(860 * j, 0.14, 'sine', 0.02, 540 * j, 0.01, false, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Pebble Earth Mark impact: jade-crystal clink + stone thud + rune hum. */
  pebbleEarthMark(pan = 0): void {
    const j = this.jitter(0.06);
    const prevBoost = this.skillBoost;
    this.skillBoost = 3.2;
    try {
      this.tone(170 * j, 0.12, 'sine', 0.068, 56 * j, 0, false, pan);
      this.noiseBurst(0.075, 1100 * j, 1.4, 0.058, 0, 320 * j, false, 'lowpass', 0, pan);
      this.tone(1480 * j, 0.14, 'triangle', 0.028, 1460 * j, 0.005, false, pan);
      this.tone(2217 * j, 0.16, 'sine', 0.02, 2200 * j, 0.025, false, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Pebble S3/Ult sync (Earth-Spirit Resonance): warm earth chord + gentle rumble. */
  pebbleResonance(pan = 0): void {
    const j = this.jitter(0.04);
    const prevBoost = this.skillBoost;
    this.skillBoost = 2.8;
    try {
      this.tone(98 * j, 0.36, 'sine', 0.07, 46 * j, 0, false, pan);
      this.noiseBurst(0.28, 540 * j, 1.0, 0.052, 0, 220 * j, false, 'lowpass', 0.05, pan);
      this.tone(392 * j, 0.32, 'triangle', 0.026, 390 * j, 0.03, false, pan);
      this.tone(494 * j, 0.34, 'sine', 0.022, 492 * j, 0.07, false, pan);
      this.tone(587 * j, 0.36, 'sine', 0.02, 584 * j, 0.11, false, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Pebble barrier shield: protective jade chime + mossy bass hum. */
  pebbleShield(pan = 0): void {
    const j = this.jitter(0.05);
    const prevBoost = this.skillBoost;
    this.skillBoost = 2.8;
    try {
      this.tone(130 * j, 0.28, 'triangle', 0.046, 110 * j, 0, false, pan);
      this.fmTone(659 * j, 0.3, 0.026, 0.02, 2.0, 1.4);
      this.tone(988 * j, 0.28, 'sine', 0.024, 982 * j, 0.055, false, pan);
      this.noiseBurst(0.22, 4200 * j, 1.4, 0.016, 0.04, undefined, false, 'highpass', 0.06, pan);
    } finally {
      this.skillBoost = prevBoost;
    }
  }

  /** Lumi ultimate arrow rain (ARROW_RAIN_SFX): four descending whistle volleys synced to rain frames 4-7 (0.33-0.58s) with impact patter, then frame-8 (0.67s) sunburst EXPLOSION: sub boom + lowpass blast + air whoosh + rolling rumble + debris crackle, soul bells ringing through the tail. */
  lumiUltRain(): void {
    const t = ARROW_RAIN_SFX;
    // pre-rain shimmer as the first arrows leave the sky
    this.noiseBurst(0.25, 4000, 1.6, 0.02, 0.05, undefined, false, 'highpass', 0.1);
    this.fmTone(1568, 0.4, 0.012, 0.08, 2, 2);
    // rain volleys: falling-arrow whistles sweeping across the field, patter on landing
    const pans = [-0.35, -0.12, 0.15, 0.38];
    t.volleyDelays.forEach((d, i) => {
      const j = this.jitter(0.08);
      const pan = pans[i] ?? 0;
      this.noiseBurst(t.volleyDur, t.volleyFrom * j, 2.2, t.volleyVol, d, t.volleyTo * j, false, 'bandpass', 0.02, pan);
      this.tone(t.whistleFrom * j, t.whistleDur, 'sine', t.whistleVol, t.whistleTo * j, d, false, pan);
      this.noiseBurst(0.03, t.impactFreq * j, 2.5, t.impactVol, d + t.impactDelaySec, undefined, false, 'highpass', 0, pan);
      this.tone(t.thudFrom * j, 0.08, 'sine', t.thudVol, t.thudTo * j, d + t.impactDelaySec, false, pan);
    });
    // frame-8 sunburst EXPLOSION: soft-clipped sub boom + blast sweep + air whoosh + rumble tail + debris crackle
    const bd = t.burstDelaySec;
    const jb = this.jitter(0.05);
    this.tone(t.boomFrom * jb, t.boomDur, 'sine', t.boomVol, t.boomTo * jb, bd, false, 0, 0.25, 2.5);
    this.noiseBurst(t.blastDur, t.blastFrom * jb, 0.7, t.blastVol, bd, t.blastTo * jb, false, 'lowpass', 0.004, 0, undefined, 0.45, 0.3, 2.5);
    this.noiseBurst(t.whooshDur, t.whooshFrom * jb, 1.2, t.whooshVol, bd, t.whooshTo * jb, false, 'bandpass', 0.03, 0, t.whooshMid * jb, 0.35, 0.4);
    this.noiseBurst(t.rumbleDur, t.rumbleFreq * jb, 0.8, t.rumbleVol, bd + 0.06, t.rumbleTo * jb, false, 'lowpass', 0.05, 0, undefined, 0.45, 0.3);
    // debris crackle raining down after the blast, panning outward and decaying
    const cracklePans = [-0.4, -0.15, 0.2, 0.45, -0.25, 0.3];
    [0.06, 0.14, 0.24, 0.38, 0.55, 0.78].forEach((off, i) => {
      this.noiseBurst(0.035, t.crackleFreq * this.jitter(0.15), 2.5, t.crackleVol * (1 - i * 0.12), bd + off, undefined, false, 'highpass', 0, cracklePans[i] ?? 0, undefined, 0.45, 0.5);
    });
    // soul bells ring out through the explosion tail, then sparkle settles
    this.fmTone(1046, 0.5, 0.024, bd + 0.1, 2, 3, 0.7);
    this.fmTone(1568, 0.45, 0.02, bd + 0.14, 2, 3, 0.7);
    [0.3, 0.42, 0.56].forEach((off) => {
      this.noiseBurst(0.04, 5200, 2.5, 0.016, bd + off, undefined, false, 'highpass');
    });
  }

  ultimate(): void {
    this.noiseBurst(0.32, 1600, 1.1, 0.03, 0, 4200);
    this.tone(180, 0.35, 'sawtooth', 0.045, 720);
    window.setTimeout(() => this.tone(620, 0.25, 'triangle', 0.03, 980), 100);
  }

  hurt(): void {
    const j = this.jitter(0.06);
    this.tone(150 * j, 0.18, 'sawtooth', 0.04, 55 * j);
  }

  /** Terrifying boss roar (BOSS_ROAR_SFX): inhale -> 13Hz-chopped guttural growl + detuned soft-clipped sub-stack -> breathy bandpass body + screech partials -> sub tail boom. Samurai phase-2 / Corrupted Charge cue. */
  bossRoar(): void {
    const t = BOSS_ROAR_SFX;
    const j = this.jitter(0.05);
    // chest inhale rumble swelling into the roar onset
    this.noiseBurst(t.inhaleDur, 240 * j, 1.2, t.inhaleVol, 0, 500 * j, false, 'lowpass', 0.08);
    const d = 0.08;
    // guttural growl: pitch collapse chopped by 13Hz tremolo (throat rattle), soft-clipped
    this.tremoloTone(t.growlFrom * j, t.growlTo * j, t.growlDur, 'sawtooth', t.growlVol, t.growlTremHz, d, 3);
    // sub bed: continuous 55->29Hz fundamental under the whole roar (chest weight) + low rumble body
    this.tone(t.subFrom * j, t.subDur, 'sine', t.subVol, t.subTo * j, d + t.subDelaySec);
    this.noiseBurst(t.rumbleDur, t.rumbleFreq * j, 0.8, t.rumbleVol, d, 60 * j, false, 'lowpass', 0.12);
    // detuned low stack darkening through a falling lowpass, soft-clipped
    t.stackFreqs.forEach((f) => {
      this.sweepTone('sawtooth', f * j, t.stackDur, t.stackVol, d, 'lowpass', 900, undefined, 180, 0.8, 3);
    });
    // breathy body: 3-point bandpass noise swell 300->900->250Hz
    this.noiseBurst(t.breathDur, t.breathFrom * j, 2, t.breathVol, d, t.breathTo * j, false, 'bandpass', 0.18, 0, t.breathMid * j, 0.4);
    // upper-partial screech pair riding the roar
    this.sweepTone('sawtooth', t.screechFrom * j, t.screechDur, t.screechVol, d + t.screechDelaySec, 'bandpass', 900, undefined, 600, 6, 3);
    this.sweepTone('square', t.screechFrom * 1.005 * j, t.screechDur * 0.8, t.screechVol * 0.6, d + t.screechDelaySec + 0.03, 'bandpass', 1200, undefined, 800, 8, 3);
    // sub tail boom as the roar decays
    this.tone(t.tailFrom * j, t.tailDur, 'sine', t.tailVol, t.tailTo * j, d + t.tailDelaySec);
  }

  /** Crisp ascending chime signaling a hard-cleared pre-boss wave advancing. */
  /** Wave clear cue: plays `sfx/ui/wave-clear.mp3` with ascending chime synth fallback. */
  playWaveAdvance(): void {
    const scale = this.gainFor(false);
    if (scale <= 0.0005) return;
    if (!this.waveClearFailed && typeof Audio === 'function') {
      try {
        if (!this.waveClearAudio) {
          this.waveClearAudio = new Audio(assetUrl('sfx/ui/wave-clear.mp3'));
          this.waveClearAudio.preload = 'auto';
        }
        const el = this.waveClearAudio;
        el.volume = Math.max(0, Math.min(1, 0.9 * scale));
        el.currentTime = 0;
        const played = el.play();
        if (played) {
          void played.catch(() => {
            this.waveClearFailed = true;
            this.tone(440, 0.14, 'triangle', 0.038, 554.37);
            window.setTimeout(() => this.tone(587.33, 0.22, 'sine', 0.04, 659.25), 95);
            window.setTimeout(() => this.tone(880, 0.28, 'sine', 0.026, 876), 185);
          });
        }
        return;
      } catch {
        this.waveClearFailed = true;
      }
    }
    this.tone(440, 0.14, 'triangle', 0.038, 554.37);
    window.setTimeout(() => this.tone(587.33, 0.22, 'sine', 0.04, 659.25), 95);
    window.setTimeout(() => this.tone(880, 0.28, 'sine', 0.026, 876), 185);
  }

  /** Dramatic 3-act boss intro cue synced to 3.10s reveal: omen rumble -> arrival slam -> FIGHT bell. */
  playBossIntro(bossId: string): void {
    const pitch = bossId === 'kitsune' ? 1.24 : bossId === 'arachnid' ? 1.12 : bossId === 'inferno' ? 0.88 : bossId === 'demongod' ? 0.84 : bossId === 'dragononi' ? 0.94 : 1;
    // Act 1 (0ms): Omen warning swell + eerie wind
    this.noiseBurst(0.65, 320 * pitch, 1.1, 0.028, 0, 820 * pitch);
    this.tone(72 * pitch, 0.78, 'sawtooth', 0.044, 58 * pitch);
    // Act 2 (850ms): Boss arrival slam + roar
    window.setTimeout(() => {
      this.noiseBurst(0.36, 980 * pitch, 0.95, 0.046, 0, 180 * pitch);
      this.tone(110 * pitch, 0.56, 'sawtooth', 0.068, 38 * pitch);
      this.tone(62 * pitch, 0.72, 'sine', 0.075, 32 * pitch);
    }, 850);
    // Act 3 (2200ms): Crisp FIGHT! brass-bell chime
    window.setTimeout(() => {
      this.tone(392 * pitch, 0.34, 'triangle', 0.055, 523.25 * pitch);
      this.tone(587.33 * pitch, 0.42, 'sine', 0.04, 584 * pitch);
    }, 2200);
  }

  /** Dramatic 3-act boss defeat sound tuned to the 3.95s scene: impact slam -> kneel thud -> shattering gong. */
  playBossDeath(bossId: string): void {
    const pitch = bossId === 'kitsune' ? 1.28 : bossId === 'arachnid' ? 1.15 : bossId === 'inferno' ? 0.88 : bossId === 'demongod' ? 0.82 : bossId === 'dragononi' ? 0.94 : 1;
    // Act 1 (0ms): Final-blow impact drop + glass/metal tear
    this.noiseBurst(0.42, 1200 * pitch, 0.9, 0.05, 0, 220 * pitch);
    this.tone(132 * pitch, 0.72, 'sawtooth', 0.072, 36 * pitch);
    this.tone(68 * pitch, 0.95, 'sine', 0.088, 28 * pitch);
    // Act 2 (580ms): Heavy kneeling drop + resonant breath fade
    window.setTimeout(() => {
      this.noiseBurst(0.32, 340 * pitch, 1.0, 0.044, 0, 105 * pitch);
      this.tone(92 * pitch, 0.62, 'triangle', 0.062, 38 * pitch);
    }, 580);
    // Act 3 (2350ms): Soul shatter + haunting triumph temple gong
    window.setTimeout(() => {
      this.noiseBurst(0.68, 2400 * pitch, 1.4, 0.04, 0, 420 * pitch);
      this.tone(196 * pitch, 1.45, 'sine', 0.058, 192 * pitch);
      this.tone(293.66 * pitch, 1.32, 'triangle', 0.04, 288 * pitch);
      this.tone(587.33 * pitch, 1.2, 'sine', 0.026, 580 * pitch);
    }, 2350);
  }

  /** Silk-air upward whoosh synced to a flying Victory star swooping in. */
  playStarFly(index: number): void {
    const pitch = 1 + index * 0.14;
    this.noiseBurst(0.4, 820 * pitch, 1.4, 0.048, 0, 3600 * pitch, true);
    this.tone(320 * pitch, 0.36, 'triangle', 0.032, 880 * pitch, 0, true);
  }

  /** Resonant celestial seal stamp synced to a Victory star landing (pitch ascends 1 -> 2 -> 3). */
  playStarStamp(index: number): void {
    const bellNotes = [587.33, 739.99, 880]; // D5 -> F#5 -> A5
    const note = bellNotes[Math.min(bellNotes.length - 1, Math.max(0, index))];
    // Big velvet impact stamp thud
    this.tone(136 + index * 12, 0.32, 'triangle', 0.11, 40, 0, true);
    this.tone(72, 0.38, 'sine', 0.12, 30, 0, true);
    this.noiseBurst(0.14, 1950 + index * 280, 1.4, 0.055, 0, 480, true);
    // Bright antique-gold harmonic bell ring
    this.tone(note, 0.82, 'triangle', 0.088, note * 0.996, 0.01, true);
    this.tone(note * 2, 0.62, 'sine', 0.048, note * 2.004, 0.015, true);
    this.tone(note * 3, 0.38, 'sine', 0.026, note * 2.98, 0.02, true);
  }

  /** Warm triumphant chord shimmer played when all 3/3 Victory stars finish stamping. */
  playStarChord(): void {
    const chord = [587.33, 739.99, 880, 1174.66]; // D major luminous triad + octave
    this.tone(73.42, 1.2, 'sine', 0.095, 68, 0, true); // deep D2 swell
    chord.forEach((freq, i) => {
      window.setTimeout(() => {
        this.tone(freq, 1.35, 'sine', i === 3 ? 0.052 : 0.06, freq * 1.001, 0, true);
      }, i * 44);
    });
    this.noiseBurst(0.48, 4200, 2.4, 0.028, 0, 6800, true);
  }

  /** Subtle steel-unsheathe + distant temple chime when entering a battle chapter. */
  playStageEnter(): void {
    this.noiseBurst(0.22, 2600, 2.2, 0.02, 0, 5200, true);
    this.tone(293.66, 0.55, 'sine', 0.028, 291, 0.04, true);
    this.tone(587.33, 0.42, 'triangle', 0.018, 585, 0.06, true);
  }

  /**
   * FIGHT sting at battle enter: stage-enter unsheathe/chime, then a war
   * drum thump + gong stack + tension riser under the hero's battle-start
   * line (EVENT_STING_SFX.fight).
   */
  playFightStart(): void {
    this.playStageEnter();
    const t = EVENT_STING_SFX.fight;
    this.tone(t.drumSubFrom, t.drumSubDur, 'sine', t.drumSubVol, t.drumSubTo, t.drumDelaySec, true);
    this.noiseBurst(t.drumNoiseDur, t.drumNoiseFreq, 0.9, t.drumNoiseVol, t.drumNoiseDelaySec, undefined, true, 'lowpass');
    t.gongNotes.forEach((freq, i) => {
      this.tone(freq, t.gongDur, i === 2 ? 'sine' : 'triangle', t.gongVol, freq * 0.998, t.gongDelaySec + i * t.gongStepSec, true);
    });
    this.noiseBurst(t.tensionDur, t.tensionFrom, t.tensionQ, t.tensionVol, t.tensionDelaySec, t.tensionTo, true, 'bandpass', t.tensionAttackSec);
    this.tone(t.pingFreq, t.pingDur, 'sine', t.pingVol, t.pingFreq * 0.999, t.pingDelaySec, true);
  }

  /** VICTORY sting at the run-won instant: sub thump → rising D-major arp → chord bloom (results star chimes follow later). */
  playVictorySting(): void {
    const t = EVENT_STING_SFX.victory;
    this.tone(t.thumpFrom, t.thumpDur, 'sine', t.thumpVol, t.thumpTo, 0, true);
    t.riseNotes.forEach((freq, i) => {
      this.tone(freq, t.riseDur, i < 2 ? 'triangle' : 'sine', t.riseVol, freq * 1.001, t.riseDelaySec + i * t.riseStepSec, true);
    });
    t.chordNotes.forEach((freq, i) => {
      this.tone(freq, t.chordDur, 'sine', t.chordVol, freq * 0.999, t.chordDelaySec + i * t.chordStepSec, true);
    });
    this.noiseBurst(t.sparkleDur, t.sparkleFrom, 2.0, t.sparkleVol, t.sparkleDelaySec, t.sparkleTo, true, 'highpass', t.sparkleAttackSec);
  }

  /** DEFEAT sting on any run loss: sub drop → descending minor notes → low wash → final toll. Plays even when the hero death line doesn't (lantern failure). */
  playDefeatSting(): void {
    const t = EVENT_STING_SFX.defeat;
    this.tone(t.dropFrom, t.dropDur, 'sawtooth', t.dropVol, t.dropTo, 0, true);
    t.fallNotes.forEach((freq, i) => {
      this.tone(freq, t.fallDur, 'triangle', t.fallVol, freq * 0.997, t.fallDelaySec + i * t.fallStepSec, true);
    });
    this.noiseBurst(t.washDur, t.washFrom, 0.8, t.washVol, t.washDelaySec, t.washTo, true, 'lowpass', t.washAttackSec);
    this.tone(t.tollFreq, t.tollDur, 'sine', t.tollVol, t.tollFreq * 0.99, t.tollDelaySec, true);
  }

  private lastCoinPickupAt = 0;

  /** Pentatonic bell chime played when picking up a Sakura Mon coin drop. */
  playCoinPickup(comboStep = 0, tier: 'sm' | 'md' | 'lg' | 'boss' = 'sm', pan = 0): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastCoinPickupAt < 45) return;
    this.lastCoinPickupAt = nowMs;

    const scaleSemitones = [0, 2, 4, 7, 9, 12, 14, 16, 19];
    const step = Math.max(0, Math.min(scaleSemitones.length - 1, Math.floor(comboStep)));
    const base = tier === 'boss' ? 440 : tier === 'lg' ? 523.25 : tier === 'md' ? 587.33 : 659.25;
    const freq = base * Math.pow(2, scaleSemitones[step] / 12);
    const vol = tier === 'boss' ? 0.095 : tier === 'lg' ? 0.08 : 0.064;
    const _pan = Math.max(-0.7, Math.min(0.7, pan));
    void _pan; // subtle spatial stereo cue reserved for StereoPanner nodes

    this.tone(freq, 0.14, 'triangle', vol, freq * 1.008, 0, false);
    this.tone(freq * 2, 0.09, 'sine', vol * 0.42, freq * 2.02, 0.012, false);
    if (tier === 'boss' || tier === 'lg') {
      this.tone(freq * 1.5, 0.16, 'sine', vol * 0.35, freq * 1.51, 0.025, false);
    }
  }

  /** Dramatic rising tally tick played while results-screen stat numbers count up. */
  playStatTick(progress = 0): void {
    const p = Math.max(0, Math.min(1, progress));
    const freq = 520 + p * 960;
    this.tone(freq, 0.048, 'triangle', 0.046 + p * 0.018, freq * 1.18, 0, true);
    this.tone(freq * 1.5, 0.028, 'sine', 0.022, freq * 1.62, 0, true);
    this.noiseBurst(0.018, 2400 + p * 2200, 2.6, 0.02, 0, undefined, true);
  }

  /** Screen-transition whoosh: plays `sfx/ui/transition.mp3` with a soft airy sweep fallback. */
  playScreenTransition(): void {
    const scale = this.gainFor(true);
    if (scale <= 0.0005) return;
    if (!this.transitionFailed && typeof Audio === 'function') {
      try {
        if (!this.transitionAudio) {
          this.transitionAudio = new Audio(assetUrl('sfx/ui/transition.mp3'));
          this.transitionAudio.preload = 'auto';
        }
        const el = this.transitionAudio;
        el.volume = Math.max(0, Math.min(1, 0.85 * scale));
        el.currentTime = 0;
        const played = el.play();
        if (played) {
          void played.catch(() => {
            this.transitionFailed = true;
            this.noiseBurst(0.28, 600, 1.4, 0.036, 0, 2200, true, 'bandpass', 0.05);
          });
        }
        return;
      } catch {
        this.transitionFailed = true;
      }
    }
    this.noiseBurst(0.28, 600, 1.4, 0.036, 0, 2200, true, 'bandpass', 0.05);
  }

  /** Hero level-up sound: plays `sfx/ui/level-up.mp3` with a bright rising chord synth fallback. */
  playLevelUp(): void {
    const scale = this.gainFor(false);
    if (scale <= 0.0005) return;
    if (!this.levelUpFailed && typeof Audio === 'function') {
      try {
        if (!this.levelUpAudio) {
          this.levelUpAudio = new Audio(assetUrl('sfx/ui/level-up.mp3'));
          this.levelUpAudio.preload = 'auto';
        }
        const el = this.levelUpAudio;
        el.volume = Math.max(0, Math.min(1, 0.9 * scale));
        el.currentTime = 0;
        const played = el.play();
        if (played) {
          void played.catch(() => {
            this.levelUpFailed = true;
            this.tone(523.25, 0.14, 'triangle', 0.06, 659.25, 0, true);
            this.tone(659.25, 0.18, 'sine', 0.055, 783.99, 0.08, true);
            this.tone(1046.5, 0.34, 'sine', 0.06, 1040, 0.16, true);
          });
        }
        return;
      } catch {
        this.levelUpFailed = true;
      }
    }
    this.tone(523.25, 0.14, 'triangle', 0.06, 659.25, 0, true);
    this.tone(659.25, 0.18, 'sine', 0.055, 783.99, 0.08, true);
    this.tone(1046.5, 0.34, 'sine', 0.06, 1040, 0.16, true);
  }

  /** Grand triumphant lock-in chime played as the stat count-up finishes before the stars land. */
  playStatDone(): void {
    this.tone(146.83, 0.42, 'sine', 0.095, 73.42, 0, true); // D3 -> D2 lock-in thump
    this.tone(1174.66, 0.46, 'triangle', 0.058, 1170, 0, true); // D6
    this.tone(1479.98, 0.5, 'sine', 0.044, 1474, 0.035, true);  // F#6
    this.tone(1760.0, 0.58, 'sine', 0.04, 1752, 0.07, true);    // A6
    this.noiseBurst(0.22, 4800, 2.2, 0.022, 0.02, 7200, true);
  }

  /** Play one bar cycle of the Victory or Defeat ambient loop through its own tracked GainNodes. */
  private scheduleResultLoopBar(kind: 'victory' | 'defeat'): void {
    const musicScale = effectiveMusicMultiplier(this.settings);
    if (musicScale <= 0.0005) return;
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    const now = ctx.currentTime;
    const active: GainNode[] = [];
    const playPad = (freq: number, dur: number, vol: number, type: OscillatorType, attack: number, delay = 0) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + delay;
      const peak = Math.max(0.0002, vol * musicScale);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + attack);
      gain.gain.setValueAtTime(peak * 0.88, start + Math.max(attack, dur * 0.65));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.05);
      active.push(gain);
    };
    const playBell = (freq: number, dur: number, vol: number, delay: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + delay;
      const peak = Math.max(0.0002, vol * musicScale);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.996, start + dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.05);
      active.push(gain);
    };

    try {
      if (kind === 'victory') {
        // Warm D-major heroic bed (~6.2s bar) + shimmering bell arpeggio
        playPad(146.83, 6.2, 0.088, 'triangle', 0.8); // D3
        playPad(220.0, 6.2, 0.068, 'sine', 1.0);      // A3
        playPad(293.66, 6.0, 0.06, 'sine', 1.1);      // D4
        playPad(369.99, 5.8, 0.048, 'sine', 1.2);     // F#4
        playPad(73.42, 2.4, 0.095, 'sine', 0.25);     // D2 ceremonial pulse
        [587.33, 739.99, 880.0, 1174.66, 880.0, 739.99].forEach((freq, idx) => {
          playBell(freq, 2.0, idx === 3 ? 0.072 : 0.056, 0.3 + idx * 0.85);
        });
      } else {
        // Somber D-minor ambient drone (~7.0s bar) + sparse weeping bell notes + distant wind
        playPad(73.42, 7.0, 0.095, 'sine', 1.2);      // D2
        playPad(110.0, 7.0, 0.068, 'triangle', 1.4);  // A2
        playPad(174.61, 6.8, 0.052, 'sine', 1.6);     // F3
        [440.0, 349.23, 329.63, 293.66].forEach((freq, idx) => {
          playBell(freq, 2.5, 0.058, 0.45 + idx * 1.55);
        });
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx);
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(380, now);
        filter.frequency.linearRampToValueAtTime(220, now + 6.8);
        const gain = ctx.createGain();
        const peak = Math.max(0.0002, 0.042 * musicScale);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 1.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 7.0);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 7.05);
        active.push(gain);
      }
      this.resultLoopGains.push(...active);
      if (this.resultLoopGains.length > 48) {
        this.resultLoopGains = this.resultLoopGains.slice(-32);
      }
    } catch {
      // Loop audio is optional; results screen continues silently.
    }
  }

  /** Start the Victory (`music/victory.mp3`) or Defeat looping bed for the Results screen. */
  startResultLoop(kind: 'victory' | 'defeat', delaySec = 1.4): void {
    if (this.resultLoopKind === kind && (this.resultLoopTimer !== null || this.resultLoopDelay !== null || this.resultLoopAudio !== null)) return;
    this.stopResultLoop();
    this.resultLoopKind = kind;
    // Silence the battle/boss BGM while the Results screen is up so the loop stands on its own.
    this.duckBgm(0, 3600, 0.4);
    const startSynthLoop = () => {
      if (this.resultLoopKind !== kind) return;
      const barMs = kind === 'victory' ? 6200 : 7000;
      this.scheduleResultLoopBar(kind);
      this.resultLoopTimer = window.setInterval(() => {
        if (this.resultLoopKind === kind) this.scheduleResultLoopBar(kind);
      }, barMs);
    };
    const begin = () => {
      this.resultLoopDelay = null;
      if (this.resultLoopKind !== kind) return;
      // Play the custom MP3 for Victory (with automatic synth fallback on load/play error).
      if (kind === 'victory' && !this.resultLoopCustomFailed.has('victory') && typeof Audio === 'function') {
        const musicScale = effectiveMusicMultiplier(this.settings);
        if (musicScale <= 0.0005) return;
        try {
          const el = new Audio(assetUrl('music/victory.mp3'));
          el.loop = true;
          el.preload = 'auto';
          el.volume = Math.max(0, Math.min(1, musicScale));
          this.resultLoopAudio = el;
          const played = el.play();
          if (played) {
            void played.catch(() => {
              if (this.resultLoopAudio === el) this.resultLoopAudio = null;
              this.resultLoopCustomFailed.add('victory');
              startSynthLoop();
            });
          }
          return;
        } catch {
          this.resultLoopCustomFailed.add('victory');
        }
      }
      startSynthLoop();
    };
    if (delaySec > 0) this.resultLoopDelay = window.setTimeout(begin, delaySec * 1000);
    else begin();
  }

  /** Stop and gently fade out any active Victory / Defeat loop (MP3 or synth). */
  stopResultLoop(): void {
    const hadLoop = this.resultLoopKind !== null;
    this.resultLoopKind = null;
    if (this.resultLoopDelay !== null) {
      window.clearTimeout(this.resultLoopDelay);
      this.resultLoopDelay = null;
    }
    if (this.resultLoopTimer !== null) {
      window.clearInterval(this.resultLoopTimer);
      this.resultLoopTimer = null;
    }
    if (this.resultLoopAudio) {
      try {
        this.resultLoopAudio.pause();
        this.resultLoopAudio.currentTime = 0;
      } catch {
        // Ignore media teardown errors.
      }
      this.resultLoopAudio = null;
    }
    if (hadLoop) this.duckBgm(1, 0, 0.35);
    const ctx = this.context;
    if (ctx && this.resultLoopGains.length > 0) {
      const now = ctx.currentTime;
      for (const gain of this.resultLoopGains) {
        try {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setTargetAtTime(0.0001, now, 0.08);
        } catch {
          // Node already ended.
        }
      }
    }
    this.resultLoopGains = [];
  }

  /** Ceremonial reveal cue when unlocking Normal (luminous gold) or Hell (crimson iron). */
  playDifficultyUnlock(tier: 'normal' | 'hell'): void {
    if (tier === 'hell') {
      // Deep iron gong strike + rising ominous fifth resonance
      this.tone(82.41, 1.45, 'sawtooth', 0.036, 76, 0, true);
      this.tone(110, 1.55, 'triangle', 0.056, 106, 0.02, true);
      this.tone(164.81, 1.35, 'sine', 0.044, 162, 0.06, true);
      this.noiseBurst(0.45, 920, 1.4, 0.038, 0, 280, true);
      window.setTimeout(() => {
        this.tone(246.94, 1.2, 'triangle', 0.038, 249, 0, true);
        this.tone(329.63, 1.15, 'sine', 0.03, 333, 0.05, true);
      }, 110);
      window.setTimeout(() => {
        this.tone(493.88, 1.1, 'sine', 0.022, 496, 0, true);
        this.noiseBurst(0.32, 3400, 2.2, 0.016, 0, 1800, true);
      }, 240);
      return;
    }
    // Normal: warm ascending D-major ceremonial bell swell
    const notes = [293.66, 440, 587.33, 739.99, 880];
    this.tone(146.83, 1.1, 'sine', 0.048, 144, 0, true);
    this.noiseBurst(0.28, 3200, 2.4, 0.018, 0, 5800, true);
    notes.forEach((freq, i) => {
      window.setTimeout(() => {
        this.tone(freq, 1.15, i < 2 ? 'triangle' : 'sine', 0.036 - i * 0.003, freq * 1.002, 0, true);
      }, i * 75);
    });
  }

  /**
   * Abyss Mode unlock cue: a deep six-seal gong with a descending obsidian
   * resonance, a rising crimson-gold shimmer, and a final shattering impact.
   * Distinct from the Hell unlock so the Abyss reveal feels like its own
   * grand cinematic moment rather than a repeat of the Hell gong.
   */
  playAbyssUnlock(): void {
    // Deep obsidian gong — the six seals cracking open
    this.tone(55, 1.8, 'sawtooth', 0.042, 51, 0, true);
    this.tone(82.41, 1.6, 'triangle', 0.05, 78, 0.02, true);
    this.noiseBurst(0.5, 620, 1.8, 0.04, 0, 240, true);
    // Rising crimson-gold shimmer — the sovereign's power awakening
    window.setTimeout(() => {
      this.tone(110, 1.4, 'triangle', 0.044, 108, 0.03, true);
      this.tone(164.81, 1.3, 'sine', 0.038, 162, 0.05, true);
      this.tone(220, 1.2, 'sine', 0.03, 220, 0.07, true);
    }, 120);
    // Six-seal shimmer — six ascending notes, one per sealed lord
    window.setTimeout(() => {
      const sealNotes = [293.66, 349.23, 392, 440, 493.88, 587.33];
      sealNotes.forEach((freq, i) => {
        window.setTimeout(() => {
          this.tone(freq, 0.9, 'sine', 0.026, freq * 1.002, 0, true);
        }, i * 55);
      });
    }, 260);
    // Final shattering impact + golden afterglow
    window.setTimeout(() => {
      this.tone(880, 1.4, 'sine', 0.024, 884, 0, true);
      this.noiseBurst(0.35, 3800, 2.4, 0.014, 0, 2000, true);
      this.tone(1318.51, 1.2, 'sine', 0.018, 1324, 0.04, true);
    }, 620);
  }
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
