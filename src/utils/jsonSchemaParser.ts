import { AvionicsDataset, AvionicsLink, AvionicsNode, SignalType } from '../types/avionics';

type AnyObj = Record<string, any>;

function isPlainObject(val: unknown): val is AnyObj {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function normalizeSignalType(rawSig: unknown, wireTypes: string[]): SignalType {
  const s = String(rawSig || '').toUpperCase();
  if (s.includes('429') || s.includes('ARINC_429') || s.includes('DATABUS')) {
    return 'ARINC_429_BUS';
  }
  if (s.includes('453') || s.includes('COAX') || s.includes('RF') || s.includes('CX')) {
    return 'COAX_RF_453';
  }
  if (s.includes('DISCRETE') || s.includes('ANALOG') || s.includes('PWR') || s.includes('POWER')) {
    return 'DISCRETE_ANALOG_PWR';
  }

  // Fallback by wire type code
  const wtJoined = wireTypes.map((w) => w.toUpperCase()).join(' ');
  if (wtJoined.includes('CX') || wtJoined.includes('KX') || wtJoined.includes('COAX')) {
    return 'COAX_RF_453';
  }
  if (wtJoined.includes('TK') || wtJoined.includes('TW')) {
    return 'ARINC_429_BUS';
  }
  return 'DISCRETE_ANALOG_PWR';
}

function normalizeNode(raw: AnyObj, fallbackKey?: string): AvionicsNode {
  const fin = String(
    raw.fin ??
      raw.id ??
      raw.fin_code ??
      raw.equipment_fin ??
      raw.code ??
      fallbackKey ??
      'UNKN'
  ).trim();

  const id = String(raw.id ?? raw.fin ?? fallbackKey ?? fin).trim();

  const name = String(
    raw.name ??
      raw.description ??
      raw.label ??
      raw.title ??
      raw.designation ??
      raw.equipment_name ??
      fin
  ).trim();

  const rawSubAta = String(raw.sub_ata ?? raw.subAta ?? raw.ata_sub ?? raw.ata ?? '31').trim();
  const rawAta = String(raw.ata ?? raw.ata_chapter ?? rawSubAta.split('-')[0] ?? '31').trim();
  const ata = rawAta.includes('-') && rawAta !== '73-80' ? rawAta.split('-')[0] : rawAta;
  const sub_ata = rawSubAta.includes('-') ? rawSubAta : `${ata}-00`;

  const zone = String(raw.zone ?? raw.aircraft_zone ?? raw.loc_zone ?? '127').trim();
  const panel = String(raw.panel ?? raw.vu ?? raw.vu_panel ?? raw.location ?? 'Avionics').trim();

  const rawType = String(raw.type ?? raw.category ?? raw.kind ?? '').toUpperCase();
  const isComputer =
    rawType === 'COMPUTER' ||
    rawType.includes('COMP') ||
    /^(1WT|1WW|1WV|1FP|1CA|1CC|2CE|1CE|3CE|21CV|22CV|1TW|1TU|1XU|21XU|1XG|1PB|47HH|57HH|1HL|2HL|3QT|7QJ|9QJ|1JG|5GA|10GG|1HA|4000KS|1KS|1EV|40RT|2SA|1SQ|1SG|1WZ)/.test(
      fin
    );

  return {
    id,
    fin,
    name,
    ata,
    sub_ata,
    zone,
    panel,
    type: isComputer ? 'COMPUTER' : 'LRU',
  };
}

function normalizeLink(raw: AnyObj, idx: number): AvionicsLink | null {
  const source = String(
    raw.source ??
      raw.from ??
      raw.src ??
      raw.source_fin ??
      raw.from_fin ??
      raw.equip_a ??
      raw.fin_a ??
      ''
  ).trim();

  const target = String(
    raw.target ??
      raw.to ??
      raw.dst ??
      raw.target_fin ??
      raw.to_fin ??
      raw.equip_b ??
      raw.fin_b ??
      ''
  ).trim();

  if (!source || !target) return null;

  const rawDir = String(raw.direction ?? raw.dir ?? 'UNI').toUpperCase();
  const direction =
    rawDir === 'BI' || rawDir.includes('BI') || rawDir === 'TWO_WAY' || rawDir === '<->'
      ? 'BI'
      : 'UNI';

  const rawWireTypes = raw.wire_types ?? raw.wireTypes ?? raw.cable_types ?? raw.wire_type;
  const wire_types: string[] = Array.isArray(rawWireTypes)
    ? rawWireTypes.map(String)
    : typeof rawWireTypes === 'string' && rawWireTypes.trim()
    ? [rawWireTypes.trim()]
    : ['TK'];

  const signal_type = normalizeSignalType(
    raw.signal_type ?? raw.signalType ?? raw.bus_type ?? raw.type,
    wire_types
  );

  const rawSamples =
    raw.sample_connections ??
    raw.sampleConnections ??
    raw.connections ??
    raw.wires ??
    raw.pinouts ??
    [];

  let sample_connections: string[] = [];
  if (Array.isArray(rawSamples)) {
    sample_connections = rawSamples.map((item) => {
      if (typeof item === 'string') return item;
      if (isPlainObject(item)) {
        const wNum = item.wire_number ?? item.wire ?? item.id ?? 'WIRE';
        const wType = item.wire_type ?? item.type ?? wire_types[0] ?? 'TK';
        const fPin = item.from_pin ?? item.source_pin ?? item.pin_a ?? 'A';
        const tPin = item.to_pin ?? item.target_pin ?? item.pin_b ?? 'B';
        const via = item.via ? ` [via ${item.via}]` : '';
        return `${wNum} (${wType}): ${fPin}${via} -> ${tPin}`;
      }
      return String(item);
    });
  } else if (typeof rawSamples === 'string') {
    sample_connections = [rawSamples];
  }

  // Also handle flat single-wire objects converted into links
  if (sample_connections.length === 0 && (raw.wire_number || raw.from_pin || raw.to_pin)) {
    const wNum = raw.wire_number ?? raw.wire_id ?? `W-${idx + 1}`;
    const wType = raw.wire_type ?? wire_types[0] ?? 'TK';
    const fPin = raw.from_pin ?? raw.source_pin ?? 'PIN-A';
    const tPin = raw.to_pin ?? raw.target_pin ?? 'PIN-B';
    const via = raw.via ? ` [via ${raw.via}]` : '';
    sample_connections = [`${wNum} (${wType}): ${fPin}${via} -> ${tPin}`];
  }

  const wire_count =
    Number(raw.wire_count ?? raw.wireCount ?? raw.count) ||
    Math.max(1, sample_connections.length);

  const rawAtas = raw.ata_chapters ?? raw.ataChapters ?? raw.atas ?? raw.ata;
  const ata_chapters: string[] = Array.isArray(rawAtas)
    ? rawAtas.map(String)
    : rawAtas
    ? [String(rawAtas)]
    : ['31'];

  return {
    id: String(raw.id ?? `LNK_${String(idx + 1).padStart(5, '0')}`),
    source,
    target,
    direction,
    signal_type,
    wire_types,
    wire_count,
    ata_chapters,
    sample_connections,
  };
}

/**
 * Extracts nodes[] and links[] from any reasonable A320 JSON structure:
 * 1. Standard schema: { nodes: [...], links: [...] }
 * 2. Object dictionary schema: { nodes: { "1FP1": {...} }, links: [...] }
 * 3. Nested wrapper: { data: { nodes, links } } or { graph: { nodes, edges } }
 * 4. Chapter-keyed dictionary: { chapters: { "31": { nodes, links }, ... } } or { "31": { ... }, "34": { ... } }
 * 5. Alternative field names: equipment / computers / fins / lrus & edges / connections / wires / harnesses
 * 6. Top-level array of wires/links (auto-synthesizes nodes from source/target FINs)
 */
export function parseFlexibleAvionicsJson(parsed: unknown): {
  dataset: AvionicsDataset;
  detectedFormatNote: string;
} {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON file is empty or not a valid JSON object/array.');
  }

  let rawNodesList: { obj: AnyObj; key?: string }[] = [];
  let rawLinksList: AnyObj[] = [];
  let fsn = 321;
  let formatNote = 'Standard nodes/links schema';

  const extractNodeArrayOrMap = (val: unknown): { obj: AnyObj; key?: string }[] => {
    if (!val) return [];
    if (Array.isArray(val)) {
      return val.filter(isPlainObject).map((obj) => ({ obj }));
    }
    if (isPlainObject(val)) {
      return Object.entries(val)
        .filter(([, v]) => isPlainObject(v))
        .map(([k, v]) => ({ obj: v as AnyObj, key: k }));
    }
    return [];
  };

  const extractLinkArrayOrMap = (val: unknown): AnyObj[] => {
    if (!val) return [];
    if (Array.isArray(val)) {
      return val.filter(isPlainObject);
    }
    if (isPlainObject(val)) {
      return Object.values(val).filter(isPlainObject) as AnyObj[];
    }
    return [];
  };

  const tryExtractFromContainer = (container: AnyObj): boolean => {
    if (container.aircraft_fsn || container.fsn) {
      fsn = Number(container.aircraft_fsn ?? container.fsn) || 321;
    }

    const nodeCandidate =
      container.nodes ??
      container.equipment ??
      container.computers ??
      container.fins ??
      container.lrus ??
      container.components ??
      container.devices ??
      container.vertices;

    const linkCandidate =
      container.links ??
      container.edges ??
      container.connections ??
      container.wires ??
      container.harnesses ??
      container.buses ??
      container.cables ??
      container.signals;

    const extractedN = extractNodeArrayOrMap(nodeCandidate);
    const extractedL = extractLinkArrayOrMap(linkCandidate);

    if (extractedN.length > 0 || extractedL.length > 0) {
      rawNodesList.push(...extractedN);
      rawLinksList.push(...extractedL);
      return true;
    }
    return false;
  };

  // Case A: Top-level Array
  if (Array.isArray(parsed)) {
    const first = parsed.find(isPlainObject);
    if (first && (first.source || first.from || first.src || first.source_fin || first.equip_a)) {
      rawLinksList = parsed.filter(isPlainObject);
      formatNote = 'Top-level Links/Wires Array (Nodes auto-synthesized)';
    } else if (first && (first.nodes || first.links || first.equipment || first.connections)) {
      // Array of ATA chapter objects
      for (const item of parsed) {
        if (isPlainObject(item)) {
          tryExtractFromContainer(item);
        }
      }
      formatNote = 'Array of ATA Chapter Containers';
    } else {
      rawNodesList = parsed.filter(isPlainObject).map((obj) => ({ obj }));
      formatNote = 'Top-level Nodes Array';
    }
  } else if (isPlainObject(parsed)) {
    // Case B: Direct properties on root object
    const foundDirect = tryExtractFromContainer(parsed);

    // Case C: Nested wrapper object (e.g. parsed.data, parsed.graph, parsed.schematic, parsed.ata_chapters, parsed.chapters)
    if (!foundDirect) {
      const wrapperKeys = ['data', 'graph', 'schematic', 'network', 'dataset', 'payload', 'result'];
      for (const wk of wrapperKeys) {
        if (isPlainObject(parsed[wk]) && tryExtractFromContainer(parsed[wk])) {
          formatNote = `Nested "${wk}" container`;
          break;
        }
      }
    }

    // Case D: Dictionary of ATA chapters (e.g., { chapters: { "31": { nodes, links } } } or root { "21": {...}, "31": {...} })
    if (rawNodesList.length === 0 && rawLinksList.length === 0) {
      const chaptersContainer = isPlainObject(parsed.chapters)
        ? parsed.chapters
        : isPlainObject(parsed.ata_chapters)
        ? parsed.ata_chapters
        : isPlainObject(parsed.atas)
        ? parsed.atas
        : parsed;

      let chaptersMatched = 0;
      for (const [chKey, chVal] of Object.entries(chaptersContainer)) {
        if (isPlainObject(chVal)) {
          const beforeN = rawNodesList.length;
          const beforeL = rawLinksList.length;
          if (tryExtractFromContainer(chVal)) {
            chaptersMatched++;
            // Tag nodes with chapter key if missing ata
            for (let i = beforeN; i < rawNodesList.length; i++) {
              if (!rawNodesList[i].obj.ata) {
                rawNodesList[i].obj.ata = chKey.replace(/^ATA[_\s-]*/i, '');
              }
            }
          } else if (chVal.fin || chVal.name || chVal.zone || chVal.panel || chVal.type) {
            // Root is a FIN dictionary: { "1FP1": { name: "ADIRU-1", ... }, "1WT1": { ... } }
            rawNodesList.push({ obj: chVal, key: chKey });
          }
        }
      }
      if (chaptersMatched > 0) {
        formatNote = `Multi-Chapter Dictionary (${chaptersMatched} ATA Chapters merged)`;
      } else if (rawNodesList.length > 0) {
        formatNote = 'FIN Object Dictionary';
      }
    }
  }

  // Normalize all collected nodes and deduplicate by ID
  const nodeMap = new Map<string, AvionicsNode>();
  for (const { obj, key } of rawNodesList) {
    const norm = normalizeNode(obj, key);
    if (norm.id && !nodeMap.has(norm.id)) {
      nodeMap.set(norm.id, norm);
    }
    // Also extract inline links if a node object contains an inline "connections" or "links" array
    const inlineLinks = obj.links ?? obj.connections ?? obj.outputs ?? obj.targets;
    if (Array.isArray(inlineLinks)) {
      for (const il of inlineLinks) {
        if (isPlainObject(il)) {
          rawLinksList.push({
            ...il,
            source: il.source ?? il.from ?? norm.id,
            target: il.target ?? il.to ?? il.fin ?? il.id,
          });
        }
      }
    }
  }

  // Normalize all collected links
  const normalizedLinks: AvionicsLink[] = [];
  for (let i = 0; i < rawLinksList.length; i++) {
    const normL = normalizeLink(rawLinksList[i], i);
    if (!normL) continue;
    normalizedLinks.push(normL);

    // Auto-synthesize missing endpoint nodes if the JSON only supplied links or omitted some LRUs
    if (!nodeMap.has(normL.source)) {
      nodeMap.set(
        normL.source,
        normalizeNode({
          id: normL.source,
          fin: normL.source,
          name: `${normL.source} AVIONICS UNIT`,
          ata: normL.ata_chapters[0] || '31',
        })
      );
    }
    if (!nodeMap.has(normL.target)) {
      nodeMap.set(
        normL.target,
        normalizeNode({
          id: normL.target,
          fin: normL.target,
          name: `${normL.target} AVIONICS UNIT`,
          ata: normL.ata_chapters[0] || '31',
        })
      );
    }
  }

  const finalNodes = Array.from(nodeMap.values());

  if (finalNodes.length === 0 && normalizedLinks.length === 0) {
    const topKeys = isPlainObject(parsed)
      ? Object.keys(parsed).slice(0, 8).join(', ')
      : 'Array';
    throw new Error(
      `Unrecognized JSON schema (Found top-level keys: [${topKeys}]). Expected "nodes" & "links" (or "equipment"/"connections").`
    );
  }

  return {
    dataset: {
      aircraft_fsn: fsn,
      total_nodes: finalNodes.length,
      total_links: normalizedLinks.length,
      nodes: finalNodes,
      links: normalizedLinks,
    },
    detectedFormatNote: formatNote,
  };
}
