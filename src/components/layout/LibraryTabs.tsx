'use client';

import React from 'react';
import { useTargetStore } from '@/store/useTargetStore';
import { ActiveView } from '@/types';
import { Library, FileSpreadsheet, BookOpen } from 'lucide-react';

/**
 * Sub-navigation for the Library surface. The unified technique Library, the
 * Methodology browser, and the Manual were three separate top-level tabs; they
 * are now one reference surface switched with this in-surface tab bar. It drives
 * the same store activeView values, so deep links (e.g. "Open in Methodology")
 * still work.
 */
const TABS: { label: string; view: ActiveView; icon: React.ReactNode }[] = [
  { label: 'Techniques', view: 'library', icon: <Library className="w-4 h-4" /> },
  { label: 'Methodology', view: 'methodology', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { label: 'Manual', view: 'knowledge', icon: <BookOpen className="w-4 h-4" /> },
];

export const LibraryTabs: React.FC = () => {
  const { activeView, setActiveView } = useTargetStore();

  return (
    <div className="flex items-center gap-1 flex-wrap rounded-xl border border-slate-800 bg-[#0b1120] p-1">
      {TABS.map((t) => {
        const active = activeView === t.view;
        return (
          <button
            key={t.view}
            type="button"
            onClick={() => setActiveView(t.view)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors ${
              active ? 'text-slate-950 bg-cyan-400' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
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
