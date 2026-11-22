export type NodeType = 'COMPUTER' | 'LRU';
export type LinkDirection = 'UNI' | 'BI';
export type SignalType = 'ARINC_429_BUS' | 'COAX_RF_453' | 'DISCRETE_ANALOG_PWR';

export interface AvionicsNode {
  id: string;
  fin: string;
  name: string;
  ata: string;
  sub_ata: string;
  zone: string;
  panel: string;
  type: NodeType;
}

export interface AvionicsLink {
  id: string;
  source: string;
  target: string;
  direction: LinkDirection;
  signal_type: SignalType;
  wire_types: string[];
  wire_count: number;
  ata_chapters: string[];
  sample_connections: string[];
}

export interface AvionicsDataset {
  aircraft_fsn: number;
  total_nodes: number;
  total_links: number;
  nodes: AvionicsNode[];
  links: AvionicsLink[];
}

export type ViewMode = 'ATA_CHAPTER' | 'FOCUS_TRACE';

export type SignalFilter = 'ALL' | SignalType;
export type DirectionFilter = 'ALL' | LinkDirection;

export type SwitchingPosition = 'CAPT_3' | 'NORM' | 'FO_3';

export interface SwitchingPanel8VUState {
  eisDmc: SwitchingPosition;
  attHdg: SwitchingPosition;
  airData: SwitchingPosition;
  ecamNdXfr: SwitchingPosition;
}

export type LinkOperationalState = 'ACTIVE' | 'REROUTED' | 'STANDBY' | 'ISOLATED';

export interface PositionedNode {
  node: AvionicsNode;
  x: number;
  y: number;
  width: number;
  height: number;
  columnRole: 'INPUT' | 'CENTER' | 'OUTPUT' | 'GRID';
  inDegree?: number;
  outDegree?: number;
  totalWires?: number;
}

export interface ATAInfo {
  code: string;
  title: string;
  shortTitle: string;
  systemCategory: string;
}

export const ATA_CHAPTERS: ATAInfo[] = [
  { code: '31', title: 'Indicating / Recording Systems (EIS / CFDS)', shortTitle: '31 Indicating/EIS', systemCategory: 'Avionics & Cockpit' },
  { code: '34', title: 'Navigation (ADIRU /MMR / RA / TCAS / WXR)', shortTitle: '34 Navigation', systemCategory: 'Avionics & Cockpit' },
  { code: '22', title: 'Auto Flight (FMGC / FAC / FCU / MCDU)', shortTitle: '22 Auto Flight', systemCategory: 'Flight Guidance' },
  { code: '27', title: 'Flight Controls (ELAC / SEC / FCDC / SFCC)', shortTitle: '27 Flight Controls', systemCategory: 'Flight Controls' },
  { code: '24', title: 'Electrical Power (GPCU / BCL / GCU / EGIU)', shortTitle: '24 Electrical', systemCategory: 'Aircraft Systems' },
  { code: '21', title: 'Air Conditioning & Pressurization (ACSC / CPC)', shortTitle: '21 Air Cond', systemCategory: 'Aircraft Systems' },
  { code: '28', title: 'Fuel System (FQIC / FLSCU / XFEED)', shortTitle: '28 Fuel', systemCategory: 'Aircraft Systems' },
  { code: '29', title: 'Hydraulic Power (HSMU /EDP / PTU / RAT)', shortTitle: '29 Hydraulic', systemCategory: 'Aircraft Systems' },
  { code: '32', title: 'Landing Gear & Braking (LGCIU / BSCU / TPIS)', shortTitle: '32 Landing Gear', systemCategory: 'Mechanical & Gear' },
  { code: '36', title: 'Pneumatic System (BMC 1 / BMC 2 / XBLEED)', shortTitle: '36 Pneumatic', systemCategory: 'Aircraft Systems' },
  { code: '73-80', title: 'Engine FADEC & Powerplant (ECU / EIU / EVMU)', shortTitle: '73-80 Engine FADEC', systemCategory: 'Powerplant' },
];

export const SIGNAL_TYPE_META: Record<SignalType, {
  label: string;
  shortLabel: string;
  color: string;
  strokeColor: string;
  badgeText: string;
  wireHint: string;
}> = {
  ARINC_429_BUS: {
    label: 'ARINC 429 Data Bus',
    shortLabel: 'ARINC 429',
    color: '#38bdf8',
    strokeColor: '#38bdf8',
    badgeText: 'ARINC 429 (TK/TW)',
    wireHint: 'Twisted Shielded Pair (TK/TW/CF)',
  },
  COAX_RF_453: {
    label: 'ARINC 453 / Coax RF HS Bus',
    shortLabel: 'Coax / RF 453',
    color: '#c084fc',
    strokeColor: '#c084fc',
    badgeText: 'COAX / ARINC 453 (CX)',
    wireHint: 'High-Speed Display Video / WXR Coax (CX/KX)',
  },
  DISCRETE_ANALOG_PWR: {
    label: 'Discrete / Analog / Power',
    shortLabel: 'Discrete / Analog',
    color: '#fb923c',
    strokeColor: '#fb923c',
    badgeText: 'DISCRETE / ANALOG',
    wireHint: '28VDC Discrete / Synchro / Switching (CA/CF)',
  },
};
