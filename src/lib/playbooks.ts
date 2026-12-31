import { Playbook, PlaybookStep, StepPhase, TargetOS } from '@/types';
import { PLAYBOOKS as UNIFIED_PLAYBOOKS } from '@/lib/techniques.generated';
import type { Technique, TechniquePhase } from '@/content/schema';

/**
 * Legacy playbook API, now an adapter over the unified content library
 * (src/lib/techniques.generated.ts). Service-kind playbooks are projected back
 * into the historical Playbook/PlaybookStep shape so existing views keep working
 * while there is a single source of truth in content/.
 */

const categoryOrder: Record<string, number> = {
  network: 1,
  web: 2,
  ad: 3,
  privesc: 4,
  'post-exploitation': 5,
  passwords: 6,
};

// Unified phase -> legacy StepPhase (service playbooks only ever use these five).
const PHASE_TO_STEP: Record<TechniquePhase, StepPhase> = {
  recon: 'reconnaissance',
  enumeration: 'enumeration',
  foothold: 'exploitation',
  credentials: 'exploitation',
  privesc: 'privesc',
  lateral: 'post-exploitation',
  'post-exploitation': 'post-exploitation',
  reporting: 'post-exploitation',
};

function toStep(t: Technique): PlaybookStep {
  return {
    id: t.id,
    title: t.title,
    phase: PHASE_TO_STEP[t.phase],
    purpose: t.purpose || '',
    command: t.commands[0]?.cmd || '',
    expected_output: t.expectedOutput || [],
    common_mistakes: t.commonMistakes || [],
    ...(t.ifSuccess ? { if_success: t.ifSuccess } : {}),
    ...(t.ifFailure ? { if_failure: t.ifFailure } : {}),
    ...(t.references ? { references: t.references } : {}),
  };
}

function toPlaybook(p: (typeof UNIFIED_PLAYBOOKS)[number]): Playbook {
  const os = p.triggers.os?.[0] as TargetOS | undefined;
  return {
    id: p.id,
    name: p.title,
    category: (p.category || 'network') as Playbook['category'],
    description: p.description || '',
    port_triggers: p.triggers.ports || [],
    ...(p.triggers.services ? { service_triggers: p.triggers.services } : {}),
    ...(p.triggers.requiresShell ? { requires_shell: true } : {}),
    ...(os ? { target_os: os } : {}),
    tags: p.tags || [],
    steps: p.techniques.map(toStep),
  };
}

function sortPlaybooks(list: Playbook[]): Playbook[] {
  return [...list].sort((a, b) => {
    const catA = categoryOrder[a.category] || 99;
    const catB = categoryOrder[b.category] || 99;
    if (catA !== catB) return catA - catB;

    // For network services, sort by lowest port number
    const minPortA = a.port_triggers && a.port_triggers.length > 0 ? Math.min(...a.port_triggers) : 99999;
    const minPortB = b.port_triggers && b.port_triggers.length > 0 ? Math.min(...b.port_triggers) : 99999;
    if (minPortA !== minPortB) return minPortA - minPortB;

    return a.name.localeCompare(b.name);
  });
}

const RECONSTRUCTED: Playbook[] = UNIFIED_PLAYBOOKS.filter((p) => p.kind === 'service').map(toPlaybook);

export const PLAYBOOKS: Playbook[] = sortPlaybooks(RECONSTRUCTED);

export function getPlaybookById(id: string): Playbook | undefined {
  return PLAYBOOKS.find((p) => p.id === id);
}

export function getPlaybooksForTarget(
  openPorts: number[],
  hasShell: boolean,
  os: string,
  portServices?: Record<number, string>
): Playbook[] {
  const serviceList = portServices ? Object.values(portServices).map((s) => s.toLowerCase()) : [];

  const filtered = PLAYBOOKS.filter((playbook) => {
    // If it's a password cracking guide, make it universally available
    if (playbook.category === 'passwords') return true;

    if (playbook.requires_shell) {
      if (!hasShell) return false;
      if (playbook.target_os && playbook.target_os !== os) return false;
      return true;
    }

    // 1. Port triggers match
    const portMatch = playbook.port_triggers.some((port) => openPorts.includes(port));
    if (portMatch) return true;

    // 2. Service triggers match (e.g. port 8978 mapped to 'http')
    if (playbook.service_triggers && playbook.service_triggers.length > 0) {
      const serviceMatch = playbook.service_triggers.some((st) =>
        serviceList.includes(st.toLowerCase())
      );
      if (serviceMatch) return true;
    }

    // 3. Category match fallback if service mapped
    if (playbook.category === 'web' && serviceList.some((s) => s.includes('http') || s.includes('web'))) {
      return true;
    }

    // 4. Unknown port triage playbook trigger
    if (
      playbook.id === 'unknown-service' &&
      openPorts.some(
        (p) =>
          portServices?.[p] === 'unknown' ||
          (![21, 22, 53, 80, 88, 123, 139, 389, 443, 445, 1433, 3389, 5985, 6379, 8080].includes(p) &&
            !['http', 'ssh', 'ftp', 'smb', 'ldap', 'mssql', 'winrm', 'redis', 'dns', 'kerberos', 'ntp'].includes(
              portServices?.[p] || ''
            ))
      )
    ) {
      return true;
    }

    return false;
  });

  return sortPlaybooks(filtered);
}
