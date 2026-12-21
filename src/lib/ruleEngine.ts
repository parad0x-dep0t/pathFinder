import { Target } from '@/types';
import {
  MethodologyItem,
  MethodologyPhase,
  MethodologyCategory,
  EvaluatedAction,
  EvaluatedMethodology,
  EvaluationTier,
} from '@/types/methodology';
import { getAllMethodologyPhases } from '@/data/methodologyData';

/**
 * Deterministic rule evaluation function.
 * Given the current target state (or null if browsing without target), evaluates
 * each methodology item against its prerequisites, conditions, and relationships.
 * 
 * Absolutely NO AI / LLM is involved.
 */
export function evaluateMethodology(
  target: Target | null,
  customPhases?: MethodologyPhase[] | null
): EvaluatedMethodology {
  const phases = customPhases && customPhases.length > 0 ? customPhases : getAllMethodologyPhases();

  const immediate: EvaluatedAction[] = [];
  const relevant: EvaluatedAction[] = [];
  const conditional: EvaluatedAction[] = [];
  const reRunRecommended: EvaluatedAction[] = [];
  const completed: EvaluatedAction[] = [];
  const notRelevant: EvaluatedAction[] = [];

  let totalItems = 0;
  let completedItemsCount = 0;

  // Extract current pentest state from target
  const openPorts = target?.openPorts || [];
  const portServices = target?.portServices || {};
  const serviceList = Object.values(portServices).map((s) => s.toLowerCase());
  const credentials = target?.credentials || [];
  const domainCredentials = credentials.filter(
    (c) => c.isDomainAccount || (c.domain && c.domain.trim().length > 0) || (c.username && c.username.includes('\\'))
  );
  const shell = target?.shellState || {
    hasShell: false,
    user: '',
    groups: [],
    privilegeLevel: 'unprivileged',
  };
  const targetOS = target?.os || 'other';
  const targetDomain = target?.domain || '';
  const isAdEnvironment =
    targetDomain.length > 0 ||
    openPorts.includes(88) ||
    openPorts.includes(389) ||
    serviceList.includes('kerberos') ||
    serviceList.includes('ldap') ||
    serviceList.includes('kpasswd');

  const findingsList = target?.findings || [];
  const findingTypes = new Set(findingsList.map((f) => f.type.toLowerCase()));
  const completedMap = target?.methodologyProgress || {};

  for (const phase of phases) {
    for (const category of phase.categories) {
      for (const item of category.items) {
        totalItems++;

        const status = completedMap[item.id] || 'not-started';
        if (status === 'completed') {
          completedItemsCount++;
        }

        const satisfiedConditions: string[] = [];
        const missingConditions: string[] = [];
        let triggerSource: string | undefined = undefined;

        // If user marked as not-applicable, skip into notRelevant
        if (status === 'not-applicable') {
          notRelevant.push({
            item,
            phase,
            category,
            tier: 'not-relevant',
            satisfiedConditions: [],
            missingConditions: ['Marked Not Applicable by operator'],
            score: 0,
          });
          continue;
        }

        const cond = item.conditions;

        // 1. OS check
        if (cond?.requiresOs && cond.requiresOs.length > 0) {
          if (targetOS !== 'other' && !cond.requiresOs.includes(targetOS)) {
            missingConditions.push(`Requires OS: ${cond.requiresOs.join(' or ')} (Current: ${targetOS})`);
          } else if (cond.requiresOs.includes(targetOS)) {
            satisfiedConditions.push(`Target OS matches ${targetOS}`);
          }
        }

        // 2. Shell check
        if (cond?.requiresShell) {
          if (shell.hasShell) {
            satisfiedConditions.push(`Active shell access confirmed (${shell.user || 'shell'})`);
          } else {
            missingConditions.push('Requires established shell access on target');
          }
        }

        // 3. Privilege Level check
        if (cond?.requiresPrivilegeLevel && cond.requiresPrivilegeLevel.length > 0) {
          if (cond.requiresPrivilegeLevel.includes(shell.privilegeLevel)) {
            satisfiedConditions.push(`Privilege level matches (${shell.privilegeLevel})`);
          } else {
            missingConditions.push(`Requires privilege level: ${cond.requiresPrivilegeLevel.join(' or ')} (Current: ${shell.privilegeLevel})`);
          }
        }

        // 3b. Admin / Root Privilege check
        if (cond?.requiresAdmin) {
          if (shell.privilegeLevel === 'root' || shell.privilegeLevel === 'system') {
            satisfiedConditions.push(`Administrator / Root access confirmed (${shell.privilegeLevel})`);
          } else {
            missingConditions.push(`Requires Administrator or root access (Current: ${shell.privilegeLevel || 'unprivileged'})`);
          }
        }

        // 4. Ports check
        if (cond?.requiresPorts && cond.requiresPorts.length > 0) {
          const matchingPort = cond.requiresPorts.find((p) => openPorts.includes(p));
          if (matchingPort) {
            satisfiedConditions.push(`Port ${matchingPort} is open on target`);
            triggerSource = `Service Port ${matchingPort} detected`;
          } else {
            missingConditions.push(`Requires open port: ${cond.requiresPorts.join(' or ')}`);
          }
        }

        // 5. Services check
        if (cond?.requiresServices && cond.requiresServices.length > 0) {
          const matchingService = cond.requiresServices.find((s) => serviceList.some((svc) => svc.includes(s)));
          if (matchingService) {
            satisfiedConditions.push(`Service '${matchingService}' detected`);
          }
        }

        // 5b. Share Access check
        if (cond?.requiresShareAccess) {
          const hasWritable = findingTypes.has('writable-smb-share') || findingTypes.has('writable-share');
          const hasReadable = hasWritable || findingTypes.has('readable-smb-share') || findingTypes.has('smb-share');
          if (cond.requiresShareAccess === 'writable') {
            if (hasWritable) {
              satisfiedConditions.push('Writable SMB share access confirmed');
            } else {
              missingConditions.push('Requires writable SMB share discovery');
            }
          } else if (cond.requiresShareAccess === 'readable') {
            if (hasReadable) {
              satisfiedConditions.push('Readable SMB share access confirmed');
            } else {
              missingConditions.push('Requires readable SMB share discovery');
            }
          }
        }

        // 6. Active Directory environment check
        if (cond?.requiresAd) {
          if (isAdEnvironment) {
            satisfiedConditions.push('Active Directory domain detected');
          } else {
            missingConditions.push('Requires Active Directory domain environment');
          }
        }

        // 7. General Credentials check
        if (cond?.requiresCredentials) {
          if (credentials.length > 0) {
            satisfiedConditions.push(`Valid credentials available in vault (${credentials.length} discovered)`);
            if (!triggerSource) triggerSource = 'Valid user credential discovered';
          } else {
            missingConditions.push('Requires valid credentials in vault');
          }
        }

        // 8. Domain Credentials check
        if (cond?.requiresDomainCredentials) {
          if (domainCredentials.length > 0) {
            satisfiedConditions.push(`Valid domain credentials available (${domainCredentials[0].username})`);
            if (!triggerSource) triggerSource = `Valid domain user '${domainCredentials[0].username}'`;
          } else {
            missingConditions.push('Requires valid Active Directory domain credentials');
          }
        }

        // 9. Specific Required Findings (All must match)
        if (cond?.requiresFindings && cond.requiresFindings.length > 0) {
          for (const reqFinding of cond.requiresFindings) {
            if (findingTypes.has(reqFinding.toLowerCase())) {
              satisfiedConditions.push(`Finding confirmed: ${reqFinding}`);
              if (!triggerSource) triggerSource = `Finding: ${reqFinding}`;
            } else {
              missingConditions.push(`Requires finding: ${reqFinding}`);
            }
          }
        }

        // 10. Any Required Findings (At least one must match)
        if (cond?.requiresAnyFindings && cond.requiresAnyFindings.length > 0) {
          const matchingFinding = cond.requiresAnyFindings.find((f) => findingTypes.has(f.toLowerCase()));
          if (matchingFinding) {
            satisfiedConditions.push(`Finding confirmed: ${matchingFinding}`);
            if (!triggerSource) triggerSource = `Triggered by finding: ${matchingFinding}`;
          } else {
            missingConditions.push(`Requires one finding of: ${cond.requiresAnyFindings.join(', ')}`);
          }
        }

        // Check relationship triggers for re-run (e.g. repeatTriggers)
        let isReRunRecommended = false;
        let reRunReason = item.reRunReason;

        if (status === 'completed' && (item.repeatable || (item.repeatTriggers && item.repeatTriggers.length > 0))) {
          if (target?.reRunRecommended?.includes(item.id)) {
            isReRunRecommended = true;
            if (!reRunReason) reRunReason = 'New target evidence recorded since last run';
          } else if (item.repeatTriggers?.includes('new-domain-credential') && domainCredentials.length > 0) {
            isReRunRecommended = true;
            reRunReason = `New domain credential available (${domainCredentials[0].username}) to test against this technique`;
          } else if (item.repeatTriggers?.includes('new-credential') && credentials.length > 0) {
            isReRunRecommended = true;
            reRunReason = `New credentials discovered (${credentials.length} in vault) to test`;
          } else if (item.repeatTriggers?.includes('new-finding') && findingsList.length > 0) {
            isReRunRecommended = true;
            reRunReason = 'New discoveries recorded in engagement ledger';
          }
        }

        if (isReRunRecommended && reRunReason) {
          satisfiedConditions.push(`Re-Run Trigger: ${reRunReason}`);
        }

        // Calculate deterministic score: High=30, Medium=20, Low=10 + 5 per satisfied condition
        const priorityScore = item.priority === 'high' ? 30 : item.priority === 'medium' ? 20 : 10;
        const score = priorityScore + satisfiedConditions.length * 5 - missingConditions.length * 2;

        const evaluatedAction: EvaluatedAction = {
          item,
          phase,
          category,
          tier: 'not-relevant',
          satisfiedConditions,
          missingConditions,
          triggerSource,
          score,
        };

        // Classify into Tier
        if (status === 'completed' && !isReRunRecommended) {
          evaluatedAction.tier = 'completed';
          completed.push(evaluatedAction);
        } else if (isReRunRecommended) {
          evaluatedAction.tier = 're-run-recommended';
          reRunRecommended.push(evaluatedAction);
        } else if (!target) {
          // In standalone cheatsheet mode without an active target, all non-completed items are relevant
          evaluatedAction.tier = 'relevant';
          relevant.push(evaluatedAction);
        } else if (missingConditions.length === 0) {
          // All conditions met!
          if (item.priority === 'high' || satisfiedConditions.length >= 2) {
            evaluatedAction.tier = 'immediate';
            immediate.push(evaluatedAction);
          } else {
            evaluatedAction.tier = 'relevant';
            relevant.push(evaluatedAction);
          }
        } else if (satisfiedConditions.length > 0) {
          // Some conditions met, but some are missing
          evaluatedAction.tier = 'conditional';
          conditional.push(evaluatedAction);
        } else {
          // No conditions met
          evaluatedAction.tier = 'not-relevant';
          notRelevant.push(evaluatedAction);
        }
      }
    }
  }

  // Deterministic sort: highest score first, then alphabetical by title
  const sorter = (a: EvaluatedAction, b: EvaluatedAction) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.title.localeCompare(b.item.title);
  };

  immediate.sort(sorter);
  relevant.sort(sorter);
  conditional.sort(sorter);
  reRunRecommended.sort(sorter);
  completed.sort(sorter);

  const progressPercentage = totalItems > 0 ? Math.round((completedItemsCount / totalItems) * 100) : 0;

  return {
    immediate,
    relevant,
    conditional,
    reRunRecommended,
    completed,
    notRelevant,
    stats: {
      totalItems,
      completedItems: completedItemsCount,
      progressPercentage,
    },
  };
}
