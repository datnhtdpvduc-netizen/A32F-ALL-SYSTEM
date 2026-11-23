import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Search,
  Wrench,
  ChevronRight,
  ListChecks,
  Zap,
  Cable,
  BookOpen,
  CornerUpLeft,
} from 'lucide-react';
import { AvionicsNode, ParsedWireEntry } from '../types/avionics';
import {
  WorkbenchIndexes,
  buildWireCatalogForFin,
  formatAirbusZone,
  isMeaningfulPnr,
  isMeaningfulPower,
} from '../utils/wireCatalogEngine';
import { decodeContactPartNumber } from '../data/espmDatabase';

interface AwlWireWorkbenchProps {
  selectedFin: string;
  indexes: WorkbenchIndexes;
  selectedWireUid: string | null;
  checklistUids: Set<string>;
  onSelectWire: (wire: ParsedWireEntry) => void;
  onJumpToFin: (fin: string) => void;
  onToggleChecklistWire: (wire: ParsedWireEntry) => void;
  onOpenEspmForContact: (contactPn: string, wire: ParsedWireEntry) => void;
}

const PAGE_SIZE = 150;

const COLOR_DOT_HEX: Record<string, string> = {
  B: '#2563eb',
  R: '#dc2626',
  Y: '#ca8a04',
  G: '#16a34a',
  W: '#e2e8f0',
  O: '#ea580c',
  K: '#0f172a',
  N: '#78350f',
  V: '#7c3aed',
  S: '#64748b',
};

