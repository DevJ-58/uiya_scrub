import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CAMPUS_POINTS } from '../data/campus.js';

export function createCampusFlight(container, gsap, ScrollTrigger) {
  const canvas = container;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#DDE3EE', 30, 90);
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 200);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  scene.add(new THREE.HemisphereLight('#ffffff', '#6E7783', 2));
  const sun = new THREE.DirectionalLight('#ffffff', 3);
  sun.position.set(-20, 35, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ color: '#7BA36A', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7, 58), new THREE.MeshStandardMaterial({ color: '#B5532E', roughness: 0.9 }));
  road.rotation.x = -Math.PI / 2;
  road.position.z = 4;
  scene.add(road);

  const walls = new THREE.MeshStandardMaterial({ color: '#E9ECF2', roughness: 0.72 });
  const roof = new THREE.MeshStandardMaterial({ color: '#6E7783', roughness: 0.78 });
  const windows = new THREE.MeshStandardMaterial({ color: '#1A2340', roughness: 0.35, metalness: 0.12 });
  const addBlock = (x, z, width, depth) => {
    const group = new THREE.Group();
    const block = new THREE.Mesh(new THREE.BoxGeometry(width, 6, depth), walls);
    block.position.y = 3;
    block.castShadow = block.receiveShadow = true;
    group.add(block);
    const top = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.25, depth + 0.4), roof);
    top.position.y = 6.2;
    group.add(top);
    for (let ix = -width / 2 + 1.5; ix < width / 2; ix += 3) {
      for (let iy = 1.8; iy < 5.8; iy += 2.2) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.08), windows);
        win.position.set(ix, iy, depth / 2 + 0.05);
        group.add(win);
      }
    }
    group.position.set(x, 0, z);
    scene.add(group);
  };
  addBlock(-15, 0, 22, 8);
  addBlock(15, 0, 22, 8);
  addBlock(-10, 20, 12, 7);
  addBlock(10, 20, 12, 7);
  addBlock(0, 38, 18, 8);

  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.12, .16, 2.4, 5), new THREE.MeshStandardMaterial({ color: '#43261C' }), 18);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.15, 1), new THREE.MeshStandardMaterial({ color: '#4C7A3C' }), 18);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 18; i++) {
    const x = i % 2 ? 24 + (i % 4) : -24 - (i % 4);
    const z = -18 + i * 3.2;
    dummy.position.set(x, 1.2, z); dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 3.2, z); dummy.updateMatrix(); crown.setMatrixAt(i, dummy.matrix);
  }
  scene.add(trunk, crown);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(32, 24, -25),
    new THREE.Vector3(17, 12, -8),
    new THREE.Vector3(5, 5, 5),
    new THREE.Vector3(-8, 7, 18),
    new THREE.Vector3(12, 20, 38),
    new THREE.Vector3(0, 30, 48)
  ]);
  const lookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3, 0),
    new THREE.Vector3(0, 3, 8),
    new THREE.Vector3(-8, 3, 17),
    new THREE.Vector3(0, 3, 28),
    new THREE.Vector3(0, 3, 38),
    new THREE.Vector3(0, 3, 38)
  ]);
  const labels = document.createElement('div');
  labels.className = 'campus-labels';
  container.parentElement?.appendChild(labels);
  labels.innerHTML = CAMPUS_POINTS.map((point) => `<button type="button" data-point="${point.id}"><b>${point.nom}</b><span>${point.caracteristiques.join(' · ')}</span></button>`).join('');

  let progress = 0;
  const render = () => {
    camera.position.copy(curve.getPoint(progress));
    camera.lookAt(lookCurve.getPoint(progress));
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(render);

  const sceneEl = document.querySelector('#campus');
  const trigger = ScrollTrigger.create({
    trigger: sceneEl,
    start: 'top top',
    end: 'bottom bottom',
    pin: canvas,
    scrub: 1,
    invalidateOnRefresh: true,
    onUpdate: (self) => { progress = self.progress; }
  });
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  });

  return {
    dispose: () => {
      trigger.kill();
      renderer.setAnimationLoop(null);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
          else object.material.dispose();
        }
      });
      pmrem.dispose();
      renderer.dispose();
      labels.remove();
    }
  };
}
