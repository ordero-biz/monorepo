import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readlinkSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const source = join(root, '.agents', 'skills');
const claude = join(root, '.claude');
const destination = join(claude, 'skills');
const optional = process.argv.includes('--if-available');

const sync = () => {
  if (optional && (!existsSync(source) || process.env.CI)) return;

  const skills = new Set(
    readdirSync(source, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() &&
          existsSync(join(source, entry.name, 'SKILL.md'))
      )
      .map((entry) => entry.name)
  );

  for (const folder of [claude, destination]) {
    if (lstatSync(folder, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error(`Refusing to write through linked directory ${folder}`);
    }
    mkdirSync(folder, { recursive: true });
  }

  // Only manage links pointing to the same name in this checkout.
  for (const name of readdirSync(destination)) {
    const link = join(destination, name);
    if (!lstatSync(link).isSymbolicLink()) continue;
    const target = resolve(destination, readlinkSync(link));
    if (relative(join(source, name), target) !== '') continue;
    if (!skills.has(name)) unlinkSync(link);
    skills.delete(name);
  }

  const conflicts = [];
  for (const name of skills) {
    const link = join(destination, name);
    if (lstatSync(link, { throwIfNoEntry: false })) {
      conflicts.push(name);
      continue;
    }
    const target = join(source, name);
    if (process.platform === 'win32') {
      symlinkSync(target, link, 'junction');
    } else {
      symlinkSync(relative(destination, target), link, 'dir');
    }
  }

  if (conflicts.length) {
    throw new Error(
      `Preserved conflicting Claude entries: ${conflicts.join(', ')}`
    );
  }
  console.log('Claude Code skills synced with .agents/skills');
};

try {
  sync();
} catch (error) {
  console.warn(`Skill sync failed. ${error.message}`);
  if (!optional) process.exitCode = 1;
}
