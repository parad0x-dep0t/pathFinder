/**
 * Compile the unified content library.
 *
 * Reads every Playbook YAML under content/<category>/<id>.yaml, validates it
 * against the authoritative schema, resolves each technique's category /
 * playbookId / inherited triggers, flattens the techniques, and writes a typed
 * dataset to src/lib/techniques.generated.ts.
 *
 * This is the single compile step that replaces compile-knowledge.mjs and
 * build-notes-knowledge.mjs for actionable content.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import yaml from 'js-yaml';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONTENT_DIR = path.join(__dirname, '..', 'content');
const OUTPUT_FILE = path.join(__dirname, '..', 'src', 'lib', 'techniques.generated.ts');

const PhaseSchema = z.enum([
  'recon',
  'enumeration',
  'foothold',
  'credentials',
  'privesc',
  'lateral',
  'post-exploitation',
  'reporting',
]);

const CategorySchema = z.enum([
  'network',
  'web',
  'ad',
  'privesc',
  'post-exploitation',
  'passwords',
]);

const EnvSchema = z.enum(['windows', 'linux', 'ad', 'web', 'network', 'cloud', 'general']);
const PrioritySchema = z.enum(['high', 'medium', 'low']);

const TriggersSchema = z
  .object({
    ports: z.array(z.number()).optional(),
    services: z.array(z.string()).optional(),
    requiresFindings: z.array(z.string()).optional(),
    requiresAnyFindings: z.array(z.string()).optional(),
    requiresCreds: z.boolean().optional(),
    requiresDomainCreds: z.boolean().optional(),
    requiresShell: z.boolean().optional(),
    os: z.array(z.enum(['windows', 'linux', 'other'])).optional(),
  })
  .strict()
  .default({});

const CommandSchema = z
  .object({
    title: z.string().optional(),
    cmd: z.string(),
    note: z.string().optional(),
  })
  .strict();

const FindingSchema = z.object({ type: z.string(), title: z.string() }).strict();

const EdgeSchema = z
  .object({
    type: z.enum(['requires', 'enables', 'leadsTo']),
    target: z.string(),
    note: z.string().optional(),
  })
  .strict();

const TechniqueSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    phase: PhaseSchema,
    category: CategorySchema.optional(),
    triggers: TriggersSchema.optional(),
    commands: z.array(CommandSchema).default([]),
    produces: z.array(FindingSchema).optional(),
    edges: z.array(EdgeSchema).optional(),
    priority: PrioritySchema.optional(),
    environments: z.array(EnvSchema).optional(),
    prerequisites: z.array(z.string()).optional(),
    purpose: z.string().optional(),
    why: z.string().optional(),
    detection: z.string().optional(),
    whatToLookFor: z.array(z.string()).optional(),
    expectedOutput: z.array(z.string()).optional(),
    commonMistakes: z.array(z.string()).optional(),
    ifSuccess: z.string().optional(),
    ifFailure: z.string().optional(),
    references: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
  })
  .strict();

const PlaybookSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    kind: z.enum(['service', 'methodology']).default('service'),
    category: CategorySchema.optional(),
    description: z.string().optional(),
    triggers: TriggersSchema,
    environments: z.array(EnvSchema).optional(),
    order: z.number().optional(),
    tags: z.array(z.string()).optional(),
    techniques: z.array(TechniqueSchema).min(1),
  })
  .strict();

function walkYaml(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkYaml(p));
    else if (/\.ya?ml$/i.test(entry.name)) out.push(p);
  }
  return out;
}

function mergeTriggers(parent, child) {
  const merged = { ...parent };
  if (!child) return merged;
  for (const [k, v] of Object.entries(child)) {
    if (Array.isArray(v) && Array.isArray(merged[k])) {
      merged[k] = Array.from(new Set([...merged[k], ...v]));
    } else {
      merged[k] = v;
    }
  }
  return merged;
}

console.log('⚡ Compiling unified content library from /content...');

const files = walkYaml(CONTENT_DIR);
const playbooks = [];
const techniques = [];
const seenPlaybookIds = new Set();
const seenTechniqueIds = new Set();
let errors = 0;

for (const file of files.sort()) {
  let doc;
  try {
    doc = PlaybookSchema.parse(yaml.load(fs.readFileSync(file, 'utf8')));
  } catch (err) {
    console.error(`[Schema error in ${path.relative(CONTENT_DIR, file)}]:`, err.message);
    errors++;
    continue;
  }
  if (seenPlaybookIds.has(doc.id)) {
    console.error(`[Duplicate playbook id] ${doc.id} (${file})`);
    errors++;
  }
  seenPlaybookIds.add(doc.id);

  const resolvedTechniques = doc.techniques.map((t) => {
    if (seenTechniqueIds.has(t.id)) {
      console.error(`[Duplicate technique id] ${t.id} (in ${doc.id})`);
      errors++;
    }
    seenTechniqueIds.add(t.id);
    return {
      ...t,
      category: t.category ?? doc.category,
      playbookId: doc.id,
      triggers: mergeTriggers(doc.triggers, t.triggers),
    };
  });

  playbooks.push({ ...doc, techniques: resolvedTechniques });
  techniques.push(...resolvedTechniques);
}

if (errors > 0) {
  console.error(`\n✗ ${errors} error(s); aborting without writing output.`);
  process.exit(1);
}

const banner =
  '// AUTO-GENERATED by scripts/compile-techniques.mjs — do not edit by hand.\n' +
  '// Source of truth: content/<category>/<id>.yaml\n';

const body =
  banner +
  "import type { Playbook, Technique, CompiledContent } from '@/content/schema';\n\n" +
  `export const PLAYBOOKS: Playbook[] = ${JSON.stringify(playbooks, null, 2)};\n\n` +
  `export const TECHNIQUES: Technique[] = ${JSON.stringify(techniques, null, 2)};\n\n` +
  'export const CONTENT: CompiledContent = { playbooks: PLAYBOOKS, techniques: TECHNIQUES };\n\n' +
  'export function getTechniqueById(id: string): Technique | undefined {\n' +
  '  return TECHNIQUES.find((t) => t.id === id);\n' +
  '}\n\n' +
  'export function getPlaybookById(id: string): Playbook | undefined {\n' +
  '  return PLAYBOOKS.find((p) => p.id === id);\n' +
  '}\n';

fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
fs.writeFileSync(OUTPUT_FILE, body, 'utf8');
console.log(
  `✓ Compiled ${playbooks.length} playbooks / ${techniques.length} techniques → ${path.relative(path.join(__dirname, '..'), OUTPUT_FILE)}`
);
