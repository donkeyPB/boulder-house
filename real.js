// The realistic and PS3-style looks. Geometry, light and reflections were made in Blender (Cycles) and baked.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeSky } from './sky.js?v=12';
import { paneMaterial } from './panes.js?v=12';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

// The picture's tone: one smooth curve with a soft toe and clean whites, worked on slightly muted colour so reds and pinks keep their hue as they brighten. Far cheaper than AgX (no logarithms or powers).
// If you change these numbers, change tone() in art/pack_panes.py too and run it again: the window pictures are made for this curve.
const TONE = THREE.ShaderChunk.tonemapping_pars_fragment, BLANK = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
if (!TONE.includes(BLANK)) console.warn('real.js: tone curve not found in this three.js');
THREE.ShaderChunk.tonemapping_pars_fragment = TONE.replace(BLANK, `vec3 CustomToneMapping( vec3 color ) {
  const vec3 L = vec3( .3, .59, .11 ); color = max( color * toneMappingExposure, 0. ); color = mix( vec3( dot( color, L ) ), color, .66 );
  color = color * ( 38.958 * color + .223 ) / ( color * ( 35.952 * color + 13.647 ) + 1. );
  return clamp( mix( vec3( dot( color, L ) ), color, 1.5 ), 0., 1. ); }`);
const GAIN = { plaster: 1 / .6, wood: 1 / .6, carpet: 1 / .6, fabric: 1 / .6, leather: 1 / .6, paper: 1 / .6, concrete: 1 / .6, tile: 1 / .6, berber: 1 / .6, quilt: 1 / .6, xbrick: 1 / .6, shingle: 1 / .6, lawn: 1 / .6, stone: 1 / .6, snow: 1 / .6, bark: 1 / .6, fence: 1 / .6 };
const ROUGH = { paint: .6, gloss: .34, metal: .28, porcelain: .1, black: .5, card: .85, needle: .7, mirror: .06 };

