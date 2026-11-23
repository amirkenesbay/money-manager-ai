import * as THREE from 'three';

const canvas = document.getElementById('orb');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = window.innerWidth < 760;
try {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 5.4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#dff7ec'); sky.addColorStop(0.45, '#2b6f55'); sky.addColorStop(1, '#03110c');
    g.fillStyle = sky; g.fillRect(0, 0, 512, 256);
    const soft = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); };
    soft(140, 60, 90, 'rgba(255,255,255,.95)'); soft(380, 80, 110, 'rgba(95,180,242,.8)'); soft(260, 170, 120, 'rgba(243,180,72,.5)');
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  const backTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const spot = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
    g.fillStyle = '#0b1f18'; g.fillRect(0, 0, 256, 256);
    spot(80, 90, 120, '#43d08a'); spot(190, 120, 110, '#5fb4f2'); spot(130, 210, 90, '#f3b448');
    return new THREE.CanvasTexture(c);
  })();
  const back = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), new THREE.MeshBasicMaterial({ map: backTex }));
  back.position.z = -0.7; scene.add(back);
  const geo = new THREE.IcosahedronGeometry(1.2, small ? 14 : 28);
  const base = geo.attributes.position.array.slice();
  const orb = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.9, roughness: 0.04, ior: 1.33, clearcoat: 1, clearcoatRoughness: 0.03, attenuationColor: new THREE.Color('#9ff0c8'), attenuationDistance: 6, envMapIntensity: 1.6, iridescence: 0.4, iridescenceIOR: 1.3 }));
  scene.add(orb);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 5); scene.add(key);
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); window.addEventListener('resize', resize);
  document.getElementById('orbFallback').style.display = 'none';
  let scrollP = 0, visible = true, mx = 0, my = 0;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(canvas);
  window.addEventListener('scroll', () => { scrollP = Math.min(1, window.scrollY / 700); }, { passive: true });
  window.addEventListener('pointermove', (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });
  const pos = geo.attributes.position, tmp = new THREE.Vector3(), clock = new THREE.Clock();
  const frame = () => {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = reduce ? 0 : clock.getElapsedTime();
    for (let i = 0; i < pos.count; i++) {
      tmp.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]);
      const n = Math.sin(tmp.x * 2.1 + t * 1.3) * Math.sin(tmp.y * 2.4 + t * 1.1) * Math.sin(tmp.z * 1.9 + t * 0.9);
      tmp.multiplyScalar(1 + n * 0.035);
      pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
    orb.rotation.y = t * 0.25 + scrollP * 2.4 + mx * 0.6;
    orb.rotation.x = Math.sin(t * 0.4) * 0.15 + scrollP * 0.6 + my * 0.4;
    const s = 1 - scrollP * 0.35;
    orb.scale.setScalar(s); back.scale.setScalar(s);
    orb.position.y = scrollP * 0.9 + Math.sin(t * 0.8) * 0.06;
    back.position.y = orb.position.y;
    renderer.render(scene, camera);
  };
  frame();
} catch (error) {
  canvas.style.display = 'none';
}
