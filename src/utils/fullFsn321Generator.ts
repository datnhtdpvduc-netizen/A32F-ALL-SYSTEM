import { AvionicsDataset, AvionicsLink, AvionicsNode, SignalType } from '../types/avionics';
import { BUILT_IN_A320_DATASET } from '../data/defaultA320Dataset';

/**
 * Exact nodes & edges from user's attached A320F (VJC) FSN 321 ATA 31 schematic JSON
 * integrated seamlessly with the individual FIN nodes across all 28 ATA chapters.
 */
const USER_VJC_ATA31_NODES: AvionicsNode[] = [
  {
    id: 'ADIRS',
    fin: '1FP1 / 1FP2 / 1FP3',
    name: 'ADIRU 1, 2 & 3 (ADIRS)',
    ata: '31',
    sub_ata: '34-10 / 31-60',
    zone: '127/128',
    panel: 'Avionics Bay (800VU)',
    type: 'COMPUTER',
    category: 'SENSOR_SYS',
    col: 1,
    power: '115VAC ESS / BUS 1 / BUS 2 + 28VDC BAT',
    emerConfig: 'ADIRU 1 & ADIRU 3 (khi chọn CAPT 3) được cấp nguồn AC ESS trong Emergency Elec Config.',
    description: 'Cung cấp dữ liệu khí động (ADR: Airspeed, Mach, Baro Alt, V/S, TAT/SAT) và quán tính (IR: Pitch, Roll, Heading, Track, Wind, Ground Speed).',
  },
  {
    id: 'AFS_FMGC',
    fin: '1CA1/2 • 1CC1/2',
    name: 'FMGC 1/2 & FAC 1/2',
    ata: '31',
    sub_ata: '22-80 / 31-60',
    zone: '127/128',
    panel: 'Avionics Bay (800VU)',
    type: 'COMPUTER',
    category: 'COMPUTER_EXT',
    col: 1,
    power: '115VAC ESS / BUS 1 / BUS 2',
    emerConfig: 'FMGC 1 & FAC 1 duy trì hoạt động trên AC ESS.',
    description: 'Cung cấp Flight Director (FD bars/FPD), FMA modes, Flight Plan Map, Waypoints, Speed limits (VLS, VFE, VMO) và chức năng FIDS cho FCU.',
  },
  {
    id: 'NAV_RADIOS',
    fin: 'VOR/ILS/DME/ADF/RA',
    name: 'NAV Receivers & LRRA 1/2',
    ata: '31',
    sub_ata: '34-30 / 34-50',
    zone: '127/131',
    panel: 'Avionics Bay (800VU)',
    type: 'COMPUTER',
    category: 'SENSOR_SYS',
    col: 1,
    power: '115VAC ESS / BUS 1 / BUS 2',
    emerConfig: 'ILS 1, VOR 1, DME 1 hoạt động trên AC ESS.',
    description: 'Bao gồm VOR 1/2, ILS 1/2 (LOC & G/S deviation), DME 1/2, ADF 1/2 và Radio Altimeter RA 1/2 (cung cấp chiều cao vô tuyến & Auto Call-out cho FWC).',
  },
  {
    id: 'WXR_EGPWS',
    fin: '1SQ1/2 • 1WZ',
    name: 'WXR Transceiver & EGPWS',
    ata: '31',
    sub_ata: '34-41 / 34-48',
    zone: '127',
    panel: 'Avionics Bay (800VU)',
    type: 'COMPUTER',
    category: 'SENSOR_SYS',
    col: 1,
    power: '115VAC BUS 1 / BUS 2',
    emerConfig: 'Mất nguồn trong Emergency Elec Config (ảnh WXR/TERR biến mất trên ND).',
    description: 'Radar thời tiết (WXR 1/2) và EGPWS xuất ảnh quét địa hình/thời tiết qua chuẩn ARINC 453 tốc độ rất cao tới DMC và âm thanh cảnh báo tới Audio Mixing Box.',
  },
  {
    id: 'FADEC_EIU',
    fin: '4000KS • 1KS1/2',
    name: 'FADEC (ECU 1/2) & EIU 1/2',
    ata: '31',
    sub_ata: '73-20 / 77-10',
    zone: '410/127',
    panel: 'Engine Fan Case / Avionics Bay',
    type: 'COMPUTER',
    category: 'COMPUTER_EXT',
    col: 1,
    power: 'Dedicated Alternator + 28VDC ESS/BUS',
    emerConfig: 'FADEC tự cấp nguồn từ máy phát riêng khi N2 > 12%.',
    description: 'Cung cấp các tham số động cơ chính (N1, N2, EGT, FF, N1 Limit, N1 Cmd) và trạng thái cảnh báo động cơ tới DMC, FWC, SDAC.',
  },
  {
    id: 'AC_SYSTEMS',
    fin: 'FQIC/LGCIU/FCDC/ECS...',
    name: 'A/C Systems & Sensors',
    ata: '31',
    sub_ata: '21/24/27/28/29/32/36',
    zone: '127/200',
    panel: 'Avionics Bay & Fuselage',
    type: 'COMPUTER',
    category: 'SENSOR_SYS',
    col: 1,
    power: 'Various 28VDC & 115VAC Buses',
    emerConfig: 'Các hệ thống thiết yếu (LGCIU 1, FCDC 1, FQIC ch.1, BSCU) duy trì hoạt động.',
    description: 'Tập hợp các máy tính hệ thống: FQIC (Fuel), LGCIU 1/2 (Landing Gear), FCDC 1/2 & SFCC 1/2 (Flight Controls), BSCU 1/2 (Brakes), CPC 1/2, BMC 1/2, Zone Ctrl, GCU 1/2/3, APU ECB, EVMU, SDCU.',
  },
  {
    id: '10TU',
    fin: '10TU',
    name: 'Linear Accelerometer (LA)',
    ata: '31',
    sub_ata: '31-33',
    zone: '140',
    panel: 'Near Aircraft Center of Gravity (CG)',
    type: 'LRU',
    category: 'SENSOR_SYS',
    col: 1,
    power: '28VDC',
    emerConfig: 'Mất nguồn khi mất DC BUS chính.',
    description: 'Cảm biến gia tốc tuyến tính 3 trục (Vertical, Longitudinal, Lateral G-load) lắp gần trọng tâm tàu bay, gửi tín hiệu Analog về SDAC để đưa vào DFDR và hiển thị G-LOAD trên ECAM.',
  },
  {
    id: '2FS',
    fin: '2FS',
    name: 'Electrical Clock',
    ata: '31',
    sub_ata: '31-21-00',
    zone: '210',
    panel: 'Main Instrument Panel (Center)',
    type: 'LRU',
    category: 'INSTRUMENT',
    col: 1,
    power: '28VDC (CB 4FS & 6FS)',
    emerConfig: 'Duy trì nguồn từ Hot Bus / DC ESS.',
    description: 'Cung cấp chuẩn thời gian chính (UTC & Date) qua ARINC 429 cho FMGC 1/2, CFDIU và FDIMU. Nếu Clock hỏng, CFDIU cung cấp UTC dự phòng.',
  },
  {
    id: 'BITE_SYSTEMS',
    fin: 'TYPE 1 / 2 / 3 BITE',
    name: 'A/C Systems BITE (Type 1, 2, 3)',
    ata: '31',
    sub_ata: '31-32-00',
    zone: 'ALL',
    panel: 'All Aircraft Zones',
    type: 'COMPUTER',
    category: 'COMPUTER_EXT',
    col: 1,
    power: 'System Dependent',
    emerConfig: 'Không áp dụng (Maintenance function).',
    description: '• Type 1: Giao tiếp 2 chiều ARINC 429 với CFDIU (VD: FMGC, ELAC, FWC, DMC).\n• Type 2: Gửi ARINC 429 1 chiều + nhận Discrete kích hoạt test từ CFDIU.\n• Type 3: Chỉ gửi Discrete báo lỗi 1 chiều về CFDIU.',
  },
  {
    id: '15WW',
    fin: '15WW',
    name: 'Audio Mixing Box',
    ata: '31',
    sub_ata: '31-53-21',
    zone: '831',
    panel: 'Avionics Bay • Zone 831',
    type: 'COMPUTER',
    category: 'COMPUTER_CORE',
    col: 3,
    power: '28VDC ESS BUS',
    emerConfig: 'HOẠT ĐỘNG trên DC ESS BUS.',
    description: 'Trộn tín hiệu âm thanh cảnh báo tần số thấp từ FWC 1/2, giọng nói tổng hợp Windshear (WXR), TCAS và tín hiệu kiểm tra CVR Test (khi Parking Brake ON) trước khi đưa ra 2 loa buồng lái.',
  },
  {
    id: '7WW_8WW',
    fin: '7WW / 8WW • MW / MC',
    name: 'Loudspeakers & Master Lights (MASTER WARN / CAUT)',
    ata: '31',
    sub_ata: '31-53-21',
    zone: '210',
    panel: 'Glareshield (130VU/131VU) & Overhead (2VU/6VU)',
    type: 'LRU',
    category: 'INDICATOR',
    col: 4,
    power: '28VDC ESS BUS (Direct from FWC 1 & 2)',
    emerConfig: 'HOẠT ĐỘNG đầy đủ (âm lượng cảnh báo FWC cố định, không phụ thuộc núm vặn loa).',
    description: '• 2 Loa buồng lái (7WW CAPT, 8WW F/O): Phát âm thanh cảnh báo và Auto Call-out.\n• Đèn MASTER WARN (Đỏ nháy 2Hz - Level 3), MASTER CAUT (Vàng sáng tĩnh - Level 2) và đèn AUTOLAND.',
  },
];

