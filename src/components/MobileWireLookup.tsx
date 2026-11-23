import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Plane,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { AvionicsNode, ParsedWireEntry } from '../types/avionics';
import { AircraftFleetEntry } from '../config/aircraftFleet';
import {
  WorkbenchIndexes,
  buildWireCatalogForFin,
  formatAirbusZone,
  isMeaningfulPnr,
} from '../utils/wireCatalogEngine';

interface MobileWireLookupProps {
  fleet: AircraftFleetEntry[];
  selectedAircraft: AircraftFleetEntry;
  loadedDatasetFsn: number;
  hasDataForSelectedAircraft: boolean;
  onSelectAircraft: (aircraftId: string) => void;
  onAddCustomAircraft: (entry: Omit<AircraftFleetEntry, 'id' | 'isCustom'>) => void;
  onDeleteCustomAircraft: (aircraftId: string) => void;
  onOpenDataSource: () => void;
  indexes: WorkbenchIndexes;
  allNodes: AvionicsNode[];
  selectedFin: string;
  onSelectFin: (fin: string) => void;
  onOpenEspmForWire: (contactPn: string, wire: ParsedWireEntry) => void;
}

const PAGE_SIZE = 100;

const COLOR_SWATCH: Record<string, { hex: string; short: string }> = {
  B: { hex: '#2563eb', short: 'Blue' },
  R: { hex: '#dc2626', short: 'Red' },
  Y: { hex: '#eab308', short: 'Yellow' },
  G: { hex: '#16a34a', short: 'Green' },
  W: { hex: '#ffffff', short: 'White' },
  O: { hex: '#ea580c', short: 'Orange' },
  K: { hex: '#0f172a', short: 'Black' },
  N: { hex: '#78350f', short: 'Brown' },
  V: { hex: '#7c3aed', short: 'Violet' },
  S: { hex: '#64748b', short: 'Slate' },
};

const QUICK_DEFAULT_FINS = ['17LV', '15LV', '1CA1', '1WT1', '1FP1', '83VC'];