export const AwlWireWorkbench: React.FC<AwlWireWorkbenchProps> = ({
  selectedFin,
  indexes,
  selectedWireUid,
  checklistUids,
  onSelectWire,
  onJumpToFin,
  onToggleChecklistWire,
  onOpenEspmForContact,
}) => {
  const [selectedPlug, setSelectedPlug] = useState<string>('ALL');
  const [selectedPartner, setSelectedPartner] = useState<string>('ALL');
  const [selectedWireType, setSelectedWireType] = useState<string>('ALL');
  const [selectedBundle, setSelectedBundle] = useState<string>('ALL');
  const [wireFilterQuery, setWireFilterQuery] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  React.useEffect(() => {
    setSelectedPlug('ALL');
    setSelectedPartner('ALL');
    setSelectedWireType('ALL');
    setSelectedBundle('ALL');
    setWireFilterQuery('');
    setVisibleLimit(PAGE_SIZE);
  }, [selectedFin]);

  const node: AvionicsNode | undefined = indexes.nodeMap.get(selectedFin);
  const viaInfo = indexes.viaConnectorMap.get(selectedFin);

  const catalog = useMemo(
    () => buildWireCatalogForFin(selectedFin, indexes),
    [selectedFin, indexes]
  );

  // If inspecting a sub-connector like 17LVA, also grab its parent equipment node for rich ASM context
  const parentNode: AvionicsNode | undefined = catalog.resolvedFromParent
    ? indexes.nodeMap.get(catalog.resolvedFromParent.parentFin)
    : undefined;

  const effectiveNode = node || parentNode;
  const associatedSubFins = indexes.subFinsByParent.get(selectedFin) || [];

  const filteredEntries = useMemo(() => {
    const q = wireFilterQuery.trim().toLowerCase();
    return catalog.entries.filter((entry) => {
      if (selectedPlug !== 'ALL' && entry.localPlug !== selectedPlug) return false;
      if (selectedPartner !== 'ALL' && entry.remoteFin !== selectedPartner) return false;
      if (selectedWireType !== 'ALL' && entry.wireType !== selectedWireType) return false;
      if (selectedBundle !== 'ALL' && (entry.bundle || '') !== selectedBundle) return false;
      if (q) {
        const hay = [
          entry.wireNumber,
          entry.localPlug,
          entry.localPin,
          entry.localConnectorFin || '',
          entry.remoteFin,
          entry.remoteName,
          entry.remotePin,
          entry.remoteZone || '',
          entry.remotePanel || '',
          entry.wireType,
          entry.wireColorLabel || '',
          entry.wirePn || '',
          entry.wireLength || '',
          entry.wireRoute || '',
          entry.diagramRef || '',
          entry.contactPn || '',
          entry.remoteContactPn || '',
          entry.remoteConnectorFin || '',
          entry.bundle || '',
          entry.protocol || '',
          entry.signalRate || '',
          entry.edgeNotes || '',
          entry.viaPath.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    catalog.entries,
    selectedPlug,
    selectedPartner,
    selectedWireType,
    selectedBundle,
    wireFilterQuery,
  ]);

  const activeWire = useMemo(() => {
    if (selectedWireUid) {
      const found = filteredEntries.find((e) => e.uid === selectedWireUid);
      if (found) return found;
    }
    return filteredEntries[0] || null;
  }, [filteredEntries, selectedWireUid]);

  const visibleEntries = filteredEntries.slice(0, visibleLimit);

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  const canJumpTo = (fin: string) =>
    indexes.nodeMap.has(fin) || indexes.viaConnectorMap.has(fin);

  const zoneText = formatAirbusZone(effectiveNode?.zone);
  const panelText =
    effectiveNode?.panel && effectiveNode.panel !== 'N/A' ? effectiveNode.panel : '';

  const displayPnr = isMeaningfulPnr(node?.pnr)
    ? node!.pnr!
    : isMeaningfulPnr(parentNode?.pnr)
    ? `${parentNode!.pnr!} (Thiết bị chính ${parentNode!.fin})`
    : node?.pnr || 'See AIPC / PIPC-PW';

  const displayPower = isMeaningfulPower(node?.power)
    ? node!.power!
    : isMeaningfulPower(parentNode?.power)
    ? parentNode!.power!
    : null;

  // Show AMM/ASM description only if it contains meaningful functional text beyond the basic "NAME (FIN) — Zone"
  const functionalDescription = useMemo(() => {
    const desc = (node?.description || parentNode?.description || '').trim();
    if (!desc) return null;
    const dotIdx = desc.indexOf('. ');
    if (dotIdx > 0 && desc.length - dotIdx > 20) {
      return desc.slice(dotIdx + 2).trim();
    }
    return null;
  }, [node?.description, parentNode?.description]);

  const metadataLine = useMemo(() => {
    const parts: string[] = [];
    if (effectiveNode) {
      if (effectiveNode.ata_chapters && effectiveNode.ata_chapters.length > 0) {
        parts.push(`ATA ${effectiveNode.ata_chapters.join(', ')}`);
      } else if (effectiveNode.sub_ata || effectiveNode.ata) {
        parts.push(`ATA ${effectiveNode.sub_ata || effectiveNode.ata}`);
      }
      if (zoneText) parts.push(zoneText);
      if (panelText) parts.push(`Panel ${panelText}`);
      if (effectiveNode.manuals) parts.push(`Manuals: ${effectiveNode.manuals}`);
    } else if (viaInfo) {
      parts.push('Intermediate Disconnect Connector (AWL Via)');
      const atas = Array.from(viaInfo.atas).sort();
      if (atas.length > 0) parts.push(`ATA ${atas.slice(0, 6).join(', ')}`);
    }
    parts.push(`${catalog.entries.length.toLocaleString()} dây trong AWL`);
    return parts.join(' · ');
  }, [effectiveNode, viaInfo, zoneText, panelText, catalog.entries.length]);

  return (
    <div className="flex flex-col h-full bg-slate-50 text-slate-950 overflow-hidden">
      {/* ==================== STEP 2 FULL ASM / AWM / AWL FIN DOSSIER ==================== */}
      <div className="shrink-0 px-5 py-3.5 bg-white border-b border-slate-300 space-y-3">
        {/* Title Row */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h1 className="text-xl font-mono font-extrabold text-sky-800 tracking-tight">
                {selectedFin}
              </h1>
              <span className="text-base font-bold text-slate-950">
                {node?.name || (viaInfo ? `Disconnect Connector ${selectedFin}` : 'Equipment FIN')}
              </span>
              {catalog.resolvedFromParent && (
                <button
                  type="button"
                  onClick={() => onJumpToFin(catalog.resolvedFromParent!.parentFin)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-sky-600 bg-sky-50 hover:bg-sky-100 text-xs font-mono font-bold text-sky-900 transition-colors"
                >
                  <CornerUpLeft className="w-3.5 h-3.5" />
                  Thuộc thiết bị {catalog.resolvedFromParent.parentFin} (Plug{' '}
                  {catalog.resolvedFromParent.plugSuffix})
                </button>
              )}
            </div>
            {/* Unboxed strong-contrast metadata line */}
            <div className="text-xs font-mono font-semibold text-slate-700">{metadataLine}</div>
          </div>

          {/* Copyable AIPC PNR Box */}
          <div className="flex items-center gap-2 bg-slate-100 border border-slate-300 rounded px-3 py-1.5 text-xs font-mono shrink-0">
            <span className="text-slate-700 font-bold">AIPC PNR:</span>
            <span className="text-slate-950 font-bold">{displayPnr}</span>
            {isMeaningfulPnr(displayPnr) && (
              <button
                type="button"
                onClick={() => handleCopy('PNR', node?.pnr || parentNode?.pnr || '')}
                title="Copy PNR"
                className="text-slate-600 hover:text-slate-950 ml-0.5"
              >
                {copiedKey === 'PNR' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Rich eDOC ASM / AWM / AWL Summary Bar (Real JSON Fields Only) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-300 border border-slate-300 rounded overflow-hidden text-xs">
          {/* 1. ASM Power & Bus */}
          <div className="bg-slate-50 px-3 py-2 space-y-0.5">
            <div className="text-[11px] font-mono font-bold text-slate-700 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              ASM NGUỒN / BUS ĐIỆN
            </div>
            <div className="font-mono font-bold text-slate-950 break-words">
              {displayPower || 'Xem chi tiết ASM / AWM'}
            </div>
          </div>

          {/* 2. AWL Connectors & Mounts (Sub-FINs) */}
          <div className="bg-slate-50 px-3 py-2 space-y-0.5">
            <div className="text-[11px] font-mono font-bold text-slate-700 flex items-center gap-1.5">
              <Cable className="w-3.5 h-3.5 text-sky-700 shrink-0" />
              AWL GIẮC CẮM &amp; MOUNT LIÊN QUAN
            </div>
            <div className="font-mono text-slate-950 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {associatedSubFins.length > 0 ? (
                associatedSubFins.map((sf) => (
                  <button
                    key={sf.fin}
                    type="button"
                    onClick={() => onJumpToFin(sf.fin)}
                    title={`${sf.name}${isMeaningfulPnr(sf.pnr) ? ` · PNR: ${sf.pnr}` : ''}`}
                    className="font-bold text-sky-800 hover:underline"
                  >
                    {sf.fin}
                    <span className="font-semibold text-slate-700 ml-0.5">
                      ({sf.name.includes('MOUNT') ? 'Mount' : 'Conn'})
                    </span>
                  </button>
                ))
              ) : catalog.resolvedFromParent ? (
                <button
                  type="button"
                  onClick={() => onJumpToFin(catalog.resolvedFromParent!.parentFin)}
                  className="font-bold text-sky-800 hover:underline"
                >
                  {catalog.resolvedFromParent.parentFin} (Equipment chính)
                </button>
              ) : (
                <span className="font-semibold text-slate-700">
                  Plugs: {catalog.plugs.join(', ') || '—'}
                </span>
              )}
            </div>
          </div>

          {/* 3. AWM Bundles & Wire Types */}
          <div className="bg-slate-50 px-3 py-2 space-y-0.5">
            <div className="text-[11px] font-mono font-bold text-slate-700">
              AWM BUNDLE &amp; LOẠI DÂY
            </div>
            <div className="font-mono font-bold text-slate-950 truncate" title={catalog.bundles.join(', ')}>
              {catalog.bundles.length > 0
                ? `Bundle: ${catalog.bundles.slice(0, 3).join(', ')}${
                    catalog.bundles.length > 3 ? ` +${catalog.bundles.length - 3}` : ''
                  }`
                : 'Bundle: Theo AWL'}
            </div>
            <div className="font-mono text-[11px] font-semibold text-slate-700 truncate">
              Loại dây: {catalog.wireTypes.join(', ') || '—'}
            </div>
          </div>

          {/* 4. ASM Signal Protocol / Manuals */}
          <div className="bg-slate-50 px-3 py-2 space-y-0.5">
            <div className="text-[11px] font-mono font-bold text-slate-700 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-slate-700 shrink-0" />
              TÀI LIỆU &amp; TÍN HIỆU (ASM)
            </div>
            <div className="font-mono font-bold text-slate-950 truncate">
              {catalog.protocols.slice(0, 2).join(' · ') || 'Discrete / Signal'}
            </div>
            <div className="font-mono text-[11px] font-semibold text-slate-700 truncate">
              {effectiveNode?.manuals || 'AWL / AWM / ASM'} · {catalog.partners.length} đầu nối
            </div>
          </div>
        </div>

        {/* Functional AMM / ASM System Description (when available in json.gz) */}
        {functionalDescription && (
          <div className="text-xs text-slate-800 font-medium leading-relaxed bg-slate-50 border border-slate-200 rounded px-3 py-1.5">
            <span className="font-mono font-bold text-slate-950 mr-1.5">AMM / ASM:</span>
            {functionalDescription}
          </div>
        )}

        {/* Plug / Receptacle Segmented Filter */}
        {catalog.plugs.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[11px] font-mono font-bold text-slate-800 shrink-0 mr-1">
              PLUG / RECEPTACLE:
            </span>
            <button
              type="button"
              onClick={() => setSelectedPlug('ALL')}
              className={`px-2.5 py-1 rounded border text-xs font-mono whitespace-nowrap transition-colors ${
                selectedPlug === 'ALL'
                  ? 'bg-sky-700 border-sky-700 text-white font-bold'
                  : 'bg-white border-slate-300 text-slate-900 font-semibold hover:border-slate-500'
              }`}
            >
              Tất cả ({catalog.entries.length})
            </button>
            {catalog.plugs.slice(0, 16).map((plug) => {
              const count = catalog.entries.filter((e) => e.localPlug === plug).length;
              return (
                <button
                  key={plug}
                  type="button"
                  onClick={() => setSelectedPlug(plug)}
                  className={`px-2.5 py-1 rounded border text-xs font-mono whitespace-nowrap transition-colors ${
                    selectedPlug === plug
                      ? 'bg-sky-700 border-sky-700 text-white font-bold'
                      : 'bg-white border-slate-300 text-slate-900 font-semibold hover:border-slate-500'
                  }`}
                >
                  {plug} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Inline Wire Table Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-700 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={wireFilterQuery}
              onChange={(e) => setWireFilterQuery(e.target.value)}
              placeholder="Lọc số dây (33487009), Pin (A/7), màu lõi (Blue), Bundle, giắc via, Partner FIN..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-400 focus:border-sky-700 rounded text-xs font-mono font-medium text-slate-950 placeholder-slate-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Lọc thiết bị đầu bên kia"
            value={selectedPartner}
            onChange={(e) => setSelectedPartner(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-400 focus:border-sky-700 rounded text-xs font-mono font-semibold text-slate-950 max-w-[240px] focus:outline-none"
          >
            <option value="ALL">Đầu nối bên kia ({catalog.partners.length})</option>
            {catalog.partners.slice(0, 100).map((p) => (
              <option key={p.fin} value={p.fin}>
                {p.fin} — {p.name} ({p.count})
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc loại dây"
            value={selectedWireType}
            onChange={(e) => setSelectedWireType(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-400 focus:border-sky-700 rounded text-xs font-mono font-semibold text-slate-950 focus:outline-none"
          >
            <option value="ALL">Loại dây ({catalog.wireTypes.length})</option>
            {catalog.wireTypes.map((wt) => (
              <option key={wt} value={wt}>
                {wt}
              </option>
            ))}
          </select>

          {catalog.bundles.length > 0 && (
            <select
              aria-label="Lọc theo Bundle AWM"
              value={selectedBundle}
              onChange={(e) => setSelectedBundle(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-400 focus:border-sky-700 rounded text-xs font-mono font-semibold text-slate-950 focus:outline-none"
            >
              <option value="ALL">Tất cả Bundle ({catalog.bundles.length})</option>
              {catalog.bundles.map((b) => (
                <option key={b} value={b}>
                  Bundle {b}
                </option>
              ))}
            </select>
          )}

          <span className="text-xs font-mono font-bold text-slate-800 ml-auto">
            Hiển thị {visibleEntries.length} / {filteredEntries.length} dây
          </span>
        </div>
      </div>

      {/* ==================== FULL-WIDTH ASM / AWM / AWL WIRE TABLE ==================== */}
      <div className="flex-1 overflow-auto min-h-0 bg-white">
        {filteredEntries.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-700">
            <p className="text-sm font-bold text-slate-950">
              Không tìm thấy đường dây phù hợp cho {selectedFin}
            </p>
            <p className="text-xs font-medium mt-1">
              Thử xóa bộ lọc Plug, Partner FIN, Bundle hoặc từ khóa tìm kiếm ở thanh trên.
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-slate-200 border-b border-slate-300 text-[11px] font-mono font-bold text-slate-900 uppercase tracking-wider">
              <tr>
                <th className="w-10 px-3 py-2.5 text-center" title="Thêm vào De-pin Checklist">
                  <ListChecks className="w-3.5 h-3.5 mx-auto text-slate-800" />
                </th>
                <th className="px-3 py-2.5">Wire # / Chiều</th>
                <th className="px-3 py-2.5">AWL Loại dây · Màu lõi · Wire PN</th>
                <th className="px-3 py-2.5">Plug / Pin ({catalog.resolvedFromParent ? catalog.resolvedFromParent.parentFin : selectedFin})</th>
                <th className="px-3 py-2.5">AWM Bundle &amp; Tín hiệu (ASM)</th>
                <th className="px-3 py-2.5">Đường đi (Via → Remote FIN / Vị trí)</th>
                <th className="px-3 py-2.5">Contact PN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs font-mono">
              {visibleEntries.map((wire) => {
                const isSelected = activeWire?.uid === wire.uid;
                const isChecked = checklistUids.has(wire.uid);
                const colorHex = wire.wireColorSuffix
                  ? COLOR_DOT_HEX[wire.wireColorSuffix]
                  : undefined;

                return (
                  <tr
                    key={wire.uid}
                    onClick={() => onSelectWire(wire)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-sky-50' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    {/* Checklist Checkbox */}
                    <td
                      className="px-3 py-2.5 text-center align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleChecklistWire(wire)}
                        aria-label={`Chọn dây ${wire.wireNumber} vào De-pin Checklist`}
                        className="w-4 h-4 accent-sky-700 cursor-pointer"
                      />
                    </td>

                    {/* Wire # & Direction */}
                    <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                      <div className="font-bold text-slate-950">{wire.wireNumber}</div>
                      <div className="text-[11px] font-semibold text-slate-700">
                        {wire.direction}
                        {wire.isShield ? ' · SHIELD' : ''}
                      </div>
                    </td>

                    {/* Wire Type, Core Color & Verified Wire PN / Gauge (if exported in JSON) */}
                    <td className="px-3 py-2.5 align-middle">
                      <div className="flex items-center gap-1.5 flex-wrap text-slate-950">
                        <span className="font-bold text-sky-800">
                          {wire.wireType}
                          {wire.wireColorSuffix ? `/${wire.wireColorSuffix}` : ''}
                        </span>
                        {colorHex && (
                          <span
                            className="w-2.5 h-2.5 rounded-xs border border-slate-600 inline-block shrink-0"
                            style={{ backgroundColor: colorHex }}
                            title={wire.wireColorLabel}
                          />
                        )}
                        {wire.wireColorLabel && (
                          <span className="text-[11px] font-semibold text-slate-800">
                            {wire.wireColorLabel}
                          </span>
                        )}
                        {wire.gaugeAwg && (
                          <>
                            <span className="text-slate-500">·</span>
                            <span className="font-bold text-slate-950">{wire.gaugeAwg}</span>
                          </>
                        )}
                      </div>
                      <div
                        className="text-[11px] font-medium text-slate-700 truncate max-w-[270px]"
                        title={wire.wirePn || 'Chưa xuất cột Wire PN từ .db3'}
                      >
                        {wire.wirePn ? (
                          <span className="font-bold text-slate-900">
                            PN: {wire.wirePn}
                            {wire.wireLength ? ` · ${wire.wireLength}` : ''}
                            {wire.wireRoute ? ` · Route ${wire.wireRoute}` : ''}
                          </span>
                        ) : (
                          <span className="text-slate-600 italic">
                            Wire PN / Gauge: chưa có trong JSON
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Local Plug / Pin + Associated Connector FIN */}
                    <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                      <div>
                        <span className="font-bold text-slate-800">{wire.localPlug}</span>
                        <span className="text-slate-500 mx-1">/</span>
                        <span className="text-amber-800 font-extrabold text-[13px]">
                          {wire.localPin}
                        </span>
                      </div>
                      {wire.localConnectorFin && (
                        <div className="text-[11px] font-semibold text-slate-700">
                          Giắc: {wire.localConnectorFin}
                        </div>
                      )}
                    </td>

                    {/* AWM Bundle + ASM Signal Rate / Diagram Ref */}
                    <td className="px-3 py-2.5 align-middle">
                      <div className="font-bold text-slate-900">
                        {wire.diagramRef
                          ? wire.diagramRef
                          : wire.bundle
                          ? `Bundle ${wire.bundle}`
                          : `ATA ${wire.subAta || wire.ataChapters[0] || '—'}`}
                      </div>
                      <div
                        className="text-[11px] font-medium text-slate-700 truncate max-w-[220px]"
                        title={wire.signalRate || wire.protocol || ''}
                      >
                        {wire.signalRate || wire.protocol || 'Standard Signal'}
                      </div>
                    </td>

                    {/* Via Disconnects -> Remote FIN, Pin & Location */}
                    <td className="px-3 py-2.5 align-middle">
                      <div className="flex items-center flex-wrap gap-1 text-slate-950">
                        {wire.viaPath.length > 0 && (
                          <>
                            <span className="text-slate-600 font-semibold text-[11px]">via</span>
                            {wire.viaPath.slice(0, 4).map((stop, idx) => (
                              <React.Fragment key={`${stop}-${idx}`}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (canJumpTo(stop)) onJumpToFin(stop);
                                  }}
                                  className="text-sky-800 hover:underline font-bold"
                                  title={`Mở giắc trung gian ${stop}`}
                                >
                                  {stop}
                                </button>
                                {idx < Math.min(wire.viaPath.length, 4) - 1 && (
                                  <span className="text-slate-600 font-bold">→</span>
                                )}
                              </React.Fragment>
                            ))}
                            {wire.viaPath.length > 4 && (
                              <span className="text-slate-700 font-semibold text-[11px]">
                                +{wire.viaPath.length - 4}
                              </span>
                            )}
                            <ArrowRight className="w-3.5 h-3.5 text-slate-700 shrink-0 mx-0.5" />
                          </>
                        )}

                        {canJumpTo(wire.remoteFin) ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onJumpToFin(wire.remoteFin);
                            }}
                            className="font-extrabold text-slate-950 hover:text-sky-800 hover:underline"
                          >
                            {wire.remoteFin}
                          </button>
                        ) : (
                          <span className="font-extrabold text-slate-950">{wire.remoteFin}</span>
                        )}
                        <span className="text-amber-800 font-bold">[{wire.remotePin}]</span>
                        {wire.remoteConnectorFin && (
                          <span className="text-[11px] font-semibold text-slate-700">
                            ({wire.remoteConnectorFin})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-medium text-slate-700 font-sans truncate max-w-[360px]">
                        {wire.remoteName}
                        {wire.remoteZone ? ` · ${wire.remoteZone}` : ''}
                        {wire.remotePanel ? ` · ${wire.remotePanel}` : ''}
                      </div>
                    </td>

                    {/* Contact PN (STRICTLY from eDOC JSON — never fabricated) */}
                    <td
                      className="px-3 py-2.5 align-middle whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {wire.contactPn ? (
                        <button
                          type="button"
                          onClick={() => onOpenEspmForContact(wire.contactPn!, wire)}
                          title="Mở Tab 3 để tra Tool ESPM cho Contact PN này"
                          className="group text-left px-2.5 py-1 rounded border border-sky-600 bg-sky-50 hover:bg-sky-100 transition-colors"
                        >
                          <div className="flex items-center gap-1.5 text-sky-900 font-bold">
                            <span>{wire.contactPn}</span>
                            <Wrench className="w-3 h-3" />
                          </div>
                          <div className="text-[10px] font-bold text-slate-800">
                            Std: {decodeContactPartNumber(wire.contactPn).standardPn} · eDOC
                          </div>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenEspmForContact('', wire)}
                          title="File json.gz hiện chưa có cột Contact PN từ .db3 — bấm để nhập mã Contact từ AWL sang tra ESPM"
                          className="text-left px-2.5 py-1 rounded border border-slate-300 hover:border-sky-700 bg-slate-50 hover:bg-sky-50 transition-colors"
                        >
                          <div className="text-[11px] font-semibold text-slate-700 italic">
                            Chưa có trong JSON
                          </div>
                          <div className="text-[10px] font-bold text-sky-800 flex items-center gap-1">
                            <Wrench className="w-3 h-3" />
                            Nhập PN tra ESPM
                          </div>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {/* Load more pagination button */}
        {visibleLimit < filteredEntries.length && (
          <div className="p-3 text-center border-t border-slate-300 bg-slate-50">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
              className="px-4 py-1.5 rounded border border-slate-400 bg-white hover:bg-slate-100 text-xs font-mono font-bold text-sky-800 transition-colors"
            >
              Tải thêm {Math.min(PAGE_SIZE, filteredEntries.length - visibleLimit)} dây (còn{' '}
              {(filteredEntries.length - visibleLimit).toLocaleString()} dây)
            </button>
          </div>
        )}
      </div>

      {/* ==================== BOTTOM ASM / AWM / AWL SELECTED WIRE DETAIL PANEL ==================== */}
      {activeWire && (
        <div className="shrink-0 px-5 py-3 bg-slate-100 border-t border-slate-300 space-y-2.5">
          {/* Linear Wire Trace Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs font-mono">
              {/* Local Endpoint */}
              <div className="shrink-0 px-2.5 py-1.5 rounded bg-white border-2 border-sky-700">
                <div className="font-extrabold text-sky-800">
                  {activeWire.localFin}
                  {activeWire.localConnectorFin ? ` (${activeWire.localConnectorFin})` : ''}
                </div>
                <div className="text-[11px] text-amber-800 font-bold">
                  {activeWire.localPlug} / Pin {activeWire.localPin}
                  {activeWire.contactPn ? ` · ${activeWire.contactPn}` : ''}
                </div>
              </div>

              {/* Intermediate Disconnects */}
              {activeWire.viaPath.map((stop, idx) => {
                const stopNode = indexes.nodeMap.get(stop);
                const jumpable = canJumpTo(stop);
                const stopZone = formatAirbusZone(stopNode?.zone);
                const stopPanel =
                  stopNode?.panel && stopNode.panel !== 'N/A' ? stopNode.panel : '';
                return (
                  <React.Fragment key={`${stop}-${idx}`}>
                    <ChevronRight className="w-4 h-4 text-slate-700 shrink-0" />
                    <button
                      type="button"
                      disabled={!jumpable}
                      onClick={() => jumpable && onJumpToFin(stop)}
                      className={`shrink-0 px-2.5 py-1.5 rounded border text-left transition-colors ${
                        jumpable
                          ? 'bg-white border-slate-400 hover:border-sky-700 cursor-pointer'
                          : 'bg-white border-slate-300 cursor-default'
                      }`}
                    >
                      <div className="font-bold text-slate-950">{stop}</div>
                      <div className="text-[11px] font-semibold text-slate-700">
                        {[stopZone, stopPanel].filter(Boolean).join(' · ') || 'Disconnect'}
                      </div>
                    </button>
                  </React.Fragment>
                );
              })}

              <ChevronRight className="w-4 h-4 text-slate-700 shrink-0" />

              {/* Remote Endpoint */}
              <button
                type="button"
                disabled={!canJumpTo(activeWire.remoteFin)}
                onClick={() => canJumpTo(activeWire.remoteFin) && onJumpToFin(activeWire.remoteFin)}
                className={`shrink-0 px-2.5 py-1.5 rounded border text-left transition-colors ${
                  canJumpTo(activeWire.remoteFin)
                    ? 'bg-white border-slate-400 hover:border-sky-700 cursor-pointer'
                    : 'bg-white border-slate-300 cursor-default'
                }`}
              >
                <div className="font-extrabold text-slate-950">
                  {activeWire.remoteFin}
                  {activeWire.remoteConnectorFin ? ` (${activeWire.remoteConnectorFin})` : ''}
                </div>
                <div className="text-[11px] font-bold text-slate-700">
                  Pin {activeWire.remotePin}
                  {activeWire.remoteContactPn ? ` · ${activeWire.remoteContactPn}` : ''}
                </div>
              </button>
            </div>

            {/* Action Buttons: Copy Raw eDOC Line + Open Tab 3 ESPM */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy('RAW_WIRE', activeWire.rawLine)}
                className="px-2.5 py-1.5 rounded border border-slate-400 bg-white hover:bg-slate-50 text-xs font-mono font-bold text-slate-900 flex items-center gap-1.5 transition-colors"
              >
                {copiedKey === 'RAW_WIRE' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    Đã copy AWL
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-700" />
                    Copy dòng AWL
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onOpenEspmForContact(activeWire.contactPn || '', activeWire)}
                className="px-3 py-1.5 rounded bg-sky-700 hover:bg-sky-800 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
              >
                <Wrench className="w-3.5 h-3.5" />
                {activeWire.contactPn
                  ? `Tra ESPM (${decodeContactPartNumber(activeWire.contactPn).standardPn})`
                  : 'Mở Tab 3 nhập Contact PN'}
              </button>
            </div>
          </div>

          {/* 3-Column Rich ASM / AWM / AWL Specification Strip from json.gz */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-slate-300 border border-slate-300 rounded overflow-hidden text-xs font-mono">
            <div className="bg-white px-3 py-2 space-y-0.5">
              <div className="text-[11px] font-bold text-slate-700">
                AWL CHI TIẾT DÂY (TỪ JSON eDOC)
              </div>
              <div className="text-slate-950 font-bold">
                {activeWire.wireNumber} · {activeWire.wireType}
                {activeWire.wireColorSuffix ? `/${activeWire.wireColorSuffix}` : ''}{' '}
                {activeWire.wireColorLabel ? `(${activeWire.wireColorLabel})` : ''}
              </div>
              <div className="text-[11px] font-semibold text-slate-800">
                {activeWire.wirePn || activeWire.gaugeAwg || activeWire.wireLength
                  ? [
                      activeWire.wirePn ? `Wire PN: ${activeWire.wirePn}` : null,
                      activeWire.gaugeAwg ? activeWire.gaugeAwg : null,
                      activeWire.wireLength ? `Len: ${activeWire.wireLength}` : null,
                      activeWire.wireRoute ? `Route: ${activeWire.wireRoute}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : 'File v3.json.gz chưa xuất Wire PN / Gauge / Length / Contact PN từ .db3'}
              </div>
            </div>

            <div className="bg-white px-3 py-2 space-y-0.5">
              <div className="text-[11px] font-bold text-slate-700">
                AWM TUYẾN BÓ DÂY &amp; GHI CHÚ eDOC
              </div>
              <div className="text-slate-950 font-bold">
                Edge {activeWire.linkId} · ATA {activeWire.subAta || activeWire.ataChapters.join(', ')}
                {activeWire.diagramRef ? ` · ${activeWire.diagramRef}` : ''}
                {activeWire.bundle ? ` · Bundle ${activeWire.bundle}` : ''}
              </div>
              <div
                className="text-[11px] font-semibold text-slate-800 truncate"
                title={activeWire.edgeNotes || activeWire.rawLine}
              >
                {activeWire.edgeNotes || activeWire.rawLine}
              </div>
            </div>

            <div className="bg-white px-3 py-2 space-y-0.5">
              <div className="text-[11px] font-bold text-slate-700">
                ASM TÍN HIỆU &amp; NGUỒN ĐẦU XA
              </div>
              <div className="text-slate-950 font-bold truncate">
                {activeWire.signalRate || activeWire.protocol || 'Standard Signal'} · {activeWire.direction}
              </div>
              <div className="text-[11px] font-semibold text-slate-800 truncate">
                {activeWire.remotePower
                  ? `Nguồn ${activeWire.remoteFin}: ${activeWire.remotePower}`
                  : `Raw: ${activeWire.rawLine}`}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
