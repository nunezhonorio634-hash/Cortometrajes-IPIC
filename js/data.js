/* Datos del repositorio de videos.
   Estos son los datos de inicio. Desde admin.html se pueden editar; los cambios
   se guardan en el navegador y con "Descargar data.js" se genera este archivo
   actualizado para reemplazarlo.

   Video de cada equipo, cualquiera de estas formas:
     video: { src: "videos/equipo1.mp4" }              archivo dentro de la carpeta videos/
     video: { src: "videos/equipo1.mp4", poster: "img/portada.jpg" }
     video: { youtube: "ID_DEL_VIDEO" }                 lo que va después de watch?v=
*/

// Videos cortos de ejemplo mientras se suben los de cada equipo
const EJEMPLO_1 = "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4";
const EJEMPLO_2 = "https://test-videos.co.uk/vids/jellyfish/mp4/h264/360/Jellyfish_360_10s_1MB.mp4";
const EJEMPLO_3 = "https://test-videos.co.uk/vids/sintel/mp4/h264/360/Sintel_360_10s_1MB.mp4";
const EJEMPLO_4 = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

const DATOS_INICIALES = {
  sitio: {
    nombre: "Cortometrajes IPIC",
    escuela: "Nombre de tu escuela",
    descripcion: "Los cortometrajes de cada salón en un solo lugar.",
    materia: "Desarrollo Web",
    profesor: "Nombre del profesor(a)",
    autores: ["Tu nombre", "Nombre de tu compañero(a)"],
    // Contraseña inicial. Al cambiarla en el panel solo se guarda su huella, no la contraseña.
    admin: { usuario: "admin", clave: "admin123" },
    // true = para ver los cortometrajes hay que escribir una licencia
    pedirLicencia: false,
  },

  // Licencias generadas en el panel (solo se guarda la huella de cada código)
  licencias: [],

  grupos: [
    {
      id: 1,
      grado: 1,
      especialidad: "Programación",
      color: "#1d4e89",
      descripcion: "Primeros pasos en la programación: páginas web con HTML y CSS y lógica básica con JavaScript.",
      equipos: [
        {
          id: "g1e1",
          titulo: "Mi primera página web",
          descripcion: "Página personal hecha con HTML y CSS: presentación, pasatiempos y formulario de contacto.",
          integrantes: ["Ana López", "Carlos Méndez", "Diana Ruiz", "Jorge Salas"],
          video: { src: EJEMPLO_1 },
        },
        {
          id: "g1e2",
          titulo: "Calculadora en JavaScript",
          descripcion: "Calculadora con las cuatro operaciones, historial de resultados y diseño propio.",
          integrantes: ["Luis Torres", "María Fernández", "Pedro Ortiz"],
          video: { src: EJEMPLO_2 },
        },
        {
          id: "g1e3",
          titulo: "Adivina el número",
          descripcion: "Juego donde tienes diez intentos para adivinar un número del 1 al 100, con pistas de mayor o menor.",
          integrantes: ["Sofía Herrera", "Andrés Castillo", "Valeria Núñez", "Iván Rojas"],
          video: { src: EJEMPLO_3 },
        },
      ],
    },
    {
      id: 2,
      grado: 1,
      especialidad: "Ejecutivo",
      color: "#8c2f39",
      descripcion: "Bases del trabajo de oficina: atención al público, redacción y presentación profesional.",
      equipos: [
        {
          id: "g2e1",
          titulo: "Atención telefónica",
          descripcion: "Simulación de llamadas en una oficina: saludo, toma de recados y transferencia de llamadas.",
          integrantes: ["Camila Vega", "Diego Ramos", "Fernanda Cruz"],
          video: { src: EJEMPLO_4 },
        },
        {
          id: "g2e2",
          titulo: "Cómo redactar un oficio",
          descripcion: "Explicación paso a paso de las partes de un oficio y cómo darle formato correcto.",
          integrantes: ["Ximena Flores", "Ricardo Peña", "Paola Guzmán", "Emilio Soto"],
          video: { src: EJEMPLO_1 },
        },
        {
          id: "g2e3",
          titulo: "Imagen profesional",
          descripcion: "Recomendaciones de presentación personal y comportamiento en un ambiente de oficina.",
          integrantes: ["Natalia Ríos", "Óscar Medina", "Lucía Campos"],
          video: { src: EJEMPLO_2 },
        },
      ],
    },
    {
      id: 3,
      grado: 2,
      especialidad: "Programación",
      color: "#1d4e89",
      descripcion: "Aplicaciones web más completas: formularios, arreglos, objetos y almacenamiento en el navegador.",
      equipos: [
        {
          id: "g3e1",
          titulo: "Sistema de calificaciones",
          descripcion: "Captura de alumnos y materias con cálculo automático de promedios y alumnos en riesgo.",
          integrantes: ["Hugo Navarro", "Karla Ibarra", "Sergio León"],
          video: { src: EJEMPLO_3 },
        },
        {
          id: "g3e2",
          titulo: "Tienda en línea",
          descripcion: "Catálogo de productos con carrito de compras y total a pagar hecho con JavaScript.",
          integrantes: ["Alejandra Mora", "Raúl Aguilar", "Daniela Paredes", "Tomás Lara"],
          video: { src: EJEMPLO_4 },
        },
        {
          id: "g3e3",
          titulo: "Agenda de contactos",
          descripcion: "Altas, bajas, cambios y búsqueda de contactos que se quedan guardados en el navegador.",
          integrantes: ["Gabriel Silva", "Mónica Reyes", "Arturo Vargas"],
          video: { src: EJEMPLO_1 },
        },
      ],
    },
    {
      id: 4,
      grado: 2,
      especialidad: "Ejecutivo",
      color: "#8c2f39",
      descripcion: "Organización de la oficina: archivo, agenda y planeación de reuniones.",
      equipos: [
        {
          id: "g4e1",
          titulo: "Archivo y control de documentos",
          descripcion: "Cómo clasificar documentos por orden alfabético, numérico y por asunto.",
          integrantes: ["Elena Castro", "Rodrigo Mejía", "Patricia Luna"],
          video: { src: EJEMPLO_2 },
        },
        {
          id: "g4e2",
          titulo: "Organización de una junta",
          descripcion: "Planeación de una reunión de trabajo: invitaciones, orden del día y minuta.",
          integrantes: ["Manuel Ortega", "Isabel Domínguez", "Fabián Romero", "Regina Cortés"],
          video: { src: EJEMPLO_3 },
        },
        {
          id: "g4e3",
          titulo: "Agenda electrónica",
          descripcion: "Uso de un calendario digital para programar citas, recordatorios y reuniones del jefe.",
          integrantes: ["Adriana Santos", "Martín Gil", "Claudia Robles"],
          video: { src: EJEMPLO_4 },
        },
      ],
    },
    {
      id: 5,
      grado: 3,
      especialidad: "Programación",
      color: "#1d4e89",
      descripcion: "Proyectos finales: sistemas para negocios, consumo de APIs y videojuegos.",
      equipos: [
        {
          id: "g5e1",
          titulo: "Control de inventario",
          descripcion: "Sistema para registrar entradas, salidas y existencias de una papelería.",
          integrantes: ["Javier Morales", "Andrea Pineda", "Esteban Fuentes"],
          video: { src: EJEMPLO_1 },
        },
        {
          id: "g5e2",
          titulo: "App del clima",
          descripcion: "Consulta el clima de cualquier ciudad usando una API pública y muestra el pronóstico.",
          integrantes: ["Renata Acosta", "Mauricio Delgado", "Brenda Solís", "Kevin Ponce"],
          video: { src: EJEMPLO_2 },
        },
        {
          id: "g5e3",
          titulo: "Videojuego de naves",
          descripcion: "Juego hecho con canvas: niveles, enemigos y tabla de mejores puntuaciones.",
          integrantes: ["Alan Cervantes", "Mariana Espinoza", "Samuel Bravo"],
          video: { src: EJEMPLO_3 },
        },
      ],
    },
    {
      id: 6,
      grado: 3,
      especialidad: "Ejecutivo",
      color: "#8c2f39",
      descripcion: "Práctica profesional: recepción, correspondencia comercial y preparación para el trabajo.",
      equipos: [
        {
          id: "g6e1",
          titulo: "Recepción de visitantes",
          descripcion: "Protocolo para recibir, registrar y atender a las personas que llegan a una empresa.",
          integrantes: ["Daniel Ávila", "Carolina Mendoza", "Rubén Escobar"],
          video: { src: EJEMPLO_4 },
        },
        {
          id: "g6e2",
          titulo: "Correspondencia comercial",
          descripcion: "Cartas, memorándums y circulares: para qué sirve cada uno y cómo se redactan.",
          integrantes: ["Verónica Lozano", "Pablo Sandoval", "Jimena Cabrera", "Ernesto Rivas"],
          video: { src: EJEMPLO_1 },
        },
        {
          id: "g6e3",
          titulo: "Entrevista de trabajo",
          descripcion: "Simulación de una entrevista y consejos para preparar el currículum.",
          integrantes: ["Alicia Figueroa", "Leonardo Quintero", "Teresa Molina"],
          video: { src: EJEMPLO_2 },
        },
      ],
    },
  ],
};
