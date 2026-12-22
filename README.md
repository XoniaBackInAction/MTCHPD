# HaakProject

Homepage voor [haakproject.nl](https://haakproject.nl). Dit is een tijdelijke pagina van gewone HTML en CSS.
De patroongenerator zelf zit hier nog niet in.

- `public/`: de homepage (tekst in `index.html`, kleuren en indeling in `style.css`)
- `server.js`: kleine webserver die `public/` doorgeeft, zonder extra pakketten
- `infra/`: wat er in Azure nodig is
- `.github/workflows/`: de twee workflows die alles online zetten

Zelf bekijken: open `public/index.html` in je browser, of draai `npm start` en ga naar `http://localhost:3000`.
Testen: `npm test`.

## Online zetten

Er zijn twee workflows, die je allebei zelf start bij **Actions**. Een wijziging op `main` zet niets vanzelf online.

| Workflow | Wanneer | Wat |
|---|---|---|
| **Deploy infrastructure to Azure** | De eerste keer, en na een wijziging in `infra/` of de variabelen | Maakt het App Service-plan en de Web App |
| **Deploy application to Azure** | Na een wijziging aan de website | Test de site, zet hem online en controleert of hij werkt |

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
| `AZURE_LOCATION` | Een andere Azure-regio, zoals `northeurope`, als Azure in West Europe geen plek heeft (*No available instances*). Leeg betekent de regio van de resource group. Laat de waarde daarna staan |
| `CUSTOM_HOSTNAME` | `www.haakproject.nl`, zodra het domein bij TransIP is ingesteld |
| `AZURE_SHARED_PLAN_ID` | Alleen om het App Service-plan van een andere site te delen. Zie de uitleg in `infra/bootstrap.sh` |

### Eigen domein

Eerst de records bij TransIP, dan `CUSTOM_HOSTNAME` in GitHub, dan **Deploy infrastructure to Azure** opnieuw starten.

| Type | Naam | Waarde |
|---|---|---|
| CNAME | `www` | `<AZURE_WEBAPP_NAME>.azurewebsites.net.` (met een punt erachter) |
| TXT | `asuid.www` | De *Custom Domain Verification ID* (Azure-portal > de Web App > Custom domains) |

`haakproject.nl` zonder `www` koppel je één keer met de hand in de Azure-portal, met een A-record en een TXT-record `asuid`.
Laat de MX-records staan. Heeft een MX-record de waarde `@`, dan kan e-mail uitvallen als je het A-record wijzigt.
