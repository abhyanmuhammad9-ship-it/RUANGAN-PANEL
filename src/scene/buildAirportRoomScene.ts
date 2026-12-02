import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraPreset,
  DoorState,
  FaultState,
  InteractiveHit,
  InteractiveTargetType,
} from '../types/simulation';
import {
  createAnalogMeterTexture,
  createBlueLcdTexture,
  createContactShadowTexture,
  createEpoxyFloorTexture,
  createEquipmentStripTexture,
  createHazardTapeTexture,
  createHighVoltageSignTexture,
  createLcdDisplayTexture,
  createNodeTagTexture,
  createPanelLabelTexture,
  createRfidPadTexture,
  createSldDiagramTexture,
  createWallSignTexture,
  createYellowRackTagTexture,
  createZoneMarkerTexture,
} from './textures';

export interface SceneController {
  setCameraPreset: (preset: CameraPreset) => void;
  setDoorState: (doors: DoorState) => void;
  setFaultState: (faults: FaultState) => void;
  setBroadcasting: (active: boolean) => void;
  setRfidGranted: (granted: boolean) => void;
  dispose: () => void;
}

interface SceneCallbacks {
  onInteract: (hit: InteractiveHit) => void;
  onHoverChange: (label: string | null, x: number, y: number) => void;
}

const CAMERA_PRESET_TARGETS: Record<CameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  overview: {
    pos: new THREE.Vector3(-0.45, 1.82, 3.22),
    target: new THREE.Vector3(0.35, 1.32, -0.85),
  },
  rack_pas: {
    pos: new THREE.Vector3(1.15, 1.48, 2.35),
    target: new THREE.Vector3(2.85, 1.25, 1.35),
  },
  junction_box: {
    pos: new THREE.Vector3(2.25, 1.54, -0.45),
    target: new THREE.Vector3(3.98, 1.52, -0.45),
  },
  panel_sdp: {
    pos: new THREE.Vector3(0.95, 1.36, -0.25),
    target: new THREE.Vector3(0.95, 1.22, -2.42),
  },
  exterior: {
    pos: new THREE.Vector3(-2.35, 1.66, 7.15),
    target: new THREE.Vector3(-0.35, 1.42, 3.65),
  },
};

