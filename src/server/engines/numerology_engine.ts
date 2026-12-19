export interface NumerologyGuidance {
  date: string;
  universalDayNumber: number;
  mulank: number;
  rulingPlanet: string;
  rulingPlanetHindi: string;
  harmonyScore: number;
  frictionScore: number;
  compatibilityLabel: 'High Harmony' | 'Balanced Synergy' | 'Constructive Friction' | 'Measured Caution';
  explanation: string;
  luckyNumber: number;
  luckyColorEn: string;
  luckyColorHi: string;
  dailyFocusEn: string;
  dailyFocusHi: string;
  careerGuidanceEn: string;
  careerGuidanceHi: string;
  financeGuidanceEn: string;
  financeGuidanceHi: string;
  relationshipGuidanceEn: string;
  relationshipGuidanceHi: string;
  wellnessGuidanceEn: string;
  wellnessGuidanceHi: string;
  suggestedActivityEn: string;
  suggestedActivityHi: string;
  cautionEn: string;
  cautionHi: string;
}

export function reduceToSingleDigit(n: number): number {
  let val = Math.abs(Math.trunc(n));
  if (val === 0) return 9;
  while (val > 9) {
    val = String(val)
      .split('')
      .reduce((sum, ch) => sum + Number(ch), 0);
  }
  return val;
}

/**
 * Universal Day Number: Reduce(day + month + year) to 1-9.
 */
export function calculateUniversalDayNumber(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return reduceToSingleDigit(d + m + y);
}

/**
 * Mulank (Birth Day Root Number): Strictly reduces ONLY the day of the month (1-31) to 1-9.
 * Never conflated with Bhagyank.
 */
export function calculateMulank(dobStr: string): number {
  const [, , d] = dobStr.split('-').map(Number);
  return reduceToSingleDigit(d);
}

/**
 * Bhagyank (Life Path / Destiny Number): Reduces full DOB (day + month + year) to 1-9.
 */
export function calculateBhagyank(dobStr: string): number {
  const [y, m, d] = dobStr.split('-').map(Number);
  return reduceToSingleDigit(d + m + y);
}

// Configurable 9x9 harmony matrix (1-100) based on Vedic planetary numerology friendships
// Row = Mulank (1..9), Col = Universal Day Number (1..9)
const HARMONY_MATRIX: Record<number, number[]> = {
  1: [92, 84, 86, 62, 88, 68, 72, 48, 90],
  2: [84, 88, 76, 68, 82, 74, 85, 52, 78],
  3: [86, 78, 94, 66, 80, 62, 76, 64, 89],
  4: [60, 65, 64, 84, 78, 88, 86, 72, 58],
  5: [88, 80, 74, 78, 92, 86, 75, 70, 76],
  6: [66, 76, 62, 86, 88, 94, 78, 84, 72],
  7: [74, 86, 76, 84, 74, 78, 90, 62, 70],
  8: [46, 52, 64, 76, 72, 86, 64, 88, 56],
  9: [90, 78, 88, 58, 76, 70, 72, 56, 94],
};

const NUMBER_PROFILES: Record<
  number,
  {
    planet: string;
    planetHi: string;
    colorEn: string;
    colorHi: string;
    focusEn: string;
    focusHi: string;
    careerEn: string;
    careerHi: string;
    financeEn: string;
    financeHi: string;
    relEn: string;
    relHi: string;
    wellEn: string;
    wellHi: string;
    actEn: string;
    actHi: string;
    cautionEn: string;
    cautionHi: string;
  }
