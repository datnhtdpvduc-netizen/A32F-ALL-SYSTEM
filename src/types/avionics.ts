export type NodeType = 'COMPUTER' | 'LRU';
export type LinkDirection = 'UNI' | 'BI';
export type SignalType = 'ARINC_429_BUS' | 'COAX_RF_453' | 'DISCRETE_ANALOG_PWR';

export interface AvionicsNode {
  id: string;
  fin: string;
  name: string;
  ata: string;
  sub_ata: string;
  ata_chapters?: string[];
  zone: string;
  panel: string;
  type: NodeType;
  // Extended A320F eDOC / AIPC / AWL metadata
  pnr?: string;
  manuals?: string;
  connector_pn?: string;
  contact_pn?: string;
  category?: string;
  col?: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  power?: string;
  emerConfig?: string;
  description?: string;
}

export interface StructuredAwlWire {
  wire_number: string;
  color?: string;
  wire_type?: string;
  gauge?: string;
  wire_pn?: string;
  length?: string;
  route?: string;
  diagram_ref?: string;
  bundle?: string;
  from_fin: string;
  from_connector?: string;
  from_pin?: string;
  from_contact_pn?: string;
  to_fin: string;
  to_connector?: string;
  to_pin?: string;
  to_contact_pn?: string;
  via?: string[];
  ata_chapters?: string[];
  sub_ata?: string;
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
  // Extended A320F eDOC / AWL / AWM metadata
  sub_ata?: string;
  bundles?: string;
  connector_pn?: string;
  contact_pn?: string;
  wire_pn?: string;
  gauge?: string;
  protocol?: string;
  rate?: string;
  label?: string;
  signals?: string[];
  structured_wires?: StructuredAwlWire[];
  notes?: string;
  isBackup?: boolean;
  backupTrigger?: string;
}

export interface ParsedWireEntry {
  uid: string;
  linkId: string;
  wireNumber: string;
  wireType: string;
  wireColorSuffix?: string;
  wireColorLabel?: string;
  isShield?: boolean;
  /** Only populated when genuinely present in eDOC JSON */
  wirePn?: string;
  gaugeAwg?: string;
  wireLength?: string;
  wireRoute?: string;
  diagramRef?: string;
  direction: 'OUT' | 'IN' | 'BI';
  localFin: string;
  localPlug: string;
  localPin: string;
  localConnectorFin?: string;
  remoteFin: string;
  remoteName: string;
  remotePin: string;
  remoteConnectorFin?: string;
  remoteZone?: string;
  remotePanel?: string;
  remotePower?: string;
  // Exact AWL From -> To terminations for mobile horizontal table
  fromFin: string;
  fromConnector: string;
  fromPlug: string;
  fromPin: string;
  fromContactPn?: string;
  toFin: string;
  toConnector: string;
  toPlug: string;
  toPin: string;
  toContactPn?: string;
  viaPath: string[];
  ataChapters: string[];
  subAta?: string;
  protocol?: string;
  signalRate?: string;
  bundle?: string;
  edgeNotes?: string;
  edgeWireCount?: number;
  connectorPn?: string;
  /** Only populated when genuinely present in eDOC JSON — never guessed */
  contactPn?: string;
  remoteContactPn?: string;
  contactSource: 'EDOC' | 'MISSING';
  rawLine: string;
}

export interface DePinChecklistItem {
  uid: string;
  fin: string;
  wireNumber: string;
  wireType: string;
  localPlug: string;
  localPin: string;
  remoteFin: string;
  remotePin: string;
  contactPn: string;
  standardPn: string;
  extractTool: string;
  crimpTool: string;
  extracted: boolean;
  reinserted: boolean;
}

export interface ChapterSummary {
  ata: string;
  title: string;
  node_count?: number;
  edge_count?: number;
}

