import React, { useMemo, useState } from 'react';
import {
  Cpu,
  HardDrive,
  ArrowRight,
  ArrowLeftRight,
  Crosshair,
  Cable,
  MapPin,
  Layers,
  ExternalLink,
  X,
  Search,
  CheckCircle2,
} from 'lucide-react';
import {
  AvionicsLink,
  AvionicsNode,
  SIGNAL_TYPE_META,
  SwitchingPanel8VUState,
} from '../types/avionics';
import { GraphIndexes } from '../utils/graphEngine';
import { evaluateLink8VUState } from '../data/defaultA320Dataset';

interface InspectorDrawerProps {
  selectedNode: AvionicsNode | null;
  selectedLink: AvionicsLink | null;
  indexes: GraphIndexes;
  switching8VU: SwitchingPanel8VUState;
  onSelectNodeById: (nodeId: string) => void;
  onFocusTraceNode: (nodeId: string) => void;
  onSelectLink: (link: AvionicsLink) => void;
  onClose: () => void;
}

interface ParsedSampleConnection {
  raw: string;
  wireNumber: string;
  wireType: string;
  sourcePin: string;
  viaRoute: string | null;
  targetPin: string;
  annotation: string | null;
}

/**
 * Parses A320 wiring sample connection strings such as:
 * "3132-7178 (TK): A-B/14C [via 151VC] -> A/40"
 * or "3162-7178 (TK): 1FP1-AA/14C [via 151VC-A/12] -> 1WT1-A/40 (ADR 1 HS BUS)"
 */
