# Planes en Madrid

Plataforma para descubrir exposiciones, pop-ups y estrenos culturales en
Madrid. El listado de eventos se genera automáticamente cada lunes mediante
scraping de las webs de centros culturales que añadas desde el panel admin.

## Cómo funciona

- **Frontend** (`src/`): React + Vite. Grid de eventos con filtro por día de
  la semana y favoritos guardados en el navegador (`localStorage`, sin
  cuenta de usuario).
- **Backend** (`netlify/functions/`): Netlify Functions.
  - `get-events` — devuelve los eventos de la semana actual (público).
  - `sites` — CRUD del repositorio de webs a scrapear (protegido).
  - `test-scrape` — prueba los selectores de una web antes de guardarla
    (protegido).
  - `scrape` — función programada (`cron: 0 6 * * 1`, todos los lunes a
    las 06:00 UTC) que recorre todas las webs guardadas y regenera el
    listado de eventos.
  - `scrape-now` — dispara el scraping manualmente desde el panel admin
    (protegido), útil para probar sin esperar al lunes.
  - Los datos (webs y eventos) se guardan en [Netlify Blobs](https://docs.netlify.com/blobs/overview/),
    no hace falta base de datos externa.

## Añadir un centro cultural

1. Entra en `/admin` con el token definido en `ADMIN_TOKEN`.
2. Añade el nombre, la URL de su página de listado de eventos, y los
   selectores CSS necesarios para extraer cada evento:
   - **item**: selector que engloba cada evento individual (obligatorio).
   - **title**, **date**, **link**, **image**: selectores relativos al
     `item` para extraer cada dato.
   - **linkAttr** / **imageAttr**: qué atributo leer (por defecto `href` y
     `src`; usa `data-src` si la web carga las imágenes de forma diferida).
3. Pulsa "Probar selectores" para ver una vista previa antes de guardar.
4. Usa "Forzar scraping ahora" para regenerar el listado sin esperar al
   lunes.

Puedes editar o eliminar webs del repositorio en cualquier momento; los
cambios se aplican en el siguiente scraping (manual o automático).

### Limitaciones del scraper

- Solo funciona con páginas HTML estáticas (no renderizadas por
  JavaScript). Si una web carga sus eventos dinámicamente con JS, el
  scraping no encontrará nada.
- El texto de la fecha se interpreta con un parser de fechas en español
  best-effort (soporta formatos como "18 de julio de 2026", "Domingo 5
  julio", "Hasta el 30 de agosto", "Del 10 al 20 de julio", "10/07/2026").
  Formatos distintos o ambiguos pueden no reconocerse; en ese caso el
  evento aparece en "Todos" pero no en ningún día concreto del filtro.

## Desarrollo local

```bash
npm install
npm run dev        # solo frontend (Vite)
npx netlify dev    # frontend + funciones + Blobs emulados (recomendado)
```

Crea un archivo `.env` con:

```
ADMIN_TOKEN=el-token-que-quieras
```

## Despliegue en Netlify

1. Sube este repositorio a GitHub/GitLab y conéctalo en Netlify (o usa
   `netlify deploy`).
2. Build command: `npm run build` · Publish directory: `dist` (ya
   configurado en `netlify.toml`).
3. En **Site settings → Environment variables**, añade `ADMIN_TOKEN` con
   un valor secreto (es la contraseña del panel `/admin`).
4. Netlify Blobs se activa automáticamente, no requiere configuración
   adicional.
5. La función programada `scrape` se ejecutará automáticamente cada lunes.
   El primer listado de eventos no aparecerá hasta que:
   - añadas al menos una web desde `/admin`, y
   - ejecutes "Forzar scraping ahora" una vez (o esperes al siguiente
     lunes).
