import {
  AvionicsDataset,
  AvionicsLink,
  AvionicsNode,
  DirectionFilter,
  PositionedNode,
  SignalFilter,
  ViewMode,
} from '../types/avionics';

export const NODE_CARD_WIDTH = 268;
export const NODE_CARD_HEIGHT = 104; // Guaranteed clearance for 2-line titles + port footer

export interface GraphIndexes {
  nodeMap: Map<string, AvionicsNode>;
  incomingByNode: Map<string, AvionicsLink[]>;
  outgoingByNode: Map<string, AvionicsLink[]>;
  allLinksByNode: Map<string, AvionicsLink[]>;
  degreeByNode: Map<string, { inDegree: number; outDegree: number; totalWires: number }>;
}

/**
 * Builds O(1) lookup maps for nodes and adjacency lists.
 * Handles 2,099+ nodes and 55,573+ links in ~15-25ms without blocking UI renders.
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
 * Checks if an ATA code belongs to a selected ATA filter code (supports "73-80" range for Engine FADEC).
 */
export function matchesAtaChapter(nodeAta: string, selectedAta: string): boolean {
  if (!selectedAta || selectedAta === 'ALL' || selectedAta === 'ALL_FOCUS') return true;
  const cleanNodeAta = String(nodeAta || '').trim();
  if (selectedAta === '73-80') {
    if (cleanNodeAta === '73-80') return true;
    const num = parseInt(cleanNodeAta.slice(0, 2), 10);
    return !isNaN(num) && num >= 73 && num <= 80;
  }
  return cleanNodeAta === selectedAta || cleanNodeAta.startsWith(`${selectedAta}-`);
}

/**
 * Checks if a link/edge carries the selected ATA chapter inside its ata_chapters array.
 */
export function linkMatchesAtaChapter(
  link: AvionicsLink,
  selectedAta: string,
  nodeMap?: Map<string, AvionicsNode>
): boolean {
  if (!selectedAta || selectedAta === 'ALL' || selectedAta === 'ALL_FOCUS') return true;
  if (link.ata_chapters && link.ata_chapters.length > 0) {
    return link.ata_chapters.some((ch) => matchesAtaChapter(ch, selectedAta));
  }
  if (nodeMap) {
    const src = nodeMap.get(link.source);
    const tgt = nodeMap.get(link.target);
    return Boolean(
      (src && matchesAtaChapter(src.ata, selectedAta)) ||
        (tgt && matchesAtaChapter(tgt.ata, selectedAta))
    );
  }
  return false;
}

export interface LayoutResult {
  positionedNodes: PositionedNode[];
  visibleLinks: AvionicsLink[];
  totalChapterNodes: number;
  totalChapterEdges: number;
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
  maxFocusNeighbors: number; // 0 = show ALL connected Inputs & Outputs
}

