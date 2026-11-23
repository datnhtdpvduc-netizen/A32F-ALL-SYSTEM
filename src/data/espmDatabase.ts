/**
 * Airbus ESPM (Electrical Standard Practices Manual — Chapters 20-33, 20-48, 20-53)
 * Contact Standard PN Decoder, Wire Type Specification Lookup, and Maintenance Tooling Engine.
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
  colorBands: { name: string; hex: string }[];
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
  isRecognizedFamily: boolean;
  family: EspmContactFamily;
  gender: 'M' | 'F';
  genderLabel: string;
  contactSize: string;
  wireBarrelSize: string;
  isReducedOrEnlargedBarrel: boolean;
  tooling: EspmSizeTooling;
  recommendedSelector: string;
  espmReferences: string[];
}

/**
 * Airbus A320F / A320neo Wire Type Codes (AWL / ESPM 20-31)
 */
const WIRE_SPEC_TABLE: Record<string, WireSpecInfo> = {
  CF: {
    code: 'CF',
    wirePn: 'ABS1503KD24 / EN2267-010A',
    standardRef: 'ESPM 20-31-11 (DR/CF Single Core)',
    construction: 'Single Core, Nickel-Plated Copper (NPC)',
    insulation: 'Polyimide / PTFE Composite Tape (UV Laser Markable)',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 22',
    defaultContactPn: 'EN3155-008M2020',
    defaultConnectorSeries: 'EN3645 / MIL-DTL-38999 S.III',
  },
  PF: {
    code: 'PF',
    wirePn: 'ABS1503KD20 / EN2267-010B',
    standardRef: 'ESPM 20-31-11 (Power / Medium Gauge)',
    construction: 'Single Core, Nickel-Plated Copper (NPC)',
    insulation: 'Polyimide / PTFE Composite Tape',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 18',
    defaultContactPn: 'EN3155-018M1618',
    defaultConnectorSeries: 'EN3645 / ABS1339 Power',
  },
  TK: {
    code: 'TK',
    wirePn: 'ABS1504KD24 / EN2714-013A',
    standardRef: 'ESPM 20-31-12 (ARINC 429 Twisted Shielded Pair)',
    construction: '2-Core Twisted Pair, Braided Shield + Jacket',
    insulation: 'PTFE / Polyimide Composite (Blue/Red cores)',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 24',
    defaultContactPn: 'EN3155-016M2222',
    defaultConnectorSeries: 'ARINC 600 (ABS0950 / NSA938)',
  },
  TW: {
    code: 'TW',
    wirePn: 'ABS1504KD22 / EN2714-013B',
    standardRef: 'ESPM 20-31-12 (Twisted Shielded Pair)',
    construction: '2-Core Twisted Shielded Data Bus',
    insulation: 'FEP / Polyimide Composite',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 22',
    defaultContactPn: 'EN3155-016M2222',
    defaultConnectorSeries: 'ARINC 600 / EN3645',
  },
  CX: {
    code: 'CX',
    wirePn: 'EN3375-004 / ABS0972 (50Ω Coax)',
    standardRef: 'ESPM 20-31-14 (Coaxial RF / ARINC 453)',
    construction: 'Coaxial Silver-Plated Copper + Double Braid',
    insulation: 'PTFE Dielectric + FEP Jacket',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'COAX 50Ω',
    defaultContactPn: 'EN3155-070M0808',
    defaultConnectorSeries: 'ARINC 600 Size 8 / TNC-BNC',
  },
  DR: {
    code: 'DR',
    wirePn: 'EN2267-010A002 (DR Family)',
    standardRef: 'ESPM 20-31-11 (Airframe General Purpose)',
    construction: 'Single Core, Nickel-Plated Copper',
    insulation: 'Polyimide-PTFE Tape (White)',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 22',
    defaultContactPn: 'EN3155-008M2020',
    defaultConnectorSeries: 'EN3645 / NSA938155',
  },
  DRB: {
    code: 'DRB',
    wirePn: 'EN2267-010A006 (DRB Heavy Gauge)',
    standardRef: 'ESPM 20-31-11 (Power Feeder)',
    construction: 'Multi-Strand Nickel-Plated Copper',
    insulation: 'Polyimide-PTFE Composite',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 16',
    defaultContactPn: 'EN3155-018M1616',
    defaultConnectorSeries: 'EN3645 / Terminal Block',
  },
  DRC: {
    code: 'DRC',
    wirePn: 'EN2267-010A010 (DRC High Current)',
    standardRef: 'ESPM 20-31-11 (Bus Feeder)',
    construction: 'Multi-Strand Nickel-Plated Copper',
    insulation: 'Polyimide-PTFE Composite',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 12',
    defaultContactPn: 'EN3155-008M1212',
    defaultConnectorSeries: 'EN3645 Size 12 / Busbar',
  },
  WX: {
    code: 'WX',
    wirePn: 'ABS0949 / EN2714-011 (Firewall / Zone 400)',
    standardRef: 'ESPM 20-31-15 (Engine / High-Temp)',
    construction: 'Nickel-Plated Copper, High-Temp Shielded',
    insulation: 'Silicone / PTFE Fire-Resistant Composite',
    tempRating: '-55°C to +260°C',
    defaultGauge: 'AWG 20',
    defaultContactPn: 'EN3155-014M2020',
    defaultConnectorSeries: 'EN2997 / ABS1340 Firewall',
  },
  SJ: {
    code: 'SJ',
    wirePn: 'ABS1505 / EN2714-014 (Shielded Jacketed)',
    standardRef: 'ESPM 20-31-12 (Shielded Control Cable)',
    construction: 'Shielded Single/Multi-Core, NPC',
    insulation: 'Polyimide / PTFE Jacketed',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 22',
    defaultContactPn: 'EN3155-009F2020',
    defaultConnectorSeries: 'EN3645 / MIL-DTL-38999 S.III',
  },
  XF: {
    code: 'XF',
    wirePn: 'ABS1506 / EN2714-015 (3-Core Shielded)',
    standardRef: 'ESPM 20-31-12 (3-Phase / Synchro Shielded)',
    construction: '3-Core Twisted Shielded + Jacket',
    insulation: 'PTFE / Polyimide Composite',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 20',
    defaultContactPn: 'EN3155-018M1618',
    defaultConnectorSeries: 'EN3645 / ARINC 600',
  },
  XM: {
    code: 'XM',
    wirePn: 'ABS1507 / EN2714-016 (Multi-Core Shielded)',
    standardRef: 'ESPM 20-31-12 (Multi-Core Avionics)',
    construction: 'Multi-Core Twisted Shielded',
    insulation: 'PTFE / Polyimide Composite',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 22',
    defaultContactPn: 'EN3155-016M2222',
    defaultConnectorSeries: 'ARINC 600 / EN3645',
  },
  MLA: {
    code: 'MLA',
    wirePn: 'ABS1503ML24 (Lightweight Airframe)',
    standardRef: 'ESPM 20-31-11 (A320neo Enhanced Harness)',
    construction: 'Single Core, High-Strength Copper Alloy',
    insulation: 'Cross-linked PTFE / Polyimide',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 24',
    defaultContactPn: 'EN3155-008M2222',
    defaultConnectorSeries: 'EN3645 / ABS1699',
  },
  MLB: {
    code: 'MLB',
    wirePn: 'ABS1503ML20 (Lightweight Power/Signal)',
    standardRef: 'ESPM 20-31-11 (A320neo Enhanced Harness)',
    construction: 'Single Core, Nickel-Plated Copper',
    insulation: 'Cross-linked PTFE / Polyimide',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 20',
    defaultContactPn: 'EN3155-008M2020',
    defaultConnectorSeries: 'EN3645 / ABS1699',
  },
  MLC: {
    code: 'MLC',
    wirePn: 'ABS1503ML16 (Lightweight Feeder)',
    standardRef: 'ESPM 20-31-11 (A320neo 3-Core / Feeder)',
    construction: 'Multi-Core / Multi-Strand Shielded NPC',
    insulation: 'Cross-linked PTFE / Polyimide',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 16',
    defaultContactPn: 'EN3155-018M1618',
    defaultConnectorSeries: 'EN3645 / Terminal Module',
  },
  MLD: {
    code: 'MLD',
    wirePn: 'ABS1504ML20 (A320neo 4-Core Shielded)',
    standardRef: 'ESPM 20-31-12 (A320neo Quad Shielded Cable)',
    construction: '4-Core Twisted Shielded (B/G/R/Y + Braid)',
    insulation: 'Cross-linked PTFE / Polyimide Jacket',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 20',
    defaultContactPn: 'EN3155-008M2020',
    defaultConnectorSeries: 'EN3645 / MIL-DTL-38999 S.III',
  },
  DK: {
    code: 'DK',
    wirePn: 'EN2267-010 (DK Airframe Shielded)',
    standardRef: 'ESPM 20-31-12 (Airframe Shielded Signal)',
    construction: 'Single/Twin Core Shielded NPC',
    insulation: 'Polyimide / PTFE Composite Tape',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 22',
    defaultContactPn: 'EN3155-008M2020',
    defaultConnectorSeries: 'EN3645 / Disconnect Panel',
  },
  CA: {
    code: 'CA',
    wirePn: 'EN2267-010A (CA Single Core)',
    standardRef: 'ESPM 20-31-11 (Standard Signal / Discrete)',
    construction: 'Single Core, Nickel-Plated Copper',
    insulation: 'Polyimide / PTFE Tape',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 22',
    defaultContactPn: 'EN3155-008M2020',
    defaultConnectorSeries: 'EN3645 / ARINC 600',
  },
  DM: {
    code: 'DM',
    wirePn: 'ABS0949DM (Engine / Nacelle Multi-Core)',
    standardRef: 'ESPM 20-31-15 (PW1100G Engine Harness)',
    construction: 'High-Temp Nickel-Plated Copper',
    insulation: 'PTFE / Fiberglass Braid',
    tempRating: '-55°C to +260°C',
    defaultGauge: 'AWG 20',
    defaultContactPn: 'EN3155-014M2020',
    defaultConnectorSeries: 'EN2997 / Engine Firewall',
  },
};

