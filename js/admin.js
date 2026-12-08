// Panel de administración.
// - Administrador: videos, salones, licencias, sitio y respaldo.
// - Licencia "Ver y subir": solo los cortometrajes de sus salones. Sus cambios se guardan
//   aparte en el navegador y se los entrega al administrador en un archivo.
(function () {
  "use strict";

  let datos = Almacen.cargar();
  let modo = null; // { tipo: "admin" } o { tipo: "licencia", licencia }
  const esc = Almacen.escapar;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const CLAVE_SESION = "repositorio-sesion";
  let sesionMemoria = null; // por si el navegador bloquea sessionStorage
  let urlVistaPrevia = null;
  let ultimosCodigos = "";

  const esAdmin = () => Boolean(modo && modo.tipo === "admin");
  const permitido = (g) => esAdmin() || Boolean(modo && modo.tipo === "licencia" && Almacen.licenciaCubre(modo.licencia, g));
  const grupoPorId = (id) => datos.grupos.find((g) => g.id === Number(id));
  const gruposOrdenados = () => datos.grupos.filter(permitido).sort((a, b) => a.id - b.id);
  const todosLosEquipos = () => gruposOrdenados().flatMap((g) => g.equipos.map((e, i) => ({ e, g, n: i + 1 })));
  const contarAlumnos = (lista) => lista.reduce((suma, e) => suma + e.integrantes.length, 0);
  const formatoFecha = (iso) => new Date(iso).toLocaleString("es", { dateStyle: "long", timeStyle: "short" });
  const fechaCorta = (ymd) => new Date(ymd + "T12:00:00").toLocaleDateString("es", { dateStyle: "medium" });
  const hoy = () => new Date().toISOString().slice(0, 10);


  /* ---------- Avisos ---------- */
  let temporizadorAviso;
  function aviso(texto, esError = false) {
    const caja = $("#aviso");
    caja.textContent = texto;
    caja.classList.toggle("error", esError);
    caja.hidden = false;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => (caja.hidden = true), 4000);
  }

  function guardar(mensaje) {
    try {
      if (esAdmin()) {
        datos.sitio.actualizado = new Date().toISOString();
        Almacen.guardar(datos);
      } else {
        guardarBorrador();
      }
      aviso(mensaje);
    } catch (e) {
      aviso("No se pudo guardar: el navegador no tiene espacio o no permite guardar datos.", true);
    }
    pintarTodo();
  }


  /* ---------- Borrador de un salón (modo licencia) ---------- */
  const claveBorrador = () => "repositorio-borrador-" + modo.licencia.id;

  function leerBorrador() {
    try { return JSON.parse(localStorage.getItem(claveBorrador())); } catch (e) { return null; }
  }

  function guardarBorrador() {
    const borrador = {
      licencia: modo.licencia.id,
      fecha: new Date().toISOString(),
      grupos: gruposOrdenados().map((g) => ({ id: g.id, equipos: g.equipos })),
    };
    localStorage.setItem(claveBorrador(), JSON.stringify(borrador));
  }

  function aplicarBorrador() {
    const borrador = leerBorrador();
    if (!borrador || !Array.isArray(borrador.grupos)) return;
    borrador.grupos.forEach((bg) => {
      const g = grupoPorId(bg.id);
      if (g && permitido(g) && Array.isArray(bg.equipos)) {
        g.equipos = bg.equipos.filter((e) => e && typeof e === "object").map(Almacen.normalizarEquipo);
      }
    });
  }


  /* ---------- Sesión ---------- */
  function leerSesion() {
    let valor = sesionMemoria;
    try { valor = sessionStorage.getItem(CLAVE_SESION) || valor; } catch (e) {}
    if (valor === "admin") return { tipo: "admin" };
    if (valor && valor.startsWith("licencia:")) {
      const lic = datos.licencias.find((l) => l.id === valor.slice(9));
      if (lic && lic.tipo === "editar" && Almacen.licenciaVigente(lic)) return { tipo: "licencia", licencia: lic };
    }
    return null;
  }

  function iniciarSesion(valor) {
    sesionMemoria = valor;
    try { sessionStorage.setItem(CLAVE_SESION, valor); } catch (e) {}
  }

  function cerrarSesion() {
    sesionMemoria = null;
    try { sessionStorage.removeItem(CLAVE_SESION); } catch (e) {}
  }

  function mostrarVista() {
    datos = Almacen.cargar();
    modo = leerSesion();
    $("#vista-login").hidden = Boolean(modo);
    $("#vista-panel").hidden = !modo;
    if (!modo) {
      $("#login-usuario").focus();
      return;
    }
    if (!esAdmin()) aplicarBorrador();
    $$(".menu-admin [data-modo]").forEach((a) => (a.hidden = a.dataset.modo !== modo.tipo));
    $("#panel-tipo").textContent = esAdmin() ? "Administración" : "Panel de salón";
    pintarTodo();
    abrirSeccion(location.hash.slice(1));
  }

  // admin.html?subir muestra solo la licencia (botón "Subir corto"); admin.html, solo el administrador
  const entrarConLicencia = new URLSearchParams(location.search).has("subir");
  $("#form-login").hidden = entrarConLicencia;
  $("#form-licencia-login").hidden = !entrarConLicencia;
  $("#login-titulo").textContent = entrarConLicencia ? "Subir corto" : "Administrador";
  document.title = (entrarConLicencia ? "Subir corto" : "Administrador") + " | " + datos.sitio.nombre;

  $("#form-login").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const { usuario, huella } = datos.sitio.admin;
    const correcto = $("#login-usuario").value.trim() === usuario && Almacen.huella($("#login-clave").value) === huella;
    if (!correcto) {
      $("#login-error").hidden = false;
      $("#login-clave").select();
      return;
    }
    iniciarSesion("admin");
    ev.target.reset();
    $("#login-error").hidden = true;
    mostrarVista();
  });

  $("#form-licencia-login").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const error = $("#licencia-error");
    const r = Almacen.buscarLicencia(datos, $("#login-licencia").value);
    if (r.error) {
      error.textContent = r.error;
      error.hidden = false;
      return;
    }
    iniciarSesion("licencia:" + r.licencia.id);
    ev.target.reset();
    error.hidden = true;
    history.replaceState(null, "", "#videos");
    mostrarVista();
  });

  $("#btn-salir").addEventListener("click", () => {
    cerrarSesion();
    history.replaceState(null, "", location.pathname);
    mostrarVista();
  });


  /* ---------- Secciones ---------- */
  const SECCIONES = {
    admin: ["resumen", "videos", "salones", "licencias", "sitio", "respaldo"],
    licencia: ["videos", "enviar"],
  };

  function abrirSeccion(id) {
    const permitidas = SECCIONES[modo.tipo];
    if (!permitidas.includes(id)) id = permitidas[0];
    $$(".seccion-admin").forEach((s) => (s.hidden = s.id !== "sec-" + id));
    $$(".menu-admin a").forEach((a) => {
      const activo = a.hash === "#" + id;
      a.classList.toggle("activo", activo);
      activo ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
  }

  window.addEventListener("hashchange", () => { if (modo) abrirSeccion(location.hash.slice(1)); });

  function pintarTodo() {
    const nota = $("#nota-licencia");
    if (esAdmin()) {
      $("#panel-nombre").textContent = datos.sitio.nombre;
      nota.hidden = true;
      pintarResumen();
      pintarSalones();
      pintarLicencias();
      llenarFormSitio();
    } else {
      const para = Almacen.textoAlcance(datos, modo.licencia);
      $("#panel-nombre").textContent = "Licencia: " + para;
      nota.innerHTML = `Estás editando con la licencia de <strong>${esc(para)}</strong>. Tus cambios se guardan en este navegador; cuando termines ve a <a href="#enviar">Enviar cambios</a>.`;
      nota.hidden = false;
      pintarEnviar();
    }
    pintarVideos();
  }


  /* ---------- Resumen ---------- */
  function pintarResumen() {
    const lista = todosLosEquipos();
    const sinVideo = lista.filter((x) => !Almacen.tieneVideo(x.e.video));
    const sinAlumnos = lista.filter((x) => !x.e.integrantes.length);
    const activas = datos.licencias.filter(Almacen.licenciaVigente).length;

    $("#estado-datos").innerHTML = Almacen.hayCambios()
      ? `Hay cambios guardados en este navegador${datos.sitio.actualizado ? ` (último cambio: ${esc(formatoFecha(datos.sitio.actualizado))})` : ""}.
         Solo se ven en esta computadora hasta que descargues el nuevo <code>data.js</code> en <a href="#respaldo">Publicar y respaldo</a>.`
      : `Se están usando los datos originales de <code>js/data.js</code>. Lo que cambies se guardará en este navegador.`;

    const sumar = (equipos, f) => equipos.reduce((s, e) => s + f(e.id), 0);
    const todos = lista.map((x) => x.e);
    const cifras = [
      [datos.grupos.length, "Salones", ""],
      [lista.length, "Videos", ""],
      [contarAlumnos(todos), "Alumnos", ""],
      [sinVideo.length, "Sin video", sinVideo.length ? "alerta" : ""],
      [activas, "Licencias activas", ""],
      [Social.compacto(sumar(todos, Social.vistas)), "Vistas", ""],
      [Social.compacto(sumar(todos, Social.totalLikes)), "Me gusta", ""],
      [Social.compacto(sumar(todos, Social.totalComentarios)), "Comentarios", ""],
    ];
    $("#resumen-cifras").innerHTML = cifras
      .map(([n, texto, clase]) => `<div class="cifra ${clase}"><strong>${n}</strong><span>${texto}</span></div>`)
      .join("");

    const pendientes = [
      ...sinVideo.map((x) => ({ ...x, falta: "falta el video" })),
      ...sinAlumnos.map((x) => ({ ...x, falta: "faltan los autores" })),
    ];
    $("#pendientes").innerHTML = pendientes.length
      ? `<ul class="lista-pendientes">${pendientes.map((p) => `
          <li>
            <span><strong>${esc(p.e.titulo)}</strong> · ${esc(Almacen.nombreCorto(p.g))}, equipo ${p.n}: ${p.falta}.</span>
            <button class="boton boton-chico" type="button" data-accion="editar" data-grupo="${p.g.id}" data-id="${esc(p.e.id)}">Completar</button>
          </li>`).join("")}</ul>`
      : `<p class="ayuda">No hay pendientes: todos los equipos tienen video y autores.</p>`;

    $("#tabla-resumen").innerHTML = gruposOrdenados().map((g) => `
      <tr>
        <td><span class="muestra" style="background:${esc(g.color)}"></span>${esc(Almacen.nombreLargo(g))}</td>
        <td>${g.equipos.length}</td>
        <td>${contarAlumnos(g.equipos)}</td>
        <td class="cifra-celda">${Social.compacto(sumar(g.equipos, Social.vistas))}</td>
        <td class="cifra-celda">${Social.compacto(sumar(g.equipos, Social.totalLikes))}</td>
        <td class="cifra-celda">${Social.compacto(sumar(g.equipos, Social.totalComentarios))}</td>
        <td><a href="grupo${g.id}.html" target="_blank">grupo${g.id}.html ↗</a></td>
      </tr>`).join("");

    pintarGaleriaResumen();
  }

  // Tarjetas con la imagen de cada video y sus cifras; al tocarlas se abre la ventana "ver"
  function pintarGaleriaResumen() {
    const orden = $("#orden-resumen").value;
    const lista = todosLosEquipos();
    const cifra = { likes: Social.totalLikes, comentarios: Social.totalComentarios, vistas: Social.vistas }[orden];
    if (cifra) lista.sort((a, b) => cifra(b.e.id) - cifra(a.e.id));

    $("#galeria-resumen").innerHTML = lista.length
      ? lista.map(({ e, g, n }) => `
        <button class="tarjeta-resumen" type="button" data-accion="ver" data-grupo="${g.id}" data-id="${esc(e.id)}" aria-label="Ver ${esc(e.titulo)}">
          <span class="mini-panel">${Almacen.htmlMiniatura(e.video)}<span class="mini-play" aria-hidden="true">▶</span></span>
          <strong class="tarjeta-titulo">${esc(e.titulo)}</strong>
          <span class="ayuda"><span class="muestra" style="background:${esc(g.color)}"></span>${esc(Almacen.nombreCorto(g))} · Equipo ${n}</span>
          <span class="tarjeta-cifras">
            <span title="Vistas">👁 ${Social.compacto(Social.vistas(e.id))}</span>
            <span title="Me gusta">👍 ${Social.compacto(Social.totalLikes(e.id))}</span>
            <span title="Comentarios">💬 ${Social.compacto(Social.totalComentarios(e.id))}</span>
          </span>
        </button>`).join("")
      : '<p class="ayuda">Todavía no hay videos.</p>';
  }

  $("#orden-resumen").addEventListener("change", pintarGaleriaResumen);


  /* ---------- Videos ---------- */
  function llenarSelectSalones(select, conOpcionTodos) {
    const elegido = select.value;
    const salones = gruposOrdenados();
    const textoTodos = esAdmin() ? "Todos los salones" : "Todos mis salones";
    select.innerHTML =
      (conOpcionTodos && salones.length > 1 ? `<option value="">${textoTodos}</option>` : "") +
      salones.map((g) => `<option value="${g.id}">${esc(Almacen.nombreLargo(g))}</option>`).join("");
    if ([...select.options].some((o) => o.value === elegido)) select.value = elegido;
  }

  function pintarVideos() {
    llenarSelectSalones($("#filtro-salon"), true);
    const salon = $("#filtro-salon").value;
    const busqueda = Almacen.sinAcentos($("#filtro-texto").value.trim());

    const filas = todosLosEquipos().filter(({ e, g }) =>
      (!salon || g.id === Number(salon)) &&
      (!busqueda || Almacen.sinAcentos([e.titulo, ...e.integrantes].join(" ")).includes(busqueda))
    );

    $("#tabla-videos").innerHTML = filas.length
      ? filas.map(({ e, g, n }) => {
          const tipo = Almacen.tipoVideo(e.video);
          const datosFila = `data-grupo="${g.id}" data-id="${esc(e.id)}"`;
          return `
            <tr>
              <td>
                <button class="mini-panel" type="button" data-accion="ver" ${datosFila} title="Ver el video" aria-label="Ver ${esc(e.titulo)}">
                  ${Almacen.htmlMiniatura(e.video)}<span class="mini-play" aria-hidden="true">▶</span>
                </button>
                <span class="tipo ${tipo === "Sin video" ? "tipo-falta" : ""}">${tipo}</span>
              </td>
              <td style="white-space:nowrap"><span class="muestra" style="background:${esc(g.color)}"></span>${esc(Almacen.nombreCorto(g))}</td>
              <td>${n}</td>
              <td><button class="enlace-titulo" type="button" data-accion="ver" ${datosFila}>${esc(e.titulo)}</button></td>
              <td>${e.integrantes.length}</td>
              <td class="cifra-celda">${Social.compacto(Social.vistas(e.id))}</td>
              <td class="cifra-celda">${Social.compacto(Social.totalLikes(e.id))}</td>
              <td class="cifra-celda">${Social.compacto(Social.totalComentarios(e.id))}</td>
              <td>
                <div class="acciones">
                  <button class="boton boton-chico" type="button" data-accion="editar" ${datosFila}>Editar</button>
                  <button class="boton boton-chico" type="button" data-accion="subir" ${datosFila} aria-label="Mover arriba" title="Mover arriba" ${n === 1 ? "disabled" : ""}>↑</button>
                  <button class="boton boton-chico" type="button" data-accion="bajar" ${datosFila} aria-label="Mover abajo" title="Mover abajo" ${n === g.equipos.length ? "disabled" : ""}>↓</button>
                  <button class="boton boton-chico boton-peligro" type="button" data-accion="eliminar" ${datosFila}>Eliminar</button>
                </div>
              </td>
            </tr>`;
        }).join("")
      : `<tr><td colspan="9" class="ayuda">No hay videos con ese filtro.</td></tr>`;
  }

  /* ---------- Ver un video: reproductor, me gusta y comentarios ---------- */
  let viendo = null; // { grupo, equipo }

  function pintarVer() {
    if (!viendo) return;
    const { grupo: g, equipo: e } = viendo;
    const id = e.id;
    const plural = (n, uno, varios) => `${Social.compacto(n)} ${n === 1 ? uno : varios}`;

    $("#ver-cifras").innerHTML = [
      ["Vistas", Social.vistas(id)],
      ["Me gusta", Social.totalLikes(id)],
      ["Comentarios", Social.totalComentarios(id)],
    ].map(([texto, n]) => `<div class="cifra"><strong>${Social.compacto(n)}</strong><span>${texto}</span></div>`).join("");

    $("#ver-n-comentarios").textContent = plural(Social.totalComentarios(id), "comentario", "comentarios");

    // Comentarios con sus respuestas (más gustados primero)
    const ordenar = (lista) => [...lista].sort((a, b) => (b.likes || 0) - (a.likes || 0) || new Date(b.fecha) - new Date(a.fecha));
    const htmlComentario = (c) => `
      <div class="ver-comentario">
        <p><strong>${esc(c.autor)}</strong> <span class="ayuda">${Social.haceCuanto(c.fecha)}${c.editado ? " (editado)" : ""} · 👍 ${c.likes || 0}</span></p>
        <p class="ver-texto">${esc(c.texto)}</p>
        ${(c.respuestas || []).length ? `<div class="ver-respuestas">${ordenar(c.respuestas).map(htmlComentario).join("")}</div>` : ""}
      </div>`;
    const comentarios = Social.comentarios(id);
    $("#ver-comentarios").innerHTML = comentarios.length
      ? ordenar(comentarios).map(htmlComentario).join("")
      : '<p class="ayuda">Este corto todavía no tiene comentarios.</p>';

    const modoSocial = Social.modo();
    $("#ver-modo").textContent =
      modoSocial === "local" ? "Sin Firebase: las vistas, me gusta y comentarios son solo los de este navegador."
      : modoSocial === "error" ? "No se pudo conectar con Firebase."
      : modoSocial === "conectando" ? "Conectando con Firebase…" : "";
    $("#ver-modo").hidden = !$("#ver-modo").textContent;
  }

  function abrirVer(grupo, equipo) {
    viendo = { grupo, equipo };
    $("#ver-salon").textContent = `${Almacen.nombreLargo(grupo)} · Equipo ${grupo.equipos.indexOf(equipo) + 1}`;
    $("#ver-titulo").textContent = equipo.titulo;
    $("#ver-video").innerHTML = Almacen.htmlVideo(equipo.video, equipo.titulo);
    $("#ver-autores").textContent = equipo.integrantes.length ? "Autores: " + equipo.integrantes.join(", ") : "Sin autores registrados.";
    $("#ver-abrir").href = "video.html?v=" + encodeURIComponent(equipo.id);
    pintarVer();
    $("#dlg-ver").showModal();
  }

  // Al cerrar se detiene el video
  $("#dlg-ver").addEventListener("close", () => {
    viendo = null;
    $("#ver-video").innerHTML = "";
  });

  $("#ver-editar").addEventListener("click", () => {
    if (!viendo) return;
    const { grupo, equipo } = viendo;
    $("#dlg-ver").close();
    abrirVideo(grupo, equipo);
  });

  // Cuando llegan me gusta o comentarios nuevos se actualizan la tabla y la ventana
  document.addEventListener("social", () => {
    if (!$("#sec-videos").hidden) pintarVideos();
    if (!$("#sec-resumen").hidden && esAdmin()) pintarResumen();
    pintarVer();
  });

  $("#filtro-salon").addEventListener("change", pintarVideos);
  $("#filtro-texto").addEventListener("input", pintarVideos);

  // Botones de las tablas
  document.addEventListener("click", (ev) => {
    const boton = ev.target.closest("[data-accion]");
    if (!boton || !modo) return;
    const accion = boton.dataset.accion;

    // Licencias (solo administrador)
    if (accion.startsWith("lic-")) {
      if (!esAdmin()) return;
      const lic = datos.licencias.find((l) => l.id === boton.dataset.lic);
      if (!lic) return;
      if (accion === "lic-activar") {
        lic.activa = !lic.activa;
        guardar(lic.activa ? "Licencia activada." : "Licencia desactivada.");
      }
      if (accion === "lic-eliminar" && confirm(`¿Eliminar la licencia ${lic.prefijo}-····-${lic.pista}? Quien la tenga ya no podrá entrar.`)) {
        datos.licencias = datos.licencias.filter((l) => l !== lic);
        guardar("Licencia eliminada.");
      }
      return;
    }

    const grupo = grupoPorId(boton.dataset.grupo);
    if (!grupo || !permitido(grupo)) return;
    if (accion === "editar-salon") {
      if (esAdmin()) abrirSalon(grupo);
      return;
    }

    const i = grupo.equipos.findIndex((e) => e.id === boton.dataset.id);
    switch (accion) {
      case "ver":
        if (i >= 0) abrirVer(grupo, grupo.equipos[i]);
        break;
      case "editar":
        if (i >= 0) abrirVideo(grupo, grupo.equipos[i]);
        break;
      case "subir":
      case "bajar": {
        const j = i + (accion === "subir" ? -1 : 1);
        if (i < 0 || j < 0 || j >= grupo.equipos.length) return;
        [grupo.equipos[i], grupo.equipos[j]] = [grupo.equipos[j], grupo.equipos[i]];
        guardar("Se cambió el orden de los equipos.");
        break;
      }
      case "eliminar":
        if (i >= 0 && confirm(`¿Eliminar el video "${grupo.equipos[i].titulo}" de ${Almacen.nombreCorto(grupo)}?`)) {
          grupo.equipos.splice(i, 1);
          guardar("Video eliminado.");
        }
        break;
    }
  });


  /* ---------- Ventana de video ---------- */
  function limpiarVistaPrevia() {
    $$("#video-vista video").forEach((v) => v.pause());
    if (urlVistaPrevia) URL.revokeObjectURL(urlVistaPrevia);
    urlVistaPrevia = null;
    $("#video-vista").innerHTML = "";
  }

  function abrirVideo(grupo, equipo) {
    $("#form-video").reset();
    limpiarVistaPrevia();
    llenarSelectSalones($("#video-salon"), false);
    $("#video-archivo-ayuda").hidden = true;

    $("#dlg-video-titulo").textContent = equipo ? "Editar video" : "Agregar video";
    $("#video-id").value = equipo ? equipo.id : "";
    $("#video-grupo-original").value = grupo ? grupo.id : "";
    $("#video-salon").value = grupo ? grupo.id : $("#filtro-salon").value || gruposOrdenados()[0].id;

    if (equipo) {
      $("#video-titulo").value = equipo.titulo;
      $("#video-descripcion").value = equipo.descripcion;
      $("#video-integrantes").value = equipo.integrantes.join("\n");
      $("#video-fuente").value = Almacen.textoDesdeVideo(equipo.video);
      $("#video-portada").value = equipo.video.poster || "";
    }

    $("#dlg-video").showModal();
    $("#video-titulo").focus();
  }

  $("#btn-nuevo-video").addEventListener("click", () => abrirVideo(null, null));

  // Al elegir un archivo se escribe su ruta dentro de la carpeta videos/ y se muestra la vista previa
  $("#video-archivo").addEventListener("change", (ev) => {
    const archivo = ev.target.files[0];
    if (!archivo) return;
    $("#video-fuente").value = "videos/" + archivo.name;
    const ayuda = $("#video-archivo-ayuda");
    ayuda.innerHTML = esAdmin()
      ? `Copia <strong>${esc(archivo.name)}</strong> a la carpeta <code>videos/</code> del proyecto para que se vea en el sitio.`
      : `Entrégale <strong>${esc(archivo.name)}</strong> al administrador junto con tus cambios.`;
    ayuda.hidden = false;
    limpiarVistaPrevia();
    urlVistaPrevia = URL.createObjectURL(archivo);
    $("#video-vista").innerHTML = Almacen.htmlVideo({ src: urlVistaPrevia }, archivo.name);
  });

  $("#btn-vista").addEventListener("click", () => {
    const video = Almacen.videoDesdeTexto($("#video-fuente").value, $("#video-portada").value);
    limpiarVistaPrevia();
    $("#video-vista").innerHTML = Almacen.tieneVideo(video)
      ? Almacen.htmlVideo(video, "Vista previa")
      : `<p class="ayuda">Primero escribe un enlace o elige un archivo.</p>`;
  });

  $("#dlg-video").addEventListener("close", limpiarVistaPrevia);

  $("#form-video").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const titulo = $("#video-titulo").value.trim();
    if (!titulo) {
      aviso("Escribe el título del proyecto.", true);
      $("#video-titulo").focus();
      return;
    }

    const id = $("#video-id").value;
    const destino = grupoPorId($("#video-salon").value);
    if (!destino || !permitido(destino)) return;
    const equipo = {
      id: id || Almacen.nuevoId(),
      titulo,
      descripcion: $("#video-descripcion").value.trim(),
      integrantes: $("#video-integrantes").value.split("\n").map((n) => n.trim()).filter(Boolean),
      video: Almacen.videoDesdeTexto($("#video-fuente").value, $("#video-portada").value),
    };

    if (id) {
      const origen = grupoPorId($("#video-grupo-original").value);
      if (!origen || !permitido(origen)) return;
      const i = origen.equipos.findIndex((e) => e.id === id);
      if (origen === destino) {
        origen.equipos[i] = equipo;
      } else {
        origen.equipos.splice(i, 1); // se cambió de salón
        destino.equipos.push(equipo);
      }
    } else {
      destino.equipos.push(equipo);
    }

    $("#dlg-video").close();
    guardar(id ? "Video actualizado." : `Video agregado a ${Almacen.nombreCorto(destino)}.`);
  });

  $$("[data-cerrar]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));


  /* ---------- Salones ---------- */
  function pintarSalones() {
    $("#tabla-salones").innerHTML = gruposOrdenados().map((g) => `
      <tr>
        <td><code>grupo${g.id}.html</code></td>
        <td style="white-space:nowrap"><strong>${esc(Almacen.nombreLargo(g))}</strong></td>
        <td class="descripcion">${esc(g.descripcion)}</td>
        <td style="white-space:nowrap"><span class="muestra" style="background:${esc(g.color)}"></span>${esc(g.color)}</td>
        <td>${g.equipos.length}</td>
        <td><button class="boton boton-chico" type="button" data-accion="editar-salon" data-grupo="${g.id}">Editar</button></td>
      </tr>`).join("");
  }

  function abrirSalon(g) {
    $("#salon-id").value = g.id;
    $("#salon-grado").value = g.grado;
    $("#salon-especialidad").value = g.especialidad;
    $("#salon-descripcion").value = g.descripcion;
    $("#salon-color").value = /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : "#0071e3";
    $("#lista-especialidades").innerHTML = [...new Set(datos.grupos.map((x) => x.especialidad))]
      .map((e) => `<option value="${esc(e)}">`).join("");
    $("#dlg-salon-titulo").textContent = `Editar ${Almacen.nombreLargo(g)}`;
    $("#dlg-salon").showModal();
  }

  $("#form-salon").addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (!esAdmin()) return;
    const g = grupoPorId($("#salon-id").value);
    const especialidad = $("#salon-especialidad").value.trim();
    if (!g || !especialidad) return;
    g.grado = Number($("#salon-grado").value);
    g.especialidad = especialidad;
    g.descripcion = $("#salon-descripcion").value.trim();
    g.color = $("#salon-color").value;
    $("#dlg-salon").close();
    guardar(`Se guardó ${Almacen.nombreLargo(g)}.`);
  });


  /* ---------- Licencias ---------- */
  function estadoLicencia(l) {
    if (!l.activa) return ["Desactivada", "estado-apagado"];
    if (Almacen.licenciaVencida(l)) return ["Vencida", "estado-vencido"];
    return ["Activa", "estado-activo"];
  }

  function pintarLicencias() {
    const filtro = $("#filtro-licencias").value;
    const lista = datos.licencias.filter((l) => !filtro || estadoLicencia(l)[0] === filtro);

    $("#tabla-licencias").innerHTML = lista.length
      ? lista.map((l) => {
          const [estado, clase] = estadoLicencia(l);
          return `
            <tr>
              <td style="white-space:nowrap"><code>${esc(l.prefijo)}-····-${esc(l.pista)}</code></td>
              <td style="white-space:nowrap">${esc(Almacen.textoAlcance(datos, l))}</td>
              <td>${l.nombre ? esc(l.nombre) : '<span class="ayuda">—</span>'}</td>
              <td style="white-space:nowrap">${l.vence ? esc(fechaCorta(l.vence)) : '<span class="ayuda">Sin fecha</span>'}</td>
              <td><span class="estado ${clase}">${estado}</span></td>
              <td>
                <div class="acciones">
                  <button class="boton boton-chico" type="button" data-accion="lic-activar" data-lic="${esc(l.id)}">${l.activa ? "Desactivar" : "Activar"}</button>
                  <button class="boton boton-chico boton-peligro" type="button" data-accion="lic-eliminar" data-lic="${esc(l.id)}">Eliminar</button>
                </div>
              </td>
            </tr>`;
        }).join("")
      : `<tr><td colspan="6" class="ayuda">${datos.licencias.length ? "No hay licencias con ese filtro." : "Todavía no hay licencias. Genera la primera con el botón de arriba."}</td></tr>`;
  }

  $("#filtro-licencias").addEventListener("change", pintarLicencias);


  function llenarAlcances() {
    const salones = gruposOrdenados();
    const grados = [...new Set(salones.map((g) => g.grado))].sort((a, b) => a - b);
    $("#lic-alcance").innerHTML = `
      <optgroup label="Un salón">
        ${salones.map((g) => `<option value="salon:${g.id}">${esc(Almacen.nombreLargo(g))}</option>`).join("")}
      </optgroup>
      <optgroup label="Un grado completo">
        ${grados.map((n) => `<option value="grado:${n}">Todo ${n}° (todos sus salones)</option>`).join("")}
      </optgroup>
      <optgroup label="Varias a la vez">
        <option value="todos:0">Una para cada salón (${salones.length} licencias)</option>
      </optgroup>`;
  }

  $("#btn-nueva-licencia").addEventListener("click", () => {
    $("#form-licencia").reset();
    llenarAlcances();
    $("#dlg-licencia").showModal();
  });

  $("#form-licencia").addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (!esAdmin()) return;
    const [tipoAlcance, valor] = $("#lic-alcance").value.split(":");
    const vence = $("#lic-vence").value;
    if (vence && new Date(vence + "T23:59:59") < new Date()) return aviso("La fecha de vencimiento ya pasó.", true);

    const cantidad = Math.min(50, Math.max(1, Math.round(Number($("#lic-cantidad").value) || 1)));
    const opciones = {
      tipo: "editar", // todas las licencias sirven para subir cortos
      nombre: $("#lic-nombre").value.trim(),
      vence,
    };
    const alcances = tipoAlcance === "todos"
      ? gruposOrdenados().map((g) => ({ tipo: "salon", grupo: g.id }))
      : [tipoAlcance === "grado" ? { tipo: "grado", grado: Number(valor) } : { tipo: "salon", grupo: Number(valor) }];

    const nuevas = [];
    alcances.forEach((alcance) => {
      for (let i = 0; i < cantidad; i++) {
        const r = Almacen.crearLicencia(datos, { ...opciones, alcance });
        datos.licencias.push(r.licencia);
        nuevas.push(r);
      }
    });

    $("#dlg-licencia").close();
    guardar(nuevas.length === 1 ? "Se generó 1 licencia." : `Se generaron ${nuevas.length} licencias.`);
    mostrarCodigos(nuevas);
  });

  function mostrarCodigos(nuevas) {
    ultimosCodigos = nuevas
      .map(({ codigo, licencia: l }) =>
        [codigo, Almacen.textoAlcance(datos, l), l.vence ? "Vence " + l.vence : "", l.nombre].filter(Boolean).join("  |  "))
      .join("\n");
    $("#lista-codigos").innerHTML = nuevas
      .map(({ codigo, licencia: l }) => `<li><code>${esc(codigo)}</code><span>${esc(Almacen.textoAlcance(datos, l))}</span></li>`)
      .join("");
    $("#dlg-codigos").showModal();
  }

  $("#btn-copiar-codigos").addEventListener("click", () => {
    if (!navigator.clipboard) return aviso("No se pudo copiar. Usa «Descargar .txt».", true);
    navigator.clipboard.writeText(ultimosCodigos).then(
      () => aviso("Licencias copiadas."),
      () => aviso("No se pudo copiar. Usa «Descargar .txt».", true)
    );
  });

  $("#btn-descargar-codigos").addEventListener("click", () => {
    descargar(`licencias-${hoy()}.txt`, `Licencias de ${datos.sitio.nombre}\n\n${ultimosCodigos}\n`, "text/plain");
  });

  // Al cerrar la ventana los códigos se borran de la página
  $("#dlg-codigos").addEventListener("close", (ev) => {
    if (ev.target.open) return; // se volvió a abrir con códigos nuevos
    $("#lista-codigos").innerHTML = "";
    ultimosCodigos = "";
  });


  /* ---------- Sitio y créditos ---------- */
  function llenarFormSitio() {
    const s = datos.sitio;
    $("#sitio-nombre").value = s.nombre;
    $("#sitio-escuela").value = s.escuela;
    $("#sitio-descripcion").value = s.descripcion;
    $("#sitio-autores").value = s.autores.join("\n");
    $("#sitio-materia").value = s.materia;
    $("#sitio-profesor").value = s.profesor;
    $("#admin-usuario").value = s.admin.usuario;
    $("#admin-clave").value = "";
    $("#admin-clave2").value = "";
  }

  $("#form-sitio").addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (!esAdmin()) return;
    const clave = $("#admin-clave").value;
    if (clave || $("#admin-clave2").value) {
      if (clave !== $("#admin-clave2").value) return aviso("Las contraseñas no coinciden.", true);
      if (clave.length < 6) return aviso("La contraseña debe tener al menos 6 caracteres.", true);
    }

    const s = datos.sitio;
    s.nombre = $("#sitio-nombre").value.trim() || s.nombre;
    s.escuela = $("#sitio-escuela").value.trim();
    s.descripcion = $("#sitio-descripcion").value.trim();
    s.autores = $("#sitio-autores").value.split("\n").map((n) => n.trim()).filter(Boolean);
    s.materia = $("#sitio-materia").value.trim();
    s.profesor = $("#sitio-profesor").value.trim();
    s.admin.usuario = $("#admin-usuario").value.trim() || s.admin.usuario;
    if (clave) s.admin.huella = Almacen.huella(clave); // solo se guarda la huella
    guardar(clave ? "Datos y contraseña guardados." : "Datos del sitio guardados.");
  });


  /* ---------- Publicar y respaldo ---------- */
  function descargar(nombre, contenido, tipo) {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    const enlace = Object.assign(document.createElement("a"), { href: url, download: nombre });
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $("#btn-datajs").addEventListener("click", () => {
    const contenido =
      `/* Datos del repositorio de videos.\n` +
      `   Generado desde el panel de administración el ${formatoFecha(new Date().toISOString())}. */\n\n` +
      `const DATOS_INICIALES = ${JSON.stringify(datos, null, 2)};\n`;
    descargar("data.js", contenido, "text/javascript");
    aviso("Se descargó data.js. Reemplaza con él el archivo js/data.js del proyecto.");
  });

  $("#btn-exportar").addEventListener("click", () => {
    descargar(`copia-repositorio-${hoy()}.json`, JSON.stringify(datos, null, 2), "application/json");
    aviso("Copia de seguridad descargada.");
  });

  $("#input-importar").addEventListener("change", async (ev) => {
    const archivo = ev.target.files[0];
    ev.target.value = "";
    if (!archivo || !esAdmin()) return;
    const noValido = () => aviso("Ese archivo no es una copia ni un archivo de cambios del repositorio.", true);

    let obj;
    try { obj = JSON.parse(await archivo.text()); } catch (e) { return noValido(); }

    if (obj && obj.tipo === "cambios-salon") return importarCambios(obj);
    if (!obj || typeof obj.sitio !== "object" || !Array.isArray(obj.grupos)) return noValido();
    if (!confirm("¿Reemplazar todos los datos actuales con los de la copia?")) return;
    datos = Almacen.normalizar(obj);
    guardar("Copia importada.");
  });

  // Archivo de cambios que manda un salón con su licencia "Ver y subir"
  function importarCambios(paquete) {
    const lic = datos.licencias.find((l) => l.id === paquete.licencia);
    if (!lic) return aviso("La licencia de ese archivo ya no existe en este panel.", true);

    // solo se aceptan los salones que cubre esa licencia
    const todos = Array.isArray(paquete.grupos) ? paquete.grupos.filter((pg) => pg && typeof pg === "object") : [];
    const aplicables = todos
      .map((pg) => ({ pg, g: grupoPorId(pg.id) }))
      .filter(({ pg, g }) => g && Almacen.licenciaCubre(lic, g) && Array.isArray(pg.equipos));
    if (!aplicables.length) return aviso("El archivo no trae cambios para los salones de su licencia.", true);

    const detalle = aplicables
      .map(({ pg, g }) => `• ${Almacen.nombreLargo(g)}: ${g.equipos.length} → ${pg.equipos.length} cortometrajes`)
      .join("\n");
    const fecha = paquete.fecha ? ` (${formatoFecha(paquete.fecha)})` : "";
    const ignorados = todos.length - aplicables.length;
    const advertencia =
      (Almacen.licenciaVigente(lic) ? "" : "\n\nOjo: esa licencia está desactivada o vencida.") +
      (ignorados ? `\n\nSe ignorarán ${ignorados} salón(es) que no son de esa licencia.` : "");
    if (!confirm(`Cambios enviados con la licencia de ${Almacen.textoAlcance(datos, lic)}${fecha}:\n\n${detalle}${advertencia}\n\nSe reemplazarán los cortometrajes de esos salones. ¿Continuar?`)) return;

    aplicables.forEach(({ pg, g }) => {
      g.equipos = pg.equipos.filter((e) => e && typeof e === "object").map(Almacen.normalizarEquipo);
    });
    guardar("Cambios importados. Recuerda descargar el nuevo data.js.");
  }

  $("#btn-restablecer").addEventListener("click", () => {
    if (!confirm("Se borrarán los cambios guardados en este navegador (incluidas las licencias que no hayas publicado) y se usarán los datos de js/data.js. ¿Continuar?")) return;
    Almacen.restablecer();
    mostrarVista();
    aviso("Se restablecieron los datos originales.");
  });


  /* ---------- Enviar cambios (modo licencia) ---------- */
  function pintarEnviar() {
    const borrador = leerBorrador();
    $("#estado-borrador").textContent = borrador
      ? `Tienes cambios sin enviar. Último cambio: ${formatoFecha(borrador.fecha)}.`
      : "Todavía no has hecho cambios.";
    $("#btn-enviar-cambios").disabled = !borrador;
    $("#btn-descartar").disabled = !borrador;
  }

  $("#btn-enviar-cambios").addEventListener("click", () => {
    if (esAdmin() || !modo) return;
    const para = Almacen.textoAlcance(datos, modo.licencia);
    const paquete = {
      tipo: "cambios-salon",
      licencia: modo.licencia.id,
      para,
      fecha: new Date().toISOString(),
      grupos: gruposOrdenados().map((g) => ({ id: g.id, salon: Almacen.nombreLargo(g), equipos: g.equipos })),
    };
    const nombre = Almacen.sinAcentos(para).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    descargar(`cambios-${nombre}-${hoy()}.json`, JSON.stringify(paquete, null, 2), "application/json");
    aviso("Archivo descargado. Entrégaselo al administrador.");
  });

  $("#btn-descartar").addEventListener("click", () => {
    if (!confirm("¿Borrar los cambios que no has enviado?")) return;
    try { localStorage.removeItem(claveBorrador()); } catch (e) {}
    mostrarVista();
    aviso("Se descartaron tus cambios.");
  });


  mostrarVista();
})();
