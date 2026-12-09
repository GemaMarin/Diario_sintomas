/**
 * CONFIGURACIÓN DE FIREBASE
 *
 * Pega aquí los datos de tu proyecto de Firebase
 * (Consola de Firebase → ⚙️ Configuración del proyecto → Tus apps → App web → "Configuración").
 *
 * Si se deja vacío, la app funciona en "modo local": los datos se guardan solo
 * en este dispositivo/navegador (útil para probar, pero sin copia en la nube).
 *
 * Estos valores NO son secretos: la seguridad la dan las reglas de Firestore
 * (archivo firestore.rules), que solo permiten a cada usuaria leer sus propios datos.
 */
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
