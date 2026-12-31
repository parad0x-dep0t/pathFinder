'use client';

import React from 'react';
import {
  Gem,
  Flag,
  Key,
  Hash,
  ShieldAlert,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Target } from '@/types';
import { useTargetStore } from '@/store/useTargetStore';

interface LootLockerProps {
  target: Target;
}

const mask = (v?: string, masked?: boolean) => {
  if (!v) return '—';
  return masked ? '••••••••' : v;
};

export const LootLocker: React.FC<LootLockerProps> = ({ target }) => {
  const { isStreamerMode, setFlag, setActiveView } = useTargetStore();
  const ctf = target.ctf || {};
  const creds = target.credentials || [];
  const findings = target.findings || [];

  const flagRows: { key: 'user' | 'root'; label: string; flag?: { captured: boolean; value?: string } }[] = [
    { key: 'user', label: 'User flag', flag: ctf.userFlag },
    { key: 'root', label: 'Root flag', flag: ctf.rootFlag },
  ];

  return (
    <div className="space-y-5 font-mono">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 grid place-items-center text-gold-300">
          <Gem className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-100">Loot Locker</h2>
          <p className="text-xs text-slate-500">
            Flags, credentials, hashes and confirmed findings for {target.name}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 text-[11px] text-slate-500">
          {isStreamerMode ? <EyeOff className="w-3.5 h-3.5 text-purple-400" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{isStreamerMode ? 'Censor on' : 'Censor off'}</span>
        </div>
      </div>

      {/* Flags */}
      <section className="rounded-2xl border border-slate-800 bg-[#14171d] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
          <Flag className="w-4 h-4 text-gold-400" />
          <span>CAPTURED FLAGS</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {flagRows.map(({ key, label, flag }) => {
            const captured = flag?.captured;
            return (
              <div
                key={key}
                className={`rounded-xl border p-3 space-y-2 ${
                  captured
                    ? 'border-green-600/30 bg-green-500/5'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">{label}</span>
                  <button
                    type="button"
                    onClick={() => setFlag(key, !captured)}
                    className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                      captured
                        ? 'bg-green-500/10 text-green-300/90 border-green-600/30'
                        : 'bg-slate-900 text-slate-400 border-dashed border-slate-700 hover:border-gold-500/50 hover:text-gold-300'
                    }`}
                  >
                    {captured ? '✓ captured' : 'mark captured'}
                  </button>
                </div>
                <input
                  type="text"
                  value={isStreamerMode && flag?.value ? '••••••••' : flag?.value || ''}
                  disabled={isStreamerMode}
                  onChange={(e) => setFlag(key, captured ?? true, e.target.value)}
                  placeholder={`Paste ${label.toLowerCase()} value (optional)`}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-[11px] text-gold-300/90 focus:outline-none focus:border-gold-500 disabled:opacity-60"
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Credentials & hashes */}
      <section className="rounded-2xl border border-slate-800 bg-[#14171d] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Key className="w-4 h-4 text-gold-400" />
            <span>CREDENTIALS &amp; HASHES ({creds.length})</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('credentials')}
            className="text-[11px] text-gold-300/90 hover:text-gold-200"
          >
            Manage in Vault →
          </button>
        </div>
        {creds.length === 0 ? (
          <p className="text-[11px] text-slate-500">
            No credentials stashed yet. Add them in the Credentials Vault as you recover them.
          </p>
        ) : (
          <div className="space-y-2">
            {creds.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-3 px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px]"
              >
                <span className="font-bold text-slate-200 truncate max-w-[30%]">
                  {c.domain ? `${c.domain}\\` : ''}
                  {c.username}
                </span>
                {c.password && (
                  <span className="text-slate-400 truncate">
                    pass: <span className="text-gold-300/90">{mask(c.password, isStreamerMode)}</span>
                  </span>
                )}
                {c.hash && (
                  <span className="text-slate-400 truncate flex items-center gap-1">
                    <Hash className="w-3 h-3" />
                    <span className="text-gold-300/90">{mask(c.hash, isStreamerMode)}</span>
                  </span>
                )}
                {c.service && (
                  <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                    {c.service}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Findings */}
      <section className="rounded-2xl border border-slate-800 bg-[#14171d] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
          <ShieldAlert className="w-4 h-4 text-gold-400" />
          <span>CONFIRMED FINDINGS ({findings.length})</span>
        </div>
        {findings.length === 0 ? (
          <p className="text-[11px] text-slate-500">
            No findings logged yet. Confirmed issues surfaced during the engagement will collect here.
          </p>
        ) : (
          <div className="space-y-2">
            {findings.map((f) => (
              <div
                key={f.id}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px]"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    f.status === 'confirmed'
                      ? 'bg-green-400/80'
                      : f.status === 'resolved'
                      ? 'bg-slate-500'
                      : 'bg-amber-400/80'
                  }`}
                />
                <span className="font-bold text-slate-200">{f.title}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                  {f.type}
                </span>
                <span className="ml-auto text-[10px] text-slate-500 capitalize">{f.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