// Core Computers for the newly added ATA chapters (ATA 23, 26, 30, 33, 35, 38, 46, 49, 52, 73..80)
const ADDITIONAL_CORE_NODES: AvionicsNode[] = [
  // ATA 23: COMMUNICATIONS
  {
    id: '101RH',
    fin: '101RH',
    name: 'CIDS-1 (CABIN INTERCOMMUNICATION DATA SYSTEM DIR 1)',
    ata: '23',
    sub_ata: '23-73',
    zone: '127',
    panel: 'Avionics Bay / 91VU',
    type: 'COMPUTER',
    power: '28VDC ESS BUS (401PP)',
    emerConfig: 'DIR 1 duy trì hoạt động trên 28VDC ESS phục vụ PA, Cabin Interphone & Evac.',
    description: 'Điều khiển toàn bộ hệ thống thông tin, chiếu sáng, biển báo, âm thanh thông báo (PA) và cảnh báo khoang khách qua các đường bus DEU A & DEU B.',
  },
  {
    id: '102RH',
    fin: '102RH',
    name: 'CIDS-2 (CABIN INTERCOMMUNICATION DATA SYSTEM DIR 2)',
    ata: '23',
    sub_ata: '23-73',
    zone: '128',
    panel: 'Avionics Bay / 95VU',
    type: 'COMPUTER',
    power: '28VDC BUS 2 (202PP)',
    emerConfig: 'Hot Standby cho CIDS Director 1.',
    description: 'Chạy chế độ dự phòng nóng (Hot Standby) và tự động tiếp quản khi Director 1 gặp sự cố.',
  },
  {
    id: '1RN',
    fin: '1RN',
    name: 'AMU (AUDIO MANAGEMENT UNIT)',
    ata: '23',
    sub_ata: '23-51',
    zone: '127',
    panel: 'Avionics Bay / 91VU',
    type: 'COMPUTER',
    power: '28VDC ESS / BUS 1 / BUS 2',
    emerConfig: 'CAPT & F/O Audio mạch chính cấp từ 28VDC ESS.',
    description: 'Trung tâm chuyển mạch và khuếch đại âm thanh liên lạc VHF/HF/SATCOM, NAV Audio, Interphone và SELCAL từ 3 bảng ACP 1/2/3.',
  },
  {
    id: '1RC1',
    fin: '1RC1',
    name: 'VHF-1 (VHF TRANSCEIVER 1)',
    ata: '23',
    sub_ata: '23-12',
    zone: '127',
    panel: 'Avionics Bay / 91VU',
    type: 'COMPUTER',
    power: '28VDC ESS BUS',
    emerConfig: 'HOẠT ĐỘNG trên 28VDC ESS (điều khiển qua RMP 1).',
    description: 'Máy thu phát thông tin vô tuyến VHF 1 (118.000 - 136.975 MHz) phục vụ liên lạc ATC chính của phi công.',
  },
  {
    id: '1RC3',
    fin: '1RC3',
    name: 'VHF-3 (VHF TRANSCEIVER 3 - ACARS / DATALINK)',
    ata: '23',
    sub_ata: '23-12',
    zone: '128',
    panel: 'Avionics Bay / 95VU',
    type: 'COMPUTER',
    power: '28VDC BUS 2',
    emerConfig: 'Mất nguồn trong Emergency Elec Config.',
    description: 'Chuyên dụng cho truyền dữ liệu số ACARS / ATSU Datalink (có thể chuyển sang Voice dự phòng qua RMP).',
  },
  {
    id: '1RK',
    fin: '1RK',
    name: 'CVR (COCKPIT VOICE RECORDER)',
    ata: '23',
    sub_ata: '23-71',
    zone: '312',
    panel: 'Aft Unpressurized Fuselage',
    type: 'LRU',
    power: '115VAC ESS / BUS 1',
    emerConfig: 'Ghi âm 2 giờ liên tục âm thanh buồng lái từ 3 kênh ACP + Area Mic.',
    description: 'Hộp đen ghi âm buồng lái, tích hợp đèn hiệu định vị dưới nước ULB.',
  },

  // ATA 26: FIRE PROTECTION
  {
    id: '2WD1',
    fin: '2WD1',
    name: 'FDU-1 (FIRE DETECTION UNIT - ENGINE 1)',
    ata: '26',
    sub_ata: '26-12',
    zone: '127',
    panel: 'Avionics Bay / 91VU',
    type: 'COMPUTER',
    power: '28VDC ESS / DC BUS 1',
    emerConfig: 'Loop A cấp từ 28VDC ESS, duy trì cảnh báo cháy động cơ 1.',
    description: 'Giám sát 2 vòng cảm biến nhiệt/áp suất khí (Loop A & Loop B) tại Pylon, Core và Fan của Động cơ 1, kích hoạt đèn ENG 1 FIRE và gửi ARINC/Discrete tới FWC/SDAC.',
  },
  {
    id: '2WD2',
    fin: '2WD2',
    name: 'FDU-2 (FIRE DETECTION UNIT - ENGINE 2)',
    ata: '26',
    sub_ata: '26-12',
    zone: '128',
    panel: 'Avionics Bay / 95VU',
    type: 'COMPUTER',
    power: '28VDC ESS / DC BUS 2',
    emerConfig: 'Loop A cấp từ 28VDC ESS.',
    description: 'Giám sát 2 vòng cảm biến phát hiện cháy/quá nhiệt của Động cơ 2.',
  },
  {
    id: '13WG',
    fin: '13WG',
    name: 'FDU-APU (FIRE DETECTION UNIT - APU)',
    ata: '26',
    sub_ata: '26-13',
    zone: '128',
    panel: 'Avionics Bay / 95VU',
    type: 'COMPUTER',
    power: '28VDC BAT BUS / DC ESS',
    emerConfig: 'Tự động kích hoạt Auto-Shutdown & xả bình cứu hỏa APU khi phát hiện cháy trên mặt đất.',
    description: 'Giám sát Loop A & B khoang APU, liên kết trực tiếp với ECB (59KD), FWC và bảng APU FIRE.',
  },
  {
    id: '1WQ',
    fin: '1WQ',
    name: 'SDCU (SMOKE DETECTION CONTROL UNIT)',
    ata: '26',
    sub_ata: '26-17',
    zone: '127',
    panel: 'Avionics Bay / 93VU',
    type: 'COMPUTER',
    power: '28VDC ESS / DC BUS 2',
    emerConfig: 'Kênh 1 duy trì trên 28VDC ESS.',
    description: 'Thu nhận tín hiệu từ các đầu báo khói buồng vệ sinh (Lavatory), khoang hàng trước/sau (Cargo) và khoang điện tử (Avionics Smoke), giao tiếp với CIDS, FWC và SDAC.',
  },

  // ATA 30: ICE & RAIN PROTECTION
  {
    id: '1DG1',
    fin: '1DG1',
    name: 'WHC-1 (WINDOW HEAT COMPUTER 1 - CAPT)',
    ata: '30',
    sub_ata: '30-42',
    zone: '127',
    panel: 'Avionics Bay / 91VU',
    type: 'COMPUTER',
    power: '115VAC BUS 1 + 28VDC',
    emerConfig: 'Sưởi kính chắn gió CAPT được ưu tiên trong cấu hình khẩn cấp.',
    description: 'Điều khiển công suất sưởi kính chắn gió trước và cửa sổ bên phía cơ trưởng, báo lỗi về SDAC/CFDIU.',
  },
  {
    id: '1DG2',
    fin: '1DG2',
    name: 'WHC-2 (WINDOW HEAT COMPUTER 2 - F/O)',
    ata: '30',
    sub_ata: '30-42',
    zone: '128',
    panel: 'Avionics Bay / 95VU',
    type: 'COMPUTER',
    power: '115VAC BUS 2 + 28VDC',
    emerConfig: 'Mất nguồn khi mất AC BUS 2.',
    description: 'Điều khiển công suất sưởi kính chắn gió và cửa sổ phía First Officer.',
  },
  {
    id: '1DA1',
    fin: '1DA1',
    name: 'PHC-1 (PROBE HEAT COMPUTER 1 - CAPT)',
    ata: '30',
    sub_ata: '30-31',
    zone: '127',
    panel: 'Avionics Bay / 91VU',
    type: 'COMPUTER',
    power: '115VAC ESS + 28VDC ESS',
    emerConfig: 'PHC-1 duy trì sưởi Pitot 1 & Static/AOA 1 trên AC ESS.',
    description: 'Điều khiển tự động sưởi các ống Pitot, cổng Static, cảm biến AOA và TAT phía CAPT ngay khi ít nhất 1 động cơ nổ.',
  },
  {
    id: '1DA2',
    fin: '1DA2',
    name: 'PHC-2 (PROBE HEAT COMPUTER 2 - F/O)',
    ata: '30',
    sub_ata: '30-31',
    zone: '128',
    panel: 'Avionics Bay / 95VU',
    type: 'COMPUTER',
    power: '115VAC BUS 2 + 28VDC BUS 2',
    emerConfig: 'Mất nguồn trong Emergency Elec Config.',
    description: 'Điều khiển tự động sưởi hệ thống cảm biến khí động Pitot/Static/AOA/TAT số 2.',
  },
  {
    id: '1DA3',
    fin: '1DA3',
    name: 'PHC-3 (PROBE HEAT COMPUTER 3 - STBY)',
    ata: '30',
    sub_ata: '30-31',
    zone: '127',
    panel: 'Avionics Bay / 92VU',
    type: 'COMPUTER',
    power: '115VAC BUS 1 / ESS',
    emerConfig: 'Giám sát sưởi hệ thống Pitot/Static/AOA dự phòng số 3.',
    description: 'Điều khiển sưởi các đầu đo Pitot 3, Static 3 và AOA 3 cho ADIRU 3.',
  },

  // ATA 33: LIGHTS
  {
    id: '1LT',
    fin: '1LT',
    name: 'ANNUNCIATOR LIGHT TEST & DIMMING CONTROLLER',
    ata: '33',
    sub_ata: '33-14',
    zone: '127',
    panel: 'Avionics Bay / 101VU',
    type: 'LRU',
    power: '28VDC ESS / BUS 1 / BUS 2',
    description: 'Hệ thống biến áp và mạch chuyển trạng thái BRT / DIM / TEST cho toàn bộ đèn báo trên bảng Overhead và Main Instrument Panel.',
  },
  {
    id: '10WL',
    fin: '10WL',
    name: 'EPSU (EMERGENCY POWER SUPPLY UNIT - CABIN LIGHTS)',
    ata: '33',
    sub_ata: '33-51',
    zone: '220',
    panel: 'Cabin Overhead Rack',
    type: 'COMPUTER',
    power: '28VDC ESS + Internal NiCd Battery Pack',
    description: 'Cấp nguồn ắc quy độc lập cho toàn bộ đèn thoát hiểm khoang khách, biển EXIT và dải đèn dẫn đường dưới sàn, kết nối với CIDS.',
  },

  // ATA 35: OXYGEN
  {
    id: '1HT',
    fin: '1HT',
    name: 'CREW OXYGEN CYLINDER PRESSURE & REGULATOR TRANSDUCER',
    ata: '35',
    sub_ata: '35-12',
    zone: '121',
    panel: 'Fwd Lower Nose Bay',
    type: 'LRU',
    power: '28VDC ESS',
    description: 'Đo áp suất bình oxy tổ bay cao áp (HP) và áp suất hạ áp (LP), gửi tín hiệu Analog/Discrete về SDAC hiển thị lên trang ECAM DOOR/OXY.',
  },
  {
    id: '5HT',
    fin: '5HT',
    name: 'PASSENGER OXYGEN CONTAINER & TMR RELAY CONTROLLER',
    ata: '35',
    sub_ata: '35-21',
    zone: '210',
    panel: 'Overhead Panel / 21VU & CPC Trigger',
    type: 'LRU',
    power: '28VDC ESS',
    description: 'Tự động bung mặt nạ oxy hành khách khi Cabin Altitude > 14,000 ft (tín hiệu từ CPC 1/2) hoặc khi ấn nút MASK MAN ON, gửi báo hiệu SYST ON về SDAC/FWC/CIDS.',
  },

  // ATA 38: WATER / WASTE
  {
    id: '1MA',
    fin: '1MA',
    name: 'VSC (VACUUM SYSTEM CONTROLLER - TOILET & WASTE)',
    ata: '38',
    sub_ata: '38-31',
    zone: '160',
    panel: 'Aft Bulkhead Waste Compartment',
    type: 'COMPUTER',
    power: '115VAC / 28VDC Service Bus',
    description: 'Điều khiển bơm chân không, van xả và cảm biến mức bồn chứa chất thải, gửi dữ liệu mức nước sạch/nước thải qua bus về CIDS (hiển thị trên FAP).',
  },

  // ATA 46: INFORMATION SYSTEMS
  {
    id: '1TX1',
    fin: '1TX1',
    name: 'ATSU-1 (AIR TRAFFIC SERVICES UNIT / ATIMS)',
    ata: '46',
    sub_ata: '46-21',
    zone: '127',
    panel: 'Avionics Bay / 91VU',
    type: 'COMPUTER',
    power: '115VAC BUS 1 / ESS',
    description: 'Máy tính trung tâm xử lý CPDLC, ADS-C, AOC ACARS Datalink; kết nối với MCDU 1/2, DCDU 1/2, CFDIU, FDIMU, FMGC 1/2 và VHF 3 / SATCOM.',
  },
  {
    id: '2TX1',
    fin: '2TX1',
    name: 'DCDU-1 (DATALINK CONTROL & DISPLAY UNIT CAPT)',
    ata: '46',
    sub_ata: '46-22',
    zone: '210',
    panel: 'Main Instr Panel / Center Pedestal',
    type: 'LRU',
    power: '28VDC ESS',
    description: 'Màn hình hiển thị và trả lời tin nhắn huấn lệnh kiểm soát không lưu CPDLC trực tiếp với ATC.',
  },

  // ATA 49: AIRBORNE AUXILIARY POWER (APU)
  {
    id: '59KD',
    fin: '59KD',
    name: 'ECB (APU ELECTRONIC CONTROL BOX - FADEC APU)',
    ata: '49',
    sub_ata: '49-61',
    zone: '311',
    panel: 'Aft Fuselage / 107VU',
    type: 'COMPUTER',
    power: '28VDC BAT BUS / DC ESS',
    emerConfig: 'Hoạt động trực tiếp từ ắc quy để cho phép khởi động APU trên không trong trường hợp khẩn cấp.',
    description: 'Máy tính điều khiển toàn quyền (Full Authority Digital Electronic Control) quá trình khởi động, tốc độ N%, nhiệt độ EGT, van IGV cấp khí Bleed của APU; truyền ARINC 429 về SDAC, FWC, DMC, CFDIU và BMC.',
  },

  // ATA 52: DOORS
  {
    id: '1MJ1',
    fin: '1MJ1',
    name: 'PSC-1 (PROXIMITY SWITCH CONCENTRATOR - DOORS)',
    ata: '52',
    sub_ata: '52-71',
    zone: '127',
    panel: 'Avionics Bay / 92VU',
    type: 'COMPUTER',
    power: '28VDC ESS',
    description: 'Giám sát toàn bộ cảm biến tiệm cận khóa cửa hành khách, cửa khoang hàng (Fwd/Aft/Bulk), cửa khoang điện tử và cầu trượt thoát hiểm (Slide Armed), truyền về SDAC 1/2 và FWC 1/2.',
  },
  {
    id: '20MQ',
    fin: '20MQ',
    name: 'CDLS (COCKPIT DOOR LOCKING SYSTEM CONTROLLER)',
    ata: '52',
    sub_ata: '52-51',
    zone: '210',
    panel: 'Overhead Panel / 25VU',
    type: 'COMPUTER',
    power: '28VDC ESS',
    description: 'Điều khiển chốt điện từ khóa cửa buồng lái chống xâm nhập, bàn phím mã số, còi buzzer và cảm biến áp suất xả áp khẩn cấp.',
  },

  // ATA 73, 74, 75, 76, 77, 78, 79, 80: INDIVIDUAL ENGINE CHAPTERS
  {
    id: '4000KS1_73',
    fin: '4000KS1 (CH-73)',
    name: 'HMU-1 (HYDROMECHANICAL FUEL METERING UNIT ENG 1)',
    ata: '73',
    sub_ata: '73-21',
    zone: '410',
    panel: 'Engine 1 AGB / Fuel Pump',
    type: 'LRU',
    power: 'FADEC ECU-1 Dual Torque Motor Drive',
    description: 'Cụm định lượng nhiên liệu thủy cơ nhận lệnh từ ECU-1 (4000KS1) để điều tiết FMV, HPSOV và van hồi nhiên liệu.',
  },
  {
    id: '1EH1',
    fin: '1EH1',
    name: 'IGN-EXC-1A (IGNITION EXCITER BOX A - ENG 1)',
    ata: '74',
    sub_ata: '74-11',
    zone: '410',
    panel: 'Engine 1 Core Case R',
    type: 'LRU',
    power: '115VAC / 28VDC via EIU-1 & ECU-1 Relay',
    description: 'Bộ kích cao áp đánh lửa bugi Igniter A của Động cơ 1 theo lệnh đóng cắt từ FADEC ECU-1 & EIU-1.',
  },
  {
    id: '10HA1',
    fin: '10HA1',
    name: 'HPTACC / LPTACC & VSV/VBV ACTUATOR HARNESS ENG 1',
    ata: '75',
    sub_ata: '75-24',
    zone: '410',
    panel: 'Engine 1 Compressor & Turbine Case',
    type: 'LRU',
    power: 'FADEC ECU-1 Torque Motor & LVDT Feedback',
    description: 'Điều khiển cánh hướng dòng stato biến thiên (VSV), van xả khí nén (VBV) và làm mát khe hở cánh tuabin cao áp/thấp áp (HPTACC/LPTACC).',
  },
  {
    id: '8KS2',
    fin: '8KS2',
    name: 'TLU-2 (THRUST LEVER RESOLVER & ENG 2 MASTER PANEL)',
    ata: '76',
    sub_ata: '76-11',
    zone: '210',
    panel: 'Center Pedestal / 114VU & 115VU',
    type: 'LRU',
    power: 'FADEC Dedicated Resolver Excitation',
    description: 'Bộ cảm biến góc tay ga (TRA/TLA) kép gửi trực tiếp góc tay ga Động cơ 2 xuống kênh A & B của ECU-2, kèm công tắc ENG MASTER 2.',
  },
  {
    id: '2EV1',
    fin: '2EV1',
    name: 'EVMU-ACCEL-1 (N1/N2 ENGINE VIBRATION ACCELEROMETER 1)',
    ata: '77',
    sub_ata: '77-31',
    zone: '410',
    panel: 'Engine 1 #1 Bearing & TRF Frame',
    type: 'LRU',
    power: 'EVMU (1EV) Piezoelectric Charge Line',
    description: 'Cảm biến rung áp điện đo độ rung trục N1 và N2 của Động cơ 1, truyền về máy tính EVMU (1EV) để hiển thị trên trang ECAM SD.',
  },
  {
    id: '1EG1',
    fin: '1EG1',
    name: 'HCU-1 (THRUST REVERSER HYDRAULIC CONTROL UNIT ENG 1)',
    ata: '78',
    sub_ata: '78-32',
    zone: '412',
    panel: 'Engine 1 Pylon / Fan Cowl',
    type: 'LRU',
    power: '28VDC via EIU-1 (Tertiary Lock) + ECU-1 Command',
    description: 'Cụm điều khiển thủy lực thổi ngược Động cơ 1, tích hợp van cô lập, van định hướng và cảm biến khóa cửa Reverser (Stowed/Deployed) gửi về ECU-1.',
  },
  {
    id: '1EN1',
    fin: '1EN1',
    name: 'OIL-XDCR-1 (ENGINE 1 OIL QTY, PRESS & TEMP SENSORS)',
    ata: '79',
    sub_ata: '79-31',
    zone: '410',
    panel: 'Engine 1 Oil Tank & Scavenge Gearbox',
    type: 'LRU',
    power: 'FADEC & SDAC Excitation',
    description: 'Cụm cảm biến mức dầu bôi trơn, áp suất dầu chính, nhiệt độ dầu và báo tắc lọc dầu hồi (Scavenge Filter Clog) gửi về ECU-1, SDAC 1/2 và FWC 1/2.',
  },
  {
    id: '1KA1',
    fin: '1KA1',
    name: 'SAV-1 (ENGINE 1 STARTER AIR VALVE & PNEUMATIC STARTER)',
    ata: '80',
    sub_ata: '80-11',
    zone: '410',
    panel: 'Engine 1 AGB Starter Pad',
    type: 'LRU',
    power: '28VDC from ECU-1 / EIU-1',
    description: 'Van cấp khí nén khởi động động cơ 1: nhận lệnh đóng/mở tự động từ FADEC ECU-1 và phản hồi trạng thái tiếp điểm van mở về SDAC / ECAM ENG page.',
  },
];

