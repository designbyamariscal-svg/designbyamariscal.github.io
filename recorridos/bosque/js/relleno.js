/* Relleno generado por código: se usa solo cuando falta un archivo real.
   No hace falta editar este archivo. */
window.RELLENO = (() => {
  const hue = () => 32; // tono cálido neutro, igual para todos los espacios

  // Panorama equirectangular 2:1 de ejemplo
  function pano(s, noche) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
    const g = c.getContext('2d'), H = hue(s), W = 2048, n = noche;
    g.scale(2, 2);
    g.fillStyle = n ? `hsl(${H},10%,9%)` : `hsl(${H},8%,93%)`; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = n ? `hsl(${H},16%,17%)` : `hsl(${H},20%,78%)`; g.fillRect(0, 100, 1024, 290);
    g.fillStyle = n ? 'hsl(28,22%,11%)' : 'hsl(28,28%,50%)'; g.fillRect(0, 390, 1024, 122);
    g.strokeStyle = n ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.08)'; g.lineWidth = 2;
    for (let x = 0; x < 1024; x += 128) { g.beginPath(); g.moveTo(x, 100); g.lineTo(x, 390); g.stroke() }
    const seed = H / 360, win = [(seed * .7 + .05) % 1, (seed * .7 + .45) % 1];
    win.forEach(f => {
      const x = f * 900, y = 150, w = 120, h = 190, gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, n ? '#06101c' : '#a9d8f0'); gr.addColorStop(1, n ? '#1b2c48' : '#eaf7fc');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      if (n) { g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) g.fillRect(x + (i * 37 % w), y + (i * 53 % 90), 2, 2) }
      g.strokeStyle = n ? '#0a0f14' : '#f4f1ea'; g.lineWidth = 6; g.strokeRect(x, y, w, h);
      g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
    });
    [.2, .7].forEach(f => {
      const x = f * 1024;
      if (n) { const r = g.createRadialGradient(x, 150, 4, x, 150, 170); r.addColorStop(0, 'rgba(255,200,120,.95)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(x - 170, 0, 340, 330) }
      else { g.fillStyle = '#fff'; g.fillRect(x - 14, 138, 28, 8) }
    });
    [.04, .3, .52, .76, .9].forEach((f, i) => { g.fillStyle = n ? 'hsl(220,14%,6%)' : `hsl(${H + 20},12%,${28 + i * 5}%)`; g.fillRect(f * 1024, 330 - i % 2 * 20, 90 + i % 3 * 30, 70 + i % 2 * 20) });
    // marcas de orientación para ubicar hotspots con ?editor
    g.fillStyle = n ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)'; g.font = '13px sans-serif'; g.textAlign = 'center';
    for (let d = 0; d < 360; d += 45) g.fillText(d + '°', ((d + 180) % 360) / 360 * 1024, 94);
    g.fillStyle = n ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.5)'; g.font = '26px sans-serif';
    g.fillText('Relleno: ' + s.nombre + (n ? ' · noche' : ' · día'), 512, 452);
    return c;
  }

  // Isometría de ejemplo para una planta, con un volumen por espacio
  function planta(p, espacios, oscuro) {
    const W = 1200, Hh = 760, c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const g = c.getContext('2d'), K = 46, ox = W / 2, oy = 150;
    const iso = (x, y, z = 0) => [ox + (x - y) * .866 * K, oy + (x + y) * .5 * K - z * K];
    const inv = (px, py) => { const a = (px - ox) / (.866 * K), b = (py - oy) / (.5 * K); return [(a + b) / 2, (b - a) / 2] };
    const poly = (pts, fill, stroke) => { g.beginPath(); pts.forEach((p, i) => { const q = iso(...p); i ? g.lineTo(...q) : g.moveTo(...q) }); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = 2; g.stroke() };
    const ink = oscuro ? '#cfd6d9' : '#2a333b', slab = oscuro ? '#22313b' : '#f4f1ea', wall = oscuro ? '#3a4b56' : '#d9d3c7', top = oscuro ? '#56707e' : '#ffffff';
    // losa
    poly([[0, 0, 0], [12, 0, 0], [12, 10, 0], [0, 10, 0]], slab, ink);
    poly([[0, 10, 0], [12, 10, 0], [12, 10, -.4], [0, 10, -.4]], wall, ink);
    poly([[12, 0, 0], [12, 10, 0], [12, 10, -.4], [12, 0, -.4]], wall, ink);
    // volúmenes por espacio, centrados en su posición del plano
    espacios.forEach(s => {
      const [cx, cy] = inv(s.plano.x / 100 * W, s.plano.y / 100 * Hh), w = 4.2, d = 3.6;
      const x = Math.max(0, Math.min(12 - w, cx - w / 2)), y = Math.max(0, Math.min(10 - d, cy - d / 2)), h = 1.1;
      poly([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]], oscuro ? '#2b3c47' : '#ebe5d9', ink);
      poly([[x, y, 0], [x + w, y, 0], [x + w, y, h], [x, y, h]], wall, ink);
      poly([[x, y, 0], [x, y + d, 0], [x, y + d, h], [x, y, h]], wall, ink);
      poly([[x, y, h], [x + w, y, h], [x + w, y, h + .12], [x, y, h + .12]], top, ink);
      poly([[x, y, h], [x, y + d, h], [x, y + d, h + .12], [x, y, h + .12]], top, ink);
    });
    g.fillStyle = ink; g.globalAlpha = .55; g.font = '22px sans-serif'; g.textAlign = 'center';
    g.fillText('Relleno: isometría de ' + p.nombre.toLowerCase(), W / 2, Hh - 30);
    return c.toDataURL('image/png');
  }

  /* 360° provisional a partir de un render plano: el render nítido ocupa ~120° al centro
     (lon 0) y el resto de la esfera se rellena con una versión muy difuminada del mismo render. */
  function desdeRender(img, oscurecer) {
    const W = 4096, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    // fondo: el render reducido a pocos píxeles y ampliado = desenfoque que funciona en todos los navegadores
    const t = document.createElement('canvas'); t.width = 48; t.height = 20;
    const tg = t.getContext('2d'); tg.drawImage(img, 0, 0, 48, 20);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(t, 0, 0, W, H);
    g.save(); g.translate(W, 0); g.scale(-1, 1); g.globalAlpha = .5; g.drawImage(t, 0, 0, W, H); g.restore();
    // render nítido al centro, con bordes desvanecidos
    const w = Math.round(W / 3), h = Math.round(w / (img.width / img.height) * 1.08), x = (W - w) / 2, y = (H - h) / 2;
    const s = document.createElement('canvas'); s.width = w; s.height = h; const sg = s.getContext('2d');
    sg.drawImage(img, 0, 0, w, h);
    sg.globalCompositeOperation = 'destination-in';
    const f = .1, gx = sg.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(f, '#000'); gx.addColorStop(1 - f, '#000'); gx.addColorStop(1, 'rgba(0,0,0,0)');
    sg.fillStyle = gx; sg.fillRect(0, 0, w, h);
    const gy = sg.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(f * 1.4, '#000'); gy.addColorStop(1 - f * 1.4, '#000'); gy.addColorStop(1, 'rgba(0,0,0,0)');
    sg.fillStyle = gy; sg.fillRect(0, 0, w, h);
    g.drawImage(s, x, y);
    if (oscurecer) { // noche simulada cuando no hay render de noche
      g.globalCompositeOperation = 'multiply'; g.fillStyle = '#39405a'; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = '#ffb469'; g.globalAlpha = .35; g.fillRect(0, 0, W, H);
    }
    return c;
  }

  return { pano, planta, desdeRender };
})();
