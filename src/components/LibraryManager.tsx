/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { WordPhrase, CountryData } from '../types';
import { Search, Plus, Trash2, Edit3, Volume2, Star, CheckCircle, Languages, Filter, Eye, AlertCircle, Sparkles } from 'lucide-react';

interface LibraryManagerProps {
  wordLibrary: WordPhrase[];
  countries: CountryData[];
  selectedCountryId: string | null;
  onSelectCountry: (countryId: string | null) => void;
  onAddWord: (word: Omit<WordPhrase, 'id' | 'createdAt'>) => void;
  onDeleteWord: (id: string) => void;
  onToggleStatus: (id: string) => void;
  quickAddCountryId: string | null;
  onClearQuickAdd: () => void;
}

export default function LibraryManager({
  wordLibrary,
  countries,
  selectedCountryId,
  onSelectCountry,
  onAddWord,
  onDeleteWord,
  onToggleStatus,
  quickAddCountryId,
  onClearQuickAdd,
}: LibraryManagerProps) {
  // Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');

  // Input states for Add form (expanding)
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [newWord, setNewWord] = useState<string>('');
  const [newTranslation, setNewTranslation] = useState<string>('');
  const [newPhonetic, setNewPhonetic] = useState<string>('');
  const [newCountryId, setNewCountryId] = useState<string>(selectedCountryId || countries[0]?.id || '');
  const [newDifficulty, setNewDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [newNotes, setNewNotes] = useState<string>('');

  // Auto-fill form if quickAddCountryId changes
  React.useEffect(() => {
    if (quickAddCountryId) {
      setNewCountryId(quickAddCountryId);
      setIsAdding(true);
      onClearQuickAdd(); // Consume trigger
    }
  }, [quickAddCountryId]);

  // Audio speech trigger for single item
  const handleSpeakSingle = (word: string, langCode: string) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = langCode;

      // Find system voice mapping
      const matchingVoice = window.speechSynthesis
        .getVoices()
        .find((v) => v.lang.toLowerCase().includes(langCode.toLowerCase()));
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSpeakTranslation = (translation: string) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(translation);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  };

  // Submit word
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newTranslation.trim()) return;

    const matchedCountry = countries.find((c) => c.id === newCountryId);
    const itemLanguage = matchedCountry ? matchedCountry.language : 'Spanish';

    onAddWord({
      word: newWord.trim(),
      translation: newTranslation.trim(),
      phonetic: newPhonetic.trim() || undefined,
      language: itemLanguage,
      countryId: newCountryId,
      difficulty: newDifficulty,
      status: 'Learning',
      notes: newNotes.trim() || undefined,
    });

    // Reset Form fields
    setNewWord('');
    setNewTranslation('');
    setNewPhonetic('');
    setNewNotes('');
    setIsAdding(false);
  };

  // Filter word list based on search filters
  const filteredWords = wordLibrary.filter((item) => {
    const matchesSearch =
      item.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.translation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.notes && item.notes.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCountry = selectedCountryId ? item.countryId === selectedCountryId : true;
    const matchesDifficulty = filterDifficulty === 'All' ? true : item.difficulty === filterDifficulty;
    const matchesStatus = filterStatus === 'All' ? true : item.status === filterStatus;

    return matchesSearch && matchesCountry && matchesDifficulty && matchesStatus;
  });

  const activeCountryFilter = selectedCountryId
    ? countries.find((c) => c.id === selectedCountryId)
    : null;

  return (
    <div className="space-y-6" id="library-manager-wrapper">
      {/* Top action header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-sans text-lg font-bold tracking-tight text-slate-100 flex items-center gap-2">
            <Languages className="h-4.5 w-4.5 text-indigo-400" />
            Multilingual Vocabulary Ledger
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Collect phrases, review translations, phonetic guides, and listen to speech recitations.
          </p>
        </div>

        <button
          id="add-entry-toggle"
          onClick={() => setIsAdding(!isAdding)}
          className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold tracking-wide transition-all ${
            isAdding
              ? 'bg-slate-800 text-slate-300 border border-slate-700'
              : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-950/40'
          }`}
        >
          {isAdding ? 'Close Input Panel' : 'Record New Word'}
          <Plus className={`h-4 w-4 transition-transform ${isAdding ? 'rotate-45' : ''}`} />
        </button>
      </div>

      {/* recording Input Panel */}
      {isAdding && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xl animate-fade-in space-y-4"
          id="recording-input-form"
        >
          <div className="flex items-center justify-between border-b border-slate-900 pb-3">
            <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> DIALECT REGISTRATION
            </h4>
            <span className="text-[10px] text-slate-500 font-mono">ID: FORM_L1</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Word / Phrase */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 tracking-wider">
                TARGET PHRASE OR WORD *
              </label>
              <input
                type="text"
                required
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="e.g. Buenos días or Bonjour"
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* English Translation */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 tracking-wider">
                ENGLISH TRANSLATION *
              </label>
              <input
                type="text"
                required
                value={newTranslation}
                onChange={(e) => setNewTranslation(e.target.value)}
                placeholder="e.g. Good morning"
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Phonetic Pronunciation helper */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 tracking-wider">
                PHONETIC TRANSLITERATION (OPTIONAL)
              </label>
              <input
                type="text"
                value={newPhonetic}
                onChange={(e) => setNewPhonetic(e.target.value)}
                placeholder="e.g. bweh-nos dee-ahs"
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Country Association Mapping */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 tracking-wider">
                ASSOCIATIVE COUNTRY & LANGUAGE
              </label>
              <select
                value={newCountryId}
                onChange={(e) => setNewCountryId(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                {countries.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.flag} {c.name} ({c.language})
                  </option>
                ))}
              </select>
            </div>

            {/* Difficulty Pill Select */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 tracking-wider">
                ACQUISITION DIFFICULTY
              </label>
              <div className="flex gap-2">
                {(['Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setNewDifficulty(level)}
                    className={`flex-1 rounded-md py-2 text-xs font-semibold border transition ${
                      newDifficulty === level
                        ? 'bg-indigo-950 text-indigo-300 border-indigo-700 shadow-md shadow-indigo-950/20'
                        : 'bg-slate-900 text-slate-400 border-slate-800/80 hover:bg-slate-800'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Brief mnemonic Notes */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 tracking-wider">
                MNEMONIC DESCRIPTIONS / MEMORY KEY
              </label>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="e.g. spoken politely, typical greeting"
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-900 pt-3">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            >
              Discard
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Add to Library
            </button>
          </div>
        </form>
      )}

      {/* Advanced Filters & Search Bar */}
      <div className="rounded-xl border border-slate-900 bg-slate-950 p-4 space-y-3 shadow" id="filter-shelf">
        <div className="grid gap-3 sm:grid-cols-12 items-center">
          {/* Text Search */}
          <div className="relative sm:col-span-4">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-500" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search words, translations, notes..."
              className="w-full rounded-lg border border-slate-800 bg-slate-900 pl-9.5 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Difficulty Filter */}
          <div className="flex items-center gap-1.5 sm:col-span-3">
            <span className="text-[10px] font-bold text-slate-500 tracking-wide uppercase">LEVEL:</span>
            <select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
              className="flex-1 rounded-md border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-300 focus:outline-none"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 sm:col-span-3">
            <span className="text-[10px] font-bold text-slate-500 tracking-wide uppercase">STATUS:</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="flex-1 rounded-md border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-300 focus:outline-none animate-fade-in"
            >
              <option value="All">All States</option>
              <option value="Learning">Learning Only</option>
              <option value="Mastered">Mastered Only</option>
            </select>
          </div>

          {/* Clear Map Filter action */}
          {selectedCountryId && (
            <div className="sm:col-span-2 flex justify-end">
              <button
                onClick={() => onSelectCountry(null)}
                className="text-[10px] font-mono text-indigo-400 hover:text-indigo-300 hover:underline flex items-center gap-1 uppercase tracking-wider"
              >
                <Filter className="h-3 w-3" /> Clear Map Filter
              </button>
            </div>
          )}
        </div>

        {/* Display status of active map filtering */}
        {activeCountryFilter && (
          <div className="flex items-center justify-between rounded-lg bg-indigo-950/20 border border-indigo-950 px-3 py-1.5 text-xs">
            <div className="flex items-center gap-1.5 text-indigo-300">
              <span className="animate-pulse">📍</span>
              <span>
                Filtering by {activeCountryFilter.flag} <strong>{activeCountryFilter.name}</strong> ({activeCountryFilter.language})
              </span>
            </div>
            <button
              onClick={() => onSelectCountry(null)}
              className="text-[10px] text-slate-400 hover:text-slate-100 hover:underline"
            >
              Show all languages
            </button>
          </div>
        )}
      </div>

      {/* Vocabulary list tables/cards */}
      {filteredWords.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/20 p-12 text-center">
          <AlertCircle className="h-8 w-8 text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-300">No vocabulary records match search filters.</p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting search terms, clearing the select world hotspot, or add a fresh word above to expand your list!
          </p>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3" id="vovab-records-grid">
          {filteredWords.map((item) => {
            const wordCountry = countries.find((c) => c.id === item.countryId);
            const isWordMastered = item.status === 'Mastered';

            return (
              <div
                key={item.id}
                className={`group relative rounded-xl border p-4.5 flex flex-col justify-between gap-3 transition-all duration-300 bg-slate-950/60 ${
                  isWordMastered
                    ? 'border-emerald-950 shadow-md shadow-emerald-950/10 hover:border-emerald-800'
                    : 'border-slate-850 hover:border-indigo-900/60'
                }`}
              >
                {/* Header elements: flag, language and difficulty pill */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                    <span className="text-base leading-none" title={wordCountry?.name}>
                      {wordCountry?.flag}
                    </span>
                    <span className="text-slate-500">|</span>
                    <span className="max-w-[75px] truncate">{item.language}</span>
                  </div>

                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide uppercase ${
                      item.difficulty === 'Beginner'
                        ? 'bg-slate-900 text-slate-400 border border-slate-800'
                        : item.difficulty === 'Intermediate'
                        ? 'bg-indigo-950/70 text-indigo-300 border border-indigo-900/30'
                        : 'bg-rose-950/70 text-rose-300 border border-rose-900/40'
                    }`}
                  >
                    {item.difficulty}
                  </span>
                </div>

                {/* Phrase Details */}
                <div className="space-y-1.5 mt-1">
                  <div className="flex items-start justify-between gap-1.5">
                    <h5 className="font-sans text-base font-bold text-slate-100 leading-tight tracking-tight group-hover:text-indigo-300 transition duration-150">
                      {item.word}
                    </h5>

                    {/* Quick Pronunciation audio synth */}
                    <button
                      id={`recite-single-${item.id}`}
                      onClick={() => handleSpeakSingle(item.word, wordCountry?.langCode || 'es-ES')}
                      className="rounded-md p-1 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition shadow"
                      title="Pronounce with native speaker accent"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.phonetic && (
                    <span className="text-[11px] font-mono italic text-slate-500 block">
                      [{item.phonetic}]
                    </span>
                  )}

                  <div className="flex items-start justify-between gap-1.5 pt-1.5 border-t border-slate-900/70">
                    <p className="text-xs font-semibold text-slate-350 italic">
                      "{item.translation}"
                    </p>
                    <button
                      onClick={() => handleSpeakTranslation(item.translation)}
                      className="text-[10px] font-medium text-slate-500 hover:text-slate-300 flex items-center gap-0.5"
                      title="Speak english translation"
                    >
                      <Volume2 className="h-3 w-3" /> trans
                    </button>
                  </div>

                  {item.notes && (
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed max-h-[38px] overflow-y-auto pr-1">
                      💡 {item.notes}
                    </p>
                  )}
                </div>

                {/* Footer block: Mastering status toggle & delete word */}
                <div className="flex items-center justify-between mt-2 pt-2.5 border-t border-slate-900">
                  {/* Status toggle checkbox switch */}
                  <button
                    onClick={() => onToggleStatus(item.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.2 rounded-md text-[10px] font-semibold tracking-wide transition-all ${
                      isWordMastered
                        ? 'bg-emerald-950/30 text-emerald-400 border border-emerald-900/60'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-2 *'
                    }`}
                  >
                    <CheckCircle className={`h-3 w-3 ${isWordMastered ? 'fill-emerald-405/20' : ''}`} />
                    {isWordMastered ? 'Mastered!' : 'Master word'}
                  </button>

                  <button
                    onClick={() => onDeleteWord(item.id)}
                    className="opacity-0 group-hover:opacity-100 rounded p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-all"
                    title="Delete record from your library"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
