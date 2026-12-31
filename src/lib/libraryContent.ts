/**
 * Unified READ surface for the Library view.
 *
 * Pathfinder has two authoritative content sources, each the single owner of its
 * domain (no duplication):
 *   - content/<service>/*.yaml  -> techniques.generated.ts  (service playbooks)
 *   - src/data/methodologyData.ts                           (the kill-chain methodology)
 *
 * The methodology is a richer phase->category->item graph that drives the
 * deterministic recommender, so it keeps its own type. This module projects both
 * sources into the flat `Technique` shape and merges them, so the Library can
 * browse everything in one place without copying methodology data.
 */
import { TECHNIQUES as SERVICE_TECHNIQUES, PLAYBOOKS as SERVICE_PLAYBOOKS } from '@/lib/techniques.generated';
import { getAllMethodologyPhases } from '@/data/methodologyData';
import type {
  MethodologyItem,
  MethodologyPhase,
  MethodologyCondition,
  MethodologyEnvironment,
} from '@/types/methodology';
import type {
  Technique,
  TechniquePhase,
  TechniqueCategory,
  TechniqueTriggers,
  TechniqueEnvironment,
} from '@/content/schema';

// Methodology phase id -> unified phase taxonomy (mirrors the compiler's mapping).
const PHASE_MAP: Record<string, TechniquePhase> = {
  'phase-00-prep': 'recon',
  'phase-01-host-discovery': 'recon',
  'phase-02-per-host': 'enumeration',
  'phase-03-foothold': 'foothold',
  'phase-04-cred-mgmt': 'credentials',
  'phase-05-ad-enum': 'enumeration',
  'phase-06-cred-attacks': 'credentials',
  'phase-07-win-foothold': 'foothold',
  'phase-08-win-privesc': 'privesc',
  'phase-09-post-exploit': 'post-exploitation',
  'phase-10-lateral-movement': 'lateral',
  'phase-11-pivoting': 'lateral',
  'phase-12-rerun-ad': 'enumeration',
  'phase-13-objective': 'post-exploitation',
  'phase-14-reporting': 'reporting',
};

function deriveCategory(envs?: MethodologyEnvironment[]): TechniqueCategory | undefined {
  if (!envs) return undefined;
  for (const c of ['ad', 'web', 'network'] as const) if (envs.includes(c)) return c;
  return undefined;
}

function mapTriggers(cond?: MethodologyCondition): TechniqueTriggers {
  if (!cond) return {};
  const t: TechniqueTriggers = {};
  if (cond.requiresPorts) t.ports = cond.requiresPorts;
  if (cond.requiresServices) t.services = cond.requiresServices;
  if (cond.requiresFindings) t.requiresFindings = cond.requiresFindings;
  if (cond.requiresAnyFindings) t.requiresAnyFindings = cond.requiresAnyFindings;
  if (cond.requiresCredentials) t.requiresCreds = true;
  if (cond.requiresDomainCredentials) t.requiresDomainCreds = true;
  if (cond.requiresShell) t.requiresShell = true;
  if (cond.requiresOs) t.os = cond.requiresOs;
  return t;
}

function itemToTechnique(item: MethodologyItem, phase: MethodologyPhase): Technique {
  return {
    id: item.id,
    title: item.title,
    phase: PHASE_MAP[phase.id] || 'enumeration',
    category: deriveCategory(item.environments),
    playbookId: phase.id,
    triggers: mapTriggers(item.conditions),
    commands: item.commands.map((c) => ({
      ...(c.title ? { title: c.title } : {}),
      cmd: c.command,
      ...(c.description ? { note: c.description } : {}),
    })),
    ...(item.possibleFindings && item.possibleFindings.length > 0
      ? { produces: item.possibleFindings.map((f) => ({ type: f.type, title: f.title })) }
      : {}),
    ...(item.priority ? { priority: item.priority } : {}),
    ...(item.environments ? { environments: item.environments as TechniqueEnvironment[] } : {}),
    ...(item.prerequisites && item.prerequisites.length > 0 ? { prerequisites: item.prerequisites } : {}),
    ...(item.purpose ? { purpose: item.purpose } : {}),
    ...(item.whatToLookFor && item.whatToLookFor.length > 0 ? { whatToLookFor: item.whatToLookFor } : {}),
    ...(item.tags && item.tags.length > 0 ? { tags: item.tags } : {}),
  };
}

const METHODOLOGY_TECHNIQUES: Technique[] = getAllMethodologyPhases().flatMap((phase) =>
  phase.categories.flatMap((cat) => cat.items.map((item) => itemToTechnique(item, phase)))
);

/** All techniques, both sources, projected into the flat Technique shape. */
export const ALL_TECHNIQUES: Technique[] = [...SERVICE_TECHNIQUES, ...METHODOLOGY_TECHNIQUES];

/** Collection id -> display title, for both service playbooks and methodology phases. */
export const COLLECTION_TITLES: Record<string, string> = {
  ...Object.fromEntries(SERVICE_PLAYBOOKS.map((p) => [p.id, p.title])),
  ...Object.fromEntries(getAllMethodologyPhases().map((ph) => [ph.id, ph.title])),
};

/** Total number of collections (service playbooks + methodology phases). */
export const COLLECTION_COUNT = SERVICE_PLAYBOOKS.length + getAllMethodologyPhases().length;
