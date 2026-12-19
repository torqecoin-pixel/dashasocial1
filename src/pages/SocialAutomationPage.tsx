import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, ExternalLink, Play, RefreshCw, ShieldCheck, Trash2, Wifi } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../services/api';

type SocialPlatform = 'youtube' | 'instagram' | 'facebook' | 'twitter';

interface PlatformAccount {
  platform: SocialPlatform;
  accountLabel: string;
  isEnabled: boolean;
  configured: boolean;
  source: 'database' | 'environment' | 'none';
  maskedHint: string;
  dailyCap: number;
  minIntervalMinutes: number;
  defaultFormat: 'vertical' | 'landscape' | 'square';
  tosComplianceAck: boolean;
  lastVerifiedAt: string | null;
  lastError: string | null;
  postsLast24h: number;
  policy: {
    dailyCapMax: number;
    recommendedDailyCap: number;
    minIntervalFloorMinutes: number;
    recommendedIntervalMinutes: number;
    maxHashtags: number;
    maxCaptionLength: number;
    requiresPublicHttpsUrl: boolean;
  };
}

interface SocialQueueRow {
  id: number;
  job_id: string;
  platform: SocialPlatform;
  content_type: string;
  zodiac_or_number: string;
  title: string;
  format: string;
  scheduled_for_utc: string;
  status: 'SCHEDULED' | 'UPLOADING' | 'PUBLISHED' | 'FAILED' | 'SKIPPED_CAP' | 'CANCELLED';
  remote_post_id: string | null;
  remote_url: string | null;
  error_message: string | null;
  attempts: number;
  published_at: string | null;
}

interface PlatformFieldSpec {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
}

const PLATFORM_META: Record<
  SocialPlatform,
  {
    name: string;
    subtitle: string;
    guide: string;
    fields: PlatformFieldSpec[];
  }
> = {
  youtube: {
    name: 'YouTube & Shorts',
    subtitle: 'Official YouTube Data API v3 (OAuth 2.0)',
    guide: 'Upload Shorts (9:16) or 16:9 videos. Keep daily uploads within default YouTube API quota (max 6/day).',
    fields: [
      { key: 'clientId', label: 'OAuth Client ID', placeholder: 'xxxx.apps.googleusercontent.com' },
      { key: 'clientSecret', label: 'OAuth Client Secret', placeholder: 'GOCSPX-...', secret: true },
      { key: 'refreshToken', label: 'OAuth Refresh Token', placeholder: '1//0g...', secret: true },
    ],
  },
  instagram: {
    name: 'Instagram Business (Reels)',
    subtitle: 'Meta Instagram Graph API v21.0',
    guide:
      'Requires an Instagram Professional Account linked to a Facebook Page and a public HTTPS APP_URL so Meta servers can pull Reels.',
    fields: [
      { key: 'igUserId', label: 'Instagram Business Account ID', placeholder: '178414...' },
      { key: 'accessToken', label: 'Meta Page / Graph Access Token', placeholder: 'EAAG...', secret: true },
    ],
  },
  facebook: {
    name: 'Facebook Page',
    subtitle: 'Meta Graph Video API v21.0',
    guide: 'Direct MP4 video upload to your Facebook Page feed/Reels using a Page Access Token.',
    fields: [
      { key: 'pageId', label: 'Facebook Page ID', placeholder: '1029384756...' },
      { key: 'pageAccessToken', label: 'Page Access Token', placeholder: 'EAAG...', secret: true },
    ],
  },
  twitter: {
    name: 'X (Twitter)',
    subtitle: 'X API v1.1 Chunked Video + v2 Tweets (OAuth 1.0a)',
    guide: 'Supports MP4 video tweets automatically trimmed to 270 chars and max 3 hashtags per post to obey X anti-spam rules.',
    fields: [
      { key: 'apiKey', label: 'Consumer API Key', placeholder: 'Consumer Key', secret: true },
      { key: 'apiSecret', label: 'Consumer API Secret', placeholder: 'Consumer Secret', secret: true },
      { key: 'accessToken', label: 'Access Token', placeholder: 'Access Token', secret: true },
      { key: 'accessTokenSecret', label: 'Access Token Secret', placeholder: 'Token Secret', secret: true },
    ],
  },
};

