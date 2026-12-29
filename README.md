# LookYourWay · USM Sede Viña del Mar

Aplicación web y PWA de orientación para la Sede Viña del Mar de la Universidad Técnica Federico Santa María. Incluye una maqueta 3D basada en huellas de OpenStreetMap, búsqueda de destinos, rutas generales y rutas que evitan tramos etiquetados como escaleras en OSM.

## Vistas del proyecto

### Mapa general

![Vista principal de LookYourWay con mapa 3D del campus y panel de navegación](docs/images/mapa-general.png)

### Modo de alto contraste

![LookYourWay en modo de alto contraste con el mapa 3D y los controles de navegación](docs/images/alto-contraste.png)

## Requisitos y uso local

- Node.js 22 o superior y npm.
- Desde la raíz del proyecto: `npm install`, `npm run build:data`, `npm run verify:routes` y `npm run dev`.
- Abre la dirección que muestre Vite. En PowerShell con política de scripts restringida, usa `npm.cmd` en lugar de `npm`.

El respaldo `osm-usm-vina.json` permanece en la raíz. `npm run build:data` lee el respaldo local, proyecta las coordenadas respecto a `-33.0366, -71.4867` y genera `src/data/campus-data.json`. No consulta Overpass. Para actualizar la geometría, sustituye el respaldo por otro con la misma estructura Overpass y vuelve a ejecutar el generador. Conserva una copia del respaldo anterior antes de sustituirlo.

## Validación y compilación

- `npm run verify:routes`: comprueba todos los pares de origen y destino entre tótems, edificios, espacios y servicios en ambos modos, incluida la ausencia de escaleras en las rutas de movilidad reducida.
- `npm run export:geojson`: crea `.local-notes/debug-graph.geojson` para revisar la red sobre una imagen satelital en geojson.io. El archivo queda excluido de Git.
- `npm run build`: revisa TypeScript y genera `dist/` con Vite y el Service Worker.
- `npm run preview`: sirve la compilación para probar la instalación PWA y su caché offline. PWA y GPS requieren HTTPS o `localhost`.

Para desplegar, publica el contenido de `dist/` en un hosting estático con fallback de rutas a `index.html`. El alcance del Service Worker y las URL de la aplicación asumen despliegue en `/`.

## Datos y límites de accesibilidad

La red procede de OSM. El generador suelda extremos próximos y conserva los conectores propuestos necesarios para que todos los destinos seleccionables tengan ruta sin escaleras. Estos conectores no prueban que exista una rampa, una pendiente apta, ancho libre ni transitabilidad. La app los advierte en cada ruta que los utiliza y requiere verificación presencial antes de presentarlos como rutas accesibles certificadas. El modelo de relieve es ilustrativo, no una medición topográfica.

### Revisión y corrección de rutas

Ejecuta `npm run verify:routes` para ver aristas que cruzan edificios, nodos fuera del campus, conectores propuestos, rodeos anómalos y puertas alejadas de la red. Ejecuta `npm run export:geojson` y abre `.local-notes/debug-graph.geojson` en geojson.io para contrastar esos tramos con la capa satelital. Con `?debug=1`, el mapa 3D muestra senderos verdes, escaleras rojas, conectores naranjas y nodos de entrada morados.

Registra las correcciones verificadas en `src/data/campus-overrides.json` y vuelve a ejecutar `npm run build:data`, `npm run verify:routes` y `npm run export:geojson`. Usa coordenadas WGS84 (`lat`, `lon`) en `totems` para reubicar un tótem y en `entrances` para fijar la puerta de un destino por su ID. `markAsStairs`, `markAsAccessible` y `removeEdges` aceptan IDs de arista (`edge-…`) o IDs de vía OSM. `customPaths` acepta objetos con `id`, `name`, `hasStairs`, `verified` y al menos dos puntos `{ "lat": ..., "lon": ... }`. No edites `campus-data.json` a mano: el generador lo reemplaza.

Los horarios de servicios son **referenciales** y están definidos en `src/data/campus-info.ts`; el estado Abierto/Cerrado se calcula con hora de Chile. La aplicación no envía alertas de emergencia ni reportes: `submitReporteAccesibilidad` está preparado como interfaz para conectar un backend futuro. El tour 360° externo requiere conexión.

## Estructura

- `scripts/build-campus-data.mjs`: extracción de geometría OSM y grafo.
- `src/routing/`: modelo de terreno y Dijkstra para ambos modos.
- `src/scene/`: Three.js, controles de cámara y ruta animada.
- `src/services/`: interfaz asíncrona de datos locales.
- `src/pages/` y `src/components/`: mapa, navegación, panel de información y diálogos.

Parámetros de enlace: `?from=U&dest=LIB&acc=1&kiosk=1`. `from` admite cualquier tótem, edificio, espacio o servicio; los enlaces antiguos con `?totem=T1` siguen funcionando. `kiosk=1` reinicia la interfaz tras 2 minutos sin actividad. La ruta `/info` presenta avisos y horarios en una pantalla dedicada.

## Licencia y atribuciones

El código fuente del proyecto se distribuye bajo la [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-only).

Copyright (C) 2026 Isidora Cortes Cataldo

Los datos geográficos de `src/data/campus-data.json` y del respaldo `osm-usm-vina.json` provienen de OpenStreetMap (© colaboradores de OpenStreetMap) y se mantienen bajo la licencia [ODbL](https://www.openstreetmap.org/copyright), independiente de la licencia del código.
