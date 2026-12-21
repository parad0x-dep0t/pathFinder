import React from 'react';
import { Sparkles, ArrowRight, ShieldAlert, Zap, Compass, CheckCircle2, FileSpreadsheet, Check } from 'lucide-react';
import { Target, Credential } from '@/types';
import { getRecommendedSteps } from '@/lib/recommender';
import { evaluateMethodology } from '@/lib/ruleEngine';
import { useTargetStore } from '@/store/useTargetStore';

interface RecommendationBannerProps {
  target: Target;
  activeCredential?: Credential | null;
}

export const RecommendationBanner: React.FC<RecommendationBannerProps> = ({
  target,
  activeCredential,
}) => {
  const { setActivePlaybookId, setStepStatus, setActiveView, setMethodologyStatus } = useTargetStore();

  // Evaluate deterministic methodology rule engine
  const evaluatedMethodology = evaluateMethodology(target);
  const primaryMethodologyAction =
    evaluatedMethodology.immediate[0] ||
    evaluatedMethodology.relevant[0] ||
    evaluatedMethodology.reRunRecommended[0];

  const legacyRecommendations = getRecommendedSteps(target);
  const primaryRec = legacyRecommendations[0];

  const handleJumpToStep = () => {
    if (!primaryRec) return;
    setActivePlaybookId(primaryRec.playbookId);
    setTimeout(() => {
      const el = document.getElementById(`step-${primaryRec.stepId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const getPriorityStyles = (p: string) => {
    switch (p) {
      case 'critical':
        return {
          badge: 'bg-rose-950 text-rose-300 border-rose-800 animate-pulse',
          border: 'border-rose-900/60 bg-gradient-to-r from-rose-950/20 via-slate-900/80 to-slate-900/80',
          icon: ShieldAlert,
          iconColor: 'text-rose-400',
        };
      case 'high':
        return {
          badge: 'bg-amber-950 text-amber-300 border-amber-800',
          border: 'border-amber-900/60 bg-gradient-to-r from-amber-950/20 via-slate-900/80 to-slate-900/80',
          icon: Zap,
          iconColor: 'text-amber-400',
        };
      default:
        return {
          badge: 'bg-emerald-950 text-emerald-300 border-emerald-800',
          border: 'border-emerald-900/60 bg-gradient-to-r from-emerald-950/20 via-slate-900/80 to-slate-900/80',
          icon: Compass,
          iconColor: 'text-emerald-400',
        };
    }
  };

  if (!primaryMethodologyAction && !primaryRec) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3.5 flex items-center justify-between gap-3 text-xs text-slate-400 font-mono">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>No matching methodology rule found. Record additional ports, credentials, or findings to evaluate next steps.</span>
        </div>
      </div>
    );
  }

  // Prioritize primaryMethodologyAction if available, otherwise fall back to legacy recommendation
  if (primaryMethodologyAction) {
    const item = primaryMethodologyAction.item;
    const phase = primaryMethodologyAction.phase;
    const isImmediate = primaryMethodologyAction.tier === 'immediate';

    return (
      <div className={`rounded-xl border p-4 shadow-cyber-sm transition-all ${
        isImmediate
          ? 'border-rose-900/70 bg-gradient-to-r from-rose-950/20 via-slate-900/90 to-slate-900/90'
          : 'border-cyan-900/70 bg-gradient-to-r from-cyan-950/20 via-slate-900/90 to-slate-900/90'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1 font-mono">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <Sparkles className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                <span>Deterministic Next Action</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700">
                Phase {phase.numberStr}: {phase.shortTitle}
              </span>
              <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full border font-bold ${
                isImmediate ? 'bg-rose-950 text-rose-300 border-rose-800' : 'bg-cyan-950 text-cyan-300 border-cyan-800'
              }`}>
                {primaryMethodologyAction.tier.toUpperCase()}
              </span>
            </div>

            <div className="pt-0.5">
              <h4 className="text-sm md:text-base font-bold text-slate-100">
                {item.title}
              </h4>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                {item.purpose}
              </p>

              {/* Conditions Satisfied Breakdown */}
              {primaryMethodologyAction.satisfiedConditions.length > 0 && (
                <div className="mt-2 flex items-center gap-2 flex-wrap text-[11px]">
                  <span className="text-emerald-400 font-semibold">Conditions Satisfied:</span>
                  {primaryMethodologyAction.satisfiedConditions.map((cond, idx) => (
                    <span key={idx} className="bg-slate-800/90 text-slate-300 px-2 py-0.5 rounded border border-slate-700/80 flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>{cond}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end md:self-center font-mono">
            <button
              type="button"
              onClick={() => setMethodologyStatus(item.id, 'completed')}
              className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-emerald-300 border border-slate-700 transition-colors"
              title="Mark this methodology action as completed"
            >
              Mark Done
            </button>
            <button
              type="button"
              onClick={() => setActiveView('methodology')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-cyber-sm transition-transform hover:scale-105"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Open in Methodology</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const meta = getPriorityStyles(primaryRec.priority);
  const Icon = meta.icon;

  return (
    <div className={`rounded-xl border p-4 shadow-cyber-sm transition-all ${meta.border}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left info */}
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-emerald-400">
              <Sparkles className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              <span>Recommended Next Tactical Action</span>
            </div>
            <span
              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border font-bold ${meta.badge}`}
            >
              {primaryRec.priority}
            </span>
          </div>

          <div className="flex items-start gap-2.5 pt-0.5">
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${meta.iconColor}`} />
            <div>
              <h4 className="text-sm md:text-base font-bold text-slate-100">
                {primaryRec.title}
              </h4>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                {primaryRec.description}
              </p>
              <div className="mt-2 flex items-center gap-2 text-[11px] font-mono text-slate-400">
                <span className="text-slate-500">Trigger Reason:</span>
                <span className="text-slate-300 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700/60">
                  {primaryRec.reason}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right CTA */}
        <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
          <button
            type="button"
            onClick={() => setStepStatus(primaryRec.stepId, 'completed')}
            className="px-3 py-2 rounded-lg text-xs font-mono font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-emerald-300 border border-slate-700 transition-colors"
            title="Mark this recommended step as completed"
          >
            Mark Done
          </button>
          <button
            type="button"
            onClick={handleJumpToStep}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-cyber-sm transition-transform hover:scale-105"
          >
            <span>Jump to Step</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
