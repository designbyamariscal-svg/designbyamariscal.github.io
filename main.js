(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const items = window.PROYECTOS || [];
  const name = (p) => p.proyecto || p.titulo || "";
  const setCaption = (p) => {
    projectEl.textContent = name(p);
    collab.textContent = "";
    if (p.colaboracion) {
      const b = document.createElement("b");
      b.textContent = p.colaboracion;
      collab.append("en colaboración con ", b);
    }
  };
  const projectCount = new Set(items.map(name).filter(Boolean)).size || items.length;

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Contador del perfil ---------- */
  const countUp = (el, to) => {
    const t0 = performance.now(), d = 1400;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / d);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ---------- Galería ---------- */
  const grid = $("#grid");
  items.forEach((p, i) => {
    const tile = document.createElement("button");
    tile.className = "tile";
    tile.type = "button";
    tile.dataset.index = i;
    tile.dataset.title = name(p);
    tile.setAttribute("aria-label", "Ver " + (name(p) || "imagen"));
    const im = document.createElement("img");
    im.src = p.src; im.alt = name(p); im.loading = "lazy"; im.decoding = "async";
    tile.appendChild(im);
    if (p.colaboracion) {
      const tag = document.createElement("span");
      tag.className = "tile__collab";
      tag.textContent = "Colab";
      tile.appendChild(tag);
      tile.dataset.title = name(p) + " · " + p.colaboracion;
    }
    tile.style.transitionDelay = (i % 3) * 90 + "ms";
    grid.appendChild(tile);
  });

  /* ---------- Reveal al hacer scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      if (e.target.classList.contains("profile")) {
        countUp($("#statProjects"), projectCount);
        countUp($("#statImages"), items.length);
      }
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  $$(".reveal, .tile").forEach((el) => io.observe(el));

  /* ---------- Scroll: nav, blur del fondo, firma ---------- */
  const nav = $(".nav");
  const gallery = $("#galeria");
  const contact = $("#contacto");
  const video = $("#firmaVideo");
  video.load();
  const heroVideo = $("#heroVideo");
  // iOS solo carga el video de la firma tras un gesto: lo "desbloqueamos" al primer toque
  const unlock = () => {
    const pr = video.play(); if (pr) pr.then(() => video.pause()).catch(() => {});
    window.removeEventListener("touchstart", unlock);
  };
  window.addEventListener("touchstart", unlock, { passive: true });

  /* Video del inicio: se reproduce en bucle desde que carga la página;
     se pausa al bajar (para ahorrar recursos) y se reanuda al volver arriba */
  const atTop = () => window.scrollY < window.innerHeight * 1.2;
  const playHero = () => { const pr = heroVideo.play(); if (pr) pr.catch(() => {}); };
  // El título [DESIGNBYAMARISCAL] entra en cuanto aparece el video (o a los 1.8 s si el video no puede arrancar)
  const heroGo = () => {   // si la página está oculta (pestaña en segundo plano), espera a que se vea
    if (document.hidden) return document.addEventListener("visibilitychange", heroGo, { once: true });
    document.body.classList.add("hero-go");
  };
  heroVideo.addEventListener("playing", () => { heroVideo.classList.add("is-on"); heroGo(); }, { once: true });
  if (!heroVideo.paused && heroVideo.currentTime > 0) { heroVideo.classList.add("is-on"); heroGo(); }
  setTimeout(heroGo, 1800);
  playHero();
  window.addEventListener("scroll", () => {
    if (atTop()) { if (heroVideo.paused) playHero(); }
    else if (!heroVideo.paused) heroVideo.pause();
  }, { passive: true });
  // Si el navegador bloquea el autoplay (modo ahorro de batería), arranca al primer toque
  window.addEventListener("touchstart", playHero, { passive: true, once: true });

  /* Cortos: reproducir con sonido y controles al hacer clic */
  $$(".film").forEach((f) => {
    const v = $("video", f);
    $(".film__play", f).addEventListener("click", () => {
      f.classList.add("is-playing");
      v.controls = true;
      v.play().catch(() => {});
    });
    v.addEventListener("ended", () => { f.classList.toggle("is-playing", false); v.controls = false; v.load(); });
  });

  video.addEventListener("loadedmetadata", () => onScroll());

  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY, vh = window.innerHeight;
    nav.classList.toggle("is-scrolled", y > 40);

    // El fondo se vuelve blur conforme llegas a la galería
    root.style.setProperty("--heroFade", Math.max(0, 1 - y / (vh * 0.6)).toFixed(3));
    const g = Math.min(1, Math.max(0, y / (gallery.offsetTop - vh * 0.2)));
    const rc = contact.getBoundingClientRect();
    const cp = -rc.top / (rc.height - vh); // progreso de contacto (puede ser negativo antes de llegar)
    const e = Math.min(1, Math.max(0, 1 - rc.top / vh)); // entrada a contacto: el fondo se vuelve nítido
    root.style.setProperty("--blur", (g * 22 * (1 - e * 0.85)).toFixed(1) + "px");
    root.style.setProperty("--shade", Math.min(0.97, 0.22 + g * 0.43 + Math.max(0, cp) * 0.7).toFixed(2));

    // Progreso de la sección de contacto (0 → 1)
    const r = contact.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / (r.height - vh)));
    contact.style.setProperty("--p", p.toFixed(3));

    // El video de la firma avanza con el scroll
    if (video.readyState >= 1 && video.duration) {
      const t = Math.min(1, Math.max(0, (p - 0.08) * 1.9)) * (video.duration - 0.05);
      if (Math.abs(video.currentTime - t) > 0.03) video.currentTime = t;
    }
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- Lightbox: apertura estilo app de macOS ---------- */
  const lb = $("#lightbox"), frame = $("#lbFrame"), img = $("#lbImg"), collab = $("#lbCollab"), projectEl = $("#lbProject");
  let current = -1, sourceTile = null, anim = null;
  const EASE_OPEN = "cubic-bezier(.16,1,.3,1)";
  const EASE_CLOSE = "cubic-bezier(.4,0,.2,1)";

  const targetRect = (w, h) => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const m = vw < 720 ? 18 : Math.max(56, vw * 0.07);   // margen para ver el blur
    const maxW = vw - m * 2, maxH = vh - m * 2 - 30;       // 30px para el pie
    const s = Math.min(maxW / w, maxH / h);
    const W = w * s, H = h * s;
    return { left: (vw - W) / 2, top: (vh - H - 30) / 2, width: W, height: H };
  };
  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  };
  const css = (r) => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  const ready = (src) => new Promise((res) => {
    const im = new Image();
    im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
    im.onerror = () => res({ w: 4, h: 5 });
    im.src = src;
  });

  const open = async (i) => {
    const p = items[i];
    sourceTile = grid.children[i];
    current = i;
    const { w, h } = await ready(p.src);
    img.src = p.src;
    img.alt = name(p);
    setCaption(p);

    const from = rectOf(sourceTile), to = targetRect(w, h);
    Object.assign(frame.style, css(to));
    sourceTile.classList.add("is-hidden");
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");

    anim?.cancel();
    anim = frame.animate(
      [
        { ...css(from), opacity: 0.6, filter: "brightness(1.15)" },
        { ...css(to), opacity: 1, filter: "brightness(1)" }
      ],
      { duration: 620, easing: EASE_OPEN }
    );
    anim.onfinish = () => lb.classList.add("is-settled");
  };

  const close = () => {
    if (current < 0) return;
    lb.classList.remove("is-settled");
    const from = rectOf(frame), to = rectOf(sourceTile);
    anim?.cancel();
    anim = frame.animate(
      [{ ...css(from), opacity: 1 }, { ...css(to), opacity: 0.9 }],
      { duration: 420, easing: EASE_CLOSE, fill: "forwards" }
    );
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    const tile = sourceTile;
    anim.onfinish = () => {
      tile.classList.remove("is-hidden");
      frame.style.width = "0px";
      anim.cancel();
    };
    document.body.classList.remove("no-scroll");
    current = -1;
  };

  const go = async (dir) => {
    if (current < 0) return;
    const n = (current + dir + items.length) % items.length;
    sourceTile.classList.remove("is-hidden");
    sourceTile = grid.children[n];
    sourceTile.classList.add("is-hidden");
    current = n;
    const p = items[n];
    const { w, h } = await ready(p.src);
    const to = targetRect(w, h);
    lb.classList.remove("is-settled");
    frame.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.97)" }], { duration: 180, fill: "forwards" }).onfinish = (e) => {
      img.src = p.src;
      setCaption(p);
      Object.assign(frame.style, css(to));
      e.target.cancel();
      frame.animate([{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "scale(1)" }], { duration: 320, easing: EASE_OPEN })
        .onfinish = () => lb.classList.add("is-settled");
    };
  };

  grid.addEventListener("click", (e) => {
    const t = e.target.closest(".tile");
    if (t) open(+t.dataset.index);
  });
  $$("[data-close]", lb).forEach((b) => b.addEventListener("click", close));
  $("[data-prev]", lb).addEventListener("click", () => go(-1));
  $("[data-next]", lb).addEventListener("click", () => go(1));

  /* ---------- Panel de contacto ---------- */
  const sheet = $("#contactSheet");
  const openSheet = () => { sheet.classList.add("is-open"); sheet.setAttribute("aria-hidden", "false"); };
  const closeSheet = () => { sheet.classList.remove("is-open"); sheet.setAttribute("aria-hidden", "true"); };
  $$("[data-open-contact]").forEach((b) => b.addEventListener("click", openSheet));
  $$("[data-close-contact]").forEach((b) => b.addEventListener("click", closeSheet));

  /* ---------- Navegación con desplazamiento animado ---------- */
  // "Contacto" baja hasta el final de la página para que se vea la firma completa
  let scrollAnim = null;
  const cancelScroll = () => { if (scrollAnim) { cancelAnimationFrame(scrollAnim); scrollAnim = null; } };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const animateTo = (target) => {
    cancelScroll();
    const start = window.scrollY, dist = target - start;
    if (Math.abs(dist) < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dur = reduce ? 0 : Math.min(3200, Math.max(900, Math.abs(dist) * 0.35));
    const t0 = performance.now();
    const step = (now) => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      window.scrollTo({ top: start + dist * ease(k), behavior: "instant" });
      scrollAnim = k < 1 ? requestAnimationFrame(step) : null;
    };
    scrollAnim = requestAnimationFrame(step);
  };
  ["wheel", "touchstart", "keydown"].forEach((ev) => window.addEventListener(ev, cancelScroll, { passive: true }));
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const el = id.length > 1 && document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    const target = id === "#contacto"
      ? document.documentElement.scrollHeight - window.innerHeight   // hasta el final
      : el.getBoundingClientRect().top + window.scrollY;
    animateTo(target);
  }));

  /* ---------- Correo: elegir Gmail, Outlook o la app del dispositivo ---------- */
  (function mailPicker() {
    const pick = $("#mailPick");
    if (!pick) return;
    const subject = "Cotización de proyecto";
    let email = "", openTimer = 0;
    const urls = (to) => ({
      gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}`,
      outlook: `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(to)}&subject=${encodeURIComponent(subject)}`,
      app: `mailto:${to}?subject=${encodeURIComponent(subject)}`
    });
    function close() {
      if (pick.hidden) return;
      pick.classList.remove("is-open");
      clearTimeout(openTimer); openTimer = setTimeout(() => { pick.hidden = true; }, 250);
    }
    function open(link) {
      email = link.getAttribute("href").replace(/^mailto:/, "").split("?")[0];
      const u = urls(email);
      $$("[data-mail]", pick).forEach((a) => { if (u[a.dataset.mail]) a.href = u[a.dataset.mail]; });
      pick.querySelector('[data-mail="copy"]').textContent = "Copiar correo";
      clearTimeout(openTimer); pick.hidden = false;
      const r = link.getBoundingClientRect(), w = pick.offsetWidth, hgt = pick.offsetHeight;
      const left = Math.max(12, Math.min(r.left, innerWidth - w - 12));
      const top = r.bottom + 10 + hgt < innerHeight ? r.bottom + 10 : Math.max(12, r.top - hgt - 10);
      Object.assign(pick.style, { left: left + "px", top: top + "px" });
      requestAnimationFrame(() => pick.classList.add("is-open"));
    }
    document.addEventListener("click", (e) => {
      const link = e.target.closest("a[data-email]");
      if (link) { e.preventDefault(); e.stopPropagation(); return pick.hidden ? open(link) : close(); }
      const item = e.target.closest("[data-mail]");
      if (item && pick.contains(item)) {
        if (item.dataset.mail === "copy") {
          const done = () => { item.textContent = "¡Copiado!"; setTimeout(close, 900); };
          if (navigator.clipboard) navigator.clipboard.writeText(email).then(done, () => { prompt("Copia el correo:", email); close(); });
          else { prompt("Copia el correo:", email); close(); }
          return;
        }
        if (item.dataset.mail === "app") {   // algunos navegadores bloquean mailto dentro de marcos: abrir en la ventana principal
          e.preventDefault();
          try { (window.top || window).location.href = item.href; } catch (err) { window.location.href = item.href; }
        }
        setTimeout(close, 150);
        return;
      }
      if (!pick.contains(e.target)) close();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    window.addEventListener("scroll", close, { passive: true });
  })();

  /* ---------- Recorridos virtuales ---------- */
  const tours = window.RECORRIDOS || [];
  const toursEl = $("#tours");
  const tourView = $("#tourView");
  const tourStage = $("#tourStage");
  if (!tours.length && toursEl) toursEl.remove();
  tours.forEach((t) => {
    const fig = document.createElement("figure");
    fig.className = "tour";
    fig.innerHTML = `<button class="tour__screen" type="button" aria-label="Ver recorrido ${t.titulo}">
        <img src="${t.portada}" alt="${t.titulo}" loading="lazy"><span class="tour__shade"></span>
        <span class="tour__go"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 11l9-7 9 7M5 9.5V20h14V9.5"/></svg>Ver recorrido</span>
      </button>
      <figcaption class="tour__cap"><span class="tour__title">${t.titulo}</span><span class="tour__meta">${t.tipo || "Recorrido virtual"}</span></figcaption>`;
    fig.querySelector("button").addEventListener("click", () => openTour(t));
    toursEl.appendChild(fig);
  });
  let tourOpen = false;
  function openTour(t) {
    tourOpen = true;
    $("#tourTitle").textContent = t.titulo;
    const f = document.createElement("iframe");
    f.src = t.src + (t.src.includes("?") ? "&" : "?") + "embed=1";   // el recorrido muestra su propio botón de cerrar
    f.title = "Recorrido virtual " + t.titulo;
    f.allow = "autoplay; fullscreen";
    f.allowFullscreen = true;
    f.addEventListener("load", () => {   // Esc también funciona con el foco dentro del recorrido
      try { f.contentWindow.addEventListener("keydown", (e) => { if (e.key === "Escape") closeTour(); }); } catch (e) {}
    });
    tourStage.replaceChildren(f);
    if (!heroVideo.paused) heroVideo.pause();
    document.body.classList.add("no-scroll");
    tourView.classList.add("is-open");
    tourView.setAttribute("aria-hidden", "false");
    setTimeout(() => { try { f.focus(); } catch (e) {} }, 400);
  }
  function closeTour() {
    if (!tourOpen) return;
    tourOpen = false;
    tourView.classList.remove("is-open");
    tourView.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    setTimeout(() => { if (!tourOpen) tourStage.replaceChildren(); }, 500);   // detiene videos del recorrido
  }
  $$("[data-close-tour]").forEach((b) => b.addEventListener("click", closeTour));
  window.addEventListener("message", (e) => { if (e.data && e.data.type === "recorrido:cerrar") closeTour(); });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { close(); closeSheet(); closeTour(); }
    if (current >= 0 && e.key === "ArrowRight") go(1);
    if (current >= 0 && e.key === "ArrowLeft") go(-1);
  });
  window.addEventListener("resize", () => {
    if (current >= 0) ready(items[current].src).then(({ w, h }) => Object.assign(frame.style, css(targetRect(w, h))));
  });
})();
