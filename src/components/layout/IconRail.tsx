'use client';

import React, { useState } from 'react';
import {
  Compass,
  Crosshair,
  Key,
  Gem,
  Terminal,
  FileText,
  Plus,
  Trash2,
  Edit2,
  ChevronRight,
  ChevronLeft,
  Layers,
  Network,
  BookOpen,
  RotateCcw,
  FileSpreadsheet,
  LayoutGrid,
  Zap,
  Library,
} from 'lucide-react';
import { Target, ActiveView } from '@/types';
import { useTargetStore } from '@/store/useTargetStore';
import { PLAYBOOKS } from '@/lib/playbooks';

interface IconRailProps {
  target: Target | null;
  onOpenTargetModal: (targetToEdit?: Target) => void;
  onOpenNmapModal: () => void;
  onOpenResetModal?: () => void;
}

const COMMON_PORT_LIST = [
  { port: 21, name: 'FTP' }, { port: 22, name: 'SSH' }, { port: 25, name: 'SMTP' },
  { port: 53, name: 'DNS' }, { port: 69, name: 'TFTP' }, { port: 79, name: 'Finger' },
  { port: 80, name: 'HTTP' }, { port: 88, name: 'Kerberos' }, { port: 110, name: 'POP3' },
  { port: 111, name: 'RPC/NFS' }, { port: 139, name: 'NetBIOS' }, { port: 143, name: 'IMAP' },
  { port: 161, name: 'SNMP' }, { port: 389, name: 'LDAP' }, { port: 443, name: 'HTTPS' },
  { port: 445, name: 'SMB' }, { port: 623, name: 'IPMI' }, { port: 873, name: 'Rsync' },
  { port: 1433, name: 'MSSQL' }, { port: 1521, name: 'Oracle' }, { port: 2049, name: 'NFS' },
  { port: 3306, name: 'MySQL' }, { port: 3389, name: 'RDP' }, { port: 5985, name: 'WinRM' },
  { port: 6379, name: 'Redis' }, { port: 8080, name: 'HTTP-Alt' },
];

type Drawer = 'services' | 'playbooks' | null;

interface RailButtonProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  accent?: 'gold' | 'cyan' | 'rose';
}

const RailButton: React.FC<RailButtonProps> = ({ icon, label, active, onClick, accent = 'gold' }) => {
  const activeCls =
    accent === 'cyan'
      ? 'text-cyan-300 bg-cyan-500/8 border-cyan-400'
      : accent === 'rose'
      ? 'text-rose-300 bg-rose-500/8 border-rose-400'
      : 'text-gold-300 bg-gold-500/8 border-gold-400';
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`w-full flex flex-col items-center gap-1 py-2 border-l-2 transition-colors ${
        active ? activeCls : 'text-slate-500 border-transparent hover:text-slate-200 hover:bg-slate-800/40'
      }`}
    >
      <span className="w-5 h-5 grid place-items-center">{icon}</span>
      <span className="text-[9px] font-mono leading-none">{label}</span>
    </button>
  );
};

