/**
 * ONE-TIME migration: generatedPlaybooks.json (+ learningNotes overlay)
 * -> content/<category>/<id>.yaml in the unified Technique schema.
 *
 * Run once with:  node --experimental-strip-types scripts/_migrate-playbooks.mjs
 * Then the YAML in content/ becomes the source of truth and this script,
 * generatedPlaybooks.json, playbooks.ts and learningNotes.ts can be retired.
 *
 * Branch-flow hints (if_success / if_failure) are intentionally not carried
 * over — the recommender + technique `edges` replace that flow in later phases.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import yaml from 'js-yaml';
import { LEARNING_NOTES } from '../src/data/learningNotes.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const playbooks = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src', 'lib', 'generatedPlaybooks.json'), 'utf8')
);

const clean = (obj) => {
  // Drop undefined/empty-array keys so the YAML stays tidy.
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out;
};

// Map the legacy 5-value StepPhase onto the unified phase taxonomy.
const PHASE_MAP = {
  reconnaissance: 'recon',
  enumeration: 'enumeration',
  exploitation: 'foothold',
  privesc: 'privesc',
  'post-exploitation': 'post-exploitation',
};

let fileCount = 0;
let techCount = 0;

for (const pb of playbooks) {
  const note = (id) => LEARNING_NOTES[id] || {};

  const techniques = (pb.steps || []).map((s) => {
    const ln = note(s.id);
    return clean({
      id: s.id,
      title: s.title,
      phase: PHASE_MAP[s.phase] || 'enumeration',
      purpose: s.purpose,
      commands: s.command ? [clean({ cmd: s.command })] : [],
      expectedOutput: s.expected_output,
      commonMistakes: s.common_mistakes,
      why: ln.why,
      detection: ln.detection,
      references: s.references,
      // Merge any learning-note tags with none from the step (steps have none today).
      tags: ln.tags,
    });
  });
  techCount += techniques.length;

  const doc = clean({
    id: pb.id,
    title: pb.name,
    kind: 'service',
    category: pb.category,
    description: pb.description,
    triggers: clean({ ports: pb.port_triggers, services: pb.service_triggers }),
    tags: pb.tags,
    techniques,
  });

  const dir = path.join(ROOT, 'content', pb.category);
  fs.mkdirSync(dir, { recursive: true });
  const outPath = path.join(dir, `${pb.id}.yaml`);
  fs.writeFileSync(outPath, yaml.dump(doc, { lineWidth: -1, noRefs: true }), 'utf8');
  fileCount++;
}

console.log(`✓ Migrated ${fileCount} playbooks / ${techCount} techniques into content/`);
