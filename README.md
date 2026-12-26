# Clases de teclado para todos

Curso interactivo de teclado para el Yamaha PSR-E360B, pensado para niños desde 5 años y para adultos. Escucha lo que se toca por el micrófono y valida notas, acordes, pulso y canciones.

**Dirección:** https://kumpeo.github.io/clases_teclado_para_todos/

Todo es gratis: HTML y JavaScript propio, Web Audio API, GitHub Pages y Supabase (plan gratuito) para respaldar el avance.

## Qué incluye

- **Dos rutas:** Ruta Peques (5–8 años, textos cortos, colores por nota, lectura en voz alta) y Ruta Completa (9+ y adultos).
- **Cancionero de dominio público** con pentagrama: Mi Re Do, María tenía un corderito, Oda a la alegría, Cascabeles, Estrellita, Martinillo y Cumpleaños feliz. Cada canción tiene cuatro modos: *Mira y escucha*, *Practica* (espera la nota correcta), *Juego* y *Grabar*.
- **Juego de notas que caen**, validado por micrófono, con compensación del retraso.
- **Imágenes de apoyo** dibujadas en SVG: manos numeradas, el dedo que toca en cada momento, postura, mano redonda, forma de los acordes y animación del paso del pulgar.
- **Estrellas, medallas y racha** de días seguidos.
- **Panel del adulto** (protegido con una multiplicación): minutos practicados por día, notas donde más se equivoca cada niño, medallas, ajustes del micrófono, calibración del retraso, sesión en la nube y respaldo.

## Estructura

| Archivo | Qué es |
|---|---|
| `src/app.html` | Estilos y estructura de la página. |
| `src/content.js` | Contenido: canciones, Ruta Peques y Ruta Completa. **Aquí se agregan lecciones y canciones.** |
| `src/dsp.js` | Motor de audio: YIN (notas), cromagrama (acordes), ataques, pulso, brillo. |
| `src/art.js` | Ilustraciones SVG (manos, postura, teclados, íconos). |
| `src/staff.js` | Pentagrama en SVG. |
| `src/game.js` | Juego de notas que caen. |
| `src/cloud.js` | Sincronización con Supabase. |
| `src/app.js` | Lógica: perfiles, ejercicios, recompensas, panel del adulto. |
| `build.py` | Une todo en `index.html`. |
| `index.html` | Lo que publica GitHub Pages. **No se edita a mano.** |
| `vendor/supabase.js` | Cliente oficial de Supabase (licencia MIT). |
| `tests/` | Pruebas del motor de audio y pruebas de navegador con micrófono simulado. |

## Cómo trabajar

Primera vez en cada computador:
```powershell
git clone https://github.com/Kumpeo/clases_teclado_para_todos.git
cd clases_teclado_para_todos
```
Cada vez:
1. `git pull`
2. Edita lo que necesites en `src/`.
3. `python build.py`
4. `node tests/test_dsp.js` (debe decir `TODO OK`)
5. Prueba en el navegador: `python -m http.server 8000` y abre `http://localhost:8000`
6. `git add -A`, `git commit -m "qué cambió"`, `git push`. En 1–2 minutos queda publicado.

### Agregar una canción
En `src/content.js`, agrega un objeto a `SONGS` con `n: [[midi, tiempos], ...]` (Do central = 60) y, si se toca sin mover la mano, `fing` con un dedo por nota. Luego agrégala a la Ruta Peques en el módulo “Mis canciones”. En la Ruta Completa aparece sola en el Cancionero. Usa solo canciones de dominio público.

## En el iPad

1. Abre la dirección en **Safari**.
2. Toca **Compartir → Agregar a inicio**.
3. La primera vez, acepta el permiso del micrófono. Si lo rechazaste: **Ajustes → Safari → Micrófono → Permitir**.
4. En el iPad no hay MIDI: todo funciona por micrófono.

## Nube (Supabase)

Proyecto `taller-psr-e360` (región São Paulo). Tabla `estado_familia` con seguridad por fila: cada cuenta lee y escribe solo su propio registro. Se guardan apodos y avance, nada más. La clave del archivo `src/cloud.js` es la clave pública (*publishable*), hecha para usarse en el navegador.