export function lookupAirbusWireSpec(rawType: string): WireSpecInfo {
  const clean = String(rawType || 'CF')
    .split('/')[0]
    .trim()
    .toUpperCase();

  if (WIRE_SPEC_TABLE[clean]) {
    return WIRE_SPEC_TABLE[clean];
  }

  return {
    code: clean || 'CF',
    wirePn: `ABS1503 / EN2267 (${clean || 'STD'})`,
    standardRef: 'ESPM 20-31-11 (Airbus Standard Wire)',
    construction: 'Nickel-Plated Copper Conductor',
    insulation: 'Polyimide / PTFE Aerospace Insulation',
    tempRating: '-55°C to +200°C',
    defaultGauge: 'AWG 20',
    defaultContactPn: 'EN3155-008M2020',
    defaultConnectorSeries: 'EN3645 / ARINC 600',
  };
}

/**
 * Airbus ESPM Contact Standard Families (ESPM 20-48-21 & 20-53-21)
 */
const ESPM_FAMILIES: Record<string, EspmContactFamily> = {
  'EN3155-018': {
    standardPn: 'EN3155-018',
    espmChapter: 'ESPM 20-48-21 · 20-53-21',
    title: 'Electrical Contact, Male (Pin), Type A, Crimp, Class T (Enlarged/Modified Barrel)',
    contactType: 'Rear-Release Crimp Pin Contact (Special Wire Barrel)',
    genderDefault: 'M',
    releaseType: 'Rear Release',
    matingSeries: 'EN3645 (MIL-DTL-38999 S.III) · EN2997 · ABS1339 · NSA938',
    baseMaterial: 'Copper Alloy (CuBe / Brass)',
    plating: 'Gold over Nickel (Au 1.27 µm min / Ni underplate)',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Dạng contact có cỡ ống ép dây (wire barrel) khác cỡ lỗ cavity — ví dụ M1618 là thân Size 16 nhưng ống ép dây cỡ 18 (AWG 16–20) để không phải dùng bushing chuyển đổi.',
    supportedSizes: ['22', '20', '16', '12'],
  },
  'EN3155-019': {
    standardPn: 'EN3155-019',
    espmChapter: 'ESPM 20-48-21 · 20-53-21',
    title: 'Electrical Contact, Female (Socket), Type A, Crimp, Class T (Enlarged/Modified Barrel)',
    contactType: 'Rear-Release Crimp Socket Contact (Special Wire Barrel)',
    genderDefault: 'F',
    releaseType: 'Rear Release',
    matingSeries: 'EN3645 (MIL-DTL-38999 S.III) · EN2997 · ABS1339 · NSA938',
    baseMaterial: 'Copper Alloy with Stainless Steel Hood',
    plating: 'Gold over Nickel (Au 1.27 µm min / Ni underplate)',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Socket cái (Female) tương ứng với EN3155-018, ống ép dây biến cỡ (VD: F1618, F2022) giúp ép trực tiếp cỡ dây lớn/nhỏ hơn cỡ lỗ cavity.',
    supportedSizes: ['22', '20', '16', '12'],
  },
  'EN3155-008': {
    standardPn: 'EN3155-008',
    espmChapter: 'ESPM 20-48-21 · 20-53-21',
    title: 'Electrical Contact, Male (Pin), Type A, Crimp, Class T (Standard)',
    contactType: 'Rear-Release Standard Crimp Pin Contact',
    genderDefault: 'M',
    releaseType: 'Rear Release',
    matingSeries: 'EN3645 (MIL-DTL-38999 Series III) · ABS1699 · Disconnect Panels (VC/VT)',
    baseMaterial: 'Copper Alloy',
    plating: 'Gold over Nickel (Class T)',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Contact đực (Pin) chuẩn phổ biến nhất trên Airbus A320 cho giắc tròn EN3645 và giắc nối trung gian VC/VT.',
    supportedSizes: ['22', '20', '16', '12'],
  },
  'EN3155-009': {
    standardPn: 'EN3155-009',
    espmChapter: 'ESPM 20-48-21 · 20-53-21',
    title: 'Electrical Contact, Female (Socket), Type A, Crimp, Class T (Standard)',
    contactType: 'Rear-Release Standard Crimp Socket Contact',
    genderDefault: 'F',
    releaseType: 'Rear Release',
    matingSeries: 'EN3645 (MIL-DTL-38999 Series III) · ABS1699 · Disconnect Panels (VC/VT)',
    baseMaterial: 'Copper Alloy with Closed-Entry Hood',
    plating: 'Gold over Nickel (Class T)',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Contact cái (Socket) chuẩn đóng kín đầu (closed-entry) chống cong lá tiếp điểm, dùng rộng rãi trên toàn thân A320.',
    supportedSizes: ['22', '20', '16', '12'],
  },
  'EN3155-016': {
    standardPn: 'EN3155-016',
    espmChapter: 'ESPM 20-48-24 · 20-53-23',
    title: 'Electrical Contact, Male (Pin), ARINC 600 Avionics Rack & Panel',
    contactType: 'Rear-Release ARINC 600 Avionics Pin Contact',
    genderDefault: 'M',
    releaseType: 'Rear Release',
    matingSeries: 'ARINC 600 (80VU / 83VU / 84VU Avionics Bay — FMGC, DMC, ADIRU, ELAC)',
    baseMaterial: 'Copper Alloy (High-Density Avionics)',
    plating: 'Gold over Nickel (Low Contact Resistance)',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Chuyên dùng cho giắc chữ nhật ARINC 600 sau các máy tính khoang Avionics (80VU–92VU). Cần dùng đúng đầu rút nhựa màu xanh lá/trắng cho Size 22.',
    supportedSizes: ['22', '20', '16', '12'],
  },
  'EN3155-017': {
    standardPn: 'EN3155-017',
    espmChapter: 'ESPM 20-48-24 · 20-53-23',
    title: 'Electrical Contact, Female (Socket), ARINC 600 Avionics Rack & Panel',
    contactType: 'Rear-Release ARINC 600 Avionics Socket Contact',
    genderDefault: 'F',
    releaseType: 'Rear Release',
    matingSeries: 'ARINC 600 (80VU / 83VU / 84VU Avionics Bay — FMGC, DMC, ADIRU, ELAC)',
    baseMaterial: 'Copper Alloy with Closed-Entry Sleeve',
    plating: 'Gold over Nickel',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Contact cái (Socket) chuyên dùng trên harness cắm vào rack máy tính ARINC 600.',
    supportedSizes: ['22', '20', '16', '12'],
  },
  'EN3155-014': {
    standardPn: 'EN3155-014',
    espmChapter: 'ESPM 20-48-22 · 20-53-22',
    title: 'Electrical Contact, Male (Pin), Type A, Class S (260°C Firewall / Engine)',
    contactType: 'High-Temperature Engine / Firewall Pin Contact',
    genderDefault: 'M',
    releaseType: 'Rear Release',
    matingSeries: 'EN2997 · ABS1340 · PW1100G / CFM56 Nacelle & Pylon Connectors',
    baseMaterial: 'High-Temp Copper Alloy',
    plating: 'Gold over Nickel (260°C Thermal Barrier)',
    tempClass: 'Class S · -65°C to +260°C',
    barrelNote:
      'Chịu nhiệt 260°C chuyên cho khu vực động cơ (Zone 400), vách chống cháy (Firewall) và hệ thống Bleed/Fire.',
    supportedSizes: ['20', '16', '12'],
  },
  'EN3155-015': {
    standardPn: 'EN3155-015',
    espmChapter: 'ESPM 20-48-22 · 20-53-22',
    title: 'Electrical Contact, Female (Socket), Type A, Class S (260°C Firewall / Engine)',
    contactType: 'High-Temperature Engine / Firewall Socket Contact',
    genderDefault: 'F',
    releaseType: 'Rear Release',
    matingSeries: 'EN2997 · ABS1340 · PW1100G / CFM56 Nacelle & Pylon Connectors',
    baseMaterial: 'High-Temp Copper Alloy',
    plating: 'Gold over Nickel (260°C Thermal Barrier)',
    tempClass: 'Class S · -65°C to +260°C',
    barrelNote:
      'Contact cái chịu nhiệt 260°C tương thích với EN3155-014 cho các giắc động cơ và pylon.',
    supportedSizes: ['20', '16', '12'],
  },
  'EN3155-070': {
    standardPn: 'EN3155-070',
    espmChapter: 'ESPM 20-48-41 · 20-53-25',
    title: 'Coaxial / Twinax Contact, Male (Pin), Size 8 (ARINC 453 / RF / Databus)',
    contactType: 'Coaxial / Twinax High-Speed Pin Contact',
    genderDefault: 'M',
    releaseType: 'Rear Release',
    matingSeries: 'ARINC 600 Size 8 Cavity · EN3645 Size 8 · WXR / EGPWS / Display Coax',
    baseMaterial: 'Copper Alloy + PTFE Dielectric Spacer',
    plating: 'Gold over Nickel (50Ω / 78Ω Matched Impedance)',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Gồm 2 bước ép: ép lõi trung tâm bằng AFM8 và ép vỏ giáp chống nhiễu (outer ferrule) bằng kìm lục giác M22520/5-01.',
    supportedSizes: ['8'],
  },
  'M39029/58': {
    standardPn: 'M39029/58',
    espmChapter: 'ESPM 20-48-21 (MIL-AS39029 Equiv.)',
    title: 'MIL-Spec Pin Contact, Rear Release (Equivalent to EN3155-008)',
    contactType: 'MIL-DTL-38999 Series I/III/IV Pin Contact',
    genderDefault: 'M',
    releaseType: 'Rear Release',
    matingSeries: 'MIL-DTL-38999 Series I, III, IV · Vendor LRUs',
    baseMaterial: 'Copper Alloy',
    plating: 'Gold over Nickel',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Chuẩn MIL-AS39029/58 (VD: /58-360 Size 22D, /58-363 Size 20, /58-364 Size 16, /58-365 Size 12), dùng chung bộ kìm M22520 & tool rút M81969/14.',
    supportedSizes: ['22', '20', '16', '12'],
  },
  'M39029/56': {
    standardPn: 'M39029/56',
    espmChapter: 'ESPM 20-48-21 (MIL-AS39029 Equiv.)',
    title: 'MIL-Spec Socket Contact, Rear Release (Equivalent to EN3155-009)',
    contactType: 'MIL-DTL-38999 Series I/III/IV Socket Contact',
    genderDefault: 'F',
    releaseType: 'Rear Release',
    matingSeries: 'MIL-DTL-38999 Series I, III, IV · Vendor LRUs',
    baseMaterial: 'Copper Alloy',
    plating: 'Gold over Nickel',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Chuẩn MIL-AS39029/56 (VD: /56-348 Size 22D, /56-351 Size 20, /56-352 Size 16, /56-353 Size 12).',
    supportedSizes: ['22', '20', '16', '12'],
  },
};

