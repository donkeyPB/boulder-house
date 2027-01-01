// The night sky of 26 December 1996 just after midnight: stars, the nearly full moon where it really stood, and the foothills to the west.
export function makeSky(THREE) {
  const g = new THREE.Group(), R = 82, rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(1996);
  const at = (az, al, r = R) => { const a = az * Math.PI / 180, e = al * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, -Math.cos(a) * Math.cos(e) * r); }; // azimuth from north, clockwise
  const moon = at(141, 62).normalize();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R + 2, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { m: { value: moon } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec3 p; uniform vec3 m;
      float ridge( float a ){ return .055 + .035 * sin( a * 3.1 + 1.2 ) + .022 * sin( a * 7.3 ) + .012 * sin( a * 17. + .6 ) + .005 * sin( a * 41. ); }
      void main(){ vec3 d = normalize( p ); float h = max( d.y, 0. );
        vec3 c = mix( vec3( .075, .088, .125 ), vec3( .012, .018, .038 ), pow( h, .42 ) );
        c += vec3( .07, .045, .022 ) * exp( -h * 9. ) * ( .55 + .45 * d.x );            // town glow, strongest to the east
        float k = max( dot( d, m ), 0. ); c += vec3( .17, .2, .26 ) * ( pow( k, 900. ) * .9 + pow( k, 60. ) * .22 + pow( k, 8. ) * .08 );
        float w = atan( d.z, -d.x ), r = ridge( w ) * smoothstep( 1.5, .5, abs( w ) ); // foothills stand to the west
        c = mix( c, vec3( .016, .02, .03 ), smoothstep( r + .004, r - .002, d.y ) * step( .0001, r ) );
        float n = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); gl_FragColor = vec4( c + ( n - .5 ) / 255., 1. ); }` }));
  dome.renderOrder = -3; dome.frustumCulled = false; g.add(dome);
  const star = (n, size, op) => { const P = [], C = []; for (let i = 0; i < n; i++) { const al = Math.asin(rnd()) * 180 / Math.PI, v = at(rnd() * 360, al); if (al < 9 || v.clone().normalize().dot(moon) > .985) continue; const b = (.35 + .65 * rnd()) * Math.min(1, al / 30), t = rnd(); P.push(v.x, v.y, v.z); C.push(b * (.85 + .15 * t), b * .93, b * (1 - .18 * t)); }
    const m = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3)), new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: op, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = -2; g.add(m); };
  star(900, 1.6, .5); star(130, 2.6, .85);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 122); gr.addColorStop(0, '#fbf8ee'); gr.addColorStop(.9, '#efeade'); gr.addColorStop(1, '#d9d5cb'); x.fillStyle = gr; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill();
  x.globalCompositeOperation = 'source-atop'; for (const [a, b, r, o] of [[92, 84, 38, .3], [132, 70, 26, .26], [158, 96, 24, .24], [70, 128, 34, .26], [104, 150, 26, .18], [176, 128, 18, .16], [60, 92, 22, .2], [140, 180, 10, .1]]) { const q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(120,122,130,${o})`); q.addColorStop(.7, `rgba(120,122,130,${o * .8})`); q.addColorStop(1, 'rgba(120,122,130,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 256); }
  const q = x.createLinearGradient(6, 0, 20, 0); q.addColorStop(0, 'rgba(10,14,24,.75)'); q.addColorStop(1, 'rgba(10,14,24,0)'); x.fillStyle = q; x.fillRect(0, 0, 22, 256); // two per cent still in shadow
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.position.copy(moon).multiplyScalar(R - 2); s.lookAt(0, 0, 0); s.renderOrder = -1; g.add(s);
  return g;
}