export const SocialAutomationPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const queryClient = useQueryClient();

  const { data: accountsData, isLoading } = useQuery({
    queryKey: ['social-accounts'],
    queryFn: () => apiFetch<{ accounts: PlatformAccount[] }>('/social/accounts'),
  });

  const { data: queueData } = useQuery({
    queryKey: ['social-queue'],
    queryFn: () => apiFetch<{ queue: SocialQueueRow[] }>('/social/queue'),
    refetchInterval: 6000,
  });

  const [formState, setFormState] = useState<
    Record<
      SocialPlatform,
      {
        accountLabel: string;
        isEnabled: boolean;
        dailyCap: number;
        minIntervalMinutes: number;
        defaultFormat: 'vertical' | 'landscape' | 'square';
        tosComplianceAck: boolean;
        credentials: Record<string, string>;
      }
    >
  >({
    youtube: {
      accountLabel: 'YouTube Channel',
      isEnabled: false,
      dailyCap: 5,
      minIntervalMinutes: 60,
      defaultFormat: 'vertical',
      tosComplianceAck: true,
      credentials: {},
    },
    instagram: {
      accountLabel: 'Instagram Business',
      isEnabled: false,
      dailyCap: 6,
      minIntervalMinutes: 60,
      defaultFormat: 'vertical',
      tosComplianceAck: true,
      credentials: {},
    },
    facebook: {
      accountLabel: 'Facebook Page',
      isEnabled: false,
      dailyCap: 10,
      minIntervalMinutes: 45,
      defaultFormat: 'vertical',
      tosComplianceAck: true,
      credentials: {},
    },
    twitter: {
      accountLabel: 'X Account',
      isEnabled: false,
      dailyCap: 10,
      minIntervalMinutes: 45,
      defaultFormat: 'vertical',
      tosComplianceAck: true,
      credentials: {},
    },
  });

  const [busyPlatform, setBusyPlatform] = useState<string | null>(null);
  const [processingQueue, setProcessingQueue] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!accountsData?.accounts) return;
    setFormState((prev) => {
      const next = { ...prev };
      for (const acc of accountsData.accounts) {
        next[acc.platform] = {
          accountLabel: acc.accountLabel,
          isEnabled: acc.isEnabled,
          dailyCap: acc.dailyCap,
          minIntervalMinutes: acc.minIntervalMinutes,
          defaultFormat: acc.defaultFormat,
          tosComplianceAck: acc.tosComplianceAck,
          credentials: prev[acc.platform]?.credentials || {},
        };
      }
      return next;
    });
  }, [accountsData]);

  const handleSavePlatform = async (platform: SocialPlatform) => {
    setBusyPlatform(`save_${platform}`);
    setFeedback(null);
    const st = formState[platform];
    try {
      await apiFetch(`/social/accounts/${platform}`, {
        method: 'POST',
        body: JSON.stringify({
          accountLabel: st.accountLabel,
          isEnabled: st.isEnabled,
          dailyCap: st.dailyCap,
          minIntervalMinutes: st.minIntervalMinutes,
          defaultFormat: st.defaultFormat,
          tosComplianceAck: st.tosComplianceAck,
          credentials: st.credentials,
        }),
      });
      setFormState((prev) => ({
        ...prev,
        [platform]: { ...prev[platform], credentials: {} },
      }));
      setFeedback({ ok: true, text: `Encrypted and saved ${PLATFORM_META[platform].name} settings.` });
      queryClient.invalidateQueries({ queryKey: ['social-accounts'] });
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Failed to save credentials' });
    } finally {
      setBusyPlatform(null);
    }
  };

  const handleTestPlatform = async (platform: SocialPlatform) => {
    setBusyPlatform(`test_${platform}`);
    setFeedback(null);
    try {
      const res = await apiFetch<{ ok: boolean; details: string }>(`/social/accounts/${platform}/test`, {
        method: 'POST',
      });
      setFeedback({ ok: res.ok, text: res.details });
      queryClient.invalidateQueries({ queryKey: ['social-accounts'] });
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Connection verification failed.' });
    } finally {
      setBusyPlatform(null);
    }
  };

  const handleProcessQueueNow = async () => {
    setProcessingQueue(true);
    setFeedback(null);
    try {
      const res = await apiFetch<{ processed: number; published: number; rescheduled: number; failed: number }>(
        '/social/queue/process',
        { method: 'POST' }
      );
      setFeedback({
        ok: true,
        text: `Processed ${res.processed} due items: ${res.published} published, ${res.rescheduled} paced/rescheduled, ${res.failed} failed.`,
      });
      queryClient.invalidateQueries({ queryKey: ['social-queue'] });
      queryClient.invalidateQueries({ queryKey: ['social-accounts'] });
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Queue run failed.' });
    } finally {
      setProcessingQueue(false);
    }
  };

  const handleCancelQueueItem = async (id: number) => {
    await apiFetch(`/social/queue/${id}/cancel`, { method: 'POST' });
    queryClient.invalidateQueries({ queryKey: ['social-queue'] });
  };

  const accounts = accountsData?.accounts || [];
  const queue = queueData?.queue || [];

  return (
    <div className="space-y-6">
      <div className="bg-[#101629] border border-[#C6A45B]/25 rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#C6A45B]">
            <ShieldCheck className="h-4 w-4" />
            <span>AES-256-GCM Encrypted Server Vault · Platform Anti-Spam & Quota Guardrails</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#F4EBDD] mt-1">
            Social Channels & Time-to-Time Auto-Publishing
          </h1>
          <p className="text-xs text-[#8D877B] mt-1">
            Connect official YouTube, Instagram Business, Facebook Page, and X accounts. Posts automatically stagger across cooldown windows and enforce daily rate caps so channels remain ToS-compliant.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            disabled={processingQueue}
            onClick={handleProcessQueueNow}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D99B32] hover:bg-[#C6A45B] text-[#0B1020] text-xs font-semibold whitespace-nowrap disabled:opacity-50"
          >
            {processingQueue ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            <span>{processingQueue ? 'Publishing Due...' : 'Process Due Uploads Now'}</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg border text-xs ${
            feedback.ok
              ? 'bg-[#174D42]/40 border-[#C6A45B]/35 text-[#F4EBDD]'
              : 'bg-red-950/50 border-red-500/40 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {!isAdmin && (
        <div className="p-3.5 rounded-lg bg-[#101629] border border-[#C6A45B]/20 text-xs text-[#C9BFA9]">
          Editor view: You can schedule rendered videos and inspect upload status. Administrator privileges are required to edit encrypted API credentials or run manual queue dispatches.
        </div>
      )}

      {/* 4 Official Platform Credential & Policy Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 rounded-xl bg-[#101629] border border-[#C6A45B]/15 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {accounts.map((acc) => {
            const meta = PLATFORM_META[acc.platform];
            const st = formState[acc.platform];
            return (
              <div key={acc.platform} className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#F4EBDD]">{meta.name}</h2>
                    <div className="text-[11px] text-[#C6A45B]">{meta.subtitle}</div>
                  </div>
                  <div className="text-right text-[11px] font-mono tabular-nums">
                    <div className={acc.configured ? 'text-emerald-400' : 'text-[#8D877B]'}>
                      {acc.configured ? `Configured (${acc.source})` : 'Not Configured'}
                    </div>
                    {acc.maskedHint && <div className="text-[#8D877B]">Key {acc.maskedHint}</div>}
                    <div className="text-[#C9BFA9]">
                      24h Quota: {acc.postsLast24h}/{acc.dailyCap}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#8D877B] leading-relaxed">{meta.guide}</p>

                {acc.lastError && (
                  <div className="p-2.5 rounded-lg bg-amber-950/35 border border-amber-500/30 text-[11px] text-amber-200">
                    Last API Note: {acc.lastError}
                  </div>
                )}
                {acc.lastVerifiedAt && !acc.lastError && (
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Verified live ({acc.accountLabel}) · {acc.lastVerifiedAt}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {meta.fields.map((field) => (
                    <div key={field.key}>
                      <label className="block text-[#C9BFA9] mb-1">{field.label}</label>
                      <input
                        type={field.secret ? 'password' : 'text'}
                        disabled={!isAdmin}
                        autoComplete="off"
                        placeholder={acc.configured ? 'Saved securely (leave blank to keep)' : field.placeholder}
                        value={st.credentials[field.key] || ''}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            [acc.platform]: {
                              ...prev[acc.platform],
                              credentials: { ...prev[acc.platform].credentials, [field.key]: e.target.value },
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#0B1020] border border-[#C6A45B]/20 text-[#F4EBDD] placeholder:text-[#8D877B]/60"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs pt-1">
                  <div>
                    <label className="block text-[#8D877B] mb-1">Max Posts / 24h</label>
                    <input
                      type="number"
                      min={1}
                      max={acc.policy.dailyCapMax}
                      disabled={!isAdmin}
                      value={st.dailyCap}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          [acc.platform]: { ...prev[acc.platform], dailyCap: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1020] border border-[#C6A45B]/20 font-mono text-[#F4EBDD]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#8D877B] mb-1">Min Cooldown (m)</label>
                    <input
                      type="number"
                      min={acc.policy.minIntervalFloorMinutes}
                      max={720}
                      disabled={!isAdmin}
                      value={st.minIntervalMinutes}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          [acc.platform]: { ...prev[acc.platform], minIntervalMinutes: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1020] border border-[#C6A45B]/20 font-mono text-[#F4EBDD]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#8D877B] mb-1">Preferred Format</label>
                    <select
                      disabled={!isAdmin}
                      value={st.defaultFormat}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          [acc.platform]: {
                            ...prev[acc.platform],
                            defaultFormat: e.target.value as 'vertical' | 'landscape' | 'square',
                          },
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1020] border border-[#C6A45B]/20 text-[#F4EBDD]"
                    >
                      <option value="vertical">Vertical 9:16</option>
                      <option value="landscape">Landscape 16:9</option>
                      <option value="square">Square 1:1</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#C6A45B]/15 text-xs">
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 cursor-pointer text-[#F4EBDD]">
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={st.isEnabled}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            [acc.platform]: { ...prev[acc.platform], isEnabled: e.target.checked },
                          }))
                        }
                        className="accent-[#D99B32]"
                      />
                      <span>Enable Scheduled Auto-Posting</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-[#8D877B]">
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={st.tosComplianceAck}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            [acc.platform]: { ...prev[acc.platform], tosComplianceAck: e.target.checked },
                          }))
                        }
                        className="accent-[#D99B32]"
                      />
                      <span>Abide by platform API Terms, rate limits & anti-spam rules</span>
                    </label>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!acc.configured || busyPlatform !== null}
                        onClick={() => handleTestPlatform(acc.platform)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#182544] border border-[#C6A45B]/30 text-[#F4EBDD] disabled:opacity-45"
                      >
                        <Wifi className="h-3.5 w-3.5 text-[#C6A45B]" />
                        <span>{busyPlatform === `test_${acc.platform}` ? 'Testing...' : 'Test Live'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyPlatform !== null}
                        onClick={() => handleSavePlatform(acc.platform)}
                        className="px-3.5 py-2 rounded-lg bg-[#D99B32] hover:bg-[#C6A45B] text-[#0B1020] font-semibold disabled:opacity-50"
                      >
                        {busyPlatform === `save_${acc.platform}` ? 'Saving...' : 'Save Vault'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Time-to-Time Staggered Publish Queue */}
      <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#C6A45B]/15 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F4EBDD]">Time-to-Time Staggered Publish Queue</h2>
            <p className="text-[11px] text-[#8D877B] mt-0.5">
              Background scheduler checks due slots every 60 seconds and automatically defers uploads if a channel approaches its cooldown or 24h cap.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#C6A45B]">{queue.length} queued items</div>
        </div>

        {queue.length === 0 ? (
          <div className="p-6 text-xs text-[#8D877B]">
            No scheduled social uploads yet. Run the Daily Auto-Video Batch on Overview or click Schedule on any completed video in Video Studio.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#C6A45B]/15 text-[#8D877B]">
                  <th className="py-3 px-4 font-medium">Platform</th>
                  <th className="py-3 px-4 font-medium">Video Title</th>
                  <th className="py-3 px-4 font-medium">Scheduled Window</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C6A45B]/10">
                {queue.map((item) => (
                  <tr key={item.id} className="hover:bg-[#182544]/40">
                    <td className="py-2.5 px-4 font-medium uppercase text-[#C6A45B]">{item.platform}</td>
                    <td className="py-2.5 px-4 text-[#F4EBDD]">
                      <div>{item.title}</div>
                      <div className="text-[11px] text-[#8D877B] font-mono">
                        {item.job_id} · {item.format}
                      </div>
                      {item.error_message && <div className="text-[11px] text-amber-300 mt-0.5">{item.error_message}</div>}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#C9BFA9]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#8D877B]" />
                        {new Date(item.scheduled_for_utc).toLocaleString()}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={
                          item.status === 'PUBLISHED'
                            ? 'text-emerald-400 font-medium'
                            : item.status === 'FAILED'
                              ? 'text-red-400'
                              : 'text-[#C6A45B]'
                        }
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        {item.remote_url && (
                          <a
                            href={item.remote_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>View Live</span>
                          </a>
                        )}
                        {item.status === 'SCHEDULED' && (
                          <button
                            type="button"
                            onClick={() => handleCancelQueueItem(item.id)}
                            className="inline-flex items-center gap-1 text-red-300 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
