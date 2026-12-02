/* Funciones compartidas por el sitio y el panel de administración.
   Si el panel guardó cambios en este navegador se usan esos datos;
   si no, los de js/data.js. */
const Almacen = (function () {
  const CLAVE = "repositorio-datos";
  const ORDINALES = ["", "Primero", "Segundo", "Tercero", "Cuarto", "Quinto", "Sexto"];

  const copiar = (obj) => JSON.parse(JSON.stringify(obj));

  const escapar = (texto) =>
    String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // Para buscar sin importar acentos ni mayúsculas
  const sinAcentos = (texto) => String(texto).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  let contador = 0;
  const nuevoId = () => "e" + Date.now().toString(36) + (contador++).toString(36);


  /* ----- Huella (SHA-256) -----
     La contraseña y las licencias no se guardan tal cual, solo su "huella".
     Así, aunque alguien abra data.js, no puede leer los códigos. */
  const H0 = [];
  const K = [];

  // Las constantes de SHA-256 salen de las raíces de los primeros números primos
  (function calcularConstantes() {
    const fraccion = (x) => ((x - Math.floor(x)) * 0x100000000) | 0;
    for (let n = 2; K.length < 64; n++) {
      let esPrimo = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) { esPrimo = false; break; }
      if (!esPrimo) continue;
      if (H0.length < 8) H0.push(fraccion(Math.sqrt(n)));
      K.push(fraccion(Math.cbrt(n)));
    }
  })();

  const rotar = (x, n) => (x >>> n) | (x << (32 - n));

  function sha256(texto) {
    const bytes = Array.from(new TextEncoder().encode(texto));
    const bits = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const alto = Math.floor(bits / 0x100000000);
    for (let i = 3; i >= 0; i--) bytes.push((alto >>> (i * 8)) & 0xff);
    for (let i = 3; i >= 0; i--) bytes.push((bits >>> (i * 8)) & 0xff);

    const h = H0.slice();
    const w = new Array(64);
    for (let inicio = 0; inicio < bytes.length; inicio += 64) {
      for (let i = 0; i < 16; i++) {
        const j = inicio + i * 4;
        w[i] = (bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3];
      }
      for (let i = 16; i < 64; i++) {
        const s0 = rotar(w[i - 15], 7) ^ rotar(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotar(w[i - 2], 17) ^ rotar(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (rotar(e, 6) ^ rotar(e, 11) ^ rotar(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rotar(a, 2) ^ rotar(a, 13) ^ rotar(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, hh].forEach((valor, i) => (h[i] = (h[i] + valor) | 0));
    }
    return h.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
  }

  const huella = (texto) => sha256("repositorio-videos|" + texto);


  /* ----- Cargar y guardar ----- */
  function normalizarEquipo(e) {
    e.id = e.id || nuevoId();
    e.titulo = String(e.titulo || "Sin título");
    e.descripcion = String(e.descripcion || "");
    e.integrantes = Array.isArray(e.integrantes) ? e.integrantes.map(String) : [];
    e.video = e.video && typeof e.video === "object" ? e.video : {};
    return e;
  }

  // Revisa que los datos tengan la forma correcta y rellena lo que falte
  function normalizar(d) {
    const base = copiar(DATOS_INICIALES);
    if (!d || typeof d !== "object" || !Array.isArray(d.grupos)) d = base;

    d.sitio = { ...base.sitio, ...(d.sitio || {}) };
    d.sitio.admin = { ...base.sitio.admin, ...(d.sitio.admin || {}) };
    if (!d.sitio.admin.huella && d.sitio.admin.clave) d.sitio.admin.huella = huella(d.sitio.admin.clave);
    delete d.sitio.admin.clave;
    d.sitio.pedirLicencia = Boolean(d.sitio.pedirLicencia);
    if (!Array.isArray(d.sitio.autores)) d.sitio.autores = [];

    d.grupos.forEach((g) => {
      g.id = Number(g.id);
      g.grado = Number(g.grado) || 1;
      g.especialidad = g.especialidad || "Sin especialidad";
      g.color = g.color || "#1d4e89";
      g.descripcion = g.descripcion || "";
      g.equipos = Array.isArray(g.equipos) ? g.equipos.filter((e) => e && typeof e === "object").map(normalizarEquipo) : [];
    });

    d.licencias = Array.isArray(d.licencias) ? d.licencias.filter((l) => l && l.huella) : [];
    d.licencias.forEach((l) => {
      const a = l.alcance || {};
      l.alcance = a.tipo === "grado" ? { tipo: "grado", grado: Number(a.grado) } : { tipo: "salon", grupo: Number(a.grupo) };
      l.id = l.id || nuevoId();
      l.tipo = l.tipo === "editar" ? "editar" : "ver";
      l.activa = l.activa !== false;
      l.nombre = l.nombre || "";
      l.vence = l.vence || "";
      l.prefijo = l.prefijo || "";
      l.pista = l.pista || "";
    });
    return d;
  }

  function cargar() {
    try {
      const guardado = localStorage.getItem(CLAVE);
      if (guardado) return normalizar(JSON.parse(guardado));
    } catch (e) {
      /* si no hay acceso a localStorage se usan los datos originales */
    }
    return normalizar(copiar(DATOS_INICIALES));
  }

  function guardar(datos) {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
  }

  function restablecer() {
    try { localStorage.removeItem(CLAVE); } catch (e) {}
    return cargar();
  }

  function hayCambios() {
    try { return localStorage.getItem(CLAVE) !== null; } catch (e) { return false; }
  }

  const ordinal = (g) => ORDINALES[g.grado] || g.grado + "°";
  const nombreCorto = (g) => `${g.grado}° ${g.especialidad}`;
  const nombreLargo = (g) => `${ordinal(g)} de ${g.especialidad}`;


  /* ----- Licencias -----
     Una licencia es para un salón ({tipo:"salon", grupo:1}) o para un grado
     completo ({tipo:"grado", grado:1}). "ver" deja ver los cortometrajes;
     "editar" además deja entrar al panel a subir los de sus salones. */
  const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0, O, 1 ni I para no confundirlos
  const normalizarCodigo = (texto) => String(texto).toUpperCase().replace(/[^A-Z0-9]/g, "");

  function aleatorio(cantidad) {
    const numeros = new Uint32Array(cantidad);
    crypto.getRandomValues(numeros);
    return Array.from(numeros, (n) => ALFABETO[n % ALFABETO.length]).join("");
  }

  function prefijoAlcance(datos, alcance) {
    if (alcance.tipo === "grado") return "G" + alcance.grado;
    const g = datos.grupos.find((x) => x.id === alcance.grupo);
    if (!g) return "SAL";
    const letras = sinAcentos(g.especialidad).replace(/[^a-z]/g, "").slice(0, 3).toUpperCase();
    return g.grado + (letras || "SAL");
  }

  function crearLicencia(datos, { alcance, tipo, nombre, vence }) {
    const prefijo = prefijoAlcance(datos, alcance);
    let codigo, h;
    do {
      codigo = `${prefijo}-${aleatorio(4)}-${aleatorio(4)}`;
      h = huella(normalizarCodigo(codigo));
    } while (datos.licencias.some((l) => l.huella === h));

    return {
      codigo, // solo se muestra una vez; lo que se guarda es la huella
      licencia: {
        id: nuevoId(),
        huella: h,
        prefijo,
        pista: codigo.slice(-4),
        alcance,
        tipo: tipo === "editar" ? "editar" : "ver",
        nombre: nombre || "",
        vence: vence || "",
        activa: true,
        creada: new Date().toISOString(),
      },
    };
  }

  const licenciaVencida = (l) => Boolean(l.vence) && new Date() > new Date(l.vence + "T23:59:59");
  const licenciaVigente = (l) => l.activa && !licenciaVencida(l);
  const licenciaCubre = (l, g) => (l.alcance.tipo === "salon" ? l.alcance.grupo === g.id : l.alcance.grado === g.grado);

  function textoAlcance(datos, l) {
    if (l.alcance.tipo === "grado") return `Todo ${l.alcance.grado}°`;
    const g = datos.grupos.find((x) => x.id === l.alcance.grupo);
    return g ? nombreLargo(g) : "Salón que ya no existe";
  }

  function buscarLicencia(datos, codigo) {
    const limpio = normalizarCodigo(codigo);
    if (!limpio) return { error: "Escribe la licencia." };
    const l = datos.licencias.find((x) => x.huella === huella(limpio));
    if (!l) return { error: "Esa licencia no existe. Revisa que esté bien escrita." };
    if (!l.activa) return { error: "Esa licencia fue desactivada." };
    if (licenciaVencida(l)) return { error: "Esa licencia ya venció." };
    return { licencia: l };
  }


  /* ----- Videos ----- */
  function idYoutube(texto) {
    texto = String(texto).trim();
    if (/^[\w-]{11}$/.test(texto)) return texto;
    const m = texto.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    return m ? m[1] : null;
  }

  function videoDesdeTexto(texto, portada = "") {
    texto = String(texto).trim();
    portada = String(portada).trim();
    if (!texto) return {};
    const yt = idYoutube(texto);
    if (yt) return { youtube: yt };
    return portada ? { src: texto, poster: portada } : { src: texto };
  }

  const textoDesdeVideo = (v) => (v.youtube ? `https://www.youtube.com/watch?v=${v.youtube}` : v.src || "");
  const tieneVideo = (v) => Boolean(v && (v.youtube || v.src));

  function tipoVideo(v) {
    if (v.youtube) return "YouTube";
    if (!v.src) return "Sin video";
    return /^https?:/i.test(v.src) ? "Enlace" : "Archivo";
  }

  function htmlVideo(v, titulo) {
    if (v && v.youtube) {
      return `<div class="marco-video"><iframe src="https://www.youtube-nocookie.com/embed/${escapar(v.youtube)}"
        title="${escapar(titulo)}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
    }
    if (v && v.src) {
      // Sin portada se cargan solo los datos del video y se muestra el segundo 1 como vista previa
      const atributos = v.poster ? `preload="none" poster="${escapar(v.poster)}"` : `preload="metadata"`;
      const src = v.poster || v.src.startsWith("blob:") || v.src.includes("#") ? v.src : v.src + "#t=1";
      return `<div class="marco-video"><video controls playsinline ${atributos} src="${escapar(src)}">Tu navegador no puede reproducir este video.</video></div>`;
    }
    return `<div class="marco-video marco-vacio"><span>Video pendiente</span></div>`;
  }

  // Imagen chica del video: portada, imagen de YouTube o el segundo 1 del .mp4
  function htmlMiniatura(v) {
    if (v && v.poster) return `<img src="${escapar(v.poster)}" alt="" loading="lazy">`;
    if (v && v.youtube) return `<img src="https://i.ytimg.com/vi/${escapar(v.youtube)}/mqdefault.jpg" alt="" loading="lazy">`;
    if (v && v.src) {
      const src = v.src.startsWith("blob:") || v.src.includes("#") ? v.src : v.src + "#t=1";
      return `<video preload="metadata" muted playsinline tabindex="-1" aria-hidden="true" src="${escapar(src)}"></video>`;
    }
    return `<span class="mini-vacia">Video pendiente</span>`;
  }

  return {
    cargar, guardar, restablecer, hayCambios, normalizar, normalizarEquipo, nuevoId,
    escapar, sinAcentos, ordinal, nombreCorto, nombreLargo, huella, sha256,
    crearLicencia, buscarLicencia, licenciaVencida, licenciaVigente, licenciaCubre, textoAlcance,
    idYoutube, videoDesdeTexto, textoDesdeVideo, tieneVideo, tipoVideo, htmlVideo, htmlMiniatura,
  };
})();