// Reusable math objects (zero GC in render loop)
const _vec3A = new THREE.Vector3();
const _vec2 = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function mountAirportRoomScene(
  container: HTMLElement,
  callbacks: SceneCallbacks
): SceneController {
  const isSoftwareGl = detectSoftwareWebGL();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1e2530);
  scene.fog = new THREE.FogExp2(0x1e2530, 0.022);

  // Mandatory Studio Environment Reflection
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envMap = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envMap;
  track(envMap);
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 60);
  camera.position.copy(CAMERA_PRESET_TARGETS.overview.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 0.85;
  controls.maxDistance = 12.5;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minPolarAngle = 0.2;
  controls.target.copy(CAMERA_PRESET_TARGETS.overview.target);
  controls.update();

  // Warm / Cool Lighting Rig (<= 3 shadow casters)
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
  keyLight.position.set(-1.5, 3.6, 2.2);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -5.5;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.PointLight(0xe0f2fe, 1.4, 14, 1.5);
  fillLight.position.set(1.8, 3.3, 1.0);
  scene.add(fillLight);

  const backRimLight = new THREE.PointLight(0xfef3c7, 0.9, 12, 1.5);
  backRimLight.position.set(-1.2, 3.3, -1.8);
  scene.add(backRimLight);

  // Shared PBR Materials
  const wallMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc8ced6, roughness: 0.85, metalness: 0.04 })
  );
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb0b8c2, roughness: 0.9, metalness: 0.05 })
  );
  const epoxyTex = track(createEpoxyFloorTexture(maxAniso));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: epoxyTex,
      roughness: 0.32,
      metalness: 0.08,
    })
  );
  const hazardTex = track(createHazardTapeTexture(maxAniso));
  const hazardMat = track(
    new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.45,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const darkMatTex = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.72,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const panelMetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.38, metalness: 0.42 })
  );
  const panelDarkTrimMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.65 })
  );
  const galvanizedMat = track(
    new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.34, metalness: 0.78 })
  );
  const pvcWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe8edf3, roughness: 0.35, metalness: 0.04 })
  );
  const blackCableMat = track(
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65, metalness: 0.08 })
  );
  const rackBlackMat = track(
    new THREE.MeshStandardMaterial({ color: 0x171a21, roughness: 0.42, metalness: 0.68 })
  );
  const rackGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.25 : 1,
      ior: 1.5,
      thickness: 0.04,
      depthWrite: false,
    })
  );
  const junctionGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.06,
      metalness: 0.02,
      transmission: isSoftwareGl ? 0 : 0.85,
      transparent: true,
      opacity: isSoftwareGl ? 0.28 : 1,
      ior: 1.5,
      thickness: 0.02,
      depthWrite: false,
    })
  );
  const contactShadowTex = track(createContactShadowTexture());
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );

  // Interactive Raycast Targets List
  const interactiveMeshes: THREE.Object3D[] = [];
  const registerInteractive = (
    mesh: THREE.Object3D,
    type: InteractiveTargetType,
    label: string,
    extra?: { pinIndex?: number; isFaultyPin?: boolean }
  ) => {
    mesh.userData.interactiveType = type;
    mesh.userData.interactiveLabel = label;
    if (extra?.pinIndex !== undefined) mesh.userData.pinIndex = extra.pinIndex;
    if (extra?.isFaultyPin !== undefined) mesh.userData.isFaultyPin = extra.isFaultyPin;
    interactiveMeshes.push(mesh);
  };

  // =========================================================
  // 1. ROOM SHELL, EPOXY FLOOR, SAFETY ZONES & CEILING LIGHTS
  // =========================================================
  const roomW = 8.6;
  const roomD = 7.4;
  const roomH = 3.85;

  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(roomW, roomD)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(track(new THREE.PlaneGeometry(roomW, roomD)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  scene.add(ceiling);

  // Back wall (z = -3.7)
  const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(roomW, roomH, 0.2)), wallMat);
  backWall.position.set(0, roomH / 2, -roomD / 2);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Left wall (x = -4.3)
  const leftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, roomH, roomD)), wallMat);
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  // Right wall (x = +4.3)
  const rightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, roomH, roomD)), wallMat);
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // Structural column pillar between SDP and Junction Box (hosts interior Node Keamanan + APAR)
  const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.96, roomH, 0.72)), wallMat);
  pillar.position.set(2.18, roomH / 2, -2.55);
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  scene.add(pillar);

  // Ceiling concrete beams & HVAC diffuser + fluorescent neon fixtures
  const neonMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf0f9ff,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );
  [-1.3, 1.3].forEach((zPos) => {
    const fixtureGroup = new THREE.Group();
    const housing = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.06, 0.22)), galvanizedMat);
    const tube1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 1.4, 12)), neonMat);
    tube1.rotation.z = Math.PI / 2;
    tube1.position.set(0, -0.03, -0.045);
    const tube2 = tube1.clone();
    tube2.position.z = 0.045;
    fixtureGroup.add(housing, tube1, tube2);
    fixtureGroup.position.set(-0.2, roomH - 0.04, zPos);
    scene.add(fixtureGroup);
  });

  // HVAC Diffuser on ceiling
  const hvacGroup = new THREE.Group();
  const hvacBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.14, 0.65)), galvanizedMat);
  const hvacInner = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.04, 0.42)), panelDarkTrimMat);
  hvacInner.position.y = -0.06;
  hvacGroup.add(hvacBox, hvacInner);
  hvacGroup.position.set(-0.6, roomH - 0.07, -1.9);
  scene.add(hvacGroup);

  // High Louvered Ventilation Window on Right Wall
  const louverGroup = new THREE.Group();
  const louverFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.65, 1.9)), galvanizedMat);
  louverGroup.add(louverFrame);
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.025, 1.8)), panelDarkTrimMat);
    slat.position.y = -0.24 + i * 0.095;
    slat.rotation.z = 0.35;
    louverGroup.add(slat);
  }
  louverGroup.position.set(roomW / 2 - 0.11, 3.2, 0.45);
  scene.add(louverGroup);

  // Safety Zone Helper (Yellow-black hazard perimeter around equipment)
  function createSafetyZone(cx: number, cz: number, w: number, d: number, rotY = 0) {
    const zoneGroup = new THREE.Group();
    const border = 0.09;
    const matCenter = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w - border * 2, d - border * 2)),
      darkMatTex
    );
    matCenter.rotation.x = -Math.PI / 2;
    matCenter.position.y = 0.004;
    zoneGroup.add(matCenter);

    const makeStrip = (sw: number, sd: number, sx: number, sz: number) => {
      const m = new THREE.Mesh(track(new THREE.PlaneGeometry(sw, sd)), hazardMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(sx, 0.006, sz);
      zoneGroup.add(m);
    };
    makeStrip(w, border, 0, d / 2 - border / 2);
    makeStrip(w, border, 0, -d / 2 + border / 2);
    makeStrip(border, d - border * 2, -w / 2 + border / 2, 0);
    makeStrip(border, d - border * 2, w / 2 - border / 2, 0);

    zoneGroup.position.set(cx, 0, cz);
    zoneGroup.rotation.y = rotY;
    scene.add(zoneGroup);
  }

  createSafetyZone(0.95, -2.05, 1.45, 1.25, 0); // Front of SDP-1.Z.1
  createSafetyZone(-3.4, 0.75, 1.2, 1.65, 0); // Front of PP-LIFT 3.Z.1.4
  createSafetyZone(2.85, 1.35, 1.3, 1.35, -0.42); // Under/front of Rack PAS

  // Green Epoxy Safe Walkway Lane in center of room
  const walkwayMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.36,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const walkwayBorderMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const walkway = new THREE.Mesh(track(new THREE.PlaneGeometry(1.15, 4.6)), walkwayMat);
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(-1.1, 0.003, 0.45);
  scene.add(walkway);

  [-1.68, -0.52].forEach((bx) => {
    const line = new THREE.Mesh(track(new THREE.PlaneGeometry(0.05, 4.6)), walkwayBorderMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(bx, 0.005, 0.45);
    scene.add(line);
  });

  // =========================================================
  // 2. GALVANIZED CABLE LADDER & CONDUIT PIPES
  // =========================================================
  function createCableLadderSegment(length: number, axis: 'x' | 'y' | 'z', widthM = 0.42) {
    const group = new THREE.Group();
    const railGeo = track(new THREE.BoxGeometry(0.03, 0.06, length));
    const railL = new THREE.Mesh(railGeo, galvanizedMat);
    railL.position.x = -widthM / 2;
    const railR = new THREE.Mesh(railGeo, galvanizedMat);
    railR.position.x = widthM / 2;
    group.add(railL, railR);

    const rungCount = Math.max(2, Math.floor(length / 0.28));
    const rungGeo = track(new THREE.BoxGeometry(widthM, 0.022, 0.03));
    for (let i = 0; i <= rungCount; i++) {
      const rung = new THREE.Mesh(rungGeo, galvanizedMat);
      rung.position.z = -length / 2 + (i / rungCount) * length;
      group.add(rung);
    }

    if (axis === 'x') group.rotation.y = Math.PI / 2;
    if (axis === 'y') group.rotation.x = Math.PI / 2;
    return group;
  }

  // Overhead perimeter ladder trays
  const ladderLeft = createCableLadderSegment(6.4, 'z');
  ladderLeft.position.set(-3.75, 3.3, -0.2);
  scene.add(ladderLeft);

  const ladderBack = createCableLadderSegment(7.6, 'x');
  ladderBack.position.set(0.05, 3.3, -3.2);
  scene.add(ladderBack);

  const ladderRight = createCableLadderSegment(4.6, 'z');
  ladderRight.position.set(3.75, 3.3, -0.9);
  scene.add(ladderRight);

  // Vertical riser ladders + black power cables to panels
  const riserPositions: Array<{ x: number; z: number; rotY: number; h: number; y: number }> = [
    { x: -3.98, z: 0.75, rotY: Math.PI / 2, h: 1.55, y: 2.55 },
    { x: -3.98, z: -1.15, rotY: Math.PI / 2, h: 1.55, y: 2.55 },
    { x: -2.25, z: -3.45, rotY: 0, h: 1.4, y: 2.65 },
    { x: 0.95, z: -2.55, rotY: 0, h: 1.2, y: 2.75 },
  ];
  const orangeCableMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.48 }));
  const earthCableMat = track(new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.5 }));
  const blueDataCableMat = track(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48 }));

  riserPositions.forEach((rp, idx) => {
    const riser = createCableLadderSegment(rp.h, 'y', 0.36);
    riser.position.set(rp.x, rp.y, rp.z);
    riser.rotation.y += rp.rotY;
    scene.add(riser);

    for (let c = -2; c <= 2; c++) {
      let cMat = blackCableMat;
      if (c === 2) cMat = earthCableMat;
      else if (c === -2 && idx >= 2) cMat = orangeCableMat;
      else if (c === 1 && idx === 3) cMat = blueDataCableMat;

      const cable = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.015, 0.015, rp.h + 0.1, 8)),
        cMat
      );
      cable.position.set(
        rp.x + (rp.rotY === 0 ? c * 0.05 : 0.03),
        rp.y,
        rp.z + (rp.rotY !== 0 ? c * 0.05 : 0.03)
      );
      scene.add(cable);
    }
  });

  // Overhead horizontal colored trunk cables along the back & right ladder
  const horizOrange = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 7.2, 8)), orangeCableMat);
  horizOrange.rotation.z = Math.PI / 2;
  horizOrange.position.set(0.05, 3.34, -3.12);
  scene.add(horizOrange);

  const horizBlue = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 4.4, 8)), blueDataCableMat);
  horizBlue.rotation.x = Math.PI / 2;
  horizBlue.position.set(3.68, 3.34, -0.9);
  scene.add(horizBlue);

  const horizEarth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 6.2, 8)), earthCableMat);
  horizEarth.rotation.x = Math.PI / 2;
  horizEarth.position.set(-3.68, 3.34, -0.2);
  scene.add(horizEarth);

  // White PVC Conduit Pipes from Junction Box to Ceiling Ladder & Rack PAS
  for (let i = 0; i < 6; i++) {
    const zOff = -0.68 + i * 0.095;
    const pipeUp = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 10)),
      pvcWhiteMat
    );
    pipeUp.position.set(4.02, 2.68, zOff);
    scene.add(pipeUp);
  }

  // Curved PVC Conduits from Junction Box bottom/side into Rack PAS
  for (let i = 0; i < 4; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(3.98, 1.04 - i * 0.05, -0.3 + i * 0.08),
      new THREE.Vector3(3.95, 0.85 - i * 0.04, 0.35),
      new THREE.Vector3(3.35, 0.65 - i * 0.03, 0.95),
      new THREE.Vector3(2.95, 0.55 - i * 0.02, 1.25),
    ]);
    const conduitGeo = track(new THREE.TubeGeometry(curve, 20, 0.018, 8, false));
    scene.add(new THREE.Mesh(conduitGeo, pvcWhiteMat));
  }

  // =========================================================
  // 3. ELECTRICAL PANELS (PP-LIFT 3.Z.1.4, AUX, & HERO SDP-1.Z.1)
  // =========================================================
  function createPilotLamp(colorHex: number, emissiveHex: number, initiallyOn = true) {
    const grp = new THREE.Group();
    const bezel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.024, 0.026, 0.015, 16)),
      panelDarkTrimMat
    );
    bezel.rotation.x = Math.PI / 2;
    const lensMat = track(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        emissiveIntensity: initiallyOn ? 2.4 : 0.0,
        roughness: 0.25,
      })
    );
    const lens = new THREE.Mesh(track(new THREE.SphereGeometry(0.018, 14, 12)), lensMat);
    lens.position.z = 0.008;
    grp.add(bezel, lens);
    return { group: grp, mat: lensMat };
  }

  function createAnalogMeterGroup(label: string, unit: string, maxVal: string, initialRatio: number) {
    const grp = new THREE.Group();
    const meterTex = track(createAnalogMeterTexture(label, unit, maxVal, maxAniso));
    const face = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.11, 0.11)),
      track(new THREE.MeshStandardMaterial({ map: meterTex, roughness: 0.35 }))
    );
    face.position.z = 0.008;
    grp.add(face);

    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.125, 0.125, 0.012)), panelDarkTrimMat);
    grp.add(frame);

    // Needle pivot at bottom center of scale
    const needlePivot = new THREE.Group();
    needlePivot.position.set(0, -0.028, 0.013);
    const needle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.005, 0.055, 0.003)),
      track(new THREE.MeshBasicMaterial({ color: 0xdc2626 }))
    );
    needle.position.y = 0.026;
    needlePivot.add(needle);
    // Angle: +0.62 rad (0%) to -0.62 rad (100%)
    needlePivot.rotation.z = THREE.MathUtils.lerp(0.58, -0.58, initialRatio);
    grp.add(needlePivot);

    return { group: grp, needlePivot };
  }

  function buildWallElectricalPanel(
    code: string,
    subtitle: string,
    w: number,
    h: number,
    d: number,
    accentHex = '#06b6d4'
  ) {
    const grp = new THREE.Group();
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), panelMetalMat);
    box.castShadow = true;
    box.receiveShadow = true;
    grp.add(box);

    // Door seam outline
    const doorFace = new THREE.Mesh(
      track(new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.02)),
      panelMetalMat
    );
    doorFace.position.z = d / 2 + 0.006;
    grp.add(doorFace);

    // Label nameplate with vibrant accent
    const lblTex = track(createPanelLabelTexture(code, subtitle, maxAniso, '#0f172a', '#f8fafc', accentHex));
    const lbl = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w * 0.58, 0.082)),
      track(new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.4 }))
    );
    lbl.position.set(0, h / 2 - 0.07, d / 2 + 0.019);
    grp.add(lbl);

    // 4 Analog Meters in top row
    const meterConfigs = [
      ['VOLT R', 'V', '300', 0.73],
      ['VOLT S', 'V', '300', 0.74],
      ['VOLT T', 'V', '300', 0.72],
      ['AMP', 'A', '100', 0.45],
    ];
    meterConfigs.forEach((mc, idx) => {
      const m = createAnalogMeterGroup(mc[0] as string, mc[1] as string, mc[2] as string, mc[3] as number);
      m.group.position.set(-w * 0.31 + idx * (w * 0.205), h / 2 - 0.21, d / 2 + 0.017);
      grp.add(m.group);
    });

    // 3 Pilot Lamps (Red, Yellow, Green)
    const pilots = [
      createPilotLamp(0xef4444, 0xff2222, true),
      createPilotLamp(0xfacc15, 0xf59e0b, true),
      createPilotLamp(0x22c55e, 0x10b981, true),
    ];
    pilots.forEach((p, idx) => {
      p.group.position.set(-0.09 + idx * 0.09, 0.07, d / 2 + 0.018);
      grp.add(p.group);
    });

    // SLD Sticker
    const sldTex = track(createSldDiagramTexture(code, maxAniso));
    const sld = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w * 0.45, h * 0.38)),
      track(new THREE.MeshStandardMaterial({ map: sldTex, roughness: 0.5 }))
    );
    sld.position.set(0, -0.22, d / 2 + 0.018);
    grp.add(sld);

    // Chrome Handle
    const handle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.025, 0.11, 0.035)),
      galvanizedMat
    );
    handle.position.set(w / 2 - 0.07, 0, d / 2 + 0.025);
    grp.add(handle);

    return grp;
  }

  // Left Wall Panels: PP-LIFT 3.Z.1.4 + companion
  const ppLiftPanel = buildWallElectricalPanel('PP-LIFT 3.Z.1.4', 'PANEL LIFT & KORIDOR', 0.85, 1.05, 0.26, '#06b6d4');
  ppLiftPanel.position.set(-4.06, 1.38, 0.75);
  ppLiftPanel.rotation.y = Math.PI / 2;
  scene.add(ppLiftPanel);
  registerInteractive(ppLiftPanel, 'pp_lift', 'Panel PP-LIFT 3.Z.1.4 (Normal)');

  const ppAuxPanel = buildWallElectricalPanel('PP-AC 3.Z.1.2', 'PANEL HVAC TERMINAL', 0.78, 0.98, 0.26, '#38bdf8');
  ppAuxPanel.position.set(-4.06, 1.38, -1.15);
  ppAuxPanel.rotation.y = Math.PI / 2;
  scene.add(ppAuxPanel);

  // Back Wall Panels
  const backPanel1 = buildWallElectricalPanel('MDP-T1.A', 'DISTRIBUSI UTAMA', 0.95, 1.25, 0.28, '#10b981');
  backPanel1.position.set(-2.25, 1.48, -3.44);
  scene.add(backPanel1);

  const backPanel2 = buildWallElectricalPanel('PLC-ELV 1', 'KONTROL OTOMASI', 0.85, 1.15, 0.28, '#a78bfa');
  backPanel2.position.set(-0.55, 1.48, -3.44);
  scene.add(backPanel2);

  // =========================================================
  // 4. HERO FLOOR-STANDING PANEL: SDP-1.Z.1 (OPENABLE + MCB RESET)
  // =========================================================
  const sdpGroup = new THREE.Group();
  sdpGroup.position.set(0.95, 0, -2.45);
  scene.add(sdpGroup);

  const sdpW = 0.96;
  const sdpH = 2.12;
  const sdpD = 0.56;

  // Ground contact shadow
  const sdpShadow = new THREE.Mesh(track(new THREE.PlaneGeometry(1.35, 0.95)), contactShadowMat);
  sdpShadow.rotation.x = -Math.PI / 2;
  sdpShadow.position.y = 0.008;
  sdpGroup.add(sdpShadow);

  // Black base plinth
  const sdpPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(sdpW, 0.12, sdpD)), rackBlackMat);
  sdpPlinth.position.y = 0.06;
  sdpPlinth.castShadow = true;
  sdpPlinth.receiveShadow = true;
  sdpGroup.add(sdpPlinth);

  // Outer hollow shell (Back, Left, Right, Top, Bottom) so interior is visible when door opens
  const shellThickness = 0.035;
  const bodyH = sdpH - 0.12;
  const bodyCenterY = 0.12 + bodyH / 2;

  const sdpBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(sdpW, bodyH, shellThickness)),
    panelMetalMat
  );
  sdpBack.position.set(0, bodyCenterY, -sdpD / 2 + shellThickness / 2);
  sdpBack.castShadow = true;
  sdpBack.receiveShadow = true;
  sdpGroup.add(sdpBack);

  const sdpSideGeo = track(new THREE.BoxGeometry(shellThickness, bodyH, sdpD));
  const sdpLeft = new THREE.Mesh(sdpSideGeo, panelMetalMat);
  sdpLeft.position.set(-sdpW / 2 + shellThickness / 2, bodyCenterY, 0);
  sdpLeft.castShadow = true;
  const sdpRight = new THREE.Mesh(sdpSideGeo, panelMetalMat);
  sdpRight.position.set(sdpW / 2 - shellThickness / 2, bodyCenterY, 0);
  sdpRight.castShadow = true;
  sdpGroup.add(sdpLeft, sdpRight);

  const sdpTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(sdpW, shellThickness, sdpD)),
    panelMetalMat
  );
  sdpTop.position.set(0, sdpH - shellThickness / 2, 0);
  const sdpBottom = new THREE.Mesh(
    track(new THREE.BoxGeometry(sdpW, shellThickness, sdpD)),
    panelMetalMat
  );
  sdpBottom.position.set(0, 0.12 + shellThickness / 2, 0);
  sdpGroup.add(sdpTop, sdpBottom);

  // Interior Mounting Backplate (Gray Galvanized Chassis + Slotted PVC Ducts + Schneider MCCBs + DIN MCBs)
  const backplate = new THREE.Mesh(
    track(new THREE.BoxGeometry(sdpW - 0.1, bodyH - 0.14, 0.02)),
    track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55, metalness: 0.28 }))
  );
  backplate.position.set(0, bodyCenterY, -sdpD / 2 + 0.055);
  sdpGroup.add(backplate);

  const ductMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 }));
  const dinRailMat = track(new THREE.MeshStandardMaterial({ color: 0xb8a369, roughness: 0.35, metalness: 0.72 }));
  const mcbWhiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42 }));
  const mcbGreenAccentMat = track(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.38 }));
  const mccbBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.45, metalness: 0.25 }));

  // Gray slotted PVC wiring ducts framing the interior
  const ductPositions: Array<[number, number, number, number]> = [
    [0, bodyCenterY + 0.04, sdpW - 0.14, 0.045], // Mid divider duct
    [0, bodyCenterY - 0.34, sdpW - 0.14, 0.045], // Lower divider duct
    [0, bodyCenterY - 0.66, sdpW - 0.14, 0.04],  // Bottom duct above terminals
    [-0.02, bodyCenterY + 0.52, 0.042, 0.68],    // Vertical center-right duct
    [0.37, bodyCenterY + 0.52, 0.036, 0.68],     // Vertical far-right duct
  ];
  ductPositions.forEach(([dx, dy, dw, dh]) => {
    const duct = new THREE.Mesh(track(new THREE.BoxGeometry(dw, dh, 0.048)), ductMat);
    duct.position.set(dx, dy, -sdpD / 2 + 0.088);
    sdpGroup.add(duct);
  });

  // Left Large Schneider Compact NSX MCCB (Main Incoming - non-fault)
  const mccbLeftGrp = new THREE.Group();
  mccbLeftGrp.position.set(-0.27, bodyCenterY + 0.54, -sdpD / 2 + 0.105);
  sdpGroup.add(mccbLeftGrp);
  const mccbLeftBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.27, 0.085)), mccbBodyMat);
  const mccbLeftToggle = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.05, 0.06, 0.03)),
    track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 }))
  );
  mccbLeftToggle.position.set(0, 0.01, 0.05);
  const mccbLeftSticker = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.12, 0.035)),
    track(new THREE.MeshStandardMaterial({ map: track(createEquipmentStripTexture(['SCHNEIDER', 'NSX160'], maxAniso, '#dcfce7')), roughness: 0.4 }))
  );
  mccbLeftSticker.position.set(0, 0.08, 0.044);
  mccbLeftGrp.add(mccbLeftBody, mccbLeftToggle, mccbLeftSticker);

  // Curved thick R/Y/B/N feeder cables feeding top & bottom of both MCCBs
  const feederCols = [0xef4444, 0xfacc15, 0x2563eb, 0x111827];
  [-0.27, -0.09].forEach((cx) => {
    feederCols.forEach((col, i) => {
      const fMat = track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 }));
      const ox = cx - 0.054 + i * 0.036;
      const topCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ox, bodyCenterY + 0.67, -sdpD / 2 + 0.095),
        new THREE.Vector3(ox, bodyCenterY + 0.80, -sdpD / 2 + 0.105),
        new THREE.Vector3(ox - 0.04, bodyCenterY + 0.87, -sdpD / 2 + 0.085),
      ]);
      sdpGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(topCurve, 10, 0.0085, 6, false)), fMat));

      const botCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ox, bodyCenterY + 0.40, -sdpD / 2 + 0.095),
        new THREE.Vector3(ox, bodyCenterY + 0.25, -sdpD / 2 + 0.085),
        new THREE.Vector3(ox, bodyCenterY + 0.10, -sdpD / 2 + 0.075),
      ]);
      sdpGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(botCurve, 8, 0.008, 6, false)), fMat));
    });
  });

  // Top-right & lower 3 rows of DIN-rail Schneider white/green MCB banks
  const dinRowConfigs: Array<{ x: number; y: number; count: number; w: number; labels: string[] }> = [
    { x: 0.175, y: bodyCenterY + 0.62, count: 6, w: 0.30, labels: ['PP-LIFT', 'AC-1', 'VVR'] },
    { x: 0.175, y: bodyCenterY + 0.32, count: 6, w: 0.30, labels: ['PAS', 'FIDS', 'CCTV'] },
    { x: 0.0, y: bodyCenterY - 0.14, count: 14, w: 0.72, labels: ['PP-LIFT', 'AC-1', 'AC-2', 'VVR', 'PAS', 'FIDS'] },
    { x: 0.0, y: bodyCenterY - 0.50, count: 14, w: 0.72, labels: ['LIGHT-A', 'GATE-1', 'BAGGAGE', 'CHILLER', 'AUX'] },
  ];
  dinRowConfigs.forEach((row) => {
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(row.w + 0.04, 0.032, 0.012)), dinRailMat);
    rail.position.set(row.x, row.y, -sdpD / 2 + 0.07);
    sdpGroup.add(rail);

    const lblStrip = new THREE.Mesh(
      track(new THREE.PlaneGeometry(row.w, 0.024)),
      track(new THREE.MeshStandardMaterial({ map: track(createEquipmentStripTexture(row.labels, maxAniso)), roughness: 0.45 }))
    );
    lblStrip.position.set(row.x, row.y + 0.078, -sdpD / 2 + 0.114);
    sdpGroup.add(lblStrip);

    const stepX = (row.w - 0.03) / row.count;
    for (let m = 0; m < row.count; m++) {
      const mx = row.x - (row.w - 0.03) / 2 + stepX * (m + 0.5);
      const unit = new THREE.Mesh(track(new THREE.BoxGeometry(stepX * 0.86, 0.095, 0.062)), mcbWhiteMat);
      unit.position.set(mx, row.y, -sdpD / 2 + 0.105);
      sdpGroup.add(unit);

      const tog = new THREE.Mesh(
        track(new THREE.BoxGeometry(stepX * 0.55, 0.018, 0.022)),
        m === 0 ? mccbBodyMat : mcbGreenAccentMat
      );
      tog.position.set(mx, row.y - 0.005, -sdpD / 2 + 0.142);
      sdpGroup.add(tog);
    }
  });

  // Bottom DIN-Rail Screw Terminal Strip inside SDP
  const botRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.034, 0.014)), dinRailMat);
  botRail.position.set(0, bodyCenterY - 0.80, -sdpD / 2 + 0.07);
  sdpGroup.add(botRail);
  for (let t = 0; t < 18; t++) {
    const tb = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.026, 0.055, 0.045)),
      t < 4 ? mccbBodyMat : track(new THREE.MeshStandardMaterial({ color: t % 3 === 0 ? 0xfacc15 : 0xe2e8f0, roughness: 0.5 }))
    );
    tb.position.set(-0.32 + t * 0.036, bodyCenterY - 0.80, -sdpD / 2 + 0.095);
    sdpGroup.add(tb);
  }

  // Main MCCB Phase R Breaker Block (clickable reset! Positioned at upper-left-center matching Photo 2)
  const mcbGroup = new THREE.Group();
  mcbGroup.position.set(-0.09, bodyCenterY + 0.54, -sdpD / 2 + 0.105);
  sdpGroup.add(mcbGroup);

  const mcbBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.18, 0.27, 0.085)),
    mccbBodyMat
  );
  mcbGroup.add(mcbBody);

  const mcbLblTex = track(createPanelLabelTexture('MCB FASA R', 'KLIK RESET', maxAniso, '#0f172a', '#f8fafc', '#ef4444'));
  const mcbLbl = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.155, 0.048)),
    track(new THREE.MeshStandardMaterial({ map: mcbLblTex, roughness: 0.4 }))
  );
  mcbLbl.position.set(0, 0.095, 0.045);
  mcbGroup.add(mcbLbl);

  const mcbStatusMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x10b981,
      emissiveIntensity: 1.8,
      roughness: 0.3,
    })
  );
  const mcbStatusLed = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.02, 0.018)), mcbStatusMat);
  mcbStatusLed.position.set(0, 0.04, 0.044);
  mcbGroup.add(mcbStatusLed);

  const mcbLeverMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35, metalness: 0.2 })
  );
  const mcbLeverPivot = new THREE.Group();
  mcbLeverPivot.position.set(0, -0.03, 0.045);
  const mcbLever = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.03, 0.055)), mcbLeverMat);
  mcbLever.position.z = 0.028;
  mcbLeverPivot.add(mcbLever);
  mcbLeverPivot.rotation.x = -0.45; // UP = ON
  mcbGroup.add(mcbLeverPivot);

  // Invisible larger hitbox around MCB so clicking is easy
  const mcbHitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.24, 0.32, 0.14)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  mcbGroup.add(mcbHitbox);
  registerInteractive(mcbHitbox, 'sdp_mcb_reset', 'MCB Fasa R · Reset Breaker SDP-1.Z.1');

  // Hinged Front Door for SDP-1.Z.1
  const sdpDoorPivot = new THREE.Group();
  sdpDoorPivot.position.set(-sdpW / 2 + 0.02, bodyCenterY, sdpD / 2);
  sdpGroup.add(sdpDoorPivot);

  const sdpDoorPanel = new THREE.Mesh(
    track(new THREE.BoxGeometry(sdpW - 0.04, bodyH - 0.04, 0.03)),
    panelMetalMat
  );
  sdpDoorPanel.position.set((sdpW - 0.04) / 2, 0, 0);
  sdpDoorPanel.castShadow = true;
  sdpDoorPivot.add(sdpDoorPanel);

  // SDP Nameplate (Vibrant Amber accent)
  const sdpLblTex = track(createPanelLabelTexture('SDP-1.Z.1', 'SUB DISTRIBUTION PANEL', maxAniso, '#0f172a', '#f8fafc', '#f59e0b'));
  const sdpLbl = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.64, 0.115)),
    track(new THREE.MeshStandardMaterial({ map: sdpLblTex, roughness: 0.35 }))
  );
  sdpLbl.position.set((sdpW - 0.04) / 2, bodyH / 2 - 0.13, 0.018);
  sdpDoorPivot.add(sdpLbl);

  // SDP 3 Pilot Lamps (Red=Phase R, Yellow=Phase S, Green=Phase T)
  const sdpPilotR = createPilotLamp(0xef4444, 0xff2222, true);
  const sdpPilotS = createPilotLamp(0xfacc15, 0xf59e0b, true);
  const sdpPilotT = createPilotLamp(0x22c55e, 0x10b981, true);
  [sdpPilotR, sdpPilotS, sdpPilotT].forEach((p, idx) => {
    p.group.position.set((sdpW - 0.04) / 2 - 0.16 + idx * 0.16, bodyH / 2 - 0.28, 0.02);
    sdpDoorPivot.add(p.group);
  });

  // SDP 4 Analog Meters
  const sdpMeterR = createAnalogMeterGroup('FASA R', 'V', '300', 0.73);
  const sdpMeterS = createAnalogMeterGroup('FASA S', 'V', '300', 0.74);
  const sdpMeterT = createAnalogMeterGroup('FASA T', 'V', '300', 0.72);
  const sdpMeterA = createAnalogMeterGroup('LOAD', 'A', '100', 0.48);
  [sdpMeterR, sdpMeterS, sdpMeterT, sdpMeterA].forEach((m, idx) => {
    m.group.position.set((sdpW - 0.04) / 2 - 0.27 + idx * 0.18, bodyH / 2 - 0.45, 0.02);
    sdpDoorPivot.add(m.group);
  });

  // SDP Single Line Diagram Sticker (Front & Inner Door Pocket)
  const sdpSldTex = track(createSldDiagramTexture('SDP-1.Z.1', maxAniso));
  const sdpSldMat = track(new THREE.MeshStandardMaterial({ map: sdpSldTex, roughness: 0.48 }));
  const sdpSld = new THREE.Mesh(track(new THREE.PlaneGeometry(0.46, 0.62)), sdpSldMat);
  sdpSld.position.set((sdpW - 0.04) / 2, -0.18, 0.018);
  sdpDoorPivot.add(sdpSld);

  // Inner Door Face Details (Pilot lamp rear sockets, R/Y/B door harness, corrugated conduit, SLD pocket, earth strap)
  const sdpSldInner = new THREE.Mesh(track(new THREE.PlaneGeometry(0.44, 0.56)), sdpSldMat);
  sdpSldInner.position.set((sdpW - 0.04) / 2, -0.22, -0.017);
  sdpSldInner.rotation.y = Math.PI;
  sdpDoorPivot.add(sdpSldInner);

  const socketMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
  [0, 1, 2].forEach((idx) => {
    const sock = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.035, 10)), socketMat);
    sock.rotation.x = Math.PI / 2;
    sock.position.set((sdpW - 0.04) / 2 - 0.16 + idx * 0.16, bodyH / 2 - 0.28, -0.032);
    sdpDoorPivot.add(sock);
  });

  // Corrugated gray conduit bridging from door back toward left hinge wall
  const doorConduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.56, bodyH / 2 - 0.36, -0.045),
    new THREE.Vector3(0.24, bodyH / 2 - 0.36, -0.055),
    new THREE.Vector3(0.04, bodyH / 2 - 0.42, -0.11),
  ]);
  sdpDoorPivot.add(
    new THREE.Mesh(
      track(new THREE.TubeGeometry(doorConduitCurve, 14, 0.018, 8, false)),
      track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 }))
    )
  );
  // R/Y/B door wires
  [0xef4444, 0xfacc15, 0x2563eb].forEach((col, i) => {
    const wC = new THREE.CatmullRomCurve3([
      new THREE.Vector3((sdpW - 0.04) / 2 - 0.16 + i * 0.16, bodyH / 2 - 0.28, -0.045),
      new THREE.Vector3(0.45, bodyH / 2 - 0.36, -0.048),
      new THREE.Vector3(0.42, bodyH / 2 - 0.47, -0.045),
    ]);
    sdpDoorPivot.add(
      new THREE.Mesh(
        track(new THREE.TubeGeometry(wC, 10, 0.005, 6, false)),
        track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }))
      )
    );
  });
  // Door yellow-green earth wire
  const sdpEarthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, -bodyH / 2 + 0.16, -0.025),
    new THREE.Vector3(0.09, -bodyH / 2 + 0.26, -0.09),
    new THREE.Vector3(0.02, -bodyH / 2 + 0.22, -0.18),
  ]);
  sdpDoorPivot.add(
    new THREE.Mesh(
      track(new THREE.TubeGeometry(sdpEarthCurve, 10, 0.005, 6, false)),
      track(new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.45 }))
    )
  );

  // Yellow High Voltage Triangle Decal (Front & Inner)
  const hvTex = track(createHighVoltageSignTexture(maxAniso));
  const hvMat = track(new THREE.MeshStandardMaterial({ map: hvTex, transparent: true, roughness: 0.35 }));
  const hvDecal = new THREE.Mesh(track(new THREE.PlaneGeometry(0.14, 0.14)), hvMat);
  hvDecal.position.set(0.14, -0.68, 0.019);
  sdpDoorPivot.add(hvDecal);

  const hvDecalInner = new THREE.Mesh(track(new THREE.PlaneGeometry(0.11, 0.11)), hvMat);
  hvDecalInner.position.set(0.12, -0.78, -0.017);
  hvDecalInner.rotation.y = Math.PI;
  sdpDoorPivot.add(hvDecalInner);

  // SDP Door Handle
  const sdpHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.14, 0.04)), galvanizedMat);
  sdpHandle.position.set(sdpW - 0.12, -0.05, 0.03);
  sdpDoorPivot.add(sdpHandle);

  registerInteractive(sdpDoorPanel, 'sdp_door', 'Panel SDP-1.Z.1 (Klik buka/tutup pintu)');

  // =========================================================
  // 5. WALL SIGNS & RED APAR FIRE EXTINGUISHER
  // =========================================================
  const warningSignTex = track(createWallSignTexture('warning', maxAniso));
  const warningSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.44, 0.28)),
    track(new THREE.MeshStandardMaterial({ map: warningSignTex, roughness: 0.4 }))
  );
  warningSign.position.set(2.40, 2.15, -2.18);
  scene.add(warningSign);

  const aparSignTex = track(createWallSignTexture('apar', maxAniso));
  const aparSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.30, 0.30)),
    track(new THREE.MeshStandardMaterial({ map: aparSignTex, transparent: true, roughness: 0.4 }))
  );
  aparSign.position.set(2.40, 1.58, -2.18);
  scene.add(aparSign);

  // 3D Composite Red APAR Fire Extinguisher
  const aparGroup = new THREE.Group();
  aparGroup.position.set(2.40, 0.72, -2.07);
  scene.add(aparGroup);

  const aparRedMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.9,
    })
  );
  const aparTank = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.095, 0.46, 20)),
    aparRedMat
  );
  const aparDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.095, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    aparRedMat
  );
  aparDome.position.y = 0.23;
  const aparBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.098, 0.098, 0.03, 20)),
    rackBlackMat
  );
  aparBase.position.y = -0.23;
  const aparValve = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.024, 0.028, 0.07, 12)),
    panelDarkTrimMat
  );
  aparValve.position.y = 0.34;
  const aparHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.02, 0.02)), rackBlackMat);
  aparHandle.position.set(0.04, 0.38, 0);
  const aparHoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.03, 0.34, 0.02),
    new THREE.Vector3(-0.12, 0.24, 0.05),
    new THREE.Vector3(-0.12, 0.0, 0.04),
  ]);
  const aparHose = new THREE.Mesh(
    track(new THREE.TubeGeometry(aparHoseCurve, 12, 0.012, 8, false)),
    rackBlackMat
  );
  aparGroup.add(aparTank, aparDome, aparBase, aparValve, aparHandle, aparHose);
  registerInteractive(aparGroup, 'apar', 'Tabung APAR CO2/Dry Chemical (Siaga)');

  // =========================================================
  // 6. RIGHT WALL: JUNCTION BOX (4x12-PIN TERMINAL BLOCKS + WIRES)
  // =========================================================
  const jboxGroup = new THREE.Group();
  jboxGroup.position.set(4.04, 1.52, -0.45);
  jboxGroup.rotation.y = -Math.PI / 2; // Front faces -X into the room
  scene.add(jboxGroup);

  const jbW = 0.84;
  const jbH = 0.96;
  const jbD = 0.26;
  const jbWall = 0.025;

  const jbBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(jbW, jbH, jbWall)),
    panelMetalMat
  );
  jbBack.position.z = -jbD / 2;
  jboxGroup.add(jbBack);

  const jbSideGeo = track(new THREE.BoxGeometry(jbWall, jbH, jbD));
  const jbLeft = new THREE.Mesh(jbSideGeo, panelMetalMat);
  jbLeft.position.x = -jbW / 2 + jbWall / 2;
  const jbRight = new THREE.Mesh(jbSideGeo, panelMetalMat);
  jbRight.position.x = jbW / 2 - jbWall / 2;
  const jbTop = new THREE.Mesh(track(new THREE.BoxGeometry(jbW, jbWall, jbD)), panelMetalMat);
  jbTop.position.y = jbH / 2 - jbWall / 2;
  const jbBot = new THREE.Mesh(track(new THREE.BoxGeometry(jbW, jbWall, jbD)), panelMetalMat);
  jbBot.position.y = -jbH / 2 + jbWall / 2;
  jboxGroup.add(jbLeft, jbRight, jbTop, jbBot);

  // Backplate inside Junction Box (galvanized aluminum sheet)
  const jbPlate = new THREE.Mesh(
    track(new THREE.BoxGeometry(jbW - 0.08, jbH - 0.08, 0.015)),
    track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5, metalness: 0.35 }))
  );
  jbPlate.position.z = -jbD / 2 + 0.025;
  jboxGroup.add(jbPlate);

  // Gray cable glands along top and bottom walls
  const glandMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 }));
  [-0.25, -0.11, 0.11, 0.25].forEach((gx) => {
    const topGland = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.026, 0.045, 10)), glandMat);
    topGland.position.set(gx, jbH / 2 - 0.02, -0.04);
    jboxGroup.add(topGland);
  });
  [-0.25, -0.11, 0.25].forEach((gx) => {
    const botGland = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.026, 0.045, 10)), glandMat);
    botGland.position.set(gx, -jbH / 2 + 0.02, -0.04);
    jboxGroup.add(botGland);
  });

  // Junction Box Label on top rim
  const jbLblTex = track(createPanelLabelTexture('JUNCTION BOX PAS', '4 KOLOM VERTIKAL · 48 PIN', maxAniso));
  const jbLbl = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.56, 0.085)),
    track(new THREE.MeshStandardMaterial({ map: jbLblTex, roughness: 0.4 }))
  );
  jbLbl.position.set(0, jbH / 2 + 0.065, -0.05);
  jboxGroup.add(jbLbl);

  // 4 Vertical Terminal Block Columns (Left 2: Black barrier strips; Right 2: Beige modular DIN blocks)
  const pinMeshes: THREE.Mesh[] = [];
  const pinMaterials: THREE.MeshStandardMaterial[] = [];
  const FAULTY_PIN_INDEX = 18; // Column 2 (index 1), Pin 7 (index 6) -> 12 + 6 = 18

  const wireBlueMat = track(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }));
  const wireBrownMat = track(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45 }));
  const wireEarthMat = track(new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.45 }));
  const wireOrangeMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));
  const wireGrayMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55 }));
  const ferruleRedMat = track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
  const ferruleBlueMat = track(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 }));
  const sleeveWhiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
  const blackBlockMat = track(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.52 }));
  const beigeBlockMat = track(new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.55 }));

  const zoneConfigs = [
    { name: 'ZONA 1 · CHECK-IN', bg: '#a5f3fc', border: '#0891b2' },
    { name: 'ZONA 2 · GATE A1-A4', bg: '#fde68a', border: '#d97706' },
    { name: 'ZONA 3 · ARRIVAL', bg: '#a7f3d0', border: '#059669' },
    { name: 'ZONA 4 · LOUNGE VIP', bg: '#ddd6fe', border: '#7c3aed' },
  ];
  const zoneNames = zoneConfigs.map((z) => z.name);

  const colPositionsX = [-0.26, -0.09, 0.09, 0.26];
  const pinStartY = 0.255;
  const pinStepY = 0.043;

  for (let b = 0; b < 4; b++) {
    const bx = colPositionsX[b];

    // Gold/brass vertical DIN rail behind each column
    const vRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.58, 0.012)), dinRailMat);
    vRail.position.set(bx, 0.02, -jbD / 2 + 0.038);
    jboxGroup.add(vRail);

    // Terminal block housing (Left 2 black barrier strips, Right 2 beige DIN modular strips)
    const tbBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.068, 0.54, 0.042)),
      b < 2 ? blackBlockMat : beigeBlockMat
    );
    tbBase.position.set(bx, 0.02, -jbD / 2 + 0.06);
    jboxGroup.add(tbBase);

    // Zone marker tag at top of each vertical column
    const zmTex = track(
      createZoneMarkerTexture(zoneConfigs[b].name, maxAniso, zoneConfigs[b].bg, zoneConfigs[b].border)
    );
    const zm = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.155, 0.038)),
      track(new THREE.MeshStandardMaterial({ map: zmTex, roughness: 0.4 }))
    );
    zm.position.set(bx, 0.34, -jbD / 2 + 0.038);
    jboxGroup.add(zm);

    // 12 vertical metallic screw pins per column
    for (let p = 0; p < 12; p++) {
      const globalPinIdx = b * 12 + p;
      const py = pinStartY - p * pinStepY;
      const pinMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xd4d4d8,
          roughness: 0.25,
          metalness: 0.85,
          emissive: 0x000000,
          emissiveIntensity: 0,
        })
      );
      const pin = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.0105, 0.0105, 0.03, 10)),
        pinMat
      );
      pin.rotation.x = Math.PI / 2;
      pin.position.set(bx, py, -jbD / 2 + 0.082);
      jboxGroup.add(pin);

      pinMeshes.push(pin);
      pinMaterials.push(pinMat);
      registerInteractive(
        pin,
        'terminal_pin',
        `Kolom ${b + 1} · Pin ${p + 1} (${zoneNames[b]})`,
        { pinIndex: globalPinIdx, isFaultyPin: globalPinIdx === FAULTY_PIN_INDEX }
      );

      // Red & Blue crimp ferrules + white numbered cable sleeves on left & right of terminal pin
      [-1, 1].forEach((side) => {
        const ferrule = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.0045, 0.0045, 0.016, 6)),
          (p + (side > 0 ? 1 : 0)) % 2 === 0 ? ferruleRedMat : ferruleBlueMat
        );
        ferrule.rotation.z = Math.PI / 2;
        ferrule.position.set(bx + side * 0.04, py, -jbD / 2 + 0.068);
        jboxGroup.add(ferrule);

        const sleeve = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.005, 0.005, 0.018, 6)),
          sleeveWhiteMat
        );
        sleeve.rotation.z = Math.PI / 2;
        sleeve.position.set(bx + side * 0.056, py, -jbD / 2 + 0.065);
        jboxGroup.add(sleeve);
      });

      // Gray/colored bundled harness wires flowing from pins up to top cable glands
      if (p % 2 === 0) {
        const side = p % 4 === 0 ? -1 : 1;
        const wCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx + side * 0.065, py, -jbD / 2 + 0.064),
          new THREE.Vector3(bx + side * 0.072, py + 0.05, -jbD / 2 + 0.052),
          new THREE.Vector3(bx + (b < 2 ? -0.02 : 0.02), jbH / 2 - 0.05, -0.04),
        ]);
        jboxGroup.add(
          new THREE.Mesh(
            track(new THREE.TubeGeometry(wCurve, 10, 0.004, 6, false)),
            p % 6 === 0 ? wireBlueMat : wireGrayMat
          )
        );
      }
    }
  }

  // Solid Brass Grounding Busbar at bottom of Junction Box with yellow-green earth wires
  const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.85 }));
  const earthBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.028, 0.024)), brassMat);
  earthBar.position.set(0, -0.32, -jbD / 2 + 0.052);
  jboxGroup.add(earthBar);
  for (let e = 0; e < 8; e++) {
    const screw = new THREE.Mesh(track(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 8)), galvanizedMat);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(-0.18 + e * 0.052, -0.32, -jbD / 2 + 0.066);
    jboxGroup.add(screw);
  }
  [-0.14, -0.04, 0.12].forEach((ex, idx) => {
    const ebCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ex, -0.33, -jbD / 2 + 0.055),
      new THREE.Vector3(ex + 0.04, -0.39, -jbD / 2 + 0.05),
      new THREE.Vector3(idx < 2 ? -0.24 : 0.24, -jbH / 2 + 0.04, -0.04),
    ]);
    jboxGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(ebCurve, 10, 0.0045, 6, false)), wireEarthMat));
  });

  // Transparent Hinged Door for Junction Box + Phoenix Contact badge + Yellow-Green Earth Strap
  const junctionDoorPivot = new THREE.Group();
  junctionDoorPivot.position.set(-jbW / 2 + 0.01, 0, jbD / 2);
  jboxGroup.add(junctionDoorPivot);

  const jdFrameMat = panelMetalMat;
  const jdGlass = new THREE.Mesh(
    track(new THREE.BoxGeometry(jbW - 0.09, jbH - 0.09, 0.012)),
    junctionGlassMat
  );
  jdGlass.position.set((jbW - 0.02) / 2, 0, 0);
  jdGlass.renderOrder = 5;
  junctionDoorPivot.add(jdGlass);

  // Frame rails around glass
  const railH = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, jbH - 0.02, 0.025)), jdFrameMat);
  const railL = railH.clone();
  railL.position.set(0.022, 0, 0);
  const railR = railH.clone();
  railR.position.set(jbW - 0.042, 0, 0);
  const railTop = new THREE.Mesh(track(new THREE.BoxGeometry(jbW - 0.02, 0.045, 0.025)), jdFrameMat);
  railTop.position.set((jbW - 0.02) / 2, jbH / 2 - 0.032, 0);
  const railBot = railTop.clone();
  railBot.position.y = -jbH / 2 + 0.032;
  const jbHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.025, 0.09, 0.032)), galvanizedMat);
  jbHandle.position.set(jbW - 0.055, 0, 0.02);

  // Door grounding strap + Phoenix Contact badge on inner door corner
  const jbDoorEarth = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, -jbH / 2 + 0.14, -0.02),
    new THREE.Vector3(0.08, -jbH / 2 + 0.22, -0.07),
    new THREE.Vector3(0.03, -jbH / 2 + 0.18, -0.15),
  ]);
  const jbEarthMesh = new THREE.Mesh(track(new THREE.TubeGeometry(jbDoorEarth, 8, 0.0045, 6, false)), wireEarthMat);
  const phoenixBadge = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.14, 0.04)),
    track(new THREE.MeshStandardMaterial({ map: track(createEquipmentStripTexture(['PHOENIX CONTACT'], maxAniso)), roughness: 0.4 }))
  );
  phoenixBadge.position.set(0.12, jbH / 2 - 0.08, -0.016);
  phoenixBadge.rotation.y = Math.PI;
  junctionDoorPivot.add(railL, railR, railTop, railBot, jbHandle, jbEarthMesh, phoenixBadge);

  registerInteractive(jdGlass, 'junction_door', 'Pintu Junction Box (Klik buka/tutup)');
  registerInteractive(railL, 'junction_door', 'Pintu Junction Box (Klik buka/tutup)');
  registerInteractive(railR, 'junction_door', 'Pintu Junction Box (Klik buka/tutup)');

  // =========================================================
  // 7. FRONT-RIGHT CORNER: 19-INCH RACK PAS ("RACK PAS A LT. 1 TU")
  // =========================================================
  const rackGroup = new THREE.Group();
  rackGroup.position.set(2.85, 0, 1.35);
  rackGroup.rotation.y = -0.45;
  scene.add(rackGroup);

  const rkW = 0.84;
  const rkH = 2.08;
  const rkD = 0.86;

  // Contact shadow
  const rkShadow = new THREE.Mesh(track(new THREE.PlaneGeometry(1.2, 1.2)), contactShadowMat);
  rkShadow.rotation.x = -Math.PI / 2;
  rkShadow.position.y = 0.008;
  rackGroup.add(rkShadow);

  // Outer rack frame (back, sides, top, bottom)
  const rkBack = new THREE.Mesh(track(new THREE.BoxGeometry(rkW, rkH, 0.04)), rackBlackMat);
  rkBack.position.set(0, rkH / 2, -rkD / 2 + 0.02);
  rkBack.castShadow = true;
  const rkLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, rkH, rkD)), rackBlackMat);
  rkLeft.position.set(-rkW / 2 + 0.02, rkH / 2, 0);
  rkLeft.castShadow = true;
  const rkRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, rkH, rkD)), rackBlackMat);
  rkRight.position.set(rkW / 2 - 0.02, rkH / 2, 0);
  rkRight.castShadow = true;
  const rkTop = new THREE.Mesh(track(new THREE.BoxGeometry(rkW, 0.05, rkD)), rackBlackMat);
  rkTop.position.set(0, rkH - 0.025, 0);
  const rkBot = new THREE.Mesh(track(new THREE.BoxGeometry(rkW, 0.06, rkD)), rackBlackMat);
  rkBot.position.set(0, 0.03, 0);
  rackGroup.add(rkBack, rkLeft, rkRight, rkTop, rkBot);

  // Bright Yellow Top Header Tag: "RACK PAS A LT. 1 TU" (Matching Photo 3)
  const rackLblTex = track(createYellowRackTagTexture('RACK PAS A LT. 1 TU', maxAniso));
  const rackLbl = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.46, 0.055)),
    track(new THREE.MeshStandardMaterial({ map: rackLblTex, roughness: 0.35 }))
  );
  rackLbl.position.set(0, rkH - 0.032, rkD / 2 + 0.004);
  rackGroup.add(rackLbl);

  // Clear Glass Front Door (subtle reflection so internal Bosch/Cisco/FO details shine)
  const rackClearGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.25,
      depthWrite: false,
    })
  );
  const rackDoorGlass = new THREE.Mesh(
    track(new THREE.BoxGeometry(rkW - 0.14, rkH - 0.20, 0.012)),
    rackClearGlassMat
  );
  rackDoorGlass.position.set(0, rkH / 2 - 0.03, rkD / 2 - 0.012);
  rackDoorGlass.renderOrder = 6;
  rackGroup.add(rackDoorGlass);

  // Front vertical mounting rails
  const trimL = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, rkH - 0.1, 0.03)), rackBlackMat);
  trimL.position.set(-rkW / 2 + 0.048, rkH / 2 - 0.03, rkD / 2 - 0.01);
  const trimR = trimL.clone();
  trimR.position.x = rkW / 2 - 0.048;
  rackGroup.add(trimL, trimR);

  // Internal 19" Units
  const unitW = 0.64;
  const unitD = 0.62;
  const unitZ = 0.05;
  const unitFaceMat = track(
    new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.42, metalness: 0.62 })
  );
  const ciscoSlateMat = track(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.45 })
  );
  const ventGrillMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
  );
  const boschBadgeMat = track(
    new THREE.MeshStandardMaterial({
      map: track(createEquipmentStripTexture(['BOSCH'], maxAniso, '#e2e8f0')),
      roughness: 0.4,
    })
  );

  // 1) Bosch Praesideo Network Controller (y = 1.88)
  const controllerGrp = new THREE.Group();
  controllerGrp.position.set(0, 1.88, unitZ);
  rackGroup.add(controllerGrp);
  controllerGrp.add(new THREE.Mesh(track(new THREE.BoxGeometry(unitW, 0.125, unitD)), unitFaceMat));

  // Left/right vent grilles + Bosch badge
  [-0.26, 0.27].forEach((vx) => {
    const v = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.095, 0.006)), ventGrillMat);
    v.position.set(vx, 0, unitD / 2 + 0.003);
    controllerGrp.add(v);
  });
  const ctrlBrand = new THREE.Mesh(track(new THREE.PlaneGeometry(0.09, 0.022)), boschBadgeMat);
  ctrlBrand.position.set(-0.16, 0.036, unitD / 2 + 0.004);
  controllerGrp.add(ctrlBrand);

  // Vertical LED column left of LCD
  [0xf97316, 0xfacc15, 0x22c55e, 0x22c55e].forEach((col, i) => {
    const led = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.0055, 6, 6)),
      track(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.2 }))
    );
    led.position.set(-0.08, 0.024 - i * 0.016, unitD / 2 + 0.004);
    controllerGrp.add(led);
  });

  // Glowing orange backlit LCD + rotary encoder knob + power button
  const lcdNormalTex = track(createLcdDisplayTexture('PAS CTRL · NORMAL', '7 AMP ONLINE · 22.5C', maxAniso, false));
  const lcdFaultTex = track(createLcdDisplayTexture('ALARM: FAULT LINE', 'AMP #3 SHORT CIRCUIT', maxAniso, true));
  const lcdMat = track(
    new THREE.MeshStandardMaterial({
      map: lcdNormalTex,
      emissiveMap: lcdNormalTex,
      emissive: 0xffa500,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    })
  );
  const lcdMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.18, 0.065)), lcdMat);
  lcdMesh.position.set(0.03, 0, unitD / 2 + 0.004);
  controllerGrp.add(lcdMesh);

  const rotaryKnob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12)), rackBlackMat);
  rotaryKnob.rotation.x = Math.PI / 2;
  rotaryKnob.position.set(0.16, 0, unitD / 2 + 0.01);
  controllerGrp.add(rotaryKnob);

  // 2) Cisco Catalyst Switch (y = 1.72)
  const switchGrp = new THREE.Group();
  switchGrp.position.set(0, 1.72, unitZ);
  rackGroup.add(switchGrp);
  switchGrp.add(new THREE.Mesh(track(new THREE.BoxGeometry(unitW, 0.085, unitD)), ciscoSlateMat));

  const ciscoTag = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.09, 0.024)),
    track(new THREE.MeshStandardMaterial({ map: track(createEquipmentStripTexture(['CISCO'], maxAniso)), roughness: 0.4 }))
  );
  ciscoTag.position.set(-0.24, 0.018, unitD / 2 + 0.004);
  switchGrp.add(ciscoTag);

  // SYST/STAT/SPEED/PoE green LEDs + 24 RJ45 port bank
  for (let l = 0; l < 4; l++) {
    const sysLed = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.012, 0.008, 0.006)),
      track(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.3 }))
    );
    sysLed.position.set(-0.22, -0.018 + l * 0.012, unitD / 2 + 0.004);
    switchGrp.add(sysLed);
  }
  const portBlock = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.052, 0.008)), ventGrillMat);
  portBlock.position.set(0.11, -0.004, unitD / 2 + 0.003);
  switchGrp.add(portBlock);
  for (let p = 0; p < 12; p++) {
    const portLed = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.012, 0.008, 0.008)),
      track(
        new THREE.MeshStandardMaterial({
          color: p % 4 === 2 ? 0xf59e0b : 0x22c55e,
          emissive: p % 4 === 2 ? 0xf59e0b : 0x22c55e,
          emissiveIntensity: 2.2,
        })
      )
    );
    portLed.position.set(-0.02 + p * 0.024, 0.026, unitD / 2 + 0.004);
    switchGrp.add(portLed);
  }

  // Blue & Yellow Cat6 patch cords curving from Cisco switch through D-rings
  const yellowPatchMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 }));
  [
    { x: 0.01, mat: wireBlueMat, endX: -0.28 },
    { x: 0.05, mat: wireBlueMat, endX: -0.27 },
    { x: 0.14, mat: yellowPatchMat, endX: 0.27 },
    { x: 0.21, mat: yellowPatchMat, endX: 0.28 },
  ].forEach((pc) => {
    const patchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pc.x, -0.01, unitD / 2 + 0.006),
      new THREE.Vector3(pc.x + (pc.endX < 0 ? -0.06 : 0.05), -0.048, unitD / 2 + 0.055),
      new THREE.Vector3(pc.endX, -0.065, unitD / 2 + 0.02),
    ]);
    switchGrp.add(new THREE.Mesh(track(new THREE.TubeGeometry(patchCurve, 10, 0.005, 6, false)), pc.mat));
  });

  // 3) FO BACKBONE - PAS Fiber Optic Panel (y = 1.59)
  const foGrp = new THREE.Group();
  foGrp.position.set(0, 1.59, unitZ);
  rackGroup.add(foGrp);
  foGrp.add(new THREE.Mesh(track(new THREE.BoxGeometry(unitW, 0.075, unitD)), rackBlackMat));
  const foLabel = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.22, 0.026)),
    track(new THREE.MeshStandardMaterial({ map: track(createEquipmentStripTexture(['FO BACKBONE - PAS'], maxAniso)), roughness: 0.4 }))
  );
  foLabel.position.set(0, 0.018, unitD / 2 + 0.004);
  foGrp.add(foLabel);

  // Blue LC duplex couplers + yellow/orange fiber patch cords
  [-0.14, 0.15].forEach((fx) => {
    const coupler = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.04, 0.015)), wireBlueMat);
    coupler.position.set(fx, -0.006, unitD / 2 + 0.004);
    foGrp.add(coupler);
  });
  const foLoopYellow = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.15, -0.005, unitD / 2 + 0.01),
    new THREE.Vector3(-0.19, -0.045, unitD / 2 + 0.042),
    new THREE.Vector3(-0.11, -0.042, unitD / 2 + 0.038),
  ]);
  foGrp.add(new THREE.Mesh(track(new THREE.TubeGeometry(foLoopYellow, 10, 0.0035, 6, false)), yellowPatchMat));
  const foLoopOrange = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.15, -0.005, unitD / 2 + 0.01),
    new THREE.Vector3(0.24, -0.032, unitD / 2 + 0.045),
    new THREE.Vector3(0.27, -0.012, unitD / 2 + 0.02),
  ]);
  foGrp.add(new THREE.Mesh(track(new THREE.TubeGeometry(foLoopOrange, 10, 0.0035, 6, false)), wireOrangeMat));

  // 4) 24-Port Patch Panel (y = 1.46)
  const patchGrp = new THREE.Group();
  patchGrp.position.set(0, 1.46, unitZ);
  rackGroup.add(patchGrp);
  patchGrp.add(new THREE.Mesh(track(new THREE.BoxGeometry(unitW, 0.08, unitD)), unitFaceMat));
  const patchStrip = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.56, 0.024)),
    track(
      new THREE.MeshStandardMaterial({
        map: track(createEquipmentStripTexture(['PAS-CTL-01', 'AMP-ZONE-A', 'AMP-ZONE-B', 'FIDS-LINK'], maxAniso)),
        roughness: 0.4,
      })
    )
  );
  patchStrip.position.set(0, 0.022, unitD / 2 + 0.004);
  patchGrp.add(patchStrip);
  const patchPorts = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.03, 0.008)), ventGrillMat);
  patchPorts.position.set(0, -0.012, unitD / 2 + 0.003);
  patchGrp.add(patchPorts);

  // Blue Cat6 cords dropping from left side of Patch Panel
  for (let b = 0; b < 5; b++) {
    const px = -0.25 + b * 0.025;
    const pCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, -0.012, unitD / 2 + 0.008),
      new THREE.Vector3(px - 0.02, -0.055, unitD / 2 + 0.045),
      new THREE.Vector3(-0.28, -0.14, unitD / 2 + 0.02),
    ]);
    patchGrp.add(new THREE.Mesh(track(new THREE.TubeGeometry(pCurve, 8, 0.0045, 6, false)), wireBlueMat));
  }

  // 5) 7 Units of Bosch Power Amplifiers (y from 1.29 down to 0.36 — index 2 triggers Short Circuit LED!)
  const ampFaultLedMats: THREE.MeshStandardMaterial[] = [];
  const ampGreenLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x10b981,
      emissiveIntensity: 2.4,
      roughness: 0.25,
    })
  );
  const ampCyanLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.2,
      roughness: 0.25,
    })
  );
  const ampStickerMat = track(
    new THREE.MeshStandardMaterial({
      map: track(createEquipmentStripTexture(['PRS-1P500'], maxAniso)),
      roughness: 0.4,
    })
  );

  for (let u = 0; u < 7; u++) {
    const ay = 1.29 - u * 0.148;
    const ampGrp = new THREE.Group();
    ampGrp.position.set(0, ay, unitZ);
    rackGroup.add(ampGrp);

    const chassis = new THREE.Mesh(track(new THREE.BoxGeometry(unitW, 0.118, unitD)), unitFaceMat);
    ampGrp.add(chassis);

    // Bosch-style left perforated grille & brand badge
    const grille = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.068, 0.006)), ventGrillMat);
    grille.position.set(-0.14, -0.01, unitD / 2 + 0.003);
    ampGrp.add(grille);

    const brand = new THREE.Mesh(track(new THREE.PlaneGeometry(0.075, 0.018)), boschBadgeMat);
    brand.position.set(-0.20, 0.036, unitD / 2 + 0.004);
    ampGrp.add(brand);

    const sticker = new THREE.Mesh(track(new THREE.PlaneGeometry(0.065, 0.022)), ampStickerMat);
    sticker.position.set(0.25, 0.026, unitD / 2 + 0.004);
    ampGrp.add(sticker);

    // Multi-row green/cyan status LED matrix (Fault LED at l === 4)
    for (let l = 0; l < 5; l++) {
      const isFaultSlot = l === 4;
      const ledMat = isFaultSlot
        ? track(
            new THREE.MeshStandardMaterial({
              color: 0x22c55e,
              emissive: 0x10b981,
              emissiveIntensity: 2.4,
              roughness: 0.25,
            })
          )
        : l === 0
          ? ampCyanLedMat
          : ampGreenLedMat;
      if (isFaultSlot) {
        ampFaultLedMats.push(ledMat);
      }
      const led = new THREE.Mesh(track(new THREE.SphereGeometry(0.0075, 8, 8)), ledMat);
      led.position.set(0.02 + l * 0.036, -0.005, unitD / 2 + 0.006);
      ampGrp.add(led);
    }
  }

  registerInteractive(rackGroup, 'rack_pas', 'Rack PAS 19-Inci (RACK PAS A LT. 1 TU)');

  // =========================================================
  // 7B. FRONT FACADE WALL, DOUBLE STEEL DOOR & EXTERIOR CORRIDOR
  // =========================================================
  const frontZ = roomD / 2; // 3.7
  const doorOpenLeft = -1.75;
  const doorOpenRight = 0.05;
  const doorOpenW = doorOpenRight - doorOpenLeft; // 1.80
  const doorOpenH = 2.36;
  const doorCenterX = (doorOpenLeft + doorOpenRight) / 2; // -0.85

  // Front facade wall pieces framing the steel doorway
  const frontWallLeftW = doorOpenLeft - -roomW / 2; // 2.55
  const frontWallLeft = new THREE.Mesh(
    track(new THREE.BoxGeometry(frontWallLeftW + 0.1, roomH, 0.2)),
    wallMat
  );
  frontWallLeft.position.set(-roomW / 2 + (frontWallLeftW - 0.1) / 2, roomH / 2, frontZ);
  frontWallLeft.receiveShadow = true;
  scene.add(frontWallLeft);

  const frontWallRightW = roomW / 2 - doorOpenRight; // 4.25
  const frontWallRight = new THREE.Mesh(
    track(new THREE.BoxGeometry(frontWallRightW + 0.1, roomH, 0.2)),
    wallMat
  );
  frontWallRight.position.set(doorOpenRight + (frontWallRightW + 0.1) / 2, roomH / 2, frontZ);
  frontWallRight.receiveShadow = true;
  scene.add(frontWallRight);

  const frontHeaderH = roomH - doorOpenH;
  const frontWallHeader = new THREE.Mesh(
    track(new THREE.BoxGeometry(doorOpenW, frontHeaderH, 0.2)),
    wallMat
  );
  frontWallHeader.position.set(doorCenterX, doorOpenH + frontHeaderH / 2, frontZ);
  frontWallHeader.receiveShadow = true;
  scene.add(frontWallHeader);

  // Exterior Airport Utility Corridor (z = 3.7 to 9.6)
  const corrD = 5.9;
  const corrCenterZ = frontZ + corrD / 2; // 6.65
  const corrFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(roomW, corrD)), floorMat);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(0, 0, corrCenterZ);
  corrFloor.receiveShadow = true;
  scene.add(corrFloor);

  const corrCeiling = new THREE.Mesh(track(new THREE.PlaneGeometry(roomW, corrD)), ceilingMat);
  corrCeiling.rotation.x = Math.PI / 2;
  corrCeiling.position.set(0, roomH, corrCenterZ);
  scene.add(corrCeiling);

  const corrLeftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, roomH, corrD)), wallMat);
  corrLeftWall.position.set(-roomW / 2, roomH / 2, corrCenterZ);
  const corrRightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, roomH, corrD)), wallMat);
  corrRightWall.position.set(roomW / 2, roomH / 2, corrCenterZ);
  const corrBackWall = new THREE.Mesh(track(new THREE.BoxGeometry(roomW + 0.2, roomH, 0.2)), wallMat);
  corrBackWall.position.set(0, roomH / 2, frontZ + corrD);
  scene.add(corrLeftWall, corrRightWall, corrBackWall);

  // Corridor Linear Ceiling Lights & Overhead Illumination
  const corrLight = new THREE.PointLight(0xf1f5f9, 1.45, 13, 1.4);
  corrLight.position.set(-0.6, 3.35, 6.2);
  scene.add(corrLight);

  [5.4, 7.6].forEach((cz) => {
    const fix = new THREE.Group();
    const housing = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.06, 0.22)), galvanizedMat);
    const tube = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 1.4, 10)), neonMat);
    tube.rotation.z = Math.PI / 2;
    tube.position.y = -0.03;
    fix.add(housing, tube);
    fix.position.set(-0.6, roomH - 0.04, cz);
    scene.add(fix);
  });

  // Corridor Overhead Galvanized Cable Ladder Tray + Colored Trunks
  const corrLadder = createCableLadderSegment(8.3, 'x', 0.44);
  corrLadder.position.set(0, 3.32, 4.25);
  scene.add(corrLadder);

  [
    { z: 4.18, mat: blackCableMat },
    { z: 4.25, mat: orangeCableMat },
    { z: 4.32, mat: blueDataCableMat },
  ].forEach((ct) => {
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 8.1, 8)), ct.mat);
    trunk.rotation.z = Math.PI / 2;
    trunk.position.set(0, 3.36, ct.z);
    scene.add(trunk);
  });

  // Yellow-black hazard threshold mat directly in front of exterior entrance door
  createSafetyZone(doorCenterX, 4.28, 2.05, 0.96, 0);

  // Heavy-Duty Fire-Rated Steel Door Frame
  const frameJambL = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, doorOpenH, 0.24)), panelDarkTrimMat);
  frameJambL.position.set(doorOpenLeft + 0.02, doorOpenH / 2, frontZ);
  const frameJambR = frameJambL.clone();
  frameJambR.position.x = doorOpenRight - 0.02;
  const frameHead = new THREE.Mesh(track(new THREE.BoxGeometry(doorOpenW, 0.06, 0.24)), panelDarkTrimMat);
  frameHead.position.set(doorCenterX, doorOpenH - 0.02, frontZ);
  scene.add(frameJambL, frameJambR, frameHead);

  // Entrance Header Signage + Glowing Green Room Status Lamp (Exterior side z = 3.81)
  const roomSignTex = track(
    createPanelLabelTexture('RUANG PANEL LISTRIK & PAS', 'LT. 1 · AKSES TERBATAS', maxAniso, '#f8fafc', '#0f172a', '#0284c7')
  );
  const roomSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.05, 0.22)),
    track(new THREE.MeshStandardMaterial({ map: roomSignTex, roughness: 0.4 }))
  );
  roomSign.position.set(doorCenterX - 0.28, 2.60, frontZ + 0.11);
  scene.add(roomSign);

  const extWarnTex = track(createWallSignTexture('warning', maxAniso));
  const extWarn = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.56, 0.22)),
    track(new THREE.MeshStandardMaterial({ map: extWarnTex, roughness: 0.4 }))
  );
  extWarn.position.set(doorCenterX + 0.56, 2.60, frontZ + 0.11);
  scene.add(extWarn);

  const doorBeaconMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 2.5, roughness: 0.25 })
  );
  const doorBeacon = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.08, 0.05)), doorBeaconMat);
  doorBeacon.position.set(doorCenterX, 2.86, frontZ + 0.12);
  scene.add(doorBeacon);

  // Hinged Double Steel Access Doors (swing outward into corridor for unobstructed interior)
  const steelDoorMat = track(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.45 })
  );
  const kickPlateMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.5 })
  );

  function buildSteelDoorLeaf(side: 'left' | 'right') {
    const pivot = new THREE.Group();
    const leafW = doorOpenW / 2 - 0.03; // 0.87
    const leafH = doorOpenH - 0.05; // 2.31
    const sign = side === 'left' ? 1 : -1;
    pivot.position.set(side === 'left' ? doorOpenLeft + 0.04 : doorOpenRight - 0.04, leafH / 2 + 0.01, frontZ + 0.08);

    const leaf = new THREE.Mesh(track(new THREE.BoxGeometry(leafW, leafH, 0.05)), steelDoorMat);
    leaf.position.x = sign * (leafW / 2);
    leaf.castShadow = true;
    pivot.add(leaf);

    // Wired vision glass slit
    const visionGlass = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.18, 0.62, 0.056)),
      junctionGlassMat
    );
    visionGlass.position.set(sign * (leafW * 0.52), 0.35, 0);
    pivot.add(visionGlass);

    // Stainless lever handles (both exterior & interior)
    const handlePosX = sign * (leafW - 0.11);
    [0.042, -0.042].forEach((hz) => {
      const escutcheon = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.14, 0.015)), galvanizedMat);
      escutcheon.position.set(handlePosX, -0.08, hz);
      const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.022, 0.022)), galvanizedMat);
      lever.position.set(handlePosX - sign * 0.04, -0.06, hz + (hz > 0 ? 0.02 : -0.02));
      pivot.add(escutcheon, lever);
    });

    // Bottom kickplate
    const kick = new THREE.Mesh(track(new THREE.BoxGeometry(leafW - 0.04, 0.24, 0.054)), kickPlateMat);
    kick.position.set(sign * (leafW / 2), -leafH / 2 + 0.14, 0);
    pivot.add(kick);

    registerInteractive(leaf, 'entrance_door', 'Pintu Akses Baja Ruang Panel & PAS (Klik buka/tutup)');
    return pivot;
  }

  const leftEntrancePivot = buildSteelDoorLeaf('left');
  const rightEntrancePivot = buildSteelDoorLeaf('right');
  scene.add(leftEntrancePivot, rightEntrancePivot);

  // Shared Security Access Node Textures & Materials ("Node Keamanan & Akses Pintu Panel - Kelompok 5")
  const absBoxMat = track(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.42, metalness: 0.1 }));
  const absRimMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.48, metalness: 0.15 }));
  const perfboardMat = track(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.65, metalness: 0.05 }));
  const greenTermMat = track(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42 }));
  const rfidTex = track(createRfidPadTexture(maxAniso));
  const rfidLabelMat = track(
    new THREE.MeshStandardMaterial({
      map: track(createNodeTagTexture(['RFID READER - SCAN KARTU'], maxAniso, 25)),
      roughness: 0.38,
    })
  );
  const okTagMat = track(
    new THREE.MeshStandardMaterial({
      map: track(createNodeTagTexture(['OK / TERBUKA'], maxAniso, 32)),
      roughness: 0.38,
    })
  );
  const lockTagMat = track(
    new THREE.MeshStandardMaterial({
      map: track(createNodeTagTexture(['TERKUNCI / ALARM'], maxAniso, 28)),
      roughness: 0.38,
    })
  );
  const nodeTitleMat = track(
    new THREE.MeshStandardMaterial({
      map: track(createNodeTagTexture(['NODE KEAMANAN & AKSES', 'PINTU PANEL - KELOMPOK 5'], maxAniso, 27)),
      roughness: 0.38,
    })
  );
  const nodeSubTagMat = track(
    new THREE.MeshStandardMaterial({
      map: track(createNodeTagTexture(['TAG-03: SECURITY NODE'], maxAniso, 24)),
      roughness: 0.4,
    })
  );

  const blueLcdNormalTex = track(createBlueLcdTexture('KLP 5 - NODE 03', 'AKSES PANEL: READY', maxAniso, false));
  const blueLcdGrantTex = track(createBlueLcdTexture('AKSES DITERIMA', 'PINTU TERBUKA · OK', maxAniso, true));
  const blueLcdMat = track(
    new THREE.MeshStandardMaterial({
      map: blueLcdNormalTex,
      emissiveMap: blueLcdNormalTex,
      emissive: 0x60a5fa,
      emissiveIntensity: 1.55,
      roughness: 0.22,
    })
  );
  const secGreenLedMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 2.4 })
  );
  const secRedLedMat = track(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.7 })
  );

  function buildSecurityNodeUnit(
    mountX: number,
    mountY: number,
    mountZ: number,
    conduitTopY: number,
    conduitEndZ: number,
    reedDirection: 'left' | 'right',
    interactiveLabel: string
  ) {
    const grp = new THREE.Group();
    grp.position.set(mountX, mountY, mountZ);
    scene.add(grp);

    // Gray ABS Enclosure + 4 recessed corner screw caps
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.31, 0.11)), absBoxMat);
    body.castShadow = true;
    grp.add(body);

    const lidRim = new THREE.Mesh(track(new THREE.BoxGeometry(0.426, 0.316, 0.02)), absRimMat);
    lidRim.position.z = 0.042;
    grp.add(lidRim);

    [
      [-0.185, 0.13],
      [0.185, 0.13],
      [-0.185, -0.13],
      [0.185, -0.13],
    ].forEach(([sx, sy]) => {
      const screw = new THREE.Mesh(track(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 10)), galvanizedMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(sx, sy, 0.054);
      grp.add(screw);
    });

    // Left transparent acrylic window bay (RFID RC522 + ESP32 on tan perfboard + round buzzer)
    const well = new THREE.Mesh(track(new THREE.BoxGeometry(0.165, 0.245, 0.012)), rackBlackMat);
    well.position.set(-0.098, 0.0, 0.052);
    grp.add(well);

    const rfidBoard = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.115, 0.095)),
      track(new THREE.MeshStandardMaterial({ map: rfidTex, roughness: 0.35 }))
    );
    rfidBoard.position.set(-0.098, 0.068, 0.06);
    grp.add(rfidBoard);

    const rfidTag = new THREE.Mesh(track(new THREE.PlaneGeometry(0.125, 0.022)), rfidLabelMat);
    rfidTag.position.set(-0.098, 0.006, 0.061);
    grp.add(rfidTag);

    // Tan perfboard + black ESP32 module + metal RF shield + green terminal blocks + active buzzer
    const perfboard = new THREE.Mesh(track(new THREE.BoxGeometry(0.132, 0.105, 0.008)), perfboardMat);
    perfboard.position.set(-0.098, -0.062, 0.057);
    grp.add(perfboard);

    const espBoard = new THREE.Mesh(track(new THREE.BoxGeometry(0.058, 0.092, 0.008)), rackBlackMat);
    espBoard.position.set(-0.098, -0.062, 0.063);
    grp.add(espBoard);

    const espShield = new THREE.Mesh(track(new THREE.BoxGeometry(0.038, 0.035, 0.006)), galvanizedMat);
    espShield.position.set(-0.098, -0.042, 0.068);
    grp.add(espShield);

    [-0.145, -0.052].forEach((tx) => {
      const term = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.072, 0.014)), greenTermMat);
      term.position.set(tx, -0.06, 0.063);
      grp.add(term);
    });

    const buzzer = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.018, 12)), rackBlackMat);
    buzzer.rotation.x = Math.PI / 2;
    buzzer.position.set(-0.036, -0.092, 0.065);
    grp.add(buzzer);

    const espRedLed = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.0055, 6, 6)),
      track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.4 }))
    );
    espRedLed.position.set(-0.108, -0.072, 0.069);
    const espBlueLed = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.0055, 6, 6)),
      track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 2.5 }))
    );
    espBlueLed.position.set(-0.088, -0.072, 0.069);
    grp.add(espRedLed, espBlueLed);

    const glassWin = new THREE.Mesh(track(new THREE.BoxGeometry(0.17, 0.25, 0.006)), junctionGlassMat);
    glassWin.position.set(-0.098, 0.0, 0.073);
    grp.add(glassWin);

    // Right face: Blue 16x2 LCD + 4 screws + PIR dome + Green/Red LEDs + labels
    const blueLcd = new THREE.Mesh(track(new THREE.PlaneGeometry(0.165, 0.055)), blueLcdMat);
    blueLcd.position.set(0.096, 0.082, 0.056);
    grp.add(blueLcd);

    [
      [0.02, 0.105],
      [0.172, 0.105],
      [0.02, 0.058],
      [0.172, 0.058],
    ].forEach(([lx, ly]) => {
      const sc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 8)), galvanizedMat);
      sc.rotation.x = Math.PI / 2;
      sc.position.set(lx, ly, 0.056);
      grp.add(sc);
    });

    const pirDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.024, 14, 12)),
      track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 }))
    );
    pirDome.position.set(0.042, 0.005, 0.056);
    grp.add(pirDome);

    const gLed = new THREE.Mesh(track(new THREE.SphereGeometry(0.007, 8, 8)), secGreenLedMat);
    gLed.position.set(0.092, 0.018, 0.058);
    const gTag = new THREE.Mesh(track(new THREE.PlaneGeometry(0.08, 0.016)), okTagMat);
    gTag.position.set(0.142, 0.018, 0.056);

    const rLed = new THREE.Mesh(track(new THREE.SphereGeometry(0.007, 8, 8)), secRedLedMat);
    rLed.position.set(0.092, -0.008, 0.058);
    const rTag = new THREE.Mesh(track(new THREE.PlaneGeometry(0.08, 0.016)), lockTagMat);
    rTag.position.set(0.142, -0.008, 0.056);
    grp.add(gLed, gTag, rLed, rTag);

    const mainLabel = new THREE.Mesh(track(new THREE.PlaneGeometry(0.178, 0.048)), nodeTitleMat);
    mainLabel.position.set(0.096, -0.066, 0.056);
    const subLabel = new THREE.Mesh(track(new THREE.PlaneGeometry(0.115, 0.02)), nodeSubTagMat);
    subLabel.position.set(0.125, -0.112, 0.056);
    grp.add(mainLabel, subLabel);

    // Bottom-left 2 cable glands + vertical white PVC conduits + black lead
    [-0.14, -0.06].forEach((gx) => {
      const gland = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 10)), absRimMat);
      gland.position.set(gx, -0.165, 0.0);
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.013, 0.013, 0.42, 8)), pvcWhiteMat);
      pipe.position.set(gx, -0.38, 0.0);
      grp.add(gland, pipe);
    });

    // Bottom-right corrugated flexible conduit U-loop running vertically up along the right side
    const loopGland = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.026, 10)), absRimMat);
    loopGland.position.set(0.06, -0.165, 0.0);
    grp.add(loopGland);

    const flexLoopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(mountX + 0.06, mountY - 0.17, mountZ),
      new THREE.Vector3(mountX + 0.09, mountY - 0.25, mountZ + 0.01),
      new THREE.Vector3(mountX + 0.20, mountY - 0.22, mountZ - 0.01),
      new THREE.Vector3(mountX + 0.235, mountY - 0.06, mountZ - 0.02),
      new THREE.Vector3(mountX + 0.235, mountY + 0.45, mountZ - 0.02),
      new THREE.Vector3(mountX + 0.235, conduitTopY, conduitEndZ),
    ]);
    scene.add(new THREE.Mesh(track(new THREE.TubeGeometry(flexLoopCurve, 22, 0.015, 8, false)), pvcWhiteMat));

    // White wall conduit clips along vertical riser
    [0.24, -0.15].forEach((cy) => {
      const clip = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.022, 0.025)), pvcWhiteMat);
      clip.position.set(mountX + 0.235, mountY + cy, mountZ - 0.022);
      scene.add(clip);
    });

    // White magnetic door reed switch across adjacent door seam + thin curved white wire
    const dir = reedDirection === 'left' ? -1 : 1;
    const reedA = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 0.056, 0.022)), pvcWhiteMat);
    reedA.position.set(mountX + dir * 0.36, mountY - 0.03, mountZ - 0.03);
    const reedB = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 0.056, 0.022)), pvcWhiteMat);
    reedB.position.set(mountX + dir * 0.41, mountY - 0.03, mountZ - 0.03);
    scene.add(reedA, reedB);

    const reedWireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(mountX + dir * 0.36, mountY - 0.055, mountZ - 0.03),
      new THREE.Vector3(mountX + dir * 0.28, mountY - 0.11, mountZ - 0.02),
      new THREE.Vector3(mountX + dir * 0.21, mountY - 0.04, mountZ - 0.01),
    ]);
    scene.add(new THREE.Mesh(track(new THREE.TubeGeometry(reedWireCurve, 10, 0.0038, 6, false)), pvcWhiteMat));

    registerInteractive(grp, 'security_node', interactiveLabel);
    return grp;
  }

  // Exterior Security Node beside the double steel entrance door
  buildSecurityNodeUnit(
    doorOpenRight + 0.48,
    1.48,
    frontZ + 0.155,
    3.30,
    4.18,
    'left',
    'Node Keamanan RFID · Klik Scan Kartu Akses'
  );

  // Interior Security Node mounted on concrete pillar beside SDP-1.Z.1 & left of APAR
  buildSecurityNodeUnit(
    1.93,
    1.48,
    -2.13,
    3.28,
    -2.55,
    'left',
    'Node Keamanan & Akses Pintu Panel · Kelompok 5 (Interior)'
  );

  // =========================================================
  // 8. PAS PAGING SIGNAL PARTICLE FLOW (RACK -> JBOX -> CONDUIT)
  // =========================================================
  const signalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.85, 1.80, 1.35), // Rack PAS Controller
    new THREE.Vector3(2.85, 1.05, 1.35), // Rack PAS Amps
    new THREE.Vector3(3.15, 0.65, 1.05), // Lower conduit exit
    new THREE.Vector3(3.92, 0.88, 0.25), // Conduit bend toward Junction Box
    new THREE.Vector3(3.95, 1.48, -0.45), // Inside Junction Box terminal blocks
    new THREE.Vector3(4.02, 2.15, -0.45), // Top of Junction Box PVC pipe
    new THREE.Vector3(4.02, 3.25, -0.45), // Ceiling ladder riser
    new THREE.Vector3(3.75, 3.34, -2.5), // Ceiling cable distribution
    new THREE.Vector3(1.2, 3.34, -3.2), // Terminal zone feed
  ]);

  const PARTICLE_COUNT = 64;
  const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
  const particleGeo = track(new THREE.BufferGeometry());
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

  const particleMat = track(
    new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.14,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const signalParticles = new THREE.Points(particleGeo, particleMat);
  signalParticles.visible = false;
  signalParticles.frustumCulled = false;
  scene.add(signalParticles);

  // Subtle glowing guide line along curve while paging
  const guideGeo = track(new THREE.TubeGeometry(signalCurve, 64, 0.012, 6, false));
  const guideMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  const signalGuideTube = new THREE.Mesh(guideGeo, guideMat);
  signalGuideTube.visible = false;
  scene.add(signalGuideTube);

  // =========================================================
  // 9. STATE & ANIMATION LOOP (DAMPING + SOFTWARE WEBGL GUARD)
  // =========================================================
  let currentDoors: DoorState = { sdpOpen: false, junctionOpen: false, entranceOpen: false };
  let currentFaults: FaultState = {
    phaseLossR: false,
    shortCircuitAmpIndex: null,
    faultyTerminalPin: null,
  };
  let isBroadcasting = false;
  let cameraTransitionActive = false;
  let targetCamPos = CAMERA_PRESET_TARGETS.overview.pos.clone();
  let targetCamLook = CAMERA_PRESET_TARGETS.overview.target.clone();

  controls.addEventListener('start', () => {
    cameraTransitionActive = false;
  });

  // Pointer Raycasting (Click vs Drag threshold + throttled hover)
  const raycaster = new THREE.Raycaster();
  let pointerDownX = 0;
  let pointerDownY = 0;
  let lastHoverTs = 0;

  const updatePointer = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _vec2.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _vec2.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const findInteractiveHit = (): InteractiveHit | null => {
    raycaster.setFromCamera(_vec2, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj && !obj.userData.interactiveType) {
        obj = obj.parent;
      }
      if (obj) {
        return {
          type: obj.userData.interactiveType as InteractiveTargetType,
          label: String(obj.userData.interactiveLabel || ''),
          pinIndex: obj.userData.pinIndex,
          isFaultyPin: obj.userData.isFaultyPin,
        };
      }
    }
    return null;
  };

  const onPointerDown = (e: PointerEvent) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  };

  const onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - pointerDownX;
    const dy = e.clientY - pointerDownY;
    if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drags
    updatePointer(e);
    const hit = findInteractiveHit();
    if (hit) {
      callbacks.onInteract(hit);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - lastHoverTs < 45) return;
    lastHoverTs = now;
    updatePointer(e);
    const hit = findInteractiveHit();
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    callbacks.onHoverChange(hit ? hit.label : null, e.clientX, e.clientY);
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let frameId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const dt = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    // Smoothly animate hinged doors
    const sdpTargetAngle = currentDoors.sdpOpen ? -1.72 : 0;
    sdpDoorPivot.rotation.y = THREE.MathUtils.damp(sdpDoorPivot.rotation.y, sdpTargetAngle, 7.5, dt);

    const jbTargetAngle = currentDoors.junctionOpen ? -1.85 : 0;
    junctionDoorPivot.rotation.y = THREE.MathUtils.damp(
      junctionDoorPivot.rotation.y,
      jbTargetAngle,
      7.5,
      dt
    );

    const entLeftAngle = currentDoors.entranceOpen ? -1.42 : 0;
    const entRightAngle = currentDoors.entranceOpen ? 1.42 : 0;
    leftEntrancePivot.rotation.y = THREE.MathUtils.damp(
      leftEntrancePivot.rotation.y,
      entLeftAngle,
      7.0,
      dt
    );
    rightEntrancePivot.rotation.y = THREE.MathUtils.damp(
      rightEntrancePivot.rotation.y,
      entRightAngle,
      7.0,
      dt
    );

    // Smoothly animate SDP Phase R analog needle & MCB lever
    const targetNeedleR = currentFaults.phaseLossR
      ? THREE.MathUtils.lerp(0.58, -0.58, 0.02)
      : THREE.MathUtils.lerp(0.58, -0.58, 0.73 + Math.sin(elapsed * 1.8) * 0.008);
    sdpMeterR.needlePivot.rotation.z = THREE.MathUtils.damp(
      sdpMeterR.needlePivot.rotation.z,
      targetNeedleR,
      8,
      dt
    );

    const targetMcbRot = currentFaults.phaseLossR ? 0.55 : -0.45;
    mcbLeverPivot.rotation.x = THREE.MathUtils.damp(mcbLeverPivot.rotation.x, targetMcbRot, 12, dt);

    // Blinking fault LEDs (Amp LED & Faulty Terminal Pin)
    const blinkOn = Math.sin(elapsed * 9) > 0;
    if (currentFaults.shortCircuitAmpIndex !== null) {
      ampFaultLedMats.forEach((mat, idx) => {
        if (idx === currentFaults.shortCircuitAmpIndex) {
          mat.color.setHex(0xef4444);
          mat.emissive.setHex(0xff1111);
          mat.emissiveIntensity = blinkOn ? 3.5 : 0.25;
        } else {
          mat.color.setHex(0x22c55e);
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 2.4;
        }
      });
    } else {
      ampFaultLedMats.forEach((mat) => {
        mat.color.setHex(0x22c55e);
        mat.emissive.setHex(0x10b981);
        mat.emissiveIntensity = 2.4;
      });
    }

    pinMaterials.forEach((pMat, idx) => {
      if (currentFaults.faultyTerminalPin === idx) {
        pMat.color.setHex(0xef4444);
        pMat.emissive.setHex(0xff2222);
        pMat.emissiveIntensity = blinkOn ? 2.8 : 0.6;
      } else {
        pMat.color.setHex(0xd4d4d8);
        pMat.emissive.setHex(0x000000);
        pMat.emissiveIntensity = 0;
      }
    });

    // PAS Paging Particle Stream
    signalParticles.visible = isBroadcasting;
    signalGuideTube.visible = isBroadcasting;
    if (isBroadcasting) {
      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const u = ((i / PARTICLE_COUNT) + elapsed * 0.28) % 1;
        signalCurve.getPointAt(u, _vec3A);
        posAttr.setXYZ(i, _vec3A.x, _vec3A.y, _vec3A.z);
      }
      posAttr.needsUpdate = true;
    }

    // Smooth camera preset transition
    if (cameraTransitionActive) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, 5.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, 5.5, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, targetCamLook.x, 6.0, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, targetCamLook.y, 6.0, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, targetCamLook.z, 6.0, dt);

      if (
        camera.position.distanceTo(targetCamPos) < 0.015 &&
        controls.target.distanceTo(targetCamLook) < 0.015
      ) {
        cameraTransitionActive = false;
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    setCameraPreset(preset: CameraPreset) {
      const cfg = CAMERA_PRESET_TARGETS[preset];
      targetCamPos.copy(cfg.pos);
      targetCamLook.copy(cfg.target);
      cameraTransitionActive = true;
    },
    setDoorState(doors: DoorState) {
      currentDoors = doors;
    },
    setFaultState(faults: FaultState) {
      currentFaults = faults;
      // Pilot Red Lamp on SDP-1.Z.1
      sdpPilotR.mat.emissiveIntensity = faults.phaseLossR ? 0 : 2.4;
      sdpPilotR.mat.color.setHex(faults.phaseLossR ? 0x3f1515 : 0xef4444);

      // MCB Reset lever colors
      mcbLeverMat.color.setHex(faults.phaseLossR ? 0xef4444 : 0x22c55e);
      mcbStatusMat.color.setHex(faults.phaseLossR ? 0xef4444 : 0x22c55e);
      mcbStatusMat.emissive.setHex(faults.phaseLossR ? 0xdc2626 : 0x10b981);

      // Rack PAS LCD Screen
      const hasShort = faults.shortCircuitAmpIndex !== null;
      lcdMat.map = hasShort ? lcdFaultTex : lcdNormalTex;
      lcdMat.emissiveMap = hasShort ? lcdFaultTex : lcdNormalTex;
      lcdMat.emissive.setHex(hasShort ? 0xef4444 : 0xffa500);
      lcdMat.needsUpdate = true;
    },
    setBroadcasting(active: boolean) {
      isBroadcasting = active;
    },
    setRfidGranted(granted: boolean) {
      blueLcdMat.map = granted ? blueLcdGrantTex : blueLcdNormalTex;
      blueLcdMat.emissiveMap = granted ? blueLcdGrantTex : blueLcdNormalTex;
      blueLcdMat.emissive.setHex(granted ? 0x10b981 : 0x60a5fa);
      blueLcdMat.needsUpdate = true;
      secGreenLedMat.emissiveIntensity = granted ? 3.5 : 2.2;
      secRedLedMat.emissiveIntensity = granted ? 0.15 : 0.7;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
