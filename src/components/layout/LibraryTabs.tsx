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
    <div className="inline-flex items-center gap-1 flex-wrap rounded-lg border border-[#242a33] bg-[#14171d] p-1">
      {TABS.map((t) => {
        const active = activeView === t.view;
        return (
          <button
            key={t.view}
            type="button"
            onClick={() => setActiveView(t.view)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              active ? 'text-[#e7e9ee] bg-[#1f242c] shadow-sm' : 'text-[#9aa3af] hover:text-[#e7e9ee]'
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
