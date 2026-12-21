// From the repository root, render page one of every Journal PDF with Poppler.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const { journal_notes, journal_plans } = JSON.parse(readFileSync('data/garden.json', 'utf8'));
const entries = [
  ...journal_notes.filter((n) => n.pdfPages || n.guide),
  ...journal_plans.filter((p) => !p.sheets),
];
mkdirSync('plans/covers', { recursive: true });
for (const { id } of entries) {
  if (!/^[a-z0-9-]+$/.test(id)) throw Error('Unexpected plan id');
  execFileSync('pdftoppm', [
    '-f', '1', '-l', '1', '-singlefile', '-scale-to', '440', '-jpeg', '-jpegopt', 'quality=88',
    'plans/' + id + '.pdf', 'plans/covers/' + id,
  ]);
}
