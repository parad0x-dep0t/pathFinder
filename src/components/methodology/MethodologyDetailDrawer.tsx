'use client';

import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  Clock,
  Ban,
  Circle,
  Copy,
  Check,
  Terminal,
  ExternalLink,
  ChevronRight,
  Shield,
  Zap,
  Tag,
  Wrench,
  AlertTriangle,
  PlusCircle,
  FileText,
  HelpCircle,
  Sparkles,
  Layers,
  GitFork,
  RotateCcw,
} from 'lucide-react';
import {
  MethodologyItem,
  MethodologyPhase,
  MethodologyCategory,
  MethodologyItemStatus,
} from '@/types/methodology';
import { Target, Credential } from '@/types';
import { useTargetStore } from '@/store/useTargetStore';
import { evaluateMethodology } from '@/lib/ruleEngine';

interface MethodologyDetailDrawerProps {
  item: MethodologyItem | null;
  phase: MethodologyPhase | null;
  category: MethodologyCategory | null;
  target: Target | null;
  activeCredential?: Credential | null;
  onClose: () => void;
  onNavigateToItem?: (itemId: string) => void;
}

export const MethodologyDetailDrawer: React.FC<MethodologyDetailDrawerProps> = ({
  item,
  phase,
  category,
  target,
  activeCredential,
  onClose,
  onNavigateToItem,
}) => {
  const {
    setMethodologyStatus,
    setMethodologyNote,
    toggleFinding,
    workspaceMethodologyProgress,
    workspaceMethodologyNotes,
    targets,
    activeTargetId,
    setActivePlaybookId,
    setActiveView,
  } = useTargetStore();

  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!item || !phase || !category) return null;

  const activeTarget = activeTargetId ? targets[activeTargetId] || target : target;
  const currentStatus: MethodologyItemStatus =
    (activeTarget?.methodologyProgress?.[item.id] ||
      workspaceMethodologyProgress[item.id] ||
      'not-started') as MethodologyItemStatus;

  const currentNote: string =
    activeTarget?.methodologyNotes?.[item.id] ||
    workspaceMethodologyNotes[item.id] ||
    '';

  // Evaluate rule engine conditions for this item against target
  const evaluated = evaluateMethodology(activeTarget);
  const allEvaluated = [
    ...evaluated.immediate,
    ...evaluated.relevant,
    ...evaluated.conditional,
    ...evaluated.reRunRecommended,
    ...evaluated.completed,
    ...evaluated.notRelevant,
  ];
  const evalResult = allEvaluated.find((a) => a.item.id === item.id);

  const resolveCommand = (cmd: string): string => {
    if (!activeTarget) return cmd;
    const ip = activeTarget.ipOrHostname || '10.10.10.10';
    const user = activeCredential?.username || activeTarget.shellState?.user || 'administrator';
    const pass = activeCredential?.password || 'Password123!';
    const hash = activeCredential?.hash || 'aad3b435b51404eeaad3b435b51404ee:31d6cfe0d16ae931b73c59d7e0c089c0';
    const domain = activeTarget.domain || 'corp.local';

    return cmd
      .replace(/\{\{TARGET\}\}/g, ip)
      .replace(/\{\{USERNAME\}\}/g, user)
      .replace(/\{\{PASSWORD\}\}/g, pass)
      .replace(/\{\{HASH\}\}/g, hash)
      .replace(/\{\{DOMAIN\}\}/g, domain)
      .replace(/\{\{LHOST\}\}/g, '10.10.14.2');
  };

  const handleCopy = (cmd: string, idx: number) => {
    navigator.clipboard.writeText(resolveCommand(cmd));
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleStatusChange = (status: MethodologyItemStatus) => {
    setMethodologyStatus(item.id, status);
  };

  const activeFindings = new Set(
    (activeTarget?.findings || []).map((f) => f.type.toLowerCase())
  );

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-[#070c18] border-l border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-200">
      {/* Drawer Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/60 flex items-start justify-between gap-3">
        <div className="space-y-1 flex-1">
          <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
            <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 font-bold">
              {phase.numberStr} {phase.shortTitle}
            </span>
            <span className="text-slate-500">/</span>
            <span className="text-slate-400">{category.title}</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] uppercase font-bold ${
                item.priority === 'high'
                  ? 'bg-rose-950/60 text-rose-300 border border-rose-800/60'
                  : item.priority === 'medium'
                  ? 'bg-amber-950/60 text-amber-300 border border-amber-800/60'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {item.priority} priority
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-100 font-mono tracking-tight">
            {item.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          title="Close details"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Status Bar */}
      <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-mono text-slate-400">Current Status:</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleStatusChange('not-started')}
            className={`px-2.5 py-1 rounded text-xs font-mono flex items-center gap-1.5 transition-all ${
              currentStatus === 'not-started'
                ? 'bg-slate-800 text-slate-200 border border-slate-600 font-bold'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Circle className="w-3.5 h-3.5 text-slate-400" />
            <span>Not Started</span>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange('in-progress')}
            className={`px-2.5 py-1 rounded text-xs font-mono flex items-center gap-1.5 transition-all ${
              currentStatus === 'in-progress'
                ? 'bg-amber-950/80 text-amber-300 border border-amber-700 font-bold'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>In Progress</span>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange('completed')}
            className={`px-2.5 py-1 rounded text-xs font-mono flex items-center gap-1.5 transition-all ${
              currentStatus === 'completed'
                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700 font-bold'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Completed</span>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange('not-applicable')}
            className={`px-2.5 py-1 rounded text-xs font-mono flex items-center gap-1.5 transition-all ${
              currentStatus === 'not-applicable'
                ? 'bg-rose-950/60 text-rose-300 border border-rose-800 font-bold'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Ban className="w-3.5 h-3.5 text-rose-400" />
            <span>N/A</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Linked Service Playbook (If applicable) */}
        {item.playbookId && (
          <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-800/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 font-mono text-xs">
              <Layers className="w-4 h-4 text-blue-400" />
              <div>
                <span className="font-bold text-blue-300 block">Interactive Service Playbook Available</span>
                <span className="text-[11px] text-slate-400 block">Contains step-by-step procedural commands for {item.playbookId.toUpperCase()}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActivePlaybookId(item.playbookId!);
                setActiveView('playbook');
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-slate-950 font-bold font-mono text-xs transition-all flex items-center gap-1.5 shrink-0 shadow-cyber-sm hover:scale-105"
            >
              <span>Open Playbook</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Purpose / Objective */}
        <section className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
            <HelpCircle className="w-4 h-4 text-emerald-400" />
            <span>Purpose & Technique Overview</span>
          </div>
          <p className="text-xs font-mono text-slate-300 leading-relaxed p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
            {item.purpose || 'Execute security check and analyze system response.'}
          </p>
        </section>

        {/* Deterministic Evaluation (Why is this relevant?) */}
        {evalResult && (
          <section className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Deterministic Rule Evaluation</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                  evalResult.tier === 'immediate'
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : evalResult.tier === 'relevant'
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : evalResult.tier === 'conditional'
                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {evalResult.tier.toUpperCase()}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[#060a14] border border-slate-800 text-xs font-mono space-y-2">
              {evalResult.satisfiedConditions.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[11px] text-emerald-400 font-semibold block">
                    ✓ Conditions Satisfied:
                  </span>
                  {evalResult.satisfiedConditions.map((cond, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-slate-300 pl-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{cond}</span>
                    </div>
                  ))}
                </div>
              )}

              {evalResult.missingConditions.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-slate-800/60">
                  <span className="text-[11px] text-amber-400 font-semibold block">
                    ○ Missing Prerequisites / Conditions:
                  </span>
                  {evalResult.missingConditions.map((cond, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-slate-400 pl-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{cond}</span>
                    </div>
                  ))}
                </div>
              )}

              {evalResult.triggerSource && (
                <div className="pt-1 text-[11px] text-cyan-400 border-t border-slate-800/60">
                  Source: {evalResult.triggerSource}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Tools Needed */}
        {item.tools.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              <Wrench className="w-4 h-4 text-amber-400" />
              <span>Recommended Tools</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {item.tools.map((tool, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-cyan-300 font-semibold"
                >
                  {tool}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Commands with Parameter Interpolation & 1-Click Copy */}
        {item.commands.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              <span className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>Commands & Syntax</span>
              </span>
              <span className="text-[11px] text-slate-500 lowercase font-normal">
                {activeTarget ? `Target: ${activeTarget.ipOrHostname}` : 'Generic Placeholders'}
              </span>
            </div>

            <div className="space-y-2.5 font-mono">
              {item.commands.map((cmdObj, idx) => {
                const resolved = resolveCommand(cmdObj.command);
                const isCopied = copiedIndex === idx;

                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800/90 space-y-1.5 relative group"
                  >
                    {cmdObj.title && (
                      <div className="text-[11px] text-slate-400 font-bold">
                        {cmdObj.title}
                      </div>
                    )}
                    {cmdObj.description && (
                      <div className="text-[10px] text-slate-500">
                        {cmdObj.description}
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2 pt-1">
                      <code className="text-xs text-emerald-300 break-all font-mono leading-relaxed select-all">
                        {resolved}
                      </code>

                      <button
                        type="button"
                        onClick={() => handleCopy(cmdObj.command, idx)}
                        className={`p-1.5 rounded-lg shrink-0 border transition-all ${
                          isCopied
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-100 hover:border-slate-700'
                        }`}
                        title="Copy command to clipboard"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* What to Look For */}
        {item.whatToLookFor.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" />
              <span>What to Look For (Success Indicators)</span>
            </div>
            <ul className="space-y-1 text-xs font-mono text-slate-300 bg-slate-900/40 p-3 rounded-xl border border-slate-800/80 list-disc list-inside">
              {item.whatToLookFor.map((indicator, idx) => (
                <li key={idx} className="leading-relaxed">
                  {indicator}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Possible Findings (1-Click Record into Target State) */}
        {item.possibleFindings && item.possibleFindings.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              <span className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-amber-400" />
                <span>Discoveries & Findings (Trigger Next Rules)</span>
              </span>
              <span className="text-[10px] text-slate-500 font-normal">
                Click to toggle finding
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-xs">
              {item.possibleFindings.map((finding) => {
                const isFound = activeFindings.has(finding.type.toLowerCase());
                return (
                  <button
                    key={finding.id}
                    type="button"
                    onClick={() => toggleFinding(finding.type, finding.title)}
                    className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                      isFound
                        ? 'bg-amber-950/70 text-amber-300 border-amber-600 font-bold shadow-sm'
                        : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <span className="truncate pr-1">{finding.title}</span>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isFound ? 'bg-amber-400' : 'bg-slate-700'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Technique Graph Relationships (Enables, Triggers, Leads To) */}
        {item.relationships && item.relationships.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              <GitFork className="w-4 h-4 text-purple-400" />
              <span>Technique Graph Relationships</span>
            </div>

            <div className="space-y-2 font-mono">
              {item.relationships.map((rel, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-purple-950/20 border border-purple-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-1 overflow-hidden">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold text-purple-300 px-2 py-0.5 rounded bg-purple-950/80 border border-purple-800">
                        {rel.type}
                      </span>
                      {rel.description && (
                        <span className="text-slate-300 font-semibold truncate">
                          {rel.description}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {rel.targetItemId && onNavigateToItem && (
                      <button
                        type="button"
                        onClick={() => onNavigateToItem(rel.targetItemId!)}
                        className="px-2.5 py-1 rounded-lg bg-purple-900/60 hover:bg-purple-800 text-purple-200 text-xs font-mono font-semibold transition-all border border-purple-700/60 flex items-center gap-1"
                      >
                        <span>View Item</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    )}
                    {rel.targetPlaybookId && (
                      <button
                        type="button"
                        onClick={() => {
                          setActivePlaybookId(rel.targetPlaybookId!);
                          setActiveView('playbook');
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-blue-900/60 hover:bg-blue-800 text-blue-200 text-xs font-mono font-semibold transition-all border border-blue-700/60 flex items-center gap-1"
                      >
                        <span>Playbook</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Re-Run Triggers (Why/When to re-run after completing) */}
        {(item.repeatable || (item.repeatTriggers && item.repeatTriggers.length > 0)) && (
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              <RotateCcw className="w-4 h-4 text-cyan-400" />
              <span>Re-Run Triggers (Iterative Testing)</span>
            </div>
            <div className="p-3 rounded-xl bg-cyan-950/20 border border-cyan-900/50 space-y-1.5 text-xs font-mono">
              <span className="text-cyan-300 font-bold block">
                This technique is repeatable and should be re-executed when:
              </span>
              <ul className="list-disc list-inside text-slate-300 space-y-1 text-[11px]">
                {item.repeatTriggers?.map((trig, idx) => (
                  <li key={idx}>
                    {trig === 'new-credential' && 'New user credentials or passwords are recovered'}
                    {trig === 'new-domain-credential' && 'New Active Directory domain credentials are acquired'}
                    {trig === 'new-finding' && 'New environment findings (e.g. writable shares, SPNs) are discovered'}
                    {trig === 'new-host' && 'New internal target hosts or subnets are exposed'}
                    {trig !== 'new-credential' && trig !== 'new-domain-credential' && trig !== 'new-finding' && trig !== 'new-host' && trig}
                  </li>
                ))}
                {(!item.repeatTriggers || item.repeatTriggers.length === 0) && (
                  <li>New target evidence, access tokens, or lateral movement pathways appear.</li>
                )}
              </ul>
              {item.reRunReason && (
                <p className="text-[10px] text-cyan-400/90 pt-1 border-t border-cyan-900/40">
                  Note: {item.reRunReason}
                </p>
              )}
            </div>
          </section>
        )}

        {/* What Next? Relationships & Next Steps */}
        {item.nextSteps.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>What Next? (Follow-up Actions)</span>
            </div>

            <div className="space-y-1.5 font-mono">
              {item.nextSteps.map((step, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (step.targetItemId && onNavigateToItem) {
                      onNavigateToItem(step.targetItemId);
                    }
                  }}
                  className="w-full p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-emerald-600/80 text-left flex items-center justify-between transition-all group"
                >
                  <div className="space-y-0.5 overflow-hidden">
                    <span className="text-xs font-bold text-slate-200 group-hover:text-emerald-300 block truncate">
                      → {step.title}
                    </span>
                    {step.reason && (
                      <span className="text-[10px] text-slate-400 block truncate">
                        {step.reason}
                      </span>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 shrink-0 ml-2" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Operator Notes for this technique */}
        <section className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
            <span className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-400" />
              <span>Operator Notes for this Technique</span>
            </span>
            <span className="text-[10px] text-emerald-500 font-normal">Auto-saved</span>
          </div>

          <textarea
            rows={4}
            value={currentNote}
            onChange={(e) => setMethodologyNote(item.id, e.target.value)}
            placeholder="Record specific target response, hashes captured, credentials tested, or observations..."
            className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none resize-y"
          />
        </section>
      </div>
    </div>
  );
};
