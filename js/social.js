/* Vistas, "me gusta", comentarios, respuestas e historial de cada corto.

   Funciona de dos formas:
   - EN LÍNEA: si js/firebase-config.js tiene los datos de un proyecto de Firebase,
     las vistas, los me gusta y los comentarios se guardan en Firestore y TODOS
     los ven (se actualizan solos, sin recargar).
   - LOCAL: si no hay configuración, todo se guarda en el navegador (localStorage)
     y cada persona ve solo lo suyo.

   Lo que es de cada persona (su nombre, su historial, a qué le dio me gusta)
   siempre se guarda en su navegador. */
const Social = (function () {
  "use strict";

  const CLAVE = "cortos-social";
  const LIMITE_HISTORIAL = 12;
  const VERSION_FIREBASE = "10.12.2";

  /* ======================= Datos de esta persona (navegador) ======================= */
  function leer() {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) {}
    const objeto = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
    return {
      nombre: typeof d.nombre === "string" ? d.nombre : "",
      historial: Array.isArray(d.historial) ? d.historial : [],
      reacciones: objeto(d.reacciones),                          // { idCorto: 1 | -1 }
      misLikes: Array.isArray(d.misLikes) ? d.misLikes : [],     // ids de comentarios en línea con mi me gusta
      // solo se usan en modo local:
      vistas: objeto(d.vistas),
      comentarios: objeto(d.comentarios),
    };
  }

  let estado = leer();

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) {}
  }

  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // Avisa a la página que algo cambió (se agrupan varios cambios seguidos en uno solo)
  let avisoPendiente = false;
  function avisar() {
    if (avisoPendiente) return;
    avisoPendiente = true;
    setTimeout(() => {
      avisoPendiente = false;
      document.dispatchEvent(new Event("social"));
    }, 0);
  }


  /* ======================= Conexión con Firebase ======================= */
  const config = window.FIREBASE_CONFIG || {};
  const enLinea = Boolean(config.apiKey && config.projectId);

  let db = null;
  let FV = null;          // firebase.firestore.FieldValue
  let uid = null;         // usuario anónimo de este navegador
  let conexion = enLinea ? "conectando" : "local"; // local | conectando | en-linea | error
  const remoto = { cortos: {}, comentarios: [], listo: false };
  const cola = [];        // acciones que esperan a que termine de conectar

  const cuandoListo = (fn) => (uid ? fn() : cola.push(fn));

  function cargarScript(src) {
    return new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = () => mal(new Error("No se pudo cargar " + src));
      document.head.appendChild(s);
    });
  }

  function errorRemoto(error) {
    console.warn("Firebase:", error);
    conexion = "error";
    avisar();
  }

  const fechaTexto = (f) =>
    f && typeof f.toDate === "function" ? f.toDate().toISOString() : typeof f === "string" ? f : new Date().toISOString();

  async function conectar() {
    try {
      if (!window.firebase) {
        for (const parte of ["app", "auth", "firestore"]) {
          await cargarScript(`https://www.gstatic.com/firebasejs/${VERSION_FIREBASE}/firebase-${parte}-compat.js`);
        }
      }
      if (!firebase.apps.length) firebase.initializeApp(config);
      db = firebase.firestore();
      FV = firebase.firestore.FieldValue;

      // Contadores de todos los cortos (vistas, me gusta, no me gusta)
      db.collection("cortos").onSnapshot((snap) => {
        const cortos = {};
        snap.docs.forEach((d) => (cortos[d.id] = d.data()));
        remoto.cortos = cortos;
        avisar();
      }, errorRemoto);

      // Todos los comentarios (se actualizan solos cuando alguien comenta)
      db.collection("comentarios").onSnapshot((snap) => {
        remoto.comentarios = snap.docs.map((d) => {
          const x = d.data({ serverTimestamps: "estimate" });
          return {
            id: d.id,
            video: x.video,
            padre: x.padre || null,
            autor: x.autor || "Sin nombre",
            texto: x.texto || "",
            fecha: fechaTexto(x.fecha),
            likes: Math.max(0, x.likes || 0),
            editado: Boolean(x.editado),
            uid: x.uid,
          };
        });
        remoto.listo = true;
        avisar();
      }, errorRemoto);

      // Cada navegador entra como usuario anónimo para poder escribir
      const credencial = await firebase.auth().signInAnonymously();
      uid = credencial.user.uid;
      if (conexion !== "error") conexion = "en-linea";
      cola.splice(0).forEach((fn) => fn());
      avisar();
    } catch (e) {
      errorRemoto(e);
    }
  }

  if (enLinea) conectar();

  const contador = (id, campo) => Math.max(0, (remoto.cortos[id] && remoto.cortos[id][campo]) || 0);

  // Suma (o resta) a los contadores de un corto; crea el documento si no existe
  function sumarContadores(id, cambios) {
    const datos = {};
    Object.entries(cambios).forEach(([k, v]) => { if (v) datos[k] = FV.increment(v); });
    if (Object.keys(datos).length) db.collection("cortos").doc(id).set(datos, { merge: true }).catch(errorRemoto);
  }


  /* ======================= Vistas e historial ======================= */
  const vistas = (id) => (enLinea ? contador(id, "vistas") : estado.vistas[id] || 0);

  // Cuenta una vista por corto en cada sesión del navegador (recargar no suma otra)
  function sumarVista(id) {
    const marca = "vista-" + id;
    try {
      if (sessionStorage.getItem(marca)) return;
      sessionStorage.setItem(marca, "1");
    } catch (e) {}

    estado.historial = [id, ...estado.historial.filter((v) => v !== id)].slice(0, LIMITE_HISTORIAL);
    if (enLinea) {
      cuandoListo(() => sumarContadores(id, { vistas: 1 }));
    } else {
      estado.vistas[id] = (estado.vistas[id] || 0) + 1;
    }
    guardar();
  }

  const historial = () => [...estado.historial];

  function borrarHistorial() {
    estado.historial = [];
    guardar();
  }


  /* ======================= Me gusta del corto ======================= */
  const reaccion = (id) => estado.reacciones[id] || 0; // la mía: 1, -1 o 0

  // Total de me gusta (en modo local solo existe el tuyo)
  const totalLikes = (id) => (enLinea ? contador(id, "likes") : reaccion(id) === 1 ? 1 : 0);

  // Si vuelves a tocar el mismo botón se quita
  function reaccionar(id, valor) {
    if (enLinea && !uid) return reaccion(id);
    const antes = reaccion(id);
    const despues = antes === valor ? 0 : valor;
    if (despues) estado.reacciones[id] = despues;
    else delete estado.reacciones[id];
    guardar();

    if (enLinea) {
      sumarContadores(id, {
        likes: (despues === 1) - (antes === 1),
        dislikes: (despues === -1) - (antes === -1),
      });
    }
    avisar();
    return despues;
  }


  /* ======================= Nombre real y palabras no permitidas ======================= */
  const sinAcentos = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  // Nombres que no cuentan como nombre real
  const NOMBRES_FALSOS = [
    "anonimo", "anonima", "anonymous", "anon", "nadie", "desconocido", "desconocida", "usuario", "user",
    "admin", "administrador", "profe", "profesor", "maestro", "prueba", "test", "hola", "nombre", "apellido",
    "asdf", "qwerty", "xxx", "jaja", "jeje", "lol", "yo", "tu", "alguien", "fulano", "mengano", "sutano",
  ];

  // Groserías comunes (se buscan sin acentos y como palabra)
  const GROSERIAS = [
    "puto", "puta", "putos", "putas", "pendejo", "pendeja", "pendejos", "verga", "vergas", "chinga", "chingar",
    "chingada", "chingado", "chingue", "culero", "culera", "mierda", "cabron", "cabrona", "idiota", "estupido",
    "estupida", "imbecil", "pinche", "pinches", "joto", "marica", "maricon", "zorra", "perra", "naco", "naca",
    "mamon", "mamona", "ojete", "culo", "pito", "panocha", "nalgas", "sexo", "porno", "fuck", "shit", "bitch",
  ];

  const palabras = (s) => sinAcentos(s).split(/[^a-zñ]+/).filter(Boolean);
  const tieneGroseria = (s) => palabras(s).some((w) => GROSERIAS.includes(w));

  // "ana  lópez" → "Ana López"
  const ordenarNombre = (s) =>
    String(s || "").trim().replace(/\s+/g, " ").toLowerCase()
      .replace(/(^|\s)(\p{L})/gu, (_, espacio, letra) => espacio + letra.toUpperCase());

  // Devuelve el problema del nombre, o "" si está bien
  function validarNombre(nombre) {
    const n = ordenarNombre(nombre);
    if (!n) return "Escribe tu nombre para comentar.";
    if (n.length > 40) return "Tu nombre es muy largo (máximo 40 letras).";
    if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/.test(n)) return "Tu nombre solo puede tener letras (sin números ni símbolos).";
    const partes = n.split(" ");
    if (partes.length < 2) return "Escribe tu nombre y tu apellido.";
    if (partes.length > 4) return "Escribe solo tu nombre y apellidos.";
    if (partes.some((p) => p.length < 2)) return "Escribe tu nombre y apellido completos, sin iniciales.";
    if (partes.some((p) => !/[aeiouáéíóúü]/i.test(p))) return "Ese no parece un nombre real.";
    if (/(.)\1\1/i.test(n)) return "Ese no parece un nombre real.";
    if (palabras(n).some((w) => NOMBRES_FALSOS.includes(w))) return "No se permite comentar como anónimo. Usa tu nombre real.";
    if (tieneGroseria(n)) return "Ese nombre no está permitido.";
    return "";
  }

  function validarTexto(texto) {
    const t = String(texto || "").trim();
    if (!t) return "Escribe tu comentario.";
    if (t.length > 1000) return "El comentario es muy largo (máximo 1000 letras).";
    if (tieneGroseria(t)) return "Tu comentario tiene palabras no permitidas. Escríbelo de otra forma.";
    if (/(.)\1{9,}/.test(t)) return "Tu comentario parece spam.";
    return "";
  }


  /* ======================= Comentarios ======================= */
  const contar = (lista) => lista.reduce((n, c) => n + 1 + contar(c.respuestas || []), 0);

  // Modo en línea: los comentarios vienen en una lista y aquí se arma el árbol de respuestas
  function arbolRemoto(id) {
    const porId = new Map();
    remoto.comentarios
      .filter((c) => c.video === id)
      .forEach((c) => porId.set(c.id, { ...c, yoLike: estado.misLikes.includes(c.id), respuestas: [] }));
    const raiz = [];
    porId.forEach((c) => {
      if (!c.padre) raiz.push(c);
      else if (porId.has(c.padre)) porId.get(c.padre).respuestas.push(c);
      // si borraron el comentario de arriba, sus respuestas ya no se muestran
    });
    return raiz;
  }

  const comentarios = (id) => (enLinea ? arbolRemoto(id) : estado.comentarios[id] || []);
  const totalComentarios = (id) => contar(comentarios(id));

  // Busca un comentario (o respuesta) por su id y devuelve también la lista donde está
  function buscar(lista, cid) {
    for (const c of lista) {
      if (c.id === cid) return { comentario: c, lista };
      const r = buscar(c.respuestas || [], cid);
      if (r) return r;
    }
    return null;
  }

  // ¿Lo escribió esta persona? (solo así puede editarlo o borrarlo)
  const esMio = (c) => (enLinea ? Boolean(uid) && c.uid === uid : true);

  function comentar(id, { autor, texto, padre = null }) {
    autor = ordenarNombre(autor);
    texto = String(texto || "").trim();
    if (validarNombre(autor) || validarTexto(texto)) return null;
    if (enLinea && !uid) return null;

    estado.nombre = autor;
    guardar();

    if (enLinea) {
      if (padre && !remoto.comentarios.some((c) => c.id === padre)) return null;
      const ref = db.collection("comentarios").doc();
      ref.set({
        video: id,
        padre: padre || null,
        autor,
        texto,
        fecha: FV.serverTimestamp(),
        likes: 0,
        editado: false,
        uid,
      }).catch(errorRemoto);
      return { id: ref.id };
    }

    const nuevo = { id: nuevoId(), autor, texto, fecha: new Date().toISOString(), likes: 0, yoLike: false, respuestas: [] };
    if (!estado.comentarios[id]) estado.comentarios[id] = [];
    if (padre) {
      const r = buscar(estado.comentarios[id], padre);
      if (!r) return null;
      r.comentario.respuestas.push(nuevo);
    } else {
      estado.comentarios[id].unshift(nuevo);
    }
    guardar();
    return nuevo;
  }

  function likeComentario(id, cid) {
    if (enLinea) {
      if (!uid) return null;
      const yaLeDi = estado.misLikes.includes(cid);
      estado.misLikes = yaLeDi ? estado.misLikes.filter((x) => x !== cid) : [...estado.misLikes, cid];
      guardar();
      db.collection("comentarios").doc(cid).update({ likes: FV.increment(yaLeDi ? -1 : 1) }).catch(errorRemoto);
      return true;
    }

    const r = buscar(comentarios(id), cid);
    if (!r) return null;
    const c = r.comentario;
    c.yoLike = !c.yoLike;
    c.likes = Math.max(0, (c.likes || 0) + (c.yoLike ? 1 : -1));
    guardar();
    return c;
  }

  function editarComentario(id, cid, texto) {
    texto = String(texto || "").trim();
    if (validarTexto(texto)) return null;

    if (enLinea) {
      const c = remoto.comentarios.find((x) => x.id === cid);
      if (!c || !esMio(c)) return null;
      db.collection("comentarios").doc(cid).update({ texto, editado: true }).catch(errorRemoto);
      return true;
    }

    const r = buscar(comentarios(id), cid);
    if (!r) return null;
    r.comentario.texto = texto;
    r.comentario.editado = true;
    guardar();
    return r.comentario;
  }

  function borrarComentario(id, cid) {
    if (enLinea) {
      const c = remoto.comentarios.find((x) => x.id === cid);
      if (!c || !esMio(c)) return false;
      // se borra el comentario y las respuestas propias que tenga abajo
      const borrar = [cid];
      for (let i = 0; i < borrar.length; i++) {
        remoto.comentarios
          .filter((x) => x.padre === borrar[i] && esMio(x))
          .forEach((x) => borrar.push(x.id));
      }
      borrar.forEach((x) => db.collection("comentarios").doc(x).delete().catch(errorRemoto));
      return true;
    }

    const r = buscar(comentarios(id), cid);
    if (!r) return false;
    r.lista.splice(r.lista.indexOf(r.comentario), 1);
    guardar();
    return true;
  }


  /* ======================= Otros ======================= */
  const nombre = () => estado.nombre;

  // Para mostrar en la página si los comentarios son compartidos o solo de este navegador
  const modo = () => conexion;
  const puedeEscribir = () => !enLinea || Boolean(uid);

  function haceCuanto(fecha) {
    const s = Math.max(0, (Date.now() - new Date(fecha)) / 1000);
    const pasos = [
      [60, "segundo", "segundos", 1],
      [3600, "minuto", "minutos", 60],
      [86400, "hora", "horas", 3600],
      [604800, "día", "días", 86400],
      [2629800, "semana", "semanas", 604800],
      [31557600, "mes", "meses", 2629800],
      [Infinity, "año", "años", 31557600],
    ];
    if (s < 10) return "justo ahora";
    for (const [limite, uno, varios, div] of pasos) {
      if (s < limite) {
        const n = Math.floor(s / div);
        return `hace ${n} ${n === 1 ? uno : varios}`;
      }
    }
    return "";
  }

  // 1234 → "1.2 mil"
  function compacto(n) {
    if (n < 1000) return String(n);
    if (n < 1e6) return (n / 1e3).toFixed(n < 1e4 ? 1 : 0).replace(".0", "") + " mil";
    return (n / 1e6).toFixed(1).replace(".0", "") + " M";
  }

  // Si cambia algo en otra pestaña de este navegador, se vuelven a leer los datos
  window.addEventListener("storage", (ev) => {
    if (ev.key === CLAVE) {
      estado = leer();
      avisar();
    }
  });

  return {
    vistas, sumarVista, historial, borrarHistorial,
    reaccion, reaccionar, totalLikes,
    comentarios, totalComentarios, comentar, likeComentario, editarComentario, borrarComentario, esMio,
    nombre, validarNombre, validarTexto, modo, puedeEscribir, haceCuanto, compacto,
  };
})();
