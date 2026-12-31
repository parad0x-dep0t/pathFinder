/**
 * Unified content schema — the single source of truth for Pathfinder knowledge.
 *
 * A `Playbook` is a named collection of `Technique`s. There are two kinds:
 *   - kind: 'service'      → organised by protocol/app (FTP, SMB, Kerberos…)
 *   - kind: 'methodology'  → organised by kill-chain phase (Foothold, PrivEsc…)
 *
 * A `Technique` is the atomic, actionable unit: one objective, its commands, why
 * it works, what the defender sees, what it produces, and how it links to other
 * techniques. Every view (Library, recommender, attack graph, Learn-mode) is a
 * projection over this data — nothing is duplicated across content files.
 *
 * Long-form reference prose (checklists, field notes) is a separate `Guide`
 * type — see src/content/guide.ts — because it is reference material, not an
 * actionable unit.
 *
 * Content is authored as YAML under content/<category>/<id>.yaml and compiled to
 * src/lib/techniques.generated.ts by scripts/compile-techniques.mjs (which holds
 * the authoritative zod validator). These types are the app-facing view.
 */

/**
 * One shared phase taxonomy that both service playbooks and the methodology map
 * onto, so techniques can be grouped by phase regardless of where they are
 * authored.
 */
export type TechniquePhase =
  | 'recon'
  | 'enumeration'
  | 'foothold'
  | 'credentials'
  | 'privesc'
  | 'lateral'
  | 'post-exploitation'
  | 'reporting';

/** Canonical ordering for phase-grouped views. */
export const PHASE_ORDER: TechniquePhase[] = [
  'recon',
  'enumeration',
  'foothold',
  'credentials',
  'privesc',
  'lateral',
  'post-exploitation',
  'reporting',
];

export const PHASE_LABELS: Record<TechniquePhase, string> = {
  recon: 'Reconnaissance',
  enumeration: 'Enumeration',
  foothold: 'Initial Foothold',
  credentials: 'Credential Access',
  privesc: 'Privilege Escalation',
  lateral: 'Lateral Movement',
  'post-exploitation': 'Post-Exploitation',
  reporting: 'Reporting',
};

export type TechniqueCategory =
  | 'network'
  | 'web'
  | 'ad'
  | 'privesc'
  | 'post-exploitation'
  | 'passwords';

export type TechniqueEnvironment =
  | 'windows'
  | 'linux'
  | 'ad'
  | 'web'
  | 'network'
  | 'cloud'
  | 'general';

export type PlaybookKind = 'service' | 'methodology';

export type TechniquePriority = 'high' | 'medium' | 'low';

/** When is a technique relevant? Consumed by the recommender. */
export interface TechniqueTriggers {
  ports?: number[];
  services?: string[];
  requiresFindings?: string[]; // all must be present
  requiresAnyFindings?: string[]; // at least one must be present
  requiresCreds?: boolean;
  requiresDomainCreds?: boolean;
  requiresShell?: boolean;
  os?: ('windows' | 'linux' | 'other')[];
}

export interface TechniqueCommand {
  title?: string;
  cmd: string;
  note?: string;
}

/** A finding a technique can produce — feeds the graph and the recommender. */
export interface TechniqueFinding {
  type: string;
  title: string;
}

export type TechniqueEdgeType = 'requires' | 'enables' | 'leadsTo';

export interface TechniqueEdge {
  type: TechniqueEdgeType;
  target: string; // another technique id
  note?: string;
}

export interface Technique {
  id: string;
  title: string;
  phase: TechniquePhase;
  /** Resolved at compile time (service playbooks) or set per item (methodology). */
  category?: TechniqueCategory;
  /** Id of the parent playbook, resolved at compile time. */
  playbookId: string;

  /** Relevance triggers; inherit the playbook's ports/services unless overridden. */
  triggers: TechniqueTriggers;

  commands: TechniqueCommand[];
  produces?: TechniqueFinding[];
  edges?: TechniqueEdge[];

  priority?: TechniquePriority;
  environments?: TechniqueEnvironment[];
  prerequisites?: string[];

  // Teaching / operational layer.
  purpose?: string;
  why?: string;
  detection?: string;
  whatToLookFor?: string[];

  expectedOutput?: string[];
  commonMistakes?: string[];
  /** Branch hint shown after the step on success. */
  ifSuccess?: string;
  /** Branch hint shown after the step on failure. */
  ifFailure?: string;
  references?: string[];
  tags?: string[];
}

/** A collection of techniques for one service/topic or kill-chain phase. */
export interface Playbook {
  id: string;
  title: string;
  kind: PlaybookKind;
  category?: TechniqueCategory; // service playbooks
  description?: string;
  triggers: TechniqueTriggers;
  environments?: TechniqueEnvironment[];
  /** Display order (methodology phases). */
  order?: number;
  tags?: string[];
  techniques: Technique[];
}

/** Shape of the compiled dataset emitted to src/lib/techniques.generated.ts. */
export interface CompiledContent {
  playbooks: Playbook[];
  techniques: Technique[]; // flattened, each carrying category + playbookId
}