/**
 * Exact Airbus ESPM 20-48 / 20-53 / 20-33 Tooling Matrix per Contact Size
 */
const SIZE_TOOLING_MATRIX: Record<string, EspmSizeTooling> = {
  '22': {
    contactSize: '22',
    matingDiaMm: '0.76 mm',
    colorBands: [
      { name: 'Orange', hex: '#f97316' },
      { name: 'Blue', hex: '#3b82f6' },
      { name: 'Black', hex: '#334155' },
    ],
    wireRangeAwg: 'AWG 22 – 28',
    wireCrossSectionMm2: '0.09 – 0.38 mm²',
    stripLengthMm: '3.8 – 4.5 mm',
    insertExtractPlasticPn: 'M81969/14-01 (hoặc NSA938155-22)',
    insertExtractPlasticColor: 'Green (Insert) / White (Extract)',
    insertExtractMetalPn: 'M81969/1-04 (DAK95-22 / DRK95-22)',
    crimpToolPn: 'M22520/2-01 (Daniels AFM8)',
    crimpToolModel: '8-Indent Miniature Crimper (AFM8)',
    positionerOrTurretPn: 'M22520/2-09 (K42) / M22520/2-07 (K40)',
    selectorByAwg: {
      '22': 'Selector #4',
      '24': 'Selector #3',
      '26': 'Selector #2',
      '28': 'Selector #1',
    },
    defaultSelector: 'Selector #3 (AWG 24) · #4 (AWG 22)',
    goNoGoGagePn: 'M22520/3-2 (G125)',
    stripToolPn: 'Ideal Stripmaster 45-177 / 45-1611',
    stripBladePn: 'L-5562 (AWG 22–26 Die-Type)',
    sealingPlugPn: 'MS27488-22-2 (Màu Đen / Black)',
    pullTestMinN: '≥ 36 N (AWG 24) · ≥ 53 N (AWG 22)',
  },
  '20': {
    contactSize: '20',
    matingDiaMm: '1.02 mm',
    colorBands: [
      { name: 'Orange', hex: '#f97316' },
      { name: 'Blue', hex: '#3b82f6' },
      { name: 'Orange', hex: '#f97316' },
    ],
    wireRangeAwg: 'AWG 20 – 24',
    wireCrossSectionMm2: '0.21 – 0.60 mm²',
    stripLengthMm: '4.8 – 5.5 mm',
    insertExtractPlasticPn: 'M81969/14-11 (hoặc M81969/14-02)',
    insertExtractPlasticColor: 'Red (Insert) / White (Extract)',
    insertExtractMetalPn: 'M81969/1-02 (DRK20B)',
    crimpToolPn: 'M22520/1-01 (AF8) hoặc M22520/2-01 (AFM8)',
    crimpToolModel: '8-Indent Standard Crimper (AF8 / AFM8)',
    positionerOrTurretPn: 'M22520/1-04 (TH163 — Red) / M22520/2-10 (K43)',
    turretColor: 'Red',
    selectorByAwg: {
      '20': 'Selector #4 (AF8) / #7 (AFM8)',
      '22': 'Selector #3 (AF8) / #6 (AFM8)',
      '24': 'Selector #2 (AF8) / #5 (AFM8)',
    },
    defaultSelector: 'Selector #4 (AWG 20) · #3 (AWG 22)',
    goNoGoGagePn: 'M22520/3-1 (G100)',
    stripToolPn: 'Ideal Stripmaster 45-177 / 45-1611',
    stripBladePn: 'L-5563 (AWG 20–24 Die-Type)',
    sealingPlugPn: 'MS27488-20-2 (Màu Đỏ / Red)',
    pullTestMinN: '≥ 53 N (AWG 22) · ≥ 89 N (AWG 20)',
  },
  '16': {
    contactSize: '16',
    matingDiaMm: '1.59 mm',
    colorBands: [
      { name: 'Orange', hex: '#f97316' },
      { name: 'Blue', hex: '#3b82f6' },
      { name: 'Yellow', hex: '#eab308' },
    ],
    wireRangeAwg: 'AWG 16 – 20 (1618: AWG 16–18)',
    wireCrossSectionMm2: '0.60 – 1.34 mm²',
    stripLengthMm: '6.0 – 6.8 mm',
    insertExtractPlasticPn: 'M81969/14-03',
    insertExtractPlasticColor: 'Blue (Insert) / White (Extract)',
    insertExtractMetalPn: 'M81969/1-03 (DRK16B)',
    crimpToolPn: 'M22520/1-01 (Daniels AF8)',
    crimpToolModel: '8-Indent Standard Crimper (AF8)',
    positionerOrTurretPn: 'M22520/1-04 (TH163 — Blue Position)',
    turretColor: 'Blue',
    selectorByAwg: {
      '16': 'Selector #6',
      '18': 'Selector #5',
      '20': 'Selector #4',
    },
    defaultSelector: 'Selector #5 (AWG 18) · #6 (AWG 16)',
    goNoGoGagePn: 'M22520/3-1 (G100)',
    stripToolPn: 'Ideal Stripmaster 45-178 / 45-1611',
    stripBladePn: 'L-5564 (AWG 16–20 Die-Type)',
    sealingPlugPn: 'MS27488-16-2 (Màu Xanh Dương / Blue)',
    pullTestMinN: '≥ 169 N (AWG 18) · ≥ 222 N (AWG 16)',
  },
  '12': {
    contactSize: '12',
    matingDiaMm: '2.39 mm',
    colorBands: [
      { name: 'Orange', hex: '#f97316' },
      { name: 'Blue', hex: '#3b82f6' },
      { name: 'Green', hex: '#22c55e' },
    ],
    wireRangeAwg: 'AWG 12 – 14',
    wireCrossSectionMm2: '1.91 – 3.18 mm²',
    stripLengthMm: '6.8 – 7.6 mm',
    insertExtractPlasticPn: 'M81969/14-04',
    insertExtractPlasticColor: 'Yellow (Insert) / White (Extract)',
    insertExtractMetalPn: 'M81969/1-04 / DRK12B',
    crimpToolPn: 'M22520/1-01 (Daniels AF8)',
    crimpToolModel: '8-Indent Heavy-Duty Crimper (AF8)',
    positionerOrTurretPn: 'M22520/1-04 (TH163 — Yellow Position)',
    turretColor: 'Yellow',
    selectorByAwg: {
      '12': 'Selector #8',
      '14': 'Selector #7',
    },
    defaultSelector: 'Selector #8 (AWG 12) · #7 (AWG 14)',
    goNoGoGagePn: 'M22520/3-1 (G100)',
    stripToolPn: 'Ideal Stripmaster 45-174 / 45-1610',
    stripBladePn: 'L-5561 (AWG 10–14 Die-Type)',
    sealingPlugPn: 'MS27488-12-2 (Màu Vàng / Yellow)',
    pullTestMinN: '≥ 311 N (AWG 14) · ≥ 489 N (AWG 12)',
  },
  '8': {
    contactSize: '8',
    matingDiaMm: '3.61 mm (Coax / Twinax)',
    colorBands: [
      { name: 'White', hex: '#e2e8f0' },
      { name: 'Red', hex: '#ef4444' },
    ],
    wireRangeAwg: 'COAX 50Ω / AWG 8–10',
    wireCrossSectionMm2: 'Coaxial Shielded / 5.3–8.6 mm²',
    stripLengthMm: 'Inner 3.5 mm · Jacket 11.0 mm',
    insertExtractPlasticPn: 'M81969/14-06 (hoặc M81969/14-12)',
    insertExtractPlasticColor: 'Red (Insert) / Green (Extract)',
    insertExtractMetalPn: 'M81969/28-03 (Metal Removal)',
    crimpToolPn: 'M22520/2-01 (Inner) + M22520/5-01 (Outer Hex)',
    crimpToolModel: 'Dual-Stage Coax Crimper (AFM8 + HX4)',
    positionerOrTurretPn: 'K709 (Inner) + Y631 / M22520/5-05 (Hex Die)',
    selectorByAwg: {
      '8': 'Inner Sel #4 · Outer Hex Die A',
    },
    defaultSelector: 'Inner Sel #4 · Outer Hex Die A',
    goNoGoGagePn: 'M22520/3-2 + Hex Gage',
    stripToolPn: 'Coax 3-Step Rotary Stripper (Daniels / Ideal)',
    stripBladePn: 'ESPM 20-33-13 Coax Blade Set',
    sealingPlugPn: 'MS27488-8-2 (Màu Đỏ / Red)',
    pullTestMinN: 'Verify Inner + Outer Ferrule Retention (ESPM 20-48-41)',
  },
};

