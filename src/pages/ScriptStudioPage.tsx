import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, History, RefreshCw, Save } from 'lucide-react';
import { apiFetch } from '../services/api';
import { DailyContentRow } from '../types/studio';

interface ScriptStudioPageProps {
  selectedDate: string;
  selectedLocationId: string;
}

export const ScriptStudioPage: React.FC<ScriptStudioPageProps> = ({ selectedDate, selectedLocationId }) => {
  const queryClient = useQueryClient();
  const [contentType, setContentType] = useState<'all' | 'panchang' | 'rashifal' | 'numerology' | 'article'>('all');
  const [language, setLanguage] = useState<'hi' | 'en'>('hi');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draftScript, setDraftScript] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'script' | 'captions' | 'history'>('script');

  const { data, isLoading } = useQuery({
    queryKey: ['content', selectedDate, selectedLocationId, contentType, language],
    queryFn: () => {
      const qs = new URLSearchParams({
        date: selectedDate,
        locationId: selectedLocationId,
        language,
      });
      if (contentType !== 'all') qs.set('contentType', contentType);
      return apiFetch<{ items: DailyContentRow[] }>(`/content?${qs.toString()}`);
    },
  });

  const items = data?.items || [];
  const activeItem = items.find((i) => i.id === selectedId) || items[0] || null;

  useEffect(() => {
    if (activeItem) {
      setSelectedId(activeItem.id);
      setDraftScript(activeItem.script);
    }
  }, [activeItem?.id, activeItem?.script]);

  const { data: historyData } = useQuery({
    queryKey: ['content-history', activeItem?.id],
    enabled: Boolean(activeItem && activeTab === 'history'),
    queryFn: () =>
      apiFetch<{ versions: Array<{ id: number; version: number; script: string; editor_email: string | null; created_at: string }> }>(
        `/content/${activeItem!.id}/history`
      ),
  });

  const handleSave = async () => {
    if (!activeItem) return;
    setStatusMsg(null);
    await apiFetch(`/content/${activeItem.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ script: draftScript }),
    });
    setStatusMsg('Saved new script version.');
    queryClient.invalidateQueries({ queryKey: ['content'] });
  };

  const handleApprove = async (status: 'approved' | 'published') => {
    if (!activeItem) return;
    await apiFetch(`/content/${activeItem.id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    setStatusMsg(`Marked as ${status}.`);
    queryClient.invalidateQueries({ queryKey: ['content'] });
  };

  const handleRegenerate = async () => {
    if (!activeItem) return;
    await apiFetch(`/content/${activeItem.id}/regenerate`, { method: 'POST' });
    setStatusMsg('Regenerated script from rules & uniqueness engine.');
    queryClient.invalidateQueries({ queryKey: ['content'] });
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(draftScript);
    setStatusMsg('Copied script to clipboard.');
  };

  const captions = activeItem ? (JSON.parse(activeItem.captions_json || '{}') as Record<string, { platform: string; caption: string; hashtags: string[]; characterCount: number; maxLength: number }>) : {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F4EBDD]">Script & Caption Studio</h1>
          <p className="text-xs text-[#8D877B]">Edit scripts, audit versions, inspect platform captions, and approve for production.</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-[#101629] border border-[#C6A45B]/20 rounded-lg">
            {(['all', 'panchang', 'rashifal', 'numerology', 'article'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setContentType(t)}
                className={`px-2.5 py-1 text-xs rounded-md capitalize transition-colors ${
                  contentType === t ? 'bg-[#182544] text-[#F4EBDD]' : 'text-[#8D877B] hover:text-[#F4EBDD]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#101629] border border-[#C6A45B]/20 rounded-lg">
            {(['hi', 'en'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLanguage(l)}
                className={`px-3 py-1 text-xs rounded-md uppercase transition-colors ${
                  language === l ? 'bg-[#D99B32] text-[#0B1020] font-semibold' : 'text-[#C9BFA9]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="h-72 rounded-xl bg-[#101629] border border-[#C6A45B]/15 animate-pulse" />
      ) : items.length === 0 ? (
        <div className="p-8 rounded-xl bg-[#101629] border border-[#C6A45B]/20 text-center space-y-2">
          <div className="text-sm text-[#F4EBDD]">No generated scripts found for {selectedDate} ({language.toUpperCase()}).</div>
          <div className="text-xs text-[#8D877B]">Go to Overview Dashboard and click "Generate All Daily Content" first.</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Content List */}
          <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl overflow-hidden max-h-[680px] overflow-y-auto divide-y divide-[#C6A45B]/10">
            {items.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => setSelectedId(it.id)}
                className={`w-full text-left p-3.5 transition-colors ${
                  activeItem?.id === it.id ? 'bg-[#182544]' : 'hover:bg-[#182544]/40'
                }`}
              >
                <div className="text-xs font-semibold text-[#F4EBDD] truncate">{it.title}</div>
                <div className="text-[11px] text-[#8D877B] mt-1">
                  {it.content_type} · {it.zodiac_or_number} · v{it.version} · {it.approval_status}
                </div>
              </button>
            ))}
          </div>

          {/* Right Editor & Captions */}
          {activeItem && (
            <div className="lg:col-span-3 bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#C6A45B]/15">
                <div>
                  <h2 className="text-base font-semibold text-[#F4EBDD]">{activeItem.title}</h2>
                  <div className="text-[11px] font-mono text-[#8D877B] mt-0.5">
                    Hash {activeItem.content_hash.slice(0, 16)}… · Ruleset {activeItem.ruleset_version} · Status:{' '}
                    <span className="text-[#C6A45B]">{activeItem.approval_status}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1020] border border-[#C6A45B]/25 text-xs text-[#C9BFA9] hover:text-[#F4EBDD]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1020] border border-[#C6A45B]/25 text-xs text-[#C9BFA9] hover:text-[#F4EBDD]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Regenerate</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#182544] border border-[#C6A45B]/40 text-xs text-[#F4EBDD]"
                  >
                    <Save className="h-3.5 w-3.5 text-[#C6A45B]" />
                    <span>Save Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove('approved')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D99B32] text-[#0B1020] font-semibold text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Approve</span>
                  </button>
                </div>
              </div>

              {statusMsg && <div className="text-xs text-emerald-300">{statusMsg}</div>}

              {/* Sub-tabs */}
              <div className="flex items-center gap-1 p-1 bg-[#0B1020] border border-[#C6A45B]/15 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setActiveTab('script')}
                  className={`px-3 py-1.5 text-xs rounded-md ${activeTab === 'script' ? 'bg-[#182544] text-[#F4EBDD]' : 'text-[#8D877B]'}`}
                >
                  Script Editor
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('captions')}
                  className={`px-3 py-1.5 text-xs rounded-md ${activeTab === 'captions' ? 'bg-[#182544] text-[#F4EBDD]' : 'text-[#8D877B]'}`}
                >
                  Platform Captions ({Object.keys(captions).length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className={`px-3 py-1.5 text-xs rounded-md flex items-center gap-1 ${activeTab === 'history' ? 'bg-[#182544] text-[#F4EBDD]' : 'text-[#8D877B]'}`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>Versions (v{activeItem.version})</span>
                </button>
              </div>

              {activeTab === 'script' && (
                <textarea
                  value={draftScript}
                  onChange={(e) => setDraftScript(e.target.value)}
                  rows={16}
                  className={`w-full p-4 rounded-lg bg-[#0B1020] border border-[#C6A45B]/20 text-sm text-[#F4EBDD] leading-relaxed focus:outline-none focus:border-[#C6A45B] ${
                    activeItem.language === 'hi' ? 'font-devanagari' : ''
                  }`}
                />
              )}

              {activeTab === 'captions' && (
                <div className="space-y-3">
                  {Object.keys(captions).length === 0 ? (
                    <div className="text-xs text-[#8D877B]">No platform captions attached to this content type.</div>
                  ) : (
                    Object.entries(captions).map(([plat, cap]) => (
                      <div key={plat} className="p-4 rounded-lg bg-[#0B1020] border border-[#C6A45B]/15 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold uppercase text-[#C6A45B]">{plat}</span>
                          <span className="font-mono tabular-nums text-[#8D877B]">
                            {cap.characterCount} / {cap.maxLength} chars
                          </span>
                        </div>
                        <div className={`text-xs text-[#F4EBDD] whitespace-pre-wrap ${activeItem.language === 'hi' ? 'font-devanagari' : ''}`}>
                          {cap.caption}
                        </div>
                        <div className="text-[11px] text-[#C9BFA9]">{(cap.hashtags || []).join(' ')}</div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'history' && (
                <div className="space-y-3">
                  {(historyData?.versions || []).map((v) => (
                    <div key={v.id} className="p-4 rounded-lg bg-[#0B1020] border border-[#C6A45B]/15 space-y-1.5">
                      <div className="flex justify-between text-xs text-[#C6A45B]">
                        <span>Version {v.version}</span>
                        <span className="font-mono text-[#8D877B]">
                          {v.editor_email || 'system'} · {v.created_at}
                        </span>
                      </div>
                      <pre className="text-xs text-[#C9BFA9] whitespace-pre-wrap font-sans">{v.script}</pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
