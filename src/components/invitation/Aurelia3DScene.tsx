import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {
  AURELIA_ATMOSPHERES,
  AureliaAtmosphereId,
  createBrushedMetalTexture,
  createContactShadowTexture,
  createInvitationCardTexture,
  createMarbleTextures,
  createPaperGrainTexture,
  createWaxSealTexture,
} from '../../lib/aurelia3dTextures';

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _color = new THREE.Color();

export interface Aurelia3DSceneProps {
  phase: 'envelope' | 'opening' | 'pavilion';
  atmosphere: AureliaAtmosphereId;
  scrollProgress: number; // 0..1 when viewing invitation chapters
  exploreMode: boolean; // allows direct pointer orbit in pavilion mode
  groomName: string;
  brideName: string;
  dateLabel: string;
  venueLabel: string;
  fallbackImage?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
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

function createPetalGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.09, 0.04, 0.14, 0.17, 0.04, 0.25);
  shape.quadraticCurveTo(0, 0.29, -0.04, 0.25);
  shape.bezierCurveTo(-0.14, 0.17, -0.09, 0.04, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 10);
  // Give the petal a subtle organic cup curvature
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = Math.sin((y / 0.28) * Math.PI) * 0.032 - Math.abs(x) * 0.18;
    pos.setZ(i, z);
  }
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createFlutedColumnGroup(
  height: number,
  marbleMat: THREE.Material,
  goldMat: THREE.Material
): THREE.Group {
  const col = new THREE.Group();
  // Molded classical column profile using LatheGeometry
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.24, 0.09),
    new THREE.Vector2(0.19, 0.14),
    new THREE.Vector2(0.21, 0.2),
    new THREE.Vector2(0.155, 0.28),
    new THREE.Vector2(0.145, height * 0.42),
    new THREE.Vector2(0.132, height * 0.88),
    new THREE.Vector2(0.175, height * 0.92),
    new THREE.Vector2(0.23, height * 0.97),
    new THREE.Vector2(0.23, height),
    new THREE.Vector2(0.01, height),
  ];
  const shaftGeo = new THREE.LatheGeometry(pts, 18);
  const shaft = new THREE.Mesh(shaftGeo, marbleMat);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  col.add(shaft);

  // Brass collar rings (base & necking)
  const baseRingGeo = new THREE.TorusGeometry(0.172, 0.018, 10, 24);
  const baseRing = new THREE.Mesh(baseRingGeo, goldMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.27;
  col.add(baseRing);

  const neckRingGeo = new THREE.TorusGeometry(0.142, 0.016, 10, 24);
  const neckRing = new THREE.Mesh(neckRingGeo, goldMat);
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.y = height * 0.895;
  col.add(neckRing);

  return col;
}

function createInterlockedRingsGroup(
  goldMat: THREE.Material,
  platinumMat: THREE.Material,
  diamondMat: THREE.Material,
  scale = 1
): THREE.Group {
  const group = new THREE.Group();

  const bandA = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 22, 64), goldMat);
  bandA.position.set(-0.24, 0.02, 0.05);
  bandA.rotation.set(0.35, 0.4, -0.2);
  bandA.castShadow = true;
  group.add(bandA);

  const bandB = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.064, 22, 64), platinumMat);
  bandB.position.set(0.28, -0.05, -0.05);
  bandB.rotation.set(-0.28, -0.55, 0.35);
  bandB.castShadow = true;
  group.add(bandB);

  // Delicate crown setting + faceted solitaire diamond accent
  const crownGeo = new THREE.CylinderGeometry(0.11, 0.065, 0.12, 8);
  const crown = new THREE.Mesh(crownGeo, goldMat);
  crown.position.set(0.28, 0.56, 0.12);
  crown.rotation.set(-0.28, 0, -0.18);
  group.add(crown);

  const diamondGeo = new THREE.OctahedronGeometry(0.145, 0);
  const diamond = new THREE.Mesh(diamondGeo, diamondMat);
  diamond.position.set(0.3, 0.67, 0.15);
  diamond.scale.set(1, 0.85, 1);
  group.add(diamond);

  group.scale.setScalar(scale);
  return group;
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => m.dispose());
    }
  });
}

