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
  apiKey: 'AIzaSyAZwrzwKSTRrJZNeNAjbItDNcdrk9iB7Rs',
  authDomain: 'diario-migranas-2ac7d.firebaseapp.com',
  projectId: 'diario-migranas-2ac7d',
  storageBucket: 'diario-migranas-2ac7d.firebasestorage.app',
  messagingSenderId: '819209020729',
  appId: '1:819209020729:web:b7b3c008628378664bf4e8',
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
