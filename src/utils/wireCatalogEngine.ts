import {
  AvionicsDataset,
  AvionicsLink,
  AvionicsNode,
  ParsedWireEntry,
  StructuredAwlWire,
} from '../types/avionics';

export interface ViaConnectorIndexEntry {
  fin: string;
  linkIds: Set<string>;
  wireCount: number;
  atas: Set<string>;
}

export interface ParentConnectorRef {
  parentFin: string;
  plugSuffix: string;
}

export interface WorkbenchIndexes {
  nodeMap: Map<string, AvionicsNode>;
  linksByNode: Map<string, AvionicsLink[]>;
  viaConnectorMap: Map<string, ViaConnectorIndexEntry>;
  linkById: Map<string, AvionicsLink>;
  totalWiresByNode: Map<string, number>;
  /** Equipment FIN -> Associated Connector / Mount sub-FINs (e.g., 17LV -> [17LVA], 1CA1 -> [1CA1A, 1CA1X]) */
  subFinsByParent: Map<string, AvionicsNode[]>;
  /** Connector sub-FIN -> Parent equipment FIN & plug letter (e.g., 17LVA -> { parentFin: '17LV', plugSuffix: 'A' }) */
  parentBySubConnector: Map<string, ParentConnectorRef>;
  /** Optional root-level structured eDOC AWL wires indexed by FIN (from v4+ .db3 exports) */
  structuredWiresByFin: Map<string, StructuredAwlWire[]>;
}

const VIA_REGEX = /\[via\s+([^\]]+)\]/i;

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
  S: 'Slate / Gray (Xám)',
};

export function formatAirbusZone(rawZone?: string): string {
  if (!rawZone) return '';
  const clean = rawZone.trim();
  if (!clean || clean.toUpperCase() === 'N/A') return '';
  return /^zone\b/i.test(clean) ? clean : `Zone ${clean}`;
}

export function isMeaningfulPnr(pnr?: string): boolean {
  if (!pnr) return false;
  const clean = pnr.trim();
  return Boolean(clean && !/^see\s+aipc/i.test(clean));
}

