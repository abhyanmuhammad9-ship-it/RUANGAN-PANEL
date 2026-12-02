export type CameraPreset = 'overview' | 'rack_pas' | 'junction_box' | 'panel_sdp' | 'exterior';

export interface PagingZone {
  id: string;
  label: string;
  announcement: string;
}

export const PAGING_ZONES: PagingZone[] = [
  {
    id: 'checkin',
    label: 'Zona 1 · Area Check-In Terminal 1',
    announcement:
      'Perhatian kepada seluruh calon penumpang di Area Check-In Terminal 1. Harap menyiapkan dokumen perjalanan dan kartu identitas Anda sebelum menuju konter pelaporan.',
  },
  {
    id: 'gate_a',
    label: 'Zona 2 · Boarding Gate A1 - A4',
    announcement:
      'Panggilan terakhir untuk penumpang penerbangan Garuda Indonesia menuju Jakarta. Silakan segera menuju Boarding Gate A2 untuk proses naik pesawat.',
  },
  {
    id: 'arrival',
    label: 'Zona 3 · Hall Kedatangan & Bagasi',
    announcement:
      'Selamat datang di Bandar Udara Internasional. Pengambilan bagasi untuk penerbangan yang baru mendarat tersedia pada konveyor nomor dua di Hall Kedatangan.',
  },
  {
    id: 'all',
    label: 'Semua Zona · Siaran Umum Terminal',
    announcement:
      'Uji coba sistem tata suara Public Address System Bandar Udara. Seluruh perangkat penguat daya dan jalur speaker dalam kondisi operasional normal.',
  },
];

export interface FaultState {
  phaseLossR: boolean;
  shortCircuitAmpIndex: number | null; // 0..6 (Unit #3 -> index 2)
  faultyTerminalPin: number | null; // 0..47
}

export interface DoorState {
  sdpOpen: boolean;
  junctionOpen: boolean;
  entranceOpen: boolean;
}

export interface TelemetryData {
  voltageR: number;
  voltageS: number;
  voltageT: number;
  ampLoadWatt: number;
  roomTempC: number;
}

export interface ActionLogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
}

export type EvaluationMissionId = 1 | 2 | 3 | 'completed';

export interface MissionStep {
  id: string;
  label: string;
}

export interface MissionConfig {
  id: 1 | 2 | 3;
  title: string;
  objective: string;
  steps: MissionStep[];
}

export const EVALUATION_MISSIONS: MissionConfig[] = [
  {
    id: 1,
    title: 'Misi 1: Inspeksi & Uji Siar',
    objective: 'Periksa terminasi kabel pada Junction Box, kemudian lakukan uji paging PAS ke zona terminal.',
    steps: [
      { id: 'open_jbox', label: 'Klik pintu Junction Box di dinding kanan untuk memeriksa terminasi kabel.' },
      { id: 'test_paging', label: 'Tekan tombol "Chime & Pengumuman" pada panel Uji Paging PAS.' },
    ],
  },
  {
    id: 2,
    title: 'Misi 2: Penanganan Gangguan Daya',
    objective: 'Gangguan Phase Loss (Fasa R) terdeteksi pada SDP-1.Z.1. Lakukan inspeksi dan reset MCB sesuai urutan.',
    steps: [
      { id: 'open_sdp', label: 'Klik Panel SDP-1.Z.1 untuk membuka pintu panel distribusi.' },
      { id: 'reset_mcb', label: 'Klik tuas MCB Fasa R (berwarna merah/trip) di dalam panel SDP untuk me-reset.' },
    ],
  },
  {
    id: 3,
    title: 'Misi 3: Isolasi Gangguan Jalur Audio',
    objective: 'Terjadi Short Circuit jalur speaker. Lacak indikator merah di Rack PAS lalu perbaiki pin terminal di Junction Box.',
    steps: [
      { id: 'inspect_rack', label: 'Periksa Rack PAS (klik Rack PAS atau preset kamera Rack PAS) untuk melacak LED merah berkedip.' },
      { id: 'ensure_jbox', label: 'Buka pintu Junction Box jika masih tertutup untuk mengakses blok terminal.' },
      { id: 'fix_terminal', label: 'Klik pin terminal berwarna merah yang mengalami hubung singkat di dalam Junction Box.' },
    ],
  },
];

export interface EvaluationState {
  active: boolean;
  currentMission: EvaluationMissionId;
  missionStepIndex: number;
  score: number;
  speedBonus: number;
  elapsedSeconds: number;
  correctActions: number;
  wrongActions: number;
  showReportModal: boolean;
}

export type InteractiveTargetType =
  | 'junction_door'
  | 'sdp_door'
  | 'sdp_mcb_reset'
  | 'terminal_pin'
  | 'rack_pas'
  | 'pp_lift'
  | 'apar'
  | 'entrance_door'
  | 'security_node';

export interface InteractiveHit {
  type: InteractiveTargetType;
  label: string;
  pinIndex?: number;
  isFaultyPin?: boolean;
}
