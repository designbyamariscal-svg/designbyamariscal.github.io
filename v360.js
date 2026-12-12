/* Visualizador 360 (WebGL, sin librerías). Lo usan index.html y vr360.html. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  /* ---------- Visualizador 360 (WebGL, sin librerías) ---------- */
  (function viewer360() {
    const panos = window.PANORAMAS || [];
    const solo = document.body.classList.contains("vr-page");   // vr360.html: el 360 a pantalla completa
    const params = new URLSearchParams(location.search);
    const wrap = $("#viewer360");
    if (!wrap) return;
    if (!panos.length) { wrap.remove(); return; }
    const stage = $("#v360Stage"), canvas = $("#v360Canvas");
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false }) || canvas.getContext("experimental-webgl");
    if (!gl) { stage.style.background = `center/cover url(${panos[0].mini || panos[0].src})`; $("#v360Hint").remove(); return; }

    const vs = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
    const fs = `precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,tf,asp;
      void main(){vec3 d=normalize(vec3(v.x*tf*asp,v.y*tf,-1.));
      float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);
      float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);
      float lon=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.));
      gl_FragColor=texture2D(t,vec2(fract(lon/6.2831853+.5),.5-lat/3.1415927));}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(prog, n);
    const uYaw = U("yaw"), uPitch = U("pitch"), uTf = U("tf"), uAsp = U("asp");
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(([k, val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([11, 12, 11]));
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);

    let yaw = 0, pitch = -0.06, fov = 75, vYaw = 0, dirty = true, visible = false, lastUse = 0, scene = -1, loadId = 0;
    const DEG = Math.PI / 180;
    const clampP = () => { const lim = Math.PI / 2 - (fov / 2) * DEG; pitch = Math.max(-lim, Math.min(lim, pitch)); };

    function upload(img) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); }
      catch (e) {   // p. ej. abierto como archivo local: se muestra la imagen fija
        canvas.style.display = "none";
        stage.style.background = `center/cover url("${img.src}")`;
      }
      dirty = true;
    }
    function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.decoding = "async"; i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
    function show(n) {
      if (n === scene) return;
      if (!panos[n]) n = 0;
      scene = n; const pano = panos[n]; const id = ++loadId;
      $("#v360Title").textContent = pano.titulo;
      $$("#v360Scenes button").forEach((b, k) => b.classList.toggle("is-on", k === n));
      yaw = pano.yaw || 0; pitch = pano.pitch != null ? pano.pitch : -0.06; fov = 75;
      const big = maxTex >= 3840 ? pano.src : (pano.mini || pano.src);
      const first = pano.mini && pano.mini !== big ? pano.mini : big;
      loadImg(first).then((img) => { if (id !== loadId) return; upload(img); if (first !== big) return loadImg(big).then((b) => { if (id === loadId) upload(b); }); }).catch(() => {});
    }
    if (panos.length > 1) panos.forEach((pano, k) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = pano.titulo;
      b.addEventListener("click", () => show(k)); $("#v360Scenes").appendChild(b);
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(stage.clientWidth * dpr), h = Math.round(stage.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; dirty = true; }
    }
    function frame(t) {
      requestAnimationFrame(frame);
      if (!visible) return;
      if (gyro && gHead !== null) {   // modo «mover con el celular»
        const ty = gHead + gYawOff, tp = gElev + gPitchOff;
        yaw += Math.atan2(Math.sin(ty - yaw), Math.cos(ty - yaw)) * 0.3;
        pitch += (tp - pitch) * 0.3; clampP(); dirty = true;
      }
      else if (!drag && Math.abs(vYaw) > 1e-4) { yaw += vYaw; vYaw *= 0.94; dirty = true; }
      else if (!drag && t - lastUse > 3500 && !document.hidden) { yaw += 0.0007; dirty = true; }   // giro lento automático
      if (!dirty) return;
      resize(); dirty = false;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uYaw, yaw); gl.uniform1f(uPitch, pitch);
      gl.uniform1f(uTf, Math.tan((fov / 2) * DEG)); gl.uniform1f(uAsp, canvas.width / Math.max(1, canvas.height));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    const used = () => { lastUse = performance.now(); wrap.classList.add("is-used"); };

    let drag = null; const pts = new Map(); let pinch0 = 0, fov0 = 75;
    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      pts.set(e.pointerId, e);
      stage.setPointerCapture(e.pointerId);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); fov0 = fov; }
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; vYaw = 0; stage.classList.add("is-drag"); used();
    });
    stage.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, e);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (pinch0) { fov = Math.max(35, Math.min(100, fov0 * pinch0 / d)); clampP(); dirty = true; }
        return;
      }
      if (!drag || drag.id !== e.pointerId) return;
      const k = (fov * DEG) / stage.clientHeight;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (gyro) { gYawOff -= dx * k; gPitchOff += dy * k; }
      else { yaw -= dx * k; pitch += dy * k; clampP(); vYaw = -dx * k * 0.6; } drag.x = e.clientX; drag.y = e.clientY; dirty = true; used();
    });
    const end = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0; if (!pts.size) { drag = null; stage.classList.remove("is-drag"); used(); } };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => stage.addEventListener(ev, end));
    stage.addEventListener("wheel", (e) => {
      e.preventDefault();   // con el cursor sobre el 360, la rueda hace zoom en lugar de scroll
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      fov = Math.max(35, Math.min(100, fov + dy * 0.04)); clampP(); dirty = true; used();
    }, { passive: false });
    const zoom = (d) => { fov = Math.max(35, Math.min(100, fov + d)); clampP(); dirty = true; used(); };
    $("#v360ZoomIn").addEventListener("click", () => zoom(-10));
    $("#v360ZoomOut").addEventListener("click", () => zoom(10));

    function toggleFull() {
      if (document.fullscreenElement === stage) return document.exitFullscreen();
      if (stage.classList.contains("is-full")) { stage.classList.remove("is-full"); document.body.classList.remove("no-scroll"); dirty = true; return; }
      if (stage.requestFullscreen) stage.requestFullscreen().catch(() => { stage.classList.add("is-full"); document.body.classList.add("no-scroll"); });
      else { stage.classList.add("is-full"); document.body.classList.add("no-scroll"); }
      dirty = true; used();
    }
    $("#v360Full").addEventListener("click", toggleFull);

    /* Mover con el celular: usa el giroscopio (orientación del dispositivo) */
    let gyro = false, gHead = null, gElev = 0, gYawOff = 0, gPitchOff = 0, gTimer = 0;
    const gyroBtn = $("#v360Gyro");
    const canGyro = "DeviceOrientationEvent" in window && window.matchMedia("(pointer: coarse)").matches;
    if (canGyro) gyroBtn.hidden = false;
    // Dentro de un marco de otro sitio (como la vista previa en claude.ai) el navegador bloquea el sensor:
    // en ese caso el botón abre el 360 en su propia página, donde sí se puede pedir el permiso.
    const blockedFrame = (() => { if (window.top === window) return false; try { return !window.top.location.href; } catch (e) { return true; } })();
    const needsAsk = () => window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function";
    function onOrient(e) {
      if (e.alpha == null && e.beta == null) return;
      const a = (e.alpha || 0) * DEG, b = (e.beta || 0) * DEG, g = (e.gamma || 0) * DEG;
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
      // dirección hacia donde apunta la cámara trasera (este, norte, arriba)
      const fx = -ca * sg - sa * sb * cg, fy = -sa * sg + ca * sb * cg, fz = -cb * cg;
      const head = Math.atan2(fx, fy);
      gElev = Math.asin(Math.max(-1, Math.min(1, fz)));
      if (gHead === null) { gYawOff = yaw - head; gPitchOff = 0; clearTimeout(gTimer); }
      gHead = head; used();
    }
    function hint(text) {
      const h = $("#v360Hint"); if (!h) return;
      h.querySelector("span").textContent = text; wrap.classList.remove("is-used");
      clearTimeout(hint.t); hint.t = setTimeout(() => wrap.classList.add("is-used"), 2600);
    }
    function gyroOff() {
      gyro = false; gHead = null; clearTimeout(gTimer);
      window.removeEventListener("deviceorientation", onOrient);
      gyroBtn.classList.remove("is-on"); gyroBtn.setAttribute("aria-pressed", "false");
    }
    function gyroOn() {
      gyro = true; gHead = null; vYaw = 0;
      window.addEventListener("deviceorientation", onOrient);
      gyroBtn.classList.add("is-on"); gyroBtn.setAttribute("aria-pressed", "true");
      hint("Mueve tu celular para explorar");
      gTimer = setTimeout(() => { if (gHead === null) { gyroOff(); hint("Tu dispositivo no permite usar el sensor de movimiento"); } }, 2000);
    }
    function askGyro() {
      if (needsAsk()) {   // iPhone / iPad: el sistema pregunta si se permite el movimiento
        DeviceOrientationEvent.requestPermission()
          .then((s) => s === "granted" ? gyroOn() : hint("Permiso de movimiento no concedido. Actívalo en Ajustes › Safari › Movimiento y orientación"))
          .catch(() => hint("No se pudo pedir el permiso de movimiento"));
      } else gyroOn();   // Android: no hace falta pedir permiso
    }
    gyroBtn.addEventListener("click", () => {
      if (gyro) return gyroOff();
      if (blockedFrame && !solo) {
        const w = window.open(`vr360.html?n=${Math.max(0, scene)}&gyro=1`, "_blank");
        if (!w) hint("Abre el sitio en tu navegador para usar el movimiento");
        return;
      }
      askGyro();
    });
    if (solo) {
      // Página propia: arranca con el movimiento si se pidió (?gyro=1)
      const ask = $("#vrAsk");
      if (params.get("gyro") === "1" && canGyro) {
        if (needsAsk()) {
          ask.hidden = false;
          ask.addEventListener("click", () => { ask.hidden = true; askGyro(); });
        } else gyroOn();
      }
      $("#vrBack").addEventListener("click", () => {
        if (window.opener) { window.close(); setTimeout(() => { location.href = "index.html#servicios"; }, 300); }
        else location.href = "index.html#servicios";
      });
    }
    document.addEventListener("fullscreenchange", () => { dirty = true; });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && stage.classList.contains("is-full")) toggleFull(); });
    window.addEventListener("resize", () => { dirty = true; });

    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting || stage.classList.contains("is-full");
      if (visible) { if (scene < 0) show(solo ? (+params.get("n") || 0) : 0); dirty = true; }
    }, { rootMargin: "300px 0px" }).observe(stage);
    requestAnimationFrame(frame);
  })();

})();
