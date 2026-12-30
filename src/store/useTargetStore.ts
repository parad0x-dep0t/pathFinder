import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  Target,
  Credential,
  ShellState,
  StepStatus,
  ActiveView,
  TargetOS,
  PrivilegeLevel,
  ExperienceLevel,
  Finding,
  MethodologyItemStatus,
  MethodologyPhase,
  CtfPlatform,
  Difficulty,
} from '@/types';

interface TargetStoreState {
  targets: Record<string, Target>;
  activeTargetId: string | null;
  activeCredentialId: string | null;
  activePlaybookId: string;
  activeView: ActiveView;
  searchFilter: string;
  isStreamerMode: boolean;
  experienceLevel: ExperienceLevel;
  isSidebarOpen: boolean;
  learnMode: boolean;

  // Workspace-level fallback state for standalone cheatsheet mode
  workspaceMethodologyProgress: Record<string, MethodologyItemStatus>;
  workspaceMethodologyNotes: Record<string, string>;
  workspaceFindings: Finding[];
  customMethodologyData: MethodologyPhase[] | null;

  // Actions
  setExperienceLevel: (level: ExperienceLevel) => void;
  toggleStreamerMode: () => void;
  toggleLearnMode: () => void;
  toggleSidebar: () => void;
  setSidebarOpen: (isOpen: boolean) => void;

  // CTF Mode actions
  setBoxMeta: (updates: { platform?: CtfPlatform; difficulty?: Difficulty }) => void;
  toggleTimer: () => void;
  resetTimer: () => void;
  setFlag: (which: 'user' | 'root', captured: boolean, value?: string) => void;
  createTarget: (data: {
    name: string;
    ipOrHostname: string;
    os: TargetOS;
    domain?: string;
    openPorts?: number[];
    portServices?: Record<number, string>;
  }) => string;
  updateTarget: (id: string, updates: Partial<Target>) => void;
  deleteTarget: (id: string) => void;
  switchTarget: (id: string) => void;

  togglePort: (port: number) => void;
  setOpenPorts: (ports: number[]) => void;
  setStepStatus: (stepId: string, status: StepStatus) => void;

  // Findings Actions
  addFinding: (finding: Omit<Finding, 'id' | 'createdAt'>) => string;
  removeFinding: (id: string) => void;
  toggleFinding: (type: string, title: string) => void;

  // Methodology Actions
  setMethodologyStatus: (itemId: string, status: MethodologyItemStatus) => void;
  setMethodologyNote: (itemId: string, note: string) => void;
  resetMethodologyProgress: () => void;
  setCustomMethodology: (data: MethodologyPhase[] | null) => void;

  addCredential: (cred: Omit<Credential, 'id'>) => string;
  updateCredential: (id: string, cred: Partial<Credential>) => void;
  updateCredentialValidation: (id: string, service: string, isValid: boolean) => void;
  deleteCredential: (id: string) => void;
  setActiveCredentialId: (id: string | null) => void;

  updateShellState: (shellState: Partial<ShellState>) => void;

  updateNotes: (notes: string) => void;
  setActiveView: (view: ActiveView) => void;
  setActivePlaybookId: (playbookId: string) => void;
  setSearchFilter: (filter: string) => void;
  resetAllData: () => void;
}

