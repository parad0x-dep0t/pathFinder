<div align="center">

# 🧭 Pathfinder

### An interactive, **deterministic** penetration-testing & CTF engagement companion

Pathfinder turns a target's open ports and your live engagement state into a prioritized, step-by-step attack plan — **no AI, no guessing, no cloud**. Everything runs in your browser and persists locally.

![Next.js](https://img.shields.io/badge/Next.js-14.2-000000?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-18.3-20232a?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=for-the-badge&logo=typescript)
![Tailwind](https://img.shields.io/badge/Tailwind-3.4-0b1120?style=for-the-badge&logo=tailwindcss)
![Engine](https://img.shields.io/badge/Engine-Deterministic%20·%20No%20AI-d4a94e?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge)

![Pathfinder engagement board](docs/screenshots/01-engagement-board.png)

</div>

---

## Table of Contents

- [What is Pathfinder?](#what-is-pathfinder)
- [Proof of Concept — a 60-second walkthrough](#proof-of-concept--a-60-second-walkthrough)
- [Features](#features)
- [How the deterministic engine works](#how-the-deterministic-engine-works)
- [Screenshots](#screenshots)
- [Installation](#installation)
  - [Option A — Local (Node.js)](#option-a--local-nodejs)
  - [Option B — Docker](#option-b--docker)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Authoring content](#authoring-content)
- [npm scripts](#npm-scripts)
- [Tech stack](#tech-stack)
- [Data, privacy & offline use](#data-privacy--offline-use)
- [Legal & ethical disclaimer](#legal--ethical-disclaimer)
- [License & acknowledgments](#license--acknowledgments)

---

## What is Pathfinder?

Penetration testing and CTF boxes (HackTheBox, Proving Grounds, TryHackMe, HTB Academy / CPTS) follow a repeatable methodology, but keeping that methodology in your head — *"port 88 is open, so AS-REP roast; I just got a shell, so enumerate SUID"* — is where time leaks away.

Pathfinder is a **single-screen workspace** that holds the methodology for you. You describe the target (manually or by pasting an Nmap scan), and Pathfinder continuously evaluates its content library against the target's live state to tell you **what to do next and why** — then gives you copy-paste-ready commands with the target's real values already substituted in.

It bundles:

- **50** service & attack **technique** modules (YAML)
- **68** long-form **field guides** (Markdown)
- a **5-phase master methodology** with **140+** tracked actions
- a **deterministic rule engine** that ranks every action against the current target — **absolutely no LLM / AI is involved**

Everything is static and client-side: no account, no backend, no telemetry. It works on a plane.

---

## Proof of Concept — a 60-second walkthrough

**1 · Create (or import) a target.** Add ports by hand, or paste raw `nmap -sC -sV` / grepable / XML output and let Pathfinder auto-detect ports, services, OS and domain.

![Nmap import](docs/screenshots/09-nmap-import.png)

**2 · Get a ranked, explained next action.** The moment ports exist, the engine reacts. Below, a **Windows** target with **88/389/445** open surfaces *"AS-REP Roasting on Discovered Usernames"* as **IMMEDIATE** — and shows its reasoning: *"✓ Port 88 is open on target."* The 5-phase roadmap underneath tracks progress per phase.

> See the [hero screenshot](#-pathfinder) at the top — that is this exact state, live.

**3 · Feed state back in, watch recommendations change.** Stash a credential in the vault, flip your shell to *"user"* or *"root"*, toggle open ports — each change re-runs the engine. Commands everywhere interpolate your real data:

```
# A technique command as authored:
GetNPUsers.py {{DOMAIN}}/ -usersfile users.txt -dc-ip {{TARGET}} -no-pass

# What Pathfinder renders & copies for the target above:
GetNPUsers.py authority.htb/ -usersfile users.txt -dc-ip 10.10.11.45 -no-pass
```

![Credentials vault](docs/screenshots/04-credentials.png)

**4 · Capture loot, take notes, export a report.** Track flags/creds/findings in the Loot Locker, keep GitHub-flavored-markdown notes, and produce a clean engagement report — all without leaving the page.

That loop — *describe → get prioritized action → act → update state → re-rank* — is the entire product.

---

## Features

### 🗺️ Engagement cockpit
- **5-phase attack roadmap** — Recon & Fingerprinting → Deep Enumeration → Initial Foothold & Exploit → Privilege Escalation → Post-Exploitation & Pivoting, with per-phase completion tracking.
- **Deterministic "Next Action" banner** — the single highest-priority step for the current state, with the conditions that justify it.
- **Engagement timer**, USER/ROOT flag capture, and a live progress ring.
- **Services drawer** — 26 common port presets plus custom ports; toggling a port instantly changes what's recommended.

### ⚡ Live command interpolation
- Commands substitute `{{TARGET}}`, `{{PORT}}`, `{{USERNAME}}`, `{{PASSWORD}}`, `{{DOMAIN}}`, and `{{LHOST}}` with real target/credential data.
- One-click copy with a clean confirmation.

### 🎚️ Adaptive experience levels
- **Beginner** — full explanations, expected output, success indicators and common gotchas.
- **Intermediate** — commands + purpose + key caveats.
- **Pro** — high-density command boxes for speed.

### 🧰 Vault, loot & shell state
- **Credentials vault** — stash users/passwords/hashes; the active credential drives interpolation and recommendations.
- **Loot Locker** — flags, credentials, hashes and confirmed findings in one place.
- **Shell & foothold state** — set OS, access level (none / user / root / SYSTEM) and group memberships to unlock the right privilege-escalation playbooks.

### 📚 Library
- **Techniques** — 50 service/attack modules spanning network services, web, Active Directory, privilege escalation, password cracking and post-exploitation.
- **Methodology** — the full 5-phase, 140+-step master methodology, browsable and filterable.
- **Manual** — 68 long-form field guides rendered as rich markdown.

### 📄 Reporting & notes
- **Report** surface that reflects the whole engagement (target, ports, creds, loot, findings).
- **GFM notes editor** with templates (vuln finding, credential table, flag capture, checklist) and a live split preview.

### 🛡️ Operator niceties
- **Censor / streamer mode** — one-click masking of passwords and hashes for screen-sharing.
- **Nmap importer** — paste `-sC -sV`, grepable, or XML output to create or update a target.
- **Fully offline**, persisted to `localStorage`.

---

## How the deterministic engine works

The heart of Pathfinder is `src/lib/ruleEngine.ts` → `evaluateMethodology(target)`. It is a **pure function**: given the target's state (open ports, OS, domain, shell level, credentials, completed steps), it walks every methodology item, checks its prerequisites and conditions, and sorts each into a tier:

| Tier | Meaning |
|------|---------|
| **immediate** | Conditions fully satisfied right now — do this next |
| **relevant** | Applicable to the target, available soon |
| **conditional** | Needs something first (a shell, a credential, another step) |
| **reRunRecommended** | State changed — worth repeating |
| **completed** | Already marked done |
| **notRelevant** | Doesn't apply to this target |

> From the source:
> ```ts
> /**
>  * Deterministic rule evaluation function.
>  * Given the current target state ... evaluates each methodology item
>  * against its prerequisites, conditions, and relationships.
>  *
>  * Absolutely NO AI / LLM is involved.
>  */
> ```

Because it's deterministic, the same target state always yields the same plan — reproducible, auditable, and instant.

---

## Screenshots

| Methodology | Library |
|---|---|
| ![Methodology](docs/screenshots/02-methodology.png) | ![Library](docs/screenshots/03-library.png) |

| Shell & foothold state | Loot Locker |
|---|---|
| ![Shell](docs/screenshots/05-shell.png) | ![Loot](docs/screenshots/06-loot.png) |

| Notes (GFM, live preview) | Engagement report |
|---|---|
| ![Notes](docs/screenshots/07-notes.png) | ![Report](docs/screenshots/08-report.png) |

---

## Installation

> **Prerequisites:** [Node.js](https://nodejs.org) **18.17+** (tested on 20 & 22) and npm — *or* just Docker. No database, API key, or `.env` is required.

### Option A — Local (Node.js)

```bash
# 1. Clone
git clone https://github.com/parad0x-dep0t/pathFinder.git
cd pathFinder

# 2. Install dependencies
npm install

# 3. Run the dev server (http://localhost:3000)
npm run dev
```

The `predev` hook automatically compiles the YAML techniques and Markdown guides into the generated content modules before the server starts — there is no separate content build step.

**Production build:**

```bash
npm run build   # prebuild compiles content, then next build
npm run start   # serves the optimized build on http://localhost:3000
```

### Option B — Docker

The image uses Next.js **standalone output**, so the final container is small and self-contained. Content is compiled during the image build (via the `prebuild` hook) — nothing extra to do.

**One command (recommended):**

```bash
docker compose up --build
# open http://localhost:3000
```

**Or with plain Docker:**

```bash
docker build -t pathfinder .
docker run --rm -p 3000:3000 pathfinder
# open http://localhost:3000
```

To run on a different host port, change the mapping (e.g. `-p 8080:3000`, or edit the `ports:` line in `docker-compose.yml`).

---

## Architecture

Pathfinder keeps **one source of truth per content type** and compiles it into the app at build time, so the UI always reads consistent, type-checked data.

```
          AUTHORED SOURCE                 BUILD STEP                     CONSUMED BY
┌──────────────────────────────┐   ┌───────────────────────┐   ┌──────────────────────────┐
│ content/**/*.yaml             │ → │ compile-techniques.mjs│ → │ src/lib/techniques.       │
│ (service & attack techniques) │   │                       │   │ generated.ts              │
├──────────────────────────────┤   ├───────────────────────┤   ├──────────────────────────┤
│ content/guides/**/*.md        │ → │ compile-guides.mjs    │ → │ src/lib/guides.generated.ts│
│ (long-form field guides)      │   │                       │   │                          │
├──────────────────────────────┤   └───────────────────────┘   ├──────────────────────────┤
│ src/data/methodologyData.ts   │ ───────── (hand-authored) ──→ │ src/lib/ruleEngine.ts     │
│ (5-phase master methodology)  │                               │ evaluateMethodology()     │
└──────────────────────────────┘                               └──────────────────────────┘
```

- **`src/lib/playbooks.ts`** and **`src/data/learningNotes.ts`** are thin *adapters* that project the unified content into the shapes older views expect, so there is still a single source of truth.
- **`src/lib/libraryContent.ts`** merges techniques + guides at runtime for the Library.
- **`src/lib/recommender.ts`** turns the engine's tiers into the "Next Action" banner.
- **`src/lib/variableResolver.ts`** performs `{{...}}` command interpolation.
- **`src/lib/nmapParser.ts`** parses pasted Nmap output into target data.
- **State** lives in **`src/store/useTargetStore.ts`** (Zustand), persisted to `localStorage` — targets, ports, credentials, shell state, completed steps, notes, loot and UI preferences.

The UI collapses into **three surfaces**, reachable from the left rail:

1. **Engagement** — Board (roadmap) + Credentials / Loot / Shell / Notes.
2. **Library** — Techniques / Methodology / Manual.
3. **Report** — the exportable write-up.

---

## Project structure

```
pathFinder/
├─ content/                 # 📝 authored source of truth
│  ├─ ad/                   #    Active Directory technique YAML
│  ├─ network/              #    network-service technique YAML
│  ├─ web/                  #    web-exploitation technique YAML
│  ├─ privesc/              #    privilege-escalation technique YAML
│  ├─ passwords/            #    password-cracking technique YAML
│  ├─ post-exploitation/    #    post-ex / pivoting technique YAML
│  └─ guides/               #    long-form field guides (Markdown)
├─ scripts/
│  ├─ compile-techniques.mjs#    YAML  → src/lib/techniques.generated.ts
│  └─ compile-guides.mjs    #    MD    → src/lib/guides.generated.ts
├─ src/
│  ├─ app/                  # Next.js App Router (page.tsx, layout.tsx, globals.css)
│  ├─ components/           # UI, grouped by surface (layout, roadmap, library,
│  │                        #   methodology, playbooks, credentials, loot, shell,
│  │                        #   notes, report, recommendations, nmap, ctf, …)
│  ├─ content/              # content schema (zod)
│  ├─ data/                 # methodologyData.ts, learningNotes.ts
│  ├─ lib/                  # ruleEngine, recommender, variableResolver, nmapParser,
│  │                        #   playbooks, libraryContent, *.generated.ts
│  ├─ store/                # useTargetStore.ts (Zustand + persist)
│  └─ types/                # shared TypeScript types & schemas
├─ Dockerfile               # standalone production image
├─ docker-compose.yml       # one-command run
└─ next.config.mjs          # output: 'standalone'
```

---

## Authoring content

All three content types are plain files — add or edit, then just re-run the app (the compile hooks run automatically).

**Add a technique** → create `content/<category>/<name>.yaml` (validated by the schema in `src/content/`). Commands may use `{{TARGET}}`, `{{PORT}}`, `{{USERNAME}}`, `{{PASSWORD}}`, `{{DOMAIN}}`, `{{LHOST}}`.

**Add a field guide** → drop a Markdown file under `content/guides/…`; it is compiled and rendered in the Library's **Manual** tab.

**Edit the methodology / rules** → `src/data/methodologyData.ts` defines the 5-phase items the rule engine evaluates (ports/OS/shell/credential prerequisites and conditions).

Then:

```bash
npm run dev     # predev recompiles content automatically
# (or run the compilers directly:)
node scripts/compile-techniques.mjs
node scripts/compile-guides.mjs
```

---

## npm scripts

| Script | What it does |
|--------|--------------|
| `npm run dev` | Compile content (`predev`) + start the Next.js dev server |
| `npm run build` | Compile content (`prebuild`) + production build (standalone) |
| `npm run start` | Serve the production build |
| `npm run lint` | Next.js / ESLint |

---

## Tech stack

- **Framework:** Next.js 14 (App Router) · React 18
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 3.4 + `@tailwindcss/typography` (clean dark dashboard, single gold accent)
- **State:** Zustand 4 with `persist` (localStorage)
- **Validation:** Zod
- **Markdown:** react-markdown + remark-gfm
- **Graph:** @xyflow/react + dagre (attack-graph view)
- **Content tooling:** js-yaml + gray-matter (build-time compilers)
- **Icons:** lucide-react

---

## Data, privacy & offline use

Pathfinder has **no backend**. Every target, credential, note and piece of loot is stored only in your browser's `localStorage` and never leaves your machine — there is no account, no network call, and no analytics. Clearing site data (or using the in-app **Reset**) wipes everything. Because nothing is server-side, the app works fully offline once loaded.

> Credentials you store are kept in plaintext in `localStorage` for convenience during an engagement. Treat the browser profile accordingly, and use **Censor mode** when screen-sharing.

---

## Legal & ethical disclaimer

> **IMPORTANT.** Pathfinder is for **educational use**, **CTF competitions** (HackTheBox, TryHackMe, Proving Grounds, etc.), and **authorized penetration testing** where you have **explicit, written permission** from the system owner.
>
> Unauthorized access to or testing of systems and networks is illegal. The authors and contributors accept no liability for misuse or for any damage or legal consequences resulting from use of this tool. **You are responsible for your actions.**

---

## License & acknowledgments

- **License:** [MIT](LICENSE).
- **Methodology & sources:** inspired by HackTricks, PayloadsAllTheThings, WADComs, GTFOBins, the LOLBAS Project, Orange Cyberdefense mindmaps, and the HTB Academy CPTS methodology.

<div align="center">

**🧭 Plan the path. Own the box.**

</div>
