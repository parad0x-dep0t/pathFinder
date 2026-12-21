'use client';

import React, { useState } from 'react';
import {
  Tag,
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
  Shield,
  Zap,
  FolderOpen,
  Key,
  Flame,
  X,
} from 'lucide-react';
import { Target, Finding } from '@/types';
import { useTargetStore } from '@/store/useTargetStore';

interface FindingsManagerProps {
  target: Target | null;
  onClose?: () => void;
}

const COMMON_FINDINGS_PRESETS: { type: string; title: string; category: string }[] = [
  { type: 'smb-available', title: 'SMB Service Available', category: 'SMB' },
  { type: 'writable-smb-share', title: 'Writable SMB Share Discovered', category: 'SMB' },
  { type: 'smb-signing-disabled', title: 'SMB Signing Not Required', category: 'SMB' },
  { type: 'ad-detected', title: 'Active Directory Domain Detected', category: 'AD' },
  { type: 'valid-credential', title: 'Valid Credential Discovered', category: 'Auth' },
  { type: 'valid-domain-cred', title: 'Valid Domain User Discovered', category: 'AD' },
  { type: 'spn-discovered', title: 'SPN / Service Accounts Discovered', category: 'AD' },
  { type: 'asrep-hash', title: 'AS-REP Hash Recovered', category: 'Kerberos' },
  { type: 'adcs-esc1', title: 'AD CS ESC1 Vulnerable Template', category: 'AD CS' },
  { type: 'winrm-access', title: 'Interactive WinRM Access Confirmed', category: 'Access' },
  { type: 'local-admin-access', title: 'Local Administrator Rights Confirmed', category: 'Access' },
  { type: 'se-impersonate', title: 'SeImpersonatePrivilege Present', category: 'PrivEsc' },
  { type: 'se-backup', title: 'SeBackupPrivilege Present', category: 'PrivEsc' },
  { type: 'always-install-elevated', title: 'AlwaysInstallElevated Enabled', category: 'PrivEsc' },
  { type: 'system-access', title: 'NT AUTHORITY\\SYSTEM Shell Acquired', category: 'Objective' },
  { type: 'domain-admin', title: 'Domain Administrator Access Acquired', category: 'Objective' },
];

export const FindingsManager: React.FC<FindingsManagerProps> = ({ target, onClose }) => {
  const {
    addFinding,
    removeFinding,
    toggleFinding,
    workspaceFindings,
    targets,
    activeTargetId,
  } = useTargetStore();

  const [customTitle, setCustomTitle] = useState('');
  const [customType, setCustomType] = useState('');

  const activeTarget = activeTargetId ? targets[activeTargetId] || target : target;
  const currentFindings = activeTarget?.findings || workspaceFindings;
  const activeTypeSet = new Set(currentFindings.map((f) => f.type.toLowerCase()));

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;

    const type = customType.trim()
      ? customType.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
      : customTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');

    addFinding({
      type,
      title: customTitle.trim(),
      status: 'confirmed',
      hostId: activeTarget?.id,
    });

    setCustomTitle('');
    setCustomType('');
  };

  return (
    <div className="space-y-4 text-slate-200">
      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-950/60 border border-amber-800/80 text-amber-400">
            <Tag className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono text-slate-100">
              Pentest Findings & Discoveries
            </h3>
            <span className="text-[10px] text-slate-400 font-mono block">
              Structured findings drive deterministic rules in the Guided Engine
            </span>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Active Findings Pill List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-slate-400">
          <span>Active Findings ({currentFindings.length})</span>
          <span className="text-[10px] text-slate-500">Click &times; to remove</span>
        </div>

        {currentFindings.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/80 text-center font-mono text-xs text-slate-500">
            No active findings recorded yet. Select presets below or add a custom finding.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {currentFindings.map((finding) => (
              <div
                key={finding.id}
                className="px-2.5 py-1 rounded-lg bg-amber-950/70 border border-amber-700/80 text-amber-300 font-mono text-xs flex items-center gap-1.5 shadow-sm"
              >
                <span>{finding.title}</span>
                <button
                  type="button"
                  onClick={() => removeFinding(finding.id)}
                  className="hover:text-rose-400 transition-colors ml-1"
                  title="Remove finding"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Presets Toggle Grid */}
      <div className="space-y-2 pt-2 border-t border-slate-800/80">
        <span className="text-xs font-mono text-slate-400 font-bold block">
          Quick-Toggle Common Findings
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-xs">
          {COMMON_FINDINGS_PRESETS.map((preset) => {
            const isActive = activeTypeSet.has(preset.type.toLowerCase());
            return (
              <button
                key={preset.type}
                type="button"
                onClick={() => toggleFinding(preset.type, preset.title)}
                className={`p-2 rounded-xl border text-left flex items-center justify-between transition-all ${
                  isActive
                    ? 'bg-amber-950/60 text-amber-300 border-amber-600 font-bold shadow-sm'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span className="truncate pr-1">{preset.title}</span>
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isActive ? 'bg-amber-400' : 'bg-slate-700'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Add Custom Finding Input */}
      <form onSubmit={handleAddCustom} className="pt-2 border-t border-slate-800/80 space-y-2 font-mono">
        <span className="text-xs text-slate-400 font-bold block">
          + Add Custom Finding
        </span>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            placeholder="Finding title (e.g. Unquoted Service Path)"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 placeholder:text-slate-600"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors shrink-0"
          >
            Add
          </button>
        </div>
      </form>
    </div>
  );
};
