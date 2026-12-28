// Builds the list of open-source licenses shown in the app (Profile > Licenses).
//   npm run build:licenses
// Reads package-lock.json (every package that is not development-only) and the license files in
// node_modules, and writes src/content/licenses.generated.json. Run it after changing dependencies;
// tests/licenses.test.ts fails when the list no longer matches package-lock.json.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Locked = { version?: string; license?: string; dev?: boolean; link?: boolean };
export type LicensePackage = { name: string; version: string; license: string; copyright?: string };
export type LicenseData = { packages: LicensePackage[]; texts: Record<string, string> };

const root = join(import.meta.dirname, '..');

/** Packages that ship with the app or are needed to build it: everything not marked dev-only. */
export function lockedPackages(): { path: string; name: string; version: string; license: string }[] {
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')) as { packages: Record<string, Locked> };
  return Object.entries(lock.packages)
    .filter(([path, p]) => path && !p.dev && !p.link && p.version)
    .map(([path, p]) => ({
      path,
      name: path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length),
      version: p.version!,
      license: p.license ?? 'See package',
    }));
}

const isCopyright = (line: string) => /^\s*(copyright\b|\(c\)|©)/i.test(line) && !/^\s*copyright notice/i.test(line);

function licenseFile(dir: string): string | null {
  if (!existsSync(dir)) return null;
  const file = readdirSync(dir).find((f) => /^(licen[sc]e|copying)(\.(md|txt|markdown))?$/i.test(f) || /^licen[sc]e-mit(\.txt)?$/i.test(f));
  return file ? readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n') : null;
}

function build(): LicenseData {
  const seen = new Map<string, LicensePackage>();
  // Per license id: each distinct text without its copyright lines, with how often it occurs.
  const bodies = new Map<string, Map<string, number>>();

  for (const p of lockedPackages()) {
    const key = `${p.name}@${p.version}`;
    if (seen.has(key)) continue;
    const text = licenseFile(join(root, p.path));
    const lines = text?.split('\n') ?? [];
    const copyright = lines
      .filter(isCopyright)
      .map((l) => l.trim().replace(/\s+/g, ' '))
      .slice(0, 3)
      .join(' · ')
      .slice(0, 240);
    seen.set(key, { name: p.name, version: p.version, license: p.license, ...(copyright ? { copyright } : {}) });
    if (text) {
      const body = lines.filter((l) => !isCopyright(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
      const counts = bodies.get(p.license) ?? new Map<string, number>();
      counts.set(body, (counts.get(body) ?? 0) + 1);
      bodies.set(p.license, counts);
    }
  }

  // The most common wording of each license stands for all packages under it.
  const texts: Record<string, string> = {};
  for (const [license, counts] of [...bodies].sort(([a], [b]) => a.localeCompare(b))) {
    texts[license] = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  }
  // The display font ships with its own license file.
  texts['OFL-1.1'] = readFileSync(join(root, 'assets/fonts/JosefinSans-OFL.txt'), 'utf8').replace(/\r\n/g, '\n').trim();

  const packages = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
  return { packages, texts };
}

if (process.argv[1]?.endsWith('build-licenses.ts')) {
  const data = build();
  writeFileSync(join(root, 'src/content/licenses.generated.json'), JSON.stringify(data, null, 1) + '\n');
  const missing = data.packages.filter((p) => !data.texts[p.license]).map((p) => `${p.name} (${p.license})`);
  console.log(`${data.packages.length} packages, ${Object.keys(data.texts).length} license texts`);
  if (missing.length) console.log(`No license text found for: ${missing.join(', ')}`);
}
