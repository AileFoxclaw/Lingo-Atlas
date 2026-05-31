/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { WordPhrase, CountryData, AutoplaySettings } from '../types';
import { Play, Pause, SkipForward, RotateCcw, Volume2, Settings, ListMusic, Headphones, Languages } from 'lucide-react';

interface PlaylistAutoplayProps {
  wordLibrary: WordPhrase[];
  countries: CountryData[];
  selectedCountryId: string | null;
}

export default function PlaylistAutoplay({
  wordLibrary,
  countries,
  selectedCountryId,
}: PlaylistAutoplayProps) {
  const [playlist, setPlaylist] = useState<WordPhrase[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [order, setOrder] = useState<'TargetToEnglish' | 'EnglishToTarget' | 'TargetOnly'>('TargetToEnglish');
  const [delaySeconds, setDelaySeconds] = useState<number>(2);
  const [isLooping, setIsLooping] = useState<boolean>(true);
  const [volume, setVolume] = useState<number>(0.8);
  const [isSpeakingTarget, setIsSpeakingTarget] = useState<boolean>(false);
  const [isSpeakingTranslation, setIsSpeakingTranslation] = useState<boolean>(false);

  // Filter state for what to load into queue
  const [queueSource, setQueueSource] = useState<'all' | 'selected' | 'learning'>('all');

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Load available system synthesis voices
  useEffect(() => {
    const loadVoices = () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        setVoices(window.speechSynthesis.getVoices());
      }
    };
    loadVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  // Assemble playlist whenever libraries, parameters, or choices change
  useEffect(() => {
    let sourceList = [...wordLibrary];

    if (queueSource === 'selected' && selectedCountryId) {
      sourceList = sourceList.filter((item) => item.countryId === selectedCountryId);
    } else if (queueSource === 'learning') {
      sourceList = sourceList.filter((item) => item.status === 'Learning');
    }

    // Shuffle/Sort randomly or by addition to keep it fresh
    setPlaylist(sourceList);
    setCurrentIndex(0);

    // If queue source changed, stop active recitation
    if (isPlaying) {
      stopRecitation();
    }
  }, [wordLibrary, queueSource, selectedCountryId]);

  // Clean timeouts on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Effect to manage playing track
  useEffect(() => {
    if (isPlaying && playlist.length > 0) {
      reciteCurrentItem();
    } else {
      stopRecitation();
    }
  }, [currentIndex, isPlaying, playlist]);

  const stopRecitation = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeakingTarget(false);
    setIsSpeakingTranslation(false);
  };

  // Main logic to perform background audio speech cycle
  const reciteCurrentItem = () => {
    stopRecitation();
    if (playlist.length === 0 || currentIndex >= playlist.length) {
      if (isLooping && playlist.length > 0) {
        setCurrentIndex(0);
      } else {
        setIsPlaying(false);
      }
      return;
    }

    const currentItem = playlist[currentIndex];
    const country = countries.find((c) => c.id === currentItem.countryId);
    const targetLangCode = country?.langCode || 'es-ES';

    const speakTarget = () => {
      return new Promise<void>((resolve, reject) => {
        if (!isPlaying) return reject();
        setIsSpeakingTarget(true);
        setIsSpeakingTranslation(false);

        const textToSpeak = currentItem.word;
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.lang = targetLangCode;
        utterance.rate = playbackSpeed;
        utterance.volume = volume;

        // Try to match appropriate native speaker voice
        const matchingVoice = voices.find(
          (v) => v.lang.toLowerCase().includes(targetLangCode.toLowerCase())
        );
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }

        utterance.onend = () => {
          setIsSpeakingTarget(false);
          resolve();
        };

        utterance.onerror = (e) => {
          setIsSpeakingTarget(false);
          // resolve even on error to prevent freezing queue
          resolve();
        };

        activeUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      });
    };

    const speakEnglish = () => {
      return new Promise<void>((resolve, reject) => {
        if (!isPlaying) return reject();
        setIsSpeakingTarget(false);
        setIsSpeakingTranslation(true);

        const utterance = new SpeechSynthesisUtterance(currentItem.translation);
        utterance.lang = 'en-US';
        utterance.rate = playbackSpeed;
        utterance.volume = volume;

        // Find standard English voice
        const enVoice = voices.find((v) => v.lang.includes('en-'));
        if (enVoice) {
          utterance.voice = enVoice;
        }

        utterance.onend = () => {
          setIsSpeakingTranslation(false);
          resolve();
        };

        utterance.onerror = () => {
          setIsSpeakingTranslation(false);
          resolve();
        };

        activeUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      });
    };

    const performSequence = async () => {
      try {
        if (order === 'TargetToEnglish') {
          await speakTarget();
          if (!isPlaying) return;
          timeoutRef.current = setTimeout(async () => {
            await speakEnglish();
            advanceQueue();
          }, 800);
        } else if (order === 'EnglishToTarget') {
          await speakEnglish();
          if (!isPlaying) return;
          timeoutRef.current = setTimeout(async () => {
            await speakTarget();
            advanceQueue();
          }, 800);
        } else {
          // TargetOnly
          await speakTarget();
          advanceQueue();
        }
      } catch (err) {
        // Recitation cancelled or interrupted
      }
    };

    performSequence();
  };

  const advanceQueue = () => {
    timeoutRef.current = setTimeout(() => {
      if (currentIndex < playlist.length - 1) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        if (isLooping) {
          setCurrentIndex(0);
        } else {
          setIsPlaying(false);
        }
      }
    }, delaySeconds * 1000);
  };

  const handlePrev = () => {
    if (playlist.length === 0) return;
    stopRecitation();
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : playlist.length - 1));
  };

  const handleNext = () => {
    if (playlist.length === 0) return;
    stopRecitation();
    setCurrentIndex((prev) => (prev < playlist.length - 1 ? prev + 1 : 0));
  };

  const handleTogglePlay = () => {
    if (playlist.length === 0) return;
    setIsPlaying(!isPlaying);
  };

  const activeCountry = playlist[currentIndex]
    ? countries.find((c) => c.id === playlist[currentIndex].countryId)
    : null;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-xl" id="autoplay-deck-card">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-950 text-indigo-400">
            <Headphones className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-sans text-base font-semibold text-slate-100">
              Autoplay Background Player
            </h3>
            <p className="text-xs text-slate-400">
              Listen and master your dictionary on autopilot while working.
            </p>
          </div>
        </div>

        {/* Dynamic Equalizer Visualizer */}
        <div className="flex items-end gap-[3px] h-6 px-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={`bar-${i}`}
              className={`w-[4px] rounded-full bg-indigo-500 transition-all duration-300 ${
                isSpeakingTarget || isSpeakingTranslation
                  ? 'animate-bounce h-6'
                  : 'h-1.5'
              }`}
              style={{
                animationDelay: `${i * 150}ms`,
                animationDuration: isSpeakingTarget ? '0.6s' : '0.9s',
              }}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Playback Settings Panel */}
        <div className="space-y-4 rounded-xl border border-slate-900 bg-slate-950/60 p-4 lg:col-span-4">
          <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
            <Settings className="h-3.5 w-3.5 text-indigo-400" />
            PLAYBACK CONTEXT
          </span>

          {/* Queue Source */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-slate-500 tracking-wider">
              SOURCE VOCABULARY
            </label>
            <div className="grid grid-cols-3 gap-1 rounded bg-slate-900/80 p-0.5">
              <button
                onClick={() => setQueueSource('all')}
                className={`rounded py-1 text-[10px] font-medium transition ${
                  queueSource === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                All Words ({wordLibrary.length})
              </button>
              <button
                onClick={() => setQueueSource('selected')}
                className={`rounded py-1 text-[10px] font-medium transition ${
                  queueSource === 'selected' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
                disabled={!selectedCountryId}
                title={!selectedCountryId ? 'Select a country on the map first' : ''}
              >
                Filtered Map
              </button>
              <button
                onClick={() => setQueueSource('learning')}
                className={`rounded py-1 text-[10px] font-medium transition ${
                  queueSource === 'learning' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                Learning Only
              </button>
            </div>
          </div>

          {/* Speak Order */}
          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-slate-500 tracking-wider">
              PLAY SEQUENCE ORDER
            </label>
            <div className="grid grid-cols-1 gap-1">
              <select
                value={order}
                onChange={(e) => setOrder(e.target.value as any)}
                className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="TargetToEnglish">Target Native → English Translation</option>
                <option value="EnglishToTarget">English Translation → Target Native</option>
                <option value="TargetOnly">Target Native Only</option>
              </select>
            </div>
          </div>

          {/* Delay Interval & Looping */}
          <div className="grid grid-cols-2 gap-3 pb-1">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-500 tracking-wider">
                DELAY SECONDS
              </label>
              <select
                value={delaySeconds}
                onChange={(e) => setDelaySeconds(Number(e.target.value))}
                className="w-full rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value={1}>1 Second</option>
                <option value={2}>2 Seconds</option>
                <option value={3}>3 Seconds</option>
                <option value={5}>5 Seconds</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-500 tracking-wider block">
                LOOP MODEM
              </label>
              <button
                onClick={() => setIsLooping(!isLooping)}
                className={`w-full rounded border py-1.5 text-xs font-semibold tracking-wide transition ${
                  isLooping
                    ? 'border-indigo-550 bg-indigo-950/40 text-indigo-300'
                    : 'border-slate-800 text-slate-400 hover:bg-slate-900'
                }`}
              >
                {isLooping ? 'Infinite Loop ON' : 'Single Run'}
              </button>
            </div>
          </div>

          {/* Speed Pitch */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-semibold text-slate-500 tracking-wider">
                ORATION SPEECH SPEED
              </label>
              <span className="text-[10px] font-mono text-indigo-400">{playbackSpeed}x</span>
            </div>
            <div className="flex gap-1.5">
              {[0.7, 0.85, 1.0, 1.2, 1.5].map((speed) => (
                <button
                  key={speed}
                  onClick={() => setPlaybackSpeed(speed)}
                  className={`flex-1 rounded py-1 text-[10px] font-semibold transition ${
                    playbackSpeed === speed
                      ? 'bg-slate-200 text-slate-950'
                      : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  {speed === 1.0 ? 'Normal' : `${speed}x`}
                </button>
              ))}
            </div>
          </div>

          {/* Volume Control */}
          <div className="pt-2">
            <div className="flex items-center justify-between text-[10px] font-semibold text-slate-550 mb-1">
              <span className="flex items-center gap-1">
                <Volume2 className="h-3 w-3" /> VOLUME
              </span>
              <span>{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full accent-indigo-500 rounded-lg cursor-pointer bg-slate-900"
            />
          </div>
        </div>

        {/* Dynamic Display / Current Deck recitation */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-900 bg-slate-900/30 p-5 lg:col-span-8">
          {playlist.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <span className="text-3xl mb-2">📥</span>
              <p className="text-sm font-medium text-slate-300">Autoplay deck is empty.</p>
              <p className="max-w-xs text-xs text-slate-500 mt-1">
                {queueSource === 'selected'
                  ? 'Select a high-activity language node on the map with collected vocab to begin background play.'
                  : 'Add some words / phrases in your library to start background practicing.'}
              </p>
            </div>
          ) : (
            <>
              {/* Reciting word container */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                      WORD {currentIndex + 1} OF {playlist.length}
                    </span>
                    {activeCountry && (
                      <span className="text-slate-400 text-xs font-medium flex items-center gap-1">
                        <span>{activeCountry.flag}</span>
                        <span>{activeCountry.language}</span>
                      </span>
                    )}
                  </div>

                  <span className="rounded-full bg-emerald-950/40 border border-emerald-900 px-2.5 py-0.5 text-[10px] font-medium text-emerald-400">
                    {playlist[currentIndex].difficulty}
                  </span>
                </div>

                <div className="py-6 text-center space-y-3">
                  {/* Word / Sentence */}
                  <div
                    className={`text-2xl font-bold tracking-tight transition-all duration-300 ${
                      isSpeakingTarget
                        ? 'text-indigo-400 scale-102 filter drop-shadow-[0_0_12px_rgba(99,102,241,0.25)]'
                        : 'text-slate-100'
                    }`}
                  >
                    {playlist[currentIndex].word}
                  </div>

                  {/* Phonetic Pronunciation tag */}
                  {playlist[currentIndex].phonetic && (
                    <div className="text-xs text-slate-500 font-mono italic">
                      [{playlist[currentIndex].phonetic}]
                    </div>
                  )}

                  {/* Translation */}
                  <div
                    className={`text-lg font-medium transition-all duration-300 ${
                      isSpeakingTranslation
                        ? 'text-indigo-300 scale-102 filter drop-shadow-[0_0_12px_rgba(99,102,241,0.25)]'
                        : 'text-slate-400'
                    }`}
                  >
                    {playlist[currentIndex].translation}
                  </div>
                </div>

                {/* Subtitle / notes display */}
                {playlist[currentIndex].notes && (
                  <div className="rounded-lg bg-slate-950/50 border border-slate-900/60 p-3 text-xs text-slate-400 italic">
                    💡 Key context: {playlist[currentIndex].notes}
                  </div>
                )}
              </div>

              {/* Recitation Deck Audio Controls */}
              <div className="mt-6 pt-4 border-t border-slate-900">
                <div className="flex items-center justify-between gap-4">
                  {/* Skip and Play Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handlePrev}
                      className="rounded-lg p-2.5 text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                      title="Previous"
                    >
                      <RotateCcw className="h-4.5 w-4.5" />
                    </button>

                    <button
                      onClick={handleTogglePlay}
                      className={`flex h-11 w-11 items-center justify-center rounded-full text-slate-950 shadow transition-all ${
                        isPlaying
                          ? 'bg-amber-400 hover:bg-amber-300'
                          : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                      }`}
                      title={isPlaying ? 'Pause Autoplay' : 'Start Autoplay'}
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5 fill-slate-950" />
                      ) : (
                        <Play className="h-5 w-5 fill-white ml-0.5" />
                      )}
                    </button>

                    <button
                      onClick={handleNext}
                      className="rounded-lg p-2.5 text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                      title="Next Phrase"
                    >
                      <SkipForward className="h-4.5 w-4.5" />
                    </button>
                  </div>

                  {/* Quick Speech System status display */}
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">
                      RECIPROCATION STATE
                    </span>
                    <span className="text-xs font-semibold text-indigo-400">
                      {isSpeakingTarget
                        ? '🗣 Spoken Target...'
                        : isSpeakingTranslation
                        ? '💡 Speaking Translation...'
                        : isPlaying
                        ? '⏳ Delay Interval...'
                        : '⏸ Deck Paused'}
                    </span>
                  </div>
                </div>

                {/* Upcoming words quick queue queue-scroller */}
                <div className="mt-4">
                  <span className="text-[9px] font-bold text-slate-500 tracking-widest uppercase block mb-1.5 flex items-center gap-1">
                    <ListMusic className="h-3 w-3" /> UPCOMING QUEUE
                  </span>
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-800">
                    {playlist.slice(currentIndex + 1, currentIndex + 6).map((item, index) => {
                      const itemCountry = countries.find((c) => c.id === item.countryId);
                      return (
                        <div
                          key={`queue-${item.id}-${index}`}
                          className="flex-shrink-0 flex items-center gap-1.5 bg-slate-950/40 border border-slate-900 rounded-md px-2 py-1 text-[10px] text-slate-400"
                        >
                          <span>{itemCountry?.flag}</span>
                          <span className="font-semibold text-slate-300">{item.word}</span>
                          <span className="text-slate-500">→</span>
                          <span>{item.translation}</span>
                        </div>
                      );
                    })}
                    {playlist.length - currentIndex - 1 > 5 && (
                      <div className="flex-shrink-0 flex items-center bg-slate-950/40 border border-slate-900 rounded-md px-2 py-1 text-[10px] text-indigo-400 font-mono">
                        +{playlist.length - currentIndex - 6} more sequences
                      </div>
                    )}
                    {playlist.length - currentIndex - 1 <= 0 && (
                      <span className="text-[10px] text-slate-500 italic">No remaining items in sequence loop.</span>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
