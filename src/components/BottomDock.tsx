import { Camera, ChevronDown, ChevronUp, Volume2 } from 'lucide-react';
import { CameraPreset, PAGING_ZONES } from '../types/simulation';

interface BottomDockProps {
  activePreset: CameraPreset;
  selectedZoneId: string;
  isBroadcasting: boolean;
  collapsed: boolean;
  onSelectPreset: (preset: CameraPreset) => void;
  onSelectZone: (zoneId: string) => void;
  onTriggerPaging: () => void;
  onToggleCollapsed: () => void;
}

const PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'rack_pas', label: 'Rack PAS' },
  { id: 'junction_box', label: 'Junction Box' },
  { id: 'panel_sdp', label: 'Panel SDP' },
  { id: 'exterior', label: 'Tampilan Luar' },
];

export function BottomDock({
  activePreset,
  selectedZoneId,
  isBroadcasting,
  collapsed,
  onSelectPreset,
  onSelectZone,
  onTriggerPaging,
  onToggleCollapsed,
}: BottomDockProps) {
  return (
    <div
      className="fixed bottom-4 left-1/2 z-20 transition-transform duration-300 ease-out"
      style={{
        transform: collapsed
          ? 'translate(-50%, calc(100% - 28px))'
          : 'translate(-50%, 0)',
        maxWidth: 'min(960px, 95vw)',
      }}
    >
      {/* Collapse Handle */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-[11px] font-medium text-slate-300 bg-[#0F172A]/95 hover:bg-slate-800 border border-b-0 border-slate-700/70 transition-colors cursor-pointer"
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
              <span>Tampilkan Kontrol</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              <span>Sembunyikan Kontrol</span>
            </>
          )}
        </button>
      </div>

      {/* Main Dock Surface (No backdrop-blur over WebGL) */}
      <div className="bg-[#0F172A]/95 border border-slate-700/70 rounded-xl px-3.5 py-2.5 shadow-2xl flex flex-wrap lg:flex-nowrap items-center justify-center gap-3">
        {/* Camera Presets */}
        <div className="flex items-center gap-1.5">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 mr-1 whitespace-nowrap">
            <Camera className="w-3.5 h-3.5 text-amber-400" />
            <span>Kamera</span>
          </span>
          <div className="flex items-center gap-1 p-1 bg-slate-900/90 rounded-lg border border-slate-800">
            {PRESETS.map((p) => {
              const isActive = activePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPreset(p.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden lg:block w-px h-7 bg-slate-800 shrink-0" />

        {/* Uji Paging PAS Controls */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-center">
          <label htmlFor="pas-zone-select" className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
            Uji Paging PAS
          </label>
          <select
            id="pas-zone-select"
            value={selectedZoneId}
            onChange={(e) => onSelectZone(e.target.value)}
            className="bg-slate-900 text-slate-100 text-xs px-2.5 py-2 rounded-lg border border-slate-700/80 focus:outline-none focus:border-cyan-500 max-w-[210px] truncate"
          >
            {PAGING_ZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onTriggerPaging}
            disabled={isBroadcasting}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isBroadcasting
                ? 'bg-cyan-600/40 text-cyan-200 border border-cyan-500/40 cursor-wait'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 border border-cyan-300/40'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{isBroadcasting ? 'Menyiarkan Zona...' : 'Chime & Pengumuman'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
