export function downloadStandaloneSingleHtml(): void {
  const htmlContent = buildStandaloneHtmlString();
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'Simulasi_3D_Panel_PAS_Bandara_MUH_ABHYAN_PRASETYA.html';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildStandaloneHtmlString(): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Simulasi 3D Ruang Panel & PAS Bandar Udara — MUH.ABHYAN PRASETYA</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
      background: #0b0f17; color: #f1f5f9;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    }
    #canvas-wrap { position: fixed; inset: 0; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
    .header {
      position: fixed; top: 0; left: 0; right: 0; height: 54px; z-index: 20;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 0 20px; background: rgba(11, 15, 23, 0.94); border-bottom: 1px solid rgba(148,163,184,0.18);
    }
    .header-title { font-weight: 700; font-size: 14px; color: #f8fafc; }
    .header-dev { font-size: 12px; color: #fbbf24; margin-left: 10px; }
    .btn {
      border: 1px solid rgba(148,163,184,0.28); background: #1e293b; color: #f1f5f9;
      padding: 7px 13px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
      transition: background 0.15s;
    }
    .btn:hover { background: #334155; }
    .btn-amber { background: #f59e0b; color: #020617; border-color: #fbbf24; }
    .btn-amber:hover { background: #fbbf24; }
    .btn-cyan { background: #06b6d4; color: #020617; border-color: #22d3ee; }
    .btn-cyan:hover { background: #22d3ee; }
    .btn-red { background: #dc2626; color: #fff; border-color: #f87171; }
    .btn-green { background: rgba(16,185,129,0.2); color: #6ee7b7; border-color: rgba(16,185,129,0.45); }
    .drawer {
      position: fixed; top: 64px; right: 16px; bottom: 88px; width: 315px; z-index: 20;
      background: rgba(15, 23, 42, 0.95); border: 1px solid rgba(148,163,184,0.22);
      border-radius: 12px; display: flex; flex-direction: column; overflow: hidden;
      transition: transform 0.25s ease;
    }
    .drawer.closed { transform: translateX(350px); }
    .drawer-head {
      padding: 12px 14px; border-bottom: 1px solid rgba(148,163,184,0.16);
      display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 700;
    }
    .drawer-body { padding: 14px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 14px; }
    .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .grid2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .card {
      background: rgba(15, 23, 42, 0.9); border: 1px solid rgba(148,163,184,0.16);
      border-radius: 8px; padding: 8px 10px;
    }
    .card.fault { background: rgba(69,10,10,0.65); border-color: rgba(239,68,68,0.6); color: #fca5a5; }
    .lbl { font-size: 11px; color: #94a3b8; }
    .val { font-size: 14px; font-weight: 700; margin-top: 2px; }
    .dock {
      position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); z-index: 20;
      background: rgba(15, 23, 42, 0.95); border: 1px solid rgba(148,163,184,0.22);
      border-radius: 12px; padding: 8px 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
      max-width: 95vw;
    }
    select {
      background: #0f172a; color: #f1f5f9; border: 1px solid rgba(148,163,184,0.28);
      border-radius: 8px; padding: 7px 10px; font-size: 12px;
    }
    .sop-hud {
      position: fixed; top: 64px; left: 16px; width: 315px; z-index: 20;
      background: rgba(15, 23, 42, 0.95); border: 1px solid rgba(148,163,184,0.25);
      border-radius: 12px; padding: 14px; display: none; flex-direction: column; gap: 10px;
    }
    .sop-hud.visible { display: flex; }
    .step-item {
      font-size: 12px; padding: 8px; border-radius: 8px; border: 1px solid rgba(148,163,184,0.16);
      background: rgba(15,23,42,0.8); color: #cbd5e1;
    }
    .step-item.active { border-color: rgba(245,158,11,0.55); background: rgba(120,53,15,0.35); color: #fef3c7; }
    .step-item.done { border-color: rgba(16,185,129,0.45); background: rgba(6,78,59,0.35); color: #a7f3d0; }
    .log-list { display: flex; flex-direction: column; gap: 6px; max-height: 170px; overflow-y: auto; }
    .log-item { font-size: 11px; padding: 7px 8px; border-radius: 7px; background: rgba(2,6,23,0.55); border: 1px solid rgba(148,163,184,0.12); }
    .tooltip {
      position: fixed; pointer-events: none; z-index: 30; display: none;
      background: rgba(2,6,23,0.92); border: 1px solid rgba(56,189,248,0.45);
      color: #e0f2fe; padding: 5px 9px; border-radius: 6px; font-size: 11px;
    }
    .modal-bg {
      position: fixed; inset: 0; z-index: 40; display: none; align-items: center; justify-content: center;
      background: rgba(0,0,0,0.75); padding: 16px;
    }
    .modal-bg.open { display: flex; }
    .modal {
      width: 100%; max-width: 480px; background: #0f172a; border: 1px solid #334155;
      border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 14px;
    }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.170.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"
      }
    }
  </script>
</head>
<body>
  <div id="canvas-wrap"></div>
  <div id="tooltip" class="tooltip"></div>

  <header class="header">
    <div>
      <span class="header-title">Ruang Panel Listrik &amp; PAS Bandar Udara</span>
      <span class="header-dev mono">Dev: MUH.ABHYAN PRASETYA</span>
    </div>
    <div style="display:flex;gap:8px;">
      <button id="btn-eval" class="btn btn-amber">Mulai Mode Evaluasi</button>
      <button id="btn-drawer" class="btn">Telemetri</button>
    </div>
  </header>

  <div id="sop-hud" class="sop-hud">
    <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;border-bottom:1px solid rgba(148,163,184,0.16);padding-bottom:8px;">
      <span class="mono" id="hud-timer">00:00</span>
      <span class="mono" style="color:#fbbf24;" id="hud-score">100 Poin</span>
    </div>
    <div style="font-size:13px;font-weight:700;" id="hud-mission-title">Misi 1</div>
    <div style="font-size:12px;color:#cbd5e1;" id="hud-mission-obj"></div>
    <div id="hud-steps" style="display:flex;flex-direction:column;gap:6px;"></div>
  </div>

  <aside id="drawer" class="drawer">
    <div class="drawer-head">
      <span>Telemetri &amp; Troubleshooting</span>
      <button id="btn-close-drawer" class="btn" style="padding:3px 8px;">Tutup</button>
    </div>
    <div class="drawer-body">
      <div class="grid3">
        <div id="card-r" class="card" style="border-color:rgba(244,63,94,0.4);background:rgba(76,5,25,0.28);"><div class="lbl" style="color:#fda4af;">Fasa R</div><div id="val-r" class="val mono" style="color:#ffe4e6;">220V</div></div>
        <div class="card" style="border-color:rgba(245,158,11,0.4);background:rgba(69,26,3,0.28);"><div class="lbl" style="color:#fcd34d;">Fasa S</div><div id="val-s" class="val mono" style="color:#fef3c7;">221V</div></div>
        <div class="card" style="border-color:rgba(16,185,129,0.4);background:rgba(6,78,59,0.28);"><div class="lbl" style="color:#6ee7b7;">Fasa T</div><div id="val-t" class="val mono" style="color:#d1fae5;">219V</div></div>
      </div>
      <div class="grid2">
        <div class="card" style="border-color:rgba(6,182,212,0.35);background:rgba(8,51,68,0.28);"><div class="lbl" style="color:#67e8f9;">Beban Amp</div><div id="val-watt" class="val mono" style="color:#cffafe;">420 W</div></div>
        <div class="card" style="border-color:rgba(245,158,11,0.35);background:rgba(69,26,3,0.25);"><div class="lbl" style="color:#fcd34d;">Suhu Ruang</div><div id="val-temp" class="val mono" style="color:#fef3c7;">22.5 °C</div></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        <div style="font-size:12px;font-weight:700;color:#cbd5e1;">Skenario Gangguan</div>
        <button id="btn-phase-loss" class="btn">Simulasi Phase Loss (Fasa R)</button>
        <button id="btn-short-circuit" class="btn">Simulasi Short Circuit Speaker</button>
        <button id="btn-reset-normal" class="btn btn-green">Reset Normal</button>
      </div>
      <div>
        <div style="font-size:12px;font-weight:700;color:#cbd5e1;margin-bottom:6px;">Riwayat Tindakan</div>
        <div id="log-list" class="log-list"></div>
      </div>
    </div>
  </aside>

  <div class="dock">
    <button class="btn btn-amber preset-btn" data-preset="overview">Overview</button>
    <button class="btn preset-btn" data-preset="rack_pas">Rack PAS</button>
    <button class="btn preset-btn" data-preset="junction_box">Junction Box</button>
    <button class="btn preset-btn" data-preset="panel_sdp">Panel SDP</button>
    <button class="btn preset-btn" data-preset="exterior">Tampilan Luar</button>
    <select id="zone-select">
      <option value="checkin">Zona 1 · Area Check-In Terminal 1</option>
      <option value="gate_a">Zona 2 · Boarding Gate A1 - A4</option>
      <option value="arrival">Zona 3 · Hall Kedatangan &amp; Bagasi</option>
    </select>
    <button id="btn-paging" class="btn btn-cyan">Chime &amp; Pengumuman</button>
  </div>

  <div id="report-modal" class="modal-bg">
    <div class="modal">
      <div style="font-size:16px;font-weight:700;">Laporan Hasil Praktikum</div>
      <div style="font-size:12px;color:#fbbf24;font-weight:600;">Pengembang: MUH.ABHYAN PRASETYA</div>
      <div class="grid3">
        <div class="card"><div class="lbl">Skor Akhir</div><div id="rep-score" class="val mono">100</div></div>
        <div class="card"><div class="lbl">Waktu</div><div id="rep-time" class="val mono">00:00</div></div>
        <div class="card"><div class="lbl">Akurasi</div><div id="rep-acc" class="val mono">100%</div></div>
      </div>
      <div id="rep-pred" class="card" style="font-weight:700;text-align:center;">Predikat: Sangat Kompeten</div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button id="btn-rep-close" class="btn">Tutup</button>
        <button id="btn-rep-restart" class="btn btn-amber">Ulangi Evaluasi</button>
      </div>
    </div>
  </div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

    const ZONES = {
      checkin: 'Perhatian kepada seluruh calon penumpang di Area Check-In Terminal 1. Harap menyiapkan dokumen perjalanan Anda.',
      gate_a: 'Panggilan terakhir untuk penerbangan menuju Jakarta. Silakan segera menuju Boarding Gate A2.',
      arrival: 'Selamat datang di Bandar Udara Internasional. Pengambilan bagasi tersedia di Hall Kedatangan.'
    };

    const MISSIONS = [
      {
        id: 1, title: 'Misi 1: Inspeksi & Uji Siar',
        obj: 'Buka pintu Junction Box lalu lakukan Uji Paging PAS ke zona terminal.',
        steps: ['Klik pintu Junction Box untuk memeriksa terminasi kabel.', 'Tekan tombol Chime & Pengumuman pada Uji Paging PAS.']
      },
      {
        id: 2, title: 'Misi 2: Penanganan Gangguan Daya',
        obj: 'Terjadi Phase Loss Fasa R pada SDP-1.Z.1. Buka panel dan reset MCB.',
        steps: ['Klik Panel SDP-1.Z.1 untuk membuka pintunya.', 'Klik tuas MCB Fasa R (merah) di dalam panel SDP untuk reset.']
      },
      {
        id: 3, title: 'Misi 3: Isolasi Gangguan Jalur Audio',
        obj: 'Short Circuit speaker terdeteksi. Lacak Rack PAS lalu perbaiki pin merah di Junction Box.',
        steps: ['Klik Rack PAS untuk melacak LED amplifier merah.', 'Buka pintu Junction Box jika tertutup.', 'Klik pin terminal berwarna merah di dalam Junction Box.']
      }
    ];

    const state = {
      sdpOpen: false, junctionOpen: false, entranceOpen: false,
      phaseLossR: false, shortCircuit: false,
      broadcasting: false,
      evalActive: false, mission: 1, step: 0, score: 100, elapsed: 0, correct: 0, wrong: 0
    };

    // Audio Engine
    let audioCtx = null, alarmTimer = null;
    function getCtx() {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    }
    function playTone(freq, dur, type = 'sine', vol = 0.08, delay = 0) {
      const ctx = getCtx(); const t = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    function startAlarm() {
      stopAlarm();
      const beep = () => playTone(660, 0.3, 'sawtooth', 0.045, 0);
      beep(); alarmTimer = setInterval(beep, 1300);
    }
    function stopAlarm() { if (alarmTimer) { clearInterval(alarmTimer); alarmTimer = null; } }

    function addLog(msg, type = 'info') {
      const list = document.getElementById('log-list');
      const el = document.createElement('div');
      el.className = 'log-item';
      const ts = new Date().toLocaleTimeString('id-ID', { hour12: false });
      el.innerHTML = '<div style="color:' + (type==='error'?'#f87171':type==='success'?'#34d399':'#e2e8f0') + '">' + msg + '</div><div class="mono" style="color:#64748b;font-size:10px;">' + ts + '</div>';
      list.prepend(el);
    }

    // Three.js Setup
    const wrap = document.getElementById('canvas-wrap');
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e2530);
    scene.fog = new THREE.FogExp2(0x1e2530, 0.022);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 60);
    const PRESETS = {
      overview: { pos: new THREE.Vector3(-0.45, 1.82, 3.22), target: new THREE.Vector3(0.35, 1.32, -0.85) },
      rack_pas: { pos: new THREE.Vector3(1.15, 1.48, 2.35), target: new THREE.Vector3(2.85, 1.25, 1.35) },
      junction_box: { pos: new THREE.Vector3(2.25, 1.54, -0.45), target: new THREE.Vector3(3.98, 1.52, -0.45) },
      panel_sdp: { pos: new THREE.Vector3(0.95, 1.36, -0.25), target: new THREE.Vector3(0.95, 1.22, -2.42) },
      exterior: { pos: new THREE.Vector3(-2.35, 1.66, 7.15), target: new THREE.Vector3(-0.35, 1.42, 3.65) }
    };
    camera.position.copy(PRESETS.overview.pos);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxDistance = 12.5;
    controls.target.copy(PRESETS.overview.target);

    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.85));
    const key = new THREE.DirectionalLight(0xfff7ed, 1.35);
    key.position.set(-1.5, 3.6, 2.2); key.castShadow = true;
    scene.add(key);

    function labelTex(title, sub, bg='#0f172a', fg='#f8fafc', acc='#06b6d4') {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0,0,512,128);
      x.fillStyle = acc; x.fillRect(0,0,512,12);
      x.strokeStyle = acc; x.lineWidth = 4; x.strokeRect(2,2,508,124);
      x.fillStyle = fg; x.font = 'bold 38px sans-serif'; x.textAlign = 'center'; x.fillText(title, 256, 56);
      x.font = '600 21px monospace'; x.fillStyle = acc; x.fillText(sub, 256, 98);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }

    const metalMat = new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.38, metalness: 0.42 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x171a21, roughness: 0.45, metalness: 0.65 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xc8ced6, roughness: 0.85 });
    const galvMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.78 });
    const pvcMat = new THREE.MeshStandardMaterial({ color: 0xe8edf3, roughness: 0.35 });

    // Floor & Walls
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 7.4), new THREE.MeshStandardMaterial({ color: 0xb9cad6, roughness: 0.32 }));
    floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.85, 0.2), wallMat); backWall.position.set(0, 1.925, -3.7); scene.add(backWall);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.85, 7.4), wallMat); leftWall.position.set(-4.3, 1.925, 0); scene.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.85, 7.4), wallMat); rightWall.position.set(4.3, 1.925, 0); scene.add(rightWall);

    // Safety Zones & Green Epoxy Walkway
    const safetyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
    [[0.95, -2.05, 1.4, 1.2], [-3.4, 0.75, 1.2, 1.6], [2.85, 1.35, 1.3, 1.3]].forEach(([x,z,w,d]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), safetyMat);
      m.rotation.x = -Math.PI/2; m.position.set(x, 0.004, z); scene.add(m);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(w-0.16, d-0.16), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      inner.rotation.x = -Math.PI/2; inner.position.set(x, 0.006, z); scene.add(inner);
    });
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 4.6), new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.36 }));
    walk.rotation.x = -Math.PI/2; walk.position.set(-1.1, 0.003, 0.45); scene.add(walk);

    // Cable Ladder, Colored Cables & Conduits
    const lLeft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 6.4), galvMat); lLeft.position.set(-3.75, 3.3, -0.2); scene.add(lLeft);
    const lBack = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.06, 0.42), galvMat); lBack.position.set(0.05, 3.3, -3.2); scene.add(lBack);
    const lRight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 4.6), galvMat); lRight.position.set(3.75, 3.3, -0.9); scene.add(lRight);
    const cOrange = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 7.2, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
    cOrange.rotation.z = Math.PI/2; cOrange.position.set(0.05, 3.34, -3.12); scene.add(cOrange);
    const cBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 4.4, 8), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
    cBlue.rotation.x = Math.PI/2; cBlue.position.set(3.68, 3.34, -0.9); scene.add(cBlue);
    const cGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 6.2, 8), new THREE.MeshStandardMaterial({ color: 0x84cc16 }));
    cGreen.rotation.x = Math.PI/2; cGreen.position.set(-3.68, 3.34, -0.2); scene.add(cGreen);
    for (let i=0;i<5;i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.35, 8), pvcMat);
      p.position.set(4.02, 2.65, -0.65 + i*0.1); scene.add(p);
    }

    const interactives = [];
    const tag = (mesh, type, label, extra = {}) => {
      mesh.userData = { type, label, ...extra };
      interactives.push(mesh);
    };

    // PP-LIFT 3.Z.1.4
    const ppLift = new THREE.Group(); ppLift.position.set(-4.06, 1.38, 0.75); ppLift.rotation.y = Math.PI/2;
    ppLift.add(new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.05, 0.26), metalMat));
    const ppLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.09), new THREE.MeshStandardMaterial({ map: labelTex('PP-LIFT 3.Z.1.4', 'PANEL LIFT') }));
    ppLbl.position.set(0, 0.44, 0.135); ppLift.add(ppLbl);
    scene.add(ppLift); tag(ppLift, 'pp_lift', 'Panel PP-LIFT 3.Z.1.4');

    // APAR
    const apar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.52, 16), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25 }));
    apar.position.set(2.15, 0.72, -2.08); scene.add(apar); tag(apar, 'apar', 'Tabung APAR');

    function yellowTagTex(text) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 96;
      const x = c.getContext('2d'); x.fillStyle = '#fde047'; x.fillRect(0,0,512,96);
      x.strokeStyle = '#ca8a04'; x.lineWidth = 4; x.strokeRect(2,2,508,92);
      x.fillStyle = '#111827'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, 256, 48);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }

    // Hero SDP-1.Z.1
    const sdp = new THREE.Group(); sdp.position.set(0.95, 0, -2.45); scene.add(sdp);
    const sdpBack = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.0, 0.04), metalMat); sdpBack.position.set(0, 1.12, -0.26); sdp.add(sdpBack);
    const sdpSideL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.0, 0.56), metalMat); sdpSideL.position.set(-0.46, 1.12, 0); sdp.add(sdpSideL);
    const sdpSideR = sdpSideL.clone(); sdpSideR.position.x = 0.46; sdp.add(sdpSideR);
    const sdpPlate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.86, 0.02), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55 }));
    sdpPlate.position.set(0, 1.12, -0.23); sdp.add(sdpPlate);
    const ductMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 });
    [1.15, 0.78, 0.46].forEach(dy => {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 0.045), ductMat);
      d.position.set(0, dy, -0.19); sdp.add(d);
    });
    const mccbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.27, 0.08), new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.45 }));
    mccbLeft.position.set(-0.27, 1.64, -0.18); sdp.add(mccbLeft);
    const mcbMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 1.5 });
    const mcb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.27, 0.09), mcbMat);
    mcb.position.set(-0.08, 1.64, -0.18); sdp.add(mcb);
    tag(mcb, 'sdp_mcb', 'MCB Fasa R SDP-1.Z.1');
    [0.98, 0.62].forEach(ry => {
      for (let m=0;m<10;m++) {
        const u = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.055), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
        u.position.set(-0.32 + m*0.07, ry, -0.18); sdp.add(u);
      }
    });

    const sdpDoorPivot = new THREE.Group(); sdpDoorPivot.position.set(-0.46, 1.12, 0.28); sdp.add(sdpDoorPivot);
    const sdpDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.96, 0.03), metalMat); sdpDoor.position.x = 0.46; sdpDoorPivot.add(sdpDoor);
    const sdpLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.11), new THREE.MeshStandardMaterial({ map: labelTex('SDP-1.Z.1', 'SUB DISTRIBUTION PANEL', '#0f172a', '#f8fafc', '#f59e0b') }));
    sdpLbl.position.set(0.46, 0.82, 0.02); sdpDoorPivot.add(sdpLbl);
    const pilotRMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff2222, emissiveIntensity: 2.2 });
    const pilotR = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), pilotRMat); pilotR.position.set(0.3, 0.65, 0.02); sdpDoorPivot.add(pilotR);
    [0xfacc15, 0x22c55e].forEach((c, idx) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.2 }));
      p.position.set(0.46 + idx*0.16, 0.65, 0.02); sdpDoorPivot.add(p);
    });
    tag(sdpDoor, 'sdp_door', 'Panel SDP-1.Z.1 (Klik buka/tutup)');

    // Junction Box (4 Vertical Columns: 2 Black + 2 Beige + Brass Earth Busbar)
    const jbox = new THREE.Group(); jbox.position.set(4.04, 1.52, -0.45); jbox.rotation.y = -Math.PI/2; scene.add(jbox);
    const jbBack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.96, 0.03), metalMat); jbBack.position.z = -0.12; jbox.add(jbBack);
    const jbPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.015), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 }));
    jbPlate.position.z = -0.10; jbox.add(jbPlate);
    const pinMats = [];
    const colXs = [-0.26, -0.09, 0.09, 0.26];
    for (let b=0;b<4;b++) {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.54, 0.042), new THREE.MeshStandardMaterial({ color: b < 2 ? 0x18181b : 0xd6cfc2, roughness: 0.55 }));
      blk.position.set(colXs[b], 0.02, -0.07); jbox.add(blk);
      for (let p=0;p<12;p++) {
        const idx = b*12 + p;
        const pm = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.8, roughness: 0.25 });
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.03, 8), pm);
        pin.rotation.x = Math.PI/2; pin.position.set(colXs[b], 0.255 - p*0.043, -0.048);
        jbox.add(pin); pinMats.push(pm);
        tag(pin, 'terminal_pin', 'Kolom ' + (b+1) + ' Pin ' + (p+1), { pinIndex: idx, faulty: idx === 18 });
      }
    }
    const brassBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.028, 0.024), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.3 }));
    brassBar.position.set(0, -0.32, -0.078); jbox.add(brassBar);
    const jbDoorPivot = new THREE.Group(); jbDoorPivot.position.set(-0.41, 0, 0.13); jbox.add(jbDoorPivot);
    const jbGlass = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.015), new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.25 }));
    jbGlass.position.x = 0.4; jbDoorPivot.add(jbGlass);
    tag(jbGlass, 'jb_door', 'Pintu Junction Box (Klik buka/tutup)');

    // Rack PAS (Yellow Tag + Bosch Controller + Cisco Switch + FO + 7 Bosch Amps)
    const rack = new THREE.Group(); rack.position.set(2.85, 0, 1.35); rack.rotation.y = -0.45; scene.add(rack);
    const rkBody = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.08, 0.84), darkMat); rkBody.position.y = 1.04; rack.add(rkBody);
    const rkLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.055), new THREE.MeshStandardMaterial({ map: yellowTagTex('RACK PAS A LT. 1 TU') }));
    rkLbl.position.set(0, 2.04, 0.425); rack.add(rkLbl);
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.07), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xff8c00, emissiveIntensity: 1.5 }));
    lcd.position.set(0.03, 1.88, 0.426); rack.add(lcd);
    const swUnit = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.04), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 }));
    swUnit.position.set(0, 1.72, 0.41); rack.add(swUnit);
    const ampLeds = [];
    for (let u=0;u<7;u++) {
      const lm = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 2.3 });
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), lm);
      led.position.set(0.18, 1.29 - u*0.148, 0.428); rack.add(led); ampLeds.push(lm);
    }
    tag(rkBody, 'rack_pas', 'Rack PAS 19-Inci');

    // Front Facade, Exterior Corridor, Double Steel Door & Node Keamanan RFID
    const fWallL = new THREE.Mesh(new THREE.BoxGeometry(2.65, 3.85, 0.2), wallMat); fWallL.position.set(-3.075, 1.925, 3.7); scene.add(fWallL);
    const fWallR = new THREE.Mesh(new THREE.BoxGeometry(4.35, 3.85, 0.2), wallMat); fWallR.position.set(2.225, 1.925, 3.7); scene.add(fWallR);
    const fWallTop = new THREE.Mesh(new THREE.BoxGeometry(1.80, 1.49, 0.2), wallMat); fWallTop.position.set(-0.85, 3.105, 3.7); scene.add(fWallTop);
    const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 5.9), new THREE.MeshStandardMaterial({ color: 0xb9cad6, roughness: 0.32 }));
    corrFloor.rotation.x = -Math.PI/2; corrFloor.position.set(0, 0, 6.65); scene.add(corrFloor);
    const corrWallL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.85, 5.9), wallMat); corrWallL.position.set(-4.3, 1.925, 6.65);
    const corrWallR = corrWallL.clone(); corrWallR.position.x = 4.3;
    const corrBack = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.85, 0.2), wallMat); corrBack.position.set(0, 1.925, 9.6);
    scene.add(corrWallL, corrWallR, corrBack);
    const corrLt = new THREE.PointLight(0xf1f5f9, 1.4, 13, 1.4); corrLt.position.set(-0.6, 3.35, 6.2); scene.add(corrLt);
    const corrTray = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.06, 0.42), galvMat); corrTray.position.set(0, 3.32, 4.25); scene.add(corrTray);
    const corrSign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.22), new THREE.MeshStandardMaterial({ map: labelTex('RUANG PANEL LISTRIK & PAS', 'LT. 1 · AKSES TERBATAS', '#f8fafc', '#0f172a', '#0284c7') }));
    corrSign.position.set(-0.85, 2.60, 3.81); scene.add(corrSign);

    const doorThresh = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.96), safetyMat);
    doorThresh.rotation.x = -Math.PI/2; doorThresh.position.set(-0.85, 0.005, 4.28); scene.add(doorThresh);

    const entDoorL = new THREE.Group(); entDoorL.position.set(-1.71, 1.16, 3.78); scene.add(entDoorL);
    const entLeafL = new THREE.Mesh(new THREE.BoxGeometry(0.87, 2.31, 0.05), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42 }));
    entLeafL.position.x = 0.435; entDoorL.add(entLeafL); tag(entLeafL, 'entrance_door', 'Pintu Akses Ruang Panel & PAS');

    const entDoorR = new THREE.Group(); entDoorR.position.set(0.01, 1.16, 3.78); scene.add(entDoorR);
    const entLeafR = new THREE.Mesh(new THREE.BoxGeometry(0.87, 2.31, 0.05), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42 }));
    entLeafR.position.x = -0.435; entDoorR.add(entLeafR); tag(entLeafR, 'entrance_door', 'Pintu Akses Ruang Panel & PAS');

    const secLcdMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x3b82f6, emissiveIntensity: 1.5 });
    function addSecurityNode(mx, my, mz, topY, lblText) {
      const g = new THREE.Group(); g.position.set(mx, my, mz); scene.add(g);
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.31, 0.11), new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.42 })));
      const well = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.245, 0.012), darkMat); well.position.set(-0.098, 0, 0.052); g.add(well);
      const rc522 = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.095, 0.008), new THREE.MeshStandardMaterial({ color: 0x1d4ed8 })); rc522.position.set(-0.098, 0.068, 0.058); g.add(rc522);
      const perf = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.10, 0.008), new THREE.MeshStandardMaterial({ color: 0xa16207 })); perf.position.set(-0.098, -0.062, 0.057); g.add(perf);
      const esp = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.088, 0.01), darkMat); esp.position.set(-0.098, -0.062, 0.063); g.add(esp);
      const buz = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.016, 10), darkMat); buz.rotation.x = Math.PI/2; buz.position.set(-0.036, -0.09, 0.064); g.add(buz);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.25, 0.006), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.24 })); win.position.set(-0.098, 0, 0.072); g.add(win);
      const lcdP = new THREE.Mesh(new THREE.PlaneGeometry(0.165, 0.055), secLcdMat); lcdP.position.set(0.096, 0.082, 0.056); g.add(lcdP);
      const pir = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 })); pir.position.set(0.042, 0.005, 0.056); g.add(pir);
      const gLed = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 2.3 })); gLed.position.set(0.092, 0.018, 0.058); g.add(gLed);
      const rLed = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.7 })); rLed.position.set(0.092, -0.008, 0.058); g.add(rLed);
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.178, 0.048), new THREE.MeshStandardMaterial({ map: labelTex('NODE KEAMANAN', 'KELOMPOK 5', '#f8fafc', '#0f172a', '#0284c7') }));
      lbl.position.set(0.096, -0.066, 0.056); g.add(lbl);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, topY - my, 8), pvcMat); pipe.position.set(mx + 0.23, (my + topY)/2, mz - 0.01); scene.add(pipe);
      const reedA = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.055, 0.022), pvcMat); reedA.position.set(mx - 0.36, my - 0.03, mz - 0.02);
      const reedB = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.055, 0.022), pvcMat); reedB.position.set(mx - 0.41, my - 0.03, mz - 0.02);
      scene.add(reedA, reedB);
      tag(g, 'security_node', lblText);
    }
    addSecurityNode(0.53, 1.48, 3.86, 3.30, 'Node Keamanan RFID · Klik Scan Akses');
    addSecurityNode(1.93, 1.48, -2.13, 3.28, 'Node Keamanan & Akses Pintu Panel - Kelompok 5');

    // Particles
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.85, 1.78, 1.35), new THREE.Vector3(3.15, 0.7, 1.05),
      new THREE.Vector3(3.95, 1.48, -0.45), new THREE.Vector3(4.02, 3.25, -0.45), new THREE.Vector3(1.2, 3.34, -3.2)
    ]);
    const pCount = 50, pPos = new Float32Array(pCount*3), pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.14 }));
    particles.visible = false; scene.add(particles);

    let camAnim = false, camPos = PRESETS.overview.pos.clone(), camTarget = PRESETS.overview.target.clone();
    controls.addEventListener('start', () => camAnim = false);

    function syncUI() {
      document.getElementById('val-r').textContent = state.phaseLossR ? '0V' : '220V';
      document.getElementById('card-r').classList.toggle('fault', state.phaseLossR);
      document.getElementById('val-watt').textContent = (state.shortCircuit ? 1280 : (state.broadcasting ? 680 : 420)) + ' W';
      pilotRMat.emissiveIntensity = state.phaseLossR ? 0 : 2.2;
      mcbMat.color.setHex(state.phaseLossR ? 0xef4444 : 0x22c55e);
      mcbMat.emissive.setHex(state.phaseLossR ? 0xdc2626 : 0x10b981);

      const hud = document.getElementById('sop-hud');
      hud.classList.toggle('visible', state.evalActive);
      if (state.evalActive) {
        const m = MISSIONS[state.mission - 1];
        document.getElementById('hud-score').textContent = state.score + ' Poin';
        document.getElementById('hud-mission-title').textContent = m.title;
        document.getElementById('hud-mission-obj').textContent = m.obj;
        document.getElementById('hud-steps').innerHTML = m.steps.map((s, idx) =>
          '<div class="step-item ' + (idx < state.step ? 'done' : idx === state.step ? 'active' : '') + '">' + s + '</div>'
        ).join('');
      }
    }

    function penalty(reason) {
      state.score = Math.max(0, state.score - 10); state.wrong++;
      playTone(190, 0.18, 'sawtooth', 0.06);
      addLog('Pelanggaran SOP (-10 poin): ' + reason, 'error');
      syncUI();
    }

    function finishEval() {
      state.evalActive = false; stopAlarm();
      const bonus = state.elapsed < 90 ? 15 : 0;
      const total = Math.min(115, state.score + bonus);
      const att = state.correct + state.wrong;
      const acc = att > 0 ? Math.round((state.correct / att) * 100) : 100;
      document.getElementById('rep-score').textContent = total + (bonus ? ' (+15)' : '');
      document.getElementById('rep-time').textContent = state.elapsed + ' detik';
      document.getElementById('rep-acc').textContent = acc + '%';
      document.getElementById('rep-pred').textContent = 'Predikat: ' + (total >= 90 ? 'Sangat Kompeten' : total >= 70 ? 'Kompeten' : 'Perlu Mengulang');
      document.getElementById('report-modal').classList.add('open');
      playTone(523, 0.15, 'sine', 0.1, 0); playTone(784, 0.25, 'sine', 0.1, 0.14);
      syncUI();
    }

    function handleInteract(hit) {
      if (hit.type === 'jb_door') {
        state.junctionOpen = !state.junctionOpen;
        playTone(260, 0.08, 'triangle', 0.07);
        addLog('Pintu Junction Box ' + (state.junctionOpen ? 'dibuka' : 'ditutup'));
        if (state.evalActive) {
          if (state.mission === 1 && state.step === 0 && state.junctionOpen) { state.step = 1; state.correct++; }
          else if (state.mission === 3 && state.step === 1 && state.junctionOpen) { state.step = 2; state.correct++; }
          else if (state.mission === 2) penalty('Saat Misi 2, fokus ke Panel SDP-1.Z.1');
        }
      } else if (hit.type === 'sdp_door') {
        state.sdpOpen = !state.sdpOpen;
        playTone(260, 0.08, 'triangle', 0.07);
        addLog('Pintu Panel SDP-1.Z.1 ' + (state.sdpOpen ? 'dibuka' : 'ditutup'));
        if (state.evalActive) {
          if (state.mission === 2 && state.step === 0 && state.sdpOpen) { state.step = 1; state.correct++; }
          else if (state.mission !== 2) penalty('Bukan komponen target SOP misi saat ini');
        }
      } else if (hit.type === 'sdp_mcb') {
        if (state.phaseLossR) {
          state.phaseLossR = false; stopAlarm();
          playTone(620, 0.18, 'sine', 0.1);
          addLog('MCB Fasa R di-reset. Tegangan pulih 220V.', 'success');
          if (state.evalActive && state.mission === 2 && state.step === 1) {
            state.correct++; state.mission = 3; state.step = 0; state.shortCircuit = true; startAlarm();
            addLog('Misi 3 dimulai: Short Circuit Speaker aktif!', 'info');
          }
        } else if (state.evalActive) { penalty('MCB sudah dalam posisi normal'); }
      } else if (hit.type === 'rack_pas') {
        addLog('Inspeksi Rack PAS A LT. 1 TU');
        if (state.evalActive) {
          if (state.mission === 3 && state.step === 0) {
            state.correct++; state.step = state.junctionOpen ? 2 : 1;
          } else penalty('Rack PAS bukan target langkah aktif');
        }
      } else if (hit.type === 'terminal_pin') {
        if (state.shortCircuit && hit.faulty) {
          state.shortCircuit = false; stopAlarm();
          playTone(740, 0.2, 'sine', 0.1);
          addLog('Pin terminal hubung singkat berhasil diperbaiki!', 'success');
          if (state.evalActive && state.mission === 3 && state.step === 2) {
            state.correct++; finishEval();
          }
        } else {
          if (state.evalActive) penalty('Pin terminal tidak sesuai instruksi SOP');
          else addLog('Pin terminal ' + (hit.pinIndex + 1) + ' dalam kondisi normal');
        }
      } else if (hit.type === 'entrance_door') {
        state.entranceOpen = !state.entranceOpen;
        playTone(230, 0.09, 'triangle', 0.08);
        addLog('Pintu akses Ruang Panel & PAS ' + (state.entranceOpen ? 'dibuka' : 'ditutup'));
      } else if (hit.type === 'security_node') {
        playTone(1180, 0.08, 'sine', 0.1, 0); playTone(1560, 0.12, 'sine', 0.1, 0.08);
        state.entranceOpen = true;
        secLcdMat.color.setHex(0x064e3b); secLcdMat.emissive.setHex(0x10b981);
        setTimeout(() => { secLcdMat.color.setHex(0x1d4ed8); secLcdMat.emissive.setHex(0x3b82f6); }, 3200);
        addLog('Kartu RFID dipindai pada Node Keamanan: Pintu masuk terbuka.', 'success');
      } else if (state.evalActive) {
        penalty('Komponen ' + hit.label + ' tidak sesuai SOP aktif');
      }
      syncUI();
    }

    // Raycast
    const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
    let downX = 0, downY = 0;
    const tip = document.getElementById('tooltip');
    renderer.domElement.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; });
    renderer.domElement.addEventListener('pointerup', e => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      ray.setFromCamera(mouse, camera);
      const hits = ray.intersectObjects(interactives, true);
      if (hits.length) {
        let o = hits[0].object; while (o && !o.userData.type) o = o.parent;
        if (o) handleInteract(o.userData);
      }
    });
    renderer.domElement.addEventListener('pointermove', e => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      ray.setFromCamera(mouse, camera);
      const hits = ray.intersectObjects(interactives, true);
      if (hits.length) {
        let o = hits[0].object; while (o && !o.userData.type) o = o.parent;
        if (o) {
          tip.style.display = 'block'; tip.textContent = o.userData.label;
          tip.style.left = (e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
          renderer.domElement.style.cursor = 'pointer'; return;
        }
      }
      tip.style.display = 'none'; renderer.domElement.style.cursor = 'grab';
    });

    // Buttons
    document.querySelectorAll('.preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('btn-amber'));
        btn.classList.add('btn-amber');
        const p = PRESETS[btn.dataset.preset];
        camPos.copy(p.pos); camTarget.copy(p.target); camAnim = true;
      });
    });
    document.getElementById('btn-drawer').onclick = () => document.getElementById('drawer').classList.toggle('closed');
    document.getElementById('btn-close-drawer').onclick = () => document.getElementById('drawer').classList.add('closed');
    document.getElementById('btn-phase-loss').onclick = () => {
      if (state.evalActive) return;
      state.phaseLossR = true; startAlarm(); addLog('Simulasi Phase Loss (Fasa R) aktif', 'error'); syncUI();
    };
    document.getElementById('btn-short-circuit').onclick = () => {
      if (state.evalActive) return;
      state.shortCircuit = true; startAlarm(); addLog('Simulasi Short Circuit Speaker aktif', 'error'); syncUI();
    };
    document.getElementById('btn-reset-normal').onclick = () => {
      if (state.evalActive) return;
      state.phaseLossR = false; state.shortCircuit = false; stopAlarm(); addLog('Sistem di-reset normal', 'success'); syncUI();
    };
    document.getElementById('btn-paging').onclick = () => {
      state.broadcasting = true; syncUI();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.7, 'sine', 0.14, i * 0.25));
      const z = document.getElementById('zone-select').value;
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(ZONES[z]); u.lang = 'id-ID';
        u.onend = () => { state.broadcasting = false; syncUI(); };
        window.speechSynthesis.speak(u);
        setTimeout(() => { state.broadcasting = false; syncUI(); }, 8000);
      } else { setTimeout(() => { state.broadcasting = false; syncUI(); }, 3000); }
      addLog('Uji Paging PAS dijalankan');
      if (state.evalActive && state.mission === 1 && state.step === 1) {
        state.correct++; state.mission = 2; state.step = 0; state.phaseLossR = true; startAlarm();
        addLog('Misi 2 dimulai: Gangguan Phase Loss Fasa R pada SDP-1.Z.1', 'info');
        syncUI();
      }
    };

    function startEvaluation() {
      state.evalActive = true; state.mission = 1; state.step = 0; state.score = 100;
      state.elapsed = 0; state.correct = 0; state.wrong = 0;
      state.sdpOpen = false; state.junctionOpen = false; state.phaseLossR = false; state.shortCircuit = false;
      stopAlarm();
      document.getElementById('report-modal').classList.remove('open');
      document.getElementById('btn-eval').textContent = 'Hentikan Evaluasi';
      document.getElementById('btn-eval').className = 'btn btn-red';
      addLog('Mode Evaluasi dimulai (Misi 1)', 'info');
      syncUI();
    }
    document.getElementById('btn-eval').onclick = () => {
      if (state.evalActive) {
        state.evalActive = false; stopAlarm();
        document.getElementById('btn-eval').textContent = 'Mulai Mode Evaluasi';
        document.getElementById('btn-eval').className = 'btn btn-amber';
        syncUI();
      } else startEvaluation();
    };
    document.getElementById('btn-rep-restart').onclick = startEvaluation;
    document.getElementById('btn-rep-close').onclick = () => document.getElementById('report-modal').classList.remove('open');

    setInterval(() => {
      if (!state.evalActive) return;
      state.elapsed++;
      const m = String(Math.floor(state.elapsed/60)).padStart(2,'0');
      const s = String(state.elapsed%60).padStart(2,'0');
      document.getElementById('hud-timer').textContent = m + ':' + s;
    }, 1000);

    const clock = new THREE.Clock(), v = new THREE.Vector3();
    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1), t = clock.getElapsedTime();
      sdpDoorPivot.rotation.y = THREE.MathUtils.damp(sdpDoorPivot.rotation.y, state.sdpOpen ? -1.72 : 0, 7, dt);
      jbDoorPivot.rotation.y = THREE.MathUtils.damp(jbDoorPivot.rotation.y, state.junctionOpen ? -1.85 : 0, 7, dt);
      entDoorL.rotation.y = THREE.MathUtils.damp(entDoorL.rotation.y, state.entranceOpen ? -1.42 : 0, 7, dt);
      entDoorR.rotation.y = THREE.MathUtils.damp(entDoorR.rotation.y, state.entranceOpen ? 1.42 : 0, 7, dt);
      const blink = Math.sin(t * 9) > 0;
      ampLeds.forEach((lm, idx) => {
        if (state.shortCircuit && idx === 2) { lm.color.setHex(0xef4444); lm.emissive.setHex(0xff1111); lm.emissiveIntensity = blink ? 3 : 0.2; }
        else { lm.color.setHex(0x22c55e); lm.emissive.setHex(0x10b981); lm.emissiveIntensity = 2.3; }
      });
      pinMats.forEach((pm, idx) => {
        if (state.shortCircuit && idx === 18) { pm.color.setHex(0xef4444); pm.emissive.setHex(0xff2222); pm.emissiveIntensity = blink ? 2.8 : 0.5; }
        else { pm.color.setHex(0xd4d4d8); pm.emissive.setHex(0x000000); pm.emissiveIntensity = 0; }
      });
      particles.visible = state.broadcasting;
      if (state.broadcasting) {
        const attr = pGeo.getAttribute('position');
        for (let i=0;i<pCount;i++) {
          curve.getPointAt(((i/pCount) + t*0.28) % 1, v);
          attr.setXYZ(i, v.x, v.y, v.z);
        }
        attr.needsUpdate = true;
      }
      if (camAnim) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camPos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camTarget.x, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camTarget.y, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camTarget.z, 6, dt);
        if (camera.position.distanceTo(camPos) < 0.02) camAnim = false;
      }
      controls.update();
      renderer.render(scene, camera);
    }
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    syncUI();
    animate();
  </script>
</body>
</html>`;
}
