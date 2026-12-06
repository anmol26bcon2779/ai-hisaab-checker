import React from 'react';

interface LogoProps {
  compact?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-600 text-white"
        aria-hidden="true"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
          <path d="m9 9.5 2 2 4-4" />
        </svg>
      </div>
      <div className="leading-tight">
        <span className="block text-base font-semibold tracking-tight text-zinc-900">
          AI Hisaab Checker
        </span>
        {!compact && (
          <span className="block text-xs font-normal text-zinc-500">
            Daily Shop Account Verification
          </span>
        )}
      </div>
    </div>
  );
};
