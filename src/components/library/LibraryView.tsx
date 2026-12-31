'use client';

import React, { useMemo, useState } from 'react';
import {
  ALL_TECHNIQUES,
  COLLECTION_TITLES,
  COLLECTION_COUNT,
} from '@/lib/libraryContent';
import {
  PHASE_ORDER,
  PHASE_LABELS,
  type Technique,
  type TechniquePhase,
  type TechniqueCategory,
} from '@/content/schema';
import {
  Library,
  Search,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  Target as TargetIcon,
  Eye,
  Lightbulb,
} from 'lucide-react';

const CATEGORY_LABELS: Record<TechniqueCategory, string> = {
  network: 'Network',
  web: 'Web',
  ad: 'Active Directory',
  privesc: 'PrivEsc',
  'post-exploitation': 'Post-Exploit',
  passwords: 'Passwords',
};

const PHASE_ACCENT: Record<TechniquePhase, string> = {
  recon: 'text-cyan-300 border-cyan-800/70 bg-cyan-950/30',
  enumeration: 'text-cyan-300 border-cyan-800/70 bg-cyan-950/30',
  foothold: 'text-amber-300 border-amber-800/70 bg-amber-950/30',
  credentials: 'text-gold-300 border-gold-800/70 bg-gold-950/30',
  privesc: 'text-rose-300 border-rose-800/70 bg-rose-950/30',
  lateral: 'text-violet-300 border-violet-800/70 bg-violet-950/30',
  'post-exploitation': 'text-emerald-300 border-emerald-800/70 bg-emerald-950/30',
  reporting: 'text-slate-300 border-slate-700 bg-slate-900',
};

