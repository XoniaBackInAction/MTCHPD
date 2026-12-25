# HaakProject

Homepage voor [www.haakproject.nl](https://www.haakproject.nl), gebouwd met React, Vite en TypeScript.
De patroongenerator zelf zit hier nog niet in.

- `src/`: de homepage (tekst in `App.tsx`, kleuren en indeling in `style.css`, lettertype en plaatjes in `assets/`)
- `server.js`: kleine webserver die de gebouwde site uit `dist/` doorgeeft, zonder extra pakketten
- `infra/`: wat er in Azure nodig is
- `.github/workflows/`: de twee workflows die alles online zetten

Zelf bekijken: `npm install` (eenmalig), daarna `npm run dev` en open het adres dat verschijnt. Wijzigingen zie je meteen in de browser.
De nieuwe homepage is een React-app (Vite, TypeScript) in `src/`; `npm run build` zet hem klaar in `dist/`.
Zoals online: `npm run build`, daarna `npm start` en ga naar `http://localhost:3000`.
Testen: `npm test`. De tests draaien met [Vitest](https://vitest.dev) en staan in `test/`.

## Online zetten

Er zijn twee workflows, die je allebei zelf start bij **Actions**. Een wijziging op `main` zet niets vanzelf online.

| Workflow | Wanneer | Wat |
|---|---|---|
| **Deploy infrastructure to Azure** | De eerste keer, en na een wijziging in `infra/` of de variabelen | Maakt het App Service-plan en de Web App |
| **Deploy application to Azure** | Na een wijziging aan de website | Test de site, bouwt hem (`npm run build`), zet hem online en controleert of hij werkt. Faalt een test, dan gaat er niets online |

### Eén keer instellen

1. Zet de standaardbranch op `main` bij **Settings > General > Default branch**. GitHub toont de knop om een workflow te starten alleen als de workflow op de standaardbranch staat.
2. Open [Azure Cloud Shell](https://shell.azure.com) (Bash) met je eigen login en draai:

   ```bash
   git clone https://github.com/XoniaBackInAction/MTCHPD.git
   bash MTCHPD/infra/bootstrap.sh
   ```

   Je hebt rechten nodig om rollen toe te kennen, zoals Owner. Het script vraagt eerst of de subscription klopt.
3. Maak bij **Settings > Environments** de omgeving `production`.
4. Zet de waarden die het script toont bij **Settings > Secrets and variables > Actions > Variables**. Het zijn geen wachtwoorden.
5. Start **Deploy infrastructure to Azure** en wacht tot die klaar is. Met plan B1 lopen vanaf dan de kosten.
6. Start **Deploy application to Azure**. De site staat dan op `https://<AZURE_WEBAPP_NAME>.azurewebsites.net`.

Is de naam `haakproject` al bezet in Azure, dan mislukt stap 5. Kies dan een andere naam in `AZURE_WEBAPP_NAME`.

### Extra variabelen

| Variabele | Wanneer |
|---|---|
| `AZURE_APP_SKU` | `F1` om eerst gratis te proberen, zonder eigen domein. Leeg betekent `B1` |
| `AZURE_LOCATION` | Een andere Azure-regio, zoals `northeurope`. Leeg betekent `francecentral`, omdat West Europe geen plek had (*No available instances*). Wijzig dit niet meer als de site eenmaal draait |
| `CUSTOM_HOSTNAME` | `haakproject.nl` (zonder www), zodra het domein bij TransIP is ingesteld |
| `AZURE_SHARED_PLAN_ID` | Alleen om het App Service-plan van een andere site te delen. Zie de uitleg in `infra/bootstrap.sh` |

### Eigen domein

`www.haakproject.nl` is het hoofdadres; `haakproject.nl` stuurt daarnaar door. De workflow koppelt beide en regelt de gratis https-certificaten.

1. Zet deze records bij TransIP. De ingevulde waarden staan in de samenvatting van **Deploy infrastructure to Azure**.

   | Type | Naam | Waarde |
   |---|---|---|
   | A | `@` | Het IP-adres van de Web App |
   | TXT | `asuid` | De *Custom Domain Verification ID* |
   | CNAME | `www` | `<AZURE_WEBAPP_NAME>.azurewebsites.net.` (met een punt erachter) |
   | TXT | `asuid.www` | Dezelfde *Custom Domain Verification ID* |

   - Vervang de bestaande A- en www-records en verwijder AAAA-records van `@` en `www`. Anders komt een deel van de bezoekers op de oude pagina.
   - Laat de MX-records staan. Heeft een MX-record de waarde `@`, dan kan e-mail uitvallen als je het A-record wijzigt.
   - Staat er een CAA-record, voeg dan `0 issue "digicert.com"` toe. Anders krijgt de site geen certificaat.
2. Wacht tot de records overal bekend zijn. Dat kan zo lang duren als de TTL van de oude records.
3. Zet `CUSTOM_HOSTNAME` op `haakproject.nl` in GitHub en start **Deploy infrastructure to Azure** opnieuw.
