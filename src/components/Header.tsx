import React from 'react';
import { History, LayoutDashboard, Upload } from 'lucide-react';
import type { AppPage } from '../types/hisaab';
import { Logo } from './Logo';

interface HeaderProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  historyCount: number;
}

const NAV_ITEMS: Array<{
  id: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Hisaab', icon: Upload },
  { id: 'history', label: 'History', icon: History },
];

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigate,
  historyCount,
}) => {
  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            aria-label="Go to AI Hisaab Checker Dashboard"
          >
            <Logo />
          </button>

          <nav className="hidden items-center gap-1 sm:flex" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                currentPage === item.id ||
                (currentPage === 'report' && item.id === 'upload');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 ${
                    isActive
                      ? 'bg-navy-50 text-navy-700'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.id === 'history' && historyCount > 0 && (
                    <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-xs font-medium text-zinc-600 tabular-nums">
                      {historyCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile bottom navigation for easy one-handed shopkeeper use */}
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white sm:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              currentPage === item.id ||
              (currentPage === 'report' && item.id === 'upload');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition-colors ${
                  isActive ? 'text-navy-700' : 'text-zinc-500 hover:text-zinc-900'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