function CommandLine({ cmd, title, note }: { cmd: string; title?: string; note?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <div className="space-y-1">
      {title && <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wide">{title}</p>}
      <div className="group flex items-start gap-2 rounded-lg border border-slate-800 bg-[#060a14] px-3 py-2">
        <code className="flex-1 text-xs font-mono text-emerald-300 whitespace-pre-wrap break-all leading-relaxed">
          {cmd}
        </code>
        <button
          type="button"
          onClick={copy}
          title="Copy command"
          className="shrink-0 text-slate-500 hover:text-gold-300 transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
      {note && <p className="text-[11px] text-slate-500 leading-relaxed pl-1">{note}</p>}
    </div>
  );
}

function TechniqueCard({ tech }: { tech: Technique }) {
  const [open, setOpen] = useState(false);
  const collectionTitle = COLLECTION_TITLES[tech.playbookId];
  return (
    <div className="rounded-xl border border-slate-800 bg-[#14171d] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start gap-3 p-4 text-left hover:bg-slate-900/40 transition-colors"
      >
        <span className="mt-0.5 text-slate-500">
          {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-slate-100 font-mono">{tech.title}</span>
            {tech.priority === 'high' && (
              <span className="text-[9px] font-mono text-rose-300 border border-rose-800/70 bg-rose-950/30 rounded px-1.5 py-0.5">
                HIGH
              </span>
            )}
          </div>
          {tech.purpose && (
            <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">{tech.purpose}</p>
          )}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`text-[9px] font-mono rounded px-1.5 py-0.5 border ${PHASE_ACCENT[tech.phase]}`}>
              {PHASE_LABELS[tech.phase]}
            </span>
            {tech.category && (
              <span className="text-[9px] font-mono text-slate-400 border border-slate-700 bg-slate-900 rounded px-1.5 py-0.5">
                {CATEGORY_LABELS[tech.category]}
              </span>
            )}
            {collectionTitle && (
              <span className="text-[9px] font-mono text-slate-500">{collectionTitle}</span>
            )}
          </div>
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 pl-11 space-y-4 border-t border-slate-800/60 pt-3">
          {tech.commands.length > 0 && (
            <div className="space-y-2">
              {tech.commands.map((c, i) => (
                <CommandLine key={i} cmd={c.cmd} title={c.title} note={c.note} />
              ))}
            </div>
          )}

          {tech.why && (
            <div className="flex gap-2">
              <Lightbulb className="w-3.5 h-3.5 text-gold-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <span className="text-gold-300 font-semibold">Why: </span>
                {tech.why}
              </p>
            </div>
          )}

          {tech.detection && (
            <div className="flex gap-2">
              <Eye className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <span className="text-rose-300 font-semibold">Detection: </span>
                {tech.detection}
              </p>
            </div>
          )}

          {tech.whatToLookFor && tech.whatToLookFor.length > 0 && (
            <div className="flex gap-2">
              <TargetIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <span className="text-cyan-300 font-semibold">What to look for: </span>
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-slate-400">
                  {tech.whatToLookFor.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tech.produces && tech.produces.length > 0 && (
            <div className="text-[11px] font-mono text-slate-500">
              <span className="text-emerald-400">produces →</span>{' '}
              {tech.produces.map((f) => f.title).join(', ')}
            </div>
          )}

          {tech.tags && tech.tags.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {tech.tags.map((t) => (
                <span
                  key={t}
                  className="text-[9px] font-mono text-slate-500 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {tech.references && tech.references.length > 0 && (
            <div className="space-y-0.5">
              {tech.references.map((r) => (
                <a
                  key={r}
                  href={r}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-[11px] font-mono text-cyan-400 hover:text-cyan-300 truncate"
                >
                  {r}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export const LibraryView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<TechniquePhase | 'all'>('all');
  const [catFilter, setCatFilter] = useState<TechniqueCategory | 'all'>('all');

  const categories = useMemo(() => {
    const set = new Set<TechniqueCategory>();
    ALL_TECHNIQUES.forEach((t) => t.category && set.add(t.category));
    return Array.from(set).sort();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_TECHNIQUES.filter((t) => {
      if (phaseFilter !== 'all' && t.phase !== phaseFilter) return false;
      if (catFilter !== 'all' && t.category !== catFilter) return false;
      if (!q) return true;
      const hay = [
        t.title,
        t.purpose,
        t.why,
        t.detection,
        ...(t.tags || []),
        ...t.commands.map((c) => c.cmd),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [query, phaseFilter, catFilter]);

  const grouped = useMemo(() => {
    return PHASE_ORDER.map((phase) => ({
      phase,
      items: filtered.filter((t) => t.phase === phase),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-gold-400">
          <Library className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-100 font-mono">Technique Library</h2>
          <p className="text-xs text-slate-500 font-mono">
            {ALL_TECHNIQUES.length} techniques · {COLLECTION_COUNT} playbooks · unified content
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search techniques, commands, tags…"
          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#14171d] border border-slate-800 text-sm font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-gold-700"
        />
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <FilterChip active={phaseFilter === 'all'} onClick={() => setPhaseFilter('all')} label="All phases" />
          {PHASE_ORDER.map((p) => (
            <FilterChip
              key={p}
              active={phaseFilter === p}
              onClick={() => setPhaseFilter(p)}
              label={PHASE_LABELS[p]}
            />
          ))}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <FilterChip active={catFilter === 'all'} onClick={() => setCatFilter('all')} label="All categories" />
          {categories.map((c) => (
            <FilterChip key={c} active={catFilter === c} onClick={() => setCatFilter(c)} label={CATEGORY_LABELS[c]} />
          ))}
        </div>
      </div>

      {/* Results */}
      {grouped.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono py-8 text-center">No techniques match your filters.</p>
      ) : (
        <div className="space-y-6">
          {grouped.map((g) => (
            <section key={g.phase} className="space-y-2">
              <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                {PHASE_LABELS[g.phase]}
                <span className="text-slate-600">({g.items.length})</span>
              </h3>
              <div className="space-y-2">
                {g.items.map((t) => (
                  <TechniqueCard key={t.id} tech={t} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

function FilterChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-[11px] font-mono rounded-lg px-2.5 py-1 border transition-colors ${
        active
          ? 'text-slate-950 bg-gold-400 border-gold-400 font-bold'
          : 'text-slate-400 bg-slate-900 border-slate-800 hover:border-slate-600'
      }`}
    >
      {label}
    </button>
  );
}
