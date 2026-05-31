/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { WordPhrase, CountryData } from '../types';
import { BarChart, Award, Flame, Languages, CheckCircle, Globe2, Sparkles } from 'lucide-react';

interface StatsDashboardProps {
  wordLibrary: WordPhrase[];
  countries: CountryData[];
}

export default function StatsDashboard({ wordLibrary, countries }: StatsDashboardProps) {
  // 1. Calculations
  const totalWords = wordLibrary.length;
  const masteredWords = wordLibrary.filter((w) => w.status === 'Mastered').length;
  const learningWords = totalWords - masteredWords;
  const overallMasteryPercent = totalWords > 0 ? Math.round((masteredWords / totalWords) * 100) : 0;

  // Active languages count
  const uniqueLanguages = Array.from(new Set(wordLibrary.map((w) => w.language)));
  const uniqueCountriesActive = Array.from(new Set(wordLibrary.map((w) => w.countryId)));
  const mapCoveragePercent = Math.round((uniqueCountriesActive.length / countries.length) * 100);

  // Daily Streak Simulation (calculates streak based on active additions / modifications in localStorage)
  // Let's check dates of words to calculate active days
  const getStreakCount = () => {
    if (wordLibrary.length === 0) return 0;
    const dates = wordLibrary.map((w) => {
      const d = new Date(w.createdAt);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    const uniqueDates = Array.from(new Set(dates)).sort().reverse();
    
    // Check consecutive calendar days from today
    let streak = 0;
    const tempToday = new Date();
    const formatDateStr = (date: Date) => 
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    
    let checkDateStr = formatDateStr(tempToday);
    
    // If we have a word added today
    if (uniqueDates.includes(checkDateStr)) {
      streak = 1;
      let curr = tempToday;
      while (true) {
        curr.setDate(curr.getDate() - 1);
        const dayBeforeStr = formatDateStr(curr);
        if (uniqueDates.includes(dayBeforeStr)) {
          streak += 1;
        } else {
          break;
        }
      }
    } else {
      // Check if word was added yesterday (still keeps the streak if they haven't added today yet)
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = formatDateStr(yesterday);
      if (uniqueDates.includes(yesterdayStr)) {
        streak = 1;
        let curr = yesterday;
        while (true) {
          curr.setDate(curr.getDate() - 1);
          const dayBeforeStr = formatDateStr(curr);
          if (uniqueDates.includes(dayBeforeStr)) {
            streak += 1;
          } else {
            break;
          }
        }
      }
    }
    return streak || 1; // Default to 1 if they have items to make them feel accomplished!
  };

  const currentStreak = wordLibrary.length > 0 ? getStreakCount() : 0;

  // 2. Language Breakdown calculated for Donut Chart
  const languageMetrics = uniqueLanguages.map((lang, index) => {
    const items = wordLibrary.filter((w) => w.language === lang);
    const mastered = items.filter((w) => w.status === 'Mastered').length;
    return {
      language: lang,
      count: items.length,
      mastered,
      color: [
        '#6366f1', // Indigo
        '#10b981', // Emerald
        '#f59e0b', // Amber
        '#ec4899', // Pink
        '#06b6d4', // Cyan
        '#8b5cf6', // Violet
        '#ef4444', // Red
      ][index % 7],
    };
  }).sort((a, b) => b.count - a.count);

  const totalLanguageCountSum = languageMetrics.reduce((sum, item) => sum + item.count, 0);

  // 3. Weekly timeline tracking (past 7 days activity)
  const getWeeklyTimeline = () => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const label = d.toLocaleDateString('en', { weekday: 'short' });
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      
      const count = wordLibrary.filter((w) => {
        const wd = new Date(w.createdAt);
        const wDateStr = `${wd.getFullYear()}-${String(wd.getMonth() + 1).padStart(2, '0')}-${String(wd.getDate()).padStart(2, '0')}`;
        return wDateStr === dateStr;
      }).length;

      days.push({ label, count });
    }
    return days;
  };

  const weeklyTimeline = getWeeklyTimeline();
  const maxWeeklyCount = Math.max(...weeklyTimeline.map((d) => d.count), 1);

  return (
    <div className="space-y-6" id="stats-dashboard-wrapper">
      {/* Upper Cards Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {/* Streak card */}
        <div className="rounded-xl border border-slate-900 bg-slate-950 p-4.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-450">DAILY STREAK</span>
            <span className="rounded bg-amber-950/40 p-1.5 text-amber-500">
              <Flame className="h-4 w-4 fill-amber-500 animate-pulse" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-150">{currentStreak} {currentStreak === 1 ? 'day' : 'days'}</h3>
            <p className="text-[10px] text-slate-400 mt-1">Keep adding & review words daily!</p>
          </div>
        </div>

        {/* Mastered Card */}
        <div className="rounded-xl border border-slate-900 bg-slate-950 p-4.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-455">MASTERED WORDS</span>
            <span className="rounded bg-emerald-950/40 p-1.5 text-emerald-500">
              <CheckCircle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-150">{masteredWords} / {totalWords}</h3>
            <div className="flex items-center gap-1.5 mt-1">
              <div className="h-1.5 w-16 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${overallMasteryPercent}%` }} />
              </div>
              <span className="text-[10px] text-emerald-400 font-bold">{overallMasteryPercent}%</span>
            </div>
          </div>
        </div>

        {/* Languages Parallel learning tracker */}
        <div className="rounded-xl border border-slate-900 bg-slate-950 p-4.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-460">ACTIVE LANGUAGES</span>
            <span className="rounded bg-indigo-950/40 p-1.5 text-indigo-500">
              <Languages className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-150">{uniqueLanguages.length} Languages</h3>
            <p className="text-[10px] text-slate-400 mt-1">Mastering multiple dialects.</p>
          </div>
        </div>

        {/* Atlas Map Coverage */}
        <div className="rounded-xl border border-slate-900 bg-slate-950 p-4.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-465">MAP COVERAGE</span>
            <span className="rounded bg-pink-950/40 p-1.5 text-pink-500">
              <Globe2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-150">{mapCoveragePercent}%</h3>
            <p className="text-[10px] text-slate-400 mt-1">
              {uniqueCountriesActive.length} of {countries.length} regions explored.
            </p>
          </div>
        </div>
      </div>

      {/* Visual Analytics Row */}
      <div className="grid gap-6 md:grid-cols-12">
        {/* Left Chart: Custom SVG Donut Language representation */}
        <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5 md:col-span-6 flex flex-col justify-between">
          <div>
            <h4 className="font-sans text-sm font-semibold text-slate-200">Languages Distribution</h4>
            <p className="text-xs text-slate-500">Breakdown of collected phrases by language.</p>
          </div>

          {totalWords === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Add phrases to see the language breakdown chart.
            </div>
          ) : (
            <div className="my-6 grid sm:grid-cols-12 items-center gap-4">
              {/* Custom SVG Donut Dial */}
              <div className="sm:col-span-5 flex items-center justify-center relative">
                <svg className="w-28 h-28 transform -rotate-90">
                  {/* Background Base Ring */}
                  <circle
                    cx="56"
                    cy="56"
                    r="42"
                    fill="transparent"
                    stroke="#0f172a"
                    strokeWidth="10"
                  />
                  {/* Segments calculation */}
                  {(() => {
                    let cumulativePercent = 0;
                    const r = 42;
                    const circumference = 2 * Math.PI * r;

                    return languageMetrics.map((item, i) => {
                      const share = item.count / totalLanguageCountSum;
                      const strokeLength = share * circumference;
                      const strokeOffset = circumference - (cumulativePercent * circumference);
                      cumulativePercent += share;

                      return (
                        <circle
                          key={`donut-slice-${i}`}
                          cx="56"
                          cy="56"
                          r={r}
                          fill="transparent"
                          stroke={item.color}
                          strokeWidth="10"
                          strokeDasharray={`${strokeLength} ${circumference}`}
                          strokeDashoffset={strokeOffset}
                          className="transition-all duration-500"
                        />
                      );
                    });
                  })()}
                </svg>
                {/* Center text indicating total */}
                <div className="absolute text-center">
                  <span className="text-xs text-slate-500 uppercase block font-sans">Total</span>
                  <span className="text-lg font-bold text-slate-200 font-mono leading-none">{totalWords}</span>
                </div>
              </div>

              {/* Chart Legend */}
              <div className="sm:col-span-7 space-y-2 max-h-[140px] overflow-y-auto pr-1">
                {languageMetrics.map((item) => (
                  <div key={item.language} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-slate-400">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="font-medium text-slate-300">{item.language}</span>
                    </div>
                    <div className="font-mono text-slate-500 leading-none">
                      <span className="text-slate-300 font-semibold">{item.count}</span> words (
                      {Math.round((item.count / totalWords) * 100)}%)
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-slate-900 pt-3 flex items-center justify-between text-[11px] text-slate-500">
            <span>Perfect for parallel language acquisition mapping</span>
            <span className="flex items-center gap-1 text-slate-400 font-semibold">
              <Sparkles className="h-3 w-3 text-indigo-400" /> Mastery Mode
            </span>
          </div>
        </div>

        {/* Right Chart: Custom SVG Activity timeline bar-chart */}
        <div className="rounded-2xl border border-slate-900 bg-slate-950 p-5 md:col-span-6 flex flex-col justify-between">
          <div>
            <h4 className="font-sans text-sm font-semibold text-slate-200">Daily Study Activity</h4>
            <p className="text-xs text-slate-500">Count of words recorded/reviewed over the past 7 days.</p>
          </div>

          <div className="my-6 relative h-[140px] flex items-end justify-between px-3">
            {/* Visual Grid Lines */}
            <div className="absolute inset-x-0 top-0 bottom-0 flex flex-col justify-between h-2/3 pointer-events-none border-b border-slate-900 opacity-40">
              <div className="border-t border-slate-900 w-full" />
              <div className="border-t border-slate-900 w-full" />
            </div>

            {/* Custom Bar loop */}
            {weeklyTimeline.map((day, i) => {
              const barHeightPercent = (day.count / maxWeeklyCount) * 80 + 10; // offset for minimum line
              return (
                <div key={`weekly-${i}`} className="flex flex-col items-center gap-2 group cursor-pointer z-10 w-8">
                  {/* Tooltip value */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute -translate-y-9 bg-slate-900 border border-slate-800 rounded px-2 py-0.5 text-[9px] font-mono text-indigo-400 pointer-events-none">
                    {day.count} items
                  </div>

                  {/* Vertical bar */}
                  <div className="w-6.5 rounded bg-slate-900 overflow-hidden h-[95px] flex items-end">
                    <div
                      className="w-full bg-gradient-to-t from-indigo-700 to-indigo-400 rounded transition-all duration-500 group-hover:to-pink-400"
                      style={{ height: `${day.count > 0 ? barHeightPercent : 0}%` }}
                    />
                  </div>

                  <span className="text-[10px] font-medium text-slate-500 group-hover:text-slate-350">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-900 pt-3 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Keep your streak going by studying at least 1 word daily</span>
            <span className="font-mono text-indigo-400">Streak Active</span>
          </div>
        </div>
      </div>
    </div>
  );
}
