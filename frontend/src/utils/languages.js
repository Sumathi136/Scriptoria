export const PROJECT_LANGUAGES = [
  'English',
  'Telugu',
  'Hindi',
  'Tamil',
  'Kannada',
  'Malayalam',
  'Marathi',
  'Bengali',
  'Punjabi',
  'Gujarati',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Korean',
];

const ROMANIZED_MAP = {
  Telugu: ['Telugu (తెలుగు)', 'English', 'Telugu in English (Tenglish)'],
  Hindi: ['Hindi (हिन्दी)', 'English', 'Hindi in English (Hinglish)'],
  Tamil: ['Tamil (தமிழ்)', 'English', 'Tamil in English (Tanglish)'],
  Kannada: ['Kannada (ಕನ್ನಡ)', 'English', 'Kannada in English (Kanglish)'],
  Malayalam: ['Malayalam (മലയാളം)', 'English', 'Malayalam in English (Manglish)'],
  Marathi: ['Marathi (मराठी)', 'English', 'Marathi in English'],
  Bengali: ['Bengali (বাংলা)', 'English', 'Bengali in English'],
  Punjabi: ['Punjabi (ਪੰਜਾਬੀ)', 'English', 'Punjabi in English'],
  Gujarati: ['Gujarati (ગુજરાતી)', 'English', 'Gujarati in English'],
};

const ALIAS_TO_BASE = {
  Tenglish: 'Telugu',
  Hinglish: 'Hindi',
  Tanglish: 'Tamil',
  Kanglish: 'Kannada',
  Manglish: 'Malayalam',
};

const ALL_OUTPUT_LANGUAGES = [
  'English',
  'Telugu (తెలుగు)',
  'Telugu in English (Tenglish)',
  'Hindi (हिन्दी)',
  'Hindi in English (Hinglish)',
  'Tamil (தமிழ்)',
  'Tamil in English (Tanglish)',
  'Kannada (ಕನ್ನಡ)',
  'Kannada in English (Kanglish)',
  'Malayalam (മലയാളം)',
  'Malayalam in English (Manglish)',
  'Marathi (मराठी)',
  'Marathi in English',
  'Bengali (বাংলা)',
  'Bengali in English',
  'Punjabi (ਪੰਜਾਬੀ)',
  'Punjabi in English',
  'Gujarati (ગુજરાતી)',
  'Gujarati in English',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Korean',
];

export function getOutputLanguageOptions(projectLanguage = 'English') {
  const rawBase = (projectLanguage || 'English').split(' ')[0].trim();
  const base = ALIAS_TO_BASE[rawBase] || rawBase;

  let priority = ['English'];
  if (base && base !== 'English') {
    priority = ROMANIZED_MAP[base] || [base, 'English', `${base} in English`];
  }

  return Array.from(new Set([...priority, ...ALL_OUTPUT_LANGUAGES]));
}

export function getDefaultOutputLanguage(projectLanguage = 'English') {
  const options = getOutputLanguageOptions(projectLanguage);
  if (options.includes(projectLanguage)) {
    return projectLanguage;
  }
  return options[0] || 'English';
}
