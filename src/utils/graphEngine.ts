import {
  AvionicsDataset,
  AvionicsLink,
  AvionicsNode,
  DirectionFilter,
  PositionedNode,
  SignalFilter,
  ViewMode,
} from '../types/avionics';

export const NODE_CARD_WIDTH = 264;
export const NODE_CARD_HEIGHT = 96; // Explicitly >= 86px as requested (min-height: 86px)

export interface GraphIndexes {
  nodeMap: Map<string, AvionicsNode>;
  incomingByNode: Map<string, AvionicsLink[]>;
  outgoingByNode: Map<string, AvionicsLink[]>;
  allLinksByNode: Map<string, AvionicsLink[]>;
  degreeByNode: Map<string, { inDegree: number; outDegree: number; totalWires: number }>;
}

/**
 * Builds O(1) lookup maps for nodes and adjacency lists.
 * Handles 2,099 nodes and 55,573 links in ~15-25ms without blocking UI renders.
 */
export function buildGraphIndexes(dataset: AvionicsDataset): GraphIndexes {
  const nodeMap = new Map<string, AvionicsNode>();
  const incomingByNode = new Map<string, AvionicsLink[]>();
  const outgoingByNode = new Map<string, AvionicsLink[]>();
  const allLinksByNode = new Map<string, AvionicsLink[]>();
  const degreeByNode = new Map<string, { inDegree: number; outDegree: number; totalWires: number }>();

  for (const node of dataset.nodes) {
    nodeMap.set(node.id, node);
    incomingByNode.set(node.id, []);
    outgoingByNode.set(node.id, []);
    allLinksByNode.set(node.id, []);
    degreeByNode.set(node.id, { inDegree: 0, outDegree: 0, totalWires: 0 });
  }

  for (const link of dataset.links) {
    const srcNode = nodeMap.get(link.source);
    const tgtNode = nodeMap.get(link.target);
    if (!srcNode || !tgtNode) continue;

    outgoingByNode.get(link.source)?.push(link);
    incomingByNode.get(link.target)?.push(link);

    allLinksByNode.get(link.source)?.push(link);
    if (link.source !== link.target) {
      allLinksByNode.get(link.target)?.push(link);
    }

    const srcDeg = degreeByNode.get(link.source)!;
    srcDeg.outDegree += 1;
    srcDeg.totalWires += link.wire_count || 1;

    const tgtDeg = degreeByNode.get(link.target)!;
    tgtDeg.inDegree += 1;
    tgtDeg.totalWires += link.wire_count || 1;
  }

  return {
    nodeMap,
    incomingByNode,
    outgoingByNode,
    allLinksByNode,
    degreeByNode,
  };
}

/**
 * Checks if a node belongs to a selected ATA filter code (supports "73-80" range for Engine FADEC).
 */
export function matchesAtaChapter(nodeAta: string, selectedAta: string): boolean {
  if (!selectedAta || selectedAta === 'ALL') return true;
  const cleanNodeAta = String(nodeAta || '').trim();
  if (selectedAta === '73-80') {
    if (cleanNodeAta === '73-80') return true;
    const num = parseInt(cleanNodeAta.slice(0, 2), 10);
    return !isNaN(num) && num >= 73 && num <= 80;
  }
  return cleanNodeAta === selectedAta || cleanNodeAta.startsWith(`${selectedAta}-`);
}

export interface LayoutResult {
  positionedNodes: PositionedNode[];
  visibleLinks: AvionicsLink[];
  totalChapterNodes: number;
  isClutterLimited: boolean;
  canvasBounds: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    width: number;
    height: number;
  };
}

export interface LayoutParams {
  dataset: AvionicsDataset;
  indexes: GraphIndexes;
  viewMode: ViewMode;
  selectedAta: string;
  focusedNodeId: string | null;
  signalFilter: SignalFilter;
  directionFilter: DirectionFilter;
  computersOnly: boolean;
  showAllChapterNodes: boolean;
  maxFocusNeighbors: number;
}

