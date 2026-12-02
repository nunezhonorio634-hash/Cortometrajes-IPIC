/* Configuración de Firebase (para que los comentarios, me gusta y vistas sean de todos).

   Cómo llenarlo (los pasos completos están en el README):
   1. Entra a https://console.firebase.google.com y crea un proyecto.
   2. En "Configuración del proyecto" → "Tus apps" agrega una app web (ícono </>).
   3. Copia aquí los valores que te da Firebase.

   Si lo dejas vacío, el sitio funciona igual pero los comentarios solo se guardan
   en el navegador de cada persona.

   Estos datos no son secretos: Firebase los pone en la página a propósito.
   Lo que protege la base de datos son las reglas de firestore.rules. */
window.FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};
