import React from 'react';
import { DecodedContactResult } from '../data/espmDatabase';

interface ContactDiagramSvgProps {
  decoded: DecodedContactResult;
}

/**
 * Engineering cross-section schematic of an Airbus EN3155 / MIL-AS39029 crimp contact
 * styled on a crisp light technical manual sheet.
 */
export const ContactDiagramSvg: React.FC<ContactDiagramSvgProps> = ({ decoded }) => {
  const isMale = decoded.gender === 'M';
  const isCoax = decoded.contactSize === '8';
  const barrelHalfH = decoded.isReducedOrEnlargedBarrel ? 12 : 16;
  const bands = decoded.tooling.colorBands;

  return (
    <div className="bg-white border border-slate-200 rounded overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-600">
        <span className="font-semibold text-slate-800">
          CẤU TẠO CONTACT · {decoded.standardPn} ({isMale ? 'PIN' : 'SOCKET'})
        </span>
        <span className="text-slate-600">
          {decoded.family.releaseType.toUpperCase()} · Ø {decoded.tooling.matingDiaMm}
        </span>
      </div>

      <svg
        viewBox="0 0 640 168"
        className="w-full h-auto block bg-white"
        role="img"
        aria-label={`Technical drawing of ${decoded.rawPn} ${isMale ? 'male pin' : 'female socket'} contact`}
      >
        <defs>
          <linearGradient id="goldPlatingLight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="35%" stopColor="#f59e0b" />
            <stop offset="75%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id="steelHoodLight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="copperWireLight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="50%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
        </defs>

        {/* Subtle engineering centerline */}
        <line
          x1="18"
          y1="82"
          x2="622"
          y2="82"
          stroke="#cbd5e1"
          strokeWidth="1"
          strokeDasharray="6 4"
        />

        {/* ==================== 1. MATING END (LEFT) ==================== */}
        {isMale ? (
          <g>
            <path
              d="M 46 72 L 154 72 L 154 92 L 46 92 C 36 92 34 86 34 82 C 34 78 36 72 46 72 Z"
              fill="url(#goldPlatingLight)"
              stroke="#78350f"
              strokeWidth="1"
            />
            {isCoax && (
              <rect
                x="56"
                y="76"
                width="90"
                height="12"
                fill="#ffffff"
                fillOpacity="0.65"
                stroke="#475569"
                strokeWidth="0.8"
                strokeDasharray="3 2"
              />
            )}
          </g>
        ) : (
          <g>
            <rect
              x="40"
              y="66"
              width="114"
              height="32"
              rx="3"
              fill="url(#steelHoodLight)"
              stroke="#475569"
              strokeWidth="1"
            />
            <polygon points="40,66 48,73 48,91 40,98" fill="#475569" />
            <rect
              x="52"
              y="74"
              width="94"
              height="16"
              rx="1.5"
              fill="#f8fafc"
              stroke="#d97706"
              strokeWidth="1.2"
            />
            <line x1="60" y1="82" x2="136" y2="82" stroke="#d97706" strokeWidth="1" />
          </g>
        )}

        {/* ==================== 2. RETENTION SHOULDER & BODY ==================== */}
        <rect
          x="154"
          y="60"
          width="32"
          height="44"
          rx="1.5"
          fill="url(#goldPlatingLight)"
          stroke="#78350f"
          strokeWidth="1"
        />

        {/* Rear-Release Clip Retention Groove */}
        <rect
          x="186"
          y="67"
          width="24"
          height="30"
          fill="#b45309"
          stroke="#78350f"
          strokeWidth="1"
        />
        <polygon points="186,60 194,67 186,67" fill="#0284c7" />
        <polygon points="186,104 194,97 186,97" fill="#0284c7" />

        {/* Main Body with Color Code Bands */}
        <rect
          x="210"
          y="61"
          width="116"
          height="42"
          rx="1.5"
          fill="url(#goldPlatingLight)"
          stroke="#78350f"
          strokeWidth="1"
        />

        {bands.map((band, idx) => {
          const spacing = 24;
          const totalWidth = bands.length * 13 + (bands.length - 1) * (spacing - 13);
          const startX = 210 + (116 - totalWidth) / 2;
          return (
            <rect
              key={`${band.name}-${idx}`}
              x={startX + idx * spacing}
              y="61.5"
              width="13"
              height="41"
              fill={band.hex}
              stroke="#334155"
              strokeWidth="0.6"
            />
          );
        })}

        {/* Transition Taper */}
        <polygon
          points={`326,61 348,${82 - barrelHalfH} 348,${82 + barrelHalfH} 326,103`}
          fill="url(#goldPlatingLight)"
          stroke="#78350f"
          strokeWidth="1"
        />

        {/* ==================== 3. WIRE CRIMP BARREL & INSPECTION HOLE ==================== */}
        <rect
          x="348"
          y={82 - barrelHalfH}
          width="112"
          height={barrelHalfH * 2}
          fill="url(#goldPlatingLight)"
          stroke="#78350f"
          strokeWidth="1"
        />

        {/* Inspection Hole */}
        <circle
          cx="364"
          cy="82"
          r="4.5"
          fill="#ffffff"
          stroke="#0284c7"
          strokeWidth="1.4"
        />
        <circle cx="364" cy="82" r="2.2" fill="#475569" />

        {/* 8-Indent Crimp Zone Markers */}
        <line
          x1="396"
          y1={82 - barrelHalfH}
          x2="396"
          y2={82 + barrelHalfH}
          stroke="#78350f"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
        <line
          x1="428"
          y1={82 - barrelHalfH}
          x2="428"
          y2={82 + barrelHalfH}
          stroke="#78350f"
          strokeWidth="1"
          strokeDasharray="2 2"
        />

        {/* ==================== 4. STRIPPED CONDUCTOR & WIRE INSULATION ==================== */}
        <rect
          x="460"
          y="76"
          width="16"
          height="12"
          fill="url(#copperWireLight)"
          stroke="#475569"
          strokeWidth="0.8"
        />
        <rect
          x="476"
          y="71"
          width="130"
          height="22"
          rx="2"
          fill="#f1f5f9"
          stroke="#64748b"
          strokeWidth="1.1"
        />
        <text
          x="541"
          y="85"
          textAnchor="middle"
          fill="#0f172a"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          {decoded.permittedWireGauge.split('(')[0].trim()}
        </text>

        {/* Rear-Release Extraction Tool Direction Arrow */}
        <path
          d="M 556 54 L 472 54"
          stroke="#0284c7"
          strokeWidth="1.5"
          fill="none"
        />
        <polygon points="472,54 480,50 480,58" fill="#0284c7" />
        <text
          x="514"
          y="46"
          textAnchor="middle"
          fill="#0369a1"
          fontSize="9"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          EXTRACT ({decoded.tooling.insertExtractPlasticPn.split(' ')[0]})
        </text>

        {/* ==================== 5. ENGINEERING DIMENSION CALLOUTS ==================== */}
        <line x1="95" y1="64" x2="95" y2="28" stroke="#64748b" strokeWidth="1" />
        <text
          x="95"
          y="22"
          textAnchor="middle"
          fill="#0f172a"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          {isMale ? `PIN TIP · SZ ${decoded.contactSize}` : `SOCKET · SZ ${decoded.contactSize}`}
        </text>

        <line x1="198" y1="60" x2="198" y2="28" stroke="#0284c7" strokeWidth="1" />
        <text
          x="198"
          y="22"
          textAnchor="middle"
          fill="#0369a1"
          fontSize="9"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          RETENTION CLIP
        </text>

        <line x1="268" y1="60" x2="268" y2="41" stroke="#64748b" strokeWidth="1" />
        <text
          x="296"
          y="36"
          textAnchor="middle"
          fill="#334155"
          fontSize="9"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          {bands.length > 0
            ? `COLOR RINGS (${bands.map((b) => b.name).join(' / ')})`
            : 'NO COLOR RINGS'}
        </text>

        {/* Bottom Callouts */}
        <line x1="364" y1="88" x2="364" y2="140" stroke="#0284c7" strokeWidth="1" />
        <text
          x="320"
          y="153"
          textAnchor="middle"
          fill="#0369a1"
          fontSize="9"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          INSPECTION HOLE
        </text>

        {/* Strip Length Dimension Line */}
        <line x1="358" y1="118" x2="476" y2="118" stroke="#b45309" strokeWidth="1.3" />
        <line x1="358" y1="112" x2="358" y2="124" stroke="#b45309" strokeWidth="1.3" />
        <line x1="476" y1="112" x2="476" y2="124" stroke="#b45309" strokeWidth="1.3" />
        <text
          x="417"
          y="134"
          textAnchor="middle"
          fill="#b45309"
          fontSize="9.5"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          STRIP: {decoded.tooling.stripLengthMm}
        </text>

        {/* Barrel Size Note */}
        <text
          x="541"
          y="114"
          textAnchor="middle"
          fill={decoded.isReducedOrEnlargedBarrel ? '#b45309' : '#475569'}
          fontSize="9"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          {decoded.isReducedOrEnlargedBarrel
            ? `MODIFIED BARREL: SZ ${decoded.wireBarrelSize}`
            : `STD BARREL: SZ ${decoded.wireBarrelSize}`}
        </text>
      </svg>
    </div>
  );
};
