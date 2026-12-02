import { useCallback, useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { BottomDock } from './components/BottomDock';
import { EvaluationHud } from './components/EvaluationHud';
import { EvaluationReportModal } from './components/EvaluationReportModal';
import { HeaderBar } from './components/HeaderBar';
import { TelemetryDrawer } from './components/TelemetryDrawer';
import { mountAirportRoomScene, SceneController } from './scene/buildAirportRoomScene';
import {
  ActionLogEntry,
  CameraPreset,
  DoorState,
  EvaluationState,
  FaultState,
  InteractiveHit,
  PAGING_ZONES,
  TelemetryData,
} from './types/simulation';
import { downloadStandaloneSingleHtml } from './utils/exportSingleHtml';

interface HoverInfo {
  label: string;
  x: number;
  y: number;
}

interface ToastBanner {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

const INITIAL_EVALUATION: EvaluationState = {
  active: false,
  currentMission: 1,
  missionStepIndex: 0,
  score: 100,
  speedBonus: 0,
  elapsedSeconds: 0,
  correctActions: 0,
  wrongActions: 0,
  showReportModal: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneCtrlRef = useRef<SceneController | null>(null);

  const [activePreset, setActivePreset] = useState<CameraPreset>('overview');
  const [selectedZoneId, setSelectedZoneId] = useState<string>(PAGING_ZONES[0].id);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [visualModalTab, setVisualModalTab] = useState<'exterior' | 'node' | 'interior' | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const rfidTimerRef = useRef<number | null>(null);

  const [doors, setDoors] = useState<DoorState>({
    sdpOpen: false,
    junctionOpen: false,
    entranceOpen: false,
  });
  const [faults, setFaults] = useState<FaultState>({
    phaseLossR: false,
    shortCircuitAmpIndex: null,
    faultyTerminalPin: null,
  });
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    voltageR: 220,
    voltageS: 221,
    voltageT: 219,
    ampLoadWatt: 420,
    roomTempC: 22.5,
  });
  const [evaluation, setEvaluation] = useState<EvaluationState>(INITIAL_EVALUATION);
  const [actionLog, setActionLog] = useState<ActionLogEntry[]>([
    {
      id: 'init-1',
      timestamp: new Date().toLocaleTimeString('id-ID', { hour12: false }),
      message: 'Simulasi Ruang Panel & PAS Bandar Udara siap dioperasikan.',
      type: 'info',
    },
  ]);

  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Refs synced with latest state for stable 3D canvas event callbacks
  const doorsRef = useRef(doors);
  doorsRef.current = doors;
  const faultsRef = useRef(faults);
  faultsRef.current = faults;
  const evalRef = useRef(evaluation);
  evalRef.current = evaluation;

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  const appendLog = useCallback(
    (message: string, type: ActionLogEntry['type'] = 'info') => {
      const entry: ActionLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour12: false }),
        message,
        type,
      };
      setActionLog((prev) => [entry, ...prev].slice(0, 40));
    },
    []
  );

  // Sync state changes to Three.js scene controller
  useEffect(() => {
    sceneCtrlRef.current?.setDoorState(doors);
  }, [doors]);

  useEffect(() => {
    sceneCtrlRef.current?.setFaultState(faults);
  }, [faults]);

  useEffect(() => {
    sceneCtrlRef.current?.setBroadcasting(isBroadcasting);
  }, [isBroadcasting]);

  // Real-time Telemetry Fluctuations
  useEffect(() => {
    const id = window.setInterval(() => {
      const f = faultsRef.current;
      const rBase = f.phaseLossR ? 0 : 220 + (Math.random() - 0.5) * 1.2;
      const sBase = 221 + (Math.random() - 0.5) * 1.0;
      const tBase = 219 + (Math.random() - 0.5) * 1.0;
      const wattBase =
        f.shortCircuitAmpIndex !== null
          ? 1280 + Math.round((Math.random() - 0.5) * 35)
          : isBroadcasting
            ? 685 + Math.round((Math.random() - 0.5) * 20)
            : 420 + Math.round((Math.random() - 0.5) * 12);

      setTelemetry({
        voltageR: Math.max(0, Math.round(rBase)),
        voltageS: Math.round(sBase),
        voltageT: Math.round(tBase),
        ampLoadWatt: wattBase,
        roomTempC: 22.5,
      });
    }, 1200);
    return () => window.clearInterval(id);
  }, [isBroadcasting]);

  // Evaluation Timer
  useEffect(() => {
    if (!evaluation.active || evaluation.currentMission === 'completed') return;
    const id = window.setInterval(() => {
      setEvaluation((prev) =>
        prev.active && prev.currentMission !== 'completed'
          ? { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 }
          : prev
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [evaluation.active, evaluation.currentMission]);

  const applyPenalty = useCallback(
    (reason: string) => {
      soundEngine.playFeedback('penalty');
      setEvaluation((prev) => ({
        ...prev,
        score: Math.max(0, prev.score - 10),
        wrongActions: prev.wrongActions + 1,
      }));
      appendLog(`Penalti SOP (-10 poin): ${reason}`, 'error');
      showToast(`Tidak sesuai SOP (-10 poin): ${reason}`, 'error');
    },
    [appendLog, showToast]
  );

  const handleInteract = useCallback(
    (hit: InteractiveHit) => {
      const ev = evalRef.current;
      const curDoors = doorsRef.current;
      const curFaults = faultsRef.current;

      if (hit.type === 'junction_door') {
        const nextOpen = !curDoors.junctionOpen;
        setDoors((prev) => ({ ...prev, junctionOpen: nextOpen }));
        soundEngine.playFeedback('door');
        appendLog(`Pintu Junction Box ${nextOpen ? 'dibuka' : 'ditutup'}.`, 'info');

        if (ev.active) {
          if (ev.currentMission === 1 && ev.missionStepIndex === 0 && nextOpen) {
            setEvaluation((prev) => ({
              ...prev,
              missionStepIndex: 1,
              correctActions: prev.correctActions + 1,
            }));
            showToast('Langkah 1 Misi 1 selesai. Lakukan Uji Paging PAS.', 'success');
          } else if (ev.currentMission === 3 && ev.missionStepIndex === 1 && nextOpen) {
            setEvaluation((prev) => ({
              ...prev,
              missionStepIndex: 2,
              correctActions: prev.correctActions + 1,
            }));
            showToast('Junction Box terbuka. Klik pin terminal berwarna merah.', 'info');
          } else if (ev.currentMission === 2) {
            applyPenalty('Fokus Misi 2 adalah Panel SDP-1.Z.1, bukan Junction Box.');
          } else if (ev.currentMission === 3 && ev.missionStepIndex === 0) {
            applyPenalty('Lacak indikator LED merah pada Rack PAS terlebih dahulu.');
          }
        }
        return;
      }

      if (hit.type === 'sdp_door') {
        const nextOpen = !curDoors.sdpOpen;
        setDoors((prev) => ({ ...prev, sdpOpen: nextOpen }));
        soundEngine.playFeedback('door');
        appendLog(`Pintu Panel SDP-1.Z.1 ${nextOpen ? 'dibuka' : 'ditutup'}.`, 'info');

        if (!ev.active && curFaults.phaseLossR && nextOpen) {
          showToast('Pintu SDP terbuka. Klik tuas MCB Fasa R berwarna merah di dalam untuk reset.', 'info');
        }

        if (ev.active) {
          if (ev.currentMission === 2 && ev.missionStepIndex === 0 && nextOpen) {
            setEvaluation((prev) => ({
              ...prev,
              missionStepIndex: 1,
              correctActions: prev.correctActions + 1,
            }));
            showToast('Panel SDP terbuka. Klik tuas MCB Fasa R untuk melakukan reset.', 'info');
          } else if (ev.currentMission !== 2) {
            applyPenalty('Panel SDP-1.Z.1 bukan target SOP misi saat ini.');
          }
        }
        return;
      }

      if (hit.type === 'sdp_mcb_reset') {
        if (curFaults.phaseLossR) {
          setFaults((prev) => ({ ...prev, phaseLossR: false }));
          soundEngine.stopAlarm();
          soundEngine.playFeedback('reset');
          appendLog('MCB Fasa R pada SDP-1.Z.1 di-reset. Tegangan Fasa R pulih ke 220V.', 'success');

          if (ev.active && ev.currentMission === 2 && ev.missionStepIndex === 1) {
            // Advance to Mission 3 and trigger Short Circuit Speaker fault
            setFaults({
              phaseLossR: false,
              shortCircuitAmpIndex: 2,
              faultyTerminalPin: 18,
            });
            soundEngine.startAlarm('short_circuit');
            setEvaluation((prev) => ({
              ...prev,
              currentMission: 3,
              missionStepIndex: 0,
              correctActions: prev.correctActions + 1,
            }));
            appendLog('Misi 2 selesai! Misi 3 dimulai: Gangguan Short Circuit Speaker terdeteksi.', 'warning');
            showToast('Misi 2 selesai! Lanjut Misi 3: Periksa LED merah di Rack PAS.', 'success');
          } else {
            showToast('MCB Fasa R berhasil di-reset. Sistem kelistrikan normal.', 'success');
          }
        } else {
          if (ev.active) {
            applyPenalty('MCB Fasa R dalam kondisi normal (tidak sedang trip).');
          } else {
            showToast('MCB Fasa R sudah dalam posisi ON normal.', 'info');
          }
        }
        return;
      }

      if (hit.type === 'rack_pas') {
        appendLog('Inspeksi Rack PAS 19-Inci (RACK PAS A LT. 1 TU).', 'info');
        if (ev.active) {
          if (ev.currentMission === 3 && ev.missionStepIndex === 0) {
            const nextStep = curDoors.junctionOpen ? 2 : 1;
            setEvaluation((prev) => ({
              ...prev,
              missionStepIndex: nextStep,
              correctActions: prev.correctActions + 1,
            }));
            showToast(
              nextStep === 2
                ? 'LED merah terdeteksi di Amp #3! Klik pin merah di Junction Box.'
                : 'LED merah terdeteksi di Amp #3! Buka Junction Box untuk perbaikan.',
              'success'
            );
          } else {
            applyPenalty('Rack PAS bukan target langkah SOP saat ini.');
          }
        } else {
          showToast('Rack PAS A LT. 1 TU: 1 Network Controller, Switch, 7 Power Amplifier.', 'info');
        }
        return;
      }

      if (hit.type === 'terminal_pin') {
        if (curFaults.faultyTerminalPin !== null && hit.isFaultyPin) {
          setFaults((prev) => ({
            ...prev,
            shortCircuitAmpIndex: null,
            faultyTerminalPin: null,
          }));
          soundEngine.stopAlarm();
          soundEngine.playFeedback('fix');
          appendLog('Pin terminal hubung singkat (Zona 2 · Pin 7) berhasil diisolasi & diperbaiki.', 'success');

          if (ev.active && ev.currentMission === 3 && ev.missionStepIndex === 2) {
            const bonus = ev.elapsedSeconds < 90 ? 15 : 0;
            soundEngine.playFeedback('success');
            setEvaluation((prev) => ({
              ...prev,
              currentMission: 'completed',
              correctActions: prev.correctActions + 1,
              speedBonus: bonus,
              showReportModal: true,
            }));
            appendLog(
              `Seluruh Misi Evaluasi selesai dalam ${ev.elapsedSeconds} detik${bonus > 0 ? ' (+15 Bonus Kecepatan)' : ''}.`,
              'success'
            );
            showToast('Selamat! Seluruh misi praktikum berhasil diselesaikan.', 'success');
          } else {
            showToast('Short circuit speaker teratasi. Amplifier kembali normal.', 'success');
          }
        } else {
          if (ev.active) {
            applyPenalty('Pin terminal yang diklik tidak mengalami gangguan / belum sesuai urutan SOP.');
          } else {
            appendLog(`${hit.label} dalam kondisi terminasi normal.`, 'info');
            showToast(`${hit.label} normal.`, 'info');
          }
        }
        return;
      }

      if (hit.type === 'entrance_door') {
        const nextOpen = !curDoors.entranceOpen;
        setDoors((prev) => ({ ...prev, entranceOpen: nextOpen }));
        soundEngine.playFeedback('door');
        appendLog(`Pintu akses Ruang Panel & PAS ${nextOpen ? 'dibuka' : 'ditutup'}.`, 'info');
        showToast(`Pintu Akses Ruang Panel ${nextOpen ? 'dibuka' : 'ditutup'}.`, 'info');
        return;
      }

      if (hit.type === 'security_node') {
        soundEngine.playFeedback('rfid');
        setDoors((prev) => ({ ...prev, entranceOpen: true }));
        sceneCtrlRef.current?.setRfidGranted(true);
        if (rfidTimerRef.current) {
          window.clearTimeout(rfidTimerRef.current);
        }
        rfidTimerRef.current = window.setTimeout(() => {
          sceneCtrlRef.current?.setRfidGranted(false);
        }, 3500);
        appendLog('Kartu RFID dipindai pada Node Keamanan KLP 5: Akses diterima, pintu masuk terbuka.', 'success');
        showToast('Akses RFID diterima! Pintu Ruang Panel terbuka.', 'success');
        return;
      }

      // Other ambient interactive objects (pp_lift, apar)
      if (ev.active) {
        applyPenalty(`${hit.label} bukan bagian dari instruksi misi aktif.`);
      } else {
        appendLog(`Memeriksa ${hit.label}.`, 'info');
        showToast(hit.label, 'info');
      }
    },
    [appendLog, applyPenalty, showToast]
  );

  // Mount Three.js Scene once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const controller = mountAirportRoomScene(mountEl, {
      onInteract: handleInteract,
      onHoverChange: (label, x, y) => {
        if (label) {
          setHoverInfo({ label, x, y });
        } else {
          setHoverInfo(null);
        }
      },
    });
    sceneCtrlRef.current = controller;

    return () => {
      if (rfidTimerRef.current) window.clearTimeout(rfidTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      controller.dispose();
      sceneCtrlRef.current = null;
      soundEngine.dispose();
    };
  }, [handleInteract]);

  const handleSelectPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    sceneCtrlRef.current?.setCameraPreset(preset);

    // Selecting Rack PAS preset during Mission 3 Step 0 counts as inspecting Rack PAS
    if (
      preset === 'rack_pas' &&
      evaluation.active &&
      evaluation.currentMission === 3 &&
      evaluation.missionStepIndex === 0
    ) {
      const nextStep = doors.junctionOpen ? 2 : 1;
      setEvaluation((prev) => ({
        ...prev,
        missionStepIndex: nextStep,
        correctActions: prev.correctActions + 1,
      }));
      appendLog('Fokus kamera ke Rack PAS: LED merah Amplifier #3 teridentifikasi.', 'success');
      showToast('LED merah Amplifier #3 terdeteksi! Lanjut ke Junction Box.', 'success');
    }
  };

  const handleTriggerPaging = () => {
    if (isBroadcasting) return;
    const zone = PAGING_ZONES.find((z) => z.id === selectedZoneId) ?? PAGING_ZONES[0];
    setIsBroadcasting(true);
    appendLog(`Uji Paging PAS aktif: ${zone.label}.`, 'info');

    soundEngine.playAirportChimeAndAnnouncement(zone.announcement, () => {
      setIsBroadcasting(false);
    });

    if (evaluation.active && evaluation.currentMission === 1 && evaluation.missionStepIndex === 1) {
      // Advance to Mission 2 & trigger Phase Loss R
      setFaults({
        phaseLossR: true,
        shortCircuitAmpIndex: null,
        faultyTerminalPin: null,
      });
      soundEngine.startAlarm('phase_loss');
      setEvaluation((prev) => ({
        ...prev,
        currentMission: 2,
        missionStepIndex: 0,
        correctActions: prev.correctActions + 1,
      }));
      appendLog('Misi 1 selesai! Misi 2 dimulai: Gangguan Phase Loss (Fasa R) pada SDP-1.Z.1.', 'warning');
      showToast('Misi 1 selesai! Lanjut Misi 2: Atasi Phase Loss pada Panel SDP-1.Z.1.', 'success');
    } else if (evaluation.active && evaluation.currentMission === 1 && evaluation.missionStepIndex === 0) {
      applyPenalty('Buka pintu Junction Box terlebih dahulu sebelum melakukan Uji Paging PAS.');
    }
  };

  const handleTriggerPhaseLoss = () => {
    if (evaluation.active) return;
    setFaults((prev) => ({ ...prev, phaseLossR: true }));
    soundEngine.startAlarm('phase_loss');
    appendLog('Gangguan disimulasikan: Phase Loss (Fasa R) pada Panel SDP-1.Z.1.', 'error');
    showToast('Phase Loss (Fasa R) aktif! Klik Panel SDP untuk membuka & reset MCB.', 'error');
  };

  const handleTriggerShortCircuit = () => {
    if (evaluation.active) return;
    setFaults((prev) => ({
      ...prev,
      shortCircuitAmpIndex: 2,
      faultyTerminalPin: 18,
    }));
    soundEngine.startAlarm('short_circuit');
    appendLog('Gangguan disimulasikan: Short Circuit Speaker pada Amplifier #3 & Junction Box.', 'error');
    showToast('Short Circuit Speaker aktif! Buka Junction Box & klik pin merah.', 'error');
  };

  const handleResetNormal = () => {
    if (evaluation.active) return;
    setFaults({
      phaseLossR: false,
      shortCircuitAmpIndex: null,
      faultyTerminalPin: null,
    });
    soundEngine.stopAlarm();
    soundEngine.playFeedback('reset');
    appendLog('Seluruh sistem di-reset ke kondisi operasional normal.', 'success');
    showToast('Seluruh sistem kembali normal.', 'success');
  };

  const startEvaluationMode = useCallback(() => {
    soundEngine.stopAlarm();
    setDoors({ sdpOpen: false, junctionOpen: false, entranceOpen: false });
    setFaults({
      phaseLossR: false,
      shortCircuitAmpIndex: null,
      faultyTerminalPin: null,
    });
    setActivePreset('overview');
    sceneCtrlRef.current?.setCameraPreset('overview');
    setEvaluation({
      ...INITIAL_EVALUATION,
      active: true,
    });
    appendLog('Mode Evaluasi Praktikum dimulai: Misi 1 (Inspeksi & Uji Siar).', 'info');
    showToast('Mode Evaluasi dimulai! Ikuti langkah SOP di panel kiri atas.', 'info');
  }, [appendLog, showToast]);

  const stopEvaluationMode = useCallback(() => {
    soundEngine.stopAlarm();
    setFaults({
      phaseLossR: false,
      shortCircuitAmpIndex: null,
      faultyTerminalPin: null,
    });
    setEvaluation(INITIAL_EVALUATION);
    appendLog('Mode Evaluasi dihentikan. Kembali ke Mode Bebas.', 'info');
    showToast('Kembali ke Mode Bebas.', 'info');
  }, [appendLog, showToast]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B0F17]">
      <Analytics />
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

      {/* Top Header */}
      <HeaderBar
        evaluationActive={evaluation.active}
        drawerOpen={drawerOpen}
        onToggleEvaluation={() => {
          if (evaluation.active) stopEvaluationMode();
          else startEvaluationMode();
        }}
        onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
        onDownloadSingleHtml={() => {
          downloadStandaloneSingleHtml();
          appendLog('Mengunduh file simulasi HTML tunggal mandiri.', 'info');
          showToast('File HTML tunggal berhasil diunduh.', 'success');
        }}
      />

      {/* Non-blocking Feedback Toast */}
      {toast && (
        <div
          key={toast.id}
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-lg border text-xs font-medium shadow-xl flex items-center gap-2 max-w-[90vw] ${
            toast.tone === 'error'
              ? 'bg-red-950/95 border-red-500/60 text-red-100'
              : toast.tone === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-100'
                : 'bg-slate-900/95 border-cyan-500/50 text-cyan-100'
          }`}
        >
          {toast.tone === 'error' && <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />}
          {toast.tone === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
          {toast.tone === 'info' && <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* 3D Hover Tooltip */}
      {hoverInfo && (
        <div
          className="fixed z-30 pointer-events-none px-2.5 py-1.5 rounded-md bg-slate-950/95 border border-cyan-500/50 text-[11px] font-medium text-cyan-100 shadow-lg whitespace-nowrap"
          style={{
            left: `${Math.min(hoverInfo.x + 14, window.innerWidth - 220)}px`,
            top: `${Math.min(hoverInfo.y + 14, window.innerHeight - 40)}px`,
          }}
        >
          {hoverInfo.label}
        </div>
      )}

      {/* Top-Left Evaluation SOP HUD */}
      <EvaluationHud evaluation={evaluation} />

      {/* Collapsible Right Telemetry & Troubleshooting Drawer */}
      <TelemetryDrawer
        open={drawerOpen}
        telemetry={telemetry}
        faults={faults}
        evaluationActive={evaluation.active}
        actionLog={actionLog}
        onClose={() => setDrawerOpen(false)}
        onTriggerPhaseLoss={handleTriggerPhaseLoss}
        onTriggerShortCircuit={handleTriggerShortCircuit}
        onResetNormal={handleResetNormal}
        onOpenVisualModal={(tab) => setVisualModalTab(tab)}
      />

      {/* Centered Collapsible Bottom Control Dock */}
      <BottomDock
        activePreset={activePreset}
        selectedZoneId={selectedZoneId}
        isBroadcasting={isBroadcasting}
        collapsed={dockCollapsed}
        onSelectPreset={handleSelectPreset}
        onSelectZone={setSelectedZoneId}
        onTriggerPaging={handleTriggerPaging}
        onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
      />

      {/* Practicum Evaluation Report Modal */}
      <EvaluationReportModal
        evaluation={evaluation}
        onRestart={startEvaluationMode}
        onClose={stopEvaluationMode}
      />

      {/* Visual Gallery & Hardware Reference Modal */}
      {visualModalTab && (
        <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-[#0F172A] border border-slate-700/80 rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-semibold text-sm md:text-base text-slate-100">
                  {visualModalTab === 'node'
                    ? 'Node Keamanan & Akses Pintu Panel - Kelompok 5'
                    : visualModalTab === 'exterior'
                      ? 'Tampilan Luar Koridor Utilitas & Akses Ruang Panel PAS'
                      : 'Ruang Panel Listrik & PAS dengan Node Keamanan'}
                </h2>
                <p className="text-xs text-slate-400">
                  {visualModalTab === 'node'
                    ? 'ESP32, RFID RC522, LCD biru 16x2, sensor gerak PIR, buzzer, reed switch pintu, dan conduit fleksibel'
                    : visualModalTab === 'exterior'
                      ? 'Pintu baja tahan api, penanda lantai keselamatan, cable tray koridor, dan Node Keamanan Kelompok 5'
                      : 'Integrasi unit Node Keamanan Kelompok 5 di samping panel SDP-1.Z.1 dan tabung APAR'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                  {(
                    [
                      { id: 'node', label: 'Alat Node Keamanan' },
                      { id: 'exterior', label: 'Tampilan Luar' },
                      { id: 'interior', label: 'Ruang Interior' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setVisualModalTab(t.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        visualModalTab === t.id
                          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setVisualModalTab(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Tutup pratinjau visual"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-[#0B0F17]">
              {(() => {
                const srcMap = {
                  node: '/assets/aistudio/Gemini_Generated_Image_odernvodernvoder_7c2a48f1.png',
                  exterior: '/src/assets/images/exterior_corridor_panel_room_1796195981872.jpg',
                  interior: '/src/assets/images/technical_room_security_node_1796195384673.jpg',
                } as const;
                const altMap = {
                  node: 'Foto perangkat Node Keamanan & Akses Pintu Panel Kelompok 5 dengan RFID RC522, ESP32, LCD 16x2 biru, PIR, dan reed switch',
                  exterior: 'Tampilan luar koridor utilitas terminal bandara dengan pintu baja Ruang Panel Listrik dan PAS serta Node Keamanan RFID',
                  interior: 'Ruang panel listrik dan PAS terminal bandara dengan Node Keamanan terpasang di dinding samping panel dan APAR',
                } as const;
                const activeSrc = srcMap[visualModalTab];

                return !imgErrors[visualModalTab] ? (
                  <img
                    src={activeSrc}
                    alt={altMap[visualModalTab]}
                    referrerPolicy="no-referrer"
                    onError={() => setImgErrors((prev) => ({ ...prev, [visualModalTab]: true }))}
                    className="w-full aspect-video object-contain bg-slate-950 rounded-lg border border-slate-800"
                  />
                ) : (
                  <div className="w-full aspect-video rounded-lg border border-slate-800 bg-slate-900 flex flex-col items-center justify-center text-center p-6">
                    <p className="text-sm font-medium text-slate-200">{altMap[visualModalTab]}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Gunakan tampilan 3D interaktif untuk meninjau komponen perangkat secara langsung.
                    </p>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
