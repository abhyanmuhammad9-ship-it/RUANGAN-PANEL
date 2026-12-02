import * as THREE from 'three';

function finalizeTexture(canvas: HTMLCanvasElement, maxAniso: number, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

export function createEpoxyFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Industrial cool slate-teal epoxy base
  ctx.fillStyle = '#b9cad6';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle epoxy speckles
  for (let i = 0; i < 2400; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 512;
    const py = Math.abs(y) * 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.32)' : 'rgba(51,65,85,0.16)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Tile expansion joints
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);

  const tex = finalizeTexture(canvas, maxAniso, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  return tex;
}

export function createHazardTapeTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#111827';
  for (let x = -64; x < 320; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 16, 0);
    ctx.lineTo(x - 16, 64);
    ctx.lineTo(x - 32, 64);
    ctx.closePath();
    ctx.fill();
  }

  const tex = finalizeTexture(canvas, maxAniso, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createPanelLabelTexture(
  title: string,
  subtitle: string,
  maxAniso: number,
  bgColor = '#0f172a',
  textColor = '#f8fafc',
  accentColor = '#06b6d4'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);

  // Colored top accent bar
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 512, 12);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 124);

  ctx.fillStyle = textColor;
  ctx.font = 'bold 40px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 52 : 68);

  if (subtitle) {
    ctx.font = '600 21px "JetBrains Mono", monospace';
    ctx.fillStyle = accentColor;
    ctx.fillText(subtitle, 256, 98);
  }

  return finalizeTexture(canvas, maxAniso, true);
}

export function createSldDiagramTexture(panelCode: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // White laminated schematic sheet with blue blueprint header
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 384, 512);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(8, 8, 368, 66);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 368, 496);

  // Title block
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.fillText(`SINGLE LINE DIAGRAM`, 24, 34);
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(`PANEL: ${panelCode} · 380/220V 50Hz`, 24, 58);

  // Main busbar
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(192, 86);
  ctx.lineTo(192, 148);
  ctx.stroke();

  // Main breaker symbol
  ctx.fillStyle = '#fee2e2';
  ctx.fillRect(178, 108, 28, 22);
  ctx.strokeStyle = '#dc2626';
  ctx.strokeRect(178, 108, 28, 22);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('MCCB 100A', 214, 124);

  // Horizontal 3-Phase distribution bus (Red, Amber, Blue)
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 165);
  ctx.lineTo(342, 165);
  ctx.stroke();

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 175);
  ctx.lineTo(342, 175);
  ctx.stroke();

  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 185);
  ctx.lineTo(342, 185);
  ctx.stroke();

  // Outgoing feeders
  const cols = [65, 128, 192, 256, 318];
  const feederCols = ['#ef4444', '#eab308', '#2563eb', '#16a34a', '#0284c7'];
  cols.forEach((cx, i) => {
    ctx.strokeStyle = feederCols[i];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, 185);
    ctx.lineTo(cx, 390);
    ctx.stroke();

    // Breaker box
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 10, 225, 20, 30);
    ctx.strokeRect(cx - 10, 225, 20, 30);

    // Load arrow
    ctx.beginPath();
    ctx.moveTo(cx - 6, 382);
    ctx.lineTo(cx, 396);
    ctx.lineTo(cx + 6, 382);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`F${i + 1}`, cx - 7, 418);
  });

  // Footer box
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(20, 440, 344, 48);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 440, 344, 48);
  ctx.fillStyle = '#78350f';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('BANDAR UDARA · FASILITAS LISTRIK & PAS', 34, 462);
  ctx.font = '11px monospace';
  ctx.fillText('DOC NO: ELV-SOP-014 · REV 2.1', 34, 479);

  return finalizeTexture(canvas, maxAniso, true);
}

export function createAnalogMeterTexture(label: string, unit: string, maxVal: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // White face
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);

  // Outer bezel frame
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);

  // Colored green-normal / amber-high / red-overload arc bands
  const cx = 128;
  const cy = 195;
  const r = 132;
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 6, Math.PI * 1.22, Math.PI * 1.60);
  ctx.stroke();

  ctx.strokeStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 6, Math.PI * 1.60, Math.PI * 1.70);
  ctx.stroke();

  ctx.strokeStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 6, Math.PI * 1.70, Math.PI * 1.78);
  ctx.stroke();

  // Scale arc
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 1.22, Math.PI * 1.78);
  ctx.stroke();

  // Ticks
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 1.22 + (i / 10) * (Math.PI * 0.56);
    const rIn = i % 2 === 0 ? r - 18 : r - 10;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.lineWidth = i % 2 === 0 ? 4 : 2;
    ctx.strokeStyle = i >= 8 ? '#dc2626' : '#0f172a';
    ctx.stroke();
  }

  ctx.fillStyle = '#0284c7';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(unit, 128, 128);

  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#334155';
  ctx.fillText(label, 128, 162);
  ctx.font = '16px monospace';
  ctx.fillText(`0        ${maxVal}`, 128, 224);

  return finalizeTexture(canvas, maxAniso, true);
}

