import React from 'react';
import { RotateCcw, Sliders, ShieldAlert, ArrowRightLeft } from 'lucide-react';
import { SwitchingPanel8VUState, SwitchingPosition } from '../types/avionics';

interface SwitchingPanel8VUProps {
  state: SwitchingPanel8VUState;
  onChange: (next: SwitchingPanel8VUState) => void;
  onReset: () => void;
  onFocusPanel18WT: () => void;
}

const POSITIONS: { value: SwitchingPosition; label: string }[] = [
  { value: 'CAPT_3', label: 'CAPT 3' },
  { value: 'NORM', label: 'NORM' },
  { value: 'FO_3', label: 'F/O 3' },
];

export const SwitchingPanel8VU: React.FC<SwitchingPanel8VUProps> = ({
  state,
  onChange,
  onReset,
  onFocusPanel18WT,
}) => {
  const isNonNormal =
    state.eisDmc !== 'NORM' ||
    state.attHdg !== 'NORM' ||
    state.airData !== 'NORM' ||
    state.ecamNdXfr !== 'NORM';

  const setKnob = (key: keyof SwitchingPanel8VUState, val: SwitchingPosition) => {
    onChange({
      ...state,
      [key]: val,
    });
  };

  const renderRotarySelector = (
    title: string,
    finCode: string,
    key: keyof SwitchingPanel8VUState,
    currentValue: SwitchingPosition
  ) => {
    const abnormal = currentValue !== 'NORM';
    return (
      <div
        key={key}
        className={`p-2.5 rounded border transition-colors ${
          abnormal
            ? 'bg-amber-950/20 border-amber-500/40'
            : 'bg-[#0c1220] border-[#1e293b]'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold tracking-wide text-slate-200">
            {title}
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            {finCode} · { abnormal ? 'ALN / XFR' : 'NOMINAL' }
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 bg-[#070a12] p-1 rounded border border-[#1e293b]">
          {POSITIONS.map((pos) => {
            const active = currentValue === pos.value;
            const isAltActive = active && pos.value !== 'NORM';
            return (
              <button
                key={pos.value}
                type="button"
                onClick={() => setKnob(key, pos.value)}
                className={`py-1 px-1.5 text-[10px] font-mono font-semibold rounded transition-colors whitespace-nowrap ${
                  isAltActive
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : active
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                {pos.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-[#0d1424] border border-[#1e293b] rounded-md p-3">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <Sliders className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <div>
            <h3 className="text-xs font-semibold text-slate-100">
              8VU Switching Panel Simulator
            </h3>
            <p className="text-[10px] font-mono text-slate-400">
              FIN 18WT · ATA 31-61 RECONFIGURATION
            </p>
          </div>
        </div>
        {isNonNormal && (
          <button
            type="button"
            onClick={onReset}
            title="Reset all 8VU switches to NORM"
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            NORM
          </button>
        )}
      </div>

      <div className="space-y-2">
        {renderRotarySelector('ATT HDG', 'SW1', 'attHdg', state.attHdg)}
        {renderRotarySelector('AIR DATA', 'SW2', 'airData', state.airData)}
        {renderRotarySelector('EIS DMC', 'SW3', 'eisDmc', state.eisDmc)}
        {renderRotarySelector('ECAM / ND XFR', 'SW4', 'ecamNdXfr', state.ecamNdXfr)}
      </div>

      {/* Live Reconfiguration Telemetry Readout */}
      <div className="mt-2.5 pt-2.5 border-t border-[#1e293b] flex items-center justify-between text-[11px]">
        <div className="font-mono text-slate-400">
          {isNonNormal ? (
            <span className="text-amber-400 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              BUS REROUTED ACTIVE
            </span>
          ) : (
            <span className="text-emerald-400">● ALL SWITCHES NORM</span>
          )}
        </div>
        <button
          type="button"
          onClick={onFocusPanel18WT}
          className="text-[10px] font-mono text-sky-400 hover:text-sky-300 flex items-center gap-1 underline-offset-2 hover:underline whitespace-nowrap"
        >
          <ArrowRightLeft className="w-3 h-3" />
          Trace 18WT
        </button>
      </div>
    </div>
  );
};
