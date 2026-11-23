import { LocalRepoManifestFile } from '../utils/githubLoader';

export interface FsnBatchRange {
  start: number;
  end: number;
  label: string;
}

export interface AircraftFleetEntry {
  id: string;
  tailReg: string;
  model: string;
  fsn: number;
  msn: string;
  engine: string;
  fsnBatch: FsnBatchRange;
  isCustom?: boolean;
}

export type EdocManualType = 'AWL' | 'ESPM' | 'AWM' | 'ASM' | 'AIPC' | 'TSM' | 'PIPC' | 'COMBINED';

export interface EdocFsnPackage {
  /** Unique package key, e.g. "FSN321" or "FSN301-350" */
  key: string;
  primaryFsn: number;
  fsnStart: number;
  fsnEnd: number;
  batchRange: FsnBatchRange;
  modelHint: string;
  awlFile?: LocalRepoManifestFile;
  espmFile?: LocalRepoManifestFile;
  awmFile?: LocalRepoManifestFile;
  asmFile?: LocalRepoManifestFile;
  aipcFile?: LocalRepoManifestFile;
  tsmFile?: LocalRepoManifestFile;
  pipcFile?: LocalRepoManifestFile;
  combinedFile?: LocalRepoManifestFile;
  allFiles: LocalRepoManifestFile[];
}

export interface AircraftEdocMatch {
  pkg: EdocFsnPackage | null;
  matchType: 'EXACT' | 'RANGE' | 'BATCH' | 'FLEET' | 'NONE';
}

const CUSTOM_FLEET_STORAGE_KEY = 'vjc_custom_aircraft_fleet_v2';

/**
 * Computes Airbus official 50-aircraft VJC FSN batch (Lô FSN) for any FSN number.
 * Matches the Effectivity Cross Reference Table in Airbus eDOC:
 * 1..50 -> 001-050, 51..100 -> 051-100, 301..350 -> 301-350, 851..900 -> 851-900, etc.
 */
export function getFsnBatchForNumber(fsn: number): FsnBatchRange {
  const safe = Math.max(1, Math.floor(fsn));
  const start = Math.floor((safe - 1) / 50) * 50 + 1;
  const end = start + 49;
  const pad = (n: number) => String(n).padStart(3, '0');
  return {
    start,
    end,
    label: `${pad(start)}-${pad(end)}`,
  };
}

/**
 * Compact tuple representation of the official 121-aircraft VJC Fleet List
 * [msn, model, tailReg, engine, fsn]
 */
