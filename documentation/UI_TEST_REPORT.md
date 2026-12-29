# ÉCLORA hierarchy UI test report

## Build

- `npm run build` passes TypeScript checking and the Vite production build.
- The build splits the lazy Earth borders and countries data into smaller chunks.
- The main bundle remains above Vite's advisory 500 kB threshold; this is a warning, not a build failure.

## Hierarchy verified

- Desktop browser at 1280 x 800: Observable Universe, Cosmic Web, Laniakea Supercluster, Virgo Supercluster, Local Group, and Milky Way opened with an intact canvas.
- The breadcrumb showed the completed hierarchy and changed with each level.
- Milky Way showed the Milky Way title, Sagittarius A*, Solar System marker, Orion Nebula, and scale disclaimer.
- Solar System showed the Sun, Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune, Ceres, Pluto, and asteroid-belt hit targets.
- The Logo, Home, breadcrumb, Reset view, search, left-drag, right-drag, and wheel controls remained available.
- No on-screen motion pad or direction buttons are present.

## Previous desktop/mobile checks

- 390 x 844 and 585 x 1266 browser-width runs checked responsive navigation and Solar System/Milky Way layouts.
- Previous browser automation checked drag, rotation, selection separation, and Galaxy/Solar System transitions.

## Not tested

- Native two-finger pinch/twist on a physical touch device.
- Physical-device performance, Safari/Firefox parity, and Android/iOS browser combinations.
- A complete uninterrupted Planet → Earth → Country → City browser pass.
- Every intermediate zoom increment and long-session memory use.
- Live backend-dependent search in the final browser pass.
- Automated pixel/luminance thresholds for overlapping Orion Nebula particles.

## Current interaction updates

- OrbitControls zoom, rotate, and pan speeds are reduced for calmer, easier inspection.
- Planet orbital motion and per-planet axial rotation are active; Earth has an explicit axial tilt and a visible self-rotation.
- The Earth shader uses the current UTC to calculate the subsolar direction, with separate day and night texture samples and a visible twilight transition.
- Country, state/province, and city labels are loaded lazily and become visible at close zoom levels.
- Django and Vite can be launched together with `run.ps1` or the VS Code `Run ECLORA` task.
- Earth left-drag and touch-drag now rotate the globe itself. Right-drag remains available for view rotation, and the cursor becomes grabbing during direct Earth drag.

## Cosmic Chronicle refresh — 28 December 2026

- Reworked the Chronicle into a responsive editorial-style archive with a clearer hero, archive counts, category navigation, keyword search, year filtering, and newest/oldest sorting.
- Added a dedicated Achievements category and All moments view; retained Space History, Latest News, Upcoming, and Incidents & lessons.
- Added 14 curated achievement records covering Sputnik 1, Yuri Gagarin, Apollo 8 and 11, Mars Pathfinder, Voyager 1, Hubble, ISS assembly, the first black-hole image, Perseverance, Webb's first images, DART, Chandrayaan-3, and Aditya-L1.
- Added an Apollo 13 in-flight emergency record. Existing backend incident records (Apollo 1, Challenger, Columbia, and the Iridium–Cosmos collision) remain available and are merged with the curated content without duplicate titles.
- Added a more readable article-detail view, contextual source links, and NASA Image Library lookup with a graceful fallback if the image service is unavailable.
- Curated milestone records are presentation-layer data in `frontend/src/Chronicle.tsx`; no database migration or destructive backend change is required.

### Verification status for this refresh

- TSX syntax transpilation: passed.
- Full TypeScript/Vite production build: not verified in this environment because `npm ci` did not complete before the execution timeout; the working copy had no installed dependencies. Run `npm ci` and `npm run build` locally before deployment.
- Browser interaction, image loading, mobile layout, and API-backed Chronicle records: pending manual browser verification.