export const ESPM_QUICK_PRESETS: { pn: string; label: string; usage: string }[] = [
  { pn: 'EN3155-018M1618', label: 'EN3155-018M1618', usage: 'Pin Size 16 / Barrel 18 (Power/Signal)' },
  { pn: 'EN3155-019F1618', label: 'EN3155-019F1618', usage: 'Socket Size 16 / Barrel 18' },
  { pn: 'EN3155-008M2020', label: 'EN3155-008M2020', usage: 'Pin Size 20 (EN3645 / VC-VT)' },
  { pn: 'EN3155-009F2020', label: 'EN3155-009F2020', usage: 'Socket Size 20 (Closed Entry)' },
  { pn: 'EN3155-016M2222', label: 'EN3155-016M2222', usage: 'ARINC 600 Pin Size 22 (80VU–92VU)' },
  { pn: 'EN3155-014M2020', label: 'EN3155-014M2020', usage: '260°C Engine/Firewall Pin Size 20' },
  { pn: 'EN3155-070M0808', label: 'EN3155-070M0808', usage: 'Size 8 Coax/Twinax (ARINC 453)' },
  { pn: 'M39029/58-360', label: 'M39029/58-360', usage: 'MIL-38999 Size 22D Pin' },
];

/**
 * Decodes a full Airbus/MIL Contact PN (e.g., "EN3155-018M1618" -> Standard PN "EN3155-018")
 * and returns complete ESPM structural metadata + tooling specifications.
 */
