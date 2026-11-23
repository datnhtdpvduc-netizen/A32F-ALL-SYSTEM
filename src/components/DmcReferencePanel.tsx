import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Gauge,
  Palette,
  Search,
  Wrench,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  BIN_DIGIT_COLORS,
  DMC_PULL_TEST_TABLE,
  DMC_TOOL_CATALOG,
  DmcToolCategory,
  DmcToolEntry,
  M39029_BIN_DATABASE,
  M39029BinEntry,
  decodeBinDigits,
  lookupPullTestByAwg,
} from '../data/dmcToolingGuide';

/* ============================================================================
 * SHARED PHOTO LIGHTBOX MODAL
 * ============================================================================ */

const ToolPhotoModal: React.FC<{
  tool: DmcToolEntry | null;
  onClose: () => void;
}> = ({ tool, onClose }) => {
  if (!tool) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-300 flex flex-col max-h-[90dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-200 flex items-start justify-between gap-3 bg-slate-50">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-extrabold text-sky-900">{tool.dmcPn}</span>
              <span className="font-mono text-xs font-bold text-slate-600">{tool.milPn}</span>
            </div>
            <div className="text-xs font-bold text-slate-900 mt-0.5">{tool.name}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng ảnh tool"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-200 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-3 bg-white">
          <div className="rounded-xl border border-slate-200 bg-white p-2 flex items-center justify-center">
            <img
              src={tool.imagePath}
              alt={`${tool.dmcPn} (${tool.milPn})`}
              className="max-h-[48dvh] w-auto object-contain rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-bold text-slate-600">Dải dây / Cỡ chân</div>
              <div className="font-mono font-extrabold text-slate-950 mt-0.5">{tool.wireRange}</div>
            </div>
            {tool.gagePn && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] font-bold text-emerald-900">Dưỡng kiểm chuẩn GO/NO-GO</div>
                <div className="font-mono font-extrabold text-emerald-950 mt-0.5">{tool.gagePn}</div>
                {tool.gageCheck && (
                  <div className="text-[11px] font-semibold text-emerald-900 mt-0.5">{tool.gageCheck}</div>
                )}
              </div>
            )}
          </div>

          <p className="text-xs text-slate-800 leading-relaxed">{tool.summaryVi}</p>
          <div className="text-[11px] font-mono text-slate-500">
            Nguồn: DMC Tooling Guide for High Reliability Electrical Systems · Trang {tool.pdfPage}
            {tool.nsn ? ` · NSN ${tool.nsn}` : ''}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 1. COMPACT MATCHED DMC TOOL PHOTO STRIP (EMBEDDED IN ESPM CONTACT VIEW)
 * ============================================================================ */

