/**
 * ONE-TIME migration: methodologyData.ts -> content/methodology/<order>-<id>.yaml
 * in the unified Technique schema (kind: 'methodology').
 *
 * Run with:
 *   sed '1d' src/data/methodologyData.ts > scripts/_mdata.ts   # drop the type import
 *   node --experimental-strip-types scripts/_migrate-methodology.mjs
 *   rm scripts/_mdata.ts
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import yaml from 'js-yaml';
import { METHODOLOGY_PHASES } from './_mdata.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

// Methodology phase id -> unified phase taxonomy.
const PHASE_MAP = {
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

// Legacy relationship type -> unified edge type (only structural, item->item edges).
const EDGE_MAP = {
  requires: 'requires',
  enables: 'enables',
  leadsTo: 'leadsTo',
  reveals: 'enables',
  relatedTo: 'leadsTo',
};

const clean = (obj) => {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0) continue;
    out[k] = v;
  }
  return out;
};

function deriveCategory(envs) {
  if (!envs) return undefined;
  for (const c of ['ad', 'web', 'network']) if (envs.includes(c)) return c;
  return undefined;
}

function mapTriggers(cond) {
  if (!cond) return {};
  return clean({
    ports: cond.requiresPorts,
    services: cond.requiresServices,
    requiresFindings: cond.requiresFindings,
    requiresAnyFindings: cond.requiresAnyFindings,
    requiresCreds: cond.requiresCredentials,
    requiresDomainCreds: cond.requiresDomainCredentials,
    requiresShell: cond.requiresShell,
    os: cond.requiresOs,
  });
}

function mapEdges(item) {
  const edges = [];
  for (const r of item.relationships || []) {
    const type = EDGE_MAP[r.type];
    if (type && r.targetItemId) edges.push(clean({ type, target: r.targetItemId, note: r.description }));
  }
  for (const n of item.nextSteps || []) {
    if (n.targetItemId) edges.push(clean({ type: 'leadsTo', target: n.targetItemId, note: n.reason }));
  }
  return edges;
}

let fileCount = 0;
let techCount = 0;

for (const phase of METHODOLOGY_PHASES) {
  const unified = PHASE_MAP[phase.id] || 'enumeration';
  const techniques = [];
  for (const cat of phase.categories || []) {
    for (const item of cat.items || []) {
      techniques.push(
        clean({
          id: item.id,
          title: item.title,
          phase: unified,
          category: deriveCategory(item.environments),
          triggers: mapTriggers(item.conditions),
          commands: (item.commands || []).map((c) =>
            clean({ title: c.title, cmd: c.command, note: c.description })
          ),
          produces: (item.possibleFindings || []).map((f) => ({ type: f.type, title: f.title })),
          edges: mapEdges(item),
          priority: item.priority,
          environments: item.environments,
          prerequisites: item.prerequisites,
          purpose: item.purpose,
          whatToLookFor: item.whatToLookFor,
          tags: item.tags,
        })
      );
    }
  }
  if (techniques.length === 0) continue;
  techCount += techniques.length;

  const doc = clean({
    id: phase.id,
    title: phase.title,
    kind: 'methodology',
    description: phase.description,
    triggers: {},
    order: phase.number,
    techniques,
  });
  // triggers {} is dropped by clean; re-add so the schema's required field is explicit.
  doc.triggers = {};

  const dir = path.join(ROOT, 'content', 'methodology');
  fs.mkdirSync(dir, { recursive: true });
  const num = String(phase.number).padStart(2, '0');
  fs.writeFileSync(
    path.join(dir, `${num}-${phase.id}.yaml`),
    yaml.dump(doc, { lineWidth: -1, noRefs: true }),
    'utf8'
  );
  fileCount++;
}

console.log(`✓ Migrated ${fileCount} methodology phases / ${techCount} techniques into content/methodology/`);
