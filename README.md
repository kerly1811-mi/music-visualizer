# Visualizador de Audio en Tiempo Real

Visualizador de música construido con JavaScript vanilla, Web Audio API
y Canvas. Reacciona en tiempo real a un archivo de audio local o a la
entrada del micrófono, sin dependencias externas ni pasos de build.

## Demo

Publicado con GitHub Pages: `https://<tu-usuario>.github.io/<nombre-repo>/`

(Reemplaza el enlace anterior una vez actives Pages en la configuración
del repositorio.)

## Características

- Tres modos de visualización: barras de espectro, forma de onda y
  distribución circular.
- Carga de archivos de audio locales (mp3, wav, ogg, etc.).
- Entrada en vivo desde el micrófono.
- Control de reproducción: play/pausa, barra de progreso y tiempo.
- Control de sensibilidad para ajustar la amplitud de la animación.
- Sin frameworks ni herramientas de build: HTML, CSS y JavaScript con
  módulos ES nativos.

## Estructura del proyecto

```
music-visualizer/
├── index.html            Estructura y controles de la interfaz
├── css/
│   └── styles.css        Estilos y tema visual
├── js/
│   ├── audioEngine.js     Manejo de Web Audio API (fuente de audio, análisis)
│   ├── visualizer.js      Renderizado en Canvas por modo visual
│   └── main.js            Conecta la interfaz con los dos módulos anteriores
└── assets/                Recursos estáticos opcionales (audio de prueba, capturas)
```

La separación entre `audioEngine.js` (datos) y `visualizer.js` (dibujo)
existe a propósito: ninguno de los dos conoce el DOM directamente, y
`main.js` es la única pieza que sí lo hace. Esto facilita agregar un
nuevo modo visual o cambiar la fuente de audio sin tocar el resto del
código.

## Cómo ejecutarlo localmente

El proyecto no requiere instalación de dependencias, pero los módulos
ES6 no se pueden abrir con `file://` directamente por restricciones de
CORS del navegador. Basta con levantar un servidor estático simple:

```bash
# Con Python instalado
python3 -m http.server 8000

# o con Node.js
npx serve .
```

Luego abre `http://localhost:8000` en el navegador.

## Cómo agregar un nuevo modo visual

1. Escribe un método privado en `Visualizer`, por ejemplo `_drawParticulas(data)`.
2. Regístralo en el objeto `this.modes` dentro del constructor.
3. Agrega un botón en `index.html` dentro de `#mode-selector` con el
   atributo `data-mode="particulas"`.

No se necesita tocar `audioEngine.js` ni `main.js`.

## Compatibilidad

Requiere un navegador con soporte de Web Audio API y Canvas (Chrome,
Firefox, Edge y Safari recientes). El acceso al micrófono requiere
HTTPS o `localhost`.

## Posibles mejoras futuras

- Selector de color / tema.
- Exportar la visualización como video o GIF.
- Modo de partículas reactivo a graves/agudos por separado.
- Migración a TypeScript.

## Licencia

MIT. Ver [LICENSE](LICENSE).
