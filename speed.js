// The optional speed readout (Options: 'Show speed'), so real numbers can be read off a real headset.
// In VR a small panel below the view; on a phone or computer a line in the top corner. Redrawn twice a second; nothing is made per frame.
export function makeSpeed(THREE, renderer, camera) {
  const worst = new Float32Array(10); let slot = 0, last = 0, since = 0, n = 0, sum = 0, box = null, mesh = null, g = null, tex = null; // ten half seconds = the worst frame of the last five seconds
  function make() {
    box = document.createElement('div'); box.style.cssText = 'position:fixed;left:8px;top:calc(62px + env(safe-area-inset-top,0px));z-index:50;pointer-events:none;white-space:pre;font:12px/1.4 ui-monospace,Menlo,monospace;color:#eef0e4;background:rgba(16,35,29,.85);padding:6px 9px;border-radius:6px'; document.body.append(box);
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; g = c.getContext('2d'); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    mesh = new THREE.Mesh(new THREE.PlaneGeometry(.36, .09), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, depthTest: false, depthWrite: false }));
    mesh.position.set(0, -.4, -1); mesh.rotation.x = -.38; mesh.renderOrder = 30; mesh.frustumCulled = false; camera.add(mesh);
  }
  return function speed(on) { // call once a frame, after the picture is drawn
    if (!on) { if (box && !box.hidden) { box.hidden = true; mesh.visible = false; } last = 0; return; }
    if (!box) make();
    const t = performance.now(), d = last ? t - last : 0; last = t;
    if (!d || d > 1000) { since = t; n = sum = 0; worst.fill(0); box.hidden = false; return; } // just switched on, or back from a pause
    n++; sum += d; if (d > worst[slot]) worst[slot] = d;
    if (t - since < 500) return;
    let w = 0; for (let i = 0; i < 10; i++) if (worst[i] > w) w = worst[i];
    const vr = renderer.xr.isPresenting, eye = vr && renderer.xr.getCamera().cameras[0]?.viewport, info = renderer.info.render; // counts are for the picture just drawn, both eyes in VR
    const res = eye ? `${Math.round(eye.z)}×${Math.round(eye.w)} per eye` : `${renderer.domElement.width}×${renderer.domElement.height}`;
    const a = `${Math.round(1000 * n / sum)} fps   ${(sum / n).toFixed(1)} ms   worst ${w.toFixed(0)} ms`, b = `${info.calls} draws   ${Math.round(info.triangles / 1000)}k tris   ${res}`;
    box.hidden = vr; mesh.visible = vr;
    if (vr) { g.clearRect(0, 0, 512, 128); g.fillStyle = 'rgba(16,35,29,.88)'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#eef0e4'; g.font = '600 30px ui-monospace, monospace'; g.textBaseline = 'middle'; g.fillText(a, 14, 38, 484); g.fillText(b, 14, 90, 484); tex.needsUpdate = true; } else box.textContent = a + '\n' + b;
    since = t; n = sum = 0; slot = (slot + 1) % 10; worst[slot] = 0;
  };
}
