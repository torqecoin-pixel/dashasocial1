import { PlanetaryPosition, RASHIS } from './ephemeris_engine';
import { DailyPanchangResult } from './panchang_engine';
import { evaluatePlanetaryDignity, PlanetDignityResult } from './dignity_engine';
import { evaluateHousesForRashi, HousePlacement } from './house_engine';
import {
  BENEFIC_TRANSIT_HOUSES,
  DEFAULT_SCORING_WEIGHTS,
  RASHI_LUCKY_DEFAULTS,
  REMEDY_RULES,
  ScoringWeightsConfig,
} from '../rules/astrology_rules';

export interface ScoreContribution {
  ruleId: string;
  factor: string;
  delta: number;
}

export interface CategoryScore {
  score: number;
  status: 'complete' | 'incomplete';
  contributions: ScoreContribution[];
}

export interface TransitDetail {
  planet: string;
  hindiName: string;
  house: number;
  rashiName: string;
  rashiHindi: string;
  dignity: string;
  isCombust: boolean;
  isRetrograde: boolean;
  isFavorableHouse: boolean;
  aspectsHouses: number[];
  conjunctPlanets: string[];
  ruleId: string;
}

export interface SignRashifalResult {
  rashiIndex: number;
  slug: string;
  name: string;
  hindiName: string;
  englishName: string;
  rulingPlanet: string;
  generalizedDisclaimer: string;
  transits: TransitDetail[];
  scores: {
    career: CategoryScore;
    finance: CategoryScore;
    love: CategoryScore;
    health: CategoryScore;
    overall: CategoryScore;
  };
  luckyAttributes: {
    luckyNumber: number;
    luckyColorEn: string;
    luckyColorHi: string;
    luckyTimeWindowLocal: string;
    luckyHoraPlanet: string;
    mantraHi: string;
    mantraEn: string;
  };
  remedy: {
    ruleId: string;
    targetPlanet: string;
    remedyHi: string;
    remedyEn: string;
    mantraHi: string;
  };
  rulesetVersion: string;
}

function boundScore(raw: number): number {
  return Math.max(1, Math.min(100, Math.round(raw)));
}

function isFavorableTransit(planet: string, house: number): boolean {
  const list = BENEFIC_TRANSIT_HOUSES[planet] || [3, 6, 11];
  return list.includes(house);
}

function scorePlanetFactor(
  planet: string,
  house: number,
  dignity: PlanetDignityResult,
  aspectedByBenefics: number,
  aspectedByMalefics: number,
  weight: number
): { value: number; ruleId: string; factor: string } {
  const favorable = isFavorableTransit(planet, house);
  const baseRatio = favorable ? 0.78 : 0.42;
  const dignityRatio = dignity.dignityScore * 0.018;
  const retroMod = planet !== 'Rahu' && planet !== 'Ketu' ? 0 : 0;
  const aspectMod = aspectedByBenefics * 0.05 - aspectedByMalefics * 0.04;
  const ratio = Math.max(0.1, Math.min(1.0, baseRatio + dignityRatio + aspectMod + retroMod));
  return {
    value: Number((weight * ratio).toFixed(2)),
    ruleId: `SCR_${planet.toUpperCase()}_H${house}_${favorable ? 'FAV' : 'CHAL'}`,
    factor: `${planet} in house ${house} (${dignity.dignity}${dignity.isCombust ? ', combust' : ''})`,
  };
}