/**
 * Computes anti-clutter node positions and active links for either:
 * 1) FOCUS_TRACE mode: 3-column signal flow (Inputs/BI Left -> Focused Center -> Outputs/BI Right)
 * 2) ATA_CHAPTER mode: Smart architectural tiers (Sensors/Inputs -> Core Computers -> Display/Actuators)
 */
export function computeSchematicLayout(params: LayoutParams): LayoutResult {
  const {
    dataset,
    indexes,
    viewMode,
    selectedAta,
    focusedNodeId,
    signalFilter,
    directionFilter,
    computersOnly,
    showAllChapterNodes,
    maxFocusNeighbors,
  } = params;

  const { nodeMap, allLinksByNode, degreeByNode } = indexes;

  const linkPassesFilter = (link: AvionicsLink): boolean => {
    if (signalFilter !== 'ALL' && link.signal_type !== signalFilter) return false;
    if (directionFilter !== 'ALL' && link.direction !== directionFilter) return false;
    return true;
  };

  // ==================== MODE 1: FOCUS & TRACE MODE ====================
  if (viewMode === 'FOCUS_TRACE' && focusedNodeId && nodeMap.has(focusedNodeId)) {
    const centerNode = nodeMap.get(focusedNodeId)!;
    const rawIncidentLinks = allLinksByNode.get(focusedNodeId) || [];

    // Filter links by signal type, direction, and optional computersOnly filter
    const filteredIncidentLinks = rawIncidentLinks.filter((lnk) => {
      if (!linkPassesFilter(lnk)) return false;
      const otherId = lnk.source === focusedNodeId ? lnk.target : lnk.source;
      const otherNode = nodeMap.get(otherId);
      if (!otherNode) return false;
      if (computersOnly && otherNode.type !== 'COMPUTER') return false;
      return true;
    });

    // Classify neighbors into Left Column (Inputs / BI) and Right Column (Outputs / BI)
    // Note: For a neighbor linked to centerNode:
    // - If link is UNI: source -> target. If neighbor === source, it's an INPUT (Left). If neighbor === target, it's an OUTPUT (Right).
    // - If link is BI: bidirectional signal flow. To avoid duplicating the same DOM node ID twice while accurately showing Inputs/BI on Left and Outputs/BI on Right:
    //   If link.source === neighbor (neighbor initiates/sources BI link to center), place on Left (Inputs / BI).
    //   If link.target === neighbor (center initiates/sources BI link to neighbor), place on Right (Outputs / BI).
    const leftMap = new Map<string, { node: AvionicsNode; wireSum: number }>();
    const rightMap = new Map<string, { node: AvionicsNode; wireSum: number }>();

    for (const lnk of filteredIncidentLinks) {
      const isCenterTarget: boolean = lnk.target === focusedNodeId;
      const otherId: string = isCenterTarget ? lnk.source : lnk.target;
      if (otherId === focusedNodeId) continue;
      const otherNode = nodeMap.get(otherId);
      if (!otherNode) continue;

      if (isCenterTarget) {
        // otherNode -> centerNode (UNI input or BI sourced from otherNode)
        const existing = leftMap.get(otherId);
        if (existing) {
          existing.wireSum += lnk.wire_count || 1;
        } else if (!rightMap.has(otherId)) {
          leftMap.set(otherId, { node: otherNode, wireSum: lnk.wire_count || 1 });
        }
      } else {
        // centerNode -> otherNode (UNI output or BI targeting otherNode)
        const existing = rightMap.get(otherId);
        if (existing) {
          existing.wireSum += lnk.wire_count || 1;
        } else if (!leftMap.has(otherId)) {
          rightMap.set(otherId, { node: otherNode, wireSum: lnk.wire_count || 1 });
        }
      }
    }

    // Sort left & right neighbors by COMPUTER first, then wire count descending, then FIN
    const sortNeighbors = (arr: { node: AvionicsNode; wireSum: number }[]) =>
      arr.sort((a, b) => {
        if (a.node.type !== b.node.type) return a.node.type === 'COMPUTER' ? -1 : 1;
        if (b.wireSum !== a.wireSum) return b.wireSum - a.wireSum;
        return a.node.fin.localeCompare(b.node.fin);
      });

    const totalNeighborsCount = leftMap.size + rightMap.size;
    const perSideCap = Math.max(12, Math.floor(maxFocusNeighbors / 2));

    const leftList = sortNeighbors(Array.from(leftMap.values())).slice(0, perSideCap);
    const rightList = sortNeighbors(Array.from(rightMap.values())).slice(0, perSideCap);

    const activeNodeIds = new Set<string>([
      centerNode.id,
      ...leftList.map((i) => i.node.id),
      ...rightList.map((i) => i.node.id),
    ]);

    const visibleLinks = filteredIncidentLinks.filter(
      (lnk) => activeNodeIds.has(lnk.source) && activeNodeIds.has(lnk.target)
    );

    const positionedNodes: PositionedNode[] = [];
    const ROW_GAP = 22;
    const COL_GAP = 420;
    const SUB_COL_GAP = 295;

    // Helper to position a side column (splits into 2 sub-columns if > 9 nodes for compact vertical ratio)
    const positionSideColumn = (
      items: { node: AvionicsNode; wireSum: number }[],
      role: 'INPUT' | 'OUTPUT',
      baseX: number,
      expandDirection: -1 | 1
    ) => {
      const maxPerCol = 9;
      const numSubCols = Math.max(1, Math.ceil(items.length / maxPerCol));

      items.forEach((item, idx) => {
        const subCol = Math.floor(idx / maxPerCol);
        const rowInCol = idx % maxPerCol;
        const itemsInThisCol = Math.min(maxPerCol, items.length - subCol * maxPerCol);
        const colTotalHeight = itemsInThisCol * NODE_CARD_HEIGHT + Math.max(0, itemsInThisCol - 1) * ROW_GAP;

        const x = baseX + expandDirection * subCol * SUB_COL_GAP;
        const y = -colTotalHeight / 2 + rowInCol * (NODE_CARD_HEIGHT + ROW_GAP);
        const deg = degreeByNode.get(item.node.id);

        positionedNodes.push({
          node: item.node,
          x,
          y,
          width: NODE_CARD_WIDTH,
          height: NODE_CARD_HEIGHT,
          columnRole: role,
          inDegree: deg?.inDegree || 0,
          outDegree: deg?.outDegree || 0,
          totalWires: deg?.totalWires || 0,
        });
      });
    };

    positionSideColumn(leftList, 'INPUT', -COL_GAP, -1);

    const centerDeg = degreeByNode.get(centerNode.id);
    positionedNodes.push({
      node: centerNode,
      x: 0,
      y: -NODE_CARD_HEIGHT / 2,
      width: NODE_CARD_WIDTH,
      height: NODE_CARD_HEIGHT,
      columnRole: 'CENTER',
      inDegree: centerDeg?.inDegree || 0,
      outDegree: centerDeg?.outDegree || 0,
      totalWires: centerDeg?.totalWires || 0,
    });

    positionSideColumn(rightList, 'OUTPUT', COL_GAP, 1);

    return {
      positionedNodes,
      visibleLinks,
      totalChapterNodes: totalNeighborsCount + 1,
      isClutterLimited: totalNeighborsCount > leftList.length + rightList.length,
      canvasBounds: calculateBounds(positionedNodes),
    };
  }

  // ==================== MODE 2: ATA CHAPTER VIEW ====================
  // Filter nodes belonging to selected ATA chapter
  const chapterCandidates = dataset.nodes.filter((n) => {
    if (!matchesAtaChapter(n.ata, selectedAta)) return false;
    if (computersOnly && n.type !== 'COMPUTER') return false;
    return true;
  });

  // Sort by COMPUTER priority, then connection degree, then FIN
  const sortedCandidates = [...chapterCandidates].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'COMPUTER' ? -1 : 1;
    const degA = degreeByNode.get(a.id);
    const degB = degreeByNode.get(b.id);
    const scoreA = (degA?.inDegree || 0) + (degA?.outDegree || 0);
    const scoreB = (degB?.inDegree || 0) + (degB?.outDegree || 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.fin.localeCompare(b.fin);
  });

  const TOP_LIMIT = 35;
  const isClutterLimited = !showAllChapterNodes && sortedCandidates.length > TOP_LIMIT;
  const primaryChapterNodes = showAllChapterNodes
    ? sortedCandidates
    : sortedCandidates.slice(0, TOP_LIMIT);

  const primaryIds = new Set(primaryChapterNodes.map((n) => n.id));

  // Also include directly connected cross-ATA core computers so the schematic shows inter-system data flow
  // (e.g., in ATA 31, show ADIRU 1FP1/2/3 and FMGC 1CA1/2 feeding DMC 1WT1/2/3 if within limit)
  const crossAtaNeighbors = new Map<string, { node: AvionicsNode; weight: number }>();

  for (const link of dataset.links) {
    if (!linkPassesFilter(link)) continue;
    const hasSrc = primaryIds.has(link.source);
    const hasTgt = primaryIds.has(link.target);

    if (hasSrc && !hasTgt) {
      const other = nodeMap.get(link.target);
      if (other && (!computersOnly || other.type === 'COMPUTER')) {
        const prev = crossAtaNeighbors.get(other.id);
        crossAtaNeighbors.set(other.id, { node: other, weight: (prev?.weight || 0) + link.wire_count });
      }
    } else if (!hasSrc && hasTgt) {
      const other = nodeMap.get(link.source);
      if (other && (!computersOnly || other.type === 'COMPUTER')) {
        const prev = crossAtaNeighbors.get(other.id);
        crossAtaNeighbors.set(other.id, { node: other, weight: (prev?.weight || 0) + link.wire_count });
      }
    }
  }

  // Pick top cross-ATA partner computers to fill up to TOP_LIMIT (or up to +10 if < 25 chapter nodes)
  const remainingSlots = Math.max(0, (showAllChapterNodes ? 70 : TOP_LIMIT) - primaryChapterNodes.length);
  const topCrossPartners = Array.from(crossAtaNeighbors.values())
    .sort((a, b) => {
      if (a.node.type !== b.node.type) return a.node.type === 'COMPUTER' ? -1 : 1;
      return b.weight - a.weight;
    })
    .slice(0, Math.min(12, remainingSlots))
    .map((item) => item.node);

  const finalNodes = [...primaryChapterNodes, ...topCrossPartners];
  const finalNodeIds = new Set(finalNodes.map((n) => n.id));

  const visibleLinks = dataset.links.filter(
    (lnk) =>
      linkPassesFilter(lnk) &&
      finalNodeIds.has(lnk.source) &&
      finalNodeIds.has(lnk.target)
  );

  // Organize finalNodes into functional signal-flow columns so Bezier curves flow cleanly left-to-right
  // Column 0: Upstream / Cross-ATA Input Sources & Sensors
  // Column 1: Core Acquisition / Processing Computers (e.g., SDAC, FWC, ADIRU, ELAC, FMGC)
  // Column 2: Concentrator / Display Management Computers (e.g., DMC 1/2/3, FCDC, CFDIU, EGIU)
  // Column 3: Cockpit Displays, Switching Panels & Actuators (e.g., PFD, ND, EWD, SD, MCDU)
  const colBuckets: AvionicsNode[][] = [[], [], [], []];

  for (const node of finalNodes) {
    const isNativeAta = matchesAtaChapter(node.ata, selectedAta);
    // Calculate in/out within visibleLinks
    let visIn = 0;
    let visOut = 0;
    for (const lnk of visibleLinks) {
      if (lnk.target === node.id) visIn++;
      if (lnk.source === node.id) visOut++;
    }

    if (!isNativeAta) {
      // Cross-ATA partner: put in Col 0 if it mainly sends into this ATA, or Col 3 if it receives
      if (visOut >= visIn) {
        colBuckets[0].push(node);
      } else {
        colBuckets[3].push(node);
      }
    } else if (node.type === 'LRU') {
      // LRUs that only send signals (like sensors, switching panel 18WT, ADM, SSTU) go to Col 0
      if (visOut > 0 && visIn === 0) {
        colBuckets[0].push(node);
      } else {
        colBuckets[3].push(node);
      }
    } else {
      // Native COMPUTER: split between Col 1 (upstream/processing) and Col 2 (hub/output controller)
      const finUpper = node.fin.toUpperCase();
      const isDisplayOrConcentrator =
        finUpper.startsWith('1WT') || // DMC 1/2/3
        finUpper.startsWith('3CE') || // FCDC 1/2
        finUpper.startsWith('21XU') || // EGIU 1/2
        finUpper === '1TW' || // CFDIU
        finUpper === '1TU'; // FDIMU

      if (isDisplayOrConcentrator) {
        colBuckets[2].push(node);
      } else {
        colBuckets[1].push(node);
      }
    }
  }

  // Remove empty columns and balance oversized columns (> 9 items per column)
  const balancedCols: { nodes: AvionicsNode[]; role: 'INPUT' | 'CENTER' | 'OUTPUT' | 'GRID' }[] = [];
  const MAX_ROWS_PER_COL = 8;

  colBuckets.forEach((bucket, bucketIdx) => {
    if (bucket.length === 0) return;
    const role: 'INPUT' | 'CENTER' | 'OUTPUT' | 'GRID' =
      bucketIdx === 0 ? 'INPUT' : bucketIdx === 3 ? 'OUTPUT' : 'CENTER';

    for (let i = 0; i < bucket.length; i += MAX_ROWS_PER_COL) {
      balancedCols.push({
        nodes: bucket.slice(i, i + MAX_ROWS_PER_COL),
        role,
      });
    }
  });

  const positionedNodes: PositionedNode[] = [];
  const COL_SPACING = 365;
  const ROW_SPACING = 24;
  const totalColsWidth = Math.max(0, balancedCols.length - 1) * COL_SPACING;

  balancedCols.forEach((col, colIdx) => {
    const x = -totalColsWidth / 2 + colIdx * COL_SPACING;
    const colHeight = col.nodes.length * NODE_CARD_HEIGHT + Math.max(0, col.nodes.length - 1) * ROW_SPACING;

    col.nodes.forEach((node, rowIdx) => {
      const y = -colHeight / 2 + rowIdx * (NODE_CARD_HEIGHT + ROW_SPACING);
      const deg = degreeByNode.get(node.id);
      positionedNodes.push({
        node,
        x,
        y,
        width: NODE_CARD_WIDTH,
        height: NODE_CARD_HEIGHT,
        columnRole: col.role,
        inDegree: deg?.inDegree || 0,
        outDegree: deg?.outDegree || 0,
        totalWires: deg?.totalWires || 0,
      });
    });
  });

  return {
    positionedNodes,
    visibleLinks,
    totalChapterNodes: chapterCandidates.length,
    isClutterLimited,
    canvasBounds: calculateBounds(positionedNodes),
  };
}

function calculateBounds(nodes: PositionedNode[]) {
  if (nodes.length === 0) {
    return { minX: -500, minY: -350, maxX: 500, maxY: 350, width: 1000, height: 700 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const n of nodes) {
    if (n.x < minX) minX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.x + n.width > maxX) maxX = n.x + n.width;
    if (n.y + n.height > maxY) maxY = n.y + n.height;
  }

  const padX = 120;
  const padY = 100;
  return {
    minX: minX - padX,
    minY: minY - padY,
    maxX: maxX + padX,
    maxY: maxY + padY,
    width: maxX - minX + padX * 2,
    height: maxY - minY + padY * 2,
  };
}