export const MobileWireLookup: React.FC<MobileWireLookupProps> = ({
  fleet,
  selectedAircraft,
  loadedDatasetFsn,
  hasDataForSelectedAircraft,
  onSelectAircraft,
  onAddCustomAircraft,
  onDeleteCustomAircraft,
  onOpenDataSource,
  indexes,
  allNodes,
  selectedFin,
  onSelectFin,
  onOpenEspmForWire,
}) => {
  const [finInput, setFinInput] = useState<string>(selectedFin);
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [recentFins, setRecentFins] = useState<string[]>([]);
  const [selectedPlug, setSelectedPlug] = useState<string>('ALL');
  const [tableFilter, setTableFilter] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [detailWire, setDetailWire] = useState<ParsedWireEntry | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Fleet manager bottom sheet
  const [isFleetSheetOpen, setIsFleetSheetOpen] = useState<boolean>(false);
  const [newTailReg, setNewTailReg] = useState<string>('');
  const [newModel, setNewModel] = useState<string>('A320-214');
  const [newFsn, setNewFsn] = useState<string>(String(loadedDatasetFsn || 321));
  const [fleetFormError, setFleetFormError] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFinInput(selectedFin);
    setSelectedPlug('ALL');
    setTableFilter('');
    setVisibleLimit(PAGE_SIZE);
    setDetailWire(null);
  }, [selectedFin]);

  // Close autocomplete when tapping outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  // Unified searchable directory (all equipment/connector nodes + via-only disconnects)
  const searchableFins = useMemo(() => {
    const list: { fin: string; name: string; wireCount: number; ata: string }[] = [];
    for (const node of allNodes) {
      const parentRef = indexes.parentBySubConnector.get(node.fin);
      const direct = indexes.totalWiresByNode.get(node.id) || 0;
      const count =
        direct === 0 && parentRef
          ? indexes.totalWiresByNode.get(parentRef.parentFin) || 0
          : direct;
      list.push({
        fin: node.fin,
        name: node.name,
        wireCount: count,
        ata: node.ata || '',
      });
    }
    for (const [viaFin, viaInfo] of indexes.viaConnectorMap.entries()) {
      if (indexes.nodeMap.has(viaFin)) continue;
      list.push({
        fin: viaFin,
        name: `Disconnect Connector (${viaFin})`,
        wireCount: viaInfo.wireCount,
        ata: Array.from(viaInfo.atas)[0] || '',
      });
    }
    return list;
  }, [allNodes, indexes]);

  // Live autocomplete matches for the FIN input
  const suggestions = useMemo(() => {
    const q = finInput.trim().toUpperCase();
    if (!q) {
      return searchableFins
        .slice()
        .sort((a, b) => b.wireCount - a.wireCount)
        .slice(0, 10);
    }
    const scored: { item: (typeof searchableFins)[number]; score: number }[] = [];
    for (const item of searchableFins) {
      const finUp = item.fin.toUpperCase();
      const nameUp = item.name.toUpperCase();
      let score = 0;
      if (finUp === q) score = 3000;
      else if (finUp.startsWith(q)) score = 1800;
      else if (finUp.includes(q)) score = 900;
      else if (nameUp.includes(q)) score = 300;
      if (score > 0) {
        scored.push({ item, score: score + Math.min(200, item.wireCount / 5) });
      }
    }
    scored.sort((a, b) => b.score - a.score || a.item.fin.localeCompare(b.item.fin));
    return scored.slice(0, 12).map((s) => s.item);
  }, [finInput, searchableFins]);

  const commitFin = (rawFin: string) => {
    const clean = rawFin.trim().toUpperCase();
    if (!clean) return;
    setIsDropdownOpen(false);
    inputRef.current?.blur();
    onSelectFin(clean);
    setRecentFins((prev) => [clean, ...prev.filter((f) => f !== clean)].slice(0, 6));
  };

  const handleSubmitFin = (e: React.FormEvent) => {
    e.preventDefault();
    const q = finInput.trim().toUpperCase();
    if (!q) return;
    const exact = searchableFins.find((s) => s.fin.toUpperCase() === q);
    if (exact) {
      commitFin(exact.fin);
    } else if (suggestions.length > 0) {
      commitFin(suggestions[0].fin);
    } else {
      commitFin(q);
    }
  };

  const quickChips = useMemo(() => {
    const merged = [...recentFins];
    for (const f of QUICK_DEFAULT_FINS) {
      if (
        !merged.includes(f) &&
        (indexes.nodeMap.has(f) || indexes.viaConnectorMap.has(f))
      ) {
        merged.push(f);
      }
    }
    return merged.slice(0, 6);
  }, [recentFins, indexes]);

  const activeNode = indexes.nodeMap.get(selectedFin);
  const catalog = useMemo(
    () => buildWireCatalogForFin(selectedFin, indexes),
    [selectedFin, indexes]
  );
  const parentNode = catalog.resolvedFromParent
    ? indexes.nodeMap.get(catalog.resolvedFromParent.parentFin)
    : undefined;
  const effectiveNode = activeNode || parentNode;

  const filteredWires = useMemo(() => {
    const q = tableFilter.trim().toLowerCase().replace(/-/g, '');
    return catalog.entries.filter((w) => {
      if (selectedPlug !== 'ALL' && w.localPlug !== selectedPlug) return false;
      if (!q) return true;
      const hay = [
        w.wireNumber.replace(/-/g, ''),
        w.wireNumber,
        w.wireType,
        w.wireColorSuffix || '',
        w.wireColorLabel || '',
        w.fromFin,
        w.fromConnector,
        w.fromPin,
        w.toFin,
        w.toConnector,
        w.toPin,
        w.viaPath.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [catalog.entries, selectedPlug, tableFilter]);

  const visibleWires = filteredWires.slice(0, visibleLimit);

  const canJumpTo = (fin: string) =>
    Boolean(fin && (indexes.nodeMap.has(fin) || indexes.viaConnectorMap.has(fin)));

  const handleCopyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  const handleSaveNewAircraft = (e: React.FormEvent) => {
    e.preventDefault();
    const tail = newTailReg.trim().toUpperCase();
    const fsnNum = Number(newFsn.trim());
    if (!tail) {
      setFleetFormError('Vui lòng nhập số hiệu tàu bay (VD: VN-A588).');
      return;
    }
    if (!Number.isFinite(fsnNum) || fsnNum <= 0) {
      setFleetFormError('Số FSN phải là số nguyên dương (VD: 321).');
      return;
    }
    setFleetFormError(null);
    onAddCustomAircraft({
      tailReg: tail,
      model: newModel.trim() || 'A320',
      fsn: Math.floor(fsnNum),
    });
    setNewTailReg('');
    setIsFleetSheetOpen(false);
  };

  const zoneText = formatAirbusZone(effectiveNode?.zone);
  const pnrText = isMeaningfulPnr(effectiveNode?.pnr) ? effectiveNode!.pnr! : '';

  const searchedBaseFin = catalog.resolvedFromParent
    ? catalog.resolvedFromParent.parentFin
    : selectedFin;

  return (
    <div className="w-full max-w-5xl mx-auto px-3 py-3 sm:px-5 sm:py-4 space-y-3 pb-10">
      {/* ==================== TOP CONTROL CARD: AIRCRAFT -> FSN + FIN INPUT ==================== */}
      <section className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 space-y-3">
        {/* Row 1: Aircraft Selector -> Auto FSN */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <label htmlFor="aircraft-select" className="flex items-center gap-1.5">
              <Plane className="w-3.5 h-3.5 text-sky-700" />
              Chọn tàu bay
            </label>
            <span className="font-mono text-slate-600">FSN tương ứng</span>
          </div>

          <div className="flex items-stretch gap-2">
            <select
              id="aircraft-select"
              value={selectedAircraft.id}
              onChange={(e) => onSelectAircraft(e.target.value)}
              className="flex-1 min-w-0 min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 focus:border-sky-700 focus:bg-white rounded-xl text-[15px] font-semibold text-slate-950 focus:outline-none truncate"
            >
              {fleet.map((ac) => (
                <option key={ac.id} value={ac.id}>
                  {ac.tailReg} · {ac.model}
                </option>
              ))}
            </select>

            <div
              className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-sky-50 border border-sky-300 flex items-center justify-center font-mono text-sm font-extrabold text-sky-900 whitespace-nowrap"
              title="Fleet Serial Number tương ứng tàu bay đã chọn"
            >
              FSN {selectedAircraft.fsn}
            </div>

            <button
              type="button"
              onClick={() => {
                setNewFsn(String(loadedDatasetFsn || selectedAircraft.fsn));
                setFleetFormError(null);
                setIsFleetSheetOpen(true);
              }}
              aria-label="Thêm hoặc quản lý số hiệu tàu bay"
              title="Thêm / quản lý tàu bay & FSN"
              className="shrink-0 min-w-[44px] min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-800 flex items-center justify-center transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Warning if selected aircraft's FSN does not match loaded JSON FSN */}
        {!hasDataForSelectedAircraft && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-amber-950">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  Chưa có file eDOC cho FSN {selectedAircraft.fsn}
                </div>
                <div className="text-amber-900 mt-0.5">
                  Hiện đang nạp dữ liệu của FSN {loadedDatasetFsn}. Nạp file JSON của FSN{' '}
                  {selectedAircraft.fsn} để tránh tra nhầm tàu bay.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenDataSource}
              className="shrink-0 px-3 py-2 min-h-[40px] rounded-lg bg-amber-800 text-white text-xs font-semibold whitespace-nowrap"
            >
              Nạp data
            </button>
          </div>
        )}

        {/* Row 2: Single FIN Search Input + Autocomplete */}
        <div ref={searchContainerRef} className="relative space-y-2">
          <form onSubmit={handleSubmitFin} className="relative flex items-center">
            <Search className="w-4 h-4 text-sky-700 absolute left-3.5 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              inputMode="text"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              value={finInput}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setFinInput(e.target.value.toUpperCase());
                setIsDropdownOpen(true);
              }}
              placeholder="Gõ số FIN (VD: 17LV, 15LV, 1WT1, 83VC)..."
              className="w-full h-12 pl-10 pr-24 bg-white border-2 border-slate-300 focus:border-sky-700 rounded-xl text-base font-mono font-bold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
            />
            {finInput && (
              <button
                type="button"
                onClick={() => {
                  setFinInput('');
                  setIsDropdownOpen(true);
                  inputRef.current?.focus();
                }}
                aria-label="Xóa ô FIN"
                className="absolute right-12 w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 h-9 px-3 rounded-lg bg-sky-700 hover:bg-sky-800 active:bg-sky-900 text-white text-xs font-bold whitespace-nowrap transition-colors"
            >
              Tra
            </button>
          </form>

          {/* Instant Autocomplete Suggestions */}
          {isDropdownOpen && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-[52px] z-30 bg-white border border-slate-300 rounded-xl shadow-lg max-h-[300px] overflow-y-auto divide-y divide-slate-200">
              {suggestions.map((s) => (
                <button
                  key={s.fin}
                  type="button"
                  onClick={() => commitFin(s.fin)}
                  className="w-full min-h-[48px] px-3.5 py-2.5 text-left hover:bg-sky-50 active:bg-sky-100 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-sm font-extrabold text-sky-800">
                      {s.fin}
                    </div>
                    <div className="text-xs font-medium text-slate-700 truncate">
                      {s.name}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-slate-600">
                    {s.wireCount} dây
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Quick-Tap FIN Shortcuts */}
          {quickChips.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="text-xs font-medium text-slate-600 shrink-0 mr-0.5">
                Nhanh:
              </span>
              {quickChips.map((fin) => {
                const active = selectedFin === fin;
                return (
                  <button
                    key={fin}
                    type="button"
                    onClick={() => commitFin(fin)}
                    className={`min-h-[36px] px-3 rounded-lg border text-xs font-mono font-bold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-sky-700 border-sky-700 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900 active:bg-slate-200'
                    }`}
                  >
                    {fin}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ==================== SELECTED FIN SUMMARY & COMPACT FILTERS ==================== */}
      <section className="space-y-2.5">
        <div className="px-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h1 className="text-lg font-mono font-extrabold text-sky-800">
                {selectedFin}
              </h1>
              <span className="text-sm font-bold text-slate-950">
                {activeNode?.name ||
                  (catalog.isViaDisconnectOnly
                    ? `Disconnect Connector ${selectedFin}`
                    : 'Không tìm thấy trong danh mục FIN')}
              </span>
            </div>
            <div className="text-xs font-mono text-slate-700 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
              {effectiveNode?.ata && <span>ATA {effectiveNode.sub_ata || effectiveNode.ata}</span>}
              {zoneText && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{zoneText}</span>
                </>
              )}
              {pnrText && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[220px]">PNR {pnrText}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-bold text-slate-950">
                {filteredWires.length.toLocaleString()} dây
              </span>
            </div>
          </div>
        </div>

        {/* Optional Plug filter + inline table filter when a FIN has multiple plugs or many wires */}
        {(catalog.plugs.length > 1 || catalog.entries.length > 12) && (
          <div className="space-y-2">
            {catalog.plugs.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedPlug('ALL')}
                  className={`min-h-[38px] px-3 rounded-lg border text-xs font-mono font-bold whitespace-nowrap shrink-0 transition-colors ${
                    selectedPlug === 'ALL'
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-300 text-slate-800'
                  }`}
                >
                  Tất cả ({catalog.entries.length})
                </button>
                {catalog.plugs.slice(0, 14).map((plug) => {
                  const cnt = catalog.entries.filter((e) => e.localPlug === plug).length;
                  return (
                    <button
                      key={plug}
                      type="button"
                      onClick={() => setSelectedPlug(plug)}
                      className={`min-h-[38px] px-3 rounded-lg border text-xs font-mono font-bold whitespace-nowrap shrink-0 transition-colors ${
                        selectedPlug === plug
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-300 text-slate-800'
                      }`}
                    >
                      Plug {plug} ({cnt})
                    </button>
                  );
                })}
              </div>
            )}

            {catalog.entries.length > 12 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={tableFilter}
                  onChange={(e) => setTableFilter(e.target.value)}
                  placeholder="Lọc nhanh số dây, pin, màu, FIN đầu kia..."
                  className="w-full h-11 pl-9 pr-9 bg-white border border-slate-300 focus:border-sky-700 rounded-xl text-sm font-mono text-slate-950 placeholder:font-sans placeholder:text-slate-500 focus:outline-none"
                />
                {tableFilter && (
                  <button
                    type="button"
                    onClick={() => setTableFilter('')}
                    aria-label="Xóa bộ lọc bảng"
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-slate-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== HORIZONTAL RESULT TABLE ==================== */}
        <div className="bg-white border border-slate-300 rounded-2xl overflow-hidden">
          {filteredWires.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-950">
                Không có dữ liệu dây cho FIN {selectedFin}
              </p>
              <p className="text-xs text-slate-600">
                Kiểm tra lại mã FIN hoặc xóa bộ lọc để xem toàn bộ danh sách dây.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left table-fixed sm:table-auto min-w-[350px]">
                <thead className="bg-slate-100 border-b border-slate-300 text-[11px] sm:text-xs font-semibold text-slate-800">
                  <tr>
                    <th className="w-[24%] sm:w-[22%] px-2.5 sm:px-3.5 py-2.5">
                      Wire #
                    </th>
                    <th className="w-[31%] sm:w-[32%] px-2 sm:px-3.5 py-2.5">
                      From
                      <span className="block text-[10px] font-normal text-slate-600">
                        FIN · Conn · Pin
                      </span>
                    </th>
                    <th className="w-[14%] sm:w-[14%] px-1.5 sm:px-3 py-2.5 text-center">
                      Color
                    </th>
                    <th className="w-[31%] sm:w-[32%] px-2 sm:px-3.5 py-2.5">
                      To
                      <span className="block text-[10px] font-normal text-slate-600">
                        FIN · Conn · Pin
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {visibleWires.map((wire) => {
                    const colorInfo = wire.wireColorSuffix
                      ? COLOR_SWATCH[wire.wireColorSuffix]
                      : undefined;
                    const isFromSearched =
                      wire.fromFin.toUpperCase() === searchedBaseFin.toUpperCase() ||
                      wire.fromConnector.toUpperCase() === selectedFin.toUpperCase();
                    const isToSearched =
                      wire.toFin.toUpperCase() === searchedBaseFin.toUpperCase() ||
                      wire.toConnector.toUpperCase() === selectedFin.toUpperCase();

                    return (
                      <tr
                        key={wire.uid}
                        onClick={() => setDetailWire(wire)}
                        className="bg-white hover:bg-slate-50 active:bg-sky-50 cursor-pointer transition-colors"
                      >
                        {/* 1. Wire Number */}
                        <td className="px-2.5 sm:px-3.5 py-3 align-top">
                          <div className="text-xs sm:text-[13px] font-extrabold text-slate-950 break-all leading-tight">
                            {wire.wireNumber}
                          </div>
                          <div className="text-[10px] sm:text-[11px] font-semibold text-slate-600 mt-0.5">
                            {wire.wireType}
                            {wire.gaugeAwg ? ` · ${wire.gaugeAwg.replace('AWG ', '')}` : ''}
                          </div>
                        </td>

                        {/* 2. From: FIN, Connector, Pin */}
                        <td className="px-2 sm:px-3.5 py-3 align-top">
                          <div
                            className={`text-xs sm:text-[13px] font-extrabold leading-tight truncate ${
                              isFromSearched ? 'text-sky-800' : 'text-slate-950'
                            }`}
                          >
                            {wire.fromFin}
                          </div>
                          <div className="text-[11px] text-slate-700 font-semibold mt-0.5 leading-snug break-words">
                            <span>{wire.fromConnector}</span>
                            <span className="text-slate-400 mx-1">/</span>
                            <span className="text-amber-800 font-extrabold">
                              {wire.fromPin}
                            </span>
                          </div>
                        </td>

                        {/* 3. Color */}
                        <td className="px-1.5 sm:px-3 py-3 align-top text-center">
                          {wire.isShield ? (
                            <span className="text-[10px] sm:text-[11px] font-bold text-slate-700">
                              SHLD
                            </span>
                          ) : wire.wireColorSuffix ? (
                            <div className="inline-flex flex-col items-center justify-center gap-0.5">
                              <div className="inline-flex items-center gap-1">
                                <span
                                  className="w-3 h-3 rounded-xs border border-slate-500 inline-block shrink-0"
                                  style={{
                                    backgroundColor: colorInfo?.hex || '#cbd5e1',
                                  }}
                                />
                                <span className="text-xs font-extrabold text-slate-950">
                                  {wire.wireColorSuffix}
                                </span>
                              </div>
                              {colorInfo && (
                                <span className="text-[10px] font-sans font-medium text-slate-600 leading-none">
                                  {colorInfo.short}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        {/* 4. To: FIN, Connector, Pin */}
                        <td className="px-2 sm:px-3.5 py-3 align-top">
                          <div
                            className={`text-xs sm:text-[13px] font-extrabold leading-tight truncate ${
                              isToSearched ? 'text-sky-800' : 'text-slate-950'
                            }`}
                          >
                            {wire.toFin}
                          </div>
                          <div className="text-[11px] text-slate-700 font-semibold mt-0.5 leading-snug break-words">
                            <span>{wire.toConnector}</span>
                            <span className="text-slate-400 mx-1">/</span>
                            <span className="text-amber-800 font-extrabold">
                              {wire.toPin}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {visibleLimit < filteredWires.length && (
            <div className="p-3 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-mono font-bold text-sky-800 transition-colors"
              >
                Xem thêm {Math.min(PAGE_SIZE, filteredWires.length - visibleLimit)} dây (còn{' '}
                {(filteredWires.length - visibleLimit).toLocaleString()} dây)
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ==================== WIRE DETAIL BOTTOM SHEET ==================== */}
      {detailWire && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setDetailWire(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl max-h-[85dvh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab Handle */}
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-base font-extrabold text-slate-950">
                  Wire {detailWire.wireNumber}
                </div>
                <div className="text-xs font-mono text-slate-700 mt-0.5">
                  {detailWire.wireType}
                  {detailWire.wireColorSuffix ? `/${detailWire.wireColorSuffix}` : ''}
                  {detailWire.wireColorLabel ? ` · ${detailWire.wireColorLabel}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailWire(null)}
                aria-label="Đóng chi tiết dây"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
              {/* From & To Cards */}
              <div className="grid grid-cols-2 gap-2.5 font-mono">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-300 space-y-1">
                  <div className="text-[11px] font-sans font-semibold text-slate-600">
                    From
                  </div>
                  <button
                    type="button"
                    disabled={!canJumpTo(detailWire.fromFin)}
                    onClick={() => {
                      if (canJumpTo(detailWire.fromFin)) {
                        setDetailWire(null);
                        commitFin(detailWire.fromFin);
                      }
                    }}
                    className="text-sm font-extrabold text-sky-800 hover:underline text-left"
                  >
                    {detailWire.fromFin}
                  </button>
                  <div className="text-slate-800 font-semibold">
                    Conn: {detailWire.fromConnector}
                  </div>
                  <div className="text-amber-800 font-extrabold">
                    Pin: {detailWire.fromPin}
                  </div>
                  {detailWire.fromContactPn && (
                    <div className="text-[11px] text-slate-900 font-bold pt-1 border-t border-slate-200 break-all">
                      {detailWire.fromContactPn}
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-300 space-y-1">
                  <div className="text-[11px] font-sans font-semibold text-slate-600">
                    To
                  </div>
                  <button
                    type="button"
                    disabled={!canJumpTo(detailWire.toFin)}
                    onClick={() => {
                      if (canJumpTo(detailWire.toFin)) {
                        setDetailWire(null);
                        commitFin(detailWire.toFin);
                      }
                    }}
                    className="text-sm font-extrabold text-sky-800 hover:underline text-left"
                  >
                    {detailWire.toFin}
                  </button>
                  <div className="text-slate-800 font-semibold">
                    Conn: {detailWire.toConnector}
                  </div>
                  <div className="text-amber-800 font-extrabold">
                    Pin: {detailWire.toPin}
                  </div>
                  {detailWire.toContactPn && (
                    <div className="text-[11px] text-slate-900 font-bold pt-1 border-t border-slate-200 break-all">
                      {detailWire.toContactPn}
                    </div>
                  )}
                </div>
              </div>

              {/* Intermediate Via Disconnects */}
              {detailWire.viaPath.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-700">
                    Đi qua giắc trung gian (Via)
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono">
                    {detailWire.viaPath.map((stop, idx) => (
                      <React.Fragment key={`${stop}-${idx}`}>
                        <button
                          type="button"
                          onClick={() => {
                            if (canJumpTo(stop)) {
                              setDetailWire(null);
                              commitFin(stop);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 font-bold text-sky-800"
                        >
                          {stop}
                        </button>
                        {idx < detailWire.viaPath.length - 1 && (
                          <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {/* Technical Specs from JSON (real data only) */}
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 font-mono">
                <div className="px-3 py-2 flex justify-between gap-3">
                  <span className="font-sans text-slate-600">ATA / Edge</span>
                  <span className="font-bold text-slate-950 text-right">
                    ATA {detailWire.subAta || detailWire.ataChapters.join(', ') || '—'} ·{' '}
                    {detailWire.linkId}
                  </span>
                </div>
                {detailWire.bundle && (
                  <div className="px-3 py-2 flex justify-between gap-3">
                    <span className="font-sans text-slate-600">Bundle</span>
                    <span className="font-bold text-slate-950">{detailWire.bundle}</span>
                  </div>
                )}
                {detailWire.wirePn && (
                  <div className="px-3 py-2 flex justify-between gap-3">
                    <span className="font-sans text-slate-600">Wire PN</span>
                    <span className="font-bold text-slate-950">{detailWire.wirePn}</span>
                  </div>
                )}
                {detailWire.gaugeAwg && (
                  <div className="px-3 py-2 flex justify-between gap-3">
                    <span className="font-sans text-slate-600">Gauge</span>
                    <span className="font-bold text-slate-950">{detailWire.gaugeAwg}</span>
                  </div>
                )}
                {detailWire.wireLength && (
                  <div className="px-3 py-2 flex justify-between gap-3">
                    <span className="font-sans text-slate-600">Length</span>
                    <span className="font-bold text-slate-950">{detailWire.wireLength}</span>
                  </div>
                )}
                {detailWire.wireRoute && (
                  <div className="px-3 py-2 flex justify-between gap-3">
                    <span className="font-sans text-slate-600">Route</span>
                    <span className="font-bold text-slate-950">{detailWire.wireRoute}</span>
                  </div>
                )}
                {detailWire.diagramRef && (
                  <div className="px-3 py-2 flex justify-between gap-3">
                    <span className="font-sans text-slate-600">Diagram Ref.</span>
                    <span className="font-bold text-slate-950">{detailWire.diagramRef}</span>
                  </div>
                )}
                <div className="px-3 py-2 flex justify-between gap-3">
                  <span className="font-sans text-slate-600 shrink-0">Contact PN</span>
                  <span className="font-bold text-slate-900 text-right">
                    {detailWire.contactPn || 'Chưa có trong JSON'}
                  </span>
                </div>
              </div>
            </div>

            {/* Pinned Sheet Action Bar */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  handleCopyText(
                    'SHEET_WIRE',
                    `${detailWire.wireNumber} | From ${detailWire.fromFin} (${detailWire.fromConnector}/${detailWire.fromPin}) | Color ${detailWire.wireColorSuffix || '—'} | To ${detailWire.toFin} (${detailWire.toConnector}/${detailWire.toPin})`
                  )
                }
                className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-900 flex items-center justify-center gap-1.5"
              >
                {copiedKey === 'SHEET_WIRE' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" />
                    Đã copy
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy dây
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  const w = detailWire;
                  setDetailWire(null);
                  onOpenEspmForWire(w.contactPn || '', w);
                }}
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Wrench className="w-4 h-4" />
                Tra ESPM Tool
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== FLEET & FSN MANAGER BOTTOM SHEET ==================== */}
      {isFleetSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setIsFleetSheetOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl max-h-[85dvh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-950">
                Quản lý tàu bay &amp; FSN
              </h2>
              <button
                type="button"
                onClick={() => setIsFleetSheetOpen(false)}
                aria-label="Đóng quản lý tàu bay"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <form onSubmit={handleSaveNewAircraft} className="space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  Thêm số hiệu tàu bay tương ứng với FSN
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Số hiệu tàu bay
                    </label>
                    <input
                      type="text"
                      value={newTailReg}
                      onChange={(e) => setNewTailReg(e.target.value.toUpperCase())}
                      placeholder="VD: VN-A588"
                      className="w-full h-11 px-3 rounded-xl border border-slate-300 font-mono text-sm font-bold text-slate-950 focus:border-sky-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      FSN
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      value={newFsn}
                      onChange={(e) => setNewFsn(e.target.value)}
                      placeholder="321"
                      className="w-full h-11 px-3 rounded-xl border border-slate-300 font-mono text-sm font-bold text-slate-950 focus:border-sky-700 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Dòng tàu bay
                  </label>
                  <input
                    type="text"
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value)}
                    placeholder="VD: A320-214 / A321NEO"
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-950 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                {fleetFormError && (
                  <p className="text-xs font-semibold text-red-700">{fleetFormError}</p>
                )}
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-bold transition-colors"
                >
                  Lưu tàu bay
                </button>
              </form>

              <div className="space-y-1.5 pt-2 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-700">
                  Danh sách tàu bay hiện có
                </div>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  {fleet.map((ac) => (
                    <div
                      key={ac.id}
                      className="px-3 py-2.5 flex items-center justify-between gap-2 bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAircraft(ac.id);
                          setIsFleetSheetOpen(false);
                        }}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="font-mono text-sm font-bold text-slate-950">
                          {ac.tailReg}{' '}
                          <span className="text-sky-800">· FSN {ac.fsn}</span>
                        </div>
                        <div className="text-xs text-slate-600 truncate">
                          {ac.model}
                          {ac.dataFileName ? ` · ${ac.dataFileName}` : ''}
                        </div>
                      </button>
                      {ac.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomAircraft(ac.id)}
                          aria-label={`Xóa ${ac.tailReg}`}
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