function parseSampleConnection(raw: string): ParsedSampleConnection {
  const trimmed = raw.trim();

  // Extract wire number and wire type before colon
  let wireNumber = 'N/A';
  let wireType = 'TK';
  let rest = trimmed;

  const colonIdx = trimmed.indexOf(':');
  if (colonIdx !== -1) {
    const header = trimmed.slice(0, colonIdx).trim();
    rest = trimmed.slice(colonIdx + 1).trim();
    const typeMatch = header.match(/^([^\s(]+)\s*(?:\(([^)]+)\))?/);
    if (typeMatch) {
      wireNumber = typeMatch[1];
      wireType = typeMatch[2] || 'STD';
    } else {
      wireNumber = header;
    }
  }

  // Extract [via ...] if present
  let viaRoute: string | null = null;
  const viaMatch = rest.match(/\[via\s+([^\]]+)\]/i);
  if (viaMatch) {
    viaRoute = viaMatch[1].trim();
    rest = rest.replace(viaMatch[0], '').trim();
  }

  // Extract trailing annotation (...) if present after target pin
  let annotation: string | null = null;
  const arrowParts = rest.split('->');
  const sourcePin = (arrowParts[0] || '').trim();
  let targetPart = (arrowParts[1] || '').trim();

  const annoMatch = targetPart.match(/\(([^)]+)\)$/);
  if (annoMatch) {
    annotation = annoMatch[1].trim();
    targetPart = targetPart.replace(annoMatch[0], '').trim();
  }

  return {
    raw: trimmed,
    wireNumber,
    wireType,
    sourcePin: sourcePin || 'PIN-A',
    viaRoute,
    targetPin: targetPart || 'PIN-B',
    annotation,
  };
}

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  selectedNode,
  selectedLink,
  indexes,
  switching8VU,
  onSelectNodeById,
  onFocusTraceNode,
  onSelectLink,
  onClose,
}) => {
  const [activeSignalTab, setActiveSignalTab] = useState<'INCOMING' | 'OUTGOING'>('INCOMING');
  const [signalQuery, setSignalQuery] = useState('');

  // Compute node incoming & outgoing links (including BI links in both directions)
  const nodeSignals = useMemo(() => {
    if (!selectedNode) return { incoming: [], outgoing: [] };
    const allForNode = indexes.allLinksByNode.get(selectedNode.id) || [];

    const incoming: { link: AvionicsLink; peerNode: AvionicsNode | undefined }[] = [];
    const outgoing: { link: AvionicsLink; peerNode: AvionicsNode | undefined }[] = [];

    for (const lnk of allForNode) {
      if (lnk.target === selectedNode.id) {
        incoming.push({
          link: lnk,
          peerNode: indexes.nodeMap.get(lnk.source),
        });
        if (lnk.direction === 'BI') {
          outgoing.push({
            link: lnk,
            peerNode: indexes.nodeMap.get(lnk.source),
          });
        }
      } else if (lnk.source === selectedNode.id) {
        outgoing.push({
          link: lnk,
          peerNode: indexes.nodeMap.get(lnk.target),
        });
        if (lnk.direction === 'BI') {
          incoming.push({
            link: lnk,
            peerNode: indexes.nodeMap.get(lnk.target),
          });
        }
      }
    }

    return { incoming, outgoing };
  }, [selectedNode, indexes]);

  const filteredSignalList = useMemo(() => {
    const rawList =
      activeSignalTab === 'INCOMING' ? nodeSignals.incoming : nodeSignals.outgoing;
    if (!signalQuery.trim()) return rawList;
    const q = signalQuery.toLowerCase();
    return rawList.filter(({ link, peerNode }) => {
      const finMatch = peerNode?.fin.toLowerCase().includes(q);
      const nameMatch = peerNode?.name.toLowerCase().includes(q);
      const sigMatch = link.signal_type.toLowerCase().includes(q);
      const ataMatch = peerNode?.ata.toLowerCase().includes(q);
      return finMatch || nameMatch || sigMatch || ataMatch;
    });
  }, [activeSignalTab, nodeSignals, signalQuery]);

  // Empty Inspector state when nothing is selected
  if (!selectedNode && !selectedLink) {
    return (
      <aside className="w-[380px] shrink-0 bg-[#0b101d] border-l border-[#1e293b] flex flex-col justify-between p-5 text-slate-400">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-[#1e293b]">
            <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-300">
              Engineering Inspector
            </h2>
            <span className="text-[11px] font-mono text-slate-500">FSN 321 AWM</span>
          </div>

          <div className="mt-10 text-center px-3">
            <div className="w-10 h-10 rounded-md bg-[#111a2e] border border-[#1e293b] flex items-center justify-center mx-auto mb-3 text-sky-400">
              <Cable className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-200 mb-1">
              Select a Computer or Wire Harness
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Click any avionics box (FIN) on the schematic to inspect its installation zone, panel, and incoming/outgoing signal buses, or click a Bezier wire to inspect pinouts and splice routing.
            </p>
          </div>
        </div>

        <div className="p-3 bg-[#090d16] border border-[#1e293b] rounded text-[11px] font-mono space-y-1.5 text-slate-400">
          <div className="text-slate-200 font-semibold">QUICK SHORTCUTS</div>
          <div>• Single-click Node: Open FIN Inspector</div>
          <div>• Double-click Node: Enter Focus & Trace Mode</div>
          <div>• Single-click Wire: View Pin-to-Pin & [via VC]</div>
          <div>• Scroll Wheel / Drag: Zoom & Pan Schematic</div>
        </div>
      </aside>
    );
  }

  // ==================== LINK / WIRE HARNESS INSPECTOR ====================
  if (selectedLink) {
    const srcNode = indexes.nodeMap.get(selectedLink.source);
    const tgtNode = indexes.nodeMap.get(selectedLink.target);
    const sigMeta = SIGNAL_TYPE_META[selectedLink.signal_type];
    const opState = evaluateLink8VUState(selectedLink, switching8VU);
    const parsedConnections = (selectedLink.sample_connections || []).map(parseSampleConnection);

    return (
      <aside className="w-[390px] shrink-0 bg-[#0b101d] border-l border-[#1e293b] flex flex-col h-full overflow-hidden">
        {/* Drawer Header */}
        <div className="px-4 py-3 border-b border-[#1e293b] flex items-center justify-between bg-[#0d1424]">
          <div className="flex items-center gap-2 min-w-0">
            <Cable className="w-4 h-4 shrink-0" style={{ color: sigMeta.color }} />
            <div className="min-w-0">
              <div className="text-xs font-mono font-bold text-white truncate">
                HARNESS {selectedLink.id}
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                ATA {selectedLink.ata_chapters.join(' / ')} · {selectedLink.wire_count} WIRES
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close Inspector"
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Source -> Target Endpoint Cards */}
          <div className="bg-[#090d16] border border-[#1e293b] rounded-md p-3">
            <div className="text-[10px] font-mono text-slate-400 mb-2">
              SIGNAL TRANSMISSION TOPOLOGY
            </div>

            <div className="flex items-center justify-between gap-2">
              {/* Source Card */}
              <button
                type="button"
                onClick={() => srcNode && onSelectNodeById(srcNode.id)}
                className="flex-1 text-left p-2 rounded bg-[#0d1424] border border-[#1e293b] hover:border-sky-500/60 transition-colors min-w-0"
              >
                <div className="text-[10px] font-mono text-slate-400">SOURCE FIN</div>
                <div className="text-sm font-mono font-bold text-sky-400 truncate">
                  {selectedLink.source}
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {srcNode?.name || 'Avionics Unit'}
                </div>
                {srcNode && (
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                    Z:{srcNode.zone} · {srcNode.panel}
                  </div>
                )}
              </button>

              {/* Direction Arrow Indicator */}
              <div className="flex flex-col items-center px-1 shrink-0">
                {selectedLink.direction === 'BI' ? (
                  <ArrowLeftRight className="w-4 h-4 text-amber-400" />
                ) : (
                  <ArrowRight className="w-4 h-4 text-sky-400" />
                )}
                <span className="text-[10px] font-mono font-bold text-slate-300 mt-0.5">
                  {selectedLink.direction}
                </span>
              </div>

              {/* Target Card */}
              <button
                type="button"
                onClick={() => tgtNode && onSelectNodeById(tgtNode.id)}
                className="flex-1 text-left p-2 rounded bg-[#0d1424] border border-[#1e293b] hover:border-sky-500/60 transition-colors min-w-0"
              >
                <div className="text-[10px] font-mono text-slate-400">TARGET FIN</div>
                <div className="text-sm font-mono font-bold text-amber-400 truncate">
                  {selectedLink.target}
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {tgtNode?.name || 'Avionics Unit'}
                </div>
                {tgtNode && (
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                    Z:{tgtNode.zone} · {tgtNode.panel}
                  </div>
                )}
              </button>
            </div>
          </div>

          {/* 8VU Switching Operational Status Banner */}
          <div className="flex items-center justify-between px-3 py-2 rounded bg-[#0d1424] border border-[#1e293b] text-xs font-mono">
            <span className="text-slate-400">8VU BUS STATE:</span>
            <span
              className={
                opState.state === 'REROUTED'
                  ? 'text-amber-300 font-semibold'
                  : opState.state === 'ISOLATED'
                  ? 'text-rose-400'
                  : opState.state === 'STANDBY'
                  ? 'text-slate-400'
                  : 'text-emerald-400 font-semibold'
              }
            >
              {opState.label || `● ${opState.state}`}
            </span>
          </div>

          {/* Signal & Cable Specifications Table */}
          <div className="bg-[#090d16] border border-[#1e293b] rounded-md p-3 space-y-2.5 text-xs">
            <div className="text-[10px] font-mono text-slate-400">
              PHYSICAL HARNESS SPECIFICATION
            </div>

            <div className="flex items-center justify-between py-1 border-b border-[#1e293b]/60">
              <span className="text-slate-400">Signal Class</span>
              <span className="font-mono font-semibold" style={{ color: sigMeta.color }}>
                {sigMeta.badgeText}
              </span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-[#1e293b]/60">
              <span className="text-slate-400">Directionality</span>
              <span className="font-mono text-slate-200">
                {selectedLink.direction === 'BI' ? 'BI (Bidirectional)' : 'UNI (Unidirectional)'}
              </span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-[#1e293b]/60">
              <span className="text-slate-400">Conductor Count</span>
              <span className="font-mono font-bold text-white">
                {selectedLink.wire_count} Conductors
              </span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-[#1e293b]/60">
              <span className="text-slate-400">Wire Gauge / Type Codes</span>
              <span className="font-mono text-sky-300">
                {selectedLink.wire_types.join(' · ')}
              </span>
            </div>

            <div className="flex items-center justify-between py-1">
              <span className="text-slate-400">ATA Chapters</span>
              <span className="font-mono text-slate-200">
                ATA {selectedLink.ata_chapters.join(', ')}
              </span>
            </div>

            {selectedLink.protocol && (
              <div className="flex items-center justify-between py-1 border-t border-[#1e293b]/60">
                <span className="text-slate-400">Protocol / Bus</span>
                <span className="font-mono text-sky-300 font-semibold">
                  {selectedLink.protocol}
                </span>
              </div>
            )}

            {selectedLink.rate && (
              <div className="flex items-center justify-between py-1 border-t border-[#1e293b]/60">
                <span className="text-slate-400">Data Rate / Signal</span>
                <span className="font-mono text-slate-200">
                  {selectedLink.rate}
                </span>
              </div>
            )}
          </div>

          {/* Transmitted Signals & Operational Notes (from A320F VJC Engineering Schema) */}
          {(selectedLink.signals || selectedLink.notes) && (
            <div className="bg-[#090d16] border border-[#1e293b] rounded-md p-3 space-y-2 text-xs">
              {selectedLink.label && (
                <div className="text-xs font-mono font-bold text-sky-400">
                  {selectedLink.label}
                </div>
              )}
              {selectedLink.signals && selectedLink.signals.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-mono text-slate-400">
                    TRANSMITTED PARAMETERS / SIGNALS
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-200 pl-3 list-disc">
                    {selectedLink.signals.map((sig, i) => (
                      <li key={i}>{sig}</li>
                    ))}
                  </ul>
                </div>
              )}
              {selectedLink.notes && (
                <div className="pt-1.5 border-t border-[#1e293b]/70 text-[11px] text-amber-300/90 leading-relaxed">
                  <span className="font-mono font-semibold text-amber-400">NOTE: </span>
                  {selectedLink.notes}
                </div>
              )}
            </div>
          )}

          {/* Sample Connections: Pin-to-Pin & [via ...] Routing */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-mono font-semibold text-slate-200">
                WIRE PINOUT & VIA DISCONNECTS ({parsedConnections.length})
              </span>
              <span className="text-[10px] font-mono text-slate-400">AWM PIN SCHEDULE</span>
            </div>

            <div className="space-y-2.5">
              {parsedConnections.map((conn, idx) => (
                <div
                  key={idx}
                  className="bg-[#090d16] border border-[#1e293b] rounded-md p-3 font-mono text-xs space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-[#1e293b] pb-1.5">
                    <span className="text-sky-400 font-bold">
                      WIRE #{conn.wireNumber}
                    </span>
                    <span className="text-[11px] text-slate-300">
                      TYPE: {conn.wireType}
                    </span>
                  </div>

                  {/* Pin-to-Pin visual step */}
                  <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                    <div className="flex items-center justify-between bg-[#0d1424] px-2.5 py-1.5 rounded border border-[#1e293b]">
                      <span className="text-slate-400">FROM PIN:</span>
                      <span className="text-slate-100 font-semibold">{conn.sourcePin}</span>
                    </div>

                    {conn.viaRoute && (
                      <div className="flex items-center justify-between bg-amber-950/20 px-2.5 py-1.5 rounded border border-amber-500/30">
                        <span className="text-amber-400/90">VIA JUNCTION:</span>
                        <span className="text-amber-300 font-semibold">{conn.viaRoute}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between bg-[#0d1424] px-2.5 py-1.5 rounded border border-[#1e293b]">
                      <span className="text-slate-400">TO PIN:</span>
                      <span className="text-emerald-300 font-semibold">{conn.targetPin}</span>
                    </div>
                  </div>

                  {conn.annotation && (
                    <div className="text-[11px] text-slate-300 pt-0.5">
                      SIGNAL: {conn.annotation}
                    </div>
                  )}

                  <div className="text-[10px] text-slate-500 pt-1 border-t border-[#1e293b]/50 break-all">
                    RAW: {conn.raw}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // ==================== NODE / COMPUTER INSPECTOR ====================
  if (!selectedNode) return null;
  const isComputer = selectedNode.type === 'COMPUTER';

  return (
    <aside className="w-[390px] shrink-0 bg-[#0b101d] border-l border-[#1e293b] flex flex-col h-full overflow-hidden">
      {/* Node Header */}
      <div className="p-4 border-b border-[#1e293b] bg-[#0d1424]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            {isComputer ? (
              <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
            ) : (
              <HardDrive className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span className="font-mono text-base font-bold text-white">
              FIN {selectedNode.fin}
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span
              className={`font-mono text-xs font-semibold ${
                isComputer ? 'text-sky-400' : 'text-amber-400'
              }`}
            >
              {selectedNode.type}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close Inspector"
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2 className="mt-1.5 text-xs font-semibold text-slate-100 leading-snug">
          {selectedNode.name}
        </h2>

        {/* Focus & Trace Primary Action Button */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onFocusTraceNode(selectedNode.id)}
            className="w-full py-1.5 px-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-mono text-xs font-semibold rounded flex items-center justify-center gap-1.5 transition-colors"
          >
            <Crosshair className="w-3.5 h-3.5" />
            Focus & Trace Signal Flow ({selectedNode.fin})
          </button>
        </div>
      </div>

      {/* Physical Installation Metadata Grid */}
      <div className="p-3.5 border-b border-[#1e293b] bg-[#090d16] grid grid-cols-2 gap-2.5 text-xs">
        <div className="p-2 rounded bg-[#0d1424] border border-[#1e293b]">
          <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
            <Layers className="w-3 h-3 text-sky-400" />
            ATA / SUB-ATA
          </div>
          <div className="font-mono font-bold text-slate-100 mt-0.5">
            ATA {selectedNode.ata} ({selectedNode.sub_ata})
          </div>
        </div>

        <div className="p-2 rounded bg-[#0d1424] border border-[#1e293b]">
          <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-amber-400" />
            AIRCRAFT ZONE
          </div>
          <div className="font-mono font-bold text-slate-100 mt-0.5">
            ZONE {selectedNode.zone}
          </div>
        </div>

        <div className="col-span-2 p-2 rounded bg-[#0d1424] border border-[#1e293b] flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono text-slate-400">INSTALLATION PANEL / VU</div>
            <div className="font-mono font-semibold text-slate-200 mt-0.5">
              {selectedNode.panel}
            </div>
          </div>
          <div className="text-right font-mono text-[11px] text-slate-400">
            <div>IN: {nodeSignals.incoming.length} buses</div>
            <div>OUT: {nodeSignals.outgoing.length} buses</div>
          </div>
        </div>
      </div>

      {/* Incoming / Outgoing Signal Tabs */}
      <div className="px-3.5 pt-3 pb-2 border-b border-[#1e293b] bg-[#0b101d] space-y-2">
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#090d16] rounded border border-[#1e293b]">
          <button
            type="button"
            onClick={() => setActiveSignalTab('INCOMING')}
            className={`py-1.5 px-2 text-xs font-mono font-semibold rounded transition-colors whitespace-nowrap ${
              activeSignalTab === 'INCOMING'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Incoming ({nodeSignals.incoming.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSignalTab('OUTGOING')}
            className={`py-1.5 px-2 text-xs font-mono font-semibold rounded transition-colors whitespace-nowrap ${
              activeSignalTab === 'OUTGOING'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Outgoing ({nodeSignals.outgoing.length})
          </button>
        </div>

        {/* Filter within signals */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={signalQuery}
            onChange={(e) => setSignalQuery(e.target.value)}
            placeholder="Filter connected FIN, ATA or bus type..."
            className="w-full pl-8 pr-3 py-1.5 bg-[#090d16] border border-[#1e293b] rounded text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Connected Peers List */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
        {filteredSignalList.length === 0 ? (
          <div className="text-center py-8 text-xs font-mono text-slate-500">
            No matching {activeSignalTab.toLowerCase()} signal buses found.
          </div>
        ) : (
          filteredSignalList.map(({ link, peerNode }) => {
            const sigMeta = SIGNAL_TYPE_META[link.signal_type];
            const firstSample = link.sample_connections?.[0];
            return (
              <div
                key={`${link.id}-${activeSignalTab}`}
                className="p-2.5 rounded-md bg-[#090d16] border border-[#1e293b] hover:border-slate-600 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => peerNode && onFocusTraceNode(peerNode.id)}
                    className="flex items-center gap-1.5 text-left group min-w-0"
                  >
                    <span className="font-mono text-xs font-bold text-sky-400 group-hover:underline">
                      {peerNode?.fin || (activeSignalTab === 'INCOMING' ? link.source : link.target)}
                    </span>
                    <span className="text-slate-600 font-mono text-xs">·</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      ATA {peerNode?.sub_ata || peerNode?.ata || '--'}
                    </span>
                    <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-sky-400 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectLink(link)}
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0d1424] border border-[#1e293b] hover:border-sky-500/50 text-slate-300 whitespace-nowrap shrink-0"
                  >
                    {link.direction} · {link.wire_count}W
                  </button>
                </div>

                <div className="text-[11px] text-slate-200 truncate">
                  {peerNode?.name || 'Connected LRU'}
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-[#1e293b]/60">
                  <span style={{ color: sigMeta.color }}>
                    {sigMeta.shortLabel} ({link.wire_types.join('/')})
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectLink(link)}
                    className="text-slate-400 hover:text-white underline-offset-2 hover:underline"
                  >
                    Inspect Pins →
                  </button>
                </div>

                {firstSample && (
                  <div className="text-[10px] font-mono text-slate-400 truncate bg-[#0d1424] px-2 py-1 rounded">
                    {firstSample}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer Note */}
      <div className="px-4 py-2 border-t border-[#1e293b] bg-[#090d16] flex items-center justify-between text-[10px] font-mono text-slate-400">
        <span className="flex items-center gap-1 text-emerald-400">
          <CheckCircle2 className="w-3 h-3" />
          AWM FSN 321 VERIFIED
        </span>
        <span>CLICK PEER FIN TO JUMP</span>
      </div>
    </aside>
  );
};
