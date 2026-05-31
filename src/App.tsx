/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { WordPhrase, CountryData } from './types';
import { COUNTRIES, INITIAL_WORDS_AND_PHRASES } from './data';
import WorldMap from './components/WorldMap';
import PlaylistAutoplay from './components/PlaylistAutoplay';
import StatsDashboard from './components/StatsDashboard';
import LibraryManager from './components/LibraryManager';
import { Compass, BookOpen, Headphones, BarChart, Sparkles, Flame, CheckSquare, RefreshCw, Layers } from 'lucide-react';

export default function App() {
  // Lazy state loading from LocalStorage with seed fallback
  const [wordLibrary, setWordLibrary] = useState<WordPhrase[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('polyglot_library_data_v2');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          return INITIAL_WORDS_AND_PHRASES;
        }
      }
    }
    return INITIAL_WORDS_AND_PHRASES;
  });

  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'explorer' | 'autoplay' | 'stats'>('explorer');
  const [quickAddTriggerCountryId, setQuickAddTriggerCountryId] = useState<string | null>(null);

  // Sync state modifications to localStorage
  useEffect(() => {
    localStorage.setItem('polyglot_library_data_v2', JSON.stringify(wordLibrary));
  }, [wordLibrary]);

  // Methods to alter words library
  const handleAddWord = (newWordDetails: Omit<WordPhrase, 'id' | 'createdAt'>) => {
    const freshWord: WordPhrase = {
      ...newWordDetails,
      id: `word-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: Date.now(),
    };
    setWordLibrary((prev) => [freshWord, ...prev]);
  };

  const handleDeleteWord = (id: string) => {
    setWordLibrary((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleStatus = (id: string) => {
    setWordLibrary((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'Learning' ? 'Mastered' : 'Learning' }
          : item
      )
    );
  };

  const handleResetToSeeds = () => {
    if (window.confirm('Reset vocabulary records to initial seeds? This will discard your custom recordings.')) {
      setWordLibrary(INITIAL_WORDS_AND_PHRASES);
      setSelectedCountryId(null);
    }
  };

  const handleQuickAddWordTransition = (countryId: string) => {
    setQuickAddTriggerCountryId(countryId);
    // Smooth scroll down to vocabulary entry section
    setTimeout(() => {
      const container = document.getElementById('library-manager-wrapper');
      if (container) {
        container.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  // Helper stats for global header
  const totalCollected = wordLibrary.length;
  const masteredCount = wordLibrary.filter((w) => w.status === 'Mastered').length;
  const dynamicLanguagesCount = Array.from(new Set(wordLibrary.map((w) => w.language))).length;

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100 selection:bg-indigo-500 selection:text-white" id="applet-viewport">
      
      {/* Upper Subtle Glow Radial Mesh */}
      <div className="absolute top-0 right-0 left-0 h-[500px] bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-indigo-950/30 via-slate-950/5 to-transparent pointer-events-none z-0" />

      {/* Main Structural Layout Frame */}
      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 z-10 space-y-6">
        
        {/* Navigation Core Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-900 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-900/30">
              <Compass className="h-6 w-6 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-white font-sans sm:text-2xl">
                  Language Map Library
                </h1>
                <span className="rounded bg-indigo-505/20 border border-indigo-500/30 px-1.5 py-0.5 text-[9px] font-bold text-indigo-400 font-mono tracking-wider uppercase">
                  Polyglot v2.4
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Explore maps, catalog phrases, and autoplay multilingual audio vocabulary loops.
              </p>
            </div>
          </div>

          {/* Core Header Quick Stats row */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-slate-900/80 border border-slate-800/60 px-4 py-2 text-xs">
              <Layers className="h-4 w-4 text-slate-500" />
              <div>
                <span className="text-slate-500 block uppercase text-[10px] tracking-wide">Dialects</span>
                <strong className="text-slate-200">{dynamicLanguagesCount} Languages</strong>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-slate-900/80 border border-slate-800/60 px-4 py-2 text-xs">
              <CheckSquare className="h-4 w-4 text-emerald-500" />
              <div>
                <span className="text-slate-500 block uppercase text-[10px] tracking-wide">Proficiency</span>
                <strong className="text-slate-200">{masteredCount} / {totalCollected} Mastered</strong>
              </div>
            </div>

            <button
              onClick={handleResetToSeeds}
              className="rounded-xl border border-slate-805 bg-slate-900/40 p-2.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
              title="Reset vocabulary to original default seed database"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Unified Tab Selector Segment */}
        <div className="flex border-b border-slate-900">
          <nav className="flex space-x-6" aria-label="Tabs">
            <button
              id="explorer-tab-btn"
              onClick={() => setActiveTab('explorer')}
              className={`flex items-center gap-2 border-b-2 px-1 py-4 text-sm font-medium transition-all ${
                activeTab === 'explorer'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:border-slate-800 hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-4.5 w-4.5" />
              Library Explorer & Map
            </button>
            <button
              id="autoplay-tab-btn"
              onClick={() => setActiveTab('autoplay')}
              className={`flex items-center gap-2 border-b-2 px-1 py-4 text-sm font-medium transition-all ${
                activeTab === 'autoplay'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:border-slate-800 hover:text-slate-200'
              }`}
            >
              <Headphones className="h-4.5 w-4.5" />
              Background Autoplay Player
              {wordLibrary.filter((w) => w.status === 'Learning').length > 0 && (
                <span className="ml-1 rounded-full bg-indigo-950/80 border border-indigo-500/30 px-1.5 py-0.2 text-[10px] text-indigo-400">
                  {wordLibrary.length}
                </span>
              )}
            </button>
            <button
              id="stats-tab-btn"
              onClick={() => setActiveTab('stats')}
              className={`flex items-center gap-2 border-b-2 px-1 py-4 text-sm font-medium transition-all ${
                activeTab === 'stats'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:border-slate-800 hover:text-slate-200'
              }`}
            >
              <BarChart className="h-4.5 w-4.5" />
              Detailed Progress Metrics
            </button>
          </nav>
        </div>

        {/* Dynamic Tab Panels Switch */}
        <div className="space-y-6">
          {activeTab === 'explorer' && (
            <div className="grid gap-6">
              {/* Layout for Explorer: Map on top */}
              <WorldMap
                countries={COUNTRIES}
                selectedCountryId={selectedCountryId}
                onSelectCountry={setSelectedCountryId}
                wordLibrary={wordLibrary}
                onQuickAddWord={handleQuickAddWordTransition}
              />

              {/* Vocabulary database catalog ledger */}
              <LibraryManager
                wordLibrary={wordLibrary}
                countries={COUNTRIES}
                selectedCountryId={selectedCountryId}
                onSelectCountry={setSelectedCountryId}
                onAddWord={handleAddWord}
                onDeleteWord={handleDeleteWord}
                onToggleStatus={handleToggleStatus}
                quickAddCountryId={quickAddTriggerCountryId}
                onClearQuickAdd={() => setQuickAddTriggerCountryId(null)}
              />
            </div>
          )}

          {activeTab === 'autoplay' && (
            <PlaylistAutoplay
              wordLibrary={wordLibrary}
              countries={COUNTRIES}
              selectedCountryId={selectedCountryId}
            />
          )}

          {activeTab === 'stats' && (
            <StatsDashboard
              wordLibrary={wordLibrary}
              countries={COUNTRIES}
            />
          )}
        </div>

        {/* Layout Footer */}
        <footer className="mt-12 border-t border-slate-900 pt-6 text-center text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p>
            Language Map Library — A highly sensory instrument for polyglots and multilingual learners to master multiple languages simultaneously.
          </p>
          <div className="flex justify-center gap-4 text-[10.5px] font-mono tracking-wide uppercase text-slate-600">
            <span>Offline-First (Session Saved)</span>
            <span>•</span>
            <span>Native Reciprocation Engine</span>
          </div>
        </footer>

      </div>
    </div>
  );
}
