import * as THREE from 'three';
import vertexShader from '../shaders/stage.vert.glsl?raw';
import fragmentShader from '../shaders/stage.frag.glsl?raw';

export async function createStage(canvas, options = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const geometry = new THREE.PlaneGeometry(2, 2);
  const textureA = new THREE.Texture();
  const textureB = new THREE.Texture();
  textureA.colorSpace = THREE.SRGBColorSpace;
  textureB.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    uniforms: {
      uTextureA: { value: textureA },
      uTextureB: { value: textureB },
      uRect: { value: new THREE.Vector4(0.5, 0.5, 1, 1) },
      uRadius: { value: 28 },
      uMix: { value: 0 },
      uVel: { value: 0 },
      uTransition: { value: 0 },
      uGrade: { value: 0.08 },
      uZoom: { value: 1 },
      uMouse: { value: new THREE.Vector2() }
    }
  });
  scene.add(new THREE.Mesh(geometry, material));

  let width = 0, height = 0, needsRender = true;
  const resize = () => {
    width = innerWidth;
    height = innerHeight;
    renderer.setSize(width, height, false);
    needsRender = true;
  };
  addEventListener('resize', resize);
  resize();

  const setFramePair = (a, b) => {
    if (a) { textureA.image = a; textureA.needsUpdate = true; }
    if (b) { textureB.image = b; textureB.needsUpdate = true; }
    else if (a) { textureB.image = a; textureB.needsUpdate = true; }
    needsRender = true;
  };
  const setState = (state) => {
    material.uniforms.uRect.value.set(state.rect.x / width, 1 - (state.rect.y + state.rect.h) / height, state.rect.w / width, state.rect.h / height);
    material.uniforms.uRadius.value = state.radius;
    material.uniforms.uMix.value = state.mix;
    material.uniforms.uVel.value = THREE.MathUtils.clamp(state.velocity || 0, -1, 1);
    material.uniforms.uTransition.value = state.transition || 0;
    material.uniforms.uZoom.value = state.zoom || 1;
    material.uniforms.uMouse.value.set(state.mouseX || 0, state.mouseY || 0);
    needsRender = true;
  };
  const render = () => {
    if (needsRender) {
      renderer.render(scene, camera);
      needsRender = false;
    }
  };
  renderer.setAnimationLoop(render);

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    canvas.classList.add('fallback');
    if (options.onContextLost) options.onContextLost();
  });

  return {
    setFramePair,
    setState,
    render,
    dispose: () => {
      removeEventListener('resize', resize);
      renderer.setAnimationLoop(null);
      geometry.dispose();
      material.dispose();
      textureA.dispose();
      textureB.dispose();
      renderer.dispose();
    }
  };
}
