import {
  MethodologyPhase,
  MethodologyCategory,
  MethodologyItem,
  MethodologyPriority,
} from '@/types/methodology';

export interface ParseResult {
  phases: MethodologyPhase[];
  warnings: string[];
  totalItems: number;
}

/**
 * Parses user methodology documents (Markdown, text outlines, or JSON)
 * into the structured MethodologyPhase hierarchy.
 */
export function parseMethodologyText(content: string): ParseResult {
  const warnings: string[] = [];
  const trimmed = content.trim();

  // 1. Try JSON parsing first
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const phases = Array.isArray(parsed) ? parsed : [parsed];
      let itemCount = 0;
      phases.forEach((p: MethodologyPhase) => {
        p.categories?.forEach((c: MethodologyCategory) => {
          itemCount += c.items?.length || 0;
        });
      });
      return { phases, warnings: [], totalItems: itemCount };
    } catch {
      warnings.push('Content looked like JSON but had syntax errors; falling back to Markdown/Text outline parser.');
    }
  }

  // 2. Parse Markdown / Outline format
  const lines = content.split('\n');
  const phases: MethodologyPhase[] = [];
  let currentPhase: MethodologyPhase | null = null;
  let currentCategory: MethodologyCategory | null = null;
  let currentItem: MethodologyItem | null = null;

  const itemTitlesSeen = new Map<string, string>(); // title -> phase/category path

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) continue;

    // Detect Phase: "# 01 Host Discovery" or "1. Host Discovery" or "Phase 1: Host Discovery"
    const phaseMatch =
      line.match(/^(?:#\s+|\bPhase\s+)?(\d{1,2})[.:\s-]+\s*([A-Za-z0-9\s/&_-]+)$/i) ||
      line.match(/^#\s+(.+)$/);

    if (phaseMatch && !rawLine.startsWith('##') && !rawLine.startsWith('###')) {
      const num = parseInt(phaseMatch[1], 10) || phases.length;
      const numStr = String(num).padStart(2, '0');
      const title = (phaseMatch[2] || phaseMatch[1]).trim();
      const phaseId = `phase-${numStr}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

      currentPhase = {
        id: phaseId,
        number: num,
        numberStr: numStr,
        title,
        shortTitle: title.split(/[/&-]/)[0].trim(),
        description: `Methodology checklist for ${title}`,
        categories: [],
      };
      phases.push(currentPhase);
      currentCategory = null;
      currentItem = null;
      continue;
    }

    // Detect Category: "## TCP" or "├── TCP" or "▼ TCP"
    const categoryMatch =
      line.match(/^##\s+(.+)$/) ||
      line.match(/^[├└│]\s*[─-]+\s*([A-Za-z0-9\s/&_-]+)$/) ||
      line.match(/^[▼▶]\s+([A-Za-z0-9\s/&_-]+)$/);

    if (categoryMatch && currentPhase) {
      const catTitle = categoryMatch[1].trim();
      const catId = `${currentPhase.id}-cat-${catTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

      currentCategory = {
        id: catId,
        phaseId: currentPhase.id,
        title: catTitle,
        description: `Techniques and checks under ${catTitle}`,
        items: [],
      };
      currentPhase.categories.push(currentCategory);
      currentItem = null;
      continue;
    }

    // Detect Item: "### SeImpersonatePrivilege" or "□ SeImpersonatePrivilege" or "- [ ] SeImpersonate"
    const itemMatch =
      line.match(/^###\s+(.+)$/) ||
      line.match(/^[□○*•-]\s+(?:\[[ xX]?\]\s+)?(.+)$/);

    if (itemMatch) {
      const itemTitle = itemMatch[1].trim();

      // Ensure phase and category exist fallback
      if (!currentPhase) {
        currentPhase = {
          id: 'phase-00-custom',
          number: 0,
          numberStr: '00',
          title: 'Custom Methodology',
          shortTitle: 'Custom',
          categories: [],
        };
        phases.push(currentPhase);
      }

      if (!currentCategory) {
        currentCategory = {
          id: `${currentPhase.id}-general`,
          phaseId: currentPhase.id,
          title: 'General',
          items: [],
        };
        currentPhase.categories.push(currentCategory);
      }

      // Check for duplicates
      const lowerTitle = itemTitle.toLowerCase();
      if (itemTitlesSeen.has(lowerTitle)) {
        warnings.push(
          `Technique "${itemTitle}" was previously defined in ${itemTitlesSeen.get(lowerTitle)}. Preserving both instances.`
        );
      } else {
        itemTitlesSeen.set(lowerTitle, `${currentPhase.title} → ${currentCategory.title}`);
      }

      const itemId = `item-${currentCategory.id}-${itemTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

      currentItem = {
        id: itemId,
        phaseId: currentPhase.id,
        categoryId: currentCategory.id,
        title: itemTitle,
        purpose: `Verify and execute ${itemTitle}`,
        priority: 'high' as MethodologyPriority,
        prerequisites: [],
        tools: [],
        commands: [],
        whatToLookFor: [],
        nextSteps: [],
      };

      currentCategory.items.push(currentItem);
      continue;
    }

    // Secondary line parsing for currentItem (Tools, Commands, Prerequisites, Triggers, Playbook, Next)
    if (currentItem) {
      if (!currentItem.conditions) {
        currentItem.conditions = {};
      }

      const lower = line.toLowerCase();

      if (lower.startsWith('tools:')) {
        const toolsList = line.replace(/tools:/i, '').split(',').map((t) => t.trim()).filter(Boolean);
        currentItem.tools.push(...toolsList);
      } else if (lower.startsWith('command:') || line.startsWith('`')) {
        const cmdClean = line.replace(/command:/i, '').replace(/`/g, '').trim();
        if (cmdClean) {
          currentItem.commands.push({
            title: currentItem.title,
            command: cmdClean,
          });
        }
      } else if (lower.startsWith('purpose:')) {
        currentItem.purpose = line.replace(/purpose:/i, '').trim();
      } else if (lower.startsWith('playbook:')) {
        currentItem.playbookId = line.replace(/playbook:/i, '').trim().toLowerCase();
      } else if (lower.startsWith('prerequisites:') || lower.startsWith('prerequisite:') || lower.startsWith('conditions:') || lower.startsWith('condition:')) {
        const text = line.replace(/^(prerequisites?|conditions?):\s*/i, '').trim();
        const items = text.split(',').map((s) => s.trim()).filter(Boolean);
        currentItem.prerequisites.push(...items);

        // Derive structured condition rules deterministically from text
        const lowerText = text.toLowerCase();
        if (lowerText.includes('active directory') || lowerText.includes(' ad ') || lowerText.includes('domain controller')) {
          currentItem.conditions.requiresAd = true;
        }
        if (lowerText.includes('domain credential') || lowerText.includes('domain user')) {
          currentItem.conditions.requiresDomainCredentials = true;
        } else if (lowerText.includes('credential') || lowerText.includes('valid user')) {
          currentItem.conditions.requiresCredentials = true;
        }
        if (lowerText.includes('windows')) {
          currentItem.conditions.requiresOs = ['windows'];
        } else if (lowerText.includes('linux')) {
          currentItem.conditions.requiresOs = ['linux'];
        }
        if (lowerText.includes('low privilege shell') || lowerText.includes('low priv shell') || lowerText.includes('shell access') || lowerText.includes('shell')) {
          currentItem.conditions.requiresShell = true;
        }
        if (lowerText.includes('administrator') || lowerText.includes('root') || lowerText.includes('system') || lowerText.includes('admin access')) {
          currentItem.conditions.requiresAdmin = true;
        }
        if (lowerText.includes('spn')) {
          currentItem.conditions.requiresFindings = [...(currentItem.conditions.requiresFindings || []), 'spn-discovered'];
        }
        if (lowerText.includes('writable share') || lowerText.includes('writable smb')) {
          currentItem.conditions.requiresShareAccess = 'writable';
        }
        const portMatch = lowerText.match(/\bport\s*(\d+)\b/);
        if (portMatch) {
          const p = parseInt(portMatch[1], 10);
          currentItem.conditions.requiresPorts = Array.from(new Set([...(currentItem.conditions.requiresPorts || []), p]));
        }
      } else if (lower.startsWith('triggers:') || lower.startsWith('trigger:') || lower.startsWith('re-run:')) {
        currentItem.repeatable = true;
        if (!currentItem.repeatTriggers) currentItem.repeatTriggers = [];
        const text = line.replace(/^(triggers?|re-run):\s*/i, '').trim();
        const lowerText = text.toLowerCase();
        if (lowerText.includes('domain credential')) {
          currentItem.repeatTriggers.push('new-domain-credential');
        } else if (lowerText.includes('credential')) {
          currentItem.repeatTriggers.push('new-credential');
        }
        if (lowerText.includes('finding') || lowerText.includes('spn') || lowerText.includes('share')) {
          currentItem.repeatTriggers.push('new-finding');
        }
        currentItem.reRunReason = text;
      } else if (lower.startsWith('next:') || lower.startsWith('follow-up:')) {
        const nextTitle = line.replace(/^(next|follow-up):\s*/i, '').trim();
        if (nextTitle) {
          currentItem.nextSteps.push({
            title: nextTitle,
            reason: 'Logical follow-up technique',
          });
        }
      } else if (lower.startsWith('what to look for:') || lower.startsWith('indicators:')) {
        const indicators = line.replace(/^(what to look for|indicators):\s*/i, '').split(',').map(s => s.trim()).filter(Boolean);
        currentItem.whatToLookFor.push(...indicators);
      }
    }
  }

  let totalItems = 0;
  phases.forEach((p) => {
    p.categories.forEach((c) => {
      totalItems += c.items.length;
    });
  });

  return {
    phases,
    warnings,
    totalItems,
  };
}