const RAW_VJC_FLEET: ReadonlyArray<readonly [string, string, string, string, number]> = [
  // Page 1 (48 aircraft)
  ['2745', '320-214', 'VN-A679', 'CFM56-5B4/P', 801],
  ['3739', '320-214', 'VN-A666', 'CFM56-5B4/3', 601],
  ['3791', '320-214', 'VN-A668', 'CFM56-5B4/3', 602],
  ['4049', '320-214', 'VN-A669', 'CFM56-5B4/3', 603],
  ['4190', '320-214', 'VN-A689', 'CFM56-5B4/3', 651],
  ['4193', '320-214', 'VN-A699', 'CFM56-5B4/3', 652],
  ['4504', '320-214', 'VN-A691', 'CFM56-5B4/3', 703],
  ['4907', '320-214', 'HS-VKD', 'CFM56-5B4/3', 705],
  ['5295', '321-211', 'VN-A651', 'CFM56-5B3/3', 301],
  ['5879', '320-214', 'HS-VKT', 'CFM56-5B4/3', 754],
  ['6184', '320-214', 'HS-VKS', 'CFM56-5B4/3', 151],
  ['6242', '320-214', 'HS-VKN', 'CFM56-5B4/3', 504],
  ['6341', '320-214', 'VN-A658', 'CFM56-5B4/3', 101],
  ['6378', '320-214', 'HS-VKB', 'CFM56-5B4/3', 102],
  ['6457', '320-214', 'VN-A650', 'CFM56-5B4/3', 103],
  ['6498', '320-214', 'VN-A655', 'CFM56-5B4/3', 104],
  ['6526', '321-211', 'VN-A532', 'CFM56-5B3/3', 1],
  ['6584', '320-214', 'VN-A656', 'CFM56-5B4/3', 105],
  ['6615', '321-211', 'VN-A522', 'CFM56-5B3/3', 2],
  ['6673', '321-271N', 'VN-A540', 'PW1133G-JM', 412],
  ['6696', '321-211', 'HS-VKG', 'CFM56-5B3/3', 302],
  ['6738', '320-214', 'VN-A662', 'CFM56-5B4/3', 106],
  ['6779', '320-214', 'VN-A663', 'CFM56-5B4/3', 107],
  ['6852', '321-211', 'HS-VKH', 'CFM56-5B3/3', 303],
  ['6878', '320-214', 'HS-VKC', 'CFM56-5B4/3', 108],
  ['6936', '321-211', 'VN-A667', 'CFM56-5B3/3', 304],
  ['6958', '320-214', 'VN-A671', 'CFM56-5B4/3', 109],
  ['6968', '321-211', 'HS-VKR', 'CFM56-5B3/3', 3],
  ['6997', '320-214', 'VN-A672', 'CFM56-5B4/3', 110],
  ['7003', '321-211', 'VN-A535', 'CFM56-5B3/3', 4],
  ['7048', '321-211', 'VN-A542', 'CFM56-5B3/3', 5],
  ['7055', '321-211', 'VN-A544', 'CFM56-5B3/3', 6],
  ['7143', '321-211', 'VN-A673', 'CFM56-5B3/3', 305],
  ['7167', '320-214', 'VN-A675', 'CFM56-5B4/3', 111],
  ['7170', '320-214', 'VN-A676', 'CFM56-5B4/3', 112],
  ['7241', '321-211', 'VN-A677', 'CFM56-5B3/3', 306],
  ['7278', '321-211', 'VN-A683', 'CFM56-5B3/3', 307],
  ['7342', '321-211', 'VN-A684', 'CFM56-5B3/3', 308],
  ['7427', '321-211', 'VN-A685', 'CFM56-5B3/3', 309],
  ['7454', '321-211', 'VN-A687', 'CFM56-5B3/3', 310],
  ['7655', '321-211', 'VN-A630', 'CFM56-5B3/3', 311],
  ['7658', '321-211', 'VN-A640', 'CFM56-5B3/3', 312],
  ['7675', '321-211', 'VN-A631', 'CFM56-5B3/3', 313],
  ['7680', '321-211', 'HS-VKL', 'CFM56-5B3/3', 51],
  ['7684', '321-211', 'VN-A641', 'CFM56-5B3/3', 314],
  ['7689', '321-211', 'VN-A642', 'CFM56-5B3/3', 315],
  ['7715', '321-211', 'HS-VKM', 'CFM56-5B3/3', 52],
  ['7888', '321-211', 'VN-A632', 'CFM56-5B3/3', 316],
  // Page 2 (49 aircraft)
  ['7894', '321-211', 'VN-A633', 'CFM56-5B3/3', 317],
  ['7898', '321-211', 'VN-A634', 'CFM56-5B3/3', 318],
  ['7919', '321-211', 'VN-A635', 'CFM56-5B3/3', 319],
  ['7933', '321-211', 'VN-A636', 'CFM56-5B3/3', 320],
  ['7940', '321-211', 'VN-A643', 'CFM56-5B3/3', 321],
  ['7953', '321-211', 'VN-A644', 'CFM56-5B3/3', 322],
  ['7962', '321-211', 'VN-A645', 'CFM56-5B3/3', 323],
  ['7991', '321-271N', 'VN-A646', 'PW1133G-JM', 401],
  ['7998', '321-211', 'VN-A637', 'CFM56-5B3/3', 324],
  ['8032', '321-211', 'HS-VKJ', 'CFM56-5B3/3', 325],
  ['8034', '321-211', 'VN-A639', 'CFM56-5B3/3', 326],
  ['8061', '321-211', 'VN-A647', 'CFM56-5B3/3', 327],
  ['8076', '321-211', 'VN-A648', 'CFM56-5B3/3', 328],
  ['8153', '321-211', 'VN-A649', 'CFM56-5B3/3', 329],
  ['8199', '321-271N', 'VN-A653', 'PW1133G-JM', 402],
  ['8215', '321-211', 'VN-A657', 'CFM56-5B3/3', 330],
  ['8274', '321-271N', 'VN-A654', 'PW1133G-JM', 403],
  ['8289', '321-271N', 'VN-A693', 'PW1133G-JM', 404],
  ['8302', '321-271N', 'VN-A674', 'PW1133G-JM', 405],
  ['8389', '321-271N', 'VN-A697', 'PW1133G-JM', 406],
  ['8393', '321-211', 'VN-A698', 'CFM56-5B3/3', 331],
  ['8436', '321-271N', 'VN-A694', 'PW1133G-JM', 407],
  ['8461', '321-271N', 'VN-A652', 'PW1133G-JM', 408],
  ['8605', '321-211', 'VN-A629', 'CFM56-5B3/3', 334],
  ['8670', '321-211', 'VN-A661', 'CFM56-5B3/3', 335],
  ['8676', '321-211', 'VN-A670', 'CFM56-5B3/3', 336],
  ['8762', '321-271N', 'VN-A600', 'PW1133G-JM', 409],
  ['8790', '321-271N', 'VN-A607', 'PW1133G-JM', 410],
  ['9011', '321-271NX', 'VN-A521', 'PW1133G-JM', 853],
  ['9059', '321-271NX', 'VN-A531', 'PW1133G-JM', 852],
  ['9364', '321-271NX', 'VN-A523', 'PW1133G-JM', 854],
  ['9401', '321-271NX', 'VN-A524', 'PW1133G-JM', 855],
  ['9515', '321-271NX', 'VN-A533', 'PW1133G-JM', 856],
  ['10084', '321-271NX', 'VN-A534', 'PW1133G-JM', 857],
  ['10317', '321-271NX', 'VN-A527', 'PW1133G-JM', 863],
  ['10380', '321-271NX', 'VN-A528', 'PW1133G-JM', 865],
  ['10434', '321-271NX', 'VN-A526', 'PW1133G-JM', 862],
  ['10441', '321-271NX', 'VN-A529', 'PW1133G-JM', 864],
  ['11107', '321-271NX', 'VN-A545', 'PW1133G-JM', 875],
  ['11422', '321-271NX', 'VN-A525', 'PW1133G-JM', 867],
  ['11453', '321-271NX', 'VN-A530', 'PW1133G-JM', 866],
  ['11507', '321-271NX', 'VN-A536', 'PW1133G-JM', 868],
  ['11562', '321-271NX', 'VN-A538', 'PW1133G-JM', 869],
  ['12010', '321-271NX', 'VN-A547', 'PW1133G-JM', 876],
  ['12080', '321-271NX', 'VN-A537', 'PW1133G-JM', 871],
  ['12186', '321-271NX', 'VN-A546', 'PW1133G-JM', 874],
  ['12188', '321-271NX', 'VN-A539', 'PW1133G-JM', 870],
  ['12199', '321-271NX', 'VN-A548', 'PW1133G-JM', 877],
  ['12241', '321-271NX', 'VN-A543', 'PW1133G-JM', 872],
  // Page 3 (24 aircraft)
  ['12266', '321-271NX', 'VN-A550', 'PW1133G-JM', 873],
  ['12315', '321-271NX', 'VN-A549', 'PW1133G-JM', 878],
  ['12520', '321-271NX', 'VN-A500', 'PW1133G-JM', 879],
  ['12536', '321-271NX', 'VN-A516', 'PW1133G-JM', 880],
  ['12787', '321-271NX', 'VN-A552', 'PW1133G-JM', 881],
  ['12878', '321-271NX', 'VN-A578', 'PW1133G-JM', 882],
  ['12894', '321-271NX', 'VN-A553', 'PW1133G-JM', 884],
  ['12918', '321-271NX', 'VN-A580', 'PW1133G-JM', 883],
  ['12958', '321-271NX', 'VN-A554', 'PW1133G-JM', 886],
  ['12981', '321-271NX', 'VN-A551', 'PW1133G-JM', 885],
  ['12994', '321-271NX', 'VN-A575', 'PW1133G-JM', 887],
  ['13089', '321-271NX', 'VN-A200', 'PW1133G-JM', 888],
  ['13191', '321-271NX', 'VN-A201', 'PW1133G-JM', 889],
  ['13218', '321-271NX', 'VN-A202', 'PW1133G-JM', 890],
  ['13253', '321-271NX', 'VN-A204', 'PW1133G-JM', 892],
  ['13320', '321-271NX', 'VN-A203', 'PW1133G-JM', 891],
  ['13501', '321-271NX', 'VN-A207', 'PW1133G-JM', 895],
  ['13512', '321-271NX', 'VN-A205', 'PW1133G-JM', 893],
  ['13555', '321-271NX', 'VN-A206', 'PW1133G-JM', 894],
  ['13577', '321-271NX', 'VN-A208', 'PW1133G-JM', 896],
  ['13632', '321-271NX', 'VN-A209', 'PW1133G-JM', 897],
  ['13202', '321-271NY', 'VN-A213', 'PW1133GR-JM', 201],
  ['13476', '321-271NY', 'VN-A214', 'PW1133GR-JM', 202],
  ['13615', '321-271NY', 'VN-A215', 'PW1133GR-JM', 203],
];