export const useTargetStore = create<TargetStoreState>()(
  persist(
    (set, get) => ({
      targets: {},
      activeTargetId: null,
      activeCredentialId: null,
      activePlaybookId: 'smb',
      activeView: 'roadmap',
      searchFilter: '',
      isStreamerMode: false,
      experienceLevel: 'beginner',
      isSidebarOpen: true,
      learnMode: false,

      workspaceMethodologyProgress: {},
      workspaceMethodologyNotes: {},
      workspaceFindings: [],
      customMethodologyData: null,

      setExperienceLevel: (experienceLevel) => set({ experienceLevel }),
      toggleStreamerMode: () => set((state) => ({ isStreamerMode: !state.isStreamerMode })),
      toggleLearnMode: () => set((state) => ({ learnMode: !state.learnMode })),
      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      setSidebarOpen: (isSidebarOpen) => set({ isSidebarOpen }),

      setBoxMeta: (updates) => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;
        const current = targets[activeTargetId].ctf || {};
        get().updateTarget(activeTargetId, { ctf: { ...current, ...updates } });
      },

      toggleTimer: () => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;
        const ctf = targets[activeTargetId].ctf || {};
        const timer = ctf.timer || { running: false, startedAt: null, accumulatedMs: 0 };
        let nextTimer;
        if (timer.running && timer.startedAt) {
          // Pause: bank the elapsed time
          const elapsed = Date.now() - timer.startedAt;
          nextTimer = {
            running: false,
            startedAt: null,
            accumulatedMs: timer.accumulatedMs + elapsed,
          };
        } else {
          // Start
          nextTimer = {
            running: true,
            startedAt: Date.now(),
            accumulatedMs: timer.accumulatedMs || 0,
          };
        }
        get().updateTarget(activeTargetId, { ctf: { ...ctf, timer: nextTimer } });
      },

      resetTimer: () => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;
        const ctf = targets[activeTargetId].ctf || {};
        get().updateTarget(activeTargetId, {
          ctf: { ...ctf, timer: { running: false, startedAt: null, accumulatedMs: 0 } },
        });
      },

      setFlag: (which, captured, value) => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;
        const ctf = targets[activeTargetId].ctf || {};
        const flag = {
          captured,
          value: value !== undefined ? value : which === 'user' ? ctf.userFlag?.value : ctf.rootFlag?.value,
          capturedAt: captured ? new Date().toISOString() : undefined,
        };
        get().updateTarget(activeTargetId, {
          ctf: { ...ctf, [which === 'user' ? 'userFlag' : 'rootFlag']: flag },
        });
      },

      createTarget: ({ name, ipOrHostname, os, domain = '', openPorts = [], portServices = {} }) => {
        const id = `target-${Date.now()}`;
        const newTarget: Target = {
          id,
          name,
          ipOrHostname,
          os,
          domain,
          openPorts,
          portServices,
          credentials: [],
          findings: [],
          methodologyProgress: {},
          methodologyNotes: {},
          reRunRecommended: [],
          ctf: {
            platform: '',
            difficulty: '',
            userFlag: { captured: false },
            rootFlag: { captured: false },
            timer: { running: false, startedAt: null, accumulatedMs: 0 },
          },
          shellState: {
            hasShell: false,
            user: '',
            groups: [],
            privilegeLevel: 'unprivileged',
          },
          completedSteps: {},
          notes: `# Target Notes - ${name}\n- IP/Host: \`${ipOrHostname}\`\n- Created: ${new Date().toLocaleDateString()}\n`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Auto-select first matching playbook
        let defaultPlaybook = get().activePlaybookId;
        const isHttpService = Object.values(portServices).some(s => s.toLowerCase() === 'http' || s.toLowerCase() === 'https');
        if (openPorts.includes(80) || openPorts.includes(443) || openPorts.includes(8080) || isHttpService) {
          defaultPlaybook = 'http';
        } else if (openPorts.includes(445) || openPorts.includes(139) || Object.values(portServices).includes('smb')) {
          defaultPlaybook = 'smb';
        } else if (openPorts.includes(88) || Object.values(portServices).includes('kerberos')) {
          defaultPlaybook = 'kerberos';
        } else if (openPorts.includes(22) || Object.values(portServices).includes('ssh')) {
          defaultPlaybook = 'ssh';
        } else if (openPorts.length > 0) {
          defaultPlaybook = 'unknown-service';
        }

        set((state) => ({
          targets: { ...state.targets, [id]: newTarget },
          activeTargetId: id,
          activeCredentialId: null,
          activePlaybookId: defaultPlaybook,
          activeView: 'roadmap',
        }));

        return id;
      },

      updateTarget: (id, updates) => {
        set((state) => {
          const existing = state.targets[id];
          if (!existing) return state;
          return {
            targets: {
              ...state.targets,
              [id]: {
                ...existing,
                ...updates,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },

      deleteTarget: (id) => {
        set((state) => {
          const newTargets = { ...state.targets };
          delete newTargets[id];
          const remainingIds = Object.keys(newTargets);
          const nextActiveId =
            state.activeTargetId === id
              ? remainingIds.length > 0
                ? remainingIds[0]
                : null
              : state.activeTargetId;

          return {
            targets: newTargets,
            activeTargetId: nextActiveId,
          };
        });
      },

      switchTarget: (id) => {
        set((state) => {
          const target = state.targets[id];
          const firstCredId = target?.credentials?.[0]?.id || null;
          return {
            activeTargetId: id,
            activeCredentialId: firstCredId,
          };
        });
      },

      togglePort: (port) => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;

        const currentPorts = targets[activeTargetId].openPorts || [];
        const newPorts = currentPorts.includes(port)
          ? currentPorts.filter((p) => p !== port)
          : [...currentPorts, port].sort((a, b) => a - b);

        get().updateTarget(activeTargetId, { openPorts: newPorts });
      },

      setOpenPorts: (ports) => {
        const { activeTargetId } = get();
        if (!activeTargetId) return;
        get().updateTarget(activeTargetId, { openPorts: ports.sort((a, b) => a - b) });
      },

      setStepStatus: (stepId, status) => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;

        const currentCompleted = targets[activeTargetId].completedSteps || {};
        get().updateTarget(activeTargetId, {
          completedSteps: {
            ...currentCompleted,
            [stepId]: status,
          },
        });
      },

      addFinding: (finding) => {
        const id = `finding-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const newFinding: Finding = {
          ...finding,
          id,
          createdAt: new Date().toISOString(),
        };

        const { activeTargetId, targets, workspaceFindings } = get();
        if (activeTargetId && targets[activeTargetId]) {
          const current = targets[activeTargetId].findings || [];
          get().updateTarget(activeTargetId, {
            findings: [...current, newFinding],
          });
        } else {
          set({ workspaceFindings: [...workspaceFindings, newFinding] });
        }
        return id;
      },

      removeFinding: (id) => {
        const { activeTargetId, targets, workspaceFindings } = get();
        if (activeTargetId && targets[activeTargetId]) {
          const current = targets[activeTargetId].findings || [];
          get().updateTarget(activeTargetId, {
            findings: current.filter((f) => f.id !== id),
          });
        } else {
          set({ workspaceFindings: workspaceFindings.filter((f) => f.id !== id) });
        }
      },

      toggleFinding: (type, title) => {
        const { activeTargetId, targets, workspaceFindings } = get();
        const activeFindings = activeTargetId && targets[activeTargetId]
          ? targets[activeTargetId].findings || []
          : workspaceFindings;

        const existing = activeFindings.find((f) => f.type.toLowerCase() === type.toLowerCase());
        if (existing) {
          get().removeFinding(existing.id);
        } else {
          get().addFinding({
            type,
            title,
            status: 'confirmed',
            hostId: activeTargetId || undefined,
          });
        }
      },

      setMethodologyStatus: (itemId, status) => {
        const { activeTargetId, targets, workspaceMethodologyProgress } = get();
        if (activeTargetId && targets[activeTargetId]) {
          const current = targets[activeTargetId].methodologyProgress || {};
          get().updateTarget(activeTargetId, {
            methodologyProgress: { ...current, [itemId]: status },
          });
        } else {
          set({
            workspaceMethodologyProgress: {
              ...workspaceMethodologyProgress,
              [itemId]: status,
            },
          });
        }
      },

      setMethodologyNote: (itemId, note) => {
        const { activeTargetId, targets, workspaceMethodologyNotes } = get();
        if (activeTargetId && targets[activeTargetId]) {
          const current = targets[activeTargetId].methodologyNotes || {};
          get().updateTarget(activeTargetId, {
            methodologyNotes: { ...current, [itemId]: note },
          });
        } else {
          set({
            workspaceMethodologyNotes: {
              ...workspaceMethodologyNotes,
              [itemId]: note,
            },
          });
        }
      },

      resetMethodologyProgress: () => {
        const { activeTargetId, targets } = get();
        if (activeTargetId && targets[activeTargetId]) {
          get().updateTarget(activeTargetId, {
            methodologyProgress: {},
            reRunRecommended: [],
          });
        }
        set({ workspaceMethodologyProgress: {} });
      },

      setCustomMethodology: (data) => {
        set({ customMethodologyData: data });
      },

      addCredential: (cred) => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return '';

        const credId = `cred-${Date.now()}`;
        const newCred: Credential = { ...cred, id: credId };
        const currentCreds = targets[activeTargetId].credentials || [];

        get().updateTarget(activeTargetId, {
          credentials: [...currentCreds, newCred],
        });

        // Set as active if none selected
        if (!get().activeCredentialId) {
          set({ activeCredentialId: credId });
        }

        return credId;
      },

      updateCredential: (id, updates) => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;

        const currentCreds = targets[activeTargetId].credentials || [];
        const newCreds = currentCreds.map((c) =>
          c.id === id ? { ...c, ...updates } : c
        );

        get().updateTarget(activeTargetId, { credentials: newCreds });
      },

      updateCredentialValidation: (id, service, isValid) => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;

        const currentCreds = targets[activeTargetId].credentials || [];
        const newCreds = currentCreds.map((c) => {
          if (c.id !== id) return c;
          const currentValidated = c.validatedAgainst || [];
          const newValidated = isValid
            ? Array.from(new Set([...currentValidated, service.toLowerCase()]))
            : currentValidated.filter((s) => s.toLowerCase() !== service.toLowerCase());
          return { ...c, validatedAgainst: newValidated };
        });

        get().updateTarget(activeTargetId, { credentials: newCreds });
      },

      deleteCredential: (id) => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;

        const currentCreds = targets[activeTargetId].credentials || [];
        const newCreds = currentCreds.filter((c) => c.id !== id);

        get().updateTarget(activeTargetId, { credentials: newCreds });

        if (get().activeCredentialId === id) {
          set({
            activeCredentialId: newCreds.length > 0 ? newCreds[0].id : null,
          });
        }
      },

      setActiveCredentialId: (id) => {
        set({ activeCredentialId: id });
      },

      updateShellState: (updates) => {
        const { activeTargetId, targets } = get();
        if (!activeTargetId || !targets[activeTargetId]) return;

        const currentShell = targets[activeTargetId].shellState || {
          hasShell: false,
          user: '',
          groups: [],
          privilegeLevel: 'unprivileged' as PrivilegeLevel,
        };

        get().updateTarget(activeTargetId, {
          shellState: {
            ...currentShell,
            ...updates,
          },
        });
      },

      updateNotes: (notes) => {
        const { activeTargetId } = get();
        if (!activeTargetId) return;
        get().updateTarget(activeTargetId, { notes });
      },

      setActiveView: (view) => set({ activeView: view }),
      setActivePlaybookId: (playbookId) => {
        set({ activePlaybookId: playbookId, activeView: 'playbook' });
      },
      setSearchFilter: (searchFilter) => set({ searchFilter }),

      resetAllData: () => {
        set({
          targets: {},
          activeTargetId: null,
          activeCredentialId: null,
          activePlaybookId: 'smb',
          activeView: 'roadmap',
          isStreamerMode: false,
          experienceLevel: 'beginner',
          learnMode: false,
          workspaceMethodologyProgress: {},
          workspaceMethodologyNotes: {},
          workspaceFindings: [],
          customMethodologyData: null,
        });
      },
    }),
    {
      name: 'pathfinder-workspace-clean-v2',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