// Additional realistic cross-ATA links for the newly added chapters & user's VJC ATA 31 edges
const ADDITIONAL_CORE_LINKS: AvionicsLink[] = [
  // User's exact VJC ATA 31 architectural edges mapped to individual & group FINs
  {
    id: 'E01_VJC',
    source: 'ADIRS',
    target: '1WT1',
    direction: 'UNI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 6,
    ata_chapters: ['31', '34'],
    protocol: 'ARINC_429_HS',
    rate: '100 kbps (IRS) / 12.5 kbps (ADC)',
    label: 'ADIRU 1 → DMC 1',
    signals: [
      'Pitch & Roll Attitude (IRS1 HS)',
      'Magnetic/True Heading & Track',
      'Ground Speed & Wind',
      'Computed Airspeed, Mach, Baro Alt, V/S (ADC1 LS)',
      'TAT / SAT',
    ],
    notes: 'Nguồn chính bên CAPT. Nếu ADIRU 1 lỗi, cơ trưởng gạt ATT HDG hoặc AIR DATA sang CAPT 3 để lấy từ ADIRU 3.',
    sample_connections: [
      '3160-E01A (TK): 1FP1-AA/14C [via 800VU-151VC] -> 1WT1-A/40 (IRS 1 100kbps HS BUS)',
      '3160-E01B (TK): 1FP1-AA/15C [via 800VU-151VC] -> 1WT1-A/41 (ADC 1 12.5kbps LS BUS)',
    ],
  },
  {
    id: 'E02_VJC',
    source: 'ADIRS',
    target: '1WT2',
    direction: 'UNI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 6,
    ata_chapters: ['31', '34'],
    protocol: 'ARINC_429_HS',
    rate: '100 kbps (IRS) / 12.5 kbps (ADC)',
    label: 'ADIRU 2 → DMC 2',
    signals: [
      'Pitch & Roll Attitude (IRS2 HS)',
      'Magnetic/True Heading & Track',
      'Ground Speed & Wind',
      'Computed Airspeed, Mach, Baro Alt, V/S (ADC2 LS)',
      'TAT / SAT',
    ],
    notes: 'Nguồn chính bên F/O. Gạt ATT HDG / AIR DATA sang F/O 3 để chuyển sang ADIRU 3.',
    sample_connections: [
      '3160-E02A (TK): 1FP2-AA/14C [via 800VU-152VC] -> 1WT2-A/40 (IRS 2 100kbps HS BUS)',
    ],
  },
  {
    id: 'E03_VJC',
    source: 'ADIRS',
    target: '1WT3',
    direction: 'UNI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 8,
    ata_chapters: ['31', '34'],
    protocol: 'ARINC_429_HS',
    rate: '100 kbps / 12.5 kbps',
    label: 'ADIRU 1/2/3 → DMC 3',
    signals: ['Full IRS 1/2/3 & ADC 1/2/3 Backup Buses'],
    notes: 'DMC 3 nhận đồng thời cả 3 bộ ADIRU để sẵn sàng thay thế DMC 1 hoặc DMC 2.',
    sample_connections: [
      '3160-E03A (TK): 1FP3-AA/20C [via 800VU-151VC] -> 1WT3-C/40 (Full IRS/ADC 1/2/3 Backup)',
    ],
  },
  {
    id: 'E08_VJC',
    source: 'WXR_EGPWS',
    target: '1WT1',
    direction: 'UNI',
    signal_type: 'COAX_RF_453',
    wire_types: ['CX'],
    wire_count: 4,
    ata_chapters: ['31', '34'],
    protocol: 'ARINC_453',
    rate: 'Very High Speed (1 Mbps)',
    label: 'WXR / EGPWS → DMC 1',
    signals: [
      'Weather Radar Precipitation Video (Green/Yellow/Red/Magenta)',
      'WXR Tilt Angle & Calibration Mode',
      'EGPWS Terrain Elevation Video & TERR AHEAD Alerts',
    ],
    notes: 'Hiển thị trên ND trong các mode ROSE và ARC (tự động tắt ở mode PLAN).',
    sample_connections: [
      '3160-E08 (CX): 1SQ1/1WZ-A/04CX [via 800VU] -> 1WT1-A/20CX (ARINC 453 1Mbps Video)',
    ],
  },
  {
    id: 'E10_VJC',
    source: 'WXR_EGPWS',
    target: '15WW',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 4,
    ata_chapters: ['31', '34'],
    protocol: 'DISCRETE_ANALOG',
    rate: 'Low-Freq Audio',
    label: 'WXR / TCAS Audio → Mixing Box (15WW)',
    signals: [
      "Predictive Windshear Synthetic Voice ('WINDSHEAR AHEAD')",
      "TCAS Traffic/Resolution Advisory Voice ('TRAFFIC', 'CLIMB')",
    ],
    notes: 'Trộn trực tiếp trong Audio Mixing Box (15WW) để phát ra loa buồng lái.',
    sample_connections: [
      '3153-E10 (CF): 1SQ1/1WZ-AUD/02 [via 831VC] -> 15WW-A/06 (Windshear & TCAS Voice)',
    ],
  },
  {
    id: 'E15_VJC',
    source: '10TU',
    target: '1WV1',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 6,
    ata_chapters: ['31'],
    protocol: 'DISCRETE_ANALOG',
    rate: 'Analog Voltage (28VDC)',
    label: 'Linear Accel (10TU) → SDAC 1/2',
    signals: [
      'Normal (Vertical) Acceleration (Nz)',
      'Longitudinal Acceleration (Nx)',
      'Lateral Acceleration (Ny)',
    ],
    notes: 'SDAC số hóa tín hiệu G-load rồi gửi sang FDIMU (để ghi DFDR) và DMC (hiển thị khi G > 1.4g hoặc < 0.7g).',
    sample_connections: [
      '3133-E15 (CF): 10TU-A/01..06 [via 140VC-CG] -> 1WV1-C/30 (3-Axis G-Load Analog)',
    ],
  },
  {
    id: 'E16_VJC',
    source: '2FS',
    target: '1TW',
    direction: 'UNI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 2,
    ata_chapters: ['31'],
    protocol: 'ARINC_429_LS',
    rate: '12.5 kbps',
    label: 'Clock (2FS) → CFDIU / FDIU / FMGC',
    signals: ['UTC Time (Hours, Minutes, Seconds)', 'Date (Day, Month, Year)'],
    notes: 'Cung cấp mốc thời gian chuẩn để đánh dấu thời điểm xảy ra lỗi trong BITE và DFDR.',
    sample_connections: [
      '3121-E16 (TK): 2FS-A/04C [via 2VU-CLK] -> 1TW-AA/40 (UTC & Date ARINC 429 LS)',
    ],
  },
  {
    id: 'E17_VJC',
    source: 'BITE_SYSTEMS',
    target: '1TW',
    direction: 'BI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK', 'CF'],
    wire_count: 12,
    ata_chapters: ['31'],
    protocol: 'ARINC_429_LS',
    rate: '12.5 kbps + Test Discrete',
    label: 'All A/C BITE ↔ CFDIU (1TW)',
    signals: [
      'Fault Messages (ISO Alphabet No.5)',
      'LRU Identification & Class 1/2/3 Faults',
      'Test Initiation & Ground Scanning Commands',
    ],
    notes: 'Type 1 giao tiếp 2 chiều; Type 2 gửi Bus 1 chiều + nhận Discrete kích test; Type 3 gửi Discrete 1 chiều.',
    sample_connections: [
      '3132-E17 (TK): TYPE1/2/3-BITE [via 800VU] -> 1TW-AB/01..64 (CFDS Maintenance Bus)',
    ],
  },
  {
    id: 'E26_VJC',
    source: '1WW1',
    target: '7WW_8WW',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 6,
    ata_chapters: ['31'],
    protocol: 'DISCRETE_ANALOG',
    rate: '28VDC Discrete (Continuous / 2Hz)',
    label: 'FWC 1/2 → Master Warn/Caut & Autoland',
    signals: [
      'MASTER WARN Flashing Light (2Hz - Level 3 Red)',
      'MASTER CAUT Steady Light (Level 2 Amber)',
      'AUTOLAND Warning Light',
    ],
    notes: 'Nhấn vào đèn MASTER WARN/CAUT sẽ gửi tín hiệu Reset về FWC để tắt đèn và ngắt chuông.',
    sample_connections: [
      '3153-E26 (CF): 1WW1-C/02 [via 130VU-GLARE] -> 7WW_8WW-MW/01 (2Hz Master Warn & Caut)',
    ],
  },
  {
    id: 'E27_VJC',
    source: '1WW1',
    target: '15WW',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 4,
    ata_chapters: ['31'],
    protocol: 'DISCRETE_ANALOG',
    rate: 'Low-Frequency Audio',
    label: 'FWC 1/2 → Audio Mixing Box (15WW)',
    signals: [
      'CRC (Continuous Repetitive Chime) & Single Chime',
      'Specific Sounds (Cavalry Charge, Cricket, C-Chord)',
      'Synthetic Voices (Auto Call-out 2500..10ft, STALL, SPEED, RETARD, PRIORITY)',
    ],
    notes: '2 FWC đồng bộ pha âm thanh; tự động giảm âm lượng 6 dB khi cả 2 động cơ tắt trên mặt đất.',
    sample_connections: [
      '3153-E27 (CF): 1WW1-D/10 [via 831VC] -> 15WW-A/01 (CRC Chime & Synthetic Voice)',
    ],
  },
  {
    id: 'E28_VJC',
    source: '15WW',
    target: '7WW_8WW',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF', 'CA'],
    wire_count: 4,
    ata_chapters: ['31'],
    protocol: 'DISCRETE_ANALOG',
    rate: 'Amplified Audio Output',
    label: 'Audio Mixing Box (15WW) → Loudspeakers (7WW/8WW)',
    signals: ['Mixed Aural Warnings & Synthetic Voice Alerts'],
    notes: 'Phát qua loa CAPT (7WW) và F/O (8WW) ngay cả khi núm âm lượng loa vặn về OFF.',
    sample_connections: [
      '3153-E28 (CA): 15WW-B/01 [via 131VU] -> 7WW/8WW-SPK/1 (Cockpit Loudspeakers)',
    ],
  },

  // Links for newly added ATA chapters (23, 26, 30, 33, 35, 38, 46, 49, 52, 73..80)
  {
    id: 'LNK_ATA23_01',
    source: '101RH',
    target: '1WV1',
    direction: 'UNI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 4,
    ata_chapters: ['23', '31'],
    protocol: 'ARINC_429_LS',
    label: 'CIDS-1 → SDAC-1',
    signals: ['Cabin Intercommunication & Evac Alert Status to ECAM'],
    sample_connections: ['2373-1001 (TK): 101RH-A/12C [via 91VU] -> 1WV1-A/42 (CIDS STATUS BUS)'],
  },
  {
    id: 'LNK_ATA23_02',
    source: '101RH',
    target: '1TW',
    direction: 'BI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 4,
    ata_chapters: ['23', '31'],
    protocol: 'ARINC_429_LS',
    label: 'CIDS-1 ↔ CFDIU',
    signals: ['Type 1 BITE Fault Reporting & Cabin Test'],
    sample_connections: ['2373-1005 (TK): 101RH-B/08C [via 91VU] -> 1TW-AB/30 (CIDS BITE BUS)'],
  },
  {
    id: 'LNK_ATA23_03',
    source: '1RN',
    target: '1RK',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 6,
    ata_chapters: ['23'],
    protocol: 'AUDIO_ANALOG',
    label: 'AMU (1RN) → CVR (1RK)',
    signals: ['CAPT, F/O & 3rd Occupant Audio Channels to Cockpit Voice Recorder'],
    sample_connections: ['2371-2001 (CF): 1RN-C/10 [via 312VC] -> 1RK-A/04 (CVR AUDIO CH 1-3)'],
  },
  {
    id: 'LNK_ATA26_01',
    source: '2WD1',
    target: '1WW1',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 6,
    ata_chapters: ['26', '31'],
    protocol: '28VDC_DISCRETE',
    label: 'FDU-1 (2WD1) → FWC-1 (1WW1)',
    signals: ['ENG 1 FIRE Red Warning Trigger & Loop A/B Fault'],
    sample_connections: ['2612-1001 (CF): 2WD1-A/04 [via 93VU] -> 1WW1-C/10 (ENG 1 FIRE WARNING)'],
  },
  {
    id: 'LNK_ATA26_02',
    source: '1WQ',
    target: '1WW1',
    direction: 'UNI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 4,
    ata_chapters: ['26', '31'],
    protocol: 'ARINC_429_LS',
    label: 'SDCU (1WQ) → FWC-1 & SDAC-1',
    signals: ['Lavatory, Avionics & Cargo Smoke Red Warning Bus'],
    sample_connections: ['2617-2001 (TK): 1WQ-A/14C [via 93VU] -> 1WW1-B/36 (SDCU SMOKE BUS)'],
  },
  {
    id: 'LNK_ATA30_01',
    source: '1DA1',
    target: '1WV1',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 6,
    ata_chapters: ['30', '31'],
    protocol: '28VDC_DISCRETE',
    label: 'PHC-1 (1DA1) → SDAC-1 (1WV1)',
    signals: ['CAPT Pitot / Static / AOA / TAT Heating Fault Discretes'],
    sample_connections: ['3031-1001 (CF): 1DA1-A/08 [via 93VU] -> 1WV1-C/40 (PHC-1 FAULT DISC)'],
  },
  {
    id: 'LNK_ATA30_02',
    source: '1DG1',
    target: '1WV1',
    direction: 'UNI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 2,
    ata_chapters: ['30', '31'],
    protocol: 'ARINC_429_LS',
    label: 'WHC-1 (1DG1) → SDAC-1',
    signals: ['CAPT Windshield & Window Heating Status'],
    sample_connections: ['3042-2001 (TK): 1DG1-A/10C [via 93VU] -> 1WV1-A/46 (WHC-1 STATUS)'],
  },
  {
    id: 'LNK_ATA35_01',
    source: '1HT',
    target: '1WV1',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 4,
    ata_chapters: ['31', '35'],
    protocol: 'ANALOG_DISCRETE',
    label: 'Crew Oxygen (1HT) → SDAC-1',
    signals: ['Crew Oxygen Cylinder PSI Pressure & REGUL LO PR Discrete'],
    sample_connections: ['3512-1001 (CF): 1HT-A/02 [via 121VC] -> 1WV1-C/48 (CREW OXY PSI)'],
  },
  {
    id: 'LNK_ATA46_01',
    source: '1TX1',
    target: '3CA1',
    direction: 'BI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 4,
    ata_chapters: ['22', '46'],
    protocol: 'ARINC_429_HS',
    label: 'ATSU-1 (1TX1) ↔ MCDU-1 (3CA1)',
    signals: ['AOC / ATC Menu Pages & ACARS Weather / Loadsheet Requests'],
    sample_connections: ['4621-1001 (TK): 1TX1-A/18C [via 11VU] -> 3CA1-B/14 (ATSU MCDU BUS)'],
  },
  {
    id: 'LNK_ATA46_02',
    source: '1TX1',
    target: '2TX1',
    direction: 'BI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 4,
    ata_chapters: ['46'],
    protocol: 'ARINC_429_HS',
    label: 'ATSU-1 (1TX1) ↔ DCDU-1 (2TX1)',
    signals: ['CPDLC ATC Uplink Clearances & WILCO/UNABLE Downlink Responses'],
    sample_connections: ['4622-2001 (TK): 1TX1-B/04C [via 210VC] -> 2TX1-A/02 (DCDU-1 CPDLC BUS)'],
  },
  {
    id: 'LNK_ATA49_01',
    source: '59KD',
    target: '1WV1',
    direction: 'UNI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 4,
    ata_chapters: ['31', '49'],
    protocol: 'ARINC_429_LS',
    label: 'APU ECB (59KD) → SDAC-1 & DMC-1',
    signals: ['APU N% RPM, EGT, Bleed IGV Position, Low Oil Level & Auto-Shutdown'],
    sample_connections: ['4961-1001 (TK): 59KD-A/20C [via 107VU] -> 1WV1-A/50 (ECB APU ECAM PAGE)'],
  },
  {
    id: 'LNK_ATA52_01',
    source: '1MJ1',
    target: '1WV1',
    direction: 'UNI',
    signal_type: 'ARINC_429_BUS',
    wire_types: ['TK'],
    wire_count: 4,
    ata_chapters: ['31', '52'],
    protocol: 'ARINC_429_LS',
    label: 'PSC-1 Doors (1MJ1) → SDAC-1',
    signals: ['Cabin, Cargo & Emergency Exit Door Locked/Open Status & Slide Armed'],
    sample_connections: ['5271-1001 (TK): 1MJ1-A/12C [via 92VU] -> 1WV1-A/54 (ECAM DOOR/OXY SYNOPTIC)'],
  },
  {
    id: 'LNK_ATA73_01',
    source: '4000KS1',
    target: '4000KS1_73',
    direction: 'BI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 8,
    ata_chapters: ['73'],
    protocol: 'TORQUE_MOTOR_LVDT',
    label: 'ECU-1 (4000KS1) ↔ HMU-1 (CH-73)',
    signals: ['Fuel Metering Valve (FMV) Torque Motor Current & LVDT Position Feedback'],
    sample_connections: ['7321-1001 (CF): 4000KS1-J5/01 -> HMU1-A/01 (FMV & HPSOV CONTROL)'],
  },
  {
    id: 'LNK_ATA74_01',
    source: '4000KS1',
    target: '1EH1',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CA', 'CF'],
    wire_count: 4,
    ata_chapters: ['73', '74'],
    protocol: '115VAC_IGN_CMD',
    label: 'ECU-1 → Ignition Exciter 1A (1EH1)',
    signals: ['Auto Starting & Continuous Relight Ignition Command'],
    sample_connections: ['7411-1001 (CA): 4000KS1-J6/04 -> 1EH1-A/01 (IGNITER A EXCITATION)'],
  },
  {
    id: 'LNK_ATA75_01',
    source: '4000KS1',
    target: '10HA1',
    direction: 'BI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 6,
    ata_chapters: ['73', '75'],
    protocol: 'ACTUATOR_LVDT',
    label: 'ECU-1 ↔ VSV / VBV / HPTACC (10HA1)',
    signals: ['Compressor Stator Vane & Turbine Active Clearance Cooling Control'],
    sample_connections: ['7524-1001 (CF): 4000KS1-J7/02 -> 10HA1-A/02 (VSV/HPTACC SERVO)'],
  },
  {
    id: 'LNK_ATA76_01',
    source: '8KS2',
    target: '4000KS2',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 6,
    ata_chapters: ['73', '76'],
    protocol: 'SYNCHRO_RESOLVER',
    label: 'TLU-2 (8KS2) → ECU-2 (4000KS2)',
    signals: ['Thrust Lever Resolver Angle (TRA) Ch A & B to FADEC 2'],
    sample_connections: ['7611-2001 (CF): 8KS2-A/01 [via 114VU] -> 4000KS2-J4/02 (ENG 2 TRA)'],
  },
  {
    id: 'LNK_ATA77_01',
    source: '2EV1',
    target: '1EV',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 4,
    ata_chapters: ['77'],
    protocol: 'PIEZO_ACCEL',
    label: 'N1/N2 Vib Probe (2EV1) → EVMU (1EV)',
    signals: ['Engine 1 Bearing #1 & Turbine Frame Vibration Signal'],
    sample_connections: ['7731-1001 (CF): 2EV1-A/01 [via 410VC] -> 1EV-A/02 (ENG 1 VIB INPUT)'],
  },
  {
    id: 'LNK_ATA78_01',
    source: '4000KS1',
    target: '1EG1',
    direction: 'BI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF', 'CA'],
    wire_count: 8,
    ata_chapters: ['73', '78'],
    protocol: '28VDC_PROX_LVDT',
    label: 'ECU-1 ↔ Thrust Reverser HCU-1 (1EG1)',
    signals: ['Reverser Deploy Solenoid Command & 4 Pivoting Door Stow Proximity Switches'],
    sample_connections: ['7832-1001 (CF): 4000KS1-J8/01 -> 1EG1-A/01 (REV DEPLOY & LOCKS)'],
  },
  {
    id: 'LNK_ATA79_01',
    source: '1EN1',
    target: '1WV1',
    direction: 'UNI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CF'],
    wire_count: 6,
    ata_chapters: ['31', '79'],
    protocol: 'ANALOG_XDCR',
    label: 'Eng 1 Oil Sensors (1EN1) → SDAC-1',
    signals: ['Engine 1 Oil Quantity (Qt), Oil Pressure (PSI) & Lo Oil Pr Switch'],
    sample_connections: ['7931-1001 (CF): 1EN1-A/01 [via 410VC] -> 1WV1-B/40 (ENG 1 OIL QTY/PRESS)'],
  },
  {
    id: 'LNK_ATA80_01',
    source: '4000KS1',
    target: '1KA1',
    direction: 'BI',
    signal_type: 'DISCRETE_ANALOG_PWR',
    wire_types: ['CA', 'CF'],
    wire_count: 4,
    ata_chapters: ['73', '80'],
    protocol: '28VDC_VALVE',
    label: 'ECU-1 ↔ Starter Air Valve SAV-1 (1KA1)',
    signals: ['Pneumatic Starter Valve Solenoid Drive & Valve Open Microswitch Feedback'],
    sample_connections: ['8011-1001 (CA): 4000KS1-J9/01 -> 1KA1-A/01 (SAV-1 OPEN CMD & POS)'],
  },
];