export const VJC_FLEET_LIST: AircraftFleetEntry[] = RAW_VJC_FLEET.map(
  ([msn, model, tailReg, engine, fsn]) => ({
    id: `vjc-${tailReg.toLowerCase()}`,
    tailReg,
    model,
    fsn,
    msn,
    engine,
    fsnBatch: getFsnBatchForNumber(fsn),
  })
);

export const DEFAULT_AIRCRAFT_ID = 'vjc-vn-a643'; // VN-A643 · FSN 321 (Lô 301-350)

export function extractFsnRangeFromFileName(
  fileName: string
): { start: number; end: number; primary: number } | null {
  // Matches FSN301-350, FSN_301_350, FSN321, etc.
  const rangeMatch = fileName.match(/fsn[_\-\s]*(\d{1,4})[_\-](\d{1,4})/i);
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    if (Number.isFinite(a) && Number.isFinite(b) && a > 0 && b >= a) {
      return { start: a, end: b, primary: a };
    }
  }
  const singleMatch = fileName.match(/fsn[_\-\s]*(\d{1,4})/i);
  if (singleMatch) {
    const num = Number(singleMatch[1]);
    if (Number.isFinite(num) && num > 0) {
      return { start: num, end: num, primary: num };
    }
  }
  return null;
}

export function detectManualTypeFromFileName(fileName: string): EdocManualType {
  const up = fileName.toUpperCase();
  if (/[_\-\s]AWL(?:\.JSON|$)/.test(up)) return 'AWL';
  if (/[_\-\s]ESPM(?:\.JSON|$)/.test(up)) return 'ESPM';
  if (/[_\-\s]AWM(?:\.JSON|$)/.test(up)) return 'AWM';
  if (/[_\-\s]ASM(?:\.JSON|$)/.test(up)) return 'ASM';
  if (/[_\-\s]AIPC(?:\.JSON|$)/.test(up)) return 'AIPC';
  if (/[_\-\s]TSM(?:\.JSON|$)/.test(up)) return 'TSM';
  if (/[_\-\s]PIPC/.test(up)) return 'PIPC';
  return 'COMBINED';
}

