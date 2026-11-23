import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Copy,
  FileText,
  Maximize2,
  Search,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import {
  decodeContactPartNumber,
  ESPM_QUICK_PRESETS,
  resolveColorHex,
} from '../data/espmDatabase';
import {
  decodeBinDigits,
  lookupM39029ByInput,
  matchDmcToolsForEspmContact,
  resolveDmcEquivalent,
} from '../data/dmcToolingGuide';
import { ParsedWireEntry } from '../types/avionics';
import {
  EdocEspmDocument,
  searchEspmDocuments,
} from '../utils/edocSplitLoader';
import { ContactDiagramSvg } from './ContactDiagramSvg';
import {
  DmcBinDecoderView,
  DmcMatchedToolsStrip,
  DmcToolLibraryView,
} from './DmcReferencePanel';

interface EspmToolingViewProps {
  contactPn: string;
  onContactPnChange: (pn: string) => void;
  contextWire?: ParsedWireEntry | null;
  espmDocuments?: EdocEspmDocument[];
  espmFsnLabel?: string;
  compact?: boolean;
  onExpandFullView?: () => void;
}

const ESPM_DOC_QUICK_TOPICS = [
  { label: 'EN3155-016', query: 'EN3155-016' },
  { label: 'EN3155-018', query: 'EN3155-018' },
  { label: 'EN3155-019', query: 'EN3155-019' },
  { label: 'M81969', query: 'M81969' },
  { label: 'M22520', query: 'M22520' },
  { label: '20-48-21', query: '20-48-21' },
  { label: '20-48-25', query: '20-48-25' },
];

function extractNumericAwg(raw?: string): string | null {
  if (!raw) return null;
  const m = String(raw).match(/\b(\d{1,2})\b/);
  return m ? m[1] : null;
}

function doesCrimpingGaugeMatch(rowGauge: string, wireAwgNum: string | null): boolean {
  if (!wireAwgNum) return false;
  const tokens = rowGauge.match(/\b\d{1,2}\b/g);
  if (!tokens) return false;
  // Avoid matching "2x24" as "2"
  const cleanTokens = rowGauge
    .replace(/2\s*x\s*(\d{1,2})/gi, '$1')
    .match(/\b\d{1,2}\b/g);
  return Boolean(cleanTokens && cleanTokens.includes(wireAwgNum));
}

