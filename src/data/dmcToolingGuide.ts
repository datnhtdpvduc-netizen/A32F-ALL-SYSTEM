/**
 * DMC (Daniels Manufacturing Corporation) Aviation Tooling Guide
 * Verbatim technical data & M39029 BIN Code cross-reference extracted from:
 *   "DMC Tooling Guide for High Reliability Electrical Systems" (Copyright 2023)
 */

import type { DecodedContactResult } from './espmTypes';

export interface DmcAccessoryCrossRef {
  milPn: string;
  dmcPn: string;
  description: string;
  nsn?: string;
}

export type DmcToolCategory =
  | 'crimp-8indent'
  | 'crimp-open-large'
  | 'ins-rem'
  | 'strip-test';

export interface DmcToolEntry {
  id: string;
  milPn: string;
  dmcPn: string;
  name: string;
  category: DmcToolCategory;
  categoryLabel: string;
  imagePath: string;
  pdfPage: number;
  wireRange: string;
  specs: string;
  gagePn?: string;
  gageCheck?: string;
  pneumaticEquiv?: string;
  nsn?: string;
  summaryVi: string;
  accessories?: DmcAccessoryCrossRef[];
}

export const DMC_TOOL_CATALOG: DmcToolEntry[] = [
  {
    id: 'af8',
    milPn: 'M22520/1-01',
    dmcPn: 'AF8',
    name: 'Standard 8-Indent Crimp Tool (Upper Range)',
    category: 'crimp-8indent',
    categoryLabel: 'Kìm ép 8-Indent',
    imagePath: '/assets/dmc-tools/af8.png',
    pdfPage: 12,
    wireRange: '12 – 26 AWG',
    specs: '8-Step Selector · Length 9¾" (248 mm) · Weight 15 oz (425 g)',
    gagePn: 'G125 (M22520/3-1)',
    gageCheck: 'Kiểm chuẩn GO/NO-GO tại Selector #4',
    pneumaticEquiv: 'WA27F (M22520/29-01)',
    nsn: '5120-01-335-8571',
    summaryVi:
      'Kìm ép 8-indent cỡ tiêu chuẩn cho contact Size 12, 16, 20 (EN3155, M39029, MIL-DTL-38999, MIL-DTL-26482, ARINC 600). Dùng đầu Turret Head (TH) hoặc Single Positioner (TP/UH).',
    accessories: [
      { milPn: 'M22520/1-02', dmcPn: 'TH1A', description: 'Turret Head — Sz 12/16/20 (MIL-26482, 83723, EN3155)', nsn: '5120-00-132-8947' },
      { milPn: 'M22520/1-03', dmcPn: 'TH4', description: 'Turret Head — MIL-C-5015 / MS', nsn: '5120-00-017-9582' },
      { milPn: 'M22520/1-04', dmcPn: 'TH163', description: 'Turret Head — MIL-DTL-38999 S.I/II/III/IV & EN3155', nsn: '5120-00-027-0723' },
      { milPn: 'M22520/1-05', dmcPn: 'UH2-5', description: 'Universal Adjustable Turret Head (3-position)' },
      { milPn: 'M22520/1-06', dmcPn: 'TP45', description: 'Single Position Head' },
      { milPn: 'M22520/1-07', dmcPn: 'TP85', description: 'Single Position Head' },
      { milPn: 'M22520/1-08', dmcPn: 'TH199S', description: 'Turret Head — MIL-C-81511 / EN3155' },
      { milPn: 'M22520/1-09', dmcPn: 'TP360', description: 'Single Position Head' },
      { milPn: 'M22520/1-10', dmcPn: 'TP365', description: 'Single Position Head' },
      { milPn: 'M22520/1-11', dmcPn: 'TP465', description: 'Positioner — ARINC 600 Sz 12 (M39029/93-540, /94-604)' },
      { milPn: 'M22520/1-12', dmcPn: 'TH270', description: 'Turret Head' },
      { milPn: 'M22520/1-13', dmcPn: 'TH285', description: 'Turret Head' },
      { milPn: 'M22520/1-14', dmcPn: 'TH286', description: 'Turret Head' },
      { milPn: 'M22520/1-15', dmcPn: 'TP485', description: 'Single Position Head' },
      { milPn: 'M22520/1-16', dmcPn: 'TP513', description: 'Single Position Head' },
      { milPn: 'M22520/1-17', dmcPn: 'TP651', description: 'Single Position Head' },
      { milPn: 'M22520/1-18', dmcPn: 'TH343', description: 'Turret Head — Relay Sockets MIL-DTL-12883 (M39029/101)' },
    ],
  },
  {
    id: 'afm8',
    milPn: 'M22520/2-01',
    dmcPn: 'AFM8',
    name: 'Miniature 8-Indent Crimp Tool (Lower Range)',
    category: 'crimp-8indent',
    categoryLabel: 'Kìm ép 8-Indent',
    imagePath: '/assets/dmc-tools/afm8.png',
    pdfPage: 14,
    wireRange: '20 – 32 AWG',
    specs: '8-Step Selector · Length 6¾" (171 mm) · Weight 10 oz (283 g)',
    gagePn: 'G125 (M22520/3-1)',
    gageCheck: 'Kiểm chuẩn GO/NO-GO tại Selector #8',
    pneumaticEquiv: 'WA22 (M22520/28-01)',
    nsn: '5120-00-165-3910',
    summaryVi:
      'Kìm ép 8-indent cỡ nhỏ (miniature) chuyên dụng cho contact Size 22, 22D, 22M, 20 và chân tín hiệu dây 20–32 AWG. Dùng đầu Positioner dòng "K".',
    accessories: [
      { milPn: 'M22520/2-02', dmcPn: 'K1S', description: 'Positioner — Sz 20 (MIL-26482, 83723, EN3155)' },
      { milPn: 'M22520/2-03', dmcPn: 'K60S', description: 'Positioner' },
      { milPn: 'M22520/2-04', dmcPn: 'K151', description: 'Positioner' },
      { milPn: 'M22520/2-05', dmcPn: 'K3', description: 'Positioner' },
      { milPn: 'M22520/2-06', dmcPn: 'K41', description: 'Positioner — 38999 S.II Sz 22D Socket (M39029/57-354) & EN3155' },
      { milPn: 'M22520/2-07', dmcPn: 'K40', description: 'Positioner — 38999 S.I/III/IV Sz 22D Socket (M39029/56-348)' },
      { milPn: 'M22520/2-08', dmcPn: 'K13-1', description: 'Positioner — ARINC 600 Sz 20 / D-Sub / EN3155' },
      { milPn: 'M22520/2-09', dmcPn: 'K42', description: 'Positioner — 38999 Sz 22D Pin (M39029/58-360) & EN3155-016 Sz 22' },
      { milPn: 'M22520/2-10', dmcPn: 'K43', description: 'Positioner — 38999 Sz 20 Pin/Skt (M39029/58-363, /56-351)' },
      { milPn: 'M22520/2-11', dmcPn: 'K287', description: 'Positioner' },
      { milPn: 'M22520/2-12', dmcPn: 'K286', description: 'Positioner' },
      { milPn: 'M22520/2-13', dmcPn: 'K338', description: 'Positioner' },
      { milPn: 'M22520/2-16', dmcPn: 'K339', description: 'Positioner' },
      { milPn: 'M22520/2-19', dmcPn: 'K330-2', description: 'Positioner — Relay Sockets MIL-DTL-12883' },
      { milPn: 'M22520/2-23', dmcPn: 'K267-1', description: 'Positioner — ARINC 600 Sz 22 (M39029/93-597, /94-601)' },
      { milPn: 'M22520/2-28', dmcPn: 'K373-1', description: 'Positioner' },
      { milPn: 'M22520/2-29', dmcPn: 'K372-1', description: 'Positioner' },
      { milPn: 'M22520/2-32', dmcPn: 'K496', description: 'Positioner — AS81714 Terminal Junctions (M39029/1-507)' },
      { milPn: 'M22520/2-34', dmcPn: 'K323', description: 'Positioner — Coax Inner Pin' },
      { milPn: 'M22520/2-35', dmcPn: 'K532-1', description: 'Positioner — Coax Inner Contact' },
      { milPn: 'M22520/2-37', dmcPn: 'K709', description: 'Positioner — Twinax Sz 8 Inner (M39029/90-529, /91-530)' },
    ],
  },
  {
    id: 'mh860',
    milPn: 'M22520/7-01',
    dmcPn: 'MH860',
    name: 'Intermediate 8-Indent Crimp Tool (Middle Range)',
    category: 'crimp-8indent',
    categoryLabel: 'Kìm ép 8-Indent',
    imagePath: '/assets/dmc-tools/mh860.png',
    pdfPage: 15,
    wireRange: '16 – 28 AWG',
    specs: '8-Step Selector · Middle Range for Sz 16/20/22/22D contacts',
    gagePn: 'G145 (M22520/3-3)',
    gageCheck: 'Kiểm chuẩn GO/NO-GO bằng dưỡng G145 (M22520/3-3)',
    pneumaticEquiv: 'WA22P',
    nsn: '5120-00-133-1747',
    summaryVi:
      'Kìm ép 8-indent dải trung (16–28 AWG) rất phổ biến trong bộ kit bảo dưỡng hiện trường vì 1 thân kìm ép được cả Size 16, 20 lẫn 22D. Dùng Positioner dòng "86".',
    accessories: [
      { milPn: 'M22520/7-02', dmcPn: '86-1S', description: 'Positioner — Sz 20 (MIL-26482, 83723, EN3155)' },
      { milPn: 'M22520/7-03', dmcPn: '86-2', description: 'Positioner — Sz 16 (MIL-26482, ARINC 600, EN3155)' },
      { milPn: 'M22520/7-04', dmcPn: '86-3', description: 'Positioner — 38999 Sz 16 Pin/Skt (M39029/58-364, /56-352)' },
      { milPn: 'M22520/7-05', dmcPn: '86-4', description: 'Positioner — 38999 S.I/III/IV Sz 22D Skt (M39029/56-348)' },
      { milPn: 'M22520/7-06', dmcPn: '86-5', description: 'Positioner — 38999 S.II Sz 22D Skt (M39029/57-354)' },
      { milPn: 'M22520/7-07', dmcPn: '86-6', description: 'Positioner — 38999 Sz 22D Pin (M39029/58-360)' },
      { milPn: 'M22520/7-08', dmcPn: '86-7', description: 'Positioner — 38999 Sz 20 Pin/Skt (M39029/58-363, /56-351)' },
      { milPn: 'M22520/7-09', dmcPn: '86-11S', description: 'Positioner — Terminal Junctions' },
      { milPn: 'M22520/7-10', dmcPn: '86-12S', description: 'Positioner — Terminal Junctions' },
      { milPn: 'M22520/7-11', dmcPn: '86-19', description: 'Positioner — Relay Socket M39029/101-552 (Sz 22)' },
      { milPn: 'M22520/7-12', dmcPn: '86-20', description: 'Positioner — Relay Socket M39029/101-553 (Sz 20)' },
      { milPn: 'M22520/7-13', dmcPn: '86-21', description: 'Positioner — Relay Socket M39029/101-554 (Sz 16)' },
      { milPn: 'M22520/7-14', dmcPn: '86-30-1', description: 'Positioner — ARINC 600 Sz 20 (M39029/93-598, /94-602)' },
    ],
  },
  {
    id: 'hx4',
    milPn: 'M22520/5-01 · M22520/10-01',
    dmcPn: 'HX4 / HX3',
    name: 'Open Frame Interchangeable Die Crimp Tool',
    category: 'crimp-open-large',
    categoryLabel: 'Kìm Die / Coax / Cỡ lớn',
    imagePath: '/assets/dmc-tools/hx4_hx3.png',
    pdfPage: 91,
    wireRange: 'Coax / Triax / Twinax / Terminals',
    specs: 'HX4 (M22520/5-01) dùng khuôn Y-Die · HX3 (M22520/10-01) dùng khuôn X-Die',
    pneumaticEquiv: 'HX23 / HX29',
    summaryVi:
      'Kìm khung hở thay khuôn (Interchangeable Die) chuyên ép vỏ chống nhiễu Coax, Twinax, Triax, đầu cốt cách điện AS7928 và ống nối splice M81824.',
    accessories: [
      { milPn: 'M22520/5-05', dmcPn: 'Y197', description: 'Hex Die — Coax / Shield Ferrules' },
      { milPn: 'M22520/5-100', dmcPn: 'Y501', description: 'Die — Insulated Terminals AS7928 (26–10 AWG)' },
      { milPn: 'M22520/5-101', dmcPn: 'Y527', description: 'Die — Insulated Terminals' },
      { milPn: 'M22520/5-102', dmcPn: 'Y539', description: 'Die — Environmental Splice (12–16 AWG)' },
      { milPn: 'M22520/5-103', dmcPn: 'Y540', description: 'Die — Environmental Splice (16–26 AWG)' },
      { milPn: 'M22520/5-105', dmcPn: 'Y631', description: 'Hex Die — Twinax Sz 8 Outer Ferrule (M39029/90-529, /91-530)' },
    ],
  },
  {
    id: 'gmt232',
    milPn: 'M22520/37-01',
    dmcPn: 'GMT232',
    name: 'Environmental Splice Crimp Tool',
    category: 'crimp-open-large',
    categoryLabel: 'Kìm Die / Coax / Cỡ lớn',
    imagePath: '/assets/dmc-tools/gmt232.png',
    pdfPage: 100,
    wireRange: '12 – 26 AWG (Red / Blue / Yellow)',
    specs: '3 khoang màu: Red (26–20), Blue (20–16), Yellow (16–12) · Tương đương TE AD1377',
    gagePn: 'G411 (M22520/39-01)',
    gageCheck: 'Kiểm chuẩn 3 khoang Red/Blue/Yellow bằng dưỡng G411',
    summaryVi:
      'Kìm ép ống nối kín môi trường (Environmental Splice) chuẩn M81824/1, /6, /7, /8, /9, /10, /11, /14 và NSA936808 trên tàu bay Airbus.',
  },
  {
    id: 'wa23',
    milPn: 'M22520/23-01 · M22520/48-01',
    dmcPn: 'WA23 / HD23',
    name: 'Heavy Duty Large Gauge 4-Indent Crimp Tool',
    category: 'crimp-open-large',
    categoryLabel: 'Kìm Die / Coax / Cỡ lớn',
    imagePath: '/assets/dmc-tools/wa23_large.png',
    pdfPage: 106,
    wireRange: '8 AWG – 4/0 AWG',
    specs: 'WA23: Khí nén (Pneumatic) · HD23: Thủy lực tay (Hydraulic) · 4-Indent',
    gagePn: 'G693 (Size 8 Die WA23-2)',
    gageCheck: 'Kiểm chuẩn Die WA23-2 bằng dưỡng G693',
    summaryVi:
      'Dụng cụ ép 4-indent cho dây nguồn cỡ lớn (Size 8 đến 4/0 AWG), dùng cho chân ABS2230, EN3155-003/008 Size 10/8, thanh cái nguồn động lực.',
    accessories: [
      { milPn: 'M22520/23-02', dmcPn: 'WA23-2', description: 'Die Assembly — Contact Size 8 (Gage G693)' },
      { milPn: 'M22520/23-09', dmcPn: 'WA23-9', description: 'Locator — Contact Size 8' },
      { milPn: 'EN3155-003/008 Sz 10', dmcPn: 'WA23-101DA + WA23-102L', description: 'Die & Locator cho chân EN3155003/008 F 1010 (AWG 10)' },
    ],
  },
  {
    id: 'gs_circular',
    milPn: 'M22520/4-01 · M22520/31-01',
    dmcPn: 'GS100-1 / GS200-1',
    name: 'Circular Indent Outer Shield Crimp Tools',
    category: 'crimp-open-large',
    categoryLabel: 'Kìm Die / Coax / Cỡ lớn',
    imagePath: '/assets/dmc-tools/gs_circular.png',
    pdfPage: 18,
    wireRange: 'Coax / Shielded Sz 16 & Sz 12',
    specs: 'GS100-1 (Sz 16, Pos GP295, Gage G120) · GS200-1 (Sz 12, Pos G2P330, Gage G443)',
    gagePn: 'G120 / G443',
    gageCheck: 'G120 cho GS100-1 · G443 cho GS200-1',
    summaryVi:
      'Kìm ép vòng ngoài 4-indent (Circular Indent) chuyên dụng cho vỏ bọc chống nhiễu của chân Coaxial Size 16 (M39029/76-/78) và Size 12 (M39029/28, /75, /102, /103).',
  },
  {
    id: 'pneumatic_wa',
    milPn: 'M22520/29-01 · M22520/28-01',
    dmcPn: 'WA27F / WA22P / WA22SS',
    name: 'Pneumatic Crimp Tools (Shop Bench)',
    category: 'crimp-8indent',
    categoryLabel: 'Kìm ép 8-Indent',
    imagePath: '/assets/dmc-tools/pneumatic_wa.png',
    pdfPage: 16,
    wireRange: '12 – 32 AWG',
    specs: 'WA27F = bản khí nén của AF8 · WA22 = bản khí nén của AFM8 · WA22P = bản khí nén của MH860',
    gagePn: 'G125 / G145',
    gageCheck: 'Dùng chung dưỡng kiểm chuẩn G125 (WA27F/WA22) và G145 (WA22P)',
    summaryVi:
      'Phiên bản chạy khí nén dùng trong xưởng Avionics Shop (dùng chung 100% đầu Turret TH/TP, Positioner K và 86 với kìm tay AF8/AFM8/MH860).',
  },
  {
    id: 'm81969_ins_rem',
    milPn: 'M81969/14 · M81969/1 · M81969/8',
    dmcPn: 'DAK / DRK & M81969',
    name: 'Contact Installing & Removal Tools (Wired)',
    category: 'ins-rem',
    categoryLabel: 'Tool Cắm / Rút Contact',
    imagePath: '/assets/dmc-tools/m81969_ins_rem.png',
    pdfPage: 165,
    wireRange: 'Size 22D, 22, 20, 16, 12, 10, 8',
    specs: 'Bản nhựa màu tiêu chuẩn M81969/14 & Bản thân kim loại bền bỉ DMC DAK (Cắm) / DRK (Rút)',
    summaryVi:
      'Bộ tool cắm/rút contact có dây (Rear Release). Bản nhựa M81969/14 tiện dụng tại tàu bay; bản kim loại DAK/DRK chịu lực tốt hơn khi thao tác mật độ chân dày.',
    accessories: [
      { milPn: 'M81969/14-01', dmcPn: 'DAK95-22MB / DRK95-22MB', description: 'Size 22D — Green (Cắm) / White (Rút)' },
      { milPn: 'M81969/14-02', dmcPn: 'DAK83-20B / DRK83-20B', description: 'Size 20 — Red (Cắm) / White (Rút)' },
      { milPn: 'M81969/14-03', dmcPn: 'DAK95-16B / DRK95-16B', description: 'Size 16 — Blue (Cắm) / White (Rút)' },
      { milPn: 'M81969/14-04', dmcPn: 'DAK95-12B / DRK95-12B', description: 'Size 12 — Yellow (Cắm) / White (Rút)' },
      { milPn: 'M81969/14-05', dmcPn: 'M81969/14-05', description: 'Size 10 — Grey / White' },
      { milPn: 'M81969/14-10', dmcPn: 'DAK95-20B / DRK95-20B', description: 'Size 20 (38999/EN3155) — Red (Cắm) / Orange (Rút)' },
      { milPn: 'M81969/14-11', dmcPn: 'DAK83-20B / DRK83-20B', description: 'Size 20 — Red (Cắm) / White (Rút)' },
      { milPn: 'M81969/1-01', dmcPn: 'M81969/1-01', description: 'Size 22 Metal Tip (ARINC 600) — Green / White' },
      { milPn: 'M81969/1-02', dmcPn: 'M81969/1-02', description: 'Size 20 Metal Tip (ARINC 600/D-Sub) — Red / White' },
      { milPn: 'M81969/1-03', dmcPn: 'M81969/1-03', description: 'Size 16 Metal Tip (ARINC 600) — Blue / White' },
      { milPn: 'M81969/1-04', dmcPn: 'M81969/1-04', description: 'Size 22D Metal Tip (38999) — Green / White' },
      { milPn: 'M81969/39-01', dmcPn: 'M81969/39-01', description: 'Size 20 — Green / White (D-Sub / Special)' },
    ],
  },
  {
    id: 'm81969_30',
    milPn: 'M81969/30',
    dmcPn: 'DRK105 / DRK110 / DRK276',
    name: 'Unwired Contact Removal Tools',
    category: 'ins-rem',
    categoryLabel: 'Tool Cắm / Rút Contact',
    imagePath: '/assets/dmc-tools/m81969_30_unwired.png',
    pdfPage: 171,
    wireRange: 'Size 22D, 20, 16, 12 (Unwired / Broken Wire)',
    specs: 'M81969/30B-05..13 · Bản đầu nhựa DRK105/DRK110 & Bản đầu kim loại DRK276',
    summaryVi:
      'Tool chuyên rút chân contact bị đứt dây sát đuôi hoặc chân giả (Dummy Contact / Unwired Contact) nằm kẹt trong khoang giắc mà tool M81969/14 thường không đẩy ra được.',
    accessories: [
      { milPn: 'M81969/30B-05', dmcPn: 'DRK505B (DRK110-20-2)', description: 'Size 20 — Red / Silver (MIL-26482, 83723, EN3155)' },
      { milPn: 'M81969/30B-06', dmcPn: 'DRK506B (DRK110-16-2)', description: 'Size 16 — Blue / Silver (MIL-26482, 83723, EN3155)' },
      { milPn: 'M81969/30B-07', dmcPn: 'DRK507B (DRK110-12-2)', description: 'Size 12 — Yellow / Silver (MIL-26482, 83723)' },
      { milPn: 'M81969/30B-08', dmcPn: 'DRK508B (DRK105-22D-2 / DRK276-22D)', description: 'Size 22D — Brown / Brown (38999)' },
      { milPn: 'M81969/30B-11', dmcPn: 'DRK511B (DRK105-20-2 / DRK276-20)', description: 'Size 20 — Red / Brown (38999)' },
      { milPn: 'M81969/30B-12', dmcPn: 'DRK512B (DRK105-16-2 / DRK276-16)', description: 'Size 16 — Blue / Brown (38999)' },
      { milPn: 'M81969/30B-13', dmcPn: 'DRK513B (DRK105-12-2 / DRK276-12)', description: 'Size 12 — Yellow / Brown (38999)' },
    ],
  },
  {
    id: 'strippers',
    milPn: 'AS5768 · ESPM 20-33',
    dmcPn: 'Custom Stripmaster / WSP-1630',
    name: 'Precision Aviation Wire Strippers',
    category: 'strip-test',
    categoryLabel: 'Tuốt dây & Kiểm chuẩn',
    imagePath: '/assets/dmc-tools/strippers.png',
    pdfPage: 5,
    wireRange: '10 – 30 AWG (PTFE / Polyimide / BMS / EN2267)',
    specs: 'Custom Stripmaster (45-17x / L-556x blades), Stripmaster Lite, WSP-1630 (16–30 AWG)',
    summaryVi:
      'Kìm tuốt dây chính xác lưỡi khuôn chữ V/tròn chuẩn hàng không (không làm xước sợi đồng mạ Niken/Bạc của dây PTFE/Polyimide). Có cữ chặn chiều dài tuốt.',
  },
  {
    id: 'gaging',
    milPn: 'M22520/3-1 · M22520/3-3',
    dmcPn: 'G125 / G145 GO-NO-GO Gages',
    name: 'Crimp Tool GO/NO-GO Inspection Gages',
    category: 'strip-test',
    categoryLabel: 'Tuốt dây & Kiểm chuẩn',
    imagePath: '/assets/dmc-tools/af8_gaging.png',
    pdfPage: 13,
    wireRange: 'Kiểm chuẩn đầu ngàm kìm trước ca làm việc',
    specs: 'G125 (Xanh GO: .0390" / Đỏ NO-GO: .0440") · G145 (cho MH860)',
    gagePn: 'G125 / G145',
    gageCheck: 'AF8 đặt Sel #4 · AFM8 đặt Sel #8 · Đầu Xanh phải lọt (GO), đầu Đỏ không được lọt (NO-GO)',
    summaryVi:
      'Dưỡng kiểm tra độ mòn ngàm kìm bắt buộc trước khi bấm cốt trên tàu bay: bóp chặt tay kìm ở nấc quy định, đầu Xanh (GO) phải xuyên qua nhẹ, đầu Đỏ (NO-GO) không được lọt qua.',
  },
  {
    id: 'contact_gages',
    milPn: 'AS39029 Inspection',
    dmcPn: 'CG10 / CG12 / CG16 / CG20 / CG22 / CG23',
    name: 'Contact Pin & Socket Inspection Gages',
    category: 'strip-test',
    categoryLabel: 'Tuốt dây & Kiểm chuẩn',
    imagePath: '/assets/dmc-tools/contact_gages.png',
    pdfPage: 174,
    wireRange: 'Size 10, 12, 16, 20, 22, 22D, 23',
    specs: 'Xác định nhanh cỡ contact và kiểm tra độ rơ/lỏng miệng chân Socket cái',
    summaryVi:
      'Bộ dưỡng kiểm tra lực kẹp và độ giãn miệng chân Socket cái (phát hiện chân lỏng gây chập chờn tín hiệu intermittent trên tàu bay).',
  },
  {
    id: 'ht250',
    milPn: 'Contact Retention Test',
    dmcPn: 'HT250 Series',
    name: 'Contact Retention Test Tool',
    category: 'strip-test',
    categoryLabel: 'Tuốt dây & Kiểm chuẩn',
    imagePath: '/assets/dmc-tools/ht250_retention.png',
    pdfPage: 173,
    wireRange: 'Size 22D – Size 8 (Đầu màu theo cỡ chân)',
    specs: 'Kiểm tra ngàm khóa contact trong giắc sau khi cắm (Push-out retention force)',
    summaryVi:
      'Dụng cụ đo lực giữ ngàm khóa (Retention Clip) của chân contact trong giắc sau khi cắm, đảm bảo chân không bị tụt ngược (pushed-back pin) khi ghép giắc.',
  },
  {
    id: 'mpt250c',
    milPn: 'AS22520 / AS7928 Pull Test',
    dmcPn: 'MPT-250C / HPT-200B',
    name: 'Motorized & Hand Wire Crimp Pull Testers',
    category: 'strip-test',
    categoryLabel: 'Tuốt dây & Kiểm chuẩn',
    imagePath: '/assets/dmc-tools/mpt250c_pulltest.png',
    pdfPage: 184,
    wireRange: 'Lực kéo lên đến 250 lbf (1112 N)',
    specs: 'Tốc độ kéo ổn định chuẩn MIL-SPEC · Kiểm tra lực kéo tuột mối ép cốt',
    summaryVi:
      'Máy thử lực kéo mối ép cốt (Wire Crimp Pull Tester) xác nhận chất lượng kìm và quy trình bấm cốt đạt lực kéo tối thiểu theo bảng tiêu chuẩn UL 486A / MIL-SPEC.',
  },
];

