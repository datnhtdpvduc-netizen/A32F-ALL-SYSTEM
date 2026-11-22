import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Crosshair,
  Cpu,
  HardDrive,
  ArrowRight,
  ArrowLeftRight,
} from 'lucide-react';
import {
  AvionicsLink,
  AvionicsNode,
  PositionedNode,
  SIGNAL_TYPE_META,
  SwitchingPanel8VUState,
  ViewMode,
} from '../types/avionics';
import { evaluateLink8VUState } from '../data/defaultA320Dataset';

interface SchematicCanvasProps {
  positionedNodes: PositionedNode[];
  visibleLinks: AvionicsLink[];
  canvasBounds: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    width: number;
    height: number;
  };
  viewMode: ViewMode;
  selectedAta: string;
  focusedNodeId: string | null;
  selectedNodeId: string | null;
  selectedLinkId: string | null;
  switching8VU: SwitchingPanel8VUState;
  onSelectNode: (node: AvionicsNode) => void;
  onFocusTraceNode: (nodeId: string) => void;
  onSelectLink: (link: AvionicsLink) => void;
  fitTriggerCounter: number;
}

export const SchematicCanvas: React.FC<SchematicCanvasProps> = ({
  positionedNodes,
  visibleLinks,
  canvasBounds,
  viewMode,
  selectedAta,
  focusedNodeId,
  selectedNodeId,
  selectedLinkId,
  switching8VU,
  onSelectNode,
  onFocusTraceNode,
  onSelectLink,
  fitTriggerCounter,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const [transform, setTransform] = useState<{ x: number; y: number; scale: number }>({
    x: 600,
    y: 380,
    scale: 0.85,
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; startX: number; startY: number }>({
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
  });

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);

  // Build O(1) lookup for positioned nodes
  const posMap = useMemo(() => {
    const map = new Map<string, PositionedNode>();
    for (const pn of positionedNodes) {
      map.set(pn.node.id, pn);
    }
    return map;
  }, [positionedNodes]);

  // Fit-to-screen calculation
  const fitToScreen = useCallback(() => {
    const el = containerRef.current;
    if (!el || positionedNodes.length === 0) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const availW = rect.width - 80;
    const availH = rect.height - 100;

    const scaleX = availW / Math.max(400, canvasBounds.width);
    const scaleY = availH / Math.max(300, canvasBounds.height);
    const nextScale = Math.min(1.15, Math.max(0.28, Math.min(scaleX, scaleY)));

    const centerX = (canvasBounds.minX + canvasBounds.maxX) / 2;
    const centerY = (canvasBounds.minY + canvasBounds.maxY) / 2;

    setTransform({
      x: rect.width / 2 - centerX * nextScale,
      y: rect.height / 2 - centerY * nextScale,
      scale: nextScale,
    });
  }, [canvasBounds, positionedNodes.length]);

  useEffect(() => {
    const timer = requestAnimationFrame(() => {
      fitToScreen();
    });
    return () => cancelAnimationFrame(timer);
  }, [fitToScreen, viewMode, selectedAta, focusedNodeId, fitTriggerCounter]);

  // Mouse wheel zoom centered around cursor
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.min(2.2, Math.max(0.22, transform.scale * zoomFactor));
    const scaleRatio = nextScale / transform.scale;

    setTransform((prev) => ({
      scale: nextScale,
      x: mouseX - (mouseX - prev.x) * scaleRatio,
      y: mouseY - (mouseY - prev.y) * scaleRatio,
    }));
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only pan when clicking canvas background or SVG background
    if ((e.target as HTMLElement).closest('[data-node-card="true"]')) return;
    if ((e.target as HTMLElement).closest('[data-hud-control="true"]')) return;
    if ((e.target as HTMLElement).closest('[data-link-hit="true"]')) return;

    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startX: transform.x,
      startY: transform.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setTransform((prev) => ({
      ...prev,
      x: dragStartRef.current.startX + dx,
      y: dragStartRef.current.startY + dy,
    }));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const zoomBy = (factor: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const nextScale = Math.min(2.2, Math.max(0.22, transform.scale * factor));
    const ratio = nextScale / transform.scale;
    setTransform((prev) => ({
      scale: nextScale,
      x: cx - (cx - prev.x) * ratio,
      y: cy - (cy - prev.y) * ratio,
    }));
  };

  // Precalculate port offsets so multiple wires sharing a node don't overlap on the exact same pixel
  const linkGeometryList = useMemo(() => {
    const rightPortCounts = new Map<string, number>();
    const leftPortCounts = new Map<string, number>();
    const rightPortIndex = new Map<string, number>();
    const leftPortIndex = new Map<string, number>();

    const validLinks = visibleLinks.filter(
      (lnk) => posMap.has(lnk.source) && posMap.has(lnk.target)
    );

    // Count how many wires attach to each side of each node
    for (const lnk of validLinks) {
      const srcPos = posMap.get(lnk.source)!;
      const tgtPos = posMap.get(lnk.target)!;
      const srcCenterX = srcPos.x + srcPos.width / 2;
      const tgtCenterX = tgtPos.x + tgtPos.width / 2;

      if (srcCenterX <= tgtCenterX) {
        rightPortCounts.set(lnk.source, (rightPortCounts.get(lnk.source) || 0) + 1);
        leftPortCounts.set(lnk.target, (leftPortCounts.get(lnk.target) || 0) + 1);
      } else {
        leftPortCounts.set(lnk.source, (leftPortCounts.get(lnk.source) || 0) + 1);
        rightPortCounts.set(lnk.target, (rightPortCounts.get(lnk.target) || 0) + 1);
      }
    }

    return validLinks.map((lnk) => {
      const srcPos = posMap.get(lnk.source)!;
      const tgtPos = posMap.get(lnk.target)!;
      const srcCenterX = srcPos.x + srcPos.width / 2;
      const tgtCenterX = tgtPos.x + tgtPos.width / 2;

      const leftToRight = srcCenterX <= tgtCenterX;

      let x1: number;
      let y1: number;
      let x2: number;
      let y2: number;

      const spreadPortY = (pos: PositionedNode, idx: number, total: number) => {
        if (total <= 1) return pos.y + pos.height / 2;
        const usableH = Math.min(pos.height - 24, total * 9);
        const startY = pos.y + pos.height / 2 - usableH / 2;
        return startY + (idx / (total - 1)) * usableH;
      };

      if (leftToRight) {
        const sIdx = rightPortIndex.get(lnk.source) || 0;
        rightPortIndex.set(lnk.source, sIdx + 1);
        const sTotal = rightPortCounts.get(lnk.source) || 1;

        const tIdx = leftPortIndex.get(lnk.target) || 0;
        leftPortIndex.set(lnk.target, tIdx + 1);
        const tTotal = leftPortCounts.get(lnk.target) || 1;

        x1 = srcPos.x + srcPos.width;
        y1 = spreadPortY(srcPos, sIdx, sTotal);
        x2 = tgtPos.x;
        y2 = spreadPortY(tgtPos, tIdx, tTotal);
      } else {
        const sIdx = leftPortIndex.get(lnk.source) || 0;
        leftPortIndex.set(lnk.source, sIdx + 1);
        const sTotal = leftPortCounts.get(lnk.source) || 1;

        const tIdx = rightPortIndex.get(lnk.target) || 0;
        rightPortIndex.set(lnk.target, tIdx + 1);
        const tTotal = rightPortCounts.get(lnk.target) || 1;

        x1 = srcPos.x;
        y1 = spreadPortY(srcPos, sIdx, sTotal);
        x2 = tgtPos.x + tgtPos.width;
        y2 = spreadPortY(tgtPos, tIdx, tTotal);
      }

      const dx = Math.abs(x2 - x1);
      const controlOffset = Math.max(70, Math.min(220, dx * 0.46));
      const cp1x = leftToRight ? x1 + controlOffset : x1 - controlOffset;
      const cp2x = leftToRight ? x2 - controlOffset : x2 + controlOffset;

      const pathD = `M ${x1} ${y1} C ${cp1x} ${y1}, ${cp2x} ${y2}, ${x2} ${y2}`;
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;

      const opState = evaluateLink8VUState(lnk, switching8VU);

      return {
        link: lnk,
        pathD,
        x1,
        y1,
        x2,
        y2,
        midX,
        midY,
        opState,
      };
    });
  }, [visibleLinks, posMap, switching8VU]);

  // Active highlight determination
  const activeNodeFocus = hoveredNodeId || selectedNodeId;
  const activeLinkFocus = hoveredLinkId || selectedLinkId;

  // Column Headers in Focus & Trace mode (centered across multi-subcolumn spans)
  const columnAnnotations = useMemo(() => {
    if (viewMode !== 'FOCUS_TRACE' || !focusedNodeId) return null;
    const centerPos = posMap.get(focusedNodeId);
    if (!centerPos) return null;

    let minY = centerPos.y;
    let minInputX = Infinity;
    let maxInputRight = -Infinity;
    let minOutputX = Infinity;
    let maxOutputRight = -Infinity;
    let inputCount = 0;
    let outputCount = 0;

    for (const pn of positionedNodes) {
      if (pn.y < minY) minY = pn.y;
      if (pn.columnRole === 'INPUT') {
        inputCount++;
        if (pn.x < minInputX) minInputX = pn.x;
        if (pn.x + pn.width > maxInputRight) maxInputRight = pn.x + pn.width;
      } else if (pn.columnRole === 'OUTPUT') {
        outputCount++;
        if (pn.x < minOutputX) minOutputX = pn.x;
        if (pn.x + pn.width > maxOutputRight) maxOutputRight = pn.x + pn.width;
      }
    }

    const headerY = minY - 54;
    const inputX =
      inputCount > 0 ? (minInputX + maxInputRight) / 2 - centerPos.width / 2 : -440;
    const outputX =
      outputCount > 0 ? (minOutputX + maxOutputRight) / 2 - centerPos.width / 2 : 440;

    return {
      headerY,
      inputX,
      centerX: centerPos.x,
      outputX,
      headerWidth: centerPos.width,
      inputCount,
      outputCount,
    };
  }, [viewMode, focusedNodeId, posMap, positionedNodes]);

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className={`relative w-full h-full overflow-hidden bg-avionics-grid select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Top-Left Canvas Context Overlay */}
      <div
        data-hud-control="true"
        className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-3 px-3 py-2 bg-[#0d1424]/95 border border-[#1e293b] rounded-md text-xs pointer-events-auto"
      >
        <div className="flex items-center gap-2 font-mono">
          <span className="text-slate-400">MODE:</span>
          <span className="text-sky-400 font-semibold">
            {viewMode === 'FOCUS_TRACE'
              ? `SIGNAL TRACE [${focusedNodeId || ''}]`
              : `ATA ${selectedAta} SYSTEM SCHEMATIC`}
          </span>
        </div>
        <span className="text-slate-700" aria-hidden="true">·</span>
        <div className="font-mono text-slate-300">
          <span>{positionedNodes.length} LRUs/Computers</span>
          <span className="mx-1.5 text-slate-600">/</span>
          <span>{visibleLinks.length} Active Buses</span>
        </div>
      </div>

      {/* Bottom-Left Avionics Signal Color Legend */}
      <div
        data-hud-control="true"
        className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-4 px-3.5 py-2 bg-[#0d1424]/95 border border-[#1e293b] rounded-md text-[11px] font-mono pointer-events-auto"
      >
        <div className="flex items-center gap-2">
          <span className="w-4 h-0.5 bg-[#38bdf8] inline-block" />
          <span className="text-slate-200">ARINC 429 (TK/TW)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-0.5 bg-[#c084fc] inline-block" />
          <span className="text-slate-200">COAX / ARINC 453 (CX)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-0.5 bg-[#fb923c] inline-block" />
          <span className="text-slate-200">DISCRETE / ANALOG</span>
        </div>
        <div className="flex items-center gap-2 border-l border-[#1e293b] pl-3 text-slate-400">
          <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
          <span>UNI (1-Way)</span>
          <ArrowLeftRight className="w-3.5 h-3.5 text-slate-300 ml-1.5" />
          <span>BI (2-Way)</span>
        </div>
      </div>

      {/* Bottom-Right Zoom & Fit HUD Controls */}
      <div
        data-hud-control="true"
        className="absolute bottom-3 right-3 z-20 flex items-center gap-1 p-1 bg-[#0d1424]/95 border border-[#1e293b] rounded-md pointer-events-auto"
      >
        <button
          type="button"
          onClick={() => zoomBy(0.85)}
          title="Zoom Out"
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="px-2 text-xs font-mono text-slate-300 min-w-[54px] text-center">
          {Math.round(transform.scale * 100)}%
        </span>
        <button
          type="button"
          onClick={() => zoomBy(1.18)}
          title="Zoom In"
          className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <div className="w-px h-4 bg-[#1e293b] mx-0.5" />
        <button
          type="button"
          onClick={fitToScreen}
          title="Fit Schematic to Screen"
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono text-sky-400 hover:bg-sky-500/10 rounded transition-colors whitespace-nowrap"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Fit to Screen
        </button>
      </div>

      {/* Transformed Canvas Layer (SVG Wires + HTML Node Cards synced in same coordinate space) */}
      <div
        style={{
          transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
          transformOrigin: '0 0',
        }}
        className="absolute top-0 left-0 w-0 h-0 will-change-transform"
      >
        {/* Focus & Trace Column Headers */}
        {columnAnnotations && (
          <>
            <div
              style={{
                transform: `translate3d(${columnAnnotations.inputX}px, ${columnAnnotations.headerY}px, 0)`,
                width: columnAnnotations.headerWidth,
              }}
              className="absolute top-0 left-0 px-3 py-1.5 bg-[#0d1424] border border-[#1e293b] rounded text-center pointer-events-none"
            >
              <div className="text-[11px] font-mono font-semibold text-sky-400 tracking-wide">
                INPUT SOURCES / BI ({columnAnnotations.inputCount})
              </div>
            </div>
            <div
              style={{
                transform: `translate3d(${columnAnnotations.centerX}px, ${columnAnnotations.headerY}px, 0)`,
                width: columnAnnotations.headerWidth,
              }}
              className="absolute top-0 left-0 px-3 py-1.5 bg-sky-950/60 border border-sky-500/50 rounded text-center pointer-events-none"
            >
              <div className="text-[11px] font-mono font-semibold text-sky-300 tracking-wide">
                FOCUSED TARGET UNIT
              </div>
            </div>
            <div
              style={{
                transform: `translate3d(${columnAnnotations.outputX}px, ${columnAnnotations.headerY}px, 0)`,
                width: columnAnnotations.headerWidth,
              }}
              className="absolute top-0 left-0 px-3 py-1.5 bg-[#0d1424] border border-[#1e293b] rounded text-center pointer-events-none"
            >
              <div className="text-[11px] font-mono font-semibold text-amber-400 tracking-wide">
                OUTPUT RECEIVERS / BI ({columnAnnotations.outputCount})
              </div>
            </div>
          </>
        )}

        {/* SVG Bezier Wires Layer */}
        <svg
          className="overflow-visible pointer-events-none"
          style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 1 }}
        >
          <defs>
            {/* Arrowhead Markers for each signal type and operational state */}
            {(['ARINC_429_BUS', 'COAX_RF_453', 'DISCRETE_ANALOG_PWR'] as const).map((sigType) => {
              const color = SIGNAL_TYPE_META[sigType].strokeColor;
              return (
                <React.Fragment key={sigType}>
                  <marker
                    id={`arrow-end-${sigType}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={color} />
                  </marker>
                  <marker
                    id={`arrow-start-${sigType}`}
                    viewBox="0 0 10 10"
                    refX="2"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 10 1.5 L 1 5 L 10 8.5 z" fill={color} />
                  </marker>
                </React.Fragment>
              );
            })}
            {/* Rerouted Gold Marker */}
            <marker
              id="arrow-end-REROUTED"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#facc15" />
            </marker>
            <marker
              id="arrow-start-REROUTED"
              viewBox="0 0 10 10"
              refX="2"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto"
            >
              <path d="M 10 1.5 L 1 5 L 10 8.5 z" fill="#facc15" />
            </marker>
          </defs>

          {linkGeometryList.map(({ link, pathD, midX, midY, opState }) => {
            const isSelected = selectedLinkId === link.id;
            const isHovered = hoveredLinkId === link.id;
            const isConnectedToActiveNode =
              activeNodeFocus &&
              (link.source === activeNodeFocus || link.target === activeNodeFocus);

            const isHighlighted = isSelected || isHovered || isConnectedToActiveNode;
            const isDimmed =
              (activeNodeFocus && !isConnectedToActiveNode && !isSelected) ||
              (activeLinkFocus && !isSelected && !isHovered) ||
              opState.state === 'ISOLATED';

            const baseColor =
              opState.state === 'REROUTED'
                ? '#facc15'
                : opState.state === 'ISOLATED'
                ? '#475569'
                : SIGNAL_TYPE_META[link.signal_type].strokeColor;

            const strokeWidth = isSelected || isHovered
              ? 3.2
              : opState.state === 'REROUTED'
              ? 2.6
              : isConnectedToActiveNode
              ? 2.4
              : 1.65;

            const strokeOpacity = isDimmed
              ? 0.16
              : opState.state === 'STANDBY' && !isHighlighted
              ? 0.42
              : isHighlighted || opState.state === 'REROUTED'
              ? 1
              : 0.72;

            const markerEndId =
              opState.state === 'REROUTED'
                ? 'url(#arrow-end-REROUTED)'
                : `url(#arrow-end-${link.signal_type})`;

            const markerStartId =
              link.direction === 'BI'
                ? opState.state === 'REROUTED'
                  ? 'url(#arrow-start-REROUTED)'
                  : `url(#arrow-start-${link.signal_type})`
                : undefined;

            const shouldAnimateDash =
              isSelected ||
              isHovered ||
              isConnectedToActiveNode ||
              opState.state === 'REROUTED';

            return (
              <g key={link.id} className="pointer-events-auto">
                {/* Invisible fat hit target for effortless clicking/hovering on Bezier curve */}
                <path
                  data-link-hit="true"
                  d={pathD}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={14}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredLinkId(link.id)}
                  onMouseLeave={() => setHoveredLinkId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectLink(link);
                  }}
                />

                {/* Underlying solid/standby base wire */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={baseColor}
                  strokeWidth={strokeWidth}
                  strokeOpacity={strokeOpacity}
                  strokeDasharray={
                    opState.state === 'STANDBY' && !shouldAnimateDash
                      ? '5 5'
                      : opState.state === 'ISOLATED'
                      ? '2 6'
                      : undefined
                  }
                  markerEnd={markerEndId}
                  markerStart={markerStartId}
                  className="pointer-events-none transition-opacity duration-150"
                />

                {/* Animated signal flow pulse overlay when hovered, selected, connected to focused node, or 8VU rerouted */}
                {shouldAnimateDash && opState.state !== 'ISOLATED' && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={opState.state === 'REROUTED' ? '#fef08a' : '#ffffff'}
                    strokeWidth={strokeWidth * 0.75}
                    strokeOpacity={0.85}
                    className="animate-signal-flow pointer-events-none"
                  />
                )}

                {/* Inline wire badge on hover, selection, or 8VU rerouting */}
                {(isSelected || isHovered || opState.state === 'REROUTED') && (
                  <g
                    transform={`translate(${midX}, ${midY})`}
                    className="pointer-events-none"
                  >
                    <rect
                      x={opState.label ? -92 : -44}
                      y={-11}
                      width={opState.label ? 184 : 88}
                      height={22}
                      rx={4}
                      fill="#090d16"
                      stroke={baseColor}
                      strokeWidth={1.2}
                    />
                    <text
                      x={0}
                      y={3.5}
                      textAnchor="middle"
                      fill={opState.state === 'REROUTED' ? '#fde047' : '#e2e8f0'}
                      fontSize={9.5}
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight={600}
                    >
                      {opState.label
                        ? opState.label
                        : `${link.direction} · ${link.wire_count}W (${link.wire_types.join('/')})`}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* HTML Avionics Equipment Box Nodes Layer */}
        {positionedNodes.map((pn) => {
          const { node, x, y, width, height, columnRole, inDegree, outDegree } = pn;
          const isSelected = selectedNodeId === node.id;
          const isFocusedCenter = viewMode === 'FOCUS_TRACE' && focusedNodeId === node.id;
          const isHovered = hoveredNodeId === node.id;

          // Check if connected to hovered/selected node or link
          const isNeighborOfActive =
            activeNodeFocus &&
            activeNodeFocus !== node.id &&
            visibleLinks.some(
              (l) =>
                (l.source === activeNodeFocus && l.target === node.id) ||
                (l.target === activeNodeFocus && l.source === node.id)
            );

          const isEndpointOfSelectedLink =
            activeLinkFocus &&
            visibleLinks.some(
              (l) =>
                l.id === activeLinkFocus &&
                (l.source === node.id || l.target === node.id)
            );

          const isComputer = node.type === 'COMPUTER';

          return (
            <div
              key={node.id}
              data-node-card="true"
              style={{
                transform: `translate3d(${x}px, ${y}px, 0)`,
                width: `${width}px`,
                minHeight: `${height}px`,
              }}
              onMouseEnter={() => setHoveredNodeId(node.id)}
              onMouseLeave={() => setHoveredNodeId(null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(node);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onFocusTraceNode(node.id);
              }}
              className={`absolute top-0 left-0 rounded-md p-2.5 cursor-pointer transition-colors duration-150 flex flex-col justify-between border ${
                isFocusedCenter
                  ? 'bg-[#111c35] border-sky-400 shadow-[0_0_0_1px_rgba(56,189,248,0.5)]'
                  : isSelected || isHovered || isEndpointOfSelectedLink
                  ? 'bg-[#111a2e] border-sky-400/80'
                  : isNeighborOfActive
                  ? 'bg-[#0e1628] border-slate-600'
                  : 'bg-[#0c1220] border-[#1e293b] hover:border-slate-600'
              }`}
            >
              {/* Top Row: FIN Code, ATA Tag, Equipment Type & Trace Button */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  {isComputer ? (
                    <Cpu className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  ) : (
                    <HardDrive className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  <span className="font-mono text-xs font-bold tracking-tight text-white whitespace-nowrap">
                    {node.fin}
                  </span>
                  <span className="text-slate-600 font-mono text-[10px]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-[10px] text-sky-300 whitespace-nowrap">
                    ATA {node.sub_ata || node.ata}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`font-mono text-[9px] font-semibold tracking-wider ${
                      isComputer ? 'text-sky-400' : 'text-amber-400'
                    }`}
                  >
                    {node.type}
                  </span>
                  <button
                    type="button"
                    title={`Focus & Trace ${node.fin} Inputs/Outputs`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onFocusTraceNode(node.id);
                    }}
                    className={`p-1 rounded transition-colors ${
                      isFocusedCenter
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-sky-300 hover:bg-slate-800'
                    }`}
                  >
                    <Crosshair className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Middle Row: Full Equipment Name (Up to 2 lines, never clipped horizontally) */}
              <div className="my-1 text-[11px] font-medium text-slate-200 leading-snug line-clamp-2 break-words">
                {node.name}
              </div>

              {/* Bottom Row: Zone/Panel Location & In/Out Port Counts */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#1e293b]/80 text-[10px] font-mono text-slate-400">
                <div className="truncate" title={`Zone ${node.zone} · ${node.panel}`}>
                  Z:{node.zone} · {node.panel}
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                  <span className="text-sky-400" title="Incoming Signal Buses">
                    IN:{inDegree ?? 0}
                  </span>
                  <span className="text-slate-600">/</span>
                  <span className="text-amber-400" title="Outgoing Signal Buses">
                    OUT:{outDegree ?? 0}
                  </span>
                </div>
              </div>

              {/* Left & Right Connection Port Terminals */}
              <div
                className={`absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border ${
                  columnRole === 'OUTPUT' || isFocusedCenter
                    ? 'bg-sky-400 border-[#090d16]'
                    : 'bg-[#1e293b] border-slate-600'
                }`}
              />
              <div
                className={`absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border ${
                  columnRole === 'INPUT' || isFocusedCenter
                    ? 'bg-amber-400 border-[#090d16]'
                    : 'bg-[#1e293b] border-slate-600'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
