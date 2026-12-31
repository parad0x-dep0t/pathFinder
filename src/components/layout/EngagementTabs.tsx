'use client';

import React from 'react';
import { useTargetStore } from '@/store/useTargetStore';
import { ActiveView } from '@/types';
import { LayoutGrid, Key, Gem, Terminal, FileText } from 'lucide-react';

/**
 * Sub-navigation for the Engagement surface. The Board and the target-scoped
 * panels (Creds, Loot, Shell, Notes) were five separate top-level tabs; they are
 * now one "Engagement" cockpit, switched with this in-surface tab bar. It drives
 * the same store activeView values, so deep links still work.
 */
const TABS: { label: string; view: ActiveView; icon: React.ReactNode; match: (v: ActiveView) => boolean }[] = [
  { label: 'Board', view: 'roadmap', icon: <LayoutGrid className="w-4 h-4" />, match: (v) => v === 'roadmap' || v === 'graph' },
  { label: 'Credentials', view: 'credentials', icon: <Key className="w-4 h-4" />, match: (v) => v === 'credentials' },
  { label: 'Loot', view: 'loot', icon: <Gem className="w-4 h-4" />, match: (v) => v === 'loot' },
  { label: 'Shell', view: 'shell', icon: <Terminal className="w-4 h-4" />, match: (v) => v === 'shell' },
  { label: 'Notes', view: 'notes', icon: <FileText className="w-4 h-4" />, match: (v) => v === 'notes' },
];

export const EngagementTabs: React.FC = () => {
  const { activeView, setActiveView } = useTargetStore();

  return (
    <div className="flex items-center gap-1 flex-wrap rounded-xl border border-slate-800 bg-[#0b1120] p-1">
      {TABS.map((t) => {
        const active = t.match(activeView);
        return (
          <button
            key={t.view}
            type="button"
            onClick={() => setActiveView(t.view)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors ${
              active
                ? 'text-slate-950 bg-gold-400'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
};
