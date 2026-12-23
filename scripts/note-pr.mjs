// A local, opt-in bridge for a single approved note. Never include a browser
// backup, working-tree changes, or credentials in the generated branch.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

export function singleNote(input, garden) {
  const keys = ['area', 'date', 'kind', 'note'];
  if (!input || Object.keys(input).sort().join() !== keys.join() ||
      keys.some(k => typeof input[k] !== 'string'))
    throw Error('Choose an export of one note. Notebook backups are not accepted.');
  const { date, kind, area } = input;
  const note = input.note.trim();
  const day = new Date(date + 'T00:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(day.getTime()) ||
      day.toISOString().slice(0,10) !== date || !['Note','Wish'].includes(kind) ||
      !(area === 'all' || garden.sections.some(s => s.name === area)) || !note || note.length > 3200)
    throw Error('Invalid note date, type, area or text.');
  const hash = createHash('sha256').update(JSON.stringify([date, kind, area, note])).digest('hex');
  const id = 'note-' + date + '-' + hash.slice(0,10);
  if (garden.journal_notes.some(n => n.id === id ||
      (n.date === date && n.kind === kind && (n.area || 'all') === area && n.note === note)))
    throw Error('This note is already in the published journal.');
  return { id, date, kind, area, note };
}

export function createNotePR(input, repo, request) {
  if (!/^[\w-]+\/[\w.-]+$/.test(repo) || repo.endsWith('/..') || repo.endsWith('/.'))
    throw Error('Specify the GitHub repository as owner/name.');
  const api = (...args) => request('repos/' + repo + '/' + args[0], ...args.slice(1));
  const { sha } = api('commits/main');
  const file = api('contents/data/garden.json?ref=' + sha);
  const original = Buffer.from(file.content, 'base64').toString();
  const garden = JSON.parse(original);
  const entry = singleNote(input, garden);
  const branch = 'journal/' + entry.id;
  const title = 'Add garden journal ' + entry.kind.toLowerCase() + ' for ' + entry.date;
  const formatted = JSON.stringify(entry, null, 2).replaceAll('\n', '\n    ');
  const updated = original.replace(/"journal_notes"\s*:\s*\[/, key =>
    key + '\n    ' + formatted + (garden.journal_notes.length ? ',' : ''));
  garden.journal_notes.unshift(entry);
  if (JSON.stringify(JSON.parse(updated)) !== JSON.stringify(garden))
    throw Error('Unexpected journal layout. No branch created.');
  api('git/refs', 'POST', { ref: 'refs/heads/' + branch, sha });
  api('contents/data/garden.json', 'PUT', {
    message: title, sha: file.sha, branch, content: Buffer.from(updated).toString('base64'),
  });
  return api('pulls', 'POST', { title, head: branch, base: 'main',
    body: 'One exported garden note. Review the date, area and wording before merging.' }).html_url;
}

function github(path, method = 'GET', data) {
  const args = ['api', path, '--method', method];
  if (data) args.push('--input', '-');
  return JSON.parse(execFileSync('gh', args, { encoding: 'utf8', input: JSON.stringify(data) }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [path, flag, repo, ...other] = process.argv.slice(2);
  try {
    if (!path || other.length || (flag && (flag !== '--publish' || !repo)))
      throw Error('Usage: node scripts/note-pr.mjs path/to/garden-note.json [--publish owner/repo]');
    const input = JSON.parse(readFileSync(path, 'utf8'));
    if (flag) console.log(createNotePR(input, repo, github));
    else {
      const garden = JSON.parse(readFileSync(new URL('../data/garden.json',import.meta.url), 'utf8'));
      console.log('Local preview only. Publishing shares this note in the repository.');
      console.log(JSON.stringify(singleNote(input, garden), null, 2));
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
