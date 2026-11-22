import {
  AvionicsDataset,
  AvionicsLink,
  AvionicsNode,
  ChapterSummary,
  SignalType,
} from '../types/avionics';

type AnyObj = Record<string, any>;

function isPlainObject(val: unknown): val is AnyObj {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function normalizeSignalType(rawSig: unknown, wireTypes: string[]): SignalType {
  const s = String(rawSig || '').toUpperCase();
  if (
    s.includes('453') ||
    s.includes('629') ||
    s.includes('COAX') ||
    s.includes('RF') ||
    s.includes('CX')
  ) {
    return 'COAX_RF_453';
  }
  if (
    s.includes('429') ||
    s.includes('422') ||
    s.includes('ARINC') ||
    s.includes('DATABUS')
  ) {
    return 'ARINC_429_BUS';
  }
  if (
    s.includes('DISCRETE') ||
    s.includes('ANALOG') ||
    s.includes('PWR') ||
    s.includes('POWER') ||
    s.includes('AUDIO')
  ) {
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

function normalizeNode(raw: AnyObj, fallbackKey?: string, defaultAta = '31'): AvionicsNode {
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

  const rawSubAta = String(
    raw.sub_ata ?? raw.sub ?? raw.subAta ?? raw.ata_sub ?? raw.ata ?? defaultAta
  ).trim();
  const rawAta = String(
    raw.ata ?? raw.ata_chapter ?? rawSubAta.split('-')[0] ?? defaultAta
  ).trim();
  const ata =
    rawAta.includes('-') && rawAta !== '73-80'
      ? rawAta.split('-')[0].split('/')[0].trim()
      : rawAta.split('/')[0].trim();
  const sub_ata = rawSubAta.includes('-') ? rawSubAta : `${ata}-00`;

  const rawZone = String(raw.zone ?? raw.aircraft_zone ?? raw.loc_zone ?? '127').trim();
  const rawPanel = String(
    raw.panel ?? raw.vu ?? raw.vu_panel ?? raw.location ?? rawZone ?? 'Avionics'
  ).trim();

  const rawType = String(raw.type ?? raw.category ?? raw.kind ?? '').toUpperCase();
  const isComputer =
    rawType === 'COMPUTER' ||
    rawType.includes('COMP') ||
    /^(1WT|1WW|1WV|1FP|1CA|1CC|2CE|1CE|3CE|21CV|22CV|1TW|1TU|10TV|1XU|21XU|1XG|1PB|47HH|57HH|1HL|2HL|3QT|7QJ|9QJ|1JG|5GA|10GG|1HA|4000KS|1KS|1EV|40RT|2SA|1SQ|1SG|1WZ|101RH|102RH|1RN|2WD|13WG|1WQ|1DA|1DG|1TX|59KD|1MJ)/.test(
      fin
    );

  return {
    id,
    fin,
    name,
    ata,
    sub_ata,
    zone: rawZone,
    panel: rawPanel,
    type: isComputer ? 'COMPUTER' : 'LRU',
    category: raw.category ? String(raw.category) : undefined,
    col: typeof raw.col === 'number' ? raw.col : undefined,
    x: typeof raw.x === 'number' ? raw.x : undefined,
    y: typeof raw.y === 'number' ? raw.y : undefined,
    w: typeof raw.w === 'number' ? raw.w : undefined,
    h: typeof raw.h === 'number' ? raw.h : undefined,
    power: raw.power ? String(raw.power) : undefined,
    emerConfig: raw.emerConfig ? String(raw.emerConfig) : undefined,
    description: raw.description ? String(raw.description) : undefined,
  };
}

function normalizeLink(raw: AnyObj, idx: number, defaultAta = '31'): AvionicsLink | null {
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
    rawDir === 'BI' ||
    rawDir.includes('BIDIR') ||
    rawDir === 'TWO_WAY' ||
    rawDir === '<->'
      ? 'BI'
      : 'UNI';

  const protocolStr = String(
    raw.protocol ?? raw.signal_type ?? raw.signalType ?? raw.bus_type ?? ''
  ).trim();

  const rawWireTypes =
    raw.wire_types ?? raw.wireTypes ?? raw.cable_types ?? raw.wire_type;
  const wire_types: string[] = Array.isArray(rawWireTypes)
    ? rawWireTypes.map(String)
    : typeof rawWireTypes === 'string' && rawWireTypes.trim()
    ? [rawWireTypes.trim()]
    : protocolStr.includes('453') || protocolStr.includes('629')
    ? ['CX']
    : protocolStr.includes('DISCRETE') || protocolStr.includes('ANALOG')
    ? ['CF']
    : ['TK'];

  const signal_type = normalizeSignalType(
    raw.signal_type ?? raw.protocol ?? raw.signalType ?? raw.bus_type ?? raw.type,
    wire_types
  );

  const signalsList: string[] = Array.isArray(raw.signals)
    ? raw.signals.map(String)
    : [];

  const rawSamples =
    raw.sample_connections ??
    raw.sampleConnections ??
    raw.connections ??
    raw.wires ??
    raw.pinouts ??
    [];

  let sample_connections: string[] = [];
  if (Array.isArray(rawSamples) && rawSamples.length > 0) {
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
  } else if (signalsList.length > 0) {
    // If signals already look like formatted wire/pinout entries (e.g. "22310001 (CF): A-B/3D -> A/22"), keep them as-is
    sample_connections = signalsList.map((sig, sIdx) =>
      sig.includes('->') || sig.includes(':')
        ? sig
        : `${raw.sub || defaultAta}-${idx + 1}0${sIdx + 1} (${wire_types[0]}): ${source} -> ${target} (${sig})`
    );
  }

  const wire_count =
    Number(raw.wire_count ?? raw.wireCount ?? raw.count) ||
    Math.max(2, sample_connections.length);

  const rawAtas = raw.ata_chapters ?? raw.ataChapters ?? raw.atas ?? raw.sub ?? raw.ata;
  const ata_chapters: string[] = Array.isArray(rawAtas)
    ? rawAtas.map((a) => String(a).split('-')[0])
    : rawAtas
    ? [String(rawAtas).split('-')[0]]
    : [defaultAta];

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
    protocol: raw.protocol ? String(raw.protocol) : undefined,
    rate: raw.rate ? String(raw.rate) : undefined,
    label: raw.label ? String(raw.label) : undefined,
    signals: signalsList.length > 0 ? signalsList : undefined,
    notes: raw.notes ? String(raw.notes) : undefined,
    isBackup: Boolean(raw.isBackup),
    backupTrigger: raw.backupTrigger ? String(raw.backupTrigger) : undefined,
  };
}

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
  let defaultAta = '31';
  let formatNote = 'Standard nodes/links schema';
  let extractedChapters: ChapterSummary[] | undefined;

  if (isPlainObject(parsed) && Array.isArray(parsed.chapters)) {
    const validChapters: ChapterSummary[] = [];
    for (const item of parsed.chapters) {
      if (isPlainObject(item) && (item.ata !== undefined || item.code !== undefined)) {
        const ataCode = String(item.ata ?? item.code).trim();
        if (!ataCode) continue;
        validChapters.push({
          ata: ataCode,
          title: String(item.title ?? item.name ?? `ATA ${ataCode}`).trim(),
          node_count: typeof item.node_count === 'number' ? item.node_count : undefined,
          edge_count: typeof item.edge_count === 'number' ? item.edge_count : undefined,
        });
      }
    }
    if (validChapters.length > 0) {
      extractedChapters = validChapters;
    }
  }

  if (isPlainObject(parsed) && isPlainObject(parsed.meta)) {
    fsn = Number(parsed.meta.fsn) || 321;
    if (parsed.meta.ata) {
      defaultAta = String(parsed.meta.ata).split('-')[0];
    }
    if (parsed.meta.aircraft || parsed.meta.title) {
      formatNote = `${parsed.meta.aircraft || 'A320F'} ATA ${defaultAta} (${parsed.meta.title || ''})`;
    }
  }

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

  if (Array.isArray(parsed)) {
    const first = parsed.find(isPlainObject);
    if (first && (first.source || first.from || first.src || first.source_fin || first.equip_a)) {
      rawLinksList = parsed.filter(isPlainObject);
      formatNote = 'Top-level Links/Wires Array';
    } else if (first && (first.nodes || first.links || first.edges)) {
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
    const foundDirect = tryExtractFromContainer(parsed);

    if (!foundDirect) {
      const wrapperKeys = ['data', 'graph', 'schematic', 'network', 'dataset', 'payload', 'result'];
      for (const wk of wrapperKeys) {
        if (isPlainObject(parsed[wk]) && tryExtractFromContainer(parsed[wk])) {
          formatNote = `Nested "${wk}" container`;
          break;
        }
      }
    }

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
          if (tryExtractFromContainer(chVal)) {
            chaptersMatched++;
            for (let i = beforeN; i < rawNodesList.length; i++) {
              if (!rawNodesList[i].obj.ata) {
                rawNodesList[i].obj.ata = chKey.replace(/^ATA[_\s-]*/i, '');
              }
            }
          } else if (chVal.fin || chVal.name || chVal.zone || chVal.panel || chVal.type) {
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

  const nodeMap = new Map<string, AvionicsNode>();
  for (const { obj, key } of rawNodesList) {
    const norm = normalizeNode(obj, key, defaultAta);
    if (norm.id && !nodeMap.has(norm.id)) {
      nodeMap.set(norm.id, norm);
    }
    const inlineLinks = obj.links ?? obj.edges ?? obj.connections ?? obj.outputs ?? obj.targets;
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

  const normalizedLinks: AvionicsLink[] = [];
  for (let i = 0; i < rawLinksList.length; i++) {
    const normL = normalizeLink(rawLinksList[i], i, defaultAta);
    if (!normL) continue;
    normalizedLinks.push(normL);

    if (!nodeMap.has(normL.source)) {
      nodeMap.set(
        normL.source,
        normalizeNode(
          {
            id: normL.source,
            fin: normL.source,
            name: `${normL.source} AVIONICS UNIT`,
            ata: normL.ata_chapters[0] || defaultAta,
          },
          undefined,
          defaultAta
        )
      );
    }
    if (!nodeMap.has(normL.target)) {
      nodeMap.set(
        normL.target,
        normalizeNode(
          {
            id: normL.target,
            fin: normL.target,
            name: `${normL.target} AVIONICS UNIT`,
            ata: normL.ata_chapters[0] || defaultAta,
          },
          undefined,
          defaultAta
        )
      );
    }
  }

  // If nodes in the source JSON were tagged with generic ATA "00" (while links carry real ATA chapters),
  // infer each ATA-00 node's primary ATA chapter from its incident links weighted by wire count
  // (preferring functional system chapters over ATA 24 electrical power unless the node is purely ATA 24).
  const nodeAtaWeights = new Map<string, Map<string, number>>();
  for (const lnk of normalizedLinks) {
    const w = Math.max(1, lnk.wire_count || 1);
    const validAtas = lnk.ata_chapters.filter((a) => a && a !== '00');
    if (validAtas.length === 0) continue;

    for (const endId of [lnk.source, lnk.target]) {
      const node = nodeMap.get(endId);
      if (!node || (node.ata && node.ata !== '00')) continue;
      let map = nodeAtaWeights.get(endId);
      if (!map) {
        map = new Map<string, number>();
        nodeAtaWeights.set(endId, map);
      }
      for (const ch of validAtas) {
        map.set(ch, (map.get(ch) || 0) + w);
      }
    }
  }

  for (const [nodeId, weights] of nodeAtaWeights.entries()) {
    const node = nodeMap.get(nodeId);
    if (!node) continue;

    let bestFunctionalAta = '';
    let bestFunctionalWeight = 0;
    let bestAnyAta = '';
    let bestAnyWeight = 0;

    for (const [ch, weight] of weights.entries()) {
      if (weight > bestAnyWeight) {
        bestAnyWeight = weight;
        bestAnyAta = ch;
      }
      if (ch !== '24' && ch !== '20' && ch !== '91' && ch !== '92' && weight > bestFunctionalWeight) {
        bestFunctionalWeight = weight;
        bestFunctionalAta = ch;
      }
    }

    const chosenAta = bestFunctionalAta || bestAnyAta;
    if (chosenAta) {
      node.ata = chosenAta;
      if (!node.sub_ata || node.sub_ata.startsWith('00')) {
        node.sub_ata = `${chosenAta}-00`;
      }
    }
  }

  const finalNodes = Array.from(nodeMap.values());

  if (finalNodes.length === 0 && normalizedLinks.length === 0) {
    const topKeys = isPlainObject(parsed)
      ? Object.keys(parsed).slice(0, 8).join(', ')
      : 'Array';
    throw new Error(
      `Unrecognized JSON schema (Found top-level keys: [${topKeys}]). Expected "nodes" & "links" (or "edges").`
    );
  }

  return {
    dataset: {
      aircraft_fsn: fsn,
      total_nodes: finalNodes.length,
      total_links: normalizedLinks.length,
      nodes: finalNodes,
      links: normalizedLinks,
      chapters: extractedChapters,
    },
    detectedFormatNote: formatNote,
  };
}

function isStubNode(node: AvionicsNode): boolean {
  return node.name.endsWith(' AVIONICS UNIT') && !node.description && !node.power;
}

/**
 * Merges multiple parsed AvionicsDataset objects (e.g., multiple split JSON files
 * inside a single GitHub folder such as nodes.json + links_part1.json or per-ATA JSONs).
 */
export function mergeAvionicsDatasets(datasets: AvionicsDataset[]): AvionicsDataset {
  if (datasets.length === 0) {
    throw new Error('No datasets provided to merge.');
  }
  if (datasets.length === 1) {
    return datasets[0];
  }

  const nodeMap = new Map<string, AvionicsNode>();
  const mergedLinks: AvionicsLink[] = [];
  const usedLinkIds = new Set<string>();
  let fsn = datasets[0].aircraft_fsn || 321;

  for (const ds of datasets) {
    if (ds.aircraft_fsn && ds.aircraft_fsn !== 321) {
      fsn = ds.aircraft_fsn;
    }

    for (const node of ds.nodes) {
      const existing = nodeMap.get(node.id);
      if (!existing) {
        nodeMap.set(node.id, node);
      } else if (isStubNode(existing) && !isStubNode(node)) {
        // Upgrade stub node generated from links-only file with full node metadata
        nodeMap.set(node.id, node);
      } else if (!isStubNode(node)) {
        // Merge optional fields if missing on existing node
        nodeMap.set(node.id, {
          ...existing,
          name: existing.name === existing.fin && node.name !== node.fin ? node.name : existing.name,
          description: existing.description || node.description,
          power: existing.power || node.power,
          emerConfig: existing.emerConfig || node.emerConfig,
          category: existing.category || node.category,
        });
      }
    }

    for (const link of ds.links) {
      let uniqueId = link.id;
      if (usedLinkIds.has(uniqueId)) {
        uniqueId = `LNK_${String(mergedLinks.length + 1).padStart(6, '0')}`;
      }
      usedLinkIds.add(uniqueId);
      mergedLinks.push(uniqueId === link.id ? link : { ...link, id: uniqueId });
    }
  }

  const chapterMap = new Map<string, ChapterSummary>();
  for (const ds of datasets) {
    if (!ds.chapters) continue;
    for (const ch of ds.chapters) {
      const existing = chapterMap.get(ch.ata);
      if (!existing) {
        chapterMap.set(ch.ata, { ...ch });
      } else {
        chapterMap.set(ch.ata, {
          ata: ch.ata,
          title: existing.title || ch.title,
          node_count:
            existing.node_count !== undefined || ch.node_count !== undefined
              ? (existing.node_count || 0) + (ch.node_count || 0)
              : undefined,
          edge_count:
            existing.edge_count !== undefined || ch.edge_count !== undefined
              ? (existing.edge_count || 0) + (ch.edge_count || 0)
              : undefined,
        });
      }
    }
  }

  const finalNodes = Array.from(nodeMap.values());
  return {
    aircraft_fsn: fsn,
    total_nodes: finalNodes.length,
    total_links: mergedLinks.length,
    nodes: finalNodes,
    links: mergedLinks,
    chapters: chapterMap.size > 0 ? Array.from(chapterMap.values()) : undefined,
  };
}

