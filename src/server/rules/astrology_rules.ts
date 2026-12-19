export type DignityLevel =
  | 'exalted'
  | 'own_sign'
  | 'friendly'
  | 'neutral'
  | 'enemy'
  | 'debilitated';

export interface ScoringWeightsConfig {
  version: string;
  career: {
    jupiter: number;
    saturn: number;
    tenth_house: number;
    sun_mercury: number;
    moon: number;
    other_factors: number;
  };
  finance: {
    jupiter: number;
    venus: number;
    second_eleventh_house: number;
    mercury: number;
    moon: number;
    other_factors: number;
  };
  love: {
    venus: number;
    moon: number;
    fifth_seventh_house: number;
    jupiter: number;
    mars_saturn_check: number;
  };
  health: {
    sun: number;
    moon: number;
    first_sixth_house: number;
    mars: number;
    saturn_rahu_check: number;
  };
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeightsConfig = {
  version: 'dashamarg-weights-v1.0',
  career: {
    jupiter: 20,
    saturn: 20,
    tenth_house: 25,
    sun_mercury: 15,
    moon: 10,
    other_factors: 10,
  },
  finance: {
    jupiter: 25,
    venus: 20,
    second_eleventh_house: 25,
    mercury: 15,
    moon: 10,
    other_factors: 5,
  },
  love: {
    venus: 30,
    moon: 20,
    fifth_seventh_house: 25,
    jupiter: 15,
    mars_saturn_check: 10,
  },
  health: {
    sun: 25,
    moon: 25,
    first_sixth_house: 25,
    mars: 15,
    saturn_rahu_check: 10,
  },
};

export const PLANETARY_DIGNITY_RULES: Record<
  string,
  {
    exaltedSign: number | null;
    debilitatedSign: number | null;
    ownSigns: number[];
    friends: string[];
    enemies: string[];
    combustionOrbDeg: number | null;
    naturalNature: 'benefic' | 'malefic' | 'conditional';
    specialAspects: number[]; // Houses aspected from occupied house (all planets aspect 7)
  }
> = {
  Sun: {
    exaltedSign: 0, // Mesh
    debilitatedSign: 6, // Tula
    ownSigns: [4], // Singh
    friends: ['Moon', 'Mars', 'Jupiter'],
    enemies: ['Venus', 'Saturn'],
    combustionOrbDeg: null,
    naturalNature: 'malefic',
    specialAspects: [7],
  },
  Moon: {
    exaltedSign: 1, // Vrishabh
    debilitatedSign: 7, // Vrishchik
    ownSigns: [3], // Kark
    friends: ['Sun', 'Mercury'],
    enemies: [],
    combustionOrbDeg: 12,
    naturalNature: 'benefic',
    specialAspects: [7],
  },
  Mars: {
    exaltedSign: 9, // Makar
    debilitatedSign: 3, // Kark
    ownSigns: [0, 7], // Mesh, Vrishchik
    friends: ['Sun', 'Moon', 'Jupiter'],
    enemies: ['Mercury'],
    combustionOrbDeg: 17,
    naturalNature: 'malefic',
    specialAspects: [4, 7, 8],
  },
  Mercury: {
    exaltedSign: 5, // Kanya
    debilitatedSign: 11, // Meen
    ownSigns: [2, 5], // Mithun, Kanya
    friends: ['Sun', 'Venus'],
    enemies: ['Moon'],
    combustionOrbDeg: 14,
    naturalNature: 'conditional',
    specialAspects: [7],
  },
  Jupiter: {
    exaltedSign: 3, // Kark
    debilitatedSign: 9, // Makar
    ownSigns: [8, 11], // Dhanu, Meen
    friends: ['Sun', 'Moon', 'Mars'],
    enemies: ['Mercury', 'Venus'],
    combustionOrbDeg: 11,
    naturalNature: 'benefic',
    specialAspects: [5, 7, 9],
  },
  Venus: {
    exaltedSign: 11, // Meen
    debilitatedSign: 5, // Kanya
    ownSigns: [1, 6], // Vrishabh, Tula
    friends: ['Mercury', 'Saturn'],
    enemies: ['Sun', 'Moon'],
    combustionOrbDeg: 10,
    naturalNature: 'benefic',
    specialAspects: [7],
  },
  Saturn: {
    exaltedSign: 6, // Tula
    debilitatedSign: 0, // Mesh
    ownSigns: [9, 10], // Makar, Kumbh
    friends: ['Mercury', 'Venus'],
    enemies: ['Sun', 'Moon', 'Mars'],
    combustionOrbDeg: 15,
    naturalNature: 'malefic',
    specialAspects: [3, 7, 10],
  },
  Rahu: {
    exaltedSign: 1, // Traditional Taurus/Gemini schools; documented as Taurus here
    debilitatedSign: 7,
    ownSigns: [10],
    friends: ['Mercury', 'Venus', 'Saturn'],
    enemies: ['Sun', 'Moon', 'Mars'],
    combustionOrbDeg: null,
    naturalNature: 'malefic',
    specialAspects: [5, 7, 9],
  },
  Ketu: {
    exaltedSign: 7,
    debilitatedSign: 1,
    ownSigns: [7],
    friends: ['Mars', 'Jupiter'],
    enemies: ['Sun', 'Moon'],
    combustionOrbDeg: null,
    naturalNature: 'malefic',
    specialAspects: [5, 7, 9],
  },
};

export const BENEFIC_TRANSIT_HOUSES: Record<string, number[]> = {
  Sun: [3, 6, 10, 11],
  Moon: [1, 3, 6, 7, 10, 11], // Classical Gochara Moon benefic houses
  Mars: [3, 6, 11],
  Mercury: [2, 4, 6, 8, 10, 11],
  Jupiter: [2, 5, 7, 9, 11],
  Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Saturn: [3, 6, 11],
  Rahu: [3, 6, 11],
  Ketu: [3, 6, 11],
};

export const RASHI_LUCKY_DEFAULTS: Record<
  number,
  {
    rulingPlanet: string;
    baseNumbers: number[];
    colorsEn: string[];
    colorsHi: string[];
    mantraHi: string;
    mantraEn: string;
  }
> = {
  0: {
    rulingPlanet: 'Mars',
    baseNumbers: [1, 9, 5],
    colorsEn: ['Coral Red', 'Saffron Gold', 'Ivory'],
    colorsHi: ['मूंगा लाल', 'केसरिया स्वर्ण', 'हाथीदांत श्वेत'],
    mantraHi: 'ॐ अं अंगारकाय नमः',
    mantraEn: 'Om Am Angarakaya Namah',
  },
  1: {
    rulingPlanet: 'Venus',
    baseNumbers: [2, 6, 8],
    colorsEn: ['Pearl White', 'Emerald Green', 'Soft Cream'],
    colorsHi: ['मोती श्वेत', 'पन्ना हरा', 'मलाई क्रीम'],
    mantraHi: 'ॐ शुं शुक्राय नमः',
    mantraEn: 'Om Shum Shukraya Namah',
  },
  2: {
    rulingPlanet: 'Mercury',
    baseNumbers: [3, 5, 6],
    colorsEn: ['Emerald Green', 'Mint Sage', 'Warm Ochre'],
    colorsHi: ['पन्ना हरा', 'पुदीना हरा', 'हल्का गेरुआ'],
    mantraHi: 'ॐ बुं बुधाय नमः',
    mantraEn: 'Om Bum Budhaya Namah',
  },
  3: {
    rulingPlanet: 'Moon',
    baseNumbers: [2, 7, 9],
    colorsEn: ['Silver Ivory', 'Moonstone Blue', 'Saffron'],
    colorsHi: ['चांदी श्वेत', 'चंद्र नीला', 'केसरिया'],
    mantraHi: 'ॐ सों सोमाय नमः',
    mantraEn: 'Om Som Somaya Namah',
  },
  4: {
    rulingPlanet: 'Sun',
    baseNumbers: [1, 5, 9],
    colorsEn: ['Royal Saffron', 'Antique Gold', 'Ruby Copper'],
    colorsHi: ['राजसी केसरिया', 'प्राचीन स्वर्ण', 'ताम्र लाल'],
    mantraHi: 'ॐ घृणि सूर्याय नमः',
    mantraEn: 'Om Ghrini Suryaya Namah',
  },
  5: {
    rulingPlanet: 'Mercury',
    baseNumbers: [4, 5, 6],
    colorsEn: ['Forest Emerald', 'Olive Gold', 'Ivory'],
    colorsHi: ['वन पन्ना', 'जैतून स्वर्ण', 'हाथीदांत श्वेत'],
    mantraHi: 'ॐ बुं बुधाय नमः',
    mantraEn: 'Om Bum Budhaya Namah',
  },
  6: {
    rulingPlanet: 'Venus',
    baseNumbers: [6, 7, 8],
    colorsEn: ['Royal Blue', 'Diamond White', 'Rose Copper'],
    colorsHi: ['राजसी नीला', 'श्वेत हीरा', 'गुलाबी ताम्र'],
    mantraHi: 'ॐ शुं शुक्राय नमः',
    mantraEn: 'Om Shum Shukraya Namah',
  },
  7: {
    rulingPlanet: 'Mars',
    baseNumbers: [1, 8, 9],
    colorsEn: ['Deep Crimson', 'Terracotta Gold', 'Maroon'],
    colorsHi: ['गहरा सिंदूरी', 'ताम्र स्वर्ण', 'कत्थई लाल'],
    mantraHi: 'ॐ अं अंगारकाय नमः',
    mantraEn: 'Om Am Angarakaya Namah',
  },
  8: {
    rulingPlanet: 'Jupiter',
    baseNumbers: [3, 6, 9],
    colorsEn: ['Turmeric Gold', 'Royal Saffron', 'Cream'],
    colorsHi: ['हल्दी पीला', 'राजसी केसरिया', 'क्रीम श्वेत'],
    mantraHi: 'ॐ बृं बृहस्पतये नमः',
    mantraEn: 'Om Brim Brihaspataye Namah',
  },
  9: {
    rulingPlanet: 'Saturn',
    baseNumbers: [4, 6, 8],
    colorsEn: ['Midnight Navy', 'Steel Blue', 'Antique Brass'],
    colorsHi: ['गहरा नीला', 'इस्पात नीला', 'पीतल स्वर्ण'],
    mantraHi: 'ॐ शं शनैश्चराय नमः',
    mantraEn: 'Om Sham Shanaischaraya Namah',
  },
  10: {
    rulingPlanet: 'Saturn',
    baseNumbers: [4, 8, 11],
    colorsEn: ['Cosmic Indigo', 'Slate Blue', 'Silver'],
    colorsHi: ['आकाशी इंडिगो', 'स्लेट नीला', 'रजत श्वेत'],
    mantraHi: 'ॐ शं शनैश्चराय नमः',
    mantraEn: 'Om Sham Shanaischaraya Namah',
  },
  11: {
    rulingPlanet: 'Jupiter',
    baseNumbers: [3, 7, 9],
    colorsEn: ['Saffron Yellow', 'Sea Emerald', 'Ivory Gold'],
    colorsHi: ['केसरिया पीला', 'समुद्री हरा', 'स्वर्ण श्वेत'],
    mantraHi: 'ॐ बृं बृहस्पतये नमः',
    mantraEn: 'Om Brim Brihaspataye Namah',
  },
};

export interface RemedyRule {
  id: string;
  planet: string;
  condition: string;
  remedyHi: string;
  remedyEn: string;
  mantraHi: string;
}

export const REMEDY_RULES: RemedyRule[] = [
  {
    id: 'REM_SUN_01',
    planet: 'Sun',
    condition: 'Challenging solar transit or low vitality',
    remedyHi: 'प्रातः तांबे के लोटे से उगते सूर्य को जल अर्पित करें और पिता या वरिष्ठों का सम्मान करें।',
    remedyEn: 'Offer water from a copper vessel to the rising Sun and seek blessings from elders.',
    mantraHi: 'ॐ आदित्याय नमः',
  },
  {
    id: 'REM_MOON_01',
    planet: 'Moon',
    condition: 'Challenging lunar Gochara (4/8/12) or mental restlessness',
    remedyHi: 'सोमवार या संध्या समय शिवलिंग पर शुद्ध जल चढ़ाएं और सफेद चावल या दूध का दान करें।',
    remedyEn: 'Offer pure water to Lord Shiva and practice mindful evening calm; donate white rice or milk.',
    mantraHi: 'ॐ नमः शिवाय',
  },
  {
    id: 'REM_MARS_01',
    planet: 'Mars',
    condition: 'Challenging Mars transit or haste',
    remedyHi: 'हनुमान चालीसा का पाठ करें, वाणी में संयम रखें और मसूर दाल या गुड़ का दान करें।',
    remedyEn: 'Recite Hanuman Chalisa, speak thoughtfully, and donate jaggery or red lentils.',
    mantraHi: 'ॐ हं हनुमते नमः',
  },
  {
    id: 'REM_MERC_01',
    planet: 'Mercury',
    condition: 'Mercury affliction or communication friction',
    remedyHi: 'तुलसी के पौधे के पास दीपक जलाएं, हरी मूंग का दान करें और महत्वपूर्ण दस्तावेज दो बार जांचें।',
    remedyEn: 'Light a lamp near a Tulsi plant, donate green gram, and double-check written commitments.',
    mantraHi: 'ॐ नमो भगवते वासुदेवाय',
  },
  {
    id: 'REM_JUP_01',
    planet: 'Jupiter',
    condition: 'Jupiter challenging transit or guidance need',
    remedyHi: 'केसर या हल्दी का तिलक लगाएं, गुरुजनों का आशीर्वाद लें और चने की दाल या पीले फल दान करें।',
    remedyEn: 'Apply a saffron or turmeric tilak, honor mentors, and donate yellow lentils or bananas.',
    mantraHi: 'ॐ बृं बृहस्पतये नमः',
  },
  {
    id: 'REM_VEN_01',
    planet: 'Venus',
    condition: 'Venus relationship/financial friction',
    remedyHi: 'सफेद चंदन का उपयोग करें, परिवार में मधुर संवाद रखें और जरूरतमंदों को मिश्री या वस्त्र दें।',
    remedyEn: 'Use white sandalwood, foster harmonious dialogue at home, and share sweets with those in need.',
    mantraHi: 'ॐ श्रीं महालक्ष्म्यै नमः',
  },
  {
    id: 'REM_SAT_01',
    planet: 'Saturn',
    condition: 'Saturn pressure or delay (Sade Sati / Ashtama / 12th)',
    remedyHi: 'संध्या समय पीपल के वृक्ष के नीचे सरसों के तेल का दीपक जलाएं और परिश्रमी व्यक्तियों की सहायता करें।',
    remedyEn: 'Light a sesame or mustard oil lamp near a Peepal tree at dusk and assist hardworking laborers.',
    mantraHi: 'ॐ शं शनैश्चराय नमः',
  },
  {
    id: 'REM_RAHU_01',
    planet: 'Rahu',
    condition: 'Rahu/Ketu nodal restlessness',
    remedyHi: 'पक्षियों को सप्तधान्य (सात अनाज) डालें और ध्यान का अभ्यास करें, अनावश्यक विवाद से बचें।',
    remedyEn: 'Feed seven-grain mix to birds, practice brief meditation, and avoid speculative arguments.',
    mantraHi: 'ॐ रां राहवे नमः',
  },
];