export const Aurelia3DScene: React.FC<Aurelia3DSceneProps> = ({
  phase,
  atmosphere,
  scrollProgress,
  exploreMode,
  groomName,
  brideName,
  dateLabel,
  venueLabel,
  fallbackImage,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Store latest reactive props in refs so WebGL scene never tears down on state changes
  const phaseRef = useRef(phase);
  const atmosphereRef = useRef(atmosphere);
  const scrollRef = useRef(scrollProgress);
  const exploreRef = useRef(exploreMode);
  const cardDataRef = useRef({ groomName, brideName, dateLabel, venueLabel });
  const cardTexUpdaterRef = useRef<(() => void) | null>(null);

  phaseRef.current = phase;
  atmosphereRef.current = atmosphere;
  scrollRef.current = scrollProgress;
  exploreRef.current = exploreMode;

  useEffect(() => {
    cardDataRef.current = { groomName, brideName, dateLabel, venueLabel };
    cardTexUpdaterRef.current?.();
  }, [groomName, brideName, dateLabel, venueLabel]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth || 390, 200);
    const height = Math.max(container.clientHeight || 680, 200);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialPal = AURELIA_ATMOSPHERES[atmosphereRef.current];
    scene.background = new THREE.Color(initialPal.bgHex);
    scene.fog = new THREE.FogExp2(initialPal.fogHex, initialPal.fogDensity);

    // Mandatory Studio Environment Reflections (PMREM + RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0, 1.45, 7.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 14.5;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 0.8, 0);

    let userDragging = false;
    let userOverrideUntil = 0;
    const onControlStart = () => {
      userDragging = true;
      userOverrideUntil = performance.now() + 4500;
    };
    const onControlEnd = () => {
      userDragging = false;
      userOverrideUntil = performance.now() + 2500;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      initialPal.hemiSky,
      initialPal.hemiGround,
      initialPal.hemiIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initialPal.keyColor, initialPal.keyIntensity);
    keyLight.position.set(6, 10, 7);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 28;
      const d = 7.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initialPal.rimColor, initialPal.rimIntensity);
    rimLight.position.set(-6, 5.5, -7);
    scene.add(rimLight);

    const fillPoint = new THREE.PointLight(initialPal.fillColor, initialPal.fillIntensity, 22, 1.5);
    fillPoint.position.set(0, 3.6, 0.2);
    scene.add(fillPoint);

    // Studio Softbox RectAreaLight for elongated luxury bevel speculars (GPU only)
    let softboxLeft: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      softboxLeft = new THREE.RectAreaLight(0xfff1d6, 3.4, 5, 3);
      softboxLeft.position.set(-5.5, 4.2, 4.8);
      softboxLeft.lookAt(0, 1.2, 0);
      scene.add(softboxLeft);
    }

    // Procedural PBR Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { map: marbleMap, roughnessMap: marbleRough } = createMarbleTextures(maxAniso);
    const brushedMetalTex = createBrushedMetalTexture(maxAniso);
    const paperGrainTex = createPaperGrainTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();
    const waxSealTex = createWaxSealTexture(
      cardDataRef.current.groomName,
      cardDataRef.current.brideName,
      maxAniso
    );
    let cardTex = createInvitationCardTexture({
      ...cardDataRef.current,
      paperColor: initialPal.paperColor,
      maxAniso,
    });

    // Shared PBR Materials
    const marbleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPal.marbleTint),
      map: marbleMap,
      roughnessMap: marbleRough,
      roughness: 0.56,
      metalness: 0.04,
    });

    const goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialPal.metalColor),
      roughnessMap: brushedMetalTex,
      roughness: 0.22,
      metalness: 0.94,
      anisotropy: 0.65,
      anisotropyRotation: Math.PI / 4,
    });

    const platinumMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#E8E4DF'),
      roughness: 0.16,
      metalness: 0.96,
      anisotropy: 0.5,
    });

    const diamondMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      roughness: 0.03,
      metalness: 0.0,
      ior: 2.3,
      transmission: isSoftwareGl ? 0 : 0.92,
      transparent: isSoftwareGl,
      opacity: isSoftwareGl ? 0.55 : 1,
      thickness: 0.6,
      clearcoat: 1.0,
    });

    const paperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPal.paperColor),
      map: paperGrainTex,
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const innerLinerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#CFA968'),
      roughness: 0.34,
      metalness: 0.72,
      side: THREE.DoubleSide,
    });

    const waxMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPal.waxColor),
      roughness: 0.38,
      metalness: 0.12,
    });

    const waxFaceMat = new THREE.MeshStandardMaterial({
      map: waxSealTex,
      roughness: 0.32,
      metalness: 0.22,
    });

    const cardFaceMat = new THREE.MeshStandardMaterial({
      map: cardTex,
      roughness: 0.72,
      metalness: 0.04,
    });

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialPal.waterColor),
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    const glowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFF2D6'),
      emissive: new THREE.Color('#DFB66A'),
      emissiveIntensity: 1.65,
      roughness: 0.2,
      metalness: 0.0,
    });

    // ==================== 1. SPLASH ENVELOPE ASSEMBLY (Composite Multi-Part) ====================
    const envelopeRoot = new THREE.Group();
    scene.add(envelopeRoot);

    // Circular stepped display plinth seated flush at y = -1.65
    const envPlinth = new THREE.Group();
    envPlinth.position.y = -1.65;
    const baseDiscA = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.22, 48), marbleMat);
    baseDiscA.position.y = 0.11;
    baseDiscA.receiveShadow = true;
    envPlinth.add(baseDiscA);
    const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.032, 12, 64), goldMat);
    baseTrim.rotation.x = Math.PI / 2;
    baseTrim.position.y = 0.22;
    envPlinth.add(baseTrim);
    const envShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      })
    );
    envShadowPlane.rotation.x = -Math.PI / 2;
    envShadowPlane.position.y = 0.225;
    envPlinth.add(envShadowPlane);
    envelopeRoot.add(envPlinth);

    // Hero envelope body group
    const envelopeGroup = new THREE.Group();
    envelopeGroup.position.set(0, 0.42, 0);
    envelopeGroup.rotation.set(-0.18, -0.22, 0);
    envelopeRoot.add(envelopeGroup);

    const envW = 3.55;
    const envH = 2.42;

    // Back panel
    const envBack = new THREE.Mesh(new THREE.BoxGeometry(envW, envH, 0.055), paperMat);
    envBack.position.z = -0.06;
    envBack.castShadow = true;
    envBack.receiveShadow = true;
    envelopeGroup.add(envBack);

    // Gold foil interior liner sheet
    const envLiner = new THREE.Mesh(new THREE.PlaneGeometry(envW - 0.14, envH - 0.14), innerLinerMat);
    envLiner.position.z = -0.025;
    envelopeGroup.add(envLiner);

    // Front pocket (subtle V-cut envelope silhouette using ExtrudeGeometry)
    const pocketShape = new THREE.Shape();
    pocketShape.moveTo(-envW / 2, -envH / 2);
    pocketShape.lineTo(envW / 2, -envH / 2);
    pocketShape.lineTo(envW / 2, envH / 2);
    pocketShape.lineTo(0, -0.1);
    pocketShape.lineTo(-envW / 2, envH / 2);
    pocketShape.closePath();
    const pocketGeo = new THREE.ExtrudeGeometry(pocketShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    const envPocket = new THREE.Mesh(pocketGeo, paperMat);
    envPocket.position.z = 0.045;
    envPocket.castShadow = true;
    envPocket.receiveShadow = true;
    envelopeGroup.add(envPocket);

    // Gold trim along lower pocket edge
    const pocketEdgeGeo = new THREE.BoxGeometry(envW + 0.02, 0.032, 0.02);
    const pocketEdgeBottom = new THREE.Mesh(pocketEdgeGeo, goldMat);
    pocketEdgeBottom.position.set(0, -envH / 2, 0.092);
    envelopeGroup.add(pocketEdgeBottom);

    // Inner Invitation Card (slides out upward on open!)
    const cardGroup = new THREE.Group();
    cardGroup.position.set(0, 0.02, 0.01);
    const cardBacking = new THREE.Mesh(new THREE.BoxGeometry(3.16, 2.18, 0.028), goldMat);
    cardGroup.add(cardBacking);
    const cardFront = new THREE.Mesh(new THREE.PlaneGeometry(3.06, 2.08), cardFaceMat);
    cardFront.position.z = 0.018;
    cardGroup.add(cardFront);
    const cardBack = new THREE.Mesh(new THREE.PlaneGeometry(3.06, 2.08), paperMat);
    cardBack.rotation.y = Math.PI;
    cardBack.position.z = -0.018;
    cardGroup.add(cardBack);
    envelopeGroup.add(cardGroup);

    // Hinged triangular top flap pivoted at top crease y = envH / 2
    const flapPivot = new THREE.Group();
    flapPivot.position.set(0, envH / 2, 0.075);
    const flapShape = new THREE.Shape();
    flapShape.moveTo(-envW / 2, 0);
    flapShape.lineTo(envW / 2, 0);
    flapShape.lineTo(0, -1.48);
    flapShape.closePath();
    const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    const flapMesh = new THREE.Mesh(flapGeo, paperMat);
    flapMesh.castShadow = true;
    flapPivot.add(flapMesh);

    const flapInnerMesh = new THREE.Mesh(new THREE.ShapeGeometry(flapShape), innerLinerMat);
    flapInnerMesh.position.z = -0.004;
    flapPivot.add(flapInnerMesh);

    // Sculpted Wax Seal mounted near flap apex
    const sealGroup = new THREE.Group();
    sealGroup.position.set(0, -1.32, 0.068);
    const sealBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.08, 24), waxMat);
    sealBody.rotation.x = Math.PI / 2;
    sealGroup.add(sealBody);
    const sealRim = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.042, 12, 32), goldMat);
    sealRim.position.z = 0.028;
    sealGroup.add(sealRim);
    const sealStamp = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), waxFaceMat);
    sealStamp.position.z = 0.046;
    sealGroup.add(sealStamp);
    flapPivot.add(sealGroup);
    envelopeGroup.add(flapPivot);

    // Interlocked wedding rings resting softly on the pedestal beside the envelope
    const splashRings = createInterlockedRingsGroup(goldMat, platinumMat, diamondMat, 0.62);
    splashRings.position.set(1.75, -1.04, 0.92);
    splashRings.rotation.set(0.2, -0.5, 0.1);
    envelopeRoot.add(splashRings);

    // ==================== 2. ROYAL GLASS PAVILION ASSEMBLY ====================
    const pavilionRoot = new THREE.Group();
    pavilionRoot.visible = false;
    scene.add(pavilionRoot);

    // Outer infinite ground floor softly fading into horizon fog
    const outerFloor = new THREE.Mesh(new THREE.CircleGeometry(36, 48), marbleMat);
    outerFloor.rotation.x = -Math.PI / 2;
    outerFloor.position.y = -0.03;
    outerFloor.receiveShadow = true;
    pavilionRoot.add(outerFloor);

    // 3-tier stepped circular marble plinth seated at y = 0
    const tierRadii = [
      { r: 4.5, h: 0.16, y: 0.08 },
      { r: 3.9, h: 0.16, y: 0.24 },
      { r: 3.25, h: 0.18, y: 0.41 },
    ];
    tierRadii.forEach((tier, i) => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(tier.r, tier.r + 0.08, tier.h, 48), marbleMat);
      disc.position.y = tier.y;
      disc.receiveShadow = true;
      disc.castShadow = i > 0;
      pavilionRoot.add(disc);

      const trim = new THREE.Mesh(new THREE.TorusGeometry(tier.r - 0.01, 0.022, 10, 64), goldMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = tier.y + tier.h / 2 + 0.008;
      pavilionRoot.add(trim);
    });

    // Reflecting water basin inset on top tier (offset Y to avoid Z-fighting)
    const basinOuterRim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.06, 12, 48), goldMat);
    basinOuterRim.rotation.x = Math.PI / 2;
    basinOuterRim.position.y = 0.52;
    pavilionRoot.add(basinOuterRim);

    const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(1.73, 48), waterMat);
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.y = 0.522;
    waterDisc.receiveShadow = true;
    pavilionRoot.add(waterDisc);

    const contactDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(9.4, 9.4),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.42,
      })
    );
    contactDisc.rotation.x = -Math.PI / 2;
    contactDisc.position.y = 0.006;
    pavilionRoot.add(contactDisc);

    // 6 Classical Fluted Columns arranged radially + Curved Golden Archways
    const colCount = 6;
    const colRadius = 2.95;
    const colHeight = 3.65;
    const colTopY = 0.5 + colHeight;

    for (let i = 0; i < colCount; i++) {
      const a = (i / colCount) * Math.PI * 2 + Math.PI / 6;
      const cx = Math.cos(a) * colRadius;
      const cz = Math.sin(a) * colRadius;

      const col = createFlutedColumnGroup(colHeight, marbleMat, goldMat);
      col.position.set(cx, 0.5, cz);
      pavilionRoot.add(col);

      // Curved golden arch linking this column to the next column
      const nextA = ((i + 1) / colCount) * Math.PI * 2 + Math.PI / 6;
      const nx = Math.cos(nextA) * colRadius;
      const nz = Math.sin(nextA) * colRadius;
      const midA = (a + nextA) / 2;
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx, colTopY - 0.05, cz),
        new THREE.Vector3(Math.cos(a + (nextA - a) * 0.25) * colRadius, colTopY + 0.85, Math.sin(a + (nextA - a) * 0.25) * colRadius),
        new THREE.Vector3(Math.cos(midA) * colRadius, colTopY + 1.18, Math.sin(midA) * colRadius),
        new THREE.Vector3(Math.cos(a + (nextA - a) * 0.75) * colRadius, colTopY + 0.85, Math.sin(a + (nextA - a) * 0.75) * colRadius),
        new THREE.Vector3(nx, colTopY - 0.05, nz),
      ]);
      const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 22, 0.048, 10, false), goldMat);
      archMesh.castShadow = true;
      pavilionRoot.add(archMesh);

      // Dome crown rib converging to zenith lantern ring
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx, colTopY + 0.04, cz),
        new THREE.Vector3(cx * 0.76, colTopY + 1.55, cz * 0.76),
        new THREE.Vector3(cx * 0.22, colTopY + 2.45, cz * 0.22),
      ]);
      const ribMesh = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 18, 0.036, 8, false), goldMat);
      pavilionRoot.add(ribMesh);
    }

    // Circular upper entablature ring & crowning finial spire
    const entablature = new THREE.Mesh(new THREE.TorusGeometry(colRadius, 0.085, 14, 64), marbleMat);
    entablature.rotation.x = Math.PI / 2;
    entablature.position.y = colTopY;
    pavilionRoot.add(entablature);

    const entabTrim = new THREE.Mesh(new THREE.TorusGeometry(colRadius + 0.06, 0.025, 10, 64), goldMat);
    entabTrim.rotation.x = Math.PI / 2;
    entabTrim.position.y = colTopY + 0.06;
    pavilionRoot.add(entabTrim);

    const lanternRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.052, 12, 32), goldMat);
    lanternRing.rotation.x = Math.PI / 2;
    lanternRing.position.y = colTopY + 2.46;
    pavilionRoot.add(lanternRing);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 16), goldMat);
    finial.position.y = colTopY + 2.86;
    pavilionRoot.add(finial);

    // Hanging Chandelier core inside dome
    const chandelier = new THREE.Group();
    chandelier.position.y = colTopY + 1.25;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 8), goldMat);
    chain.position.y = 0.6;
    chandelier.add(chain);
    const chanRingA = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.022, 10, 32), goldMat);
    chanRingA.rotation.x = Math.PI / 2;
    chandelier.add(chanRingA);
    const chanCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), glowMat);
    chanCore.position.y = -0.14;
    chandelier.add(chanCore);
    for (let k = 0; k < 8; k++) {
      const ka = (k / 8) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), glowMat);
      bulb.position.set(Math.cos(ka) * 0.68, -0.05, Math.sin(ka) * 0.68);
      chandelier.add(bulb);
    }
    pavilionRoot.add(chandelier);

    // Hero Centerpiece Interlocked Wedding Rings hovering gracefully over water basin
    const heroRings = createInterlockedRingsGroup(goldMat, platinumMat, diamondMat, 1.08);
    heroRings.position.set(0, 1.95, 0);
    pavilionRoot.add(heroRings);

    // Subtle concentric floating halo rings framing the altar centerpiece
    const haloRingA = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.014, 10, 64), goldMat);
    haloRingA.position.set(0, 1.95, 0);
    haloRingA.rotation.set(Math.PI / 2.2, 0.25, 0);
    pavilionRoot.add(haloRingA);

    const haloRingB = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.01, 10, 64), platinumMat);
    haloRingB.position.set(0, 1.95, 0);
    haloRingB.rotation.set(-Math.PI / 2.6, -0.35, 0);
    pavilionRoot.add(haloRingB);

    // ==================== 3. SHARED INSTANCED 3D PETALS & GOLDEN SPARKLES ====================
    const PETAL_COUNT = 64;
    const petalGeo = createPetalGeometry();
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const petalsMesh = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
    petalsMesh.frustumCulled = false;

    const petalData = Array.from({ length: PETAL_COUNT }, (_, i) => {
      const seed = (i + 1) * 9301;
      const r1 = ((Math.sin(seed) * 43758.5453) % 1 + 1) % 1;
      const r2 = ((Math.sin(seed * 1.7) * 43758.5453) % 1 + 1) % 1;
      const r3 = ((Math.sin(seed * 2.3) * 43758.5453) % 1 + 1) % 1;
      return {
        angle: r1 * Math.PI * 2,
        radius: 1.4 + r2 * 4.8,
        yOffset: r3 * 6.5 - 1.5,
        speed: 0.24 + r2 * 0.35,
        swaySpeed: 0.6 + r3 * 0.9,
        scale: 0.72 + r1 * 0.75,
        rotSpeed: (r1 - 0.5) * 1.6,
        colorIdx: i % 3,
      };
    });
    scene.add(petalsMesh);

    const SPARKLE_COUNT = 44;
    const sparkleGeo = new THREE.OctahedronGeometry(0.036, 0);
    const sparklesMesh = new THREE.InstancedMesh(sparkleGeo, glowMat, SPARKLE_COUNT);
    sparklesMesh.frustumCulled = false;
    const sparkleData = Array.from({ length: SPARKLE_COUNT }, (_, i) => {
      const r1 = ((Math.sin((i + 7) * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const r2 = ((Math.sin((i + 19) * 78.233) * 43758.5453) % 1 + 1) % 1;
      return {
        angle: r1 * Math.PI * 2,
        radius: 0.9 + r2 * 4.4,
        yOffset: r1 * 6.0,
        speed: 0.14 + r2 * 0.28,
        scale: 0.5 + r1 * 1.1,
      };
    });
    scene.add(sparklesMesh);

    // Apply atmosphere helper (updates smoothly on switch)
    let activeAtmo: AureliaAtmosphereId = atmosphereRef.current;
    const applyAtmosphere = (id: AureliaAtmosphereId) => {
      const pal = AURELIA_ATMOSPHERES[id];
      scene.background = new THREE.Color(pal.bgHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.set(pal.fogHex);
        scene.fog.density = pal.fogDensity;
      }
      hemiLight.color.set(pal.hemiSky);
      hemiLight.groundColor.set(pal.hemiGround);
      hemiLight.intensity = pal.hemiIntensity;
      keyLight.color.set(pal.keyColor);
      keyLight.intensity = pal.keyIntensity;
      rimLight.color.set(pal.rimColor);
      rimLight.intensity = pal.rimIntensity;
      fillPoint.color.set(pal.fillColor);
      fillPoint.intensity = pal.fillIntensity;
      marbleMat.color.set(pal.marbleTint);
      goldMat.color.set(pal.metalColor);
      paperMat.color.set(pal.paperColor);
      waxMat.color.set(pal.waxColor);
      waterMat.color.set(pal.waterColor);

      for (let i = 0; i < PETAL_COUNT; i++) {
        _color.set(pal.petalColors[petalData[i].colorIdx]);
        petalsMesh.setColorAt(i, _color);
      }
      if (petalsMesh.instanceColor) petalsMesh.instanceColor.needsUpdate = true;
      petalsMesh.computeBoundingSphere();
      sparklesMesh.computeBoundingSphere();
    };
    applyAtmosphere(activeAtmo);

    // Dynamic canvas card texture updater when couple details change
    cardTexUpdaterRef.current = () => {
      const pal = AURELIA_ATMOSPHERES[atmosphereRef.current];
      const nextTex = createInvitationCardTexture({
        ...cardDataRef.current,
        paperColor: pal.paperColor,
        maxAniso,
      });
      cardFaceMat.map = nextTex;
      cardFaceMat.needsUpdate = true;
      cardTex.dispose();
      cardTex = nextTex;
    };

    // Pre-warm shaders once on real GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Responsive ResizeObserver
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth || 390, 200);
      const h = Math.max(container.clientHeight || 680, 200);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // WebGL Context Loss Safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      applyAtmosphere(atmosphereRef.current);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Animation loop with software WebGL afterDraw pacing
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let flapOpenAmount = 0;
    let cardLiftAmount = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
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
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const curPhase = phaseRef.current;
      const curAtmo = atmosphereRef.current;
      const curScroll = scrollRef.current;
      const isExplore = exploreRef.current;

      if (curAtmo !== activeAtmo) {
        activeAtmo = curAtmo;
        applyAtmosphere(curAtmo);
        cardTexUpdaterRef.current?.();
      }

      const showEnvelope = curPhase === 'envelope' || curPhase === 'opening';
      envelopeRoot.visible = showEnvelope;
      pavilionRoot.visible = !showEnvelope;

      controls.enabled = curPhase === 'envelope' || isExplore;

      if (showEnvelope) {
        const targetFlap = curPhase === 'opening' ? 1 : 0;
        const targetLift = curPhase === 'opening' ? 1 : 0;
        flapOpenAmount = THREE.MathUtils.damp(flapOpenAmount, targetFlap, 4.2, dt);
        cardLiftAmount = THREE.MathUtils.damp(cardLiftAmount, targetLift, 3.4, dt);

        flapPivot.rotation.x = -flapOpenAmount * Math.PI * 0.88;
        cardGroup.position.y = 0.02 + cardLiftAmount * 1.48;
        cardGroup.position.z = 0.01 + cardLiftAmount * 0.42;
        cardGroup.rotation.x = cardLiftAmount * 0.14;

        envelopeGroup.position.y = 0.42 + Math.sin(elapsed * 1.25) * 0.08;
        envelopeGroup.rotation.y = -0.18 + Math.sin(elapsed * 0.55) * 0.14;
        splashRings.rotation.y = -0.5 + elapsed * 0.32;

        if (!userDragging && now > userOverrideUntil) {
          _vecA.set(
            curPhase === 'opening' ? 0 : Math.sin(elapsed * 0.32) * 0.45,
            curPhase === 'opening' ? 1.65 : 1.05,
            curPhase === 'opening' ? 6.1 : 7.6
          );
          _vecB.set(0, curPhase === 'opening' ? 0.85 : 0.2, 0);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _vecA.x, 3.0, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _vecA.y, 3.0, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _vecA.z, 3.0, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _vecB.x, 3.0, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _vecB.y, 3.0, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _vecB.z, 3.0, dt);
        }
      } else {
        // Living 3D pavilion ambient motion
        heroRings.rotation.y = elapsed * 0.42;
        heroRings.position.y = 1.96 + Math.sin(elapsed * 1.1) * 0.1;
        haloRingA.rotation.z = elapsed * 0.22;
        haloRingB.rotation.z = -elapsed * 0.18;
        chandelier.rotation.y = elapsed * 0.14;

        // Scroll-choreographed camera framing when browsing invitation cards
        if (!isExplore && !userDragging && now > userOverrideUntil) {
          const orbitAngle = curScroll * Math.PI * 1.35 + Math.sin(elapsed * 0.25) * 0.12;
          const dist = 8.4 - Math.sin(curScroll * Math.PI) * 1.6;
          const elev = 2.6 + Math.sin(curScroll * Math.PI * 1.5) * 1.45;
          _vecA.set(Math.sin(orbitAngle) * dist, elev, Math.cos(orbitAngle) * dist);
          _vecB.set(0, 1.95 - curScroll * 0.35, 0);

          camera.position.x = THREE.MathUtils.damp(camera.position.x, _vecA.x, 3.2, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _vecA.y, 3.2, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _vecA.z, 3.2, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _vecB.x, 3.2, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _vecB.y, 3.2, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _vecB.z, 3.2, dt);
        }
      }

      // Animate instanced 3D silk petals
      for (let i = 0; i < PETAL_COUNT; i++) {
        const p = petalData[i];
        const yRange = 7.2;
        const py = ((p.yOffset - elapsed * p.speed) % yRange + yRange) % yRange - 1.4;
        const ang = p.angle + Math.sin(elapsed * p.swaySpeed + i) * 0.28 + elapsed * 0.05;
        _dummy.position.set(Math.cos(ang) * p.radius, py, Math.sin(ang) * p.radius);
        _dummy.rotation.set(
          elapsed * p.rotSpeed + i,
          elapsed * p.swaySpeed * 0.8 + i * 0.5,
          elapsed * p.rotSpeed * 0.7
        );
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        petalsMesh.setMatrixAt(i, _dummy.matrix);
      }
      petalsMesh.instanceMatrix.needsUpdate = true;

      // Animate rising warm champagne sparkles
      for (let i = 0; i < SPARKLE_COUNT; i++) {
        const s = sparkleData[i];
        const yRange = 6.2;
        const sy = ((s.yOffset + elapsed * s.speed) % yRange + yRange) % yRange - 0.5;
        const sa = s.angle + elapsed * 0.09;
        _dummy.position.set(Math.cos(sa) * s.radius, sy, Math.sin(sa) * s.radius);
        _dummy.rotation.set(elapsed + i, elapsed * 1.3, 0);
        const pulse = 0.7 + 0.35 * Math.sin(elapsed * 2.2 + i * 1.7);
        _dummy.scale.setScalar(s.scale * pulse);
        _dummy.updateMatrix();
        sparklesMesh.setMatrixAt(i, _dummy.matrix);
      }
      sparklesMesh.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      cardTexUpdaterRef.current = null;
      disposeObjectTree(envelopeRoot);
      disposeObjectTree(pavilionRoot);
      petalsMesh.geometry.dispose();
      petalMat.dispose();
      sparklesMesh.geometry.dispose();
      glowMat.dispose();
      marbleMap.dispose();
      marbleRough.dispose();
      brushedMetalTex.dispose();
      paperGrainTex.dispose();
      contactShadowTex.dispose();
      waxSealTex.dispose();
      cardTex.dispose();
      envTarget.dispose();
      if (softboxLeft) softboxLeft.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="w-full h-full relative overflow-hidden bg-[#12100E]">
        {fallbackImage && (
          <img
            src={fallbackImage}
            alt="Aurelia 3D Pavilion"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-70"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(223,192,133,0.18), rgba(18,16,14,0.88))',
          }}
        />
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full select-none touch-none" />;
};
