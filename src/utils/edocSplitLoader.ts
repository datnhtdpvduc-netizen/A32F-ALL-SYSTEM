import { ParsedWireEntry } from '../types/avionics';
import { EdocFsnPackage } from '../config/aircraftFleet';
import { GitHubLoadProgress, LocalRepoManifestFile } from './githubLoader';

export interface EdocRawEquipment {
  fin: string;
  name: string;
  zone: string;
  panel: string;
  ata: string;
}

export interface EdocRawWire {
  ata: string;
  wire: string;
  wire_formatted?: string;
  bundle: string;
  type: string;
  color: string;
  from: string;
  to: string;
  // Optional Airbus eDOC "Technical Data related to a Wire" fields (auto-displayed when exported from .db3)
  gauge?: string | number;
  wire_gauge?: string | number;
  awg?: string | number;
  wire_pn?: string;
  wire_part_number?: string;
  pn?: string;
  length?: string | number;
  wire_length?: string | number;
  route?: string;
  wire_route?: string;
  diagram_ref?: string;
  awm_ref?: string;
  diagram?: string;
  from_connector?: string;
  to_connector?: string;
  from_contact_pn?: string;
  from_contact?: string;
  contact_pn_a?: string;
  to_contact_pn?: string;
  to_contact?: string;
  contact_pn_b?: string;
}

export interface EdocAwmRef {
  ataCode: string; // e.g. "33-48-02"
  subAta: string;  // e.g. "33-48"
  title: string;
  eff: string;
}

export interface EdocEspmDocument {
  mro_id: number;
  ata_chap: string;
  ata: string;
  title: string;
  eff: string;
  content: string;
}

export interface EdocSplitFilePayload {
  meta?: {
    aircraft?: string;
    fsn?: string | number;
    manual?: string;
    title?: string;
    total_chapters?: number;
    total_documents?: number;
    total_equipments?: number;
    total_wires?: number;
    total_faults?: number;
  };
  chapters?: Array<{ ata: string; doc_count?: number }>;
  equipments?: EdocRawEquipment[];
  wires?: EdocRawWire[];
  documents?: EdocEspmDocument[];
}

export interface SearchableFinItem {
  fin: string;
  name: string;
  zone: string;
  ata: string;
  wireCount: number;
  isConnector: boolean;
}

export interface EdocAwlIndex {
  packageKey: string;
  fsn: number;
  aircraftLabel: string;
  totalEquipments: number;
  connectedWireCount: number;
  spareCavityCount: number;
  equipmentsByFin: Map<string, EdocRawEquipment>;
  wiresByFin: Map<string, ParsedWireEntry[]>;
  spareCountByFin: Map<string, number>;
  subConnectorParent: Map<string, { parentFin: string; plug: string }>;
  searchableFins: SearchableFinItem[];
}

export interface LoadedSplitEdocBundle {
  packageKey: string;
  fsn: number;
  awlIndex: EdocAwlIndex | null;
  espmDocuments: EdocEspmDocument[];
  awmRefsBySubAta: Map<string, EdocAwmRef[]>;
  espmAircraftLabel?: string;
  loadedFiles: string[];
  fromCache: boolean;
}

export interface EspmSearchHit {
  doc: EdocEspmDocument;
  score: number;
  matchedTerm: string;
  snippet: string;
  matchCount: number;
}

const WIRE_COLOR_LABELS: Record<string, string> = {
  B: 'Blue (Xanh dương)',
  R: 'Red (Đỏ)',
  Y: 'Yellow (Vàng)',
  G: 'Green (Xanh lá)',
  W: 'White (Trắng)',
  O: 'Orange (Cam)',
  K: 'Black (Đen)',
  N: 'Brown (Nâu)',
  V: 'Violet (Tím)',
  S: 'Slate (Xám)',
};

const SPLIT_CACHE_DB = 'vjc_edoc_split_cache_v1';
const SPLIT_CACHE_STORE = 'files';

interface CachedSplitFile {
  cacheKey: string;
  signature: string;
  savedAt: number;
  payload: EdocSplitFilePayload;
}

function openSplitCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(SPLIT_CACHE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SPLIT_CACHE_STORE)) {
        db.createObjectStore(SPLIT_CACHE_STORE, { keyPath: 'cacheKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getCachedSplitFile(
  cacheKey: string,
  expectedSignature: string
): Promise<EdocSplitFilePayload | null> {
  try {
    const db = await openSplitCacheDb();
    const record = await new Promise<CachedSplitFile | null>((resolve, reject) => {
      const tx = db.transaction(SPLIT_CACHE_STORE, 'readonly');
      const req = tx.objectStore(SPLIT_CACHE_STORE).get(cacheKey);
      req.onsuccess = () => resolve((req.result as CachedSplitFile) || null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
    if (record && record.signature === expectedSignature && record.payload) {
      return record.payload;
    }
    return null;
  } catch {
    return null;
  }
}

async function putCachedSplitFile(
  cacheKey: string,
  signature: string,
  payload: EdocSplitFilePayload
): Promise<void> {
  try {
    const db = await openSplitCacheDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(SPLIT_CACHE_STORE, 'readwrite');
      tx.objectStore(SPLIT_CACHE_STORE).put({
        cacheKey,
        signature,
        savedAt: Date.now(),
        payload,
      } satisfies CachedSplitFile);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Non-fatal
  }
}

export async function clearSplitEdocCache(): Promise<void> {
  try {
    const db = await openSplitCacheDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(SPLIT_CACHE_STORE, 'readwrite');
      tx.objectStore(SPLIT_CACHE_STORE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore
  }
}

/** Normalizes Airbus FIN codes: strips hyphens & whitespace, uppercases (e.g. "17-LV" -> "17LV") */
export function normalizeAirbusFin(raw: string): string {
  return (raw || '').trim().toUpperCase().replace(/[\s\-]+/g, '');
}

/**
 * Parses an Airbus AWL termination string such as:
 *   "15-LV (B/6)"     -> { fin: "15LV", plug: "B", pin: "6" }
 *   "17-LV (A/SHLD)"  -> { fin: "17LV", plug: "A", pin: "SHLD" }
 *   "4165-VN (/1)"    -> { fin: "4165VN", plug: "", pin: "1" }
 *   "1-CA-1 (A-A/10A)"-> { fin: "1CA1", plug: "A-A", pin: "10A" }
 *   "(/SHLD)"         -> { fin: "", plug: "", pin: "SHLD" }
 *   "VN30/B (//)"     -> { fin: "VN30/B", plug: "", pin: "" }
 */
function parseAwlTermination(raw: string): { fin: string; plug: string; pin: string } {
  const text = (raw || '').trim();
  if (!text) return { fin: '', plug: '', pin: '' };

  const parenIdx = text.indexOf('(');
  if (parenIdx === -1) {
    return { fin: normalizeAirbusFin(text), plug: '', pin: '' };
  }

  const finPart = text.slice(0, parenIdx).trim();
  const closeIdx = text.lastIndexOf(')');
  const inside = (closeIdx > parenIdx ? text.slice(parenIdx + 1, closeIdx) : text.slice(parenIdx + 1)).trim();

  // Keep slash only if it's part of a terminal block like VN30/B; otherwise strip hyphens
  const fin = finPart.includes('/')
    ? finPart.toUpperCase().replace(/\s+/g, '')
    : normalizeAirbusFin(finPart);

  const slashIdx = inside.indexOf('/');
  if (slashIdx === -1) {
    return { fin, plug: '', pin: inside.toUpperCase() };
  }

  const plug = inside.slice(0, slashIdx).trim().toUpperCase();
  const pinRaw = inside.slice(slashIdx + 1).trim().toUpperCase().replace(/^\/+/, '');
  return { fin, plug, pin: pinRaw };
}

function buildConnectorCode(
  fin: string,
  plug: string,
  equipmentsByFin: Map<string, EdocRawEquipment>
): string {
  if (!fin) return '—';
  if (!plug || plug === '—') return fin;

  // Check if FIN + clean plug exists as an explicit connector in equipments (e.g. 15LV + B = 15LVB)
  const cleanPlug = plug.replace(/[^A-Z0-9]/g, '');
  const candidate = `${fin}${cleanPlug}`;
  if (equipmentsByFin.has(candidate)) {
    return candidate;
  }

  // Standard Airbus connector naming: single-letter plug A/B/C/D... appends directly (17LV + A = 17LVA)
  if (/^[A-Z]$/.test(plug) && /^[0-9]+[A-Z]{2,3}\d*$/.test(fin)) {
    return candidate;
  }

  return `${fin}-${plug}`;
}

function isGzipMagicBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

async function fetchAndDecompressLocalSplitJson(
  file: LocalRepoManifestFile,
  onProgress?: (loadedBytes: number, totalBytes: number) => void
): Promise<EdocSplitFilePayload> {
  const url = `/avionics-data/${encodeURIComponent(file.name)}`;
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Không thể tải ${file.name} (HTTP ${res.status})`);
  }

  const totalBytes = Number(res.headers.get('content-length')) || file.size || 0;

  let bytes: Uint8Array;
  if (res.body && onProgress) {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        onProgress(loaded, Math.max(totalBytes, loaded));
      }
    }
    const merged = new Uint8Array(loaded);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    bytes = merged;
  } else {
    bytes = new Uint8Array(await res.arrayBuffer());
  }

  // Only run DecompressionStream when raw bytes actually carry the GZIP header (0x1f 0x8b).
  // Servers sending `Content-Encoding: gzip` are already transparently decoded by fetch().
  if (isGzipMagicBytes(bytes)) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Trình duyệt không hỗ trợ giải nén .json.gz (DecompressionStream).');
    }
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const ds = new DecompressionStream('gzip');
    const stream = new Blob([copy]).stream().pipeThrough(ds);
    const text = await new Response(stream).text();
    return JSON.parse(text) as EdocSplitFilePayload;
  }

  const text = new TextDecoder('utf-8').decode(bytes);
  return JSON.parse(text) as EdocSplitFilePayload;
}

/**
 * Builds an ultra-fast O(1) lookup index from a split Airbus AWL JSON payload
 * (10,001 equipments + 48,364 connected wires indexed in ~35ms).
 */
export function buildEdocAwlIndex(
  packageKey: string,
  fallbackFsn: number,
  payload: EdocSplitFilePayload
): EdocAwlIndex {
  const equipmentsByFin = new Map<string, EdocRawEquipment>();
  const rawEquipments = payload.equipments || [];

  for (const eq of rawEquipments) {
    const fin = normalizeAirbusFin(eq.fin);
    if (!fin) continue;
    equipmentsByFin.set(fin, {
      fin,
      name: (eq.name || '').trim() || fin,
      zone: (eq.zone || '').trim(),
      panel: (eq.panel || '').trim(),
      ata: (eq.ata || '').trim(),
    });
  }

  // Detect sub-connector FINs (e.g. 17LVA -> parent 17LV, plug A)
  const subConnectorParent = new Map<string, { parentFin: string; plug: string }>();
  for (const [fin, eq] of equipmentsByFin.entries()) {
    const isConn =
      eq.name.toUpperCase().includes('CONNECTOR') ||
      eq.name.toUpperCase().includes('RECEPTACLE') ||
      eq.name.toUpperCase().includes('PLUG');
    if (!isConn) continue;

    // Try 1-char and 2-char suffix match against a known parent equipment
    for (const suffixLen of [1, 2]) {
      if (fin.length <= suffixLen + 2) continue;
      const base = fin.slice(0, -suffixLen);
      const suffix = fin.slice(-suffixLen);
      if (/^[A-Z0-9]+$/.test(suffix) && equipmentsByFin.has(base)) {
        subConnectorParent.set(fin, { parentFin: base, plug: suffix });
        break;
      }
    }
  }

  const wiresByFin = new Map<string, ParsedWireEntry[]>();
  const spareCountByFin = new Map<string, number>();
  const wireOnlyFins = new Set<string>();
  const rawWires = payload.wires || [];

  let connectedWireCount = 0;
  let spareCavityCount = 0;

  const pushWireForFin = (finKey: string, entry: ParsedWireEntry) => {
    let arr = wiresByFin.get(finKey);
    if (!arr) {
      arr = [];
      wiresByFin.set(finKey, arr);
    }
    arr.push(entry);
  };

  for (let i = 0; i < rawWires.length; i++) {
    const w = rawWires[i];
    const wireRaw = (w.wire || '').trim();
    const ataRaw = (w.ata || '').trim();

    const fromParsed = parseAwlTermination(w.from || '');
    const toParsed = parseAwlTermination(w.to || '');

    // Rows with empty wire number are unused/spare connector cavities in Airbus AWL
    if (!wireRaw) {
      spareCavityCount++;
      if (fromParsed.fin) {
        spareCountByFin.set(fromParsed.fin, (spareCountByFin.get(fromParsed.fin) || 0) + 1);
      }
      continue;
    }

    connectedWireCount++;

    // Prefer explicit `wire_formatted` (e.g. "3348-7009"), then hyphenated `ata` if matching `wire`, else `wire`
    const wireFormatted = (w.wire_formatted || '').trim().toUpperCase();
    const ataCompact = ataRaw.replace(/-/g, '').toUpperCase();
    const wireCompact = wireRaw.replace(/-/g, '').toUpperCase();
    const displayWireNumber =
      wireFormatted ||
      (ataRaw && ataCompact === wireCompact ? ataRaw.toUpperCase() : wireRaw.toUpperCase());

    // Extract 2-digit ATA chapter & 4-digit sub-ATA from `ata` (e.g. "33-48-02") or wire number ("3348-7009")
    const ataFromField = ataRaw.match(/^(\d{2})-(\d{2})/);
    const ataDigits = ataFromField || wireCompact.match(/^(\d{2})(\d{2})/);
    const ataChap = ataDigits ? ataDigits[1] : '';
    const subAta = ataDigits ? `${ataDigits[1]}-${ataDigits[2]}` : '';

    const colorCode = (w.color || '').trim().toUpperCase();
    const wireType = (w.type || '').trim().toUpperCase() || 'AWL';
    const bundle = (w.bundle || '').trim() || undefined;

    const fromFin = fromParsed.fin || (fromParsed.pin === 'SHLD' ? 'SHLD' : '—');
    const toFin = toParsed.fin || (toParsed.pin === 'SHLD' ? 'SHLD' : '—');

    const explicitFromConn = (w.from_connector || '').trim().toUpperCase();
    const explicitToConn = (w.to_connector || '').trim().toUpperCase();
    const fromConnector =
      explicitFromConn || buildConnectorCode(fromFin, fromParsed.plug, equipmentsByFin);
    const toConnector =
      explicitToConn || buildConnectorCode(toFin, toParsed.plug, equipmentsByFin);

    const fromPin = fromParsed.pin || '—';
    const toPin = toParsed.pin || '—';

    // Optional Technical Wire Data fields (populated only when genuinely present in JSON)
    const rawGauge = w.gauge ?? w.wire_gauge ?? w.awg;
    const gaugeAwg =
      rawGauge !== undefined && rawGauge !== null && String(rawGauge).trim()
        ? String(rawGauge).trim()
        : undefined;
    const wirePn = (w.wire_pn || w.wire_part_number || w.pn || '').trim().toUpperCase() || undefined;
    const rawLen = w.length ?? w.wire_length;
    const wireLength =
      rawLen !== undefined && rawLen !== null && String(rawLen).trim()
        ? String(rawLen).trim()
        : undefined;
    const wireRoute = (w.route || w.wire_route || '').trim().toUpperCase() || undefined;
    const diagramRef = (w.diagram_ref || w.awm_ref || w.diagram || '').trim() || undefined;
    const fromContactPn =
      (w.from_contact_pn || w.from_contact || w.contact_pn_a || '').trim().toUpperCase() || undefined;
    const toContactPn =
      (w.to_contact_pn || w.to_contact || w.contact_pn_b || '').trim().toUpperCase() || undefined;

    const isShield =
      fromPin === 'SHLD' ||
      toPin === 'SHLD' ||
      displayWireNumber.includes('G') && !colorCode && (fromPin.includes('SHLD') || toPin.includes('SHLD'));

    const fromEq = fromParsed.fin ? equipmentsByFin.get(fromParsed.fin) : undefined;
    const toEq = toParsed.fin ? equipmentsByFin.get(toParsed.fin) : undefined;

    const baseEntry = {
      linkId: bundle || `AWL-${i + 1}`,
      wireNumber: displayWireNumber,
      wireType,
      wireColorSuffix: colorCode || undefined,
      wireColorLabel: colorCode ? WIRE_COLOR_LABELS[colorCode] || colorCode : undefined,
      isShield,
      wirePn,
      gaugeAwg,
      wireLength,
      wireRoute,
      diagramRef,
      direction: 'BI' as const,
      fromFin,
      fromConnector,
      fromPlug: fromParsed.plug || '—',
      fromPin,
      fromContactPn,
      toFin,
      toConnector,
      toPlug: toParsed.plug || '—',
      toPin,
      toContactPn,
      viaPath: [],
      ataChapters: ataChap ? [ataChap] : [],
      subAta: subAta || undefined,
      bundle,
      rawLine: `${displayWireNumber} ${wireType}${colorCode ? '/' + colorCode : ''} | ${w.from} -> ${w.to}`,
    };

    // Index under FROM FIN
    if (fromParsed.fin) {
      if (!equipmentsByFin.has(fromParsed.fin)) wireOnlyFins.add(fromParsed.fin);
      pushWireForFin(fromParsed.fin, {
        ...baseEntry,
        uid: `awl-${i}-from`,
        localFin: fromFin,
        localPlug: fromParsed.plug || '—',
        localPin: fromPin,
        localConnectorFin: fromConnector,
        remoteFin: toFin,
        remoteName: toEq?.name || toFin,
        remotePin: toParsed.plug ? `${toParsed.plug}/${toPin}` : toPin,
        remoteConnectorFin: toConnector,
        remoteZone: toEq?.zone,
        remotePanel: toEq?.panel,
        contactPn: fromContactPn,
        remoteContactPn: toContactPn,
        contactSource: fromContactPn ? 'EDOC' : 'MISSING',
      });
    }

    // Index under TO FIN (if different from FROM FIN)
    if (toParsed.fin && toParsed.fin !== fromParsed.fin) {
      if (!equipmentsByFin.has(toParsed.fin)) wireOnlyFins.add(toParsed.fin);
      pushWireForFin(toParsed.fin, {
        ...baseEntry,
        uid: `awl-${i}-to`,
        localFin: toFin,
        localPlug: toParsed.plug || '—',
        localPin: toPin,
        localConnectorFin: toConnector,
        remoteFin: fromFin,
        remoteName: fromEq?.name || fromFin,
        remotePin: fromParsed.plug ? `${fromParsed.plug}/${fromPin}` : fromPin,
        remoteConnectorFin: fromConnector,
        remoteZone: fromEq?.zone,
        remotePanel: fromEq?.panel,
        contactPn: toContactPn,
        remoteContactPn: fromContactPn,
        contactSource: toContactPn ? 'EDOC' : 'MISSING',
      });
    }
  }

  // Build flat searchable directory (equipments + wire-only endpoints)
  const searchableFins: SearchableFinItem[] = [];
  for (const [fin, eq] of equipmentsByFin.entries()) {
    const directWires = wiresByFin.get(fin);
    const parentRef = subConnectorParent.get(fin);
    let wireCount = directWires ? directWires.length : 0;

    if (wireCount === 0 && parentRef) {
      const parentWires = wiresByFin.get(parentRef.parentFin) || [];
      wireCount = parentWires.filter(
        (w) =>
          w.localPlug === parentRef.plug ||
          w.localConnectorFin === fin
      ).length;
    }

    searchableFins.push({
      fin,
      name: eq.name,
      zone: eq.zone,
      ata: eq.ata && eq.ata !== '00-00-00' ? eq.ata : directWires?.[0]?.subAta || '',
      wireCount,
      isConnector:
        eq.name.toUpperCase().includes('CONNECTOR') || subConnectorParent.has(fin),
    });
  }

  for (const extraFin of wireOnlyFins) {
    const arr = wiresByFin.get(extraFin) || [];
    searchableFins.push({
      fin: extraFin,
      name: `AWL Endpoint (${extraFin})`,
      zone: '',
      ata: arr[0]?.subAta || '',
      wireCount: arr.length,
      isConnector: true,
    });
  }

  const parsedFsn = Number(payload.meta?.fsn) || fallbackFsn;

  return {
    packageKey,
    fsn: parsedFsn,
    aircraftLabel: payload.meta?.aircraft || `A320 FSN ${parsedFsn}`,
    totalEquipments: equipmentsByFin.size,
    connectedWireCount,
    spareCavityCount,
    equipmentsByFin,
    wiresByFin,
    spareCountByFin,
    subConnectorParent,
    searchableFins,
  };
}

export interface AwlFinQueryResult {
  fin: string;
  entries: ParsedWireEntry[];
  plugs: string[];
  equipment?: EdocRawEquipment;
  parentEquipment?: EdocRawEquipment;
  resolvedFromParent?: { parentFin: string; plug: string };
  sparePinCount: number;
}

export function queryAwlWiresForFin(
  rawFin: string,
  awlIndex: EdocAwlIndex
): AwlFinQueryResult {
  const fin = normalizeAirbusFin(rawFin);
  const equipment = awlIndex.equipmentsByFin.get(fin);
  const directEntries = awlIndex.wiresByFin.get(fin) || [];

  let entries = directEntries;
  let resolvedFromParent: { parentFin: string; plug: string } | undefined;
  let parentEquipment: EdocRawEquipment | undefined;

  // If user typed a sub-connector FIN like "17LVA" or "15LVB" with no direct rows,
  // resolve automatically to parent FIN ("17LV" plug "A")!
  if (entries.length === 0) {
    const parentRef = awlIndex.subConnectorParent.get(fin);
    if (parentRef) {
      const parentEntries = awlIndex.wiresByFin.get(parentRef.parentFin) || [];
      const matchingPlug = parentEntries.filter(
        (w) =>
          w.localPlug.toUpperCase() === parentRef.plug.toUpperCase() ||
          w.localConnectorFin?.toUpperCase() === fin
      );
      entries = matchingPlug.length > 0 ? matchingPlug : parentEntries;
      resolvedFromParent = parentRef;
      parentEquipment = awlIndex.equipmentsByFin.get(parentRef.parentFin);
    }
  }

  // Sort cleanly by Plug, then numeric Pin, then Wire Number
  const sorted = entries.slice().sort((a, b) => {
    const pCmp = a.localPlug.localeCompare(b.localPlug, undefined, { numeric: true });
    if (pCmp !== 0) return pCmp;
    const pinCmp = a.localPin.localeCompare(b.localPin, undefined, { numeric: true });
    if (pinCmp !== 0) return pinCmp;
    return a.wireNumber.localeCompare(b.wireNumber, undefined, { numeric: true });
  });

  const plugSet = new Set<string>();
  for (const e of sorted) {
    if (e.localPlug && e.localPlug !== '—') plugSet.add(e.localPlug);
  }
  const plugs = Array.from(plugSet).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );

  const sparePinCount =
    awlIndex.spareCountByFin.get(resolvedFromParent ? resolvedFromParent.parentFin : fin) || 0;

  return {
    fin,
    entries: sorted,
    plugs,
    equipment,
    parentEquipment,
    resolvedFromParent,
    sparePinCount,
  };
}

/**
 * Loads ONLY the priority files for a selected FSN package:
 *   1. *_AWL.json.gz  (primary wire list & equipment catalog)
 *   2. *_ESPM.json.gz (official Airbus ESPM contact/tooling manual)
 * Uses IndexedDB caching so repeat visits load near-instantly on mobile.
 */
export async function loadSplitEdocPackage(
  pkg: EdocFsnPackage,
  options?: {
    forceRefresh?: boolean;
    onProgress?: (progress: GitHubLoadProgress) => void;
  }
): Promise<LoadedSplitEdocBundle> {
  const { forceRefresh = false, onProgress } = options || {};
  const loadedFiles: string[] = [];
  let allFromCache = true;

  let awlIndex: EdocAwlIndex | null = null;
  let espmDocuments: EdocEspmDocument[] = [];
  const awmRefsBySubAta = new Map<string, EdocAwmRef[]>();
  let espmAircraftLabel: string | undefined;

  const totalSteps =
    (pkg.awlFile ? 1 : 0) + (pkg.espmFile ? 1 : 0) + (pkg.awmFile ? 1 : 0);
  let stepIndex = 0;

  // 1. Load AWL (Priority #1)
  if (pkg.awlFile) {
    stepIndex++;
    const file = pkg.awlFile;
    const cacheKey = `local:${file.name}`;
    const signature = `${file.size}:${file.mtimeMs}`;

    let payload: EdocSplitFilePayload | null = null;
    if (!forceRefresh) {
      payload = await getCachedSplitFile(cacheKey, signature);
    }

    if (!payload) {
      allFromCache = false;
      onProgress?.({
        stage: 'downloading',
        message: `Đang tải AWL (${file.name})...`,
        currentFileIndex: stepIndex,
        totalFiles: totalSteps,
        loadedBytes: 0,
        totalBytes: file.size,
        percent: 5,
      });

      payload = await fetchAndDecompressLocalSplitJson(file, (loaded, total) => {
        onProgress?.({
          stage: 'downloading',
          message: `Đang tải AWL (${file.name})...`,
          currentFileIndex: stepIndex,
          totalFiles: totalSteps,
          loadedBytes: loaded,
          totalBytes: total,
          percent: total > 0 ? Math.min(72, Math.round((loaded / total) * 67) + 5) : 40,
        });
      });

      await putCachedSplitFile(cacheKey, signature, payload);
    }

    onProgress?.({
      stage: 'parsing',
      message: `Đang lập chỉ mục dây AWL (FSN ${pkg.primaryFsn})...`,
      currentFileIndex: stepIndex,
      totalFiles: totalSteps,
      loadedBytes: file.size,
      totalBytes: file.size,
      percent: 78,
    });

    awlIndex = buildEdocAwlIndex(pkg.key, pkg.primaryFsn, payload);
    loadedFiles.push(file.name);
  }

  // 2. Load ESPM (Priority #2)
  if (pkg.espmFile) {
    stepIndex++;
    const file = pkg.espmFile;
    const cacheKey = `local:${file.name}`;
    const signature = `${file.size}:${file.mtimeMs}`;

    let payload: EdocSplitFilePayload | null = null;
    if (!forceRefresh) {
      payload = await getCachedSplitFile(cacheKey, signature);
    }

    if (!payload) {
      allFromCache = false;
      onProgress?.({
        stage: 'downloading',
        message: `Đang tải ESPM (${file.name})...`,
        currentFileIndex: stepIndex,
        totalFiles: totalSteps,
        loadedBytes: 0,
        totalBytes: file.size,
        percent: 85,
      });

      payload = await fetchAndDecompressLocalSplitJson(file);
      await putCachedSplitFile(cacheKey, signature, payload);
    }

    espmDocuments = (payload.documents || []).filter(
      (d) => Boolean((d.title && d.title.trim()) || (d.content && d.content.trim().length > 80))
    );
    espmAircraftLabel = payload.meta?.aircraft;
    loadedFiles.push(file.name);
  }

  // 3. Load lightweight AWM Diagram Ref index (~93 KB) for Ref. AWM XX-XX-XX lookup
  if (pkg.awmFile) {
    stepIndex++;
    const file = pkg.awmFile;
    const cacheKey = `local:${file.name}`;
    const signature = `${file.size}:${file.mtimeMs}`;

    let payload: EdocSplitFilePayload | null = null;
    if (!forceRefresh) {
      payload = await getCachedSplitFile(cacheKey, signature);
    }

    if (!payload) {
      allFromCache = false;
      onProgress?.({
        stage: 'downloading',
        message: `Đang tải mục lục AWM (${file.name})...`,
        currentFileIndex: stepIndex,
        totalFiles: totalSteps,
        loadedBytes: 0,
        totalBytes: file.size,
        percent: 94,
      });

      payload = await fetchAndDecompressLocalSplitJson(file);
      await putCachedSplitFile(cacheKey, signature, payload);
    }

    const seenCodes = new Set<string>();
    for (const d of payload.documents || []) {
      const m = (d.ata || '').match(/^(\d{2}-\d{2})-(\d{2})/);
      if (!m) continue;
      const subAta = m[1];
      const ataCode = `${m[1]}-${m[2]}`;
      if (seenCodes.has(ataCode)) continue;
      seenCodes.add(ataCode);

      let list = awmRefsBySubAta.get(subAta);
      if (!list) {
        list = [];
        awmRefsBySubAta.set(subAta, list);
      }
      list.push({
        ataCode,
        subAta,
        title: (d.title || '').trim(),
        eff: (d.eff || '').trim(),
      });
    }
    loadedFiles.push(file.name);
  }

  onProgress?.({
    stage: 'done',
    message: `Đã nạp AWL, ESPM & AWM (FSN ${pkg.primaryFsn})`,
    currentFileIndex: totalSteps,
    totalFiles: totalSteps,
    loadedBytes: 1,
    totalBytes: 1,
    percent: 100,
  });

  return {
    packageKey: pkg.key,
    fsn: awlIndex?.fsn || pkg.primaryFsn,
    awlIndex,
    espmDocuments,
    awmRefsBySubAta,
    espmAircraftLabel,
    loadedFiles,
    fromCache: allFromCache && loadedFiles.length > 0,
  };
}

/**
 * Searches real Airbus ESPM manual documents (from A320_FSN321_ESPM.json.gz)
 * by Standard PN (e.g. EN3155-018), Tool PN (M81969, M22520), ATA (20-48-21), or keyword.
 */
export function searchEspmDocuments(
  query: string,
  documents: EdocEspmDocument[],
  limit = 15
): EspmSearchHit[] {
  const clean = (query || '').trim().toUpperCase();
  if (!clean || documents.length === 0) return [];

  // Build candidate search terms (e.g. if user entered EN3155-018M1618, also search EN3155-018)
  const terms: string[] = [clean];
  const stdMatch = clean.match(/^(EN\d{4}-\d{3}|NSA\d{6}|ABS\d{4}|M39029\/\d{1,3})/);
  if (stdMatch && stdMatch[1] !== clean) {
    terms.push(stdMatch[1]);
  }
  const tokens = clean.split(/[\s,]+/).filter((t) => t.length >= 2);

  const hits: EspmSearchHit[] = [];

  for (const doc of documents) {
    const ataUp = (doc.ata || '').toUpperCase();
    const titleUp = (doc.title || '').toUpperCase();
    const contentUp = (doc.content || '').toUpperCase();

    let score = 0;
    let matchedTerm = clean;
    let firstIdx = -1;
    let matchCount = 0;

    for (const term of terms) {
      if (ataUp.includes(term)) {
        score += 1200;
        matchedTerm = term;
      }
      if (titleUp.includes(term)) {
        score += 900;
        matchedTerm = term;
      }
      const idx = contentUp.indexOf(term);
      if (idx !== -1) {
        score += term === clean ? 500 : 420;
        if (firstIdx === -1) {
          firstIdx = idx;
          matchedTerm = term;
        }
        // Count occurrences (capped at 20 for speed)
        let pos = idx;
        let count = 0;
        while (pos !== -1 && count < 20) {
          count++;
          pos = contentUp.indexOf(term, pos + term.length);
        }
        matchCount = Math.max(matchCount, count);
        score += Math.min(200, count * 15);
      }
    }

    // Multi-word fallback if full phrase didn't hit
    if (score === 0 && tokens.length > 1) {
      let allMatched = true;
      for (const tok of tokens) {
        const idx = contentUp.indexOf(tok);
        if (idx === -1 && !titleUp.includes(tok) && !ataUp.includes(tok)) {
          allMatched = false;
          break;
        }
        if (firstIdx === -1 && idx !== -1) {
          firstIdx = idx;
          matchedTerm = tok;
        }
      }
      if (allMatched) {
        score = 260;
        matchCount = 1;
      }
    }

    if (score <= 0) continue;

    // Boost Airbus primary contact/tooling chapters (20-48 Contacts & 20-53 Tooling)
    if (ataUp.startsWith('20-48')) score += 220;
    else if (ataUp.startsWith('20-53')) score += 180;
    else if (ataUp.startsWith('20-44')) score += 90;

    // Penalize generic abbreviation glossary so technical procedures rank first
    if (titleUp.includes('ABBREVIATION') || titleUp.includes('INTRODUCTION')) {
      score -= 300;
    }

    // Build clean excerpt snippet around first occurrence
    const rawContent = doc.content || '';
    let snippet = '';
    if (firstIdx !== -1) {
      const start = Math.max(0, firstIdx - 90);
      const end = Math.min(rawContent.length, firstIdx + 240);
      snippet = rawContent
        .slice(start, end)
        .replace(/\s+/g, ' ')
        .trim();
      if (start > 0) snippet = '…' + snippet;
      if (end < rawContent.length) snippet = snippet + '…';
    } else {
      snippet = rawContent.slice(0, 220).replace(/\s+/g, ' ').trim();
      if (rawContent.length > 220) snippet += '…';
    }

    hits.push({
      doc,
      score,
      matchedTerm,
      snippet,
      matchCount: Math.max(1, matchCount),
    });
  }

  hits.sort((a, b) => b.score - a.score || a.doc.ata.localeCompare(b.doc.ata));
  return hits.slice(0, limit);
}
