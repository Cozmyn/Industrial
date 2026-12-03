# Bakery Line Monitor
Monitorizare MES/SCADA demonstrativă pentru o linie de pâine, în limba română. Nu este un sistem de siguranță sau control industrial; nu include viziune artificială reală.

## Pornire
Necesită Docker cu Compose v2.
```sh
docker compose up
```
Deschide http://localhost:5173. API: http://localhost:3001/api/v1/health. Datele apar progresiv după pornirea simulatorului.

Cele patru servicii sunt web (Vite), api (Fastify), db (PostgreSQL 16), simulator (Node/TypeScript). PostgreSQL păstrează datele într-un volum. Porturile sunt legate la localhost, iar baza nu are port public. Configurația DB trust este exclusiv demonstrativă. Nu expune serviciile în rețea fără autentificare, TLS, secrete și firewall.

## Ecrane
Live View P1/P2/P3; OEE; Rapoarte (CSV/XLSX/PDF); Status linie; Produse și rețete; Alarme; Setări.
Simulare: aceleași pâini traversează cele 3 camere, 3–12 culoare, 6 m/min, capacitate nominală 3600 buc/h, schimburi locale 06–14, 14–22, 22–06. Măsurătorile și toleranțele sunt demonstrative.

## Conturi demo
În Setări, autentificare cu numele operator, supervizor, calitate sau admin. Parola demonstrativă este numele contului urmat de -demo. Aceste conturi sunt publice și nu sunt secrete de producție. Citirea monitorizării este anonimă. Modificările sunt verificate prin roluri în API. Sesiunile sunt în memorie și expiră după 8 ore.
Pentru a exclude seed-ul conturilor, setați DEMO_MODE=false în mediul API înainte de prima inițializare; aceasta nu șterge conturile existente și nu constituie o configurare de producție completă.

## Structură
- apps/web: interfață, componente, 7 module, client REST/WS
- apps/api: calcul, persistență, rapoarte, export, alarme, roluri
- packages/shared: contracte și scheme
- simulator: generator determinist de variații și evenimente
- docs: arhitectură, referințe, integrare și OpenAPI

## Dezvoltare și teste
Node 22 și pnpm 10.11.
```sh
pnpm install --no-frozen-lockfile
pnpm lint
pnpm typecheck
pnpm build
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
```
Vitest rulează numai fișierele unitare *.test.ts/tsx; Playwright rulează separat suitele din tests/e2e. E2E necesită serviciile Compose pornite. GitHub Actions execută verificările și produce artifactul bakery-screenshots cu capturile reale ale ecranelor. Capturile nu sunt încă incluse în repository; pot fi generate prin testul screenshots.spec.ts. Verificați rezultatul CI înainte de a considera shell-ul validat.

## Date reale
Consultați docs/REAL_DATA_INTEGRATION.md, docs/openapi.yaml și docs/examples/detection.json. Adaptorul trebuie să transforme semnalele reale în contractul comun; driver-ele OPC UA/MQTT/Modbus nu sunt implementate. Calibrarea mm/pixel nu poate măsura înălțimea dintr-o singură cameră 2D.

## Limitări
Istoric disponibil de la pornire (nu există backfill artificial). Rapoartele sunt limitate la 31 de zile. OEE folosește P3, timpii înregistrați și capacitatea nominală, nu o certificare MES. Interfața este construită independent cu Tailwind și primitive compatibile shadcn, nu întregul registry shadcn. Verificarea WCAG, exporturilor, securității și dimensionării pentru volum industrial este necesară înainte de producție.

## Live View: pâini și mișcare
Ilustrație SVG cu tăietură în Z, proporții individuale și date pe culoar. Obiectele intră sus, traversează câmpul cu viteza benzii și ies jos fără buclă. Vezi [docs/LIVE_VIEW.md](docs/LIVE_VIEW.md) pentru geometria demonstrativă și integrarea pozițiilor reale.
