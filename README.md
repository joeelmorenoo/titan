<p align="center">
  <img src="icons/icon-192.png" width="96" alt="Icono de TITAN">
</p>

<h1 align="center">TITAN</h1>

<p align="center">
  Tu cuaderno de gimnasio en el iPhone: rutinas, pesos, historial y progreso.<br>
  <a href="https://joeelmorenoo.github.io/titan/"><b>Abrir la app →</b></a>
</p>

---

## ¿Qué es?

TITAN es una web app para dejar de apuntar los pesos en las notas del móvil. Se instala en la pantalla de inicio como una app normal, funciona sin conexión y **todos los datos se guardan solo en tu teléfono**: sin cuentas, sin servidores, sin anuncios.

## Funciones

**Rutinas y ejercicios**
- 46 ejercicios básicos organizados por grupo muscular, con buscador
- Crea tus propios ejercicios
- Monta rutinas eligiendo ejercicios, número de series y orden

**Entrenar**
- Apunta peso y repeticiones de cada serie
- Lo que hiciste la última vez aparece ya relleno
- Añade o quita series y escribe notas por ejercicio
- Cronómetro del entreno; si cierras la app, vuelves donde lo dejaste
- Las series vacías no se guardan

**Historial**
- Entrenos agrupados por mes y filtrables por rutina
- Detalle con duración, series, kilos totales y el peso de cada serie
- Repite cualquier entreno pasado con los mismos pesos

**Progreso y recompensas**
- Racha semanal, entrenos del mes y récords
- Gráfica por ejercicio: peso máximo, 1RM estimado y volumen
- Aviso de récord en directo mientras entrenas 🏆
- Resumen final con récords nuevos, comparación con la última vez y confeti
- 15 logros para desbloquear

**Mapa muscular**
- Cuerpo de hombre o mujer, de frente y de espalda
- Cada músculo sube de nivel según las series que haces
- 10 niveles con su propio color, de *Novato* a *Leyenda*

**Personalización y datos**
- Tema claro, oscuro o automático
- Elige el color de la app (12 colores o cualquiera con el selector)
- Copia de seguridad: exportar e importar todos tus datos en un archivo

## Instalar en el iPhone

1. Abre **https://joeelmorenoo.github.io/titan/** en **Safari**.
2. Toca el botón **Compartir** (cuadrado con flecha hacia arriba).
3. Elige **Añadir a pantalla de inicio**.
4. Abre TITAN desde el icono: se verá a pantalla completa y funcionará sin conexión.

> Los datos viven en el dispositivo. Para pasarlos a otro móvil, usa **Ajustes → Copia de seguridad**.

## Desarrollo

Es HTML, CSS y JavaScript sin dependencias ni paso de compilación.

| Archivo | Qué hace |
|---|---|
| `index.html` | Página principal |
| `app.js` | Datos, pantallas y acciones (rutinas, entreno, historial, ajustes) |
| `progress.js` | Récords, gráficas, logros y recompensas |
| `body.js` | Mapa muscular y niveles |
| `styles.css` | Estilos (tema claro/oscuro y color de acento) |
| `sw.js` | Service worker para funcionar sin conexión |
| `manifest.webmanifest` | Nombre e iconos al instalarla |
| `tools/make-icons.ps1` | Genera los iconos de `icons/` |

Para probarla en Windows sin instalar nada:

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

y abre http://localhost:8080.

Al publicar cambios, sube el número de `CACHE` en `sw.js` para que las apps instaladas se actualicen.

## Historia

La app se construyó por fases, y cada una es un commit:

1. Rutinas y ejercicios
2. Entrenar
3. Historial y color personalizable
4. Progreso, récords y logros
5. Mapa muscular e instalación en el iPhone
