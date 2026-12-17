# BasketIQ

App en Expo y React Native con Inicio, Módulos y Sesiones. «Reglas y bases» reúne 45 videos animados en español en doce temas generales repartidos en Básico, Fundamentos e Intermedio. Cada video dura al menos 30 segundos. Cada tema incluye de tres a cinco videos, una lectura por contenido y un quiz que cubre el tema completo. La guía PDF usa la misma agrupación. Técnica, Táctica y Psicología deportiva tienen seis sesiones por módulo con video narrado, transcripción y quiz. [Diseño de BasketIQ en Figma](https://www.figma.com/design/6NOm0CiLyvzBclf7PE16wL?node-id=32-546)

## Colaboración en el repositorio público

Cada colaborador configura su propio proyecto de Gemini y su clave local. Nunca guardes una clave en variables `EXPO_PUBLIC_*`, capturas, mensajes de error o archivos compartidos. Si se publica una clave, revócala en el proveedor y revisa el consumo.

Guarda los videos de participantes, conversaciones, planillas e informes fuera de la carpeta del proyecto. Expo publica el contenido de `public/` incluso cuando Git lo ignora. La demo admite únicamente `pose-runtime.js` en esa carpeta. Revisa los cambios con `git diff --cached` antes de subirlos. Para incorporar un video educativo nuevo, comprueba que se pueda distribuir y agrega solo su ruta con `git add -f -- ruta/del/video.mp4`.

## Versiones para reuniones

La rama `main` guarda el historial de cambios verificados. Las versiones para la UDP tienen una etiqueta `vX.Y.Z` y una entrada en [el historial de versiones](CHANGELOG.md). La versión se muestra al final de Inicio.

Para generar y abrir la demo web de un commit o etiqueta, instala las dependencias con `npm ci` y ejecuta:

```powershell
npm.cmd run build:reunion
npm.cmd run reunion
```

La demo se abre en `http://localhost:8091`. El resultado de la exportación queda en `dist/`. El paquete de cada release corresponde al código de su etiqueta. La compilación para reuniones usa el catálogo local. Para conversar con Gemini, ejecuta la app en modo de desarrollo y configura el servidor descrito más abajo. El análisis por video carga sus modelos por internet y procesa cada archivo en el navegador.

## Vista previa

Desde PowerShell, abre una terminal en esta carpeta y ejecuta:

```powershell
npm.cmd ci
npm.cmd run web
```

Abre la dirección local que imprime Expo. En VS Code puedes usar `Ctrl+Shift+P`, ejecutar `Browser: Open Integrated Browser` y pegar la dirección. Expo refresca la vista al guardar cambios. Para probar en un teléfono compatible con Expo Go, ejecuta `npm.cmd start` y escanea el QR desde una red Wi-Fi compartida.

## Dónde editar

- `src/app/` contiene las pantallas y la navegación.
- `src/content.ts` reúne el catálogo. `src/rutas-video.json` contiene los guiones, preguntas y respuestas de Técnica, Táctica y Psicología deportiva.
- `src/reglas.json` contiene los puntos y preguntas de Reglas y bases. `src/temas-reglas.json` los agrupa en la ruta. Después de editar cualquiera de estos archivos, ejecuta `npm.cmd run guide` para actualizar el PDF de la app.
- `scripts/storyboards-reglas.json` contiene los guiones y escenas de video. Los MP4 y sus portadas están en `assets/reglas-videos/`.
- `src/court.tsx` dibuja la cancha y anima la sesión de Táctica.
- `src/gym-content.ts` contiene las 30 fichas de Gimnasio y sus fuentes. `src/gym-motion.ts` define sus animaciones interactivas y `src/gym-animation.tsx` las reproduce.
- `src/progress.tsx` guarda las actividades completadas en el dispositivo. En Gimnasio, los porcentajes del módulo y de cada nivel se calculan sobre los ejercicios marcados como revisados.

`npm.cmd run typecheck` verifica TypeScript.

## Analizar un tiro con Malik

En la versión web, abre **Técnica → Analizar un video con Malik**. Elige un archivo o usa la muestra de Mixkit, señala el brazo de tiro y coloca el video justo antes del lanzamiento. MediaPipe revisa hasta 12 segundos. El detalle muestra el recorrido de la cadera, la continuidad de la subida, la separación del balón cuando se detecta, la orientación visible de los pies y la elevación. También conserva la preparación, la inclinación del antebrazo, la rodilla del lado de tiro, la extensión y el final. Los botones vuelven al fotograma correspondiente. Si la separación queda sin confirmar, pausa en el punto visible y usa **Marcar salida**.

Los movimientos y ángulos se estiman en la imagen. Graba un solo intento con cámara fija, balón y cuerpo completo, y conserva el suelo visible hasta el aterrizaje. La primera carga requiere internet para obtener los modelos y el entorno de MediaPipe. El video se procesa en el navegador. La captura nativa y la evaluación con una pauta de entrenador quedan pendientes. [Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker) · [Object Detector](https://developers.google.com/edge/mediapipe/solutions/vision/object_detector) · [Video de muestra](https://mixkit.co/free-stock-video/basketball-player-shot-at-goal-2278/)

## Conexión a Gemini

El chat general puede generar respuestas con Gemini a partir de hasta cuatro fichas de BasketIQ y los últimos cuatro intercambios. En ese chat, el servidor valida el ID de lección que devuelve el modelo. Dentro de Táctica, Coach Carter usa la guía del catálogo. En Psicología deportiva, **Probar ejemplo con Gemini** envía el caso ficticio seleccionado y usa exclusivamente la ficha de ese caso y las instrucciones de rendimiento mental.

**Guía de rendimiento mental** selecciona hasta tres fichas de Psicología usando el mensaje y los últimos seis intercambios. BasketIQ mantiene la conversación en la pantalla hasta salir o elegir **Nueva conversación**. Para probar el flujo usa casos ficticios.

`scripts/psicologia-manual.json` contiene adaptaciones al básquet de los cuatro módulos de *Psicología deportiva. Habilidades psicológicas y técnicas de intervención* (NeuroClass). El servidor usa el contenido de las fichas como contexto y conserva el título bibliográfico y las páginas en el catálogo interno. El chat de Coach Vale recibe el texto y la pose.

`scripts/psicologia-fichas.json` admite fichas aprobadas por el psicólogo deportivo. Cada ficha lleva `id` único, `title`, `tags` con términos de búsqueda, `body` con la situación, pregunta y ejercicio de cancha, y `reviewedBy` con el crédito interno. Divide el material largo en fichas breves por situación. Reinicia el servidor al editar las fichas.

1. Crea una clave en Google AI Studio y guarda `GEMINI_API_KEY=tu_clave` en `.env.coach.local`. Este archivo queda ignorado por Git. La clave vive en el servidor. [Gestionar claves de Gemini](https://aistudio.google.com/docs/api-key#security)
2. En una terminal de la carpeta de la app ejecuta `npm.cmd run coach:server` con Node.js 24. El servicio de desarrollo escucha en `http://127.0.0.1:8787`.
3. En `.env.local` agrega `EXPO_PUBLIC_COACH_API_URL=http://127.0.0.1:8787/coach` y reinicia Expo. Las consultas generadas llevan la etiqueta Gemini. Si falla la conexión, el chat identifica la respuesta de la biblioteca.

El modelo inicial es `gemini-3.5-flash-lite`. El servidor aplica un límite local de 100 solicitudes cada 24 horas por proceso y ocho por minuto. Ajusta el límite diario con `COACH_DAILY_LIMIT`. Usa conversaciones ficticias y evita datos personales en el plan gratuito. Para la beta en celulares, usa un servidor HTTPS con acceso restringido y una clave guardada del lado del servidor. [Modelo Gemini](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · [Términos de uso y tratamiento de datos](https://aistudio.google.com/docs/terms)

## Regenerar los videos

Instala `pillow`, `imageio-ffmpeg` y `piper-tts` en un entorno de Python. Descarga la voz con `python -m piper.download_voices es_MX-ald-medium` y ejecuta `python scripts/generar-videos-reglas.py --voice es_MX-ald-medium.onnx`. El script usa Segoe UI de Windows para componer los títulos y subtítulos. Si las fuentes se encuentran en otra carpeta, pásala con `--fonts`. Para cada video, la duración se calcula a partir de la narración y el generador comprueba que alcance los 30 segundos antes de actualizar los archivos. [Modelo de voz Ald](https://huggingface.co/rhasspy/piper-voices/tree/main/es/es_MX/ald/medium)

Para regenerar los videos de Técnica, Táctica y Psicología deportiva, ejecuta `python scripts/generar-videos-rutas.py --voice es_MX-ald-medium.onnx`. Los MP4 y sus portadas quedan en `assets/rutas-videos/`.

Los 30 análisis verticales 3D usan introducciones, guiones y trayectorias de `scripts/analisis-tactico.json` y de los archivos `scripts/analisis-tactico-*.cjs`, uno por nivel. El comando `node scripts/generar-analisis-tactico.cjs` acepta `--three` con la ruta al archivo `three.min.js` de Three.js 0.160.1, `--playwright` con la ruta al paquete Playwright, `--chrome` con la ruta al ejecutable de Chromium y `--voice` con la ruta al modelo Piper `es_MX-claude-high.onnx`. Puedes limitar la generación con `--level Básico`, `--level Intermedio` o `--level Avanzado`. Usa `--missing` para renderizar solo clips pendientes y `--preview` con una carpeta de salida para revisar fotogramas. [Modelo de voz de los análisis](https://huggingface.co/rhasspy/piper-voices/tree/main/es/es_MX/claude/high)
