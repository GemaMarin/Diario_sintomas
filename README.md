# Diario de Migrañas

App personal (instalable en el móvil) para registrar migrañas, sus posibles causas y la medicación, y generar un **informe en PDF para el médico**. Inspirada en apps como Migraine Buddy, pero gratuita y con los datos bajo tu control.

## Funciones

- **Botón «Tengo migraña ahora»**: apunta la hora de inicio con un toque; los detalles se añaden después.
- **Registro paso a paso** (8 pasos, todos opcionales):
  - tipo de dolor y hora de inicio y fin;
  - intensidad del 0 al 10;
  - zonas del dolor sobre un dibujo de la cabeza y tipo de dolor;
  - síntomas y aura;
  - posibles desencadenantes, con sugerencias según el registro diario y el tiempo;
  - medicación con hora, dosis y si hizo efecto;
  - qué ayudó e impacto en el día;
  - notas.
- **Registro diario**: horas y calidad del sueño, estrés, agua, café, regla, comidas saltadas, alcohol y ejercicio.
- **Tiempo automático**: temperatura, humedad, presión y su cambio en 24 h al empezar el episodio. Usa Open-Meteo, que es gratuito y no necesita clave.
- **Historial**: calendario coloreado por intensidad, con marcas de medicación y regla, y vista en lista.
- **Análisis**:
  - días con dolor y con medicación al mes;
  - desencadenantes, síntomas y zonas más frecuentes;
  - eficacia de cada medicamento;
  - hora del día y día de la semana;
  - relación con el sueño, la regla y la presión atmosférica.
- **Avisos orientativos** de uso excesivo de medicación y de migraña crónica, según los umbrales de la Clasificación Internacional de Cefaleas (ICHD-3).
- **Informe PDF** del periodo que elijas, que se puede compartir directamente por WhatsApp o correo. También se exporta a **Excel (CSV)**.
- **Copia de seguridad** descargable (JSON) e importación.
- Letra grande ajustable, todo en español y funcionamiento **sin conexión**.

## Cómo se guardan los datos

- **Con Firebase (recomendado):** los datos se guardan en Firestore, en la cuenta de Google de la usuaria.
  - Se sincronizan entre el móvil y el ordenador.
  - Funcionan sin conexión: se suben cuando vuelve la red.
  - No se pierden si se cambia de móvil.
  - Las reglas de `firestore.rules` impiden que nadie más los lea.
- **Sin Firebase (modo de prueba):** si `src/firebase-config.ts` está vacío, los datos se guardan solo en el navegador del dispositivo.

## Puesta en marcha (una sola vez)

### 1. Crear el proyecto de Firebase (gratis, plan Spark)

1. Entra en <https://console.firebase.google.com> y pulsa **Crear un proyecto**, por ejemplo «diario-migranas». Google Analytics no hace falta.
2. **Authentication**:
   1. Pulsa **Comenzar** → **Método de acceso** → **Google** → **Habilitar** y guarda.
   2. En **Configuración → Dominios autorizados**, añade `gemamarin.github.io`.
3. **Firestore Database**:
   1. Pulsa **Crear base de datos**, en modo de producción y en la ubicación `europe-west` (Europa).
   2. En la pestaña **Reglas**, pega el contenido del archivo [`firestore.rules`](firestore.rules) y pulsa **Publicar**.
4. **Configuración del proyecto** (rueda ⚙️):
   1. En **Tus apps**, pulsa el icono web `</>` y registra la app. No hace falta Firebase Hosting.
   2. Copia los valores de `firebaseConfig` en [`src/firebase-config.ts`](src/firebase-config.ts). Se puede editar desde la web de GitHub con el lápiz ✏️.

> Los valores de `firebaseConfig` no son secretos (van dentro de cualquier app web). La protección real son las reglas de Firestore.

### 2. Publicar la app en GitHub Pages

1. En GitHub ve a **Settings → Pages → Build and deployment → Source** y elige **GitHub Actions**.
2. Cada vez que haya cambios en la rama `main`, la app se publica sola en:
   **https://gemamarin.github.io/Diario_sintomas/**

### 3. Instalarla en el móvil (Android)

1. Abre la dirección anterior en **Chrome**.
2. Toca el menú **⋮** y elige **Instalar aplicación** (o «Añadir a pantalla de inicio»).
3. Entra con la cuenta de Google. En el ordenador, entra con la **misma cuenta** para ver los mismos datos.

## Desarrollo

Para trabajar en el código (necesita Node 22):

```bash
npm install
```

Para abrir la app en el navegador mientras programas:

```bash
npm run dev
```

Para generar la versión final en `dist/`:

```bash
npm run build
```

Tecnología: React + TypeScript + Vite, PWA (vite-plugin-pwa), Firebase Auth + Firestore con caché persistente, jsPDF.

Diseño: Material Design 3 (el estilo de Android), con modo claro y oscuro automático e iconos Material Symbols. Sigue las habilidades guardadas en `.claude/skills/` (`mobile-android-design` y los principios de UI de `react-native-skills`); su origen está en `.claude/skills/SOURCES.md`.

---

*Esta app es una herramienta de registro personal y no sustituye el consejo médico.*
