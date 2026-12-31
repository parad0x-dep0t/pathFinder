'use client';

import React from 'react';
import {
  Server,
  Globe,
  Terminal,
  ShieldAlert,
  ShieldCheck,
  Shield,
  Key,
  RotateCcw,
  Plus,
  Compass,
  Eye,
  EyeOff,
  PanelLeftOpen,
  FileSpreadsheet,
  Layers,
  GraduationCap,
} from 'lucide-react';
import { Target, Credential, ActiveView } from '@/types';
import { useTargetStore } from '@/store/useTargetStore';
import { PLAYBOOKS } from '@/lib/playbooks';

interface HeaderProps {
  target: Target;
  activeCredential?: Credential | null;
  onOpenNewTargetModal: () => void;
  onOpenNmapModal: () => void;
  onOpenResetModal: () => void;
  onOpenWelcomeModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  target,
  activeCredential,
  onOpenNewTargetModal,
  onOpenNmapModal,
  onOpenResetModal,
}) => {
  const {
    activeView,
    setActiveView,
    isStreamerMode,
    toggleStreamerMode,
    learnMode,
    toggleLearnMode,
    experienceLevel,
    setExperienceLevel,
    isSidebarOpen,
    toggleSidebar,
  } = useTargetStore();

  const getShellBadge = () => {
    const shell = target.shellState;
    if (!shell?.hasShell) {
      return {
        label: 'No Shell Access',
        color: 'bg-slate-900 text-rose-400 border-rose-900/60',
        dot: 'bg-rose-500',
        icon: ShieldAlert,
      };
    }
    if (shell.privilegeLevel === 'root' || shell.privilegeLevel === 'system') {
      return {
        label: `${shell.privilegeLevel === 'root' ? 'ROOT' : 'SYSTEM'} ACCESS`,
        color: 'bg-gold-950 text-gold-300 border-gold-700 shadow-cyber-sm',
        dot: 'bg-gold-400',
        icon: ShieldCheck,
      };
    }
    return {
      label: `User Shell (${shell.user || 'unprivileged'})`,
      color: 'bg-amber-950 text-amber-300 border-amber-700',
      dot: 'bg-amber-400',
      icon: Shield,
    };
  };

  const shellMeta = getShellBadge();

  // Calculate overall target progress across all applicable playbooks
  const applicablePlaybooks = PLAYBOOKS.filter((p) => {
    if (p.requires_shell) return target.shellState?.hasShell;
    return p.port_triggers.some((port) => target.openPorts.includes(port));
  });

  const totalSteps = applicablePlaybooks.reduce(
    (acc, p) => acc + p.steps.length,
    0
  );
  const completedMap = target.completedSteps || {};
  const completedStepsCount = Object.keys(completedMap).filter(
    (sId) => completedMap[sId] === 'completed'
  ).length;

  const progressPercentage =
    totalSteps > 0 ? Math.min(100, Math.round((completedStepsCount / totalSteps) * 100)) : 0;

  return (
    <header className="border-b border-[#242a33] bg-[#0c0f14]/85 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl w-full mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
      {/* Left Target Info & Sidebar Toggle */}
      <div className="flex items-center gap-3">
        {!isSidebarOpen && activeView !== 'methodology' && (
          <button
            type="button"
            onClick={toggleSidebar}
            title="Expand Sidebar"
            className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-gold-400 hover:border-gold-500/50 transition-all shadow-cyber-sm"
          >
            <PanelLeftOpen className="w-5 h-5" />
          </button>
        )}

        <div className="p-2 rounded-lg bg-[#191d24] border border-[#242a33] text-[#9aa3af]">
          <Server className="w-5 h-5" />
        </div>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-semibold text-sm text-[#e7e9ee] tracking-tight">
              {target.name}
            </h1>
            <span className="text-xs text-[#9aa3af] mono">
              {target.ipOrHostname}
            </span>
          </div>

          <div className="flex items-center gap-2 mt-0.5 text-xs text-[#6b7280]">
            {target.domain && (
              <span className="flex items-center gap-1">
                <Globe className="w-3 h-3" />
                <span>{target.domain}</span>
              </span>
            )}

            {/* OS */}
            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#191d24] text-[#9aa3af] border border-[#242a33] uppercase tracking-wide">
              {target.os}
            </span>
          </div>
        </div>
      </div>

      {/* Quick View Switcher Navigation */}
      <div className="bg-[#14171d] border border-[#242a33] p-1 rounded-lg flex items-center text-xs">
        {[
          { view: 'roadmap' as ActiveView, icon: Compass, label: 'Roadmap', title: 'Switch to Target Roadmap view' },
          { view: 'methodology' as ActiveView, icon: FileSpreadsheet, label: 'Methodology', title: 'Switch to 15-Phase Field Methodology Cheatsheet' },
          { view: 'playbook' as ActiveView, icon: Layers, label: 'Playbooks', title: 'Switch to Service & Exploit Playbooks' },
        ].map(({ view, icon: Icon, label, title }) => (
          <button
            key={view}
            type="button"
            onClick={() => setActiveView(view)}
            className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 font-medium ${
              activeView === view
                ? 'bg-[#1f242c] text-[#e7e9ee] shadow-sm'
                : 'text-[#9aa3af] hover:text-[#e7e9ee]'
            }`}
            title={title}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Center & Right Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* DETAIL / EXPERIENCE LEVEL SELECTOR */}
        <div className="bg-[#14171d] border border-[#242a33] p-1 rounded-lg flex items-center text-[11px]">
          {[
            { level: 'beginner' as const, label: 'Beginner', dot: 'bg-[#3fb950]', title: 'Beginner Mode: Full explanations, if-success/if-failure guidance, expected output, and pitfalls' },
            { level: 'intermediate' as const, label: 'Intermediate', dot: 'bg-[#d29922]', title: 'Intermediate Mode: Commands, purpose, and common pitfalls (Hides repetitive if-success/if-failure boxes)' },
            { level: 'advanced' as const, label: 'Pro', dot: 'bg-[#f85149]', title: 'Pro / Fast Mode: High-density commands only with 1-click copy' },
          ].map(({ level, label, dot, title }) => (
            <button
              key={level}
              type="button"
              onClick={() => setExperienceLevel(level)}
              className={`px-2.5 py-1.5 rounded-md transition-colors flex items-center gap-1.5 font-medium ${
                experienceLevel === level
                  ? 'bg-[#1f242c] text-[#e7e9ee] shadow-sm'
                  : 'text-[#9aa3af] hover:text-[#e7e9ee]'
              }`}
              title={title}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Right: Shell Status, Active Cred, Streamer Mode, Progress, Actions */}
        <div className="flex items-center gap-2.5 flex-wrap justify-between lg:justify-end">
          {/* Learn Mode Toggle */}
          <button
            type="button"
            onClick={toggleLearnMode}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              learnMode
                ? 'bg-[#1f242c] text-[#e0c67e] border-[#30373f]'
                : 'bg-transparent text-[#9aa3af] border-[#242a33] hover:text-[#e7e9ee] hover:bg-[#191d24]'
            }`}
            title={learnMode ? 'Learn mode ON: showing why each step works and what defenders see' : 'Learn mode OFF: click to show teaching notes on steps'}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{learnMode ? 'Learn: ON' : 'Learn'}</span>
          </button>

          {/* Streamer / Censor Mode Toggle */}
          <button
            type="button"
            onClick={toggleStreamerMode}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isStreamerMode
                ? 'bg-[#1f242c] text-[#c4b5fd] border-[#30373f]'
                : 'bg-transparent text-[#9aa3af] border-[#242a33] hover:text-[#e7e9ee] hover:bg-[#191d24]'
            }`}
            title={isStreamerMode ? 'Streamer Mode ON: Sensitive credentials are masked (Click to show)' : 'Streamer Mode OFF: Click to mask sensitive secrets'}
          >
            {isStreamerMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isStreamerMode ? 'Censor ON' : 'Censor'}</span>
          </button>

          {/* Shell Status Pill */}
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#242a33] bg-[#14171d] text-[#9aa3af]"
          >
            <span className={`w-2 h-2 rounded-full ${shellMeta.dot}`} />
            <span>{shellMeta.label}</span>
          </div>

          {/* Active Credential Pill */}
          {activeCredential && (
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#14171d] text-[#e0c67e] border border-[#242a33]"
              title="Active credential used for command interpolation"
            >
              <Key className="w-3 h-3" />
              <span className="mono">{activeCredential.username}</span>
            </div>
          )}

          {/* Target Progress Pill */}
          <div className="flex items-center gap-2 bg-[#14171d] border border-[#242a33] px-3 py-1.5 rounded-lg text-xs">
            <span className="text-[#6b7280]">Progress</span>
            <span className="text-[#e7e9ee] font-semibold mono">
              {completedStepsCount}/{totalSteps} · {progressPercentage}%
            </span>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenNmapModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#9aa3af] bg-transparent hover:bg-[#191d24] hover:text-[#e7e9ee] border border-[#242a33] font-medium transition-colors"
              title="Import Nmap scan results to update open ports"
            >
              <Server className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Import Nmap</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewTargetModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#141008] bg-[#d4a94e] hover:bg-[#e0c67e] font-semibold transition-colors"
              title="Create new target engagement"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Target</span>
            </button>
            <button
              type="button"
              onClick={onOpenResetModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#9aa3af] hover:text-[#f85149] bg-transparent hover:bg-[#191d24] border border-[#242a33] transition-colors font-medium"
              title="Start fresh and clear out old engagement data"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Start Fresh</span>
            </button>
          </div>
        </div>
      </div>
      </div>
    </header>
  );
};
