# Cortometrajes IPIC

Proyecto hecho con HTML, CSS y JavaScript, sin librerías.

## Archivos

```
index.html               Inicio: menú, título, descripción, carrusel de videos al azar, salones, buscador y créditos
grupo1.html … grupo6.html  Una página por salón (cada una tiene data-grupo="N")
video.html               Página de cada corto: video, me gusta, comentarios y siguientes (video.html?v=g1e1)
especialidad.html        «Ver todos»: cortos de una especialidad
admin.html               Panel de administración
css/styles.css           Estilos del sitio (modo claro y oscuro, versión para celular)
css/admin.css            Estilos del panel
js/data.js               Datos: salones, equipos, videos, integrantes, créditos y licencias
js/almacen.js            Funciones compartidas: cargar/guardar datos, licencias y mostrar videos
js/firebase-config.js    Datos de tu proyecto de Firebase (vacío = modo local)
js/social.js             Vistas, me gusta, comentarios, respuestas e historial (Firebase o local)
firestore.rules          Reglas de seguridad para copiar en Firebase
js/main.js               Lógica del sitio
js/admin.js              Lógica del panel
```

## Salones

| Página      | Salón                   |
|-------------|-------------------------|
| grupo1.html | Primero de Programación |
| grupo2.html | Primero de Ejecutivo    |
| grupo3.html | Segundo de Programación |
| grupo4.html | Segundo de Ejecutivo    |
| grupo5.html | Tercero de Programación |
| grupo6.html | Tercero de Ejecutivo    |

Se pueden cambiar desde el panel (Salones) o en `js/data.js`.

## Panel de administración

Entra a `admin.html` (también hay un enlace en el menú y en el pie de página).

Botón **Administrador** del menú.

- Usuario: `admin`
- Contraseña: `admin123` (cámbiala en **Sitio y créditos**)

Desde el panel puedes:

- **Videos:** agregar, editar, eliminar y cambiar el orden de los equipos de cada salón. El video puede ser
  un enlace de YouTube, un enlace a un `.mp4` o un archivo de la carpeta `videos/`.
- **Salones:** cambiar el grado, la especialidad, la descripción y el color.
- **Licencias:** generar códigos para que un salón o un grado completo entre (ver abajo).
- **Sitio y créditos:** nombre del sitio, escuela, descripción, autores, materia, profesor y contraseña.
- **Resumen:** ver qué equipos no tienen video o integrantes.
- **Publicar y respaldo:** descargar el `data.js` actualizado, exportar o importar una copia y restablecer.

### Importante

El sitio no tiene servidor, así que los cambios del panel se guardan **en el navegador** donde los hiciste.
Para que todos los vean: **Publicar y respaldo → Descargar data.js** y reemplaza `js/data.js` con ese archivo.

El usuario y la contraseña se revisan con JavaScript en el navegador, así que sirven para un proyecto escolar,
pero no son seguridad real.

## Licencias

Ver los cortos **no necesita licencia**: cualquiera puede verlos. Las licencias son para que cada salón
**suba** sus cortos.

En **Licencias → Generar licencias** (entrando con el botón **Administrador**) se crean códigos como
`1PRO-7KQM-XC4D` (para un salón) o `G1-2BHT-9WNA` (para todo un grado). Se puede elegir una
para cada salón de una vez, una fecha de vencimiento opcional y cuántas generar.

- Los códigos se muestran **una sola vez** (se pueden copiar o descargar en `.txt`). En `data.js` solo se guarda
  una huella SHA-256 del código.
- Cada licencia se puede **desactivar**, volver a activar o eliminar.
- Las licencias nuevas funcionan en otras computadoras hasta que publicas el `data.js`.

### Cómo sube videos un salón

1. El jefe de grupo toca **Subir corto** en el menú (`admin.html?subir`) y escribe su licencia.
2. Agrega o edita los videos de su salón. Los cambios se guardan en su navegador.
3. En **Enviar cambios → Descargar cambios** obtiene un archivo `cambios-....json` y se lo entrega al profesor.
4. El administrador lo importa en **Publicar y respaldo → Importar archivo**. Solo se aceptan los salones que
   cubre esa licencia; si el archivo trae otros, se ignoran.
5. El administrador descarga el nuevo `data.js` y lo publica.

## Videos de los equipos

1. Crea una carpeta `videos/` junto a `index.html` y copia ahí los videos.
2. En el panel, al agregar o editar un video, usa **Elegir archivo de la computadora** (escribe la ruta sola)
   o pega el enlace de YouTube.

## Comentarios, me gusta y vistas

Cada corto tiene su página (`video.html?v=ID`), como en YouTube:

- Contador de **vistas** (una por sesión del navegador).
- **Me gusta / No me gusta**, **Guardar** y **Compartir** (copia el enlace).
- **Comentarios** con nombre y apellido reales (no se permite "Anónimo", números, símbolos ni groserías): se les puede dar me gusta, **responder** (hasta 3 niveles), editar y eliminar.
  Se ordenan por más gustados, más recientes o más antiguos. `Ctrl/Cmd + Enter` publica.
- Columna de **Siguientes** (primero los del mismo salón) y opción **Reproducir solo** el siguiente al terminar.
- En el inicio aparece **Seguir viendo** con los últimos cortos que abriste.

### Comentarios compartidos con Firebase

Si `js/firebase-config.js` está vacío, todo se guarda solo en el navegador de cada persona.
Para que **todos** vean los mismos comentarios, me gusta y vistas (y se actualicen solos):

1. Entra a <https://console.firebase.google.com> con tu cuenta de Google y crea un proyecto
   (puedes desactivar Google Analytics).
2. **Compilación → Firestore Database → Crear base de datos.** Elige una ubicación cercana
   (por ejemplo `us-central` o `southamerica-east1`) y modo **producción**.
3. En la pestaña **Reglas** de Firestore borra lo que haya, pega el contenido de `firestore.rules`
   y presiona **Publicar**.
4. **Compilación → Authentication → Comenzar → Método de acceso → Anónimo → Habilitar.**
5. **Configuración del proyecto (engrane) → Tus apps → ícono `</>`**: registra una app web
   (sin Hosting) y copia los valores de `firebaseConfig` en `js/firebase-config.js`.
6. Abre el sitio con un servidor (no con doble clic en el archivo), por ejemplo
   `python3 -m http.server 8765` y entra a `http://localhost:8765`.
   Si lo publicas en internet (GitHub Pages, Netlify…), agrega ese dominio en
   **Authentication → Configuración → Dominios autorizados**.

Cómo saber si funciona: en la página de un corto ya no aparece el aviso
"Los comentarios se guardan solo en este navegador", y lo que comentas aparece desde otra computadora.

Seguridad (reglas de `firestore.rules`):
- Cualquiera puede leer; para escribir el sitio entra solo como usuario anónimo.
- Cada quien solo puede editar o borrar sus propios comentarios.
- Las vistas y los me gusta solo suben o bajan de 1 en 1, y los textos tienen límite de largo.
- Para quitar un comentario ofensivo: **Firestore Database → Datos → comentarios**, búscalo y elimínalo.

El plan gratuito de Firebase (Spark) alcanza de sobra para una escuela.