> = {
  1: {
    planet: 'Sun',
    planetHi: 'सूर्य',
    colorEn: 'Saffron Gold',
    colorHi: 'केसरिया स्वर्ण',
    focusEn: 'Decisive initiative and visible leadership',
    focusHi: 'स्पष्ट नेतृत्व और आत्मविश्वास के साथ पहल',
    careerEn: 'Step forward with structured proposals; clarity earns authority.',
    careerHi: 'कार्यक्षेत्र में अपनी योजना स्पष्ट रूप से रखें, नेतृत्व के अवसर बनेंगे।',
    financeEn: 'Favor long-term value creation over impulsive status spending.',
    financeHi: 'दीर्घकालिक निवेश पर ध्यान दें और दिखावे के खर्च से बचें।',
    relEn: 'Balance firmness with patient listening in close bonds.',
    relHi: 'परिवार और साथी के प्रति विनम्रता व धैर्य बनाए रखें।',
    wellEn: 'Morning sunlight and hydration support steady vitality.',
    wellHi: 'प्रातःकाल सूर्य प्रकाश और पर्याप्त जल सेवन से ऊर्जा संतुलित रहेगी।',
    actEn: 'Finalize one pending priority before midday.',
    actHi: 'दोपहर से पहले एक महत्वपूर्ण अधूरा कार्य पूर्ण करें।',
    cautionEn: 'Avoid rigid ego clashes during negotiations.',
    cautionHi: 'बातचीत में अहंकार या जिद से बचें।',
  },
  2: {
    planet: 'Moon',
    planetHi: 'चंद्र',
    colorEn: 'Pearl Ivory',
    colorHi: 'मोती श्वेत',
    focusEn: 'Diplomatic collaboration and emotional steadiness',
    focusHi: 'सौम्य संवाद और भावनात्मक संतुलन',
    careerEn: 'Cooperative partnerships and client care bring quiet progress.',
    careerHi: 'सहयोगियों के साथ मिलकर काम करने से कार्य सुगम होंगे।',
    financeEn: 'Review recurring expenses before committing to new agreements.',
    financeHi: 'नए आर्थिक समझौतों से पहले नियमित खर्चों की समीक्षा करें।',
    relEn: 'Warm empathy strengthens trust across family conversations.',
    relHi: 'स्नेहपूर्ण संवाद से रिश्तों में विश्वास और मधुरता बढ़ेगी।',
    wellEn: 'Prioritize restful sleep and calm breathing breaks.',
    wellHi: 'पर्याप्त नींद लें और मन को शांत रखने के लिए प्राणायाम करें।',
    actEn: 'Reconnect with a trusted mentor or family elder.',
    actHi: 'किसी विश्वसनीय मित्र या परिवार के वरिष्ठ सदस्य से संवाद करें।',
    cautionEn: 'Do not over-absorb others’ anxiety or hesitate too long.',
    cautionHi: 'अति-संवेदनशीलता और निर्णय में अनावश्यक देरी से बचें।',
  },
  3: {
    planet: 'Jupiter',
    planetHi: 'गुरु',
    colorEn: 'Turmeric Gold',
    colorHi: 'हल्दी पीला',
    focusEn: 'Structured learning, teaching, and ethical expansion',
    focusHi: 'ज्ञान, मार्गदर्शन और सार्थक विस्तार',
    careerEn: 'Advisory, education, and strategic planning yield strong clarity.',
    careerHi: 'शिक्षा, परामर्श और योजना निर्माण से जुड़े कार्यों में उत्तम प्रगति होगी।',
    financeEn: 'Prudent budgeting and knowledge investments pay steady dividends.',
    financeHi: 'समझदारीपूर्ण बजट और कौशल विकास में निवेश लाभकारी रहेगा।',
    relEn: 'Share optimistic guidance without lecturing loved ones.',
    relHi: 'परिवार में सकारात्मक दृष्टिकोण साझा करें, उपदेश देने से बचें।',
    wellEn: 'Support digestion with light, timely meals.',
    wellHi: 'हल्का और समय पर भोजन पाचन व ऊर्जा के लिए उत्तम रहेगा।',
    actEn: 'Document an educational idea or long-term roadmap.',
    actHi: 'अपनी किसी नई योजना या अध्ययन सामग्री को व्यवस्थित लिखें।',
    cautionEn: 'Avoid overpromising timelines you cannot personally verify.',
    cautionHi: 'बिना आकलन के बड़े वादे करने से बचें।',
  },
  4: {
    planet: 'Rahu',
    planetHi: 'राहु',
    colorEn: 'Midnight Slate',
    colorHi: 'गहरा स्लेट',
    focusEn: 'Methodical systems, audits, and unconventional problem-solving',
    focusHi: 'व्यवस्थित कार्यप्रणाली और तकनीकी समाधान',
    careerEn: 'Detailed process verification prevents costly technical surprises.',
    careerHi: 'तकनीकी व कागजी जांच पर विशेष ध्यान देने से बड़ी त्रुटियां टलेंगी।',
    financeEn: 'Inspect fine print carefully; avoid speculative shortcuts.',
    financeHi: 'किसी भी वित्तीय कागजात को ध्यान से पढ़ें, शॉर्टकट से बचें।',
    relEn: 'Clear expectations keep misunderstandings from compounding.',
    relHi: 'स्पष्ट और सीधी बात रखने से गलतफहमियां दूर रहेंगी।',
    wellEn: 'Take screen breaks to ground focus and reduce restlessness.',
    wellHi: 'स्क्रीन से नियमित विराम लें और खुली हवा में थोड़ा टहलें।',
    actEn: 'Organize digital records, schedules, or workspace tools.',
    actHi: 'अपने कार्यस्थल या महत्वपूर्ण दस्तावेजों को व्यवस्थित करें।',
    cautionEn: 'Resist sudden contrarian impulses without factual backing.',
    cautionHi: 'बिना प्रमाण के जल्दबाजी में निर्णय न लें।',
  },
  5: {
    planet: 'Mercury',
    planetHi: 'बुध',
    colorEn: 'Emerald Green',
    colorHi: 'पन्ना हरा',
    focusEn: 'Agile communication, commerce, and adaptable thinking',
    focusHi: 'त्वरित संवाद, व्यापार और व्यावहारिक बुद्धि',
    careerEn: 'Meetings, writing, and commercial outreach move briskly today.',
    careerHi: 'व्यापारिक बातचीत, लेखन और नेटवर्किंग के लिए दिन अनुकूल है।',
    financeEn: 'Track cashflow closely amidst active short-term transactions.',
    financeHi: 'नियमित लेन-देन के बीच नकदी प्रवाह का सही हिसाब रखें।',
    relEn: 'Lighthearted conversation refreshes busy domestic routines.',
    relHi: 'हल्के-फुल्के और प्रसन्न संवाद से घर का वातावरण सुखद रहेगा।',
    wellEn: 'Balance mental pace with steady hydration and stretching.',
    wellHi: 'मानसिक व्यस्तता के बीच जल सेवन और हल्का व्यायाम आवश्यक है।',
    actEn: 'Send concise follow-ups on active professional threads.',
    actHi: 'लंबित व्यावसायिक संदेशों का संक्षिप्त और स्पष्ट उत्तर दें।',
    cautionEn: 'Do not scatter attention across too many parallel tasks.',
    cautionHi: 'एक साथ बहुत से कार्यों में ऊर्जा बिखेरने से बचें।',
  },
  6: {
    planet: 'Venus',
    planetHi: 'शुक्र',
    colorEn: 'Ivory Rose',
    colorHi: 'गुलाबी श्वेत',
    focusEn: 'Aesthetic refinement, harmony, and domestic stewardship',
    focusHi: 'सौंदर्य बोध, सामंजस्य और पारिवारिक सुख',
    careerEn: 'Design, hospitality, and client diplomacy stand out favorably.',
    careerHi: 'रचनात्मक कार्य, कला और ग्राहक संबंधों में विशेष निखार आएगा।',
    financeEn: 'Allocate wisely for quality essentials rather than impulse luxury.',
    financeHi: 'सुख-सुविधाओं पर खर्च करते समय बजट की सीमा का ध्यान रखें।',
    relEn: 'Thoughtful gestures deepen mutual appreciation and warmth.',
    relHi: 'छोटी-छोटी संवेदनशील पहल से रिश्तों में प्रेम और सम्मान बढ़ेगा।',
    wellEn: 'Gentle movement and balanced nutrition sustain composure.',
    wellHi: 'संतुलित आहार और शांत संगीत मन को तरोताजा रखेंगे।',
    actEn: 'Polish the presentation of an important creative deliverable.',
    actHi: 'अपने किसी रचनात्मक प्रोजेक्ट की प्रस्तुति को अंतिम रूप दें।',
    cautionEn: 'Avoid people-pleasing at the cost of your core schedule.',
    cautionHi: 'दूसरों को खुश करने के प्रयास में अपनी प्राथमिकताएं न भूलें।',
  },
  7: {
    planet: 'Ketu',
    planetHi: 'केतु',
    colorEn: 'Soft Ochre',
    colorHi: 'सौम्य गेरुआ',
    focusEn: 'Quiet research, introspection, and analytical depth',
    focusHi: 'गहन शोध, चिंतन और आंतरिक स्पष्टता',
    careerEn: 'Deep solo work, auditing, and strategy review outperform noisy meetings.',
    careerHi: 'एकांत में किया गया शोध और विश्लेषण आज श्रेष्ठ परिणाम देगा।',
    financeEn: 'Maintain conservative reserves and review past commitments.',
    financeHi: 'वित्तीय मामलों में सतर्कता रखें और बचत को प्राथमिकता दें।',
    relEn: 'Communicate your need for brief quiet time kindly and clearly.',
    relHi: 'यदि एकांत आवश्यक हो तो अपनों को प्रेमपूर्वक बताएं।',
    wellEn: 'Meditation or an evening walk restores mental clarity.',
    wellHi: 'ध्यान और संध्याकालीन टहलना मानसिक शांति प्रदान करेगा।',
    actEn: 'Verify data accuracy on a complex report before publishing.',
    actHi: 'किसी जटिल कार्य या रिपोर्ट के आंकड़ों की गहन जांच करें।',
    cautionEn: 'Guard against detached withdrawal when clarity is needed.',
    cautionHi: 'अनावश्यक संदेह या संवादहीनता से बचें।',
  },
  8: {
    planet: 'Saturn',
    planetHi: 'शनि',
    colorEn: 'Deep Royal Navy',
    colorHi: 'राजसी नीला',
    focusEn: 'Disciplined execution, endurance, and fair accountability',
    focusHi: 'अनुशासन, परिश्रम और दीर्घकालिक स्थिरता',
    careerEn: 'Steady persistence resolves administrative bottlenecks step by step.',
    careerHi: 'निरंतर परिश्रम और धैर्य से कठिन व्यावसायिक बाधाएं दूर होंगी।',
    financeEn: 'Ideal for debt tracking, compliance checks, and asset protection.',
    financeHi: 'बकाया हिसाब, कर और संपत्ति की सुरक्षा की समीक्षा के लिए उत्तम दिन।',
    relEn: 'Express care through reliable actions, not just brief words.',
    relHi: 'जिम्मेदारियों का निर्वहन करके अपनों का भरोसा मजबूत करें।',
    wellEn: 'Mind posture, joint mobility, and regular meal timing.',
    wellHi: 'शारीरिक मुद्रा, जोड़ों की देखभाल और नियमित दिनचर्या पर ध्यान दें।',
    actEn: 'Complete one demanding administrative or structural task.',
    actHi: 'किसी कठिन या लंबे समय से लंबित प्रशासनिक कार्य को पूरा करें।',
    cautionEn: 'Avoid harshness in tone when correcting delays.',
    cautionHi: 'कठोर शब्दों के प्रयोग और अनावश्यक तनाव से बचें।',
  },
  9: {
    planet: 'Mars',
    planetHi: 'मंगल',
    colorEn: 'Royal Crimson',
    colorHi: 'सिंदूरी लाल',
    focusEn: 'Courageous completion, service, and purposeful momentum',
    focusHi: 'साहसपूर्ण समापन, सेवा भावना और स्पष्ट ऊर्जा',
    careerEn: 'Wrap up lingering action items cleanly and back your team.',
    careerHi: 'अधूरे कार्यों को पूर्ण करने और टीम को प्रेरित करने का उत्तम समय है।',
    financeEn: 'Settle small dues promptly; avoid high-risk emotional bets.',
    financeHi: 'छोटे बकाया चुकाएं और आवेश में आकर बड़ा जोखिम न लें।',
    relEn: 'Channel protective energy into constructive support.',
    relHi: 'अपनी ऊर्जा को परिवार की सुरक्षा और सहयोग में लगाएं।',
    wellEn: 'Brisk physical exercise channels excess heat constructively.',
    wellHi: 'नियमित व्यायाम और योग अतिरिक्त ऊर्जा को सकारात्मक दिशा देंगे।',
    actEn: 'Close out a long-running cycle and prepare tomorrow’s slate.',
    actHi: 'पुराने लंबित अध्याय को समाप्त कर नए लक्ष्य की तैयारी करें।',
    cautionEn: 'Pause before reacting to sudden provocation.',
    cautionHi: 'तात्कालिक क्रोध या जल्दबाजी में प्रतिक्रिया न दें।',
  },
};

