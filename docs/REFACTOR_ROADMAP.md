# Pathfinder — Refactor Roadmap

> A phased plan to turn Pathfinder from a capable-but-sprawling tool into a
> focused, maintainable product. **This is a consolidation, not a rewrite** —
> every phase ships independently and leaves the app working.

---

## 1. What Pathfinder is (the one true job)

> *"Given what I currently know about this target, tell me what to do next,
> give me the exact command, and let me track what I find — offline."*

That loop is the product. Everything else is either a view onto it or
supporting scaffolding. The current foundations worth keeping:

- **Offline / local-first** (no backend, runs anywhere).
- **A deterministic rule engine** (`src/lib/ruleEngine.ts`) — the best part.
- **Deep content** — AD, network services, web, privesc, post-exploit.
- **Stack**: Next.js 14 + React + Zustand + Tailwind. Fine as-is.

---

## 2. Why it feels messy (root causes)

| # | Problem | Evidence in the repo |
|---|---------|----------------------|
| 1 | **3–4 overlapping content systems** describing the same techniques | `src/data/methodologyData.ts` (hand-coded), `knowledge/*.yaml` → `generatedPlaybooks.json`, `notes_knowledge_base/*.md` + `notion_cpts_notes/` → `notesKnowledgeData.ts`, plus `src/data/learningNotes.ts` keyed by step id |
| 2 | **4 parallel command surfaces** that overlap ~80% | Plays, Method, Manual views + Learn-mode overlay |
| 3 | **Navigation sprawl** | 9+ icon-rail destinations, flat, no hierarchy |
| 4 | **Inconsistent rules per view** | Plays requires an active target; Method/Manual don't |
| 5 | **Fragile build pipeline** | Generated files committed beside sources and drift (stale `generatedPlaybooks.json`, orphaned `rsync`/`file-upload` playbooks) |
| 6 | **Loosely-typed persisted state** | localStorage blobs; demo/test state leaks between sessions |

The core insight: **this is an information-architecture + data-duplication
problem, not a code-quality problem.** 3 content systems should be 1; 9 views
should be 3.

---

## 3. Target architecture

### 3.1 One knowledge graph (single source of truth)

Every piece of knowledge becomes one `Technique` entity in **one** schema,
authored as flat files (YAML or MDX), validated by `zod`, compiled once:

```ts
interface Technique {
  id: string;
  title: string;
  phase: Phase;              // recon | enum | foothold | credAccess | privesc | lateral | postExploit | report
  category: string;         // smb | http | kerberos | adcs | web-injection | ...
  environments: Env[];      // windows | linux | ad | web | network | cloud | general

  // When is this relevant? (feeds the recommender)
  triggers: {
    ports?: number[];
    services?: string[];
    requiresFindings?: string[];     // all of
    requiresAnyFindings?: string[];  // one of
    requiresCreds?: boolean;
    requiresDomainCreds?: boolean;
    requiresShell?: boolean;
    os?: TargetOS[];
  };

  produces: Finding[];       // what confirming this unlocks downstream
  commands: { title: string; cmd: string; note?: string }[];

  // Teaching layer (Learn-mode = just a toggle, not a separate file)
  why?: string;
  detection?: string;
  references?: string[];
  tags?: string[];

  // Graph edges (power the attack graph + "next steps")
  edges?: { type: 'requires' | 'enables' | 'leadsTo'; target: string }[];
}
```

**Everything derives from this:**

- *Methodology view* = techniques grouped by `phase`.
- *Playbooks/Services view* = techniques grouped by `category` / filtered by `triggers.ports`.
- *Knowledge base* = full-text search over techniques.
- *Recommender* = `evaluateTechniques(technique[], targetState)` (the existing rule engine, retargeted).
- *Attack graph* = nodes = techniques, edges = `edges`.
- *Learn-mode* = render `why` / `detection` inline.

One dataset, many projections. No duplication, no drift, and a contributor
adds a technique by writing **one file**.

### 3.2 Three surfaces (down from 9 tabs)

1. **Engagement** (the cockpit — where 90% of time is spent)
   - Target panel + CTF HUD (timer, flags, difficulty, progress)
   - **Next Moves**: ranked recommendations (the rule engine)
   - One-click capture: finding / credential / hash / flag
   - Side panels: Loot, Creds, Shell, Notes *(were top-level tabs)*
2. **Library** (reference — merges Plays + Method + Manual)
   - One searchable, filterable browser (by phase / service / tag)
   - Learn-mode = inline toggle, not a separate surface
3. **Report** (output)
   - Generate a markdown writeup from engagement state (target meta →
     timeline → flags → loot → findings → methodology progress)

