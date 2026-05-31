/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface WordPhrase {
  id: string;
  word: string;
  translation: string;
  language: string;
  countryId: string;
  notes?: string;
  phonetic?: string; // Phonetic pronunciation, e.g., "bon-zhoor"
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  status: 'Learning' | 'Mastered';
  createdAt: number;
}

export interface CountryData {
  id: string;
  name: string;
  code: string; // ISO Code (2 letter)
  language: string; // Name of the principal language
  langCode: string; // Speech synthesis language code, e.g., "fr-FR", "es-ES"
  greeting: string; // Local greeting, e.g., "Bonjour"
  flag: string; // Emoji flag
  x: number; // Percent X coordinate on stylized world map (0-100)
  y: number; // Percent Y coordinate on stylized world map (0-100)
  continent: 'Americas' | 'Europe' | 'Asia-Pacific' | 'Africa-Mideast';
}

export interface AutoplaySettings {
  isPlaying: boolean;
  playbackSpeed: number; // 0.5, 0.75, 1, 1.25, 1.5, 2
  order: 'TargetToEnglish' | 'EnglishToTarget' | 'TargetOnly';
  voiceURI: string; // SpeechSynthesisVoice URI
  delaySeconds: number; // Delay between items
  isLooping: boolean;
  volume: number; // 0 to 1
}

export interface ProgressHistory {
  date: string; // YYYY-MM-DD
  count: number; // Words added
  mastered: number; // Count mastered on that day
}
