import React from 'react';
import { AlertCircle, CheckCircle2, TrendingUp } from 'lucide-react';
import type { VerificationStatus } from '../types/hisaab';
import { getStatusMeta } from '../lib/accounting';

interface StatusBadgeProps {
  status: VerificationStatus;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const meta = getStatusMeta(status);

  const Icon =
    status === 'MATCHED'
      ? CheckCircle2
      : status === 'SHORT'
        ? AlertCircle
        : TrendingUp;

  const sizeClass =
    size === 'md' ? 'px-3 py-1.5 text-sm gap-1.5' : 'px-2.5 py-1 text-xs gap-1';

  return (
    <span
      className={`inline-flex items-center rounded-md border font-medium ${sizeClass} ${meta.badgeClass}`}
    >
      <Icon className={size === 'md' ? 'h-4 w-4 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
      <span>{meta.label}</span>
    </span>
  );
};