export function generateDailyRashifalForSign(
  rashiIndex: number,
  panchang: DailyPanchangResult,
  weights: ScoringWeightsConfig = DEFAULT_SCORING_WEIGHTS
): SignRashifalResult {
  const rashi = RASHIS[rashiIndex];
  const planets = panchang.planets;
  const sunPos = planets.find((p) => p.planet === 'Sun')!;
  const placements = evaluateHousesForRashi(rashiIndex, planets);

  const placementMap = new Map<string, HousePlacement>();
  const dignityMap = new Map<string, PlanetDignityResult>();
  for (let i = 0; i < planets.length; i++) {
    placementMap.set(planets[i].planet, placements[i]);
    dignityMap.set(planets[i].planet, evaluatePlanetaryDignity(planets[i], sunPos));
  }

  const countAspectsOnHouse = (targetHouse: number) => {
    let benefics = 0;
    let malefics = 0;
    for (const pl of placements) {
      if (pl.aspectedHouses.includes(targetHouse)) {
        if (pl.planet === 'Jupiter' || pl.planet === 'Venus' || pl.planet === 'Moon') benefics++;
        else if (pl.planet === 'Saturn' || pl.planet === 'Mars' || pl.planet === 'Rahu') malefics++;
      }
    }
    return { benefics, malefics };
  };

  const transits: TransitDetail[] = placements.map((pl) => {
    const dig = dignityMap.get(pl.planet)!;
    const fav = isFavorableTransit(pl.planet, pl.houseFromMoon);
    return {
      planet: pl.planet,
      hindiName: pl.hindiName,
      house: pl.houseFromMoon,
      rashiName: pl.rashiName,
      rashiHindi: pl.rashiHindi,
      dignity: dig.dignity,
      isCombust: dig.isCombust,
      isRetrograde: pl.isRetrograde,
      isFavorableHouse: fav,
      aspectsHouses: pl.aspectedHouses,
      conjunctPlanets: pl.conjunctPlanets,
      ruleId: `TRN_${rashi.slug.toUpperCase()}_${pl.planet.toUpperCase()}_H${pl.houseFromMoon}`,
    };
  });

  // Compute deterministic scores using configured weights
  const jup = placementMap.get('Jupiter')!;
  const sat = placementMap.get('Saturn')!;
  const sun = placementMap.get('Sun')!;
  const merc = placementMap.get('Mercury')!;
  const moon = placementMap.get('Moon')!;
  const ven = placementMap.get('Venus')!;
  const mars = placementMap.get('Mars')!;
  const rahu = placementMap.get('Rahu')!;

  const h10Asp = countAspectsOnHouse(10);
  const h2Asp = countAspectsOnHouse(2);
  const h11Asp = countAspectsOnHouse(11);
  const h5Asp = countAspectsOnHouse(5);
  const h7Asp = countAspectsOnHouse(7);
  const h1Asp = countAspectsOnHouse(1);
  const h6Asp = countAspectsOnHouse(6);

  // Career Score
  const cJup = scorePlanetFactor('Jupiter', jup.houseFromMoon, dignityMap.get('Jupiter')!, h10Asp.benefics, h10Asp.malefics, weights.career.jupiter);
  const cSat = scorePlanetFactor('Saturn', sat.houseFromMoon, dignityMap.get('Saturn')!, 0, 0, weights.career.saturn);
  const c10thRaw = weights.career.tenth_house * Math.max(0.2, Math.min(1, 0.58 + h10Asp.benefics * 0.14 - h10Asp.malefics * 0.1));
  const cSunMerc =
    scorePlanetFactor('Sun', sun.houseFromMoon, dignityMap.get('Sun')!, 0, 0, weights.career.sun_mercury * 0.5).value +
    scorePlanetFactor('Mercury', merc.houseFromMoon, dignityMap.get('Mercury')!, 0, 0, weights.career.sun_mercury * 0.5).value;
  const cMoon = scorePlanetFactor('Moon', moon.houseFromMoon, dignityMap.get('Moon')!, 0, 0, weights.career.moon);
  const cOther = weights.career.other_factors * (panchang.vara.ruler === rashi.ruler ? 0.85 : 0.6);
  const careerContributions: ScoreContribution[] = [
    { ruleId: cJup.ruleId, factor: cJup.factor, delta: cJup.value },
    { ruleId: cSat.ruleId, factor: cSat.factor, delta: cSat.value },
    { ruleId: 'SCR_H10_ASPECTS', factor: `10th house aspects (+${h10Asp.benefics} benefic / -${h10Asp.malefics} malefic)`, delta: Number(c10thRaw.toFixed(2)) },
    { ruleId: 'SCR_SUN_MERC_CAREER', factor: `Sun H${sun.houseFromMoon} & Mercury H${merc.houseFromMoon}`, delta: Number(cSunMerc.toFixed(2)) },
    { ruleId: cMoon.ruleId, factor: cMoon.factor, delta: cMoon.value },
    { ruleId: 'SCR_VARA_ALIGN', factor: `Vara ruler ${panchang.vara.ruler}`, delta: Number(cOther.toFixed(2)) },
  ];
  const careerScore = boundScore(careerContributions.reduce((s, c) => s + c.delta, 0));

  // Finance Score
  const fJup = scorePlanetFactor('Jupiter', jup.houseFromMoon, dignityMap.get('Jupiter')!, h2Asp.benefics, h2Asp.malefics, weights.finance.jupiter);
  const fVen = scorePlanetFactor('Venus', ven.houseFromMoon, dignityMap.get('Venus')!, 0, 0, weights.finance.venus);
  const f211Raw = weights.finance.second_eleventh_house * Math.max(0.2, Math.min(1, 0.55 + (h2Asp.benefics + h11Asp.benefics) * 0.1 - (h2Asp.malefics + h11Asp.malefics) * 0.08));
  const fMerc = scorePlanetFactor('Mercury', merc.houseFromMoon, dignityMap.get('Mercury')!, 0, 0, weights.finance.mercury);
  const fMoon = scorePlanetFactor('Moon', moon.houseFromMoon, dignityMap.get('Moon')!, 0, 0, weights.finance.moon);
  const fOther = weights.finance.other_factors * (isFavorableTransit('Rahu', rahu.houseFromMoon) ? 0.8 : 0.45);
  const financeContributions: ScoreContribution[] = [
    { ruleId: fJup.ruleId, factor: fJup.factor, delta: fJup.value },
    { ruleId: fVen.ruleId, factor: fVen.factor, delta: fVen.value },
    { ruleId: 'SCR_H2_H11_ASPECTS', factor: `2nd/11th wealth houses balance`, delta: Number(f211Raw.toFixed(2)) },
    { ruleId: fMerc.ruleId, factor: fMerc.factor, delta: fMerc.value },
    { ruleId: fMoon.ruleId, factor: fMoon.factor, delta: fMoon.value },
    { ruleId: 'SCR_RAHU_FIN', factor: `Rahu H${rahu.houseFromMoon}`, delta: Number(fOther.toFixed(2)) },
  ];
  const financeScore = boundScore(financeContributions.reduce((s, c) => s + c.delta, 0));

  // Love Score
  const lVen = scorePlanetFactor('Venus', ven.houseFromMoon, dignityMap.get('Venus')!, h7Asp.benefics, h7Asp.malefics, weights.love.venus);
  const lMoon = scorePlanetFactor('Moon', moon.houseFromMoon, dignityMap.get('Moon')!, 0, 0, weights.love.moon);
  const l57Raw = weights.love.fifth_seventh_house * Math.max(0.2, Math.min(1, 0.56 + (h5Asp.benefics + h7Asp.benefics) * 0.1 - (h5Asp.malefics + h7Asp.malefics) * 0.08));
  const lJup = scorePlanetFactor('Jupiter', jup.houseFromMoon, dignityMap.get('Jupiter')!, 0, 0, weights.love.jupiter);
  const lMarsSat = weights.love.mars_saturn_check * (mars.houseFromMoon === 7 || sat.houseFromMoon === 7 ? 0.3 : 0.78);
  const loveContributions: ScoreContribution[] = [
    { ruleId: lVen.ruleId, factor: lVen.factor, delta: lVen.value },
    { ruleId: lMoon.ruleId, factor: lMoon.factor, delta: lMoon.value },
    { ruleId: 'SCR_H5_H7_ASPECTS', factor: `5th/7th relationship houses balance`, delta: Number(l57Raw.toFixed(2)) },
    { ruleId: lJup.ruleId, factor: lJup.factor, delta: lJup.value },
    { ruleId: 'SCR_MARS_SAT_H7', factor: `Mars H${mars.houseFromMoon} / Saturn H${sat.houseFromMoon}`, delta: Number(lMarsSat.toFixed(2)) },
  ];
  const loveScore = boundScore(loveContributions.reduce((s, c) => s + c.delta, 0));

  // Health Score
  const hSun = scorePlanetFactor('Sun', sun.houseFromMoon, dignityMap.get('Sun')!, h1Asp.benefics, h1Asp.malefics, weights.health.sun);
  const hMoon = scorePlanetFactor('Moon', moon.houseFromMoon, dignityMap.get('Moon')!, 0, 0, weights.health.moon);
  const h16Raw = weights.health.first_sixth_house * Math.max(0.2, Math.min(1, 0.56 + h1Asp.benefics * 0.12 - h6Asp.malefics * 0.08));
  const hMars = scorePlanetFactor('Mars', mars.houseFromMoon, dignityMap.get('Mars')!, 0, 0, weights.health.mars);
  const hSatRahu = weights.health.saturn_rahu_check * ([1, 6, 8, 12].includes(sat.houseFromMoon) ? 0.35 : 0.75);
  const healthContributions: ScoreContribution[] = [
    { ruleId: hSun.ruleId, factor: hSun.factor, delta: hSun.value },
    { ruleId: hMoon.ruleId, factor: hMoon.factor, delta: hMoon.value },
    { ruleId: 'SCR_H1_H6_VITALITY', factor: `1st/6th vitality houses balance`, delta: Number(h16Raw.toFixed(2)) },
    { ruleId: hMars.ruleId, factor: hMars.factor, delta: hMars.value },
    { ruleId: 'SCR_SAT_RAHU_HEALTH', factor: `Saturn H${sat.houseFromMoon} pressure check`, delta: Number(hSatRahu.toFixed(2)) },
  ];
  const healthScore = boundScore(healthContributions.reduce((s, c) => s + c.delta, 0));

  const overallScore = boundScore((careerScore + financeScore + loveScore + healthScore) / 4);

  // Lucky attributes derived from Rashi defaults + actual Planetary Hora avoiding Rahu Kaal
  const defaults = RASHI_LUCKY_DEFAULTS[rashiIndex];
  const dayOffset = (panchang.vara.index + rashiIndex) % defaults.baseNumbers.length;
  const luckyNumber = defaults.baseNumbers[dayOffset];
  const colorIdx = (panchang.vara.index + moon.houseFromMoon) % defaults.colorsEn.length;

  // Pick a daytime auspicious hora that does NOT overlap Rahu Kaal
  const rahuStartMs = new Date(panchang.rahuKaal.startUtc).getTime();
  const rahuEndMs = new Date(panchang.rahuKaal.endUtc).getTime();
  const preferredHoras = panchang.planetaryHoras.filter((h) => {
    if (h.period !== 'Day') return false;
    const hStart = new Date(h.startUtc).getTime();
    const hEnd = new Date(h.endUtc).getTime();
    const overlapsRahu = hStart < rahuEndMs && hEnd > rahuStartMs;
    return !overlapsRahu && (h.planet === defaults.rulingPlanet || h.isAuspicious);
  });
  const chosenHora =
    preferredHoras.find((h) => h.planet === defaults.rulingPlanet) ||
    preferredHoras[rashiIndex % Math.max(1, preferredHoras.length)] ||
    panchang.planetaryHoras[0];

  // Select remedy targeting the most challenging major transit
  const challengingPlanets = transits
    .filter((t) => !t.isFavorableHouse && ['Saturn', 'Mars', 'Rahu', 'Moon', 'Sun', 'Jupiter', 'Venus', 'Mercury'].includes(t.planet))
    .sort((a, b) => {
      const priority = ['Saturn', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Sun', 'Venus', 'Mercury'];
      return priority.indexOf(a.planet) - priority.indexOf(b.planet);
    });
  const targetPlanet = challengingPlanets[0]?.planet || defaults.rulingPlanet;
  const matchedRemedy = REMEDY_RULES.find((r) => r.planet === targetPlanet) || REMEDY_RULES[0];

  return {
    rashiIndex,
    slug: rashi.slug,
    name: rashi.sanskrit,
    hindiName: rashi.hindi,
    englishName: rashi.english,
    rulingPlanet: defaults.rulingPlanet,
    generalizedDisclaimer:
      'Generalized Moon-sign (Chandra Rashi) Gochara transit analysis. Personalized Chandrabala and Tarabala require birth date, time, and birthplace to determine natal Moon Nakshatra.',
    transits,
    scores: {
      career: { score: careerScore, status: 'complete', contributions: careerContributions },
      finance: { score: financeScore, status: 'complete', contributions: financeContributions },
      love: { score: loveScore, status: 'complete', contributions: loveContributions },
      health: { score: healthScore, status: 'complete', contributions: healthContributions },
      overall: {
        score: overallScore,
        status: 'complete',
        contributions: [
          { ruleId: 'SCR_OVERALL_AVG', factor: 'Weighted composite of Career, Finance, Love, and Health', delta: overallScore },
        ],
      },
    },
    luckyAttributes: {
      luckyNumber,
      luckyColorEn: defaults.colorsEn[colorIdx],
      luckyColorHi: defaults.colorsHi[colorIdx],
      luckyTimeWindowLocal: `${chosenHora.startLocal.slice(0, 5)} – ${chosenHora.endLocal.slice(0, 5)}`,
      luckyHoraPlanet: chosenHora.planet,
      mantraHi: defaults.mantraHi,
      mantraEn: defaults.mantraEn,
    },
    remedy: {
      ruleId: matchedRemedy.id,
      targetPlanet: matchedRemedy.planet,
      remedyHi: matchedRemedy.remedyHi,
      remedyEn: matchedRemedy.remedyEn,
      mantraHi: matchedRemedy.mantraHi,
    },
    rulesetVersion: weights.version,
  };
}

export function generateAllTwelveRashifal(
  panchang: DailyPanchangResult,
  weights: ScoringWeightsConfig = DEFAULT_SCORING_WEIGHTS
): SignRashifalResult[] {
  return RASHIS.map((r) => generateDailyRashifalForSign(r.index, panchang, weights));
}
