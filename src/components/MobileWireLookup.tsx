import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Plane,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { AvionicsNode, ParsedWireEntry } from '../types/avionics';
import {
  AircraftEdocMatch,
  AircraftFleetEntry,
  EdocFsnPackage,
  formatFsnDisplay,
  resolveEdocPackageForAircraft,
} from '../config/aircraftFleet';
import {
  EdocAwlIndex,
  EdocAwmRef,
  normalizeAirbusFin,
  queryAwlWiresForFin,
} from '../utils/edocSplitLoader';
import {
  WorkbenchIndexes,
  buildWireCatalogForFin,
  formatAirbusZone,
  isMeaningfulPnr,
} from '../utils/wireCatalogEngine';

interface MobileWireLookupProps {
  fleet: AircraftFleetEntry[];
  edocPackages: EdocFsnPackage[];
  selectedAircraft: AircraftFleetEntry;
  aircraftMatch: AircraftEdocMatch;
  /** Active split AWL index (primary, from *_AWL.json.gz) */
  awlIndex: EdocAwlIndex | null;
  /** Lightweight AWM diagram index keyed by sub-ATA (e.g. "33-48") */
  awmRefsBySubAta?: Map<string, EdocAwmRef[]>;
  /** Legacy fallback index (when loading old combined GitHub JSON) */
  legacyIndexes: WorkbenchIndexes | null;
  legacyNodes: AvionicsNode[];
  espmDocCount: number;
  onSelectAircraft: (aircraftId: string) => void;
  onAddCustomAircraft: (entry: {
    tailReg: string;
    model: string;
    fsn: number;
    msn: string;
    engine: string;
  }) => void;
  onDeleteCustomAircraft: (aircraftId: string) => void;
  onOpenDataSource: () => void;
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

export const MobileWireLookup: React.FC<MobileWireLookupProps> = ({
  fleet,
  edocPackages,
  selectedAircraft,
  aircraftMatch,
  awlIndex,
  awmRefsBySubAta,
  legacyIndexes,
  legacyNodes,
  espmDocCount,
  onSelectAircraft,
  onAddCustomAircraft,
  onDeleteCustomAircraft,
  onOpenDataSource,
  selectedFin,
  onSelectFin,
  onOpenEspmForWire,
}) => {
  const [finInput, setFinInput] = useState<string>(selectedFin);
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [selectedPlug, setSelectedPlug] = useState<string>('ALL');
  const [tableFilter, setTableFilter] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [detailWire, setDetailWire] = useState<ParsedWireEntry | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Searchable Aircraft Picker Bottom Sheet
  const [isAircraftPickerOpen, setIsAircraftPickerOpen] = useState<boolean>(false);
  const [aircraftSearch, setAircraftSearch] = useState<string>('');
  const [aircraftTab, setAircraftTab] = useState<'READY' | 'ALL'>('READY');
  const [showAddTailForm, setShowAddTailForm] = useState<boolean>(false);
  const [newTailReg, setNewTailReg] = useState<string>('');
  const [newModel, setNewModel] = useState<string>('321-211');
  const [newFsn, setNewFsn] = useState<string>('321');
  const [newMsn, setNewMsn] = useState<string>('');
  const [newEngine, setNewEngine] = useState<string>('CFM56-5B3/3');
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

  // Precompute match status for all 121 aircraft in VJC fleet
  const fleetWithMatch = useMemo(() => {
    return fleet.map((ac) => ({
      aircraft: ac,
      match: resolveEdocPackageForAircraft(ac, edocPackages),
    }));
  }, [fleet, edocPackages]);

  const readyAircraftCount = useMemo(
    () => fleetWithMatch.filter((item) => item.match.matchType !== 'NONE').length,
    [fleetWithMatch]
  );

  const filteredAircraftList = useMemo(() => {
    const q = aircraftSearch.trim().toUpperCase();
    const qNoDash = q.replace(/-/g, '');
    const list = fleetWithMatch.filter(({ aircraft, match }) => {
      if (!q && aircraftTab === 'READY' && readyAircraftCount > 0) {
        return match.matchType !== 'NONE';
      }
      if (!q) return true;
      const hay = [
        aircraft.tailReg,
        aircraft.tailReg.replace(/-/g, ''),
        `FSN${aircraft.fsn}`,
        `FSN ${aircraft.fsn}`,
        formatFsnDisplay(aircraft.fsn),
        String(aircraft.fsn),
        aircraft.msn,
        aircraft.model,
        aircraft.engine,
        aircraft.fsnBatch.label,
      ]
        .join(' ')
        .toUpperCase();
      return hay.includes(q) || hay.includes(qNoDash);
    });

    // Sort: Exact match first -> Batch match -> None -> FSN ascending
    return list.sort((a, b) => {
      const rank = (m: AircraftEdocMatch['matchType']) =>
        m === 'EXACT' ? 0 : m === 'RANGE' ? 1 : m === 'BATCH' ? 2 : 3;
      const rDiff = rank(a.match.matchType) - rank(b.match.matchType);
      if (rDiff !== 0) return rDiff;
      return a.aircraft.fsn - b.aircraft.fsn;
    });
  }, [fleetWithMatch, aircraftSearch, aircraftTab, readyAircraftCount]);

  // Unified searchable FIN directory (prefer fast split AWL index; fall back to legacy GitHub JSON)
  const searchableFins = useMemo(() => {
    if (awlIndex) {
      return awlIndex.searchableFins;
    }
    if (!legacyIndexes) return [];
    const list: { fin: string; name: string; zone: string; ata: string; wireCount: number }[] = [];
    for (const node of legacyNodes) {
      const parentRef = legacyIndexes.parentBySubConnector.get(node.fin);
      const direct = legacyIndexes.totalWiresByNode.get(node.id) || 0;
      const count =
        direct === 0 && parentRef
          ? legacyIndexes.totalWiresByNode.get(parentRef.parentFin) || 0
          : direct;
      list.push({
        fin: node.fin,
        name: node.name,
        zone: node.zone || '',
        ata: node.ata || '',
        wireCount: count,
      });
    }
    for (const [viaFin, viaInfo] of legacyIndexes.viaConnectorMap.entries()) {
      if (legacyIndexes.nodeMap.has(viaFin)) continue;
      list.push({
        fin: viaFin,
        name: `Disconnect Connector (${viaFin})`,
        zone: '',
        ata: Array.from(viaInfo.atas)[0] || '',
        wireCount: viaInfo.wireCount,
      });
    }
    return list;
  }, [awlIndex, legacyIndexes, legacyNodes]);

  // Fast autocomplete matches for the FIN input (normalizing hyphens like 17-LV -> 17LV)
  const suggestions = useMemo(() => {
    const q = normalizeAirbusFin(finInput);
    const qText = finInput.trim().toUpperCase();
    if (!q) {
      return searchableFins
        .filter((f) => f.wireCount > 0)
        .sort((a, b) => b.wireCount - a.wireCount)
        .slice(0, 10);
    }
    const scored: { item: (typeof searchableFins)[number]; score: number }[] = [];
    for (let i = 0; i < searchableFins.length; i++) {
      const item = searchableFins[i];
      const finUp = item.fin;
      let score = 0;
      if (finUp === q) score = 4000;
      else if (finUp.startsWith(q)) score = 2000;
      else if (finUp.includes(q)) score = 1000;
      else if (qText.length >= 2 && item.name.toUpperCase().includes(qText)) score = 300;
      if (score > 0) {
        scored.push({ item, score: score + Math.min(250, item.wireCount / 4) });
      }
    }
    scored.sort((a, b) => b.score - a.score || a.item.fin.localeCompare(b.item.fin));
    return scored.slice(0, 14).map((s) => s.item);
  }, [finInput, searchableFins]);

  const commitFin = (rawFin: string) => {
    const clean = normalizeAirbusFin(rawFin);
    if (!clean) return;
    setIsDropdownOpen(false);
    inputRef.current?.blur();
    onSelectFin(clean);
  };

  const handleSubmitFin = (e: React.FormEvent) => {
    e.preventDefault();
    const q = normalizeAirbusFin(finInput);
    if (!q) return;
    const exact = searchableFins.find((s) => s.fin === q);
    if (exact) {
      commitFin(exact.fin);
    } else if (suggestions.length > 0) {
      commitFin(suggestions[0].fin);
    } else {
      commitFin(q);
    }
  };

  // Query active FIN wires (only when the selected aircraft has matching eDOC data!)
  const hasMatchedData = aircraftMatch.matchType !== 'NONE' || Boolean(legacyIndexes && !awlIndex);

  const finCatalog = useMemo(() => {
    if (!hasMatchedData) {
      return {
        entries: [] as ParsedWireEntry[],
        plugs: [] as string[],
        name: '',
        zone: '',
        ata: '',
        pnr: '',
        sparePinCount: 0,
        resolvedFromParent: undefined as { parentFin: string; plug: string } | undefined,
      };
    }

    if (awlIndex) {
      const res = queryAwlWiresForFin(selectedFin, awlIndex);
      const eq = res.equipment || res.parentEquipment;
      const firstSubAta = res.entries[0]?.subAta || '';
      const eqAta = eq?.ata && eq.ata !== '00-00-00' ? eq.ata : firstSubAta;
      return {
        entries: res.entries,
        plugs: res.plugs,
        name:
          res.equipment?.name ||
          (res.resolvedFromParent && res.parentEquipment
            ? `${res.parentEquipment.name} (Connector ${res.fin})`
            : res.entries.length > 0
              ? `AWL Endpoint (${res.fin})`
              : 'Không tìm thấy trong danh mục AWL'),
        zone: eq?.zone || '',
        ata: eqAta,
        pnr: '',
        sparePinCount: res.sparePinCount,
        resolvedFromParent: res.resolvedFromParent,
      };
    }

    if (legacyIndexes) {
      const cat = buildWireCatalogForFin(selectedFin, legacyIndexes);
      const activeNode = legacyIndexes.nodeMap.get(selectedFin);
      const parentNode = cat.resolvedFromParent
        ? legacyIndexes.nodeMap.get(cat.resolvedFromParent.parentFin)
        : undefined;
      const eff = activeNode || parentNode;
      return {
        entries: cat.entries,
        plugs: cat.plugs,
        name:
          activeNode?.name ||
          (cat.isViaDisconnectOnly
            ? `Disconnect Connector ${selectedFin}`
            : 'Không tìm thấy trong danh mục FIN'),
        zone: eff?.zone || '',
        ata: eff?.sub_ata || eff?.ata || '',
        pnr: isMeaningfulPnr(eff?.pnr) ? eff!.pnr! : '',
        sparePinCount: 0,
        resolvedFromParent: cat.resolvedFromParent,
      };
    }

    return {
      entries: [] as ParsedWireEntry[],
      plugs: [] as string[],
      name: '',
      zone: '',
      ata: '',
      pnr: '',
      sparePinCount: 0,
      resolvedFromParent: undefined as { parentFin: string; plug: string } | undefined,
    };
  }, [hasMatchedData, awlIndex, legacyIndexes, selectedFin]);

  const filteredWires = useMemo(() => {
    const q = tableFilter.trim().toLowerCase().replace(/-/g, '');
    return finCatalog.entries.filter((w) => {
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
        w.bundle || '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [finCatalog.entries, selectedPlug, tableFilter]);

  const visibleWires = filteredWires.slice(0, visibleLimit);

  const canJumpTo = (fin: string) => {
    const clean = normalizeAirbusFin(fin);
    if (!clean || clean === 'SHLD' || clean === '—') return false;
    if (awlIndex) {
      return awlIndex.equipmentsByFin.has(clean) || awlIndex.wiresByFin.has(clean);
    }
    return Boolean(legacyIndexes?.nodeMap.has(clean) || legacyIndexes?.viaConnectorMap.has(clean));
  };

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
      setFleetFormError('Vui lòng nhập số hiệu tàu bay (VD: VN-A643).');
      return;
    }
    if (!Number.isFinite(fsnNum) || fsnNum <= 0) {
      setFleetFormError('Số FSN phải là số nguyên dương (VD: 321).');
      return;
    }
    setFleetFormError(null);
    onAddCustomAircraft({
      tailReg: tail,
      model: newModel.trim() || '321-211',
      fsn: Math.floor(fsnNum),
      msn: newMsn.trim(),
      engine: newEngine.trim(),
    });
    setNewTailReg('');
    setNewMsn('');
    setShowAddTailForm(false);
    setIsAircraftPickerOpen(false);
  };

  const zoneText = formatAirbusZone(finCatalog.zone);
  const searchedBaseFin = finCatalog.resolvedFromParent
    ? finCatalog.resolvedFromParent.parentFin
    : normalizeAirbusFin(selectedFin);

  const fallbackReadyAircraft = useMemo(() => {
    const exact = fleetWithMatch.find((item) => item.match.matchType === 'EXACT');
    if (exact) return exact.aircraft;
    const anyReady = fleetWithMatch.find((item) => item.match.matchType !== 'NONE');
    return anyReady?.aircraft || null;
  }, [fleetWithMatch]);

  const matchStatusLine = useMemo(() => {
    if (aircraftMatch.matchType === 'EXACT' && aircraftMatch.pkg) {
      return `Khớp trực tiếp FSN ${formatFsnDisplay(selectedAircraft.fsn)} · AWL${espmDocCount > 0 ? ' + ESPM' : ''}`;
    }
    if (aircraftMatch.matchType === 'RANGE' && aircraftMatch.pkg) {
      return `Lô FSN ${aircraftMatch.pkg.batchRange.label} · AWL${espmDocCount > 0 ? ' + ESPM' : ''}`;
    }
    if (aircraftMatch.matchType === 'BATCH' && aircraftMatch.pkg) {
      return `Cùng lô FSN ${selectedAircraft.fsnBatch.label} (nạp gói FSN ${formatFsnDisplay(aircraftMatch.pkg.primaryFsn)})`;
    }
    return `Chưa có file eDOC cho Lô FSN ${selectedAircraft.fsnBatch.label}`;
  }, [aircraftMatch, selectedAircraft, espmDocCount]);

  return (
    <div className="w-full max-w-5xl mx-auto px-3 py-3 sm:px-5 sm:py-4 space-y-3 pb-10">
      {/* ==================== TOP CONTROL CARD: AIRCRAFT -> FSN + FIN INPUT ==================== */}
      <section className="bg-white border border-slate-300 rounded-2xl p-3.5 sm:p-4 space-y-3">
        {/* Row 1: Searchable Aircraft Selector -> Auto FSN & Lô FSN */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="flex items-center gap-1.5">
              <Plane className="w-3.5 h-3.5 text-sky-700" />
              Tàu bay VJC ({fleet.length} tàu)
            </span>
          </div>

          <div className="flex items-stretch gap-2">
            <button
              type="button"
              onClick={() => {
                setAircraftSearch('');
                setShowAddTailForm(false);
                setIsAircraftPickerOpen(true);
              }}
              className="flex-1 min-w-0 min-h-[48px] px-3 py-2 bg-slate-50 hover:bg-slate-100 active:bg-sky-50 border border-slate-300 rounded-xl text-left flex items-center justify-between gap-2 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[15px] font-extrabold text-slate-950">
                    {selectedAircraft.tailReg}
                  </span>
                  <span className="text-xs font-semibold text-slate-700 truncate">
                    {selectedAircraft.model}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-slate-600 truncate">
                  {selectedAircraft.msn ? `MSN ${selectedAircraft.msn}` : ''}
                  {selectedAircraft.msn && selectedAircraft.engine ? ' · ' : ''}
                  {selectedAircraft.engine}
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
            </button>

            <div
              className={`shrink-0 min-h-[48px] px-3.5 rounded-xl border flex flex-col items-center justify-center font-mono whitespace-nowrap ${
                aircraftMatch.matchType !== 'NONE'
                  ? 'bg-sky-50 border-sky-300 text-sky-900'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
              title={`FSN ${selectedAircraft.fsnBatch.label}`}
            >
              <span className="text-xs font-extrabold leading-tight tracking-wide">
                FSN
              </span>
              <span className="text-xs font-bold leading-tight">
                {selectedAircraft.fsnBatch.label}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] font-medium">
            <span
              className={
                aircraftMatch.matchType !== 'NONE'
                  ? 'text-slate-700'
                  : 'text-amber-800 font-semibold'
              }
            >
              {matchStatusLine}
            </span>
            {awlIndex && aircraftMatch.matchType !== 'NONE' && (
              <span className="font-mono text-slate-600 shrink-0">
                {awlIndex.connectedWireCount.toLocaleString()} dây
              </span>
            )}
          </div>
        </div>

        {/* Warning when selected aircraft's Lô FSN has no uploaded eDOC files */}
        {!hasMatchedData && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-amber-950">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  Chưa có gói eDOC cho {selectedAircraft.tailReg} (FSN{' '}
                  {formatFsnDisplay(selectedAircraft.fsn)} · Lô {selectedAircraft.fsnBatch.label})
                </div>
                <div className="text-amber-900 mt-0.5 leading-relaxed">
                  Tàu {selectedAircraft.tailReg} ({selectedAircraft.model} ·{' '}
                  {selectedAircraft.engine}) thuộc lô FSN {selectedAircraft.fsnBatch.label}. Để
                  tránh tra nhầm dây khác tàu, vui lòng tải thêm file{' '}
                  <span className="font-mono font-bold">
                    *_FSN{selectedAircraft.fsn}_AWL.json.gz
                  </span>{' '}
                  hoặc chọn tàu thuộc lô đã có dữ liệu.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {fallbackReadyAircraft && (
                <button
                  type="button"
                  onClick={() => onSelectAircraft(fallbackReadyAircraft.id)}
                  className="flex-1 min-h-[40px] px-3 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold whitespace-nowrap"
                >
                  Về {fallbackReadyAircraft.tailReg} (FSN{' '}
                  {formatFsnDisplay(fallbackReadyAircraft.fsn)})
                </button>
              )}
              <button
                type="button"
                onClick={onOpenDataSource}
                className="min-h-[40px] px-3 rounded-lg bg-white border border-amber-400 text-amber-950 text-xs font-bold whitespace-nowrap"
              >
                Nguồn data
              </button>
            </div>
          </div>
        )}

        {/* Row 2: Single FIN Search Input + Autocomplete */}
        {hasMatchedData && (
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
                placeholder="Gõ số FIN (VD: 17LV, 15LV, 1CA1, 1941VC)..."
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
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-sm font-extrabold text-sky-800">
                          {s.fin}
                        </span>
                        {s.zone && (
                          <span className="font-mono text-[11px] text-slate-500">
                            Zone {s.zone}
                          </span>
                        )}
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
          </div>
        )}
      </section>

      {/* ==================== SELECTED FIN SUMMARY & HORIZONTAL TABLE ==================== */}
      {hasMatchedData && (
        <section className="space-y-2.5">
          <div className="px-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h1 className="text-lg font-mono font-extrabold text-sky-800">
                  {normalizeAirbusFin(selectedFin)}
                </h1>
                <span className="text-sm font-bold text-slate-950">{finCatalog.name}</span>
              </div>
              <div className="text-xs font-mono text-slate-700 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                {finCatalog.ata && <span>ATA {finCatalog.ata}</span>}
                {zoneText && (
                  <>
                    {finCatalog.ata && <span aria-hidden="true">·</span>}
                    <span>{zoneText}</span>
                  </>
                )}
                {finCatalog.pnr && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate max-w-[220px]">PNR {finCatalog.pnr}</span>
                  </>
                )}
                {(finCatalog.ata || zoneText || finCatalog.pnr) && (
                  <span aria-hidden="true">·</span>
                )}
                <span className="font-bold text-slate-950">
                  {filteredWires.length.toLocaleString()} dây
                </span>
                {finCatalog.sparePinCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-600">
                      {finCatalog.sparePinCount} chân trống
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Optional Plug filter + inline table filter */}
          {(finCatalog.plugs.length > 1 || finCatalog.entries.length > 12) && (
            <div className="space-y-2">
              {finCatalog.plugs.length > 1 && (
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
                    Tất cả ({finCatalog.entries.length})
                  </button>
                  {finCatalog.plugs.slice(0, 14).map((plug) => {
                    const cnt = finCatalog.entries.filter((e) => e.localPlug === plug).length;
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

              {finCatalog.entries.length > 12 && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={tableFilter}
                    onChange={(e) => setTableFilter(e.target.value)}
                    placeholder="Lọc nhanh số dây, pin, màu, FIN đầu kia, bundle..."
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

          {/* ==================== HORIZONTAL 4-COLUMN RESULT TABLE ==================== */}
          <div className="bg-white border border-slate-300 rounded-2xl overflow-hidden">
            {filteredWires.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <p className="text-sm font-bold text-slate-950">
                  Không có dây nối nào cho FIN {normalizeAirbusFin(selectedFin)}
                </p>
                <p className="text-xs text-slate-600">
                  Kiểm tra lại mã FIN hoặc xóa bộ lọc để xem toàn bộ danh sách dây AWL.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left table-fixed sm:table-auto min-w-[350px]">
                  <thead className="bg-slate-100 border-b border-slate-300 text-[11px] sm:text-xs font-semibold text-slate-800">
                    <tr>
                      <th className="w-[25%] sm:w-[22%] px-2.5 sm:px-3.5 py-2.5">
                        Wire #
                      </th>
                      <th className="w-[30%] sm:w-[32%] px-2 sm:px-3.5 py-2.5">
                        From
                        <span className="block text-[10px] font-normal text-slate-600">
                          FIN · Conn · Pin
                        </span>
                      </th>
                      <th className="w-[15%] sm:w-[14%] px-1.5 sm:px-3 py-2.5 text-center">
                        Color
                      </th>
                      <th className="w-[30%] sm:w-[32%] px-2 sm:px-3.5 py-2.5">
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
                        wire.fromFin === searchedBaseFin ||
                        wire.fromConnector === normalizeAirbusFin(selectedFin);
                      const isToSearched =
                        wire.toFin === searchedBaseFin ||
                        wire.toConnector === normalizeAirbusFin(selectedFin);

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
                              {wire.bundle ? ` · ${wire.bundle}` : ''}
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
      )}

      {/* ==================== WIRE DETAIL BOTTOM SHEET (Technical Data related to a Wire) ==================== */}
      {detailWire && (() => {
        const detailColor = detailWire.wireColorSuffix
          ? COLOR_SWATCH[detailWire.wireColorSuffix]
          : undefined;
        const matchedAwmRefs =
          detailWire.subAta && awmRefsBySubAta
            ? awmRefsBySubAta.get(detailWire.subAta) || []
            : [];
        const hasMissingExtendedFields =
          !detailWire.gaugeAwg &&
          !detailWire.wirePn &&
          !detailWire.wireLength &&
          !detailWire.wireRoute &&
          !detailWire.fromContactPn &&
          !detailWire.toContactPn;

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
            onClick={() => setDetailWire(null)}
          >
            <div
              className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
                <div className="w-10 h-1.5 rounded-full bg-slate-300" />
              </div>

              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-600">
                    Technical Data related to a Wire
                  </div>
                  <div className="font-mono text-base font-extrabold text-slate-950 leading-tight mt-0.5">
                    Wire {detailWire.wireNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailWire(null)}
                  aria-label="Đóng chi tiết dây"
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
                {/* Section 1: Wire Identification */}
                <div className="border border-slate-300 rounded-xl overflow-hidden">
                  <div className="px-3 py-2 bg-slate-100 border-b border-slate-300 text-xs font-bold text-slate-950">
                    Wire Identification
                  </div>
                  <div className="divide-y divide-slate-200 font-mono bg-white">
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Wire Number</span>
                      <span className="font-extrabold text-sky-800">{detailWire.wireNumber}</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Color</span>
                      <span className="font-bold text-slate-950 inline-flex items-center gap-1.5">
                        {detailWire.isShield ? (
                          'SHLD (Shield)'
                        ) : detailWire.wireColorSuffix ? (
                          <>
                            <span
                              className="w-3 h-3 rounded-xs border border-slate-500 inline-block"
                              style={{ backgroundColor: detailColor?.hex || '#cbd5e1' }}
                            />
                            <span>
                              {detailWire.wireColorSuffix}
                              {detailWire.wireColorLabel ? ` · ${detailWire.wireColorLabel}` : ''}
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Type</span>
                      <span className="font-bold text-slate-950">{detailWire.wireType}</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Gauge</span>
                      <span className={detailWire.gaugeAwg ? 'font-bold text-slate-950' : 'font-sans text-slate-400'}>
                        {detailWire.gaugeAwg || 'Chưa có trong file AWL'}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Wire Part Number</span>
                      <span className={detailWire.wirePn ? 'font-bold text-slate-950 text-right break-all' : 'font-sans text-slate-400'}>
                        {detailWire.wirePn || 'Chưa có trong file AWL'}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Length</span>
                      <span className={detailWire.wireLength ? 'font-bold text-slate-950' : 'font-sans text-slate-400'}>
                        {detailWire.wireLength || 'Chưa có trong file AWL'}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Route</span>
                      <span className={detailWire.wireRoute ? 'font-bold text-sky-800' : 'font-sans text-slate-400'}>
                        {detailWire.wireRoute || 'Chưa có trong file AWL'}
                      </span>
                    </div>
                    {detailWire.bundle && (
                      <div className="px-3 py-2 flex items-center justify-between gap-3">
                        <span className="font-sans text-slate-700 font-medium">Bundle</span>
                        <span className="font-bold text-slate-950">{detailWire.bundle}</span>
                      </div>
                    )}
                    <div className="px-3 py-2 flex items-start justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium shrink-0">
                        Diagram Ref.
                      </span>
                      <div className="text-right space-y-0.5 min-w-0">
                        {detailWire.diagramRef ? (
                          <div className="font-bold text-sky-800">{detailWire.diagramRef}</div>
                        ) : matchedAwmRefs.length > 0 ? (
                          matchedAwmRefs.slice(0, 4).map((ref) => (
                            <div key={ref.ataCode} className="leading-snug">
                              <span className="font-bold text-sky-800">Ref. AWM {ref.ataCode}</span>
                              {ref.title && (
                                <span className="block font-sans text-[10px] text-slate-600 truncate max-w-[230px] ml-auto">
                                  {ref.title}
                                </span>
                              )}
                            </div>
                          ))
                        ) : detailWire.subAta ? (
                          <span className="font-bold text-slate-900">
                            ATA {detailWire.subAta}
                          </span>
                        ) : (
                          <span className="font-sans text-slate-400">—</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: From Termination A */}
                <div className="border border-slate-300 rounded-xl overflow-hidden">
                  <div className="px-3 py-2 bg-slate-100 border-b border-slate-300 text-xs font-bold text-slate-950">
                    From Termination A
                  </div>
                  <div className="divide-y divide-slate-200 font-mono bg-white">
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">FIN</span>
                      <button
                        type="button"
                        disabled={!canJumpTo(detailWire.fromFin)}
                        onClick={() => {
                          if (canJumpTo(detailWire.fromFin)) {
                            setDetailWire(null);
                            commitFin(detailWire.fromFin);
                          }
                        }}
                        className="font-extrabold text-sky-800 underline underline-offset-2 disabled:text-slate-950 disabled:no-underline"
                      >
                        {detailWire.fromFin}
                      </button>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Connector</span>
                      <span className="font-bold text-slate-950">{detailWire.fromConnector}</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Contact Number</span>
                      <span className="font-extrabold text-amber-800">{detailWire.fromPin}</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium shrink-0">
                        Contact Part Number
                      </span>
                      {detailWire.fromContactPn ? (
                        <button
                          type="button"
                          onClick={() => {
                            const w = detailWire;
                            setDetailWire(null);
                            onOpenEspmForWire(w.fromContactPn!, w);
                          }}
                          className="font-extrabold text-sky-800 underline underline-offset-2 text-right break-all"
                        >
                          {detailWire.fromContactPn}
                        </button>
                      ) : (
                        <span className="font-sans text-slate-400 text-right">
                          Chưa có trong file AWL
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 3: To Termination B */}
                <div className="border border-slate-300 rounded-xl overflow-hidden">
                  <div className="px-3 py-2 bg-slate-100 border-b border-slate-300 text-xs font-bold text-slate-950">
                    To Termination B
                  </div>
                  <div className="divide-y divide-slate-200 font-mono bg-white">
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">FIN</span>
                      <button
                        type="button"
                        disabled={!canJumpTo(detailWire.toFin)}
                        onClick={() => {
                          if (canJumpTo(detailWire.toFin)) {
                            setDetailWire(null);
                            commitFin(detailWire.toFin);
                          }
                        }}
                        className="font-extrabold text-sky-800 underline underline-offset-2 disabled:text-slate-950 disabled:no-underline"
                      >
                        {detailWire.toFin}
                      </button>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Connector</span>
                      <span className="font-bold text-slate-950">{detailWire.toConnector}</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium">Contact Number</span>
                      <span className="font-extrabold text-amber-800">{detailWire.toPin}</span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-3">
                      <span className="font-sans text-slate-700 font-medium shrink-0">
                        Contact Part Number
                      </span>
                      {detailWire.toContactPn ? (
                        <button
                          type="button"
                          onClick={() => {
                            const w = detailWire;
                            setDetailWire(null);
                            onOpenEspmForWire(w.toContactPn!, w);
                          }}
                          className="font-extrabold text-sky-800 underline underline-offset-2 text-right break-all"
                        >
                          {detailWire.toContactPn}
                        </button>
                      ) : (
                        <span className="font-sans text-slate-400 text-right">
                          Chưa có trong file AWL
                        </span>
                      )}
                    </div>
                  </div>
                </div>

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

                {hasMissingExtendedFields && (
                  <p className="text-[11px] text-slate-600 leading-relaxed px-0.5">
                    File <span className="font-mono font-semibold">*_AWL.json.gz</span> hiện tại
                    chưa xuất các cột <span className="font-mono">gauge</span>,{' '}
                    <span className="font-mono">wire_pn</span>,{' '}
                    <span className="font-mono">length</span>,{' '}
                    <span className="font-mono">route</span>,{' '}
                    <span className="font-mono">from_contact_pn</span>,{' '}
                    <span className="font-mono">to_contact_pn</span> từ eDOC .db3. Khi bổ sung các
                    cột này vào file AWL, bảng sẽ tự động hiển thị đầy đủ và bấm Contact PN để tra
                    thẳng ESPM.
                  </p>
                )}
              </div>

              <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'SHEET_WIRE',
                      [
                        `Wire ${detailWire.wireNumber} | ${detailWire.wireType}${detailWire.wireColorSuffix ? '/' + detailWire.wireColorSuffix : ''}${detailWire.gaugeAwg ? ` | Gauge ${detailWire.gaugeAwg}` : ''}${detailWire.wirePn ? ` | PN ${detailWire.wirePn}` : ''}${detailWire.wireLength ? ` | Len ${detailWire.wireLength}` : ''}${detailWire.wireRoute ? ` | Route ${detailWire.wireRoute}` : ''}`,
                        `From: ${detailWire.fromFin} / ${detailWire.fromConnector} / Pin ${detailWire.fromPin}${detailWire.fromContactPn ? ` / ${detailWire.fromContactPn}` : ''}`,
                        `To: ${detailWire.toFin} / ${detailWire.toConnector} / Pin ${detailWire.toPin}${detailWire.toContactPn ? ` / ${detailWire.toContactPn}` : ''}`,
                      ].join('\n')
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
                    onOpenEspmForWire(w.contactPn || w.fromContactPn || w.toContactPn || '', w);
                  }}
                  className="flex-1 min-h-[44px] px-3 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Wrench className="w-4 h-4" />
                  Tra ESPM Tool
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== SEARCHABLE VJC AIRCRAFT PICKER BOTTOM SHEET ==================== */}
      {isAircraftPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setIsAircraftPickerOpen(false)}
        >
          <div
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl h-[85dvh] sm:max-h-[82dvh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div>
                <h2 className="text-sm font-bold text-slate-950">
                  Chọn tàu bay VJC → FSN
                </h2>
                <p className="text-[11px] text-slate-600">
                  {readyAircraftCount} / {fleet.length} tàu đã có gói dữ liệu eDOC
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddTailForm((v) => !v);
                    setFleetFormError(null);
                  }}
                  className="h-9 px-2.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm
                </button>
                <button
                  type="button"
                  onClick={() => setIsAircraftPickerOpen(false)}
                  aria-label="Đóng danh sách tàu bay"
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Optional Add Custom Aircraft Form */}
            {showAddTailForm && (
              <form
                onSubmit={handleSaveNewAircraft}
                className="p-3.5 bg-slate-50 border-b border-slate-200 space-y-2.5 shrink-0"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newTailReg}
                    onChange={(e) => setNewTailReg(e.target.value.toUpperCase())}
                    placeholder="Số hiệu (VD: VN-A643)"
                    className="h-10 px-3 rounded-lg bg-white border border-slate-300 font-mono text-sm font-bold text-slate-950 focus:border-sky-700 focus:outline-none"
                  />
                  <input
                    type="number"
                    inputMode="numeric"
                    value={newFsn}
                    onChange={(e) => setNewFsn(e.target.value)}
                    placeholder="FSN (VD: 321)"
                    className="h-10 px-3 rounded-lg bg-white border border-slate-300 font-mono text-sm font-bold text-slate-950 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value)}
                    placeholder="Model (321-211)"
                    className="h-10 px-2.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-950 focus:border-sky-700 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newMsn}
                    onChange={(e) => setNewMsn(e.target.value)}
                    placeholder="MSN"
                    className="h-10 px-2.5 rounded-lg bg-white border border-slate-300 font-mono text-xs font-semibold text-slate-950 focus:border-sky-700 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newEngine}
                    onChange={(e) => setNewEngine(e.target.value)}
                    placeholder="Engine"
                    className="h-10 px-2.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-950 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                {fleetFormError && (
                  <p className="text-xs font-semibold text-red-700">{fleetFormError}</p>
                )}
                <button
                  type="submit"
                  className="w-full h-10 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold"
                >
                  Lưu &amp; Chọn tàu bay này
                </button>
              </form>
            )}

            {/* Search Input + Filter Tabs */}
            <div className="p-3 border-b border-slate-200 space-y-2.5 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={aircraftSearch}
                  onChange={(e) => setAircraftSearch(e.target.value)}
                  placeholder="Tìm VN-A643, 643, HS-VK..., FSN 321, MSN..."
                  className="w-full h-11 pl-9 pr-9 bg-slate-50 border border-slate-300 focus:border-sky-700 focus:bg-white rounded-xl text-base sm:text-sm font-mono font-bold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
                />
                {aircraftSearch && (
                  <button
                    type="button"
                    onClick={() => setAircraftSearch('')}
                    aria-label="Xóa tìm tàu bay"
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-slate-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {!aircraftSearch && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAircraftTab('READY')}
                    className={`min-h-[38px] rounded-lg border text-xs font-bold transition-colors ${
                      aircraftTab === 'READY'
                        ? 'bg-sky-700 border-sky-700 text-white'
                        : 'bg-white border-slate-300 text-slate-800'
                    }`}
                  >
                    Có data eDOC ({readyAircraftCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAircraftTab('ALL')}
                    className={`min-h-[38px] rounded-lg border text-xs font-bold transition-colors ${
                      aircraftTab === 'ALL'
                        ? 'bg-sky-700 border-sky-700 text-white'
                        : 'bg-white border-slate-300 text-slate-800'
                    }`}
                  >
                    Toàn bộ VJC ({fleet.length})
                  </button>
                </div>
              )}
            </div>

            {/* Scrollable Aircraft List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {filteredAircraftList.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-600">
                  Không tìm thấy tàu bay nào khớp "{aircraftSearch}".
                </div>
              ) : (
                filteredAircraftList.map(({ aircraft, match }) => {
                  const isSelected = aircraft.id === selectedAircraft.id;
                  const hasData = match.matchType !== 'NONE';
                  return (
                    <div
                      key={aircraft.id}
                      className={`px-4 py-3 flex items-center justify-between gap-3 ${
                        isSelected ? 'bg-sky-50' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAircraft(aircraft.id);
                          setIsAircraftPickerOpen(false);
                        }}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-sm font-extrabold text-slate-950">
                            {aircraft.tailReg}
                          </span>
                          <span className="text-xs font-semibold text-slate-700">
                            {aircraft.model}
                          </span>
                          {match.matchType === 'EXACT' && (
                            <span className="text-[11px] font-bold text-emerald-700">
                              · Trực tiếp
                            </span>
                          )}
                          {match.matchType === 'BATCH' && (
                            <span className="text-[11px] font-semibold text-sky-700">
                              · Cùng lô
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-600 mt-0.5 truncate">
                          {aircraft.msn ? `MSN ${aircraft.msn} · ` : ''}
                          {aircraft.engine}
                          {aircraft.engine ? ' · ' : ''}
                          Lô {aircraft.fsnBatch.label}
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <div
                          className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-extrabold border ${
                            hasData
                              ? 'bg-sky-50 border-sky-300 text-sky-900'
                              : 'bg-slate-100 border-slate-200 text-slate-500'
                          }`}
                        >
                          FSN {formatFsnDisplay(aircraft.fsn)}
                        </div>
                        {aircraft.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomAircraft(aircraft.id)}
                            aria-label={`Xóa tàu ${aircraft.tailReg}`}
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
