/**
 * Compile reference Guides from markdown under content/guides/ into
 * src/lib/guides.generated.ts (GUIDES: Guide[]).
 *
 * Replaces build-notes-knowledge.mjs; the markdown now lives under content/
 * alongside the technique YAML, so all authored content has one home.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GUIDES_DIR = path.join(__dirname, '..', 'content', 'guides');
const NOTES_DIR = path.join(GUIDES_DIR, 'notes_knowledge_base');
const CPTS_ROOT = path.join(GUIDES_DIR, 'notion_cpts_notes');
const CPTS_DIR = path.join(CPTS_ROOT, 'CPTS Playbook');
const OUTPUT_FILE = path.join(__dirname, '..', 'src', 'lib', 'guides.generated.ts');

function cleanTitle(filename) {
  return filename
    .replace(/^[0-9]+(\.[0-9]+)?\.\s*/, '') // Remove prefix like "01. " or "10.1 "
    .replace(/\s+[0-9a-f]{32}\.md$/i, '') // Remove Notion hex IDs
    .replace(/\.md$/i, '')
    .trim();
}

function extractHeadings(content) {
  const headings = [];
  for (const line of content.split('\n')) {
    const match = line.match(/^(#{1,3})\s+(.+)$/);
    if (match) {
      headings.push({ level: match[1].length, text: match[2].replace(/[`*#]/g, '').trim() });
    }
  }
  return headings;
}

function extractCommands(content) {
  const commands = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const lang = match[1] || 'bash';
    const code = match[2].trim();
    if (code && !lang.includes('text') && !lang.includes('output')) {
      commands.push({ language: lang, code });
    }
  }
  return commands;
}

function extractTags(content, title) {
  const text = `${title} ${content}`.toLowerCase();
  const candidateTags = [
    'nmap', 'mimikatz', 'bloodhound', 'certipy', 'rubeus', 'ffuf', 'impacket',
    'sqlmap', 'burp', 'hashcat', 'chisel', 'ligolo', 'psexec', 'winrm',
    'kerberoasting', 'asreproast', 'timeroasting', 'timeroast', 'ntp', 'silver ticket', 'golden ticket', 'pass-the-ticket',
    'pass-the-hash', 'linpeas', 'winpeas', 'gtfobins', 'lolbas', 'adcs', 'esc1',
    'ldap', 'smb', 'kerberos', 'graphql', 'jwt', 'idor', 'sqli', 'lfi', 'rce',
    'xss', 'ssrf', 'xxe', 'privesc', 'persistence', 'lateral movement', 'sudo', 'suid',
  ];
  return candidateTags.filter((t) => text.includes(t));
}

function determineCategory(relPath) {
  const normalized = relPath.toLowerCase().replace(/\\/g, '/');
  if (normalized.includes('ad-checklist') || normalized.includes('silver-ticket') || normalized.includes('kerberos')) {
    return 'Active Directory & Kerberos';
  }
  if (normalized.includes('privesc-checklist') || normalized.includes('privilege escalation')) {
    return 'Privilege Escalation';
  }
  if (normalized.includes('web-checklist') || normalized.includes('web')) {
    return 'Web Application Security';
  }
  if (normalized.includes('post-exploitation') || normalized.includes('credential hunting')) {
    return 'Post-Exploitation & Looting';
  }
  if (normalized.includes('cpts')) {
    return 'CPTS Field Playbooks';
  }
  return 'General Methodologies';
}

function walkDirectory(dir, isCpts = false) {
  let results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      results = results.concat(walkDirectory(fullPath, isCpts));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const stat = fs.statSync(fullPath);
      const relPath = path.relative(isCpts ? CPTS_ROOT : NOTES_DIR, fullPath);

      const rawTitle = cleanTitle(entry.name);
      const firstHeading = extractHeadings(content)[0]?.text;
      const title = firstHeading && (rawTitle === 'README' || rawTitle.length < 3) ? firstHeading : rawTitle;

      const category = isCpts ? 'CPTS Field Playbooks' : determineCategory(relPath);
      const subcategory = path.dirname(relPath) !== '.' ? path.dirname(relPath).replace(/\\/g, ' / ') : undefined;
      const id = relPath.replace(/\.md$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

      results.push({
        id,
        title,
        category,
        subcategory,
        filePath: relPath.replace(/\\/g, '/'),
        content,
        headings: extractHeadings(content),
        commands: extractCommands(content),
        tags: extractTags(content, title),
        size: stat.size,
        lineCount: content.split('\n').length,
      });
    }
  }
  return results;
}

console.log('⚡ Compiling reference guides from content/guides...');
const notes = walkDirectory(NOTES_DIR, false);
const cpts = fs.existsSync(CPTS_DIR) ? walkDirectory(CPTS_DIR, true) : [];
const allGuides = [...notes, ...cpts];

const categoryOrder = {
  'Active Directory & Kerberos': 1,
  'Web Application Security': 2,
  'Privilege Escalation': 3,
  'Post-Exploitation & Looting': 4,
  'CPTS Field Playbooks': 5,
  'General Methodologies': 6,
};

allGuides.sort((a, b) => {
  const orderA = categoryOrder[a.category] || 99;
  const orderB = categoryOrder[b.category] || 99;
  if (orderA !== orderB) return orderA - orderB;
  return a.title.localeCompare(b.title);
});

const tsContent = `// AUTO-GENERATED by scripts/compile-guides.mjs — do not edit by hand.
// Source of truth: content/guides/**/*.md
import type { Guide } from '@/content/guide';

export const GUIDES: Guide[] = ${JSON.stringify(allGuides, null, 2)};

export function getGuideById(id: string): Guide | undefined {
  return GUIDES.find((g) => g.id === id);
}

export function searchGuides(query: string, category?: string): Guide[] {
  let list = GUIDES;
  if (category && category !== 'all') {
    list = list.filter((g) => g.category === category);
  }
  if (!query || !query.trim()) return list;

  const q = query.toLowerCase().trim();
  return list.filter(
    (g) =>
      g.title.toLowerCase().includes(q) ||
      g.category.toLowerCase().includes(q) ||
      (g.subcategory && g.subcategory.toLowerCase().includes(q)) ||
      g.tags.some((t) => t.includes(q)) ||
      g.content.toLowerCase().includes(q)
  );
}
`;

fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
fs.writeFileSync(OUTPUT_FILE, tsContent, 'utf8');
console.log(`✓ Compiled ${allGuides.length} guides → ${path.relative(path.join(__dirname, '..'), OUTPUT_FILE)}`);
