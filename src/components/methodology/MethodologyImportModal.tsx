'use client';

import React, { useState, useMemo } from 'react';
import {
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  FileText,
  Layers,
  Sparkles,
} from 'lucide-react';
import { parseMethodologyText, ParseResult } from '@/lib/methodologyParser';
import { useTargetStore } from '@/store/useTargetStore';

interface MethodologyImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MethodologyImportModal: React.FC<MethodologyImportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { setCustomMethodology, customMethodologyData } = useTargetStore();
  const [inputText, setInputText] = useState('');
  const [applySuccess, setApplySuccess] = useState(false);

  const parseResult: ParseResult = useMemo(() => {
    if (!inputText.trim()) {
      return { phases: [], warnings: [], totalItems: 0 };
    }
    return parseMethodologyText(inputText);
  }, [inputText]);

  if (!isOpen) return null;

  const handleApply = () => {
    if (parseResult.phases.length > 0) {
      setCustomMethodology(parseResult.phases);
      setApplySuccess(true);
      setTimeout(() => {
        setApplySuccess(false);
        onClose();
      }, 1000);
    }
  };

  const handleResetToDefault = () => {
    setCustomMethodology(null);
    setInputText('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-3xl bg-[#080d1a] border border-slate-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-slate-200">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-950/80 border border-emerald-700/80 text-emerald-400">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-mono text-slate-100">
                Import / Custom Methodology
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Paste your custom methodology document in Markdown, Outline, or JSON format.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 font-mono text-xs">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-slate-400">
              <span>Paste Methodology Document (Markdown / Text Outline / JSON):</span>
              {customMethodologyData && (
                <span className="text-cyan-400 text-[11px] font-semibold">
                  (Custom Methodology Currently Active)
                </span>
              )}
            </div>

            <textarea
              rows={10}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`# 00 Preparation\n## Scope\n- [ ] Verify Scope Boundaries\n\n# 01 Host Discovery\n## TCP Scanning\n- [ ] Top 1000 Ports Sweep\n\n# 08 Windows PrivEsc\n## Token Privileges\n- [ ] SeImpersonatePrivilege`}
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 text-xs font-mono text-slate-200 focus:outline-none leading-relaxed"
            />
          </div>

          {/* Live Preview & Statistics */}
          {inputText.trim() && (
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Parsed Preview:</span>
                </span>
                <span className="text-slate-400">
                  {parseResult.phases.length} Phases • {parseResult.totalItems} Techniques
                </span>
              </div>

              {parseResult.warnings.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-slate-800/80">
                  <span className="text-amber-400 text-[11px] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Parser Warnings (Duplicates preserved):</span>
                  </span>
                  {parseResult.warnings.map((w, idx) => (
                    <p key={idx} className="text-[11px] text-slate-400 pl-4">
                      • {w}
                    </p>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {parseResult.phases.map((p) => (
                  <span
                    key={p.id}
                    className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[11px]"
                  >
                    {p.numberStr}. {p.title} (
                    {p.categories.reduce((acc, c) => acc + c.items.length, 0)})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between gap-3 font-mono text-xs">
          {customMethodologyData ? (
            <button
              type="button"
              onClick={handleResetToDefault}
              className="px-3 py-2 rounded-xl text-slate-400 hover:text-rose-300 hover:bg-rose-950/30 border border-slate-800 hover:border-rose-800 flex items-center gap-1.5 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Default 15 Phases</span>
            </button>
          ) : (
            <span className="text-slate-500 text-[11px]">
              Default 15-Phase Master Methodology active
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={parseResult.phases.length === 0}
              onClick={handleApply}
              className={`px-5 py-2 rounded-xl font-bold transition-all flex items-center gap-2 ${
                applySuccess
                  ? 'bg-emerald-500 text-slate-950'
                  : parseResult.phases.length > 0
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-cyber-sm'
                  : 'bg-slate-800 text-slate-600 cursor-not-allowed'
              }`}
            >
              {applySuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Applied Successfully!</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Apply Methodology</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
