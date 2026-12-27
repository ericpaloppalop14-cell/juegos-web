# Puente local para TikTok LIVE (opcional)

Este puente conecta los **regalos, likes, comentarios y seguidores** de tu directo de TikTok con la pista de baile 3D en el navegador mediante un WebSocket local (`ws://localhost:8765`).

> **Aviso**: usa la librería no oficial `tiktok-live-connector`. Solo lee eventos públicos de un directo que ya esté en emisión; no inicia sesión ni guarda contraseñas.

---

## 1. Requisitos
- Tener **Node.js 18+** instalado en el PC que emite.
- Una cuenta de TikTok con la función **LIVE** activada.
- **TikTok LIVE Studio** o **OBS Studio**.

## 2. Instalar y arrancar el puente
Abre una terminal en esta carpeta (`bridge/`):

```bash
npm install
```

Cuando ya hayas empezado el directo en TikTok, arranca el puente indicando tu usuario (sin `@`):

- **En Windows (PowerShell):**
  ```powershell
  $env:TIKTOK_USER="tu_usuario"
  npm start
  ```
- **En macOS / Linux:**
  ```bash
  TIKTOK_USER=tu_usuario npm start
  ```

Verás:
`[Bridge] WebSocket local listo en ws://localhost:8765`
`[Bridge] Conectado al directo de @tu_usuario`

## 3. Capturar el juego en TikTok LIVE Studio u OBS
1. Sirve la carpeta del juego en local (por ejemplo `npx serve .. -l 8080`) o usa el enlace web publicado.
2. En **OBS** o **TikTok LIVE Studio**, añade una fuente de tipo **Navegador (Browser Source)**:
   - **URL**: `http://localhost:8080/?sim=0&ws=ws://localhost:8765`
     *(el parámetro `?sim=0` oculta el panel de simulación y desactiva los espectadores falsos)*
   - **Ancho**: `1080`
   - **Alto**: `1920`
   - **FPS**: `60` (o `30` en PCs modestos)
   - Activa **Controlar audio a través de OBS** si quieres mezclar la música del juego.
3. Haz clic una vez dentro de la fuente (o en el icono 🔊) para activar el sonido del navegador.

## 4. Personalizar regalos y precios
Edita el archivo `gifts.json` en la raíz del proyecto para cambiar los nombres de regalos de TikTok, monedas, títulos o la duración de cada ronda antes del tornado automático (`roundSeconds`).
