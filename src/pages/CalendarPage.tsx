import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { apiFetch, downloadAuthenticatedFile } from '../services/api';

interface CalendarPageProps {
  onSelectDate: (date: string) => void;
  selectedLocationId: string;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ onSelectDate, selectedLocationId }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['calendar'],
    queryFn: () =>
      apiFetch<{
        days: Array<{
          date: string;
          total_items: number;
          approved_items: number;
          published_items: number;
          draft_items: number;
        }>;
      }>('/calendar'),
  });

  const handleExportDate = async (date: string) => {
    const res = await apiFetch<{ fileName: string }>('/exports/daily', {
      method: 'POST',
      body: JSON.stringify({ date, locationId: selectedLocationId }),
    });
    await downloadAuthenticatedFile(`/exports/${encodeURIComponent(res.fileName)}/download`, res.fileName);
  };

  if (isLoading) return <div className="h-64 rounded-xl bg-[#101629] border border-[#C6A45B]/15 animate-pulse" />;

  const days = data?.days || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#F4EBDD]">Production Content Calendar</h1>
        <p className="text-xs text-[#8D877B] mt-1">
          Daily generation batches, editorial approval counts, and one-click validated ZIP archive downloads.
        </p>
      </div>

      <div className="bg-[#101629] border border-[#C6A45B]/20 rounded-xl overflow-hidden">
        {days.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#8D877B]">
            No production dates recorded yet. Generate your first daily suite from Overview Dashboard.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#C6A45B]/15 text-[#8D877B]">
                  <th className="py-3 px-4 font-medium">Production Date</th>
                  <th className="py-3 px-4 font-medium text-right">Total Scripts</th>
                  <th className="py-3 px-4 font-medium text-right">Approved</th>
                  <th className="py-3 px-4 font-medium text-right">Published</th>
                  <th className="py-3 px-4 font-medium text-right">Drafts</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C6A45B]/10">
                {days.map((d) => (
                  <tr key={d.date} className="hover:bg-[#182544]/40">
                    <td className="py-3 px-4 font-mono tabular-nums text-[#F4EBDD]">
                      <button
                        type="button"
                        onClick={() => onSelectDate(d.date)}
                        className="text-[#C6A45B] hover:underline"
                      >
                        {d.date}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{d.total_items}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-400">{d.approved_items}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#C6A45B]">{d.published_items}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#C9BFA9]">{d.draft_items}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleExportDate(d.date)}
                        className="inline-flex items-center gap-1 text-[#C6A45B] hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export ZIP</span>
                      </button>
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
