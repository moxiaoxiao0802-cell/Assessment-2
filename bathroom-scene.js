/* AI-assisted Three.js scene. All geometry is built locally; no remote models or textures. */
window.createBathroomScene = function (container) {
  'use strict';
  const fallback = document.querySelector('#scene-fallback');
  const fallbackMessage = document.querySelector('#fallback-message');
  let renderer;
  function showFallback() {
    fallback.hidden = false;
    fallbackMessage.textContent = '3D is unavailable on this device. The water model and controls still work.';
    document.querySelector('#scene-description').textContent = 'Water-level view';
    document.querySelector('#scene-hint').hidden = true;
    container.querySelectorAll('.camera-controls button').forEach(button => { button.disabled = true; });
    container.dataset.renderer = 'fallback';
    if (renderer) renderer.domElement.hidden = true;
  }
  try {
    if (!window.THREE) throw new Error('Three.js unavailable');
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  } catch (error) {
    showFallback();
    return { update() {}, render() {}, dispose() {} };
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '3D bathroom. Drag horizontally or use the camera buttons to rotate; use plus and minus to zoom.');
  container.prepend(canvas);
  fallback.hidden = true;
  container.dataset.renderer = 'webgl';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dce9df');
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 60);
  const target = new THREE.Vector3(0, 1.65, 0);
  let azimuth = .37, elevation = .61, distance = 10.8;
  function placeCamera() {
    const responsiveDistance = distance * Math.max(1, .83 / camera.aspect);
    camera.position.set(
      Math.sin(azimuth) * Math.cos(elevation) * responsiveDistance,
      target.y + Math.sin(elevation) * responsiveDistance,
      Math.cos(azimuth) * Math.cos(elevation) * responsiveDistance
    );
    camera.lookAt(target);
  }
  scene.add(new THREE.HemisphereLight('#fffef1', '#7e9e91', 2.4));
  const sunlight = new THREE.DirectionalLight('#fff1d6', 3);
  sunlight.position.set(-3, 7, 5);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);
  sunlight.shadow.camera.left = -5;
  sunlight.shadow.camera.right = 5;
  sunlight.shadow.camera.top = 6;
  sunlight.shadow.camera.bottom = -4;
  sunlight.shadow.bias = -.001;
  scene.add(sunlight);
  const fillLight = new THREE.DirectionalLight('#cce5ed', 1.3);
  fillLight.position.set(5, 4, 1);
  scene.add(fillLight);

  const material = (color, roughness = .7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const mint = material('#84b8a7'), cream = material('#f8f5e9', .25), brass = material('#b49a62', .3, .65);
  const grout = material('#d1e7d9'), floor = material('#dedfcf'), wood = material('#b99b75');
  function mesh(geometry, mat, x, y, z, parent = scene) {
    const object = new THREE.Mesh(geometry, mat);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function box(w, h, d, mat, x, y, z) { return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z); }
  function cylinder(radius, height, mat, x, y, z) { return mesh(new THREE.CylinderGeometry(radius, radius, height, 24), mat, x, y, z); }
  box(8, .18, 7, floor, 0, -.09, 0);
  box(8, 4.8, .16, mint, 0, 2.4, -2.7);
  box(.16, 4.8, 5.8, material('#b1cfc0'), -4, 2.4, .12);
  for (let x = -3.5; x <= 3.5; x += .5) box(.013, 4.8, .01, grout, x, 2.4, -2.61);
  for (let y = .4; y < 4.8; y += .4) box(8, .012, .01, grout, 0, y, -2.61);
  for (let x = -3.5; x <= 3.5; x += 1) box(.016, .01, 7, material('#c6cbbb'), x, .008, 0);
  for (let z = -2.5; z <= 3; z += 1) box(8, .01, .016, material('#c6cbbb'), 0, .008, z);
  // Window, shelf and greenery give the scene a clear sense of scale.
  box(1.6, 1.8, .12, cream, -2.6, 3.15, -2.52);
  box(1.38, 1.58, .02, material('#c5e7e5', .3), -2.6, 3.15, -2.44);
  box(.055, 1.6, .045, cream, -2.6, 3.15, -2.4);
  box(1.42, .055, .045, cream, -2.6, 3.15, -2.4);
  box(1.75, .09, .3, cream, -2.6, 2.24, -2.46);
  box(1.4, .1, .4, wood, 2.65, 2.45, -2.42);
  cylinder(.12, .45, material('#d9a184'), 2.3, 2.72, -2.35);
  cylinder(.05, .08, brass, 2.3, 2.99, -2.35);
  cylinder(.25, .48, material('#ead9bc'), 3, 2.74, -2.35);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const leaf = mesh(new THREE.SphereGeometry(.16, 12, 8), material(i % 2 ? '#51866b' : '#6a9c75'), 3 + Math.cos(angle) * .24, 3.1 + .12 * (i % 3), -2.35 + Math.sin(angle) * .2);
    leaf.scale.set(.55, 2.1, .35);
    leaf.rotation.z = Math.cos(angle) * .65;
  }
  const towelRail = cylinder(.025, 1.2, brass, 2.8, 1.8, -2.39);
  towelRail.rotation.z = Math.PI / 2;
  box(.65, .83, .12, material('#739cbe'), 2.8, 1.38, -2.3);
  box(.65, .05, .14, material('#cedee4'), 2.8, 1.1, -2.29);

  function roundedPath(path, w, h, r) {
    const x = -w / 2, y = -h / 2;
    path.moveTo(x + r, y);
    path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r);
    path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r);
    path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
    return path;
  }
  const outer = roundedPath(new THREE.Shape(), 4.4, 2.25, .6);
  const inner = roundedPath(new THREE.Path(), 3.92, 1.78, .42);
  outer.holes.push(inner);
  const tub = mesh(new THREE.ExtrudeGeometry(outer, { depth: 1.05, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: .045, bevelThickness: .045, curveSegments: 16 }), cream, 0, .26, .3);
  tub.rotation.x = -Math.PI / 2;
  const bottomShape = roundedPath(new THREE.Shape(), 4.25, 2.1, .5);
  const tubBottom = mesh(new THREE.ExtrudeGeometry(bottomShape, { depth: .14, bevelEnabled: false }), cream, 0, .22, .3);
  tubBottom.rotation.x = -Math.PI / 2;
  for (const x of [-1.5, 1.5]) for (const z of [-.35, .95]) cylinder(.09, .25, brass, x, .13, z);
  cylinder(.047, 3.5, brass, -1.25, 1.9, -1.25);
  const arm = cylinder(.047, 1.2, brass, -1.25, 3.65, -.65);
  arm.rotation.x = Math.PI / 2;
  cylinder(.31, .1, brass, -1.25, 3.63, -.04);
  cylinder(.275, .016, material('#e2e0d1', .3, .3), -1.25, 3.57, -.04);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    if (i * i + j * j < 7) mesh(new THREE.SphereGeometry(.013, 6, 4), material('#385a60'), -1.25 + i * .08, 3.55, -.04 + j * .08);
  }
  const valve = cylinder(.08, .3, brass, -1.25, 1.8, -1.15);
  valve.rotation.z = Math.PI / 2;

  const surfaceShape = roundedPath(new THREE.Shape(), 3.86, 1.72, .4);
  const waterMat = new THREE.MeshPhongMaterial({ color: '#43a7bf', transparent: true, opacity: .88, shininess: 100, side: THREE.DoubleSide });
  const water = mesh(new THREE.ShapeGeometry(surfaceShape, 24), waterMat, 0, .38, .3);
  water.rotation.x = -Math.PI / 2;
  water.castShadow = false;
  const duck = new THREE.Group();
  const yellow = material('#f4c64c', .4);
  const body = mesh(new THREE.SphereGeometry(.16, 20, 14), yellow, 0, .04, 0, duck); body.scale.set(1.3, .7, .85);
  mesh(new THREE.SphereGeometry(.105, 16, 12), yellow, -.12, .16, 0, duck);
  const beak = mesh(new THREE.ConeGeometry(.05, .1, 10), material('#dc8835'), -.24, .14, 0, duck); beak.rotation.z = Math.PI / 2;
  mesh(new THREE.SphereGeometry(.014, 8, 6), material('#213943'), -.16, .19, .087, duck);
  scene.add(duck);
  const ripple = mesh(new THREE.RingGeometry(.09, .12, 40), new THREE.MeshBasicMaterial({ color: '#e4fbff', transparent: true, opacity: .6, side: THREE.DoubleSide }), -1.25, .39, -.04);
  ripple.rotation.x = -Math.PI / 2;
  ripple.castShadow = false;
  const dropCount = 90;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.024, 6, 6), new THREE.MeshBasicMaterial({ color: '#68c8e7', transparent: true, opacity: .8 }), dropCount);
  drops.frustumCulled = false;
  scene.add(drops);
  const dummy = new THREE.Object3D();
  const spillGroup = new THREE.Group();
  scene.add(spillGroup);
  for (let i = 0; i < 11; i++) {
    const spill = mesh(new THREE.CylinderGeometry(.018, .028, 1.15, 8), new THREE.MeshBasicMaterial({ color: '#68bbd4', transparent: true, opacity: .5 }), -1.5 + .3 * i, .69, 1.49, spillGroup);
    spill.scale.y = .7 + (i % 3) * .12;
  }
  const puddle = mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshPhongMaterial({ color: '#7abcca', transparent: true, opacity: .6, shininess: 90 }), 0, .02, 1.85);
  puddle.rotation.x = -Math.PI / 2;
  puddle.castShadow = false;
  let current = { litres: 0, retained: 0, overflow: 0, flow: 13, state: 'ready' };
  let motionTime = 0, lastTime = null;
  function update(model) {
    current = { litres: model.litres, retained: model.retained, overflow: model.overflow, flow: model.flow, state: model.state };
  }
  function render(now) {
    if (container.dataset.renderer !== 'webgl') return;
    const dt = lastTime === null ? 0 : Math.min(.1, (now - lastTime) / 1000);
    lastTime = now;
    const running = current.state === 'running';
    if (running && !reducedMotion.matches) motionTime += dt;
    const height = .37 + current.retained / 80 * .94;
    water.visible = current.litres > 0;
    water.position.y = height + (running && !reducedMotion.matches ? Math.sin(motionTime * 2) * .006 : 0);
    duck.position.set(1.05, height + .025, .65);
    duck.rotation.y = -.4;
    duck.rotation.z = running && !reducedMotion.matches ? Math.sin(motionTime * 2) * .035 : 0;
    drops.visible = running;
    const visibleDrops = Math.round(40 + current.flow * 3.5);
    for (let i = 0; i < dropCount; i++) {
      const phase = (motionTime * 1.15 + i * .137) % 1;
      const angle = i * 2.399;
      const radius = .21 * Math.sqrt((i % 17) / 17);
      dummy.position.set(-1.25 + Math.cos(angle) * radius, i < visibleDrops ? 3.53 - phase * (3.53 - height) : -10, -.04 + Math.sin(angle) * radius);
      dummy.scale.set(.7, 1.8, .7);
      dummy.updateMatrix();
      drops.setMatrixAt(i, dummy.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
    ripple.visible = running && current.litres > 0;
    ripple.position.y = height + .014;
    ripple.scale.setScalar(1 + (motionTime * 1.8 % 1) * 3);
    ripple.material.opacity = .55 * (1 - motionTime * 1.8 % 1);
    spillGroup.visible = running && current.overflow > 0;
    puddle.visible = current.overflow > 0;
    const spread = Math.min(current.overflow / 50, 1);
    puddle.scale.set(.8 + spread * 1.5, .2 + spread * .5, 1);
    if (spillGroup.visible) spillGroup.children.forEach((spill, i) => {
      spill.material.opacity = reducedMotion.matches ? .5 : .4 + Math.sin(motionTime * 5 + i) * .15;
    });
    renderer.render(scene, camera);
  }
  function rotate(delta) { azimuth = Math.max(-.7, Math.min(.85, azimuth + delta)); placeCamera(); }
  function zoom(delta) { distance = Math.max(7.7, Math.min(14, distance + delta)); placeCamera(); }
  document.querySelector('#rotate-left').onclick = () => rotate(-.15);
  document.querySelector('#rotate-right').onclick = () => rotate(.15);
  document.querySelector('#zoom-in').onclick = () => zoom(-.7);
  document.querySelector('#zoom-out').onclick = () => zoom(.7);
  document.querySelector('#reset-view').onclick = () => { azimuth = .37; elevation = .61; distance = 10.8; placeCamera(); };
  let pointer = null;
  canvas.addEventListener('pointerdown', event => { pointer = { id: event.pointerId, x: event.clientX, y: event.clientY }; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener('pointermove', event => {
    if (!pointer || pointer.id !== event.pointerId) return;
    rotate((event.clientX - pointer.x) * -.007);
    if (event.pointerType === 'mouse') elevation = Math.max(.35, Math.min(.9, elevation + (event.clientY - pointer.y) * .004));
    pointer.x = event.clientX; pointer.y = event.clientY;
    placeCamera();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name => canvas.addEventListener(name, () => { pointer = null; }));
  canvas.addEventListener('wheel', event => { event.preventDefault(); zoom(Math.sign(event.deltaY) * .4); }, { passive: false });
  canvas.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', '+', '-', '=', 'Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') rotate(-.15);
    else if (event.key === 'ArrowRight') rotate(.15);
    else if (event.key === 'Home') document.querySelector('#reset-view').click();
    else zoom(event.key === '-' ? .7 : -.7);
  });
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    placeCamera();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); showFallback(); document.dispatchEvent(new Event('bathroom-context-lost')); });
  resize();
  return { update, render, dispose() { observer.disconnect(); renderer.dispose(); } };
};
