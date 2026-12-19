import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../services/api';
import { NumerologyItem } from '../types/studio';

interface NumerologyPageProps {
  selectedDate: string;
  selectedLocationId: string;
}

export const NumerologyPage: React.FC<NumerologyPageProps> = ({ selectedDate, selectedLocationId }) => {
  const [selectedMulank, setSelectedMulank] = useState(1);
  const [dobInput, setDobInput] = useState('1994-05-14');

  const { data, isLoading } = useQuery({
    queryKey: ['numerology', selectedDate, selectedLocationId],
    queryFn: () =>
      apiFetch<{ universalDayNumber: number; disclaimer: string; numbers: NumerologyItem[] }>(
        `/numerology/daily?date=${encodeURIComponent(selectedDate)}&locationId=${encodeURIComponent(selectedLocationId)}`
      ),
  });

  const reduceDigits = (n: number): number => {
    let v = Math.abs(n);
    while (v > 9) {
      v = String(v)
        .split('')
        .reduce((a, b) => a + Number(b), 0);
    }
    return v || 9;
  };

  const [y, m, d] = dobInput.split('-').map(Number);
  const calcMulank = d ? reduceDigits(d) : 1;
  const calcBhagyank = y && m && d ? reduceDigits(y + m + d) : 1;

  if (isLoading || !data) {
    return <div className="h-64 rounded-xl bg-[#101629] border border-[#C6A45B]/15 animate-pulse" />;
  }

  const active = data.numbers.find((n) => n.mulank === selectedMulank) || data.numbers[0];

  return (
    <div className="space-y-6">
      <div className="bg-[#101629] border border-[#C6A45B]/25 rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs text-[#C6A45B] font-mono tabular-nums">
            Date {selectedDate} · Universal Day Number {data.universalDayNumber}
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#F4EBDD] mt-1">
            Numerology Studio — Mulank 1–9
          </h1>
          <p className="text-xs text-[#8D877B] mt-1">{data.disclaimer}</p>
        </div>

        {/* Distinct Mulank vs Bhagyank Reference Calculator */}
        <div className="p-3.5 rounded-xl bg-[#0B1020] border border-[#C6A45B]/25 flex items-center gap-4 flex-wrap">
          <div>
            <label className="block text-[11px] text-[#8D877B] mb-1">Check Birth Date (Mulank vs Bhagyank)</label>
            <input
              type="date"
              value={dobInput}
              onChange={(e) => setDobInput(e.target.value)}
              className="px-2.5 py-1 rounded bg-[#101629] border border-[#C6A45B]/25 text-xs font-mono text-[#F4EBDD]"
            />
          </div>
          <div className="text-xs font-mono tabular-nums">
            <div className="text-[#C6A45B]">Mulank: {calcMulank}</div>
            <div className="text-[#C9BFA9]">Bhagyank: {calcBhagyank}</div>
          </div>
        </div>
      </div>

      {/* Mulank 1-9 Selector */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
        {data.numbers.map((item) => {
          const isSelected = item.mulank === active.mulank;
          return (
            <button
              key={item.mulank}
              type="button"
              onClick={() => setSelectedMulank(item.mulank)}
              className={`p-3.5 rounded-xl border text-left transition-colors ${
                isSelected
                  ? 'bg-[#182544] border-[#C6A45B] text-[#F4EBDD]'
                  : 'bg-[#101629] border-[#C6A45B]/15 text-[#C9BFA9] hover:border-[#C6A45B]/45'
              }`}
            >
              <div className="text-lg font-bold font-mono tabular-nums text-[#C6A45B]">{item.mulank}</div>
              <div className="text-xs font-medium mt-0.5">{item.rulingPlanet}</div>
              <div className="text-[11px] text-[#8D877B] font-mono tabular-nums mt-1">
                H:{item.harmonyScore} · F:{item.frictionScore}
              </div>
            </button>
          );
        })}
      </div>

      {/* Detailed Guidance Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#C6A45B]/15">
            <div>
              <h2 className="text-lg font-semibold text-[#F4EBDD]">
                Mulank {active.mulank} — {active.rulingPlanet} (<span className="font-devanagari">{active.rulingPlanetHindi}</span>)
              </h2>
              <div className="text-xs text-[#C6A45B] mt-0.5">{active.compatibilityLabel}</div>
            </div>
            <div className="text-xs font-mono tabular-nums text-[#C9BFA9]">
              Harmony {active.harmonyScore}/100 · Friction {active.frictionScore}/100
            </div>
          </div>

          <p className="text-xs text-[#8D877B]">{active.explanation}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-[#0B1020] border border-[#C6A45B]/15 space-y-2">
              <div className="font-semibold text-[#C6A45B]">English Guidance</div>
              <div><strong>Focus:</strong> {active.dailyFocusEn}</div>
              <div><strong>Career:</strong> {active.careerGuidanceEn}</div>
              <div><strong>Finance:</strong> {active.financeGuidanceEn}</div>
              <div><strong>Relationships:</strong> {active.relationshipGuidanceEn}</div>
              <div><strong>Wellness:</strong> {active.wellnessGuidanceEn}</div>
              <div><strong>Activity:</strong> {active.suggestedActivityEn}</div>
              <div className="text-amber-300"><strong>Caution:</strong> {active.cautionEn}</div>
            </div>

            <div className="p-4 rounded-lg bg-[#0B1020] border border-[#C6A45B]/15 space-y-2 font-devanagari">
              <div className="font-semibold text-[#C6A45B]">हिंदी मार्गदर्शन</div>
              <div><strong>मुख्य केंद्र:</strong> {active.dailyFocusHi}</div>
              <div><strong>करियर:</strong> {active.careerGuidanceHi}</div>
              <div><strong>आर्थिक:</strong> {active.financeGuidanceHi}</div>
              <div><strong>संबंध:</strong> {active.relationshipGuidanceHi}</div>
              <div><strong>स्वास्थ्य:</strong> {active.wellnessGuidanceHi}</div>
              <div><strong>गतिविधि:</strong> {active.suggestedActivityHi}</div>
              <div className="text-amber-300"><strong>सावधानी:</strong> {active.cautionHi}</div>
            </div>
          </div>
        </div>

        <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#F4EBDD]">Daily Lucky Indicators</h3>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-[#C6A45B]/10">
              <span className="text-[#8D877B]">Universal Day Number</span>
              <span className="font-mono tabular-nums text-[#F4EBDD] font-semibold">{active.universalDayNumber}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#C6A45B]/10">
              <span className="text-[#8D877B]">Lucky Number</span>
              <span className="font-mono tabular-nums text-[#C6A45B] font-semibold">{active.luckyNumber}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#C6A45B]/10">
              <span className="text-[#8D877B]">Color (English)</span>
              <span className="text-[#F4EBDD]">{active.luckyColorEn}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#C6A45B]/10">
              <span className="text-[#8D877B]">Color (Hindi)</span>
              <span className="font-devanagari text-[#F4EBDD]">{active.luckyColorHi}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