### 3.3 The attack graph as the spine

Promote the currently-disabled `AttackGraphView` to the heart of the
Engagement surface: techniques light up as the target's findings satisfy their
`edges`. This is Pathfinder's differentiator — a *live, state-aware* attack
path, which off-the-shelf cheatsheets don't do.

### 3.4 State & persistence

- Move engagement state from loose localStorage blobs to **IndexedDB** with a
  **versioned, typed schema** + migrations.
- Add **import / export** of an engagement (JSON) so people can share or back
  up a box.
- Keep demo/sample data isolated from real engagements.

---

## 4. The core loop (make it impossible to miss)

```
Import nmap ─▶ target materializes ─▶ ranked "Next Moves"
     ▲                                          │
     │                                          ▼
   export  ◀── record finding / cred (1 click) ─┘   (recommender + graph update)
```

Onboard with a **prebuilt sample target** so a first-time user sees the loop
in ~5 seconds instead of an empty welcome screen.

---

## 5. Phased plan (each phase ships on its own)

### Phase 0 — Stop the bleeding *(small, do first)*
- Make generated artifacts reproducible and un-committed drift impossible:
  either (a) git-ignore `src/lib/generatedPlaybooks.json` + `notesKnowledgeData.ts`
  and generate on build, or (b) add a CI check that fails if they're stale.
- Fix target-gating inconsistency (one rule for which views need a target).
- **Done when:** a fresh `npm run build` never produces a dirty git tree.

### Phase 1 — Unify the content schema *(the keystone)*
- Define the `Technique` schema + `zod` validator in `src/content/schema.ts`.
- Write one compiler: `content/**/*.yaml` → `src/lib/techniques.generated.ts`.
- **Migrate incrementally**, source by source, into `content/`:
  1. `knowledge/*.yaml` playbooks (closest shape already).
  2. `methodologyData.ts` phases.
  3. `notes_knowledge_base` + `notion_cpts_notes` (as long-form technique bodies).
  4. Fold `learningNotes.ts` into each technique's `why`/`detection`.
- Keep old views pointed at shims until Phase 2.
- **Done when:** one dataset; the three old content files are deleted.

### Phase 2 — Collapse the views
- Build **Library** as a single query view over techniques (replaces Plays +
  Method + Manual).
- Retarget `ruleEngine.ts` to operate on `Technique` (keep the stage/finding
  logic added recently).
- **Done when:** Plays/Method/Manual are gone, replaced by Engagement + Library.

### Phase 3 — Engagement cockpit + state model
- Merge Loot/Creds/Shell/Notes into Engagement as panels.
- Move persistence to IndexedDB + versioned schema; add import/export.
- Add the prebuilt sample target + onboarding.
- **Done when:** nav is 3 surfaces; state is typed and migratable.

### Phase 4 — Attack graph as the spine
- Re-enable `AttackGraphView`, drive it from `Technique.edges` + target state.
- Make it the default Engagement visualization.
- **Done when:** graph lights up live as findings are recorded.

### Phase 5 — Report + polish
- Report generator (markdown export) from engagement state.
- Visual pass: one accent color, calmer density, consistent spacing.
- **Done when:** a full box run can be exported as a clean writeup.

---

## 6. What NOT to do (non-goals)

- **No backend / accounts / telemetry.** Local-first is a feature.
- **No stack change.** Next.js + Zustand + Tailwind stay.
- **No big-bang rewrite.** Every phase is independently shippable and revertible.
- **Don't gut the content.** The library depth is the moat — migrate it, don't
  rewrite it.

---

## 7. Effort sketch (rough)

| Phase | Relative size | Risk |
|-------|---------------|------|
| 0 — Hygiene | S | Low |
| 1 — Unify schema | L | Medium (migration volume) |
| 2 — Collapse views | M | Medium |
| 3 — Cockpit + state | M | Medium (IndexedDB migration) |
| 4 — Attack graph | M | Low (component already exists) |
| 5 — Report + polish | S–M | Low |

**Recommended order of value:** Phase 0 → 1 → 2 give the biggest "it feels
clean now" payoff. Phases 4–5 are the differentiators you demo to people.

---

---

## 8. Implementation status & refinements

Work is happening on the local branch `refactor/consolidation`.

**Refinements adopted while building (supersede §3 where they differ):**
- **One shared 8-phase taxonomy** — `recon → enumeration → foothold →
  credentials → privesc → lateral → post-exploitation → reporting` — that both
  service playbooks and the 15-phase methodology map onto (`src/content/schema.ts`).
