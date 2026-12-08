// Sitio público: menú, carrusel, página de cada salón, búsqueda y videos guardados.
(function () {
  "use strict";

  const datos = Almacen.cargar();
  const sitio = datos.sitio;
  const grupos = [...datos.grupos].sort((a, b) => a.id - b.id);
  const esc = Almacen.escapar;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  // Todos los equipos en una lista, cada uno con su salón y su número de equipo
  const equipos = grupos.flatMap((g) => g.equipos.map((e, i) => ({ ...e, grupo: g, numero: i + 1 })));
  const carreras = [...new Set(grupos.map((g) => g.especialidad))];

  const contarAlumnos = (lista) => lista.reduce((suma, e) => suma + e.integrantes.length, 0);
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  // Quien desactivó las animaciones en su sistema no ve movimientos
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Texto blanco u oscuro encima del color de un salón, el que se lea mejor
  function colorTexto(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return "#fff";
    const n = parseInt(m[1], 16);
    const canal = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const luz = 0.2126 * canal(n >> 16) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
    return 1.05 / (luz + 0.05) >= (luz + 0.05) / 0.0622 ? "#fff" : "#1d1d1f";
  }

  // Salones ordenados por especialidad y luego por grado (1°, 2°, 3°)
  const ordenarSalones = () =>
    [...grupos].sort((a, b) => carreras.indexOf(a.especialidad) - carreras.indexOf(b.especialidad) || a.grado - b.grado);

  // Enlace a la página con todos los cortometrajes de una especialidad
  const urlEspecialidad = (esp) => "especialidad.html?e=" + encodeURIComponent(esp);

  const textoCortos = (n) => (n === 0 ? "Sin cortos" : plural(n, "corto", "cortos"));

  // Un panel por especialidad con una tarjeta por grado (1°, 2°, 3°...)
  function panelesEspecialidad({ actual = null, especialidad = null } = {}) {
    return carreras
      .map((esp) => {
        const salones = ordenarSalones().filter((g) => g.especialidad === esp);
        const color = salones[0] ? salones[0].color : "#6e6e73";
        const sobre = colorTexto(color);
        const clases = `panel-esp${esp === especialidad ? " actual" : ""}${sobre === "#fff" ? "" : " panel-claro"}`;
        return `
        <section class="${clases}" style="--color:${esc(color)};--sobre:${sobre}">
          <header class="panel-esp-cabeza">
            <h3>${esc(esp)}</h3>
            <a href="${urlEspecialidad(esp)}">Ver todos</a>
          </header>
          <div class="panel-esp-grados">
            ${salones.map((g) => tarjetaGrado(g, g === actual)).join("")}
          </div>
        </section>`;
      })
      .join("");
  }

  function tarjetaGrado(g, esActual) {
    return `
      <a class="grado" href="grupo${g.id}.html" title="${esc(Almacen.nombreLargo(g))}"${esActual ? ' aria-current="page"' : ""}>
        <strong>${g.grado}°</strong>
        <span>${textoCortos(g.equipos.length)}</span>
      </a>`;
  }

  function mezclar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  function leer(clave, valorInicial) {
    try {
      const v = localStorage.getItem(clave);
      return v ? JSON.parse(v) : valorInicial;
    } catch (e) {
      return valorInicial;
    }
  }

  function escribir(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {}
  }


  /* ---------- Menú ---------- */
  const ICONO_LUNA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 14.6A8.4 8.4 0 0 1 9.4 3.6a8.4 8.4 0 1 0 11 11Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  const ICONO_SOL = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.6v2.2M12 19.2v2.2M21.4 12h-2.2M4.8 12H2.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9 5.3 5.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;

  function pintarMenu() {
    const pagina = document.body.dataset.pagina;
    const barra = $("#navbar");

    barra.innerHTML = `
      <nav class="barra contenedor" aria-label="Principal">
        <a class="marca" href="index.html">
          <span class="marca-logo" aria-hidden="true"></span>
          <span><strong>${esc(sitio.nombre)}</strong><small>${esc(sitio.escuela)}</small></span>
        </a>
        <button class="boton-menu" type="button" aria-expanded="false" aria-controls="enlaces" aria-label="Abrir menú"><span></span><span></span></button>
        <ul class="enlaces" id="enlaces">
          <li><a href="index.html"${pagina === "inicio" ? ' aria-current="page"' : ""}>Inicio</a></li>
          <li><a href="index.html#salones"${pagina === "grupo" || pagina === "especialidad" ? ' aria-current="page"' : ""}>Salones</a></li>
          <li><a class="enlace-admin" href="admin.html">Administrador</a></li>
          <li><a class="enlace-subir" href="admin.html?subir">Subir corto</a></li>
          <li><button class="boton-tema" type="button"></button></li>
        </ul>
      </nav>`;

    // Botón de menú en celulares: abre una hoja con los enlaces
    const botonMenu = $(".boton-menu");
    const menu = $("#enlaces");
    const abrirMenu = (abierto) => {
      menu.classList.toggle("abierto", abierto);
      botonMenu.setAttribute("aria-expanded", String(abierto));
      botonMenu.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
      document.documentElement.classList.toggle("menu-abierto", abierto);
    };
    botonMenu.addEventListener("click", () => abrirMenu(!menu.classList.contains("abierto")));

    // Al tocar un enlace o presionar Esc se cierra el menú del celular
    menu.addEventListener("click", (ev) => { if (ev.target.closest("a")) abrirMenu(false); });
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape" || !menu.classList.contains("abierto")) return;
      abrirMenu(false);
      botonMenu.focus();
    });

    // Modo claro / oscuro (ícono de luna o sol)
    const botonTema = $(".boton-tema");
    const textoTema = () => {
      const oscuro = document.documentElement.dataset.theme === "dark";
      botonTema.innerHTML = `${oscuro ? ICONO_SOL : ICONO_LUNA}<span>${oscuro ? "Modo claro" : "Modo oscuro"}</span>`;
      botonTema.title = oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
    };
    botonTema.addEventListener("click", () => {
      const tema = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = tema;
      try { localStorage.setItem("tema", tema); } catch (e) {}
      textoTema();
    });
    textoTema();

    // Línea fina debajo de la barra cuando ya se bajó un poco
    const marcar = () => barra.classList.toggle("desplazado", window.scrollY > 4);
    window.addEventListener("scroll", marcar, { passive: true });
    marcar();
  }

  /* ---------- Pie de página con créditos ---------- */
  function pintarPie() {
    const listaSalones = grupos.map((g) => `<li><a href="grupo${g.id}.html">${esc(Almacen.nombreLargo(g))}</a></li>`).join("");
    const autores = sitio.autores.length ? sitio.autores.map(esc).join(", ") : "—";

    $("#footer").innerHTML = `
      <div class="pie">
        <div class="contenedor pie-columnas">
          <div>
            <a class="marca" href="index.html">
              <span class="marca-logo" aria-hidden="true"></span>
              <span><strong>${esc(sitio.nombre)}</strong><small>${esc(sitio.escuela)}</small></span>
            </a>
            <p>${plural(equipos.length, "cortometraje", "cortometrajes")} de ${plural(grupos.length, "salón", "salones")}.</p>
          </div>
          <div>
            <h3>Salones</h3>
            <ul>${listaSalones}</ul>
          </div>
          <div>
            <h3>Créditos</h3>
            <dl>
              <dt>Página hecha por</dt><dd>${autores}</dd>
              <dt>Materia</dt><dd>${esc(sitio.materia)}</dd>
              <dt>Profesor(a)</dt><dd>${esc(sitio.profesor)}</dd>
              <dt>Escuela</dt><dd>${esc(sitio.escuela)}</dd>
              <dt>Videos</dt><dd>Hechos por cada equipo</dd>
            </dl>
          </div>
        </div>
        <div class="contenedor pie-final">
          <span>© ${new Date().getFullYear()} ${esc(sitio.nombre)} · Créditos a <a class="credito" href="https://synkora.com.mx" target="_blank" rel="noopener">Synkora.com.mx</a></span>
          <a href="admin.html">Panel de administración</a>
        </div>
      </div>`;
  }


  /* ---------- Videos guardados ---------- */
  const guardados = new Set(leer("guardados", []));

  const botonGuardar = (id) => {
    const activo = guardados.has(id);
    return `<button class="boton boton-chico boton-guardar" type="button" data-id="${esc(id)}" aria-pressed="${activo}">${activo ? "Guardado" : "Guardar"}</button>`;
  };

  document.addEventListener("click", (ev) => {
    const boton = ev.target.closest(".boton-guardar");
    if (!boton) return;
    const id = boton.dataset.id;
    guardados.has(id) ? guardados.delete(id) : guardados.add(id);
    escribir("guardados", [...guardados]);
    $$(".boton-guardar").filter((b) => b.dataset.id === id).forEach((b) => {
      b.setAttribute("aria-pressed", guardados.has(id));
      b.textContent = guardados.has(id) ? "Guardado" : "Guardar";
    });
    document.dispatchEvent(new Event("guardados"));
  });

  // Solo un video suena a la vez (la vista previa de la portada no tiene sonido y no cuenta)
  const esVistaPrevia = (v) => Boolean(v.closest(".portada-pantalla"));
  document.addEventListener("play", (ev) => {
    if (esVistaPrevia(ev.target)) return;
    $$("video").forEach((v) => { if (v !== ev.target && !esVistaPrevia(v)) v.pause(); });
  }, true);


  /* ---------- Tarjeta de cada equipo ---------- */
  function resaltar(texto, busqueda) {
    if (!busqueda) return esc(texto);
    const i = Almacen.sinAcentos(texto).indexOf(Almacen.sinAcentos(busqueda));
    if (i < 0) return esc(texto);
    const fin = i + busqueda.length;
    return esc(texto.slice(0, i)) + "<mark>" + esc(texto.slice(i, fin)) + "</mark>" + esc(texto.slice(fin));
  }

  function coincide(e, busqueda) {
    if (!busqueda) return true;
    const texto = [e.titulo, e.descripcion, Almacen.nombreLargo(e.grupo), ...e.integrantes].join(" ");
    return Almacen.sinAcentos(texto).includes(Almacen.sinAcentos(busqueda));
  }

  /* ---------- Enlaces, miniaturas y contadores de cada corto ---------- */
  const urlVideo = (e) => "video.html?v=" + encodeURIComponent(e.id);
  const textoVistas = (id) => { const n = Social.vistas(id); return `${Social.compacto(n)} ${n === 1 ? "vista" : "vistas"}`; };
  const textoComentarios = (id) => plural(Social.totalComentarios(id), "comentario", "comentarios");
  const textoStats = (id) => `${textoVistas(id)} · ${textoComentarios(id)}`;

  // Los contadores de las tarjetas se actualizan solos cuando llegan datos nuevos
  document.addEventListener("social", () => {
    $$("[data-stats]").forEach((el) => (el.textContent = textoStats(el.dataset.stats)));
  });

  const miniatura = (e) => Almacen.htmlMiniatura(e.video);

  // Tarjeta chica: miniatura + título (para "Siguientes" e historial)
  function miniTarjeta(e, { fila = false } = {}) {
    return `
      <a class="mini${fila ? " mini-fila" : ""}" href="${urlVideo(e)}" style="--color:${esc(e.grupo.color)}">
        <span class="mini-imagen">${miniatura(e)}<span class="mini-play" aria-hidden="true">▶</span></span>
        <span class="mini-texto">
          <strong>${esc(e.titulo)}</strong>
          <small>${esc(Almacen.nombreCorto(e.grupo))} · Equipo ${e.numero}</small>
          <small data-stats="${esc(e.id)}">${textoStats(e.id)}</small>
        </span>
      </a>`;
  }

  function tarjeta(e, { conSalon = false, busqueda = "" } = {}) {
    const etiqueta = conSalon
      ? `<a class="equipo-etiqueta texto-color" href="grupo${e.grupo.id}.html">${esc(Almacen.nombreLargo(e.grupo))} · Equipo ${e.numero}</a>`
      : `<p class="equipo-etiqueta texto-color">Equipo ${e.numero}</p>`;

    const autores = e.integrantes.length
      ? `<ul class="integrantes">${e.integrantes.map((n) => `<li>${resaltar(n, busqueda)}</li>`).join("")}</ul>`
      : `<p class="sin-dato">Sin autores registrados.</p>`;

    return `
      <article class="equipo" style="--color:${esc(e.grupo.color)}">
        <div class="equipo-video">${Almacen.htmlVideo(e.video, e.titulo)}</div>
        <div class="equipo-info">
          ${etiqueta}
          <h3><a href="${urlVideo(e)}">${resaltar(e.titulo, busqueda)}</a></h3>
          <p class="equipo-stats"><span data-stats="${esc(e.id)}">${textoStats(e.id)}</span>${Social.reaccion(e.id) === 1 ? " · Te gusta" : ""}</p>
          ${e.descripcion ? `<p class="equipo-descripcion">${resaltar(e.descripcion, busqueda)}</p>` : ""}
          <h4>Autores</h4>
          ${autores}
          <div class="equipo-pie">
            <a class="boton boton-primario boton-chico" href="${urlVideo(e)}">Ver y comentar</a>
            ${botonGuardar(e.id)}
          </div>
        </div>
      </article>`;
  }


  /* ---------- Inicio: carrusel con videos al azar ---------- */
  function iniciarCarrusel() {
    const seccion = $("#destacados");
    const carrusel = $("#carrusel");
    const pista = $("#carrusel-pista");
    const numeros = $("#carrusel-numeros");
    const barra = $("#carrusel-progreso");
    const DURACION = 8000;
    let diapositivas = [];
    let actual = 0;
    let temporizador = null;

    const conVideo = equipos.filter((e) => Almacen.tieneVideo(e.video));
    if (!conVideo.length) { seccion.hidden = true; return; }

    const seReproduce = () => $$("video", pista).some((v) => !v.paused);

    function cargar() {
      diapositivas = mezclar(conVideo).slice(0, 6);
      pista.innerHTML = diapositivas.map((e, i) => `
        <article class="diapositiva" style="--color:${esc(e.grupo.color)}" aria-roledescription="diapositiva" aria-label="${i + 1} de ${diapositivas.length}">
          ${Almacen.htmlVideo(e.video, e.titulo)}
          <div class="diapositiva-info">
            <p class="equipo-etiqueta texto-color">${esc(Almacen.nombreLargo(e.grupo))} · Equipo ${e.numero}</p>
            <h3>${esc(e.titulo)}</h3>
            <p>${esc(e.descripcion)}</p>
            ${e.integrantes.length ? `<p class="ayuda">Por ${esc(e.integrantes.join(", "))}</p>` : ""}
            <p class="ayuda" data-stats="${esc(e.id)}">${textoStats(e.id)}</p>
            <div class="botones-fila">
              <a class="boton boton-primario" href="${urlVideo(e)}">Ver y comentar</a>
              <a class="boton" href="grupo${e.grupo.id}.html">Ver el salón</a>
            </div>
          </div>
        </article>`).join("");
      numeros.innerHTML = diapositivas.map((_, i) => `<button type="button" aria-label="Video ${i + 1} de ${diapositivas.length}"></button>`).join("");
      $$("button", numeros).forEach((b, i) => b.addEventListener("click", () => ir(i)));
      ir(0);
    }

    function ir(i) {
      actual = (i + diapositivas.length) % diapositivas.length;
      pista.style.transform = `translateX(-${actual * 100}%)`;
      $$("button", numeros).forEach((b, j) => {
        b.classList.toggle("activo", j === actual);
        b.setAttribute("aria-current", String(j === actual));
      });
      $$(".diapositiva", pista).forEach((d, j) => (d.inert = j !== actual));
      $$("video", pista).forEach((v) => v.pause());
      reiniciar();
    }

    // El tiempo de cada video se ve llenándose dentro del punto activo
    function detener() {
      clearTimeout(temporizador);
      barra.classList.remove("corriendo");
      numeros.classList.remove("corriendo");
    }

    function reiniciar() {
      detener();
      void numeros.offsetWidth; // para que la animación empiece de nuevo
      barra.style.setProperty("--duracion", DURACION + "ms");
      numeros.style.setProperty("--duracion", DURACION + "ms");
      barra.classList.add("corriendo");
      numeros.classList.add("corriendo");
      temporizador = setTimeout(() => (seReproduce() ? detener() : ir(actual + 1)), DURACION);
    }

    $("#carrusel-prev").addEventListener("click", () => ir(actual - 1));
    $("#carrusel-next").addEventListener("click", () => ir(actual + 1));
    $("#btn-mezclar").addEventListener("click", cargar);

    // Se pausa con el mouse encima o mientras se ve un video
    carrusel.addEventListener("mouseenter", detener);
    carrusel.addEventListener("mouseleave", () => { if (!seReproduce()) reiniciar(); });
    pista.addEventListener("play", detener, true);
    pista.addEventListener("pause", () => { if (!carrusel.matches(":hover")) reiniciar(); }, true);

    carrusel.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowLeft") ir(actual - 1);
      if (ev.key === "ArrowRight") ir(actual + 1);
    });

    // Deslizar con el dedo en celular
    let inicioX = null;
    carrusel.addEventListener("touchstart", (ev) => (inicioX = ev.touches[0].clientX), { passive: true });
    carrusel.addEventListener("touchend", (ev) => {
      if (inicioX === null) return;
      const distancia = ev.changedTouches[0].clientX - inicioX;
      if (Math.abs(distancia) > 50) ir(actual + (distancia < 0 ? 1 : -1));
      inicioX = null;
    });

    cargar();
  }


  /* ---------- Animaciones ---------- */

  // Cuenta de 0 hasta el número (para "En números")
  function contar(el, retraso = 0) {
    const fin = Number(el.dataset.n) || 0;
    if (reducido || !fin) { el.textContent = fin; return; }
    const duracion = 1400;
    setTimeout(() => {
      const inicio = performance.now();
      const paso = (ahora) => {
        const k = Math.min(1, (ahora - inicio) / duracion);
        el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 4)));
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }, retraso);
  }

  // Los elementos aparecen suavemente la primera vez que llegan a la pantalla.
  // Lo que se vuelve a pintar después (búsquedas, comentarios) aparece sin animación.
  function revelar(lista) {
    const elementos = lista.filter(Boolean);
    if (reducido || !("IntersectionObserver" in window) || !elementos.length) return;

    const observador = new IntersectionObserver((entradas) => {
      entradas
        .filter((en) => en.isIntersecting)
        .map((en) => en.target)
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        .forEach((el, i) => {
          observador.unobserve(el);
          const retraso = Math.min(i, 8) * 70;
          el.style.setProperty("--retraso", retraso + "ms");
          el.classList.add("visible");
          $$("[data-n]", el).forEach((n) => contar(n, retraso + 150));
          // al terminar se quitan las clases para que el hover responda sin retraso
          setTimeout(() => {
            el.classList.remove("revelar", "visible");
            el.style.removeProperty("--retraso");
          }, 1100 + retraso);
        });
    }, { rootMargin: "0px 0px -8% 0px" });

    elementos.forEach((el) => {
      el.classList.add("revelar");
      $$("[data-n]", el).forEach((n) => (n.textContent = "0"));
      observador.observe(el);
    });
  }

  // Portada: un corto al azar se reproduce sin sonido en la "pantalla"
  function iniciarPantalla() {
    const escenario = $("#portada-escenario");
    const pantalla = $("#portada-pantalla");
    if (!pantalla) return;

    const conVideo = equipos.filter((e) => Almacen.tieneVideo(e.video));
    if (!conVideo.length) { escenario.hidden = true; return; }

    // Se prefieren los .mp4 porque pueden reproducirse solos y en silencio
    const archivos = conVideo.filter((e) => e.video.src);
    const e = mezclar(archivos.length ? archivos : conVideo)[0];
    const ahorroDatos = Boolean(navigator.connection && navigator.connection.saveData);

    let medio;
    if (e.video.src && !reducido && !ahorroDatos) {
      const portada = e.video.poster ? ` poster="${esc(e.video.poster)}"` : "";
      // empieza en el segundo 1 para no mostrar un cuadro negro mientras carga
      const fuente = e.video.src.startsWith("blob:") || e.video.src.includes("#") ? e.video.src : e.video.src + "#t=1";
      medio = `<video muted loop playsinline preload="metadata" tabindex="-1" aria-hidden="true"${portada} src="${esc(fuente)}"></video>`;
    } else if (e.video.youtube && !e.video.poster) {
      // imagen grande de YouTube; si no existe se usa la mediana
      const id = esc(e.video.youtube);
      const respaldo = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      medio = `<img src="https://i.ytimg.com/vi/${id}/maxresdefault.jpg" alt=""
        onload="if (this.naturalWidth < 200) this.src = '${respaldo}'" onerror="this.onerror = null; this.src = '${respaldo}'">`;
    } else {
      medio = miniatura(e);
    }

    pantalla.href = urlVideo(e);
    pantalla.style.setProperty("--color", e.grupo.color);
    pantalla.innerHTML = `
      <span class="pantalla-medio">${medio}</span>
      <span class="pantalla-info">
        <small>${esc(Almacen.nombreLargo(e.grupo))} · Equipo ${e.numero}</small>
        <strong>${esc(e.titulo)}</strong>
      </span>
      <span class="pantalla-boton">Ver corto</span>`;

    // Solo se reproduce mientras se ve en la pantalla
    const video = $("video", pantalla);
    if (!video) return;
    video.addEventListener("error", () => (escenario.hidden = true));
    if (!("IntersectionObserver" in window)) { video.play().catch(() => {}); return; }
    new IntersectionObserver(([en]) => (en.isIntersecting ? video.play().catch(() => {}) : video.pause()), { threshold: 0.2 })
      .observe(pantalla);
  }

  // Al bajar, el texto de la portada se aleja y la pantalla crece hasta su tamaño completo
  function efectoPortada() {
    const texto = $(".portada-texto");
    const escenario = $("#portada-escenario");
    const pantalla = $("#portada-pantalla");
    if (reducido || !texto) return;

    let pedido = false;
    function actualizar() {
      pedido = false;
      const alto = window.innerHeight;
      texto.style.setProperty("--t", Math.min(1, Math.max(0, window.scrollY / (alto * 0.7))).toFixed(3));
      if (escenario.hidden) return;
      const arriba = escenario.getBoundingClientRect().top;
      pantalla.style.setProperty("--p", Math.min(1, Math.max(0, (alto - arriba) / (alto * 0.85))).toFixed(3));
    }

    window.addEventListener("scroll", () => {
      if (pedido) return;
      pedido = true;
      requestAnimationFrame(actualizar);
    }, { passive: true });
    window.addEventListener("resize", actualizar, { passive: true });
    actualizar();
    setTimeout(actualizar, 1800); // cuando termina la entrada de la pantalla
  }


  /* ---------- Inicio ---------- */
  function iniciarInicio() {
    $("#portada-escuela").textContent = sitio.escuela;
    $("#portada-titulo").textContent = sitio.nombre;
    $("#portada-descripcion").textContent = sitio.descripcion;
    $("#ficha").innerHTML = [
      ["Salones", grupos.length],
      ["Especialidades", carreras.length],
      ["Videos", equipos.length],
      ["Alumnos participantes", contarAlumnos(equipos)],
    ].map(([texto, n]) => `<div><dt>${texto}</dt><dd data-n="${n}">${n}</dd></div>`).join("");

    iniciarPantalla();
    efectoPortada();
    iniciarCarrusel();

    // Un cuadro por salón
    $("#cuadros-salones").innerHTML = panelesEspecialidad();

    // Buscador
    const buscador = $("#buscador-global");
    const resultados = $("#resultados");
    const conteo = $("#conteo-busqueda");

    function buscar() {
      const q = buscador.value.trim();
      if (!q) {
        resultados.innerHTML = "";
        conteo.textContent = "Escribe el título de un proyecto, un salón o el nombre de un alumno.";
        return;
      }
      const lista = equipos.filter((e) => coincide(e, q));
      conteo.textContent = `${plural(lista.length, "resultado", "resultados")} para “${q}”`;
      resultados.innerHTML = lista.length
        ? lista.map((e) => tarjeta(e, { conSalon: true, busqueda: q })).join("")
        : `<p class="vacio">No se encontró ningún video con esa búsqueda.</p>`;
    }

    buscador.addEventListener("input", buscar);
    buscar();

    // Videos guardados
    function pintarGuardados() {
      const lista = equipos.filter((e) => guardados.has(e.id));
      $("#seccion-guardados").hidden = !lista.length;
      $("#lista-guardados").innerHTML = lista.map((e) => tarjeta(e, { conSalon: true })).join("");
    }

    pintarGuardados();
    document.addEventListener("guardados", pintarGuardados);

    // Seguir viendo: los últimos cortos que abriste
    function pintarHistorial() {
      const lista = Social.historial().map((id) => equipos.find((e) => e.id === id)).filter(Boolean);
      $("#seccion-historial").hidden = !lista.length;
      $("#lista-historial").innerHTML = lista.map((e) => miniTarjeta(e)).join("");
    }
    $("#btn-borrar-historial").addEventListener("click", () => {
      Social.borrarHistorial();
      pintarHistorial();
    });
    pintarHistorial();
    document.addEventListener("social", pintarHistorial);

    revelar([
      ...$$(".seccion .titulo-seccion"),
      ...$$("#cuadros-salones .panel-esp, #cuadros-salones .grado"),
      ...$$("#lista-historial .mini"),
      $("#carrusel"),
      $(".carrusel-controles"),
      $("#buscar .herramientas"),
      ...$$("#ficha > div"),
    ]);
  }


  /* ---------- Página de un salón ---------- */
  function iniciarSalon() {
    const salon = grupos.find((g) => g.id === Number(document.body.dataset.grupo));
    const cabecera = $("#cabecera-salon");

    if (!salon) {
      cabecera.innerHTML = `<div class="contenedor"><h1>Salón no encontrado</h1><p><a href="index.html">Volver al inicio</a></p></div>`;
      cabecera.style.setProperty("--color", "#6e6e73");
      return;
    }

    const lista = equipos.filter((e) => e.grupo === salon);
    document.title = `${Almacen.nombreLargo(salon)} | ${sitio.nombre}`;

    cabecera.style.setProperty("--color", salon.color);
    cabecera.style.setProperty("--sobre", colorTexto(salon.color));
    cabecera.innerHTML = `
      <div class="contenedor">
        <nav class="migas" aria-label="Ruta"><a href="index.html">Inicio</a> / <a href="index.html#salones">Salones</a> / <a href="${urlEspecialidad(salon.especialidad)}">${esc(salon.especialidad)}</a> / ${salon.grado}°</nav>
        <div class="cabecera-fila">
          <span class="grado-grande" aria-hidden="true">${salon.grado}°</span>
          <div>
            <p class="sobretitulo">Especialidad en ${esc(salon.especialidad)}</p>
            <h1>${esc(Almacen.nombreLargo(salon))}</h1>
            <p>${esc(salon.descripcion)}</p>
            <p class="datos">${plural(lista.length, "cortometraje", "cortometrajes")} · ${plural(contarAlumnos(lista), "alumno", "alumnos")}</p>
          </div>
        </div>
      </div>`;

    const buscador = $("#buscador-salon");
    const orden = $("#orden");
    const contenedor = $("#equipos-salon");

    // Cuadros para cambiar de salón (el actual queda marcado)
    $("#otros-salones").innerHTML = panelesEspecialidad({ actual: salon });

    function pintar() {
      const q = buscador.value.trim();
      const visibles = lista.filter((e) => coincide(e, q));
      if (orden.value === "az") visibles.sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
      if (orden.value === "za") visibles.sort((a, b) => b.titulo.localeCompare(a.titulo, "es"));
      if (orden.value === "guardados") visibles.sort((a, b) => guardados.has(b.id) - guardados.has(a.id));
      $("#conteo").textContent = q ? `${visibles.length} de ${lista.length}` : plural(lista.length, "cortometraje", "cortometrajes");
      contenedor.innerHTML = visibles.length
        ? visibles.map((e) => tarjeta(e, { busqueda: q })).join("")
        : `<p class="vacio">${lista.length ? `Ningún cortometraje coincide con “${esc(q)}”.` : "Este salón todavía no tiene cortometrajes."}</p>`;
    }

    buscador.addEventListener("input", pintar);
    orden.addEventListener("change", pintar);
    pintar();

    revelar([
      ...$$(".titulo-seccion"),
      $(".herramientas"),
      ...$$("#equipos-salon .equipo"),
      ...$$("#otros-salones .panel-esp, #otros-salones .grado"),
    ]);
  }



  /* ---------- Página de una especialidad ("Ver todos") ---------- */
  function iniciarEspecialidad() {
    const esp = new URLSearchParams(location.search).get("e");
    const salones = ordenarSalones().filter((g) => g.especialidad === esp);
    const cabecera = $("#cabecera-salon");

    if (!salones.length) {
      cabecera.innerHTML = `<div class="contenedor"><h1>Especialidad no encontrada</h1><p><a href="index.html#salones">Ver los salones</a></p></div>`;
      cabecera.style.setProperty("--color", "#6e6e73");
      $("#otros-salones").innerHTML = panelesEspecialidad();
      return;
    }

    const lista = equipos.filter((e) => e.grupo.especialidad === esp);
    document.title = `${esp} | ${sitio.nombre}`;
    cabecera.style.setProperty("--color", salones[0].color);
    cabecera.style.setProperty("--sobre", colorTexto(salones[0].color));
    cabecera.innerHTML = `
      <div class="contenedor">
        <nav class="migas" aria-label="Ruta"><a href="index.html">Inicio</a> / <a href="index.html#salones">Salones</a> / ${esc(esp)}</nav>
        <p class="sobretitulo">Especialidad</p>
        <h1>${esc(esp)}</h1>
        <p class="datos">${plural(salones.length, "salón", "salones")} · ${plural(lista.length, "cortometraje", "cortometrajes")} · ${plural(contarAlumnos(lista), "alumno", "alumnos")}</p>
      </div>`;

    $("#conteo").textContent = plural(lista.length, "cortometraje", "cortometrajes");
    $("#equipos-especialidad").innerHTML = salones
      .map((g) => {
        const cuerpo = g.equipos.length
            ? `<div class="lista-equipos">${equipos.filter((e) => e.grupo === g).map((e) => tarjeta(e)).join("")}</div>`
            : `<p class="vacio">Este salón todavía no tiene cortometrajes.</p>`;
        return `
        <section class="bloque-grado" style="--color:${esc(g.color)}">
          <div class="titulo-grado">
            <h3><a href="grupo${g.id}.html">${esc(Almacen.nombreLargo(g))}</a></h3>
            <span class="ayuda">${textoCortos(g.equipos.length)}</span>
          </div>
          ${cuerpo}
        </section>`;
      })
      .join("");

    $("#otros-salones").innerHTML = panelesEspecialidad({ especialidad: esp });

    revelar([
      ...$$(".titulo-seccion"),
      ...$$(".titulo-grado"),
      ...$$("#equipos-especialidad .equipo"),
      ...$$("#otros-salones .panel-esp, #otros-salones .grado"),
    ]);
  }

  /* ---------- Aviso chiquito abajo de la pantalla ---------- */
  function aviso(texto) {
    let caja = $(".aviso-sitio");
    if (!caja) {
      caja = document.createElement("div");
      caja.className = "aviso-sitio";
      caja.setAttribute("role", "status");
      document.body.appendChild(caja);
    }
    caja.textContent = texto;
    caja.classList.add("visible");
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => caja.classList.remove("visible"), 2500);
  }


  /* ---------- Página de cada corto (video.html?v=ID) ---------- */
  const inicial = (nombre) => (String(nombre).trim()[0] || "?").toUpperCase();

  // Cada nombre tiene siempre el mismo color de avatar
  function tono(nombre) {
    let h = 0;
    for (const c of String(nombre)) h = (h * 31 + c.charCodeAt(0)) % 360;
    return h;
  }

  const avatar = (nombre) => `<span class="avatar" style="--tono:${tono(nombre)}" aria-hidden="true">${esc(inicial(nombre))}</span>`;

  // Convierte los enlaces escritos en un comentario en enlaces de verdad
  const conEnlaces = (texto) =>
    esc(texto).replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}" target="_blank" rel="noopener nofollow">${url}</a>`);

  function iniciarVideo() {
    const contenedor = $("#pagina-video");
    const id = new URLSearchParams(location.search).get("v");
    const corto = equipos.find((e) => e.id === id);

    if (!corto) {
      contenedor.innerHTML = `
        <div class="no-encontrado">
          <h1>Este corto no existe</h1>
          <p>Puede que lo hayan quitado o que el enlace esté mal escrito.</p>
          <a class="boton boton-primario" href="index.html#salones">Ver los salones</a>
        </div>`;
      return;
    }

    const salon = corto.grupo;
    document.title = `${corto.titulo} | ${sitio.nombre}`;
    contenedor.style.setProperty("--color", salon.color);
    contenedor.style.setProperty("--sobre", colorTexto(salon.color));

    Social.sumarVista(corto.id);

    // Siguientes: primero el resto del salón, luego la misma especialidad y al final los demás
    const prioridad = (e) => (e.grupo === salon ? 0 : e.grupo.especialidad === salon.especialidad ? 1 : 2);
    const siguientes = equipos
      .filter((e) => e !== corto)
      .sort((a, b) => prioridad(a) - prioridad(b) || (a.grupo === salon && b.grupo === salon
        ? ((a.numero - corto.numero + 100) % 100) - ((b.numero - corto.numero + 100) % 100)
        : a.grupo.id - b.grupo.id || a.numero - b.numero))
      .slice(0, 12);

    let autoSiguiente = leer("auto-siguiente", false);

    contenedor.innerHTML = `
      <div class="video-principal">
        <div class="video-reproductor">${Almacen.htmlVideo(corto.video, corto.titulo)}</div>

        <h1 class="video-titulo">${esc(corto.titulo)}</h1>

        <div class="video-barra">
          <a class="video-canal" href="grupo${salon.id}.html">
            <span class="canal-avatar" aria-hidden="true">${salon.grado}°</span>
            <span>
              <strong>${esc(Almacen.nombreLargo(salon))}</strong>
              <small>Equipo ${corto.numero} · ${plural(corto.integrantes.length, "autor", "autores")}</small>
            </span>
          </a>
          <div class="video-acciones">
            <div class="reacciones">
              <button class="pastilla" type="button" data-reaccion="1" aria-label="Me gusta">👍 <span id="n-likes"></span></button>
              <button class="pastilla" type="button" data-reaccion="-1" aria-label="No me gusta">👎</button>
            </div>
            <button class="pastilla" type="button" id="btn-compartir">↗ Compartir</button>
            <button class="pastilla boton-guardar" type="button" data-id="${esc(corto.id)}" aria-pressed="${guardados.has(corto.id)}">${guardados.has(corto.id) ? "Guardado" : "Guardar"}</button>
          </div>
        </div>

        <div class="video-descripcion">
          <p class="video-meta"><strong id="n-vistas">${textoVistas(corto.id)}</strong> · ${esc(salon.especialidad)} · <a href="${urlEspecialidad(salon.especialidad)}">Ver más de ${esc(salon.especialidad)}</a></p>
          <p class="descripcion-texto">${corto.descripcion ? conEnlaces(corto.descripcion) : '<span class="sin-dato">Sin descripción.</span>'}</p>
          <h2>Autores</h2>
          ${corto.integrantes.length
            ? `<ul class="autores">${corto.integrantes.map((n) => `<li>${avatar(n)}<span>${esc(n)}</span></li>`).join("")}</ul>`
            : '<p class="sin-dato">Sin autores registrados.</p>'}
        </div>

        <section class="comentarios" id="comentarios" aria-labelledby="n-comentarios">
          <div class="comentarios-cabeza">
            <h2 id="n-comentarios"></h2>
            <select id="orden-comentarios" aria-label="Ordenar comentarios">
              <option value="populares">Más gustados</option>
              <option value="recientes">Más recientes</option>
              <option value="antiguos">Más antiguos</option>
            </select>
          </div>
          <p class="estado-social" id="estado-social"></p>
          ${formComentario()}
          <div id="lista-comentarios"></div>
        </section>
      </div>

      <aside class="video-siguientes" aria-label="Siguientes cortos">
        <div class="siguientes-cabeza">
          <h2>Siguientes</h2>
          <label class="auto-siguiente"><input type="checkbox" id="auto-siguiente"${autoSiguiente ? " checked" : ""}> Reproducir solo</label>
        </div>
        ${siguientes.length ? siguientes.map((e) => miniTarjeta(e, { fila: true })).join("") : '<p class="sin-dato">No hay más cortos por ahora.</p>'}
      </aside>`;

    /* --- Me gusta del corto --- */
    function pintarReaccion() {
      const r = Social.reaccion(corto.id);
      $$("[data-reaccion]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.reaccion) === r)));
      const total = Social.totalLikes(corto.id);
      $("#n-likes").textContent = total ? Social.compacto(total) : "Me gusta";
      $("#n-vistas").textContent = textoVistas(corto.id);
    }

    $$("[data-reaccion]").forEach((b) =>
      b.addEventListener("click", () => {
        Social.reaccionar(corto.id, Number(b.dataset.reaccion));
        pintarReaccion();
      })
    );

    /* --- Compartir: copia el enlace --- */
    $("#btn-compartir").addEventListener("click", async () => {
      const enlace = location.href.split("#")[0];
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        try { await navigator.share({ title: corto.titulo, url: enlace }); return; } catch (e) { /* cancelado */ }
      }
      try {
        await navigator.clipboard.writeText(enlace);
        aviso("Enlace copiado. Pégalo donde quieras compartirlo.");
      } catch (e) {
        prompt("Copia el enlace:", enlace);
      }
    });

    /* --- Reproducir el siguiente al terminar (solo con videos .mp4) --- */
    $("#auto-siguiente").addEventListener("change", (ev) => {
      autoSiguiente = ev.target.checked;
      escribir("auto-siguiente", autoSiguiente);
    });

    const reproductor = $(".video-reproductor video");
    if (reproductor) {
      reproductor.addEventListener("ended", () => {
        if (autoSiguiente && siguientes[0]) location.href = urlVideo(siguientes[0]) + "#auto";
      });
      if (location.hash === "#auto") reproductor.play().catch(() => {});
    }

    /* --- Comentarios --- */
    const lista = $("#lista-comentarios");
    const abiertos = new Set(); // respuestas desplegadas

    function ordenados(comentarios, orden) {
      const copia = [...comentarios];
      const porFecha = (a, b) => new Date(b.fecha) - new Date(a.fecha);
      if (orden === "recientes") return copia.sort(porFecha);
      if (orden === "antiguos") return copia.sort((a, b) => -porFecha(a, b));
      return copia.sort((a, b) => (b.likes || 0) - (a.likes || 0) || porFecha(a, b));
    }

    function htmlComentario(c, nivel = 0) {
      const respuestas = [...(c.respuestas || [])].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
      return `
        <article class="comentario" data-cid="${esc(c.id)}">
          ${avatar(c.autor)}
          <div class="comentario-cuerpo">
            <p class="comentario-cabeza"><strong>${esc(c.autor)}</strong> <span>${Social.haceCuanto(c.fecha)}${c.editado ? " (editado)" : ""}</span></p>
            <p class="comentario-texto">${conEnlaces(c.texto)}</p>
            <div class="comentario-acciones">
              <button type="button" data-accion="like" aria-pressed="${Boolean(c.yoLike)}" aria-label="Me gusta">👍 <span>${c.likes || ""}</span></button>
              ${nivel < 3 ? '<button type="button" data-accion="responder">Responder</button>' : ""}
              ${Social.esMio(c) ? `
                <button type="button" data-accion="editar">Editar</button>
                <button type="button" data-accion="borrar">Eliminar</button>` : ""}
            </div>
            <div class="caja-respuesta"></div>
            ${respuestas.length ? `
              <details class="respuestas"${abiertos.has(c.id) ? " open" : ""} data-cid="${esc(c.id)}">
                <summary>${plural(respuestas.length, "respuesta", "respuestas")}</summary>
                ${respuestas.map((r) => htmlComentario(r, nivel + 1)).join("")}
              </details>` : ""}
          </div>
        </article>`;
    }

    // Mensaje que dice si los comentarios se comparten con todos o solo quedan en este navegador
    function pintarEstado() {
      const textos = {
        local: "Los comentarios se guardan solo en este navegador.",
        conectando: "Conectando…",
        "en-linea": "",
        error: "No se pudo conectar con la base de datos. Revisa tu internet y recarga la página.",
      };
      const caja = $("#estado-social");
      caja.textContent = textos[Social.modo()] || "";
      caja.hidden = !caja.textContent;
      caja.classList.toggle("error", Social.modo() === "error");
    }

    // No se vuelve a pintar mientras alguien escribe una respuesta o edita (para no borrar lo que escribe)
    let pintarDespues = false;
    const escribiendo = () =>
      Boolean($(".form-editar", lista)) || $$(".caja-respuesta textarea", lista).some((a) => a.value.trim());

    function pintarComentarios() {
      pintarDespues = false;
      const todos = Social.comentarios(corto.id);
      $("#n-comentarios").textContent = textoComentarios(corto.id);
      lista.innerHTML = todos.length
        ? ordenados(todos, $("#orden-comentarios").value).map((c) => htmlComentario(c)).join("")
        : '<p class="sin-comentarios">Todavía no hay comentarios. ¡Sé el primero en comentar!</p>';
    }

    const comentarios = $("#comentarios");

    comentarios.addEventListener("submit", (ev) => {
      const form = ev.target;
      ev.preventDefault();

      // Muestra el problema debajo del formulario
      const mostrarError = (texto) => {
        let caja = form.querySelector(".mensaje-error");
        if (!caja) {
          caja = document.createElement("p");
          caja.className = "mensaje-error";
          caja.setAttribute("role", "alert");
          form.querySelector(".form-comentario-botones").before(caja);
        }
        caja.textContent = texto;
        caja.hidden = !texto;
      };

      if (form.matches(".form-editar")) {
        const problema = Social.validarTexto(form.elements.texto.value);
        if (problema) return mostrarError(problema);
        Social.editarComentario(corto.id, form.dataset.cid, form.elements.texto.value);
        return pintarComentarios();
      }

      const problema = Social.validarNombre(form.elements.autor.value) || Social.validarTexto(form.elements.texto.value);
      if (problema) {
        mostrarError(problema);
        (Social.validarNombre(form.elements.autor.value) ? form.elements.autor : form.elements.texto).focus();
        return;
      }
      mostrarError("");

      const padre = form.dataset.padre || null;
      const nuevo = Social.comentar(corto.id, {
        autor: form.elements.autor.value,
        texto: form.elements.texto.value,
        padre,
      });
      if (!nuevo) return aviso(Social.puedeEscribir() ? "No se pudo publicar." : "Espera, todavía se está conectando…");
      if (padre) abiertos.add(padre);
      form.elements.texto.value = "";
      actualizarContador(form.elements.texto);
      // el nombre se recuerda (ya escrito bien: "ana lópez" → "Ana López")
      $$(".form-comentario [name=autor]").forEach((i) => (i.value = Social.nombre()));
      pintarComentarios();
      aviso(padre ? "Respuesta publicada." : "Comentario publicado.");
    });

    comentarios.addEventListener("click", (ev) => {
      const boton = ev.target.closest("[data-accion], [data-cancelar]");
      if (!boton) return;
      const articulo = boton.closest(".comentario");

      if (boton.hasAttribute("data-cancelar")) {
        const caja = boton.closest(".caja-respuesta");
        if (caja) caja.innerHTML = "";
        if (!caja || pintarDespues) pintarComentarios(); // cancelar edición o pintar lo que llegó mientras tanto
        return;
      }

      const cid = articulo.dataset.cid;
      const accion = boton.dataset.accion;

      if (accion === "like") {
        Social.likeComentario(corto.id, cid);
        pintarComentarios();
      }

      if (accion === "responder") {
        const caja = $(":scope > .comentario-cuerpo > .caja-respuesta", articulo);
        if (!caja.innerHTML.trim()) caja.innerHTML = formComentario(cid);
        $("textarea", caja).focus();
      }

      if (accion === "editar") {
        const texto = $(":scope > .comentario-cuerpo > .comentario-texto", articulo);
        const actual = texto.textContent;
        texto.outerHTML = `
          <form class="form-editar" data-cid="${esc(cid)}">
            <textarea class="campo" name="texto" rows="3" maxlength="1000" required>${esc(actual)}</textarea>
            <div class="form-comentario-botones">
              <button class="boton boton-chico" type="button" data-cancelar>Cancelar</button>
              <button class="boton boton-primario boton-chico" type="submit">Guardar</button>
            </div>
          </form>`;
        $(".form-editar textarea", articulo).focus();
      }

      if (accion === "borrar") {
        const conRespuestas = $(".respuestas", articulo);
        if (!confirm(conRespuestas ? "¿Eliminar este comentario y sus respuestas?" : "¿Eliminar este comentario?")) return;
        Social.borrarComentario(corto.id, cid);
        pintarComentarios();
        aviso("Comentario eliminado.");
      }
    });

    // Recordar qué respuestas están abiertas al volver a pintar
    comentarios.addEventListener("toggle", (ev) => {
      if (!ev.target.matches("details.respuestas")) return;
      ev.target.open ? abiertos.add(ev.target.dataset.cid) : abiertos.delete(ev.target.dataset.cid);
    }, true);

    function actualizarContador(area) {
      const contador = area.closest("form").querySelector(".contador");
      if (contador) contador.textContent = `${area.value.length} / 1000`;
    }

    comentarios.addEventListener("input", (ev) => {
      if (ev.target.matches("textarea")) actualizarContador(ev.target);
    });

    // Ctrl/Cmd + Enter publica el comentario
    comentarios.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey) && ev.target.matches("textarea")) {
        ev.preventDefault();
        ev.target.form.requestSubmit();
      }
    });

    $("#orden-comentarios").addEventListener("change", pintarComentarios);

    // Si se comenta en otra pestaña, se actualiza aquí también
    document.addEventListener("social", () => {
      pintarEstado();
      pintarReaccion();
      if (escribiendo()) pintarDespues = true;
      else pintarComentarios();
    });

    pintarEstado();
    pintarReaccion();
    pintarComentarios();
  }

  function formComentario(padre = "") {
    const nombre = Social.nombre();
    return `
      <form class="form-comentario" data-padre="${esc(padre)}">
        ${avatar(nombre || "?")}
        <div class="form-comentario-campos">
          <input class="campo" name="autor" placeholder="Nombre y apellido" maxlength="40" value="${esc(nombre)}" aria-label="Nombre y apellido" autocomplete="name" required>
          <textarea class="campo" name="texto" rows="${padre ? 2 : 3}" maxlength="1000" required
            placeholder="${padre ? "Escribe una respuesta…" : "Agrega un comentario…"}" aria-label="Comentario"></textarea>
          <div class="form-comentario-botones">
            <span class="ayuda contador">0 / 1000</span>
            ${padre ? '<button class="boton boton-chico" type="button" data-cancelar>Cancelar</button>' : ""}
            <button class="boton boton-primario boton-chico" type="submit">${padre ? "Responder" : "Comentar"}</button>
          </div>
        </div>
      </form>`;
  }


  /* ---------- Botón para regresar arriba ---------- */
  function botonArriba() {
    const boton = $("#btn-arriba");
    if (!boton) return;
    window.addEventListener("scroll", () => boton.classList.toggle("visible", window.scrollY > 600), { passive: true });
    boton.addEventListener("click", () => window.scrollTo({ top: 0 }));
  }


  pintarMenu();
  pintarPie();
  if (document.body.dataset.pagina === "inicio") iniciarInicio();
  if (document.body.dataset.pagina === "grupo") iniciarSalon();
  if (document.body.dataset.pagina === "especialidad") iniciarEspecialidad();
  if (document.body.dataset.pagina === "video") iniciarVideo();
  botonArriba();
})();