export const DmcMatchedToolsStrip: React.FC<{
  tools: DmcToolEntry[];
  wireAwg?: string | null;
  onOpenToolLibrary?: () => void;
}> = ({ tools, wireAwg, onOpenToolLibrary }) => {
  const [zoomedTool, setZoomedTool] = useState<DmcToolEntry | null>(null);
  const pullTest = useMemo(() => lookupPullTestByAwg(wireAwg), [wireAwg]);

  if (tools.length === 0 && !pullTest) return null;

  return (
    <section className="bg-white border border-slate-300 rounded-xl overflow-hidden">
      <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Wrench className="w-3.5 h-3.5 text-sky-700 shrink-0" />
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
            Hình ảnh Tool thực tế &amp; Kiểm chuẩn (DMC Manual)
          </h3>
        </div>
        {onOpenToolLibrary && (
          <button
            type="button"
            onClick={onOpenToolLibrary}
            className="text-[11px] font-bold text-sky-800 hover:underline"
          >
            Xem toàn bộ thư viện DMC →
          </button>
        )}
      </div>

      {pullTest && (
        <div className="px-3.5 py-2 bg-sky-50 border-b border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-sky-950">
            <Gauge className="w-4 h-4 text-sky-700 shrink-0" />
            <span>Lực kéo tối thiểu mối ép (Pull Test · AWG {pullTest.awg}):</span>
          </div>
          <div className="font-mono font-extrabold text-sky-900">
            MIL-SPEC ≥ {pullTest.milLbf} lbf ({pullTest.milNewton} N)
            {pullTest.ulLbf ? ` · UL ≥ ${pullTest.ulLbf} lbf` : ''}
          </div>
        </div>
      )}

      {tools.length > 0 && (
        <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {tools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => setZoomedTool(tool)}
              className="text-left rounded-xl border border-slate-200 hover:border-sky-600 bg-slate-50/70 hover:bg-white transition-all overflow-hidden flex flex-col group"
            >
              <div className="relative h-32 bg-white border-b border-slate-200 p-2 flex items-center justify-center">
                <img
                  src={tool.imagePath}
                  alt={tool.dmcPn}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain"
                />
                <span className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-slate-900/75 text-white flex items-center justify-center opacity-80 group-hover:opacity-100">
                  <ZoomIn className="w-3.5 h-3.5" />
                </span>
                <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/80 text-white font-mono text-[10px] font-bold">
                  DMC p.{tool.pdfPage}
                </span>
              </div>
              <div className="p-2.5 space-y-1 flex-1">
                <div className="flex items-baseline justify-between gap-1.5">
                  <span className="font-mono text-xs font-extrabold text-sky-900">
                    {tool.dmcPn}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-slate-600 truncate">
                    {tool.milPn}
                  </span>
                </div>
                <div className="text-[11px] font-bold text-slate-900 line-clamp-1">
                  {tool.name}
                </div>
                {tool.gagePn && (
                  <div className="text-[10px] font-mono font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
                    Gage: {tool.gagePn}
                    {tool.gageCheck ? ` · ${tool.gageCheck.replace('Kiểm chuẩn GO/NO-GO ', '')}` : ''}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      <ToolPhotoModal tool={zoomedTool} onClose={() => setZoomedTool(null)} />
    </section>
  );
};

/* ============================================================================
 * 2. M39029 BIN CODE & 3-COLOR-BAND INTERACTIVE DECODER
 * ============================================================================ */

const BinContactSvg: React.FC<{
  digits: [number, number, number];
  contactType?: string;
  binCode: string;
}> = ({ digits, contactType, binCode }) => {
  const c1 = BIN_DIGIT_COLORS[digits[0]] || BIN_DIGIT_COLORS[0];
  const c2 = BIN_DIGIT_COLORS[digits[1]] || BIN_DIGIT_COLORS[0];
  const c3 = BIN_DIGIT_COLORS[digits[2]] || BIN_DIGIT_COLORS[0];
  const isSocket = contactType?.toLowerCase().includes('socket');

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
          Chiều đọc 3 vòng màu M39029 (DMC p.29): Đầu ống dây → Đầu tiếp xúc
        </span>
        <span className="font-mono text-xs font-extrabold text-sky-900 bg-sky-100 px-2 py-0.5 rounded">
          BIN {binCode}
        </span>
      </div>

      <svg
        viewBox="0 0 540 120"
        className="w-full max-w-xl mx-auto h-auto block"
        role="img"
        aria-label={`Sơ đồ vòng màu BIN ${binCode}`}
      >
        {/* Reading direction arrow */}
        <line x1="78" y1="18" x2="290" y2="18" stroke="#0369a1" strokeWidth="2" />
        <polygon points="290,14 300,18 290,22" fill="#0369a1" />
        <text x="185" y="13" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369a1">
          ĐỌC TỪ ĐUÔI DÂY → ĐẦU TIẾP XÚC (1st · 2nd · 3rd)
        </text>

        {/* Wire Barrel End (Left) */}
        <rect x="44" y="42" width="210" height="32" rx="4" fill="#d4af37" stroke="#78350f" strokeWidth="1.5" />
        {/* Inspection hole */}
        <circle cx="96" cy="58" r="4.5" fill="#1e293b" />

        {/* 3 Color Bands */}
        <rect x="132" y="42" width="16" height="32" fill={c1.hex} stroke="#334155" strokeWidth="1" />
        <rect x="164" y="42" width="16" height="32" fill={c2.hex} stroke="#334155" strokeWidth="1" />
        <rect x="196" y="42" width="16" height="32" fill={c3.hex} stroke="#334155" strokeWidth="1" />

        {/* Shoulder / Retention collar */}
        <rect x="254" y="36" width="38" height="44" rx="3" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />

        {/* Mating End (Right) */}
        {isSocket ? (
          <>
            <rect x="292" y="41" width="188" height="34" rx="4" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
            <line x1="430" y1="58" x2="480" y2="58" stroke="#475569" strokeWidth="2" />
            <text x="386" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
              SOCKET (Cái)
            </text>
          </>
        ) : (
          <>
            <rect x="292" y="47" width="174" height="22" rx="3" fill="#e2b84b" stroke="#78350f" strokeWidth="1.5" />
            <polygon points="466,47 492,54 492,62 466,69" fill="#e2b84b" stroke="#78350f" strokeWidth="1.5" />
            <text x="378" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#451a03">
              PIN (Đực)
            </text>
          </>
        )}

        {/* Labels below bands */}
        <text x="72" y="96" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
          Wire Barrel
        </text>
        <text x="140" y="94" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">
          1: {c1.digit}
        </text>
        <text x="140" y="108" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
          {c1.nameEn}
        </text>
        <text x="172" y="94" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">
          2: {c2.digit}
        </text>
        <text x="172" y="108" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
          {c2.nameEn}
        </text>
        <text x="204" y="94" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">
          3: {c3.digit}
        </text>
        <text x="204" y="108" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
          {c3.nameEn}
        </text>
        <text x="410" y="96" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
          Mating End
        </text>
      </svg>
    </div>
  );
};

export const DmcBinDecoderView: React.FC<{
  initialQuery?: string;
  onSelectContactForEspm?: (pn: string) => void;
}> = ({ initialQuery = '', onSelectContactForEspm }) => {
  const [bandDigits, setBandDigits] = useState<[number, number, number]>([3, 6, 0]);
  const [searchText, setSearchText] = useState<string>(initialQuery);
  const [copiedBin, setCopiedBin] = useState<string | null>(null);

  const composedBin = `${bandDigits[0]}${bandDigits[1]}${bandDigits[2]}`;

  const handleCopy = (key: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedBin(key);
    setTimeout(() => setCopiedBin((prev) => (prev === key ? null : prev)), 1500);
  };

  const exactMatch = useMemo<M39029BinEntry | null>(
    () => M39029_BIN_DATABASE.find((item) => item.bin === composedBin) || null,
    [composedBin]
  );

  const filteredList = useMemo(() => {
    const q = searchText.trim().toUpperCase();
    if (!q) return M39029_BIN_DATABASE;
    return M39029_BIN_DATABASE.filter(
      (item) =>
        item.bin.includes(q) ||
        item.m39029Pn.toUpperCase().includes(q) ||
        item.connectorSeries.toUpperCase().includes(q) ||
        item.crimpToolPrimary.toUpperCase().includes(q) ||
        (item.crimpToolAlt && item.crimpToolAlt.toUpperCase().includes(q)) ||
        item.insRemTool.toUpperCase().includes(q) ||
        item.size.toUpperCase().includes(q)
    );
  }, [searchText]);

  const selectEntry = (entry: M39029BinEntry) => {
    const d = entry.bin.split('').map(Number);
    if (d.length === 3) {
      setBandDigits([d[0], d[1], d[2]]);
    }
  };

  const handleDirectBinInput = (val: string) => {
    setSearchText(val);
    const digitsOnly = val.replace(/\D/g, '');
    if (digitsOnly.length === 3) {
      setBandDigits([Number(digitsOnly[0]), Number(digitsOnly[1]), Number(digitsOnly[2])]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search + Quick BIN input */}
      <div className="bg-white border border-slate-300 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-sky-700 shrink-0" />
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-950">
              Giải mã M39029 BIN Code (3 vòng màu)
            </h3>
          </div>
          <span className="text-[11px] font-mono font-bold text-slate-600">
            SAE AS39029 · DMC Guide
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-sky-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => handleDirectBinInput(e.target.value)}
            placeholder="Nhập 3 số BIN (VD: 360, 348, 552, 597, 110) hoặc mã giắc (38999, ARINC 600, Relay)..."
            className="w-full h-11 pl-10 pr-9 bg-slate-50 border-2 border-slate-300 focus:border-sky-700 focus:bg-white rounded-xl text-base sm:text-sm font-mono font-bold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => setSearchText('')}
              aria-label="Xóa tìm kiếm BIN"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 3-Band Interactive Color Selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {([0, 1, 2] as const).map((bandIdx) => {
            const selectedDigit = bandDigits[bandIdx];
            const selectedColor = BIN_DIGIT_COLORS[selectedDigit];
            const bandLabels = [
              'Vòng 1 (Gần đầu dây)',
              'Vòng 2 (Vòng giữa)',
              'Vòng 3 (Gần đầu tiếp xúc)',
            ];
            return (
              <div key={bandIdx} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 mb-2">
                  <span>{bandLabels[bandIdx]}</span>
                  <span className="font-mono font-extrabold text-slate-950">
                    {selectedDigit} · {selectedColor.nameEn}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {BIN_DIGIT_COLORS.map((c) => {
                    const active = selectedDigit === c.digit;
                    return (
                      <button
                        key={c.digit}
                        type="button"
                        onClick={() => {
                          const next: [number, number, number] = [...bandDigits] as [
                            number,
                            number,
                            number,
                          ];
                          next[bandIdx] = c.digit;
                          setBandDigits(next);
                        }}
                        title={`${c.digit} - ${c.nameEn} (${c.nameVi})`}
                        className={`h-9 rounded-lg font-mono text-xs font-extrabold border-2 transition-transform ${
                          active
                            ? 'border-sky-700 scale-105 ring-2 ring-sky-400/60'
                            : 'border-slate-300 hover:scale-105'
                        }`}
                        style={{
                          backgroundColor: c.hex,
                          color: c.textDark ? '#0f172a' : '#ffffff',
                        }}
                      >
                        {c.digit}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Contact SVG Preview */}
        <BinContactSvg
          digits={bandDigits}
          contactType={exactMatch?.contactType}
          binCode={composedBin}
        />

        {/* Decoded Result Card */}
        {exactMatch ? (
          <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50/70 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-base font-extrabold text-slate-950">
                    {exactMatch.m39029Pn}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-sky-700 text-white font-mono text-xs font-bold">
                    {exactMatch.contactType} · Size {exactMatch.size}
                  </span>
                </div>
                <div className="text-xs font-bold text-emerald-950 mt-1">
                  {exactMatch.connectorSeries}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy(exactMatch.bin, exactMatch.m39029Pn)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white border border-slate-300 text-xs font-mono font-bold text-slate-900 flex items-center gap-1"
                >
                  {copiedBin === exactMatch.bin ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-600" />
                  )}
                  Copy PN
                </button>
                {onSelectContactForEspm && exactMatch.m39029Pn.startsWith('M39029/101') && (
                  <button
                    type="button"
                    onClick={() => onSelectContactForEspm(exactMatch.m39029Pn)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-sky-700 text-white text-xs font-bold"
                  >
                    Mở bảng ESPM
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-white rounded-lg border border-slate-200 p-2.5">
                <div className="text-[11px] font-bold text-slate-600">Kìm ép cốt &amp; Positioner (DMC)</div>
                <div className="font-mono font-extrabold text-sky-900 mt-0.5">
                  {exactMatch.crimpToolPrimary}
                </div>
                {exactMatch.crimpToolAlt && (
                  <div className="font-mono text-[11px] font-semibold text-slate-700 mt-0.5">
                    Thay thế: {exactMatch.crimpToolAlt}
                  </div>
                )}
              </div>
              <div className="bg-white rounded-lg border border-slate-200 p-2.5">
                <div className="text-[11px] font-bold text-slate-600">Tool Cắm / Rút (Ins/Rem)</div>
                <div className="font-mono font-extrabold text-slate-950 mt-0.5">
                  {exactMatch.insRemTool}
                </div>
                {exactMatch.dmcMetalTool && (
                  <div className="font-mono text-[11px] font-semibold text-slate-700 mt-0.5">
                    Bản kim loại DMC: {exactMatch.dmcMetalTool}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 font-semibold">
            Mã BIN <span className="font-mono font-extrabold">{composedBin}</span> ({decodeBinDigits(composedBin).map((c) => c.nameEn).join(' – ')}) chưa nằm trong danh mục hàng không phổ biến bên dưới. Chọn một BIN trong bảng tra nhanh để xem đầy đủ tool DMC.
          </div>
        )}
      </div>

      {/* Quick Reference BIN Table */}
      <section className="bg-white border border-slate-300 rounded-xl overflow-hidden">
        <div className="px-3.5 py-2.5 bg-slate-100 border-b border-slate-300 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
            Bảng tra nhanh M39029 BIN Code hàng không ({filteredList.length} mã)
          </h3>
          <span className="text-[11px] font-semibold text-slate-600">Chạm dòng để xem 3 vòng màu</span>
        </div>

        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
              <tr>
                <th className="py-2 px-3">BIN / Màu</th>
                <th className="py-2 px-3">M39029 P/N</th>
                <th className="py-2 px-3">Loại / Sz</th>
                <th className="py-2 px-3">Kìm + Positioner (DMC)</th>
                <th className="py-2 px-3">Cắm / Rút</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredList.map((row) => {
                const bands = decodeBinDigits(row.bin);
                const isSelected = row.bin === composedBin;
                return (
                  <tr
                    key={row.bin}
                    onClick={() => selectEntry(row)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-sky-100/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-extrabold text-slate-950">{row.bin}</span>
                        <span className="inline-flex items-center gap-0.5">
                          {bands.map((b, i) => (
                            <span
                              key={i}
                              title={`${b.digit} ${b.nameEn}`}
                              className="w-3 h-3 rounded-xs border border-slate-400 inline-block"
                              style={{ backgroundColor: b.hex }}
                            />
                          ))}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-sky-900 whitespace-nowrap">
                      <div>{row.m39029Pn}</div>
                      <div className="text-[10px] font-sans font-normal text-slate-600 max-w-[220px] truncate">
                        {row.connectorSeries}
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                      {row.contactType} · {row.size}
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] font-bold text-slate-900">
                      <div>{row.crimpToolPrimary}</div>
                      {row.crimpToolAlt && (
                        <div className="text-[10px] font-normal text-slate-600">{row.crimpToolAlt}</div>
                      )}
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                      {row.insRemTool}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

/* ============================================================================
 * 3. DMC REAL-PHOTO AVIATION TOOL CATALOG + PULL TEST STANDARDS
 * ============================================================================ */

const CATEGORY_TABS: { id: 'all' | DmcToolCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả (15)' },
  { id: 'crimp-8indent', label: 'Kìm ép 8-Indent' },
  { id: 'crimp-open-large', label: 'Die / Coax / Cỡ lớn' },
  { id: 'ins-rem', label: 'Tool Cắm / Rút' },
  { id: 'strip-test', label: 'Tuốt dây & Kiểm chuẩn' },
];

export const DmcToolLibraryView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | DmcToolCategory>('all');
  const [expandedToolIds, setExpandedToolIds] = useState<Record<string, boolean>>({});
  const [zoomedTool, setZoomedTool] = useState<DmcToolEntry | null>(null);
  const [showPullTest, setShowPullTest] = useState(true);

  const filteredTools = useMemo(() => {
    const q = query.trim().toUpperCase();
    return DMC_TOOL_CATALOG.filter((tool) => {
      if (category !== 'all' && tool.category !== category) return false;
      if (!q) return true;
      const inBasic =
        tool.dmcPn.toUpperCase().includes(q) ||
        tool.milPn.toUpperCase().includes(q) ||
        tool.name.toUpperCase().includes(q) ||
        tool.wireRange.toUpperCase().includes(q) ||
        (tool.gagePn && tool.gagePn.toUpperCase().includes(q)) ||
        (tool.pneumaticEquiv && tool.pneumaticEquiv.toUpperCase().includes(q)) ||
        tool.summaryVi.toUpperCase().includes(q);
      if (inBasic) return true;
      return Boolean(
        tool.accessories?.some(
          (a) =>
            a.milPn.toUpperCase().includes(q) ||
            a.dmcPn.toUpperCase().includes(q) ||
            a.description.toUpperCase().includes(q)
        )
      );
    });
  }, [query, category]);

  const toggleExpand = (id: string) => {
    setExpandedToolIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      {/* Search + Category Switcher */}
      <div className="bg-white border border-slate-300 rounded-xl p-3.5 space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-sky-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm MIL P/N hoặc DMC P/N (VD: AF8, AFM8, K42, TH163, 86-2, G125, M81969/30, GMT232)..."
            className="w-full h-11 pl-10 pr-9 bg-slate-50 border-2 border-slate-300 focus:border-sky-700 focus:bg-white rounded-xl text-base sm:text-sm font-mono font-bold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xóa tìm kiếm tool"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`min-h-[34px] px-3 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-sky-700 border-sky-700 text-white'
                    : 'bg-white border-slate-300 text-slate-800 hover:border-slate-500'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Real-Photo Tool Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredTools.map((tool) => {
          const isExpanded = Boolean(expandedToolIds[tool.id]) || Boolean(query.trim() && tool.accessories?.length);
          return (
            <article
              key={tool.id}
              className="bg-white border border-slate-300 rounded-xl overflow-hidden flex flex-col"
            >
              {/* Photo Header */}
              <button
                type="button"
                onClick={() => setZoomedTool(tool)}
                className="relative h-44 bg-white border-b border-slate-200 p-3 flex items-center justify-center group"
              >
                <img
                  src={tool.imagePath}
                  alt={`${tool.dmcPn} - ${tool.milPn}`}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain"
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/80 text-white font-mono text-[10px] font-bold">
                  DMC Manual p.{tool.pdfPage}
                </span>
                <span className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-slate-900/75 text-white flex items-center justify-center opacity-85 group-hover:opacity-100">
                  <ZoomIn className="w-4 h-4" />
                </span>
              </button>

              {/* Spec Body */}
              <div className="p-3.5 space-y-2 flex-1 flex flex-col">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-mono text-base font-extrabold text-sky-900">
                      {tool.dmcPn}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                      {tool.milPn}
                    </span>
                  </div>
                  <h4 className="text-xs font-extrabold text-slate-950 mt-1">{tool.name}</h4>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{tool.summaryVi}</p>

                <div className="space-y-1 text-[11px] pt-1">
                  <div className="flex items-start justify-between gap-2 border-t border-slate-100 pt-1.5">
                    <span className="font-bold text-slate-600 shrink-0">Dải dây:</span>
                    <span className="font-mono font-bold text-slate-950 text-right">{tool.wireRange}</span>
                  </div>
                  {tool.gagePn && (
                    <div className="flex items-start justify-between gap-2 border-t border-slate-100 pt-1.5">
                      <span className="font-bold text-emerald-800 shrink-0">GO/NO-GO:</span>
                      <span className="font-mono font-extrabold text-emerald-950 text-right">
                        {tool.gagePn} {tool.gageCheck ? `(${tool.gageCheck.replace('Kiểm chuẩn GO/NO-GO ', '')})` : ''}
                      </span>
                    </div>
                  )}
                  {tool.pneumaticEquiv && (
                    <div className="flex items-start justify-between gap-2 border-t border-slate-100 pt-1.5">
                      <span className="font-bold text-slate-600 shrink-0">Bản khí nén:</span>
                      <span className="font-mono font-bold text-slate-900 text-right">{tool.pneumaticEquiv}</span>
                    </div>
                  )}
                </div>

                {/* Expandable Accessories / Turrets / Positioners Cross-Reference */}
                {tool.accessories && tool.accessories.length > 0 && (
                  <div className="pt-2 mt-auto">
                    <button
                      type="button"
                      onClick={() => toggleExpand(tool.id)}
                      className="w-full min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold text-slate-900 flex items-center justify-between"
                    >
                      <span>
                        Quy đổi MIL ↔ DMC ({tool.accessories.length} đầu Turret / Positioner / Die)
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-600" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-600" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 border border-slate-200 rounded-lg overflow-hidden max-h-56 overflow-y-auto">
                        <table className="w-full text-[11px] text-left border-collapse">
                          <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                            <tr>
                              <th className="py-1.5 px-2">MIL P/N</th>
                              <th className="py-1.5 px-2">DMC P/N</th>
                              <th className="py-1.5 px-2">Ứng dụng</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {tool.accessories.map((acc) => (
                              <tr key={`${acc.milPn}-${acc.dmcPn}`} className="hover:bg-sky-50/50">
                                <td className="py-1.5 px-2 font-mono font-bold text-slate-800 whitespace-nowrap">
                                  {acc.milPn}
                                </td>
                                <td className="py-1.5 px-2 font-mono font-extrabold text-sky-900 whitespace-nowrap">
                                  {acc.dmcPn}
                                </td>
                                <td className="py-1.5 px-2 text-slate-700">{acc.description}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Minimum Wire Pull Test Table (DMC p. 189) */}
      <section className="bg-white border border-slate-300 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowPullTest((v) => !v)}
          className="w-full px-3.5 py-2.5 bg-slate-100 border-b border-slate-300 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-sky-700 shrink-0" />
            <span className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
              Bảng lực kéo tối thiểu mối ép cốt (Wire Pull Test · DMC p.189)
            </span>
          </div>
          {showPullTest ? (
            <ChevronUp className="w-4 h-4 text-slate-600" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-600" />
          )}
        </button>

        {showPullTest && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700">
                  <th className="py-2 px-3">Wire AWG</th>
                  <th className="py-2 px-3">MIL-SPEC (AS22520 / AS7928)</th>
                  <th className="py-2 px-3">UL 486A</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {DMC_PULL_TEST_TABLE.map((row) => (
                  <tr key={row.awg} className="hover:bg-slate-50">
                    <td className="py-1.5 px-3 font-extrabold text-slate-950">AWG {row.awg}</td>
                    <td className="py-1.5 px-3 font-extrabold text-sky-900">
                      {row.milLbf} lbf ({row.milNewton} N)
                    </td>
                    <td className="py-1.5 px-3 font-semibold text-slate-700">
                      {row.ulLbf ? `${row.ulLbf} lbf (${row.ulNewton} N)` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ToolPhotoModal tool={zoomedTool} onClose={() => setZoomedTool(null)} />
    </div>
  );
};