export function extractModelFromFileName(fileName: string): string {
  const up = fileName.toUpperCase();
  if (up.includes('A321')) return 'A321';
  if (up.includes('A319')) return 'A319';
  if (up.includes('A330')) return 'A330';
  if (up.includes('A350')) return 'A350';
  if (up.includes('A320')) return 'A320';
  return 'Airbus';
}

/**
 * Groups split eDOC files in public/avionics-data/ (e.g. A320_FSN321_AWL.json.gz,
 * A320_FSN321_ESPM.json.gz, ...) into per-FSN / per-batch packages.
 */
export function groupLocalEdocPackages(
  localFiles: LocalRepoManifestFile[]
): EdocFsnPackage[] {
  const pkgMap = new Map<string, EdocFsnPackage>();

  for (const file of localFiles) {
    const fsnRange = extractFsnRangeFromFileName(file.name);
    if (!fsnRange) continue;

    const key =
      fsnRange.start === fsnRange.end
        ? `FSN${fsnRange.start}`
        : `FSN${fsnRange.start}-${fsnRange.end}`;

    let pkg = pkgMap.get(key);
    if (!pkg) {
      pkg = {
        key,
        primaryFsn: fsnRange.primary,
        fsnStart: fsnRange.start,
        fsnEnd: fsnRange.end,
        batchRange:
          fsnRange.start === fsnRange.end
            ? getFsnBatchForNumber(fsnRange.primary)
            : {
                start: fsnRange.start,
                end: fsnRange.end,
                label: `${String(fsnRange.start).padStart(3, '0')}-${String(fsnRange.end).padStart(3, '0')}`,
              },
        modelHint: extractModelFromFileName(file.name),
        allFiles: [],
      };
      pkgMap.set(key, pkg);
    }

    pkg.allFiles.push(file);
    const manual = detectManualTypeFromFileName(file.name);
    if (manual === 'AWL') pkg.awlFile = file;
    else if (manual === 'ESPM') pkg.espmFile = file;
    else if (manual === 'AWM') pkg.awmFile = file;
    else if (manual === 'ASM') pkg.asmFile = file;
    else if (manual === 'AIPC') pkg.aipcFile = file;
    else if (manual === 'TSM') pkg.tsmFile = file;
    else if (manual === 'PIPC') pkg.pipcFile = file;
    else pkg.combinedFile = file;
  }

  return Array.from(pkgMap.values()).sort((a, b) => a.primaryFsn - b.primaryFsn);
}