export function createWallSignTexture(type: 'apar' | 'warning', maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (type === 'apar') {
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(18, 28);
    ctx.lineTo(238, 28);
    ctx.lineTo(128, 232);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('APAR', 128, 92);

    // Down arrow
    ctx.fillRect(118, 112, 20, 46);
    ctx.beginPath();
    ctx.moveTo(96, 152);
    ctx.lineTo(160, 152);
    ctx.lineTo(128, 192);
    ctx.closePath();
    ctx.fill();
  } else {
    canvas.height = 160;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 152);

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('RUANG PANEL & PAS', 128, 46);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('HANYA PETUGAS', 128, 92);
    ctx.fillText('BERWENANG', 128, 122);
  }

  return finalizeTexture(canvas, maxAniso, true);
}

export function createLcdDisplayTexture(
  line1: string,
  line2: string,
  maxAniso: number,
  isFault = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isFault ? '#450a0a' : '#451a03';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = isFault ? '#ef4444' : '#f59e0b';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.fillStyle = isFault ? '#fca5a5' : '#fbbf24';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(line1, 24, 52);

  ctx.fillStyle = isFault ? '#f87171' : '#fcd34d';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(line2, 24, 96);

  return finalizeTexture(canvas, maxAniso, true);
}

export function createZoneMarkerTexture(
  zoneText: string,
  maxAniso: number,
  bgHex = '#fef08a',
  borderHex = '#ca8a04'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 58);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(zoneText, 128, 32);

  return finalizeTexture(canvas, maxAniso, true);
}

export function createHighVoltageSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(128, 18);
  ctx.lineTo(240, 224);
  ctx.lineTo(16, 224);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();

  // Lightning bolt
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(136, 72);
  ctx.lineTo(96, 140);
  ctx.lineTo(128, 140);
  ctx.lineTo(114, 196);
  ctx.lineTo(162, 124);
  ctx.lineTo(128, 124);
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas, maxAniso, true);
}

export function createYellowRackTagTexture(text: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 92);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 48);

  return finalizeTexture(canvas, maxAniso, true);
}

export function createEquipmentStripTexture(
  labels: string[],
  maxAniso: number,
  bgHex = '#f8fafc'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 64);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, 510, 62);

  const step = 512 / labels.length;
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  labels.forEach((lbl, idx) => {
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(idx * step, 0);
      ctx.lineTo(idx * step, 64);
      ctx.stroke();
    }
    ctx.fillText(lbl, idx * step + step / 2, 32);
  });

  return finalizeTexture(canvas, maxAniso, true);
}

export function createBlueLcdTexture(
  line1: string,
  line2: string,
  maxAniso: number,
  granted = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  // Outer black LCD bezel
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 160);

  // Inner backlit LCD glass
  ctx.fillStyle = granted ? '#047857' : '#2563eb';
  ctx.fillRect(16, 16, 480, 128);
  ctx.strokeStyle = granted ? '#34d399' : '#93c5fd';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 480, 128);

  // Subtle 16x2 character cell grid
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let col = 0; col < 16; col++) {
    ctx.fillRect(28 + col * 28.5, 30, 23, 42);
    ctx.fillRect(28 + col * 28.5, 86, 23, 42);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 31px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(line1, 30, 62);

  ctx.fillStyle = granted ? '#ecfdf5' : '#eff6ff';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText(line2, 30, 118);

  return finalizeTexture(canvas, maxAniso, true);
}

export function createNodeTagTexture(
  lines: string[],
  maxAniso: number,
  fontPx = 28,
  bgHex = '#f8fafc',
  borderHex = '#cbd5e1'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = lines.length > 1 ? 128 : 72;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

  ctx.fillStyle = '#0f172a';
  ctx.font = `bold ${fontPx}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (lines.length === 1) {
    ctx.fillText(lines[0], 256, canvas.height / 2);
  } else {
    const step = canvas.height / (lines.length + 1);
    lines.forEach((line, i) => {
      ctx.fillText(line, 256, step * (i + 1) + (i === 0 ? -4 : 4));
    });
  }

  return finalizeTexture(canvas, maxAniso, true);
}

export function createRfidPadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 236);

  // Concentric antenna spiral + wave arcs
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(110, 118, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(110, 118, 32, -0.9, 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(110, 118, 18, -0.9, 0.9);
  ctx.stroke();

  // Red PCB SMD LED at top-right corner
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(214, 34, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#eff6ff';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('RFID RC522', 128, 214);

  return finalizeTexture(canvas, maxAniso, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.55)');
  grad.addColorStop(0.6, 'rgba(2, 6, 23, 0.2)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