export interface AvionicsDataset {
  aircraft_fsn: number;
  aircraft_model?: string;
  total_nodes: number;
  total_links: number;
  nodes: AvionicsNode[];
  links: AvionicsLink[];
  wires?: StructuredAwlWire[];
  chapters?: ChapterSummary[];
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

/**
 * Full Airbus A320F (FSN 321) ATA 100 Standard Chapters Directory (ATA 20 -> ATA 80)
 */
export const ATA_CHAPTERS: ATAInfo[] = [
  // Core Avionics, Indicating, Navigation & Auto Flight
  { code: '31', title: 'Indicating / Recording Systems (EIS / ECAM / CFDS / DFDR)', shortTitle: '31 Indicating/EIS', systemCategory: 'Avionics & Cockpit' },
  { code: '34', title: 'Navigation (ADIRS / MMR / VOR / DME / RA / WXR / TCAS / EGPWS)', shortTitle: '34 Navigation', systemCategory: 'Avionics & Cockpit' },
  { code: '22', title: 'Auto Flight (FMGC / FAC / FCU / MCDU)', shortTitle: '22 Auto Flight', systemCategory: 'Flight Guidance' },
  { code: '23', title: 'Communications (VHF / HF / ACP / AMU / CIDS / ACARS / CVR)', shortTitle: '23 Communications', systemCategory: 'Avionics & Cockpit' },
  { code: '27', title: 'Flight Controls (ELAC / SEC / FCDC / SFCC / THS)', shortTitle: '27 Flight Controls', systemCategory: 'Flight Controls' },
  { code: '46', title: 'Information Systems (ATSU / ATIMS / DCDU)', shortTitle: '46 Info Systems (ATSU)', systemCategory: 'Avionics & Cockpit' },
  // Airframe & Electrical / Mechanical Systems
  { code: '24', title: 'Electrical Power (IDG / GCU / GPCU / BCL / TR / EGIU / CSMG)', shortTitle: '24 Electrical Power', systemCategory: 'Aircraft Systems' },
  { code: '21', title: 'Air Conditioning & Pressurization (ACSC / CPC / Zone / AEVC)', shortTitle: '21 Air Conditioning', systemCategory: 'Aircraft Systems' },
  { code: '26', title: 'Fire Protection (FDU Eng/APU / SDCU Smoke / Cargo Squibs)', shortTitle: '26 Fire Protection', systemCategory: 'Safety & Fire' },
  { code: '28', title: 'Fuel System (FQIC / FLSCU / Pumps / XFEED / LP Valves)', shortTitle: '28 Fuel System', systemCategory: 'Aircraft Systems' },
  { code: '29', title: 'Hydraulic Power (HSMU / Green-Blue-Yellow Pumps / PTU / RAT)', shortTitle: '29 Hydraulic Power', systemCategory: 'Aircraft Systems' },
  { code: '30', title: 'Ice & Rain Protection (WHC / PHC / Wing & Eng Anti-Ice)', shortTitle: '30 Ice & Rain Prot', systemCategory: 'Aircraft Systems' },
  { code: '32', title: 'Landing Gear & Braking (LGCIU / BSCU / TPIS / NWS)', shortTitle: '32 Landing Gear', systemCategory: 'Mechanical & Gear' },
  { code: '33', title: 'Lights (Cockpit / Annunciator / Nav / Strobe / Landing / Emer)', shortTitle: '33 Lights', systemCategory: 'Aircraft Systems' },
  { code: '35', title: 'Oxygen (Crew Diluter Demand / Passenger Chemical / Portable)', shortTitle: '35 Oxygen', systemCategory: 'Safety & Cabin' },
  { code: '36', title: 'Pneumatic System (BMC 1/2 / Engine Bleed / XBLEED / OH Loops)', shortTitle: '36 Pneumatic', systemCategory: 'Aircraft Systems' },
  { code: '38', title: 'Water / Waste (Potable Water & Vacuum Toilet System Controller)', shortTitle: '38 Water / Waste', systemCategory: 'Cabin & Cargo' },
  { code: '49', title: 'Airborne Auxiliary Power - APU (ECB 59KD / Starter / IGV)', shortTitle: '49 APU (ECB)', systemCategory: 'Powerplant & APU' },
  { code: '52', title: 'Doors (PSC Proximity Switch / Cockpit Door CDLS / Cargo Doors)', shortTitle: '52 Doors (PSC/CDLS)', systemCategory: 'Structure & Doors' },
  // Powerplant Detailed Chapters (plus 73-80 combined filter)
  { code: '73-80', title: 'All Powerplant & FADEC Combined (ATA 70–80 Engine Systems)', shortTitle: '73-80 All Engine/FADEC', systemCategory: 'Powerplant' },
  { code: '73', title: 'Engine Fuel & Control (FADEC ECU / EIU / HMU / FMV)', shortTitle: '73 Eng Fuel & FADEC', systemCategory: 'Powerplant' },
  { code: '74', title: 'Ignition (Ignition Exciter A/B / Igniter Plugs / Relays)', shortTitle: '74 Engine Ignition', systemCategory: 'Powerplant' },
  { code: '75', title: 'Air - Engine Bleed & Cooling (VSV / VBV / HPTACC / LPTACC)', shortTitle: '75 Engine Air/Cooling', systemCategory: 'Powerplant' },
  { code: '76', title: 'Engine Controls (Thrust Lever TLU / Eng Master Switches)', shortTitle: '76 Engine Controls', systemCategory: 'Powerplant' },
  { code: '77', title: 'Engine Indicating (EVMU Vibration / N1-N2-EGT Thermocouples)', shortTitle: '77 Engine Indicating', systemCategory: 'Powerplant' },
  { code: '78', title: 'Exhaust & Thrust Reverser (HCU / Pivoting Doors / Locks)', shortTitle: '78 Thrust Reverser', systemCategory: 'Powerplant' },
  { code: '79', title: 'Engine Oil (Oil Qty / Temp / Press / Scavenge Filter)', shortTitle: '79 Engine Oil', systemCategory: 'Powerplant' },
  { code: '80', title: 'Starting (Starter Air Valve SAV / Pneumatic Starter)', shortTitle: '80 Engine Starting', systemCategory: 'Powerplant' },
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
    label: 'ARINC 429 / 629 / RS-422 Data Bus',
    shortLabel: 'ARINC 429 / 629',
    color: '#38bdf8',
    strokeColor: '#38bdf8',
    badgeText: 'ARINC 429/629 (TK/TW)',
    wireHint: 'High/Low-Speed Digital Data Bus (TK/TW/CF)',
  },
  COAX_RF_453: {
    label: 'ARINC 453 / Coax RF HS Video Bus',
    shortLabel: 'Coax / ARINC 453',
    color: '#c084fc',
    strokeColor: '#c084fc',
    badgeText: 'COAX / ARINC 453 (CX)',
    wireHint: 'Very High-Speed WXR/EGPWS/Display Bus (CX/KX)',
  },
  DISCRETE_ANALOG_PWR: {
    label: 'Discrete / Analog / Audio / 28VDC',
    shortLabel: 'Discrete / Analog',
    color: '#fb923c',
    strokeColor: '#fb923c',
    badgeText: 'DISCRETE / ANALOG',
    wireHint: '28VDC Discrete / Analog / Synchro / Audio (CA/CF)',
  },
};