/**
 * Normalized lookup: maps MIL / Airbus tool PNs to DMC P/N and catalog toolId
 */
export interface MilToDmcMatch {
  dmcPn: string;
  toolId: string;
  note?: string;
}

function normalizePnKey(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

const RAW_MIL_TO_DMC: Record<string, MilToDmcMatch> = {
  // Main Crimp Frames
  'M22520/1-01': { dmcPn: 'AF8', toolId: 'af8', note: 'Gage G125 @ Sel #4' },
  'M22520/2-01': { dmcPn: 'AFM8', toolId: 'afm8', note: 'Gage G125 @ Sel #8' },
  'M22520/7-01': { dmcPn: 'MH860', toolId: 'mh860', note: 'Gage G145' },
  'M22520/5-01': { dmcPn: 'HX4', toolId: 'hx4', note: 'Y-Dies' },
  'M22520/10-01': { dmcPn: 'HX3', toolId: 'hx4', note: 'X-Dies' },
  'M22520/23-01': { dmcPn: 'WA23', toolId: 'wa23', note: 'Large Gauge 8–4/0' },
  'M22520/48-01': { dmcPn: 'HD23', toolId: 'wa23', note: 'Hydraulic Large Gauge' },
  'M22520/37-01': { dmcPn: 'GMT232', toolId: 'gmt232', note: 'Gage G411' },
  'M22520/4-01': { dmcPn: 'GS100-1', toolId: 'gs_circular', note: 'Gage G120' },
  'M22520/31-01': { dmcPn: 'GS200-1', toolId: 'gs_circular', note: 'Gage G443' },
  // AF8 Turrets & Positioners
  'M22520/1-02': { dmcPn: 'TH1A', toolId: 'af8' },
  'M22520/1-03': { dmcPn: 'TH4', toolId: 'af8' },
  'M22520/1-04': { dmcPn: 'TH163', toolId: 'af8' },
  'M22520/1-05': { dmcPn: 'UH2-5', toolId: 'af8' },
  'M22520/1-06': { dmcPn: 'TP45', toolId: 'af8' },
  'M22520/1-07': { dmcPn: 'TP85', toolId: 'af8' },
  'M22520/1-08': { dmcPn: 'TH199S', toolId: 'af8' },
  'M22520/1-09': { dmcPn: 'TP360', toolId: 'af8' },
  'M22520/1-10': { dmcPn: 'TP365', toolId: 'af8' },
  'M22520/1-11': { dmcPn: 'TP465', toolId: 'af8' },
  'M22520/1-12': { dmcPn: 'TH270', toolId: 'af8' },
  'M22520/1-13': { dmcPn: 'TH285', toolId: 'af8' },
  'M22520/1-14': { dmcPn: 'TH286', toolId: 'af8' },
  'M22520/1-15': { dmcPn: 'TP485', toolId: 'af8' },
  'M22520/1-16': { dmcPn: 'TP513', toolId: 'af8' },
  'M22520/1-17': { dmcPn: 'TP651', toolId: 'af8' },
  'M22520/1-18': { dmcPn: 'TH343', toolId: 'af8' },
  // AFM8 Positioners
  'M22520/2-02': { dmcPn: 'K1S', toolId: 'afm8' },
  'M22520/2-03': { dmcPn: 'K60S', toolId: 'afm8' },
  'M22520/2-04': { dmcPn: 'K151', toolId: 'afm8' },
  'M22520/2-05': { dmcPn: 'K3', toolId: 'afm8' },
  'M22520/2-06': { dmcPn: 'K41', toolId: 'afm8' },
  'M22520/2-07': { dmcPn: 'K40', toolId: 'afm8' },
  'M22520/2-08': { dmcPn: 'K13-1', toolId: 'afm8' },
  'M22520/2-09': { dmcPn: 'K42', toolId: 'afm8' },
  'M22520/2-10': { dmcPn: 'K43', toolId: 'afm8' },
  'M22520/2-11': { dmcPn: 'K287', toolId: 'afm8' },
  'M22520/2-12': { dmcPn: 'K286', toolId: 'afm8' },
  'M22520/2-13': { dmcPn: 'K338', toolId: 'afm8' },
  'M22520/2-14': { dmcPn: 'K340', toolId: 'afm8' },
  'M22520/2-15': { dmcPn: 'K341', toolId: 'afm8' },
  'M22520/2-16': { dmcPn: 'K339', toolId: 'afm8' },
  'M22520/2-17': { dmcPn: 'K342', toolId: 'afm8' },
  'M22520/2-18': { dmcPn: 'K343', toolId: 'afm8' },
  'M22520/2-19': { dmcPn: 'K330-2', toolId: 'afm8' },
  'M22520/2-23': { dmcPn: 'K267-1', toolId: 'afm8' },
  'M22520/2-24': { dmcPn: 'K75S-1', toolId: 'afm8' },
  'M22520/2-28': { dmcPn: 'K373-1', toolId: 'afm8' },
  'M22520/2-29': { dmcPn: 'K372-1', toolId: 'afm8' },
  'M22520/2-30': { dmcPn: 'K404', toolId: 'afm8' },
  'M22520/2-31': { dmcPn: 'K406', toolId: 'afm8' },
  'M22520/2-32': { dmcPn: 'K496', toolId: 'afm8' },
  'M22520/2-33': { dmcPn: 'K74S', toolId: 'afm8' },
  'M22520/2-34': { dmcPn: 'K323', toolId: 'afm8' },
  'M22520/2-35': { dmcPn: 'K532-1', toolId: 'afm8' },
  'M22520/2-36': { dmcPn: 'K473', toolId: 'afm8' },
  'M22520/2-37': { dmcPn: 'K709', toolId: 'afm8' },
  'M22520/2-38': { dmcPn: 'K1561', toolId: 'afm8' },
  // MH860 Positioners
  'M22520/7-02': { dmcPn: '86-1S', toolId: 'mh860' },
  'M22520/7-03': { dmcPn: '86-2', toolId: 'mh860' },
  'M22520/7-04': { dmcPn: '86-3', toolId: 'mh860' },
  'M22520/7-05': { dmcPn: '86-4', toolId: 'mh860' },
  'M22520/7-06': { dmcPn: '86-5', toolId: 'mh860' },
  'M22520/7-07': { dmcPn: '86-6', toolId: 'mh860' },
  'M22520/7-08': { dmcPn: '86-7', toolId: 'mh860' },
  'M22520/7-09': { dmcPn: '86-11S', toolId: 'mh860' },
  'M22520/7-10': { dmcPn: '86-12S', toolId: 'mh860' },
  'M22520/7-11': { dmcPn: '86-19', toolId: 'mh860' },
  'M22520/7-12': { dmcPn: '86-20', toolId: 'mh860' },
  'M22520/7-13': { dmcPn: '86-21', toolId: 'mh860' },
  'M22520/7-14': { dmcPn: '86-30-1', toolId: 'mh860' },
  // WA23 Large Gauge
  'M22520/23-02': { dmcPn: 'WA23-2', toolId: 'wa23', note: 'Gage G693' },
  'M22520/23-09': { dmcPn: 'WA23-9', toolId: 'wa23' },
  // M81969 Insertion/Removal Tools
  'M81969/14-01': { dmcPn: 'DAK95-22MB / DRK95-22MB', toolId: 'm81969_ins_rem' },
  'M81969/14-02': { dmcPn: 'DAK83-20B / DRK83-20B', toolId: 'm81969_ins_rem' },
  'M81969/14-03': { dmcPn: 'DAK95-16B / DRK95-16B', toolId: 'm81969_ins_rem' },
  'M81969/14-04': { dmcPn: 'DAK95-12B / DRK95-12B', toolId: 'm81969_ins_rem' },
  'M81969/14-10': { dmcPn: 'DAK95-20B / DRK95-20B', toolId: 'm81969_ins_rem' },
  'M81969/14-11': { dmcPn: 'DAK83-20B / DRK83-20B', toolId: 'm81969_ins_rem' },
  'M81969/1-01': { dmcPn: 'M81969/1-01 (Metal Tip)', toolId: 'm81969_ins_rem' },
  'M81969/1-02': { dmcPn: 'M81969/1-02 (Metal Tip)', toolId: 'm81969_ins_rem' },
  'M81969/1-03': { dmcPn: 'M81969/1-03 (Metal Tip)', toolId: 'm81969_ins_rem' },
  'M81969/1-04': { dmcPn: 'M81969/1-04 (Metal Tip)', toolId: 'm81969_ins_rem' },
  // M81969/30 Unwired Removal Tools
  'M81969/30-05': { dmcPn: 'DRK505B (DRK110-20-2)', toolId: 'm81969_30' },
  'M81969/30B-05': { dmcPn: 'DRK505B (DRK110-20-2)', toolId: 'm81969_30' },
  'M81969/30-06': { dmcPn: 'DRK506B (DRK110-16-2)', toolId: 'm81969_30' },
  'M81969/30B-06': { dmcPn: 'DRK506B (DRK110-16-2)', toolId: 'm81969_30' },
  'M81969/30-07': { dmcPn: 'DRK507B (DRK110-12-2)', toolId: 'm81969_30' },
  'M81969/30B-07': { dmcPn: 'DRK507B (DRK110-12-2)', toolId: 'm81969_30' },
  'M81969/30-08': { dmcPn: 'DRK508B / DRK276-22D', toolId: 'm81969_30' },
  'M81969/30B-08': { dmcPn: 'DRK508B / DRK276-22D', toolId: 'm81969_30' },
  'M81969/30-11': { dmcPn: 'DRK511B / DRK276-20', toolId: 'm81969_30' },
  'M81969/30B-11': { dmcPn: 'DRK511B / DRK276-20', toolId: 'm81969_30' },
  'M81969/30-12': { dmcPn: 'DRK512B / DRK276-16', toolId: 'm81969_30' },
  'M81969/30B-12': { dmcPn: 'DRK512B / DRK276-16', toolId: 'm81969_30' },
  'M81969/30-13': { dmcPn: 'DRK513B / DRK276-12', toolId: 'm81969_30' },
  'M81969/30B-13': { dmcPn: 'DRK513B / DRK276-12', toolId: 'm81969_30' },
};

const NORMALIZED_MIL_TO_DMC: Record<string, MilToDmcMatch> = Object.fromEntries(
  Object.entries(RAW_MIL_TO_DMC).map(([k, v]) => [normalizePnKey(k), v])
);

/**
 * Given any MIL / Airbus tool PN string (e.g. "M22520-1-02", "M22520/2-09", "M81969-14-01"),
 * returns its exact DMC equivalent P/N and linked catalog toolId.
 */
export function resolveDmcEquivalent(rawToolPn?: string): MilToDmcMatch | null {
  if (!rawToolPn) return null;
  const norm = normalizePnKey(rawToolPn);
  if (NORMALIZED_MIL_TO_DMC[norm]) return NORMALIZED_MIL_TO_DMC[norm];

  // Extract M22520-X-XX or M81969-XX-XX token inside composite strings
  const m22520 = rawToolPn.toUpperCase().match(/M22520[-/](\d+)[-/](\d+[A-Z]?)/);
  if (m22520) {
    const key = normalizePnKey(`M22520/${m22520[1]}-${m22520[2]}`);
    if (NORMALIZED_MIL_TO_DMC[key]) return NORMALIZED_MIL_TO_DMC[key];
  }
  const m81969 = rawToolPn.toUpperCase().match(/M81969[-/](\d+B?)[-/](\d+)/);
  if (m81969) {
    const key = normalizePnKey(`M81969/${m81969[1]}-${m81969[2]}`);
    if (NORMALIZED_MIL_TO_DMC[key]) return NORMALIZED_MIL_TO_DMC[key];
  }
  return null;
}

/**
 * Automatically finds the relevant real-photo DMC tools for any decoded Airbus ESPM contact.
 */
export function matchDmcToolsForEspmContact(decoded: DecodedContactResult): DmcToolEntry[] {
  const ids = new Set<string>();

  for (const row of decoded.crimpingRows) {
    const tMatch = resolveDmcEquivalent(row.toolPn);
    if (tMatch) ids.add(tMatch.toolId);
    const pMatch = resolveDmcEquivalent(row.posPn);
    if (pMatch) ids.add(pMatch.toolId);
    const up = row.toolPn.toUpperCase();
    if (up.includes('AF8') && !up.includes('AFM8')) ids.add('af8');
    if (up.includes('AFM8')) ids.add('afm8');
    if (up.includes('MH860')) ids.add('mh860');
    if (up.includes('WA23') || up.includes('23-01')) ids.add('wa23');
    if (up.includes('HX4') || up.includes('5-01')) ids.add('hx4');
  }

  for (const row of decoded.insertionExtractionRows) {
    const match = resolveDmcEquivalent(row.pn);
    if (match) ids.add(match.toolId);
    const up = row.pn.toUpperCase();
    if (up.includes('81969-30') || up.includes('81969/30') || up.includes('DRK105') || up.includes('DRK110')) {
      ids.add('m81969_30');
    } else if (up.includes('81969') || up.includes('DAK') || up.includes('DRK')) {
      ids.add('m81969_ins_rem');
    }
  }

  if (decoded.strippingRows.some((r) => r.pn.toUpperCase().includes('STRIP') || r.pn.includes('45-'))) {
    ids.add('strippers');
  }

  // If any 8-indent crimp tool is matched, include GO/NO-GO Gaging reference card
  if (ids.has('af8') || ids.has('afm8') || ids.has('mh860')) {
    ids.add('gaging');
  }

  return DMC_TOOL_CATALOG.filter((tool) => ids.has(tool.id));
}

/* ============================================================================
 * M39029 CONTACT BIN CODE & COLOR BAND SYSTEM (DMC Manual pp. 29–68, 88–90)
 * ============================================================================ */

export interface BinDigitColor {
  digit: number;
  nameEn: string;
  nameVi: string;
  hex: string;
  textDark: boolean;
}

export const BIN_DIGIT_COLORS: BinDigitColor[] = [
  { digit: 0, nameEn: 'Black', nameVi: 'Đen', hex: '#111827', textDark: false },
  { digit: 1, nameEn: 'Brown', nameVi: 'Nâu', hex: '#78350f', textDark: false },
  { digit: 2, nameEn: 'Red', nameVi: 'Đỏ', hex: '#dc2626', textDark: false },
  { digit: 3, nameEn: 'Orange', nameVi: 'Cam', hex: '#f97316', textDark: false },
  { digit: 4, nameEn: 'Yellow', nameVi: 'Vàng', hex: '#facc15', textDark: true },
  { digit: 5, nameEn: 'Green', nameVi: 'Xanh lá', hex: '#16a34a', textDark: false },
  { digit: 6, nameEn: 'Blue', nameVi: 'Xanh dương', hex: '#2563eb', textDark: false },
  { digit: 7, nameEn: 'Violet', nameVi: 'Tím', hex: '#7c3aed', textDark: false },
  { digit: 8, nameEn: 'Gray', nameVi: 'Xám', hex: '#6b7280', textDark: false },
  { digit: 9, nameEn: 'White', nameVi: 'Trắng', hex: '#f8fafc', textDark: true },
];

export interface M39029BinEntry {
  bin: string;
  m39029Pn: string;
  contactType: 'Pin' | 'Socket' | 'Coax Pin' | 'Coax Socket' | 'Twinax Pin' | 'Twinax Socket';
  size: string;
  connectorSeries: string;
  crimpToolPrimary: string;
  crimpToolAlt?: string;
  insRemTool: string;
  dmcMetalTool?: string;
  notes?: string;
}

/**
 * Verbatim aviation M39029 BIN Code cross-reference from DMC Tooling Guide
 */
export const M39029_BIN_DATABASE: M39029BinEntry[] = [
  // MIL-DTL-38999 Series I, III, IV (pp. 42, 45, 49)
  { bin: '360', m39029Pn: 'M39029/58-360', contactType: 'Pin', size: '22D', connectorSeries: 'MIL-DTL-38999 Series I, II, III, IV', crimpToolPrimary: 'AFM8 (M22520/2-01) + K42 (2-09)', crimpToolAlt: 'MH860 + 86-6 (7-07)', insRemTool: 'M81969/14-01 (Green/White)', dmcMetalTool: 'DAK95-22MB / DRK95-22MB' },
  { bin: '348', m39029Pn: 'M39029/56-348', contactType: 'Socket', size: '22D', connectorSeries: 'MIL-DTL-38999 Series I, III, IV', crimpToolPrimary: 'AFM8 (M22520/2-01) + K40 (2-07)', crimpToolAlt: 'MH860 + 86-4 (7-05)', insRemTool: 'M81969/14-01 (Green/White)', dmcMetalTool: 'DAK95-22MB / DRK95-22MB' },
  { bin: '361', m39029Pn: 'M39029/58-361', contactType: 'Pin', size: '22M', connectorSeries: 'MIL-DTL-38999 Series I, II, III, IV', crimpToolPrimary: 'AFM8 + K42 (M22520/2-09)', crimpToolAlt: 'MH860 + 86-6', insRemTool: 'M81969/14-01', dmcMetalTool: 'DAK95-22MB / DRK95-22MB' },
  { bin: '349', m39029Pn: 'M39029/56-349', contactType: 'Socket', size: '22M', connectorSeries: 'MIL-DTL-38999 Series I, III, IV', crimpToolPrimary: 'AFM8 + K40 (M22520/2-07)', crimpToolAlt: 'MH860 + 86-4', insRemTool: 'M81969/14-01', dmcMetalTool: 'DAK95-22MB / DRK95-22MB' },
  { bin: '362', m39029Pn: 'M39029/58-362', contactType: 'Pin', size: '22', connectorSeries: 'MIL-DTL-38999 Series I, II, III, IV', crimpToolPrimary: 'AFM8 + K42 (M22520/2-09)', crimpToolAlt: 'MH860 + 86-6', insRemTool: 'M81969/14-01', dmcMetalTool: 'DAK95-22MB / DRK95-22MB' },
  { bin: '350', m39029Pn: 'M39029/56-350', contactType: 'Socket', size: '22', connectorSeries: 'MIL-DTL-38999 Series I, III, IV', crimpToolPrimary: 'AFM8 + K40 (M22520/2-07)', crimpToolAlt: 'MH860 + 86-4', insRemTool: 'M81969/14-01', dmcMetalTool: 'DAK95-22MB / DRK95-22MB' },
  { bin: '363', m39029Pn: 'M39029/58-363', contactType: 'Pin', size: '20', connectorSeries: 'MIL-DTL-38999 Series I, II, III, IV', crimpToolPrimary: 'AF8 + TH163 (M22520/1-04)', crimpToolAlt: 'AFM8 + K43 (2-10) · MH860 + 86-7 (7-08)', insRemTool: 'M81969/14-10 (Red/Orange)', dmcMetalTool: 'DAK95-20B / DRK95-20B' },
  { bin: '351', m39029Pn: 'M39029/56-351', contactType: 'Socket', size: '20', connectorSeries: 'MIL-DTL-38999 Series I, III, IV', crimpToolPrimary: 'AF8 + TH163 (M22520/1-04)', crimpToolAlt: 'AFM8 + K43 (2-10) · MH860 + 86-7 (7-08)', insRemTool: 'M81969/14-10 (Red/Orange)', dmcMetalTool: 'DAK95-20B / DRK95-20B' },
  { bin: '364', m39029Pn: 'M39029/58-364', contactType: 'Pin', size: '16', connectorSeries: 'MIL-DTL-38999 Series I, II, III, IV', crimpToolPrimary: 'AF8 + TH163 (M22520/1-04)', crimpToolAlt: 'MH860 + 86-3 (M22520/7-04)', insRemTool: 'M81969/14-03 (Blue/White)', dmcMetalTool: 'DAK95-16B / DRK95-16B' },
  { bin: '352', m39029Pn: 'M39029/56-352', contactType: 'Socket', size: '16', connectorSeries: 'MIL-DTL-38999 Series I, III, IV', crimpToolPrimary: 'AF8 + TH163 (M22520/1-04)', crimpToolAlt: 'MH860 + 86-3 (M22520/7-04)', insRemTool: 'M81969/14-03 (Blue/White)', dmcMetalTool: 'DAK95-16B / DRK95-16B' },
  { bin: '365', m39029Pn: 'M39029/58-365', contactType: 'Pin', size: '12', connectorSeries: 'MIL-DTL-38999 Series I, II, III, IV', crimpToolPrimary: 'AF8 + TH163 (M22520/1-04)', insRemTool: 'M81969/14-04 (Yellow/White)', dmcMetalTool: 'DAK95-12B / DRK95-12B' },
  { bin: '353', m39029Pn: 'M39029/56-353', contactType: 'Socket', size: '12', connectorSeries: 'MIL-DTL-38999 Series I, III, IV', crimpToolPrimary: 'AF8 + TH163 (M22520/1-04)', insRemTool: 'M81969/14-04 (Yellow/White)', dmcMetalTool: 'DAK95-12B / DRK95-12B' },
  { bin: '528', m39029Pn: 'M39029/58-528', contactType: 'Pin', size: '10', connectorSeries: 'MIL-DTL-38999 Series III, IV', crimpToolPrimary: 'WA23 / HD23 (Power Crimp)', insRemTool: 'M81969/14-05 (Grey/White)' },
  { bin: '527', m39029Pn: 'M39029/56-527', contactType: 'Socket', size: '10', connectorSeries: 'MIL-DTL-38999 Series III, IV', crimpToolPrimary: 'WA23 / HD23 (Power Crimp)', insRemTool: 'M81969/14-05 (Grey/White)' },

  // MIL-DTL-38999 Series II Sockets (p. 44)
  { bin: '354', m39029Pn: 'M39029/57-354', contactType: 'Socket', size: '22D', connectorSeries: 'MIL-DTL-38999 Series II', crimpToolPrimary: 'AFM8 + K41 (M22520/2-06)', crimpToolAlt: 'MH860 + 86-5 (M22520/7-06)', insRemTool: 'M81969/14-01 (Green/White)', dmcMetalTool: 'DAK95-22MB / DRK95-22MB' },
  { bin: '355', m39029Pn: 'M39029/57-355', contactType: 'Socket', size: '22M', connectorSeries: 'MIL-DTL-38999 Series II', crimpToolPrimary: 'AFM8 + K41 (M22520/2-06)', crimpToolAlt: 'MH860 + 86-5', insRemTool: 'M81969/14-01' },
  { bin: '356', m39029Pn: 'M39029/57-356', contactType: 'Socket', size: '22', connectorSeries: 'MIL-DTL-38999 Series II', crimpToolPrimary: 'AFM8 + K41 (M22520/2-06)', crimpToolAlt: 'MH860 + 86-5', insRemTool: 'M81969/14-01' },
  { bin: '357', m39029Pn: 'M39029/57-357', contactType: 'Socket', size: '20', connectorSeries: 'MIL-DTL-38999 Series II', crimpToolPrimary: 'AF8 + TH163 (M22520/1-04)', crimpToolAlt: 'AFM8 + K43 · MH860 + 86-7', insRemTool: 'M81969/14-10 (Red/Orange)' },
  { bin: '358', m39029Pn: 'M39029/57-358', contactType: 'Socket', size: '16', connectorSeries: 'MIL-DTL-38999 Series II', crimpToolPrimary: 'AF8 + TH163 (M22520/1-04)', crimpToolAlt: 'MH860 + 86-3', insRemTool: 'M81969/14-03 (Blue/White)' },
  { bin: '359', m39029Pn: 'M39029/57-359', contactType: 'Socket', size: '12', connectorSeries: 'MIL-DTL-38999 Series II', crimpToolPrimary: 'AF8 + TH163 (M22520/1-04)', insRemTool: 'M81969/14-04 (Yellow/White)' },

  // MIL-DTL-26482 S.2 / MIL-DTL-83723 S.3 / MIL-C-81703 S.3 (pp. 35, 59, 64)
  { bin: '110', m39029Pn: 'M39029/4-110', contactType: 'Pin', size: '20', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 · MIL-C-81703 S.3', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'AFM8 + K1S (2-02) · MH860 + 86-1S (7-02)', insRemTool: 'M81969/14-11 (Red/White)', dmcMetalTool: 'DAK83-20B / DRK83-20B' },
  { bin: '115', m39029Pn: 'M39029/5-115', contactType: 'Socket', size: '20', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 · MIL-C-81703 S.3', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'AFM8 + K1S (2-02) · MH860 + 86-1S (7-02)', insRemTool: 'M81969/14-11 (Red/White)', dmcMetalTool: 'DAK83-20B / DRK83-20B' },
  { bin: '111', m39029Pn: 'M39029/4-111', contactType: 'Pin', size: '16', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 · MIL-C-81703 S.3', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'MH860 + 86-2 (M22520/7-03)', insRemTool: 'M81969/14-03 (Blue/White)', dmcMetalTool: 'DAK83-16B / DRK83-16B' },
  { bin: '116', m39029Pn: 'M39029/5-116', contactType: 'Socket', size: '16', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 · MIL-C-81703 S.3', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'MH860 + 86-2 (M22520/7-03)', insRemTool: 'M81969/14-03 (Blue/White)', dmcMetalTool: 'DAK83-16B / DRK83-16B' },
  { bin: '112', m39029Pn: 'M39029/4-112', contactType: 'Pin', size: '16/20', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 (Reduced Barrel)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'MH860 + 86-2', insRemTool: 'M81969/14-03 (Blue/White)' },
  { bin: '117', m39029Pn: 'M39029/5-117', contactType: 'Socket', size: '16/20', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 (Reduced Barrel)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'MH860 + 86-2', insRemTool: 'M81969/14-03 (Blue/White)' },
  { bin: '113', m39029Pn: 'M39029/4-113', contactType: 'Pin', size: '12', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 · MIL-C-81703 S.3', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', insRemTool: 'M81969/14-04 (Yellow/White)', dmcMetalTool: 'DAK83-12B / DRK83-12B' },
  { bin: '118', m39029Pn: 'M39029/5-118', contactType: 'Socket', size: '12', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 · MIL-C-81703 S.3', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', insRemTool: 'M81969/14-04 (Yellow/White)', dmcMetalTool: 'DAK83-12B / DRK83-12B' },
  { bin: '114', m39029Pn: 'M39029/4-114', contactType: 'Pin', size: '12/16', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 (Reduced Barrel)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', insRemTool: 'M81969/14-04 (Yellow/White)' },
  { bin: '119', m39029Pn: 'M39029/5-119', contactType: 'Socket', size: '12/16', connectorSeries: 'MIL-DTL-26482 S.2 · MIL-DTL-83723 S.3 (Reduced Barrel)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', insRemTool: 'M81969/14-04 (Yellow/White)' },

  // MIL-DTL-83527 (ARINC 600 — Avionics Bay 80VU–92VU) (p. 62)
  { bin: '597', m39029Pn: 'M39029/93-597', contactType: 'Pin', size: '22', connectorSeries: 'MIL-DTL-83527 (ARINC 600 Rack & Panel)', crimpToolPrimary: 'AFM8 + K267-1 (M22520/2-23)', crimpToolAlt: 'MH860 + 86-137', insRemTool: 'M81969/1-01 (Green/White)' },
  { bin: '601', m39029Pn: 'M39029/94-601', contactType: 'Socket', size: '22', connectorSeries: 'MIL-DTL-83527 (ARINC 600 Rack & Panel)', crimpToolPrimary: 'AFM8 + K267-1 (M22520/2-23)', crimpToolAlt: 'MH860 + 86-137', insRemTool: 'M81969/1-01 (Green/White)' },
  { bin: '598', m39029Pn: 'M39029/93-598', contactType: 'Pin', size: '20', connectorSeries: 'MIL-DTL-83527 (ARINC 600 Rack & Panel)', crimpToolPrimary: 'AF8 + TP585', crimpToolAlt: 'AFM8 + K13-1 (2-08) · MH860 + 86-30-1 (7-14)', insRemTool: 'M81969/1-02 (Red/White)' },
  { bin: '602', m39029Pn: 'M39029/94-602', contactType: 'Socket', size: '20', connectorSeries: 'MIL-DTL-83527 (ARINC 600 Rack & Panel)', crimpToolPrimary: 'AF8 + TP585', crimpToolAlt: 'AFM8 + K13-1 (2-08) · MH860 + 86-30-1 (7-14)', insRemTool: 'M81969/1-02 (Red/White)' },
  { bin: '539', m39029Pn: 'M39029/93-539', contactType: 'Pin', size: '16', connectorSeries: 'MIL-DTL-83527 (ARINC 600 Rack & Panel)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'MH860 + 86-2 (7-03)', insRemTool: 'M81969/1-03 (Blue/White)' },
  { bin: '603', m39029Pn: 'M39029/94-603', contactType: 'Socket', size: '16', connectorSeries: 'MIL-DTL-83527 (ARINC 600 Rack & Panel)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'MH860 + 86-2 (7-03)', insRemTool: 'M81969/1-03 (Blue/White)' },
  { bin: '540', m39029Pn: 'M39029/93-540', contactType: 'Pin', size: '12', connectorSeries: 'MIL-DTL-83527 (ARINC 600 Rack & Panel)', crimpToolPrimary: 'AF8 + TP465 (M22520/1-11)', insRemTool: 'DRK337 (Metal Removal)' },
  { bin: '604', m39029Pn: 'M39029/94-604', contactType: 'Socket', size: '12', connectorSeries: 'MIL-DTL-83527 (ARINC 600 Rack & Panel)', crimpToolPrimary: 'AF8 + TP465 (M22520/1-11)', insRemTool: 'DRK337 (Metal Removal)' },

  // SAE AS81659 Series 2 (ARINC 404) (p. 58)
  { bin: '144', m39029Pn: 'M39029/11-144', contactType: 'Pin', size: '22', connectorSeries: 'SAE AS81659 Series 2 (ARINC 404)', crimpToolPrimary: 'AFM8 + K267-1 (M22520/2-23)', insRemTool: 'M81969/1-01 (Green/White)' },
  { bin: '148', m39029Pn: 'M39029/12-148', contactType: 'Socket', size: '22', connectorSeries: 'SAE AS81659 Series 2 (ARINC 404)', crimpToolPrimary: 'AFM8 + K267-1 (M22520/2-23)', insRemTool: 'M81969/1-01 (Green/White)' },
  { bin: '145', m39029Pn: 'M39029/11-145', contactType: 'Pin', size: '20', connectorSeries: 'SAE AS81659 Series 2 (ARINC 404)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'AFM8 + K1S · MH860 + 86-1S', insRemTool: 'M81969/1-02 (Red/White)' },
  { bin: '149', m39029Pn: 'M39029/12-149', contactType: 'Socket', size: '20', connectorSeries: 'SAE AS81659 Series 2 (ARINC 404)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'AFM8 + K1S · MH860 + 86-1S', insRemTool: 'M81969/1-02 (Red/White)' },
  { bin: '146', m39029Pn: 'M39029/11-146', contactType: 'Pin', size: '16', connectorSeries: 'SAE AS81659 Series 2 (ARINC 404)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'MH860 + 86-2', insRemTool: 'M81969/1-03 (Blue/White)' },
  { bin: '150', m39029Pn: 'M39029/12-150', contactType: 'Socket', size: '16', connectorSeries: 'SAE AS81659 Series 2 (ARINC 404)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'MH860 + 86-2', insRemTool: 'M81969/1-03 (Blue/White)' },
  { bin: '147', m39029Pn: 'M39029/11-147', contactType: 'Pin', size: '12', connectorSeries: 'SAE AS81659 Series 2 (ARINC 404)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', insRemTool: 'M81969/14-04' },
  { bin: '151', m39029Pn: 'M39029/12-151', contactType: 'Socket', size: '12', connectorSeries: 'SAE AS81659 Series 2 (ARINC 404)', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', insRemTool: 'M81969/14-04' },

  // MIL-DTL-12883 Relay Sockets (p. 31 — also in Airbus ESPM 20-48-25-01!)
  { bin: '552', m39029Pn: 'M39029/101-552', contactType: 'Socket', size: '22', connectorSeries: 'MIL-DTL-12883 Relay Sockets (Airbus ESPM 20-48-25-01)', crimpToolPrimary: 'AFM8 + K330-3', crimpToolAlt: 'MH860 + 86-19 (M22520/7-11)', insRemTool: 'M81969/14-01 (Green/White)', notes: 'Có trong bảng đối chiếu Airbus ESPM 20-48-25-01' },
  { bin: '553', m39029Pn: 'M39029/101-553', contactType: 'Socket', size: '20', connectorSeries: 'MIL-DTL-12883 Relay Sockets (Airbus ESPM 20-48-25-01)', crimpToolPrimary: 'AF8 + TH343 (M22520/1-18)', crimpToolAlt: 'MH860 + 86-20 (M22520/7-12)', insRemTool: 'M81969/14-02 (Red/White)', notes: 'Có trong bảng đối chiếu Airbus ESPM 20-48-25-01' },
  { bin: '554', m39029Pn: 'M39029/101-554', contactType: 'Socket', size: '16', connectorSeries: 'MIL-DTL-12883 Relay Sockets', crimpToolPrimary: 'AF8 + TH343 (M22520/1-18)', crimpToolAlt: 'MH860 + 86-21 (M22520/7-13)', insRemTool: 'M81969/14-03 (Blue/White)' },

  // SAE AS81714 Terminal Junctions (pp. 60–61)
  { bin: '100', m39029Pn: 'M39029/1-100', contactType: 'Pin', size: '22', connectorSeries: 'SAE AS81714 Series I Terminal Junctions', crimpToolPrimary: 'AFM8 + K496 (M22520/2-32)', crimpToolAlt: 'MH860 + 86-11S', insRemTool: 'M81969/14-01 (Green/White)' },
  { bin: '101', m39029Pn: 'M39029/1-101', contactType: 'Pin', size: '20', connectorSeries: 'SAE AS81714 Series I Terminal Junctions', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'AFM8 + K1S · MH860 + 86-1S', insRemTool: 'M81969/14-02 (Red/White)' },
  { bin: '102', m39029Pn: 'M39029/1-102', contactType: 'Pin', size: '16', connectorSeries: 'SAE AS81714 Series I Terminal Junctions', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', crimpToolAlt: 'MH860 + 86-2', insRemTool: 'M81969/14-03 (Blue/White)' },
  { bin: '103', m39029Pn: 'M39029/1-103', contactType: 'Pin', size: '12', connectorSeries: 'SAE AS81714 Series I Terminal Junctions', crimpToolPrimary: 'AF8 + TH1A (M22520/1-02)', insRemTool: 'M81969/14-04 (Yellow/White)' },
  { bin: '507', m39029Pn: 'M39029/1-507', contactType: 'Pin', size: '22D', connectorSeries: 'SAE AS81714 Series I Terminal Junctions', crimpToolPrimary: 'AFM8 + K496-1', insRemTool: 'M81969/14-01 (Green/White)' },
  { bin: '191', m39029Pn: 'M39029/22-191', contactType: 'Socket', size: '22', connectorSeries: 'SAE AS81714 Series II Terminal Junctions', crimpToolPrimary: 'AFM8 + K496', insRemTool: 'M81969/14-01' },
  { bin: '192', m39029Pn: 'M39029/22-192', contactType: 'Socket', size: '20', connectorSeries: 'SAE AS81714 Series II Terminal Junctions', crimpToolPrimary: 'AF8 + TH1A', crimpToolAlt: 'AFM8 + K1S', insRemTool: 'M81969/14-10' },
  { bin: '193', m39029Pn: 'M39029/22-193', contactType: 'Socket', size: '16', connectorSeries: 'SAE AS81714 Series II Terminal Junctions', crimpToolPrimary: 'AF8 + TH1A', crimpToolAlt: 'MH860 + 86-2', insRemTool: 'M81969/14-03' },

  // MIL-DTL-24308 D-Subminiature (p. 33)
  { bin: '368', m39029Pn: 'M39029/63-368', contactType: 'Socket', size: '20', connectorSeries: 'MIL-DTL-24308 D-Subminiature (Rear Release)', crimpToolPrimary: 'AFM8 + K13-1 (M22520/2-08)', crimpToolAlt: 'MH860 + 86-1S', insRemTool: 'M81969/1-02 (Red/White) hoặc M81969/39-01' },
  { bin: '369', m39029Pn: 'M39029/64-369', contactType: 'Pin', size: '20', connectorSeries: 'MIL-DTL-24308 D-Subminiature (Rear Release)', crimpToolPrimary: 'AFM8 + K13-1 (M22520/2-08)', crimpToolAlt: 'MH860 + 86-1S', insRemTool: 'M81969/1-02 (Red/White) hoặc M81969/39-01' },

  // Coaxial & Twinax Contacts (pp. 48, 88–90)
  { bin: '210', m39029Pn: 'M39029/27-210', contactType: 'Coax Socket', size: '12', connectorSeries: 'MIL-DTL-38999 Coaxial Size 12', crimpToolPrimary: 'Inner: AFM8 + K323 · Outer: GS200-1 + G2P330', insRemTool: 'M81969/14-04 (Yellow/White)' },
  { bin: '211', m39029Pn: 'M39029/28-211', contactType: 'Coax Pin', size: '12', connectorSeries: 'MIL-DTL-38999 Coaxial Size 12', crimpToolPrimary: 'Inner: AFM8 + K323 · Outer: GS200-1 + G2P330', insRemTool: 'M81969/14-04 (Yellow/White)' },
  { bin: '366', m39029Pn: 'M39029/59-366', contactType: 'Coax Socket', size: '8', connectorSeries: 'MIL-DTL-38999 Coaxial Size 8', crimpToolPrimary: 'Inner: AFM8 + K532-1 · Outer: HX4 + Y197', insRemTool: 'DRK264-8 (Size 8 Removal)' },
  { bin: '367', m39029Pn: 'M39029/60-367', contactType: 'Coax Pin', size: '8', connectorSeries: 'MIL-DTL-38999 Coaxial Size 8', crimpToolPrimary: 'Inner: AFM8 + K532-1 · Outer: HX4 + Y197', insRemTool: 'DRK264-8 (Size 8 Removal)' },
  { bin: '416', m39029Pn: 'M39029/75-416', contactType: 'Coax Socket', size: '12', connectorSeries: 'MIL-DTL-38999 Coaxial Size 12 (RG174/316)', crimpToolPrimary: 'Inner: AFM8 + K323 · Outer: GS200-1 + G2P330', insRemTool: 'M81969/14-04' },
  { bin: '424', m39029Pn: 'M39029/76-424', contactType: 'Coax Pin', size: '16', connectorSeries: 'MIL-DTL-38999 Coaxial Size 16 (RG174/316)', crimpToolPrimary: 'Inner: AFM8 + K323 · Outer: GS100-1 + GP295', insRemTool: 'M81969/14-03' },
  { bin: '428', m39029Pn: 'M39029/77-428', contactType: 'Coax Socket', size: '16', connectorSeries: 'MIL-DTL-38999 S.I/III/IV Coaxial Size 16', crimpToolPrimary: 'Inner: AFM8 + K323 · Outer: GS100-1 + GP295', insRemTool: 'M81969/14-03' },
  { bin: '529', m39029Pn: 'M39029/90-529', contactType: 'Twinax Pin', size: '8', connectorSeries: 'MIL-DTL-38999 MIL-STD-1553 Data Bus Twinax Sz 8', crimpToolPrimary: 'Inner: AFM8 + K709 (2-37) · Outer: HX4 + Y631 (5-105)', insRemTool: 'M81969/14-12 / DRK264-8' },
  { bin: '530', m39029Pn: 'M39029/91-530', contactType: 'Twinax Socket', size: '8', connectorSeries: 'MIL-DTL-38999 MIL-STD-1553 Data Bus Twinax Sz 8', crimpToolPrimary: 'Inner: AFM8 + K709 (2-37) · Outer: HX4 + Y631 (5-105)', insRemTool: 'M81969/14-12 / DRK264-8' },
  { bin: '558', m39029Pn: 'M39029/102-558', contactType: 'Coax Pin', size: '12', connectorSeries: 'MIL-DTL-38999 Coaxial Size 12', crimpToolPrimary: 'Inner: AFM8 + K323 · Outer: GS200-1 + G2P330', insRemTool: 'M81969/14-04' },
  { bin: '559', m39029Pn: 'M39029/103-559', contactType: 'Coax Socket', size: '12', connectorSeries: 'MIL-DTL-38999 Coaxial Size 12', crimpToolPrimary: 'Inner: AFM8 + K323 · Outer: GS200-1 + G2P330', insRemTool: 'M81969/14-04' },
];

export function decodeBinDigits(binStr: string): BinDigitColor[] {
  const digits = binStr.replace(/\D/g, '').slice(0, 3);
  return digits.split('').map((ch) => BIN_DIGIT_COLORS[Number(ch)] || BIN_DIGIT_COLORS[0]);
}

export function lookupM39029ByInput(query: string): M39029BinEntry | null {
  const clean = query.trim().toUpperCase().replace(/\s+/g, '');
  if (!clean) return null;

  // Direct 3-digit BIN code
  if (/^\d{3}$/.test(clean)) {
    return M39029_BIN_DATABASE.find((e) => e.bin === clean) || null;
  }

  // Full or partial M39029 PN (e.g. M39029/58-360 or M39029-58-360)
  const normalized = clean.replace(/-/g, '/');
  const exact = M39029_BIN_DATABASE.find(
    (e) => e.m39029Pn.replace(/-/g, '/').toUpperCase() === normalized
  );
  if (exact) return exact;

  // Trailing 3-digit BIN inside M39029/...-XXX
  const binMatch = clean.match(/M39029[-/]\d+[-/](\d{3})$/);
  if (binMatch) {
    return M39029_BIN_DATABASE.find((e) => e.bin === binMatch[1]) || null;
  }

  return null;
}

/* ============================================================================
 * WIRE CRIMP MINIMUM PULL TEST STANDARDS (DMC Manual p. 189)
 * ============================================================================ */

export interface PullTestRow {
  awg: string;
  ulLbf: number | null;
  ulNewton: number | null;
  milLbf: number;
  milNewton: number;
}

export const DMC_PULL_TEST_TABLE: PullTestRow[] = [
  { awg: '30', ulLbf: null, ulNewton: null, milLbf: 1.5, milNewton: 6.7 },
  { awg: '28', ulLbf: null, ulNewton: null, milLbf: 3, milNewton: 13.4 },
  { awg: '26', ulLbf: 3, ulNewton: 13.4, milLbf: 7, milNewton: 31.2 },
  { awg: '24', ulLbf: 5, ulNewton: 22.3, milLbf: 10, milNewton: 44.5 },
  { awg: '22', ulLbf: 8, ulNewton: 35.6, milLbf: 15, milNewton: 66.8 },
  { awg: '20', ulLbf: 13, ulNewton: 57.9, milLbf: 19, milNewton: 84.6 },
  { awg: '18', ulLbf: 20, ulNewton: 89.0, milLbf: 38, milNewton: 169.1 },
  { awg: '16', ulLbf: 30, ulNewton: 133.5, milLbf: 50, milNewton: 222.5 },
  { awg: '14', ulLbf: 50, ulNewton: 222.5, milLbf: 70, milNewton: 311.5 },
  { awg: '12', ulLbf: 70, ulNewton: 311.5, milLbf: 110, milNewton: 489.5 },
  { awg: '10', ulLbf: 80, ulNewton: 356.0, milLbf: 150, milNewton: 667.5 },
  { awg: '8', ulLbf: 90, ulNewton: 400.5, milLbf: 225, milNewton: 1001.3 },
  { awg: '6', ulLbf: 100, ulNewton: 445.0, milLbf: 300, milNewton: 1335.0 },
  { awg: '4', ulLbf: 140, ulNewton: 623.0, milLbf: 400, milNewton: 1780.0 },
  { awg: '2', ulLbf: 180, ulNewton: 801.0, milLbf: 550, milNewton: 2447.5 },
  { awg: '1', ulLbf: 200, ulNewton: 890.0, milLbf: 650, milNewton: 2892.5 },
  { awg: '1/0', ulLbf: 250, ulNewton: 1112.5, milLbf: 700, milNewton: 3115.0 },
];

export function lookupPullTestByAwg(awg?: string | null): PullTestRow | null {
  if (!awg) return null;
  const clean = String(awg).replace(/AWG/gi, '').trim();
  return DMC_PULL_TEST_TABLE.find((r) => r.awg === clean) || null;
}
