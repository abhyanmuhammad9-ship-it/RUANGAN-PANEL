import { ClipboardCheck, Download, PanelRightClose, PanelRightOpen, PlayCircle, Square } from 'lucide-react';

interface HeaderBarProps {
  evaluationActive: boolean;
  drawerOpen: boolean;
  onToggleEvaluation: () => void;
  onToggleDrawer: () => void;
  onDownloadSingleHtml: () => void;
}

export function HeaderBar({
  evaluationActive,
  drawerOpen,
  onToggleEvaluation,
  onToggleDrawer,
  onDownloadSingleHtml,
}: HeaderBarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-20 h-14 px-4 md:px-6 flex items-center justify-between gap-4 bg-[#0B0F17]/95 border-b border-slate-800/80">
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-display font-semibold text-sm md:text-base tracking-tight text-slate-100 truncate">
          Ruang Panel Listrik &amp; PAS Bandar Udara
        </span>
        <span className="hidden sm:inline text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="hidden sm:inline text-xs font-mono text-amber-400/90 whitespace-nowrap shrink-0">
          Dev: MUH.ABHYAN PRASETYA
        </span>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onDownloadSingleHtml}
          className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-200 bg-slate-800/90 hover:bg-slate-700 border border-slate-700/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Unduh simulasi sebagai satu file HTML mandiri"
        >
          <Download className="w-3.5 h-3.5 text-cyan-400" />
          <span>Unduh HTML Tunggal</span>
        </button>

        <button
          type="button"
          onClick={onToggleEvaluation}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            evaluationActive
              ? 'bg-red-600/90 hover:bg-red-500 text-white border border-red-400/40'
              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-300/40'
          }`}
        >
          {evaluationActive ? (
            <>
              <Square className="w-3.5 h-3.5" />
              <span>Hentikan Evaluasi</span>
            </>
          ) : (
            <>
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Mulai Mode Evaluasi</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleDrawer}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 bg-slate-800/90 hover:bg-slate-700 border border-slate-700/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title={drawerOpen ? 'Tutup Panel Telemetri' : 'Buka Panel Telemetri'}
        >
          {drawerOpen ? (
            <PanelRightClose className="w-4 h-4 text-slate-300" />
          ) : (
            <PanelRightOpen className="w-4 h-4 text-cyan-400" />
          )}
          <span className="hidden lg:inline">Telemetri</span>
        </button>
      </div>
    </header>
  );
}
