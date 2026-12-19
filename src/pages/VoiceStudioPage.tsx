import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Mic, Music, Upload } from 'lucide-react';
import { apiFetch, buildMediaUrl } from '../services/api';

interface VoiceProvider {
  id: string;
  role: 'spoken_voiceover' | 'background_music';
  name: string;
  available: boolean;
  offline: boolean;
  modelCount?: number;
  notes: string;
}

interface VoiceHealthReport {
  automatedTtsReady: boolean;
  manualUploadReady: boolean;
  bgmGeneratorReady: boolean;
  modelsDirectory: string;
  detectedModels: string[];
  providers: VoiceProvider[];
}

export const VoiceStudioPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [sampleText, setSampleText] = useState('दशमार्ग वैदिक पंचांग और दैनिक राशिफल स्टूडियो में आपका स्वागत है।');
  const [language, setLanguage] = useState<'hi' | 'en'>('hi');
  const [provider, setProvider] = useState('edge_neural_swara');
  const [speed, setSpeed] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [bgmDuration, setBgmDuration] = useState(15);
  const [generating, setGenerating] = useState(false);
  const [generatingBgm, setGeneratingBgm] = useState(false);
  const [latestAudioId, setLatestAudioId] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: healthData } = useQuery({
    queryKey: ['voice-health'],
    queryFn: () => apiFetch<VoiceHealthReport>('/voice/health'),
  });

  const { data: profilesData } = useQuery({
    queryKey: ['voice-profiles'],
    queryFn: () =>
      apiFetch<{
        profiles: Array<{ id: string; name: string; language: string; provider: string; description: string }>;
        settings: { pronunciationDictionary: Record<string, string> };
        audioAssets: Array<{ id: number; asset_type: string; title: string; metadata: string; created_at: string }>;
      }>('/voice/profiles'),
  });

  const handleGenerateVoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ id: number; providerUsed: string; voiceoverProduced: boolean; durationSec: number }>(
        '/voice/generate',
        {
          method: 'POST',
          body: JSON.stringify({ text: sampleText, language, provider, speed, volume }),
        }
      );
      setLatestAudioId(res.id);
      setStatusMsg(
        `Generated ${res.durationSec}s natural spoken voiceover via ${res.providerUsed}.`
      );
      queryClient.invalidateQueries({ queryKey: ['voice-profiles'] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Spoken voiceover provider unavailable.');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateBgm = async () => {
    setGeneratingBgm(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ durationSec: number }>('/voice/bgm', {
        method: 'POST',
        body: JSON.stringify({ durationSec: bgmDuration, volume: 0.35 }),
      });
      setStatusMsg(`Generated ${res.durationSec}s separate Vedic harmonic BGM track (not a spoken voiceover).`);
      queryClient.invalidateQueries({ queryKey: ['voice-profiles'] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'BGM generation failed.');
    } finally {
      setGeneratingBgm(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append('audio', file);
      fd.append('title', file.name);
      const res = await apiFetch<{ validation: { durationSec: number; sampleRate: number } }>('/voice/upload', {
        method: 'POST',
        body: fd,
      });
      setStatusMsg(
        `Validated & normalized manual voiceover (${res.validation.durationSec}s, ${res.validation.sampleRate}Hz): ${file.name}`
      );
      queryClient.invalidateQueries({ queryKey: ['voice-profiles'] });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Audio upload validation failed.');
    }
  };

  const providers = healthData?.providers || [];
  const ttsProviders = providers.filter((p) => p.role === 'spoken_voiceover' && p.id !== 'manual_upload');
  const audioAssets = profilesData?.audioAssets || [];
  const dict = profilesData?.settings?.pronunciationDictionary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F4EBDD]">Voiceover & Audio Track Studio</h1>
          <p className="text-xs text-[#8D877B] mt-1">
            Spoken Hindi/English TTS is strictly separated from harmonic background music beds. Uploaded WAV/MP3 files are validated via ffprobe and loudness-normalized (-16 LUFS).
          </p>
        </div>
        {healthData && (
          <div className="text-xs px-3 py-1.5 rounded-lg bg-[#101629] border border-[#C6A45B]/25 text-[#C9BFA9]">
            Automated TTS: <span className={healthData.automatedTtsReady ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>{healthData.automatedTtsReady ? 'Ready' : 'Not Installed'}</span> · Manual Upload: <span className="text-emerald-400 font-semibold">Ready</span>
          </div>
        )}
      </div>

      {/* Detected Voice Providers */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {providers.map((p) => (
          <div key={p.id} className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-4 space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[#8D877B]">
              {p.role === 'spoken_voiceover' ? 'Spoken Voice' : 'Background Music'}
            </div>
            <div className="text-xs font-semibold text-[#F4EBDD]">{p.name}</div>
            <div className={`text-[11px] font-medium ${p.available ? 'text-emerald-400' : 'text-amber-300'}`}>
              {p.available ? 'Available' : 'Not Installed'} · {p.offline ? 'Offline' : 'Online'}
            </div>
            <div className="text-[11px] text-[#8D877B] leading-snug">{p.notes}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-5">
          <form onSubmit={handleGenerateVoice} className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F4EBDD]">Spoken Voiceover Track (TTS / Upload)</h2>
              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#182544] border border-[#C6A45B]/30 text-xs text-[#F4EBDD] cursor-pointer">
                <Upload className="h-3.5 w-3.5 text-[#C6A45B]" />
                <span>Upload WAV/MP3</span>
                <input type="file" accept=".wav,.mp3,.ogg,.m4a" onChange={handleUpload} className="hidden" />
              </label>
            </div>

            {statusMsg && (
              <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-xs text-emerald-200 space-y-2">
                <div>{statusMsg}</div>
                {latestAudioId && (
                  <audio controls className="w-full h-8" src={buildMediaUrl(`/media/${latestAudioId}/stream`)} />
                )}
              </div>
            )}
            {errorMsg && <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-500/35 text-xs text-amber-200">{errorMsg}</div>}

            <textarea
              rows={4}
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              className="w-full p-3 rounded-lg bg-[#0B1020] border border-[#C6A45B]/20 text-sm font-devanagari text-[#F4EBDD]"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[#8D877B] mb-1">TTS Provider</label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#0B1020] border border-[#C6A45B]/20 text-[#F4EBDD]"
                >
                  {ttsProviders.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.available ? '' : '(Unavailable)'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#8D877B] mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'hi' | 'en')}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#0B1020] border border-[#C6A45B]/20 text-[#F4EBDD]"
                >
                  <option value="hi">Hindi</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label className="block text-[#8D877B] mb-1">Speed ({speed.toFixed(2)}×)</label>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.05}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full accent-[#D99B32] mt-2"
                />
              </div>
              <div>
                <label className="block text-[#8D877B] mb-1">Gain ({Math.round(volume * 100)}%)</label>
                <input
                  type="range"
                  min={0.2}
                  max={1.2}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full accent-[#D99B32] mt-2"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D99B32] hover:bg-[#C6A45B] text-[#0B1020] font-semibold text-xs"
            >
              <Mic className="h-4 w-4" />
              <span>{generating ? 'Synthesizing Voiceover...' : 'Generate Spoken Voiceover'}</span>
            </button>
          </form>

          {/* Separate Background Music Bed Card */}
          <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F4EBDD]">Background Music Bed (Separate Audio Track)</h2>
            <p className="text-xs text-[#8D877B]">
              Generates a pure 432Hz/136.1Hz harmonic tanpura bed explicitly labeled as background music (`voiceoverProduced: false`).
            </p>
            <div className="flex items-center gap-3 text-xs">
              <label className="text-[#C9BFA9]">Duration (sec)</label>
              <input
                type="number"
                min={4}
                max={180}
                value={bgmDuration}
                onChange={(e) => setBgmDuration(Number(e.target.value))}
                className="w-24 px-2.5 py-1.5 rounded-lg bg-[#0B1020] border border-[#C6A45B]/20 font-mono text-[#F4EBDD]"
              />
              <button
                type="button"
                disabled={generatingBgm}
                onClick={handleGenerateBgm}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#182544] border border-[#C6A45B]/35 text-[#F4EBDD] font-medium"
              >
                <Music className="h-3.5 w-3.5 text-[#C6A45B]" />
                <span>{generatingBgm ? 'Generating BGM...' : 'Generate Harmonic BGM'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Studio Audio Library + Pronunciation Dictionary */}
        <div className="space-y-6">
          <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F4EBDD]">Audio Track Library (Spoken vs BGM)</h2>
            {audioAssets.length === 0 ? (
              <div className="text-xs text-[#8D877B]">No generated or uploaded audio tracks yet.</div>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {audioAssets.map((a) => {
                  let meta: Record<string, unknown> = {};
                  try {
                    meta = JSON.parse(a.metadata || '{}');
                  } catch {
                    meta = {};
                  }
                  const roleLabel = a.asset_type === 'bgm_audio' ? 'BGM Bed' : meta.normalized ? 'Spoken Voice (Normalized)' : 'Spoken Voice';
                  return (
                    <div key={a.id} className="p-3 rounded-lg bg-[#0B1020] border border-[#C6A45B]/15 space-y-2">
                      <div className="flex justify-between items-center text-xs gap-2">
                        <span className="font-medium text-[#F4EBDD] truncate">{a.title}</span>
                        <span className="font-mono text-[11px] text-[#C6A45B] shrink-0">{roleLabel}</span>
                      </div>
                      <audio controls className="w-full h-8" src={buildMediaUrl(`/media/${a.id}/stream`)} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-2">
            <h2 className="text-sm font-semibold text-[#F4EBDD]">Hindi Pronunciation Dictionary</h2>
            <div className="divide-y divide-[#C6A45B]/10 text-xs font-devanagari">
              {Object.entries(dict).map(([k, v]) => (
                <div key={k} className="py-2 flex justify-between">
                  <span className="text-[#F4EBDD]">{k}</span>
                  <span className="text-[#C6A45B]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
