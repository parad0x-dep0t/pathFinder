/**
 * Unified content schema — the single source of truth for Pathfinder knowledge.
 *
 * A `Playbook` groups `Technique`s for one service/topic (e.g. "FTP", "Kerberos").
 * A `Technique` is the atomic, actionable unit: one objective, its commands, why
 * it works, what the defender sees, what it produces, and how it links to other
 * techniques. Every view (Library, recommender, attack graph, Learn-mode) is a
 * projection over this data — nothing is duplicated across content files.
 *
 * Content is authored as YAML under `content/<category>/<id>.yaml` and compiled
 * to `src/lib/techniques.generated.ts` by `scripts/compile-techniques.mjs`
 * (the compiler holds the authoritative zod validator). These types are the
 * app-facing view of that compiled data.
 */

export type TechniquePhase =
  | 'reconnaissance'
  | 'enumeration'
  | 'exploitation'
  | 'privesc'
  | 'post-exploitation';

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

/** When is a technique relevant? Consumed by the recommender. */
export interface TechniqueTriggers {
  ports?: number[];
  services?: string[];
  requiresFindings?: string[];      // all must be present
  requiresAnyFindings?: string[];   // at least one must be present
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
  /** Resolved at compile time from the parent playbook. */
  category: TechniqueCategory;
  /** Id of the parent playbook, resolved at compile time. */
  playbookId: string;

  /** Relevance triggers; inherit the playbook's ports/services unless overridden. */
  triggers: TechniqueTriggers;

  commands: TechniqueCommand[];
  produces?: TechniqueFinding[];
  edges?: TechniqueEdge[];

  // Teaching layer (Learn-mode renders these inline).
  purpose?: string;
  why?: string;
  detection?: string;

  expectedOutput?: string[];
  commonMistakes?: string[];
  references?: string[];
  tags?: string[];
}

/** A grouping of techniques for one service/topic. */
export interface Playbook {
  id: string;
  title: string;
  category: TechniqueCategory;
  description?: string;
  triggers: TechniqueTriggers;
  environments?: TechniqueEnvironment[];
  tags?: string[];
  techniques: Technique[];
}

/** Shape of the compiled dataset emitted to src/lib/techniques.generated.ts. */
export interface CompiledContent {
  playbooks: Playbook[];
  techniques: Technique[]; // flattened, each carrying category + playbookId
}
