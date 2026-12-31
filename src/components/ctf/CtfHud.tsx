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
    <div className="rounded-xl border border-[#242a33] bg-[#14171d] px-5 py-4 flex items-center gap-5 flex-wrap">
      {/* Box identity */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#191d24] border border-[#242a33] grid place-items-center text-[#9aa3af]">
          <Box className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-[#e7e9ee]">{target.name}</span>
            <span className="text-xs text-[#9aa3af] mono">{target.ipOrHostname}</span>
            {diff && (
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${diff.cls}`}>
                {diff.label}
              </span>
            )}
            {ctf.platform && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#191d24] text-[#9aa3af] border border-[#242a33]">
                {ctf.platform}
              </span>
            )}
          </div>
          {target.domain && (
            <div className="text-[11px] text-[#6b7280] mt-0.5">{target.domain}</div>
          )}
        </div>
      </div>

      {/* Timer */}
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#101319] border border-[#242a33]">
        <Timer className="w-3.5 h-3.5 text-[#6b7280]" />
        <span className="label hidden sm:inline">Engagement</span>
        <span className="text-[#e7e9ee] font-semibold text-sm tabular-nums mono">{formatDuration(elapsed)}</span>
        <button
          type="button"
          onClick={toggleTimer}
          title={timer.running ? 'Pause timer' : 'Start timer'}
          className="ml-1 w-6 h-6 grid place-items-center rounded-md bg-[#191d24] border border-[#242a33] text-[#9aa3af] hover:text-[#e7e9ee] hover:border-[#30373f] transition-colors"
        >
          {timer.running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        </button>
        <button
          type="button"
          onClick={resetTimer}
          title="Reset timer"
          className="w-6 h-6 grid place-items-center rounded-md bg-[#191d24] border border-[#242a33] text-[#6b7280] hover:text-[#f85149] transition-colors"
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
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
            userCaptured
              ? 'bg-[#3fb950]/10 text-[#3fb950] border-[#3fb950]/30'
              : 'bg-[#101319] text-[#9aa3af] border-dashed border-[#30373f] hover:border-[#d4a94e]/50 hover:text-[#e0c67e]'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>USER</span>
          <span className="opacity-70">{userCaptured ? '✓ captured' : '+ capture'}</span>
        </button>
        <button
          type="button"
          onClick={() => setFlag('root', !rootCaptured)}
          title={rootCaptured ? 'Root flag captured — click to clear' : 'Mark root flag captured'}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
            rootCaptured
              ? 'bg-[#3fb950]/10 text-[#3fb950] border-[#3fb950]/30'
              : 'bg-[#101319] text-[#9aa3af] border-dashed border-[#30373f] hover:border-[#d4a94e]/50 hover:text-[#e0c67e]'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>ROOT</span>
          <span className="opacity-70">{rootCaptured ? '✓ captured' : '+ capture'}</span>
        </button>
      </div>

      {/* Progress ring */}
      <div className="ml-auto flex items-center gap-3">
        <div
          className="relative w-11 h-11 rounded-full grid place-items-center"
          style={{ background: `conic-gradient(#d4a94e 0 ${pct}%, #242a33 ${pct}% 100%)` }}
        >
          <div className="w-8 h-8 rounded-full bg-[#14171d] grid place-items-center text-[11px] font-semibold text-[#e7e9ee] mono">
            {pct}%
          </div>
        </div>
        <div className="text-[11px] text-[#6b7280] leading-tight">
          {completedCount}/{totalSteps} steps
          <br />
          {applicablePlaybooks.length} playbooks
        </div>
      </div>
    </div>
  );
};
