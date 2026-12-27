import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  TERRAIN_PERIOD,
  getTerrainHeight,
  createAsphaltTextures,
  createTerrainTextures,
  createSpruceTreeTexture,
  buildSpruceCardGeometry,
  createConcreteTexture,
  createGantrySignTexture,
  createRoadSignTexture,
  createGlowTexture,
  createShadowTexture,
  createSkyMaterial,
  createEnvironmentMaps,
  buildSculptedCar,
} from '../utils/highwayAssets';

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Photorealistic 60fps 3D European / Ukrainian Expressway Scene
 * - Physically-inspired atmospheric sky dome with animated FBM clouds, sun/dusk glow & stars
 * - High-res procedural PBR asphalt (albedo + wet-sheen roughness + micro-grain bump + ДСТУ markings)
 * - Dynamic PMREM sky reflections on galvanized guardrails, wet wheel tracks & clearcoat cars
 * - Seamless periodic Carpathian foothills, distant alpine mountain pass & 280 instanced spruce conifers
 * - Concrete central New Jersey barrier, twin-arm LED highway streetlights with volumetric glow pools,
 *   authentic Ukrainian overhead gantries (E40 / M06) & roadside ПДР signposts
 * - Dynamic sculpted modern traffic (same-direction LED taillights + oncoming LED headlights)
 */
