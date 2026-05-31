/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CountryData, WordPhrase } from '../types';
import { Globe, Plus, Filter, Compass, Search } from 'lucide-react';

interface WorldMapProps {
  countries: CountryData[];
  selectedCountryId: string | null;
  onSelectCountry: (countryId: string | null) => void;
  wordLibrary: WordPhrase[];
  onQuickAddWord: (countryId: string) => void;
}

export default function WorldMap({
  countries,
  selectedCountryId,
  onSelectCountry,
  wordLibrary,
  onQuickAddWord,
}: WorldMapProps) {
  const [hoveredCountry, setHoveredCountry] = useState<CountryData | null>(null);
  const [filterContinent, setFilterContinent] = useState<string>('All');

  // Group stats for each country
  const getCountryStats = (countryId: string) => {
    const items = wordLibrary.filter((w) => w.countryId === countryId);
    const mastered = items.filter((w) => w.status === 'Mastered').length;
    return {
      total: items.length,
      mastered,
      percent: items.length > 0 ? Math.round((mastered / items.length) * 100) : 0,
    };
  };

  const getStatusColor = (countryId: string) => {
    const stats = getCountryStats(countryId);
    if (stats.total === 0) return 'border-slate-700 bg-slate-900/80 text-slate-400';
    if (stats.mastered === stats.total) return 'border-emerald-500 bg-emerald-950/40 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]';
    return 'border-amber-500 bg-amber-950/40 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]_pulse';
  };

  const filteredCountries = filterContinent === 'All'
    ? countries
    : countries.filter((c) => c.continent === filterContinent);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl" id="world-map-wrapper">
      {/* Map Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 font-sans text-xl font-semibold tracking-tight text-slate-100">
            <Compass className="h-5 w-5 text-indigo-400 animate-spin-slow" />
            Polyglot World Map
          </h2>
          <p className="text-xs text-slate-400">
            Select high-activity nodes to explore dialects, vocabulary libraries, and playback phrases.
          </p>
        </div>

        {/* Region Filter Buttons */}
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 p-1">
          {['All', 'Americas', 'Europe', 'Asia-Pacific', 'Africa-Mideast'].map((cont) => (
            <button
              key={cont}
              onClick={() => setFilterContinent(cont)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                filterContinent === cont
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {cont}
            </button>
          ))}
        </div>
      </div>

      {/* Styled Responsive Canvas Wrapper */}
      <div className="relative aspect-[16/9] w-full rounded-xl border border-slate-900/80 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 overflow-hidden select-none">
        {/* Subtle decorative grid lines representing Latitude and Longitude */}
        <div className="absolute inset-0 grid grid-cols-12 grid-rows-6 pointer-events-none opacity-[0.04]">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={`col-${i}`} className="border-r border-slate-100 h-full w-full" />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={`row-${i}`} className="border-b border-gray-100 w-full h-full" />
          ))}
        </div>

        {/* Ambient background SVG of Earth Continents shapes */}
        <svg
          className="absolute inset-0 h-full w-full pointer-events-none opacity-[0.07]"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {/* North America */}
          <path d="M 5,20 L 30,15 L 35,32 L 20,45 L 8,40 Z" fill="currentColor" className="text-slate-200" />
          {/* South America */}
          <path d="M 22,48 L 35,55 L 38,72 L 34,90 L 30,92 L 25,60 Z" fill="currentColor" className="text-slate-200" />
          {/* Europe */}
          <path d="M 40,18 L 56,15 L 58,26 L 50,38 L 44,32 L 40,24 Z" fill="currentColor" className="text-slate-200" />
          {/* Africa */}
          <path d="M 42,42 L 58,40 L 64,52 L 56,82 L 48,74 L 43,60 Z" fill="currentColor" className="text-slate-200" />
          {/* Asia / Eurasia */}
          <path d="M 56,16 L 90,14 L 92,30 L 84,54 L 70,52 L 64,30 Z" fill="currentColor" className="text-slate-200" />
          {/* Australia */}
          <path d="M 80,70 L 92,72 L 94,84 L 84,86 L 79,78 Z" fill="currentColor" className="text-slate-200" />
        </svg>

        {/* Interactive connection lines from selected / hovered country back to a core center point */}
        <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
          {countries.map((c) => {
            const stats = getCountryStats(c.id);
            if (stats.total === 0) return null;
            const isSelected = selectedCountryId === c.id;
            const isHovered = hoveredCountry?.id === c.id;
            return (
              <g key={`line-${c.id}`}>
                <line
                  x1={c.x}
                  y1={c.y}
                  x2={50} // centered nexus
                  y2={50}
                  stroke={isSelected ? '#6366f1' : '#475569'}
                  strokeWidth={isSelected || isHovered ? 0.35 : 0.1}
                  strokeDasharray="1,2"
                  className="transition-all duration-300"
                  opacity={isSelected ? 0.8 : isHovered ? 0.5 : 0.25}
                />
              </g>
            );
          })}
        </svg>

        {/* Central visual indicator nexus representing the Polyglot compass */}
        <div
          className="absolute left-[50%] top-[50%] -translate-x-[50%] -translate-y-[50%] flex items-center justify-center pointer-events-none"
          title="Polyglot Nexus"
        >
          <div className="h-6 w-6 rounded-full border border-indigo-500/20 bg-indigo-500/5 flex items-center justify-center animate-ping" />
          <div className="absolute h-3 w-3 rounded-full bg-indigo-500/10 border border-indigo-500/50 flex items-center justify-center">
            <div className="h-1 w-1 rounded-full bg-indigo-400" />
          </div>
        </div>

        {/* Hotspots for each country */}
        {filteredCountries.map((country) => {
          const stats = getCountryStats(country.id);
          const isSelected = selectedCountryId === country.id;
          const isHovered = hoveredCountry?.id === country.id;
          const statusClass = getStatusColor(country.id);

          return (
            <div
              key={country.id}
              className="absolute"
              style={{ left: `${country.x}%`, top: `${country.y}%` }}
            >
              {/* Trigger Hotspot */}
              <button
                id={`hotspot-${country.id}`}
                onMouseEnter={() => setHoveredCountry(country)}
                onMouseLeave={() => setHoveredCountry(null)}
                onClick={() => onSelectCountry(isSelected ? null : country.id)}
                className={`relative z-10 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center h-7 w-7 rounded-full border-2 transition-all duration-300 transform cursor-pointer ${statusClass} ${
                  isSelected ? 'scale-125 border-indigo-400 ring-4 ring-indigo-950/50 text-indigo-200' : 'hover:scale-115'
                }`}
              >
                <span className="text-sm leading-none mt-[1px]">{country.flag}</span>

                {/* Ring pulse effects for active languages in library */}
                {stats.total > 0 && stats.mastered < stats.total && (
                  <span className="absolute -inset-1 rounded-full border border-amber-500/30 animate-pulse pointer-events-none" />
                )}
                {stats.total > 0 && stats.mastered === stats.total && (
                  <span className="absolute -inset-1 rounded-full border border-emerald-500/30 animate-ping pointer-events-none" style={{ animationDuration: '3s' }} />
                )}
              </button>

              {/* Text label underneath/beside the bubble */}
              <div className="absolute pointer-events-none -translate-x-1/2 translate-y-3 z-0">
                <span className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-900 text-[10px] text-slate-400 font-medium whitespace-nowrap tracking-wide">
                  {country.name}
                </span>
              </div>
            </div>
          );
        })}

        {/* Overlay Floating Legend */}
        <div className="absolute bottom-3 left-4 flex flex-col gap-1 rounded-md border border-slate-900 bg-slate-950/90 px-3 py-2 text-[10px] shadow-lg">
          <span className="font-semibold text-slate-300">VOCABULARY STATUS</span>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full border border-slate-700 bg-slate-900" />
            <span className="text-slate-400">Empty</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full border border-amber-500 bg-amber-950/40" />
            <span className="text-slate-400">Learning </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full border border-emerald-500 bg-emerald-950/40" />
            <span className="text-slate-400">Fully Mastered</span>
          </div>
        </div>

        {/* Floating Zoom / Search Assist Tag */}
        <div className="absolute top-3 right-4 flex items-center gap-1.5 rounded-lg border border-slate-900 bg-slate-950/90 px-2.5 py-1.5 text-[10px] text-indigo-300 font-mono tracking-wider">
          <Globe className="h-3.5 w-3.5 animate-spin-slow text-indigo-400" />
          <span>STYLIZED GRID v1.2</span>
        </div>

        {/* Hover Hovercard (Tooltips) */}
        <AnimatePresence>
          {hoveredCountry && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              style={{
                position: 'absolute',
                left: `${hoveredCountry.x}%`,
                top: `${hoveredCountry.y}%`,
              }}
              className="absolute z-50 -translate-x-1/2 -translate-y-[135%] pointer-events-none min-w-[200px]"
            >
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 shadow-2xl">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-base">{hoveredCountry.flag}</span>
                  <span className="text-[10px] font-semibold text-slate-500 tracking-wider uppercase font-mono">
                    {hoveredCountry.continent}
                  </span>
                </div>
                <h4 className="font-sans text-sm font-semibold text-slate-100">
                  {hoveredCountry.name}
                </h4>
                <p className="text-[11px] text-slate-400">
                  Language: <strong className="text-slate-200">{hoveredCountry.language}</strong>
                </p>
                <div className="my-1.5 border-t border-slate-900" />
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] text-slate-400 leading-tight">
                    <div>Collected: <strong className="text-slate-200">{getCountryStats(hoveredCountry.id).total}</strong></div>
                    <div>Mastery: <strong className="text-emerald-400">{getCountryStats(hoveredCountry.id).percent}%</strong></div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs italic font-medium text-pink-400/90 block">
                      "{hoveredCountry.greeting}"
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Selected Action Bar */}
      {selectedCountryId && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-950 bg-indigo-950/20 p-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">
              {countries.find((c) => c.id === selectedCountryId)?.flag}
            </span>
            <div>
              <span className="text-xs font-semibold text-indigo-300">SELECTED COUNTRY</span>
              <p className="text-sm font-bold text-slate-100">
                {countries.find((c) => c.id === selectedCountryId)?.name} (
                {countries.find((c) => c.id === selectedCountryId)?.language})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSelectCountry(null)}
              className="rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-900"
            >
              Deselect Map
            </button>
            <button
              id={`quick-add-btn`}
              onClick={() => onQuickAddWord(selectedCountryId)}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-500 hover:shadow"
            >
              <Plus className="h-3.5 w-3.5" />
              Quick Add Vocabulary
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
