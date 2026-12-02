import { Award, CheckCircle2, Clock, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { EvaluationState } from '../types/simulation';

interface EvaluationReportModalProps {
  evaluation: EvaluationState;
  onRestart: () => void;
  onClose: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m} menit ${s} detik`;
}

export function EvaluationReportModal({
  evaluation,
  onRestart,
  onClose,
}: EvaluationReportModalProps) {
  if (!evaluation.showReportModal) return null;

  const finalScore = Math.min(100 + evaluation.speedBonus, evaluation.score + evaluation.speedBonus);
  const totalAttempts = evaluation.correctActions + evaluation.wrongActions;
  const accuracy =
    totalAttempts > 0 ? Math.round((evaluation.correctActions / totalAttempts) * 100) : 100;

  let predicate = 'Perlu Mengulang';
  let predicateColor = 'text-red-400 border-red-500/40 bg-red-950/40';
  if (finalScore >= 90) {
    predicate = 'Sangat Kompeten';
    predicateColor = 'text-emerald-300 border-emerald-500/45 bg-emerald-950/45';
  } else if (finalScore >= 70) {
    predicate = 'Kompeten';
    predicateColor = 'text-amber-300 border-amber-500/45 bg-amber-950/45';
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75"
    >
      <div className="w-full max-w-lg bg-[#0F172A] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-cyan-400" />
            <h2 id="report-modal-title" className="font-display font-semibold text-base text-white">
              Laporan Hasil Praktikum
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Developer & Competency Badge */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-400">Pengembang Simulasi</div>
              <div className="font-display font-semibold text-sm text-amber-400">
                MUH.ABHYAN PRASETYA
              </div>
            </div>
            <div className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold ${predicateColor}`}>
              Predikat: {predicate}
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>Skor Akhir</span>
              </div>
              <div className="mt-1 font-mono font-bold text-xl text-white tabular-nums">
                {finalScore}
              </div>
              {evaluation.speedBonus > 0 && (
                <div className="text-[11px] font-mono text-emerald-400 mt-0.5">
                  +{evaluation.speedBonus} Bonus Kecepatan
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Total Waktu</span>
              </div>
              <div className="mt-1 font-mono font-semibold text-sm text-slate-100 tabular-nums">
                {formatDuration(evaluation.elapsedSeconds)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Target &lt; 90 detik</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 col-span-2 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Akurasi Tindakan</span>
              </div>
              <div className="mt-1 font-mono font-bold text-xl text-emerald-300 tabular-nums">
                {accuracy}%
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                {evaluation.wrongActions} kesalahan (-{evaluation.wrongActions * 10} poin)
              </div>
            </div>
          </div>

          {/* Summary Note */}
          <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-300 leading-relaxed">
            Seluruh 3 misi praktikum (Inspeksi &amp; Uji Siar PAS, Penanganan Phase Loss Fasa R pada
            Panel SDP-1.Z.1, serta Isolasi Short Circuit Speaker pada Rack PAS &amp; Junction Box)
            telah diselesaikan.
          </div>

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer"
            >
              Tutup Laporan
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ulangi Evaluasi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