interface ChapterTemplate {
  ata: string;
  subAtas: string[];
  finPrefixes: { prefix: string; namePrefix: string; isComputer: boolean; zones: string[]; panels: string[] }[];
}

const CHAPTER_TEMPLATES: ChapterTemplate[] = [
  {
    ata: '21',
    subAtas: ['21-21', '21-26', '21-31', '21-51', '21-61', '21-63'],
    finPrefixes: [
      { prefix: 'HH', namePrefix: 'PACK TEMP & FLOW SENSOR / VALVE', isComputer: false, zones: ['191', '192'], panels: ['Pack Bay L/R', '80VU'] },
      { prefix: 'HL', namePrefix: 'CABIN PRESS / OUTFLOW ACTUATOR & CTL', isComputer: false, zones: ['127', '135'], panels: ['93VU', 'Aft Bulkhead'] },
      { prefix: 'HQ', namePrefix: 'AVIONICS VENTILATION BLOWER / SKIN VLV', isComputer: false, zones: ['126', '127'], panels: ['85VU', 'Avionics Bay'] },
      { prefix: 'HK', namePrefix: 'TRIM AIR PRESSURE & ZONE DUCT SENSOR', isComputer: false, zones: ['230', '240'], panels: ['Cabin Crown', '87VU'] },
    ],
  },
  {
    ata: '22',
    subAtas: ['22-11', '22-30', '22-62', '22-66', '22-81', '22-83'],
    finPrefixes: [
      { prefix: 'CA', namePrefix: 'AFS / FMGC PERIPHERAL & RELAY UNIT', isComputer: false, zones: ['127', '210'], panels: ['92VU', '131VU'] },
      { prefix: 'CC', namePrefix: 'YAW DAMPER / RUDDER TRIM SERVO & SENSOR', isComputer: false, zones: ['128', '320'], panels: ['95VU', 'Fin Root'] },
    ],
  },
  {
    ata: '23',
    subAtas: ['23-11', '23-12', '23-33', '23-51', '23-71', '23-73'],
    finPrefixes: [
      { prefix: 'RH', namePrefix: 'CIDS DEU-A / DEU-B / FAP / AIP CABIN UNIT', isComputer: false, zones: ['220', '230', '240'], panels: ['Cabin Ceiling Bus', 'Fwd/Aft Attendant'] },
      { prefix: 'RN', namePrefix: 'ACP / RMP AUDIO & RADIO CONTROL PANEL', isComputer: false, zones: ['210'], panels: ['Center Pedestal 12VU', 'Overhead 22VU'] },
      { prefix: 'RC', namePrefix: 'VHF / HF ANTENNA COUPLER & TRANSCEIVER', isComputer: false, zones: ['127', '320'], panels: ['91VU', 'Vertical Fin Tip'] },
    ],
  },
  {
    ata: '24',
    subAtas: ['24-21', '24-22', '24-24', '24-32', '24-38', '24-41', '24-50'],
    finPrefixes: [
      { prefix: 'XU', namePrefix: 'AC GEN LINE CONTACTOR & CURRENT XFRMR', isComputer: false, zones: ['127', '128'], panels: ['105VU', '106VU'] },
      { prefix: 'PU', namePrefix: 'DC BUS TIE / TR CONTACTOR & SHUNT', isComputer: false, zones: ['127', '128'], panels: ['103VU', '104VU'] },
      { prefix: 'PB', namePrefix: 'BATTERY BUS / ESS FEED RELAY', isComputer: false, zones: ['127'], panels: ['105VU'] },
      { prefix: 'XG', namePrefix: 'EXT PWR RECEPTACLE & GLC MONITOR', isComputer: false, zones: ['121', '127'], panels: ['108VU', 'Nose Ext Panel'] },
      { prefix: 'XH', namePrefix: 'CSM/G (EMER GEN CONTROL & HYD MOTOR)', isComputer: true, zones: ['127', '191'], panels: ['92VU', 'Avionics Bay'] },
    ],
  },
  {
    ata: '26',
    subAtas: ['26-12', '26-13', '26-16', '26-17', '26-21', '26-23'],
    finPrefixes: [
      { prefix: 'WD', namePrefix: 'ENG 1/2 FIRE LOOP A/B & SQUIB CARTRIDGE', isComputer: false, zones: ['411', '421'], panels: ['Pylon Fire Bottle', 'Fan/Core Loop'] },
      { prefix: 'WQ', namePrefix: 'OPTICAL SMOKE DETECTOR (LAV / CARGO / AVIONICS)', isComputer: false, zones: ['130', '150', '250'], panels: ['Cargo Ceiling', 'Lavatory Duct'] },
      { prefix: 'WG', namePrefix: 'APU FIRE DETECTOR LOOP & EXTINGUISHER SQUIB', isComputer: false, zones: ['311'], panels: ['APU Compartment'] },
    ],
  },
  {
    ata: '27',
    subAtas: ['27-14', '27-24', '27-34', '27-44', '27-51', '27-81', '27-92', '27-95'],
    finPrefixes: [
      { prefix: 'CE', namePrefix: 'FBW SERVOCONTROL & RVDT TRANSDUCER', isComputer: false, zones: ['570', '670', '330'], panels: ['Wing Trailing Edge', 'Tail Cone'] },
      { prefix: 'CV', namePrefix: 'SLAT / FLAP PCU, WTB & APPU SENSOR', isComputer: false, zones: ['520', '620', '191'], panels: ['Wing Leading Edge', 'Wheel Well'] },
    ],
  },
  {
    ata: '28',
    subAtas: ['28-11', '28-21', '28-23', '28-42', '28-46'],
    finPrefixes: [
      { prefix: 'QT', namePrefix: 'CAPACITANCE FUEL PROBE & DENSITOMETER', isComputer: false, zones: ['540', '640', '140'], panels: ['Wing Tank Cell', 'Center Tank'] },
      { prefix: 'QA', namePrefix: 'MAIN / STBY FUEL BOOSTER PUMP CONT', isComputer: false, zones: ['140', '127'], panels: ['Center Spar', '107VU'] },
      { prefix: 'QE', namePrefix: 'LP FUEL SHUTOFF & XFEED ACTUATOR', isComputer: false, zones: ['411', '421', '140'], panels: ['Pylon Spar', 'Center Box'] },
      { prefix: 'QJ', namePrefix: 'HIGH/LOW FUEL LEVEL THERMISTOR', isComputer: false, zones: ['550', '650'], panels: ['Outer Wing Tank'] },
    ],
  },
  {
    ata: '29',
    subAtas: ['29-11', '29-12', '29-13', '29-23', '29-30'],
    finPrefixes: [
      { prefix: 'GK', namePrefix: 'GREEN HYD MANIFOLD, FIRE VLV & XDCR', isComputer: false, zones: ['191', '411'], panels: ['Green Hyd Bay', 'Pylon 1'] },
      { prefix: 'GJ', namePrefix: 'BLUE HYD RAT / ELEC PUMP & PRIOR VLV', isComputer: false, zones: ['191', '192'], panels: ['Blue Hyd Bay', 'Belly Fairing'] },
      { prefix: 'GH', namePrefix: 'YELLOW HYD ELEC PUMP & CARGO MANIFOLD', isComputer: false, zones: ['192', '421'], panels: ['Yellow Hyd Bay', 'Pylon 2'] },
      { prefix: 'JG', namePrefix: 'HYD RSVR TEMP & LEVEL TRANSMITTER', isComputer: false, zones: ['191', '192'], panels: ['Main Gear Well'] },
    ],
  },
  {
    ata: '30',
    subAtas: ['30-11', '30-21', '30-31', '30-42', '30-45', '30-71'],
    finPrefixes: [
      { prefix: 'DA', namePrefix: 'PITOT / STATIC / AOA / TAT HEATING ELEMENT', isComputer: false, zones: ['121', '122'], panels: ['Fwd Nose Skin L/R'] },
      { prefix: 'DG', namePrefix: 'WINDSHIELD & SLIDING WINDOW HEATING FILM', isComputer: false, zones: ['210'], panels: ['Cockpit Crown Frame'] },
      { prefix: 'DN', namePrefix: 'WING & ENGINE NACELLE ANTI-ICE VALVE', isComputer: false, zones: ['411', '510', '610'], panels: ['Wing Slat Duct', 'Nacelle Cowl'] },
    ],
  },
  {
    ata: '31',
    subAtas: ['31-32', '31-33', '31-36', '31-53', '31-55', '31-61', '31-62', '31-63'],
    finPrefixes: [
      { prefix: 'WT', namePrefix: 'EIS DISPLAY SWITCHING & LUMINANCE SENSOR', isComputer: false, zones: ['210', '127'], panels: ['1VU / 2VU / 3VU', '92VU'] },
      { prefix: 'WV', namePrefix: 'SDAC DISCRETE ACQUISITION RELAY BLOCK', isComputer: false, zones: ['127', '128'], panels: ['93VU', '95VU'] },
      { prefix: 'WW', namePrefix: 'FWC MASTER WARN/CAUT & AURAL LOUDSPEAKER', isComputer: false, zones: ['210', '127'], panels: ['130VU Glareshield', '93VU'] },
      { prefix: 'TU', namePrefix: 'FDIMU / QAR / LINEAR ACCELEROMETER', isComputer: false, zones: ['128', '140'], panels: ['90VU', 'Center Fuselage'] },
    ],
  },
  {
    ata: '32',
    subAtas: ['32-11', '32-21', '32-31', '32-42', '32-49', '32-51'],
    finPrefixes: [
      { prefix: 'GA', namePrefix: 'GEAR UPLOCK / DOWNLOCK PROXIMITY SENSOR', isComputer: false, zones: ['710', '730', '740'], panels: ['NLG Bay', 'LH/RH MLG Well'] },
      { prefix: 'GG', namePrefix: 'SERVO VALVE / TACHOMETER & BRAKE TEMP', isComputer: false, zones: ['730', '740'], panels: ['MLG Axle Assembly'] },
      { prefix: 'GC', namePrefix: 'NOSE WHEEL STEERING RVDT & SWIVEL VLV', isComputer: false, zones: ['710'], panels: ['NLG Strut Cylinder'] },
    ],
  },
  {
    ata: '33',
    subAtas: ['33-11', '33-14', '33-21', '33-41', '33-42', '33-48', '33-51'],
    finPrefixes: [
      { prefix: 'LF', namePrefix: 'COCKPIT INTEGRAL & FLOOD LIGHTING BALLAST', isComputer: false, zones: ['210'], panels: ['1VU / 2VU / 20VU'] },
      { prefix: 'LA', namePrefix: 'NAV / STROBE / BEACON / LANDING LIGHT UNIT', isComputer: false, zones: ['510', '610', '710'], panels: ['Wing Tip', 'NLG Strut'] },
      { prefix: 'WL', namePrefix: 'EMERGENCY EXIT SIGN & FLOOR PATH STRIP', isComputer: false, zones: ['220', '230', '240'], panels: ['Cabin Aisle & Exits'] },
    ],
  },
  {
    ata: '34',
    subAtas: ['34-11', '34-12', '34-22', '34-36', '34-41', '34-42', '34-43', '34-48', '34-52'],
    finPrefixes: [
      { prefix: 'FP', namePrefix: 'TAT / STATIC / PITOT PROBE & ADM MODULE', isComputer: false, zones: ['121', '122'], panels: ['Nose Radome Bulkhead'] },
      { prefix: 'RT', namePrefix: 'VOR / DME / ILS / GPS ANTENNA & COUPLER', isComputer: false, zones: ['125', '311'], panels: ['91VU', 'Dorsal/Ventral Skin'] },
      { prefix: 'SH', namePrefix: 'ATC / MODE-S TRANSPONDER & TCAS DIR ANT', isComputer: true, zones: ['127', '128'], panels: ['91VU', '95VU'] },
      { prefix: 'SA', namePrefix: 'RADIO ALTIMETER TX/RX PLANAR ANTENNA', isComputer: false, zones: ['131', '132'], panels: ['Lower Aft Fuselage'] },
    ],
  },
  {
    ata: '35',
    subAtas: ['35-11', '35-12', '35-21', '35-23', '35-31'],
    finPrefixes: [
      { prefix: 'HT', namePrefix: 'CREW / PAX OXYGEN SOLENOID & MASK STOWAGE', isComputer: false, zones: ['210', '230'], panels: ['Cockpit Side Console', 'PSU Overhead'] },
    ],
  },
  {
    ata: '36',
    subAtas: ['36-11', '36-12', '36-22'],
    finPrefixes: [
      { prefix: 'HA', namePrefix: 'BLEED PRV / HPV / IPCV & PRESS XDCR', isComputer: false, zones: ['411', '421'], panels: ['Engine Nacelle Bleed'] },
      { prefix: 'HF', namePrefix: 'WING / PYLON / APU OVERHEAT SENSE LOOP', isComputer: false, zones: ['510', '610', '190'], panels: ['Wing Leading Edge Duct'] },
    ],
  },
  {
    ata: '38',
    subAtas: ['38-11', '38-12', '38-31', '38-41'],
    finPrefixes: [
      { prefix: 'MA', namePrefix: 'POTABLE WATER QTY & VACUUM FLUSH VALVE', isComputer: false, zones: ['150', '160'], panels: ['Aft Cargo Water Tank', 'Lavatory Service'] },
    ],
  },
  {
    ata: '46',
    subAtas: ['46-21', '46-22', '46-23'],
    finPrefixes: [
      { prefix: 'TX', namePrefix: 'ATIMS / DCDU / PRINTER ROUTER INTERFACE', isComputer: false, zones: ['127', '210'], panels: ['91VU', 'Main Instr Panel'] },
    ],
  },
  {
    ata: '49',
    subAtas: ['49-11', '49-16', '49-23', '49-31', '49-41', '49-51', '49-61'],
    finPrefixes: [
      { prefix: 'KD', namePrefix: 'APU FUEL CONTROL, STARTER, IGV & EGT RAKE', isComputer: false, zones: ['311'], panels: ['APU Tail Cone Firewall'] },
    ],
  },
  {
    ata: '52',
    subAtas: ['52-11', '52-21', '52-31', '52-51', '52-71', '52-73'],
    finPrefixes: [
      { prefix: 'MJ', namePrefix: 'DOOR LOCKING PROXIMITY SENSOR & SLIDE ARM', isComputer: false, zones: ['221', '251', '131', '151'], panels: ['Fwd/Aft Entry Door', 'Cargo Door Sill'] },
      { prefix: 'MQ', namePrefix: 'COCKPIT DOOR STRIKE SOLENOID & KEYPAD', isComputer: false, zones: ['210'], panels: ['Cockpit Bulkhead 25VU'] },
    ],
  },
  {
    ata: '73',
    subAtas: ['73-11', '73-21', '73-22', '73-25', '73-34'],
    finPrefixes: [
      { prefix: 'KS', namePrefix: 'FADEC HMU / FMV / HPSOV / FUEL TEMP XDCR', isComputer: false, zones: ['410', '420'], panels: ['Eng 1/2 Core Harness'] },
    ],
  },
  {
    ata: '74',
    subAtas: ['74-11', '74-21', '74-31'],
    finPrefixes: [
      { prefix: 'EH', namePrefix: 'IGNITION EXCITER A/B & HIGH-ENERGY PLUG', isComputer: false, zones: ['410', '420'], panels: ['Eng 1/2 Combustion Case'] },
    ],
  },
  {
    ata: '75',
    subAtas: ['75-21', '75-22', '75-24', '75-31', '75-32'],
    finPrefixes: [
      { prefix: 'HA', namePrefix: 'VSV / VBV / HPTACC / LPTACC / NAC TEMP', isComputer: false, zones: ['410', '420'], panels: ['Eng 1/2 Compressor Case'] },
    ],
  },
  {
    ata: '76',
    subAtas: ['76-11', '76-12'],
    finPrefixes: [
      { prefix: 'KS', namePrefix: 'THRUST LEVER RESOLVER & ENG MASTER SWITCH', isComputer: false, zones: ['210'], panels: ['Center Pedestal 114VU/115VU'] },
    ],
  },
  {
    ata: '77',
    subAtas: ['77-11', '77-21', '77-31', '77-32'],
    finPrefixes: [
      { prefix: 'EV', namePrefix: 'N1 / N2 SPEED, EGT HARNESS & VIB PROBE', isComputer: false, zones: ['410', '420'], panels: ['Eng 1/2 Turbine Frame'] },
    ],
  },
  {
    ata: '78',
    subAtas: ['78-31', '78-32', '78-36'],
    finPrefixes: [
      { prefix: 'EG', namePrefix: 'THRUST REVERSER HCU, TERTIARY LOCK & PROX', isComputer: false, zones: ['412', '422'], panels: ['Eng 1/2 Fan Cowl'] },
    ],
  },
  {
    ata: '79',
    subAtas: ['79-21', '79-31', '79-32', '79-33', '79-34'],
    finPrefixes: [
      { prefix: 'EN', namePrefix: 'OIL QTY / TEMP / PRESS & CHIP DETECTOR', isComputer: false, zones: ['410', '420'], panels: ['Eng 1/2 AGB Gearbox'] },
    ],
  },
  {
    ata: '80',
    subAtas: ['80-11', '80-12'],
    finPrefixes: [
      { prefix: 'KA', namePrefix: 'STARTER AIR VALVE (SAV) & MAGNETIC SWITCH', isComputer: false, zones: ['410', '420'], panels: ['Eng 1/2 Starter Pad'] },
    ],
  },
];