export function HighwayScene3D({
  mode = 'active',
  theme = 'dark',
  dimmed = false,
  intensity = 'balanced',
  pulseKey = 0,
}) {
  const containerRef = useRef(null);
  const stateRef = useRef({
    theme,
    mode,
    dimmed,
    boost: 0,
    mouseX: 0,
    mouseY: 0,
  });

  useEffect(() => {
    stateRef.current.theme = theme;
  }, [theme]);

  useEffect(() => {
    stateRef.current.mode = mode;
  }, [mode]);

  useEffect(() => {
    stateRef.current.dimmed = dimmed;
  }, [dimmed]);

  useEffect(() => {
    if (pulseKey > 0) {
      stateRef.current.boost = 1.45;
    }
  }, [pulseKey]);

  useEffect(() => {
    if (mode === 'off') return;
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = theme === 'light' ? 1.04 : 1.16;

    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / window.innerHeight,
      0.2,
      480
    );
    camera.position.set(0.2, 1.88, 11.5);
    camera.lookAt(-0.35, 1.55, -90);

    const isLightInit = stateRef.current.theme === 'light';
    const fog = new THREE.FogExp2(isLightInit ? 0xc8dced : 0x161c2a, isLightInit ? 0.0048 : 0.0068);
    scene.fog = fog;

    // Track disposable GPU resources
    const disposables = [];
    const track = (obj) => {
      disposables.push(obj);
      return obj;
    };

    // 1. Dynamic PBR Environment Reflections (Dark Twilight vs Light Daylight)
    const { darkRT, lightRT } = createEnvironmentMaps(renderer);
    track(darkRT);
    track(lightRT);
    scene.environment = isLightInit ? lightRT.texture : darkRT.texture;
    scene.environmentIntensity = isLightInit ? 0.95 : 0.85;

    // 2. Atmospheric Sky Dome (Rayleigh + Mie + Drifting FBM Clouds + Stars)
    const skyGeo = track(new THREE.SphereGeometry(390, 32, 20));
    const skyMat = track(createSkyMaterial());
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // 3. Physically Motivated Lights + Real Car Headlight Beams
    const hemiLight = new THREE.HemisphereLight(
      isLightInit ? 0xcce5ff : 0x3b588c,
      isLightInit ? 0x4b5446 : 0x151418,
      isLightInit ? 1.15 : 0.65
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      isLightInit ? 0xfff4de : 0xff9a4d,
      isLightInit ? 2.15 : 1.45
    );
    sunLight.position.set(-28, isLightInit ? 64 : 18, -140);
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(
      isLightInit ? 0x99c6f2 : 0x355c99,
      isLightInit ? 0.45 : 0.55
    );
    fillLight.position.set(22, 16, 20);
    scene.add(fillLight);

    // Our vehicle's real-time LED Headlight SpotLights (active in Night/Twilight mode)
    const headLightL = new THREE.SpotLight(0xfff1d6, isLightInit ? 0 : 34, 62, Math.PI / 5.4, 0.55, 1.35);
    headLightL.position.set(-0.65, 0.95, 10.6);
    headLightL.target.position.set(-0.3, 0.1, -26);
    scene.add(headLightL);
    scene.add(headLightL.target);

    const headLightR = new THREE.SpotLight(0xfff1d6, isLightInit ? 0 : 34, 62, Math.PI / 5.4, 0.55, 1.35);
    headLightR.position.set(1.05, 0.95, 10.6);
    headLightR.target.position.set(1.2, 0.1, -26);
    scene.add(headLightR);
    scene.add(headLightR.target);

    // 4. High-Res Procedural PBR Dual-Carriageway Asphalt
    const ROAD_LEN = 280;
    const TILE_LEN = ROAD_LEN / 14; // 20m per repeating asphalt tile

    const mainRoadTex = createAsphaltTextures(maxAniso, false);
    const oppRoadTex = createAsphaltTextures(maxAniso, true);
    track(mainRoadTex.map);
    track(mainRoadTex.roughnessMap);
    track(mainRoadTex.bumpMap);
    track(oppRoadTex.map);
    track(oppRoadTex.roughnessMap);
    track(oppRoadTex.bumpMap);

    const roadGeo = track(new THREE.PlaneGeometry(8.6, ROAD_LEN));
    roadGeo.rotateX(-Math.PI / 2);

    const mainRoadMat = track(
      new THREE.MeshStandardMaterial({
        map: mainRoadTex.map,
        roughnessMap: mainRoadTex.roughnessMap,
        bumpMap: mainRoadTex.bumpMap,
        bumpScale: 0.04,
        roughness: 0.92,
        metalness: 0.14,
      })
    );
    const mainRoad = new THREE.Mesh(roadGeo, mainRoadMat);
    mainRoad.position.set(0.2, 0, -124);
    scene.add(mainRoad);

    const oppRoadMat = track(
      new THREE.MeshStandardMaterial({
        map: oppRoadTex.map,
        roughnessMap: oppRoadTex.roughnessMap,
        bumpMap: oppRoadTex.bumpMap,
        bumpScale: 0.04,
        roughness: 0.92,
        metalness: 0.14,
      })
    );
    const oppRoad = new THREE.Mesh(roadGeo, oppRoadMat);
    oppRoad.position.set(-9.8, 0, -124);
    scene.add(oppRoad);

    // Compact gravel shoulders flanking the outer edges & central median base
    const gravelMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x2c2f34,
        roughness: 0.96,
        metalness: 0.02,
      })
    );
    const gravelBaseGeo = track(new THREE.PlaneGeometry(24.5, ROAD_LEN));
    gravelBaseGeo.rotateX(-Math.PI / 2);
    const gravelBase = new THREE.Mesh(gravelBaseGeo, gravelMat);
    gravelBase.position.set(-4.6, -0.04, -124);
    scene.add(gravelBase);

    // 5. Concrete Central New Jersey Barrier (profiled extruded shape along Z)
    const concreteTex = track(createConcreteTexture(maxAniso));
    const jerseyShape = new THREE.Shape();
    jerseyShape.moveTo(-0.42, 0);
    jerseyShape.lineTo(0.42, 0);
    jerseyShape.lineTo(0.36, 0.24);
    jerseyShape.lineTo(0.16, 0.44);
    jerseyShape.lineTo(0.13, 0.94);
    jerseyShape.lineTo(-0.13, 0.94);
    jerseyShape.lineTo(-0.16, 0.44);
    jerseyShape.lineTo(-0.36, 0.24);
    jerseyShape.closePath();

    const jerseyGeo = track(
      new THREE.ExtrudeGeometry(jerseyShape, {
        depth: ROAD_LEN,
        bevelEnabled: false,
        steps: 1,
      })
    );
    // Align UV x along extrusion length so concrete texture tiles cleanly
    const jPos = jerseyGeo.getAttribute('position');
    const jUV = jerseyGeo.getAttribute('uv');
    for (let i = 0; i < jPos.count; i++) {
      jUV.setXY(i, jPos.getZ(i) / ROAD_LEN, jPos.getY(i));
    }
    const jerseyMat = track(
      new THREE.MeshStandardMaterial({
        map: concreteTex,
        roughness: 0.88,
        metalness: 0.05,
      })
    );
    const jerseyBarrier = new THREE.Mesh(jerseyGeo, jerseyMat);
    jerseyBarrier.position.set(-4.8, -0.02, -264);
    scene.add(jerseyBarrier);

    // 6. Galvanized Steel W-Beam Outer Guardrails (Left & Right)
    const galvSteelMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x9aa4b2,
        roughness: 0.36,
        metalness: 0.78,
      })
    );
    const railBeamGeo = track(new THREE.BoxGeometry(0.11, 0.32, ROAD_LEN));
    const rightRail = new THREE.Mesh(railBeamGeo, galvSteelMat);
    rightRail.position.set(5.15, 0.68, -124);
    scene.add(rightRail);

    const leftRail = new THREE.Mesh(railBeamGeo, galvSteelMat);
    leftRail.position.set(-14.75, 0.68, -124);
    scene.add(leftRail);

    // Instanced Guardrail Steel I-Posts + Retro-Reflective Ukrainian Delineator Posts (сигнальні стовпчики)
    const postSpacing = 6;
    const postCountPerSide = 44;
    const postSpan = postCountPerSide * postSpacing;
    const postGeo = track(new THREE.BoxGeometry(0.1, 0.85, 0.1));
    const postsMesh = new THREE.InstancedMesh(postGeo, galvSteelMat, postCountPerSide * 2);

    const delinSpacing = 18;
    const delinCount = 15;
    const delinSpan = delinCount * delinSpacing;
    const delinBodyGeo = track(new THREE.BoxGeometry(0.11, 0.88, 0.06));
    const delinBodyMat = track(
      new THREE.MeshStandardMaterial({ color: 0xeaeef4, roughness: 0.45, metalness: 0.05 })
    );
    const delinBodyMesh = new THREE.InstancedMesh(delinBodyGeo, delinBodyMat, delinCount);

    const delinRedGeo = track(new THREE.BoxGeometry(0.12, 0.16, 0.07));
    const delinRedMat = track(new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    const delinRedMesh = new THREE.InstancedMesh(delinRedGeo, delinRedMat, delinCount);

    const delinAmberGeo = track(new THREE.BoxGeometry(0.16, 0.11, 0.06));
    const delinAmberMat = track(new THREE.MeshBasicMaterial({ color: 0xffb020 }));
    const delinAmberMesh = new THREE.InstancedMesh(delinAmberGeo, delinAmberMat, delinCount);

    scene.add(postsMesh);
    scene.add(delinBodyMesh);
    scene.add(delinRedMesh);
    scene.add(delinAmberMesh);

    const dummy = new THREE.Object3D();

    // 7. Twin-Arm Galvanized Highway Streetlights along Central Median + Volumetric Glow Pools
    const warmGlowTex = track(
      createGlowTexture('rgba(255, 224, 168, 0.95)', 'rgba(255, 166, 74, 0.42)')
    );
    const roadPoolTex = track(
      createGlowTexture('rgba(255, 198, 125, 0.52)', 'rgba(255, 148, 60, 0.18)')
    );
    const redGlowTex = track(
      createGlowTexture('rgba(255, 76, 62, 0.95)', 'rgba(220, 24, 24, 0.34)')
    );
    const whiteGlowTex = track(
      createGlowTexture('rgba(255, 248, 228, 0.95)', 'rgba(205, 226, 255, 0.32)')
    );
    const shadowTex = track(createShadowTexture());

    const poleMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x8692a2,
        roughness: 0.34,
        metalness: 0.8,
      })
    );
    const fixtureMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x2a303a,
        roughness: 0.5,
        metalness: 0.6,
      })
    );
    const bulbMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffe4b3,
      })
    );
    const lampSpriteMat = track(
      new THREE.SpriteMaterial({
        map: warmGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: isLightInit ? 0 : 0.72,
      })
    );
    const lampPoolMat = track(
      new THREE.MeshBasicMaterial({
        map: roadPoolTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: isLightInit ? 0 : 0.32,
      })
    );

    const poleGeo = track(new THREE.CylinderGeometry(0.08, 0.15, 8.8, 8));
    const armGeo = track(new THREE.CylinderGeometry(0.045, 0.06, 2.75, 6));
    const headHousingGeo = track(new THREE.BoxGeometry(0.75, 0.14, 0.34));
    const bulbGeo = track(new THREE.PlaneGeometry(0.62, 0.24));
    bulbGeo.rotateX(Math.PI / 2);
    const poolQuadGeo = track(new THREE.PlaneGeometry(7.2, 16.5));
    poolQuadGeo.rotateX(-Math.PI / 2);

    const lampCount = 9;
    const lampSpacing = 32;
    const lampSpan = lampCount * lampSpacing;
    const lamps = [];

    for (let i = 0; i < lampCount; i++) {
      const grp = new THREE.Group();

      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(0, 4.4, 0);
      grp.add(pole);

      // Right luminaire arm (curves gracefully upward & outward over our carriageway)
      const armR = new THREE.Mesh(armGeo, poleMat);
      armR.rotation.z = -1.36;
      armR.position.set(1.25, 8.82, 0);
      grp.add(armR);
      const housingR = new THREE.Mesh(headHousingGeo, fixtureMat);
      housingR.position.set(2.55, 9.1, 0);
      grp.add(housingR);
      const bulbR = new THREE.Mesh(bulbGeo, bulbMat);
      bulbR.position.set(2.55, 9.02, 0);
      grp.add(bulbR);
      const glowR = new THREE.Sprite(lampSpriteMat);
      glowR.position.set(2.55, 8.95, 0);
      glowR.scale.set(4.6, 3.6, 1);
      grp.add(glowR);

      // Warm reflection pool on our damp asphalt carriageway
      const poolR = new THREE.Mesh(poolQuadGeo, lampPoolMat);
      poolR.position.set(3.4, 0.018, 0);
      grp.add(poolR);

      // Left luminaire arm (curves gracefully upward & outward over oncoming carriageway)
      const armL = new THREE.Mesh(armGeo, poleMat);
      armL.rotation.z = 1.36;
      armL.position.set(-1.25, 8.82, 0);
      grp.add(armL);
      const housingL = new THREE.Mesh(headHousingGeo, fixtureMat);
      housingL.position.set(-2.55, 9.1, 0);
      grp.add(housingL);
      const bulbL = new THREE.Mesh(bulbGeo, bulbMat);
      bulbL.position.set(-2.55, 9.02, 0);
      grp.add(bulbL);
      const glowL = new THREE.Sprite(lampSpriteMat);
      glowL.position.set(-2.55, 8.95, 0);
      glowL.scale.set(4.6, 3.6, 1);
      grp.add(glowL);

      const poolL = new THREE.Mesh(poolQuadGeo, lampPoolMat);
      poolL.position.set(-3.4, 0.018, 0);
      grp.add(poolL);

      grp.position.set(-4.8, 0, 8 - i * lampSpacing);
      scene.add(grp);
      lamps.push(grp);
    }

    // 8. Authentic Ukrainian Overhead Highway Gantries (E40 / M06) + Roadside ПДР Signs
    const gantrySignTex0 = track(createGantrySignTexture(0));
    const gantrySignTex1 = track(createGantrySignTexture(1));
    const gantryColGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 8.4, 8));
    const gantryBarGeo = track(new THREE.BoxGeometry(11.4, 0.24, 0.28));
    const gantryBoardGeo = track(new THREE.BoxGeometry(8.2, 2.05, 0.14));
    const gantryBackMat = track(
      new THREE.MeshStandardMaterial({ color: 0x5c6672, roughness: 0.55, metalness: 0.65 })
    );

    const buildGantry = (signTex, startZ) => {
      const g = new THREE.Group();
      const leftCol = new THREE.Mesh(gantryColGeo, poleMat);
      leftCol.position.set(-5.0, 4.2, 0);
      g.add(leftCol);

      const rightCol = new THREE.Mesh(gantryColGeo, poleMat);
      rightCol.position.set(5.45, 4.2, 0);
      g.add(rightCol);

      const topBar = new THREE.Mesh(gantryBarGeo, poleMat);
      topBar.position.set(0.22, 8.1, 0);
      g.add(topBar);
      const lowerBar = new THREE.Mesh(gantryBarGeo, poleMat);
      lowerBar.position.set(0.22, 7.1, 0);
      g.add(lowerBar);

      const faceMat = track(
        new THREE.MeshStandardMaterial({
          map: signTex,
          roughness: 0.38,
          metalness: 0.15,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: signTex,
          emissiveIntensity: isLightInit ? 0.08 : 0.28,
        })
      );
      const board = new THREE.Mesh(gantryBoardGeo, [
        gantryBackMat,
        gantryBackMat,
        gantryBackMat,
        gantryBackMat,
        faceMat, // +Z faces the approaching driver!
        gantryBackMat,
      ]);
      board.position.set(0.22, 7.55, 0.18);
      g.add(board);

      g.position.set(0, 0, startZ);
      scene.add(g);
      return { group: g, faceMat };
    };

    const gantries = [
      buildGantry(gantrySignTex0, -78),
      buildGantry(gantrySignTex1, -238),
    ];
    const gantrySpan = 320;

    // Roadside real Ukrainian ПДР Signposts on Right Verge
    const signPoleGeo = track(new THREE.CylinderGeometry(0.045, 0.055, 3.3, 6));
    const signPlateGeo = track(new THREE.PlaneGeometry(1.05, 1.05));
    const signTypes = ['motorway', 'speed110', 'priority'];
    const roadsideSigns = signTypes.map((type, idx) => {
      const tex = track(createRoadSignTexture(type));
      const mat = track(
        new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.2,
          roughness: 0.35,
          metalness: 0.12,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: tex,
          emissiveIntensity: isLightInit ? 0.05 : 0.24,
        })
      );
      const grp = new THREE.Group();
      const pole = new THREE.Mesh(signPoleGeo, poleMat);
      pole.position.set(0, 1.65, 0);
      grp.add(pole);

      const plate = new THREE.Mesh(signPlateGeo, mat);
      plate.position.set(0, 2.85, 0.06);
      grp.add(plate);

      grp.position.set(5.95, 0, -26 - idx * 85);
      scene.add(grp);
      return { group: grp, mat };
    });
    const signSpan = signTypes.length * 85;

    // 9. Seamless Periodic 3D Rolling Terrain + 280 Instanced Carpathian Spruce Conifers
    const buildTerrainGeometry = () => {
      const width = 185;
      const segX = 88;
      const segZ = 64;
      const geo = new THREE.PlaneGeometry(width, TERRAIN_PERIOD, segX, segZ);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.getAttribute('position');
      const colors = new Float32Array(pos.count * 3);
      const cGravel = new THREE.Color(0x4c4d49);
      const cGrass = new THREE.Color(0x3a5832);
      const cForest = new THREE.Color(0x28432a);
      const cRock = new THREE.Color(0x5d5852);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) - 4.2; // center around the divided highway corridor
        const z = pos.getZ(i);
        const y = getTerrainHeight(x, z);
        pos.setXYZ(i, x, y, z);

        if (y < 0.25) {
          tmp.copy(cGravel);
        } else if (y < 3.6) {
          tmp.copy(cGravel).lerp(cGrass, Math.min(1, (y - 0.25) / 2.2));
        } else if (y < 14) {
          tmp.copy(cGrass).lerp(cForest, Math.min(1, (y - 3.6) / 8));
        } else {
          tmp.copy(cForest).lerp(cRock, Math.min(1, (y - 14) / 14));
        }
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      return geo;
    };

    const terrainTex = createTerrainTextures(maxAniso);
    track(terrainTex.map);
    track(terrainTex.bumpMap);

    const terrainGeo = track(buildTerrainGeometry());
    const terrainMat = track(
      new THREE.MeshStandardMaterial({
        map: terrainTex.map,
        bumpMap: terrainTex.bumpMap,
        bumpScale: 0.38,
        vertexColors: true,
        roughness: 0.94,
        metalness: 0.02,
      })
    );

    const spruceTex = track(createSpruceTreeTexture(maxAniso));
    const coniferGeo = track(buildSpruceCardGeometry());
    const coniferMat = track(
      new THREE.MeshStandardMaterial({
        map: spruceTex,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        roughness: 0.88,
        metalness: 0.02,
      })
    );

    const buildTerrainChunk = (startZ, seedOffset) => {
      const chunk = new THREE.Group();
      const mesh = new THREE.Mesh(terrainGeo, terrainMat);
      chunk.add(mesh);

      // Populate 220 lush botanical alpha-cutout spruce conifers firmly rooted on left & right hills
      const rand = seededRand(1200 + seedOffset);
      const treeCount = 220;
      const trees = new THREE.InstancedMesh(coniferGeo, coniferMat, treeCount);
      const tint = new THREE.Color();

      for (let i = 0; i < treeCount; i++) {
        const rightSide = i % 2 === 0;
        const x = rightSide
          ? 8.8 + Math.pow(rand(), 1.32) * 66
          : -17.4 - Math.pow(rand(), 1.32) * 66;
        const z = (rand() - 0.5) * TERRAIN_PERIOD;
        const y = getTerrainHeight(x, z) - 0.35;
        const sc = 0.72 + rand() * 1.12;

        dummy.position.set(x, y, z);
        dummy.rotation.set(
          (rand() - 0.5) * 0.05,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 0.05
        );
        dummy.scale.set(
          sc * (0.85 + rand() * 0.32),
          sc * (0.88 + rand() * 0.42),
          sc * (0.85 + rand() * 0.32)
        );
        dummy.updateMatrix();
        trees.setMatrixAt(i, dummy.matrix);

        // Rich natural forest green/olive variation across individual conifers
        const shade = 0.72 + rand() * 0.46;
        tint.setRGB(shade * 0.94, shade * 1.05, shade * 0.92);
        trees.setColorAt(i, tint);
      }
      trees.instanceMatrix.needsUpdate = true;
      if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
      chunk.add(trees);

      chunk.position.set(0, 0, startZ);
      scene.add(chunk);
      return chunk;
    };

    const terrainChunks = [
      buildTerrainChunk(-100, 11),
      buildTerrainChunk(-100 - TERRAIN_PERIOD, 97),
    ];

    // 10. Distant Majestic Mountain Silhouette Range Wrapping the Horizon Pass
    const buildHorizonMountains = (zPos, baseHeight, colorHex, seedVal) => {
      const segs = 120;
      const spanX = 560;
      const geo = new THREE.PlaneGeometry(spanX, 1, segs, 1);
      const pos = geo.getAttribute('position');
      for (let i = 0; i <= segs; i++) {
        const x = pos.getX(i);
        // Dramatic alpine valley dip directly behind the vanishing highway!
        const valleyDip = 1 - 0.78 * Math.exp(-Math.pow((x + 6) / 68, 2));
        const ridge =
          Math.abs(Math.sin(x * 0.017 + seedVal)) * 0.55 +
          Math.abs(Math.cos(x * 0.039 - seedVal * 1.7)) * 0.3 +
          Math.abs(Math.sin(x * 0.085 + seedVal * 0.6)) * 0.15;
        const peakY = Math.max(2.5, ridge * baseHeight * valleyDip + 5);
        // Top row of PlaneGeometry is indices [0..segs], bottom row is [segs+1 .. 2*segs+1]
        pos.setY(i, peakY);
        pos.setY(i + segs + 1, -8);
      }
      geo.computeVertexNormals();
      const mat = track(
        new THREE.MeshBasicMaterial({
          color: colorHex,
          fog: true,
        })
      );
      const m = new THREE.Mesh(track(geo), mat);
      m.position.set(0, 0, zPos);
      scene.add(m);
      return { mesh: m, mat };
    };

    const farMountains = buildHorizonMountains(-295, 62, isLightInit ? 0x7c9ec2 : 0x162236, 1.4);
    const midMountains = buildHorizonMountains(-245, 42, isLightInit ? 0x5c7d96 : 0x111a29, 3.9);

    // 11. Realistic Sculpted Modern Traffic (Same-Direction + Oncoming Lanes)
    const trafficSpecs = [
      // Same-direction carriageway: right lane cruisers we gently overtake, left lane cruiser ahead
      { laneX: 2.05, z: -48, frameVelZ: 4.8, paint: 0x3b485a, oncoming: false },
      { laneX: -1.65, z: -96, frameVelZ: -2.2, paint: 0xd8dee6, oncoming: false },
      { laneX: 2.05, z: -175, frameVelZ: 5.5, paint: 0x1f2630, oncoming: false },
      // Oncoming carriageway (left of Jersey barrier: x = -7.95 inner, -11.55 outer)
      { laneX: -7.95, z: -65, frameVelZ: 24.0, paint: 0x2a313c, oncoming: true },
      { laneX: -11.55, z: -155, frameVelZ: 21.0, paint: 0x8b95a3, oncoming: true },
      { laneX: -7.95, z: -230, frameVelZ: 26.0, paint: 0x4b3b34, oncoming: true },
    ];

    const cars = trafficSpecs.map((spec) => {
      const built = buildSculptedCar({
        paintHex: spec.paint,
        isOncoming: spec.oncoming,
        shadowTex,
        redGlowTex,
        whiteGlowTex,
      });
      built.group.position.set(spec.laneX, 0, spec.z);
      scene.add(built.group);
      return { ...spec, ...built };
    });

    // Theme Palette Definitions (Smooth Live Transition between Dusk/Night & Crisp Daylight)
    const THEME_CONFIG = {
      dark: {
        zenith: new THREE.Color(0x050a16),
        midSky: new THREE.Color(0x13223e),
        horizon: new THREE.Color(0x6d3a24),
        sunColor: new THREE.Color(0xff9c48),
        cloudLight: new THREE.Color(0xdf8246),
        cloudDark: new THREE.Color(0x121b2e),
        sunDir: new THREE.Vector3(-0.14, 0.055, -0.988).normalize(),
        starStrength: 0.72,
        sunSize: 0.99945,
        fogColor: new THREE.Color(0x161c2a),
        fogDensity: 0.0066,
        hemiSky: new THREE.Color(0x3c5b92),
        hemiGnd: new THREE.Color(0x141317),
        hemiInt: 0.72,
        sunLightCol: new THREE.Color(0xff9a4d),
        sunLightInt: 1.45,
        sunY: 18,
        fillCol: new THREE.Color(0x3a64a8),
        fillInt: 0.55,
        headInt: 34,
        lampSpriteOp: 0.72,
        lampPoolOp: 0.32,
        carGlowScale: 1.0,
        signEmissive: 0.28,
        farMtn: new THREE.Color(0x162236),
        midMtn: new THREE.Color(0x101826),
        exposure: 1.16,
      },
      light: {
        zenith: new THREE.Color(0x2163b0),
        midSky: new THREE.Color(0x6eafe3),
        horizon: new THREE.Color(0xdcebf7),
        sunColor: new THREE.Color(0xfff5db),
        cloudLight: new THREE.Color(0xffffff),
        cloudDark: new THREE.Color(0xb6cde3),
        sunDir: new THREE.Vector3(-0.24, 0.34, -0.91).normalize(),
        starStrength: 0.0,
        sunSize: 0.99945,
        fogColor: new THREE.Color(0xc8dced),
        fogDensity: 0.0046,
        hemiSky: new THREE.Color(0xd4e8ff),
        hemiGnd: new THREE.Color(0x4c5646),
        hemiInt: 1.18,
        sunLightCol: new THREE.Color(0xfff5e0),
        sunLightInt: 2.2,
        sunY: 66,
        fillCol: new THREE.Color(0x9bc7f2),
        fillInt: 0.45,
        headInt: 0,
        lampSpriteOp: 0.0,
        lampPoolOp: 0.0,
        carGlowScale: 0.16,
        signEmissive: 0.06,
        farMtn: new THREE.Color(0x7c9fc4),
        midMtn: new THREE.Color(0x55758c),
        exposure: 1.04,
      },
    };

    const onPointerMove = (e) => {
      stateRef.current.mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      stateRef.current.mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTime = performance.now();
    let hidden = document.hidden;
    let appliedEnvTheme = isLightInit ? 'light' : 'dark';
    let scrollZ = 0;

    const onVisibility = () => {
      hidden = document.hidden;
      if (!hidden) lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      if (hidden) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const st = stateRef.current;
      const isLight = st.theme === 'light';
      const cfg = THEME_CONFIG[isLight ? 'light' : 'dark'];

      if (appliedEnvTheme !== (isLight ? 'light' : 'dark')) {
        appliedEnvTheme = isLight ? 'light' : 'dark';
        scene.environment = isLight ? lightRT.texture : darkRT.texture;
        scene.environmentIntensity = isLight ? 0.95 : 0.85;
      }

      // Smooth atmospheric transition
      const k = Math.min(1, dt * 3.8);
      skyMat.uniforms.uTime.value = now * 0.001;
      skyMat.uniforms.uZenith.value.lerp(cfg.zenith, k);
      skyMat.uniforms.uMidSky.value.lerp(cfg.midSky, k);
      skyMat.uniforms.uHorizon.value.lerp(cfg.horizon, k);
      skyMat.uniforms.uSunColor.value.lerp(cfg.sunColor, k);
      skyMat.uniforms.uCloudLight.value.lerp(cfg.cloudLight, k);
      skyMat.uniforms.uCloudDark.value.lerp(cfg.cloudDark, k);
      skyMat.uniforms.uSunDir.value.lerp(cfg.sunDir, k).normalize();
      skyMat.uniforms.uStarStrength.value += (cfg.starStrength - skyMat.uniforms.uStarStrength.value) * k;
      skyMat.uniforms.uSunSize.value += (cfg.sunSize - skyMat.uniforms.uSunSize.value) * k;

      fog.color.lerp(cfg.fogColor, k);
      fog.density += (cfg.fogDensity - fog.density) * k;

      hemiLight.color.lerp(cfg.hemiSky, k);
      hemiLight.groundColor.lerp(cfg.hemiGnd, k);
      hemiLight.intensity += (cfg.hemiInt - hemiLight.intensity) * k;

      sunLight.color.lerp(cfg.sunLightCol, k);
      sunLight.intensity += (cfg.sunLightInt - sunLight.intensity) * k;
      sunLight.position.y += (cfg.sunY - sunLight.position.y) * k;

      fillLight.color.lerp(cfg.fillCol, k);
      fillLight.intensity += (cfg.fillInt - fillLight.intensity) * k;

      headLightL.intensity += (cfg.headInt - headLightL.intensity) * k;
      headLightR.intensity += (cfg.headInt - headLightR.intensity) * k;

      lampSpriteMat.opacity += (cfg.lampSpriteOp - lampSpriteMat.opacity) * k;
      lampPoolMat.opacity += (cfg.lampPoolOp - lampPoolMat.opacity) * k;

      farMountains.mat.color.lerp(cfg.farMtn, k);
      midMountains.mat.color.lerp(cfg.midMtn, k);

      renderer.toneMappingExposure += (cfg.exposure - renderer.toneMappingExposure) * k;

      for (const g of gantries) {
        g.faceMat.emissiveIntensity += (cfg.signEmissive - g.faceMat.emissiveIntensity) * k;
      }
      for (const s of roadsideSigns) {
        s.mat.emissiveIntensity += (cfg.signEmissive - s.mat.emissiveIntensity) * k;
      }

      // Decay launch speed pulse smoothly
      st.boost = Math.max(0, st.boost - dt * 1.35);

      const isCalm = reducedMotion || st.mode === 'calm';
      const baseSpeed = isCalm ? 4.5 : st.dimmed ? 12.0 : 23.5; // ~85 km/h smooth highway cruise
      const speed = baseSpeed + st.boost * 16;
      const distDelta = speed * dt;
      scrollZ += distDelta;

      // 1. Scroll PBR asphalt & concrete textures in 1:1 lockstep with world speed
      const uvDelta = distDelta / TILE_LEN;
      mainRoadTex.map.offset.y = (mainRoadTex.map.offset.y + uvDelta) % 1;
      mainRoadTex.roughnessMap.offset.y = mainRoadTex.map.offset.y;
      mainRoadTex.bumpMap.offset.y = mainRoadTex.map.offset.y;

      oppRoadTex.map.offset.y = mainRoadTex.map.offset.y;
      oppRoadTex.roughnessMap.offset.y = mainRoadTex.map.offset.y;
      oppRoadTex.bumpMap.offset.y = mainRoadTex.map.offset.y;

      concreteTex.offset.x = (concreteTex.offset.x - distDelta / (ROAD_LEN / 36)) % 1;

      // 2. Scroll seamless periodic Carpathian hills + 280 attached conifers
      for (const chunk of terrainChunks) {
        chunk.position.z += distDelta;
        if (chunk.position.z > 140) {
          chunk.position.z -= TERRAIN_PERIOD * 2;
        }
      }

      // 3. Update instanced guardrail I-posts & reflective Ukrainian delineator posts
      const postPhase = scrollZ % postSpacing;
      let pIdx = 0;
      for (let i = 0; i < postCountPerSide; i++) {
        const z = 14 - i * postSpacing + postPhase;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.position.set(5.26, 0.42, z);
        dummy.updateMatrix();
        postsMesh.setMatrixAt(pIdx++, dummy.matrix);

        dummy.position.set(-14.86, 0.42, z);
        dummy.updateMatrix();
        postsMesh.setMatrixAt(pIdx++, dummy.matrix);
      }
      postsMesh.instanceMatrix.needsUpdate = true;

      const delinPhase = scrollZ % delinSpacing;
      for (let i = 0; i < delinCount; i++) {
        const z = 14 - i * delinSpacing + delinPhase;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);

        // Right verge delineator post (clearly visible on shoulder edge in front of W-beam)
        dummy.position.set(4.82, 0.44, z);
        dummy.updateMatrix();
        delinBodyMesh.setMatrixAt(i, dummy.matrix);
        dummy.position.set(4.82, 0.72, z + 0.01);
        dummy.updateMatrix();
        delinRedMesh.setMatrixAt(i, dummy.matrix);

        // Sleek amber retro-reflector cap mounted atop central concrete Jersey barrier
        dummy.position.set(-4.8, 0.99, z);
        dummy.updateMatrix();
        delinAmberMesh.setMatrixAt(i, dummy.matrix);
      }
      delinBodyMesh.instanceMatrix.needsUpdate = true;
      delinRedMesh.instanceMatrix.needsUpdate = true;
      delinAmberMesh.instanceMatrix.needsUpdate = true;

      // 4. Advance central median twin-arm streetlights
      for (const lamp of lamps) {
        lamp.position.z += distDelta;
        if (lamp.position.z > 18) {
          lamp.position.z -= lampSpan;
        }
      }

      // 5. Advance overhead Ukrainian gantries & roadside ПДР signposts
      for (const g of gantries) {
        g.group.position.z += distDelta;
        if (g.group.position.z > 22) {
          g.group.position.z -= gantrySpan;
        }
      }
      for (const s of roadsideSigns) {
        s.group.position.z += distDelta;
        if (s.group.position.z > 18) {
          s.group.position.z -= signSpan;
        }
      }

      // 6. Advance dynamic sculpted highway traffic
      for (const c of cars) {
        const moveZ = (c.oncoming ? speed + c.frameVelZ : c.frameVelZ) * dt;
        c.group.position.z += moveZ;
        if (c.group.position.z > 20) {
          c.group.position.z = -240 - Math.random() * 45;
        } else if (c.group.position.z < -265) {
          c.group.position.z = -38;
        }

        // Scale night glow halos & damp asphalt reflection pools smoothly by theme
        const targetGlow = c.oncoming ? 0.85 * cfg.carGlowScale : 0.72 * cfg.carGlowScale;
        const targetPool = c.oncoming ? 0.34 * cfg.carGlowScale : 0.44 * cfg.carGlowScale;
        if (c.nightGlowMeshes[0]) {
          c.nightGlowMeshes[0].opacity += (targetGlow - c.nightGlowMeshes[0].opacity) * k;
        }
        if (c.nightGlowMeshes[1]) {
          c.nightGlowMeshes[1].opacity += (targetPool - c.nightGlowMeshes[1].opacity) * k;
        }
      }

      // 7. Realistic Automotive Suspension Micro-Breathing + Mouse Look Parallax
      const tSec = now * 0.001;
      const swayX = isCalm ? 0 : Math.sin(tSec * 0.45) * 0.14;
      const bobY = isCalm ? 0 : Math.sin(tSec * 2.3) * 0.018 + Math.cos(tSec * 4.7) * 0.008;
      const targetX = 0.22 + swayX + (isCalm ? 0 : st.mouseX * 0.95);
      const targetY = 1.88 + bobY + (isCalm ? 0 : -st.mouseY * 0.28);

      camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 3.2);
      camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 3.2);
      camera.lookAt(-0.35 + camera.position.x * 0.35, 1.52, -92);

      // Keep car headlights locked to camera X
      headLightL.position.x = camera.position.x - 0.82;
      headLightR.position.x = camera.position.x + 0.82;
      headLightL.target.position.x = camera.position.x - 0.4;
      headLightR.target.position.x = camera.position.x + 0.9;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.dispose();

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose?.();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
          else obj.material.dispose?.();
        }
      });
      for (const d of disposables) {
        d?.dispose?.();
      }
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [mode]);

  if (mode === 'off') {
    return <div className="scene3d-fallback" aria-hidden="true" />;
  }

  return (
    <div
      className={[
        'scene3d-wrap',
        theme === 'light' ? 'is-light' : 'is-dark',
        dimmed ? 'is-dimmed' : '',
        `intensity-${intensity}`,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      <div ref={containerRef} className="scene3d-canvas" />
      <div className="scene3d-vignette" />
    </div>
  );
}
