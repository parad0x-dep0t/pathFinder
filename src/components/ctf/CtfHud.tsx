'use client';

import React, { useEffect, useState } from 'react';
import {
  Box,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Flag,
} from 'lucide-react';
import { Target } from '@/types';
import { useTargetStore } from '@/store/useTargetStore';
import { PLAYBOOKS } from '@/lib/playbooks';

interface CtfHudProps {
  target: Target;
}

const DIFFICULTY_META: Record<string, { label: string; cls: string }> = {
  easy: { label: 'EASY', cls: 'bg-green-500/10 text-green-300/90 border-green-600/30' },
  medium: { label: 'MEDIUM', cls: 'bg-gold-500/10 text-gold-300/90 border-gold-500/30' },
  hard: { label: 'HARD', cls: 'bg-rose-500/10 text-rose-300/90 border-rose-500/25' },
  insane: { label: 'INSANE', cls: 'bg-purple-500/10 text-purple-300/90 border-purple-500/30' },
};

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export const CtfHud: React.FC<CtfHudProps> = ({ target }) => {
  const { toggleTimer, resetTimer, setFlag } = useTargetStore();
  const ctf = target.ctf || {};
  const timer = ctf.timer || { running: false, startedAt: null, accumulatedMs: 0 };

  // Live tick while running
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!timer.running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer.running]);

  const elapsed =
    timer.accumulatedMs + (timer.running && timer.startedAt ? now - timer.startedAt : 0);

  // Progress across applicable playbooks (mirrors Header logic)
  const applicablePlaybooks = PLAYBOOKS.filter((p) => {
    if (p.requires_shell) return target.shellState?.hasShell;
    return p.port_triggers.some((port) => target.openPorts.includes(port));
  });
  const totalSteps = applicablePlaybooks.reduce((acc, p) => acc + p.steps.length, 0);
  const completedMap = target.completedSteps || {};
  const completedCount = Object.keys(completedMap).filter(
    (k) => completedMap[k] === 'completed'
  ).length;
  const pct = totalSteps > 0 ? Math.min(100, Math.round((completedCount / totalSteps) * 100)) : 0;

  const diff = ctf.difficulty && DIFFICULTY_META[ctf.difficulty];
  const userCaptured = ctf.userFlag?.captured;
  const rootCaptured = ctf.rootFlag?.captured;

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0b1120]/70 px-4 py-3 flex items-center gap-4 flex-wrap font-mono">
      {/* Box identity */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 grid place-items-center text-gold-300">
          <Box className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-slate-100">{target.name}</span>
            <span className="text-xs text-gold-300/90">{target.ipOrHostname}</span>
            {diff && (
              <span className={`px-1.5 py-0.5 rounded text-[10px] border ${diff.cls}`}>
                {diff.label}
              </span>
            )}
            {ctf.platform && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-900 text-slate-400 border border-slate-800">
                {ctf.platform}
              </span>
            )}
          </div>
          {target.domain && (
            <div className="text-[11px] text-slate-500 mt-0.5">{target.domain}</div>
          )}
        </div>
      </div>

      {/* Timer */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800">
        <Timer className="w-3.5 h-3.5 text-slate-500" />
        <span className="text-slate-500 text-[11px] hidden sm:inline">ENGAGEMENT</span>
        <span className="text-gold-300 font-bold text-sm tabular-nums">{formatDuration(elapsed)}</span>
        <button
          type="button"
          onClick={toggleTimer}
          title={timer.running ? 'Pause timer' : 'Start timer'}
          className="ml-1 w-6 h-6 grid place-items-center rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-gold-300 hover:border-gold-500/40 transition-colors"
        >
          {timer.running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        </button>
        <button
          type="button"
          onClick={resetTimer}
          title="Reset timer"
          className="w-6 h-6 grid place-items-center rounded-lg bg-slate-900 border border-slate-800 text-slate-500 hover:text-rose-300 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>

      {/* Flags */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFlag('user', !userCaptured)}
          title={userCaptured ? 'User flag captured — click to clear' : 'Mark user flag captured'}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
            userCaptured
              ? 'bg-green-500/10 text-green-300/90 border-green-600/30'
              : 'bg-slate-900 text-slate-400 border-dashed border-slate-700 hover:border-gold-500/50 hover:text-gold-300'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>USER</span>
          <span className="font-normal">{userCaptured ? '✓ captured' : '+ capture'}</span>
        </button>
        <button
          type="button"
          onClick={() => setFlag('root', !rootCaptured)}
          title={rootCaptured ? 'Root flag captured — click to clear' : 'Mark root flag captured'}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
            rootCaptured
              ? 'bg-green-500/10 text-green-300/90 border-green-600/30'
              : 'bg-slate-900 text-slate-400 border-dashed border-slate-700 hover:border-gold-500/50 hover:text-gold-300'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>ROOT</span>
          <span className="font-normal">{rootCaptured ? '✓ captured' : '+ capture'}</span>
        </button>
      </div>

      {/* Progress ring */}
      <div className="ml-auto flex items-center gap-3">
        <div
          className="relative w-11 h-11 rounded-full grid place-items-center"
          style={{ background: `conic-gradient(#d4a94e 0 ${pct}%, #262a38 ${pct}% 100%)` }}
        >
          <div className="w-8 h-8 rounded-full bg-[#0b1120] grid place-items-center text-[11px] font-bold text-gold-300">
            {pct}%
          </div>
        </div>
        <div className="text-[11px] text-slate-500 leading-tight">
          {completedCount}/{totalSteps} steps
          <br />
          {applicablePlaybooks.length} playbooks
        </div>
      </div>
    </div>
  );
};
