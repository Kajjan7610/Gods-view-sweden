<div align="center">

# 🇸🇪 God's Eye View Sverige

**En vidareutvecklad svensk version av [God's Eye View](https://github.com/bilawalsidhu/gods-eye-view), av Kaj Obst**

📣 [Läs om bygget på LinkedIn](https://www.linkedin.com/posts/kaj-obst_aemppnadata-opendata-gis-ugcPost-7524923240801181696-Kv62/)

![God's Eye View Sverige: titeln över Sverige med flyget live](docs/media/sverige/sverige-hero.gif)

<sub>For promotional purposes only. 3D: Google Maps via Cesium ion.</sub>

</div>

### ▶ Se filmen (röst: elevenlabs.io)

https://github.com/user-attachments/assets/3c0c9eac-8139-45bc-be9b-ebba84d24391

_28 sekunder med berättarröst: varje flyg över Sverige och Stockholm i rörelse just nu, och varje stad i siffror. For promotional purposes only. Alla källor står i slutskylten. Berättarrösten är gjord med elevenlabs.io; musiken är vår egen, syntetiserad för filmen._

**På YouTube** (röst: elevenlabs.io, egen musik): [Live-filmen](https://youtu.be/cEchnLCtbl8) (varje flyg och tåg i realtid, varje stad i siffror) · [Kulturarvsfilmen](https://youtu.be/b-geEkgsc-Q) (fornlämningar, flyg och tåg på en karta) · [Stockholm i rusningstid](https://youtu.be/F-Njl4Toe_k) · [Sverige just nu](https://youtu.be/EebGNnmptv0) (väder, el, tjäle och himlen över Kiruna) · [Här bor vi](https://youtu.be/4areFwkL79Y) (befolkning per km² och varje kommun i siffror) · [Från rymden till förarplatsen](https://youtu.be/mcER9iULS3E) (satellit, flyg och färja) · Shorts: [Flyget just nu](https://youtube.com/shorts/jM3USWHju-0) · [Kulturarv](https://youtube.com/shorts/j63oMbhnIP4) · [Stockholm](https://youtube.com/shorts/M46EeLXPF_I) · [Sverige just nu](https://youtube.com/shorts/yyWEEK8z9gE) · [Här bor vi](https://youtube.com/shorts/DVGt0yqRqSk) · [Från rymden till förarplatsen](https://youtube.com/shorts/n2cW-_g8CFQ)

Ett digitalt jordklot med hela världen live: flyg, satelliter, fartyg, jordbävningar och bränder från över 110 datakällor. Ovanpå det ligger Sveriges öppna data: **29 svenska API:er och dataset och 43 datatyper från 16 myndigheter och tjänster**, med hela gränssnittet på svenska.

Grunden är [God's Eye View](https://github.com/bilawalsidhu/gods-eye-view) av Bilawal Sidhu och Sameh Khamis ([Halfpixel](https://halfpixel.ai)), öppen källkod under [MIT-licensen](LICENSE). Den här forken är ett fristående hobbyprojekt utan koppling till eller stöd från originalets upphovsmän. Fel i de svenska delarna rapporteras här, inte i originalet.

> 🚧 **Under utveckling.** Det här är en grund som byggs vidare på. Nya svenska datalager och funktioner kommer löpande, och en del kan ändras på vägen. Ändringarna loggas i [SVERIGE.md](SVERIGE.md).
>
> _English: Work in progress. This is a foundation that will keep growing, with more Swedish data layers on the way._

**▶ Prova själv:** [Kom igång på 15 minuter](docs/KOM-IGANG.md). Gratis, körs på din egen dator, och de svenska nycklarna klistras in direkt i appen. Du skaffar egna nycklar, och varje källas villkor gäller dig; den svenska versionen bygger på öppna data och använder inte källor som kräver tillstånd, som OpenSky och TomTom; flyg kommer från adsb.lol (ODbL).

![110+ datakällor, 29 svenska API:er och dataset, 43 datatyper från Trafikverket, SMHI, Swedavia, Samtrafiken, Polisen, MCF, Krisinformation.se, SCB, Kolada, Valmyndigheten, Socialstyrelsen, Naturvårdsverket, Riksantikvarieämbetet, Elpriset just nu, SLU och SEEC samt IRF](docs/media/sverige/kallor.webp)

### Det här är tillagt

<table>
<tr>
<td width="50%"><img src="docs/media/sverige/flygtavlan.webp" alt="Arlandas flygtavla med avgångar och köer"><br><b>Flygtavlan</b>: Swedavias tio flygplatser, hela dagens avgångar och ankomster och köerna i säkerhetskontrollen</td>
<td width="50%"><img src="docs/media/sverige/cockpit.webp" alt="Cockpit i ett plan på 37 000 fot över Västergötland"><br><b>Cockpit</b>: i ett plan över Sverige, med Swedavias rader, flygväder och vädret på marken från SMHI</td>
</tr>
<tr>
<td colspan="2"><img src="docs/media/sverige/forarvy-buss.webp" alt="Förarvy från SL:s buss linje 2 på en gata i Stockholm i 3D, med linje, senaste rapport, fart och källa i HUD:en"><br><b>Förarvy</b>: kliv in i en buss, spårvagn eller ett tåg och åk med från förarens höjd, här SL:s linje 2 i Stockholm. Välj fordonet och tryck C. Bussar och spårvagnar följer linjens sträckning mellan positionsrapporterna, och HUD:en säger ärligt hur långt efter realtid fordonet visas</td>
</tr>
<tr>
<td><img src="docs/media/sverige/vagkameror-3d.webp" alt="Trafikverkets vägkamera med livebilden lagd i 3D-scenen"><br><b>Vägkameror i 3D</b>: drygt 1 500 av Trafikverkets kameror med livebilden placerad i scenen</td>
<td><img src="docs/media/sverige/stadsdossier-sevart.webp" alt="Stadsdossiern för Uppsala med Uppsala slott utpekat"><br><b>Stadsdossier</b>: en panel för varje ort, här Uppsala med fliken Sevärt från Wikidata</td>
</tr>
<tr>
<td><img src="docs/media/sverige/stadsdossier-befolkning.webp" alt="Göteborgs befolkning med kurva i stadsdossiern"><br><b>Varje stad</b>: folkmängd från SCB och Kolada, här Göteborg</td>
<td><img src="docs/media/sverige/stadsdossier-val.webp" alt="Malmös skattesats, inkomst och kommunval"><br><b>Varje stad</b>: skatt, inkomst, arbetslöshet och kommunvalet, här Malmö</td>
</tr>
<tr>
<td><img src="docs/media/sverige/fartkameror.webp" alt="Fartkameror som pilar över Stockholm och listan i dossiern"><br><b>Fartkameror</b>: Trafikverkets cirka 2 800 platser, vridna åt det håll kameran pekar</td>
<td><img src="docs/media/sverige/kraftsystemet.webp" alt="Pilar för elflödet mellan elområdena SE1–SE4 och grannländerna"><br><b>Kraftsystemet</b>: flödena mellan elområdena och grannländerna från ENTSO-E</td>
</tr>
<tr>
<td><img src="docs/media/sverige/koer-essingeleden.webp" alt="Essingeleden i rött och gult i fredagsrusningen, med en vägkamera öppen"><br><b>Köer och vägkameror</b>: Trafikverkets restider och flöden färgade efter läget just nu, här Essingeleden i fredagsrusningen</td>
<td><img src="docs/media/sverige/befolkning-km2.webp" alt="Stockholm täckt av rutor färgade efter hur många som bor där"><br><b>Befolkning per km²</b>: SCB:s 1 km-rutor, här Stockholm; längre ut summeras rutorna</td>
</tr>
<tr>
<td><img src="docs/media/sverige/skyddad-natur.webp" alt="Naturreservat i grönt och tillträdesförbud i orange i Stockholms skärgård"><br><b>Skyddad natur</b>: reservat, Natura 2000 och tillträdesförbud för fågel- och sälskydd, här Stockholms skärgård</td>
<td><img src="docs/media/sverige/visby-varldsarv.webp" alt="Visby innerstad med de skyddade byggnaderna markerade"><br><b>Världsarv och skyddad bebyggelse</b>: Riksantikvarieämbetets register, här Visby innerstad</td>
</tr>
<tr>
<td><img src="docs/media/sverige/kiruna-himlen.webp" alt="Kiruna i 3D med bilden från IRF:s firmamentkamera i stadsdossiern"><br><b>Himlen över Kiruna</b>: IRF:s firmamentkamera i stadsdossiern när det är mörkt</td>
<td><img src="docs/media/sverige/vadervarningar.webp" alt="Sverige med SMHI:s varningsområden och regnradarn"><br><b>Väder just nu</b>: SMHI:s varningar och regnradarn över Sverige</td>
</tr>
</table>

- **Flyg:** följ ett plan i luften från tavlan, dagens rutter på globen, METAR och TAF, och en svensk lägesbild i cockpit.
- **Sökrutan:** skriv ett flygnummer (SK1415) så hittas planet, ett flygbolag ("SAS") så visas bara dess flyg, eller en adress så markerar en nål exakt var den ligger. Ortsförslagen skickar inte text som kan vara privat till sökmotorn.
- **Förarvy:** åk med en buss, spårvagn eller ett tåg i 3D från förarens höjd: välj fordonet på kartan och tryck C. Bussar och spårvagnar från 16 regionala trafikbolag följer linjens sträckning (Trafiklab GTFS Regional, CC0) mellan positionsrapporterna; tåg och fordon utan känd sträckning går rakt, och HUD:en säger vilket.
- **Varje stad:** stadsdossiern (panelen STAD) för svenska orter med folkmängd, skatt, inkomst, val, läget just nu, tåg från stationen, bussar och spårvagnar från största hållplatsen, Sevärt och ett besökspass. Fliken STATISTIK har Koladas nyckeltal, bland dem räddningstjänstens responstider; BEFOLKNING och SAMHÄLLE har siffror från SCB; NU visar virus i avloppsvattnet (SLU och SEEC, CC BY 4.0) och himlen över Kiruna från IRF:s firmamentkamera (CC BY 4.0).
- **Väg och trafik:** tåg i realtid färgade efter försening, bussar och spårvagnar från 16 regionala trafikbolag, väglag, vägväder, köer och restider, rastplatser, tjäldjup, kollektivtrafikstörningar, störningar i tågtrafiken och Trafikverkets vägfärjor med nästa avgångar.
- **Väder, kris och infrastruktur:** SMHI:s väder, varningar, radar, luftkvalitet och vattenföring, blixtnedslag från DMI, små jordskalv i norra Europa från EMSC, VMA och krisnyheter från Krisinformation.se, Polisens händelser, norrskensprognos, elpris per elområde, kraftsystemets flöden, vindkraftverk, sjöväder och strålning.
- **Natur och kulturarv:** skyddad natur med nationalparker, reservat, Natura 2000 och tillträdesförbud, fornlämningar med världsarv och skyddad bebyggelse, och leder och friluftsanordningar.
- **Då och nu:** Lantmäteriets historiska flygfoton (CC0) över kartan, referensåren 1960 och 1975 och åren 1993–2005, där Lantmäteriet har flugit, med flygåren och skarvarna mellan fotona och knappen DÅ | NU, en avdelare med det gamla fotot till vänster och dagens karta till höger, och ▶ SPELA, som tonar fram åren 1960–2005 ett i taget och slutar på dagens karta; där det saknas foto syns dagens karta.
- **Befolkning och samhälle:** befolkning per km², kommuner och län, valdistrikten i riksdagsvalet 2026, brand- och polisstationer, skyddsrum, sjukhus och akuter samt butikskedjor.
- **Berättelser:** "Natten över Sverige" och "Elens resa", med levande siffror i bildtexterna och svensk berättarröst (elevenlabs.io).
- **Sparläge:** knappen 3D/2D, eller `?globe=lite`, startar utan Google 3D Tiles så att hemmabruk inte drar av Googles kvot.

### Kom igång

```
npm ci
npm run dev
```

Öppna http://localhost:4173/?lang=sv (kräver Node 24, från 24.14.0, eller Node 26). De flesta svenska källor behöver ingen nyckel. Kostnadsfria nycklar behövs för några: Trafikverkets för vägkameror, tåg och störningar i tågtrafiken, väglag, vägväder, vägfärjor, köer och restider, tjäldjup, rastplatser och fartkameror; Trafiklabs för bussar och spårvagnar, kollektivtrafikstörningar och stadsdossierns lokaltrafik; Swedavias för flygtavlorna; ENTSO-E:s för kraftsystemet; och ett gratis Geotorget-konto hos Lantmäteriet (användarnamn och lösenord) för de historiska flygfotona. Nycklarna läggs i `.env` (se `.env.example`) eller i appen. Esris satellitbild kräver en gratis ArcGIS-nyckel; utan den visas OpenStreetMap. Alla svenska tillägg, nycklarna och en logg över varje ändring finns i **[SVERIGE.md](SVERIGE.md)**. Källor och villkor finns i **[DATA_SOURCES.md](DATA_SOURCES.md)**.

### Bygger du vidare?

Du får gärna använda, ändra och bygga vidare på projektet. Licensen är MIT. Jag vill bara att du nämner var det kommer ifrån:

- **Behåll [LICENSE](LICENSE)** med båda copyrightraderna (Bilawal Sidhu och Kaj Obst). Det är licensens enda krav.
- **Nämn projektet** i din README, i appen eller i ditt inlägg och länka hit. Det är en vänlig begäran, inte ett licenskrav, men den betyder mycket. Till exempel:

  > Bygger på [God's Eye View Sverige](https://github.com/Kajjan7610/Gods-view-sweden) av Kaj Obst, som i sin tur bygger på [God's Eye View](https://github.com/bilawalsidhu/gods-eye-view) av Bilawal Sidhu.

- **Kalla inte ditt projekt "God's Eye View Sverige"** och ge inte sken av att det är mitt eller originalets. Ge det ett eget namn.

Knappen **Cite this repository** i sidopanelen på GitHub ger en färdig källhänvisning ([CITATION.cff](CITATION.cff)).

Varje ändring testas på GitHub: [![CI](https://github.com/Kajjan7610/Gods-view-sweden/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Kajjan7610/Gods-view-sweden/actions/workflows/ci.yml) [![Sweden checks](https://github.com/Kajjan7610/Gods-view-sweden/actions/workflows/sweden-checks.yml/badge.svg?branch=main)](https://github.com/Kajjan7610/Gods-view-sweden/actions/workflows/sweden-checks.yml)

> **English:** You are welcome to use, modify and build on this project under the MIT license. Keep the [LICENSE](LICENSE) file with both copyright lines; that is the license's only requirement. I also ask that you credit the project, for example: *"Based on [God's Eye View Sverige](https://github.com/Kajjan7610/Gods-view-sweden) by Kaj Obst, built on [God's Eye View](https://github.com/bilawalsidhu/gods-eye-view) by Bilawal Sidhu."* Please give your project its own name rather than presenting it as this one.

<sub>Bilderna är tagna i God's Eye View Sverige med Google Photorealistic 3D Tiles och de svenska datalagren, med källhänvisningen synlig i bild. Se [docs/media/README.md](docs/media/README.md).</sub>

---

<sub>Nedan följer originalprojektets README (på engelska). Den beskriver originalet, och allt i den finns inte i den svenska versionen. Vad som gäller här står ovan och i [SVERIGE.md](SVERIGE.md).</sub>

---

<div align="center">

# 🌐 God's Eye View

[![CI](https://github.com/bilawalsidhu/gods-eye-view/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/bilawalsidhu/gods-eye-view/actions/workflows/ci.yml) [![Reached #1 on GitHub Trending](https://img.shields.io/badge/%231_GitHub_Trending-thank_you!-F0A63C?style=flat-square&logo=github)](https://x.com/bilawalsidhu/status/2093798887815348521)

### A spy-satellite simulator in your browser — then you realize the sources are public and the data is real.

Photorealistic 3D globe. Live aircraft, ships, satellites, earthquakes, traffic, and public cameras. Hands-free voice control powered by a realtime AI agent.

_No place left behind._

▶️ **From the project behind the viral God's Eye View series** _(formerly WorldView)_ — [5M+ on YouTube](https://youtube.com/playlist?list=PL6qSg2I-7_koPbDnSMo0QeeHX_RknA2uv&si=nBGYMoHWQw41v93Q) · [25M+ across socials](https://www.google.com/search?q=god%27s+eye+view)

🏆 **Reached #1 on GitHub Trending, daily and weekly · August 2026**

**[#8 Product of the Day](https://www.producthunt.com/products/god-s-eye-view?launch=god-s-eye-view)** · Hunted by Chris Messina, creator of the hashtag

God’s Eye View™ is a trademark of Metaversity LLC, used under license by Halfpixel, Inc. [Official download page](https://godseyeview.ai/download/).

🏆 **#1 on GitHub Trending**, daily and weekly · **[#8 Product of the Day](https://www.producthunt.com/products/god-s-eye-view?launch=god-s-eye-view)**, hunted by Chris Messina · _“pretty cool”_ — [Brendan Eich](https://x.com/BrendanEich/status/2094592096401490266), creator of JavaScript · Featured on **[Pinokio](https://pinokio.co/posts/01m1m4p9xxm3qw7dnnpj2wr93g)**

⚡ **Start without API keys.** Install with [Pinokio](https://pinokio.co/apps/github-com-bilawalsidhu-gods-eye-view) or run locally from the terminal. Add optional keys inside the app. **[→ Quick Start](#-quick-start)**

</div>

---

<div align="center">

**[Quick Start](#-quick-start) · [First Five Minutes](#-the-first-five-minutes) · [Talk to It](#-talk-to-it) · [What's Live](#-whats-on-the-globe) · [Under the Hood](#-under-the-hood) · [Keys & Costs](#-api-keys) · [Contributing](CONTRIBUTING.md)**

</div>

---

## 🌍 Why This Exists

God's Eye View brings public signals into one explorable globe. Track the world live. Talk to it. Break it. Extend it.

Flight transponders, ship beacons, orbital elements, seismographs, and public cameras already tell us a lot about the world. God's Eye View puts them in the same place, so you can move between a global picture and an individual aircraft, ship, or street. It runs locally in your browser, with source code you can inspect and extend.

> Half the magic is that it looks like a forbidden cockpit. The other half is that every line of code is inspectable.

Most feeds are live or regularly refreshed. Traffic is simulated along real
roads using aggregate location data. CCTV camera poses and rocket launch
trajectories are coarse estimates.

Start with the included data sources, then add your own. Each layer is a separate module.

---

## 🎛️ What This Thing Does

- **🛩️ Cockpit view:** Ride inside a tracked flight — the camera holds the terrain under you all the way down.
- **📡 Nearby** — On a selected item’s card, choose a radius from 25 to 1,000 km to explore nearby contacts. Open a contact for details or enter an aircraft’s cockpit from its card.
- **🎯 Click-to-track anything:** Camera locks on, draws a fading trail, surfaces full metadata — and a tracked fire or vessel hands you off to the nearest live camera in one click.
- **🖊️ Voice whiteboard:** Speak annotations onto the world — real boundary polygons, marks, and routes.
- **🛫 3D fleet:** 122 procedural models drawn life size by type — airliners, business jets, helicopters, drones, ships, buses, trams and trains — and every contact within 3 km of the camera swaps from glyph to its 3D model.
- **🎨 Reskin reality:** GLSL sensor looks over the normal globe — CRT, NVG, FLIR/thermal, Noir.
- **🟩 Detection overlay:** Screen-space bounding boxes and IDs on everything in view.
- **🖥️ Tactical HUD:** Heads-up display with live telemetry.
- **🌐 Context** — Pick an item on the globe to open its card. With nothing selected, Inspect describes the current view. Depending on the layer and zoom, it shows items in view, the closest available items outside it, worldwide totals or a sample of loaded records.
- **🎥 Scene director:** Capture cinematic camera tours for clips and demos.
- **🔗 Share Links:** Camera, style, layers, and even one tracked target serialize into a URL — a live target is a handoff, not a bookmark.
- **🏠 Reset Globe:** One control — or one sentence — back to the full Earth.
- **🌦️ Weather:** Animate GFS or ECMWF forecast wind, replay observed radar, satellite clouds and lightning on one timeline, and follow NHC/CPHC and JTWC cyclone tracks. No key needed.
- **📷 Mapped ALPR cameras:** License-plate-reader camera locations tagged in OpenStreetMap, one city at a time. Locations and tags only; no key needed.
- **🔭 Satellite passes:** Ask by voice when any loaded satellite next rises over you: rise, peak and set times, and whether you can see it.
- **🔎 Analyst answers:** Count, filter and rank satellites, datacenters and dams by voice, alongside flights, ships, fires and quakes; answers say when a feed is stale or on a fallback.
- **🧭 Tilt and North Up:** Switch between straight-down and a 35° oblique, or put north at the top, while a tracked target stays centered.
- **🔍 Keyless search:** Type decimal coordinates, a two-dimensional WGS84 `geo:` URI (for example, `geo:39.7392,-104.9903`), or a bundled city or landmark to fly there with no geocoder request; other names use Google when configured, then Photon and Nominatim.
- **📦 Shareable scenes:** Import, preview and share Director scenes as files or bundles, with camera anchors, authored moves and data packs.
- **🌊 Nepal flood scene:** Replay the Bhote Koshi flood: flood path, witness sources and before-and-after imagery (bundled data is non-commercial; see [DATA_SOURCES.md](DATA_SOURCES.md)). _Not offered in the Swedish version._

---

<div align="center">

[![YouTube video about the God's Eye View open source release](https://img.youtube.com/vi/GRJaKcXZS94/maxresdefault.jpg)](https://www.youtube.com/watch?v=GRJaKcXZS94)

▶️ **[The full walkthrough of everything below, on YouTube](https://www.youtube.com/watch?v=GRJaKcXZS94)**

</div>

## ⚡ Quick Start

**Local setup needs no account or API keys.** The app opens with
OpenStreetMap and keyless terrain; in the Swedish version Esri satellite
imagery needs a free ArcGIS key (`ARCGIS_API_KEY`), and OSM stays the fallback.
Flights, satellites, earthquakes, public
cameras, radio, and launches are available without keys.

For photorealistic 3D, add a **Cesium ion token** for eligible personal,
non-commercial use, or a **Google Maps key** for the direct, metered route and
Google place search. Provider terms and quotas apply. Add keys through the
app's **POWER UP** panel; [Keys & Costs](#-api-keys) explains the options.

> **Already installed?** Update to the latest version. Older versions query
> public OpenStreetMap Overpass servers, which now refuse them, so Traffic
> and ALPR stay empty until you update.

### Path 1 — One click, no terminal

1. Install or update [Pinokio](https://desktop.pinokio.co/) to **8.2 or later**.
2. Open [God's Eye View in Pinokio](https://pinokio.co/apps/github-com-bilawalsidhu-gods-eye-view).
3. Click **Install**, then **Start**.

Available on **Windows, macOS, and Linux**. The Pinokio maintainer reports
cross-platform testing of the fixed installer. The launcher installs the
locked dependencies, finds a free local port, and opens the app in your system
browser. The Server menu item keeps the launcher console available.

**Tried before and installation failed?** Update Pinokio and try again.
Version 8.2 fixes the launcher installation issue;
[details from the Pinokio maintainer](https://pinokio.co/posts/01m1m4p9xxm3qw7dnnpj2wr93g).

**Using an older launcher or opening the embedded view manually?** If the globe
is very choppy, before treating that as a GPU
compatibility or minimum-hardware problem, copy the local server URL shown by
Pinokio and open the same URL in your normal hardware-accelerated browser. One
Pinokio 8.2.0 user reported severe stutter in Pinokio's embedded view that went
away when the same running server was opened in an external browser ([#365](https://github.com/bilawalsidhu/gods-eye-view/issues/365)).
That points to the embedded browser rather than the app server or your
hardware; it does not establish a minimum GPU requirement.

### Path 2 — Terminal / coding agent

Use **Node.js 24.x (24.14.0 or later) or 26.x**; 24.22.1 or later (26.12.1 or
later on 26) includes the October 21, 2026 security fixes, among them
CVE-2026-111497. The setup doctor warns about Node 25, which is end-of-life.

```bash
git clone https://github.com/bilawalsidhu/gods-eye-view.git
cd gods-eye-view
npm ci
npm run doctor
npm run dev
```

Open **`http://localhost:4173`**. Choose **Space Missions**, **Environmental**,
or **Explore Manually** from the first-run panel.

<details>
<summary>Startup performance</summary>

A point-in-time M5/Chrome capture measured a median 1.86-second cold start.
This is a comparison baseline, not a guarantee for your machine or connection.
See [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

</details>

**macOS shortcut:** `./scripts/dev-fresh.sh` clears the Vite cache and pulls any
configured keys straight from the Keychain. It starts keyless too.

### Path 3 — Docker

No Node install needed; the container publishes the same dev server.

```bash
git clone https://github.com/bilawalsidhu/gods-eye-view.git
cd gods-eye-view
docker compose up
```

Open **`http://localhost:4173`** as above. Everything the app saves stays in the folder you cloned, so `docker compose down` never loses anything:

- `.env` - your API keys, whether saved from Provider Settings or typed in by hand
- `.gev-cache/` - downloaded map and satellite data, so later starts are faster; in the Swedish version also `.gev-cache/state`, the daily budgets and pauses of sources that count per IP or key (adsb.lol, CelesTrak, Swedavia, Trafiklab), which a start without Docker keeps in the machine's state folder instead (`GEV_STATE_DIR`, by default `%LOCALAPPDATA%\gev-state` on Windows, `$XDG_STATE_HOME/gev` or `~/.local/state/gev` elsewhere)
- `.gev-logs/` - logs

Back up that folder and you've backed up everything; delete `.env` to forget your keys. Source edits still hot-reload. The port is published to `127.0.0.1` only, so the default matches the native one.

The local MCP server and ChatGPT OAuth voice are not available under Docker; use an OpenAI API key for voice.

Publishing it wider is the [Sharing an instance](#-sharing-an-instance) opt-in, and it hands out **Provider Settings** too: the launcher trusts the container gateway as this machine, and a wider publish delivers everyone else from that same address. For an instance you mean to share, put the keys in `.env` by hand instead. [SECURITY.md](SECURITY.md) has the detail.

When you widen the publish, also set `GEV_KEY_SETUP_TRUSTED_PEERS=none` so the launcher trusts no gateway address.

```bash
GEV_KEY_SETUP_TRUSTED_PEERS=none docker compose up
```

Compose forwards `GEV_KEY_SETUP_TRUSTED_PEERS` and `GEV_ALLOWED_HOSTS` from your
shell or the project's `.env`; an exported shell value takes precedence. You can
also put `GEV_KEY_SETUP_TRUSTED_PEERS=none` in `.env` for a persistent setting.
Unset or blank trusted peers retain automatic gateway discovery; `none` explicitly
disables it. The startup log confirms that no additional peers are trusted.

<details>
<summary>Running on Linux, a NAS, or behind a reverse proxy</summary>

Run it as the user who should own the files it writes. `id` shows the numbers; for yourself on Linux:

```bash
env UID=$(id -u) GID=$(id -g) docker compose up
```

On a NAS, clone onto the share you want the data on and use the share owner's ids:

```bash
cd /volume1/docker
git clone https://github.com/bilawalsidhu/gods-eye-view.git
cd gods-eye-view
env UID=1026 GID=100 docker compose up -d
```

Keep the `env`: bash treats `UID` as read-only, so a plain `UID=1026` in front of a command is silently ignored. If the container can't write the checkout, it says so at start. Docker Desktop on macOS and Windows maps ownership for you.

On SELinux hosts (Fedora, RHEL), compose mounts the checkout with `:z` so the container may read it; Docker may relabel the checkout for container access, which can take a moment on a large checkout. Without that, the start fails with `Cannot find module '/app/scripts/docker-start.mjs'`.

Behind a reverse proxy, put your keys in `.env` or pass them as environment variables - Provider Settings refuses proxied requests on purpose - and add the hostname you serve it on, for example `GEV_ALLOWED_HOSTS=globe.example.lan` (see [Sharing an instance](#-sharing-an-instance)). The map routes compare the browser's `Origin` with the `Host` the server sees, so the proxy must pass the original `Host` and, when it terminates TLS, `X-Forwarded-Proto`. Caddy does both by default; for nginx add `proxy_set_header Host $http_host;`, `proxy_set_header X-Forwarded-Proto $scheme;` and `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`. On an install outside Docker, that forwarding header also rate-limits the proxy's users apart from your own browser. Under the default Docker bridge network every client on the host, your browser included, reaches the container from its gateway address and shares one Overpass bucket.

</details>

<details>
<summary>IPv6-only networks, rebuilding, and the test suites</summary>

The launcher reads the IPv4 default gateway, so an IPv6-only Docker network
finds none: it logs `No default gateway; Provider Settings stays loopback-only`
and the panel refuses every save. Put your keys in `.env` by hand there, or name
the gateway yourself with `GEV_KEY_SETUP_TRUSTED_PEERS` after reading
[SECURITY.md](SECURITY.md).

`node_modules` deliberately stays inside the image, so it survives in an
anonymous volume across restarts: after a `git pull` that changes dependencies,
recreate it with `docker compose down -v && docker compose up --build`. The
image also skips Puppeteer's Chromium download, which keeps it small but leaves
`npm run test:track` to the host — `npm run build` and `npm test` run fine in
the container.

</details>

### Path 4 — GitHub Codespaces (cloud, no local install)

Codespaces requires a GitHub account. Overpass queries and OpenAI voice token
requests return HTTP 403 through its forwarded HTTPS URL, even with API keys
in `.env` and `GEV_ALLOWED_HOSTS` configured. Use a local setup for these features.

The codespace runs the dev server in a cloud workspace, so Node and the dependencies
never touch your machine. The globe still renders in your own browser, so it
needs the same graphics there as any other path. GitHub Free includes 120
core-hours a month with no card on file — about 60 hours on the default 2-core
machine. Org and Enterprise plans include no free quota; current terms and
quotas apply.

1. Fork this repository, then open **your fork** on GitHub.
2. Click the green **Code** button, the **Codespaces** tab, then **Create codespace on main**.
3. In the codespace terminal:
   ```bash
   nvm install 24 && nvm use 24
   npm ci
   npm run doctor
   GEV_ALLOWED_HOSTS="$CODESPACE_NAME-4173.$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN" npm run dev
   ```
4. Open the **Ports** tab, find `4173`, and click the globe icon to open it in
   the browser. The port is private by default, so the URL asks for your GitHub
   login. Keep it private: a public port lets anyone use the app and the keys
   in your `.env`.

`GEV_ALLOWED_HOSTS` there is required, not optional. The dev server answers only
the hostnames it trusts, and a forwarded port arrives on
`$CODESPACE_NAME-4173.$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN`. Without it the
page is `Blocked request. This host is not allowed.` Leading-dot wildcards are
ignored on purpose, so pass that exact name.

⚠️ **A codespace is reachable from the internet.** Treat it as the
wider-publish case in [Sharing an instance](#-sharing-an-instance). Provider
Settings is unavailable on the forwarded URL. Never commit your workspace
`.env`. [SECURITY.md](SECURITY.md) has the threat model.

### Then power it up — in the app, not in a file

For a local setup, keys are upgrades, not prerequisites. When you want one,
click the **POWER UP** chip in the bottom-right corner: Provider Settings lists every supported key,
what it switches on, and where to get it. Paste, hit **SAVE KEYS**, and the app
restarts itself with the new capability on. Once everything is configured the
chip reads **POWERED UP** — and if a compact layout hides it, `?setup=1`
reopens the same panel.

- **Where keys land:** Pinokio → the app's ignored `pinokio/ENVIRONMENT`; a
  terminal clone → the repo-root `.env`. Either file is made owner-only
  _before_ a secret is written into it. These are local plaintext files,
  excluded from Git; the app uses your keys to contact the providers.
- **Keys you already have stay yours:** values from your shell or the macOS
  Keychain show as _configured externally_ and are read-only to the panel.
- **What to get first:** the free [Cesium ion](https://cesium.com/ion) token
  (eligible personal, non-commercial use; current terms and quotas apply) for
  photorealistic 3D and world terrain; a Google Maps key only for the
  billing-enabled, metered route + Google place search; OpenAI when you want to
  talk to the world. Full map, costs included, in [Keys & Costs](#-api-keys).

<details>
<summary>Older Pinokio versions and credential storage</summary>

Do not enter credentials in Pinokio 8.0.40's native **Configure** panel: that
release does not save this nested app file correctly, and it logs submitted
values. Use **POWER UP → Provider Settings** inside GEV instead. The Pinokio
8.2 announcement fixes installation; it does not establish that this separate
Configure issue is resolved. On macOS, the Keychain via
`./scripts/dev-fresh.sh` remains the stronger storage option.

</details>

The server binds to **localhost** on both paths, and Provider Settings answers
requests only from your machine. Browser-side keys (Google Maps, Cesium ion)
must be restricted at their providers — [SECURITY.md](SECURITY.md) shows how,
and it carries the LAN-sharing rules alongside [Keys & Costs](#-api-keys).

---

## 🕐 The First Five Minutes

Choose a first-run mission, or try these in order. Your starting basemap depends on the keys you've added.

1. **Light up the sky.** Turn on **Live Flights** in Data Layers — thousands of live aircraft, gliding on real telemetry, detection mesh already reading the scene. Click one: the camera locks on, a trail draws behind it, and its live telemetry card comes up.
2. **Take the controls.** Hit **COCKPIT** on your tracked plane and ride it down, switching sensors mid-flight: NVG into Ironbow FLIR.
3. **Drop into a busy airport.** Search one and descend to the taxiways with **3D** aircraft on — grounded contacts, taxi trails, the whole apron working in real time.
4. **Look through a public camera.** Turn on **Cameras** over Austin, London, California, Finland, or Delaware (live video). The feeds aren't webcam embeds — they project _into_ the 3D city. Cycle coverage to **VIEWSHED** and every camera draws its estimated coverage volume — where it reaches, and where it goes blind.

5. **Track something in orbit.** Turn on **Satellites** and click the ISS to select it — the camera centres it and shows its orbit ring — then click it again, or press **Follow** on its card, to ride along at orbital distance.

6. **Switch the optics.** Tap `1`–`6` — CRT, NVG, FLIR — and the whole live planet re-renders through a different sensor.
7. **Talk to it** _(needs an OpenAI key)_: _"Take me to LAX and select the nearest airborne aircraft."_
8. **Come home.** Hit **Reset Globe** — or just say _"zoom out to a globe view."_

**Keyboard:** `1`–`6` visual styles · `H` HUD · `D` detection · `C` CCTV · `` ` `` frame rate · `Esc` out. Trackpad pinch zooms the globe.

---

## 🛩️ The Cockpit

> Every plane should let you do this.

Real-time cockpit mode, built from live flight data: the camera rides your contact with real terrain holding underneath, all the way down — sensor styles come along for the ride, and **Contacts** keeps the 250 km roster one click away: jump plane to plane and fall straight into the next cockpit.

The cockpit even carries its own briefing strip: nearby live signals, regional headlines, and real local weather — with an opt-in **WX** mode that renders volumetric clouds from actual observations around your aircraft.

---

## 🎙️ Talk to It

The standalone app offers **OpenAI** and **Gemini** under **AI Provider** in Settings, one choice shared by voice and chat. OpenAI is the initial default; your choice is saved in this browser. To use Gemini, add `GEMINI_API_KEY` in Provider Settings or your local `.env` file, then select Gemini. `GEMINI_LIVE_MODEL` defaults to `gemini-3.8-live`. The permanent key stays on the local server, which issues a constrained, single-use session credential.

Changing provider ends the current conversation. If voice is on, the new provider starts with the same open-mic or push-to-talk mode; a held Space key is not carried over. Gemini uses the same map actions and captions, but has no OpenAI cost meter or MINI tier. When Gemini reports that its session has expired, start voice again for a new conversation. The AI Provider setting does not change the OpenAI-backed AI HUD summary.

Next to the mic, **CHAT** opens a typed chat with silent replies. It uses the selected provider and the same map actions, and never asks for the microphone. OpenAI chat needs an API key (`OPENAI_CHAT_MODEL`), so it is off while `GEV_PREFER_CODEX_OAUTH` pins OpenAI to ChatGPT OAuth; Gemini chat uses a separate text model (`GEMINI_CHAT_MODEL`). Chat and voice float above the dock. Their panels can be minimized or expanded.

> Voice can use an **OpenAI API key** or, on the same machine, an opt-in signed-in **ChatGPT/Codex OAuth** session. The API-key path remains the default. Selecting ChatGPT OAuth in Provider Settings reuses an existing local sign-in or starts the Codex browser sign-in flow and selects OAuth when it completes. The OpenAI key still drives the **AI HUD summary**: a terse, five-word intelligence-style readout of the current view that regenerates as you move.

The OAuth option is experimental. OpenAI documents ChatGPT plan usage for the [Responses API](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference); a supported third-party Realtime contract for reusing Codex tokens has not been confirmed. A successful token mint does not establish billing or support terms.

GEV reads Codex's file credentials but does not write or refresh them. It checks token shape and expiry, and reports expired sign-in as requiring re-authentication. The login button runs `codex login`, permits one pending attempt, and reports exit failures or a two-minute timeout. `CODEX_HOME` must match the directory that Codex uses. If `CODEX_AUTH_JSON` points elsewhere, sign in separately or fix that mismatch before using the button. Codex credential storage must use `auth.json`; Keychain-only and in-memory storage are not readable by GEV. On Windows, the login button may not be able to start an npm-installed Codex; run `codex login` yourself, then select OAuth. See [Codex credential storage](https://learn.chatgpt.com/docs/auth#credential-storage).

For a live voice check, run `node scripts/qa-voice-auth.mjs http://127.0.0.1:4189 oauth microphone.wav` against your local dev server. Use a WAV with three seconds of leading silence followed by a short spoken reply request. Replace `oauth` with `api-key` to check the API-key path. The check verifies audio input, a completed spoken reply, usage, resource cleanup, and reconnect. It saves screenshots and credential-free results under `.gev-logs/voice-auth/`.

Click **GEV MIC**, grant the microphone, and just talk. This is more than a voice-controlled remote:

- **🧠 It knows what it's looking at.** The agent pulls live scene context before answering — including coordinates, street names, active layers, and view scale. Ask _"what city is this?"_ mid-flight and it knows.
- **🎯 Entity Q&A.** Click any plane, ship, or datacenter and ask _"what's this?"_ It answers using the object's live telemetry.
- **👁️ Visual grounding.** At street level, it reads a viewport screenshot to identify legible signage and building names, and is instructed never to hallucinate labels.
- **🎬 Cinematic framing.** _"Show me the planes overhead"_ pulls the camera back, angles it, and frames the live traffic like a director.
- **🔒 Honest and secure.** The agent only confirms actions that succeeded. Your `OPENAI_API_KEY` never touches the browser; the client only gets a short-lived session token. If you choose **USE CHATGPT OAUTH** in Provider Settings, the local server uses that sign-in only to mint the same kind of short-lived Realtime credential, and refuses the OAuth path for non-loopback clients.

Thirty-seven tools (thirty-six unless an Overpass server is set), four jobs — the commands below come straight from the product's voice test suite and tool playbook:

**🎥 Direct it** — drone-operator camera verbs:

“Rotate the globe” spins Earth to the right continuously; ask for left, a speed,
or stop. If it refuses, follow its reset-and-rotate or further-zoom guidance;
camera input stops rotation.

> 🗣️ _"Take me to Tokyo."_ · _"Orbit around this area slowly."_ · _"Draw the walking route from the Capitol to Zilker Park."_ → _"Fly the route we just drew."_ · _"Zoom out to a globe view."_

**🖊️ Annotate it** — a whiteboard over the real world:

> 🗣️ _"Outline the state of Texas."_ · _"Annotate the Texas State Capitol and its grounds"_ — it draws the **actual enclosing boundary**, not a circle. · _"How far is the Eiffel Tower from the Louvre?"_ — a connector arrow appears and it speaks the distance. Everything persists until you say _"clear the map."_

**✍️ Or draw it yourself** — UTILITIES ▸ **Draw**: pick Area, Line or Pin and a colour, click the vertices on the real world, double-click to finish, then name, recolour, hide or fly to each shape from its row. Same whiteboard, same persistence, no microphone needed.

**🔎 Interrogate it** — analyst queries against the live layers:

> 🗣️ _"How many flights are over Texas right now?"_ · _"Which ships are headed to Oakland?"_ · _"What is the biggest fire near Los Angeles?"_ · _"Is anything flying above forty thousand feet?"_ · _"When does the ISS pass over next?"_ · _"How many datacenters are in view?"_

**🎛️ Operate it** — the whole console, hands-free:

> 🗣️ _"Switch to night vision and turn on the flights layer."_ · _"Turn on the camera viewsheds."_ · _"Play a news radio station near Austin."_ · _"Track that plane."_ → _"Enter Cockpit."_ · _"Show me only Delta flights."_ · _"Show me yesterday at 6 pm"_ → _"Play it at hour speed."_ → _"Go back to live."_

**And the rapid-fire tier** — one sentence each:

> 🗣️ _"Show me global infrastructure."_ (stages the layers and pulls back to the globe) · _"Play Orbital Watch."_ (a full cinematic scene) · _"Set detection density to fifty percent."_ · _"Next contact — helicopters only."_ (mid-cockpit) · _"Show me space missions."_ · _"Switch to OSM."_ · _"Sharpen the image a touch."_ · _"Switch to the tactical layout."_ · _"What's turned on right now?"_

---

**💬 Or ask from Claude and Codex.** God's Eye View is also an MCP server: ask Claude Desktop, Codex or ChatGPT desktop to show a place, and the live globe opens right in the conversation. Setup takes a minute — see [docs/MCP_SETUP.md](docs/MCP_SETUP.md).

## 🛰️ What's on the Globe

Fifty-seven layers and map sources. **Forty-five have a keyless path.** Some offer additional capabilities with a provider key. (🟢 no key · 🟡 free key · 🔴 metered.)

| Layer                       | What you get                                                                                                                                                                                                                                                                                                                                                                        | Source                                  | Auth                                                                                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 🗺️ **Map Stack**            | Esri satellite imagery, Google Photorealistic 3D, OSM, plus additional ion-hosted stacks                                                                                                                                                                                                                                                                                            | Esri / Google / Ion / OSM               | 🟢 Esri satellite + OSM · 🟡 ion-hosted Google 3D + world terrain · 🔴 direct Google + place search |
| ✈️ **Live Flights**         | 11,000+ live aircraft (in the Swedish version from adsb.lol, without route or track history)                                                                                                                                                                                                                                                                                                                                               | OpenSky + adsb.lol                      | 🟢 (🟡 optional for more polling credits)                                                           |
| 📡 **GNSS Integrity** | Regional navigation accuracy scores; anomalies do not confirm interference | adsb.lol, GPSJAM aggregation | 🟢 |
| 🔥 **Fire Perimeters** | Incident boundaries as one burned area each, with a flame marker and a name label from afar; size, containment, cause and last growth on each card when the source reports them | WFIGS / NIFC | 🟢 |
| 🚢 **Live Vessels**         | Thousands of ships worldwide                                                                                                                                                                                                                                                                                                                                                        | AISStream                               | 🟡                                                                                                  |
| 🛰️ **Satellites**           | About 1,300 objects in six classes (Stations, Imaging, Telecom, Starlink, Probes, Debris) with a toggle and a live count each; Starlink loads its whole shell                                                                                                                                                                                                                       | CelesTrak                               | 🟢                                                                                                  |
| 🌍 **Earthquakes**          | Global seismic activity, last 24h; the Swedish version adds EMSC's earthquakes in northern Europe (54–72° N, 4–33° E), small ones included; a quake both feeds list is drawn once | USGS · EMSC (CC BY 4.0)                 | 🟢                                                                                                  |
| 📰 **News**                 | The last 24 hours of news in Context's **News** list, narrowed to 12, 6, 3 or 1 hours, with picture cards and clips. **Conflicts**: physical violence worldwide from GDELT's event files, one report per story at GDELT's place for it, plus Liveuamap's mapped items with a key. **Local**: the news of the country at the view centre, its outline and name on the globe; a disputed area of the bundled list, or a territory without a country code, is named as itself. Places and categories are machine-coded and can be wrong | GDELT · Liveuamap · World News API, or your own news server | 🟢 Conflicts · 🟡 Local (World News API) · 🔴 Liveuamap items |
| ◍ **Air quality**           | Eligible concentrations rated on a US AQI computed per station or per pollutant on EEA bands (CO on WHO-based bands). A tile card in Context’s Weather list shows the highest readings in view. The Swedish version adds SMHI's Swedish stations, keyless, rated the same way; where OpenAQ reports a Swedish site too, SMHI's own reading is shown | OpenAQ · SMHI Datavärdskap luft | 🟡 OpenAQ key · 🟢 SMHI (Sweden) |
| 🚗 **Traffic**              | Simulated vehicles on OSM roads. With TomTom, live flow speeds drive the simulation and congestion colors below ~8 km; individual vehicle positions are not live observations. The Swedish version leaves `TOMTOM_API_KEY` empty (TomTom's terms need permission for an app like this), so the layer runs its simulation; even with a key it never asks TomTom for a tile that touches Sweden, where Trafikverket's queues layer shows the measured traffic                                                                                                                                                                                                       | TomTom + OSM                            | 🟢 simulation · 🟡 live flow speeds                                                                 |
| 📹 **CCTV Mesh**            | up to 7,350 camera locations (4,000 shared round-robin slots, plus room for 1,120 Québec and 2,230 World image cameras) projected _into_ the 3D space — Austin · Texas (TxDOT) · California (Caltrans) · London (TfL) · Ontario (511, free developer key) · Ottawa (City of Ottawa, free access certificate) · Finland (Fintraffic) · British Columbia (DriveBC) · Estonia (Tallinn, Tarktee) · Delaware (DelDOT live video) · New South Wales (Live Traffic NSW) · Calgary · Norway (Statens vegvesen) · Sweden (Trafikverket, free key) · Toronto · King County (WA) · Washington (WSDOT) · Catalonia (Servei Català de Trànsit) · Iceland (Vegagerðin) · Hong Kong (Transport Department) · Taiwan (Freeway Bureau, MOTC) · Québec (MTQ locations with Québec 511 links, Montréal locations, regional webcams) · Oregon (TripCheck) · Japan (MLIT river cameras) · Italy (A22 Brennero motorway), plus opt-in New York City (NYC DOT TMC, needs your own NYC DOT agreement), opt-in Lithuania (Via Lietuva / Eismoinfo, photo licence unconfirmed), opt-in Québec 511 in-browser video (embedding terms unconfirmed), opt-in Florida (FL511, individual personal use only; other use needs FDOT's written consent) and opt-in Houston (TranStar, enable only with TxDOT's written permission per TranStar's Content Usage terms). In the Swedish version Austin, Texas, California, Delaware, Tallinn, Tarktee, Warendorf and the A22 load only when switched on (`CCTV_…_ENABLED=1`): their terms are only a courtesy note. Positions are published or attributed; poses are estimated priors **you calibrate by dragging a gizmo on the camera itself** | City APIs                               | 🟢                                                                                                  |
| 📷 **Mapped ALPR Cameras**  | License-plate-reader camera locations tagged by OpenStreetMap contributors, loaded one city-sized view at a time, with **SHOW NEAREST**. Locations and tags only: no plate data, no video                                                                                                                                                                                           | OpenStreetMap (incl. DeFlock mapping)   | 🟢                                                                                                  |
| 📷 **Street Level**         | Street-level photos, one chip per provider on its Data Layers row: coverage on the streets, image cones, and each photo on its own card in Context with full-screen **EXPAND**. Mapillary, Google Street View, KartaView and Panoramax | Mapillary · Google · KartaView · Panoramax | 🟢 KartaView, Panoramax · 🟡 Mapillary token · 🔴 Google Maps key |
| 🕰️ **Historical aerial photos (Sweden)** | Lantmäteriet's historical orthophotos draped on today's map, one year at a time: the reference years 1960 and 1975 (Lantmäteriet's black-and-white mosaics, 0.5 m), whose photos mix flights of several years, so **FLIGHT YEARS** overlays each sheet with the year most of it was flown and the seams between the photos; and 1993–2005 (black and white 1 m, **COLOUR** 2002–2005 and **IR** 2003–2005 at 0.5 m), each year only where it was flown. Every layer shows what Lantmäteriet flew, with today's map showing through where there is no photo. On Google 3D the map switches to Esri while the layer is on (the imagery-comparison lease Recent Imagery uses) and back when it is off; without the lease the photos lie on the 3D tiles only below 25 km and looking down, and the row says the old photo lies over today's 3D buildings. Below 120 km camera height on the globe, through the app's own caching proxy, at most six tiles in flight | Lantmäteriet (CC0) | 🟡 free Geotorget account |
| 📻 **Radio**                | Geolocated world radio with an **analog tuner** — drag the needle across up to 750 stations and the globe flies to each broadcaster. The Swedish version leaves out Sveriges Radio's stations (their terms need written approval)                                                                                                                                                                                                                                                 | Radio Browser / broadcasters            | 🟢                                                                                                  |
| 🚌 **Transit**              | Live buses, trams, metros, trains and ferries with delayed playback between reports, selected-vehicle trails, and mode-coloured DETECT labels — Boston, Austin, Helsinki, the Netherlands, Norway, Sweden (trains via Trafikverket, and 16 regional operators incl. SL and Skånetrafiken via Trafiklab; free keys), South East Queensland, Cairns, Adelaide, Rio de Janeiro (buses and BRT), and nine in Ontario: Toronto (surface vehicles; the subway publishes no positions), Mississauga, Hamilton, Durham Region, York Region, Guelph, Burlington, Barrie and Kingston                                                                                                                                                  | Operator GTFS-Realtime feeds            | 🟢                                                                                                  |
| 🚆 **Rail**                 | Live trains across the US, Canada, Australia, Ireland, Finland, Spain, Norway, Malaysia, Japan and France, from 30 keyless operator feeds: live GPS positions from 29 of them and Irish Rail’s station reports, 28 live out of the box, and Renfe long and medium distance and KTMB once their pack is built. No train is placed from a timetable. Opt-in packs (`node scripts/build-rail-paths.mjs --feed <id>` or `--all`) add the operator’s own route lines, stop names, next stops and trip-update delays. Coloured by service category (urban, local, regional, national, international) with a filter chip and legend for each; trains are drawn once when several feeds carry them, and open a card per train. Buses in mixed feeds are dropped by the server                                                                                                                                                                                                                                                                                         | Operator GTFS-Realtime feeds (static GTFS for opt-in packs) | 🟢                                                                                                  |
| 🚲 **Bikeshare**            | Live station availability                                                                                                                                                                                                                                                                                                                                                           | GBFS                                    | 🟢                                                                                                  |
| 🚆 **Rail**                 | Live trains across Sweden, the US, Canada, Australia, Finland, Spain, Norway, Malaysia, Japan and France: the original lists 30 keyless operator feeds, and the Swedish version polls 24 feeds, 23 of the original’s (the five whose operators state no licence, Irish Rail and MARC among them, and SEPTA’s two, whose realtime feeds no licence covers, stay off) and Trafikverket’s trains in Sweden, which need the free Trafikverket key (`TRAFIKVERKET_API_KEY`) and share the Transit layer’s request. With the same key, Trafikverket’s current railway disruptions are red dots on the Swedish stations they affect, with a chip, a legend row and a card with what Trafikverket says. 21 are live out of the box, Sweden once the key is set, and Renfe long and medium distance and KTMB once their pack is built. No train is placed from a timetable. Opt-in packs (`node scripts/build-rail-paths.mjs --feed <id>` or `--all`) add the operator’s own route lines, stop names, next stops and trip-update delays. Coloured by service category (urban, local, regional, national, international) with a filter chip and legend for each; trains are drawn once when several feeds carry them, and open a card per train. Buses in mixed feeds are dropped by the server | Operator GTFS-Realtime feeds (static GTFS for opt-in packs); Trafikverket open API (CC0) in Sweden | 🟢 |
| 🧭 **Directions**           | Click A and B on the globe for a street-following drive, walk or cycle route draped on the terrain with turn-by-turn steps — then FLY the camera along it. No key, no geocoder, no mic                                                                                                                                                                                              | OSRM on FOSSGIS servers (OpenStreetMap) | 🟢                                                                                                  |
| ⌖ **OSM Places**           | Voice place search ("hospitals in Kathmandu") from OpenStreetMap, drawn as numbered points that follow-up questions can filter. Needs your own Overpass server (`OVERPASS_UPSTREAMS`); off otherwise | OpenStreetMap via your own Overpass server | 🟢 |
| 🔥 **Active Fires**         | Live NASA FIRMS detections, trailing 24h                                                                                                                                                                                                                                                                                                                                            | NASA FIRMS                              | 🟡                                                                                                  |
| 🚀 **Space Missions**       | Rolling 30-day launches with payload, stage, and recovery detail                                                                                                                                                                                                                                                                                                                    | Launch Library 2                        | 🟢 (🔴 optional paid token raises the allowance)                                                         |
| 🚫 **Prohibited & Restricted Airspace** | FAA prohibited (P) and restricted (R) special-use airspace as ground polygons, with name, altitude range and times of use on select. Not the UAS Facility Map or UAS flight restrictions; informational only, not for flight planning | FAA SUA                                 | 🟢                                                                                                  |
| 🦉 **Wildlife Sightings** | Wildlife observed within 48 h (whales 7 d): density glow, taxon badges and anchored photo cards with creator/licence credit. Sensitive locations shown as 0.2° cells. Not a census. The Swedish version does not read Acartia | iNaturalist | 🟢 |
| 🌬️ **Wind**                 | Animated 10 m forecast wind with an optional speed, temperature or pressure color field and a reading at map center                                                                                                                                                                                                                                                                 | NOAA GFS / ECMWF IFS                    | 🟢                                                                                                  |
| 🌦️ **Observed Weather**     | Rain radar (Nordics via SMHI, Europe via EUMETNET OPERA, or contiguous US), Satellite clouds (GOES regional or global infrared, Clouds only or Full image) and Lightning (Europe and Africa via EUMETSAT MTG, or Americas and Pacific) on one history timeline                                                                                                                                                                                                     | NOAA nowCOAST                           | 🟢                                                                                                  |
| 🛣️ **Road Conditions (Sweden)** | Winter road condition per stretch and live incidents — accidents, roadworks, obstacles, restrictions — from Trafikverket; click a line or dot for details | Trafikverket | 🟡 |
| 🌡️ **Road Weather (Sweden)** | Some 830 Trafikverket road weather stations coloured by road-surface or air temperature, with a white ring where frost, precipitation on a frozen road or measured ice risks slipperiness; click a station for its readings | Trafikverket | 🟡 |
| ⚠️ **Weather Warnings (Sweden)** | SMHI's impact-based weather warnings as areas coloured yellow, orange or red, paler until they start, with SMHI messages (water shortage, high flows, fire risk) behind a toggle; click an area for what happens and what to think about, in Swedish or English | SMHI | 🟢 |
| 🚓 **Police Events (Sweden)** | Polisen's latest event notices (traffic, violence, fires and accidents, thefts …) as dots coloured by category, for the last 24 hours, three days or all ~10 days; Polisen names only the municipality, so dots sit around its seat; click a dot for the notice and a link to polisen.se | Polismyndigheten | 🟢 |
| ⚡ **Electricity Prices (Sweden)** | Spot price per bidding zone SE1–SE4 as coloured, labelled points: this quarter-hour, today's mean or tomorrow's mean; click a zone for the day's low, high and mean | Elpriset just nu.se | 🟢 |
| 🔌 **Power Grid (Sweden)** | ENTSO-E's physical flows (with a free key): moving chevrons on every link to and between SE1–SE4, running the way the power flows, as thick and as fast as the flow, labelled 'Poland → SE4 · 459 MW'; the row sums Sweden's import, export and net, and per neighbouring country, with a switch for imports, exports or domestic flows and a chip per country that highlights its links. Production by type and consumption are not shown: they are not part of ENTSO-E's free data | ENTSO-E (CC BY 4.0) | 🟡 |
| 🌬️ **Wind turbines (Sweden)** | The county boards' register Vindbrukskollen: the 5,824 built wind turbines as dots coloured by status and sized by total height, the nearest 1,500 to the map centre below 250 km, with the count in view and the built turbines' rated power; chips add the 1,935 planned but not built (permit granted, in process, appealed), 217 dismantled, 2,633 rejected and 7,929 not current or withdrawn (or without a status), each status as the register states it. Click a turbine for its project, status, total and hub height, rotor diameter, rated MW, calculated GWh a year, make and model, year built, municipality, bidding zone and operator (only when plainly a company). A snapshot rebuilt by hand | Länsstyrelserna, Vindbrukskollen (CC0) | 🟢 |
| 🚏 **Transit Disruptions (Sweden)** | The regional operators' active disruption notices (GTFS-RT ServiceAlerts) at the stops they touch, coloured closed/not served, moved or other; click a stop for the operator's message | Trafiklab GTFS Regional | 🟡 |
| 🌊 **Sea Weather (Sweden)** | SMHI's ocean stations along the coast coloured by water level, with water temperature and waves | SMHI (CC BY 4.0) | 🟢 |
| 🏞️ **River Flow (Sweden)** | SMHI's discharge stations (some 150) sized and coloured by the latest 15-minute flow, with the largest rivers' values written out; click a station for its river, catchment and whether the flow is rising or falling | SMHI | 🟢 |
| ⛴️ **Road ferries (Sweden)** | Trafikverket's some 40 road ferry routes with their next departures in the coming three hours and the next departure time beside each; amber where Trafikverket has a message for the route (cancellations, reduced capacity, planned closures); click a route for its departures and messages | Trafikverket (CC0) | 🟡 |
| 🚦 **Queues and travel times (Sweden)** | Trafikverket's some 200 travel-time stretches coloured by its own verdict (free flow, slow, queue, standstill) and some 1,200 detector points coloured by the speed now against Trafikverket's normal for the hour; Stockholm and Göteborg, a few around Malmö; click for travel time, speed and flow now and normally. The city dossier lists the queues around the town | Trafikverket (CC0) | 🟡 |
| 🧊 **Frost depth (Sweden)** | Trafikverket's frost rods in the ploughed road (some 50 reporting) coloured by how deep the road is frozen, read where the sensors' temperature profile crosses 0 °C, with the depth beside each (a span where a rod's top sensor sits deep); click a point for the temperature by depth | Trafikverket (CC0) | 🟡 |
| 🅿️ **Rest areas (Sweden)** | Trafikverket's 317 rest areas, amber where lorries have spaces, with a chip for those only; click an area for its car and lorry spaces, toilet, picnic tables, play area, emptying point for portable toilets and Trafikverket's note. The spaces are how many there are, not how many are free | Trafikverket (CC0) | 🟡 |
| 🥾 **Trails and outdoor facilities (Sweden)** | Naturvårdsverket's 3,688 trails as lines (hiking, nature, ski, snowmobile, canoe, cycling and riding) and 21,672 facilities as dots (shelters, cabins, fireplaces, rest spots, toilets, towers, parking, jetties) below 30 km; click for name, type, a short description, the protected area, and marking and length for trails. Only protected areas that publish their facilities, plus the state mountain trails; reserve rules and access bans apply. A snapshot rebuilt by hand from Naturvårdsverket's nightly files | Naturvårdsverket (CC0) | 🟢 |
| 📷 **Speed Cameras (Sweden)** | Trafikverket's fixed traffic safety camera sites (some 2,800) as amber arrows turned the way each camera faces, shown when the view is within about 400 km; click a site for its road, place, direction and county. The city dossier's NOW tab counts the sites within 15 km and lists the nearest, each pointed out on the map | Trafikverket (CC0) | 🟡 |
| ☢️ **Radiation (Sweden)** | Strålsäkerhetsmyndigheten's gamma stations (the national early-warning network) coloured on SSM's own scale by the latest hourly ambient dose rate, with the value beside each; click a station for its reading against the normal background | Strålsäkerhetsmyndigheten | 🟢 |
| ⚡ **Lightning Strikes (Sweden)** | DMI's located lightning strokes over Sweden and its neighbours in the last hour, coloured by age, ground strokes larger than in-cloud flashes; click a stroke for its time, type and peak current | DMI (CC BY 4.0) | 🟢 |
| 🛒 **Retail Chains (Sweden)** | The stores of ICA, Coop, Axfood (Willys, Hemköp, City Gross), Lidl and Systembolaget and the pharmacies of Apotek Hjärtat (ICA Gruppen), Apoteket, Kronans Apotek (with Apoteksgruppen) and DOZ Apotek from an OpenStreetMap snapshot, coloured by company and store concept, with a chip per company; click a store for its address, whether it is open now, its mapped size, web page, phone, wheelchair access and parcel service, the people living within 2 km, the nearest stop, the nearest other chains and the company (organisation number and head office from Wikidata); a click on the card opens the store's web page. Stores only. | OpenStreetMap (ODbL), Wikidata, SCB (CC0) | 🟢 |
| 🚒 **Fire Stations (Sweden)** | The municipal rescue services' 841 fire stations from MCF's register, coloured by highest readiness (full-time, retained with or without a first-response officer, municipal rescue post); click a station for its readiness and nearest town | Myndigheten för civilt försvar (MCF) | 🟢 |
| 👮 **Police Stations (Sweden)** | Polisen's 261 police stations, coloured by what their public desk offers (passports and ID cards, other errands, or none listed); click a station for its address, services and the nearest station taking passport applications, then the card for its page and opening hours on polisen.se | Polismyndigheten | 🟢 |
| 🛡️ **Shelters (Sweden)** | MCF's register of about 63,000 civil-defence shelters with 6.8 million places, shown for the view once you zoom in (the 1,500 nearest the map centre), sized by places, with the five nearest listed and clickable; click one for its property, places and state | Myndigheten för civilt försvar (MCF) | 🟢 |
| 🏥 **Hospitals & Emergency (Sweden)** | About 120 hospitals from OpenStreetMap; the 62 emergency departments in Socialstyrelsen's 2025 statistics are coloured by their median time to physician or total stay against Sweden's, with the five nearest (or the shortest in view) listed and clickable; the card gives the 2025 and 2024 medians, visits, and 112/1177. Yearly medians, not live waits (Sweden publishes none) | Socialstyrelsen, OpenStreetMap | 🟢 |
| 🗺️ **Municipalities & Counties (Sweden)** | The borders of Sweden's 290 municipalities and 21 counties as lines on the ground, names that follow the view, the municipality at the map centre in the row, and a card with SCB's newest monthly population and its change over a year for a clicked municipality | OpenStreetMap, SCB | 🟢 |
| 🗳️ **Election Districts 2026 (Sweden)** | The 2026 Riksdag election in all 6,312 election districts as areas on the ground, coloured by largest party or by turnout (up to 1,200 districts nearest the map centre); click a district for its municipality, counted votes, turnout and every party's share. A snapshot of the final count | Valmyndigheten (open data, source credited) | 🟢 |
| 👥 **Population per km² (Sweden)** | SCB's people per square kilometre at the end of 2025 as flat coloured squares on the ground: 1 km squares close up, 5, 10 and 25 km squares summed from them farther out; click a summed square for its people (rounded) and people per km². Fewer than 5 people show as 1–4, and single 1 km squares have no card | SCB (CC0; sums processed from SCB data) | 🟢 |
| 🌲 **Protected Nature (Sweden)** | Sweden's 31 national parks, about 6,000 nature reserves and 52 culture reserves in force, the 4,136 Natura 2000 areas and the 1,543 access bans in force in protected areas (most for birds and seals) as areas on the ground, coloured by kind, with a chip each for Natura 2000 and the access bans; only the national parks in a wide view, the reserves in a view up to 3° across and Natura 2000 and the bans up to 2°, at most 1,500 areas nearest the map centre; click for municipality, area and year, a Natura 2000 area's directive and site code, or a ban's reason and period. A snapshot | Naturvårdsverket, Naturvårdsregistret (CC0) | 🟢 |
| 🏺 **Ancient Monuments (Sweden)** | Three parts, a chip each: Riksantikvarieämbetet's registered ancient monuments and other remains (some 840,000) as dots below 12 km, the 1,500 nearest the map centre, coloured by heritage assessment; Sweden's UNESCO World Heritage sites as areas at every height (no buffer zones); and listed buildings, state listed buildings and church monuments as dots below 12 km, with listed buildings' protection areas as outlines. Click for type, assessment or protection, year and municipality; the card opens the entry at RAÄ or UNESCO. No property or owner data | Riksantikvarieämbetet (public domain; buildings CC0) | 🟢 |
| 🌌 **Aurora Forecast** | NOAA's OVATION chance of aurora overhead in the next half hour as a glowing band at aurora height, with the Kp index and the chance over nine Swedish towns | NOAA SWPC | 🟢 |
| 🌡 **Weather Now (Sweden)** | SMHI's ~185 weather stations coloured by air temperature or wind, with the coldest (or windiest) values written out; click a station for the latest reading and SMHI's forecast for the spot | SMHI | 🟢 |
| 🌀 **Cyclones**             | Advisory positions, forecast tracks and uncertainty cones (Atlantic, eastern/central North Pacific); warnings with 34-knot wind danger areas elsewhere                                                                                                                                                                                                                             | NOAA NHC / CPHC · JTWC                  | 🟢                                                                                                  |

</details>

**Weather, keyless.** **Wind** animates 10 m forecast flow from NOAA GFS or ECMWF IFS, with an optional color field and a reading at map center. **Rain radar**, **Satellite clouds** and **Lightning density** are observations on one history timeline: the world timeline moves through them (drag back, **Play**, **Live**), and Context's **Weather** list shows each frame and its age; **Cyclone advisories** draw NHC and CPHC positions, forecast tracks and cones, and JTWC warnings with their 34-knot wind danger areas for the other basins. On Google 3D Tiles the observed layers float above the city as translucent shells, sharpened around your view.

In the app, **Data Layers** groups them as Movement, Cameras, Infrastructure, Events, Weather and Audio; Directions and OSM Places sit in the separate **Utilities** panel with Draw and Import.

**The basemap ladder — what each tier buys you:**

| You have                   | The globe you get                                                                                                                                                            |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🟢 Nothing                 | OpenStreetMap + keyless terrain, in 2D (Esri World Imagery with a free ArcGIS key in the Swedish version); if terrain is unavailable the globe continues without it |
| 🟡 A free Cesium ion token | **Google Photorealistic 3D cities** and world terrain — eligible personal, non-commercial use; current ion terms and quotas apply                                            |
| 🔴 A Google Maps key       | The same 3D direct from Google, plus Google place search — the billing-enabled, metered route                                                                                |

**Also on the globe:** neighborhood overlays · an optional cockpit WX cloud effect. **Bundled static infrastructure:** Datacenters (4,352) and Dams (706). _The Swedish version does not ship the original's submarine cables (see SVERIGE.md)._

**Missing a layer you want?** Open an issue — or add it and send the PR.

---

## 📷 Street Level

<details>
<summary><b>Street Level setup and use</b></summary>

> Street-level photos from any provider, each opened on its own card in Context. This build ships **Mapillary** (a free client token), **Google Street View** (your Google Maps key), **KartaView** and **Panoramax** (no key).

**Setup.** At [mapillary.com/dashboard/developers](https://www.mapillary.com/dashboard/developers), register an application with **Read** access and copy its **Client Token** (`MLY|…`). Paste it into **POWER UP → Mapillary**, or set `MAPILLARY_CLIENT_TOKEN` in `.env` and restart. Without it Street Level starts on **KartaView** instead, and the Mapillary chip says which key to add. **Google Street View** uses `GOOGLE_MAPS_API_KEY` with the **Maps JavaScript API** enabled for it in Google Cloud; its chip starts off, since every panorama is billed to the key. **KartaView** and **Panoramax** need nothing: their public APIs are keyless.

**Use.** Turn on **Street Level** under DATA LAYERS → Cameras. Its row there holds the provider chips, the filters, the coverage line and OPEN; a photo opens on its card in Context. Each provider has a chip in its own colour (Mapillary green), and one is lit at a time: lighting one switches the others off. Mapillary, which is free, is lit by default when its token is set; otherwise KartaView is. Zoom in to street level (below 60 km) for the coverage lines; from orbit the row says to zoom in. The **IMAGERY** (ALL / 360° / FLAT) and **SINCE** filters apply to Mapillary, KartaView and Panoramax; Street View panoramas are all 360°, so with Street View lit the filters are hidden. A click on a Mapillary coverage line opens the nearest photo returned for that sequence when available, or the nearest photo in the lookup otherwise. Cones mark the sequence's photos and open them directly. Light **KARTAVIEW** (purple) and zoom in below about 6 km: its lines are the streets KartaView has photos of, and a click on one opens the photo nearest the click, flat or 360° (drag to look around), with cones along its drive; **‹ ›** or ← → step through the drive (Shift+← →, ↑ ↓ and + − look around a 360° photo; pinch zooms on a phone). Photos KartaView has archived are skipped, and where all are archived the row says so. For KartaView, **SINCE** goes by upload date, as KartaView's own map does (it can filter by nothing else), and the row notes it beside the SINCE value (ANY DATE (by upload date)); KartaView filters its lines on its own server, and a filtered area KartaView has not drawn before can take several seconds. Light **PANORAMAX** (orange) for the open, federated commons (strongest in France and Belgium): below about 60 km its lines are sequences. A click on a line opens that sequence's picture nearest the click without moving the camera, flat or 360°, with cones along the sequence around it; **‹ ›** or ← → step through it, and both filters apply. Its caption names the picture's authors (or the instance holding it) and licence (mostly CC BY-SA 4.0; pictures on the IGN instance are Licence Ouverte 2.0). On the **Google 3D** map (Google's terms keep Street View off other maps, where it does not appear), light **GOOGLE STREET VIEW** and click a street from below 3 km, or press **OPEN STREET VIEW** for the view centre, to open Google's panorama there; step along its arrows. Beneath the photo, beside its credit: **EXPAND** (full screen; Esc leaves) and **FIT / FILL** (Mapillary, and flat KartaView and Panoramax photos). The caption links to the image on the provider's site, and the globe credits each provider that is on ("© Mapillary contributors, CC BY-SA 4.0", "Street View imagery © Google", "© KartaView contributors, CC BY-SA 4.0", "© Panoramax contributors, licence per picture"). KartaView's own photo pages fail for signed-out visitors, so its link opens the full-size photo.

Share links carry the provider switches and filters (`0.m.0` Mapillary off, `0.m.0_0.r.google-1` Street View on, `0.m.0_0.r.google-0*kartaview-1*panoramax-0` KartaView on and `0.m.0_0.r.google-0*kartaview-0*panoramax-1` Panoramax on, as the app writes them (`0.m.0_0.r.kartaview-1` and `0.m.0_0.r.panoramax-1` work too; a link that leaves out `m` keeps Mapillary, the default, lit), `0.p.p` panoramas only, `0.s.365` the last year). To add a provider, implement the contract in `src/layers/streetLevel/registry.js` and register it in `src/app/layers/streetLevel.js`.

## 🎖️ Field Missions

Once the basics click, run these:

| Mission                             | How                                                                                                                                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **✈️ Final approach**               | Click-track an airliner lining up for a runway, hop into the **cockpit**, and ride it down.                                                                                                               |
| **🌃 Night watch**                  | Fly to your own city, switch to **NVG**, and let the detection mesh and HUD read the scene.                                                                                                               |
| **🚢 Port call**                    | Vessels on over the Port of Long Beach. Click a tanker for its tactical card and wake trail — then hit **NEAREST** in the CCTV panel and look at the same water through a public camera.                  |
| **📻 Tokyo FM**                     | Orbit Shibuya with the **Radio** layer on — then drag the analog tuner needle: every position snaps to a real station and the globe flies to whoever's broadcasting.                                      |
| **🔥 Fire line**                    | FIRMS over California. Click a detection — the camera dives to it — read the intensity, then hit **NEAREST** in the CCTV panel for a ground view.                                                         |
| **🚶 Ask for a walking route** _🎙️_ | Tell the world where you want to go and watch a real street-following route trace itself through the 3D city — then _"fly it"_: banked turns, eased ends, a camera that leads the path like a drone shot. |
| **📏 Measure LAX to DFW** _🎙️_      | _"How far is LAX from DFW?"_ — an arrow spans the country, the distance lands in the caption, and the endpoints stay pinned to the real world as you orbit.                                               |
| **🚀 Launch replay**                | Open **Space Missions**, pick a launch from the last 30 days, and ride the T-minus countdown through ascent to orbit — scrub it at 0.25×–4×. Labeled `RECONSTRUCTED ESTIMATE`, because it is one.         |
| **🪦 Walk the boneyard**            | Fly from regional context down into dense, fully resolved rows of retired aircraft.                                                                                                                       |
| **🏗️ Orbit Three Gorges**           | Sweep the dam and its terrain at a glance — then flip on the **Dams** layer and find 703 more.                                                                                                            |

_🎙️ = voice missions — they need an OpenAI key._

---

## 🔧 Under the Hood

How the globe handles live data:

- **World-stable icons.** Aircraft and ships point along their _true real-world heading_ at every camera angle — tracked or not, looking straight down or across the horizon — via per-frame screen-space course projection. No spinning, no viewport-locking.
- **Smooth motion from choppy data.** Live feeds arrive every 15–30s; the globe renders one interval behind real time and interpolates between known fixes. Dead reckoning fills the gaps.
- **Honest satellites.** SGP4 propagation with orbit rings that stay locked to their satellites via GMST realignment — no drift, no per-second flicker.
- **Sits on the real ground.** Entity heights are aligned to work with Google 3D tiles, so aircraft park on aprons and cameras stand on street corners instead of floating.
- **Caching and request budgets.** An OpenSky credit governor, a TomTom daily tile budget, and disk-cached TLEs reduce repeated requests. These controls do not replace provider quotas or billing controls.
- **Server-side credentials.** Every API that touches a private key (OpenAI, AISStream, OpenSky OAuth, camera frames) is brokered through a hardened server-side proxy with SSRF protection, response caps, and sanitized errors. The only keys the browser sees are Google Maps and Cesium ion (restrict both at the provider).
- **A small stack.** **Vue 3** and **Pinia** for the interface, **CesiumJS** for the globe and **Vite** to build it — plus **Google Photorealistic 3D Tiles** for the planet and the **OpenAI Realtime API** for voice. Fast to read, fast to hack on.

```
src/
├── main.js                 # Bootstrap: Google 3D tiles, layer registration
├── ui/                     # Runtime UI — Vue views, Pinia stores, kit, controllers, styles
├── hud.js                  # Intelligence HUD + AI scene summary
├── keySetup.js             # POWER UP panel — in-app provider keys (dev server only)
├── mapStackController.js   # Basemap switching — Google 3D / Esri / OSM / ion stacks
├── voice/                  # OpenAI Realtime session + 30 voice tools
├── layers/                 # Layer components — weather, wind, cyclones, transit, ALPR, …
├── data/                   # One module per layer + orchestration + context store
│   ├── iconOrientation.js  # Screen-projected headings + horizon cull
│   └── local_data/         # Bundled datasets (per-folder provenance)
└── scenes/                 # Cinematic scene director
```

See [`docs/CURRENT-STATE.md`](docs/CURRENT-STATE.md) for the authoritative runtime reference.

---

## 🔑 API Keys

🟢 **No key** · 🟡 **Free key** · 🔴 **Metered**

Use **POWER UP → Provider Settings** to add keys. The tables below explain what
each provider enables; none is required to start. See the
[setup instructions](#then-power-it-up--in-the-app-not-in-a-file) for storage
and configuration details.

No key needed for Wind, Rain radar, Satellite clouds, Lightning density,
Cyclone advisories, Mapped ALPR Cameras, Transit, Directions, Delaware live
video, and coordinate or bundled-place search. A layer row waiting on a key
names it.

### Choose the capabilities you want

Seven keys. Five have a free tier, and the two 🔴 ones are metered:

|     | Key             | Why                                                                                                                                                                                  | Get it                                                                                                                                                               |
| --- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🟡  | **Cesium ion**  | 🗺️ Google Photorealistic 3D, world terrain, and additional ion-hosted imagery stacks. The free Community plan is for eligible individual, personal/non-commercial use and has quotas | [cesium.com/ion](https://cesium.com/ion) — use a public `assets:read` token and check current [pricing/eligibility](https://cesium.com/platform/cesium-ion/pricing/) |
| 🔴  | **Google Maps** | Direct Google Photorealistic 3D, Google place search and Street View ([Map Tiles API](https://developers.google.com/maps/documentation/tile); Street View also needs the Maps JavaScript API) | [Google Cloud Console](https://console.cloud.google.com/) — URL-restrict it                                                                                          |
| 🔴  | **OpenAI**      | 🎙️ Voice + AI HUD summary through an API key. Provider Settings also offers **USE CHATGPT OAUTH** for cloud voice without removing the API-key option                              | [platform.openai.com](https://platform.openai.com) — API-key usage is metered, see costs below                                                                       |
| 🟡  | **AISStream**   | 🚢 Live global ships                                                                                                                                                                 | [aisstream.io](https://aisstream.io) — free signup                                                                                                                   |
| 🟡  | **NASA FIRMS**  | 🔥 Live active fires                                                                                                                                                                 | [firms.modaps.eosdis.nasa.gov](https://firms.modaps.eosdis.nasa.gov/api/map_key/) — free                                                                             |
| 🟡  | **TomTom**      | 🚦 Live flow speeds and congestion colors for the simulated traffic layer. _Not used in the Swedish version: TomTom's terms need permission._                                                                                                            | [my.tomtom.com](https://my.tomtom.com/keys) — free tier available                                                                                                    |
| 🟡  | **Mapillary**   | 📷 Street Level coverage and photos. A public client token by design (see SECURITY.md)                                                                                               | [mapillary.com/dashboard/developers](https://www.mapillary.com/dashboard/developers) — register an app, copy its Client Token                                        |

### Cherry on top

|     | Key                  | Why                                                           | Get it                                             |
| --- | -------------------- | ------------------------------------------------------------- | -------------------------------------------------- |
| 🟡  | **OpenSky**          | ✈️ More flight-polling credits (🟢 anonymous works without). _Not used in the Swedish version: flights come from adsb.lol, and OpenSky's terms need written permission._   | [opensky-network.org](https://opensky-network.org) |
| 🔴  | **Launch Library 2** | 🚀 Optional paid token for higher limits (🟢 no key needed for public access) | [thespacedevs.com/supportus](https://thespacedevs.com/supportus) |

Add these if you need higher polling allowances.
Leave `LL2_API_TOKEN` blank for standard public access. LL2 tokens are optional
paid Patreon upgrades for higher limits; there is no free API-key signup.

`npm run doctor` reports Node/npm readiness, the primary provider routes, and
where each configured provider was found without printing credential values.
On macOS its Keychain-aware result previews `./scripts/dev-fresh.sh`; plain
`npm run dev` reads only explicit environment and Vite dotenv values. The
OpenSky summary reports keyless anonymous access for explicit `anon` or an
OAuth mode without a client pair, retains presence-only wording for a complete
OAuth pair, and identifies selected Basic or auto mode without guessing which
credentials runtime will accept. Basic and credentials-file modes remain
advanced `dev-fresh.sh` configuration.

<details>
<summary>Advanced setup: environment variables and macOS Keychain</summary>

For headless machines, coding agents, or scripted setups:

```bash
# Put keys in .env (see .env.example), or pass them as env vars:
OPENAI_API_KEY="…" AISSTREAM_API_KEY="…" npm run dev -- --host localhost --port 4173

# On macOS, store any of them in the Keychain and dev-fresh.sh pulls them in:
security add-generic-password -U -s "google-maps-api" -a "api-key" -w
security add-generic-password -U -s "openai-api"      -a "api-key" -w
security add-generic-password -U -s "aisstream-api"   -a "api-key" -w
security add-generic-password -U -s "firms-map"       -a "map-key" -w
security add-generic-password -U -s "cesium-ion"      -a "token"   -w
```

OpenSky can run fully anonymous (`OPENSKY_AUTH_MODE=anon`), or import OAuth credentials with `./scripts/opensky-import-client.sh /path/to/credentials.json`.

</details>

<details>
<summary>Live video cameras (HLS)</summary>

CCTV sources with `"feedType": "hls"` and a registered HTTP(S) `.m3u8`
URL play through a lazily loaded hls.js decoder shared by the monitor plane
and the camera's card or dock. DelDOT uses its official HTTPS HLS catalog
links. Disable that pack with `CCTV_DELDOT_ENABLED=0`.

The server allows two concurrent sessions. Each retains at most 12 segments
and 24 MiB in memory; individual downloads are capped at 8 MiB with a ten
second deadline. There are no segment files or ffmpeg processes. Redirects,
off-origin references, encrypted playlists and non-MPEG-TS segments are refused.
Each decoder has its own client lease (at most eight per session), including
native HLS. Closing it releases only that lease; abandoned leases expire after
15 seconds without access. The last release stops upstream work. Failed live video
uses the existing still/Street View/synthetic fallback, which is not live video.
RTMP-only sources are not supported by this integration.

</details>

### 💸 What it actually costs

Honest numbers, roughly, as of mid-2026 — always check the provider pricing pages:

|                          | Cost reality                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **🟢 Most layers**       | **$0, no signup.** OpenSky anon, USGS, CelesTrak, adsb.lol, city CCTV, Radio Browser, GBFS, Launch Library 2, transit feeds, OSRM routing, NOAA and ECMWF weather, OpenStreetMap ALPR mapping, bundled datasets.                                                                                                                                                            |
| **🟡 The free-key tier** | **$0 with a signup.** AISStream, FIRMS, TomTom, OpenSky, plus Cesium ion for eligible personal/non-commercial use. Provider quotas and eligibility still apply.                                                                                                                                                                                                             |
| **🗺️ Google 3D tiles**   | **Free through an eligible Cesium ion Community account within its quota; metered through a direct Google key.** Use the direct route for Google place search or commercial deployment, verify current provider terms, and set budget alerts where billing is enabled.                                                                                                      |
| **🔴 OpenAI voice**      | API-key sessions keep the live spend readout, STD/MINI model toggle, $2 warning, and **$5 hard cap**. ChatGPT OAuth is an explicit choice in Provider Settings. Its usage is tracked without an API-dollar estimate or spend cap. The voice context window stays deliberately short. |

Google's direct 3D route is surprisingly generous: the first 1,000 Photorealistic
3D Tiles sessions each month are currently free, and one root request supports
roughly three hours of rendering. A solo user exploring sparingly can
realistically stay inside the free usage cap. Billing must still be enabled, so
restrict the key and set a quota or budget alert. Check Google's
[current pricing](https://developers.google.com/maps/billing-and-pricing/pricing)
before relying on these figures.

### 🧗 The floor is low on purpose

Everything above is the deliberately cheap baseline — enough to get a real taste of geospatial intelligence, GEOINT, and OSINT without ever talking to a sales team. You'll also notice the ceiling: terrestrial AIS goes quiet mid-ocean and satellite AIS costs real money; premium imagery, SAR, and the deeper commercial feeds live behind enterprise contracts. That's not a limit of the architecture — every layer here is a pattern you can point at your own data sources. This repo hands you the foundation; what you fuse into it is up to you.

### 🔒 Sharing an instance

By default nobody else can reach your server — it binds to localhost. To share on your LAN, opt in explicitly (`npm run dev -- --host 0.0.0.0 --port 4173`, or `HOST=0.0.0.0 ./scripts/dev-fresh.sh` on macOS/Linux). IP addresses work as they are; if you use a LAN hostname, add it with `GEV_ALLOWED_HOSTS=globe.lan`, since binding to `0.0.0.0` does not trust arbitrary Host headers. But know that ⚠️ **a LAN-visible server brokers your configured API keys to anyone who can reach it.** Per-IP throttles on the cost-bearing endpoints are on by default (`GEV_RATELIMIT_OPENAI_PER_MIN`, `GEV_RATELIMIT_GOOGLE_PER_MIN` — see `.env.example` to tune them), but before anything else, **configure provider quotas, usage limits, and billing alerts**: app-level throttles are not billing caps, and a budget alert alone does not stop spending. Full threat model in [SECURITY.md](SECURITY.md).

Provider Settings is disabled when the server is shared, so remote users cannot
access the key-entry panel.

**Pinokio LAN and Cloudflare sharing remain disabled for this launcher.** Use
a separately reviewed authentication proxy if remote access is required.
[SECURITY.md](SECURITY.md) explains the restrictions and threat model.

---

## 📋 Responsible & Open

God's Eye View runs on **public data, clear sources, and local-first execution.** No secrets, no private datasets, no mystery scraping — anything involving a private key is brokered server-side. It has the visual grammar of a classified ops room, built entirely from open signals and inspectable code.

**The line.** This project models **events, assets, infrastructure, and systems** — aircraft, vessels, satellites, fires, cameras, cities. It does not build features for named-person search, face recognition, or tracking individuals, and pull requests that cross that line won't be merged. People are not a query type here.

**Come build it.** This is the canonical live 3D client from the project that kicked off the recent wave of spatial-intelligence tools — and it's a canvas: the layers here are the signals one person could find and fuse. Add a city pack, a data source, a style, a voice tool. It's the window through which you see the world; bring that window to others.

**Status:** An evolving open-source client for exploration and learning — a fast, hackable foundation, not a hardened production service. Released under the **[MIT License](LICENSE)**. Bundled and live datasets carry their own terms — see **[DATA_SOURCES.md](DATA_SOURCES.md)**. Security model: **[SECURITY.md](SECURITY.md)**. Want to contribute? **[CONTRIBUTING.md](CONTRIBUTING.md)**.

**Maintainers:** [Bilawal Sidhu](https://github.com/bilawalsidhu) and [Sameh Khamis](https://github.com/samehkhamis) at [Halfpixel](https://halfpixel.ai).

<sub>Media note: the images on this page are used promotionally; the Swedish captures show Google Photorealistic 3D Tiles and live data layers with in-frame attribution. They aren't licensed for standalone reuse. See [media provenance and permissions](docs/media/README.md); full source terms in [DATA_SOURCES.md](DATA_SOURCES.md).</sub>

> [!IMPORTANT]
> God's Eye View is an exploratory visualization of public and third-party data.
> Data may be delayed, incomplete, modeled, inferred, or wrong. Do not use it
> for flight or maritime navigation, emergency response, medical or health
> decisions, investment decisions, or other safety-critical or operational
> purposes. Verify important information with authoritative sources.

---

## 🧭 What's Next

First — thank you. To everyone who watched the God-view demos and went off to build their own, and to everyone who kept asking for the code: I'm grateful. And when I polled whether this should go open source, you weren't subtle about it:

<img src="docs/media/open-source-survey.png" alt="Community survey on open-sourcing God's Eye View" width="460">

So here it is. Step inside the spy-thriller cockpit — except the data is real — and let's turn this into our shared sandbox for making sense of the world, and have fun doing it. This repo is the baseline, it stays open, and the whole point is for you to break things and bolt on layers we haven't thought of yet.

One heads-up from the inside: build in this space for a week and you learn that **the present is the cheap part**. The moment you try to go back in time — tiling, serving, and scrubbing _what happened_ and _what changed_ at any real resolution — the data gets expensive and the compute gets brutal. That's the long game.

**Update — a hosted version is coming.** We originally planned to keep this repository as the open-source client and build a separate professional product. Then the launch happened, and the loudest request wasn't another feature — it was _"just give me a link."_ So we're building an official hosted God's Eye View at [Halfpixel](https://halfpixel.ai): no installation, just open it in your browser. The hosted version is the easiest way into this open-source project. More soon.

---

<div align="center">

▶️ [Watch the God's Eye View series](https://youtube.com/playlist?list=PL6qSg2I-7_koPbDnSMo0QeeHX_RknA2uv&si=nBGYMoHWQw41v93Q) · 📬 [Map the World](https://maptheworld.ai/) — the newsletter behind the project

**🌐 God's Eye View. No place left behind.**

</div>