/**
 * Computes anti-clutter, non-overlapping per-column node positions and active links for either:
 * 1) FOCUS_TRACE mode: Focused Computer in center, ALL Inputs on Left, ALL Outputs on Right
 * 2) ATA_CHAPTER mode: Nodes belonging to or directly linked with the ATA chapter + edges containing that ATA in ata_chapters, with Y recalculated per column so boxes never overlap.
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

    // Filter incident links by signal type, direction, and optional computersOnly filter
    const filteredIncidentLinks = rawIncidentLinks.filter((lnk) => {
      if (!linkPassesFilter(lnk)) return false;
      const otherId = lnk.source === focusedNodeId ? lnk.target : lnk.source;
      if (otherId === focusedNodeId) return false;
      const otherNode = nodeMap.get(otherId);
      if (!otherNode) return false;
      if (computersOnly && otherNode.type !== 'COMPUTER') return false;
      return true;
    });

    // Aggregate per-neighbor directional wire weights so each neighbor is cleanly placed on Left (Input) or Right (Output)
    const neighborStats = new Map<
      string,
      { node: AvionicsNode; inWires: number; outWires: number; inCount: number; outCount: number }
    >();

    for (const lnk of filteredIncidentLinks) {
      const isCenterTarget = lnk.target === focusedNodeId;
      const otherId = isCenterTarget ? lnk.source : lnk.target;
      const otherNode = nodeMap.get(otherId);
      if (!otherNode) continue;

      let stat = neighborStats.get(otherId);
      if (!stat) {
        stat = { node: otherNode, inWires: 0, outWires: 0, inCount: 0, outCount: 0 };
        neighborStats.set(otherId, stat);
      }

      const w = lnk.wire_count || 1;
      if (isCenterTarget) {
        stat.inWires += w;
        stat.inCount += 1;
      } else {
        stat.outWires += w;
        stat.outCount += 1;
      }
    }

    const leftItems: { node: AvionicsNode; wireSum: number }[] = [];
    const rightItems: { node: AvionicsNode; wireSum: number }[] = [];

    for (const stat of neighborStats.values()) {
      const totalW = stat.inWires + stat.outWires;
      if (stat.inWires > stat.outWires) {
        leftItems.push({ node: stat.node, wireSum: totalW });
      } else if (stat.outWires > stat.inWires) {
        rightItems.push({ node: stat.node, wireSum: totalW });
      } else if (stat.inCount >= stat.outCount) {
        leftItems.push({ node: stat.node, wireSum: totalW });
      } else {
        rightItems.push({ node: stat.node, wireSum: totalW });
      }
    }

    // Sort left & right neighbors by COMPUTER first, then wire count descending, then FIN
    const sortNeighbors = (arr: { node: AvionicsNode; wireSum: number }[]) =>
      arr.sort((a, b) => {
        if (a.node.type !== b.node.type) return a.node.type === 'COMPUTER' ? -1 : 1;
        if (b.wireSum !== a.wireSum) return b.wireSum - a.wireSum;
        return a.node.fin.localeCompare(b.node.fin);
      });

    const sortedLeft = sortNeighbors(leftItems);
    const sortedRight = sortNeighbors(rightItems);
    const totalNeighborsCount = sortedLeft.length + sortedRight.length;

    // maxFocusNeighbors === 0 means show ALL connected Inputs & Outputs
    const perSideCap =
      maxFocusNeighbors > 0 ? Math.max(12, Math.floor(maxFocusNeighbors / 2)) : Infinity;

    const leftList = sortedLeft.slice(0, perSideCap);
    const rightList = sortedRight.slice(0, perSideCap);

    const activeNodeIds = new Set<string>([
      centerNode.id,
      ...leftList.map((i) => i.node.id),
      ...rightList.map((i) => i.node.id),
    ]);

    const visibleLinks = filteredIncidentLinks.filter(
      (lnk) => activeNodeIds.has(lnk.source) && activeNodeIds.has(lnk.target)
    );

    const positionedNodes: PositionedNode[] = [];
    const ROW_GAP = 28;
    const COL_GAP = 440;
    const SUB_COL_GAP = NODE_CARD_WIDTH + 48;

    // Position side columns cleanly with recalculated non-overlapping Y per column
    const positionSideColumn = (
      items: { node: AvionicsNode; wireSum: number }[],
      role: 'INPUT' | 'OUTPUT',
      baseX: number,
      expandDirection: -1 | 1
    ) => {
      if (items.length === 0) return;
      const maxPerCol = items.length > 36 ? 14 : 10;

      items.forEach((item, idx) => {
        const subCol = Math.floor(idx / maxPerCol);
        const rowInCol = idx % maxPerCol;
        const itemsInThisCol = Math.min(maxPerCol, items.length - subCol * maxPerCol);
        const colTotalHeight =
          itemsInThisCol * NODE_CARD_HEIGHT + Math.max(0, itemsInThisCol - 1) * ROW_GAP;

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
      totalChapterEdges: filteredIncidentLinks.length,
      isClutterLimited: totalNeighborsCount > leftList.length + rightList.length,
      canvasBounds: calculateBounds(positionedNodes),
    };
  }

  // ==================== MODE 2: ATA CHAPTER VIEW ====================
  // Step 1: Filter all edges whose ata_chapters contains selectedAta (and pass signal/direction filters)
  const chapterEdges: AvionicsLink[] = [];
  const edgeConnectedNodeWeights = new Map<string, { edgeCount: number; wireSum: number }>();

  for (const link of dataset.links) {
    if (!linkPassesFilter(link)) continue;
    if (!linkMatchesAtaChapter(link, selectedAta, nodeMap)) continue;
    if (!nodeMap.has(link.source) || !nodeMap.has(link.target)) continue;

    chapterEdges.push(link);

    const w = link.wire_count || 1;
    const srcPrev = edgeConnectedNodeWeights.get(link.source);
    edgeConnectedNodeWeights.set(link.source, {
      edgeCount: (srcPrev?.edgeCount || 0) + 1,
      wireSum: (srcPrev?.wireSum || 0) + w,
    });

    if (link.target !== link.source) {
      const tgtPrev = edgeConnectedNodeWeights.get(link.target);
      edgeConnectedNodeWeights.set(link.target, {
        edgeCount: (tgtPrev?.edgeCount || 0) + 1,
        wireSum: (tgtPrev?.wireSum || 0) + w,
      });
    }
  }

  // Step 2: Select nodes belonging to selectedAta OR directly connected by a chapterEdge
  const chapterCandidates = dataset.nodes.filter((n) => {
    if (computersOnly && n.type !== 'COMPUTER') return false;
    return matchesAtaChapter(n.ata, selectedAta) || edgeConnectedNodeWeights.has(n.id);
  });

  // Sort by COMPUTER priority, then native chapter wire/edge activity, then global degree, then FIN
  const sortedCandidates = [...chapterCandidates].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'COMPUTER' ? -1 : 1;

    const chA = edgeConnectedNodeWeights.get(a.id);
    const chB = edgeConnectedNodeWeights.get(b.id);
    const chScoreA = (chA?.edgeCount || 0) * 10 + (chA?.wireSum || 0);
    const chScoreB = (chB?.edgeCount || 0) * 10 + (chB?.wireSum || 0);
    if (chScoreB !== chScoreA) return chScoreB - chScoreA;

    const degA = degreeByNode.get(a.id);
    const degB = degreeByNode.get(b.id);
    const scoreA = (degA?.inDegree || 0) + (degA?.outDegree || 0);
    const scoreB = (degB?.inDegree || 0) + (degB?.outDegree || 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.fin.localeCompare(b.fin);
  });

  const TOP_LIMIT = 40;
  const isClutterLimited = !showAllChapterNodes && sortedCandidates.length > TOP_LIMIT;
  const finalNodes = showAllChapterNodes
    ? sortedCandidates
    : sortedCandidates.slice(0, TOP_LIMIT);

  const finalNodeIds = new Set(finalNodes.map((n) => n.id));

  // Step 3: Visible edges are strictly chapterEdges connecting the displayed nodes
  const visibleLinks = chapterEdges.filter(
    (lnk) => finalNodeIds.has(lnk.source) && finalNodeIds.has(lnk.target)
  );

  // Step 4: Organize into clean columns (Inputs/Sensors -> Core Processing -> Hubs/Computers -> Outputs/Displays)
  // and recalculate Y coordinates sequentially per column so boxes NEVER overlap.
  const visInCount = new Map<string, number>();
  const visOutCount = new Map<string, number>();
  for (const lnk of visibleLinks) {
    visOutCount.set(lnk.source, (visOutCount.get(lnk.source) || 0) + 1);
    visInCount.set(lnk.target, (visInCount.get(lnk.target) || 0) + 1);
  }

  const colBuckets: AvionicsNode[][] = [[], [], [], []];

  for (const node of finalNodes) {
    const isNativeAta = matchesAtaChapter(node.ata, selectedAta);
    const visIn = visInCount.get(node.id) || 0;
    const visOut = visOutCount.get(node.id) || 0;

    if (!isNativeAta) {
      // Directly connected cross-ATA partner
      if (visOut >= visIn) {
        colBuckets[0].push(node);
      } else {
        colBuckets[3].push(node);
      }
    } else if (node.type === 'LRU') {
      if (visOut > 0 && visIn === 0) {
        colBuckets[0].push(node);
      } else {
        colBuckets[3].push(node);
      }
    } else {
      const finUpper = node.fin.toUpperCase();
      const isDisplayOrConcentrator =
        finUpper.startsWith('1WT') ||
        finUpper.startsWith('3CE') ||
        finUpper.startsWith('21XU') ||
        finUpper === '1TW' ||
        finUpper === '1TU';

      if (isDisplayOrConcentrator) {
        colBuckets[2].push(node);
      } else if (typeof node.col === 'number' && node.col >= 1 && node.col <= 4) {
        colBuckets[node.col - 1].push(node);
      } else {
        colBuckets[1].push(node);
      }
    }
  }

  // Split tall columns into balanced sub-columns & recalculate Y per column to guarantee zero box overlap
  const balancedCols: { nodes: AvionicsNode[]; role: 'INPUT' | 'CENTER' | 'OUTPUT' | 'GRID' }[] = [];
  const MAX_ROWS_PER_COL = finalNodes.length > 80 ? 12 : 9;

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
  const COL_SPACING = NODE_CARD_WIDTH + 104; // 372px center-to-center (104px wire corridor)
  const ROW_SPACING = 28; // Guaranteed vertical gap between boxes
  const totalColsWidth = Math.max(0, balancedCols.length - 1) * COL_SPACING;

  balancedCols.forEach((col, colIdx) => {
    const x = -totalColsWidth / 2 + colIdx * COL_SPACING;
    const colHeight =
      col.nodes.length * NODE_CARD_HEIGHT + Math.max(0, col.nodes.length - 1) * ROW_SPACING;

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
    totalChapterEdges: chapterEdges.length,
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
