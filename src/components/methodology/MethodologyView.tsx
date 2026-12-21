'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  Ban,
  Circle,
  ChevronDown,
  ChevronRight,
  Filter,
  Sparkles,
  Upload,
  RotateCcw,
  Zap,
  Tag,
  Shield,
  Layers,
  Terminal,
  FileSpreadsheet,
  HelpCircle,
  Crosshair,
  Maximize2,
  Minimize2,
  ArrowLeft,
} from 'lucide-react';
import { Target, Credential } from '@/types';
import {
  MethodologyPhase,
  MethodologyCategory,
  MethodologyItem,
  MethodologyItemStatus,
} from '@/types/methodology';
import { getAllMethodologyPhases } from '@/data/methodologyData';
import { useTargetStore } from '@/store/useTargetStore';
import { evaluateMethodology } from '@/lib/ruleEngine';
import { MethodologyDetailDrawer } from './MethodologyDetailDrawer';
import { MethodologyImportModal } from './MethodologyImportModal';
import { FindingsManager } from '@/components/findings/FindingsManager';

interface MethodologyViewProps {
  target: Target | null;
  activeCredential?: Credential | null;
}

export const MethodologyView: React.FC<MethodologyViewProps> = ({
  target,
  activeCredential,
}) => {
  const {
    customMethodologyData,
    workspaceMethodologyProgress,
    setMethodologyStatus,
    resetMethodologyProgress,
    targets,
    activeTargetId,
    setActiveView,
  } = useTargetStore();

  const activeTarget = activeTargetId ? targets[activeTargetId] || target : target;

  const phases: MethodologyPhase[] = useMemo(() => {
    return customMethodologyData && customMethodologyData.length > 0
      ? customMethodologyData
      : getAllMethodologyPhases();
  }, [customMethodologyData]);

  const [selectedPhaseId, setSelectedPhaseId] = useState<string>(phases[0]?.id || 'phase-00-prep');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MethodologyItemStatus>('all');
  const [onlyRelevantToTarget, setOnlyRelevantToTarget] = useState(false);
  const [selectedItemDetail, setSelectedItemDetail] = useState<{
    item: MethodologyItem;
    phase: MethodologyPhase;
    category: MethodologyCategory;
  } | null>(null);

  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isFindingsDrawerOpen, setIsFindingsDrawerOpen] = useState(false);

  // Evaluate deterministic rule engine
  const evaluated = useMemo(() => {
    return evaluateMethodology(activeTarget, customMethodologyData);
  }, [activeTarget, customMethodologyData]);

  // Build sets of relevant item IDs from the rule engine
  const relevantItemIds = useMemo(() => {
    const set = new Set<string>();
    evaluated.immediate.forEach((a) => set.add(a.item.id));
    evaluated.relevant.forEach((a) => set.add(a.item.id));
    evaluated.conditional.forEach((a) => set.add(a.item.id));
    evaluated.reRunRecommended.forEach((a) => set.add(a.item.id));
    return set;
  }, [evaluated]);

  // Current progress map (from active target or workspace fallback)
  const currentProgress = activeTarget?.methodologyProgress || workspaceMethodologyProgress;

  // Selected phase object
  const currentPhase = useMemo(() => {
    return phases.find((p) => p.id === selectedPhaseId) || phases[0];
  }, [phases, selectedPhaseId]);

  // Toggle category collapse
  const toggleCategory = (catId: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  };

  const handleExpandAll = () => {
    setCollapsedCategories({});
  };

  const handleCollapseAll = () => {
    const next: Record<string, boolean> = {};
    currentPhase.categories.forEach((c) => {
      next[c.id] = true;
    });
    setCollapsedCategories(next);
  };

  // Status cycler for items: not-started -> in-progress -> completed -> not-applicable -> not-started
  const cycleStatus = (itemId: string, current: MethodologyItemStatus) => {
    const cycle: Record<MethodologyItemStatus, MethodologyItemStatus> = {
      'not-started': 'in-progress',
      'in-progress': 'completed',
      completed: 'not-applicable',
      'not-applicable': 'not-started',
    };
    setMethodologyStatus(itemId, cycle[current] || 'not-started');
  };

  // Search filter across all phases
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase().trim();
    const results: { item: MethodologyItem; phase: MethodologyPhase; category: MethodologyCategory }[] = [];

    for (const p of phases) {
      for (const c of p.categories) {
        for (const it of c.items) {
          const matchTitle = it.title.toLowerCase().includes(q);
          const matchPurpose = it.purpose?.toLowerCase().includes(q);
          const matchTool = it.tools.some((t) => t.toLowerCase().includes(q));
          const matchCmd = it.commands.some((cmd) => cmd.command.toLowerCase().includes(q));
          const matchCategory = c.title.toLowerCase().includes(q);
          const matchPhase = p.title.toLowerCase().includes(q);

          if (matchTitle || matchPurpose || matchTool || matchCmd || matchCategory || matchPhase) {
            results.push({ item: it, phase: p, category: c });
          }
        }
      }
    }
    return results;
  }, [searchQuery, phases]);

  // Calculate phase statistics
  const phaseStats = useMemo(() => {
    return phases.map((p) => {
      let total = 0;
      let done = 0;
      p.categories.forEach((c) => {
        c.items.forEach((it) => {
          total++;
          if (currentProgress[it.id] === 'completed') {
            done++;
          }
        });
      });
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      return {
        phaseId: p.id,
        total,
        done,
        pct,
      };
    });
  }, [phases, currentProgress]);

  const currentPhaseStat = phaseStats.find((s) => s.phaseId === currentPhase.id);

  // Overall totals
  const totalAllItems = phaseStats.reduce((acc, p) => acc + p.total, 0);
  const totalCompletedAll = phaseStats.reduce((acc, p) => acc + p.done, 0);
  const overallPercentage = totalAllItems > 0 ? Math.round((totalCompletedAll / totalAllItems) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Center */}
      <div className="rounded-2xl border border-slate-800 bg-[#080d1a] p-5 shadow-cyber-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveView('roadmap')}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-emerald-500 text-slate-300 hover:text-emerald-300 text-xs font-mono flex items-center gap-1.5 transition-all shadow-sm group mr-1"
                title="Return to target overview roadmap"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400 group-hover:-translate-x-0.5 group-hover:text-emerald-400 transition-transform" />
                <span>Roadmap</span>
              </button>

              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>Methodology Field Cheatsheet</span>
              </span>
              <span className="px-2 py-0.5 rounded text-xs font-mono bg-cyan-950/80 text-cyan-400 border border-cyan-800">
                15 Core Phases
              </span>
              {customMethodologyData && (
                <span className="px-2 py-0.5 rounded text-xs font-mono bg-purple-950/80 text-purple-300 border border-purple-800">
                  Custom Methodology Active
                </span>
              )}
            </div>

            <p className="text-xs font-mono text-slate-400">
              Interactive offensive security checklist. Deterministic conditions dynamically surface relevant next actions based on target state.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsFindingsDrawerOpen(!isFindingsDrawerOpen)}
              className="px-3 py-2 rounded-xl bg-amber-950/40 hover:bg-amber-950/70 border border-amber-800/80 text-amber-300 text-xs font-mono font-semibold flex items-center gap-1.5 transition-all"
              title="Manage structured target findings"
            >
              <Tag className="w-3.5 h-3.5 text-amber-400" />
              <span>Findings ({activeTarget?.findings?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-700 text-slate-300 hover:text-emerald-300 text-xs font-mono flex items-center gap-1.5 transition-all"
              title="Import or customize methodology"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import / Edit</span>
            </button>

            <button
              type="button"
              onClick={resetMethodologyProgress}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/40 border border-slate-800 hover:border-rose-800 text-slate-400 hover:text-rose-300 text-xs font-mono flex items-center gap-1.5 transition-all"
              title="Reset checklist progress"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="space-y-1.5 pt-2 border-t border-slate-800/80 font-mono text-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="flex items-center gap-2">
              <span className="text-emerald-400 font-bold">Overall Progress:</span>
              <span>
                {totalCompletedAll} of {totalAllItems} items completed
              </span>
            </span>
            <span className="font-bold text-slate-200">{overallPercentage}%</span>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-300"
              style={{ width: `${overallPercentage}%` }}
            />
          </div>
        </div>

        {/* Inline Findings Drawer (if toggled) */}
        {isFindingsDrawerOpen && (
          <div className="p-4 rounded-xl bg-[#050914] border border-amber-900/60 shadow-inner">
            <FindingsManager
              target={activeTarget}
              onClose={() => setIsFindingsDrawerOpen(false)}
            />
          </div>
        )}
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 15-Phase Navigator */}
        <aside className="lg:col-span-4 bg-[#080d1a] border border-slate-800 rounded-2xl p-4 shadow-sm space-y-3 font-mono">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400 font-bold px-1">
            <span>Methodology Phases</span>
            <span className="text-[11px] text-slate-500 font-normal">
              {phases.length} Phases
            </span>
          </div>

          <div className="space-y-1.5">
            {phases.map((phase) => {
              const stat = phaseStats.find((s) => s.phaseId === phase.id);
              const isSelected = phase.id === currentPhase.id;
              const hasRelevant =
                onlyRelevantToTarget &&
                phase.categories.some((c) =>
                  c.items.some((it) => relevantItemIds.has(it.id))
                );

              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => {
                    setSelectedPhaseId(phase.id);
                    setSearchQuery('');
                  }}
                  className={`w-full p-3 rounded-xl border text-left flex flex-col gap-1.5 transition-all ${
                    isSelected
                      ? 'bg-slate-800 text-slate-100 border-emerald-500 shadow-cyber-sm font-bold'
                      : 'bg-slate-900/70 text-slate-300 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${
                          isSelected
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                            : 'bg-slate-950 text-slate-400 border-slate-800'
                        }`}
                      >
                        {phase.numberStr}
                      </span>
                      <span className="text-xs truncate font-semibold">
                        {phase.title}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded border shrink-0 ${
                        stat && stat.pct === 100
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                          : 'bg-slate-950 text-slate-400 border-slate-800'
                      }`}
                    >
                      {stat?.done || 0}/{stat?.total || 0}
                    </span>
                  </div>

                  {/* Micro Progress Bar */}
                  <div className="w-full h-1 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        stat && stat.pct === 100
                          ? 'bg-emerald-400'
                          : isSelected
                          ? 'bg-emerald-500'
                          : 'bg-slate-700'
                      }`}
                      style={{ width: `${stat?.pct || 0}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Column: Search, Filtering & Checklist Content */}
        <main className="lg:col-span-8 space-y-4">
          {/* Search & Filter Bar */}
          <div className="p-3.5 rounded-xl border border-slate-800 bg-[#080d1a] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 font-mono text-xs">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search methodology (e.g. kerberoast, winrm, privesc, smb)..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
                >
                  &times;
                </button>
              )}
            </div>

            {/* Target Relevance Toggle */}
            <button
              type="button"
              onClick={() => setOnlyRelevantToTarget(!onlyRelevantToTarget)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0 ${
                onlyRelevantToTarget
                  ? 'bg-cyan-950 text-cyan-300 border-cyan-600 shadow-cyber-cyan'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
              title="Show only techniques matching active target findings/ports"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Target Relevant Only</span>
            </button>

            {/* Expand / Collapse All */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleExpandAll}
                className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-colors"
                title="Expand all categories"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCollapseAll}
                className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-colors"
                title="Collapse all categories"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Search Results Mode */}
          {searchResults ? (
            <div className="space-y-3 font-mono">
              <div className="flex items-center justify-between text-xs text-slate-400 pb-1">
                <span>
                  Search Results for "{searchQuery}" ({searchResults.length} matches):
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-cyan-400 hover:underline"
                >
                  Clear search
                </button>
              </div>

              {searchResults.length === 0 ? (
                <div className="p-8 rounded-xl border border-slate-800 bg-[#080d1a] text-center text-slate-500 text-xs">
                  No matching methodology techniques found for "{searchQuery}".
                </div>
              ) : (
                <div className="space-y-2">
                  {searchResults.map(({ item, phase, category }) => {
                    const status = (currentProgress[item.id] || 'not-started') as MethodologyItemStatus;
                    const isRelevant = relevantItemIds.has(item.id);

                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl border border-slate-800 bg-[#080d1a] hover:border-slate-700 flex items-center justify-between gap-3 transition-all"
                      >
                        <div className="flex items-center gap-3 overflow-hidden flex-1">
                          {/* 4-State Button */}
                          <button
                            type="button"
                            onClick={() => cycleStatus(item.id, status)}
                            className="shrink-0 p-1 hover:scale-110 transition-transform"
                            title={`Status: ${status}. Click to cycle.`}
                          >
                            {status === 'completed' && (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            )}
                            {status === 'in-progress' && (
                              <Clock className="w-5 h-5 text-amber-400" />
                            )}
                            {status === 'not-applicable' && (
                              <Ban className="w-5 h-5 text-rose-400" />
                            )}
                            {status === 'not-started' && (
                              <Circle className="w-5 h-5 text-slate-600 hover:text-slate-400" />
                            )}
                          </button>

                          <div className="space-y-1 overflow-hidden">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] text-emerald-400 font-bold">
                                {phase.numberStr} {phase.shortTitle}
                              </span>
                              <span className="text-slate-600">•</span>
                              <span className="text-[10px] text-slate-400">
                                {category.title}
                              </span>
                              {isRelevant && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold">
                                  Relevant
                                </span>
                              )}
                            </div>
                            <span
                              onClick={() => setSelectedItemDetail({ item, phase, category })}
                              className="text-xs font-bold text-slate-200 hover:text-emerald-300 cursor-pointer block truncate"
                            >
                              {item.title}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedItemDetail({ item, phase, category })}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-emerald-300 shrink-0 transition-colors"
                        >
                          View Details
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* Selected Phase View */
            <div className="space-y-4 font-mono">
              {/* Phase Header Card */}
              <div className="p-4 rounded-xl border border-slate-800 bg-[#080d1a] flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 text-xs font-bold">
                      PHASE {currentPhase.numberStr}
                    </span>
                    <h2 className="text-base font-bold text-slate-100">
                      {currentPhase.title}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400">
                    {currentPhase.description}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-lg font-bold text-emerald-400">
                    {currentPhaseStat?.pct || 0}%
                  </span>
                  <span className="text-[11px] text-slate-500 block">
                    {currentPhaseStat?.done || 0}/{currentPhaseStat?.total || 0} done
                  </span>
                </div>
              </div>

              {/* Categories Accordions */}
              <div className="space-y-3">
                {currentPhase.categories.map((category) => {
                  const isCollapsed = !!collapsedCategories[category.id];

                  // Filter items by relevance if toggled
                  const displayedItems = onlyRelevantToTarget
                    ? category.items.filter((it) => relevantItemIds.has(it.id))
                    : category.items;

                  if (onlyRelevantToTarget && displayedItems.length === 0) {
                    return null;
                  }

                  const catDoneCount = category.items.filter(
                    (it) => currentProgress[it.id] === 'completed'
                  ).length;

                  return (
                    <div
                      key={category.id}
                      className="rounded-xl border border-slate-800 bg-[#080d1a] overflow-hidden transition-all"
                    >
                      {/* Category Header */}
                      <button
                        type="button"
                        onClick={() => toggleCategory(category.id)}
                        className="w-full p-3.5 bg-slate-900/60 hover:bg-slate-900 flex items-center justify-between text-left transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          {isCollapsed ? (
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-emerald-400" />
                          )}
                          <span className="text-xs font-bold text-slate-200">
                            {category.title}
                          </span>
                          <span className="text-[11px] text-slate-500 font-normal">
                            ({category.items.length} items)
                          </span>
                        </div>

                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">
                          {catDoneCount}/{category.items.length} completed
                        </span>
                      </button>

                      {/* Items List */}
                      {!isCollapsed && (
                        <div className="p-2.5 space-y-1.5 border-t border-slate-800/80 bg-[#060a14]">
                          {displayedItems.map((item) => {
                            const status = (currentProgress[item.id] || 'not-started') as MethodologyItemStatus;
                            const isRelevant = relevantItemIds.has(item.id);

                            return (
                              <div
                                key={item.id}
                                className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 transition-all ${
                                  status === 'completed'
                                    ? 'bg-slate-900/40 border-slate-800/60 text-slate-400'
                                    : isRelevant
                                    ? 'bg-slate-900/90 border-cyan-800/80 text-slate-200 shadow-sm'
                                    : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-3 overflow-hidden flex-1">
                                  {/* 4-State Cycle Icon Button */}
                                  <button
                                    type="button"
                                    onClick={() => cycleStatus(item.id, status)}
                                    className="shrink-0 p-0.5 hover:scale-110 transition-transform"
                                    title={`Status: ${status}. Click to cycle (Not Started -> In Progress -> Completed -> N/A).`}
                                  >
                                    {status === 'completed' && (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                    )}
                                    {status === 'in-progress' && (
                                      <Clock className="w-4 h-4 text-amber-400" />
                                    )}
                                    {status === 'not-applicable' && (
                                      <Ban className="w-4 h-4 text-rose-400" />
                                    )}
                                    {status === 'not-started' && (
                                      <Circle className="w-4 h-4 text-slate-600 hover:text-slate-400" />
                                    )}
                                  </button>

                                  <div className="space-y-0.5 overflow-hidden">
                                    <div className="flex items-center gap-2">
                                      <span
                                        onClick={() =>
                                          setSelectedItemDetail({
                                            item,
                                            phase: currentPhase,
                                            category,
                                          })
                                        }
                                        className={`font-semibold hover:text-emerald-300 cursor-pointer truncate ${
                                          status === 'completed' ? 'line-through text-slate-500' : 'text-slate-200'
                                        }`}
                                      >
                                        {item.title}
                                      </span>

                                      {isRelevant && (
                                        <span className="px-1.5 py-0.2 rounded text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold shrink-0">
                                          Relevant
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {item.tools.length > 0 && (
                                    <span className="hidden sm:inline text-[10px] text-slate-500">
                                      {item.tools[0]}
                                    </span>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedItemDetail({
                                        item,
                                        phase: currentPhase,
                                        category,
                                      })
                                    }
                                    className="p-1.5 rounded text-slate-400 hover:text-emerald-300 hover:bg-slate-800 transition-colors"
                                    title="Open technique details"
                                  >
                                    <ChevronRight className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Item Detail Slide-Over Drawer */}
      {selectedItemDetail && (
        <MethodologyDetailDrawer
          item={selectedItemDetail.item}
          phase={selectedItemDetail.phase}
          category={selectedItemDetail.category}
          target={activeTarget}
          activeCredential={activeCredential}
          onClose={() => setSelectedItemDetail(null)}
          onNavigateToItem={(targetId) => {
            // Find item in phases
            for (const p of phases) {
              for (const c of p.categories) {
                const found = c.items.find((i) => i.id === targetId);
                if (found) {
                  setSelectedPhaseId(p.id);
                  setSelectedItemDetail({ item: found, phase: p, category: c });
                  return;
                }
              }
            }
          }}
        />
      )}

      {/* Import Modal */}
      <MethodologyImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </div>
  );
};
