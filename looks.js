// Two looks for the same merged vertex-coloured geometry (position, normal, color; no uv).
// basic: Lambert. detailed: Standard + code-generated surface detail, box-projected from
// object-space position, so a scaled or moved parent (dollhouse map) does not change it.

const SIZE = 512;

// One packed tileable RGBA texture: R wood planks, G plaster, B fabric/concrete, A wallpaper stripe.
// All channels are centred near 128.
function makeDetailTexture(THREE) {
  let seed = 1996;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // periodic value noise, nx by ny cells across the tile
  const noise = (nx, ny) => {
    const g = Float32Array.from({ length: nx * ny }, rand);
    return (u, v) => {
      const x = u * nx, y = v * ny, ix = Math.floor(x), iy = Math.floor(y);
      let fx = x - ix, fy = y - iy;
      fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy);
      const a = ix % nx, b = (ix + 1) % nx, c = (iy % ny) * nx, d = ((iy + 1) % ny) * nx;
      const top = g[c + a] + (g[c + b] - g[c + a]) * fx, bot = g[d + a] + (g[d + b] - g[d + a]) * fx;
      return top + (bot - top) * fy - .5;
    };
  };
  const PLANKS = 16; // over a 2 m tile: 12.5 cm boards
  const tone = Array.from({ length: PLANKS }, () => rand() - .5), joint = Array.from({ length: PLANKS }, rand);
  const warp = noise(6, 24), grain = noise(8, 160), pore = noise(96, 256);
  const p1 = noise(16, 16), p2 = noise(64, 64), p3 = noise(256, 256);
  const f1 = noise(8, 8), f2 = noise(32, 32), wx = noise(256, 64), wy = noise(64, 256);
  const data = new Uint8Array(SIZE * SIZE * 4);
  const byte = v => Math.max(0, Math.min(255, Math.round(128 + v * 255)));
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    const u = i / SIZE, v = j / SIZE, k = (j * SIZE + i) * 4;
    // wood: boards run along u
    const n = Math.floor(v * PLANKS), across = v * PLANKS - n;
    const along = (u + joint[n]) % 1, second = along > .5 ? 1 : 0;
    let wood = tone[(n + second * 7) % PLANKS] * .3 + grain(u, v + warp(u, v) * .025) * .34 + pore(u, v) * .12;
    if (across < .06 || Math.abs(along - .5) < .004 || along < .004) wood -= .28;
    // plaster: soft mottling plus fine grit
    const plaster = p1(u, v) * .2 + p2(u, v) * .22 + p3(u, v) * .34;
    // fabric / concrete: weave threads over blotches
    const fabric = f1(u, v) * .3 + f2(u, v) * .22 + wx(u, v) * .28 + wy(u, v) * .28;
    // wallpaper: 8 stripes per 1 m tile, pinstripes and a small diamond motif
    const s = (u * 8) % 1, dy = Math.abs((v * 8) % 1 - .5), dx = Math.abs(s - .75);
    let paper = s < .5 ? .11 : -.08;
    if (Math.abs(s - .08) < .025 || Math.abs(s - .42) < .025) paper = -.2;
    if (dx + dy * .7 < .17) paper = .2;
    data[k] = byte(wood); data[k + 1] = byte(plaster); data[k + 2] = byte(fabric); data[k + 3] = byte(paper);
  }
  const t = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 2;
  t.needsUpdate = true;
  return t;
}

const VERT_HEAD = `
varying vec3 vObjPos;
varying vec3 vObjNormal;
`;

const FRAG_HEAD = `
uniform sampler2D detailMap;
varying vec3 vObjPos;
varying vec3 vObjNormal;
`;

// runs after <color_fragment>: diffuseColor already holds the linear vertex colour
const FRAG_COLOR = `
float detailRough;
{
  vec3 p = vObjPos;
  vec3 an = abs( vObjNormal );
  vec3 base = vColor.rgb;
  bool flatFace = an.y >= an.x && an.y >= an.z;
  vec2 q = flatFace ? p.xz : ( an.x > an.z ? p.zy : p.xy );
  float vertical = 1.0 - step( 0.5, an.y );

  // warm brown: red above green above blue, but not a saturated red
  float rg = base.r / max( base.g, 0.001 );
  float brown = step( 1.3, rg ) * step( rg, 3.7 ) * step( base.b, base.g * 0.68 );
  float wood = brown * max( step( 0.75, vObjNormal.y ), vertical * step( base.r, 0.2 ) );
  // walls and ceilings get plaster, everything else fabric / concrete
  float plaster = ( 1.0 - wood ) * max( vertical, step( vObjNormal.y, -0.5 ) );
  float soft = 1.0 - wood - plaster;

  float scale = wood * 0.5 + plaster * 1.0 + soft * 1.6;
  vec4 fine = texture2D( detailMap, q * scale ) - 0.5;
  float broad = texture2D( detailMap, q * 0.23 + vec2( 0.37, 0.61 ) ).b - 0.5;

  // wallpaper only on strongly coloured walls; pale paint and trim stay plain
  float hi = max( base.r, max( base.g, base.b ) );
  float sat = ( hi - min( base.r, min( base.g, base.b ) ) ) / max( hi, 0.001 );
  float paper = fine.a * vertical * plaster * smoothstep( 0.25, 0.75, sat );

  float shade = 1.0 + wood * fine.r * 1.1 + plaster * fine.g * 0.45 + soft * fine.b * 0.65
              + paper * 0.9 + broad * 0.28;

  // soft contact shadow where walls meet floor and ceiling
  float low = step( -0.125, p.y ), top = step( 5.875, p.y );
  float floorY = -2.75 + 2.75 * low + 3.0 * step( 2.875, p.y ) + 3.0 * top;
  float wallH = 2.5 + 0.25 * ( low - top );
  float h = p.y - floorY;
  float join = 0.38 * ( 1.0 - smoothstep( 0.0, 0.45, h ) ) + 0.26 * smoothstep( wallH - 0.45, wallH, h );
  shade *= 1.0 - vertical * join;

  diffuseColor.rgb *= shade;
  detailRough = clamp( wood * ( 0.48 - fine.r * 0.45 ) + plaster * 0.9 + soft * 0.82 + broad * 0.3, 0.3, 1.0 );
}
`;

function patch(src, chunk, add) {
  const tag = `#include <${chunk}>`;
  if (!src.includes(tag)) throw new Error('looks.js: shader chunk missing: ' + chunk);
  return src.replace(tag, tag + '\n' + add);
}

export function makeLooks(THREE) {
  const basic = new THREE.MeshLambertMaterial({ vertexColors: true });
  const detailed = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  const detailMap = { value: makeDetailTexture(THREE) };
  detailed.onBeforeCompile = shader => {
    shader.uniforms.detailMap = detailMap;
    let v = patch(shader.vertexShader, 'common', VERT_HEAD);
    v = patch(v, 'beginnormal_vertex', 'vObjNormal = objectNormal;');
    shader.vertexShader = patch(v, 'begin_vertex', 'vObjPos = position;');
    let f = patch(shader.fragmentShader, 'common', FRAG_HEAD);
    f = patch(f, 'color_fragment', FRAG_COLOR);
    shader.fragmentShader = patch(f, 'roughnessmap_fragment', 'roughnessFactor = detailRough;');
  };
  detailed.customProgramCacheKey = () => 'looks-detailed-1';
  detailed.addEventListener('dispose', () => detailMap.value.dispose());
  return { basic, detailed };
}
