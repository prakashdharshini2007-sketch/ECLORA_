# ÉCLORA
Beyond What the Eyes Can See.

## Run (Python 3.10+, Node 18+)
Backend:

    cd backend
    python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    python manage.py migrate && python manage.py seed
    python manage.py createsuperuser   # for /admin/
    python manage.py runserver

## Run both services

In VS Code, run the `Run ECLORA` task. It starts Django on `127.0.0.1:8001` and Vite on `127.0.0.1:5173`, migrates and seeds SQLite, and configures the frontend API/CORS automatically. You can also run:

    powershell -ExecutionPolicy Bypass -File run.ps1

Frontend (manual, second terminal):

    cd frontend && npm install && npm run dev      # http://localhost:5173

Tests: `python manage.py test core` and `npm run build`.

## Galaxy scene controls and scale
Home opens on a spherical, illustrative Observable Universe / cosmic-web view. Scroll in to move level by level through Cosmic Web, Laniakea, Virgo, the Local Group, Milky Way, Solar System, Planet, Earth, Country, and City; scroll out to return to the parent level. The breadcrumb can jump directly to an ancestor. Search accepts hierarchy names as well as existing object and place searches. The ÉCLORA wordmark, Home navigation, and Reset view return to the Observable Universe.

The Local Group includes the Milky Way, Andromeda, Triangulum, and both Magellanic Clouds. The Milky Way keeps its spiral arms, central black hole, nearby named stars, Orion Nebula, and Solar System marker approximately 26,000 light-years from the centre. The Orion Nebula view includes layered gas and dust, the Trapezium Cluster, and a short information panel. The existing Solar System, planet, and Earth views remain part of the same scene.

Use the mouse wheel to zoom toward the cursor, left-click and drag to pan, and right-click and drag to rotate. On touch screens, one finger pans; a two-finger pinch zooms and a two-finger twist rotates. A click without dragging selects an object. The first-interaction zoom hint dismisses after interaction. Planet maps are bundled locally, with a remote fallback; Earth borders, labels, and maps load when Earth is first opened.

The cosmic web, superclusters, Milky Way, Solar System and nebula are visual models: sizes and distances are not to scale. The Solar System marker's approximate galactic distance is called out separately from the compressed display geometry. Reduced-motion preferences disable automatic scene motion.

## PostgreSQL
SQLite is the default. For PostgreSQL create a database and set `DATABASE_URL=postgres://user:pass@host:5432/eclora`, then migrate and seed.

## Deploy
Render (root `backend`): build `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate && python manage.py seed`, start `gunicorn config.wsgi`. Set DEBUG=0, SECRET_KEY, ALLOWED_HOSTS, CORS_ORIGINS, DATABASE_URL. Admin static files need a static server such as WhiteNoise (not included). Re-running seed overwrites edits to seeded entries.
Vercel (root `frontend`): set VITE_API_URL.

No API keys are needed. Place search, time zones and sun times use Open-Meteo (check its usage terms). Earth textures load from jsDelivr.

## Layout
`backend/config` settings, `backend/core` model, API, admin, seed, tests. `frontend/src` App (UI, search, state) and Scene (3D).

## API
`GET /api/entries/?kind=&q=`
`GET /api/orbit/` (CelesTrak proxy, cached 2 hours per server process)

## Version 1.1
Cosmic Chronicle (articles, categories, years) and Orbit Explorer. After updating run `python manage.py migrate && python manage.py seed` and `npm install`.
Chronicle content is a curated snapshot from 26 December 2026. Article images come from the NASA Image Library at view time.

## Not yet implemented
Live news feed; full astronaut and mission profiles; moons, asteroids, comets, planet comparison; clouds, borders, weather layers; reverse geocoding; nebula/black-hole scenes; most education topics; server-side saved state; search history; route URLs.
Sign-in is a demo only. Exploration state lasts for the browser tab session.

## Version 1.2
Research Hub sections, Learn topics with certainty labels, planet comparison, moons, asteroid belt, comet, nebula and black hole visuals, borders, atmosphere, NASA GIBS imagery, current weather, reverse geocoding (OpenStreetMap Nominatim; follow its usage policy and set your own contact in core/geo.py). Run migrate, seed and npm install.
Still missing: country and city labels, environmental layers, JPL Horizons and NASA NEO integration, server-side saved state and discoveries, separate model per content type, full biographies, portraits verified per person, route URLs.

## Version 1.3
Saved views and discoveries, calculated sky calendar, more moons and topics. Run `pip install -r requirements.txt`, `migrate`, `seed`, `npm install`.
Windows PowerShell: create the environment with `py -m venv .venv; .venv\Scripts\Activate.ps1`, then run each backend command on its own line.
See documentation/AUDIT.md for status and THIRD_PARTY_LICENSES.md for attribution.

## Version 1.4
Labels, map layers, sun presets, routes, hub sidebar and articles, headlines, sky events, JPL and NEO data, per-type tables. Run migrate, seed, npm install. Set NASA_API_KEY in the server environment. Hosts must serve index.html for unknown paths.

## Version 1.5 (deployment checklist)
1. Render: set DEBUG=0, SECRET_KEY, ALLOWED_HOSTS, CORS_ORIGINS, DATABASE_URL, NASA_API_KEY. Build and start commands are above.
2. Vercel: root `frontend`, set VITE_API_URL to the backend URL.
3. Read THIRD_PARTY_LICENSES.md; Open-Meteo's free API is non-commercial only.
The source cache is in memory, so it clears on restart and is per process.
