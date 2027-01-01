// The realistic and PS3-style looks. Geometry, light and reflections were made in Blender (Cycles) and baked.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const GAIN = { plaster: 1 / .6, wood: 1 / .6, carpet: 1 / .6, fabric: 1 / .6, leather: 1 / .6, paper: 1 / .6, concrete: 1 / .6, tile: 1 / .6 };
const ROUGH = { paint: .6, gloss: .34, metal: .28, porcelain: .1, black: .5, card: .85, needle: .7, mirror: .06 };

export async function loadReal(renderer, progress) {
  const base = new URL('./', import.meta.url).href, info = await (await fetch(base + 'real.json')).json(), RANGE = info.range;
  const uLevel = { value: 1 }, uOcc = { value: 1 }, disposables = [];
  const files = ['f0.glb', 'f1.glb', 'f2.glb', 'f3.glb', 'items.glb'], names = Object.entries(info.mats).flatMap(([m, v]) => [v.d && m + '_d', v.n && m + '_n'].filter(Boolean));
  const total = files.length * 4 + names.length + 5; let done = 0; const tick = k => { done += k; progress?.(done / total); };
  const retry = async f => { for (let k = 0; ; k++) try { return await f(k); } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 600)); } };
  const imgs = {}, img = async (key, url) => { imgs[key] = await retry(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('picture ' + key)); i.src = url; })); tick(1); };
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [glbs] = await Promise.all([
    Promise.all(files.map(f => retry(() => f === 'f1.glb' ? Promise.all(['f1-a.bin', 'f1-b.bin'].map(n => fetch(base + n).then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer(); }))).then(async b => loader.parseAsync(await new Blob(b).arrayBuffer(), base)) : loader.loadAsync(base + f)).then(g => (tick(4), g)))),
    ...names.map(n => img(n, base + '' + n + '.webp')), ...[0, 1, 2, 3].map(l => img('light' + l, base + `light${l}.webp`)), img('rooms', base + 'rooms.webp')]);

  /* textures: full size for realistic, shrunk for PS3 */
  const small = (i, k) => { const c = document.createElement('canvas'); c.width = Math.max(1, i.width / k); c.height = Math.max(1, i.height / k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c; };
  const cache = {}, tex = (key, ps3, srgb, light) => cache[key + ps3] ??= (() => {
    const t = new THREE.Texture(ps3 ? small(imgs[key], light ? 3 : 3) : imgs[key]); t.wrapS = t.wrapT = light ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ps3 || light ? 1 : 4; if (light) { t.channel = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.needsUpdate = true; return t;
  })();

  /* one reflection map per room, prepared up front so walking never stutters */
  const pm = new THREE.PMREMGenerator(renderer), envs = [], cols = 6;
  for (let i = 0; i < info.rooms; i++) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; c.getContext('2d').drawImage(imgs.rooms, i % cols * 256, (i / cols | 0) * 128, 256, 128, 0, 0, 256, 128);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; envs.push(pm.fromEquirectangular(t).texture); t.dispose();
  }
  pm.dispose(); tick(1);

  const mats = {}; let vr = false;
  function material(name, kind, level, ps3) {
    const flat = vr && !['metal', 'mirror', 'gloss', 'porcelain', 'oak', 'check', 'tile'].includes(name); // rough surfaces skip the reflection lookup in VR
    const key = [name, kind, kind === 'L' ? level : '', ps3, flat].join('|'); if (mats[key]) return mats[key];
    const v = info.mats[name] || {};
    if (name === 'glow' || name === 'outside') {
      const m = new THREE.MeshBasicMaterial({ vertexColors: name === 'glow', map: name === 'outside' ? tex('outside_d', ps3, true) : null }); m.side = THREE.DoubleSide; m.userData.boost = name === 'glow' ? 4 : 2.1; m.color.setScalar(m.userData.boost); return mats[key] = m;
    }
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: v.n ? 1 : ROUGH[name] ?? .7, metalness: name === 'metal' || name === 'mirror' ? 1 : v.metal || 0 });
    m.color.setScalar(GAIN[name] || 1);
    if (v.d) m.map = tex(name + '_d', ps3, true);
    if (v.n) { m.normalMap = m.roughnessMap = tex(name + '_n', ps3, false); m.normalScale.setScalar(ps3 ? 1.25 : name.startsWith('m_') ? 1 : .85); }
    if (v.alpha || name === 'needle') { m.alphaTest = name === 'needle' ? .4 : .5; m.side = THREE.DoubleSide; }
    if (['fabric', 'black', 'porcelain'].includes(name)) m.side = THREE.DoubleSide;
    if (kind === 'L') { m.lightMap = tex('light' + level, ps3, true, true); m.lightMapIntensity = RANGE * Math.PI; }
    m.onBeforeCompile = s => {
      s.uniforms.uLevel = uLevel; s.uniforms.uOcc = uOcc;
      if (kind === 'V') s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _light; varying vec3 vBaked;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvBaked = _light.rgb * _light.rgb * ${(RANGE * Math.PI).toFixed(4)};`);
      let f = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uLevel, uOcc;${kind === 'V' ? ' varying vec3 vBaked;' : ''}`);
      if (v.n) f = f.replace('#include <roughnessmap_fragment>', `vec4 packed = texture2D( roughnessMap, vRoughnessMapUv ); float roughnessFactor = roughness * packed.b${ps3 ? ' * .62' : ''};`)
        .replace('#include <normal_fragment_maps>', 'vec3 mapN; mapN.xy = packed.xy * 2.0 - 1.0; mapN.z = sqrt( max( .05, 1.0 - dot( mapN.xy, mapN.xy ) ) ); mapN.xy *= normalScale; normal = normalize( tbn * mapN );');
      if (kind !== 'I') f = f.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        irradiance = ${kind === 'V' ? 'vBaked' : 'lightMapIrradiance'} * uLevel; // baked light replaces the room average
        radiance *= clamp( dot( irradiance, vec3( .3, .6, .1 ) ) * uOcc, ${name === 'metal' || name === 'mirror' ? '.5' : '.04'}, 1.15 );${flat ? ' radiance = irradiance * RECIPROCAL_PI;' : ''}`);
      f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,'));
      if (ps3) f = f.replace('#include <opaque_fragment>', `outgoingLight = max( outgoingLight, 0.0 );
        #include <opaque_fragment>
        { vec3 c = gl_FragColor.rgb; float y = dot( c, vec3( .3, .59, .11 ) ); c = mix( vec3( y ), c, .72 ) * vec3( 1.10, 1.02, .84 ); c = pow( c * 1.25, vec3( 1.18 ) ); gl_FragColor.rgb = c; }`);
      else f = f.replace('#include <opaque_fragment>', `outgoingLight = max( outgoingLight, 0.0 );
        #include <opaque_fragment>
        { vec3 c = gl_FragColor.rgb; c = mix( vec3( dot( c, vec3( .3, .59, .11 ) ) ), c, 1.1 ); gl_FragColor.rgb = .18 * pow( max( c, 0.0 ) / .18, vec3( 1.11 ) ) * vec3( 1.03, 1.0, .95 ); }`);
      s.fragmentShader = f;
    };
    const program = [kind, !!v.n, name === 'metal' || name === 'mirror', ps3, flat].join('|'); m.customProgramCacheKey = () => program; return mats[key] = m;
  }

  /* sort the loaded geometry into floors and movable objects */
  const meshes = [], floors = [0, 1, 2, 3].map(() => new THREE.Group()), items = new Map();
  const take = (o, kind, level) => { const n = o.material.name; o.userData.r = [n, kind, level]; o.geometry.computeBoundingSphere(); o.matrixAutoUpdate = kind === 'I'; meshes.push(o); return o; };
  for (let l = 0; l < 4; l++) for (const n of [...glbs[l].scene.children]) { const kind = n.name.includes('L' + l) ? 'L' : 'V'; n.updateMatrixWorld(true); n.traverse(o => { if (o.isMesh) { take(o, kind, l); const b = new THREE.Box3().setFromObject(o); o.userData.cx = (b.min.x + b.max.x) / 2; o.userData.hx = (b.max.x - b.min.x) / 2; o.userData.cz = (b.min.z + b.max.z) / 2; o.userData.hz = (b.max.z - b.min.z) / 2; } }); floors[l].add(n); }
  for (const n of [...glbs[4].scene.children]) { const id = n.name; n.traverse(o => o.isMesh && take(o, 'I', 0)); items.set(id, n); }
  let look = 'real';
  const api = {
    floors, items, envs, uLevel, range: RANGE,
    dress(root) { root.traverse(o => { if (o.isMesh && o.userData.r) { if (!meshes.includes(o)) meshes.push(o); o.material = material(...o.userData.r, look === 'ps3'); } }); },
    setLook(v) { look = v; for (const o of meshes) o.material = material(...o.userData.r, v === 'ps3'); },
    setVR(v) { vr = v; for (const o of meshes) o.material = material(...o.userData.r, look === 'ps3'); },
    setLevel(v) { uLevel.value = v; for (const k in mats) if (mats[k].userData.boost) mats[k].color.setScalar(mats[k].userData.boost * (.03 + .97 * v)); },
    clone(id) { const s = items.get(id); if (!s) return null; const c = s.clone(true); c.position.copy(s.position); return c; },
    mat: (n, k) => { const o = { r: [n, k, 0] }; return o; }
  };
  uOcc.value = 1 / (Math.PI * .22); return api;
}
