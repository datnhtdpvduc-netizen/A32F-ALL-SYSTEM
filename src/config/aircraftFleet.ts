import { LocalRepoManifestFile } from '../utils/githubLoader';

export interface AircraftFleetEntry {
  id: string;
  tailReg: string;
  model: string;
  fsn: number;
  msn?: string;
  dataFileName?: string;
  isCustom?: boolean;
}

const CUSTOM_FLEET_STORAGE_KEY = 'a320_custom_aircraft_fleet_v1';

/**
 * Default aircraft fleet registry.
 * Additional .json / .json.gz files placed in /public/avionics-data/
 * (e.g. a320_fsn321_ata_00_100_v3.json.gz) are automatically matched by FSN.
 */
export const DEFAULT_AIRCRAFT_FLEET: AircraftFleetEntry[] = [
  {
    id: 'aircraft-fsn-321',
    tailReg: 'VN-A321',
    model: 'A320-214 (A320F)',
    fsn: 321,
    dataFileName: 'a320_fsn321_ata_00_100_v3.json.gz',
  },
];

export function extractFsnFromFileName(fileName: string): number | null {
  const m = fileName.match(/fsn[_\-\s]*(\d{1,5})/i);
  if (!m) return null;
  const num = Number(m[1]);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function extractModelFromFileName(fileName: string): string {
  const up = fileName.toUpperCase();
  if (up.includes('A321')) return 'A321';
  if (up.includes('A319')) return 'A319';
  if (up.includes('A330')) return 'A330';
  if (up.includes('A350')) return 'A350';
  if (up.includes('A320')) return 'A320F';
  return 'Airbus';
}

export function loadCustomFleetEntries(): AircraftFleetEntry[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_FLEET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is AircraftFleetEntry =>
        Boolean(x && typeof x.id === 'string' && typeof x.tailReg === 'string' && typeof x.fsn === 'number')
    );
  } catch {
    return [];
  }
}

export function saveCustomFleetEntries(entries: AircraftFleetEntry[]): void {
  try {
    window.localStorage.setItem(CUSTOM_FLEET_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Merges default fleet, user-saved tail registrations, and auto-discovered repo JSON files
 * so every uploaded FSN file immediately appears in the Aircraft selector.
 */
export function buildMergedAircraftFleet(
  localFiles: LocalRepoManifestFile[],
  customEntries: AircraftFleetEntry[],
  activeDatasetFsn?: number,
  activeDatasetModel?: string
): AircraftFleetEntry[] {
  const byFsnFile = new Map<number, string>();
  for (const f of localFiles) {
    const fsn = extractFsnFromFileName(f.name);
    if (fsn) byFsnFile.set(fsn, f.name);
  }

  const result: AircraftFleetEntry[] = [];
  const seenIds = new Set<string>();
  const representedFsns = new Set<number>();

  // 1. User custom entries first (allows overriding default tail reg for FSN 321, etc.)
  for (const entry of customEntries) {
    const resolvedFile = entry.dataFileName || byFsnFile.get(entry.fsn);
    result.push({ ...entry, dataFileName: resolvedFile, isCustom: true });
    seenIds.add(entry.id);
    representedFsns.add(entry.fsn);
  }

  // 2. Default fleet entries (skip default FSN if user already customized that exact FSN)
  for (const def of DEFAULT_AIRCRAFT_FLEET) {
    if (seenIds.has(def.id)) continue;
    const resolvedFile = byFsnFile.get(def.fsn) || def.dataFileName;
    if (customEntries.some((c) => c.fsn === def.fsn)) continue;
    result.push({ ...def, dataFileName: resolvedFile });
    seenIds.add(def.id);
    representedFsns.add(def.fsn);
  }

  // 3. Auto-discovered files in public/avionics-data/ for any new FSNs
  for (const f of localFiles) {
    const fsn = extractFsnFromFileName(f.name);
    if (!fsn || representedFsns.has(fsn)) continue;
    const model = extractModelFromFileName(f.name);
    result.push({
      id: `repo-fsn-${fsn}`,
      tailReg: `${model} · FSN ${fsn}`,
      model,
      fsn,
      dataFileName: f.name,
    });
    representedFsns.add(fsn);
  }

  // 4. If an external GitHub dataset with another FSN is currently loaded, ensure it's selectable
  if (activeDatasetFsn && !representedFsns.has(activeDatasetFsn)) {
    result.push({
      id: `loaded-fsn-${activeDatasetFsn}`,
      tailReg: `${activeDatasetModel || 'A320'} (Loaded)`,
      model: activeDatasetModel || 'A320',
      fsn: activeDatasetFsn,
    });
  }

  return result;
}
