/**
 * Guide — the reference content type.
 *
 * Guides are long-form reference prose: checklists, field notes, cheat-sheets.
 * Unlike a `Technique` (one atomic action) or the `Methodology` (the kill-chain
 * decision graph), a Guide is a whole document meant to be read.
 *
 * Source: markdown under content/guides/, compiled to src/lib/guides.generated.ts
 * by scripts/compile-guides.mjs. These types are the app-facing view.
 */

export interface GuideHeading {
  level: number;
  text: string;
}

export interface GuideCommand {
  language: string;
  code: string;
  title?: string;
}

export interface Guide {
  id: string;
  title: string;
  category: string;
  subcategory?: string;
  filePath: string;
  content: string;
  headings: GuideHeading[];
  commands: GuideCommand[];
  tags: string[];
  size: number;
  lineCount: number;
}