/**
 * Generates a complete, deterministic 2,099-node & 55,573-link A320F (FSN 321) full ATA dataset
 * covering all 28 Airbus A320F ATA chapters (ATA 21 through ATA 80) + user's rich VJC ATA 31 metadata.
 */
export function generateFullFsn321Dataset(): AvionicsDataset {
  const TARGET_NODES = 2099;
  const TARGET_LINKS = 55573;

  // Start with built-in core computers, enrich with user's VJC ATA 31 nodes & additional ATA chapters
  const nodeMap = new Map<string, AvionicsNode>();

  for (const n of BUILT_IN_A320_DATASET.nodes) {
    // Re-tag 4000KS1/2, 1KS1/2, 1EV, 8KS1 from generic '73-80' to their exact specific ATA chapters (73, 76, 77)
    // Note: matchesAtaChapter('73', '73-80') will still match them under '73-80' as well as under '73'!
    let exactAta = n.ata;
    if (n.sub_ata.startsWith('73-')) exactAta = '73';
    else if (n.sub_ata.startsWith('76-')) exactAta = '76';
    else if (n.sub_ata.startsWith('77-')) exactAta = '77';

    nodeMap.set(n.id, { ...n, ata: exactAta });
  }

  // Enrich existing ATA 31 nodes with user's detailed power, emerConfig, description from VJC JSON
  const vjcMetadataByFin: Record<string, Partial<AvionicsNode>> = {
    '1WV1': {
      zone: '127',
      panel: 'Panel 85VU • Zone 127 (Avionics Bay)',
      power: '115VAC ESS (401XP - CB 3WV) + 26VAC Ref Sync (431XP-A, 131XP-A, 231XP-A)',
      emerConfig: 'HOẠT ĐỘNG trong Emergency Elec Config (cấp từ AC ESS BUS 401XP).',
      description: 'Thu thập tín hiệu Analog & Discrete từ các hệ thống tàu bay (ECS, Elec, Hyd, Bleed, APU, Doors...), số hóa và xuất bus ARINC 429 HS tới FWC 1/2, DMC 1/2/3 và FDIMU.',
    },
    '1WV2': {
      zone: '128',
      panel: 'Panel 86VU • Zone 128 (Avionics Bay)',
      power: '115VAC BUS 2 (204XP - CB 2WV) + 26VAC Ref Sync',
      emerConfig: 'MẤT NGUỒN trong Emergency Elec Config (SDAC 1 đảm nhiệm toàn bộ).',
      description: 'Hoạt động song song và dự phòng nóng với SDAC 1. Nếu 1 SDAC hỏng, toàn bộ Amber Caution và trang hệ thống ECAM vẫn hoạt động bình thường (Level 1 Alert: ONE SDAC FAULT).',
    },
    '1WW1': {
      zone: '127',
      panel: 'Panel 85VU • Zone 127 (Avionics Bay)',
      power: '115VAC ESS (401XP - CB 3WW)',
      emerConfig: 'HOẠT ĐỘNG trong Emergency Elec Config (cấp từ AC ESS BUS 401XP).',
      description: 'Tính toán pha bay (10 Flight Phases), phát hiện Red Warning & Amber Caution, xuất text cảnh báo qua RS-422 tới DMC, điều khiển đèn MASTER WARN/CAUT, AUTOLAND và phát âm thanh/giọng nói tổng hợp.',
    },
    '1WW2': {
      zone: '128',
      panel: 'Panel 86VU • Zone 128 (Avionics Bay)',
      power: '115VAC BUS 2 (204XP - CB 2WW)',
      emerConfig: 'MẤT NGUỒN trong Emergency Elec Config (mất CAT 3 Dual, còn CAT 3 Single).',
      description: 'Đồng bộ âm thanh và dữ liệu với FWC 1. Thực hiện so sánh chéo góc Pitch/Roll giữa PFD F/O và IRS 1. Lưu trữ OEB Database (có thể crossload với FWC 1 qua MCDU).',
    },
    '1TU': {
      zone: '128',
      panel: 'Avionics Compartment (800VU)',
      power: '115VAC BUS 1 / BUS 2 + 28VDC',
      emerConfig: 'Mất nguồn khi mất AC BUS chính (trừ khi có nguồn dự phòng DFDR).',
      description: '• FDIU-part: Thu thập tham số bay bắt buộc từ ARINC 429 & SDAC, đóng khung dữ liệu gửi xuống DFDR và QAR.\n• DMU-part (AIDS): Thu thập tham số giám sát động cơ/hệ thống, xuất báo cáo qua MCDU, Printer, ACARS và DAR.',
    },
    '1TW': {
      zone: '127',
      panel: 'Avionics Compartment (800VU)',
      power: '28VDC ESS BUS / DC BUS 1',
      emerConfig: 'Duy trì trên DC ESS BUS.',
      description: 'Trung tâm bảo dưỡng tập trung: kết nối BITE của toàn bộ máy tính trên tàu, lưu trữ Last Leg Report & Previous Legs Report (63 chuyến), giao tiếp 2 chiều với MCDU 1/2, ACARS và cấp UTC dự phòng.',
    },
    '1WT1': {
      zone: '127',
      panel: 'Avionics Compartment (800VU)',
      power: '115VAC ESS (401XP - CB 10WT1) + 28VDC ESS (401PP - CB 21WT1)',
      emerConfig: 'HOẠT ĐỘNG trong Emergency Elec Config — cấp hình ảnh cho CAPT PFD, CAPT ND và Upper ECAM DU.',
      description: 'Xử lý đồ họa và điều khiển mặc định cho CAPT PFD, CAPT ND, Upper ECAM DU (E/WD) và Lower ECAM DU (SD) qua chuẩn ARINC 629 tốc độ rất cao.',
    },
    '1WT3': {
      zone: '127',
      panel: 'Avionics Compartment (800VU)',
      power: '115VAC BUS 1 (101XP-C - CB 10WT3) -> Tự chuyển sang 401XP (AC ESS) khi chọn CAPT 3',
      emerConfig: 'Được cấp nguồn từ AC ESS nếu cơ trưởng gạt công tắc EIS DMC sang CAPT 3.',
      description: 'Luôn chạy dự phòng nóng (Hot Spare), tính toán sẵn dữ liệu cho bên CAPT. Khi gạt công tắc EIS DMC trên 8VU sang CAPT 3 hoặc F/O 3, DMC 3 thay thế hoàn toàn DMC 1 hoặc DMC 2.',
    },
    '1WT2': {
      zone: '128',
      panel: 'Avionics Compartment (800VU)',
      power: '115VAC BUS 2 (204XP - CB 10WT2) + 28VDC BUS 2 (202PP - CB 21WT2)',
      emerConfig: 'MẤT NGUỒN trong Emergency Elec Config (màn hình bên F/O tắt).',
      description: 'Xử lý đồ họa và điều khiển mặc định cho F/O PFD và F/O ND qua bus ARINC 629. Đồng thời cung cấp kênh dự phòng cho Lower/Upper ECAM DU.',
    },
    '2WT1': {
      power: 'PFD1: 401XP (AC ESS)',
      emerConfig: 'CAPT PFD duy trì hoạt động trong Emergency Elec Config.',
      description: 'Màn hình LCD 6.25" x 6.25" có Symbol Generator tích hợp. Nhận dữ liệu từ DMC 1 (hoặc DMC 3) qua ARINC 629.',
    },
    '3WT1': {
      power: 'ND1: 801XP-B (AC ESS SHED)',
      emerConfig: 'CAPT ND1 duy trì hoạt động (cấp từ AC ESS SHED).',
      description: 'Màn hình Navigation Display CAPT nhận dữ liệu từ DMC 1/3 qua ARINC 629 và ảnh WXR/Terrain qua ARINC 453.',
    },
    '4WT1': {
      power: '115VAC ESS (401XP - CB 13WT1) + 28VDC ESS (401PP - CB 24WT1)',
      emerConfig: 'HOẠT ĐỘNG trong Emergency Elec Config.',
      description: '2/3 trên hiển thị thông số động cơ chính (N1, EGT, N2, FF), lượng nhiên liệu (FOB) và vị trí Slat/Flap. 1/3 dưới hiển thị MEMO và thông báo Warning/Caution từ FWC.',
    },
    '4WT2': {
      power: '115VAC BUS 2 (204XP - CB 13WT2) + 28VDC BUS 2 (202PP - CB 24WT2)',
      emerConfig: 'MẤT NGUỒN trong Emergency Elec Config (có thể chuyển trang SD sang ND1 bằng công tắc ECAM/ND XFR).',
      description: 'Hiển thị 12 trang sơ đồ hệ thống (Synoptic pages), trang STATUS và dải thông số cố định dưới cùng (TAT, SAT, UTC, GW, CG). Tự động nhận hình ảnh E/WD (MONO mode) nếu Upper ECAM DU hỏng.',
    },
    '18WT': {
      power: '28VDC ESS BUS (401PP) & DC BUS 2',
      emerConfig: 'Hoạt động trực tiếp bằng tiếp điểm chuyển mạch cơ khí & rơ-le.',
      description: 'Switching Panel (8VU): Chuyển nguồn dự phòng cho ATT HDG (ADIRU 3), AIR DATA (ADIRU 3), EIS DMC (DMC 3) và ECAM/ND XFR.',
    },
  };

  for (const [finKey, extra] of Object.entries(vjcMetadataByFin)) {
    const existing = nodeMap.get(finKey);
    if (existing) {
      nodeMap.set(finKey, { ...existing, ...extra });
    }
  }

  for (const vjcNode of USER_VJC_ATA31_NODES) {
    if (!nodeMap.has(vjcNode.id)) {
      nodeMap.set(vjcNode.id, vjcNode);
    }
  }

  for (const addNode of ADDITIONAL_CORE_NODES) {
    if (!nodeMap.has(addNode.id)) {
      nodeMap.set(addNode.id, addNode);
    }
  }

  const nodes: AvionicsNode[] = Array.from(nodeMap.values());
  const existingNodeIds = new Set<string>(nodes.map((n) => n.id));

  // Group hub computers by ATA chapter
  const hubsByAta = new Map<string, string[]>();
  for (const n of nodes) {
    if (n.type === 'COMPUTER') {
      const list = hubsByAta.get(n.ata) || [];
      list.push(n.id);
      hubsByAta.set(n.ata, list);
    }
  }

  // Deterministically generate remaining nodes up to 2,099 across all 27 chapter templates
  let seq = 10;
  while (nodes.length < TARGET_NODES) {
    for (const tpl of CHAPTER_TEMPLATES) {
      if (nodes.length >= TARGET_NODES) break;
      const prefixGroup = tpl.finPrefixes[seq % tpl.finPrefixes.length];
      const subAta = tpl.subAtas[seq % tpl.subAtas.length];
      const fin = `${seq}${prefixGroup.prefix}${(seq % 2) + 1}`;

      if (!existingNodeIds.has(fin)) {
        existingNodeIds.add(fin);
        const isComp = prefixGroup.isComputer && seq % 15 === 0;
        const node: AvionicsNode = {
          id: fin,
          fin,
          name: `${prefixGroup.namePrefix} #${seq}`,
          ata: tpl.ata,
          sub_ata: subAta,
          zone: prefixGroup.zones[seq % prefixGroup.zones.length],
          panel: prefixGroup.panels[seq % prefixGroup.panels.length],
          type: isComp ? 'COMPUTER' : 'LRU',
          power: seq % 2 === 0 ? '28VDC ESS / BUS 1' : '115VAC BUS 1 / BUS 2',
        };
        nodes.push(node);
        if (isComp) {
          const list = hubsByAta.get(tpl.ata) || [];
          list.push(fin);
          hubsByAta.set(tpl.ata, list);
        }
      }
      seq++;
    }
  }

  // Build 55,573 links starting with core links + VJC links + additional ATA links
  const links: AvionicsLink[] = [
    ...BUILT_IN_A320_DATASET.links,
    ...ADDITIONAL_CORE_LINKS,
  ];

  const globalConcentrators = [
    '1WV1', '1WV2', '1WW1', '1WW2', '1TW', '1TU', '1WT1', '1WT2', '1WT3',
    '1FP1', '1FP2', '1FP3', '1CA1', '1CA2', '2CE1', '2CE2', '3CE1', '3CE2',
    '21XU1', '21XU2', '5GA1', '5GA2', '4000KS1', '4000KS2', '101RH', '102RH',
    '1TX1', '59KD', '1MJ1', '1WQ', '2WD1', '2WD2',
  ];

  const signalTypes: SignalType[] = [
    'ARINC_429_BUS',
    'DISCRETE_ANALOG_PWR',
    'DISCRETE_ANALOG_PWR',
    'ARINC_429_BUS',
    'COAX_RF_453',
  ];

  let linkIdx = links.length + 1;
  const nLen = nodes.length;

  let pass = 0;
  while (links.length < TARGET_LINKS) {
    const i = (linkIdx + pass * 13) % nLen;
    const srcNode = nodes[i];
    const chapterHubs = hubsByAta.get(srcNode.ata) || globalConcentrators;

    let tgtId: string;
    if (pass % 3 === 0 && chapterHubs.length > 0) {
      tgtId = chapterHubs[(linkIdx + pass) % chapterHubs.length];
    } else if (pass % 3 === 1) {
      tgtId = globalConcentrators[(linkIdx + pass) % globalConcentrators.length];
    } else {
      tgtId = nodes[(i + 7 + (pass % 97)) % nLen].id;
    }

    if (tgtId === srcNode.id) {
      tgtId = nodes[(i + 1) % nLen].id;
    }

    const sigType = signalTypes[(linkIdx + pass) % signalTypes.length];
    const wireTypes =
      sigType === 'COAX_RF_453'
        ? ['CX']
        : sigType === 'ARINC_429_BUS'
        ? ['TK', 'CF']
        : ['CF', 'CA'];

    const wireNumBase = `${srcNode.sub_ata.replace(/[^0-9]/g, '').slice(0, 4) || '3100'}-${
      1000 + (linkIdx % 8999)
    }`;
    const vcNum = `${101 + (linkIdx % 95)}VC`;
    const pinA = `A/${10 + (linkIdx % 48)}C`;
    const pinB = `B/${10 + ((linkIdx * 3) % 48)}`;

    links.push({
      id: `LNK_${String(linkIdx).padStart(5, '0')}`,
      source: srcNode.id,
      target: tgtId,
      direction: linkIdx % 4 === 0 ? 'BI' : 'UNI',
      signal_type: sigType,
      wire_types: wireTypes,
      wire_count: (linkIdx % 6) + 2,
      ata_chapters: [srcNode.ata],
      sample_connections: [
        `${wireNumBase} (${wireTypes[0]}): ${srcNode.fin}-${pinA} [via ${vcNum}] -> ${tgtId}-${pinB}`,
      ],
    });

    linkIdx++;
    if (linkIdx % nLen === 0) pass++;
  }

  return {
    aircraft_fsn: 321,
    total_nodes: nodes.length,
    total_links: links.length,
    nodes,
    links,
  };
}
