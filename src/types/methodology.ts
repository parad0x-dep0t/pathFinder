export type MethodologyItemStatus = 'not-started' | 'in-progress' | 'completed' | 'not-applicable';

export type MethodologyPriority = 'high' | 'medium' | 'low';

export type MethodologyEnvironment =
  | 'windows'
  | 'linux'
  | 'ad'
  | 'web'
  | 'network'
  | 'cloud'
  | 'pivoting'
  | 'general';

export interface MethodologyCondition {
  requiresAd?: boolean;
  requiresOs?: ('windows' | 'linux' | 'other')[];
  requiresPorts?: number[];
  requiresServices?: string[];
  requiresCredentials?: boolean;
  requiresDomainCredentials?: boolean;
  requiresShell?: boolean;
  requiresPrivilegeLevel?: ('unprivileged' | 'root' | 'system')[];
  requiresAdmin?: boolean;
  requiresShareAccess?: 'readable' | 'writable';
  requiresFindings?: string[];
  requiresAnyFindings?: string[];
}

export type RelationshipType =
  | 'requires'
  | 'enables'
  | 'reveals'
  | 'leadsTo'
  | 'relatedTo'
  | 'repeatAfter'
  | 'triggers';

export interface MethodologyRelationship {
  type: RelationshipType;
  targetItemId?: string;
  targetPlaybookId?: string;
  findingType?: string;
  description?: string;
}

export interface MethodologyCommand {
  title?: string;
  command: string;
  description?: string;
}

export interface PossibleFinding {
  id: string;
  title: string;
  type: string;
  description?: string;
}

export interface NextStepLink {
  title: string;
  targetItemId?: string;
  targetPhaseId?: string;
  targetPlaybookId?: string;
  reason?: string;
}

export interface MethodologyItem {
  id: string;
  phaseId: string;
  categoryId: string;
  title: string;
  purpose: string;
  priority: MethodologyPriority;
  prerequisites: string[];
  conditions?: MethodologyCondition;
  relationships?: MethodologyRelationship[];
  playbookId?: string; // Direct link to an interactive procedural playbook
  tools: string[];
  commands: MethodologyCommand[];
  whatToLookFor: string[];
  possibleFindings?: PossibleFinding[];
  nextSteps: NextStepLink[];
  repeatable?: boolean;
  repeatTriggers?: string[];
  reRunReason?: string;
  environments?: MethodologyEnvironment[];
  platforms?: ('windows' | 'linux' | 'ad' | 'web' | 'other')[];
  tags?: string[];
}

export interface MethodologyCategory {
  id: string;
  phaseId: string;
  title: string;
  description?: string;
  items: MethodologyItem[];
}

export interface MethodologyPhase {
  id: string;
  number: number;
  numberStr: string;
  title: string;
  shortTitle: string;
  description?: string;
  iconName?: string;
  categories: MethodologyCategory[];
}

export type EvaluationTier =
  | 'immediate'
  | 'relevant'
  | 'conditional'
  | 're-run-recommended'
  | 'completed'
  | 'not-relevant';

export interface EvaluatedAction {
  item: MethodologyItem;
  phase: MethodologyPhase;
  category: MethodologyCategory;
  tier: EvaluationTier;
  satisfiedConditions: string[];
  missingConditions: string[];
  triggerSource?: string;
  score: number; // Deterministic: high=30, med=20, low=10 + satisfied match points
}

export interface EvaluatedMethodology {
  immediate: EvaluatedAction[];
  relevant: EvaluatedAction[];
  conditional: EvaluatedAction[];
  reRunRecommended: EvaluatedAction[];
  completed: EvaluatedAction[];
  notRelevant: EvaluatedAction[];
  stats: {
    totalItems: number;
    completedItems: number;
    progressPercentage: number;
  };
}
