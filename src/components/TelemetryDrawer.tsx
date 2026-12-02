import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Image as ImageIcon,
  Info,
  RotateCcw,
  Thermometer,
  VolumeX,
  ZapOff,
} from 'lucide-react';
import { ActionLogEntry, FaultState, TelemetryData } from '../types/simulation';

interface TelemetryDrawerProps {
  open: boolean;
  telemetry: TelemetryData;
  faults: FaultState;
  evaluationActive: boolean;
  actionLog: ActionLogEntry[];
  onClose: () => void;
  onTriggerPhaseLoss: () => void;
  onTriggerShortCircuit: () => void;
  onResetNormal: () => void;
  onOpenVisualModal: (tab: 'exterior' | 'node' | 'interior') => void;
}

export function TelemetryDrawer({
  open,
  telemetry,
  faults,
  evaluationActive,
  actionLog,
  onClose,
  onTriggerPhaseLoss,
  onTriggerShortCircuit,
  onResetNormal,
  onOpenVisualModal,
}: TelemetryDrawerProps) {
  const hasAnyFault = faults.phaseLossR || faults.shortCircuitAmpIndex !== null;

  return (
    <aside
      aria-label="Panel Telemetri dan Troubleshooting"
      className="fixed top-16 right-4 bottom-24 z-20 w-80 bg-[#0F172A]/95 border border-slate-700/70 rounded-xl shadow-2xl flex flex-col overflow-hidden transition-transform duration-300 ease-out"
      style={{
        transform: open ? 'translateX(0)' : 'translateX(calc(100% + 24px))',
      }}
    >
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <h2 className="font-display font-semibold text-sm text-slate-100">
            Telemetri &amp; Troubleshooting
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          title="Lipat Drawer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto slim-scroll p-4 space-y-5">
        {/* Section 1: Real-time Telemetry */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-300">Monitoring Real-Time</h3>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold ${
                hasAnyFault ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {hasAnyFault ? (
                <>
                  <AlertTriangle className="w-3 h-3" />
                  <span>GANGGUAN</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  <span>NORMAL</span>
                </>
              )}
            </span>
          </div>

          {/* 3-Phase Voltage Grid */}
          <div className="grid grid-cols-3 gap-2">
            {[
              {
                phase: 'Fasa R',
                val: telemetry.voltageR,
                fault: faults.phaseLossR,
                normalCard: 'bg-rose-950/25 border-rose-500/35',
                labelColor: 'text-rose-300',
                valColor: 'text-rose-100',
              },
              {
                phase: 'Fasa S',
                val: telemetry.voltageS,
                fault: false,
                normalCard: 'bg-amber-950/25 border-amber-500/35',
                labelColor: 'text-amber-300',
                valColor: 'text-amber-100',
              },
              {
                phase: 'Fasa T',
                val: telemetry.voltageT,
                fault: false,
                normalCard: 'bg-emerald-950/25 border-emerald-500/35',
                labelColor: 'text-emerald-300',
                valColor: 'text-emerald-100',
              },
            ].map((item) => (
              <div
                key={item.phase}
                className={`p-2.5 rounded-lg border ${
                  item.fault ? 'bg-red-950/65 border-red-500/75' : item.normalCard
                }`}
              >
                <div className={`text-[11px] font-medium ${item.fault ? 'text-red-300' : item.labelColor}`}>
                  {item.phase}
                </div>
                <div
                  className={`mt-0.5 font-mono font-semibold text-sm tabular-nums ${
                    item.fault ? 'text-red-300' : item.valColor
                  }`}
                >
                  {item.val.toFixed(0)}V
                </div>
              </div>
            ))}
          </div>

          {/* Amplifier Load & Room Temp */}
          <div className="grid grid-cols-2 gap-2">
            <div
              className={`p-2.5 rounded-lg border ${
                faults.shortCircuitAmpIndex !== null
                  ? 'bg-red-950/55 border-red-500/65'
                  : 'bg-cyan-950/25 border-cyan-500/30'
              }`}
            >
              <div className="text-[11px] text-cyan-300">Beban Amplifier</div>
              <div
                className={`mt-0.5 font-mono font-semibold text-sm tabular-nums ${
                  faults.shortCircuitAmpIndex !== null ? 'text-red-300' : 'text-cyan-200'
                }`}
              >
                {telemetry.ampLoadWatt} W
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-500/30">
              <div className="flex items-center gap-1 text-[11px] text-amber-300">
                <Thermometer className="w-3 h-3 text-amber-400" />
                <span>Suhu Ruangan</span>
              </div>
              <div className="mt-0.5 font-mono font-semibold text-sm text-amber-100 tabular-nums">
                {telemetry.roomTempC.toFixed(1)} °C
              </div>
            </div>
          </div>
        </section>

        <div className="border-t border-slate-800/80" />

        {/* Section 2: Free Mode Troubleshooting */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-300">Skenario Gangguan (Mode Bebas)</h3>
          </div>

          {evaluationActive && (
            <p className="text-[11px] text-amber-300/90 bg-amber-950/40 border border-amber-500/30 rounded-lg px-2.5 py-2">
              Mode Evaluasi sedang berlangsung. Gangguan dikendalikan otomatis oleh sistem misi SOP.
            </p>
          )}

          <div className="space-y-2">
            <button
              type="button"
              disabled={evaluationActive}
              onClick={onTriggerPhaseLoss}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                faults.phaseLossR
                  ? 'bg-red-950/70 border-red-500/70 text-red-200'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/70 text-slate-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <ZapOff className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span>Simulasi Phase Loss (Fasa R)</span>
              </span>
              {faults.phaseLossR && <span className="font-mono text-[10px] text-red-300">AKTIF</span>}
            </button>

            <button
              type="button"
              disabled={evaluationActive}
              onClick={onTriggerShortCircuit}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                faults.shortCircuitAmpIndex !== null
                  ? 'bg-red-950/70 border-red-500/70 text-red-200'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/70 text-slate-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <VolumeX className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Simulasi Short Circuit Speaker</span>
              </span>
              {faults.shortCircuitAmpIndex !== null && (
                <span className="font-mono text-[10px] text-red-300">AKTIF</span>
              )}
            </button>

            <button
              type="button"
              disabled={evaluationActive}
              onClick={onResetNormal}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Normal</span>
            </button>
          </div>
        </section>

        <div className="border-t border-slate-800/80" />

        {/* Section 3: Action Log */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-300">Riwayat Tindakan (Action Log)</h3>
          <div className="space-y-1.5 max-h-48 overflow-y-auto slim-scroll pr-1">
            {actionLog.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada aktivitas tercatat.</p>
            ) : (
              actionLog.map((entry) => (
                <div
                  key={entry.id}
                  className="p-2 rounded-lg bg-slate-900/75 border border-slate-800/90 flex items-start gap-2 text-xs"
                >
                  {entry.type === 'success' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  {entry.type === 'error' && (
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                  )}
                  {entry.type === 'warning' && (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  {entry.type === 'info' && (
                    <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-slate-200 leading-snug">{entry.message}</div>
                    <div className="text-[10px] font-mono text-slate-500 mt-0.5 tabular-nums">
                      {entry.timestamp}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <div className="border-t border-slate-800/80" />

        {/* Section 4: Visual Documentation & Hardware Reference */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-300">Dokumentasi Visual &amp; Perangkat</h3>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => onOpenVisualModal('node')}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900/90 hover:bg-slate-800 border border-slate-700/70 text-emerald-300 transition-colors cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="whitespace-nowrap">Foto Alat Node Keamanan</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenVisualModal('exterior')}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-slate-900/90 hover:bg-slate-800 border border-slate-700/70 text-cyan-200 transition-colors cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="whitespace-nowrap">Lihat Gambar Tampilan Luar</span>
            </button>
          </div>
        </section>
      </div>
    </aside>
  );
}
