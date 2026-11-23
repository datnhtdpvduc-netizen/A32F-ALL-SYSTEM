/**
 * Shared TypeScript types for Airbus ESPM Contact & Tooling Decoder.
 * Structured directly from official Airbus ESPM 20-48-21-01 & 20-48-25-01 tables.
 */

export interface WireSpecInfo {
  code: string;
  wirePn: string;
  standardRef: string;
  construction: string;
  insulation: string;
  tempRating: string;
  defaultGauge: string;
  defaultContactPn: string;
  defaultConnectorSeries: string;
}

export interface ColorBandSwatch {
  name: string;
  hex: string;
}

export interface ColorRingRow {
  spec: string; // e.g., "ISO 8843", "MIL-C-39029", "Paint Band"
  ringA: string;
  ringB?: string;
  ringC?: string;
}

export interface InsExtToolRow {
  characteristics: string; // "WIRED" | "UNWIRED" | "WIRED / UNWIRED"
  utilization: string;     // "INSERTION" | "EXTRACTION" | "INSERTION / EXTRACTION"
  norm: string;            // "MIL", "SOURIAU", "CANNON", "DEUTSCH", "AMPHENOL", "NAS", "ECE", "DANIELS", "ASTRO"
  pn: string;
  color: string;
  note?: string;
}

export interface StrippingRow {
  wireGauge: string;
  lengthMm: string; // e.g. "7 mm (0.276 in) +0.3"
  norm: string;     // e.g. "IDEAL"
  pn: string;       // e.g. "STRIPMASTER 45-2020"
  die?: string;     // e.g. "45-2020-1"
  color?: string;   // e.g. "BLUE"
}

export interface CrimpingRow {
  wireGauge: string;  // e.g. "24", "22", "20", "18", "2x24"
  toolNorm: string;   // e.g. "MIL", "DANIELS", "CANNON", "SOURIAU"
  toolPn: string;     // e.g. "M22520-1-01"
  posNorm: string;    // e.g. "MIL", "DANIELS"
  posPn: string;      // e.g. "M22520-1-02" or "K127-2 / K673"
  posColor: string;   // e.g. "RED", "BLUE", "YELLOW", "-"
  selector: string;   // e.g. "4"
  note?: string;
}

export interface UseWithAllocation {
  plug?: string;
  receptacle?: string;
  other?: string;
  dummyContact?: string;
}

export interface OfficialContactEntry {
  standardPn: string;
  itemCode: string; // e.g. "M1618", "M2222", "SA2000", "FV2001", "DK2002"
  sourceDoc: string; // "ESPM 20-48-21-01 CONF 01" | "ESPM 20-48-25-01 CONF 02"
  espmChapter: string;
  title: string;
  gender: 'M' | 'F';
  releaseType: 'Rear Release' | 'Front Release';
  contactSize: string;
  wireBarrelSize: string;
  permittedWireGauge: string;
  tempClass: string;
  baseMaterial: string;
  plating: string;
  barrelNote: string;
  colorRingRows: ColorRingRow[];
  insertionExtractionRows: InsExtToolRow[];
  strippingRows: StrippingRow[];
  crimpingRows: CrimpingRow[];
  useWith?: UseWithAllocation;
  sealingNote?: string;
  supersededBy?: string;
  cautionNote?: string;
}

export interface EspmContactFamily {
  standardPn: string;
  espmChapter: string;
  title: string;
  contactType: string;
  genderDefault?: 'M' | 'F';
  releaseType: 'Rear Release' | 'Front Release';
  matingSeries: string;
  baseMaterial: string;
  plating: string;
  tempClass: string;
  barrelNote: string;
  supportedSizes: string[];
}

export interface EspmSizeTooling {
  contactSize: string;
  matingDiaMm: string;
  colorBands: ColorBandSwatch[];
  wireRangeAwg: string;
  wireCrossSectionMm2: string;
  stripLengthMm: string;
  insertExtractPlasticPn: string;
  insertExtractPlasticColor: string;
  insertExtractMetalPn: string;
  crimpToolPn: string;
  crimpToolModel: string;
  positionerOrTurretPn: string;
  turretColor?: string;
  selectorByAwg: Record<string, string>;
  defaultSelector: string;
  goNoGoGagePn: string;
  stripToolPn: string;
  stripBladePn: string;
  sealingPlugPn: string;
  pullTestMinN: string;
}

export interface DecodedContactResult {
  rawPn: string;
  standardPn: string;
  itemCode: string;
  isRecognizedFamily: boolean;
  officialVerified: boolean;
  officialSource?: string;
  unverifiedChapterNote?: string;
  family: EspmContactFamily;
  gender: 'M' | 'F';
  genderLabel: string;
  contactSize: string;
  wireBarrelSize: string;
  isReducedOrEnlargedBarrel: boolean;
  permittedWireGauge: string;
  colorRingRows: ColorRingRow[];
  insertionExtractionRows: InsExtToolRow[];
  strippingRows: StrippingRow[];
  crimpingRows: CrimpingRow[];
  useWith?: UseWithAllocation;
  sealingNote?: string;
  supersededBy?: string;
  cautionNote?: string;
  tooling: EspmSizeTooling;
  recommendedSelector: string;
  espmReferences: string[];
}

export const COLOR_HEX_MAP: Record<string, string> = {
  RED: '#dc2626',
  GREEN: '#16a34a',
  BLUE: '#2563eb',
  YELLOW: '#eab308',
  ORANGE: '#f97316',
  BROWN: '#92400e',
  VIOLET: '#7c3aed',
  PURPLE: '#7c3aed',
  WHITE: '#f8fafc',
  BLACK: '#1e293b',
  GREY: '#64748b',
  GRAY: '#64748b',
  SILVER: '#cbd5e1',
  GOLD: '#d97706',
  NONE: '#e2e8f0',
};

export function resolveColorHex(label: string): string {
  const upper = label.toUpperCase();
  for (const [key, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (upper.includes(key)) return hex;
  }
  return '#94a3b8';
}

export function extractPrimaryColorBands(rows: ColorRingRow[]): ColorBandSwatch[] {
  if (!rows || rows.length === 0) return [];
  const first = rows[0];
  const raw = [first.ringA, first.ringB, first.ringC].filter(
    (x): x is string => Boolean(x && x !== '-' && x.toUpperCase() !== 'NONE')
  );
  return raw.map((name) => ({ name, hex: resolveColorHex(name) }));
}
