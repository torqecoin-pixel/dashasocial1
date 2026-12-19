import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { apiFetch } from '../services/api';
import { SignRashifal } from '../types/studio';

interface RashifalPageProps {
  selectedDate: string;
  selectedLocationId: string;
}

interface RashifalDailyPayload {
  date: string;
  signs: SignRashifal[];
  scripts: Array<{
    zodiac_or_number: string;
    language: 'hi' | 'en';
    id: number;
    title: string;
    script: string;
    approval_status: string;
  }>;
}

export const RashifalPage: React.FC<RashifalPageProps> = ({ selectedDate, selectedLocationId }) => {
  const queryClient = useQueryClient();
  const [activeSlug, setActiveSlug] = useState('mesh');
  const [lang, setLang] = useState<'hi' | 'en'>('hi');
  const [regenerating, setRegenerating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['rashifal', selectedDate, selectedLocationId],
    queryFn: () =>
      apiFetch<RashifalDailyPayload>(
        `/rashifal/daily?date=${encodeURIComponent(selectedDate)}&locationId=${encodeURIComponent(selectedLocationId)}`
      ),
  });

  const handleRegenerateSign = async () => {
    setRegenerating(true);
    try {
      await apiFetch('/rashifal/generate', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          locationId: selectedLocationId,
          sign: activeSlug,
          language: lang,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['rashifal', selectedDate, selectedLocationId] });
    } finally {
      setRegenerating(false);
    }
  };

  if (isLoading || !data) {
    return <div className="h-64 rounded-xl bg-[#101629] border border-[#C6A45B]/15 animate-pulse" />;
  }

  const activeSign = data.signs.find((s) => s.slug === activeSlug) || data.signs[0];
  const matchedScript = data.scripts.find((sc) => sc.zodiac_or_number === activeSign.slug && sc.language === lang);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F4EBDD]">Rashifal Studio — 12 Sidereal Signs</h1>
          <p className="text-xs text-[#8D877B] mt-1">{activeSign.generalizedDisclaimer}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#101629] border border-[#C6A45B]/20 rounded-lg">
            <button
              type="button"
              onClick={() => setLang('hi')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                lang === 'hi' ? 'bg-[#D99B32] text-[#0B1020]' : 'text-[#C9BFA9] hover:text-[#F4EBDD]'
              }`}
            >
              Hindi
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                lang === 'en' ? 'bg-[#D99B32] text-[#0B1020]' : 'text-[#C9BFA9] hover:text-[#F4EBDD]'
              }`}
            >
              English
            </button>
          </div>
          <button
            type="button"
            onClick={handleRegenerateSign}
            disabled={regenerating}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#182544] hover:bg-[#223259] border border-[#C6A45B]/35 text-xs font-medium text-[#F4EBDD] whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#C6A45B] ${regenerating ? 'animate-spin' : ''}`} />
            <span>Regenerate {activeSign.name}</span>
          </button>
        </div>
      </div>

      {/* 12 Signs Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {data.signs.map((s) => {
          const selected = s.slug === activeSign.slug;
          return (
            <button
              key={s.slug}
              type="button"
              onClick={() => setActiveSlug(s.slug)}
              className={`text-left p-3.5 rounded-xl border transition-colors ${
                selected
                  ? 'bg-[#182544] border-[#C6A45B] text-[#F4EBDD]'
                  : 'bg-[#101629] border-[#C6A45B]/15 text-[#C9BFA9] hover:border-[#C6A45B]/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm">{s.name}</span>
                <span className="font-mono tabular-nums text-xs text-[#C6A45B]">{s.scores.overall.score}</span>
              </div>
              <div className="text-xs text-[#8D877B] mt-0.5 font-devanagari">
                {s.hindiName} · {s.englishName}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Sign Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Scores & Rule Trace */}
          <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F4EBDD]">
                {activeSign.name} (<span className="font-devanagari">{activeSign.hindiName}</span>) · Ruling Graha:{' '}
                {activeSign.rulingPlanet}
              </h2>
              <span className="text-xs font-mono text-[#8D877B]">{activeSign.rulesetVersion}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(['overall', 'career', 'finance', 'love', 'health'] as const).map((cat) => (
                <div key={cat} className="p-3 rounded-lg bg-[#0B1020] border border-[#C6A45B]/15">
                  <div className="text-[11px] text-[#8D877B] capitalize">{cat}</div>
                  <div className="text-xl font-semibold text-[#C6A45B] font-mono tabular-nums mt-1">
                    {activeSign.scores[cat].score}
                    <span className="text-xs text-[#8D877B]">/100</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Whole-sign Transits Table */}
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#C6A45B]/15 text-[#8D877B]">
                    <th className="py-2.5 px-3 font-medium">Planet</th>
                    <th className="py-2.5 px-3 font-medium">House</th>
                    <th className="py-2.5 px-3 font-medium">Dignity</th>
                    <th className="py-2.5 px-3 font-medium">Aspects</th>
                    <th className="py-2.5 px-3 font-medium">Gochara</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C6A45B]/10">
                  {activeSign.transits.map((t) => (
                    <tr key={t.planet}>
                      <td className="py-2 px-3 font-medium text-[#F4EBDD]">
                        {t.planet} {t.isRetrograde ? '(R)' : ''} {t.isCombust ? '(C)' : ''}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-[#C9BFA9]">H{t.house}</td>
                      <td className="py-2 px-3 capitalize text-[#C9BFA9]">{t.dignity.replace('_', ' ')}</td>
                      <td className="py-2 px-3 font-mono tabular-nums text-[#8D877B]">
                        {t.aspectsHouses.map((h) => `H${h}`).join(', ')}
                      </td>
                      <td className={`py-2 px-3 ${t.isFavorableHouse ? 'text-emerald-400' : 'text-amber-300'}`}>
                        {t.isFavorableHouse ? 'Favorable' : 'Challenging'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Script Preview */}
          <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F4EBDD]">
                Generated {lang === 'hi' ? 'Hindi' : 'English'} Voiceover Script
              </h3>
              <span className="text-xs text-[#8D877B]">
                {matchedScript ? `Status: ${matchedScript.approval_status}` : 'Not yet persisted — click Regenerate'}
              </span>
            </div>
            <div className={`p-4 rounded-lg bg-[#0B1020] border border-[#C6A45B]/15 text-sm text-[#F4EBDD] whitespace-pre-wrap leading-relaxed ${lang === 'hi' ? 'font-devanagari' : ''}`}>
              {matchedScript
                ? matchedScript.script
                : 'Click "Regenerate ' + activeSign.name + '" above or run Generate All on Overview to store the full script.'}
            </div>
          </div>
        </div>

        {/* Lucky Attributes & Remedy + Rule Trace */}
        <div className="space-y-6">
          <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#F4EBDD]">Lucky Attributes & Vedic Remedy</h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-2 border-b border-[#C6A45B]/10">
                <span className="text-[#8D877B]">Lucky Number</span>
                <span className="font-mono tabular-nums text-[#F4EBDD] font-semibold">
                  {activeSign.luckyAttributes.luckyNumber}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#C6A45B]/10">
                <span className="text-[#8D877B]">Lucky Color</span>
                <span className="text-[#F4EBDD]">
                  {lang === 'hi' ? activeSign.luckyAttributes.luckyColorHi : activeSign.luckyAttributes.luckyColorEn}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#C6A45B]/10">
                <span className="text-[#8D877B]">Auspicious Hora</span>
                <span className="font-mono tabular-nums text-[#C6A45B]">
                  {activeSign.luckyAttributes.luckyTimeWindowLocal} ({activeSign.luckyAttributes.luckyHoraPlanet})
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#0B1020] border border-[#C6A45B]/15 space-y-1.5">
              <div className="text-[11px] text-[#C6A45B]">
                {activeSign.remedy.ruleId} · Target: {activeSign.remedy.targetPlanet}
              </div>
              <p className={`text-xs text-[#F4EBDD] leading-relaxed ${lang === 'hi' ? 'font-devanagari' : ''}`}>
                {lang === 'hi' ? activeSign.remedy.remedyHi : activeSign.remedy.remedyEn}
              </p>
              <div className="text-xs font-devanagari text-[#C9BFA9] pt-1">{activeSign.remedy.mantraHi}</div>
            </div>
          </div>

          <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#F4EBDD]">Career Score Rule Trace</h3>
            <div className="space-y-2 text-xs">
              {activeSign.scores.career.contributions.map((c) => (
                <div key={c.ruleId} className="flex items-start justify-between gap-2 py-1.5 border-b border-[#C6A45B]/10">
                  <div>
                    <div className="font-mono text-[11px] text-[#C6A45B]">{c.ruleId}</div>
                    <div className="text-[#C9BFA9]">{c.factor}</div>
                  </div>
                  <div className="font-mono tabular-nums text-[#F4EBDD] shrink-0">+{c.delta}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
