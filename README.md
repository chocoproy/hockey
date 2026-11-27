# 🏑 Pizarra Partido Despedida de Año (Hockey 3-5-2)

Web estática gratuita diseñada para alojar en **GitHub Pages** (y conectar opcionalmente un dominio propio como `partidofinal.com`).

## 🔒 Acceso Público vs. Modo Desarrollo (`/choco`)

- **Vista Pública (`/` — ej. `partidofinal.com`):** Muestra únicamente las dos canchas en formación **3-5-2**, los confirmados en tiempo real y el banco de suplentes. No tiene botones de edición ni referencias a paneles de administrador.
- **Modo Desarrollo (`/choco` — ej. `partidofinal.com/choco`):** Incluye la carpeta `choco/index.html` y `404.html` para que funcione nativamente en GitHub Pages tanto con `/choco` como con `/choco/`. Desde ahí podés cargar, mover, intercambiar y eliminar jugadores.

## 🚀 Cómo subirlo gratis a GitHub Pages (en 3 pasos)

1. Creá un repositorio nuevo en [GitHub](https://github.com) (por ejemplo `partido-final`).
2. Subí todos los archivos de esta carpeta (`index.html`, `app.js`, `styles.css`, `404.html` y la carpeta `choco/`).
3. Andá a **Settings → Pages**, elegí la rama `main` y carpeta `/ (root)`, y guardá. En 1 minuto GitHub te da tu link público gratuito.

## ☁️ Cómo activar la sincronización en vivo gratis (Firebase)

Para que cuando vos cargues un jugador en `/choco` les aparezca automáticamente en el celular a todos los que entren al link:

1. Entrá a [Firebase Console](https://console.firebase.google.com/) con tu cuenta de Google y creá un proyecto gratis.
2. En el menú izquierdo elegí **Compilación → Realtime Database → Crear base de datos** (elegí modo de prueba).
3. Copiá la URL de tu base (tiene este formato: `https://tu-proyecto-default-rtdb.firebaseio.com`).
4. Pegá esa URL en la línea 7 de `app.js` dentro de `DEFAULT_FIREBASE_URL = "TU_URL_AQUI";` y subí el cambio a GitHub.

¡Listo! Cada cambio que hagas en `/choco` se guarda en la nube y se ve en vivo en toda la web.