/**
 * Matches an aircraft (by its FSN & Airbus Lô FSN) to the best available eDOC package:
 * 1. Exact FSN package (e.g. VN-A643 FSN 321 -> A320_FSN321_*)
 * 2. Explicit range package covering this FSN (e.g. A320_FSN301-350_*)
 * 3. Same Airbus Lô FSN batch package (50-unit VJC batch)
 * 4. Fleet-wide VJC eDOC package (when a unified VJC eDOC export covers the whole fleet)
 */
export function resolveEdocPackageForAircraft(
  aircraft: AircraftFleetEntry,
  packages: EdocFsnPackage[]
): AircraftEdocMatch {
  const usable = packages.filter((p) => Boolean(p.awlFile || p.combinedFile || p.espmFile));
  if (usable.length === 0) return { pkg: null, matchType: 'NONE' };

  // 1. Exact single-FSN match
  const exact = usable.find(
    (p) => p.fsnStart === aircraft.fsn && p.fsnEnd === aircraft.fsn
  );
  if (exact) return { pkg: exact, matchType: 'EXACT' };

  // 2. Explicit filename range match (e.g. FSN301-350)
  const inExplicitRange = usable.find(
    (p) => p.fsnStart !== p.fsnEnd && aircraft.fsn >= p.fsnStart && aircraft.fsn <= p.fsnEnd
  );
  if (inExplicitRange) return { pkg: inExplicitRange, matchType: 'RANGE' };

  // 3. Same Airbus Lô FSN batch (50-unit VJC batch)
  const sameBatch = usable.find(
    (p) =>
      p.batchRange.start === aircraft.fsnBatch.start &&
      p.batchRange.end === aircraft.fsnBatch.end
  );
  if (sameBatch) return { pkg: sameBatch, matchType: 'BATCH' };

  // 4. Unified VJC fleet eDOC package (covers all FSNs in the VJC fleet)
  return { pkg: usable[0], matchType: 'FLEET' };
}

export function loadCustomFleetEntries(): AircraftFleetEntry[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_FLEET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is Partial<AircraftFleetEntry> =>
          Boolean(x && typeof x.id === 'string' && typeof x.tailReg === 'string' && typeof x.fsn === 'number')
      )
      .map((x) => ({
        id: x.id!,
        tailReg: x.tailReg!,
        model: x.model || '321-211',
        fsn: x.fsn!,
        msn: x.msn || '',
        engine: x.engine || '',
        fsnBatch: getFsnBatchForNumber(x.fsn!),
        isCustom: true,
      }));
  } catch {
    return [];
  }
}

export function saveCustomFleetEntries(entries: AircraftFleetEntry[]): void {
  try {
    window.localStorage.setItem(CUSTOM_FLEET_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore quota errors
  }
}

export function buildMergedAircraftFleet(
  customEntries: AircraftFleetEntry[]
): AircraftFleetEntry[] {
  const customByTail = new Set(customEntries.map((c) => c.tailReg.toUpperCase()));
  const merged: AircraftFleetEntry[] = [
    ...customEntries.map((c) => ({ ...c, isCustom: true })),
    ...VJC_FLEET_LIST.filter((ac) => !customByTail.has(ac.tailReg.toUpperCase())),
  ];
  return merged;
}

export function formatFsnDisplay(fsn: number): string {
  return String(fsn).padStart(3, '0');
}