export const IconRail: React.FC<IconRailProps> = ({
  target,
  onOpenTargetModal,
  onOpenNmapModal,
  onOpenResetModal,
}) => {
  const {
    targets,
    activeTargetId,
    switchTarget,
    deleteTarget,
    activePlaybookId,
    setActivePlaybookId,
    activeView,
    setActiveView,
    togglePort,
    updateTarget,
  } = useTargetStore();

  const [drawer, setDrawer] = useState<Drawer>('services');
  const [quickPortInput, setQuickPortInput] = useState('');
  const targetList = Object.values(targets);

  const go = (view: ActiveView) => {
    setActiveView(view);
    setDrawer(null);
  };

  const toggleDrawer = (d: Drawer) => setDrawer((cur) => (cur === d ? null : d));

  const handleQuickAddPort = () => {
    if (!target) return;
    const num = parseInt(quickPortInput.trim(), 10);
    if (!isNaN(num) && num > 0 && num <= 65535) {
      if (!target.openPorts.includes(num)) {
        const newPorts = [...target.openPorts, num].sort((a, b) => a - b);
        const newServices = { ...(target.portServices || {}) };
        if (!newServices[num]) newServices[num] = num === 443 || num === 8443 ? 'https' : 'http';
        updateTarget(target.id, { openPorts: newPorts, portServices: newServices });
      }
      setQuickPortInput('');
    }
  };

  const portItems = (() => {
    const portMap = new Map<number, string>();
    COMMON_PORT_LIST.forEach((p) => portMap.set(p.port, p.name));
    target?.openPorts?.forEach((p) => {
      if (!portMap.has(p)) portMap.set(p, (target.portServices?.[p] || 'custom').toUpperCase());
    });
    return Array.from(portMap.entries()).map(([port, name]) => ({ port, name })).sort((a, b) => a.port - b.port);
  })();

  return (
    <div className="flex shrink-0 border-r border-slate-800">
      {/* Icon Rail */}
      <nav className="w-16 bg-[#080d1a] flex flex-col items-stretch py-2 h-auto lg:h-screen">
        {/* Brand */}
        <button
          type="button"
          onClick={() => go('roadmap')}
          title="Pathfinder"
          className="mx-auto mb-2 w-9 h-9 rounded-xl bg-slate-900 border border-gold-500/40 grid place-items-center text-gold-300"
        >
          <Compass className="w-5 h-5" />
        </button>

        <div className="flex-1 overflow-y-auto">
          <RailButton icon={<LayoutGrid className="w-5 h-5" />} label="Board" active={activeView === 'roadmap' || activeView === 'graph'} onClick={() => go('roadmap')} />
          <RailButton icon={<Network className="w-5 h-5" />} label="Services" active={drawer === 'services'} onClick={() => toggleDrawer('services')} accent="cyan" />
          <RailButton icon={<Layers className="w-5 h-5" />} label="Plays" active={drawer === 'playbooks' || activeView === 'playbook'} onClick={() => toggleDrawer('playbooks')} />
          <RailButton icon={<FileSpreadsheet className="w-5 h-5" />} label="Method" active={activeView === 'methodology'} onClick={() => go('methodology')} />
          <RailButton icon={<BookOpen className="w-5 h-5" />} label="Manual" active={activeView === 'knowledge'} onClick={() => go('knowledge')} />
          <RailButton icon={<Library className="w-5 h-5" />} label="Library" active={activeView === 'library'} onClick={() => go('library')} accent="cyan" />
          <RailButton icon={<Key className="w-5 h-5" />} label="Creds" active={activeView === 'credentials'} onClick={() => go('credentials')} accent="cyan" />
          <RailButton icon={<Gem className="w-5 h-5" />} label="Loot" active={activeView === 'loot'} onClick={() => go('loot')} />
          <RailButton icon={<Terminal className="w-5 h-5" />} label="Shell" active={activeView === 'shell'} onClick={() => go('shell')} accent="cyan" />
          <RailButton icon={<FileText className="w-5 h-5" />} label="Notes" active={activeView === 'notes'} onClick={() => go('notes')} />
        </div>

        {/* Bottom actions */}
        <div className="border-t border-slate-800 pt-1">
          <RailButton icon={<Plus className="w-5 h-5" />} label="New" active={false} onClick={() => onOpenTargetModal()} />
          <RailButton icon={<Zap className="w-5 h-5" />} label="Nmap" active={false} onClick={onOpenNmapModal} accent="cyan" />
          {onOpenResetModal && (
            <RailButton icon={<RotateCcw className="w-5 h-5" />} label="Reset" active={false} onClick={onOpenResetModal} accent="rose" />
          )}
        </div>
      </nav>

      {/* Contextual Drawer */}
      {drawer && (
        <aside className="w-64 bg-[#0a0f1c] border-l border-slate-800 flex flex-col h-auto lg:h-screen">
          {/* Drawer header + target selector */}
          <div className="p-3 border-b border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
                {drawer === 'services' ? 'Open Services' : 'Service Playbooks'}
              </span>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                className="p-1 rounded text-slate-500 hover:text-slate-200"
                title="Collapse panel"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {target ? (
              <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs font-mono">
                <select
                  value={activeTargetId || ''}
                  onChange={(e) => switchTarget(e.target.value)}
                  className="bg-transparent text-slate-200 font-bold focus:outline-none w-full cursor-pointer"
                >
                  {targetList.map((t) => (
                    <option key={t.id} value={t.id} className="bg-slate-900 text-slate-200">
                      {t.name} ({t.ipOrHostname})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1 ml-2">
                  <button type="button" onClick={() => onOpenTargetModal(target)} className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded" title="Edit Target Details">
                    <Edit2 className="w-3 h-3" />
                  </button>
                  {targetList.length > 1 && (
                    <button type="button" onClick={() => deleteTarget(target.id)} className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded" title="Delete Target">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenTargetModal()}
                className="w-full py-2 px-3 rounded-lg border border-dashed border-slate-700 hover:border-gold-500 text-xs font-mono text-slate-400 hover:text-gold-300 text-center transition-colors"
              >
                + Create First Target
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {/* SERVICES: ports checklist */}
            {drawer === 'services' && target && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Crosshair className="w-3.5 h-3.5 text-gold-400" />
                    <span>{target.openPorts?.length || 0} active</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs font-mono">
                  {portItems.map((item) => {
                    const isOpen = target.openPorts?.includes(item.port);
                    const isCustom = !COMMON_PORT_LIST.some((cp) => cp.port === item.port);
                    return (
                      <button
                        key={item.port}
                        type="button"
                        onClick={() => togglePort(item.port)}
                        title={`Port ${item.port} (${item.name})`}
                        className={`px-2 py-1.5 rounded-lg border text-left flex items-center justify-between transition-all ${
                          isOpen
                            ? isCustom
                              ? 'bg-cyan-950/70 text-cyan-300 border-cyan-700/80 font-bold'
                              : 'bg-gold-950/70 text-gold-300 border-gold-700/80 font-bold'
                            : 'bg-slate-900/60 text-slate-400 border-slate-800/80 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        <span className="truncate">{item.port} {item.name}</span>
                        <span className={`w-1.5 h-1.5 rounded-full ${isOpen ? (isCustom ? 'bg-cyan-400' : 'bg-gold-400') : 'bg-slate-700'}`} />
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="number"
                    placeholder="+ Port (e.g. 8978)"
                    value={quickPortInput}
                    onChange={(e) => setQuickPortInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleQuickAddPort(); } }}
                    className="flex-1 bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-cyan-500 placeholder:text-slate-600"
                  />
                  <button type="button" onClick={handleQuickAddPort} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-mono border border-slate-700 font-semibold">+ Add</button>
                </div>
              </div>
            )}

            {drawer === 'services' && !target && (
              <p className="text-[11px] font-mono text-slate-500">Create a target to toggle discovered services.</p>
            )}

            {/* PLAYBOOKS list */}
            {drawer === 'playbooks' && (
              <div className="space-y-1 font-mono text-xs">
                {PLAYBOOKS.map((playbook) => {
                  const isSelected = activeView === 'playbook' && activePlaybookId === playbook.id;
                  const isPortTriggered = target?.openPorts && playbook.port_triggers.some((p) => target.openPorts.includes(p));
                  const isShellTriggered = playbook.requires_shell && target?.shellState?.hasShell;
                  const isApplicable = isPortTriggered || isShellTriggered;
                  const completedMap = target?.completedSteps || {};
                  const completedCount = playbook.steps.filter((s) => completedMap[s.id] === 'completed').length;
                  const totalSteps = playbook.steps.length;
                  return (
                    <button
                      key={playbook.id}
                      type="button"
                      onClick={() => setActivePlaybookId(playbook.id)}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                        isSelected
                          ? 'bg-slate-800 text-slate-100 border-gold-500 shadow-cyber-sm font-semibold'
                          : isApplicable
                          ? 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700 hover:bg-slate-800/60'
                          : 'bg-slate-950/40 text-slate-500 border-slate-800/40 hover:text-slate-400 hover:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${isApplicable ? 'bg-gold-400' : 'bg-slate-700'}`} />
                        <span className="truncate">{playbook.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${completedCount === totalSteps && totalSteps > 0 ? 'bg-gold-950 text-gold-300 border-gold-800 font-bold' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>
                          {completedCount}/{totalSteps}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-2.5 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex items-center justify-between bg-[#060a14]">
            <span>Offline Guide</span>
            <span className="text-gold-500/80">LocalStorage</span>
          </div>
        </aside>
      )}
    </div>
  );
};