- **Three content types, not one.** The original "one Technique to rule them
  all" was too flat. The honest model:
  - `Technique` (actionable, from service playbooks) — `content/<service>/*.yaml`.
  - **Methodology** — the kill-chain `phase → category → item` graph with a
    rich condition model and relationship/next-step links. It *drives the
    deterministic recommender*, so it keeps its own type in
    `src/data/methodologyData.ts`. Flattening it into `Technique` was lossy, so
    it stays authoritative.
  - `Guide` (long-form reference prose) — checklists/field notes.
  Each type is the single owner of its domain; there is no duplicate copy.
- **The Library is a merged READ projection**, not a third copy. `libraryContent.ts`
  projects service techniques *and* methodology items into the flat `Technique`
  shape at runtime so everything is browsable in one place, without copying
  methodology data.
- **De-duplication of overlapping topics is a curation step, not automated.**

**Done (Phase 1 — structured content):**
- `src/content/schema.ts` — unified `Technique`/`Playbook` schema + 8-phase taxonomy.
- `scripts/compile-techniques.mjs` — compiler + authoritative zod validator →
  `src/lib/techniques.generated.ts`.
- `content/<service>/*.yaml` — **50 service playbooks / 173 techniques**, with the
  `learningNotes` overlay folded into each technique.

**Done (Phase 2 — collapse onto the unified data):**
- **Library view** (`LibraryView` + `libraryContent.ts`): one searchable,
  phase-grouped, filterable surface over **all 219 techniques** (service +
  methodology, merged at runtime).
- **`playbooks.ts` is now an adapter** over `techniques.generated.ts` — verified
  byte-for-byte lossless against the old `generatedPlaybooks.json`.
- **`learningNotes.ts` is now an adapter** deriving notes from each technique
  (64/64 parity).
- **Build pipeline** compiles `content/` (`compile-techniques.mjs`).
- **Deleted:** `generatedPlaybooks.json`, `knowledge/*.yaml`,
  `compile-knowledge.mjs`, the lossy `content/methodology/*.yaml` duplicate, and
  the one-time migration scripts.
- **Recommender untouched:** `methodologyData.ts` + `ruleEngine.ts` are
  byte-identical, so recommendation behaviour is unchanged.

**Done (Phase 3 — Guides):**
- `src/content/guide.ts` defines the `Guide` reference type.
- Markdown moved under `content/guides/`; all authored content now lives under
  `content/` (techniques + guides). Methodology stays code-level (it drives the
  engine).
- `scripts/compile-guides.mjs` → `src/lib/guides.generated.ts` (67 guides,
  verified identical to the old data). Manual view reads the `Guide` module.
- Removed dead code: `notesKnowledgeData.ts`, `build-notes-knowledge.mjs`, and
  the orphaned `NotionKnowledgeHub.tsx` / `notionNotesData.ts`.

**Content consolidation is complete.** Three content types, each single-sourced,
no duplication:
| Type | Source | Compiled to |
| --- | --- | --- |
| Technique | `content/<service>/*.yaml` | `techniques.generated.ts` |
| Guide | `content/guides/**/*.md` | `guides.generated.ts` |
| Methodology | `src/data/methodologyData.ts` | — (drives the recommender) |

**Done (Phase 4 — view collapse onto the 3 surfaces):**
- Icon rail reduced from 10 content tabs to 5: **Engage · Services · Plays ·
  Library · Report**, mapping to the three core surfaces (§3.2).
- **Engagement** surface: Board + Credentials + Loot + Shell + Notes folded into
  one cockpit with an in-surface sub-tab bar (`EngagementTabs`). Services/Plays
  remain as rail drawers feeding it.
- **Library** surface: unified Technique Library + Methodology browser + Manual
  behind one sub-tab bar (`LibraryTabs`: Techniques / Methodology / Manual).
- **Report** surface (new): `ReportView` generates a shareable markdown writeup
  from target state (overview, flags, services, credentials, findings, completed
  methodology steps, notes) with a secrets-hidden toggle, copy, and `.md`
  download.
- All sub-tabs drive the existing store `activeView` values, so deep links (e.g.
  the recommender's "Open in Methodology") still resolve. No view component was
  rewritten; `methodologyData.ts` + `ruleEngine.ts` remain untouched.

**Remaining (optional polish):**
- Consider folding Services/Plays into the Engagement surface (currently rail
  drawers) for a strict 3-entry rail.
- Optional: human-curated de-duplication of overlapping service/methodology
  techniques.

---

*Planning document + live status. The target architecture (§3) is partially
implemented on `refactor/consolidation`; see §8 for what has actually landed.*
