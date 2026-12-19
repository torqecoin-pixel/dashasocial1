import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Archive,
  BookOpen,
  Calendar,
  Compass,
  FileText,
  Film,
  FlaskConical,
  Hash,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  Share2,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { GeoLocation } from '../types/studio';

interface StudioLayoutProps {
  children: React.ReactNode;
  selectedDate: string;
  onDateChange: (date: string) => void;
  selectedLocationId: string;
  onLocationChange: (locId: string) => void;
  locations: GeoLocation[];
}

const NAV_ITEMS = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/panchang', label: 'Panchang Studio', icon: Sun },
  { path: '/rashifal', label: 'Rashifal Studio', icon: Compass },
  { path: '/numerology', label: 'Numerology Studio', icon: Hash },
  { path: '/scripts', label: 'Script Studio', icon: FileText },
  { path: '/videos', label: 'Video Studio', icon: Film },
  { path: '/social', label: 'Social Auto-Publish', icon: Share2 },
  { path: '/voice', label: 'Voice Studio', icon: Mic },
  { path: '/creatives', label: 'Creative Studio', icon: Image },
  { path: '/data-bank', label: 'Data Bank', icon: Archive },
  { path: '/test-lab', label: 'System Test Lab', icon: FlaskConical },
  { path: '/calendar', label: 'Content Calendar', icon: Calendar },
  { path: '/phrases', label: 'Phrase Bank', icon: BookOpen },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export const StudioLayout: React.FC<StudioLayoutProps> = ({
  children,
  selectedDate,
  onDateChange,
  selectedLocationId,
  onLocationChange,
  locations,
}) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.path === location.pathname) || NAV_ITEMS[0];

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#0B1020] border-r border-[#C6A45B]/15">
      <div className="overflow-y-auto flex-1">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-[#C6A45B]/15">
          <img
            src="/src/assets/images/dashamarg_emblem_1797568319198.jpg"
            alt="Dashamarg"
            className="h-9 w-9 rounded-lg object-cover border border-[#C6A45B]/40 shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <div className="font-display text-lg font-semibold tracking-wide text-[#F4EBDD] truncate">
              Dashamarg
            </div>
            <div className="text-[11px] text-[#C6A45B] truncate">dashamarg.com</div>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#182544] text-[#F4EBDD] font-medium border border-[#C6A45B]/35'
                    : 'text-[#C9BFA9] hover:text-[#F4EBDD] hover:bg-[#101629]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#C6A45B]' : 'text-[#8D877B]'}`} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-[#C6A45B]/15 space-y-3 shrink-0">
        <div className="text-xs text-[#C9BFA9] space-y-0.5">
          <div className="font-medium text-[#F4EBDD] truncate">{user?.fullName}</div>
          <div className="text-[#8D877B] truncate">
            {user?.email} · {user?.role}
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#C9BFA9] hover:text-[#F4EBDD] bg-[#101629] hover:bg-[#182544] border border-[#C6A45B]/20 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#0B1020] text-[#F4EBDD]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full relative z-10">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Context Bar */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-3.5 bg-[#0B1020]/95 backdrop-blur border-b border-[#C6A45B]/15">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-lg bg-[#101629] border border-[#C6A45B]/25 text-[#F4EBDD]"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="text-sm text-[#8D877B] flex items-center gap-2 whitespace-nowrap">
              <span className="hidden sm:inline">Dashamarg Studio</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="text-[#F4EBDD] font-medium">{currentNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#101629] border border-[#C6A45B]/25 text-xs text-[#F4EBDD] font-mono tabular-nums focus:outline-none focus:border-[#C6A45B]"
              aria-label="Production date"
            />
            <select
              value={selectedLocationId}
              onChange={(e) => onLocationChange(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#101629] border border-[#C6A45B]/25 text-xs text-[#F4EBDD] focus:outline-none focus:border-[#C6A45B]"
              aria-label="Calculation city"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}, {loc.country}
                </option>
              ))}
            </select>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
