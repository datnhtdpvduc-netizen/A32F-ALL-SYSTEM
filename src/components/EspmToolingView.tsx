import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Maximize2,
  Search,
  Wrench,
  BookOpen,
  ClipboardList,
} from 'lucide-react';
import {
  decodeContactPartNumber,
  ESPM_QUICK_PRESETS,
} from '../data/espmDatabase';
import { ParsedWireEntry } from '../types/avionics';
import { ContactDiagramSvg } from './ContactDiagramSvg';

interface EspmToolingViewProps {
  contactPn: string;
  onContactPnChange: (pn: string) => void;
  contextWire?: ParsedWireEntry | null;
  compact?: boolean;
  onExpandFullView?: () => void;
}

export const EspmToolingView: React.FC<EspmToolingViewProps> = ({
  contactPn,
  onContactPnChange,
  contextWire,
  compact = false,
  onExpandFullView,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const decoded = useMemo(() => decodeContactPartNumber(contactPn), [contactPn]);

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1500);
  };

  const handleCopyToolCribSheet = () => {
    const lines = [
      `AIRBUS ESPM TOOL CRIB REQUEST — ${decoded.rawPn}`,
      `Standard PN: ${decoded.standardPn} (${decoded.family.espmChapter})`,
      `Contact: ${decoded.genderLabel} · Cavity Size ${decoded.contactSize} · Barrel Size ${decoded.wireBarrelSize}`,
      contextWire
        ? `Wire Context: FIN ${contextWire.localFin} | Wire ${contextWire.wireNumber} (${contextWire.wireType}) | Plug/Pin ${contextWire.localPlug}/${contextWire.localPin}`
        : null,
      `--------------------------------------------------`,
      `1. Insert/Extract (Plastic): ${decoded.tooling.insertExtractPlasticPn} [${decoded.tooling.insertExtractPlasticColor}]`,
      `2. Insert/Extract (Metal):   ${decoded.tooling.insertExtractMetalPn}`,
      `3. Crimping Tool:            ${decoded.tooling.crimpToolPn}`,
      `4. Positioner / Turret:      ${decoded.tooling.positionerOrTurretPn}`,
      `5. Selector Setting:         ${decoded.recommendedSelector}`,
      `6. Go/No-Go Gage:            ${decoded.tooling.goNoGoGagePn}`,
      `7. Wire Strip Tool:          ${decoded.tooling.stripToolPn} (Blade: ${decoded.tooling.stripBladePn})`,
      `8. Strip Length:             ${decoded.tooling.stripLengthMm}`,
      `9. Sealing Plug:             ${decoded.tooling.sealingPlugPn}`,
      `10. Pull Test Min:           ${decoded.tooling.pullTestMinN}`,
    ].filter(Boolean);

    handleCopy('TOOL_CRIB', lines.join('\n'));
  };

  const toolingRows = [
    {
      key: 'extract_plastic',
      category: 'Tool rút / cắm (Nhựa)',
      pn: decoded.tooling.insertExtractPlasticPn,
      detail: `${decoded.tooling.insertExtractPlasticColor} · ${decoded.family.releaseType}`,
      accent: true,
    },
    {
      key: 'extract_metal',
      category: 'Tool rút / cắm (Kim loại)',
      pn: decoded.tooling.insertExtractMetalPn,
      detail: 'Dùng khi giắc chặt hoặc mật độ chân cao (ESPM 20-53-21)',
      accent: false,
    },
    {
      key: 'crimp_tool',
      category: 'Kìm ép cốt (Crimping Tool)',
      pn: decoded.tooling.crimpToolPn,
      detail: decoded.tooling.crimpToolModel,
      accent: true,
    },
    {
      key: 'positioner',
      category: 'Đầu định vị (Positioner / Turret)',
      pn: decoded.tooling.positionerOrTurretPn,
      detail: `${decoded.recommendedSelector} · Gage kiểm chuẩn: ${decoded.tooling.goNoGoGagePn}`,
      accent: false,
    },
    {
      key: 'strip_tool',
      category: 'Kìm tuốt dây (Strip Tool)',
      pn: decoded.tooling.stripToolPn,
      detail: `Lưỡi dao: ${decoded.tooling.stripBladePn} · Chiều dài tuốt: ${decoded.tooling.stripLengthMm}`,
      accent: false,
    },
    {
      key: 'sealing_plug',
      category: 'Nút bịt lỗ trống (Sealing Plug)',
      pn: decoded.tooling.sealingPlugPn,
      detail: `Lực kéo kiểm tra (Pull Test): ${decoded.tooling.pullTestMinN}`,
      accent: false,
    },
  ];

  const b2Steps = [
    {
      step: '01',
      title: 'Ngắt nguồn & xác nhận chân',
      desc: `Mở CB cấp nguồn, đối chiếu Plug/Pin trên AWL/AWM và kiểm tra chiều mũi tên trên giắc (${decoded.family.releaseType}).`,
    },
    {
      step: '02',
      title: 'Rút contact (Extraction)',
      desc: `Lồng đầu màu Trắng/Rút của ${decoded.tooling.insertExtractPlasticPn.split(' ')[0]} ôm sát dây từ phía sau, đẩy thẳng cho tới khi mở lẫy giữ rồi rút cả dây + tool ra đồng thời.`,
    },
    {
      step: '03',
      title: 'Tuốt dây đúng chuẩn',
      desc: `Dùng ${decoded.tooling.stripToolPn.split('/')[0].trim()} (lưỡi ${decoded.tooling.stripBladePn.split(' ')[0]}), tuốt đúng ${decoded.tooling.stripLengthMm}, không làm xước sợi lõi đồng.`,
    },
    {
      step: '04',
      title: 'Ép cốt & kiểm tra lỗ quan sát',
      desc: `Kiểm chuẩn kìm ${decoded.tooling.crimpToolPn.split(' ')[0]} bằng ${decoded.tooling.goNoGoGagePn}, chỉnh ${decoded.recommendedSelector}, ép hết hành trình bánh cóc và soi thấy lõi đồng qua Inspection Hole.`,
    },
    {
      step: '05',
      title: 'Cắm lại & kiểm tra kéo nhẹ',
      desc: `Dùng đầu màu Insert đẩy contact vào lỗ cavity tới khi nghe tiếng "click", kéo nhẹ dây xác nhận đã khóa chốt giữ. Lỗ trống bịt bằng ${decoded.tooling.sealingPlugPn.split(' ')[0]}.`,
    },
  ];

  return (
    <div className="flex flex-col bg-slate-50 text-slate-950">
      {/* Header Bar */}
      <div className="shrink-0 px-4 py-3 border-b border-slate-300 bg-white flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-sky-700 shrink-0" />
            <h2 className="text-sm font-bold text-slate-950 truncate">
              Bước 3 · Tra cứu ESPM Contact &amp; Tooling
            </h2>
          </div>
          <p className="text-xs font-medium text-slate-700 mt-0.5 truncate">
            Tự động tách Standard PN từ mã Contact đầy đủ để tra cấu tạo &amp; bộ tool B2
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyToolCribSheet}
            className="px-2.5 py-1.5 rounded bg-white hover:bg-slate-100 border border-slate-400 text-xs font-mono font-bold text-slate-900 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {copiedKey === 'TOOL_CRIB' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                Đã copy
              </>
            ) : (
              <>
                <ClipboardList className="w-3.5 h-3.5 text-sky-700" />
                Copy Tool List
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

      {/* Body */}
      <div className="p-3.5 sm:p-5 space-y-4 pb-10">
        {/* Context Wire Strip */}
        {contextWire && (
          <div className="px-3 py-2 bg-white border border-slate-300 rounded text-xs font-mono flex flex-wrap items-center justify-between gap-2">
            <div className="text-slate-900 font-semibold">
              <span className="text-sky-800 font-extrabold">{contextWire.localFin}</span>
              <span className="text-slate-500 mx-1.5">·</span>
              <span className="font-bold text-slate-950">Wire {contextWire.wireNumber}</span>
              <span className="text-slate-500 mx-1.5">·</span>
              <span className="text-amber-800 font-bold">
                {contextWire.localPlug}/{contextWire.localPin}
              </span>
              <span className="text-slate-500 mx-1.5">·</span>
              <span className="text-slate-800">
                {contextWire.wireType}
                {contextWire.wireColorSuffix ? `/${contextWire.wireColorSuffix}` : ''}
                {contextWire.gaugeAwg ? ` (${contextWire.gaugeAwg})` : ''}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-slate-700">
              {contextWire.contactSource === 'EDOC'
                ? 'Nguồn: eDOC AWL'
                : 'JSON hiện chưa có Contact PN — nhập mã thực từ AWL vào ô dưới để tra ESPM'}
            </span>
          </div>
        )}

        {/* Contact PN Input + Preset Switcher */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-sky-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={contactPn}
              onChange={(e) => onContactPnChange(e.target.value)}
              placeholder="Nhập Contact PN đầy đủ (VD: EN3155-018M1618, EN3155-009F2020, M39029/58-360)..."
              className="w-full pl-9 pr-24 py-2 bg-white border border-slate-400 focus:border-sky-700 rounded text-sm font-mono font-bold text-slate-950 placeholder-slate-500 focus:outline-none"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono font-bold text-slate-700">
              ESPM 20-48
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-800 mr-1">Mẫu phổ biến:</span>
            {ESPM_QUICK_PRESETS.slice(0, compact ? 5 : 8).map((preset) => {
              const active = decoded.rawPn === preset.pn;
              return (
                <button
                  key={preset.pn}
                  type="button"
                  onClick={() => onContactPnChange(preset.pn)}
                  title={preset.usage}
                  className={`px-2 py-1 rounded border text-[11px] font-mono transition-colors ${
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

        {/* Standard PN Extraction Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-300 border border-slate-300 rounded overflow-hidden">
          <div className="bg-white p-2.5">
            <div className="text-[11px] font-bold text-slate-700">Contact PN đầy đủ</div>
            <div className="text-sm font-mono font-extrabold text-slate-950 mt-0.5 truncate">
              {decoded.rawPn}
            </div>
          </div>
          <div className="bg-white p-2.5">
            <div className="text-[11px] font-bold text-slate-700">ESPM Standard PN</div>
            <div className="text-sm font-mono font-extrabold text-sky-800 mt-0.5 flex items-center gap-1.5">
              <span>{decoded.standardPn}</span>
              <button
                type="button"
                onClick={() => handleCopy('STD_PN', decoded.standardPn)}
                title="Copy Standard PN"
                className="text-slate-600 hover:text-slate-950"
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
            <div className="text-[11px] font-bold text-slate-700">Loại tiếp điểm</div>
            <div className="text-xs font-mono font-bold text-slate-950 mt-1">
              {decoded.genderLabel}
            </div>
          </div>
          <div className="bg-white p-2.5">
            <div className="text-[11px] font-bold text-slate-700">Cỡ Cavity / Barrel</div>
            <div className="text-xs font-mono font-bold text-slate-950 mt-1">
              Size {decoded.contactSize} / Barrel {decoded.wireBarrelSize}
              {decoded.isReducedOrEnlargedBarrel && (
                <span className="text-amber-800 ml-1">(Biến cỡ)</span>
              )}
            </div>
          </div>
        </div>

        {/* Contact Structural Summary */}
        <div className="text-xs text-slate-900 leading-relaxed space-y-1">
          <div className="font-bold text-slate-950">{decoded.family.title}</div>
          <div className="text-slate-700 font-mono font-semibold text-[11px]">
            {decoded.family.espmChapter} · {decoded.family.tempClass} · {decoded.family.plating}
          </div>
          <p className="text-slate-800 font-medium pt-0.5">{decoded.family.barrelNote}</p>
        </div>

        {/* Technical SVG Schematic */}
        <ContactDiagramSvg decoded={decoded} />

        {/* Main Grid: Tooling Table + Specs/Procedure */}
        <div className={compact ? 'space-y-4' : 'grid grid-cols-1 xl:grid-cols-12 gap-5'}>
          {/* ESPM Tooling Specification Table */}
          <div className={compact ? '' : 'xl:col-span-7'}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Bảng tra Tooling ESPM (Cavity Size {decoded.contactSize})
              </h3>
              <span className="text-[11px] font-mono font-bold text-slate-800">
                Wire: {decoded.tooling.wireRangeAwg} ({decoded.tooling.wireCrossSectionMm2})
              </span>
            </div>

            <div className="border border-slate-300 rounded overflow-hidden divide-y divide-slate-300">
              {toolingRows.map((row) => (
                <div
                  key={row.key}
                  className="bg-white hover:bg-slate-50 px-3 py-2.5 flex items-start justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11px] font-bold text-slate-700">{row.category}</div>
                    <div
                      className={`text-xs font-mono font-extrabold break-words ${
                        row.accent ? 'text-sky-800' : 'text-slate-950'
                      }`}
                    >
                      {row.pn}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-800">{row.detail}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(row.key, row.pn)}
                    title={`Copy ${row.pn}`}
                    className="shrink-0 mt-0.5 p-1.5 rounded border border-slate-300 bg-slate-50 hover:border-sky-700 text-slate-700 hover:text-slate-950 transition-colors"
                  >
                    {copiedKey === row.key ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Right/Lower Column: Material Specs + B2 5-Step Procedure */}
          <div className={compact ? 'space-y-4' : 'xl:col-span-5 space-y-4'}>
            {/* Contact Identification & Mating Series */}
            <div className="border border-slate-300 rounded bg-white divide-y divide-slate-300 text-xs">
              <div className="px-3 py-2 flex items-center justify-between">
                <span className="font-bold text-slate-700">Vòng màu nhận diện</span>
                <span className="flex items-center gap-2 font-mono font-bold text-slate-950">
                  {decoded.tooling.colorBands.map((b, i) => (
                    <span key={`${b.name}-${i}`} className="inline-flex items-center gap-1">
                      <span
                        className="w-2.5 h-2.5 rounded-xs border border-slate-600 inline-block"
                        style={{ backgroundColor: b.hex }}
                      />
                      {b.name}
                    </span>
                  ))}
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between gap-3">
                <span className="font-bold text-slate-700 shrink-0">Dòng Connector</span>
                <span className="font-mono font-semibold text-right text-slate-950">
                  {decoded.family.matingSeries}
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between gap-3">
                <span className="font-bold text-slate-700 shrink-0">Vật liệu / Lớp mạ</span>
                <span className="font-mono font-semibold text-right text-slate-950">
                  {decoded.family.baseMaterial} · {decoded.family.plating}
                </span>
              </div>
              <div className="px-3 py-2 flex items-center justify-between gap-3">
                <span className="font-bold text-slate-700 shrink-0">Selector theo AWG</span>
                <span className="font-mono text-right text-sky-800 font-extrabold">
                  {decoded.recommendedSelector}
                </span>
              </div>
            </div>

            {/* 5-Step B2 Procedure */}
            <div className="border border-slate-300 rounded bg-white overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-300 bg-slate-100 flex items-center gap-2 text-xs font-bold text-slate-950">
                <BookOpen className="w-3.5 h-3.5 text-sky-700" />
                Quy trình B2 rút &amp; ép cốt theo ESPM
              </div>
              <ol className="divide-y divide-slate-200">
                {b2Steps.map((item) => (
                  <li key={item.step} className="px-3 py-2 text-xs flex gap-2.5">
                    <span className="font-mono text-[11px] font-extrabold text-sky-800 shrink-0 pt-0.5">
                      {item.step}
                    </span>
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-950">{item.title}</div>
                      <div className="text-slate-800 font-medium leading-relaxed">{item.desc}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