export const EspmToolingView: React.FC<EspmToolingViewProps> = ({
  contactPn,
  onContactPnChange,
  contextWire,
  espmDocuments = [],
  espmFsnLabel,
  compact = false,
  onExpandFullView,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'espm' | 'bin' | 'library'>('espm');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [manualQueryOverride, setManualQueryOverride] = useState<string>('');
  const [readingDoc, setReadingDoc] = useState<{
    doc: EdocEspmDocument;
    highlightTerm: string;
  } | null>(null);
  const [inDocSearch, setInDocSearch] = useState<string>('');

  const decoded = useMemo(() => decodeContactPartNumber(contactPn), [contactPn]);
  const wireAwgNum = useMemo(
    () => extractNumericAwg(contextWire?.gaugeAwg),
    [contextWire?.gaugeAwg]
  );
  const matchedDmcTools = useMemo(() => matchDmcToolsForEspmContact(decoded), [decoded]);
  const directBinMatch = useMemo(() => lookupM39029ByInput(contactPn), [contactPn]);

  const effectiveDocQuery = manualQueryOverride.trim() || decoded.standardPn;

  const espmHits = useMemo(
    () => searchEspmDocuments(effectiveDocQuery, espmDocuments, 14),
    [effectiveDocQuery, espmDocuments]
  );

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1500);
  };

  const handleCopyToolCribSheet = () => {
    const lines: string[] = [
      `AIRBUS ESPM TOOL CRIB — ${decoded.rawPn}`,
      `Standard PN: ${decoded.standardPn} | Source: ${decoded.officialSource || decoded.family.espmChapter}`,
      `Type: ${decoded.genderLabel} | Size ${decoded.contactSize} / Barrel ${decoded.wireBarrelSize} | Wire: ${decoded.permittedWireGauge}`,
    ];
    if (contextWire) {
      lines.push(
        `Wire Context: FIN ${contextWire.localFin} | Wire ${contextWire.wireNumber} (${contextWire.wireType}${contextWire.gaugeAwg ? ` · AWG ${contextWire.gaugeAwg}` : ''}) | ${contextWire.localPlug}/${contextWire.localPin}`
      );
    }
    if (decoded.officialVerified) {
      lines.push('--------------------------------------------------');
      if (decoded.colorRingRows.length > 0) {
        lines.push(
          `Color Rings: ${decoded.colorRingRows
            .map((r) => `${r.spec}: ${[r.ringA, r.ringB, r.ringC].filter(Boolean).join('/')}`)
            .join(' | ')}`
        );
      }
      if (decoded.insertionExtractionRows.length > 0) {
        lines.push('Insertion / Extraction Tools:');
        for (const r of decoded.insertionExtractionRows) {
          lines.push(`  - [${r.characteristics} / ${r.utilization}] ${r.norm} ${r.pn} (${r.color})`);
        }
      }
      if (decoded.strippingRows.length > 0) {
        lines.push('Wire Stripping:');
        for (const r of decoded.strippingRows) {
          lines.push(
            `  - ${r.wireGauge}: ${r.lengthMm} | ${r.pn}${r.die ? ` (Die ${r.die} ${r.color || ''})` : ''}`
          );
        }
      }
      if (decoded.crimpingRows.length > 0) {
        lines.push('Hand Crimping Tools:');
        const matchingRows = wireAwgNum
          ? decoded.crimpingRows.filter((r) => doesCrimpingGaugeMatch(r.wireGauge, wireAwgNum))
          : [];
        const targetRows = matchingRows.length > 0 ? matchingRows : decoded.crimpingRows;
        for (const r of targetRows) {
          lines.push(
            `  - AWG ${r.wireGauge}: ${r.toolPn} + ${r.posPn}${r.posColor !== '-' ? ` (${r.posColor})` : ''} -> Selector #${r.selector}`
          );
        }
      }
    } else {
      lines.push(`Note: ${decoded.unverifiedChapterNote || 'Check official ESPM manual.'}`);
    }

    handleCopy('TOOL_CRIB', lines.join('\n'));
  };

  const readerLines = useMemo(() => {
    if (!readingDoc) return [];
    const term = (inDocSearch.trim() || readingDoc.highlightTerm).toUpperCase();
    const rawLines = readingDoc.doc.content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (inDocSearch.trim()) {
      return rawLines.filter((l) => l.toUpperCase().includes(term)).slice(0, 200);
    }
    if (rawLines.length > 180 && term) {
      const firstMatchIdx = rawLines.findIndex((l) => l.toUpperCase().includes(term));
      if (firstMatchIdx > 15) {
        return rawLines.slice(Math.max(0, firstMatchIdx - 10), firstMatchIdx + 170);
      }
    }
    return rawLines.slice(0, 220);
  }, [readingDoc, inDocSearch]);

  const renderHighlighted = (text: string, term: string) => {
    const cleanTerm = term.trim();
    if (!cleanTerm) return text;
    const idx = text.toUpperCase().indexOf(cleanTerm.toUpperCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-amber-200 text-slate-950 font-bold px-0.5 rounded-xs">
          {text.slice(idx, idx + cleanTerm.length)}
        </mark>
        {text.slice(idx + cleanTerm.length)}
      </>
    );
  };

  const renderColorPill = (colorName?: string) => {
    if (!colorName || colorName === '-') return <span className="text-slate-400">—</span>;
    if (colorName.toUpperCase() === 'NONE') {
      return <span className="text-slate-600 font-semibold">Không vòng màu</span>;
    }
    return (
      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-950">
        <span
          className="w-3 h-3 rounded-xs border border-slate-500 shrink-0 inline-block"
          style={{ backgroundColor: resolveColorHex(colorName) }}
        />
        <span>{colorName}</span>
      </span>
    );
  };

  return (
    <div className="flex flex-col bg-slate-50 text-slate-950">
      {/* Header Bar */}
      <div className="shrink-0 px-4 py-3 border-b border-slate-300 bg-white flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-sky-700 shrink-0" />
            <h2 className="text-sm font-bold text-slate-950 truncate">
              Tra cứu ESPM Contact &amp; Tooling
            </h2>
          </div>
          <p className="text-xs font-medium text-slate-700 mt-0.5 truncate">
            Chuẩn Airbus ESPM 20-48-21-01 &amp; 20-48-25-01 · eDOC ({espmDocuments.length} mục
            {espmFsnLabel ? ` · ${espmFsnLabel}` : ''})
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyToolCribSheet}
            className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-400 text-xs font-mono font-bold text-slate-900 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {copiedKey === 'TOOL_CRIB' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                Đã copy
              </>
            ) : (
              <>
                <ClipboardList className="w-3.5 h-3.5 text-sky-700" />
                Copy Tool
              </>
            )}
          </button>

          {compact && onExpandFullView && (
            <button
              type="button"
              onClick={onExpandFullView}
              title="Mở rộng toàn màn hình ESPM"
              className="p-1.5 rounded bg-white hover:bg-slate-100 border border-slate-400 text-slate-700 hover:text-slate-950 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Sub-tab Switcher: ESPM Contact / M39029 BIN Code / DMC Tool Library */}
      <div className="shrink-0 px-3.5 sm:px-5 py-2 bg-slate-100 border-b border-slate-300 flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveSubTab('espm')}
          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
            activeSubTab === 'espm'
              ? 'bg-sky-700 text-white shadow-xs'
              : 'bg-white text-slate-800 border border-slate-300 hover:border-slate-500'
          }`}
        >
          Tra Contact ESPM
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('bin')}
          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
            activeSubTab === 'bin'
              ? 'bg-sky-700 text-white shadow-xs'
              : 'bg-white text-slate-800 border border-slate-300 hover:border-slate-500'
          }`}
        >
          Tra BIN Code (M39029)
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('library')}
          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
            activeSubTab === 'library'
              ? 'bg-sky-700 text-white shadow-xs'
              : 'bg-white text-slate-800 border border-slate-300 hover:border-slate-500'
          }`}
        >
          Thư viện Tool DMC (Ảnh thực tế)
        </button>
      </div>

      {/* Body */}
      <div className="p-3.5 sm:p-5 space-y-4 pb-10">
        {activeSubTab === 'bin' && (
          <DmcBinDecoderView
            initialQuery={directBinMatch ? directBinMatch.bin : ''}
            onSelectContactForEspm={(pn) => {
              onContactPnChange(pn);
              setActiveSubTab('espm');
            }}
          />
        )}

        {activeSubTab === 'library' && <DmcToolLibraryView />}

        {activeSubTab === 'espm' && (
        <>
        {/* Context Wire Strip */}
        {contextWire && (
          <div className="px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-mono flex flex-wrap items-center justify-between gap-2">
            <div className="text-slate-900 font-semibold">
              <span className="text-sky-800 font-extrabold">{contextWire.localFin}</span>
              <span className="text-slate-400 mx-1.5">·</span>
              <span className="font-bold text-slate-950">Wire {contextWire.wireNumber}</span>
              <span className="text-slate-400 mx-1.5">·</span>
              <span className="text-amber-800 font-bold">
                {contextWire.localPlug}/{contextWire.localPin}
              </span>
              {wireAwgNum && (
                <>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 font-extrabold">
                    AWG {wireAwgNum}
                  </span>
                </>
              )}
            </div>
            <span className="text-[11px] font-sans font-semibold text-slate-700">
              {contextWire.wireType}
              {contextWire.wireColorSuffix ? `/${contextWire.wireColorSuffix}` : ''}
            </span>
          </div>
        )}

        {/* Contact PN Input + Verified Quick Presets */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-sky-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={contactPn}
              onChange={(e) => {
                onContactPnChange(e.target.value);
                setManualQueryOverride('');
              }}
              placeholder="Nhập Contact PN (VD: EN3155-016M2222, EN3155-018M1618, NSA938152SA2000)..."
              className="w-full h-12 pl-10 pr-24 bg-white border-2 border-slate-300 focus:border-sky-700 rounded-xl text-base sm:text-sm font-mono font-bold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono font-bold text-slate-700">
              ESPM 20-48
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-[11px] font-bold text-slate-700 shrink-0 mr-0.5">
              Mẫu:
            </span>
            {ESPM_QUICK_PRESETS.slice(0, compact ? 5 : 10).map((preset) => {
              const active = decoded.rawPn === preset.pn;
              return (
                <button
                  key={preset.pn}
                  type="button"
                  onClick={() => {
                    onContactPnChange(preset.pn);
                    setManualQueryOverride('');
                  }}
                  title={preset.usage}
                  className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-mono whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-sky-700 border-sky-700 text-white font-bold'
                      : 'bg-white border-slate-300 text-slate-900 font-semibold hover:border-slate-500'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Standard PN Breakdown Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-300 border border-slate-300 rounded-xl overflow-hidden">
          <div className="bg-white p-2.5">
            <div className="text-[11px] font-bold text-slate-600">Contact PN</div>
            <div className="text-sm font-mono font-extrabold text-slate-950 mt-0.5 truncate">
              {decoded.rawPn}
            </div>
          </div>
          <div className="bg-white p-2.5">
            <div className="text-[11px] font-bold text-slate-600">Standard PN / Item</div>
            <div className="text-sm font-mono font-extrabold text-sky-800 mt-0.5 flex items-center gap-1.5">
              <span className="truncate">{decoded.standardPn}</span>
              <button
                type="button"
                onClick={() => handleCopy('STD_PN', decoded.standardPn)}
                title="Copy Standard PN"
                className="text-slate-500 hover:text-slate-950 shrink-0"
              >
                {copiedKey === 'STD_PN' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>
          <div className="bg-white p-2.5">
            <div className="text-[11px] font-bold text-slate-600">Loại / Size</div>
            <div className="text-xs font-mono font-bold text-slate-950 mt-1">
              {decoded.gender === 'M' ? 'Male (Pin)' : 'Female (Socket)'} · Sz {decoded.contactSize}
              {decoded.isReducedOrEnlargedBarrel ? `/${decoded.wireBarrelSize}` : ''}
            </div>
          </div>
          <div className="bg-white p-2.5">
            <div className="text-[11px] font-bold text-slate-600">Cỡ dây cho phép</div>
            <div className="text-xs font-mono font-bold text-slate-950 mt-1 truncate">
              {decoded.permittedWireGauge}
            </div>
          </div>
        </div>

        {/* ==================== VERIFICATION STATUS BANNER ==================== */}
        {decoded.officialVerified ? (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 px-3.5 py-2.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Đã đối chiếu chính xác theo {decoded.officialSource}</span>
              </div>
              <span className="font-mono text-[11px] font-bold text-emerald-900">
                {decoded.family.tempClass}
              </span>
            </div>
            <div className="text-xs font-bold text-slate-950">{decoded.family.title}</div>
            <p className="text-xs text-slate-800 leading-relaxed">{decoded.family.barrelNote}</p>
            {decoded.supersededBy && (
              <div className="text-xs font-semibold text-amber-900 bg-amber-100/80 border border-amber-300 rounded-lg px-2.5 py-1.5">
                Lưu ý thay thế (Superseded): Mã mới tương đương là{' '}
                <span className="font-mono font-extrabold">{decoded.supersededBy}</span>
              </div>
            )}
            {decoded.cautionNote && (
              <div className="flex items-start gap-2 text-xs font-semibold text-amber-950 bg-amber-50 border border-amber-300 rounded-lg px-2.5 py-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{decoded.cautionNote}</span>
              </div>
            )}
          </div>
        ) : directBinMatch ? (
          <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50/80 px-3.5 py-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-950">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Khớp mã M39029 BIN {directBinMatch.bin} theo DMC Tooling Guide</span>
              </div>
              <div className="inline-flex items-center gap-1">
                {decodeBinDigits(directBinMatch.bin).map((b, i) => (
                  <span
                    key={i}
                    title={`${b.digit} - ${b.nameEn}`}
                    className="w-4 h-4 rounded-xs border border-slate-500 inline-block"
                    style={{ backgroundColor: b.hex }}
                  />
                ))}
              </div>
            </div>
            <div className="text-xs font-mono font-extrabold text-slate-950">
              {directBinMatch.m39029Pn} · {directBinMatch.contactType} Size {directBinMatch.size}
            </div>
            <div className="text-xs font-semibold text-slate-800">{directBinMatch.connectorSeries}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
              <div className="bg-white rounded-lg border border-emerald-200 p-2">
                <span className="text-[11px] font-bold text-slate-600 block">Kìm ép + Positioner (DMC):</span>
                <span className="font-mono font-extrabold text-sky-900">{directBinMatch.crimpToolPrimary}</span>
                {directBinMatch.crimpToolAlt && (
                  <span className="font-mono text-[11px] text-slate-700 block">{directBinMatch.crimpToolAlt}</span>
                )}
              </div>
              <div className="bg-white rounded-lg border border-emerald-200 p-2">
                <span className="text-[11px] font-bold text-slate-600 block">Tool Cắm / Rút:</span>
                <span className="font-mono font-extrabold text-slate-950">{directBinMatch.insRemTool}</span>
                {directBinMatch.dmcMetalTool && (
                  <span className="font-mono text-[11px] text-slate-700 block">DMC Kim loại: {directBinMatch.dmcMetalTool}</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border-2 border-amber-300 bg-amber-50 px-3.5 py-3 space-y-1.5">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-extrabold text-amber-950">
                  {decoded.family.espmChapter} — Chưa nạp bảng PDF chi tiết cho chương này
                </div>
                <p className="text-xs text-slate-800 leading-relaxed">
                  {decoded.unverifiedChapterNote}
                </p>
                <div className="text-[11px] font-mono font-semibold text-slate-700">
                  Dòng giắc dự kiến: {decoded.family.matingSeries}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== VERIFIED OFFICIAL AIRBUS TABLES ==================== */}
        {decoded.officialVerified && (
          <div className="space-y-4">
            {/* SVG Cross-section Schematic */}
            <ContactDiagramSvg decoded={decoded} />

            {/* 1. COLOR IDENTIFICATION TABLE */}
            {decoded.colorRingRows.length > 0 && (
              <section className="bg-white border border-slate-300 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-300 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                    1. Vòng màu nhận diện (Color Rings)
                  </h3>
                  <span className="font-mono text-[11px] font-bold text-slate-700">
                    Item {decoded.itemCode}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                        <th className="py-2 px-3">Chuẩn</th>
                        <th className="py-2 px-3">Ring A</th>
                        <th className="py-2 px-3">Ring B</th>
                        <th className="py-2 px-3">Ring C</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {decoded.colorRingRows.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                            {row.spec}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">{renderColorPill(row.ringA)}</td>
                          <td className="py-2 px-3 whitespace-nowrap">{renderColorPill(row.ringB)}</td>
                          <td className="py-2 px-3 whitespace-nowrap">{renderColorPill(row.ringC)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 2. INSERTION / EXTRACTION TOOLS TABLE */}
            {decoded.insertionExtractionRows.length > 0 && (
              <section className="bg-white border border-slate-300 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-300 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                    2. Tool Cắm / Rút (Insertion &amp; Extraction)
                  </h3>
                  <span className="font-mono text-[11px] font-bold text-slate-700">
                    {decoded.family.releaseType}
                  </span>
                </div>
                <div className="divide-y divide-slate-200">
                  {decoded.insertionExtractionRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="px-3.5 py-2.5 flex items-start justify-between gap-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                          <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-900 font-mono">
                            {row.characteristics}
                          </span>
                          <span className="text-sky-900">{row.utilization}</span>
                          <span className="text-slate-500">· {row.norm}</span>
                        </div>
                        <div className="text-xs font-mono font-extrabold text-sky-800 break-words flex flex-wrap items-center gap-1.5">
                          <span>{row.pn}</span>
                          {(() => {
                            const dmcEq = resolveDmcEquivalent(row.pn);
                            return dmcEq ? (
                              <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-950 text-[10px] font-bold">
                                DMC: {dmcEq.dmcPn}
                              </span>
                            ) : null;
                          })()}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-800 flex items-center gap-1.5">
                          <span>Màu:</span>
                          {renderColorPill(row.color)}
                        </div>
                        {row.note && (
                          <div className="text-[11px] font-semibold text-amber-900">{row.note}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(`IE_${idx}`, row.pn)}
                        title={`Copy ${row.pn}`}
                        className="shrink-0 min-w-[36px] min-h-[36px] rounded-lg border border-slate-300 bg-slate-50 hover:border-sky-700 text-slate-700 flex items-center justify-center"
                      >
                        {copiedKey === `IE_${idx}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 3. WIRE STRIPPING TABLE */}
            {decoded.strippingRows.length > 0 && (
              <section className="bg-white border border-slate-300 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-300 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                    3. Tuốt dây (Wire Stripping)
                  </h3>
                  <span className="font-mono text-[11px] font-bold text-slate-700">
                    ESPM 20-33
                  </span>
                </div>
                <div className="divide-y divide-slate-200">
                  {decoded.strippingRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="px-3.5 py-2.5 flex items-start justify-between gap-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0 space-y-0.5 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-slate-800">{row.wireGauge}</span>
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-950 font-mono font-extrabold">
                            Chiều dài: {row.lengthMm}
                          </span>
                        </div>
                        <div className="font-mono font-bold text-slate-950">
                          {row.norm}: {row.pn}
                        </div>
                        {(row.die || row.color) && (
                          <div className="text-[11px] font-semibold text-slate-700 flex flex-wrap items-center gap-1.5">
                            {row.die && <span>Lưỡi/Die: <strong className="font-mono text-slate-950">{row.die}</strong></span>}
                            {row.color && (
                              <>
                                <span>·</span>
                                {renderColorPill(row.color)}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(`ST_${idx}`, `${row.pn}${row.die ? ` / ${row.die}` : ''}`)}
                        title="Copy Stripping Tool"
                        className="shrink-0 min-w-[36px] min-h-[36px] rounded-lg border border-slate-300 bg-slate-50 hover:border-sky-700 text-slate-700 flex items-center justify-center"
                      >
                        {copiedKey === `ST_${idx}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 4. HAND CRIMPING TOOL MATRIX */}
            {decoded.crimpingRows.length > 0 && (
              <section className="bg-white border border-slate-300 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                    4. Bảng Kìm ép cốt &amp; Selector (Hand Crimping)
                  </h3>
                  {wireAwgNum && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-700 text-white font-mono text-[11px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      Đang đánh dấu AWG {wireAwgNum}
                    </span>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                        <th className="py-2 px-3">AWG</th>
                        <th className="py-2 px-3">Kìm ép (Tool P/N)</th>
                        <th className="py-2 px-3">Turret / Positioner</th>
                        <th className="py-2 px-3">Màu</th>
                        <th className="py-2 px-3 text-center">Selector</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {decoded.crimpingRows.map((row, idx) => {
                        const isMatched = doesCrimpingGaugeMatch(row.wireGauge, wireAwgNum);
                        return (
                          <tr
                            key={idx}
                            className={isMatched ? 'bg-sky-50/90' : 'hover:bg-slate-50'}
                          >
                            <td className="py-2 px-3 font-mono font-extrabold text-slate-950 whitespace-nowrap">
                              {row.wireGauge}
                              {isMatched && (
                                <span className="ml-1.5 text-[10px] font-sans font-bold text-sky-800">
                                  ★
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3 font-mono font-bold text-sky-900 whitespace-nowrap">
                              <div>{row.toolPn}</div>
                              {(() => {
                                const eq = resolveDmcEquivalent(row.toolPn);
                                return eq ? (
                                  <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-sky-100 text-sky-950 text-[10px] font-extrabold">
                                    DMC {eq.dmcPn}
                                  </span>
                                ) : (
                                  <span className="block text-[10px] font-normal text-slate-500">
                                    {row.toolNorm}
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="py-2 px-3 font-mono font-bold text-slate-950">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span>{row.posPn}</span>
                                {(() => {
                                  const eq = resolveDmcEquivalent(row.posPn);
                                  return eq ? (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-950 text-[10px] font-extrabold">
                                      DMC {eq.dmcPn}
                                    </span>
                                  ) : null;
                                })()}
                              </div>
                              <span className="text-[10px] font-normal text-slate-500">
                                {row.posNorm}
                              </span>
                              {row.note && (
                                <div className="text-[10px] font-sans font-semibold text-amber-900 mt-0.5">
                                  {row.note}
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              {renderColorPill(row.posColor)}
                            </td>
                            <td className="py-2 px-3 text-center whitespace-nowrap">
                              <span
                                className={`inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-lg font-mono font-extrabold ${
                                  isMatched
                                    ? 'bg-sky-700 text-white'
                                    : 'bg-slate-200 text-slate-950'
                                }`}
                              >
                                {row.selector}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 5. USE WITH & SEALING NOTES */}
            {(decoded.useWith || decoded.sealingNote) && (
              <section className="bg-white border border-slate-300 rounded-xl overflow-hidden text-xs">
                <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-300">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
                    5. Phạm vi sử dụng (Use With) &amp; Bọc kín (Sealing)
                  </h3>
                </div>
                <div className="divide-y divide-slate-200">
                  {decoded.useWith?.plug && (
                    <div className="px-3.5 py-2.5">
                      <div className="text-[11px] font-bold text-slate-600">Plug:</div>
                      <div className="font-mono font-semibold text-slate-950 mt-0.5 leading-relaxed">
                        {decoded.useWith.plug}
                      </div>
                    </div>
                  )}
                  {decoded.useWith?.receptacle && (
                    <div className="px-3.5 py-2.5">
                      <div className="text-[11px] font-bold text-slate-600">Receptacle:</div>
                      <div className="font-mono font-semibold text-slate-950 mt-0.5 leading-relaxed">
                        {decoded.useWith.receptacle}
                      </div>
                    </div>
                  )}
                  {decoded.useWith?.other && (
                    <div className="px-3.5 py-2.5">
                      <div className="text-[11px] font-bold text-slate-600">
                        Modules / Terminal Blocks / Relay Bases / Splices:
                      </div>
                      <div className="font-mono font-semibold text-slate-950 mt-0.5 leading-relaxed">
                        {decoded.useWith.other}
                      </div>
                    </div>
                  )}
                  {decoded.useWith?.dummyContact && (
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-600">Dummy Contact:</span>
                      <span className="font-mono font-extrabold text-sky-900">
                        {decoded.useWith.dummyContact}
                      </span>
                    </div>
                  )}
                  {decoded.sealingNote && (
                    <div className="px-3.5 py-2.5 bg-slate-50">
                      <div className="text-[11px] font-bold text-slate-600">Sealing Sleeve:</div>
                      <div className="text-slate-900 font-medium mt-0.5 leading-relaxed">
                        {decoded.sealingNote}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}
            {/* 6. MATCHED REAL-PHOTO DMC TOOLS + GO/NO-GO GAGE + PULL TEST */}
            <DmcMatchedToolsStrip
              tools={matchedDmcTools}
              wireAwg={wireAwgNum}
              onOpenToolLibrary={() => setActiveSubTab('library')}
            />
          </div>
        )}

        {/* ==================== REAL OFFICIAL AIRBUS ESPM DOCUMENTS FROM eDOC ==================== */}
        <section className="bg-white border border-slate-300 rounded-2xl overflow-hidden">
          <div className="px-3.5 py-3 bg-slate-100 border-b border-slate-300 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-sky-700 shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold text-slate-950 truncate">
                  Tài liệu ESPM gốc (eDOC) — khớp "{effectiveDocQuery}"
                </h3>
              </div>
              <span className="font-mono text-xs font-bold text-sky-800 shrink-0">
                {espmHits.length} mục
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={manualQueryOverride}
                onChange={(e) => setManualQueryOverride(e.target.value)}
                placeholder={`Tìm trực tiếp trong ${espmDocuments.length} mục ESPM gốc (VD: EN3155-016, E0170, 20-48-24)...`}
                className="w-full h-10 pl-9 pr-9 bg-white border border-slate-300 focus:border-sky-700 rounded-xl text-sm sm:text-xs font-mono font-semibold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
              />
              {manualQueryOverride && (
                <button
                  type="button"
                  onClick={() => setManualQueryOverride('')}
                  aria-label="Quay lại tìm theo Standard PN"
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {ESPM_DOC_QUICK_TOPICS.map((t) => {
                const active = effectiveDocQuery.toUpperCase() === t.query.toUpperCase();
                return (
                  <button
                    key={t.query}
                    type="button"
                    onClick={() => setManualQueryOverride(t.query)}
                    className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-mono whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white font-bold'
                        : 'bg-white border-slate-300 text-slate-800 font-semibold'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {espmDocuments.length === 0 ? (
            <div className="p-4 text-xs text-slate-600">
              Chưa nạp file <span className="font-mono font-bold">*_ESPM.json.gz</span> cho lô
              FSN đang chọn.
            </div>
          ) : espmHits.length === 0 ? (
            <div className="p-4 text-xs text-slate-600">
              Không tìm thấy mục nào trong ESPM gốc chứa "{effectiveDocQuery}". Thử gõ mã chuẩn
              như <span className="font-mono font-bold">EN3155-016</span>,{' '}
              <span className="font-mono font-bold">EN3155-018</span> hoặc{' '}
              <span className="font-mono font-bold">20-48-21</span>.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 max-h-[360px] overflow-y-auto">
              {espmHits.map((hit) => (
                <button
                  key={`${hit.doc.mro_id}-${hit.doc.ata}`}
                  type="button"
                  onClick={() => {
                    setInDocSearch('');
                    setReadingDoc({ doc: hit.doc, highlightTerm: hit.matchedTerm });
                  }}
                  className="w-full px-3.5 py-3 text-left hover:bg-sky-50/70 active:bg-sky-100 transition-colors flex items-start justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-mono text-xs font-extrabold text-sky-800">
                        {hit.doc.ata}
                      </span>
                      <span className="text-xs font-bold text-slate-950">
                        {hit.doc.title || 'Airbus ESPM Document'}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-700 leading-relaxed line-clamp-2">
                      {renderHighlighted(hit.snippet, hit.matchedTerm)}
                    </p>
                    <div className="text-[10px] font-mono text-slate-500">
                      {hit.doc.eff || 'ALL'} · {hit.matchCount} kết quả khớp
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}
        </section>
        </>
        )}
      </div>

      {/* ==================== FULL OFFICIAL ESPM DOCUMENT READER MODAL ==================== */}
      {readingDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setReadingDoc(null)}
        >
          <div
            className="w-full sm:max-w-3xl bg-white rounded-t-3xl sm:rounded-2xl h-[88dvh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="px-4 py-3 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="font-mono text-xs font-extrabold text-sky-800">
                  ESPM {readingDoc.doc.ata} · {readingDoc.doc.eff || 'ALL'}
                </div>
                <h3 className="text-sm font-bold text-slate-950 mt-0.5">
                  {readingDoc.doc.title || 'Airbus ESPM Technical Document'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReadingDoc(null)}
                aria-label="Đóng tài liệu ESPM"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={inDocSearch}
                  onChange={(e) => setInDocSearch(e.target.value)}
                  placeholder={`Lọc dòng trong tài liệu này (VD: ${readingDoc.highlightTerm}, M81969, strip, crimp)...`}
                  className="w-full h-10 pl-9 pr-9 bg-white border border-slate-300 focus:border-sky-700 rounded-xl text-sm sm:text-xs font-mono text-slate-950 placeholder:font-sans placeholder:text-slate-500 focus:outline-none"
                />
                {inDocSearch && (
                  <button
                    type="button"
                    onClick={() => setInDocSearch('')}
                    aria-label="Xóa lọc trong tài liệu"
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2 text-xs font-mono text-slate-900 leading-relaxed">
              {readerLines.length === 0 ? (
                <p className="font-sans text-slate-600">
                  Không có dòng nào chứa "{inDocSearch}" trong mục này.
                </p>
              ) : (
                readerLines.map((line, i) => (
                  <p
                    key={i}
                    className="break-words whitespace-pre-wrap border-b border-slate-100 pb-1.5"
                  >
                    {renderHighlighted(line, inDocSearch.trim() || readingDoc.highlightTerm)}
                  </p>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