export function decodeContactPartNumber(rawInput: string): DecodedContactResult {
  const cleaned = rawInput.trim().toUpperCase().replace(/\s+/g, '');
  const rawPn = cleaned || 'EN3155-018M1618';

  let standardPn = rawPn;
  let gender: 'M' | 'F' = 'M';
  let contactSize = '20';
  let wireBarrelSize = '20';

  // Pattern 1: EN3155-XXX[M|F][CC][BB]  (e.g. EN3155-018M1618, EN3155-009F2020, EN3155-016M2222)
  const enMatch = rawPn.match(/^(EN3155-\d{3})([MF])?(\d{2})(\d{2})?/);
  if (enMatch) {
    standardPn = enMatch[1];
    gender = (enMatch[2] as 'M' | 'F' | undefined) || ESPM_FAMILIES[standardPn]?.genderDefault || 'M';
    contactSize = normalizeSizeCode(enMatch[3]);
    wireBarrelSize = enMatch[4] ? enMatch[4].replace(/^0/, '') : contactSize;
  } else {
    // Pattern 2: EN3155-XXX (base standard PN entered directly)
    const enBase = rawPn.match(/^(EN3155-\d{3})/);
    if (enBase) {
      standardPn = enBase[1];
      gender = ESPM_FAMILIES[standardPn]?.genderDefault || 'M';
      contactSize = standardPn === 'EN3155-070' ? '8' : standardPn === 'EN3155-016' || standardPn === 'EN3155-017' ? '22' : '16';
      wireBarrelSize = contactSize;
    } else {
      // Pattern 3: M39029/58-360, M39029/56-352, AS39029/58-364
      const milMatch = rawPn.match(/^(?:M|AS)(39029\/\d{2})(?:-(\d{3}))?/);
      if (milMatch) {
        standardPn = `M${milMatch[1]}`;
        gender = standardPn.includes('/56') || standardPn.includes('/57') || standardPn.includes('/63') ? 'F' : 'M';
        const dash = milMatch[2] || '';
        if (dash === '360' || dash === '348') contactSize = '22';
        else if (dash === '363' || dash === '351') contactSize = '20';
        else if (dash === '364' || dash === '352') contactSize = '16';
        else if (dash === '365' || dash === '353') contactSize = '12';
        else contactSize = '20';
        wireBarrelSize = contactSize;
      } else {
        // Generic fallback: extract prefix before gender/digits
        const generic = rawPn.match(/^([A-Z0-9]+-\d+)/);
        if (generic) standardPn = generic[1];
        if (rawPn.includes('F')) gender = 'F';
        if (rawPn.includes('22')) contactSize = '22';
        else if (rawPn.includes('16')) contactSize = '16';
        else if (rawPn.includes('12')) contactSize = '12';
        else if (rawPn.includes('08')) contactSize = '8';
        wireBarrelSize = contactSize;
      }
    }
  }

  const matchedFamily = ESPM_FAMILIES[standardPn];
  const isRecognizedFamily = Boolean(matchedFamily);
  const family: EspmContactFamily = matchedFamily || {
    standardPn,
    espmChapter: 'ESPM 20-48-21 · 20-53-21',
    title: `Airbus Standard Contact Series ${standardPn}`,
    contactType:
      gender === 'M' ? 'Rear-Release Crimp Pin Contact' : 'Rear-Release Crimp Socket Contact',
    releaseType: 'Rear Release',
    matingSeries: 'EN3645 / ARINC 600 / Airbus Standard Connector',
    baseMaterial: 'Copper Alloy',
    plating: 'Gold over Nickel',
    tempClass: 'Class T · -65°C to +200°C',
    barrelNote:
      'Tra cứu phần Standard PN trên ESPM Chapter 20-48 để xác nhận mã tool chi tiết theo kích thước cavity & cỡ dây AWG.',
    supportedSizes: ['22', '20', '16', '12'],
  };

  const tooling = SIZE_TOOLING_MATRIX[contactSize] || SIZE_TOOLING_MATRIX['20'];
  const recommendedSelector =
    tooling.selectorByAwg[wireBarrelSize] ||
    tooling.selectorByAwg[contactSize] ||
    tooling.defaultSelector;

  const isReducedOrEnlargedBarrel =
    wireBarrelSize !== contactSize && wireBarrelSize !== '';

  return {
    rawPn,
    standardPn,
    isRecognizedFamily,
    family,
    gender,
    genderLabel: gender === 'M' ? 'Male (Pin · Chân đực)' : 'Female (Socket · Chân cái)',
    contactSize,
    wireBarrelSize,
    isReducedOrEnlargedBarrel,
    tooling,
    recommendedSelector,
    espmReferences: [
      `${family.espmChapter} — Contact Standard (${standardPn})`,
      'ESPM 20-33-11 — Wire Stripping & Conductor Preparation',
      'ESPM 20-48-11 — Crimping General Rules & Pull Test Verification',
      'ESPM 20-53-21 — Rear-Release Contact Insertion & Extraction',
    ],
  };
}

function normalizeSizeCode(code: string): string {
  const n = code.replace(/^0/, '');
  if (n === '22' || n === '20' || n === '16' || n === '12' || n === '8') return n;
  if (Number(n) >= 22) return '22';
  if (Number(n) >= 18) return '20';
  if (Number(n) >= 14) return '16';
  if (Number(n) >= 10) return '12';
  return '8';
}