export function generateDailyNumerologyAll(dateStr: string): {
  date: string;
  universalDayNumber: number;
  disclaimer: string;
  numbers: NumerologyGuidance[];
} {
  const universalDay = calculateUniversalDayNumber(dateStr);

  const numbers: NumerologyGuidance[] = [];
  for (let mulank = 1; mulank <= 9; mulank++) {
    const harmonyScore = HARMONY_MATRIX[mulank][universalDay - 1];
    const frictionScore = 100 - harmonyScore;
    const compatibilityLabel: NumerologyGuidance['compatibilityLabel'] =
      harmonyScore >= 85
        ? 'High Harmony'
        : harmonyScore >= 72
          ? 'Balanced Synergy'
          : harmonyScore >= 58
            ? 'Constructive Friction'
            : 'Measured Caution';

    const profile = NUMBER_PROFILES[mulank];
    const luckyNumber = reduceToSingleDigit(mulank + universalDay);

    numbers.push({
      date: dateStr,
      universalDayNumber: universalDay,
      mulank,
      rulingPlanet: profile.planet,
      rulingPlanetHindi: profile.planetHi,
      harmonyScore,
      frictionScore,
      compatibilityLabel,
      explanation: `Mulank ${mulank} (${profile.planet}) paired with Universal Day Number ${universalDay} scores ${harmonyScore}/100 under the Dashamarg planetary compatibility matrix (rule-based software model, not a scientific measurement).`,
      luckyNumber,
      luckyColorEn: profile.colorEn,
      luckyColorHi: profile.colorHi,
      dailyFocusEn: profile.focusEn,
      dailyFocusHi: profile.focusHi,
      careerGuidanceEn: profile.careerEn,
      careerGuidanceHi: profile.careerHi,
      financeGuidanceEn: profile.financeEn,
      financeGuidanceHi: profile.financeHi,
      relationshipGuidanceEn: profile.relEn,
      relationshipGuidanceHi: profile.relHi,
      wellnessGuidanceEn: profile.wellEn,
      wellnessGuidanceHi: profile.wellHi,
      suggestedActivityEn: profile.actEn,
      suggestedActivityHi: profile.actHi,
      cautionEn: profile.cautionEn,
      cautionHi: profile.cautionHi,
    });
  }

  return {
    date: dateStr,
    universalDayNumber: universalDay,
    disclaimer:
      'Numerology Mulank (1–9, derived from birth day of month) and Universal Day Number are computed deterministically via Vedic planetary compatibility rules. Mulank and Bhagyank (full DOB reduction) are kept distinct.',
    numbers,
  };
}