export function isMeaningfulPower(power?: string): boolean {
  if (!power) return false;
  const clean = power.trim();
  return Boolean(clean && !/^aircraft\s+bus\s*\(see/i.test(clean));
}

export function extractViaStops(rawLine: string): string[] {
  const match = rawLine.match(VIA_REGEX);
  if (!match) return [];
  return match[1]
    .split(/->|→|,/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Builds fast O(1) indexes across all FINs, edges, intermediate `via` disconnect connectors,
 * Parent Equipment <-> Connector/Mount sub-FIN links, and optional structured eDOC AWL wires.
 */
export function buildWorkbenchIndexes(dataset: AvionicsDataset): WorkbenchIndexes {
  const nodeMap = new Map<string, AvionicsNode>();
  const linksByNode = new Map<string, AvionicsLink[]>();
  const viaConnectorMap = new Map<string, ViaConnectorIndexEntry>();
  const linkById = new Map<string, AvionicsLink>();
  const totalWiresByNode = new Map<string, number>();
  const subFinsByParent = new Map<string, AvionicsNode[]>();
  const parentBySubConnector = new Map<string, ParentConnectorRef>();
  const structuredWiresByFin = new Map<string, StructuredAwlWire[]>();

  for (const node of dataset.nodes) {
    nodeMap.set(node.id, node);
    linksByNode.set(node.id, []);
    totalWiresByNode.set(node.id, 0);
  }

  for (const link of dataset.links) {
    linkById.set(link.id, link);

    if (linksByNode.has(link.source)) {
      linksByNode.get(link.source)!.push(link);
      totalWiresByNode.set(
        link.source,
        (totalWiresByNode.get(link.source) || 0) + (link.wire_count || 1)
      );
    }
    if (link.target !== link.source && linksByNode.has(link.target)) {
      linksByNode.get(link.target)!.push(link);
      totalWiresByNode.set(
        link.target,
        (totalWiresByNode.get(link.target) || 0) + (link.wire_count || 1)
      );
    }

    const lines = link.sample_connections || link.signals || [];
    for (const line of lines) {
      if (!line.includes('[via')) continue;
      const stops = extractViaStops(line);
      for (const stop of stops) {
        let entry = viaConnectorMap.get(stop);
        if (!entry) {
          entry = {
            fin: stop,
            linkIds: new Set<string>(),
            wireCount: 0,
            atas: new Set<string>(),
          };
          viaConnectorMap.set(stop, entry);
        }
        entry.linkIds.add(link.id);
        entry.wireCount += 1;
        for (const ata of link.ata_chapters || []) {
          if (ata) entry.atas.add(ata);
        }
      }
    }
  }

  // Index optional root-level structured AWL wires if provided in v4+ JSON
  if (Array.isArray(dataset.wires)) {
    const addStructured = (finKey: string | undefined, w: StructuredAwlWire) => {
      if (!finKey) return;
      let list = structuredWiresByFin.get(finKey);
      if (!list) {
        list = [];
        structuredWiresByFin.set(finKey, list);
      }
      list.push(w);
    };
    for (const w of dataset.wires) {
      addStructured(w.from_fin, w);
      if (w.from_connector && w.from_connector !== w.from_fin) {
        addStructured(w.from_connector, w);
      }
      if (w.to_fin && w.to_fin !== w.from_fin) {
        addStructured(w.to_fin, w);
      }
      if (w.to_connector && w.to_connector !== w.to_fin && w.to_connector !== w.from_connector) {
        addStructured(w.to_connector, w);
      }
    }
  }

  // Link Airbus sub-FINs (e.g., 17LVA Connector -> 17LV; 15LVA / 15LVB -> 15LV; 1CA1A / 1CA1X -> 1CA1)
  for (const node of dataset.nodes) {
    const fin = node.fin;
    if (fin.length < 4) continue;
    const nameUp = node.name.toUpperCase();
    const isSubHardware =
      nameUp.includes('CONNECTOR') ||
      nameUp.includes('RECEPTACLE') ||
      nameUp.includes('MOUNT') ||
      nameUp.includes('PLUG');
    if (!isSubHardware) continue;

    const candidateParents = [
      { parentFin: fin.slice(0, -1), suffix: fin.slice(-1) },
      { parentFin: fin.slice(0, -2), suffix: fin.slice(-2) },
    ];

    for (const cand of candidateParents) {
      if (cand.parentFin.length >= 3 && nodeMap.has(cand.parentFin)) {
        let list = subFinsByParent.get(cand.parentFin);
        if (!list) {
          list = [];
          subFinsByParent.set(cand.parentFin, list);
        }
        list.push(node);

        if (
          (nameUp.includes('CONNECTOR') || nameUp.includes('RECEPTACLE') || nameUp.includes('PLUG')) &&
          (linksByNode.get(fin)?.length || 0) === 0
        ) {
          parentBySubConnector.set(fin, {
            parentFin: cand.parentFin,
            plugSuffix: cand.suffix,
          });
        }
        break;
      }
    }
  }

  for (const [, list] of subFinsByParent) {
    list.sort((a, b) => a.fin.localeCompare(b.fin));
  }

  return {
    nodeMap,
    linksByNode,
    viaConnectorMap,
    linkById,
    totalWiresByNode,
    subFinsByParent,
    parentBySubConnector,
    structuredWiresByFin,
  };
}

function splitPlugAndPin(rawPinToken: string): { plug: string; pin: string } {
  const clean = rawPinToken.trim();
  if (!clean) return { plug: 'MAIN', pin: '—' };
  const slashIdx = clean.indexOf('/');
  if (slashIdx > 0) {
    return {
      plug: clean.slice(0, slashIdx).trim(),
      pin: clean.slice(slashIdx + 1).trim() || '—',
    };
  }
  return { plug: 'MAIN', pin: clean };
}

interface ParsedRawSignal {
  isRev: boolean;
  wireNumber: string;
  wireType: string;
  wireColorSuffix?: string;
  pinA: string;
  pinB: string;
  viaPath: string[];
  rawLine: string;
}

function parseRawSignalLine(rawLine: string, fallbackWireType: string): ParsedRawSignal {
  let working = rawLine.trim();
  let isRev = false;
  if (working.startsWith('[REV]')) {
    isRev = true;
    working = working.slice(5).trim();
  }

  const viaPath = extractViaStops(working);
  const withoutVia = working.replace(VIA_REGEX, ' ').replace(/\s+/g, ' ').trim();

  const m = withoutVia.match(/^([^\s(:]+)\s*\(([^)]+)\)\s*:\s*(.+?)\s*->\s*(.*)$/);
  if (m) {
    const wireNumber = m[1].trim();
    const rawType = m[2].trim();
    const [baseType, colorSuffix] = rawType.split('/');
    return {
      isRev,
      wireNumber,
      wireType: (baseType || fallbackWireType).trim().toUpperCase(),
      wireColorSuffix: colorSuffix ? colorSuffix.trim().toUpperCase() : undefined,
      pinA: m[3].trim(),
      pinB: m[4].trim(),
      viaPath,
      rawLine,
    };
  }

  const arrowParts = withoutVia.split('->');
  return {
    isRev,
    wireNumber: working.split(/\s+/)[0] || 'WIRE',
    wireType: fallbackWireType.toUpperCase(),
    wireColorSuffix: undefined,
    pinA: (arrowParts[0] || '').trim(),
    pinB: (arrowParts[1] || '').trim(),
    viaPath,
    rawLine,
  };
}

export interface WireCatalogResult {
  entries: ParsedWireEntry[];
  isViaDisconnectOnly: boolean;
  hasEdocContactData: boolean;
  resolvedFromParent?: ParentConnectorRef;
  plugs: string[];
  partners: { fin: string; name: string; count: number }[];
  wireTypes: string[];
  bundles: string[];
  protocols: string[];
}

/**
 * Extracts all structured ASM/AWM/AWL wire records for a chosen FIN strictly from real JSON data.
 * NEVER fabricates or guesses Contact PN, Wire PN, or Gauge when absent from the JSON file.
 */
export function buildWireCatalogForFin(
  fin: string,
  indexes: WorkbenchIndexes
): WireCatalogResult {
  const directLinks = indexes.linksByNode.get(fin) || [];
  const rootStructured = indexes.structuredWiresByFin.get(fin) || [];
  const parentRef =
    directLinks.length === 0 && rootStructured.length === 0
      ? indexes.parentBySubConnector.get(fin)
      : undefined;
  const effectiveFin = parentRef ? parentRef.parentFin : fin;
  const plugRestrict = parentRef ? parentRef.plugSuffix : undefined;

  const localNode = indexes.nodeMap.get(effectiveFin);
  const effectiveDirectLinks = indexes.linksByNode.get(effectiveFin) || [];
  const viaEntry = indexes.viaConnectorMap.get(fin);

  const subFins = indexes.subFinsByParent.get(effectiveFin) || [];
  const entries: ParsedWireEntry[] = [];
  const plugSet = new Set<string>();
  const wireTypeSet = new Set<string>();
  const bundleSet = new Set<string>();
  const protocolSet = new Set<string>();
  const partnerCounts = new Map<string, { fin: string; name: string; count: number }>();

  const isViaDisconnectOnly =
    effectiveDirectLinks.length === 0 && rootStructured.length === 0 && Boolean(viaEntry);

  const findMatchingConnectorSubFin = (parentFin: string, plug: string): string | undefined => {
    if (!plug || plug === 'MAIN') return undefined;
    const basePlugLetter = plug.split('-')[0].trim().toUpperCase();
    const exactCandidate = `${parentFin}${basePlugLetter}`.toUpperCase();
    const candidates = indexes.subFinsByParent.get(parentFin) || [];
    const matched = candidates.find((s) => s.fin.toUpperCase() === exactCandidate);
    return matched?.fin;
  };

  const formatConnectorDisplay = (parentFin: string, plug: string, explicitConn?: string): string => {
    if (explicitConn && explicitConn.trim()) return explicitConn.trim();
    const matchedSub = findMatchingConnectorSubFin(parentFin, plug);
    if (matchedSub) return matchedSub;
    if (!plug || plug === 'MAIN') return '—';
    return `Plug ${plug}`;
  };

  const pushStructuredWire = (w: StructuredAwlWire, idx: number, link?: AvionicsLink) => {
    const isFrom = w.from_fin === effectiveFin || w.from_connector === fin;
    const remoteFin = isFrom ? w.to_fin : w.from_fin;
    const remoteNode = indexes.nodeMap.get(remoteFin);
    const localPinRaw = (isFrom ? w.from_pin : w.to_pin) || '—';
    const remotePinRaw = (isFrom ? w.to_pin : w.from_pin) || '—';
    const localConn = isFrom ? w.from_connector : w.to_connector;
    const remoteConn = isFrom ? w.to_connector : w.from_connector;
    const localContactPn = isFrom ? w.from_contact_pn : w.to_contact_pn;
    const remoteContactPn = isFrom ? w.to_contact_pn : w.from_contact_pn;

    const derivedPlug = localConn
      ? localConn.replace(new RegExp(`^${effectiveFin}`, 'i'), '') || localConn
      : splitPlugAndPin(localPinRaw).plug;
    const localPin = localConn ? localPinRaw : splitPlugAndPin(localPinRaw).pin;

    const wType = (w.wire_type || link?.wire_types[0] || '—').toUpperCase();
    const wColor = w.color?.toUpperCase();
    const isShield =
      localPin.toUpperCase().includes('SHLD') ||
      remotePinRaw.toUpperCase().includes('SHLD') ||
      /^\d{4}G\d+/i.test(w.wire_number);
    const wireColorLabel = isShield
      ? 'Shield / Ground Braid (SHLD)'
      : wColor
      ? WIRE_COLOR_LABELS[wColor] || `Code ${wColor}`
      : undefined;

    plugSet.add(derivedPlug);
    wireTypeSet.add(wType);
    if (w.bundle || link?.bundles) bundleSet.add(w.bundle || link!.bundles!);
    if (link?.rate || link?.protocol) protocolSet.add(link.rate || link.protocol || '');

    const prevPartner = partnerCounts.get(remoteFin);
    partnerCounts.set(remoteFin, {
      fin: remoteFin,
      name: remoteNode?.name || remoteFin,
      count: (prevPartner?.count || 0) + 1,
    });

    const fromPinSplit = splitPlugAndPin(w.from_pin || '');
    const toPinSplit = splitPlugAndPin(w.to_pin || '');
    const fromPlug = w.from_connector
      ? w.from_connector.replace(new RegExp(`^${w.from_fin}`, 'i'), '') || w.from_connector
      : fromPinSplit.plug;
    const toPlug = w.to_connector
      ? w.to_connector.replace(new RegExp(`^${w.to_fin}`, 'i'), '') || w.to_connector
      : toPinSplit.plug;
    const fromPinClean = w.from_connector
      ? (w.from_pin || '—').includes('/')
        ? splitPlugAndPin(w.from_pin || '').pin
        : w.from_pin || '—'
      : fromPinSplit.pin;
    const toPinClean = w.to_connector
      ? (w.to_pin || '—').includes('/')
        ? splitPlugAndPin(w.to_pin || '').pin
        : w.to_pin || '—'
      : toPinSplit.pin;

    entries.push({
      uid: `SW:${link?.id || 'ROOT'}:${idx}:${w.wire_number}:${wColor || ''}:${derivedPlug}:${localPin}`,
      linkId: link?.id || w.diagram_ref || 'AWL',
      wireNumber: w.wire_number,
      wireType: wType,
      wireColorSuffix: wColor,
      wireColorLabel,
      isShield,
      wirePn: w.wire_pn || link?.wire_pn,
      gaugeAwg: w.gauge ? (w.gauge.toUpperCase().includes('AWG') ? w.gauge : `AWG ${w.gauge}`) : link?.gauge,
      wireLength: w.length,
      wireRoute: w.route,
      diagramRef: w.diagram_ref,
      direction: isFrom ? 'OUT' : 'IN',
      localFin: effectiveFin,
      localPlug: derivedPlug,
      localPin,
      localConnectorFin: localConn || findMatchingConnectorSubFin(effectiveFin, derivedPlug),
      remoteFin,
      remoteName: remoteNode?.name || remoteFin,
      remotePin: remoteConn ? `${remoteConn}/${remotePinRaw}` : remotePinRaw,
      remoteConnectorFin: remoteConn,
      remoteZone: formatAirbusZone(remoteNode?.zone),
      remotePanel: remoteNode?.panel && remoteNode.panel !== 'N/A' ? remoteNode.panel : undefined,
      remotePower: isMeaningfulPower(remoteNode?.power) ? remoteNode?.power : undefined,
      fromFin: w.from_fin,
      fromConnector: formatConnectorDisplay(w.from_fin, fromPlug, w.from_connector),
      fromPlug,
      fromPin: fromPinClean,
      fromContactPn: w.from_contact_pn,
      toFin: w.to_fin,
      toConnector: formatConnectorDisplay(w.to_fin, toPlug, w.to_connector),
      toPlug,
      toPin: toPinClean,
      toContactPn: w.to_contact_pn,
      viaPath: isFrom ? w.via || [] : [...(w.via || [])].reverse(),
      ataChapters: w.ata_chapters || link?.ata_chapters || [],
      subAta: w.sub_ata || link?.sub_ata,
      protocol: link?.protocol,
      signalRate: link?.rate,
      bundle: w.bundle || link?.bundles,
      edgeNotes: link?.notes,
      edgeWireCount: link?.wire_count,
      connectorPn: link?.connector_pn || localNode?.connector_pn,
      contactPn: localContactPn || link?.contact_pn || localNode?.contact_pn,
      remoteContactPn,
      contactSource: localContactPn || link?.contact_pn || localNode?.contact_pn ? 'EDOC' : 'MISSING',
      rawLine: `${w.wire_number} (${wType}${wColor ? `/${wColor}` : ''}): ${localConn || effectiveFin}/${localPin} -> ${remoteConn || remoteFin}/${remotePinRaw}`,
    });
  };

  const processLink = (link: AvionicsLink, viaFilterFin?: string) => {
    // Prefer rich structured wire objects if present on the edge
    if (!viaFilterFin && link.structured_wires && link.structured_wires.length > 0) {
      link.structured_wires.forEach((w, idx) => pushStructuredWire(w, idx, link));
      return;
    }

    const rawLines =
      link.sample_connections && link.sample_connections.length > 0
        ? link.sample_connections
        : [`${link.id} (${link.wire_types[0] || 'CF'}): ${link.source} -> ${link.target}`];

    const parsedAll = rawLines.map((line) =>
      parseRawSignalLine(line, link.wire_types[0] || 'CF')
    );

    // Deduplicate identical [REV] mirror echoes (e.g. E58491 15LV <-> 17LV where [REV] repeats identical B/7 -> A/7)
    const forwardFingerprints = new Set<string>();
    const biEchoFingerprints = new Set<string>();
    for (const p of parsedAll) {
      const fp = `${p.wireNumber}|${p.wireType}|${p.wireColorSuffix || ''}|${p.pinA}|${p.pinB}`;
      if (!p.isRev) {
        forwardFingerprints.add(fp);
      } else if (forwardFingerprints.has(fp)) {
        biEchoFingerprints.add(fp);
      }
    }

    const isSource = link.source === effectiveFin;
    const remoteFin = viaFilterFin
      ? `${link.source} ↔ ${link.target}`
      : isSource
      ? link.target
      : link.source;
    const remoteNode = viaFilterFin ? undefined : indexes.nodeMap.get(remoteFin);
    const remoteName = viaFilterFin
      ? `${indexes.nodeMap.get(link.source)?.name || link.source} → ${
          indexes.nodeMap.get(link.target)?.name || link.target
        }`
      : remoteNode?.name || remoteFin;

    parsedAll.forEach((parsed, lineIdx) => {
      const fp = `${parsed.wireNumber}|${parsed.wireType}|${parsed.wireColorSuffix || ''}|${parsed.pinA}|${parsed.pinB}`;

      if (parsed.isRev && biEchoFingerprints.has(fp)) {
        return;
      }

      if (viaFilterFin && !parsed.viaPath.includes(viaFilterFin)) {
        return;
      }

      let rawLocalPin: string;
      let rawRemotePin: string;
      let dir: 'OUT' | 'IN' | 'BI';
      let orderedVia = parsed.viaPath;

      if (viaFilterFin) {
        rawLocalPin = `${viaFilterFin} (Pass-Through)`;
        rawRemotePin = `${link.source} [${parsed.pinA}] → ${link.target} [${parsed.pinB}]`;
        dir = 'BI';
      } else if (isSource) {
        rawLocalPin = parsed.isRev ? parsed.pinB : parsed.pinA;
        rawRemotePin = parsed.isRev ? parsed.pinA : parsed.pinB;
        orderedVia = parsed.isRev ? [...parsed.viaPath].reverse() : parsed.viaPath;
        dir =
          biEchoFingerprints.has(fp) || link.direction === 'BI'
            ? parsed.isRev
              ? 'IN'
              : biEchoFingerprints.has(fp)
              ? 'BI'
              : 'OUT'
            : parsed.isRev
            ? 'IN'
            : 'OUT';
      } else {
        rawLocalPin = parsed.isRev ? parsed.pinA : parsed.pinB;
        rawRemotePin = parsed.isRev ? parsed.pinB : parsed.pinA;
        orderedVia = parsed.isRev ? parsed.viaPath : [...parsed.viaPath].reverse();
        dir =
          biEchoFingerprints.has(fp) || link.direction === 'BI'
            ? parsed.isRev
              ? 'OUT'
              : biEchoFingerprints.has(fp)
              ? 'BI'
              : 'IN'
            : parsed.isRev
            ? 'OUT'
            : 'IN';
      }

      const { plug: localPlug, pin: localPin } = viaFilterFin
        ? { plug: viaFilterFin, pin: 'Pass-Thru' }
        : splitPlugAndPin(rawLocalPin);

      if (
        plugRestrict &&
        localPlug !== 'MAIN' &&
        !localPlug.toUpperCase().startsWith(plugRestrict.toUpperCase())
      ) {
        return;
      }

      // STRICT REAL DATA ONLY: only populate Contact PN / Connector PN / Wire PN / Gauge if explicitly present in JSON
      const explicitContact = link.contact_pn || localNode?.contact_pn;
      const explicitConnector = link.connector_pn || localNode?.connector_pn;

      const isShield =
        localPin.toUpperCase().includes('SHLD') ||
        rawRemotePin.toUpperCase().includes('SHLD') ||
        /^\d{4}G\d+/i.test(parsed.wireNumber);

      const wireColorLabel = isShield
        ? 'Shield / Ground Braid (SHLD)'
        : parsed.wireColorSuffix
        ? WIRE_COLOR_LABELS[parsed.wireColorSuffix] || `Code ${parsed.wireColorSuffix}`
        : undefined;

      const remotePlugSplit = !viaFilterFin ? splitPlugAndPin(rawRemotePin) : null;
      const remoteConnFin =
        !viaFilterFin && remotePlugSplit
          ? findMatchingConnectorSubFin(remoteFin, remotePlugSplit.plug)
          : undefined;

      plugSet.add(localPlug);
      wireTypeSet.add(parsed.wireType);
      if (link.bundles) bundleSet.add(link.bundles);
      if (link.rate || link.protocol) protocolSet.add(link.rate || link.protocol || '');

      const partnerKey = viaFilterFin ? link.source : remoteFin;
      const prevPartner = partnerCounts.get(partnerKey);
      partnerCounts.set(partnerKey, {
        fin: partnerKey,
        name: viaFilterFin ? indexes.nodeMap.get(link.source)?.name || link.source : remoteName,
        count: (prevPartner?.count || 0) + 1,
      });

      // Exact true AWL From -> To direction from the edge
      const trueFromFin = parsed.isRev ? link.target : link.source;
      const trueToFin = parsed.isRev ? link.source : link.target;
      const fromSplit = splitPlugAndPin(parsed.pinA);
      const toSplit = splitPlugAndPin(parsed.pinB);
      const trueFromConnector = formatConnectorDisplay(trueFromFin, fromSplit.plug);
      const trueToConnector = formatConnectorDisplay(trueToFin, toSplit.plug);

      entries.push({
        uid: `${link.id}:${lineIdx}:${parsed.wireNumber}:${parsed.wireColorSuffix || ''}:${localPlug}:${localPin}`,
        linkId: link.id,
        wireNumber: parsed.wireNumber,
        wireType: parsed.wireType,
        wireColorSuffix: parsed.wireColorSuffix,
        wireColorLabel,
        isShield,
        wirePn: link.wire_pn,
        gaugeAwg: link.gauge,
        direction: dir,
        localFin: effectiveFin,
        localPlug,
        localPin,
        localConnectorFin: findMatchingConnectorSubFin(effectiveFin, localPlug),
        remoteFin,
        remoteName,
        remotePin: rawRemotePin || '—',
        remoteConnectorFin: remoteConnFin,
        remoteZone: formatAirbusZone(remoteNode?.zone),
        remotePanel:
          remoteNode?.panel && remoteNode.panel !== 'N/A' ? remoteNode.panel : undefined,
        remotePower: isMeaningfulPower(remoteNode?.power) ? remoteNode?.power : undefined,
        fromFin: trueFromFin,
        fromConnector: trueFromConnector,
        fromPlug: fromSplit.plug,
        fromPin: fromSplit.pin,
        toFin: trueToFin,
        toConnector: trueToConnector,
        toPlug: toSplit.plug,
        toPin: toSplit.pin,
        viaPath: orderedVia,
        ataChapters: link.ata_chapters || [],
        subAta: link.sub_ata,
        protocol: link.protocol,
        signalRate: link.rate,
        bundle: link.bundles,
        edgeNotes: link.notes,
        edgeWireCount: link.wire_count,
        connectorPn: explicitConnector,
        contactPn: explicitContact,
        contactSource: explicitContact ? 'EDOC' : 'MISSING',
        rawLine: parsed.rawLine,
      });
    });
  };

  if (rootStructured.length > 0) {
    rootStructured.forEach((w, idx) => pushStructuredWire(w, idx));
  } else if (effectiveDirectLinks.length > 0) {
    for (const lnk of effectiveDirectLinks) {
      processLink(lnk);
    }
  } else if (viaEntry) {
    for (const lnkId of viaEntry.linkIds) {
      const lnk = indexes.linkById.get(lnkId);
      if (lnk) processLink(lnk, fin);
    }
  }

  const hasEdocContactData = entries.some((e) => e.contactSource === 'EDOC');

  return {
    entries,
    isViaDisconnectOnly,
    hasEdocContactData,
    resolvedFromParent: parentRef,
    plugs: Array.from(plugSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    partners: Array.from(partnerCounts.values()).sort((a, b) => b.count - a.count),
    wireTypes: Array.from(wireTypeSet).sort(),
    bundles: Array.from(bundleSet).sort(),
    protocols: Array.from(protocolSet).filter(Boolean).sort(),
  };
}

export function classifyFinCategory(node: AvionicsNode): 'COMPUTER' | 'CONNECTOR' | 'CB_PWR' | 'LRU' {
  const nameUp = node.name.toUpperCase();
  const finUp = node.fin.toUpperCase();
  if (
    nameUp.includes('CONNECTOR') ||
    nameUp.includes('RECEPTACLE') ||
    nameUp.includes('DISCONNECT') ||
    /^\d+(VC|VT|VG|VN)[A-Z0-9]*$/.test(finUp)
  ) {
    return 'CONNECTOR';
  }
  if (
    nameUp.includes('CIRCUIT BREAKER') ||
    nameUp.includes('SHUNT') ||
    nameUp.includes('RELAY') ||
    nameUp.includes('CONTACTOR') ||
    nameUp.includes('BUSBAR')
  ) {
    return 'CB_PWR';
  }
  if (node.type === 'COMPUTER') return 'COMPUTER';
  return 'LRU';
}
