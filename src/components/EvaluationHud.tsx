import { Award, CheckCircle2, CircleDot, Clock, ListChecks } from 'lucide-react';
import { EVALUATION_MISSIONS, EvaluationState } from '../types/simulation';

interface EvaluationHudProps {
  evaluation: EvaluationState;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function EvaluationHud({ evaluation }: EvaluationHudProps) {
  if (!evaluation.active || evaluation.currentMission === 'completed') return null;

  const mission = EVALUATION_MISSIONS.find((m) => m.id === evaluation.currentMission);
  if (!mission) return null;

  return (
    <div className="fixed top-16 left-4 z-20 w-80 max-w-[calc(100vw-2rem)] bg-[#0F172A]/95 border border-slate-700/75 rounded-xl p-4 shadow-2xl space-y-3.5">
      {/* Top Score & Timer Strip */}
      <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-400" />
          <span className="font-mono font-semibold text-sm text-slate-100 tabular-nums">
            {formatTimer(evaluation.elapsedSeconds)}
          </span>
          {evaluation.elapsedSeconds < 90 && (
            <span className="text-[11px] font-mono text-emerald-400">(&lt;90d Bonus)</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <Award className="w-4 h-4 text-amber-400" />
          <span className="font-mono font-bold text-sm text-amber-300 tabular-nums">
            {evaluation.score} Poin
          </span>
        </div>
      </div>

      {/* Mission Header */}
      <div>
        <div className="flex items-center justify-between text-[11px] font-mono text-cyan-400 mb-1">
          <span>PRAKTIKUM SOP</span>
          <span>Misi {mission.id} / 3</span>
        </div>
        <h3 className="font-display font-semibold text-sm text-white">{mission.title}</h3>
        <p className="mt-1 text-xs text-slate-300 leading-relaxed">{mission.objective}</p>
      </div>

      {/* Active Step-by-step SOP Guidance */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
          <ListChecks className="w-3.5 h-3.5 text-amber-400" />
          <span>Panduan Langkah SOP Aktif</span>
        </div>

        <div className="space-y-1.5">
          {mission.steps.map((step, idx) => {
            const isDone = idx < evaluation.missionStepIndex;
            const isCurrent = idx === evaluation.missionStepIndex;
            return (
              <div
                key={step.id}
                className={`p-2 rounded-lg border text-xs flex items-start gap-2 transition-colors ${
                  isDone
                    ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200'
                    : isCurrent
                      ? 'bg-amber-950/40 border-amber-500/50 text-amber-100'
                      : 'bg-slate-900/70 border-slate-800 text-slate-400'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <CircleDot
                    className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                      isCurrent ? 'text-amber-400' : 'text-slate-600'
                    }`}
                  />
                )}
                <span className="leading-snug">{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