export async function loadReal(renderer, progress) {
  const base = new URL('./', import.meta.url).href, info = await (await fetch(base + 'real.json?v=12')).json(), RANGE = info.range;
  const uLevel = { value: 1 }, uOcc = { value: 1 }, disposables = [];
  const files = ['f0', 'f1', 'f2', 'f3', 'items'], names = Object.entries(info.mats).flatMap(([m, v]) => [v.d && m + '_d', v.n && m + '_n'].filter(Boolean));
  const total = files.length * 4 + names.length + 5 + 30; let done = 0; const tick = k => { done += k; progress?.(done / total); };
  const retry = async f => { for (let k = 0; ; k++) try { return await f(k); } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 600)); } };
  const imgs = {}, img = async (key, url) => { imgs[key] = await retry(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('picture ' + key)); i.src = url + '?v=12'; })); tick(1); };
  // the models travel as text modules, because some hosts won't serve .glb files to every visitor
  const model = n => retry(async () => { const b = await Promise.all((({'f1': ['f1-a.bin', 'f1-b.bin', 'f1-c.bin'], 'f2': ['f2-a.bin', 'f2-b.bin'], 'ext': ['ext-a.bin', 'ext-b.bin']})[n] || [n + '.glb']).map(f => fetch(base + f + '?v=12').then(r => { if (!r.ok) throw Error(f); return r.arrayBuffer(); }))); return loader.parseAsync(await new Blob(b).arrayBuffer(), base); });
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // the garden and the outside walls load alongside; if they fail, the house still opens with its outside doors locked
  let xinfo = null, xglb = null; const outside = (async () => { try { const x = await (await fetch(base + 'ext.json?v=12')).json(), have = new Set(names), more = Object.entries(x.mats).flatMap(([m, v]) => [v.d && m + '_d', v.n && m + '_n'].filter(Boolean)).filter(n => !have.has(n));
    const [g] = await Promise.all([model('ext').then(g => (tick(4), g)), ...more.map(n => img(n, base + '' + n + '.webp')), ...['xlight', 'xhouse', 'xenv'].map(n => img(n, base + n + '.webp'))]); xinfo = x; xglb = g; info.mats = { ...x.mats, ...info.mats }; } catch (e) { console.warn('outside', e); } })();
  const [glbs] = await Promise.all([
    Promise.all(files.map(f => model(f).then(g => (tick(4), g)))),
    ...names.map(n => img(n, base + '' + n + '.webp')), ...[0, 1, 2, 3].map(l => img('light' + l, base + `light${l}.webp`)), img('rooms', base + 'rooms.webp'), ...['panes_y', 'panes_c'].map(n => img(n, base + n + '.webp')), outside]);

  /* textures: full size for realistic, shrunk for PS3 */
  const small = (i, k) => { const c = document.createElement('canvas'); c.width = Math.max(1, i.width / k); c.height = Math.max(1, i.height / k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c; };
  const handheld = matchMedia('(pointer: coarse)').matches || /Quest|Mobile/.test(navigator.userAgent), phone = handheld && !/Quest/.test(navigator.userAgent); // headsets and phones have less picture memory than a computer
  const cache = {}, tex = (key, ps3, srgb, light) => cache[key + ps3] ??= (() => {
    const t = new THREE.Texture(ps3 ? small(imgs[key], light ? 3 : 3) : handheld && (/^m_atlas|^(shingle|stone|lawn|bark)_/.test(key) || phone && /^(xbrick|xlight|xpane)/.test(key)) ? small(imgs[key], 2) : imgs[key]); t.wrapS = t.wrapT = light ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (key.startsWith('plaster_')) t.repeat.setScalar(3);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ps3 || light ? 1 : 8; if (light) { t.channel = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; if (!ps3) { const a = small(t.image, 2); t.mipmaps = [t.image, a, small(a, 2)]; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; } } t.needsUpdate = true; return t;
  })();

  /* one reflection map per room, prepared up front so walking never stutters */
  const pm = new THREE.PMREMGenerator(renderer), envs = [], cols = 6;
  for (let i = 0; i < info.rooms; i++) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; c.getContext('2d').drawImage(imgs.rooms, i % cols * 256, (i / cols | 0) * 128, 256, 128, 0, 0, 256, 128);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; envs.push(pm.fromEquirectangular(t).texture); t.dispose();
  }
  let outEnv = null; if (xinfo) { const t = new THREE.Texture(imgs.xenv); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; outEnv = pm.fromEquirectangular(t).texture; t.dispose(); }
  // the scene always points at this one texture; walking into another room only changes which picture is behind it, so no material has to be set up again
  const env = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; const r = pm.fromEquirectangular(t).texture; t.dispose(); return r; })(), setEnv = t => { if (t) renderer.properties.get(env).__webglTexture = renderer.properties.get(t).__webglTexture; };
  pm.dispose(); tick(1);

  /* reflections are bent to the walls of the room you're in, so a lamp's reflection sits under the lamp */
  const box = { uMin: { value: new THREE.Vector3() }, uMax: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() } };
  const boxed = s => { Object.assign(s.uniforms, box); s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', 'uniform vec3 uMin, uMax, uEye;\n' + THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', `reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
      vec3 wp = cameraPosition - transformDirectionByInverseViewMatrix( normalize( vViewPosition ), viewMatrix ) * length( vViewPosition );
      if ( all( greaterThan( wp, uMin - .12 ) ) && all( lessThan( wp, uMax + .12 ) ) ) { vec3 q = clamp( wp, uMin + .02, uMax - .02 ), t = max( ( uMax - q ) / reflectVec, ( uMin - q ) / reflectVec ); reflectVec = normalize( q + reflectVec * min( min( t.x, t.y ), t.z ) - uEye ); }`)); };
  /* lamps glint on floors, counters and polished wood: the four that matter most from where you stand */
  const uLamp = { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uLampI = { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, SHINY = ['oak', 'check', 'tile', 'wood', 'gloss', 'leather'];
  const mats = {}; let vr = false;
  function material(name, kind, level, ps3, ri = -1, twin = false) { // a batch has its own copy of each surface: one shared with single meshes would be set up again at every switch
    const ext = kind[0] === 'X'; if (ext && kind !== 'XP') ri = -1;
    const U = kind === 'I' ? ri >= 0 ? roomI[ri] : ONE : ri >= 0 ? roomU[ri] : uLevel;
    const flat = ext && !['metal', 'leather', 'gloss'].includes(name) || vr && (ext && name !== 'metal' && name !== 'leather') || vr && ['plaster', 'paper', 'carpet', 'fabric', 'concrete', 'brick', 'paint', 'card', 'rug', 'needle', 'berber', 'quilt', 'floral', 'stripe', 'planes', 'mould'].includes(name); // rough surfaces skip the reflection lookup in VR
    const key = [name, kind, kind === 'L' ? level : '', ps3, flat, ri, twin].join('|'); if (mats[key]) return mats[key];
    const v = info.mats[name] || {};
    if (name === 'outside') return mats[key] = paneMaterial({ imgs, boxed, uLevel: U, ps3 }); // window glass: the garden behind it, seen along your own line of sight, and a faint reflection of the lit room
    if (name === 'xpane') { // lit windows seen from the garden: a picture of the real room behind, as bright as that room's lights
      const m = new THREE.MeshBasicMaterial({ map: tex('xpane_d', ps3, true) }); m.userData.boost = 1.5; m.userData.ri = ri; m.color.setScalar(1.5); m.userData.pane = true; return mats[key] = m;
    }
    if (name === 'glow' && ext) { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.color.setScalar(2.6); return mats[key] = m; }
    if (name === 'glow') {
      const m = new THREE.MeshBasicMaterial({ vertexColors: name === 'glow', map: name === 'outside' ? tex('outside_d', ps3, true) : null }); m.side = THREE.DoubleSide; m.userData.boost = 2.6; m.userData.ri = ri; m.color.setScalar(m.userData.boost); return mats[key] = m;
    }
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: v.n ? 1 : ROUGH[name] ?? .7, metalness: name === 'metal' || name === 'mirror' ? 1 : v.metal || 0 });
    m.color.setScalar(GAIN[name] || 1);
    if (v.d) m.map = tex(name + '_d', ps3, true);
    if (v.n) { m.normalMap = m.roughnessMap = tex(name + '_n', ps3, false); m.normalScale.setScalar(ps3 ? 1.25 : name.startsWith('m_') ? 1 : .85); }
    if (v.alpha || name === 'needle') { m.alphaTest = name === 'bough' ? .3 : name === 'needle' ? .4 : .5; m.side = THREE.DoubleSide; if (!ps3) { m.alphaToCoverage = true; if (name === 'needle') m.emissive.setRGB(.004, .007, .003); } }
    if (['fabric', 'black', 'porcelain', 'quilt', 'floral', 'tile'].includes(name)) m.side = THREE.DoubleSide;
    if (kind === 'XL') { m.lightMap = tex('xlight', ps3, true, true); m.lightMapIntensity = xinfo.range * Math.PI * 1.3; }
    if (ext) m.side = THREE.DoubleSide;
    if (kind === 'L') { m.lightMap = tex('light' + level, ps3, true, true); m.lightMapIntensity = RANGE * Math.PI; }
    m.onBeforeCompile = s => {
      s.uniforms.uLevel = U; s.uniforms.uOcc = uOcc; if (!flat) boxed(s); const shiny = !ps3 && !ext && SHINY.includes(name); if (kind === 'XL') s.uniforms.uHouse = { value: tex('xhouse', ps3, true, true) }; if (shiny) { s.uniforms.uLamp = uLamp; s.uniforms.uLampI = uLampI; }
      if (kind === 'V') s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _light; centroid varying vec3 vBaked;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvBaked = _light.rgb * _light.rgb * ${(RANGE * Math.PI).toFixed(4)};`);
      if (kind === 'XV') s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _light; uniform float uLevel; centroid varying vec3 vBaked;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvBaked = _light.rgb * _light.rgb * ${((xinfo?.range || 1) * 1.3 * Math.PI).toFixed(4)} + vec3( 1.15, .87, .58 ) * _light.a * _light.a * uLevel * ${((xinfo?.house || 1) * 1.6 * Math.PI).toFixed(4)};`);
      let f = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uLevel, uOcc;${kind === 'V' || kind === 'XV' ? ' centroid varying vec3 vBaked;' : ''}${kind === 'XL' ? ' uniform sampler2D uHouse;' : ''}`);
      const lean = flat && !ps3; // matte surfaces show their fine relief only under the flashlight, so without it they skip that work
      if (v.n && lean) f = f.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('mat3 tbn = getTangentFrame(', 'mat3 tbn = mat3( 1. ); if ( beam ) tbn = getTangentFrame('));
      if (v.n) f = f.replace('#include <roughnessmap_fragment>', `${lean ? `
#if NUM_SPOT_LIGHTS > 0
        bool beam = spotLights[ 0 ].color != vec3( 0. );
#else
        const bool beam = false;
#endif
        vec4 packed = vec4( .5, .5, .85, 1. ); if ( beam ) packed =` : 'vec4 packed ='} texture2D( roughnessMap, vRoughnessMapUv ); float roughnessFactor = roughness * packed.b${ps3 ? ' * .62' : ''};`)
        .replace('#include <normal_fragment_maps>', (lean ? 'if ( beam ) ' : '') + '{ vec3 mapN; mapN.xy = packed.xy * 2.0 - 1.0; mapN.z = sqrt( max( .05, 1.0 - dot( mapN.xy, mapN.xy ) ) ); mapN.xy *= normalScale; normal = normalize( tbn * mapN );' + (ps3 ? '' : ' { vec3 nd = fwidth( normal ); roughnessFactor = sqrt( min( 1., roughnessFactor * roughnessFactor + min( .18, dot( nd, nd ) ) ) ); }') + ' }');
      if (kind === 'I') f = f.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n irradiance *= uLevel; radiance *= uLevel;');
      if (kind !== 'I') f = f.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        irradiance = max( ${kind === 'V' || kind === 'XV' ? 'vBaked' : 'lightMapIrradiance'}, vec3( 0. ) ); ${ext ? 'irradiance += vec3( .03, .038, .055 ); ' : ''}${ext ? kind === 'XL' ? `irradiance += vec3( 1.15, .87, .58 ) * texture2D( uHouse, vLightMapUv ).r * uLevel * ${((xinfo?.house || 1) * 1.6 * Math.PI).toFixed(4)};` : '' : 'irradiance *= uLevel / ( 1. + irradiance * max( 0., .3 - uLevel ) * 5. );'} // baked light replaces the room average
        radiance *= clamp( dot( irradiance, vec3( .3, .6, .1 ) ) * ${ext ? '5.' : 'uOcc'}, ${name === 'metal' || name === 'mirror' ? '.5' : ['oak', 'check', 'tile'].includes(name) ? '.3' : '.06'}, 1.2 );${flat ? ' radiance = irradiance * RECIPROCAL_PI;' : ''}`);
      f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,').replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', 'directLight.visible = false; directLight.color = vec3( 0. ); if ( spotLight.color != vec3( 0. ) ) getSpotLightInfo( spotLight, geometryPosition, directLight );'));
      if (shiny) f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float shade = clamp( dot( irradiance, vec3( .3, .6, .1 ) ) * uOcc * 1.6, 0., 1. ); vec3 sp = vec3( 0. ), vd = normalize( vViewPosition );
          for ( int i = 0; i < 4; i ++ ) { vec3 L = ( viewMatrix * vec4( uLamp[ i ], 1. ) ).xyz + vViewPosition; float d = length( L ); L /= d; vec3 H = normalize( L + vd ); float nl = max( dot( normal, L ), 0. ), nh = max( dot( normal, H ), 0. ), lh = max( dot( L, H ), .1 );
            float a = min( 1., roughnessFactor * roughnessFactor + .05 / d ), q = nh * nh * ( a * a - 1. ) + 1.; sp += uLampI[ i ] * ( nl / max( d * d, 1.2 ) * a * a / ( 3.1416 * q * q ) * ( .04 + .96 * pow( 1. - lh, 5. ) ) / ( 4. * lh * lh * ( roughnessFactor + .5 ) ) ); }
          reflectedLight.directSpecular += sp * shade * uLevel * ${['oak', 'check', 'tile'].includes(name) ? '1.9' : '.35'}; }`).replace('uniform float uLevel, uOcc;', 'uniform float uLevel, uOcc; uniform vec3 uLamp[ 4 ], uLampI[ 4 ];');
      if (ps3) f = f.replace('#include <opaque_fragment>', `outgoingLight = max( outgoingLight, 0.0 );
        #include <opaque_fragment>
        { vec3 c = gl_FragColor.rgb; float y = dot( c, vec3( .3, .59, .11 ) ); c = mix( vec3( y ), c, .72 ) * vec3( 1.10, 1.02, .84 ); c = pow( c * 1.25, vec3( 1.18 ) ); gl_FragColor.rgb = c; }`);
      else f = f.replace('#include <opaque_fragment>', `outgoingLight = max( outgoingLight, 0.0 );
        #include <opaque_fragment>
        gl_FragColor.rgb *= ${ext ? 'vec3( 1., .99, 1.05 )' : 'vec3( .98, .96, 1.34 )'};`) // the eye's white balance: lamplight indoors reads as warm white, moonlight stays cool
        .replace('#include <dithering_fragment>', 'gl_FragColor.rgb += ( fract( 52.98292 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.;'); // a grain too fine to see hides steps in smooth walls
      // read colour, light and direction inside each sliver, never just outside it: that is what peppered thin trim with dark dots
      const inside = (src, chunk) => src.replace(`#include <${chunk}>`, THREE.ShaderChunk[chunk].replace(/\bvarying (vec[34]) (vNormal|vColor)\b/g, 'centroid varying $1 $2'));
      s.vertexShader = inside(inside(s.vertexShader, 'normal_pars_vertex'), 'color_pars_vertex'); f = inside(inside(f, 'normal_pars_fragment'), 'color_pars_fragment');
      s.fragmentShader = f;
    };
    const program = ['t2', kind, name === 'snow', SHINY.includes(name), ['oak', 'check', 'tile'].includes(name), !!v.n, name === 'metal' || name === 'mirror', ps3, flat].join('|'); m.customProgramCacheKey = () => program; return mats[key] = m;
  }

  const roomL = new Float32Array(info.rooms).fill(1), roomEnd = new Float32Array(info.rooms).fill(1), roomU = [...roomL].map(() => ({ value: 1 })), roomI = [...roomL].map(() => ({ value: 1 })), ONE = { value: 1 }, dimmed = new Set(); let level = 1;

  /* sort the loaded geometry into floors and movable objects */
  const meshes = [], floors = [0, 1, 2, 3].map(() => new THREE.Group()), items = new Map();
  const take = (o, kind, level) => { const n = o.material.name; o.userData.r = [n, kind, level]; if (kind !== 'I') { let p = o; while (p && !/_r(x|\d+)$/.test(p.name.replace(/_\d+$/, '').match(/_r(x|\d+)/)?.[0] || '')) p = p.parent; const q = p?.name.match(/_r(x|\d+)/); o.userData.room = q && q[1] !== 'x' ? +q[1] : -1; } o.geometry.computeBoundingSphere(); o.matrixAutoUpdate = kind === 'I'; meshes.push(o); return o; };
  for (let l = 0; l < 4; l++) for (const n of [...glbs[l].scene.children]) { const kind = n.name.startsWith('L') ? 'L' : 'V'; n.updateMatrixWorld(true); n.traverse(o => { if (o.isMesh) { take(o, kind, l); const b = new THREE.Box3().setFromObject(o); o.userData.cx = (b.min.x + b.max.x) / 2; o.userData.hx = (b.max.x - b.min.x) / 2; o.userData.cz = (b.min.z + b.max.z) / 2; o.userData.hz = (b.max.z - b.min.z) / 2; } }); floors[l].add(n); }
  for (const n of [...glbs[4].scene.children]) { const id = n.name; n.traverse(o => o.isMesh && take(o, 'I', 0)); items.set(id, n); }
  let out = null; if (xglb) { out = new THREE.Group(); for (const n of [...xglb.scene.children]) { const [, kind, w] = n.name.match(/^X\w_(X\w)_r(\d+)/); n.updateMatrixWorld(true); n.traverse(o => { if (o.isMesh) { o.userData.r = [o.material.name, kind, 0]; o.userData.room = kind === 'XP' ? xinfo.panes[+w] : -1; o.geometry.computeBoundingSphere(); o.matrixAutoUpdate = false; o.userData.sector = kind === 'XP' ? 99 : +w; if (kind !== 'XP') (out.userData.parts ??= []).push(o); meshes.push(o); } }); out.add(n); } out.userData.sky = makeSky(THREE); out.add(out.userData.sky); }
  /* pieces of one room that share a material become one piece: same picture, fewer things to draw */
  const join = (a, flat) => { // flat: pieces stored in different local units are put into metres first
    const n = a.reduce((s, o) => s + o.geometry.attributes.position.count, 0), g = new THREE.BufferGeometry(); let at = 0, k = 0; const ix = new (n > 65535 ? Uint32Array : Uint16Array)(a.reduce((s, o) => s + o.geometry.index.count, 0)), v = new THREE.Vector3();
    for (const key in a[0].geometry.attributes) { const q = a[0].geometry.attributes[key], wide = flat && (key === 'position' || key === 'normal'), T = wide ? Float32Array : (q.isInterleavedBufferAttribute ? q.data.array : q.array).constructor, w = q.itemSize, st = T.BYTES_PER_ELEMENT * w % 4 ? w + 1 : w, d = new T(n * st); let i = 0;
      for (const o of a) { const s = o.geometry.attributes[key], b = s.isInterleavedBufferAttribute, S = b ? s.data.array : s.array, sw = b ? s.data.stride : w, so = b ? s.offset : 0; for (let j = 0; j < s.count; j++, i++) if (wide) { v.fromBufferAttribute(s, j); key === 'position' ? v.applyMatrix4(o.matrixWorld) : v.transformDirection(o.matrixWorld); d[i * st] = v.x; d[i * st + 1] = v.y; d[i * st + 2] = v.z; } else for (let c = 0; c < w; c++) d[i * st + c] = S[j * sw + so + c]; }
      g.setAttribute(key, st === w ? new THREE.BufferAttribute(d, w, !wide && q.normalized) : new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(d, st), w, 0, q.normalized)); }
    for (const o of a) { const s = o.geometry.index; for (let j = 0; j < s.count; j++) ix[k++] = s.getX(j) + at; at += o.geometry.attributes.position.count; }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g; };
  function gather(root) { const sets = new Map(); root.traverse(o => { if (!o.isMesh || !o.userData.r || !o.geometry.index) return; const A = o.geometry.attributes, k = [o.userData.r, o.userData.room, o.userData.sector, Object.keys(A).sort().map(q => q + A[q].itemSize + A[q].normalized + (A[q].data || A[q]).array.BYTES_PER_ELEMENT)].join('|'); sets.has(k) ? sets.get(k).push(o) : sets.set(k, [o]); });
    for (const a of sets.values()) { if (a.length < 2) continue; const same = a.every(o => o.matrixWorld.equals(a[0].matrixWorld)); if (!same && a.reduce((s, o) => s + o.geometry.attributes.position.count, 0) > 400) continue;
      const g = join(a, !same), o = a[0]; for (const q of a) { q.geometry.dispose(); if (q !== o) { q.removeFromParent(); meshes.splice(meshes.indexOf(q), 1); } } o.geometry = g; if (!same) { root.add(o); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); o.updateMatrix(); o.updateMatrixWorld(true); }
      if (o.userData.cx !== undefined) { const b = new THREE.Box3().setFromObject(o); o.userData.cx = (b.min.x + b.max.x) / 2; o.userData.hx = (b.max.x - b.min.x) / 2; o.userData.cz = (b.min.z + b.max.z) / 2; o.userData.hz = (b.max.z - b.min.z) / 2; } } }
  floors.forEach(gather);
  if (out) { const sky = out.userData.sky; out.remove(sky); gather(out); out.add(sky); out.userData.parts = out.userData.parts.filter(o => meshes.includes(o)); }
  // nothing in the building itself ever moves, so its places are worked out once
  for (const g of out ? [...floors, out] : floors) g.traverse(o => { for (let p = o; p; p = p.parent) if (p === out?.userData.sky) return; o.updateMatrix(); o.matrixAutoUpdate = false; });
  // flat floors and long trims have huge bounding balls; a tight box leaves out far more of what is off to the side or behind you
  const cull = { tight: true }; for (const g of out ? [...floors, out] : floors) g.traverse(o => { if (!o.isMesh || !o.userData.r) return; const b = new THREE.Box3().setFromObject(o).expandByScalar(.02), ball = o.intersectsFrustum; o.intersectsFrustum = f => cull.tight ? f.intersectsBox(b) : ball.call(o, f); }); // not on the map, where the house is small and turned
  const parts = floors.map(f => { const a = []; f.traverse(o => o.isMesh && a.push(o)); return a; });
  let look = 'real';
  // every room has its own light level: rooms that are switched off get their own copies of the materials
  const rgba = g => { const c = g.attributes.color; if (!c || c.itemSize !== 3) return; const a = new Float32Array(c.count * 4); for (let i = 0; i < c.count; i++) { a[i * 4] = c.getX(i); a[i * 4 + 1] = c.getY(i); a[i * 4 + 2] = c.getZ(i); a[i * 4 + 3] = 1; } g.setAttribute('color', new THREE.BufferAttribute(a, 4)); }; // one layout for all: mixed ones make three.js set the shared material up again at every draw
  const assign = o => { if (o.isBatchedMesh) { o.userData.src = material(...o.userData.r, look === 'ps3'); o.material = material(...o.userData.r, look === 'ps3', -1, true); return; }
    rgba(o.geometry); const i = o.userData.room ?? -1; o.material = material(...o.userData.r, look === 'ps3', i >= 0 && dimmed.has(i) ? i : -1); };
  const syncRooms = () => { uLevel.value = level; for (let i = 0; i < roomL.length; i++) { roomU[i].value = level * roomL[i]; roomI[i].value = roomL[i]; } for (const k in mats) { const b = mats[k].userData.boost; if (b) { const i = mats[k].userData.ri; mats[k].color.setScalar(b * (.03 + .97 * level * (i >= 0 ? roomL[i] : 1))); } } };

  /* Many pieces, few draw calls. Every piece that shares a surface goes into one BatchedMesh (a single multi-draw call). The original meshes stay where they are and
     stay in charge: each frame their visibility, place and material are copied to their slot, and a piece that needs its own material (a room switched off) simply
     draws itself again. So culling by room, doors, grabbing and picking work as before. */
  const FAR = 8, batches = [], slots = [], glows = [], NOT = () => false, FR = new THREE.Frustum(), PM = new THREE.Matrix4(), SPH = new THREE.Sphere(), TM = new THREE.Matrix4(), V = new THREE.Vector3(), last = new THREE.Vector3(1e9, 0, 0); let stamp = 0;
  const padded = g => { const out = new THREE.BufferGeometry(); for (const key in g.attributes) { const a = g.attributes[key], il = a.isInterleavedBufferAttribute, S = il ? a.data.array : a.array, st = il ? a.data.stride : a.itemSize, at = il ? a.offset : 0, w = a.itemSize, B = S.BYTES_PER_ELEMENT;
      let n = w; while (n * B % 4) n++; const d = new S.constructor(a.count * n); for (let i = 0; i < a.count; i++) for (let c = 0; c < w; c++) d[i * n + c] = S[i * st + at + c]; out.setAttribute(key, new THREE.BufferAttribute(d, n, a.normalized)); } // every attribute on a four-byte step, as the graphics chip likes it
    out.setIndex(g.index); return out; };
  /* A plainer copy of an outdoor piece, used when it is more than a few steps away: nothing moves by more than FAR_ERR, and edges, colours and baked light are
     respected, so from there it looks the same with far fewer triangles (the street and garden are the heaviest views). */
  const FAR_ERR = .015, WEIGH = { _light: .3, color: .3, normal: .02, uv: .05, uv1: .3 };
  function farCopy(g, matrix) {
    if (!MeshoptSimplifier.supported || g.index.count < 900) return null;
    const p = g.attributes.position, n = p.count, P = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) v.fromBufferAttribute(p, i).applyMatrix4(matrix).toArray(P, i * 3); // measured in metres
    const list = Object.keys(WEIGH).filter(k => g.attributes[k]).map(k => [g.attributes[k], WEIGH[k], Math.min(3, g.attributes[k].itemSize)]), st = list.reduce((s, q) => s + q[2], 0), A = new Float32Array(n * st), w = []; for (const q of list) for (let c = 0; c < q[2]; c++) w.push(q[1]);
    for (let i = 0; i < n; i++) { let j = i * st; for (const [a, , size] of list) for (let c = 0; c < size; c++) A[j++] = a.getComponent(i, c); }
    const ix = Uint32Array.from(g.index.array), [out] = MeshoptSimplifier.simplifyWithAttributes(ix, P, 3, A, st, w, null, 0, FAR_ERR, ['ErrorAbsolute']); if (out.length > ix.length * .8 || !out.length) return null;
    const full = padded(g), at = new Int32Array(n).fill(-1), from = [], idx = new (n > 65535 ? Uint32Array : Uint16Array)(out.length); for (let i = 0; i < out.length; i++) { const q = out[i]; if (at[q] < 0) { at[q] = from.length; from.push(q); } idx[i] = at[q]; }
    const small = new THREE.BufferGeometry(); for (const key in full.attributes) { const a = full.attributes[key], w = a.itemSize, d = new a.array.constructor(from.length * w); for (let i = 0; i < from.length; i++) for (let c = 0; c < w; c++) d[i * w + c] = a.array[from[i] * w + c]; small.setAttribute(key, new THREE.BufferAttribute(d, w, a.normalized)); }
    small.setIndex(new THREE.BufferAttribute(idx, 1)); return small;
  }
  function batch(world) {
    const sets = new Map(); world.updateMatrixWorld(true);
    world.traverse(o => { const r = o.userData.r, g = o.geometry; if (!o.isMesh || !r || o.isBatchedMesh || o.isInstancedMesh || o.isSkinnedMesh || !g.index || o.material.transparent || g.drawRange.count !== Infinity || Object.keys(g.morphAttributes).length) return;
      const flip = o.matrixWorld.determinant() < 0; // mirrored pieces (left-hand cupboard doors) go in a mirrored batch, so their faces stay the right way out
      const moves = r[1] === 'I', order = moves ? o.renderOrder : r[1][0] === 'X' ? 0 : o.material.alphaTest ? -1 : r[1] === 'L' ? -5 : -4; // (after the big pieces of the room you're in, which keep -7 and -6)
      const key = [r, order, flip, Object.keys(g.attributes).sort().map(q => { const a = g.attributes[q]; return q + a.itemSize + a.normalized + (a.isInterleavedBufferAttribute ? a.data.array : a.array).constructor.name; })].join('|');
      (sets.get(key) || sets.set(key, []).get(key)).push({ o, moves, order, flip }); });
    for (const list of sets.values()) { const r = list[0].o.userData.r, fars = new Map(); if (r[1] === 'XV' || r[1] === 'XL') for (const e of list) { const f = farCopy(e.o.geometry, e.o.matrixWorld); if (f) fars.set(e.o.geometry, f); }
      if (list.length < 2 && !fars.size) continue;
      const geos = [...new Set(list.map(e => e.o.geometry))], all = [...geos, ...fars.values()];
      const b = new THREE.BatchedMesh(list.length, all.reduce((n, g) => n + g.attributes.position.count, 0), all.reduce((n, g) => n + g.index.count, 0), material(...r, look === 'ps3', -1, true));
      b.perObjectFrustumCulled = false; b.sortObjects = true; b.frustumCulled = false; b.matrixAutoUpdate = false; b.renderOrder = list[0].order; b.userData = { r, room: -1, src: material(...r, look === 'ps3') }; b.visible = false; if (list[0].flip) { b.scale.x = -1; b.updateMatrix(); }
      // nearest first inside a batch, worked out again only when what shows changes or you've moved a step, and once for both eyes
      const sort = b.onBeforeRender; b.onBeforeRender = function (a1, a2, a3, a4, a5, a6) { if (this.userData.stamp === stamp && !this._visibilityChanged) return; this.userData.stamp = stamp; sort.call(this, a1, a2, a3, a4, a5, a6); };
      const ids = new Map(geos.map(g => [g, b.addGeometry(padded(g))])), farIds = new Map([...fars].map(([g, f]) => [g, b.addGeometry(f)]));
      for (const e of list) { const o = e.o, g = o.geometry; e.b = b; e.g = g; e.id = b.addInstance(ids.get(g)); e.near = ids.get(g); e.far = farIds.get(g); e.lod = false; b.setMatrixAt(e.id, e.flip ? TM.makeScale(-1, 1, 1).multiply(o.matrixWorld) : o.matrixWorld); b.setVisibleAt(e.id, false); e.shown = false; e.own = o.intersectsFrustum;
        e.box = new THREE.Box3(); if (e.moves) { e.at = new Float32Array(16); if (!g.boundingSphere) g.computeBoundingSphere(); } else { e.box.setFromObject(o).expandByScalar(.02); const d = e.box.getSize(V).toArray().sort((a, b) => b - a); e.big = d[1] > 1.2; } slots.push(e); }
      batches.push(b); meshes.push(b); world.add(b); b.updateMatrixWorld(true);
    }
    // small glows that come and go (flames and the like): one instanced draw per picture instead of one each; added light, so order doesn't matter
    const by = new Map(); world.traverse(o => { if (o.isSprite && o.userData.level === undefined && o.material.blending === THREE.AdditiveBlending && o.material.depthTest && !o.material.rotation) (by.get(o.material.map) || by.set(o.material.map, []).get(o.material.map)).push(o); });
    for (const [map, list] of by) { if (list.length < 3) continue; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
      for (const [k, w] of [['at', 3], ['size', 2], ['tint', 4]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list.length * w), w).setUsage(THREE.DynamicDrawUsage));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false,
        vertexShader: 'attribute vec3 at; attribute vec2 size; attribute vec4 tint; varying vec2 u; varying vec4 c; void main(){ u = uv; c = tint; vec4 p = viewMatrix * vec4( at, 1. ); p.xy += position.xy * size; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'uniform sampler2D map; varying vec2 u; varying vec4 c; void main(){ gl_FragColor = texture2D( map, u ) * c;\n#include <colorspace_fragment>\n}' }));
      m.frustumCulled = false; m.renderOrder = list[0].renderOrder; m.visible = false; world.add(m); glows.push({ m, list, own: list[0].intersectsFrustum }); }
  }
  function sync(renderer, scene, camera) {
    const on = cull.tight && cull.batch !== false; FR.setFromProjectionMatrix(PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    V.setFromMatrixPosition(camera.matrixWorld); if (V.distanceToSquared(last) > .09) { last.copy(V); stamp++; }
    for (let i = 0; i < batches.length; i++) batches[i].count = 0;
    for (let i = 0; i < slots.length; i++) { const e = slots[i], o = e.o, b = e.b, mine = on && o.material === b.userData.src && o.geometry === e.g && !(e.big && o.renderOrder < -5);
      o.intersectsFrustum = mine ? NOT : e.own; // big walls and floors round you draw themselves first, so what they hide is never coloured in
      let show = false; if (mine) { let p = o; while (p.visible && p !== scene && p.parent) p = p.parent; show = p === scene && p.visible; }
      if (show && e.moves) { const m = o.matrixWorld.elements, at = e.at; let k = 0; while (k < 16 && at[k] === Math.fround(m[k])) k++; if (k < 16) { at.set(m); b.setMatrixAt(e.id, e.flip ? TM.makeScale(-1, 1, 1).multiply(o.matrixWorld) : o.matrixWorld); SPH.copy(e.g.boundingSphere).applyMatrix4(o.matrixWorld); SPH.getBoundingBox(e.box); } }
      if (show) show = FR.intersectsBox(e.box);
      if (show && e.far !== undefined) { const d = e.box.distanceToPoint(V), far = e.lod ? d > FAR - 1 : d > FAR; if (far !== e.lod) { e.lod = far; b.setGeometryIdAt(e.id, far ? e.far : e.near); } } // (a metre of slack so it doesn't flick at the boundary)
      if (show !== e.shown) { e.shown = show; b.setVisibleAt(e.id, show); }
      if (show) b.count++; }
    for (let i = 0; i < batches.length; i++) batches[i].visible = batches[i].count > 0;
    for (let i = 0; i < glows.length; i++) { const { m, list, own } = glows[i], G = m.geometry.attributes; let n = 0;
      for (let j = 0; j < list.length; j++) { const o = list[j]; o.intersectsFrustum = on ? NOT : own; if (!on) continue; let p = o; while (p.visible && p !== scene && p.parent) p = p.parent; const c = o.material; if (p !== scene || !p.visible || c.opacity < .004) continue;
        const w = o.matrixWorld.elements; G.at.setXYZ(n, w[12], w[13], w[14]); G.size.setXY(n, Math.hypot(w[0], w[1], w[2]), Math.hypot(w[4], w[5], w[6])); G.tint.setXYZW(n++, c.color.r, c.color.g, c.color.b, c.opacity); }
      m.geometry.instanceCount = n; m.visible = n > 0; if (n) G.at.needsUpdate = G.size.needsUpdate = G.tint.needsUpdate = true; }
  }
  // pictures go to the graphics chip a few at a time while loading, not in a lump the first time a room comes into view
  async function warm() { const all = new Set(); for (const m of Object.values(mats)) for (const t of [m.map, m.normalMap, m.lightMap]) if (t) all.add(t); let n = 0; for (const t of all) { renderer.initTexture(t); if (++n % 4 === 0) await new Promise(r => setTimeout(r)); } }
  const api = {
    async batch(world, scene) { await MeshoptSimplifier.ready; batch(world); scene.onBeforeRender = sync; await warm(); }, batches,
    parts,
    floors, items, envs, env, setEnv, cull, uLevel, range: info.envRange || RANGE,
    dress(root) { root.traverse(o => { if (o.isMesh && o.userData.r) { if (!meshes.includes(o)) meshes.push(o); assign(o); } }); },
    setLook(v) { look = v; meshes.forEach(assign); syncRooms(); }, assign,
    setVR(v) { vr = v; meshes.forEach(assign); syncRooms(); },
    setLevel(v) { level = v; syncRooms(); }, roomL, switchRoom(i, on) { roomEnd[i] = on ? 1 : .035; dimmed.add(i); for (const o of meshes) if (o.userData.room === i) assign(o); },
    fade(dt) { let any = false; for (const i of dimmed) { const d = roomEnd[i] - roomL[i]; if (Math.abs(d) > .002) { roomL[i] += d * Math.min(1, dt * 14); any = true; } else if (roomL[i] !== roomEnd[i]) { roomL[i] = roomEnd[i]; any = true; if (roomEnd[i] === 1) { dimmed.delete(i); for (const o of meshes) if (o.userData.room === i) assign(o); } } } if (any) syncRooms(); },
    uLamp, uLampI, pvs: info.pvs, cells: info.cells, lamps: info.lamps, out, outEnv, setRoom(i, y, h) { const b = info.boxes[i]; if (!b) { box.uMin.value.setScalar(1e6); box.uMax.value.setScalar(1e6); return; } box.uMin.value.set(b[0], y, b[1]); box.uMax.value.set(b[2], y + h, b[3]); box.uEye.value.set(b[4], y + 1.45, b[5]); },
    clone(id) { const s = items.get(id); if (!s) return null; const c = s.clone(true); c.position.copy(s.position); return c; },
    mat: (n, k) => { const o = { r: [n, k, 0] }; return o; }
  };
  uOcc.value = 1 / (Math.PI * .22); return api;
}
