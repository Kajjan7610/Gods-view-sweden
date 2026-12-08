# God's Eye View – Sverige

Fork av [bilawalsidhu/gods-eye-view](https://github.com/bilawalsidhu/gods-eye-view)
med svenska öppna data, av Kaj Obst. `README.md` har ett svenskt block med bilder
överst; resten av originalets README lämnas orört så att uppdateringar från
originalet går att slå ihop. Allt svenskt beskrivs i detalj här.

## Princip: öppna data först

Projektet visar vad som går att bygga på dagens öppna data. Varje källa hör
till en av tre grupper:

- **Öppna data:** fri licens eller uttryckligen fritt att använda med
  källan angiven (CC0, CC BY, ODbL och liknande). Projektet bygger på dem.
- **Offentliga men utan publicerad licens:** visas med källan angiven och
  står under "Källor med oklara eller särskilda villkor" tills dataägaren
  har svarat eller en öppen källa finns.
- **Kräver tillstånd:** används inte, även om en gratis nyckel fungerar. En
  nyckel ger åtkomst, inte tillstånd. Hit hör OpenSky och TomTom, som
  originalets flyg- och trafiklager använder. I den svenska versionen
  kommer flyg som standard från adsb.lol (öppna data, ODbL), och
  `TOMTOM_API_KEY` lämnas tom så att trafiklagret kör sin simulering.

Tre regler gäller:

- **I appen** visas öppna data och källor utan publicerad licens, alltid
  med källan angiven. Licensen står i appens källtabell, och avsnittet
  "Källor med oklara eller särskilda villkor" nedan räknar upp de lager som
  saknar publicerad licens.
- **I det som publiceras** – README-bilder, filmer, inlägg och
  presentationer – syns bara öppna data och källor vars villkor uttryckligen
  tillåter att de visas offentligt, med källangivelsen synlig i bilden.
  Lager utan publicerad licens stängs av innan något spelas in.
- **Före varje ny källa** läses hela villkoren, även när en gratis nyckel
  fungerar, och det prövas vad kartan visar när källan läggs ihop med de
  andra lagren.

## Vad som är tillagt

| Del | Källa | Var i appen |
|---|---|---|
| Vägkameror (1 553 st, livebilder i 3D) | Trafikverket, objekt `Camera` | Cameras / CCTV |
| Tåg i realtid, färgade efter försening (rosa 3–14 min, magenta 15+ min) | Trafikverket, objekt `TrainPosition` och `TrainAnnouncement` | Transit |
| Bussar, tunnelbana, spårvagn, pendeltåg (16 regionbolag, med linjenummer; mellan två positionsrapporter längs linjens sträckning där det går) | Trafiklab GTFS Regional | Transit |
| Tåg i originalets tåglager, färgade efter trafikslag (lokal, regional, nationell, internationell), med destination och försening vid senaste station | Trafikverket, samma hämtning som Transit (`TrainPosition`, `TrainAnnouncement`, `TrainStation`) | Rail |
| Störningar i tågtrafiken: Trafikverkets aktuella trafikmeddelanden för järnvägen (banarbeten, tågfel, fel i anläggningen) som röda punkter på de svenska stationer de gäller, med knappen STÖRNINGAR; klick ger meddelandet, sträckan och Trafikverkets prognos för de två nyaste störningarna | Trafikverket, objekt `OperativeEvent` och `TrainStation` (befintlig nyckel) | Rail |
| Väglag och händelser (olyckor, avstängda vägar, vägarbeten, hinder, färjor) | Trafikverket, `RoadCondition` och `Situation` | Road Conditions (Sweden), under Events |
| Nederbördsradar, Norden (var 5:e minut, senaste timmen) | SMHI, radarkomposit (CC BY 4.0, ingen nyckel) | Rain radar, under Weather (knapp Nordics) |
| Nederbördsradar, Europa inkl. Norge, Finland, Danmark och Baltikum (var 5:e minut) | EUMETNET OPERA, radarkomposit (CC BY 4.0, ingen nyckel) | Rain radar, under Weather (knapp Europe) |
| Vägfärjor: Trafikverkets ca 40 färjeleder med nästa avgångar de kommande tre timmarna och nästa avgångstid bredvid varje led; gula där Trafikverket har ett meddelande för leden (inställda turer, nedsatt kapacitet, planerade avstängningar) | Trafikverket, objekt `FerryRoute`, `FerryAnnouncement` och färjemeddelanden i `Situation` (befintlig nyckel) | Road ferries (Sweden) / Vägfärjor, under Movement |
| Köer och restider: Trafikverkets ca 200 restidssträckor, färgade efter Trafikverkets egen bedömning (fritt, trög trafik, kö, stillastående), och ca 1 200 mätpunkter där hastigheten nu jämförs med det normala för timmen (röd under hälften, gul klart under). Stockholm och Göteborg, några runt Malmö. Klick ger restid nu och normalt, hastighet och flöde. Med lagret på visas också köerna i säkerhetskontrollen på Arlanda, Landvetter och Bromma över terminalerna | Trafikverket, objekt `TravelTimeRoute` 1.6 och `TrafficFlow` 1.6 med `BaselineTraffic` (befintlig nyckel); köerna i säkerhetskontrollen från Swedavia WaitTime (gratisnyckel) | Queues and travel times (Sweden) / Köer och restider, under Movement |
| Tjäldjup: Trafikverkets tjälstavar i den plogade vägbanan (ett 50-tal rapporterar), färgade efter hur djupt vägen är frusen, där givarnas temperaturprofil passerar 0 °C, med djupet bredvid varje punkt (ett spann där stavens översta givare sitter djupt); klick ger temperaturen på olika djup | Trafikverket, objekt `FrostDepthMeasurepoint` (befintlig nyckel) | Frost depth (Sweden) / Tjäldjup, under Events |
| Rastplatser: de 317 rastplatserna i Trafikverkets data, gula där lastbilar har platser, med ett filter för bara dem; klick ger platser för bil och lastbil, toalett, picknickbord, lekplats, latrintömning och Trafikverkets anteckning. Antalet platser, inte hur många som är lediga | Trafikverket, objekt `Parking` (befintlig nyckel) | Rest areas (Sweden) / Rastplatser, under Movement |
| Vägväder: ca 830 väderstationer längs vägarna (vägbanans och luftens temperatur, daggpunkt, vind, sikt, nederbörd; halkrisk markeras) | Trafikverket, objekt `WeatherMeasurepoint` | Road Weather (Sweden), under Events |
| Vädervarningar: gula, orange och röda varningar som områden, plus meddelanden (vattenbrist, höga flöden, brandrisk), samt VMA och krisnyheter som punkter | SMHI, IBWW-varningar (CC BY 4.0) och Krisinformation.se (MCF); ingen nyckel | Weather Warnings (Sweden), under Weather |
| Polisens händelser (de 500 senaste notiserna, ca 10 dagar), placerade vid kommunens centralort | Polismyndigheten, `polisen.se/api/events` (öppna data, ange källan) | Police Events (Sweden), under Events |
| Kollektivtrafikstörningar: de regionala trafikbolagens aktuella störningar vid de hållplatser de gäller (stängd/trafikeras inte, flyttad, övrigt) | Trafiklab GTFS Regional ServiceAlerts (befintlig nyckel `TRAFIKLAB_GTFS_RT_KEY`) | Transit Disruptions (Sweden) / Kollektivtrafikstörningar, under Events |
| Sjöväder: ett 70-tal stationer längs kusten (vattenstånd mot medelvattenstånd, vattentemperatur, vågor) | SMHI:s havsobservationer (CC BY 4.0), ingen nyckel | Sea Weather (Sweden) / Sjöväder, under Weather |
| Norrskensprognos: chans för norrsken rakt ovanför (NOAA OVATION) som lysande band på 110 km höjd, Kp-index och chansen över nio svenska orter | NOAA SWPC (fri data, ingen nyckel) | Aurora Forecast / Norrskensprognos, under Weather |
| Väder nu: ca 185 SMHI-stationer (temperatur, vind, byar, nederbörd senaste timmen) och SMHI:s prognos för platsen vid klick | SMHI metobs och prognos snow1g (CC BY 4.0, ingen nyckel) | Weather Now (Sweden) / Väder nu, under Weather |
| Luftkvalitet: ca 75 SMHI-mätstationer (NO2, PM10, PM2.5, O3) utan nyckel, bedömda som originalets övriga stationer: US AQI som appen räknar fram per station (partiklar på NowCast av de senaste 12 timvärdena) eller ett ämnes EEA-kategorier per timme. Där OpenAQ har samma plats visas SMHI:s egen mätning. Originalets stationer i hela världen kommer från OpenAQ och kräver en egen gratis nyckel | SMHI Datavärdskap luft (CC BY 4.0, ingen nyckel); OpenAQ (egen gratis nyckel, en per person; OpenAQ:s villkor och varje nätverks licens) | Air quality / Luftkvalitet, under Weather |
| Elpris per elområde (SE1–SE4), spotpris per kvart idag och imorgon | elprisetjustnu.se (Nord Pool-priser, ingen nyckel) | Electricity Prices (Sweden), under Infrastructure |
| Kraftsystemet: flöden på de 14 förbindelserna till och mellan elområdena (rörliga vinklar i flödesriktningen, MW), Sveriges import, export och netto totalt och per grannland, val av import/export/inrikes och en knapp per land som lyfter fram dess förbindelser; klick på ett elområde ger dess import och export. Produktion per kraftslag och förbrukning visas inte: de ingår inte i ENTSO-E:s fria data | ENTSO-E Transparency Platform (CC BY 4.0, gratisnyckel `ENTSOE_SECURITY_TOKEN`) | Power Grid (Sweden) / Kraftsystemet, under Infrastructure |
| Vindkraftverk: Vindbrukskollens 5 824 uppförda verk som prickar, färgade efter status och större ju högre verket är, de 1 500 närmast kartans mitt när man zoomat in under 250 km, med antalet i vyn och de uppförda verkens märkeffekt; knapparna PLANERAT (1 935 beviljade, under handläggning eller överklagade, ej byggda), NEDMONTERAT (217), AVSLAG (2 633) och EJ AKTUELLT (7 928 inte aktuella eller återkallade och 1 utan status) lägger till resten, alla avstängda från början. Statusen anges som registret anger den, utan skäl. Klick ger projektnamn, status, totalhöjd, navhöjd, rotordiameter, märkeffekt (MW), beräknad produktion (GWh/år), fabrikat och modell, byggår (uppförda och nedmonterade), kommun och län, elområde, verksamhetsutövare (bara när det tydligt är ett företag) och senaste uppdatering i registret | Länsstyrelserna, Vindbrukskollen (CC0 1.0, "Ange Länsstyrelsen som källa", ingen nyckel) som ögonblicksbild i repot, byggd för hand ur länsstyrelsernas shapefil; bara data: Energimyndighetens bakgrundskartor får bara användas i tillståndsprocessen och används inte | Wind turbines (Sweden) / Vindkraftverk (Sverige), under Infrastructure |
| Historiska flygfoton ("Då och nu"): Lantmäteriets historiska ortofoton draperade över kartan, ett år i taget. Referensåren 1960 och 1975 är Lantmäteriets svartvita mosaiker (0,5 m), sammansatta av flygningar från flera år; knappen FLYGÅR lägger på bladen med det år då största delen av vart och ett flögs och skarvarna mellan fotona. Åren 1993–2005 är svartvita (1 m), med FÄRG 2002–2005 och IR 2003–2005 (0,5 m), och täcker bara de delar som flögs det året. Alla fotolager visar det Lantmäteriet har flugit; där det saknas foto syns dagens karta. Visas under 120 km höjd | Lantmäteriet, Ortofoto historiska Visning (CC0 1.0, avgift 0 kr; kräver ägarens eget gratis Geotorget-konto, `GEOTORGET_USERNAME` och `GEOTORGET_PASSWORD`). Känd risk: enligt Lantmäteriet (2026-11-23) planeras tjänsten att avvecklas under 2026; inget datum är bestämt och det kan dröja. De historiska fotona flyttas då till Ortofoto Visning, Årsvisa, som är avgiftsbelagd och kräver licens. Ortofoto Nedladdning är avgiftsfri efter en ändamålsprövning | Historical aerial photos (Sweden) / Historiska flygfoton (Sverige), under Cameras |
| Vattenföring: ca 150 SMHI-stationer i vattendragen, senast publicerade flöde i m³/s (kvartsvärden, publiceras med fördröjning) och om det stiger eller sjunker | SMHI hydrologiska observationer (CC BY 4.0, ingen nyckel) | River Flow (Sweden) / Vattenföring, under Weather |
| Butikskedjor: ICA:s, Coops, Axfoods (Willys, Hemköp, City Gross), Lidls och Systembolagets butiker samt apoteken hos Apotek Hjärtat (ICA Gruppen), Apoteket, Kronans Apotek (med Apoteksgruppen) och DOZ Apotek, färgade efter företag och koncept, med en knapp per företag; klick ger adress, om butiken är öppen nu, kartlagd storlek, webbsida, telefon, rullstol och paketombud, hur många som bor inom 2 km, närmaste hållplats, närmaste andra kedjor och företaget (org.nr och huvudkontor); klick på kortet öppnar butikens webbsida. Bara butiker, inga lager eller kontor. | OpenStreetMap (ODbL) som ögonblicksbild i repot, företagsfakta från Wikidata (CC0), befolkning från SCB:s 1 km-rutor (CC0) | Retail Chains (Sweden) / Butikskedjor, under Infrastructure |
| Brandstationer: räddningstjänstens 841 stationer, färgade efter högsta beredskapsform (heltid, deltid med eller utan första insatsperson, räddningsvärn) | Myndigheten för civilt försvar (MCF), INSPIRE-nedladdningstjänst (ingen nyckel; EU-värdefullt dataset, MCF anges som källa) | Fire Stations (Sweden) / Brandstationer, under Infrastructure |
| Polisstationer: Polisens 261 stationer, färgade efter vad receptionen erbjuder (pass och id-kort, andra ärenden, inga angivna); klick ger adress, tjänster och närmaste station som tar emot passansökan, klick på kortet öppnar stationens sida med öppettider | Polismyndighetens öppna data (ingen nyckel; Polisen anges som källa) | Police Stations (Sweden) / Polisstationer, under Infrastructure |
| Skyddsrum: MCF:s cirka 63 000 skyddsrum med 6,8 miljoner platser, i vyn när man zoomat in (de 1 500 närmaste kartans mitt), storlek efter platser; de fem närmaste listas klickbart i raden; klick ger fastighet, platser och om skyddsrummet har tillfällig begränsning | Myndigheten för civilt försvar (MCF), INSPIRE (ingen nyckel, inga villkor) | Shelters (Sweden) / Skyddsrum, under Infrastructure |
| Sjukhus och akuter: cirka 120 sjukhus, där de 62 akutmottagningarna i Socialstyrelsens statistik för 2025 färgas efter mediantid till läkare eller total vistelsetid jämfört med rikets (61 min respektive 4 h 16 min); raden listar de fem närmaste akutmottagningarna eller de med kortast median i vyn, klickbart; kortet visar medianerna 2025 och 2024, besök och förändring, och "ring 112 / 1177". Årsmedianer för vuxna, inte aktuell väntetid (öppna livetider finns inte i Sverige). | Socialstyrelsen, Patientregistret (faktablad 2026-6-10339), och OpenStreetMap (ODbL) som ögonblicksbild i repot | Hospitals & Emergency (Sweden) / Sjukhus och akuter, under Infrastructure |
| Kommuner och län: gränserna för alla 290 kommuner och 21 län som linjer på marken (länsgränser gula och tjockare, gränser till havs utelämnade), namnen följer vyn (län på hög höjd, kommuner närmare), kartans mitt i raden med kommun, län och folkmängd; klick på en kommun markerar den och visar län, folkmängd med förändring på ett år och kommunkod | OpenStreetMap (ODbL) som ögonblicksbild i repot; folkmängd per månad från SCB (TAB6473, CC0) | Municipalities & Counties (Sweden) / Kommuner och län, under Infrastructure |
| Valdistrikt 2026: riksdagsvalet i alla 6 312 valdistrikt som ytor på marken, färgade efter största parti eller valdeltagande; klick på ett distrikt visar kommun, räknade röster, valdeltagande och alla partiers andelar | Valmyndigheten (öppna data, källan anges) som ögonblicksbild i repot | Election Districts 2026 (Sweden) / Valdistrikt 2026, under Infrastructure |
| Skyddad natur: Sveriges 31 nationalparker, cirka 6 000 gällande naturreservat och 52 kulturreservat, 4 136 Natura 2000-områden och 1 543 gällande tillträdesförbud i skyddade områden, de flesta för fågel- och sälskydd, som ytor på marken, färgade efter skyddsform (Natura 2000 blått och ljust under reservaten, tillträdesförbuden orange överst). Natura 2000 och tillträdesförbuden slås av och på var för sig med knappar på raden. På hög höjd visas bara nationalparkerna. Närmare in (vyn högst 3 grader) visas reservaten, och ännu närmare (högst 2 grader) även Natura 2000-områdena och tillträdesförbuden, högst 1 500 områden närmast mitten. Ett klick visar kommun, areal och år. För Natura 2000 visas direktiv och områdeskod, för ett tillträdesförbud skälet (fågelskydd, sälskydd) och perioden. Ett klick på kortet öppnar området i Naturvårdsverkets Skyddad natur (ett tillträdesförbud öppnar sitt skyddsområde, Natura 2000 har ingen sådan länk) | Naturvårdsverket, Naturvårdsregistret (CC0, "Källa: Naturvårdsverket") som tre ögonblicksbilder i repot | Protected Nature (Sweden) / Skyddad natur, under Infrastructure |
| Befolkning per km²: SCB:s befolkning per 1 km-ruta i slutet av 2025 som platta färgade rutor på marken, ljusa till mörka efter invånare per km² (under 1 – bara i summerade rutor –, 1–4, 5–19, 20–99, 100–499, 500–1 999, 2 000+); längre ut 5, 10 och 25 km-rutor summerade från 1 km-rutorna (högst 3 000 rutor närmast mitten). Klick på en summerad ruta ger avrundat antal invånare och invånare per km². 1 km-rutor har inget kort och färre än 5 personer visas bara som 1–4 | SCB, Befolkning 1 km-rutor 2025 (CC0, "Källa: SCB"; summorna är bearbetning av SCB-data) som ögonblicksbild i repot | Population per km² (Sweden) / Befolkning per km², under Infrastructure |
| Fornlämningar, världsarv och skyddad bebyggelse: tre delar med var sin knapp. **Lämningar**: Riksantikvarieämbetets registrerade fornlämningar och övriga kulturhistoriska lämningar (cirka 840 000 i hela landet) som prickar på marken när man zoomat in under 12 km, de 1 500 närmast kartans mitt, färgade efter antikvarisk bedömning; klick ger typ, bedömning, lämnings- och RAÄ-nummer och kommun, klick på kortet öppnar lämningen hos RAÄ. **Världsarv**: Sveriges världsarv enligt UNESCO som blå ytor och prickar på alla höjder; klick ger namn och år, kortet öppnar UNESCO:s sida (buffertzoner ingår inte, Struves meridianbåge är schematisk). **Skyddad bebyggelse**: byggnadsminnen, statliga byggnadsminnen och kyrkliga kulturminnen ur Bebyggelseregistret som prickar under 12 km, byggnadsminnenas skyddsområden som linjer; klick ger skydd, beslutsår, byggnadsår, ändamål och kommun, kortet öppnar objektet i Bebyggelseregistret. Övrig inventerad bebyggelse (mest privata bostäder) visas aldrig, och inga uppgifter om fastighet eller ägare | Riksantikvarieämbetet: Kulturmiljöregistret, Världsarv i Sverige och Bebyggelseregistret via INSPIRE OGC API Features (lämningar och världsarv public domain, bebyggelse CC0 utom foton; ingen nyckel; källa anges) | Ancient Monuments (Sweden) / Fornlämningar, under Infrastructure |
| Leder och friluftsanordningar: 3 688 leder som linjer (vandringsleder, natur- och kulturstigar, skidleder, skoterleder, kanotleder, cykel- och ridleder och övriga; 492 av dem statliga leder i fjällen) och 21 672 anordningar som prickar (vindskydd och stugor, eldstäder, rastplatser och tältplatser, dass och vatten, utsiktsplatser och information, parkering, bryggor och bad, broar och spångar, och övriga) när man zoomat in under 30 km; klick ger namn, typ, en kortad beskrivning, det skyddade området och för leder markering och längd. Bara skyddade områden vars förvaltare publicerat sina anordningar, plus de statliga lederna i fjällen; mycket saknas. Reservatsföreskrifter och tillträdesförbud gäller. Anordningstypen "Bostad" visas aldrig | Naturvårdsverket, Leder och friluftsanordningar (CC0, "Källa: Naturvårdsverket", ingen nyckel) som ögonblicksbild i repot, byggd för hand ur Naturvårdsverkets nattliga filer | Trails and outdoor facilities (Sweden) / Leder och friluftsanordningar, under Infrastructure |
| Blixtnedslag: varje urladdning den senaste timmen som punkt, färgad efter ålder (vit = senaste 5 min), stora för nedslag i marken och små för blixtar i molnet; klick ger tid, typ och toppström | DMI:s blixtdata (CC BY 4.0, ingen nyckel; DMI:s sensornät och grannländernas sensorer) | Lightning Strikes (Sweden) / Blixtnedslag, under Weather |
| Blixtar över Europa och Afrika var 5:e minut, sedda från EUMETSAT:s vädersatellit MTG | EUMETSAT EUMETView (ingen nyckel, ingen avgift) | Lightning density / Blixttäthet, under Weather (knapp Europa, standard) |
| Strålning: Strålsäkerhetsmyndighetens gammastationer (ca 25 i drift) med senaste timmens dosrat i µSv/h på SSM:s egen färgskala | Strålsäkerhetsmyndighetens gammastationskarta (ingen nyckel, ingen angiven licens; SSM anges som källa) | Radiation (Sweden) / Strålning, under Infrastructure |
| Stadsdossier: när vyn stannar lågt över en svensk ort visar stadsdossiern (panelen STAD) i högerkanten stadsvapen, foto och inledning, tätortens och kommunens folkmängd med kurva, skattesats, inkomst, arbetslöshet och kommunvalet, SCB:s siffror under BEFOLKNING och SAMHÄLLE (födda, döda och flyttnetto, småhuspriser, påbörjade bostäder, elbilar och pendling), femton nyckeltal under STATISTIK (skola, trygghet, räddningstjänst, hälsa, ekonomi, miljö och besökare, med hela Sveriges värde och, utom för räddningstjänsten, kommunens plats bland kommunerna), samt läget just nu (väder, luft, varningar, Polisen, sol) och en länk till ortens P4-kanal hos Sveriges Radio | Kolada (RKA), SCB (CC0), Valmyndigheten, Wikidata (CC0), Wikipedia (CC BY-SA 4.0), SMHI, Polisen; ingen nyckel | Panelen STAD i högerkanten (dyker upp vid första besöket) |
| Stadsdossierns flikar Sevärt (slott, kyrkor, museer m.m. utpekade på kartan), besökspass, tåg från stadens station, bussar, spårvagnar, tunnelbana och båtar från stadens mest trafikerade hållplats, VMA-banner och norrsken i natt | Wikidata (CC0), Trafikverket, Trafiklab Realtime (CC BY 4.0), Krisinformation.se, NOAA SWPC | Panelen STAD |
| Virus i avloppsvattnet, hopfällt från början med en rad om vad som stiger eller påvisas nu: om covid-19, influensa A och B och RSV stiger, är stabila, sjunker, påvisas nu eller inte påvisas i det senaste veckoprovet, för orter med ett reningsverk i mätningen (Stockholmsområdets fyra verk som kolumner) | SLU och SEEC via SciLifeLab Pathogens Portal (CC BY 4.0, DOI 10.17044/scilifelab.14256317), ingen nyckel | Panelen STAD, fliken NU |
| Små jordskalv i norra Europa: EMSC:s jordbävningar det senaste dygnet i rutan 54–72° N, 4–33° Ö, även de små, tillsammans med USGS:s (samma skalv ritas en gång); resten av världen är som förut USGS | EMSC FDSN (CC BY 4.0, ingen nyckel) | Earthquakes (24h) / Jordbävningar (24 h), under Events |
| Himlen över Kiruna: den senaste bilden från IRF:s firmamentkamera i stadsdossierns norrskensrad, för orter inom 300 km från Kiruna och bara när det är mörkt där | IRF, Kiruna Atmospheric and Geophysical Observatory (CC BY 4.0), ingen nyckel | Panelen STAD, fliken NU |
| Flygtavla: Swedavias tio flygplatser, hela dagens avgångar och ankomster, köerna i säkerhetskontrollen över terminalerna (när lagret Köer och restider är på), följ planet i luften och dagens rutter på globen | Swedavia FlightInfo och WaitTime (gratisnycklar) | Kortet över en Swedavia-flygplats och tavlans egen panel |
| Flygväder: METAR och TAF för flygplatserna | NOAA Aviation Weather Center (ingen nyckel) | Flygtavlan och cockpit |
| Cockpit: knapp vid kartan och C-tangenten när ett plan, fartyg eller en satellit är valt, Swedavias rader för planet, svensk lägesbild i genomgången (ort och län, SMHI:s väder, varningar och VMA) | Swedavia, SMHI, Krisinformation.se, NOAA (METAR/TAF) | Cockpit |
| Förarvy: Cockpit åker med den buss, spårvagn eller det tåg som är valt på kartan, från förarens höjd. Fordonet visas 25–120 s efter realtid och glider mellan positionsrapporterna längs linjens sträckning där det går, annars i rak linje, och HUD:en säger vilket; linje, senaste rapportens ålder, hållplatsens id enligt rapporten, fart (beräknad eller angiven), källa och licens | Samma hämtningar som lagren Kollektivtrafik (Trafiklab GTFS Regional) och Järnväg (Trafikverket) | Cockpit: välj fordonet och tryck C eller knappen vid kartan |
| Fartkameror: ca 2 800 fasta trafiksäkerhetskameror som pilar i kamerans riktning, och de närmaste i dossiern | Trafikverket (CC0) | Speed Cameras (Sweden), under Infrastructure, och NU-fliken |
| Sverige-turen "Sverige just nu" | Lagren ovan | Scener |
| Berättelsen "Natten över Sverige": norrsken, chansen över Kiruna, molnen och vägen mot Abisko, med levande siffror i bildtexterna och svensk berättarröst | NOAA SWPC, SMHI, Trafikverket; rösten från elevenlabs.io | Berättelser (STORIES), och Scener |
| Berättelsen "Elens resa": från älvarna i norr, söderut genom de fyra elområdena, till priset och grannländerna, med levande flöden och priser i bildtexterna och svensk berättarröst | ENTSO-E (CC BY 4.0), Elpriset just nu.se (Nord Pool via ENTSO-E), SMHI; rösten från elevenlabs.io | Berättelser (STORIES), och Scener |
| Databiblioteket: sex granskade kartkällor, Mapterhorns terrängrelief (Sverige från Lantmäteriets Markhöjdmodell), JRC:s vattenytor 1984–2024 och Kartverkets topografiska karta, gråtonskarta, turkarta och sjökort (inte för navigering). Övriga källor i biblioteket erbjuds bara om operatören slår på dem med `GEV_LIBRARY_ENABLE` | Mapterhorn (öppna licenser per källa; Lantmäteriet CC0), EC JRC/Google (Copernicus, fri användning), Kartverket (CC BY 4.0); kartbitarna hämtas direkt av webbläsaren | Datalager, gruppen Bibliotek |
| Sparläge: starta utan Google 3D Tiles | – | Knappen 3D/2D, eller `?globe=lite` |
| Sökrutan: ett flygnummer (SK1415) hittar det laddade planet (SAS1415), ett flygbolag ("SAS", "Norwegian") ger ett filter på Liveflyg, en vald adress eller enskild plats får en nål på exakt punkt, och ortsförslagen skickar inte text som kan vara privat (e-post, personnummer, långa sifferserier) till Photon | Egen tabell över flygbolagens koder; Photon (OpenStreetMap) | Sökrutan |
| Svenskt gränssnitt (alla ca 5 700 texter) | Egen översättning, `src/i18n/locales/sv.json` | Språkknappen nere till höger, eller `?lang=sv` |

Trafikverkets data och Trafiklabs GTFS-data är CC0 1.0, Trafiklabs realtids-API CC BY 4.0; SMHI:s radar och varningar samt OPERA:s radar är CC BY 4.0 (källa: SMHI respektive EUMETNET OPERA). Källor, villkor och tekniska detaljer står i
[DATA_SOURCES.md](DATA_SOURCES.md).

## Källor och omfattning per lager

<!-- källor:start (scripts/sweden-sources.mjs) -->

Genereras ur `src/ui/layerProvenance.js`, samma tabell som Datalager visar
under ⓘ. SE = vårt eget lager; +SE = originalets lager där vi lagt till
svenska data. Ändra i tabellen och kör `node scripts/sweden-sources.mjs`.

| | Lager | Källa | Omfattning | Uppdateras | Licens |
|---|---|---|---|---|---|
| +SE | Kollektivtrafik | Trafiklab (Samtrafiken) · Trafikverket | Bussar, tunnelbana, spårvagn och pendeltåg från 16 regionala trafikbolag, och tåg med förseningar. Originalet: Öppna GTFS-RT-flöden i USA, Kanada, Finland, Nederländerna, Norge, Australien och Brasilien | Var 15:e sekund | CC0 1.0 (Trafiklab, Trafikverket) |
| +SE | Järnväg | Trafikverket | Tåg i hela Sverige efter trafikslag, med förseningar, och aktuella störningar i tågtrafiken. Originalet: Tåg i realtid i USA, Kanada, Australien, Finland, Spanien, Norge, Malaysia, Japan och Frankrike | Tåg var 15:e sekund, störningar varannan minut | CC0 1.0 (Trafikverket) |
| +SE | Kameror | Trafikverket | Cirka 1 550 vägkameror med livebilder. Originalet: Offentliga trafikkameror i många länder | Bilderna uppdateras medan de visas | CC0 1.0 (Trafikverket) |
| SE | Historiska flygfoton (Sverige) | Lantmäteriet | Flygfoton där Lantmäteriet har flugit: referensåren 1960 och 1975, och varje år 1993–2005 bara de delar som flögs (färg från 2002, IR från 2003); där det saknas foto syns dagens karta | Historiska foton som inte ändras; rutorna sparas på servern | CC0 1.0 |
| SE | Fartkameror (Sverige) | Trafikverket | Cirka 2 800 fasta fartkameror i hela Sverige | Varje timme | CC0 1.0 |
| SE | Elpris (Sverige) | elprisetjustnu.se · Nord Pool via ENTSO-E | Spotpris per kvart i elområdena SE1–SE4 | Var 15:e minut | Fri att använda enligt Elpriset just nu; priserna kommer från Nord Pool via ENTSO-E |
| SE | Kraftsystemet (Sverige) | ENTSO-E | Sveriges förbindelser mellan elområdena och till grannländerna | Var 15:e minut | CC BY 4.0 |
| SE | Vindkraftverk (Sverige) | Länsstyrelserna, Vindbrukskollen | Uppförda, planerade, avslagna, återkallade och nedmonterade vindkraftverk i hela Sverige, så som länsstyrelserna registrerar dem | Ögonblicksbild i appen, byggs om för hand | CC0 1.0 |
| SE | Strålning (Sverige) | Strålsäkerhetsmyndigheten (SSM) | Cirka 25 gammastationer | Var 10:e minut | Ingen angiven licens; källan anges |
| SE | Brandstationer (Sverige) | Myndigheten för civilt försvar (MCF) | Räddningstjänsternas alla brandstationer | En gång per dygn | EU-värdefullt dataset, källan anges |
| SE | Polisstationer (Sverige) | Polismyndigheten | Alla polisstationer, cirka 260 | En gång per dygn | Öppna data, källan anges |
| SE | Skyddsrum (Sverige) | Myndigheten för civilt försvar (MCF) | Alla skyddsrum, cirka 63 000 med 6,8 miljoner platser | En gång per dygn | Inga tillämpliga villkor (INSPIRE) |
| SE | Sjukhus och akuter (Sverige) | Socialstyrelsen · OpenStreetMap | Cirka 120 sjukhus; väntetidsmedianer för de 62 akutmottagningarna i statistiken | Årlig statistik; ögonblicksbild i appen, byggs om för hand | Statistiken fri att använda med källa (Socialstyrelsen) · ODbL (OpenStreetMap) |
| SE | Kommuner och län (Sverige) | OpenStreetMap · SCB | Alla 290 kommuner och 21 län, med folkmängd per månad | Ögonblicksbild i appen, byggs om för hand | ODbL (OpenStreetMap) · CC0 1.0 (SCB) |
| SE | Valdistrikt 2026 (Sverige) | Valmyndigheten | Riksdagsvalet 2026 i alla 6 312 valdistrikt, slutlig rösträkning | Ögonblicksbild i appen, byggs om för hand | Öppna data, fria att använda med Valmyndigheten angiven som källa |
| SE | Fornlämningar (Sverige) | Riksantikvarieämbetet | Alla registrerade fornlämningar och övriga kulturhistoriska lämningar för vyn, Sveriges världsarv och skyddad bebyggelse | Dagligen hos RAÄ; lämningar och bebyggelse läses för vyn och sparas ett halvt dygn, världsarven en vecka | Allmän egendom och CC0; källa anges |
| SE | Befolkning per km² (Sverige) | SCB | Invånare per 1 km-ruta i hela Sverige, slutet av 2025, med summor för 5, 10 och 25 km | Ögonblicksbild i appen, byggs om för hand | CC0 1.0 |
| SE | Leder och friluftsanordningar (Sverige) | Naturvårdsverket | Leder och anordningar i skyddade områden vars förvaltare publicerar dem, plus de statliga lederna i fjällen; ofullständigt | Ögonblicksbild i appen, byggs om för hand | CC0 1.0 |
| SE | Skyddad natur (Sverige) | Naturvårdsverket | Alla nationalparker, gällande naturreservat och kulturreservat, Natura 2000-områden och gällande tillträdesförbud i skyddade områden, de flesta för fåglar och sälar | Ögonblicksbild i appen, byggs om för hand | CC0 1.0 |
| SE | Butikskedjor (Sverige) | OpenStreetMap · Wikidata · SCB | Nio kedjors butiker och apotek i hela Sverige; kartlagda av frivilliga | Ögonblicksbild i appen, byggs om för hand | ODbL (OpenStreetMap) · CC0 1.0 (Wikidata, SCB) |
| SE | Väglag (Sverige) | Trafikverket | Väglag och aktuella händelser i hela Sverige | Var 3:e minut | CC0 1.0 |
| SE | Vägväder (Sverige) | Trafikverket | Cirka 830 vägväderstationer | Var 5:e minut | CC0 1.0 |
| SE | Vägfärjor (Sverige) | Trafikverket | Omkring 40 färjeleder, avgångar de kommande tre timmarna | Varannan minut | CC0 1.0 |
| SE | Tjäldjup (Sverige) | Trafikverket | Cirka 50 rapporterande tjälstavar i vägbanan, Sverige | Med några timmars mellanrum | CC0 1.0 |
| SE | Rastplatser (Sverige) | Trafikverket | Cirka 320 rastplatser i Trafikverkets data, Sverige | När en rastplats ändras | CC0 1.0 |
| SE | Köer och restider (Sverige) | Trafikverket · Swedavia | Cirka 200 restidssträckor och 1 200 mätpunkter, Stockholm och Göteborg; köerna i säkerhetskontrollen på Arlanda, Landvetter och Bromma | Varje minut; köerna i säkerhetskontrollen var 3:e minut | CC0 1.0 (Trafikverket) · Swedavias API-villkor: visas i appen, med källa |
| SE | Polishändelser (Sverige) | Polismyndigheten | De 500 senaste notiserna, cirka tio dagar, hela Sverige | Var 5:e minut | Öppna data, källan anges |
| SE | Kollektivtrafikstörningar (Sverige) | Trafiklab (Samtrafiken) | Störningar vid hållplatserna hos 16 regionala trafikbolag | Var 15:e minut | CC0 1.0 |
| +SE | Jordbävningar (24 h) | EMSC | Jordbävningar i norra Europa (54–72° N, 4–33° Ö) det senaste dygnet, även små. Originalet: Jordbävningar i hela världen det senaste dygnet (USGS) | Var 5:e minut | CC BY 4.0 (EMSC) |
| +SE | Luftkvalitet | SMHI | Cirka 75 mätstationer, ingen nyckel behövs, bedömda på US AQI och EEA:s kategorier. Originalet: Stationer i hela världen från OpenAQ, med egen gratis nyckel (en per person, delas aldrig) | Varje timme | CC BY 4.0 (SMHI) · OpenAQ:s villkor och varje nätverks licens, med källan ”OpenAQ och det ursprungliga nätverket” · US AQI räknas fram av appen |
| +SE | Regnradar | SMHI · EUMETNET OPERA | Nordisk radar från SMHI och europeisk radar från OPERA. Originalet: Radar över USA (NOAA) | Var 5:e minut | CC BY 4.0 (SMHI, OPERA) |
| SE | Vädervarningar (Sverige) | SMHI · Krisinformation.se | Vädervarningar, VMA och krisnyheter i hela Sverige | Var 5:e minut | CC BY 4.0 (SMHI) |
| SE | Väder nu (Sverige) | SMHI | Cirka 185 väderstationer, och en prognos där du klickar | Var 10:e minut | CC BY 4.0 |
| SE | Sjöväder (Sverige) | SMHI | Cirka 70 stationer längs kusten | Var 10:e minut | CC BY 4.0 |
| SE | Vattenföring (Sverige) | SMHI | Cirka 150 stationer i vattendragen | Kvartsvärden, publiceras med fördröjning | CC BY 4.0 |
| SE | Norrskensprognos | NOAA SWPC | Norra halvklotet, med chansen över nio svenska orter | Var 10:e minut | Allmän egendom (USA:s statsförvaltning) |
| +SE | Blixttäthet | EUMETSAT (MTG) | Blixtar över Europa och Afrika från satelliten MTG. Originalet: Blixttäthet över Nord- och Sydamerika (NOAA) | Var 5:e minut | CC BY 4.0 (© EUMETSAT 2026) |
| SE | Blixtnedslag (Sverige) | DMI | Varje urladdning över Norden den senaste timmen | Varje minut | CC BY 4.0 |

<!-- källor:end -->

## Avgränsningar och säkerhet

Varje lager visar uppgifter som redan finns publicerade. Men när många källor
ligger i samma vy kan helheten säga mer än varje källa för sig. Därför gäller
de här gränserna, även för nya lager:

- **Inga personer.** Inga funktioner för att söka efter, känna igen eller
  spåra enskilda personer (samma gräns som originalet, se
  [CONTRIBUTING.md](CONTRIBUTING.md)). Inga personuppgifter i koden eller i
  ögonblicksbilderna.
- **Inga rörelser hos polis eller räddningstjänst.** Polisbilars positioner
  är inte offentliga och byggs inte. Polisstationerna visar adress och vad
  receptionen erbjuder. Polishändelserna är Polisens egna notiser, placerade
  vid kommunens centralort och ofta publicerade timmar i efterhand.
  Brandstationerna visar den beredskapsform MCF själv publicerar, inga larm
  eller fordon. Fartygslagret visar inte polisens eller Kustbevakningens
  fartyg (AIS-typ 55). Sjöräddningens fartyg (typ 51) syns: de sänder sin
  position öppet för att andra fartyg ska se dem.
- **Bara butiker och apotek.** Butikskedjorna visar inga lager,
  distributionscentraler, kontor eller bankomater.
- **Platser, inte aktiv övervakning.** Fartkamerorna är Trafikverkets
  kameraplatser; polisen flyttar utrustningen mellan dem.
- **Ingen egen insamling från webbsidor.** Kedjornas butikssökare och
  regionernas väntetidssidor används inte. Ögonblicksbilder från
  OpenStreetMap byggs med skript som körs för hand; appen frågar aldrig
  Overpass själv.
- **Nycklar bara i `.env`**, som aldrig checkas in. Hela historiken är
  genomsökt efter nycklar utan träff, och varje commit söks igenom innan den
  görs.
- **Egna nycklar, källornas villkor.** Varje användare skaffar sina egna
  nycklar, och varje källas villkor gäller den som använder nyckeln; koden
  är fri (MIT), datan är det inte alltid. Några källor får bara användas
  icke-kommersiellt, bland annat OpenSky (flyg); se OpenSky under "Källor
  med oklara eller särskilda villkor".
- **Varje ny källa prövas** innan den byggs in: dokumenterat gränssnitt och
  licens, om dataägarens godkännande krävs, om villkoren tillåter
  användningen, och vad källan tillför helheten. Utfallet skrivs in här.

### Källor med oklara eller särskilda villkor

Alla svenska källor gicks igenom 2026-11-10, och varje ny källa sedan dess
när den lades till; avsnittet lästes igenom igen 2026-11-25. De flesta har en öppen licens: CC0 (Trafikverket,
Trafiklabs GTFS-data, SCB, Naturvårdsverket, Wikidata och
Riksantikvarieämbetets bebyggelseregister), CC BY 4.0 (SMHI, Trafiklabs
realtids-API, DMI, EUMETSAT, EMSC, IRF, avloppsdatan från SLU och SEEC och
ENTSO-E:s flöden), allmän egendom (Riksantikvarieämbetets lämningar och
världsarv, NOAA) eller ODbL (OpenStreetMap, adsb.lol). MCF (brandstationer,
skyddsrum och Krisinformation.se), Socialstyrelsen, Valmyndigheten och Kolada
publicerar öppna data som får användas med källan angiven. Följande har
oklara eller särskilda villkor. De visas med källan angiven, och de utan
licens ska helst ersättas med en dokumenterad källa eller godkännas:

- **Polisen (händelser och polisstationer):** öppna data utan namngiven
  licens. I stället gäller Polisens "Regler för öppna data" (granskade av
  Polisen 2026-09-24):
  varje anrop ska ha en User-Agent som namnger appen, det ska gå minst 10
  sekunder mellan anropen, högst 60 i timmen och 1 440 per dygn, och ett
  404-svar är permanent. Appen skickar `GodsEyeViewSverige/1.0` med en länk
  till projektet, hämtar händelserna var 5:e minut och stationerna en gång
  per dygn, väntar 5 minuter efter ett fel och 30 minuter efter svaret 429,
  och frågar aldrig igen efter 404. Polisens bilder får inte användas utan
  tillstånd; appen visar inga.
- **Kraftsystemet:** läser ENTSO-E:s transparensplattform, ett dokumenterat
  gränssnitt, med en gratis nyckel (se Nycklar). Flödena mellan elområdena
  och grannländerna är där fria att återanvända (CC BY 4.0), medan
  produktion per kraftslag och förbrukning inte står på ENTSO-E:s lista
  över fri data. Lagret visar därför bara flödena, med "ENTSO-E (CC BY
  4.0)" som källa, och panelen KRAFT med dygnskurvan visas inte;
  produktion och förbrukning läses bara med `ENTSOE_PRODUCTION=on`, som
  är avslaget. Utan nyckel ber lagret om den och visar inget. ENTSO-E publicerar senast en
  timme efter driftperioden, så lagret visar senaste publicerade kvarten,
  inte nuet. Svenska kraftnäts egen kontrollrumstjänst, samma som sidan
  svk.se/om-kraftsystemet/kontrollrummet använder, används inte: Svenska
  kraftnät svarade 2026-11-16 att dess API:er inte är publika och hänvisade
  till ENTSO-E under CC BY 4.0 (och till sin dataportal data.svk.se, vars
  villkor inte tillåter den som direkt källa för en app). Provat mot riktig data 2026-11-11: alla 14
  förbindelser svarade, produktionen stämde med Svenska kraftnäts på
  megawatten, och inga överlappande serier eller luckor fanns. En riktning
  som ändå kommer två gånger för samma kvart lämnas bort i stället för att
  räknas dubbelt.
- **Strålning:** Strålsäkerhetsmyndighetens gammastationskarta. Ingen licens
  angiven.
- **Sjöväder:** SMHI:s havsobservationer (CC BY 4.0): vattenstånd mot årets
  medelvattenstånd, vattentemperatur och vågor vid ett 70-tal stationer
  längs kusten, men ingen vind och inga sjöar eller kanaler; tre anrop per
  uppdatering. Sjöfartsverkets ViVa används inte: Sjöfartsverket svarade
  2026-11-13 att det inte tillåter vidarepublicering av informationen.
- **Trafikmeddelanden (SR):** används inte sedan 2026-11-13. Sveriges
  Radios API-villkor tillåter materialet "endast … genom länkning och/eller
  streaming" och att det inte lagras, medan lagret visade och sparade hela
  texten; SR:s trafik-API underhålls inte heller längre. Lagret är dolt och
  appen frågar inte SR; koden finns kvar om SR skulle ge sitt tillstånd.
  Olyckor, vägarbeten och avstängningar visas i stället av Trafikverkets
  Väglag (CC0) och kollektivtrafikens störningar av Trafiklab (CC0).
- **Elpris:** Elpriset just nu säger att API:et är fritt för vem som helst,
  för vad som helst. Priserna är Nord Pools och hämtas från ENTSO-E, där
  dagens priser inte står på listan över data som är fri att återanvända.
  Källan anges som "Elpriset just nu.se (Nord Pool via ENTSO-E)".
- **Swedavia (flygtavlan, dossiern, cockpit):** villkoren lästa 2026-11-11
  (apideveloper.swedavia.se, "Terms of Use" vid registreringen). Swedavia
  ger en licens att använda och visa datan offentligt i en egen app eller
  webbtjänst (3.3), och det ska tydligt framgå att datan kommer från
  Swedavia, helst med en länk till swedavia.se (3.4, 5.1). Oförändrad data
  får visas i egna appar men inte skickas vidare till andra system eller
  säljas (3.7), och nyckeln får inte lämnas till någon annan (5.2).
  Tavlan och dossiern anger "Källa: Swedavia". Köerna i säkerhetskontrollen
  (WaitTime) visas sedan 2026-11-24 bara när lagret Köer och restider är
  på; då frågar appen inte heller Swedavia om dem, och lagrets källruta
  anger "Trafikverket · Swedavia".
- **Open-Meteo (vädret i cockpit, originalets lager, och stadspanelens "Väder nu" när SMHI saknar värde):** villkoren lästa
  2026-11-11 (open-meteo.com/en/terms). Den fria nivån gäller bara
  icke-kommersiellt bruk, under 10 000 anrop per dygn, och datan är CC BY
  4.0. Marknadsföring räknas som kommersiellt, så cockpitens väderpanel
  visas inte i filmer, och inte heller stadspanelen när den visar
  Open-Meteos värden (raden "Väderdata från Open-Meteo.com").
- **Kolada (dossiern):** fritt, även kommersiellt, men källan ska anges som
  "Kolada", värden vi själva räknar fram får inte anges med Kolada som källa,
  och appen får inte framstå som ett officiellt samarbete. Koladas API har
  inga angivna gränser för anrop; fliken STATISTIK läser ändå bara en gång
  per dygn. Placeringen bland kommunerna anges som appens egen beräkning.
- **SMHI (väder, varningar, radar, luftkvalitet, vattenföring):** CC BY 4.0:
  SMHI ska anges som källa, och det ska framgå om materialet har ändrats.
  SMHI:s riktlinjer säger dessutom att bara dokumenterade API:er får
  användas, att samma data inte ska hämtas flera gånger och att inaktuella
  data helst inte ska lämnas ut. Vattenföringen läses från det dokumenterade
  API:et för kvartsvärden (opendata.smhi.se/hydroobs). Realtidsfilerna med
  tim- och dygnsvärden är en avgiftsbelagd tjänst och används inte.
- **TomTom (originalets trafiklager, valfri nyckel):** de svenska
  tilläggen använder inte TomTom. Stadsdossierns köer runt orten hämtades
  därifrån men togs bort 2026-11-11, eftersom appen inte uppfyller
  villkoren (lästa 2026-11-11, punkterna 2, 11, 12, 14 och 17): licensen
  gäller en "Permitted Solution" enligt ett abonnemang, annars bara egen
  utvärdering och test (2.1–2.2). Svar får inte lagras; de får bara cachas
  i klienten, enligt svarets egna cachehuvuden, och aldrig för att betjäna
  flera användare (11.4). Innehållet får inte bli en egen tjänst eller
  databas (11.6.1) och inte användas för trafikövervakning eller för att
  välja platser för fartkameror (11.6.8). Slutanvändare ska godkänna ett
  licensavtal minst lika strängt som TomToms (12). TomToms
  upphovsrättsnotis ska hämtas från deras Copyright API (17.3).
  Originalets trafiklager läser TomToms flödesdata genom en serverproxy
  med 120 sekunders cache när `TOMTOM_API_KEY` är satt, men sedan
  2026-11-18 aldrig för kartrutor som berör Sverige: där kör lagret sin
  simulering även med nyckel. Utanför Sverige gäller TomToms villkor för
  den som lägger in en egen nyckel. Utan nyckel kör lagret sin simulering
  överallt. Köerna i dossiern kommer sedan
  2026-11-18 från Trafikverket (CC0, se lagret Köer och restider).
- **Valmyndigheten (valresultat i dossiern och valdistrikten):** öppna data
  som är fria att använda med Valmyndigheten angiven som källa (val.se, "Om
  våra öppna data"). Valmyndigheten anges som källa.
- **Wikipedia och Wikimedia Commons (text, foto och vapen i dossiern):**
  texten är CC BY-SA 4.0 och länkas. Bilderna har egna licenser, ofta CC BY
  eller CC BY-SA, som kräver att upphovsperson och licens anges vid bilden.
  Servern läser båda ur filens metadata hos Commons (eller svenska
  Wikipedia, för en fil den har själv), och stadsdossiern, ortskortet och Sevärt
  visar till exempel "Foto: Listz3 · CC BY-SA 4.0" med länk till filens
  sida. En bild utan licens att ange visas inte.
- **OpenSky (flyg, originalets lager):** villkoren lästa 2026-11-11
  (opensky-network.org/about/terms-of-use). Licensen gäller bara ideell
  forskning och ideell utbildning; myndigheter kan få undantag efter
  OpenSkys beslut (punkt 1). Kommersiell användning kräver skriftligt
  tillstånd, och det gör också all användning av API:et i en levande
  produkt, tjänst eller ett automatiserat system, även internt och även
  utan vinstsyfte (punkt 1 och 3(vi)). Flyglagret frågar API:et var 30:e
  sekund medan appen är öppen och omfattas därför av det kravet, med eller
  utan konto. Datan får inte lämnas vidare till andra (3(iii)); var och en
  som kör appen har sitt eget avtal med OpenSky. Visas data offentligt,
  även på webben, i filmer eller presentationer, ska anropssignaler,
  registreringar och ICAO-adresser anonymiseras (3(i)), artikeln citeras
  (Schäfer m.fl., "Bringing up OpenSky", IPSN 2014; webbadressen
  opensky-network.org får läggas till) och OpenSky få en kopia eller en
  länk (4(i)). OpenSky hör därför till gruppen "kräver tillstånd" och
  används inte i den svenska versionen: flyg kommer som standard från
  adsb.lol, och OpenSky frågas aldrig, inte heller efter spåret bakåt, som
  då inte visas. `FLIGHTS_SOURCE=opensky` tar tillbaka OpenSky och kräver
  då deras skriftliga tillstånd.
- **adsb.lol (flyg):** villkoren lästa 2026-11-11 (api.adsb.lol/docs).
  API:et är gratis och all data adsb.lol publicerar har licensen ODbL 1.0,
  samma som OpenStreetMap: källan ska anges, och en sammanställd databas
  som görs offentlig ska delas under samma licens. Den som använder API:et
  i produktion ombeds kontakta adsb.lol först. Sedan november mäts anropen
  (läst 2026-11-21): utan nyckel 500 per dygn och IP-adress, med en gratis
  nyckel 1 000 och med en mottagarnyckel 7 200; appen håller sig under det
  med en egen dygnsbudget (se loggen 2026-11-22). Appen läser flygplanen
  inom 250 sjömil från kartans mitt, där blicken träffar marken, när vyn
  är större också i upp till fem yttre skivor på ett fast rutnät (se
  loggen 2026-11-23, flyget i hela vyn), och i cockpit runt planet man
  sitter i. Med en nyckel kan adsb.lol knyta de områden appen frågar om
  (rutor på 0,25 grader, i Sverige omkring 28 × 14 km, och rutnätets
  skivor med omkring 550 km mellanrum) till den som har nyckeln; utan
  nyckel bara till IP-adressen. Täckningen över Sverige var
  2026-11-11 i nivå med OpenSkys (137 mot 139 flygplan runt Malmö, 60 mot
  64 runt Stockholm, 12 mot 12 runt Kiruna). adsb.lol:s data är
  ofiltrerad, men appen tar bort flygplan vars ägare bett om att inte visas
  (märkta PIA eller LADD); vid kontrollen var det ett eller två per område.
  Källan anges som "adsb.lol (ODbL 1.0)" under "Datakällor" och ska anges
  likadant i bilder och filmer. En egen gratis nyckel (adsb.lol:s formulär
  för enstaka användare, beviljad för det här projektet 2026-11-22) skrivs
  in under KOPPLA PÅ som `ADSBLOL_API_KEY`; appen skickar den i huvudet
  `x-api-key`, och dygnsbudgeten blir då 950 anrop i stället för 450.
- **AISStream (fartyg, originalets lager):** inga villkor eller licens
  publicerade på aisstream.io (sökt 2026-11-11); tjänsten beskriver sig
  som gratis. Hör till gruppen utan publicerad licens.
- **Kollektivtrafik och tåg (originalets lager):** ett flöde vars operatör
  inte anger någon licens hämtas inte; i dag gäller det 16 trafikflöden och
  7 tågflöden (se loggen 2026-11-22, 2026-11-24 och 2026-11-25). Inget
  flöde är längre under granskning. SEPTA:s tåg och spårvagnar hämtas
  inte: SEPTA:s avtal gäller tidtabellerna och datamängderna i SEPTA:s
  öppna dataportal, och realtidsflödena står som "License Not Specified"
  hos OpenDataPhilly. TTC i Toronto (Open Government Licence – Toronto),
  PID i Prag (Prags öppna data, utan upphovsrätt och databasskydd) och
  Edmonton Transit Service (Open Government Licence – City of Edmonton)
  hämtas med sina licenser.
- **Trafiklab (bussar, spårvagnar, linjer och sträckningar):** GTFS
  Regional, både positionerna i realtid och tidtabellerna, är CC0; källan
  anges ändå som "Trafiklab / Samtrafiken GTFS Regional (CC0 1.0)". Nycklarna
  har kvoter: den fria nivån (Bronze) ger 30 000 realtidsanrop och 50
  nedladdningar av tidtabellerna i månaden. Appen laddar ner varje läns
  tidtabell högst var 14:e dag (omkring 35 nedladdningar i månaden), läser
  linjernas sträckningar (`shapes.txt`) ur samma nedladdning och lämnar ut
  dem till webbläsaren bara ur sin egen cache, så att inget anrop från
  webbläsaren kan starta en nedladdning. Trafiklabs sträckningar för tåg
  (operatören Trafikverket, "trv") används inte: i den version som
  provades 2026-11-25 går de rakt mellan stationerna och följer inte
  spåret, så svenska tåg går fortfarande rakt mellan positionsrapporterna.
- **Lantmäteriet (Historiska flygfoton):** Ortofoto historiska Visning är
  CC0 och avgiftsfri men kräver ett eget konto på Geotorget med
  behörighet för produkten (beställs utan kostnad) och inloggning med
  e-post och lösenord; BankID fungerar inte för tjänsten (Lantmäteriets
  geodatasupport 2026-11-23). Användarnamn och lösenord skrivs in under
  KOPPLA PÅ och används bara av appens server. Lantmäteriet planerar att
  avveckla tjänsten under 2026, utan bestämt datum; de historiska bilderna
  flyttar då till den avgiftsbelagda Ortofoto Visning, Årsvisa, medan
  Ortofoto Nedladdning är avgiftsfri efter en ändamålsprövning.
- **Esri (satellitbilden i 2D och sparläget, valfri nyckel):** Esris World
  Imagery hämtas med en egen gratis nyckel från ArcGIS Location Platform
  (`ARCGIS_API_KEY`); utan nyckel visas OpenStreetMap. Esris källangivelse
  syns på kartan. Nyckeln syns i webbläsaren och ska begränsas hos Esri
  till appens adresser. Den fria nivån är i dag 2 000 000 kartbildsrutor i
  månaden; enligt Esris utskick ersätts den 2027-02-25 av en gemensam
  månadspott på 50 US-dollar (ännu inte på Esris prissida vid kontroll
  2026-11-21). Sedan 2026-11-24 hämtar appen Esris provruta för "ingen bild
  här" en gång i stället för med varje omgång kartrutor.
- **Photon (komoot, ortssökning och ortsförslag):** komoots publika
  instans, fri att använda i måttlig omfattning (fair use, ingen
  massanvändning); datan är OpenStreetMaps (ODbL 1.0) och källan anges som
  "Photon (komoot)". Förslagen frågar högst en gång per halv sekund.
  Originalet tog bort sökrutans kontroll av text som kan vara privat. Sedan
  2026-11-28 har forken en smal egen kontroll för förslagen medan man skriver:
  en rad med en e-postadress, ett personnummer, ett långt nummer (nio siffror
  eller fler som bara skiljs av mellanslag, streck, punkt, snedstreck,
  parentes eller plus, utom husnummer och postnummer mellan gata och ort),
  ett "+46"-prefix eller en nyckelliknande sträng ger inga förslag. Den
  hinner inte stoppa det som skrevs innan regeln slog till, känner inte igen
  lösenord, och en sökning med Enter skickar raden som den är, så skriv inte
  sådant i sökrutan. I det svenska gränssnittet skickas också kartvyns mitt
  avrundad till 0,1 grad, aldrig användarens position.
- **NASA FIRMS (bränder, originalets lager):** öppna data. NASA uppmuntrar
  fri användning och publicering; källan anges som "NASA FIRMS"
  (earthdata.nasa.gov/data/tools/firms/faq, läst 2026-11-11).
- **Cesium ion (kartor, terräng och Googles 3D-städer):** villkoren lästa
  2026-11-11 (cesium.com/legal/terms-of-service och bilaga B-2). Det fria
  kontot gäller icke-kommersiella personliga projekt. Licensen är personlig:
  tjänsten får inte göras tillgänglig för andra eller köras som en tjänst
  åt andra (2.2.1), data får inte sparas för användning utan
  internetanslutning (2.2.2) och Cesium ion-loggan ska synas i appens
  huvudfönster (2.2.3), vilket den gör. Googles 3D-städer hämtas genom
  Cesium ion, och då gäller också bilaga B-2: Googles källangivelse ska
  synas, innehållet får inte sparas eller cachas, inte användas för att
  skapa eget innehåll och inte tas med i elektroniska eller tryckta
  dokument (3a(vi)). Bilaga B-2 förbjuder också att Googles innehåll
  används tillsammans med eller nära en karta från någon annan än Google
  (3e). Cesiums egen guide för innehåll och källangivelse
  (cesium.com/learn/ion/content-usage-and-attribution-guide) säger
  samtidigt att renderingar av ett projekt, till exempel filmer, får
  publiceras om källangivelserna syns i bilden; länken "Datakällor"
  räcker inte. Cesiums personal har i forumet (tråd 43302, 2025) svarat
  att film med Googles 3D-städer går bra om alla källangivelser syns, och
  Cesiums guide om restider med Googles 3D-städer och Esri uppmanar
  läsarna att dela resultatet. README visar därför åter bilder med Googles
  3D-städer, med Cesium-loggan, Google Maps-loggan och källangivelsen
  synliga. Frågan är också ställd i Cesiums forum (2026-11-11), liksom
  frågan om kartöverlägg (sjömärken, pister, NASA-bilder, radar) ovanpå
  Googles 3D-städer; bilderna tas bort igen om svaret blir nej.
  Lantmäteriets enhet för kart- och bildsekretess svarade 2026-11-12 att
  det är Google som sprider den geografiska informationen och som ska ha
  spridningstillstånd enligt lagen om skydd för geografisk information;
  den som använder Googles data behöver inget eget tillstånd.
  Googles egna regler för Map Tiles API (developers.google.com/maps/
  documentation/tile/policies, läst 2026-11-12), som bilaga B-2 hänvisar
  till, tillåter reklamfilmer om appens funktioner bara om filmen är högst
  30 sekunder, märkt "for promotional purposes only", utan Street View och
  med Googles källangivelse. Den långa filmen (1:43) är därför borttagen ur
  README; titelanimationen (7 sekunder) är märkt. Längre filmer görs på
  OpenStreetMap-kartan.
- **OpenStreetMap (kartan OSM):** data under ODbL. Kartbilderna kommer från
  OpenStreetMaps egna servrar, vars regler
  (operations.osmfoundation.org/policies/tiles, lästa 2026-11-11) kräver
  att källangivelsen syns på kartan, inte bakom en knapp, och förbjuder
  att kartbilder laddas ner i förväg eller i mängd. Appen visar "©
  OpenStreetMap contributors" på kartan när OSM är valt.

## Nycklar (`.env`, checkas aldrig in)

| Variabel | Används till | Var den skaffas |
|---|---|---|
| `TRAFIKVERKET_API_KEY` | vägkameror, tåg och störningar i tågtrafiken, väglag och händelser, vägväder, vägfärjor, köer och restider, tjäldjup, rastplatser, fartkameror, och i stadsdossiern tåg från stationen och trafiken runt staden | data.trafikverket.se |
| `TRAFIKLAB_GTFS_RT_KEY` | bussar m.m. live | trafiklab.se → GTFS Regional Realtime |
| `TRAFIKLAB_GTFS_STATIC_KEY` | linjenummer, fordonstyp och linjernas sträckning | trafiklab.se → GTFS Regional Static |
| `TRAFIKLAB_REALTIME_KEY` | lokaltrafikens avgångar i stadsdossiern | trafiklab.se → Trafiklab Realtime APIs |
| `SWEDAVIA_FLIGHTINFO_KEY` | avgångar och ankomster i dossiern, tavlan och cockpit | apideveloper.swedavia.se → FlightInfo Free |
| `SWEDAVIA_WAITTIME_KEY` | köerna i säkerhetskontrollen | apideveloper.swedavia.se → WaitTime Free |
| `ADSBDB_ROUTES` | `on`: flygrutter från adsbdb, vars ruttdata inte får publiceras utan David J Taylors tillstånd; tom (standard): inga rutter | ingen nyckel |
| `REGIONAL_NEWS_GOOGLE` | `on`: rubrikerna i stadsdossiern och cockpit från Google News, vars villkor bara tillåter personligt, icke-kommersiellt bruk; tom (standard): inga rubriker över Sverige, GDELT utanför | ingen nyckel |
| `FLIGHTS_SOURCE` | tom (standard): flyg från adsb.lol (ODbL) runt kartans mitt och utzoomat i upp till fem skivor till i vyn, OpenSky frågas aldrig; `opensky`: originalets OpenSky, som kräver deras skriftliga tillstånd | ingen nyckel |
| `ADSBLOL_API_KEY` | valfri: fler flyguppdateringar per dygn. Utan nyckel tillåter adsb.lol 500 anrop per dygn och IP-adress, med en gratis nyckel 1 000. Nyckeln stannar på servern och skickas bara till adsb.lol | www.adsb.lol/request (under KOPPLA PÅ) |
| `ADSBLOL_DAILY_BUDGET` | högst så många anrop till adsb.lol under ett dygn; standard 450 utan nyckel, 950 med. GNSS-integriteten har 20 % för sig själv och flyget resten; militärflyget tar av flygets del och slutar vid 50 %; utzoomat delar hela vyns yttre skivor flygets paus med mittskivan | ingen nyckel |
| `GEV_STATE_DIR` | mappen där dygnsbudgetarna och pauserna för adsb.lol, CelesTrak, Swedavia och Trafiklab sparas, gemensam för alla servrar och utcheckningar på datorn och kvar efter en omstart; inga nycklar sparas där. Tom (standard): `%LOCALAPPDATA%\gev-state` i Windows, annars `$XDG_STATE_HOME/gev` eller `~/.local/state/gev`; Docker-avbilden anger `/app/.gev-cache/state` | ingen nyckel |
| `OPENSKY_CLIENT_ID`, `OPENSKY_CLIENT_SECRET` | flyg med större kvot än utan konto (originalets lager; OpenSkys villkor kräver skriftligt tillstånd för användning i en app som denna, se "Källor med oklara eller särskilda villkor") | opensky-network.org → konto → API client (under KOPPLA PÅ) |
| `ENTSOE_PRODUCTION` | `on`: produktion, förbrukning och dygnskurva från ENTSO-E också; tom (standard): bara flödena, eftersom produktion och förbrukning inte ingår i ENTSO-E:s fria data | ingen nyckel |
| `ENTSOE_SECURITY_TOKEN` | kraftsystemets flöden från ENTSO-E (CC BY 4.0); behövs för lagret | transparency.entsoe.eu → registrera, mejla transparency@entsoe.eu "RESTful API access", sedan My Account → Generate token |
| `GEOTORGET_USERNAME`, `GEOTORGET_PASSWORD` | historiska flygfoton från Lantmäteriet (CC0); behövs för lagret. Inloggningen stannar i serverns proxy och når aldrig webbläsaren. Valfritt: `GEOTORGET_ENVIRONMENT=verification` för Lantmäteriets testmiljö, `HISTORICAL_ORTHO_DAILY_BUDGET` (standard 20 000 hämtningar per dygn) | geotorget.lantmateriet.se → gratis konto → beställ "Ortofoto historiska Visning" (0 kr) |
| `CESIUM_ION_TOKEN` | fotorealistiska 3D-städer | ion.cesium.com |
| `ARCGIS_API_KEY` | Esris satellitbild i 2D och sparläget; utan nyckel visas OpenStreetMap. Nyckeln syns i webbläsaren och ska begränsas hos Esri till appens adresser; den gäller högst ett år och behöver förnyas | location.arcgis.com → gratis Location Platform-konto (inte ett ArcGIS public account) → Developer credentials → API-nyckel, offentlig applikation, bara Baskartor, referenter `http://localhost:4173` och `http://127.0.0.1:4173` |

Nycklarna kan klistras in i appen under **KOPPLA PÅ** (nere till höger); appen skriver då `.env` själv.

Utan nyckel hoppas respektive del över med en förklarande rad; inget annat slutar fungera.
Trafiklabs gratisnivå (Bronze) räcker till ungefär 125 timmars tittande på ett län i
månaden – begär den kostnadsfria Silver-uppgraderingen vid tyngre användning.

## Starta lokalt

Steg för steg, med Pinokio, Docker eller Node och de gratis nycklarna: [docs/KOM-IGANG.md](docs/KOM-IGANG.md).

```
npm ci
npm run dev
```

Öppna http://localhost:4173. Kräver Node 24 (24.14.0 eller senare) eller Node 26.

Kontroller, utan nät, nycklar eller webbläsare:

```
node scripts/sweden-verify.mjs --quick   # efter varje ändring, oftast under en minut
node scripts/sweden-verify.mjs           # innan commit och push, cirka tio minuter
```

Hela körningen gör det CI gör: kataloger på alla språk, svenska källor,
lagertoken, databiblioteket, importriktningar, formatering, paketgränser,
alla enhetstester och produktionsbygget. `--quick` gör de fem första, sedan
formatering av de ändrade filerna och de enhetstester som ligger bredvid,
importerar eller byter till språket i en ändrad fil. Ändras delade filer
eller många språkkataloger kan det ta ett par minuter. Båda stannar vid
första fel. "Ändrat" räknas från där grenen lämnade `sweden/main`;
lagertoken och databiblioteket jämförs med dess senaste läge (byt med
`--base-ref <ref>` eller `GEV_VERIFY_BASE_REF`). Utanför ligger
`npm run doctor` (kontrollerar datorns installation, inte koden),
webbläsarkontrollerna `qa:*`, `npm run test:track`, `test:perf` och
CI:s Windows-installation; de körs för hand när ändringen berör dem.

## Hålla jämna steg med originalet

```
git fetch origin
git merge origin/main
```

(`origin` = bilawalsidhu/gods-eye-view, `sweden` = det här repot.)

## Logg över justeringar

### 2026-12-07 (ett kommando kör alla rutinkontroller)
- `node scripts/sweden-verify.mjs` kör i tur och ordning det CI kör utan
  nät, nycklar eller webbläsare: kataloger, svenska källor, lagertoken och
  databiblioteket mot `sweden/main`, importriktningar, formatering,
  paketgränser, enhetstester och bygget. Det stannar vid första fel och
  skriver en sammanfattning med tider.
- `--quick` är för varje ändring under arbetet: de snabba kontrollerna,
  formatering av de ändrade filerna (alla filer om formatinställningarna
  ändrats) och enhetstesterna för de ändrade filerna: tester i samma mapp
  med samma namn, tester som importerar filen och, för en språkkatalog,
  tester som byter till det språket.
- Ett test (`src/tooling/swedenVerify.test.mjs`) larmar om jobbet
  `verify` i ci.yml eller sweden-checks.yml får en kontroll som kommandot
  inte kör och inte heller uttryckligen hoppar över.
- Det ligger i en egen fil i stället för som `npm run`-skript, så att
  `package.json` följer originalet och synkar utan konflikter.

### 2026-12-07 (Windows säkerhet tar inte längre bort filen med flygplanens länder)
- Microsoft Defender tog på Windows bort `src/data/aircraftCountry.js` som
  ett misstänkt skript (`Trojan:Script/ObfusScript.A!ml`, ett falsklarm).
  Utan filen startade inte appen och testerna föll. Prov visade att larmet
  bara kommer när tabellen med ICAO-adressblock och funktionen som ritar
  flaggor ligger i samma fil. Var och en för sig går igenom.
- Flaggfunktionen ligger nu i en egen fil, `src/ui/flagEmoji.js`, och
  objektkortet hämtar den därifrån (flaggan på en satellits rad Ägare).
  Flaggorna och flygplanens länder fungerar som förut. Felet är
  rapporterat till originalet (bilawalsidhu/gods-eye-view, issue #2217).

### 2026-12-06 (källornas dagsbudget håller nu i praktiken när två servrar räknar samtidigt)
- Flera dev-servrar på samma dator delar budgetar per källa (adsb.lol,
  CelesTrak, Swedavia, Trafiklab, Open-Meteo) genom en låsfil. På Windows
  väntade en server på låset genom att sova 1 ms, vilket blir 9–16 ms. Den
  hann då för sällan pröva och gick efter 100 ms vidare utan lås, så två
  servrar kunde tillsammans skicka ett anrop över taket (301 av 300 i testet
  med två processer; 12 av 30 provomgångar på den nya datorn). Servern prövar
  nu låset igen var 0,2 ms medan det är upptaget: 0 av 30 omgångar. Väntar
  en server ändå längre än 100 ms, till exempel när datorn är fullt belastad,
  räknar den fortfarande utan lås hellre än att stoppa anropet.
- När ett lås just släpps svarar Windows "åtkomst nekad" för en kort stund.
  Det togs för att mappen inte gick att skriva i, och räkningen gjordes då
  utan lås. Nu gäller det först när nekandet varar 10 ms; en mapp som redan
  vägrat prövas inte så igen förrän efter en minut.

### 2026-12-03 (rättelser efter synken)
- Smart Layers, originalets nya funktion som själv slår på lager efter
  zoomnivån, är avslagen tills man slår på den. Annars tändes flyg,
  vägtrafik, kollektivtrafik och tåg så fort välkomstrutan stängdes, mot
  löftet om en ren karta, och källornas kvoter gick åt för varje ny besökare.
- Ett buss-, tåg- eller fartygskort öppnar på bild eller karta. 3D-modellerna
  (2,3 MB) hämtas först när man väljer 3D eller när ett fordon kommer nära
  nog att ritas som modell, inte när kortet öppnas.
- Ett typfilter på Liveflyg (till exempel bara A320) syns alltid på
  lagerraden, också när planen kommer från adsb.lol, och "Bara SAS" visas
  inte när ett typfilter begränsar mer än så.
- Kraftsystemet laddar sin Cesium-del först när lagret slås på. Appen
  startar då utan Cesium på originalets stubb-renderare, vilket originalets
  CI-steg kräver (det kördes aldrig förut, eftersom steget före stoppade).
  På en annan renderare än Cesium säger lagret att det inte är tillgängligt.

### 2026-12-03 (synk med originalet: 87 nya ändringar)
- Originalet är inläst fram till 2026-12-03 (#1603–#2124): Kontext är den
  enda panelen i högerkanten och samlar listor, kort och "I närheten";
  flygen delas i kategorier (trafikflyg, regionalflyg, affärsjet, småflyg,
  helikoptrar, markfordon, övrigt) med eget filter för flygbolag och
  flygplanstyper; fartyg, kollektivtrafik och flygplan ritas i sin riktiga
  storlek; markhöjden läses ur terrängen spritt över flera bildrutor;
  kortkartor; HackRF One som radiomottagare; flygplatskort ur OurAirports
  (public domain, i paketet, inga anrop); bränder som ytor (USA); lugnare
  etiketter från rymden ner till gatan; och många prestandarättelser.
- STAD och KRAFT har egna knappar bredvid Kontext i högerkanten; en panel är
  öppen åt gången. På mobil ligger de som hopfällda delar i Kontext.
- Flygbolagsfiltret från sökrutan använder nu originalets filter. Gamla
  delningslänkar med `f.a.SAS-SZS-SVS` öppnas med samma filter. Filtret
  sparas nu mellan besöken, som i originalet, och syns som en knapp på
  lagerraden.
- 3D-modellerna laddas fortfarande först när de behövs. Fordonens riktiga
  storlek kommer ur en liten tabell (`src/data/fleetModelSizes.json`, 7,6 kB,
  byggd med `scripts/build-fleet-model-sizes.mjs`), så ingen modell hämtas
  bara för att få veta storleken.
- Satelliter: CelesTrak läses fortfarande som GP-data i CSV. Originalet gick
  över till JSON, men CelesTraks användarregler (uppdaterade 2026-11-16) ber
  uttryckligen om CSV, som är ungefär en tredjedel så stort; båda formaten
  bär sexsiffriga katalognummer. Alla anrop går som förut ett i taget genom
  forkens skydd för reglerna.
- Kortkartor: satellitbild från Esri bara med ArcGIS-nyckel och genom samma
  nyckelskydd som 2D-kartan; utan nyckel ritas OpenFreeMaps karta med
  OpenStreetMaps kreditering. Esris nyckellösa ortnamn (World Boundaries and
  Places) används inte. Esris kredit säger nu Vantor (Maxars nya namn).
- Världsräknarna i Kontext hämtar inget själva (originalets bakgrundshämtning
  är avstängd): den skulle ha förbrukat OpenSky-krediter, frågat CelesTrak om
  grupper ingen tittar på och byggt hela kamerakatalogen.
- Open-Meteo frågas nu från fler kort. Alla anrop delar ett tak för hela
  datorn, 8 000 om dygnet och 4 000 i timmen (Open-Meteos gräns är 10 000 och
  5 000). Väder för en exakt punkt sparas inte, som i originalet.
- Foton på flygplan (Planespotters) och fartyg (Open Vessel Photos) visas nu
  överst på kortet i Kontext; som förut bara när fotografen eller licensen
  anges.
- Röst- och MCP-verktygens platssökning genom Photon går genom forkens
  integritetsskydd: rader som ser ut som e-post, personnummer eller
  telefonnummer skickas aldrig.
- Ikonerna kommer fortfarande från forkens egen typsnittsfil (nio nya tecken
  har lagts till); inga anrop till Googles typsnittsservrar.
- Forkens eget satellitark behålls: sex av originalets nya satellitbilder
  anger varken källmodell eller licens.
- Kollektivtrafikens etiketter följer originalets lugnare stil: inget id
  eller operatörsnamn som etikett, bara "INAKTUELL" när positionen är gammal.
- Långa rader på valda kartkort radbryts i stället för att kapas med "…",
  också på dator, så att polisens och SMHI:s notiser inte tappar ord.
- Nya språknycklar: "Disruptions" (Störningar i Kontext), "Refresh now"
  (flygplatstavlans knapp), COCKPIT och BRIDGE (kartans knapp för förarplats
  och brygga).
- Licenser kontrollerade 2026-12-03: Esri World Boundaries and Places (används
  inte), Esri World Imagery i kortkartor (bara med nyckel), OpenFreeMap (ODbL,
  kreditering synlig), Open-Meteo (CC BY 4.0, icke-kommersiellt, länk vid
  värdena), Planespotters och Open Vessel Photos (som förut), OurAirports
  (public domain), sprite-ark (MIT, utom forkens ISS från NASA), HackRF
  (egen mottagarkod, inget skickas), Material Symbols (Apache 2.0).

### 2026-12-02 (layout och mindre belastning på källorna)
Färre anrop till källorna, mindre arbete i bakgrunden, och kort och paneler
som får plats på mobilen:
- **Källornas budgetar gäller hela datorn.** adsb.lol, CelesTrak, Swedavia
  och Trafiklab räknar anrop per IP-adress eller per nyckel, men appen
  räknade per utcheckning (adsb.lol, CelesTrak) eller bara i minnet
  (Swedavia och stadspanelens lokaltrafik från Trafiklab), så en omstart
  eller en andra server på samma dator kunde ge dubbelt så många anrop. Nu
  ligger räkningarna och pauserna i en mapp för hela datorn: den som
  `GEV_STATE_DIR` anger, annars `%LOCALAPPDATA%\gev-state` i Windows och
  `$XDG_STATE_HOME/gev` (eller `~/.local/state/gev`) i andra system; i
  Docker `/app/.gev-cache/state`, alltså `.gev-cache/state` i den klonade
  mappen. Varje server räknar för sig och summan gäller, och en ändring
  görs under ett kort lås, så att två servrar aldrig tar det sista anropet
  båda två. Räkningen finns kvar efter en omstart och delas av alla
  utcheckningar på datorn; adsb.lol:s och CelesTraks gamla filer i varje
  utchecknings `.gev-cache` tas över en gång. Nycklarna sparas aldrig,
  bara ett fingeravtryck på 16 tecken av Swedavias och Trafiklabs
  nycklar. Trafiklabs gräns på 20 anrop i minuten gäller fortfarande per
  server.
- **En paus efter en misslyckad nedladdning.** Valmyndighetens arbetsbok
  med valresultaten (cirka 11 MB) och OurAirports flygplatslista (cirka
  12 MB) laddades ner igen vid varje fråga när en hämtning hade
  misslyckats. Nu väntar appen 30 minuter; under tiden visas den sparade
  flygplatslistan, och stadspanelen visar Koladas valsiffror från 2022.
  En lyckad nedladdning som inte går att spara på disk används ändå.
  Valmyndighetens sida läses högst 2 MB och med appens User-Agent.
- **Cockpitens lägesbild över Sverige frågar Open-Meteo bara när SMHI
  saknar värde.** Förut frågades Open-Meteo för varje ny ruta, och svaret
  kastades när SMHI svarade.
- **Cockpitens rubriker utanför Sverige:** efter ett 429 från GDELT, som
  då ska lämnas i fred en minut, fortsatte frågorna som redan stod i kö
  att gå iväg var 5,5 sekund. Nu väntar också de, och högst tre frågor får
  stå i kö; fler får direkt svaret att rubrikerna inte kan hämtas.
- **Sevärt:** listan från Wikidata sparas ett dygn för sig. Kunde
  Wikimedia Commons inte ge bildernas upphovsrader sparades ingenting, och
  nästa öppning frågade Wikidata igen. Nu frågas bara de saknade
  upphovsraderna igen, efter 60 sekunder, och bilderna utan upphovsrad
  visas inte under tiden.
- **Flygvädret från NOAA:** frågor om en station som redan läses delar den
  läsningen, ett misslyckat anrop pausar NOAA i 60 sekunder, och en sparad
  rapport som är äldre än tio minuter märks som gammal i serverns svar;
  varje rapport behåller sin egen observationstid.
- **Tydligare felrader i serverns logg.** När en svensk källa inte svarade
  stod det bara "fetch failed", så en anslutning som tog för lång tid, ett
  namnuppslag som misslyckades och en bruten förbindelse såg likadana ut.
  Nu står felets kod med (till exempel `UND_ERR_CONNECT_TIMEOUT`), aldrig
  adressen, meddelandet eller någon nyckel.
- **Historiska flygfoton:** bildcachen och dygnsräkningen ligger alltid i
  utcheckningens `.gev-cache/historiska-ortofoton/`, också när servern
  startas från en annan mapp. Sevärt, norrskensprognosen och flygvädret
  släpper dessutom ett felsvar direkt i stället för att låta det hänga
  kvar.
- **Stadspanelen arbetar inte när den är hopfälld.** Panelen frågade efter
  ortens uppgifter varje gång kartan stannade och läste in statistik,
  siffror och sevärdheter (med markörer på kartan) också när den var
  hopfälld. Nu frågas ingenting när kartan flyttats mindre än 0,3 km; en
  ny ort ger fortfarande en fråga, för stämpeln i passet och ortskortet vid
  första besöket. Flikarna och markörerna läses bara när panelen är öppen
  (på mobilen: när Kontext-bladet visar den).
- **Stadspanelen:** polisens notiser från tidigare dagar har datum, inte
  bara klockslag, och "Mätt vid …" (luftkvalitetens mätstation) står i
  luftkvalitetens rad i stället för under polislistan.
- **VMA-banderollen** frågade servern efter Krisinformation igen varje
  gång fliken kom tillbaka i förgrunden. Nu frågar den då bara om två
  minuter har gått, och den vanliga uppdateringen hoppar över en fråga om
  den senaste är yngre än 30 sekunder.
- **Tågen står inte still medan Trafikverkets störningar dröjer.** Tågens
  uppdatering var 15:e sekund väntade på störningarna (upp till 30
  sekunder), så alla tåg frös. Nu går de var för sig, och lagrets rad i
  Datalager ritas om när störningarna har lästs.
- **Dold flik:** cockpitens kort med Swedavias flyg läste varannan minut,
  och kraftsystemets pilar rörde sig var 66:e millisekund, också när
  fliken var dold. Båda pausar nu och fortsätter när fliken visas igen.
- **Norges fordon (Entur) läses bara över Norge.** En cirkel på 720 km
  runt mellersta Norge gjorde att varje vy från Göteborg till Luleå läste
  hela det norska flödet i lagret Kollektivtrafik var 15:e sekund. Nu
  täcker 27 cirklar inne i Norge alla norska orter, Finnmark med, och
  ingen svensk ort.
- **Inga interna koder som linje eller hållplats.** Enturs fordon hette
  "Linje NBU:Line:cb7b…" med hållplatser som "NSR:Quay:10834". Nu visas en
  linje bara när den är ett linjenamn som resenärer känner igen (R12, 31,
  CR-Fitchburg), interna hållplatskoder visas inte, ett fordon utan linje
  får sitt trafikslag som rubrik, och Entur krediteras.
- **Ortskortet vid första besöket hamnar inte under Datalager.** Kortet
  låg under den öppna panelen Datalager, och under cirka 1 000 px bredd
  gick dess × inte att nå. Nu ligger det bredvid panelen när det finns
  plats och ovanför den annars, speglas i språk som skrivs från höger till
  vänster (× och pil), och flygplatsknapparna längst ner väntar medan
  kortet visas på smala skärmar.
- **Kreditraden längst ner bryts i stället för att skrivas över.** Under
  cirka 1 100 px bredd gick raden in under "Källor" och hörnknapparna, och
  på arabiska i mobilen hamnade "Powered by Esri" utanför skärmen. Nu
  bryts raden som vanlig text, med varje skiljetecken kvar hos sin källa,
  engelska källangivelser står från vänster till höger också i språk som
  skrivs från höger till vänster, och sökfältet, vyväljaren, ortskortet
  och den mörka bakgrunden bakom bladen följer radens höjd på mobilen.
- **Mobil: knappen Berättelser och dess tips viker undan.** De låg över
  välkomstdialogen, rubriken på bladet Lager och ortskortet. Nu döljs de
  medan välkomstdialogen eller ett blad är öppet, och tipset ligger under
  ortskortet.
- **Sökfältet får en fokusring, och Kontext avstavar svenska ord.** Med
  tabbtangenten syntes ingen ring runt sökfältet, och rutorna i Kontext
  delade ord som "Kraftsystem|et". Nu får fältet appens fokusring, och
  rutorna avstavar på alla språk utom engelska.
- **Kartkorten får plats på mobilen.** Polisens och SMHI:s kort gick ut
  över högerkanten. Ett valt kort som är bredare än skärmen bryter nu sina
  rader, rubrikerna också och utan att platsen faller bort, vid
  skiljetecken och bindestreck och aldrig mitt i ett tecken.
- **SMHI:s varningar och kraftsystemet i Kontext på mobilen.** Ett tryck
  på ett varningsområde eller ett elområde visade bara ett kartkort som
  klipptes av på mobilen. Nu får varningarna (och SMHI:s meddelanden, som
  inte är varningar) ett kort i Kontext när man trycker på dem; elområden
  och förbindelser visar sina flöden ("SE2 → SE3 5 699 MW") och varje
  förbindelses egen tid, kameran ramar in dem så att det passar en stående
  mobil, och elområdets ruta visar ingen siffra när data saknas.
- **"Öppna hos …" i stället för "klicka på kortet".** Ett tiotal svenska
  kort uppmanade mobilanvändare att klicka. Nu slutar de med vart kortet
  leder ("Öppna hos SMHI ↗", "Öppna på polisen.se ↗" …), på alla språk.
- **En nederbördsrad för SMHI-vädret, samma på båda korten.** Kontext
  visade "0 mm/h" medan kartkortet visade "0,0 mm senaste timmen", och en
  rad till från prognosen under. Nu visar båda stationens mängd den
  senaste timmen med en decimal, och prognosens rad utelämnas när kortet
  har en egen.
- **Sökträffarna har lagrens svenska namn.** Etiketter som "WEATHER NOW
  (SWEDEN)" visade lagrets engelska namn; nu visas namnet som lagret har i
  appen, översatt.
- **Kollektivtrafiken i Kontext på svenska:** "OCCUPANCY" heter nu
  "Beläggning", och Norge och Helsingfors står på läsarens språk på kortet
  och i Kontext i stället för "Region Norway".
- Ingen ny extern källa. Varje rättning har tester som först misslyckades;
  hela sviten och alla kontroller är gröna.

### 2026-12-02 (texter och kort som säger rätt sak)
Avsnitt 2 i granskningen från 2026-12-01: kort och rader som sa mer än
källan vet, eller sa det på engelska. En commit per punkt:
- **Polisens och blixtarnas tid i lokal tid.** Kontextkortet visade tiden
  som "2026-11-30T20:48:19.000Z"; nu "30 nov. 2026 21:48". Polisens kort
  hade "Plats" två gånger; upplysningen om att Polisen inte anger någon
  exakt plats heter nu "Noggrannhet".
- **Fasta datamängder visar sitt datum, inte en ålder.** Skyddad natur,
  Befolkning, Valdistrikt, Vindkraftverk, Vandringsleder, Butiker,
  Sjukhus och Kommuner läser filer som följer med appen, men raden räknade
  åldern från filens datum ("299 h sedan"). Nu räknar raden från när appen
  läste dem, och filens datum står på informationsraden:
  "Ögonblicksbild 19 nov. 2026", för Kommuner och Sjukhus "Kartdata
  9 nov. 2026" (OpenStreetMaps datum, inte SCB:s eller Socialstyrelsens),
  för Befolkning "Folkmängd den 31 dec. 2025 (SCB)".
- **SMHI-väder:** kontextkortet visar när stationen mätte; kartkortets
  "Mätt" får datum när mätningen inte är från i dag.
- **Små rättelser på korten:** Skyddad natur visar arealen i hektar på
  båda korten, och ett område som sparats som 0 ha heter "under 0,5 ha"
  (reservat och parker, hela hektar) eller "under 0,05 ha" (Natura 2000
  och tillträdesförbud); etiketten är "Kommun", länken "Öppna i Skyddad
  natur ↗". Befolkning anger källan en gång och statistikåret. Strålningen
  visar samma antal decimaler på kartan och i Kontext. Stadspanelens
  befolkningsflik säger fortfarande "Kommunen" bredvid "Tätorten".
- **Krediter:** listan över alla källor visar inte längre en
  serverinställning ("FLIGHTS_SOURCE=opensky"), och den har fått källorna
  som stadspanelen och flygplatstavlan använder men som saknades:
  Swedavias FlightInfo, NOAA:s flygväder, OurAirports, Kolada, Wikidata,
  svenska Wikipedia, Wikimedia Commons, SLU:s avloppsdata och IRF:s
  allsky-kamera, med samma villkor som i DATA_SOURCES.md. Licensraderna i
  "Källor och omfattning" översätts nu alla (elpris, valdistrikt,
  fornlämningar och köer var på engelska).
- **Flygplatstavlans väderflik** säger "Hämtar väderrapporten…" medan den
  laddar och "Väderrapporten kunde inte hämtas" vid fel, i stället för
  "Laddar tavlan…" för alltid.
- **Stadspanelens "Väder nu"** anger sin verkliga källa med länk: SMHI,
  eller Open-Meteo när SMHI inte har något värde (Open-Meteos villkor kräver
  länken).
- **Krisinformation i stadspanelen:** "Inga meddelanden" visas bara när
  nyheterna faktiskt lästs de senaste tio minuterna; annars står det att
  de inte kunde hämtas. Servern anger därför när nyheterna senast lästes
  (`newsUpdatedAt` i `/api/krisinformation`).
- **Butikernas öppettider runt helger.** "Mo-Su 07:00-22:00; PH off" visade
  "Öppet nu" på juldagen. Appen räknar nu fram de svenska helgdagarna och
  aftnarna (påsken med den gregorianska beräkningen) och visar inget
  öppet/stängt-läge de dagarna; vanliga dagar som förut. Skolloven (SH) går
  inte att datera, så där visas inget läge.
- **Luftkvalitet** nämner inte OpenAQ när det saknar nyckel och inget ritar.
- **Elområdet i Kontext** sa "Plats Stockholm" och flög ner till Köping på
  5,6 km (med stämpel i passet). Nu visas zonen från cirka 650 km höjd,
  också när rösten ber om att flyga dit; kortet har priset med kvart och
  "utan moms, nätavgift och energiskatt".
- **Fordon i Kontext:** en buss får linjen som rubrik ("Linje 11"),
  fordonsnumret under, en bussikon och källan "Trafiklab · UL"; Trafikverkets
  tåg heter "Tåg 2861" och krediteras Trafikverket.
- Ingen ny extern källa. Varje rättning har tester som först misslyckades;
  hela sviten och alla kontroller är gröna.

### 2026-12-01 (rättelser efter granskningen av hela appen)
En genomgång av forkens kod och layout (tre kodgranskare, två
webbläsarkontroller, de allvarligaste fynden bekräftade av en oberoende
granskare) gav nio rättelser, en commit var:
- **Servern kraschar inte längre på en felformaterad adress.** Ett anrop
  som `/api/smhi-weather//[` stoppade hela utvecklings- och
  förhandsvisningsservern, eftersom flera vägar läste adressen utanför ett
  felfång. Nu skyddas varje väg som appens leverantörer monterar
  (`server/providers/common/guardMiddleware.js`, kopplad i
  `server/providers/local.js`, också originalets vägar): en trasig adress
  eller ett trasigt %-tecken får svaret 400, ett annat fel 500, och servern
  lever vidare. Loggen får vägen och felets kod, aldrig adressen.
- **Befolkning, Skyddad natur och Valdistrikt stänger inte av sig själva.**
  Rörde man kameran medan lagret läste in sina första data räknades den
  avbrutna läsningen som ett misslyckande och lagret slogs av. Nu gör de som
  Skyddsrum: en läsning som en nyare ersätter är inget fel.
- **Krisinformation: ett udda svar raderar inte längre ett gällande VMA.**
  Ett svar som inte är en lista räknades som "inga VMA" och ersatte de
  sparade, så banderollen, kartan och genomgången kunde tappa ett gällande
  VMA. Nu är det en misslyckad läsning: de senaste VMA:n visas, markerade
  som gamla. Ett tomt svar (`null` eller inget innehåll) betyder fortfarande
  "inga VMA". Kan krisnyheterna inte läsas visas nya VMA ändå, med de
  senaste nyheterna kvar.
- **VMA-banderollen säger när meddelandet senast bekräftades.** Var serverns
  svar gammalt visade "Uppdaterad" sidans laddningstid. Nu visas tiden då
  servern senast läste Krisinformation, med datum om det inte var i dag;
  saknas tiden visas ingen.
- **"Inga varningar gäller" bara när SMHI faktiskt svarat.** Gick
  varningarna inte att läsa visade raden "Inga varningar gäller 0" bredvid
  OTILLGÄNGLIG. Nu visas raden bara efter en lyckad läsning, och utan
  siffran. Tjäldjup gör likadant med "Ingen mätpunkt rapporterar".
- **EMSC:s nordiska jordskalv syns nu i appen.** Ändringen 2026-11-19
  kopplades till en källa som appen inte använder, så lagret visade bara
  USGS fast raden sa "USGS · EMSC". Nu läser Jordbävningar båda. Ett skalv
  från EMSC krediteras EMSC på sitt kort. EMSC får högst 5 s; svarar det
  inte visas USGS:s skalv ändå. Svarar inte USGS behåller lagret sina
  senaste skalv och visar felet, som förut.
  Filtret mot gruvhändelser och sprängningar gäller EMSC:s rader; ett skalv
  från M2.5 som bara USGS listar står kvar som förut.
- **Lagerlistan går att använda på mobilen.** Listan rann ut under panelerna
  Verktyg och Redigering, så Köer och restider, Kollektivtrafik och Kameror
  gick inte att slå på. Nu rullar listan inne i sin panel under rubriken
  (`src/ui/styles/sverige-legibility.css`).
- **Kraftsystemet hänger inte på "AKTIVERAR".** Saknade servern ett svar
  yngre än två timmar väntade den på alla ENTSO-E-anrop, upp till cirka tre
  minuter, och raden gick inte att klicka på under tiden. Nu svarar servern
  efter 15 s att den värmer upp (503 med Retry-After) och läser klart i
  bakgrunden; lagret slås på, visar att det laddar och frågar igen.
  Webbläsaren ger upp en läsning efter 25 s, dygnspanelen visar "laddar"
  under uppvärmningen och hämtas en gång i stället för två när lagret slås
  på.
- **Källornas felmeddelanden på svenska.** "SMHI weather unavailable (HTTP
  502)" och liknande för ett trettiotal svenska källor visades på engelska;
  nu blir de till exempel "SMHI:s väder kunde inte läsas (HTTP 502)", på
  alla 13 språk.
- Ingen ny extern källa. Varje rättning har tester som först misslyckades;
  hela sviten och alla kontroller är gröna.

### 2026-11-29 (testkörning på GitHub vid varje push)
- Varje push till main körs nu också på GitHub (Actions): originalets egen
  CI (`.github/workflows/ci.yml`, oförändrad så att synkarna går rent:
  kontroller, alla enhetstester på Node 24 och 26, bygget, ett
  webbläsartest med testdata och en Windows-installation) och forkens egna
  kontroller (`.github/workflows/sweden-checks.yml`: alla språkfiler
  kompletta och alla svenska källor dokumenterade). Inga nycklar används;
  testerna svarar från testdata. Repot är publikt, så körningarna är
  gratis. Originalets Discord-flöde körs bara i originalets repo.

### 2026-11-29 (en nål visar exakt var en sökt adress ligger)
- Väljer man en husadress, en butik eller en annan enskild plats i
  sökrutan, eller skriver koordinater, flyger kameran dit som förut och en
  nål markerar den exakta punkten: ett huvud som syns över husen, på en
  nål upp ur marken, och en ring runt huvudet som pulserar tre gånger
  medan kameran kommer fram och sedan står still. Etiketten visar platsen
  som raden namngav den ("Exempelgata 79, Västerås"),
  "© OpenStreetMap-bidragsgivare" och ×; hela etiketten tar bort nålen.
  Orter, stadsdelar, län, gator, flygplatser och naturområden ramas in
  som förut och får ingen nål.
- Nålen finns kvar tills man väljer en ny plats i sökrutan (ett förslag,
  koordinater, en tidigare plats, en ort eller sevärdhet i listan eller en
  sökning med Enter som hittar en plats), klickar på etiketten (med
  tangentbordet: dess knapp i listan över synliga kartmål) eller laddar
  om sidan. Ett lager, ett flygplan, ett kommando eller en fråga låter
  den vara.
- Nålen sparas inte i delningslänken, i webbläsaren eller i någon logg.
  Inget om platsen slås upp (ingen adress baklänges, inga
  byggnadsuppgifter).
- Höjden är appens egen terräng, aldrig Googles 3D-modell:
  Re:Earth-höjden för platsens ruta (cirka 111 m), annars jordklotets
  terräng när det visas. Saknas rutans höjd frågar nålen själv efter den
  (flygturer till förslag och koordinater gör det inte i dag), med punkten
  avrundad till rutan, via appens terrängväg. Den frågar Re:Earth om rutor
  den inte har och sparar svaren i 30 dagar i sin cache (.gev-cache) på
  den egna datorn.
- I 3D-läget döljs nålen tills höjden kommit. Går den inte att få blir
  det ingen nål hellre än en på fel hus. När jordklotet visas (sparläget,
  2D-kartor) sätts nålen på dess terräng och flyttas till rutans höjd när
  den kommer.
- Huvud och ring ritas över allt; nålen göms där ett hus står framför den,
  så att den sticker upp ur rätt tak. Efter pulsen, och när höjden
  kommit, körs inget för nålens skull.
- Söker man med Enter innan förslagen kommit får platsen en nål bara om
  OpenStreetMap (Photon eller Nominatim) hittade den. Svar från Googles
  geokodning visas aldrig som nål.
- Sökrutan fick en ny krok, `placePicks` (docs/CODE-BOUNDARIES.md), och
  platssökningen säger nu vilken tjänst som hittade en plats. Ingen ny
  extern källa.

### 2026-11-29 (flygplanens 3D-modeller hämtas först när de behövs)
- Liveflyg och Militärflyg hämtade alla 122 fordonsmodeller (cirka 2,3 MB,
  över hälften fartyg, bojar, bussar och tåg) så fort lagret slogs på, även
  med kameran 600 km upp eller med 3D-modellerna avstängda. Nu hämtas de
  först när 3D-modeller är på, kameran är under modellernas tak och ett plan
  är nära nog att ritas som modell: inom 4,3 km (en femtedel mer än de
  3,6 km där ett plan behåller sin modell). Med WebGL 2, där storleken på
  skärmen avgör, räcker det att planet är stort nog på skärmen för att dess
  modell ska förberedas, för en jumbojet ungefär 9 km bort i en hög vy.
  Lokal ADS-B gör likadant, inom 4,3 km. Arket med flygplanen sedda från
  olika håll (cirka 3,3 MB) hämtas som förut när lagret slås på.
- Med WebGL 2 hämtar ett plan som är valt eller följs, med 3D på, modellerna
  direkt och på vilken höjd som helst: där förbereder originalet just det
  planets modell i förväg. Öppnas ett flygplans kort innan modellerna är
  hämtade hämtar kortet dem när dess 3D-vy visas, så att planets modell
  syns där; ett kort som visar sitt foto eller sin rutt hämtar inget.
- Modellerna hämtas en gång för alla lager och kort. Misslyckas hämtningen
  försöker lagret igen nästa gång det slås på, inte varje bildruta; tills
  dess visas planen som ikoner. En session där inget plan kommer så nära
  och inget plan väljs hämtar inga modeller alls.
- Ingen ny extern källa: modellerna är projektets egna filer.

### 2026-11-29 (tre småfel efter synken)
- Luftkvalitetsraden i Datalager visar "SMHI · Sverige" i stället för
  "SMHI · Sweden", på alla 13 språk.
- I källistan (Källor) är länken "© OpenStreetMap contributors" under "På
  kartan nu" ljusgrå på den mörka panelen; originalets nya källista gav den
  webbläsarens standardblå.
- Kameror är på inom en halv sekund i stället för 25–30 s. Lagret väntade
  8 s på markhöjderna för alla cirka 7 350 kameror, men forkens terrängkö
  tar ungefär två minuter för dem, så väntan räckte aldrig; kamerorna
  flyttas till sin höjd när den kommer, som förut. Första gången efter att
  servern startats väntar lagret fortfarande medan servern bygger
  kamerakatalogen, som i originalet.

### 2026-11-29 (synk med originalet: 10 nya ändringar)
- Originalet är inläst fram till 2026-11-28 kväll (#1948–#2004): fordon,
  fartyg och flygplan som går över i 3D-modeller i sin riktiga storlek, ett
  ark med skuggade satellitbilder sett från alla håll, cykelpoolens
  stationer på marken (och sidan fryser inte längre), en ort som väljs i
  sökrutan ramas in efter sin utbredning, och en gemensam lista över
  källhänvisningar.
- HUD:en: originalets riktiga lägen LIVE, REPLAY och REC tas in. Banderollen
  är fortfarande "Öppna data // Sverige", också när originalets nya
  identitetsval nollställs; påhittade omlopps- och uppdrags-id visas inte.
  Under uppspelning av historik visar raden under klockan hur långt från nu
  tiden är (HIST −02:14), vilket är sant. HUD:en räknar inte om sin vy
  varje bildruta under uppspelningen, bara när läget ändras.
- Välkomstrutan är den svenska, utan originalets nya läge Keyhole.
- Esri står kvar en gång på kartraden (originalet lade dit sin egen rad
  också, vilket gav två).
- Fartyg och kollektivtrafik hämtar fortfarande 3D-modellerna först när ett
  fordon är nära nog att ritas som modell. Med originalets nya regel, där
  storleken på skärmen avgör, kan det vara längre bort än förut (ett tåg
  upp till cirka 1,5 km i en hög vy, ett stort fartyg längre), och den
  regeln följs nu.
- Ingen ny extern källa. Satellitarket är renderat från NASA:s ISS-modell
  (fri att använda) och projektets egna modeller; DATA_SOURCES.md säger det.

### 2026-11-29 (visa ett flygbolags alla flyg: filter på Liveflyg)
- Skriv ett flygbolag i sökrutan, som "SAS", "Norwegian", "Ryanair" eller
  "SAS-flyg", så erbjuds raden "Visa alla 23 SAS-flyg här" när Liveflyg är
  på, eller "Visa SAS-flyg på kartan" när lagret är av (då slås det på).
  Kartan visar sedan bara det bolagets plan. Lagerraden visar "Bara SAS · 23
  av 140" och en knapp som visar alla flygbolag igen. Samma rad i sökrutan
  säger "Visa alla flygbolag igen" när filtret redan gäller. Finns inga plan
  från bolaget laddade står det "Inga SAS-flyg laddade här", nedtonat.
- Bolaget kan också skrivas som kod med versaler: IATA ("SK", "D8") eller
  ICAO ("SZS", "NSZ"). Då kommer raden efter ortsraden och Enter söker orten
  som förut. Ett namn i ord tar över Enter ("SAS" och "KLM" räknas som namn),
  men inte namn som också är en ort eller ett vanligt ord ("Emirates",
  "Iberia", "Condor", "Edelweiss").
- Ett bolag räknas med alla sina koder: SAS är SAS, SAS Connect och SAS Link,
  Norwegian både NOZ och NSZ. Ett plan hör till bolaget när anropssignalen
  börjar med en av dess ICAO-koder följd av en siffra, även med bokstäver
  efter (RYR9QV räknas till Ryanair).
- Siffran gäller plan som är laddade i appen: inzoomat 250 NM runt kartans
  mitt, utzoomat hela vyn men högst de 2 000 närmaste (då säger lagerraden
  "sökt bland 2 000 närmaste"). Filtret gäller bara Liveflyg, inte
  Militärflyg eller Lokal ADS-B, och nödlägen undantas inte. Planet du
  följer behålls även om det flyger för ett annat bolag. Medan filtret
  gäller hittar flygnummer i sökrutan bara det bolagets plan.
- Filtret ligger i adressen och delningslänken (`f.a.SAS-SZS-SVS`) men sparas
  inte i webbläsaren; laddas samma adress om kommer det tillbaka. Öppnas en
  länk som följer ett plan från ett annat bolag än filtret kan det ta en
  hämtning (upp till en halv minut) innan planet följs.
- Kända småsaker: tangentbordsfokus hamnar på sidan när filterknapparna
  försvinner, och på ryska och ukrainska saknar "Visa alla 21 …" ordet "alla"
  (språkens böjning av 21, 31 osv.).
- Sökrutan har fått en allmän krok för egna rader (`hostRows`, beskriven i
  docs/CODE-BOUNDARIES.md) i originalets kod. Bolagslogiken ligger i forkens
  `src/standalone/airlineRows.js`, filtret i
  `src/layers/flights/airlineFilter.js` och bolagstabellen med namn i
  `src/data/airlines.js`.

### 2026-11-29 (flygnummer i sökrutan hittar laddade flygplan)
- Ett flygnummer i sökrutan, som SK1415, "SK 1415", DY4321, "D8 2860",
  "FR 123", "W6 1234" eller "U2 1234", hittar nu flygplanet om det redan är
  laddat i lagret Liveflyg med flygbolagets ICAO-kod och samma nummer som
  anropssignal: SK1415 hittar SAS1415, D8 2860 hittar NSZ2860 och FR 123
  hittar RYR123. Raden säger "Anropssignal SAS1415 · troligen SK1415", och
  Enter väljer planet. Förut hände inget på Enter för SK1415 (se synken
  nedan).
- Nollor först i numret räknas inte, eftersom bolagen skriver dem olika:
  SK0001 hittar SAS1 och AF6 hittar AFR006. En bokstav efter numret måste
  stämma: SK1415A hittar SAS1415A men inte SAS1415.
- Det som inte fungerar: ett flyg som inte är laddat på kartan, till exempel
  när lagret Liveflyg är avstängt (ingen sökning görs på nätet), och
  flygbolag som inte finns i tabellen.
- Anropssignalen är ofta inte flygnumret. Flygledningen ger många flyg en
  annan signal för att undvika förväxlingar, som Ryanairs RYR12AB eller
  Norwegians NOZ7C, och de går inte att hitta från flygnumret. En
  anropssignal med samma nummer är ett starkt men inte säkert tecken på att
  det är samma flyg, därför står det "troligen".
- Flygnummer vars bolagskod har en siffra (D8, 6B, 4Y, A3, W4, W6, W9, U2)
  får inte Enter att vänta på svaret, utom när raden utan mellanslag råkar
  vara sex hextecken (som "D8 2860"). Trycks Enter innan svaret har kommit
  söks raden som en plats, som förut. När svaret har kommit ligger planet
  först och Enter väljer det.
- På rader som ser ut som en anropssignal eller ett flygnummer kan Enter nu
  vänta upp till ungefär en kvarts sekund på uppslagningen, eftersom
  originalets sökruta väntar på varje värds uppslagning. För de rader som
  sökrutan skickar till uppslagningen (ensamma namn eller koder på minst tre
  tecken, inte kommandon, frågor eller koordinater) räknas listan med rader
  också om en gång till efter varje paus i skrivandet; originalet gör så för
  varje värds uppslagning.
- Är raden utan mellanslag också hexkoden för ett laddat flygplan
  (Liveflyg, Militärflyg eller Lokal ADS-B, med lagret på), som "af1234"
  (som även kan läsas som Air France AF1234), ger uppslagningen inget svar,
  och Enter väljer planet med den hexkoden som förut. Bara en rad med sex
  hextecken läser Militärflyg och Lokal ADS-B.
- Några bolagskoder är också vanliga ord och förkortningar: "en 3", "de 2",
  "to 15", "fr 12", "kl 1415", "ca 1500" och "os 2030", samt koderna AI, EC,
  VY, FI, DK, LO, HV och SN. De ger bara ett svar när ett plan med exakt den
  anropssignalen är laddat (bolagets ICAO-kod och samma nummer, till exempel
  KLM1415 för "kl 1415"). "Rv 40", "Kv 12", "Bo01", "E45", "kl 14.15" och
  "DK-2770" läses aldrig som flygnummer.
- Tabellen har 69 flygbolagskoder (IATA) som är vanliga i nordiskt luftrum,
  med de ICAO-koder som flygen under varje kod har i sin anropssignal. En kod
  kan gälla flera bolag: SK gäller SAS, SAS Connect och SAS Link (SAS, SZS
  och SVS). Vi har sammanställt paren själva 2026-11-28 ur enskilda fakta,
  kontrollerat varje par mot Wikidata (CC0, egenskaperna P229 och P230) och
  stämt av dem mot Virtual Radar Servers lista över flygbolag (standing-data,
  CC0 1.0, github.com/vradarserver/standing-data). Det är inte IATA:s eller
  ICAO:s lista, och inget är hämtat från deras tjänster. Bara bolag med
  IATA-kod finns med, inga statliga, militära, polis-, ambulans- eller
  affärsflyg, och inga personuppgifter. Enter Air (E4) är utelämnat
  eftersom koden krockar med vägen E4.
- Tabellen ska kontrolleras igen vid varje byte av IATA-säsong, i slutet av
  mars och i slutet av oktober, eftersom IATA-koder byts och återanvänds.
- Ny fil: `src/standalone/flightNumbers.js`, med tester. Uppslagningen läser
  bara flygplan som redan är laddade i appen, en gång när man slutat skriva;
  inga nätverksanrop och inga timrar.

### 2026-11-28 (regnradarn och blixtarna säger rätt källa)
- Raden för Regnradar och Blixtar sa "NOAA nowCOAST" även när SMHI:s
  nordiska radar, OPERA:s europeiska radar eller EUMETSAT:s blixtar visades,
  och likaså när lagret var avstängt eller laddade. Serverns beskrivning av
  de tre produkterna saknade källnamnet som raden läser. Nu står SMHI,
  EUMETNET OPERA respektive EUMETSAT där, även innan första svaret kommit.
- När källan svarat att den är nere visar panelen produktens egen täckning,
  färgskala och förklaring i stället för NOAA:s ("Kontinentala USA"). Känt
  kvar: medan det allra första svaret laddas, eller svaret efter byte av
  produkt, visar panelen en kort stund originalets NOAA-texter.
- När källan inte svarade, till exempel strax efter en omstart av servern
  innan något sparats, stod det "OTILLGÄNGLIG · NOAA nowCOAST · Väderkälla
  otillgänglig; föregående observation behålls", fast ingen bild hade
  visats. Nu namnges rätt källa, och raden säger att en tidigare bild
  behålls bara medan en bild faktiskt visas. Annars står det "Väderbilder
  otillgängliga", också när den allra första bildrutan misslyckas. Ett fel i
  appens egen server sägs som det felet. Lagret frågar igen vid nästa
  uppdatering, och servern försöker högst var 30:e sekund.

### 2026-11-28 (synk: originalets flygnummer i sökrutan)
- Originalets ändring #1988 är inläst: en rad som ser ut som en
  anropssignal eller ett flygnummer med bokstäver före siffrorna (BA117,
  SK1415, SAS123), ett amerikanskt N-nummer (N26909) eller en sexsiffrig
  hexkod flygs aldrig till som en plats med Enter. Platstjänsten kunde läsa
  "BA11 7" som ett brittiskt postnummer och flyga dit. Flygnummer vars
  bolagskod har en siffra (W6 1234, U2 1234) och svenska registreringar
  (SE-ABC) söks som platser som förut, utom när raden utan mellanslag blir
  sex hextecken (D8 2860), som räknas som en hexkod. Samma sak gäller ett
  ensamt sexsiffrigt postnummer (560001).
- Raden "Gå till …" finns kvar och kan väljas med musen eller piltangenterna.
  Ett laddat flygplan vars anropssignal bara börjar med det man skrivit
  (BAW42DB för "BAW42") listas men väljs aldrig av Enter.
- Originalet låter Enter vänta på värdens uppslagning av flygplan i hela
  världen. Den svenska appen har ingen sådan uppslagning, så sökrutan söker
  bara bland flygplan som redan är laddade på kartan. Finns inget sådant
  händer inget på Enter för ett flygnummer som SK1415; raden "Gå till …" och
  Fråga GEV finns kvar. Det gäller också några svenska rader med samma form,
  som "Rv 40", "Kv 12" och "Bo01".
- Rättat i forken: originalets ändring gjorde att Enter inte längre valde ett
  laddat flygplan när man skrev dess hexkod (4ac9e1) eller anropssignalen
  med mellanslag ("SAS 1415"). Sökningen bland laddade objekt säger nu när
  något fält stämmer exakt, och då väljer Enter flygplanet som förut.

### 2026-11-28 (ortsförslagen håller inne text som kan vara privat)
- Originalet tog bort sökrutans kontroll av privat text (se synken nedan).
  Forken har nu en egen, smal kontroll, men bara för ortsförslagen, som
  frågar Photon medan man skriver och innan man tryckt Enter.
- Förslag hämtas inte för en rad med en e-postadress (från "@"), ett svenskt
  person- eller samordningsnummer (från strecket efter datumet, eller de
  första åtta siffrorna i tolvsiffrig form), nio siffror eller fler som bara
  skiljs av mellanslag, streck, punkt, snedstreck, parentes eller plus
  (telefon-, kort-, konto- och IBAN-nummer), ett internationellt
  telefonprefix ("+46", "(+46)") eller ett ord som ser ut som en nyckel eller
  token. Alla sorters streck och minustecken räknas, och siffror i andra
  skriftsystem räknas som de siffror de är.
- Ett husnummer och ett postnummer mellan gatans och ortens namn
  ("Kungsgatan 12-14 111 35 Stockholm") räknas inte som ett långt nummer,
  och inte heller ett amerikanskt ZIP+4-nummer efter delstaten. En adress som
  slutar med postnumret får förslag först när orten börjar skrivas, så att
  ett kontonummer efter ett ord inte läses som en adress. Står ett ord som
  "konto", "kontonr", "kort", "telefon" eller "nr" på raden gäller inte
  undantaget.
- Kontrollen påverkar inte postnummer, de flesta adresser och ortnamn. De
  vanliga formerna av anropssignaler och flygnummer (SK1415, BAW15K, N123AB)
  skickas inte till Photon alls; sökrutan känner igen dem innan förslagen
  frågas. En rad som hålls inne ger bara inga förslag. Enter söker på den som
  vanligt, och Ask GEV får den som i originalet.
- Kontrollen läser raden vid varje tangenttryck. Det som skrevs innan en
  regel slog till kan redan ha frågats: delen av en e-postadress före "@",
  upp till åtta siffror av ett telefon-, kort- eller kontonummer, och av ett
  personnummer datumets början (till exempel "80010" eller "1980010") eller,
  skrivet utan streck, datumet och någon siffra till. Den känner inte igen
  lösenord, bara långa nyckelliknande strängar.
- Några ovanliga rader får inga förslag fast de är platser, till exempel ett
  åttasiffrigt postnummer utan streck som ser ut som ett datum, ortnamn
  skrivna med "@" och adresser som skriver ut "nr" före husnumret. Enter
  söker på dem som vanligt.
- Ny fil: `src/search/privateLine.js`, med tester.

### 2026-11-28 (synk med originalet: 48 nya ändringar)
- Originalet (bilawalsidhu/gods-eye-view) är inläst fram till 2026-11-28:
  bland annat ett nytt gränssnitt mellan lagren och lagerpanelen, en
  lagersökare i Datalager, luftkvalitet för hela världen (se nästa post),
  språkfiler som laddas först när språket väljs, mobilens nya rad med
  sökfält och röst, flygplan ritade från alla håll på avstånd, fartyg som
  gungar på havet, räkning av objekt per lager och en ny Context-panel.
- Alla svenska lager använder originalets nya panelgränssnitt; utan det
  vägrade appen registrera dem. Filtret **Svenska data** i Datalager
  arbetar nu ihop med originalets lagersökare.
- Välkomstrutan och starten över Västerås är kvar. Satelliterna läser
  fortfarande CelesTraks GP-data som CSV och följer CelesTraks
  användningsregler; räkningen av satelliter läser samma rader. Fartyg som
  inte visas (militära och myndighetsfartyg) räknas inte heller.
- Esri, OpenStreetMaps kartrutor och Mapillary står kvar på kartan, fast
  originalet nu lägger alla källor utom Googles i listan Data attribution:
  deras villkor kräver att de syns på kartan.
- Originalet tog bort sökrutans kontroll av text som kan vara privat. Forken
  har i stället en smal egen kontroll för ortsförslagen; se posten ovan och
  Photon under källorna.
- Nytt valfritt: en egen gratisnyckel från OpenAQ (KOPPLA PÅ) ger
  luftkvalitetsstationer i resten av världen. Den stannar på servern.

### 2026-11-28 (luftkvalitet: SMHI:s stationer i originalets nya lager)
- Originalet har byggt om Luftkvalitet: varje nätverk är ett stationsnätverk
  som bedöms på ett US AQI som appen räknar fram per station, eller per ämne
  på EEA:s timkategorier. Kanadas AQHI är borttaget, och originalets källa är
  OpenAQ (hela världen, kräver en egen gratis nyckel).
- SMHI:s ca 75 svenska stationer är ett nätverk i det nya lagret, utan nyckel,
  och bedöms som alla andra; vår egen EAQI-bedömning i lagret är borttagen.
  Partiklarnas US AQI räknas på NowCast av de 12 senaste timvärdena, så
  `/api/air-quality-se` skickar nu varje ämnes timvärden. Servern läser SMHI
  högst var 30:e minut som förut, sparar timmarna mellan läsningarna och
  frågar bara efter timmarna sedan sist och de två före, så samma timmar
  hämtas inte om och om igen.
- Där OpenAQ rapporterar samma plats visas SMHI:s egen mätning
  (originalets regel: nätverkets egen mätning före en sammanställares kopia).
- Medan servern letar upp SMHI:s mätserier står det "SMHI-luftkvalitet startar
  upp" i raden och på kortet, utan fel och utan "KEY REQUIRED"; lagret visar
  det som finns och frågar SMHI igen när serverns Retry-After har gått.
- Stationens detaljer anger SMHI och "Licens: CC BY 4.0 (SMHI)". En
  lågkostnadssensors ägare (OpenAQ:s `owner`, som kan vara en privatperson
  vid sitt hem) sparas och visas inte längre; nätverk och licens visas.
- Stadsdossierns luftrad visar fortfarande EAQI för närmaste station, nu
  räknat med originalets EEA-kategorier. Bakåt i tidslinjen visas inga
  svenska stationer: servern har bara de senaste timmarna.

### 2026-11-28 (bussar på brobanan, inte i vattnet)
- I 3D-läget ritades bussar på Västerbron på vattnet under brobanan, och
  förarvyn följde med ned. Terrängmodellen har inga broar, och de flesta
  av brons rutor fick aldrig någon höjd från Googles 3D-modell: lagret
  mätte de 40 första rutorna i flottans tur var 15:e sekund, och varje
  ruta tog en plats även när den redan var mätt. Nu går den valda bussens
  rutor först, sedan rutan där varje fordon i bild är, sedan resten, de
  närmaste kameran först; budgeten (fortfarande högst 40 mätningar per
  omgång) räknar bara mätningar som görs, en ruta mäts högst en gång per
  omgång och en ruta som inte ger något väntar några omgångar. Uppmätt vid
  Västerbron: före låg bussarna kvar på vattnet även efter tre minuter,
  nu ritas de på brobanan när brons rutor mätts, oftast inom en och en
  halv minut. Den första bussen över en sträcka som ingen buss passerat
  kan fortfarande ligga lågt några sekunder per ny ruta.

### 2026-11-26 (cockpit utan påhittade rader, svenska namn i omloppsvyn)
- Flygets cockpit visade "OPTISKT PLAN · 01" och "VISIRLÅS · AKTIVT" i
  visirets hörn. Ingetdera betydde något. Hörnen visas nu bara på ett
  fartygs brygga, där de säger var kursen kommer ifrån (AIS).
- Omloppsvyns "JUST NU ÖVER" hade Natural Earths engelska namn ("LAPLAND,
  FINLAND", "BALTIC SEA"). På svenska får ett urval svenska namn: hav och
  oceaner (Östersjön, Bottniska viken, Öresund …), Finlands landskap med
  sina officiella svenska namn (Lappland, Norra Österbotten …), stavningar
  som tappat sina svenska bokstäver (Örebro, Vänersborg) och orter med
  vedertaget svenskt namn (Köpenhamn, Helsingfors, Åbo, Neapel …). Ett
  landskap får sitt svenska namn bara i sitt eget land. En ort får det även
  sedd över en gräns (Köpenhamn från Malmö), utom när Natural Earth har
  flera orter med samma namn: då bara i det egna landet, så Naples i
  Florida förblir Naples. Namn utanför urvalet visas som förut.

### 2026-11-26 (Stockholm och Sveriges klocka)
- Vyn över Stockholm hette "Stockholm urban area, Sverige" i kontextpanelen:
  Wikidata-paketet har både tätorten (Q94385, 1,65 miljoner) och staden
  Stockholm, och den större vann. En "X urban area" vars stad "X" finns i
  samma land läses nu inte in (Stockholm och Oslo); vyn heter "Stockholm".
- HUD:ens sammanfattning angav tidszonen från longituden och sa UTC+1 över
  Sverige även på sommaren. Över Sverige anges nu Sveriges egen tid enligt
  `Europe/Stockholm` vid HUD:ens världstid: UTC+1 på vintern, UTC+2 på
  sommaren. Området följer landgränsen mot Finland längs Könkämä, Muonio
  och Torne älv som Natural Earth 10m ritar den (allmän egendom; inom 2–3 km
  från gränsen kan endera tiden visas) och går sedan i öppet vatten väster om Finland,
  Åland och Baltikum; Norge och Danmark, som har samma tid, ingår. Utanför
  står originalets uppskattning kvar.

### 2026-11-25 (elva fel från kontrollen efter sammanslagningen)
Webbläsarkontrollen efter sammanslagningen hittade elva fel som fanns redan
före den. Alla är rättade, granskade av oberoende granskare och provade.
- Kraftsystemet hängde 20–60 s på "AKTIVERAR" när det slogs på: servern
  väntade på en hel ny hämtning från ENTSO-E (28 anrop) när svaret var äldre
  än en kvart. Nu svarar den direkt med senaste bilden (högst två timmar
  gammal, markerad som äldre) medan en ny hämtas i bakgrunden, och lagret
  läser om en gång efter 90 s. Senaste svaret sparas i
  `.gev-cache/power-grid-entsoe.json` med ett fingeravtryck av nyckeln
  (aldrig nyckeln), så en omstart inom kvarten frågar inte ENTSO-E alls.
  Antalet ENTSO-E-anrop ökar inte.
- Luftkvalitet: medan servern letar upp SMHI:s mätserier står det
  "SMHI-luftkvalitet startar upp" i raden, utan felmeddelande, och lagret
  läser om efter serverns Retry-After (högst tre gånger, inte i en dold
  flik) i stället för efter 20 minuter. Har sökningen misslyckats säger
  raden det. Serielistan skrivs säkrare till `.gev-cache`.
- Förarvyn visade "BERÄKNAD 0 km/h" för en buss vars kort sa 6 km/h. Nu
  visas den rapporterade farten som ANGIVEN; utan rapport visas en beräknad
  fart bara medan fordonet glider mellan två rapporter, annars "---".
- Efter förarvyn i 2D-läge bytte kartan till OSM för gott: på förarhöjd ber
  kartan Esri om så detaljerade rutor att Esri svarar 404 (ingen bild), och
  det räknades som fel. En 404 från nivå 10 och nedåt är nu en saknad ruta
  (den grövre visas); nyckelfel och serverfel byter till OSM som förut.
- Fordonsmodeller: Kollektivtrafik, Järnväg och Fartyg hämtade alla 122
  modellfiler (även flygplan) när lagret slogs på. Nu hämtas de först när
  3D-modeller är på och ett fordon kommer inom modellavståndet. Bussar och
  spårvagnar behåller sin ikon till 300 m (förut 3 km, där en buss blev
  8×2 pixlar och inte gick att klicka på); då är modellen ungefär lika stor
  som ikonen.
- Markhöjder: anropen till `/api/terrain/heights` kom i skurar (147 i
  minuten mot serverns gräns 90) och fick 429/502. Nu går högst ett anrop i
  sekunden med upp till 64 punkter, samma punkt frågas bara en gång, och
  klienten väntar enligt Retry-After vid 429 och backar vid serverfel. Det
  valda eller körda fordonets mark frågas först.
- Kartetiketter på svenska ("BUSS PÅ VÄG", "T-BANA STÅR STILL", "TÅG
  INAKTUELL") och aldrig ett långt id-nummer; en namnlös SL-buss heter "SL",
  inte "Stockholm, Sweden". Trafikverkets tåg visar ingen region.
- HUD:ens sammanfattning visar inte längre "ONA" (en satellitterm).
- Vindkraftverk: raden säger aldrig "uppförda 0 MW"; små verk visas med två
  värdesiffror, och verk utan angiven effekt räknas för sig.
- HUD-bannern gick in i LIVE-raden mellan 721 och 900 px (mest på tyska,
  ryska, franska, portugisiska och japanska). Den radbryts nu i tid.

### 2026-11-25 (originalet sammanslaget)
- Originalprojektet är sammanslaget fram till 2026-11-25 (18 pull
  requests sedan 2026-11-21). Alla svenska lager, källor och avgränsningar
  finns kvar, och inga nya externa källor eller adresser har tillkommit.
- Ny öppning från originalet: laddningsskärmens öga blir jordklotet, som
  växer, vrider sig och stannar över startvyn. I den svenska versionen
  stannar det över Västerås, inte över besökarens land enligt
  tidszonen, och sedan visas den svenska välkomstdialogen som förut.
  Öppningen spelas inte med `?intro=0`, med reducerad rörelse, i inbäddade
  vyer, på Stories-länkar eller på länkar som följer eller väljer något.
  Ett klick, en tangent eller hjulet hoppar till slutet.
- Prestanda (originalets): rörliga lager (flyg, fartyg, satelliter) ritas
  om bara så ofta som de rör sig på skärmen, 3–30 gånger i sekunden. Sidans
  läge ligger i klasser på `<html>` i stället för `body:has(...)`, som
  fick Chrome att räkna om hela sidans stil vid varje ändring. HUD:en gör
  inget arbete och kör inga timers medan den är helt borta från sidan
  (`display: none`, som i Cockpit); en avslagen HUD som bara är osynlig
  räknas fortfarande som visad.
- Satellitlagrets klassknappar visar färg och antal för varje påslagen
  klass, i stället för en separat lista. CelesTraks paus står kvar i
  raden. Skogsbränder (USA) färgas efter hur länge sedan omkretsen
  kartlades.
- Den svenska versionen behåller: en Cockpit-knapp (kartans, inte en till
  i HUD:en), inga bana-, GSD- eller sensorrader i HUD:en, och brandkort
  som tar emot klicket även utan InciWeb-länk, så att det aldrig går
  vidare till marken under kortet (bara ett kort med länk öppnar något).
- Växlar man mellan 3D och 2D med 3D-knappen laddas sidan om på samma vy
  utan att öppningen spelas igen (ett engångsmärke i `sessionStorage`).
- Anpassat till originalets nya regler: 3D-knappen sätter klassen
  `has-globe-saver` på `<html>` medan den visas, så att mobilens sökfält
  slutar före den utan `body:has(...)`. Trafikverkets vägkameror får sin
  rubrik (till exempel "E4 Kista") från originalets egen kameraläsning,
  som nu också gör en kameras siktlinjer och bildplan till kameran;
  den svenska versionens egen lösning för det är borttagen.
- Rättat i README: meningen om cykloner nämner åter JTWC, som föll bort
  vid förra sammanslagningen.

### 2026-11-25 (trafik- och tågflödena under granskning avgjorda)
- Flödena från de fyra operatörerna som var under granskning sedan
  2026-11-22 (fem i registret, eftersom SEPTA har två) är avgjorda.
  Operatörernas och katalogernas egna sidor lästes 2026-11-25.
- SEPTA:s tåg och spårvagnar i Philadelphia hämtas inte längre. SEPTA:s
  avtal gäller de statiska tidtabellerna (Trip Planning Data) och
  datamängderna i SEPTA:s öppna dataportal, men realtidsflödena står som
  "License Not Specified" hos OpenDataPhilly, och utvecklarsidan nämner
  dem inte längre. Posterna är märkta `licensed: false` och finns kvar i
  registret och i DATA_SOURCES.md; servern svarar 404 för dem och
  kontaktar dem aldrig.
- TTC i Toronto behålls. Stadens katalogpost för flödet anger nu licensen,
  Open Government Licence – Toronto, och TTC som ägare. Källan anges som
  "Toronto Transit Commission — Contains information licensed under the
  Open Government Licence – Toronto".
- PID i Prag behålls med ny etikett. Enligt Prags katalog över öppna data
  (Operátor ICT / Golemio) innehåller datan inga upphovsrättsligt skyddade
  verk eller personuppgifter och är ingen skyddad databas, så den får
  användas fritt; källan anges ändå, som "Pražská integrovaná doprava
  (PID) / Golemio (Operátor ICT)". CC BY på PID:s egen sida gäller bara
  data som laddas ner där.
- Edmonton Transit Service behålls med ny etikett. Stadens katalogpost
  hänvisar till stadens användarvillkor, Open Government Licence –
  Edmonton (version 1.0, juli 2022), och källan anges som "City of
  Edmonton — Contains information licensed under the Open Government
  Licence – City of Edmonton".
- Den svenska versionen hämtar nu 54 av 70 trafikflöden (de svenska när
  nycklarna är satta) och 24 av 31 tågflöden, varav 21 fungerar direkt.
  README och DATA_SOURCES.md säger samma sak.

### 2026-11-25 (källor med oklara eller särskilda villkor, genomgång)
- Avsnittet lästes igenom mot det som har hänt sedan 2026-11-10. Nytt:
  Trafiklab (kvoterna, linjernas sträckningar och att Trafiklabs
  tågsträckningar inte används), Lantmäteriets historiska flygfoton
  (Geotorget-konto, inloggning och den planerade avvecklingen), Esri
  (valfri nyckel och den fria nivån från 2027-02-25) och Photon (fair use
  och vad som skickas). Swedavia-punkten säger att köetiketterna följer
  lagret Köer och restider, och adsb.lol-punkten hur en egen nyckel används.

### 2026-11-25 (förarvyn i README)
- README:s svenska del visar förarvyn: en bred bild under flygtavlan och
  cockpit (`docs/media/sverige/forarvy-buss.webp`, SL:s linje 2 i
  Stockholm i 3D med HUD:en "längs linjens sträckning") och en punkt
  Förarvy i funktionslistan. Bilden finns i förteckningen i
  `docs/media/README.md`.

### 2026-11-25 (bussar och spårvagnar följer linjens sträckning)
- Mellan två positionsrapporter gled bussar och spårvagnar i rak linje och
  skar genom kvarter i varje sväng; i förarvyn syntes det tydligt. Nu följer
  fordonen i Trafiklabs 16 regionala flöden sin tur längs linjens
  sträckning mellan rapporterna, med kurvor och hörn, och vänder sig efter
  sträckningen. Det gäller allt i de flödena (buss, spårvagn, tunnelbana,
  pendeltåg, båt); Trafikverkets tåg väntar på Trafiklabs svar om `trv`, och
  tåglagret är orört.
- Sträckningen kommer från `shapes.txt` i operatörens statiska GTFS
  Regional (CC0 1.0), i samma nedladdning som linjenumren, så den kostar
  inga extra anrop. Varje tur får sitt `shape_id` ur `trips.txt`. Servern
  förenklar varje sträckning till 2 m (Douglas-Peucker, punkter på
  fem decimaler) och sparar den i `.gev-cache/trafiklab/shapes-<operatör>.json`.
  Gränser: högst 4 000 punkter per sträckning (annars grövre, upp till
  16 m), högst 200 000 råpunkter medan en sträckning läses och högst 24 MB
  sträckningar per operatör; filen läses i bitar och bara de sträckningar
  någon tur använder behålls. En sträckning som inte ryms visas som förut, i
  rak linje. Enligt granskningen finns `shapes.txt` hos 15 av de 16
  operatörerna; för Dalatrafik är det obekräftat, och utan sträckning blir
  det rak linje.
- `/api/transit/shapes?feed=…&ids=…` svarar bara ur cachen och startar
  aldrig en nedladdning: Bronze-nyckeln har 50 statiska anrop i månaden.
  Högst 32 id per fråga och 1 MB per svar, appens egen sida bara, och
  nyckeln syns aldrig i svar eller loggar.
- Ett fordon följer sträckningen bara när allt stämmer: båda rapporterna
  ligger högst 40 m från den, den senare längre fram längs den (aldrig
  bakåt), vägen längs den är högst tre gånger den raka och farten rimlig för
  fordonstypen, och turens id stämmer exakt. Annars, och vid en omledning,
  rak linje som förut. Fordonet ritas aldrig förbi den senaste rapporten.
  En sträcka som fordonet redan visas på byter aldrig form mitt i, så en
  sträckning som kommer sent flyttar inget fordon i sidled, och det valda
  fordonets spår ritas inte om där det redan gått i rak linje.
- Passerar sträckningen samma plats två gånger (en slinga, vägen ut och
  vägen hem) tas den kortaste vägen framåt som passar båda rapporterna, så
  ett fordon kör aldrig ett varv till; efter ett stopp fortsätter det där det
  stod. Där vägen ut och vägen hem ligger på samma linje och appen inte kan
  skilja dem åt blir det rak linje.
- Fordonet vänder sig efter sträckningens egen riktning. Vid ett stopp står
  det kvar vänt åt det håll det kom, och förarvyn säger fortfarande att det
  följer sträckningen tills det kör vidare i rak linje. En förflyttning
  kortare än 12 m vrider inte fordonet.
- Appen hämtar sträckningar bara när lagret är på, för fordon som syns och
  rör sig, med kameran under 15 km, samlade per flöde, och håller högst 384
  sträckningar och 300 000 punkter (12 MB) i minnet. Vid gränsen släpps
  den som använts längst sedan, aldrig en som använts de senaste 30
  sekunderna; ryms inget mer frågar appen inte efter fler. Allt släpps när
  lagret stängs av. Ritningen per bildruta skapar inga nya objekt och räknar
  ingen trigonometri. Uppmätt i Node på den här datorn tar 800 fordon längs
  sträckningen ungefär 0,30 ms per bildruta mot 0,25 ms i rak linje.
- Förarvyns HUD säger "VISAS 45 S EFTER REALTID · LÄNGS LINJENS
  STRÄCKNING, UPPSKATTAT MELLAN RAPPORTER" när fordonet följer
  sträckningen och som förut "RAK LINJE MELLAN POSITIONSRAPPORTER" annars.
  Den nya texten finns på alla 13 språken; zh-Hant är genererad ur zh-CN.
- En operatör vars cache är äldre än detta behåller den tills den går ut
  efter sina 14 dagar och får sträckningarna vid nästa nedladdning. Inget
  versionsnummer har höjts.

### 2026-11-24 (förarvyn utan aktuell position)
- Ett tåg som stod vid perrongen på Stockholm C utan aktuell position
  visade "VISAS 120 S EFTER REALTID · RAK LINJE MELLAN POSITIONSRAPPORTER"
  överst i förarvyn, fast fordonet stod still på sin senaste rapporterade
  plats. Nu säger raden "INGEN AKTUELL POSITION" i varningsfärg, med samma
  ord som rutan LÄGE och fordonskorten. Det gäller både tåg och
  kollektivtrafikfordon. Ett test i `cockpitRides.test.mjs` håller fast det.

### 2026-11-24 (förarvy från bussar, spårvagnar och tåg)
- Cockpit kan åka med en buss, spårvagn eller ett tåg, inte bara med plan,
  fartyg och satelliter. Välj fordonet på kartan i lagret Kollektivtrafik
  eller Järnväg och tryck C, knappen bredvid kartan eller ingången i
  Kontext-rälsen; knappen visar en buss, ett tåg eller en båt och FÖRARVY.
  Kameran sitter där lagret ritar fordonet, på en förares ögonhöjd, och
  följer det när lagret flyttar det. Piltangenterna tittar runt, Home eller
  0 tittar framåt igen. LÄMNA eller Esc går ur. Kameran lyfter då och visar
  fordonet ovanifrån: en buss eller spårvagn från ett par kilometers håll,
  snett ovanifrån som ett tåg, och ett tåg i rörelse följs som när man
  klickar på det. Ett tåg som står still, eller som inte har rapporterat på
  länge, flygs bara till med kamerans egen vinkel och avstånd, så kameran
  stannar då nära marken; det är tåglagrets eget beteende.
- Lagren visar fordonen 25–120 s efter realtid, och mellan två
  positionsrapporter glider de i rak linje (ett tåg som är knutet till sin
  linje i originalets tåglager glider längs den; svenska tåg har ingen
  linje). HUD:en säger det: "VISAS 45 S EFTER REALTID · RAK LINJE MELLAN
  POSITIONSRAPPORTER". Farten står i km/h som BERÄKNAD (räknad mellan två
  rapporter, alltså den rörelse som syns) eller ANGIVEN (fordonets egen
  rapport). Korten visar linje, hur gammal senaste rapporten är,
  hållplatsens id enligt senaste rapporten (flödet har inga
  hållplatsnamn, så inget namn hittas på), läge (i rörelse, står still,
  ingen aktuell position, väntar på uppdatering), källan och, när källan
  inte redan anger den, licensen på en egen rad. Linje står bara där
  flödet själv namnger linjen: Trafikverkets tåg i lagret Kollektivtrafik
  heter "Tåg 2861" efter sitt nummer, och ett fordon utan linje går under
  sin egen beteckning, aldrig under ett rått linje-id. Har flödet slutat
  uppdateras visas en varning under LIVESIGNALER, och en tunnelbana säger
  där att den visas på gatunivå. En fordonstyp som flödet bara antar sägs
  inte; då står FÖRARVY i stället.
- Ögonhöjderna är egna antaganden, utan publicerad källa: buss 2,4 m över
  vägen, spårvagn 2,5 m och tåg 3,0 m över rälsen, tunnelbana 2,4 m över
  gatan (lagren ritar tunnelbanan på gatunivå, eftersom flödena inte anger
  något djup), färja 6 m över vattenlinjen, övriga 2,5 m. Ögat flyttas inte
  fram mot vindrutan, eftersom det inte är känt var på fordonet GPS:en
  sitter.
- Förarvyn hämtar ingenting själv. Lagret håller fordonet och fortsätter
  hämta dess flöde var 15:e sekund även när fordonet är utanför bild, men
  inte när fliken är dold. En timme i en svensk buss kostar ungefär 240
  anrop mot Trafiklab, 0,8 % av Bronze-nyckelns 30 000 i månaden. En timme
  i ett svenskt tåg kostar ungefär 330 anrop mot Trafikverket.
- Cockpit har 22 nya texter (FÖRARVY, LÄMNA, Titta framåt, HUD:ens rader,
  taggar och varning, och titta åt höger, vänster och bakåt), översatta
  till alla 13 språken; zh-Hant är genererad ur zh-CN.
- Bussymbolen `directions_bus` är tillagd i appens delmängd av Material
  Symbols, hämtad från Google Fonts (Apache 2.0, redan angiven i
  `public/fonts/README.md`).
- Två nya testfiler, `src/standalone/cockpitRides.test.mjs` och
  `src/standalone/controls.test.mjs`, prövar förarvyn mot låtsaslager.

### 2026-11-24 (Esris satellitkarta utan upprepade provrutor)
- För att känna igen Esris bild för "ingen bild här" hämtar kartan ruta
  23/0/0. Esris nyckeltjänst svarar 404 på den rutan, varje gång.
- Kartans Esri-lager går genom globporten (`src/maps/globeEngine.js`),
  både i 3D-läget och i sparläget. Den tolkade 404 som "inte läst" och
  frågade igen med nästa omgång rutor. Det gav 47 provanrop i stället för
  ett under de första sekunderna, och fler vid varje panorering. Anropen
  kan dra från ArcGIS-kvoten, men om Esri räknar 404-svar har inte gått att
  kontrollera.
- Nu är ett svar slutgiltigt, även 404 och 401/403. Bara inget svar, 429
  och 5xx frågas igen. Tre tester i `globeEngine.test.mjs` håller fast det,
  och det första av dem misslyckas mot den gamla koden. I webbläsaren föll
  provanropen från 47 till 1, och kartrutorna laddades som förut.
- Förhandsbilden i cockpit på flygkorten skapar en egen Esri-karta i Cesium.
  Den hämtade samma provruta en gång per förhandsbild. Efter ett
  misslyckat prov kastar Cesium aldrig någon ruta, så provet ändrade inget
  på skärmen. Där används nu en policy som aldrig kastar rutor och därför
  inte hämtar provrutan (`mapSources.test.mjs`).

### 2026-11-24 (rubrikerna på kontextpanelens kort)
- Kontextpanelens kort för en klickad punkt i många svenska lager hade
  punktens pick-id som rubrik, till exempel "se-ferry:21",
  "se-police-station:1233", "se-roadwx:222", "se-flow:2358",
  "se-elpris:SE1" och "rail:trafikverket-trains:2861-20261121". Kortet tar
  rubriken från lagrets `findByQuery`, som bara lagren från 2026-11-18 och
  senare hade; för de andra blev pick-id:t rubrik, och kortet hittade inte
  heller punktens fakta.
- Alla svenska lager som tar emot klick har nu en `findByQuery` som
  namnger punkten på samma sätt som lagrets poster för analytikern, så
  kortet får rubrik, plats och fakta: vägfärjor ledens namn, polisstationer
  stationens, polishändelser händelsetypen och orten, fartkameror väg och
  plats ("E4 · Rotebro"), vägväder, vattenföring, gammastrålning,
  SMHI-väder och sjöväder stationens namn, elpris "Elområde SE1", butiker
  kedja och butik ("Willys · Sickla", bara namnet när det redan säger
  kedjan), och brandstationer, sjukhus, skyddsrum, blixtnedslag, SR:s
  trafikmeddelanden, kollektivtrafikstörningar och valdistrikt som sina
  kort. Ett svenskt tåg heter "Tåg 2861" och, när Trafikverkets senaste
  stationsanrop säger vart det går, "Tåg 2861 mot Stockholm C". Tåg i
  andra länder får sitt korts rubrik. Trafikverkets vägkameror i lagret
  CCTV hade sitt id som rubrik ("se-trafikverket-30000123") och heter nu
  som kameran, också när man klickar på en av kamerans synlinjer.
- Polisens händelser ritas nära ortens (eller länets) mitt, men kortet i
  kontextpanelen visar koordinater som ser exakta ut. Kortet har därför
  också "Plats: Polisen anger ingen exakt plats", samma förbehåll som
  händelsens eget kort på kartan.
- Nytt test (`src/layers/swedishCardHeadings.test.mjs`) klickar som
  kontextpanelen på allt som 26 svenska lager ritar, och på de svenska
  delarna av originalets lager som tar emot klick: tåg (Järnväg), bussar
  (Kollektivtrafik), SMHI:s mätstationer (Luftkvalitet) och Trafikverkets
  vägkameror (CCTV). Det fallerar om en rubrik är ett pick-id, med eller
  utan kolon. Det fallerar också om ett svenskt lager saknas i testet utan
  att säga varför det inte öppnar något kort i kontextpanelen: Väglag,
  Kraftsystemet, Vädervarningar och Kommuner och län äger inga klick och
  öppnar bara sina egna kort, Historiska flygfoton, Norrskensprognos och
  originalets radar- och blixtbilder har inget att klicka på, och
  Jordbävningar namnges genom kontextlagret.

### 2026-11-24 ("Realtid" i stället för "Live")
- Kortet för ISS, och för allt annat som rör sig (flygplan, fartyg, tåg),
  visade "Live" på svenska. Texten var markerad för översättning och fanns
  i alla 13 språkfiler, men den svenska översättningen var det engelska
  ordet, uttryckligen godkänt som "samma som engelska" när originalet
  översatte kontextpanelen 2026-11-14. De flesta andra språk översätter
  ordet; tyskan behåller "Live".
- Svenskan säger nu "Realtid" ("Realtid · 12 s" med senaste läsningens
  ålder). Samma ord används där originalet använder "Live" för lagrens
  status i kontextpanelen och för tidslinjens knapp tillbaka till nuet, och
  knappens och loggans verktygstips säger "Tillbaka till realtid" och
  "Tillbaka till realtid i startvyn". En sändning som spelas, i sektionen
  LIVE och på cockpitens LIVE-sida, har en egen text och säger "Direkt";
  den svenska versionen erbjuder i dag inga sändningar. "LIVE" i HUD:en och
  lagernamn som Liveflyg är oförändrade.

### 2026-11-24 (leder och friluftsanordningar i hela vyn)
- Lagret Leder och friluftsanordningar såg tomt ut på många ställen, till
  exempel vid Åre och Nacka. Ögonblicksbilden och servervägen fungerar:
  med filerna i repot svarar `/api/outdoor-trails` med lederna och
  anordningarna i till exempel Tyresta, Söderåsen och fjällen. Men lagret
  frågade bara efter en ruta på högst 0,4 grader runt vyns mitt, medan vyn
  under 30 km höjd är upp till 0,9 grader bred rakt uppifrån och bredare
  lutad, så det som låg i vyns ytterdelar frågades aldrig efter. Rakt
  uppifrån från 30 km gav rutan över Åre inget, fast Tännforsens och
  Hammarbergets 22 anordningar och leden vid forsen låg i bild 17 km väster
  om byn; över Stockholms centrum likaså inget, fast 7 anordningar och 2
  leder låg i bild.
- Lagret frågar nu efter hela vyn, upp till 1 grad åt varje håll; en
  lutande vy skärs till 1 grad runt mitten. Taken är desamma: de 1 500
  anordningar som ligger närmast mitten och högst 400 leder och 30 000
  punkter. Prövat mot filerna i repot på 3 245 rutor om en grad över hela
  landet: som mest 1 029 anordningar (i Skåne), 168 leder och omkring
  300 kB, inom taken, och servern svarade på högst omkring 70 ms.
- Täckningen är gles: bara skyddade områden vars förvaltare publicerar
  sina leder och anordningar, plus de statliga lederna i fjällen. Åre by
  har inget närmare än Tännforsen, och Nackas egna reservat (Nyckelviken,
  Velamsund, Erstavik) finns inte i Naturvårdsverkets data. En vy utan
  något säger nu det och vad som finns med, i stället för bara "I vyn: 0
  leder · 0 anordningar". Har läsningen misslyckats säger raden felet i
  stället.
- Nytt test med en verklig vy över Åre mot filerna i repot.

### 2026-11-24 (köerna i säkerhetskontrollen följer lagret Köer och restider)
- Etiketten "1 min" som stod kvar nära Stockholm när lagret Köer och
  restider stängdes av var Swedavias kö i säkerhetskontrollen på Bromma
  (Bromma har en enda kontroll, så inget terminalnamn står framför
  minuterna). Etiketterna hörde inte till något lager: de visades när vyn
  stannade med en flygplats terminaler i bild, vilka lager som än var på
  (se 2026-11-07 och 2026-11-11).
- Nu visas de bara när lagret Köer och restider är på. Stängs lagret av
  försvinner etiketterna och punkterna under dem direkt, och Swedavia
  frågas inte förrän lagret slås på igen; då läses vyn som den är. Det
  sparar också av Swedavias dygnskvot (högst 300 anrop per nyckel), som
  förut gick åt med ett anrop var tredje minut så länge en terminal låg i
  bild, till exempel Bromma i en vy över Stockholm. Lagrets rad säger att
  köerna följer med lagret.
- Flygtavlans "Visa på kartan" för en säkerhetskontroll slår på lagret, så
  att etiketten visas när kameran har kommit fram.
- Lagrets ⓘ i Datalager och dess rad i dataattributionen anger nu också
  Swedavia: källa "Trafikverket · Swedavia", köerna i omfattningen (läses var
  tredje minut) och Swedavias villkor bredvid Trafikverkets CC0, med länk
  till swedavia.se som villkoren ber om. Swedavias rad i DATA_SOURCES.md
  fick sin kolumn för källangivelse.
- Köer och restider skriver själv bara ett kort på kartan, för en klickad
  sträcka eller mätpunkt, och tar bort det, linjerna och prickarna när
  lagret stängs av, också när ett svar kommer in efteråt. Nya tester håller
  båda delarna så (`src/layers/roadQueues/index.test.mjs`,
  `src/ui/airportQueues.test.mjs`).

### 2026-11-24 (verktygstipsen över rälsen och ortskortet)
- Verktygstipsen vid den vänstra rälsens ikoner ritades under rälsens
  andra ikoner och under ortskortet. Det första kommer från originalet:
  tipset och, medan en panel är öppen, varje ikon i rälsen har samma lager
  (z-index 1), så ikonerna efter den som pekas på ritades ovanpå tipset där
  rälsen lägger ikonerna i rad eller skriver namnen bredvid dem. Tipset
  ligger nu ett lager högre, inom rälsen, i den svenska stilfilen
  (`sverige-legibility.css`); originalets filer är orörda. Tipset hamnar
  fortfarande under kort, paneler och dialoger som ligger över rälsen.
- Ortskortet vid första besöket låg på lager 105, över den vänstra
  kolumnen (lager 100) med rälsen, dess tips och dess paneler, fast kortet
  ska ligga under rälsarna och deras paneler. Det ligger nu på 99: under
  båda rälsarna och panelerna, över kartans etiketter som förut.

### 2026-11-24 (platsförslagen på svenska och nära vyn)
- Platsförslagen medan man skriver frågade Photon utan att säga vilket
  språk svaret skulle ha när gränssnittet var svenskt. Photon gick då efter
  webbläsarens språklista, så ett svenskt gränssnitt i en webbläsare som
  också listar engelska fick engelska undertexter ("GLADSAXE MUNICIPALITY").
- Ett svenskt gränssnitt ber nu om platsernas egna namn (`lang=default`)
  när vyns mitt ligger över Norden (ungefär 54–71,5° N, 4–32° Ö), och om
  engelska namn (`lang=en`) annars eller utan vy. Visar ett svar med egna
  namn ett ord i ett annat skriftsystem, till exempel kyrilliska längst i
  öster, frågas samma sak en gång till på engelska, och båda svaren sparas.
  Alla andra språk frågar som i originalet: engelska, tyska, franska och
  italienska med sitt eget språk (att Photons publika tjänst har
  italienska är inte prövat här), övriga utan `lang`.
- Förslagen lutar mot det vyn visar: `lat`/`lon` är punkten mitt i vyn,
  avrundad till en tiondels grad (ungefär 11 km), och `zoom` den
  webbkartzoom som visar ungefär lika mycket mark som vyn (4–10). Avsikten
  är att platser i och nära vyn ska komma först, till exempel Arlanda i
  Sigtuna när man tittar på Stockholm i stället för orter med samma namn
  på andra håll; hur Photon rangordnar har inte mätts. Från en kamera högre
  än 4 000 km, eller utan vy, skickas inget av dem. Bara vyn skickas, aldrig
  var användaren är, och `location_bias_scale` lämnas som Photons standard.
- Med förslagen går nu alltså också ungefär vilken del av kartan som visas
  till komoots Photon-tjänst i Tyskland. Den vanliga platssökningen skickade
  redan vyns mitt dit, utan avrundning.

### 2026-11-24 (känd risk för historiska flygfoton)
- Beskrivningen av Historiska flygfoton här och raden i DATA_SOURCES.md
  nämner nu en känd risk: enligt Lantmäteriet (2026-11-23) planeras
  Ortofoto historiska Visning, som lagret läser, att avvecklas under 2026;
  inget datum är bestämt och det kan dröja. De historiska fotona flyttas då
  till Ortofoto Visning, Årsvisa, som är avgiftsbelagd och kräver licens.
  Ortofoto Nedladdning är avgiftsfri efter en ändamålsprövning. Lagret är
  oförändrat.

### 2026-11-24 (Adelaide Metro i kollektivtrafiklagret)
- Adelaide Metros bussar, tåg, spårvagnar och SeaLink-färjan visas nu i
  kollektivtrafiklagret. Originalet anger ingen licens för realtidsflödet,
  eftersom delstatens katalogsida inte gick att läsa för ett skript, och
  därför hämtade den svenska versionen inte flödet. Sidan lästes 2026-11-23
  i en webbläsare: datasetet "Adelaide Metro Real-Time Passenger
  Information" från Department for Infrastructure and Transport på
  data.sa.gov.au har licensen Creative Commons Attribution, med länk till
  CC BY 4.0, och beskrivningen säger att Adelaide Metro ger sin
  realtidsinformation "in SIRI and GTFS-R format". Tåglagret hämtar redan
  samma flöde under CC BY 4.0.
- Flödet har nu licensen CC BY 4.0 med länk till datasetet, och källan
  anges som "Adelaide Metro (Department for Infrastructure and Transport)"
  med CC BY 4.0. Som alla trafikflöden hämtas det bara när lagret är på och
  kartan visar Adelaide.
- Den svenska versionen hämtar nu 54 av 70 trafikflöden (de svenska när
  nycklarna är satta); 16 hämtas inte, eftersom deras operatörer inte anger
  någon licens. README nämner Adelaide i raden för kollektivtrafik, och
  DATA_SOURCES.md har licensen och de nya siffrorna.

### 2026-11-23 (flyget i hela vyn)
- När vyn är större än skivan runt kartans mitt, som utzoomat över
  Sverige eller Norden, visas nu flygplanen i mer av vyn. adsb.lol frågas
  bara om skivor på 250 sjömil och har ingen ruta att fråga om, så resten
  av vyn täcks av yttre skivor på ett fast rutnät: rader var femte
  breddgrad mellan 85° S och 85° N, med mittpunkter ungefär fem
  breddgrader isär längs raden. Ingen punkt ligger längre än omkring 390
  km från en mittpunkt, väl inom skivans 463 km, och alla vyer och
  användare frågar om samma skivor.
- Lagret skickar med marken i vyn (`bbox`, från kamerans vyrektangel); en
  vy som rymmer alla longituder (hela jorden, en pol i bild) skickas inte,
  och cockpit skickar ingen. Servern läser vyn högst 1 500 km från
  kartans mitt och väljer de yttre skivor som täcker minst en tiondel av
  en skivas yta av det som mittskivan och närmare skivor lämnar, närmast
  kartans mitt först, högst fem (sex skivor med mittskivan). Ryms vyn i
  mittskivan frågas ingen yttre skiva, och svaret är som förut.
- Sex skivor räcker inte till en stor vy. Med alla lästa täcks hela
  Sverige (4–30° Ö, 54–70° N) till 82 % i stället för 27 %, Norden till
  omkring en tredjedel och Europa till en tiondel. Svaret säger därför hur
  stor del av vyns yta skivorna når (`X-Flight-View-Covered`, i procent)
  och om vyn skars av vid 1 500 km (`X-Flight-View-Clipped`). Hela vyn
  sägs bara när skivorna når varje punkt i den, med 10 km till godo, och
  ingenting skurits bort; annars en andel räknad på punkter med 100 km
  mellanrum, avrundad nedåt och högst 99 %. Provat på 3 000 slumpade vyer
  över Europa: hela vyn sades 33 gånger och aldrig där ett rutnät med 15
  km mellanrum hittade en lucka, och ingen andel låg mer än en
  procentenhet över den uppmätta (oftast två till fem under).
- Inzoomat, när vyn ryms i mittskivan, är allt som förut. Utzoomat delar
  mittskivan och de yttre skivorna på flygets paus: mittskivan väger som
  två yttre skivor, och tillsammans frågar de lika ofta som en enda plats
  skulle göra, så att flygets jämna del räcker hela dygnet och resten
  stannar hos nya platser. Vyn håller så många yttre skivor aktuella, de
  närmaste först, som hinner läsas om inom 20 minuter i den takten. Med
  nyckel och hela Sverige i bild (fem yttre skivor) läses mitten ungefär
  var 7:e minut och varje yttre skiva ungefär var 15:e; med två yttre
  skivor var 4:e och var 8:e minut. Utan nyckel hinner bara de två
  närmaste yttre skivorna med: mitten ungefär var 9:e minut och de yttre
  var 18:e. Mitten väger bara mot de yttre skivor som lästs i tid, så
  medan vyn fylls, eller när de yttre skivorna hålls tillbaka, läses
  mitten oftare, ner till flygets egen paus. Pauserna räknas ur budgeten,
  inte som fasta tal, och växer när nya platser drar ut flygets paus.
  Mitten väntar aldrig längre än flygets längsta paus, tio minuter.
- En yttre skiva frågas högst en per svar, den närmaste som inte är läst
  eller är äldre än sin paus; en som inte svarar väntar sin paus innan den
  frågas igen, och de längre bort frågas under tiden. Inga yttre skivor
  frågas medan flyget hålls tillbaka efter ett fel, när flygets jämna del
  är använd, eller medan nya platser drar ut flygets paus så att en ny
  plats inte kan frågas direkt: då går platserna runt kartans mitt först.
  En yttre skiva står aldrig i mittens ställe, och när platser långt isär
  delar flygets paus jämförs de med flygets egen paus, inte vyns längre.
  Med nyckel, Sverige utzoomat i en flik och Madrid inzoomat i en annan,
  var mitten i Sverige äldre än tio minuter i 43 svar av 2 880 i stället
  för 763; Madrid fick i gengäld 39 sådana svar i stället för inga, eftersom
  de yttre skivorna tar av samma paus. Två inzoomade platser frågas exakt
  som förut.
- De yttre skivorna visas från det som lästs, högst 30 minuter gamla och
  aldrig äldre, och deras flygplan tas bort från kartan när de blir äldre
  än 30 minuter, också när en hämtning misslyckas. Skivorna slås ihop till
  ett svar: varje flygplan en gång, från den skiva som har dess färskaste
  position, dolda flygplan räknade en gång per ICAO-adress, högst 2 000
  flygplan, de närmast kartans mitt. Ett flygplan från en äldre skiva tas
  bort när det ligger så djupt inne i en färskare skiva att det inte hunnit
  flyga ut därifrån sedan (högst 680 knop, med 10 km marginal) och den
  färskare skivan inte har det: det har landat eller hörs inte längre.
  Svaret säger hur många av vyns skivor det har (`X-Flight-Discs`), hur
  många takten håller aktuella när den inte räcker till alla
  (`X-Flight-Discs-Kept`), om de yttre skivorna hålls tillbaka just nu
  (`X-Flight-Outer-Held`), hur ofta mitten och de yttre skivorna läses
  (`X-Flight-Gap-Seconds`), hur gammal den äldsta skivan utom mittens är
  (`X-Flight-Outer-Age-Seconds`) och, när fler flygplan fanns, hur många
  av hur många som visas (`X-Flight-Capped`).
- Raden i Datalager säger "adsb.lol · hela vyn · 312 plan" bara när
  skivorna når hela vyn, annars hur stor del, som "adsb.lol · ca 82 % av
  vyn · 312 plan", med "· upp till 14 min gamla" när någon skiva är minst
  en minut gammal och "· 2 000 närmaste av 2 513 plan" när servern behöll
  de närmaste. Verktygstipset säger hur ofta mitten och de yttre områdena
  läses utzoomat ("Utzoomat läses mitten av vyn med ungefär 7 min
  mellanrum och de yttre områdena med ungefär 15 min, så att dagens kvot
  räcker hela dagen."), eller att de yttre områdena inte läses just nu och
  att det som lästs står kvar i upp till 30 minuter; hur många områden
  kvoten håller aktuella när den inte räcker till alla, att de andra läses
  ett i taget medan vyn fylls, att bara vyn inom 1 500 km från kartans
  mitt läses när den skurits av, hur många plan som lästs runt vyn när
  bara de närmaste visas, och hur gamla planen är när raden inte rymmer
  det. Högst 72 tecken på alla appens språk (som längst 70).
- Flygplan vars position är äldre än mittens paus och en minut ritas
  blekare, som plan som missat en uppdatering, vilken skiva de än kom från,
  och räknas inte in när lagret bestämmer hur långt efter verkligheten det
  ritar. Färska plan i mitten ritas fullt (förut bleknade ibland fyra av
  fem av dem och växlade fram och tillbaka). Mitten läses mer sällan
  utzoomat, så planen ritas där upp till fem minuter efter verkligheten,
  och planen i mitten kan ritas förbi sin senaste position, med nyckel i
  upp till omkring två och en halv minut och utan nyckel omkring fyra,
  tills nästa läsning rättar dem; de fryser inte. Den fördröjningen hålls
  för sig och släpps när ett svar inte längre har några yttre skivor.
  Inzoomad igen faller den till inzoomad nivå inom en uppdatering när
  lagret mätt den nivån förut, annars när mitten lästs två gånger inzoomad
  (med nyckel omkring tre minuter, förut omkring en timme), och planen
  glider då ikapp under en halv minut i stället för att hoppa.
- Budgetfilen skriver de yttre skivornas anrop både i flygets kolumn och i
  en egen, så att en äldre version av appen som startas på samma fil
  räknar dem som flygets.
- Provkört mot simulerade svar i 24 och 48 timmar, med och utan nyckel
  (stillastående utzoomad vy över hela Sverige och över mellersta Sverige,
  oavbruten panorering, panorering tio minuter i timmen, hopp mellan städer
  och cockpit), och jämfört med samma körning utan hela vyn: mittskivan
  mörknade aldrig, flygets del nekades aldrig, dygnets anrop stannade vid
  flygets jämna del (med nyckel 672 av 684 i stillastående vy, utan nyckel
  320 av 324, lika många som med bara mittskivan), och ingen yttre skiva
  eller yttre flygplansposition var äldre än 30 minuter. Stillastående
  över hela Sverige fanns alla sex områden med nyckel hela dygnet och
  raden sa ca 77 % av vyn, utan nyckel tre av sex områden och ca 45 %;
  över mellersta Sverige, med två yttre skivor, sa raden hela vyn i 2 879
  av 2 880 svar. Vid oavbruten panorering går mitten först och de yttre
  områdena glesnar. I cockpit frågades exakt som förut, och inzoomat gav
  varje svar samma status, huvuden och innehåll som förut, också efter
  ett dygn utzoomat.
- Med en nyckel kan adsb.lol knyta också de yttre skivorna till nyckelns
  innehavare. De ligger på det fasta rutnätet, med omkring 550 km mellan
  mittpunkterna, och säger bara ungefär vilken del av kartan som visas.

### 2026-11-23 (en ingång till Cockpit bredvid kartan)
- Två knappar till Cockpit syntes samtidigt: originalets under HUD:ens
  avläsning nere till höger och den svenska versionens bredvid kartan.
  Originalets är borttagen. Den syntes bara när HUD:en var på och i
  layouten Taktisk (Minimal döljer det hörnet, och HUD:en slår på sig själv
  bara i några av kartstilarna), och aldrig på mobilen, där HUD:ens hörn är
  dolda. Knappen bredvid kartan syns för flygplan, fartyg och satelliter med
  HUD:en på eller av, i alla HUD-layouter och på mobilen, och anger
  tangenten C för skärmläsare. Ingången i Kontakter och tangenten C finns
  kvar.
- Mellan 721 och 767 pixlars bredd står hörnknapparna (Power Up, 3D,
  språket och textstorleken) i en kolumn nere till höger, och knappen
  hamnade på den. Nu står den bredvid kolumnen, i jämnhöjd med dess
  nederkant, och spegelvänt med kolumnen vid text från höger till vänster.
  Den stiger med tidslinjen när den visas, och panelerna till höger slutar
  ovanför knappen.
- Knappen bredvid kartan visar nu också symbol och namn för något som ett
  annat program låter Cockpit åka med, som originalets knapp gjorde.

### 2026-11-23 (CelesTrak i CSV: objekt med nummer från 100000 kommer med)
- CelesTraks användarregler (lästa 2026-11-22) säger att alla nya objekt
  får sexsiffriga katalognummer från 100000 och uppåt och att deras
  GP-data inte finns i TLE-format, och att 404-svar kan komma av att man
  fortsätter fråga efter GP-data med `FORMAT=tle`. Appen frågade efter
  TLE, så alla objekt från 100000 och uppåt saknades.
- Servern frågar nu CelesTrak efter GP-data som CSV
  (`gp.php?GROUP=<grupp>&FORMAT=CSV`, skrivet som i CelesTraks
  dokumentation av GP-formaten): en rubrikrad med OMM-fälten och en rad per
  objekt. `src/sources/gp.js` läser raderna efter fältnamnen, och
  satellite.js bygger banan direkt ur fälten (`json2satrec`).
  Satellitlagret, Starlink-läget, Rymduppdrag och röststyrningens
  passageverktyg läser samma rader, så ett objekt med nummer 100000 eller
  högre beräknas och ritas som alla andra, och Rymduppdrag hittar nya
  uppskjutningars nyttolaster under deras nya nummer.
- TLE-formatet frågas aldrig efter, inte heller som reserv, och ett test
  letar igenom koden efter `FORMAT=tle` (och 2LE och 3LE). Ett svar utan
  GP-rubrik och minst en rad räknas som oanvändbart, som svar utan
  TLE-rader förut: pausen gäller och den senaste kopian visas. En rad med
  fel antal fält, ett katalognummer som inte bara är siffror eller en epok
  som inte är en tid hoppas över, och nästa rad läses; en rad vars element
  inte är en bana får ingen bana och ritas inte, som en trasig TLE förut.
- Cachen har nya filer, `.gev-cache/celestrak-gp-csv-<grupp>.json`. De
  gamla TLE-filerna (`celestrak-<grupp>.json`) läses inte längre och kan
  tas bort. Första gången hämtas därför alla grupper på nytt, med samma
  regler som förut. En CSV-rad är något kortare än ett objekts tre
  TLE-rader.
- Banorna (satellite.js satrec) byggs bara för rader som är nya. Servern
  ger samma rader i 6 timmar medan satellitlagret byggs om var femte
  minut, så en rad med samma katalognummer, epok och innehåll som förut
  får tillbaka sin bana från förra ombyggnaden, i katalogen och i
  Starlink-läget, som läses om vid varje ombyggnad. En rad som rättats
  eller blivit ogiltig vid samma epok byggs om. Bara banorna i den katalog
  som visas sparas, och de släpps när Starlink stängs av eller lagret tas
  bort. Röststyrningen sparar banorna per grupp mellan frågorna och släpper
  dem när ingen fråga kommit på fem minuter; passageverktyget bygger bara
  banan för den satellit som efterfrågas.
- Katalognummer, epok och element läses där de står i raden, tecken för
  tecken, så att varken delsträngar eller reguljära uttryck behövs för
  varje objekt.
  Mätt på 16 000 objekt, med banorna kvar i katalogen som i appen, tar en
  ombyggnad med oförändrade rader ungefär en sjundedel av tiden den tog
  med TLE, och den första, när inget är sparat, ungefär lika lång tid.
  Röststyrningens lista över satelliter ovanför tar för 10 000 Starlink
  ungefär en tredjedel av tiden vid följande frågor och ungefär en tiondel
  mer vid den första.
- Uppskjutningsåret som Rymduppdrag matchar på kommer nu ur OBJECT_ID
  (till exempel `2026-148A`) i stället för TLE:ns tvåsiffriga år.
- Cockpit-vyn visar fortfarande de två TLE-raderna under knappen TLE,
  skrivna ur samma element med kontrollsiffror. Ett objekt med nummer från
  100000 har ingen TLE-form, så där visas epok och ålder men ingen
  TLE-knapp.
- Källförteckningen (Data attribution) säger "Satellites (GP orbital
  elements and SATCAT)" i stället för TLEs.

### 2026-11-22 (Launch Library: bara det appen läser)
- Rymduppdragens proxy (`/api/launches`) sparade och skickade vidare hela
  Launch Librarys detaljerade svar: uppdateringarna med bidragsgivarnas
  namn och profilbilder, byråernas chefer, bildernas fotografer, videornas
  utgivare och, vid en bemannad uppskjutning, besättningens
  astronautuppgifter (namn, födelsedag, biografi, porträtt och sociala
  medier). Nu behåller servern, efter en lista över tillåtna fält, bara det
  appen läser innan något sparas eller skickas: uppskjutningens id,
  kortnamn, namn, tid och status, rampen och dess läge, leverantörens och
  raketens namn, uppdragets namn, beskrivning och bana, nyttolaster, steg
  och landningar, tidslinjen och banpunkterna. Inget av det är uppgifter
  om en person, så inga astronautuppgifter skickas vidare; uppdragets
  beskrivning är Launch Librarys egen text och kan nämna besättningen vid
  namn.
- En cache som en tidigare version sparat
  (`.gev-cache/launch-library-2-v2.3.json`) skärs till samma fält när den
  läses, och filen skrivs om.
- Efter ett misslyckat anrop väntar servern minst fyra minuter (utan nyckel
  tillåter Launch Library 15 anrop i timmen), och en `Retry-After` följs i
  upp till en timme i stället för en halvtimme.

### 2026-11-22 (nyckelflöden nekar andra webbplatser, hur adressen än skrivs)
- Flöden som kostar en nyckel, Trafikverkets tåg och Trafiklabs 16
  trafikbolag, svarar bara appens egen sida, både i tåglagret
  (`/api/rail`) och i kollektivtrafiklagret (`/api/transit`). Servern läser
  flödets namn på samma sätt som när den hämtar flödet, också när adressen
  har kodade tecken, punktdelar eller omvända snedstreck, och en fråga från
  en annan webbplats nekas (403) innan något hämtas. Appens egen sida
  svarar som förut, utom bakom en omvänd proxy, som för de andra
  nyckelflödena. Flöden utan nyckel påverkas inte.

### 2026-11-22 (trafik- och tågflöden utan angiven licens)
- Fyra trafikflöden och ett tågflöde hämtas inte längre, eftersom deras
  operatörer inte anger någon licens för dem. En granskning 2026-11-21
  läste varje operatörs egen sida: Metro Transit i Minneapolis–Saint Paul
  (sidan som publicerar realtidsflödet anger ingen licens), ACTV:s bussar
  och vattenbussar i Venedig (katalogen listar GTFS-RT-flödet utan
  licens), MPK Rzeszów (sidan anger ingen licens och leder nu vidare till
  kmrzeszow.live) och tåget MARC mellan Baltimore och Washington
  (publicerat med en ansvarsfriskrivning men utan licens).
- Regeln fanns redan, men filtret läste bara etiketter som börjar med "No
  licence", och de här fem har etiketter som namnger en sida, en katalog
  eller en publikation. Nu är posterna märkta `licensed: false`, som samma
  filter läser. Originalets etiketter och uppgifter står kvar, och
  flödena finns kvar i registret och i DATA_SOURCES.md.
- MARC hämtades av appen fram till nu. De fyra tågflöden som redan var
  avstängda (Tri-Rail, METRO light rail, Charlotte LYNX och Irish Rail)
  låg utanför appens lista, men frågade någon servern direkt (till exempel
  `/api/rail/trains/tri-rail`) hämtade den ändå flödet; appen själv frågade
  aldrig efter dem. Nu svarar servern 404 för alla fem på alla vägar (tåg,
  förseningar, linjer och tidtabell) och kontaktar dem aldrig.
  Kollektivtrafikens flöden var redan stängda på samma sätt.
- Den svenska versionen hämtar nu 53 av 70 trafikflöden (de svenska när
  nycklarna är satta) och 26 av 31 tågflöden, varav 23 fungerar direkt.
  README och DATA_SOURCES.md säger samma sak.
- Under granskning, och påslagna tills vidare: SEPTA:s tåg och
  spårvagnar, TTC i Toronto, PID i Prag och Edmonton Transit Service
  (avgjort 2026-11-25: SEPTA:s två hämtas inte, de andra tre behålls; se
  loggen den dagen).
### 2026-11-22 (CelesTrak enligt deras användarregler)
- CelesTraks användarregler (celestrak.org/usage-policy.php, senast
  ändrade 2026-11-16, lästa 2026-11-22) säger att program som hämtar på
  egen hand ska sluta fråga direkt vid alla andra svar än HTTP 200 och låta
  en människa se efter, att alla anrop ska vänta minst 15 minuter efter ett
  500 eller 503, och att den som fortsätter efter 403 till slut hamnar i
  deras brandvägg. Förut väntade appen 60 sekunder efter de flesta fel
  (`Retry-After` gällde, från 5 sekunder till 30 minuter), och utom vid 403
  och 429 bara på det flöde som felade; satellitlagret kunde skicka elva
  TLE- och elva SATCAT-anrop samtidigt.
- Alla anrop till CelesTrak (TLE och SATCAT, som satellitlagret,
  Rymduppdrag och röststyrningen läser) går nu genom en gemensam transport,
  `server/providers/space/celestrakUpstream.js`:
  - Varje fel pausar alla anrop: ett 5xx, en tidsgräns, ett nätverksfel, ett
    svar utan TLE-rader eller SATCAT-rubrik och varje annat svar än 200 i
    minst 15 minuter (ett längre `Retry-After` gäller, upp till 6 timmar);
    ett 403, ett 429, en omdirigering (som aldrig följs) och andra 4xx i
    minst 2 timmar (ett längre `Retry-After` upp till ett dygn). Pausen står
    en gång i loggen, utan adress, till exempel "CelesTrak refused (403):
    requests paused until …; check the usage policy"; är ett 403 också det
    20:e felet står båda raderna.
  - Ett 404 gäller bara sin adress: den frågas inte igen så länge processen
    lever, och inte heller under ett dygn efter en omstart. Andra adresser
    fortsätter. Servern märker svaren för en sådan adress med
    `X-CelesTrak-Gone: 404`.
  - HTTP-fel (3xx och 4xx) räknas under de senaste två timmarna, och det
    20:e pausar alla anrop i 2 timmar. CelesTraks GP-sidor sägs tillåta 50
    innan brandväggen (inte kontrollerat här).
  - Samma adress frågas högst en gång på två timmar, vad den än svarade,
    också efter en omstart: Active och Starlink sägs ge en hämtning per
    uppdatering, som kommer varannan timme. Ett anrop som aldrig nådde fram
    (inget namnsvar, ingen förbindelse) räknas inte.
  - Anropen går ett i taget, TLE före SATCAT, och pausen prövas igen precis
    innan varje anrop går iväg, så det första felet stoppar resten. Måste
    ett anrop vänta på sin tur bakom andra och det finns en kopia, svarar
    servern direkt med kopian (`STALE`, med `X-TLE-Cached-At`), och den nya
    hämtningen hamnar i cachen till nästa uppdatering.
  - Pausen, felräkningen, 404-adresserna och när varje adress senast
    frågades sparas när de ändras och finns kvar efter en omstart från
    KOPPLA PÅ (först i `.gev-cache/celestrak-policy.json`, sedan
    2026-12-02 i datorns gemensamma mapp för källornas budgetar, se den
    dagen). Filen kan anges (`celestrakPolicyFile`, som
    `adsbLolBudgetFile`), så att inget test skriver en paus i den mappen.
- Under en paus visar servern den senaste kopian, hur gammal den än är
  (`X-TLE-Cached-At` säger när den hämtades), annars 502, och svarar med
  `Retry-After` och `X-CelesTrak-Held-Until`. Raden för Satelliter i
  Datalager säger "CelesTrak pausad till 14:05 (deras användarregler)", i
  lokal tid och med veckodag när det inte är i dag, på högst 72 tecken på
  alla appens språk, i stället för "CelesTrak går inte att nå". Den säger
  det bara medan pausen håller alla grupper som fortfarande frågas efter,
  med slutet för den paus som släpper först (inte en enskild grupps två
  timmar), och slutar säga det när den tiden har passerat, också mellan
  två uppdateringar. Saknas grupper under pausen står det på radens
  infolinje, till exempel "1 CelesTrak-grupp otillgänglig".
- Grupper som CelesTrak svarat 404 för räknas som saknade, också när
  kopian visas: "2 CelesTrak-grupper saknas (CelesTrak svarade 404)", på
  högst 72 tecken på alla appens språk. Med tom cache och 404 för alla
  grupper står det, aldrig "går inte att nå".
- Rymduppdrag har ingen statusrad för CelesTrak: banorna matchas mot den
  senaste kopian när det finns en, och svarshuvudena och loggen säger
  resten.
- Satellitlagret läser TLE-grupperna två i taget, så att webbläsarens
  övriga anslutningar (sex per adress) står fria för de andra lagren, och
  SATCAT, också två i taget, först när TLE-grupperna är inne. En grupp som
  inte kommit inom 20 sekunder räknas som otillgänglig, så att lagret blir
  klart i tid för Rymduppdrag, som väntar högst 30 sekunder på det; det som
  redan begärts hamnar i serverns cache till nästa uppdatering.
- Node:s fetch ber redan om komprimerade svar (`br, gzip, deflate`); nu
  säger appen det uttryckligen.

### 2026-11-22 (välkomstrutan på svenska)
- Originalets välkomstruta, som kom med sammanslagningen 2026-11-21, var
  skriven i spion- och militärstil ("förbjuden cockpit", "taktisk HUD",
  "UPPDRAGSLEDNING", "STARTA GUDLÄGE") och länkade till Halfpixels sociala
  medier. Den svenska versionen har nu en egen välkomst, på appens alla
  13 språk.
- Rubriken är raden från filmerna, "God's Eye View Sverige – en
  vidareutvecklad svensk version av Kaj Obst", där produktnamnet aldrig
  översätts. Under den står "Öppna data om Sverige, mycket av det i
  realtid: trafik, väder, natur, samhälle och infrastruktur från
  myndigheter och öppna källor. Allt här är offentligt, och varje lager
  visar sin källa." (inte allt är i realtid: skyddad natur, befolkning och
  liknande är ögonblicksbilder).
  Etiketten överst är "VÄLKOMMEN · SNABBSTART": rutan kommer tillbaka
  varje session tills man kryssar i "Visa inte igen", så den säger inte
  "första starten".
- Två steg i stället för tre; valet mellan lägena Gud och Analytiker är
  borta. Första steget har tre startval: **Sverige just nu**
  (Vädervarningar, Väder nu och Väglag), **Natur och väder** (Skyddad
  natur, Vattenföring och Norrskensprognos) och **Utforska själv** (en ren
  karta, förvalt). Väglaget kräver Trafikverkets nyckel och rutan säger
  det; utan nyckel slås lagret ändå på och raden i Datalager förklarar.
  De andra fem lagren behöver ingen nyckel. Ett val slår på lagren som ett
  klick på deras rader och låter kameran stå kvar över Sverige; rutan gör
  inga egna anrop. Går ett lager inte att slå på står det "Det gick inte
  att slå på alla lager (…). Försök igen eller välj UTFORSKA SJÄLV." Andra
  steget har de tre tipsen, GEV Stories och knappen KOM IGÅNG.
- I stället för "Mer från Halfpixel" och de sociala länkarna står
  "Bygger på God's Eye View av Bilawal Sidhu och Sameh Khamis
  (MIT-licens)", originalets två ansvariga som i dess README, med en länk
  till originalets repo, och "Den svenska versionen på GitHub"
  (github.com/Kajjan7610/Gods-view-sweden). Originalets namn översätts
  aldrig, och länkens namn för skärmläsare säger att den leder till
  originalets källkod på GitHub.
- Ett test går rött om spion, spy, gudläge, god mode, taktisk, tactical,
  förbjuden, forbidden, uppdragsledning, mission control, nyckelhål,
  keyhole, militär eller military kommer tillbaka i rutan, också böjt
  eller ihopskrivet ("förbjudna", "god-mode"), på svenska eller engelska,
  i text, verktygstips, statusrader eller texter för skärmläsare.
- Originalets startval finns kvar i koden, så att uppdateringar från
  originalet går att slå ihop, men visas inte. De 24 texter som ingen kod
  längre använder är borttagna ur språkfilerna.

### 2026-11-22 (flyget på adsb.lol:s dygnskvot)
- adsb.lol mäter nu anropen till de ändpunkter appen använder (flygplanen
  runt en punkt, `/v2/lat/…/lon/…/dist/…`, och `/v2/mil`): utan nyckel 500
  anrop per dygn och IP-adress, med en gratis nyckel 1 000 och med en
  mottagarnyckel 7 200 (läst 2026-11-21). Över kvoten svarar adsb.lol 429
  med `Retry-After`. Flyglagret frågade förut var 30:e sekund och
  GNSS-lagret en gång i minuten på samma kvot, som då tog slut på några
  timmar; sedan stod flyglagret tomt till nästa dygn.
- Alla anrop till adsb.lol (flyget, GNSS-integriteten och militärflyget)
  går nu genom en gemensam transport,
  `server/providers/aircraft/adsbLolUpstream.js`, med en dygnsbudget: högst
  450 anrop under det senaste dygnet utan nyckel och 950 med
  (`ADSBLOL_DAILY_BUDGET` ändrar det). GNSS-integriteten har 20 % för sig
  själv och flyget resten; militärflyget, som appen inte använder, tar av
  flygets del och slutar när halva dygnets budget är använd. Anrop utan och
  med nyckel räknas var för sig, som adsb.lol räknar dem (per IP-adress och
  per nyckel): tas nyckeln bort gäller adressens anrop från dygnet igen.
- Ett 429, eller ett 403 som talar om kvot (de första 2 kB av svaret
  läses), stoppar alla anrop till adsb.lol så länge `Retry-After` säger
  (upp till 25 timmar), annars i 15 minuter, för det läge anropet skickades
  i (utan eller med nyckel). Varje annat misslyckat anrop håller bara den
  anroparen borta: 60 sekunder, dubbelt så länge för varje misslyckande i
  rad upp till 15 minuter (ett serverfels längre `Retry-After` gäller,
  högst en timme), och 15 minuter när ett anrop utan nyckel nekas. Nekar
  adsb.lol nyckeln (401 eller 403) lämnas den utanför i 15 minuter: under
  tiden frågar alla anropare utan nyckel, och räknas så, sedan prövas
  nyckeln igen. En ny nyckel prövas direkt. Ett anrop som aldrig nådde
  adsb.lol (inget namnsvar, ingen förbindelse upprättad) räknas inte; ett
  avbrott efter att anropet gått iväg räknas. Räkningen och spärren, aldrig
  nyckeln, sparas när de ändras och finns kvar efter en omstart från
  KOPPLA PÅ (först i `.gev-cache/adsblol-budget.json`, sedan 2026-12-02 i
  datorns gemensamma mapp för källornas budgetar, se den dagen).
- Samma plats frågas igen först efter en paus som sprider 90 % av
  anroparens del jämnt över dygnet (resten är till för nya platser), och
  längre när redan räknade anrop annars skulle lämna för lite kvar innan de
  räknas bort: flyget utan nyckel drygt var fjärde minut (med nyckel ungefär
  varannan), aldrig mer sällan än var tionde minut så länge budgeten
  räcker; GNSS en gång per hel grad ungefär var artonde minut. Under tiden
  visas den senaste skivan med sin ålder. Inom 50 km från en skiva som
  lästs under pausen räknas som samma plats: den skivan visas, med var den
  lästes. En ny plats frågas direkt så länge dygnets anrop håller pausen
  inom dubbla den jämna (från ett tomt dygn ungefär 160 nya platser i
  följd utan nyckel), och ett anrop som redan är på väg för platsen delas.
  Därefter visas den närmaste skivan inom 250 sjömil som lästs under
  pausen, och så länge något anrop gått iväg under pausen den närmaste
  inom 250 sjömil över huvud taget, högst 30 minuter gammal; bara utan en
  sådan frågas platsen. Då räcker flygets del ett helt dygn i cockpit och
  vid ständig panorering (provkört mot simulerade svar i 36 timmar). Har adsb.lol spärrat,
  eller är flygets del slut, visas den nyaste skivan inom 250 sjömil,
  högst 30 minuter gammal; annars svarar servern 503 med när flyget är
  tillbaka, och lagret frågar inte igen förrän då. Ett 502 efter ett fel
  säger också när nästa försök görs.
- Flyglagret frågar nu runt kartans mitt, där blicken träffar marken, som
  GNSS-lagret, och i cockpit runt planet man sitter i. Går blicken förbi
  jorden (från rymden, mot horisonten) gäller marken under den punkt där
  siktlinjen kommer närmast jordens mitt, aldrig mitten av en vy som rymmer
  hela jorden; är ögat under ellipsoiden, som på gatunivå där geoiden
  ligger lägre, gäller punkten under ögat.
- Raden i Datalager är en rad på högst 72 tecken på alla appens språk: vad
  som visas ("adsb.lol · 250 NM runt kartans mitt · 137 plan"), åldern
  avrundad till närmaste minut när den är minst en minut ("· för 14 min
  sedan", i timmar efter den första timmen), "äldre data från närheten"
  när skivan sparades medan adsb.lol inte frågas eller lästes mer än 50 km
  bort (servern anger skivans mitt i `X-Flight-Anchor`), "adsb.lol svarar
  inte · äldre data · 137 plan · för 6 min sedan" när den senaste
  hämtningen misslyckades och den gamla skivan står kvar (avståndet räknas
  då mot platsen hämtningen gällde, också i cockpit; efter 30 minuter
  "adsb.lol svarar inte · inga plan visas"), "adsb.lol nekade
  nyckeln – kontrollera den under KOPPLA PÅ" så länge nyckeln är nekad
  (servern säger det i `X-ADSBLOL-Key-Refused`), och när kvoten är slut
  ("adsb.lol: dagens kvot är slut, åter 14:05", i lokal tid). Att kvoten
  är slut sägs när adsb.lol har spärrat, när budgeten räcker först om mer
  än tio minuter och när servern svarar 503 för att budgeten är slut och
  ingen skiva finns att visa. Varför står i verktygstipset ("Sparar dagens
  kvot", bara när den senaste hämtningen lyckades; "Inget nytt från
  adsb.lol just nu"; hur långt bort skivan lästes när det är mer än 20
  km), liksom vad en gratis nyckel ger, att appen frågar utan nyckel medan
  den är nekad, och hur mycket av budgeten som är använd.
- En skiva som visas medan pausen pågår märks inte längre som inaktuell i
  Datalager förrän den är äldre än pausen och en minut (servern anger
  pausen i `X-ADSBLOL-Gap-Seconds`); andra svar som förut efter två
  minuter.
- Flygplan från adsb.lol som är äldre än 30 minuter tas bort från kartan:
  när en hämtning misslyckas, när lagret väntar ut en spärr och när ett
  svar är så gammalt. Servern visar aldrig en äldre skiva.
- I originalets OpenSky-läge (`FLIGHTS_SOURCE=opensky`) ersätts en
  inaktuell OpenSky-bild av adsb.lol bara när adsb.lol:s skiva är nyare än
  bilden; annars visas OpenSkys bild som förut.
- KOPPLA PÅ har en rad för adsb.lol (`ADSBLOL_API_KEY`, valfri, fås på
  www.adsb.lol/request). Nyckeln stannar på servern och skickas bara till
  adsb.lol, som `x-api-key`; med den kan adsb.lol knyta de rutor appen
  frågar om till nyckelns innehavare (se villkoren ovan). En spärr gäller
  bara det läge den kom i: att lägga till nyckeln häver en spärr från
  tiden utan nyckel, och tvärtom.
- Rättat: här stod tidigare (2026-11-11) att flyget lästes runt kartans
  mitt, men det var punkten under kameran. Nu stämmer det.
- Risk: adsb.lol:s GitHub-repo för API:et arkiverades 2026-11-19, och
  tjänsten hade avbrott i november. När adsb.lol inte svarar står den
  senaste skivan kvar i upp till 30 minuter, med raden "adsb.lol svarar
  inte" och skivans ålder, och tas sedan bort från kartan.

### 2026-11-21 (originalet sammanslaget)
- Originalprojektet är sammanslaget fram till 2026-11-21 (114 pull
  requests sedan förra gången): originalets knapp- och ikonkomponenter i
  alla vyer, 122 fordonsmodeller i verklig storlek inom 3 km, rymduppdrag i
  en egen panel, JTWC:s cykloner i västra Stilla havet, Indiska oceanen och
  på södra halvklotet, platsförslag medan man skriver, ortnamn från
  Wikidata, trafik i Cairns, och originalets rättelser. Alla svenska lager,
  källor och avgränsningar finns kvar.
- De svenska panelerna (flygplatstavlan, stadsdossiern, VMA-bannern,
  kraftpanelen, 3D- och textstorleksknapparna och lagerradernas
  källknapp) använder nu originalets knappar och ikoner. De ser ut och
  fungerar som förut.
- Kameralagret öppnar på kameran närmast vyn, och ett klick på ett annat
  lagers kort räknas aldrig som ett klick på marken. Originalet har nu
  byggt båda, så den svenska versionens egna lösningar är ersatta av
  originalets.
- Rättat: Cockpitens svenska lägesbild kraschade när den uppdaterades
  efter sammanslagningen. Den visar nu sidan som förut.
- Sidhuvudet: under 1180 px flyttar originalet globknapparna ner till
  HUD-raderna, där de täckte den svenska HUD-texten. De står kvar på
  titelraden som förut (kontrollerat i bredderna 721–1280 px). På mobilen
  slutar originalets sökfält före 3D-knappen i högerkanten.
- ISS livevideo visas inte. Den spelas i YouTubes spelare, som sidans
  säkerhetsregler (CSP) inte släpper in, och YouTubes villkor kräver en
  integritetspolicy som appen inte har. ISS-telemetrin är avstängd som
  förut, eftersom inga villkor är publicerade.
- JTWC: villkoren lästa 2026-11-21 ("Products and Services Notice"):
  informationen är offentlig och får spridas och kopieras fritt.
- Platsförslag medan man skriver: platsdelen av det man skriver skickas
  från webbläsaren till komoots publika Photon-tjänst i Tyskland,
  tillsammans med IP-adressen. Originalet tog bort kontrollen som höll inne
  privat text; forkens smalare kontroll (`src/search/privateLine.js`) ger
  inga förslag för e-postadresser, personnummer, långa nummer (nio siffror
  eller fler som bara skiljs av mellanslag, streck, punkt, snedstreck,
  parentes eller plus, utom husnummer och postnummer mellan gata och ort),
  "+46"-prefix och nyckelliknande strängar. Det som skrevs innan en regel
  slog till kan redan ha frågats, lösenord känns inte igen, och en sökning
  med Enter skickar raden som den är. En tom `PHOTON_URL` stänger av både
  sökning och förslag.
- Ortnamn från Wikidata (CC0): orter med 1 000–14 999 invånare, cirka
  7 MB i 732 rutor som bara läses när de behövs.
- Trafik i Cairns (TransLink, CC BY 4.0) är med. Adelaide Metro anger
  ingen licens och hämtas fortfarande inte.
- Traditionell kinesiska genereras nu från förenklad kinesiska, som i
  originalet, även för de svenska tilläggen.

### 2026-11-21 (Då och nu: historiska flygfoton)
- Nytt lager **Historiska flygfoton (Sverige)** (delningstoken `17`) under
  Cameras, efter Recent Imagery. Lantmäteriets historiska ortofoton
  (Ortofoto historiska Visning, CC0 1.0, avgift 0 kr) draperas på globen,
  ett år i taget: knappar för 1960, 1975 och
  1993–2005, från början 1960 i svartvitt. FÄRG (2002–2005) och IR
  (2003–2005) går bara att välja de år Lantmäteriet har dem; annars är
  knappen gråad och säger varför. FLYGÅR lägger på bladen med det år då
  största delen av vart och ett flögs (orange) och skarvarna mellan fotona,
  och finns bara för 1960 och 1975.
- Ärliga etiketter: 1960 och 1975 kallas referensår, eftersom fotona är
  sammansatta av flygningar från flera år ("Referensår 1960 · Lantmäteriet
  (CC0) · flygåren varierar, slå på FLYGÅR"). Inga flygår gissas; bara
  bladen visar dem. Åren 1993–2005 täcker bara de delar som flögs det året,
  och raden säger det: där det saknas foto syns dagens karta.
- Lagret kräver ägarens eget gratis Geotorget-konto som har beställt
  produkten, med användarnamn och lösenord under **KOPPLA PÅ**
  (`GEOTORGET_USERNAME`, `GEOTORGET_PASSWORD`). Inloggningen stannar i
  serverns proxy `/api/historiska-ortofoton` och når aldrig webbläsaren.
  Utan konto draperas ingenting och raden säger att ett gratis
  Geotorget-konto behövs; godtar Lantmäteriet inte inloggningen säger raden
  det.
- Google 3D: så länge lagret är på byter kartan till Esri (samma lån av
  kartan som Recent Imagery, ägare `historical-ortho`), så att 1960 års foto
  inte läggs över dagens 3D-byggnader; när lagret slås av går kartan
  tillbaka till Google 3D, om ingen annan har bytt den under tiden. Byter
  man själv till Google 3D medan fotona visas tar lagret tillbaka Esri och
  raden säger det; faller kartan tillbaka av sig själv (Esri gick inte att
  få) försöker lagret inte igen. Går lånet inte att få (en annan scen har
  det, eller Esri saknas) ligger fotona på 3D-rutorna, men bara under 25 km
  och när kameran tittar nedåt (brantare än −35°), och raden säger att det
  gamla fotot ligger över dagens 3D-byggnader. Utanför Sveriges ruta
  draperas ingenting och raden säger det.
- DÅ | NU: knappen lägger en avdelare över kartan (samma som Recent
  Imagerys jämförelse mot baskartan), med det historiska fotot och, när
  FLYGÅR är på, bladen till vänster och dagens karta till höger. Etiketterna
  säger året och varianten ("1960", "2004 färg") och dagens karta med sitt
  namn där kartan har ett ("I dag · Esri Satellite", med "datum varierar" i
  rutan för Esris och Bings bilder), annars "Dagens karta". Avdelaren står
  kvar där den var när man byter år. Den fungerar bara på globen och bara
  med lagrets eget lån av kartan, så att två avdelare aldrig delar globen:
  har en annan scen lånet (Recent Imagery, Bhote Koshi) är knappen gråad
  med "Jämförelsen används av en annan scen", och utan inloggning eller
  innan statusen är läst görs ingen avdelare. På 3D-rutorna (utan lånet av
  Esri) är knappen gråad med "Svepjämförelse kräver en globkarta" när den
  är av; är den på går den att slå av, och avdelaren är dold. Inzoomat för
  högt eller utanför Sverige döljs avdelaren och kommer tillbaka med
  fotona; när knappen eller lagret slås av tas den bort och globens delning
  blir som förut. Etiketterna följer med när man byter språk.
  Ingen timer och ingen ritslinga: en bildruta begärs bara när avdelaren
  flyttas. `swipe` och `split` (0–1) finns som parametrar för en framtida
  berättelse.
- ▶ SPELA (under uppspelningen ■ STOPP) visar alla år i svartvitt, 1960,
  1975 och 1993–2005, och slutar på dagens karta: varje år står i 1,8 s och
  nästa tonas fram över det på 0,8 s; sista steget tonar bort fotona, och
  raden säger "I dag". Nästa klick börjar om från 1960. Bara nästa år
  förladdas (genomskinligt, ovanpå det som visas, så att det alltid tonas
  fram över det gamla), så aldrig fler än två fotolager, och med appens
  bildkrokar delar alla lager samma kö med högst sex rutor åt gången.
  Övertoningen börjar när fyra av nästa års rutor har laddats, eller när kön
  är tom sedan minst en av dem laddats, och senast efter 4 s. Under
  övertoningen begärs en bildruta ungefär 30 gånger i sekunden, annars ingen;
  med "minska rörelse" i systemet byts åren utan övertoning. Uppspelningen
  stannar när lagret slås av, när kameran går över höjdgränsen eller lämnar
  Sverige, när inloggningen inte längre godtas, när fliken döljs eller när man
  klickar på ett år eller en variant; året som visas just då blir valt, som om
  man hade klickat på det (stannar man när sista fotot nästan tonats bort
  gäller dagens karta). Årsknappen som lyser följer året som visas. FLYGÅR
  och DÅ | NU vilar under uppspelningen och kommer tillbaka efteråt. Raden
  visar året med sin anmärkning ("1975 · flygåren varierar · Lantmäteriet
  (CC0)", "1993 · delvis täckning · Lantmäteriet (CC0)") och till sist
  dagens karta med namn ("I dag · Esri Satellite"). `playing` finns som
  parameter, så att en berättelse kan starta uppspelningen; ber den om det
  innan fotona kan visas (statusen läses ännu, eller för högt) startar
  uppspelningen så snart de kan.
- Prestanda: ingenting laddas förrän lagret slås på, och då läses proxyns
  status en gång (ingen timer). Över 120 km höjd hämtas inga rutor alls och
  raden säger "Zooma in för att se flygfotona"; rutorna (512 px) hämtas
  bara inom Sveriges ruta och från nivå 9 (dolda under den), högst sex åt
  gången (med appens bildkrokar; utan dem två per lager), till nivå 16 för
  0,5 m-fotona och 15 för 1 m-fotona och bladen.
  Under nivå 9 svarar appen själv att rutan saknas, så en ruta som inte gick
  att hämta får aldrig Cesium att fråga efter grövre föräldrarutor ända ner
  till nivå 0.
  Byter man till FLYGÅR behålls fotot och bara bladen läggs till. När
  lagret slås av tas bildlagren bort. Proxyn hämtar varje ruta en gång,
  sparar den på disk och slutar vid en dygnskvot hos Lantmäteriet; är
  kvoten slut säger raden det, och redan hämtade foton visas fortfarande.
- Källa och licens: "© Lantmäteriet" med CC0 står i globens källrad när
  lagret visas och i källförteckningen; CC0 kräver ingen källangivelse men
  vi ger den ändå. Lagret visar bara Lantmäteriets egna foton och blad.

### 2026-11-21 (vindkraftverk)
- Nytt lager **Vindkraftverk (Sverige)** (delningstoken `16`) under
  Infrastructure, efter Kraftsystemet. Verken i länsstyrelsernas register
  Vindbrukskollen (CC0 1.0, "Ange Länsstyrelsen som källa", ingen nyckel)
  som prickar, färgade efter status och större ju högre verket är.
  Uppförda verk visas från början; knapparna PLANERAT (beviljat, handläggs,
  överklagat), NEDMONTERAT, AVSLAG och EJ AKTUELLT (inte aktuellt eller
  återkallat, och verk utan status) är avstängda från början.
  Statusen står som registret anger den, t.ex. "Planerat – ej byggt
  (beviljat)" och "Avslagen ansökan (enligt Vindbrukskollen)", och lagret
  anger aldrig något skäl. Lagret visas under 250 km höjd, de 1 500 verk
  närmast kartans mitt av de slag som är påslagna; raden säger hur många
  verk som finns i vyn och de uppförda verkens sammanlagda märkeffekt.
  Klick ger ett kort med projektnamn, status, höjder, rotordiameter,
  märkeffekt, beräknad produktion, fabrikat och modell, byggår (bara för
  uppförda och nedmonterade verk), kommun och län, elområde,
  verksamhetsutövare, senaste uppdatering och källan med datum för
  ögonblicksbilden. Kortet byter språk med appen; verken räknas i vyn och
  analytikern läser dem.
- Prestanda: en vy skickar bara det som behövs för prickarna och namnen (id,
  läge, status, totalhöjd, märkeffekt, projektnamn, kommun) med korta
  nycklar, omkring 140 kB för 1 500 verk; kortets övriga uppgifter hämtas
  för det klickade verket från `/api/wind-turbines/turbine`.
- Ögonblicksbild: `scripts/build-wind-turbines.mjs` hämtar länsstyrelsernas
  zippade shapefil (ATOM-flödet `ATOM_lst.vbk_vindkraftverk.xml`, SWEREF 99
  TM) en gång till `.gev-cache/vindbrukskollen/`; appen frågar aldrig
  länsstyrelserna. Exporten 2026-11-20 har 23 937 rader för 23 898 verk: 13
  verk står fyra gånger var (39 rader, likadana utom objekt-id). Ett verk
  som står flera gånger behåller sin senaste rad, jämförd innan läget
  läses; saknar den raden läge får verket läget från sin senaste rad med
  läge, och ett verk helt utan läge (0, 0 – alla planerade eller avslutade
  ärenden, 5 360 rader) tas bort. Kvar: 18 538 verk, varav 5 824 uppförda,
  834 beviljade, 928 under handläggning, 173 överklagade, 2 633 avslag,
  7 928 inte aktuella eller återkallade, 217 nedmonterade och 1 utan status.
  Raderna packas med en gemensam strängtabell, 1,8 MB i repot.
- Licens och sammanställning: CC0, och "Länsstyrelserna, Vindbrukskollen
  (CC0)" står på varje kort och i källförteckningen. Bara data används:
  Energimyndighetens bakgrundskartor får bara användas i tillståndsprocessen
  och används inte. Organisationsnummer, placering (land/vatten),
  handlingstyp, tillståndets tidsbegränsning och diarienummer sparas aldrig.
  Verksamhetsutövarens namn sparas bara när det tydligt är ett företags:
  organisationsnumret en juridisk persons (tredje siffran 2 eller mer) men
  inte ett handels- eller kommanditbolags (första siffran 9; de bär ofta
  delägarnas namn), inte registrets platshållare "Projektör ej registrerad"
  (5 802 rader), inte en gård eller fastighet och utan personnamn. Är vi osäkra tas namnet
  bort: kvar på 17 916 rader (826 namn), borttaget på 6 021 rader (70 namn).
  15 projektnamn tas också bort (kortet visar då kommunen): de som läses som
  en persons för- och efternamn, de med ett långt nummer (ett
  anläggnings-id) och de med en fastighetsbeteckning ("Hagby 1:2"); ett
  förnamn ensamt, som på en del gotländska verk, står kvar. Byggdatum
  1900-01-01 betyder okänt och visas inte. Lagret visar bara uppgifter som
  länsstyrelserna själva publicerar.

### 2026-11-21 (mindre rättelser)
- DATA_SOURCES har fått raderna för Kraftsystemet (ENTSO-E:s flöden) och
  Valdistrikt 2026 (Valmyndigheten), och beskrivningarna av originalets
  borttagna funktioner är borta. Licensraderna för de OSM-data som följer
  med repot står kvar, eftersom ODbL kräver dem.
- `.env.example` räknar upp allt Trafikverkets nyckel används till.
- Bilden av kraftsystemet i README är omtagen, så att SE4 och förbindelserna
  till Danmark, Tyskland, Polen och Litauen syns ovanför verktygsraden.

### 2026-11-20 (tre nya filmer)
- README länkar till tre nya filmer på 29 sekunder, var och en som video
  och som Short: Stockholm i rusningstid (inspelad fredag kl. 16), Sverige
  just nu och Här bor vi. Berättarrösten är från elevenlabs.io och musiken
  är egen.

### 2026-11-20 (rättelser i dokumentationen)
- README: bilderna från originalets README, som originalet tog bort ur sitt
  repo i november 2026, är borttagna tillsammans med bildtexterna, och
  docs/media/README.md räknar upp originalets filer som de är nu. Tabellen
  över lager har fått raderna Valdistrikt 2026, Skyddad natur och
  Fornlämningar, EMSC:s skalv i Jordbävningar, de svenska lagrens namn som
  appen skriver dem och rätt nyckelmärkning: Polishändelser behöver ingen
  nyckel, medan Kraftsystemet, Kollektivtrafikstörningar och Fartkameror
  behöver en gratisnyckel. Tabellen har 54 lager och kartkällor, varav 43
  fungerar utan nyckel.
- Siffrorna för de svenska källorna är omräknade på samma sätt som
  2026-11-13: 29 API:er och dataset, 43 datatyper och 16 myndigheter och
  tjänster. Summan av källornas märken är nu Trafikverket 1, SMHI 6,
  Samtrafiken 3, Riksantikvarieämbetet 3, Swedavia 2, Polisen 2, MCF 2,
  Naturvårdsverket 2 och övriga 1; datatyperna räknar Trafikverkets 15
  objekttyper. Nytt sedan 2026-11-13: Naturvårdsverkets leder och
  friluftsanordningar, Riksantikvarieämbetets världsarv och
  Bebyggelseregistret, SLU:s och SEEC:s avloppsdata, IRF:s firmamentkamera
  och Trafikverkets objekt `OperativeEvent`, `TravelTimeRoute`,
  `TrafficFlow`, `FrostDepthMeasurepoint` och `Parking`.
- Rättat i den här filen: Krisinformation.se drivs av MCF, Kraftsystemets
  rad nämner inte längre KRAFT-panelen, stadsdossiern har femton nyckeltal
  under STATISTIK, gränssnittet har ca 5 100 texter, Trafikverkets nyckel
  räknar upp allt den används till, licenssammanfattningen säger vilken
  licens varje källa har, och databiblioteket står bland tilläggen.
  Källtabellen, och därmed ⓘ i Datalager, har fått Jordbävningar (+SE,
  EMSC).
- README har sex nya bilder: köerna på Essingeleden i fredagsrusningen,
  befolkning per km² över Stockholm, skyddad natur i Stockholms skärgård,
  världsarvet Visby, himlen över Kiruna och SMHI:s varningar med
  regnradarn. Källkortet `kallor.webp` är omritat med de nya siffrorna.

### 2026-11-20 (etiketter och enheter i kontextkorten)
- Kontextkortets fakta tar sina etiketter från fältnamnen i lagrens poster.
  76 fält i de svenska lagren saknade etikett och översättning, så ett
  svenskt kort kunde visa "People per km2: 866" eller "Air temp c: 2.5", och
  flera värden tappade sin enhet.
- Varje sådant fält har nu en etikett på alla appens språk och, för tal,
  sin egen enhet (°C, m/s, mm/h, µSv/h, kr/kWh, kA, ha, km/h …), satt fält
  för fält så att inget av originalets fält formateras om. Årtal visas utan
  mellanrum för tusental, giltighets- och mättider som datum och klockslag i
  svensk tid, och polisreceptionernas koder i ord. Polisstationernas råa
  tjänstekoder och gammastationernas separata enhet visas inte, eftersom
  andra fakta redan säger samma sak.

### 2026-11-19 (befolkning per km²)
- Nytt lager **Befolkning per km² (Sverige)** (delningstoken `15`) under
  Infrastructure. SCB:s befolkning per kvadratkilometer med referensdatum
  31 december 2025 (`stat:befolkning_1km_2025`, det nyaste året på SCB:s
  öppna WFS): 103 464 befolkade 1 km-rutor med 10 578 118 invånare. Bara
  totalen per ruta hämtas, aldrig ålder eller kön. Rutor som bara har 0 i
  SCB:s data (11 654 st) visas inte.
- På nära håll visas 1 km-rutorna, längre ut 5, 10 och 25 km-rutor
  summerade från dem (vyns längsta sida upp till 60, 250 och 600 km, därefter
  25 km), högst 3 000 rutor närmast mitten. Rutorna är platta, färgade fält på
  marken med sina riktiga hörn omräknade från SWEREF 99 TM, utan konturer
  eller etiketter, så en hel vy kostar några få ritanrop. Servern läser
  filen en gång och svarar på någon millisekund.
- Integritet: en 1 km-ruta lämnar servern bara som sin färgklass (färre än 5
  personer blir "1–4", aldrig ett tal), har inget kort, tas aldrig med i
  analytikerns poster och aldrig i delningslänkar (bara att lagret är på).
  En summerad ruta visar antalet avrundat till tiotal (hundratal från
  10 000) och "färre än 5 personer" när det är färre. SCB skyddar själv små
  tal med en statistisk metod.
- Licens CC0. 1 km-rutorna krediteras "Källa: SCB"; 5-, 10- och 25 km-rutorna
  är bearbetning av SCB-data och krediteras så, eftersom SCB ber att inte
  anges som källa för bearbetade uppgifter. Ögonblicksbilden (0,51 MB) byggs
  om för hand med `scripts/build-population-grid.mjs`. Den sparar 1 km-rutorna
  bara som färgklass, aldrig som exakta antal; de större rutorna summeras
  först och sparas som antal.
- Vad kartan tillsammans visar: var människor bor, i grova klasser; samma
  uppgifter som SCB redan publicerar öppet per ruta, här grövre för små tal.

### 2026-11-19 (leder och friluftsanordningar)
- Nytt lager **Leder och friluftsanordningar (Sverige)** (delningstoken `14`)
  under Infrastructure, efter Fornlämningar. Naturvårdsverkets 3 688 leder
  som linjer, färgade efter typ (vandringsled, natur- och kulturstig,
  skidled, skoterled, kanotled, cykel- och ridled, övriga), och 21 672
  friluftsanordningar som prickar i sex klasser och övrigt av de cirka 60
  typerna
  (vindskydd och stugor; eldstäder, rastplatser och tältplatser;
  dass/vatten/sophantering; utsikt och information; parkering/bryggor/bad;
  broar/spångar/stättor). Klick ger namn, typ, Naturvårdsverkets beskrivning
  kortad till 180 tecken, det skyddade området, och för leder markering och
  längd; den valda leden ritas bredare. Ett kort i taget, och kortet byter
  språk med appen. Lagret visas under 30 km höjd.
- Täckning: bara skyddade områden vars förvaltare publicerat leder och
  anordningar, plus de statliga lederna i fjällen. Mycket av Sveriges
  friluftsnät saknas, och förklaringen säger det, liksom att
  reservatsföreskrifter och tillträdesförbud gäller.
- Licens och sammanställning: CC0, Naturvårdsverket ser gärna "Källa:
  Naturvårdsverket", som står på varje kort och i källförteckningen.
  Meningar med telefonnummer, e-postadresser eller namngivna kontaktpersoner
  tas bort ur beskrivningarna i bygget, så inga kontaktuppgifter följer med. Anordningstypen "Bostad" (18 bostadshus i reservaten) tas
  bort redan i bygget: det är någons hem, och kartan ska inte peka ut det.
  Geometrikvalitet, objekt-id och registernummer sparas inte. Ihop med de
  andra lagren visar kartan bara det besökare redan ser på skyltar och i
  reservatens egna kartor.
- Ögonblicksbild, inte direktfrågor: Naturvårdsverkets WFS gav olika svar på
  samma ruta från gång till gång (provat 2026-11-19), så appen frågar aldrig
  Naturvårdsverket. `scripts/build-outdoor-trails.mjs` hämtar de nattliga
  filerna Anordningar.geojson (13 MB) och Leder.geojson (49 MB; de statliga
  lederna finns redan där, så Statliga_Leder.geojson behövs inte), slår ihop
  ledernas 12 060 delsträckor till en led per id, räknar om till grader,
  förenklar på 6 m och deltakodar. Resultatet är cirka 5 MB i repot
  (anordningar 2,8 MB, leder 2,2 MB; 902 565 punkter blev 185 366). Servern
  läser filerna en gång och svarar per vy: de 1 500 anordningar som ligger
  närmast kartans mitt och högst 400 leder och 30 000 punkter, klippta och
  förenklade för vyn. Byggs om för hand då och då.

### 2026-11-19 (världsarv och skyddad bebyggelse i Fornlämningar)
- Lagret **Fornlämningar (Sverige)** har fått två nya delar, var och en med
  egen knapp i lagerraden (Lämningar, Världsarv, Skyddad bebyggelse; alla på
  från början). Det som är avslaget hämtas inte.
- **Världsarv**: Sveriges världsarv (ett femtontal) från RAÄ:s tjänst
  Världsarv i Sverige, som blå ytor och en prick mitt i den största ytan,
  synliga på alla höjder. Klick ger svenskt och engelskt namn och året det
  blev världsarv; kortet öppnar platsen hos UNESCO. Buffertzoner ingår inte,
  och Struves meridianbåge är ritad schematiskt (kortet säger det). Hela
  listan läses en gång och sparas en vecka på servern. Public domain,
  RAÄ anges som källa.
- **Skyddad bebyggelse**: från Bebyggelseregistret (CC0, foton undantagna),
  två samlingar: den kulturhistoriskt inventerade bebyggelsen, men **bara**
  skyddstyperna Byggnadsminne, Statligt byggnadsminne och Kyrkligt
  kulturminne, som prickar; och byggnadsminnenas skyddsområden som linjer
  (upphävda skydd, `havt_skydd`, tas bort). Under 12 km, en fråga per
  samling för vyns ruta på 0,02 grader, högst 4 000 rader per fråga,
  sparas ett halvt dygn, två minuters paus efter ett fel – samma regler som
  lämningarna.
- Integritet: inventeringen är till största delen vanliga privata bostäder
  utan skydd ("Identifierat kulturvärde"). Frågan till RAÄ filtrerar på de
  tre skyddstyperna (CQL2), och servern filtrerar en gång till på svaret,
  så att inget annat kan nå appen även om filtret skulle ignoreras.
  "Förstört kulturvärde" och "Anmälningsplikt" visas inte heller. Kortet
  visar bara namn, skydd, beslutsår, byggnadsår, ändamål, kommun och länk
  till registret – aldrig fastighet, registerbyggnad, klassificering eller
  ägare. Värdena för skyddstyp är hämtade ur RAÄ:s tekniska beskrivning
  "Bebyggelse, kulturhistoriskt inventerad, wms" (v1.0, 2025-04-14).
- Sammanvägning: kartan visar nu lämningar, världsarv och lagskyddade
  byggnader tillsammans; alla tre är offentliga register som RAÄ själv
  publicerar på karta (Fornsök, Bebyggelseregistret). Byggnadsminnen kan
  vara privata hem; de är offentliga beslut som RAÄ själv visar på karta.

### 2026-11-19 (skyddad natur: Natura 2000 och tillträdesförbud)
- **Skyddad natur (Sverige)** har fått två nya slag av områden, och var och ett slås av och på med en egen knapp på raden. Det första är alla 4 136 Natura 2000-områden: 107 enbart enligt fågeldirektivet (SPA), 3 578 enbart enligt art- och habitatdirektivet (SCI) och 451 enligt båda. De ritas blå och ljusa under reservaten. Det andra är de 1 543 gällande tillträdesförbuden i skyddade områden, de flesta för fågel- och sälskydd: 1 387 för fågelskydd, 57 för sälskydd, 76 för båda och 23 övriga. De 17 förbud med skälet "övrigt" som är mindre än 5 hektar lämnas ute, de flesta små boplatser. De ritas orange överst. Ett klick på ett tillträdesförbud visar skälet och perioden (till exempel "Tillträdesförbud 1 april–31 juli"), länet och arealen, och kortet öppnar skyddsområdet i Skyddad natur. Ett Natura 2000-kort visar kommun, areal, året området kom med i Natura 2000, direktiv och områdeskod.
- Källan är Naturvårdsregistret hos Naturvårdsverket, nedladdat som öppna data (CC0, "Källa: Naturvårdsverket"): `SPA_Rikstackande.zip`, `SCI_Rikstackande.zip` och `TILLTRADESFORBUD.zip`. Ett område som finns i båda Natura 2000-filerna slås ihop på områdeskoden. Bara tillträdesförbud med status "Gällande" tas med. Det här ändrar beslutet från 2026-11-12, då tillträdesförbuden lämnades utanför bland de små skyddsformerna: Kaj valde 2026-11-19 punkt 10 i källsonderingen, fågelskyddsområden med tillträdesförbud under häckningen. Förbuden är offentliga enligt lag och skyltade på plats för att kunna följas, och arterna lämnas ute (se nedan).
- Integritet: arter, naturtyper, områdesbeskrivningar och förbudstexter (`ARTER`, `NATURTYPER`, `KARAKTAR`, `KVALITET`, `BESKRIVN`) tas aldrig med. Tillsammans med en liten förbudsyta skulle de peka ut sällsynta häckningsplatser. Kvar finns bara namn, slag, skäl, period, areal, kommun eller län och år.
- Prestanda: Natura 2000 ligger i en egen fil, `natura2000.json`, på 2,5 MB. Den förenklas hårdare (15–120 m) och får högst 8 000 punkter per område, eftersom Torne och Kalix älvsystem annars ensamt skulle ha haft cirka 68 000. Tillträdesförbuden ligger i `access-bans.json` på 0,6 MB. Servern läser filerna först när en nära vy ber om dem, och aldrig för ett slag som är avslaget. Natura 2000 och tillträdesförbuden visas bara när vyn är högst 2 grader. Den tätaste sådana vyn (Stockholm eller Skåne) har då ungefär lika många punkter (cirka 45 000) som en vy på 3 grader med bara reservaten hade förut. Taket på 1 500 områden per vy gäller som förut.
- `scripts/build-protected-nature.mjs` bygger nu tre filer. Den läser zipfiler med flera shapefiler (SCI-filen har älvsystemen i Norrbotten och Västerbotten för sig), läser teckentabellen ISO 8859-1 och gör om ett litet område med 1 m tolerans när förenklingen annars hade tagit bort det.

### 2026-11-19 (avloppsvattnet hopfällt i stadsdossiern)
- Fliken NU blev lång med tabellen över virus i avloppsvattnet. Blocket är
  nu hopfällt från början, och dess enda rad säger vad som stiger eller
  påvisas nu vid något av ortens reningsverk ("Stiger eller påvisat nu:
  Influensa A"), eller "Inget stiger". Ett klick visar tabellen,
  förklaringen, noten och krediteringen som förut.
- Rättat 2026-11-20: i det utfällda blocket står varje rad under tabellen
  för sig (förklaringen gick förut rakt in i provdatumen), och pilen är
  större.

### 2026-11-19 (kvarvarande luckor)
- "N i vyn" i kontextpanelen var 0 för de svenska lagren, och analytikern såg
  inte deras punkter. Nu lämnar 25 lager det de faktiskt visar (med samma
  filter som kartan): namn, plats och några fält som kortet redan visar.
  Ytor och linjer står i sin mitt. Vägbeskrivning är originalets lager och sparar bara
  användarens egen rutt, så det lagret står utanför.
- Ett öppet kort i de 26 svenska lagren ritas om när språket byts, och
  kontextkortet läses om direkt i det nya språket.
- Mellan 721 och 1100 px bred täckte ikonraden överst titeln. Titeln krymper
  nu och ikonraden står i luckan mellan titeln och STORIES; mellan 721 och
  860 px visas bara loggan (namnet finns kvar för skärmläsare). Spegelvänt
  för arabiska och hebreiska.
- Granskat av en fristående kodgranskare 2026-11-19; dess fynd är rättade.

### 2026-11-19 (tjäldjup och rastplatser)
- Nytt lager **Tjäldjup (Sverige)** (delningstoken `12`) under Events.
  Trafikverkets tjälstavar sitter i den plogade vägbanan och mäter
  temperaturen ner till ungefär två meter, flera gånger per dygn. Appen läser
  tjäldjupet där profilen passerar 0 °C under det frusna lagret (API:et ger
  bara djup och temperatur) och säger när vägen har tinat överst. Där stavens
  översta givare sitter djupare än 30 cm (fyra stavar börjar på 78 cm) visas
  ett spann, till exempel "78–126 cm", inte ett djup från ytan. Kortet säger
  att tjälen går djupare under en plogad väg än i öppen mark, och tiden är
  Trafikverkets rapporttid. Punkterna färgas
  efter djupet (ingen tjäle, till 30 cm, 30–80, 80–150, djupare) och djupet
  står bredvid; klick ger temperaturen på olika djup. Punkter som inte har
  rapporterat på två dygn (ett 20-tal i november 2026) visas inte men räknas
  i förklaringen. Cache 30 minuter.
- Nytt lager **Rastplatser (Sverige)** (delningstoken `13`) under Movement.
  De 317 rastplatserna i Trafikverkets data (Trafikverkets egna sidor talar om
  ett 270-tal) med platser för bil och lastbil,
  utrustning (toalett och om den är tillgänglighetsanpassad, picknickbord,
  lekplats, latrintömning, sopkärl), om de är avgiftsfria, öppna eller delvis
  stängda och Trafikverkets egen anteckning. Knappen LASTBILSPLATSER visar
  bara de med lastbilsplatser. Det finns ingen beläggning i datan: kortet
  säger att det är antalet platser, inte lediga platser. Cache sex timmar.
- Båda från Trafikverkets öppna API (CC0) med den befintliga nyckeln. Inga
  uppgifter om personer eller fordon. Kod-, sannings- och UI-granskare gick
  igenom lagren 2026-11-19; deras fynd är rättade (vägbanan i stället för
  "vid vägarna", spannet för djupa stavar, smala kort på mobil, ett kort i
  taget, räkningen i vyn och reservkopian när Trafikverket är nere).

### 2026-11-19 (himlen över Kiruna)
- Stadsdossierns norrskensrad (fliken NU) visar den senaste bilden från
  Institutet för rymdfysiks allhimmelskamera i Kiruna, för orter inom 300 km
  från kameran och bara när solen står mer än 6° under horisonten där.
- Kameran tar en bild i minuten. Servern hämtar den högst en gång i minuten
  hur många som än tittar, och visar ingen bild som kameran tog för mer än tio
  minuter sedan (enligt filens egen tid: kameran pausar på dagen och mellan
  säsongerna). En öppen NU-flik hämtar en ny bild var femte minut, eftersom
  varje bild är ungefär en halv megabyte. Rubriken säger hur långt bort
  Kiruna ligger, så att ingen tror att bilden visar den egna orten.
- CC BY 4.0. Krediteringen står med IRF:s egna ord och tre länkar under
  bilden. Svensk rubrik: "firmamentkamera", IRF:s eget ord.
- Granskarnas UI-fynd för stadsdossiern är rättade samtidigt: långa rader i
  SAMHÄLLE trängde ihop etiketten, länken i avloppsraden gick inte att läsa,
  datumet gav dubbel punkt på svenska, och siffrorna från SCB säger nu
  "Hämtar statistik…" medan de laddas.

### 2026-11-19 (små jordskalv i Norden)
- Lagret Jordbävningar (24 h) visade bara USGS:s skalv från M2.5, vilket
  utelämnar nästan alla skalv som känns i Sverige. Nu hämtar appens server
  EMSC:s jordbävningar det senaste dygnet i rutan 54–72° N, 4–33° Ö (den
  omfattar också Baltikum, norra Tyskland och Polen och nordvästra Ryssland),
  även små. Ett skalv som båda listar (inom två minuter och 100 km) ritas en
  gång, från EMSC; ett som bara USGS har står kvar.
- Bara händelser som EMSC typar som jordbävningar (känd, misstänkt, kännbar,
  skadande) visas. Inducerade händelser och bergsmällar (också de i gruvorna
  i Kiruna och Malmberget), alla sprängningar, skred och okända eller otypade
  händelser tas bort.
- EMSC ber att svar inte sparas längre än tio minuter och inte speglas i
  stort: servern frågar högst var femte minut och lämnar aldrig ut ett svar
  äldre än tio minuter (regeln står i seismicportal.eu/llms.txt). CC BY 4.0,
  krediteras "EMSC-CSEM SeismicPortal" i kreditlistan och EMSC i
  berättelsernas källor.
- Under en vanlig vecka finns bara ett fåtal sådana skalv i Norden, så lagret
  är ofta tomt där under ett dygn.

### 2026-11-19 (virus i avloppsvattnet)
- Stadsdossierns flik NU visar virus i avloppsvattnet för de orter där SLU
  och SEEC tar veckoprov, 16 orter i november 2026. Stockholmsområdets fyra
  reningsverk visas som kolumner; Käppala tar också emot avloppsvatten från
  kommunerna norr och öster om staden. Covid-19, influensa A, influensa B
  och RSV visas var och en som stiger, stabilt, sjunker, påvisat nu eller
  ej påvisat.
- Trenden jämför det senaste provet med de två före vid samma reningsverk.
  Nivåerna är normerade mot PMMoV, men upptagningsområden, regn och lov
  skiljer sig, så appen jämför inte nivåer mellan verk och visar aldrig
  rangordning. Noten säger att ett enskilt prov kan variera mycket, att det
  inte räknar sjuka och att laboratoriets metod fortfarande utvecklas (den
  är inte ackrediterad).
- Bara prov från vecka 36 2026 läses, eftersom laboratoriet bytte metod då.
  Ett verk vars senaste prov ligger tre veckor efter de andra visas inte.
- Datafilen byter namn varje vecka, så servern läser först översiktssidan
  efter länken, högst var sjätte timme. CC BY 4.0, krediteras "SLU · SEEC
  (Székely et al. 2026) · SciLifeLab Pathogens Portal · CC BY 4.0 ·
  trenderna räknade av appen" med länk till översiktssidan, och med DOI i
  DATA_SOURCES.md. CC BY 4.0 kräver att ändringar anges, därav "räknade av
  appen".
- Licensen och påståendena kontrollerades av fristående agenter 2026-11-19;
  deras fynd (kreditering, Stockholmsområdets verk, ordval och tolkningen
  av CSV-filen) är rättade.

### 2026-11-19 (nya siffror i stadsdossiern)
- Fliken BEFOLKNING visar födda, döda och flyttnetto den senaste månaden
  (SCB, TAB6473).
- Fliken SAMHÄLLE visar småhusens medelpris och hur många som såldes
  (permanentbostad, TAB1169), påbörjade bostäder de senaste fyra kvartalen
  med en rad om att de senaste kvartalen är preliminära (TAB4572), andelen
  elbilar bland nyregistrerade bilar de senaste tolv månaderna (TAB3277) och
  pendlingen in och ut med det största flödet åt varje håll (TAB1830).
  Bilsiffrorna bygger på Trafikanalys officiella statistik, men summorna och
  andelen räknar appen själv. Därför står det "räknat av appen ur
  Trafikanalys statistik" och Trafikanalys anges inte som källa, eftersom de
  inte vill stå som källa för bearbetade siffror.
- Siffrorna från SCB hämtas för sig när fliken BEFOLKNING eller SAMHÄLLE
  öppnas, så stadsdossiern väntar aldrig på dem. Ortens befolkning går före i
  SCB-kön; de övriga siffrorna står i en kort kö som ger upp direkt när den
  är full, och en tabell som SCB inte längre listar söks igen först efter en
  halvtimme. Summeringar hoppar över kategorier som "totalt" och "riket".
- Fliken STATISTIK har en ny grupp Räddningstjänst ur Kolada: responstid från
  112-samtalet till första enhet på plats (median) och larmbehandlingstid
  (median), båda från SOS Alarm och för tolv månader fram till juni, samt
  byggnadsbränder som spred sig från startobjektet (MCF:s register, fem år).
  Siffrorna visas mot Sverige men utan placering bland kommunerna, med en
  rad om att avstånden styr responstiderna i glesbygd.
- SCB anger två olika gränser (30 och 10 anrop per 10 sekunder per adress);
  uppslagen håller sig till den strängare och läser en tabell i taget.
- Licenserna och påståendena kontrollerades av fristående agenter
  2026-11-19: SCB CC0, Kolada fritt med "Källa: Kolada". Deras fynd (källan
  för responstiderna, femårsperioden för bränderna, preliminära kvartal,
  Trafikanalys villkor och SCB-kön) är rättade.

### 2026-11-19 (trafiken runt orter utan kömätning)
- Trafikverket mäter köer bara runt Stockholm och Göteborg (och två
  sträckor vid Malmö). I andra orter visar stadsdossierns flik NU i stället
  "Trafiken runt staden": Trafikverkets aktuella händelser inom 15 km,
  allvarligast först (avstängd väg, olycka, hinder, viktig
  trafikinformation, restriktion, vägarbete, trafikmeddelande), med väg,
  plats och påverkan, och hur många fler som finns i lagret Väglag.
  Hastighetsbegränsningar, körfältsavstängningar och färjor räknas inte
  med, precis som på kartan.
- Händelserna kommer ur samma hämtning som lagret Väglag (cachad tre
  minuter på servern) och läses bara där inga köer mäts. Där köer finns
  visas köerna som förut.

### 2026-11-19 (trailrarna med egen musik)
- Trailermusiken var gjord med Eleven Music på ElevenLabs gratisplan,
  som inte tillåter att musik laddas ner (kontot har aldrig haft en betald
  plan). Musiken är därför utbytt mot vår egen syntetiserade musik; bild
  och berättarröst är desamma.
- README-filmen är utbytt och YouTube-länkarna pekar på de nya
  uppladdningarna: live-filmen https://youtu.be/cEchnLCtbl8,
  kulturarvsfilmen https://youtu.be/b-geEkgsc-Q, Shorts
  https://youtube.com/shorts/jM3USWHju-0 och
  https://youtube.com/shorts/j63oMbhnIP4. De fyra gamla är privata.
- Rösten är fortfarande gjord med ElevenLabs gratisplan
  (icke-kommersiellt) och krediteras med "elevenlabs.io" i titlar och
  beskrivningar.
- Den längre filmen i projektets inlägg på LinkedIn och Facebook (1:47,
  egen musik) har också en röst från ElevenLabs gratisplan; inläggen
  krediterar nu "elevenlabs.io". DATA_SOURCES.md har ett nytt avsnitt om
  berättarrösterna: berättelsernas ljudfiler, trailrarna och inläggen.

### 2026-11-18 (TomTom frågas aldrig inom Sverige)
- Originalets trafiklager (Gatutrafik) frågar inte längre TomTom om
  kartrutor som berör Sverige, även om `TOMTOM_API_KEY` är satt. Proxyn
  svarar med en tom ruta, så vägarna där får simulerad trafik, och de
  uppmätta köerna visas i lagret Köer och restider. Sveriges kontur är
  Natural Earths landsgräns som appen redan har; en ruta som bara
  nuddar Sverige räknas som svensk. Utanför Sverige fungerar lagret som i
  originalet.
- Skälet: appen uppfyller inte TomToms villkor (se avsnittet om TomTom
  ovan). Nyckeln är i dag inte satt, så ändringen är ett skydd om den
  läggs in igen.
- Att låta Trafikverkets hastigheter färga det animerade lagret prövades
  och valdes bort: restidssträckorna är bara ca 218 km väg, mätpunkterna
  saknar vägsträckning, och lagret skulle ändå vara simulerat nästan
  överallt.

### 2026-11-18 (köer och restider)
- Nytt lager Köer och restider under Movement. Trafikverkets ca 200
  restidssträckor ritas som linjer i färg efter Trafikverkets egen
  bedömning: grönt fritt, gult trög trafik, rött kö, mörkrött
  stillastående. Ca 1 200 mätpunkter ritas som prickar: körfälten på
  samma plats och i samma riktning läses ihop, och hastigheten nu jämförs
  med Trafikverkets normalvärde för samma tid (`BaselineTraffic`, ny i
  `TrafficFlow` 1.6 från i dag). Röd under hälften av det normala, gul
  under tre fjärdedelar och mer än två standardavvikelser under. Där
  vägen normalt har färre än 120 fordon i timmen ges ingen bedömning av
  en låg hastighet. Utan hastighet (tom väg) ingen bedömning alls.
- Klick på en sträcka visar restiden nu och normalt, hastighet, längd och
  mättid. Klick på en mätpunkt visar riktning, antal körfält, hastighet
  och flöde nu och normalt. Knapparna MÄTPUNKTER och BARA KÖER.
- Täckningen, kontrollerad mot verkliga data 2026-11-18: 200 sträckor
  (193 i Stockholms län, 5 i Västra Götaland, 2 i Skåne) och 3 214
  körfält i Stockholms och Västra Götalands län, som blir ca 1 200
  mätpunkter. 98 % av körfälten hade redan normalvärden.
- Stadsdossierns "Köer runt staden" är tillbaka i fliken NU, nu från
  Trafikverket: sträckor som inte flyter fritt inom 15 km, värst först,
  med fördröjning, hastighet och längd, och hur många sträckor och
  mätpunkter som finns nära orten. Avsnittet visas bara där Trafikverket
  mäter något, alltså i praktiken Stockholm och Göteborg. Lagret och
  dossiern delar en hämtning per minut.
- Källa: Trafikverkets öppna API (CC0 1.0), befintlig nyckel. Datan är
  sammanräknad trafik per körfält och sträcka, utan uppgifter om enskilda
  fordon. Att lägga ihop restider och mätpunkter avslöjar inget utöver det
  Trafikverket redan visar på sin trafikinformation.
- Originalets animerade trafiklager är orört i den här ändringen.

### 2026-11-18 (berättelsen "Elens resa")
- Ny inbyggd berättelse i sex kapitel, ca 58 s: vatten från norr
  (vattenföringen i älvarna), söderut genom elområdena, det stora flödet
  mot Mälardalen, ner till Skåne, priset följer med och Sverige och
  grannarna. Den läggs till efter "Natten över Sverige".
- Bildtexterna citerar kraftnätslagrets flöden mellan elområdena (i den
  riktning de gick, söderut eller norrut), Sveriges export och import, och
  ellagrets spotpris den här kvarten i SE1 och SE4. Flödena är ENTSO-E:s
  senast publicerade kvart, ungefär en timme gammal, så texten säger "den
  senast publicerade kvarten" och inte "just nu". Är kraftnätets data
  bara en äldre reserv, eller saknas den, visas en text utan siffror.
- Svensk berättarröst på samma sätt som i "Natten över Sverige": samma
  röst, en replik per kapitel, bara på svenska, med högtalarknappen i
  tidslinjen. Manuset innehåller inga siffror. Rösten är gjord med
  ElevenLabs gratisplan (icke-kommersiellt, källhänvisning
  "elevenlabs.io", som står bland berättelsens källor).
- En replik som berättelsens klocka hinner ikapp först efter att den är
  uppläst startas inte om (gäller båda berättelserna).
- Berättelsen säger inget om produktion per kraftslag, som inte visas (den
  ingår inte i ENTSO-E:s fria data). Inga nya dataanrop: den läser lagren som
  redan finns.

### 2026-11-17 (berättelsen "Natten över Sverige")
- Ny inbyggd berättelse i sex kapitel, ca 54 s: mörkret över Norrland,
  norrskensovalen, chansen över Kiruna, molnen, vägen norrut mot Abisko
  och "titta upp i kväll". Den läggs till efter "Sverige just nu".
- Bildtexterna kan citera levande siffror från lagren: Kp-index nu och
  chansen till norrsken rakt ovanför Kiruna, från norrskenslagrets
  aktuella NOAA-prognos. Vid låg Kp (under 3) säger texten att natten är
  lugn. Saknas en aktuell prognos, eller är lagret av, visas en text utan
  siffror, så bildtexten stämmer alltid.
- Svensk berättarröst (rösten "Johan", eleven_multilingual_v2), bara när
  sidan är på svenska. Inspelningen är delad i en replik per kapitel som
  börjar när kapitlet börjar och slutar av sig själv, så paus, sökning och
  omspelning följer bilden. Knappen med högtalaren i tidslinjen stänger
  av och slår på rösten och minns valet i webbläsaren.
- Rösten är gjord med ElevenLabs gratisplan, som bara tillåter
  icke-kommersiell användning och kräver källhänvisningen "elevenlabs.io".
  Den står bland berättelsens källor och på högtalarknappen.
- Källor i berättelsen: NOAA SWPC (allmän egendom i USA), SMHI (CC BY
  4.0), Trafikverket (CC0 1.0) och elevenlabs.io för rösten. Inga nya
  dataanrop: berättelsen läser lagren som redan finns.

### 2026-11-17 (störningar i tågtrafiken)
- Tåglagret (Rail) visar nu Trafikverkets aktuella störningar i
  tågtrafiken: banarbeten, tågfel och fel i anläggningen, som röda punkter
  på de svenska stationer störningen gäller. Knappen STÖRNINGAR visar och
  döljer dem (på från början) och förklaringen räknar dem.
- Klick på en punkt öppnar ett kort med det Trafikverket publicerar:
  rubrik och text i meddelandet, sträckan och Trafikverkets prognos (när
  trafikpåverkan väntas upphöra eller när nästa prognos kommer), eller när
  störningen började om prognos saknas. Kortet visar de två nyaste
  störningarna och räknar resten. Långa texter kortas vid ett ord med
  "…", eftersom ett kort som är högre än skärmen inte ritas alls.
  Kontextpanelen namnger punkten ("Rail disruption · Helsingborg C"). Inget läggs
  till eller gissas.
- Källan är objektet `OperativeEvent` (som ersatte `TrainMessage` 2025),
  bara pågående händelser som har börjat och inte avslutats. Störningen
  placeras på de berörda stationerna med resandeutbyte, annars på övriga
  berörda platser eller sträckans ändar, med stationernas lägen från
  `TrainStation`. En händelse utan känd svensk station placeras i den
  mittpunkt Trafikverket anger, om den inte bara gäller platser utomlands.
- Servern frågar Trafikverket högst en gång varannan minut, i en enda
  fråga som alla tittare delar; stationslistan följer med en gång om
  dygnet. Ett misslyckat svar väntar också två minuter, och den senaste
  bilden visas under tiden, markerad som gammal, i högst en timme.
  Webbläsaren frågar bara när Sveriges tåg är i bruk.
- Samma gratisnyckel som tågen (`TRAFIKVERKET_API_KEY`). Utan den finns
  knappen inte och Trafikverket kontaktas inte. Liksom tågen svarar
  `/api/rail/disruptions` bara appens egen sida. Licens CC0 1.0.

### 2026-11-17 (sex granskade källor i datakatalogen)
- Datakatalogen erbjuder nu sex källor vars licens, villkor för
  kartbitarna och vad de tillför kartan är granskade: Mapterhorns
  terrängrelief (öppna licenser per källa; Sverige från Lantmäteriets
  Markhöjdmodell, CC0), JRC:s vattenytor (Copernicus, fri användning,
  "Source: EC JRC/Google") och Kartverkets topografiska karta, gråtonskarta,
  turkarta och sjökort (CC BY 4.0, "© Kartverket"). Övriga källor kräver
  fortfarande att operatören slår på dem med `GEV_LIBRARY_ENABLE`.
- JRC:s vattenytor visar det nyaste datasetet, 1984–2024, i stället för
  1984–2021.
- Kartbitarna hämtas direkt från respektive leverantör av webbläsaren,
  som OpenStreetMaps kartbitar. Sjökortet är inte till för navigering.

### 2026-11-17 (svenska tåg i tåglagret)
- Originalets tåglager (Rail) visar nu Sveriges tåg från Trafikverket,
  samma tåg som Transit. Varje tåg får originalets kort, färg, filterknapp
  och förklaring efter trafikslag: lokal (pendeltåg, Östgötapendeln,
  Pågatåg, Upptåget, Arlanda Express), regional (Mälartåg och Regional,
  Krösatåg, Öresundståg, Västtåg, Norrtåg, Tåg i Bergslagen,
  Värmlandstrafik), nationell (SJ Snabbtåg, InterCity, nattåg, MTRX,
  Snälltåget) och internationell när tågets start- eller slutstation
  ligger utomlands (till exempel Oslo, København eller Narvik). Tåg utan
  känd produkt, som godståg, räknas som nationella.
- Trafikslaget kommer ur det Trafikverket publicerar: produkten och
  informationsägaren i stationsanropen och stationens land. Fälten är
  tillagda i de frågor som redan ställs; inga nya frågor.
- Kortet visar destinationen och hur försenat tåget var vid senaste
  station, med samma texter som kortet i Transit.
- Båda lagren läser samma hämtning: Trafikverket frågas högst fyra gånger
  i minuten om positioner, en gång i minuten om förseningar och en gång
  om dygnet om stationer, även när båda lagren är på. Ett misslyckat svar
  delas också, så att lagren inte försöker var för sig.
- Kräver samma gratisnyckel som förut (`TRAFIKVERKET_API_KEY`). Utan den
  finns flödet inte med i tåglagret och Trafikverket kontaktas inte.
  Transit fungerar som förut.
- Tåglagret räknar nu 31 flöden: originalets 30 och Trafikverkets. Den
  svenska versionen hämtar 27 av dem; 24 fungerar utan nyckel.

### 2026-11-17 (originalets pluralformer och sammanhang)
- Originalets ändring #1700 är sammanslagen: texter med ett antal har fått
  pluralformer, och texter som läses olika i olika sammanhang är delade, på
  alla språk. Där originalet ändrat en översättning som forken behållit
  gäller originalets lydelse. De två svenska texterna om ålder i GhostMaps
  behåller forkens kortare lydelse, nu i den pluralform koden ber om.

### 2026-11-17 (svenska lagren på originalets ritport)
- De svenska lagren ritar nu genom originalets ritport och tar emot klick
  via originalets gemensamma dispatcher, som originalets egna lager gör.
  Detsamma gäller stadsdossiern och flygplatspanelerna (tavlan, köerna
  och rutterna). Data, färger, kort, förklaringar och statistik är som
  förut. Markhöjderna ligger kvar, så punkterna klistras fortfarande bara
  mot terrängen och inte mot 3D-rutorna.
- Uppmätt i appen: lika snabbt som förut. Originalets Cesium-del slår nu
  också ihop streckade linjer på marken som ser likadana ut, så att
  vägincidenternas linjer blir ett tiotal ritobjekt i stället för ett per
  linje.
- Ett klick på kartan i 3D-läget avmarkerar nu ett valt valdistrikt eller
  naturområde, och ett klick på ett distrikt eller område stänger inte
  längre ett annat lagers kort, som i de andra lagren. Klick i panelerna
  gäller inte medan ett verktyg håller pekaren.
- Kraftnätet ritar fortfarande direkt med Cesium, för sina egna rörliga
  pilar. Det enda som återstår på `src/render/cesiumForkList.json`.

### 2026-11-17 (originalet sammanslaget)
- Originalprojektet är sammanslaget fram till 2026-11-17: det nya sättet
  att rita kartan (renderarens portar), klick genom en gemensam
  dispatcher, kartmotorn, kreditraden, flygplans- och fartygsmodeller som
  byggs i koden (MIT), foton på flygplan och fartyg, tåglagret, vrak,
  hebreiska och originalets rättelser. Alla svenska lager, källor och
  avgränsningar finns kvar.
- Kameran ställs direkt över Västerås vid start i stället för att flyga
  dit.
- Esris satellitbild: originalets nya ställen som visar den (globens
  kartmotor, berättelsernas kortbilder, satellitvyn och cockpitvyn på
  flygkortet) hämtar bara med egen ArcGIS-nyckel, från den nyckelbundna
  tjänsten. Utan nyckel visas ingen Esri-bild där.
- Foton: ett flygfoto från Planespotters visas bara när fotografen är
  namngiven, eftersom namnet är villkoret för att visa bilden. Ett
  fartygsfoto från Open Vessel Photos under CC BY eller CC BY-SA visas bara
  med fotografens namn; bara CC0 och allmän egendom får visas utan.
- Nyhetslagret erbjuds inte, och dess serverrutter läser ingenting. De
  regionala nyheterna i cockpiten fungerar som förut.
- Datakatalogen (96 kartkällor) erbjuder ingen källa förrän dess villkor,
  och vad den tillför kartan, är granskade. Operatören slår på varje källa
  med `GEV_LIBRARY_ENABLE`.
- Kollektivtrafik och tåg: 13 nya trafikflöden och 4 tågflöden hämtas inte,
  eftersom deras operatörer inte anger någon licens (bland andra Kraków,
  Rom, Turin, Atlanta, Tri-Rail och Irish Rails positioner). Övriga nya
  flöden har öppna licenser (CC0, CC BY, Etalab, ODbL, NLOD).
- Vrak från EMODnet (CC BY 4.0) och Wikidata (CC0) är med och anges i
  appen. Servern presenterar sig med det här repots namn när den hämtar
  dem.
- Hebreiska: originalet lade till språket, och de svenska tilläggens 878
  texter är översatta. Typsnittet Noto Sans Hebrew och originalets nya
  ikoner ligger lokalt, som de andra typsnitten.
- Rättelser som hålls kvar: ett klick på ett annat lagers kort räknas inte
  som ett klick på marken (drönarzoner, brandperimetrar, GhostMaps).
  Google News frågas bara med `REGIONAL_NEWS_GOOGLE=on`.
- Översättningar som originalet förbättrat och som den svenska versionen
  aldrig ändrat har originalets nya lydelse.
- README tar upp tåglagret: av originalets 30 tågflöden hämtar den svenska
  versionen 26.
- Kvar att göra: de svenska lagren och tre paneler har fortfarande egna
  klickhanterare, och luftkvalitetslagret ritar fortfarande direkt med
  Cesium. Båda fungerar som förut, men ska flyttas till originalets
  dispatcher och ritport. De 57 filer som fortfarande använder Cesium
  direkt står på en egen lista, `src/render/cesiumForkList.json`, som
  bara får krympa.

### 2026-11-17 (fem rättelser från originalet)
- Fem små rättelser är hämtade oförändrade från originalprojektet, med
  sina upphovspersoner och en hänvisning till respektive pull request:
  Ctrl, Cmd eller Alt tillsammans med en kortkommandotangent startar inget
  kortkommando (Ctrl+C slog förut på kameralagret, #1691); parkerade och
  taxande flygplan från adsb.lol pekar dit nosen pekar i stället för mot
  norr (#1732); brandlagret frågar inte längre satelliten Suomi NPP, som
  NASA slutade leverera 2026-11-02 (#1552); en brands ålder avrundas rätt
  på kortet (#1531); Nominatim-testet kontrollerar filrättigheter bara där
  de finns, så det fallerar inte längre på Windows (#1547).
- Resten av originalets ändringar sedan 2026-11-08 är inte hämtade: de
  bygger på ett nytt sätt att rita kartan, ändrar gränssnittet eller lägger
  till källor vars villkor först ska granskas.

### 2026-11-17 (Svenska kraftnäts Kontrollrummet borttaget)
- Svenska kraftnät svarade 2026-11-16 att Kontrollrummets API:er inte är
  publika och hänvisade till ENTSO-E under CC BY 4.0. Valet
  `POWER_GRID_SOURCE=svk` och all kod som läste Kontrollrummet är därför
  borta, liksom Svenska kraftnät som källa i kortet, KRAFT-panelen,
  källhänvisningen, ursprungsuppgifterna och dokumentationen. Kraftsystemet
  läser bara ENTSO-E, som har varit standard sedan 2026-11-11; det som syns i
  appen ändras inte. Produktion och förbrukning visas fortfarande bara med
  `ENTSOE_PRODUCTION=on`.

### 2026-11-13 (sjöväder utan vindläge)
- Sjöväder har inte längre något vindläge. SMHI:s havsstationer mäter ingen
  vind, så läget kunde aldrig visas sedan ViVa togs bort; knappen VATTENSTÅND
  är också borta eftersom vattenstånd är det enda som visas. Knappen VÄRDEN
  finns kvar. Vind vid kusten visar lagret Väder nu från SMHI:s
  väderstationer, och vindklasserna det använder är kvar.

### 2026-11-13 (Krisinformation och SMHI:s varningar hämtas en gång)
- Krisinformation.se och SMHI:s varningsfil läses nu av en gemensam läsare
  på servern (`server/providers/swedishAlertFeeds.js`) i stället för av tre
  delar var för sig: VMA-bannern och stadsdossiern, vädervarningslagret och
  cockpit-genomgången. Krisinformation läses högst varannan minut, SMHI:s
  varningar högst var femte; när alla tre delarna används blir det ungefär
  en tredjedel färre anrop, och lagret och cockpit får VMA:erna färskare än
  förut (två minuter i stället för fem).
- Varje del behåller sin regel för ett svar som inte längre kan bekräftas:
  bannern visar ett VMA kvar med "Uppdaterad" och tiden hellre än att dölja
  ett som kanske gäller, kartan släpper det efter en timme. Cockpit visade
  förut inga VMA alls när Krisinformation inte svarade; nu visar den de
  senaste i högst en timme, som kartan.
- Rättat i DATA_SOURCES.md: cockpit hämtar inga nyhetsrubriker över Sverige
  som standard (sedan tidigare i dag), inte Google News.

### 2026-11-13 (strängare innehållspolicy)
- Webbläsarens innehållspolicy (CSP) tillåter inte längre skript och ramar
  från YouTube, Facebook och X. De behövdes bara för Nepal-scenens inbäddade
  media, och scenen erbjuds inte i forken. Det enda främmande skriptet som
  tillåts är Googles Maps JavaScript API för Street View.

### 2026-11-13 (Sjöfartsverkets ViVa borttagen)
- Sjöfartsverket svarade 2026-11-13 att det inte tillåter vidarepublicering
  av ViVa-informationen. Sjöväder läser därför bara SMHI:s havsobservationer
  (CC BY 4.0); valet `SEA_WEATHER_SOURCE=viva` och all kod som läste ViVa är
  borta, liksom ViVa i källhänvisningar, ursprungsuppgifter och dokumentation.
  Lagret har varit SMHI som standard sedan 2026-11-13, så det som syns i
  appen ändras inte.
- Källkortet överst i README (`docs/media/sverige/kallor.webp`) är omgjort:
  Sveriges Radio och Sjöfartsverket (används inte), Svenska kraftnät (bara
  tillval) och Strålsäkerhetsmyndigheten (ingen angiven licens) är borta;
  MCF, Socialstyrelsen, Naturvårdsverket och Riksantikvarieämbetet har
  tillkommit. Siffrorna räknas som förut: API:er och
  dataset är summan av källornas märken (Trafikverket 1, SMHI 6, Swedavia 2,
  Samtrafiken 3, Polisen 2, MCF 2, övriga 1), datatyper samma summa med
  Trafikverkets 10 objekttyper; 24 och 33 i dag. "Live" är strukket ur
  undertexten eftersom några källor är ögonblicksbilder i repot. Kraftsystemets
  rad i tabellen ovan anger nu ENTSO-E, som är standard sedan 2026-11-11.
- Rutan Data attribution nämnde fortfarande Sveriges Radios
  trafikmeddelanden fast lagret är dolt sedan tidigare i dag; den raden är
  borttagen.

### 2026-11-13 (vägfärjor)
- Nytt lager **Vägfärjor (Sverige)** (delningstoken `10`) under Movement,
  bredvid kollektivtrafiken: Trafikverkets ca 40 färjeleder som prickar med
  nästa avgångstid bredvid. Klick på en led visar hamnarna, Trafikverkets
  meddelande för leden och de närmaste avgångarna de kommande tre timmarna
  med Trafikverkets noter (t.ex. kallelseturer). Gul prick betyder att
  Trafikverket har ett meddelande med text för leden, till exempel inställd
  trafik på Holmöleden i hårt väder; varje led har också en stående
  situation med bara ledens namn, och den räknas inte som meddelande.
- Källa: Trafikverkets öppna API (CC0), objekten `FerryRoute`,
  `FerryAnnouncement` och `Situation` med meddelandetypen Färjor, i ett
  enda anrop med den befintliga nyckeln `TRAFIKVERKET_API_KEY`. Servern
  frågar högst varannan minut medan lagret är på. Inga personuppgifter.
- Forkens egna lager har fått delningstoken `0c`–`0z` i tur och ordning
  medan `00`–`0b` lämnas åt originalets nya lager; nu när `0z` är använd
  fortsätter forken på `10`.

### 2026-11-13 (lokaltrafikens avgångar i stadsdossiern)
- Stadsdossiern visar nu, bredvid tågen och flygen, de närmaste bussarna,
  spårvagnarna, tunnelbanetågen och båtarna från stadens mest trafikerade
  hållplats den närmaste timmen: linje, destination, tid, försening, läge och
  Trafiklabs störningsrubrik. Hållplatsen är den med flest avgångar per dygn
  bland hållplatserna inom 8 km som bär stadens namn. Tågen visas inte här
  igen; de kommer från Trafikverket.
- Källa: Trafiklab Realtime APIs (CC BY 4.0, "Trafiklab (CC BY 4.0)" i
  dossierns källrad och i rutan Data attribution med länk till licensen).
  Ny gratisnyckel `TRAFIKLAB_REALTIME_KEY` (Bronze: 100 000 anrop i månaden,
  25 i minuten), som kan läggas in under KOPPLA PÅ. Appen stannar vid 3 000
  anrop per dygn (93 000 en månad med 31 dagar) och 20 i minuten. Hållplatsen
  slås upp en gång per stad och dygn, avgångarna högst en gång i minuten, och
  dossiern frågar var tionde minut. Nyckeln stannar på servern.

### 2026-11-13 (Mapillarys logga i Street Levels källhänvisning)
- Mapillarys villkor (§ 11) kräver att appar som visar Mapillarys bilder
  visar Mapillarys logga och länkar till mapillary.com. Källhänvisningen för
  Street Level har nu loggan, länkad till mapillary.com, både på jordklotet
  och i rutan Data attribution. Loggan kommer oförändrad ur Mapillarys
  officiella pressmaterial (`public/logos/`, ursprung och varumärke i
  `public/logos/README.md`).

### 2026-11-13 (Nepal-scenen och resten av granskningen)
- Originalets scen om översvämningen i Nepal erbjuds inte längre:
  händelsepaketet är bara icke-kommersiellt (CC BY-NC 4.0) och bevisraderna
  laddade Facebooks, X:s och YouTubes skript utan samtycke. En webbläsare som
  redan har scenen i sitt sparade projekt blir av med den vid nästa
  start. Scenen finns kvar i koden för sammanslagningar med originalet.
- Anropen till Nominatim, routningen och de andra tjänsterna som vill att
  appen presenterar sig anger nu forkens adress i User-Agent i stället för
  originalets.
- Swedavia: högst 300 anrop per nyckel och dygn (9 300 en månad med 31
  dagar) mot den fria nivåns 10 000. Räkningen låg då i minnet och började
  om vid varje omstart, och marginalen var till för det; sedan 2026-12-02
  finns den kvar efter en omstart och delas av alla servrar på datorn.
- Trafiklabs störningar frågas villkorat (If-Modified-Since och ETag), som
  Trafiklab rekommenderar; ett oförändrat flöde laddas inte ner igen.
- Valobservationer från Acartia läses inte: API:et kräver konto och nyckel,
  och späckhuggarnas positioner bredvid fartygens är en risk för dem.
- Kamerapaket vars enda villkor är en artighetsnotis (Austin, Caltrans,
  TxDOT, DelDOT, Tallinn, Tarktee, Warendorf, A22) laddas bara om man slår
  på dem med `CCTV_…_ENABLED=1`; Tallinns och Warendorfs kameror kan visa
  människor.
- Upphovspersonens länk till 3D-modellen Cessna Citation pekar rätt.

### 2026-11-13 (Sveriges Radios trafikmeddelanden borttagna)
- Lagret Trafikmeddelanden (SR) visas inte längre och appen frågar inte
  SR. Villkoren tillåter SR:s material bara genom länkning eller strömning
  och inte att det lagras, medan lagret visade och sparade hela texten, och
  SR:s trafik-API underhålls inte längre. Trafikverkets Väglag och
  Trafiklabs störningar täcker olyckor, vägarbeten, avstängningar och
  kollektivtrafiken. Koden finns kvar om SR ger sitt tillstånd.

### 2026-11-13 (Esris satellitbild bara med egen nyckel)
- Esris satellitbild, som visas i 2D och sparläget, hämtades utan nyckel
  från den gamla tjänsten services.arcgisonline.com. Esri kräver numera en
  nyckel för sina baskartor, och källraden syntes bara bakom en knapp.
  Satellitbilden läses nu från Esris nyckeltjänst med `ARCGIS_API_KEY`
  (gratis ArcGIS Location Platform-konto, 2 miljoner kartrutor i månaden,
  bara behörigheten Baskartor, begränsad till appens adresser), och
  "Powered by Esri" med datakällorna står på kartan. Utan nyckel är
  OpenStreetMap kartan i 2D och sparläget. Nyckeln läggs in under KOPPLA PÅ.

### 2026-11-13 (stadsdossiern: SCB:s API version 2)
- Folkmängden i stadsdossiern läses nu från SCB:s PxWebApi 2.0
  (statistikdatabasen.scb.se/api/v2). Version 1, som dossiern använde,
  slutar fungera vid årsskiftet 2026/2027. Tabellerna hittas genom en
  sökning på titeln, och den med senaste period vinner: tätorternas
  folkmängd i TAB4060 (år, inom senaste tätortsgränsen) och kommunens per
  månad i TAB6471 (i dag september 2026). Svaren kommer i JSON-stat 2.0,
  och SCB tillåter högst 30 anrop per 10 sekunder.
- Provat mot SCB med appens kod: Västerås tätort 133 067 (2025) och
  kommunen 161 967 (september 2026), likaså Gävle, Stockholm och Kiruna.
  Salem saknar tätort med kommunens namn och visar Wikidatas uppgift, som
  förut.

### 2026-11-13 (upphovsperson och licens vid dossierns bilder)
- Fotona och stadsvapnen i stadsdossiern, på ortskortet och under Sevärt
  är ofta CC BY eller CC BY-SA, som kräver att upphovspersonen och licensen
  anges vid bilden; det stod bara "Foto: Wikimedia Commons". Servern läser
  nu båda ur filens metadata hos Commons, högst 50 filer per anrop och
  sparade en vecka, och korten visar till exempel "Vapen: Marmelad · CC
  BY-SA 2.5" med länk till filens sida. En bild utan licens att ange, eller
  vars uppgifter inte gick att läsa, visas inte. Provat: Uppsala, Göteborg,
  Malmö och Stockholm, och 34 av 34 bilder under Sevärt i Uppsala.
- Stadsvapnen som syns i README-bilderna står med upphovsperson och licens
  i docs/media/README.md.

### 2026-11-13 (egen granskning av villkor och integritet)
- Markhöjderna under kamerorna (`cctv_ground_heights.json`, från
  originalet) var hämtade ur Googles 3D-städer, och Googles regler för Map
  Tiles tillåter inte att sådant sparas, sprids eller används för att ta
  fram egen terräng. Filen följer inte längre med; kamerorna placeras när
  appen körs, som originalet redan gör när filen saknas.
- En riktig TomTom-trafikruta låg som testfil. Den är ersatt med en
  egenritad ruta i samma format.
- Typsnitten (Inter, JetBrains Mono, Noto Sans Arabic och ikonerna i
  Material Symbols) serveras nu av appen själv i stället för av Google
  Fonts, så att ingen besökares IP-adress går till Google vid varje
  sidladdning. `scripts/vendor-fonts.mjs` hämtar dem på nytt när listan i
  `public/fonts/sources.txt` ändras; licenserna ligger bredvid.
- Cockpitens nyhetsrubriker hämtas inte längre från Google News, vars
  villkor bara tillåter personligt, icke-kommersiellt bruk och inte
  offentlig visning. GDELT provades som ersättare men svarade nästan alltid
  429 (för många anrop), även med minst fem sekunder mellan anropen. Över
  svenska orter frågas därför ingen; nyheterna där kommer från
  Krisinformation.se. Utanför Sverige läses GDELT, högst ett anrop per fem
  sekunder och inget alls en minut efter ett 429-svar.
  `REGIONAL_NEWS_GOOGLE=on` tar tillbaka Google News för eget bruk.
- S2 GhostMaps (originalets lager) visas inte längre: licensen är bara
  icke-kommersiell.
- Sjöväder läser som standard SMHI:s havsobservationer (CC BY 4.0).
  Sjöfartsverkets ViVa läses bara med `SEA_WEATHER_SOURCE=viva` tills
  Sjöfartsverket har svarat.
- SMHI:s varningar visas med hela texten; SMHI:s villkor säger att
  varningar inte får ändras, och korten kortade tidigare av dem.
- Rättade uppgifter: kollektivtrafikstörningarna och elpriset uppdateras
  var 15:e minut (det stod varannan minut och varje minut),
  Krisinformation.se drivs av MCF (det stod MSB), blixtar från EUMETSAT är
  CC BY 4.0 och krediteras "© EUMETSAT 2026", EAQI-indexet för luftkvalitet
  är appens egen beräkning, och Valmyndighetens villkor finns ("fri att
  använda med Valmyndigheten angiven som källa").
- LICENSE och DATA_SOURCES.md beskrev TeleGeography-filerna som medskickade;
  nu står att de, och markhöjderna, inte följer med. De svenska
  ögonblicksbilderna från OpenStreetMap står med bland ODbL-datan.

### 2026-11-13 (README-bilderna och filmen tagna om med dagens HUD)
- En egen granskning visade att alla bilder i README, titelanimationen och
  cockpitklippet i filmen var tagna före 2026-11-12, med originalets
  sken av hemligstämplad satellitbild ("TOP SECRET // NOFORN", "KH11",
  omlopps- och passnummer). Appen visar sedan dess vad den visar, öppna
  data; nu gör bilderna det också. Alla är tagna om, och titelanimationen
  är gjord av dagens flygtagning med "for promotional purposes only" i
  bilden.
- Cockpitbilden visas utan väderpanelen från Open-Meteo, vars fria nivå
  bara gäller icke-kommersiellt bruk.
- Kraftsystemet står nu med rätt källa i README: flödena kommer från
  ENTSO-E, inte Svenska kraftnät, sedan 2026-11-11.

### 2026-11-12 (fornlämningar från Riksantikvarieämbetet)
- Nytt lager **Fornlämningar (Sverige)** (delningstoken `0c`) under
  Infrastructure, efter Skyddad natur: Riksantikvarieämbetets registrerade
  fornlämningar och övriga kulturhistoriska lämningar som prickar på marken,
  färgade efter antikvarisk bedömning (fornlämning, möjlig fornlämning,
  övrig kulturhistorisk lämning, ingen bedömning). Lagret visas under 12 km
  höjd och ritar de 1 500 närmast kartans mitt. Klick på en prick visar typ,
  bedömning, lämnings- och RAÄ-nummer, kommun och om den är bekräftad i
  fält; klick på kortet öppnar lämningen hos RAÄ.
- Källan är Kulturmiljöregistret (samma som Fornsök) via RAÄ:s
  INSPIRE-tjänst (OGC API Features), ingen nyckel. Enligt RAÄ:s
  produktbeskrivning (version 3, 2026-02-02) omfattas datan inte av
  upphovsrätt (public domain) och har inga åtkomstbegränsningar; källa och
  datum bör anges, vilket kortet och källförteckningen gör. Lägena kan
  avvika upp till 20 m, och informationen får inte användas för att
  planera markingrepp.
- Ingenting laddas ned i förväg: det finns cirka 840 000 lämningar. Servern
  frågar RAÄ bara om rutan i vyn, utvidgad till ett rutnät på 0,02 grader
  så att närliggande vyer delar svar, och sparar svaret ett halvt dygn.
  Högst 4 000 lämningar per fråga; en bredare vy än 0,15 grader frågar
  ingen. Efter ett fel lämnas RAÄ i fred i två minuter.
- Medvetet utelämnat: lämningarnas beskrivning och orientering
  (vägbeskrivning till platsen). De finns hos RAÄ, ett klick bort. Lagret
  visar samma lägen som RAÄ självt publicerar i Fornsök för alla.

### 2026-11-12 (Sveriges Radios kanaler ur radiolagret)
- Radiolagret (originalets, med stationer från Radio Browser) visar inte
  längre Sveriges Radios kanaler. De känns igen på att strömmen eller
  hemsidan ligger hos sr.se eller sverigesradio.se, eller på namnet.
  SR:s villkor (punkt 2) säger att andra får använda SR:s linjära kanaler
  bara med SR:s skriftliga godkännande, och vår app samlar andras kanaler.
  Alla andra stationer, även svenska kommersiella, visas som förut.
  Stadsdossiern länkar till ortens P4-kanal hos Sveriges Radio.

### 2026-11-12 (film, sjökablar och lokalradio efter en granskning av villkoren)
- Den långa filmen (1:43) är borttagen ur README: Googles regler för
  Map Tiles API tillåter reklamfilmer med Googles 3D-städer på högst 30
  sekunder, märkta "for promotional purposes only". Titelanimationen överst
  är 7 sekunder och har fått märkningen. Skälen står under Cesium ion i
  "Källor med oklara eller särskilda villkor".
- Originalets sjökabellager (TeleGeography) finns inte längre i den svenska
  versionen. Datafilerna är borttagna och lagret visas inte i Datalager;
  koden finns kvar så att sammanslagningar med originalet fungerar.
  TeleGeography säljer i dag den geokodade datan bakom sina kartor med
  årlig licens, och deras Creative Commons-licens (CC BY-SA 4.0) gäller
  kartbilder, länkar och skärmdumpar, inte GeoJSON-filerna. Ingen licens
  som tillåter att just de här filerna sprids vidare har gått att hitta.
- Stadsdossiern spelar inte längre P4 i appen. Knappen är nu en länk till
  ortens P4-kanal hos Sveriges Radio (alla 25 kanalsidor kontrollerade):
  enligt SR:s villkor punkt 2 får andra använda SR:s linjära kanaler bara
  med SR:s skriftliga godkännande. I Skåne och Västra Götaland väljs
  kanalen närmast orten.
- KOPPLA PÅ säger nu att varje nyckel hör till användarens eget konto hos
  leverantören, att användaren ansvarar för nyckeln, kvoter, avgifter och
  villkoren, och att publicering av bilder eller filmer kan kräva separat
  tillstånd.

### 2026-11-12 (skyddad natur: nationalparker och reservat)
- Nytt lager **Skyddad natur (Sverige)** (delningstoken `0d`) under
  Infrastructure, efter Valdistrikt 2026: Sveriges 31 nationalparker,
  6 019 gällande naturreservat och 52 kulturreservat som ytor på marken,
  mörkgröna, gröna respektive bruna. På hög höjd (vyn bredare än 3 grader)
  visas bara nationalparkerna; närmare in reservaten i vyn, högst 1 500
  närmast mitten. Klick på ett område visar kommun, areal och året beslutet
  vann laga kraft; klick på kortet öppnar området i Naturvårdsverkets
  kartjänst Skyddad natur.
- Källan är Naturvårdsregistret hos Naturvårdsverket, nedladdat som öppna data
  (CC0 enligt "Naturvårdsregistret – Beskrivning av öppna data", utgåva 1.2;
  Naturvårdsverket ber om "Källa: Naturvårdsverket", som kortet och
  källförteckningen anger). Bara beslut med status "Gällande" tas med:
  överklagade eller ännu inte gällande beslut kan ändras.
- Medvetet utelämnat: vattenskyddsområden, eftersom de tillsammans pekar ut
  dricksvattentäkterna, samt tillträdesförbud, biotopskydd, naturminnen och
  de andra små skyddsformerna.
- `scripts/build-protected-nature.mjs` körs för hand: läser Naturvårdsverkets
  shapefiler (ny läsare `scripts/lib/shapefile.mjs`), räknar om SWEREF 99 TM
  till WGS 84, förenklar gränserna med en 150-del av områdets storlek (5 till
  50 m) och stoppar om en kontur blir mindre än områdets registrerade areal.
  Ögonblicksbilden är 2,7 MB (1,1 MB packad).

### 2026-11-12 (valdistrikt: riksdagsvalet 2026)
- Nytt lager **Valdistrikt 2026 (Sverige)** (delningstoken `0e`) under
  Infrastructure, efter Kommuner och län: riksdagsvalet 2026 i alla 6 312
  valdistrikt, slutlig rösträkning, som ytor på marken färgade efter
  största parti eller, med knappen VALDELTAGANDE, efter valdeltagande på
  en neutral färgskala utan rött, så att inget område läses som sämre.
  Klick på ett distrikt visar kommun, antal räknade röster, valdeltagande
  och alla riksdagspartiers andelar, störst först, och övriga partier
  tillsammans.
- Källan är Valmyndighetens öppna data: valdistriktskartorna (från
  länsstyrelserna, i SWEREF 99 TM) och rösterna per distrikt. All data är
  fri att använda med Valmyndigheten angiven som källa, utan avtal eller
  avgift (val.se, "Om vår öppna data"). Ett distrikts röster är de som
  räknades där; sena förtidsröster räknas i kommunens uppsamlingsdistrikt,
  som saknar yta och inte visas.
- `scripts/build-election-districts.mjs` körs för hand: räknar om
  koordinaterna till WGS 84, förenklar gränserna (5 m i tätort till 40 m för
  stora landsbygdsdistrikt), kopplar ihop dem med rösterna och kontrollerar
  att varje distrikt ligger i sin kommun. Ögonblicksbilden är 3,8 MB.
- Lagret visas under 120 km höjd och läser bara distrikten i vyn, högst
  1 200 närmast mitten, så inget ritas för hela landet på en gång.

### 2026-11-12 (Lantmäteriets svar om spridningstillstånd)
- Lantmäteriet svarade att spridningstillstånd för Googles 3D-städer är
  Googles sak, inte den som använder datan. Svaret står under Cesium ion i
  "Källor med oklara eller särskilda villkor".

### 2026-11-12 (HUD:en säger vad den visar; statistikraderna kortare)
- HUD:ens banner säger nu "ÖPPNA DATA // SVERIGE // PUBLICERAT" i stället
  för originalets amerikanska sekretessmärkning, raden under den
  "GEV-SE · öppen källkod" i stället för påhittade satellitbeteckningar,
  och den blinkande punkten "LIVE" i stället för "REC". Undertiteln under
  loggan säger "ALLT HÄR ÄR OFFENTLIGT".
- Originalets omlopps- och passbeteckningar, bildkvalitetsmåtten GSD
  och NIIRS och satellitmåtten längs kanterna (COLL, ONA, BAND, BITS och
  LVL) visas inte. Koordinaterna, MGRS, höjden och solhöjden står kvar.
- I stadsdossierns flik STATISTIK står raden under varje värde nu på en
  rad ("2026 · Sverige 229,7 · plats 86 av 290"); att platsen räknas från
  det högsta värdet sägs en gång längst ner.

### 2026-11-12 (stadsdossierns flik STATISTIK)
- Ny flik STATISTIK i stadsdossiern med tolv nyckeltal från Kolada för
  kommunen: meritvärde åk 9 och elever per lärare (Skolverket), anmälda
  brott och våldsbrott per 100 000 invånare (BRÅ och SCB), medellivslängd
  för kvinnor och män (SCB), sjukpenningtal (Försäkringskassan),
  skuldsatta hos Kronofogden, nystartade företag (Tillväxtanalys),
  växthusgaser per invånare (Nationella emissionsdatabasen), andel skyddad
  natur (SCB) och gästnätter per invånare (Tillväxtverket).
- Varje tal visar senaste år som de flesta kommuner har, hela Sveriges
  värde och kommunens plats bland kommunerna räknat från högst. Placeringen
  är appens egen beräkning och står inte med Kolada som källa, som Koladas
  villkor kräver. Ett kort påpekande säger att brott räknas där de anmäls.
- Servern läser alla kommuners värden i ett anrop per dygn (tre sidor och
  ett för hela Sverige) och svarar varje ort ur samma tabell; fliken
  hämtar bara när den öppnas.
- Andel förnybar el valdes bort: bara ett 60-tal kommuner har värden, så
  en placering skulle vilseleda. Underkategorier av brott och statistik om
  flyktingar och utrikes födda är medvetet utelämnade.

### 2026-11-12 (fartygslagret: polisens och Kustbevakningens fartyg)
- Fartygslagret visar inte längre fartyg som anger AIS-typ 55 (polis och
  Kustbevakningen), varken som rad, i Kontakter eller med spår. Ett fartyg
  vars typ ännu inte har kommit visas tills dess. Sjöräddningens fartyg
  (typ 51) syns som förut.

### 2026-11-12 (Polisens regler för öppna data)
- Anropen till Polisen följer nu Polisens regler för öppna data: en
  User-Agent som namnger appen (`GodsEyeViewSverige/1.0` med länk till
  projektet), minst 10 sekunder mellan alla anrop till Polisen, 5 minuters
  paus efter ett fel (tidigare 1 minut för händelserna) och 30 minuter efter
  svaret 429. Efter ett 404-svar frågas den resursen aldrig igen.
- Reglerna står under "Källor med oklara eller särskilda villkor".

### 2026-11-11 (sjöväder från SMHI som tillval)
- Med `SEA_WEATHER_SOURCE=smhi` läser Sjöväder SMHI:s öppna
  havsobservationer (CC BY 4.0) i stället för Sjöfartsverkets ViVa: tre
  filer med alla stationers senaste dygn ger vattenståndet mot årets
  medelvattenstånd, vattentemperaturen och vågorna. Det är tre anrop per
  uppdatering i stället för ett per station.
- SMHI mäter ingen vind, så lagret färgar då stationerna efter vattenstånd
  och visar inte knappen VIND. Kortet, lagrets rad och Datakällor anger
  SMHI.
- Standard är fortfarande ViVa.
- `.env.example` beskriver nu kraftsystemets, flygets och sjövädrets
  källval som de är.

### 2026-11-11 (regeln för det som publiceras)
- Principen har fått två nivåer: appen får visa källor utan publicerad
  licens med källan angiven, medan bilder, filmer, inlägg och presentationer
  bara visar öppna data och källor vars villkor tillåter offentlig visning,
  med källangivelsen synlig. Hela villkoren läses före varje ny källa.

### 2026-11-11 (kraftsystemet från ENTSO-E: bara flödena)
- Kraftsystemet läser nu ENTSO-E som standard, ett dokumenterat gränssnitt
  med öppen licens för flödena. Svenska kraftnäts odokumenterade
  kontrollrumstjänst används bara med `POWER_GRID_SOURCE=svk`.
- Lagret visar bara flödena mellan elområdena och grannländerna, som
  ENTSO-E släpper fritt (CC BY 4.0). Produktion och förbrukning hämtas inte
  alls; de ingår inte i ENTSO-E:s fria data och läses bara med
  `ENTSOE_PRODUCTION=on`. Det sparar också åtta av de 36 anropen per
  uppdatering. Panelen KRAFT med dygnskurvan visas bara när produktionen
  får visas.
- Utan ENTSO-E-nyckel, eller om ENTSO-E avvisar den, säger lagret det och
  visar inget; det tar inte Svenska kraftnäts tjänst i stället.
- Kortet, lagrets rad, Datakällor och källtabellen anger ENTSO-E som källa;
  tidigare stod Svenska kraftnät överallt.
- En riktning som ENTSO-E skickar två gånger för samma kvart gör att
  förbindelsen lämnas bort i stället för att räknas dubbelt.
- Provat mot riktig data genom proxyn: alla 14 förbindelser, produktionen
  lika med Svenska kraftnäts, inga överlapp och inga luckor.

### 2026-11-11 (ENTSO-E i nyckelpanelen)
- ENTSO-E:s nyckel (`ENTSOE_SECURITY_TOKEN`) kan sparas i panelen KOPPLA PÅ
  (Markstation · leverantörsinställningar) som de andra nycklarna, med
  länk till var den skaffas. Pinokio-startaren skickar också med den.

### 2026-11-11 (flygtavlan över källangivelsen; Swedavias villkor)
- Flygtavlan slutar nu ovanför kartans källangivelse. Tidigare räckte den
  så långt ner att den täckte Google Maps- och Cesium-loggan, som enligt
  villkoren alltid ska synas.
- README:s bild av flygtavlan är tagen om, med loggorna synliga.
- Swedavias villkor är hittade och lästa; de står under "Källor med oklara
  eller särskilda villkor" i stället för att Swedavia saknar villkor.
  Open-Meteos villkor (vädret i cockpit) står där också.

### 2026-11-11 (tre README-bilder tagna om)
- Titelfilmen, cockpitbilden och bilden på kraftsystemet är tagna om i
  3D-läget med Googles 3D-städer, med Cesium-loggan, Google Maps-loggan
  och källangivelsen synliga. Flyget kommer från adsb.lol (ODbL), flygplan
  vars ägare bett om att inte visas är bortfiltrerade, och ingen flygrutt
  från adsb.lol eller adsbdb syns.

### 2026-11-11 (README-bilderna tillbaka)
- Sex av README:s bilder med Googles 3D-städer är tillbaka: Cesiums guide
  tillåter publicerade renderingar när källangivelserna syns, och det gör
  de i bilderna. Skälen står under Cesium ion i "Källor med oklara eller
  särskilda villkor".
- Tre bilder kommer inte tillbaka: filmen överst visar flygplanens
  anropssignaler från tiden då flyget kom från OpenSky, vars villkor kräver
  att de döljs vid publicering; cockpitbilden visar en flygrutt från
  adsbdb, som inte får publiceras utan tillstånd; bilden på kraftsystemet
  visar Esris satellitbild, vars villkor inte är lästa.

### 2026-11-11 (bilder utan Googles 3D-städer; rutter och OSM)
- README:s kartbilder och film är borttagna: sju visade Googles 3D-städer,
  som Cesium ions villkor för Googles innehåll inte tillåter i dokument,
  och en Esris satellitbild, vars villkor inte är lästa. Bilden med
  källorna är kvar. Nya bilder tas på OpenStreetMap-kartan.
- adsbdb:s flygrutter läses inte längre: ruttdatan får enligt adsbdb.com
  inte kopieras, publiceras eller läggas i andra databaser utan David J
  Taylors tillstånd. Rutter som sparats på disk tidigare raderas.
  `ADSBDB_ROUTES=on` tar tillbaka dem. Flygplanstyp och registrering
  läses som förut.
- OpenStreetMap-kartan visar "© OpenStreetMap contributors" på själva
  kartan, som OpenStreetMaps regler kräver; tidigare stod det bara under
  Datakällor.

### 2026-11-11 (öppna data först; flyg från adsb.lol)
- Ny inledande princip: källorna delas in i öppna data, offentliga utan
  publicerad licens och sådana som kräver tillstånd. Den sista gruppen
  används inte. OpenSky och TomTom hör dit.
- Flyglagret hämtar som standard flygplanen runt kartans mitt från
  adsb.lol (ODbL) och frågar aldrig OpenSky, inte heller efter spåret
  bakåt. `FLIGHTS_SOURCE=opensky` tar tillbaka originalets OpenSky.
  Täckningen över Sverige är kontrollerad genom appens egen proxy.
- Flygplan vars ägare bett om att inte visas (readsb-märkningen PIA eller
  LADD) tas bort ur adsb.lol:s svar. Svaret anger hur många som togs bort.
- Datakällor anger adsb.lol för flygen och OpenSky bara när det väljs.
- AISStreams, NASA FIRMS och Cesium ions villkor är lästa och står under
  "Källor med oklara eller särskilda villkor", liksom att skärmbilder med
  Googles 3D-städer är tveksamma enligt Cesium ions villkor.

### 2026-11-11 (OpenSkys villkor lästa)
- OpenSkys villkor är lästa i sin helhet och sammanfattade under "Källor
  med oklara eller särskilda villkor". Det som stod tidigare var för
  svagt: myndigheter omfattas bara efter undantag, användning av API:et i
  en levande app kräver skriftligt tillstånd även utan vinstsyfte, och
  offentlig visning kräver anonymiserade flygplan och citat av artikeln.
  Samma rättelse är gjord i Kom igång och README.
- Ingen kod är ändrad.

### 2026-11-11 (stadsdossiern: TomTom-köerna borttagna)
- Avsnittet "Köer runt staden" i dossierns flik Nu är borttaget, och
  `/api/city-transit` frågar inte längre TomTom, med eller utan nyckel.
  Skälet är TomToms villkor, som appen inte uppfyller (se "Källor med
  oklara eller särskilda villkor").
- Ersättaren är Trafikverkets TrafficFlow (CC0, samma nyckel som tåg och
  vägkameror). Den byggs tidigast när schemaversion 1.6 med normalflöde är
  i drift (planerad 2026-11-18) och täckningen är kontrollerad.
- Originalets trafiklager är orört: det använder TomTom bara när
  `TOMTOM_API_KEY` är satt.
- Testet för att kraftsystemets sparande stannar väntade en fast tid på
  att dagen skrevs till disk och föll när hela testsviten kördes under
  belastning. Det väntar nu tills läsningen är klar.
### 2026-11-11 (passets inställning heter vad den gör; TomToms villkor lästa)
- Inställningen "Filmisk ankomst" i besökspasset heter nu "Ortskort vid
  första besöket": den styr bara om ortskortet visas, sedan den
  automatiska inflygningen togs bort.
- TomToms villkor är lästa och sammanfattade under "Källor med oklara eller
  särskilda villkor", med det appen inte uppfyller.

### 2026-11-11 (kraftsystemet: rättelser efter andra kodgranskningen)
- Servern slutar fråga Svenska kraftnäts kontrollrum när ingen har frågat på
  en halvtimme. Förut fortsatte den spara dygnet var 15:e minut tills
  dev-servern stängdes, även med lagret avstängt. Veckodiagrammet får då
  luckor för tiden lagret varit av.
- Ett elområde utan import- eller exportvärde visas inte, i stället för att
  stå med 0 MW, och en saknad tidsstämpel visas inte som 01:00.
- En ritning som misslyckades loggas som ritfel och görs om vid nästa
  uppdatering. Ett avstängt lager bär inte kvar sitt senaste fel.
- ENTSO-E-reserven (avstängd tills nyckeln finns): en gräns eller zon som
  inte svarar blir en lucka i stället för att fälla hela uppdateringen, och
  en länk med en oläst riktning visas inte alls. Ett avvisat anrop läses
  inte längre som "inga data", ett tomt mätvärde är inte 0 MW, och
  produktion äldre än två timmar visas inte bredvid färska flöden.
- Kvar i reserven tills den kan provas mot riktiga data: luckor i ett
  enskilt kraftslag, överlappande serier och att källan ska anges som
  ENTSO-E i reservläget.

### 2026-11-11 (stadsdossierns panel: rättelser efter kodgranskning)
- En transportkälla som inte svarade visas inte som tom: när TomTom inte
  svarar står det inte längre "Inga köer just nu", utan trafiken nämns bland
  det som saknar svar, och ett nytt försök görs efter en minut.
- En vald sevärdhets bild länkar till sin sida på Wikimedia Commons, där
  upphovsperson och licens står.

### 2026-11-11 (flygplatsköer och VMA-banner: rättelser efter kodgranskning)
- Kötiderna i säkerhetskontrollen hämtas bara när flygplatsens terminaler
  ryms i bild. Förut räckte det att vyn låg inom 20 km från en flygplats,
  så varje vy över centrala Stockholm drog ett Swedavia-anrop var tredje
  minut mot dagskvoten.
- Kötider som är äldre än en kvart visas inte: varken ett reservsvar från
  Swedavia-proxyn eller etiketter som inte gått att förnya.
- Köerna och VMA-bannern läser om direkt när fliken visas igen, i stället
  för att vänta på nästa kamerarörelse eller nästa tvåminuterstakt.
- Ett VMA som inte längre kan bekräftas hos Krisinformation ligger kvar men
  säger när det senast bekräftades ("Uppdaterad 15:00").

### 2026-11-10 (stadsdossierns serverdelar, andra rundan; bildkällor och villkor)
- Paus efter fel: ortsfakta, norrskensutsikten (NOAA och SMHI) och
  sevärdheterna (Wikidata) lämnar källan i fred i 1 minut efter en
  misslyckad hämtning. Kp-prognosen hämtas en gång för alla som väntar.
- Kolada-reserven för valresultat visar ett val: ett parti som inte ställde
  upp senaste valåret får inte med sin äldre andel.
- Sevärdheterna hämtas närmast först, så en tät ort inte får ett
  godtyckligt urval.
- Strax efter midnatt läses även gårdagens flyglista (högst var 30:e minut),
  så ett flyg som försenats över midnatt inte försvinner 00:00. Går listan
  inte att läsa visas dagens flyg ändå.
- Foto och vapen länkar till sin sida på Wikimedia Commons, i panelen och på
  ortskortet, där upphovsperson och licens står.
- Villkoren för TomTom, Valmyndigheten och Wikimedia Commons står under
  "Källor med oklara eller särskilda villkor".

### 2026-11-10 (stadsdossierns serverdelar: rättelser efter kodgranskning)
- Försenade tåg försvinner inte längre tio minuter efter sin annonserade
  tid: frågan till Trafikverket tar med tåg som fortfarande väntas, och
  hoppar över dem som redan har gått.
- De svenska delar som använder en nyckel (transport och flyg, Trafikverket,
  fartkameror, kollektivtrafikstörningar, ENTSO-E) svarar bara appens egen
  sida. En annan webbsida i samma webbläsare kan inte längre förbruka
  nycklarna. Transportdelen svarar dessutom bara för platser i Sverige.
- Flyg och kötider som är äldre än en kvart visas inte som aktuella när
  Swedavia inte svarar eller dagskvoten är slut.
- Valresultatet från val.se hämtas med tidsgräns (60 s) och storleksgräns,
  så en långsam val.se inte hänger varje ort. En sparad tabell som inte
  täcker hela landet litas inte på och sparas inte.
- En misslyckad hämtning från Wikipedia försöks igen efter tio minuter i
  stället för ett dygn.
- Saknade värden läses inte som 0: valdeltagande, tätortens folkmängd, Kp i
  norrskensutsikten och molnighet (förut "klar himmel").
- En tom stationslista från Trafikverket sparas inte i ett dygn.
- Norrskensutsikten visar nattens starkaste stormnivå, inte den första.

### 2026-11-10 (stadsdossiern: ortskort vid sidan i stället för skylt mitt i bilden)
- Första besöket i en ort visar ett kort till vänster om kartan i stället
  för skylten mitt i bilden: ortens foto och vapen, "Ny stämpel i passet",
  invånare, grundad och höjd, och knappen "Flyg in och läs mer". Orten syns
  hela tiden bakom kortet.
- Kortet ligger kvar tills man stänger det, trycker på knappen eller lämnar
  orten (förut 12 sekunder). Inget rör sig förrän knappen trycks; då glider
  kameran in, stadsdossiern öppnas och kortet lämnar plats.
- Kortets rörelser stängs av för den som har bett om minskad rörelse i
  systemet. Inställningen "Filmisk ankomst" styr om kortet visas.

### 2026-11-10 (stadsdossiern: ingen automatisk inflygning, nuläget bara när det visas)
- Första besöket i en ort flyger inte längre in av sig självt. Namnskylten
  visas med knappen "Flyg in och läs mer"; först när den trycks glider
  kameran in till en långsam cirkel runt orten (i stället för det tidigare
  hårda klippet) och stadsdossiern öppnas. Skylten ligger kvar i 12 sekunder.
  Inställningen "Filmisk ankomst" styr nu om skylten visas. Det här är en
  första version; utseendet är inte bestämt.
- Nuläget (väder, luft, polis, trafik, norrsken, fartkameror och
  krisinformation) hämtas bara när stadsdossiern är öppen på fliken NU.
  Förut hämtades alla sju flödena för varje ort kameran stannade över, även
  med panelen stängd, vilket också gav anrop mot TomTom, Swedavia och
  Trafikverket.
- En del av nuläget som inte svarar nämns ("Inget svar från: Polisen,
  Krisinformation") i stället för att bara saknas, och ett nytt försök görs
  efter en minut.

### 2026-11-10 (norrsken: rättelser efter kodgranskning)
- Lagerraden visar vilken tid prognosen gäller ("Prognos för 23:11", med
  datum när den inte är från i dag), och lagret märks som inaktuellt när
  prognostiden ligger mer än en timme bakåt. Förut kunde en gammal oval
  visas som chansen den närmaste halvtimmen om NOAA slutade förnya filen.
- Kp-raden säger vilka timmar värdet är från ("Kp-index 2,3 från 19:00"):
  Kp är ett tretimmarsvärde och kan vara flera timmar äldre än prognosen.
- En ritning som misslyckades loggas som ritfel och görs om vid nästa
  uppdatering. Ett nytt Kp-värde når raden även när prognostiden är
  densamma, och en fil utan tidsangivelse ritas om varje gång i stället för
  att frysa. Ett avstängt lager bär inte kvar sitt senaste fel.
- Proxyn lämnar NOAA i fred i 1 minut efter en misslyckad hämtning och
  svarar under tiden med den senaste prognosen, märkt X-Data-Stale (eller
  502 om ingen finns). Loggraden och cachen skrivs en gång per hämtning.

### 2026-11-10 (luftkvalitet: rättelser efter kodgranskning)
- EAQI räknas med de gränser EEA anger i dag (airindex.eea.europa.eu, läst
  2026-11-10), i µg/m³: PM2.5 5/15/50/90/140, PM10 15/45/120/195/270, NO2
  10/25/60/100/150 och O3 60/100/120/160/180. Koden hade de äldre gränserna,
  som gav för låg nivå för kvävedioxid och för hög för partiklar. Det gäller
  även stadsdossiern. Svaveldioxid, indexets femte ämne, läses inte.
- När ett av näten (SMHI eller Kanada) inte svarar visas det andra nätets
  stationer tillsammans med ett fel som namnger det som saknas. Förut
  försvann de svenska stationerna utan att något syntes.
- Källraden säger "Varje timme" i stället för "Var 20:e minut": värdena är
  timvärden och var vid kontrollen en till tre timmar gamla. Proxyn hämtar
  därför högst var 30:e minut.
- Proxyn lämnar SMHI i fred i 1 minut efter en misslyckad hämtning och
  svarar under tiden med de senaste stationerna, märkta X-Data-Stale (eller
  502 om inga finns). Loggraden och cachen skrivs en gång per hämtning.
- Förfrågningar som kommer samtidigt strax efter start väntar på att listan
  över mätserier har lästs från disk, i stället för att starta en ny, tung
  kartläggning hos SMHI.
- Kortet skriver mätvärdena med appens talformat ("PM10 109,2 µg/m³").

### 2026-11-10 (sjöväder: rättelser efter kodgranskning; SMHI-hämtning)
- Vattenstånd jämförs bara när nollpunkten är densamma. ViVa anger tre
  referenser: medelvattenyta (58 stationer vid kontrollen), sjökortsnivå
  (10) och RH 2000 (6). Kortet skrev förut "mot medelvattenstånd" för alla,
  och Vänerns stationer såg ut att ha mycket högt vatten. Nu namnger kortet
  referensen ("+48 cm mot sjökortsnivå"), och bara stationer mot medelvatten
  färgas, räknas i teckenförklaringen och får värdet utskrivet i
  vattenståndsläget.
- Ett mätvärde som är äldre än 3 timmar räknas inte som aktuellt väder,
  även om stationens andra givare är färska. Kortet visar datum när
  mätningen inte är från i dag.
- Proxyn lämnar ViVa i fred i 5 minuter efter en runda där ingen station
  svarade (en runda är ett anrop per station) och svarar under tiden med de
  senaste stationerna, märkta X-Data-Stale (eller 502 om inga finns).
  Loggraden och cachen skrivs en gång per runda.
- En station som inte svarar en runda behåller sina senaste värden så länge
  de är aktuella, i stället för att försvinna från kartan i tio minuter.
- En ritning som misslyckades loggas som ritfel och görs om vid nästa
  uppdatering. Ett avstängt lager bär inte kvar sitt senaste fel. Det öppna
  kortet följer de nyaste värdena även när punkterna inte ritas om.
- Vattenföring: proxyn frågar först SMHI när datat senast ändrades och
  laddar bara ner när det är nytt (dock minst en gång i timmen), enligt
  SMHI:s riktlinje att inte hämta samma data flera gånger.

### 2026-11-10 (vattenföring: rättelser efter kodgranskning)
- Ett prov utan värde eller tid räknas inte längre som 0 m³/s. Förut gav
  ett saknat sista värde "0 m³/s, sjunker 12,5 m³/s". SMHI skriver null när
  en station saknar data.
- Kortet skiljer på huvudavrinningsområdets namn och stationens egen yta:
  "Helge Å · 1,8 km² uppströms stationen" i stället för "Helge Å ·
  avrinningsområde 2 km²". Ytor under 10 km² visas med en decimal, och
  stationer utan områdesnamn visar ytan ensam.
- Texterna säger vad som visas: senast publicerade flöde, inte "senaste
  kvartens". Vid kontrollen 2026-11-10 kom timmens fyra kvartsvärden mellan
  21:30 och 21:37, så värdena var mellan en halv och en och en halv timme
  gamla. Trenden skrivs "sedan 20:15" i stället för "senaste timmen", och
  källraden säger "Kvartsvärden, publiceras med fördröjning".
- Kortet visar datum när värdet inte är från i dag, SMHI:s kvalitetskod
  ("Okontrollerat värde", "Grovt kontrollerat värde") och stationens ägare
  när det inte är SMHI. Lagret märks som inaktuellt när även det nyaste
  värdet är äldre än 3 timmar.
- Proxyn lämnar SMHI i fred i 1 minut efter en misslyckad hämtning och
  svarar under tiden med de senaste stationerna, märkta X-Data-Stale (eller
  502 om inga finns). Loggraden och cachen skrivs en gång per hämtning.
- En ritning som misslyckades loggas som ritfel och görs om vid nästa
  uppdatering. Ett avstängt lager bär inte kvar sitt senaste fel.
- Texten för när en station mätte delas nu av strålning och vattenföring
  (`src/layers/measuredWhen.js`).
- SMHI:s villkor och riktlinjer står under "Källor med oklara eller
  särskilda villkor". Vattenföringen kommer från SMHI:s dokumenterade API
  för kvartsvärden; realtidsfilerna med tim- och dygnsvärden är en
  avgiftsbelagd tjänst och används inte.

### 2026-11-10 (strålning: rättelser efter kodgranskning)
- Kortet visar datum och klockslag när en station inte har mätt i dag, i
  stället för bara klockslag. En station i service som senast mätte för
  68 timmar sedan såg förut ut att ha mätt i dag.
- Proxyn lämnar Strålsäkerhetsmyndigheten i fred i 1 minut efter en
  misslyckad hämtning och svarar under tiden med de senaste stationerna,
  märkta `X-Data-Stale` (eller 502 om inga finns). Loggraden och cachen
  skrivs en gång per hämtning.
- En ritning som misslyckades loggas som ritfel, inte hämtfel, och görs om
  vid nästa uppdatering i stället för att vänta på nästa timvärde. Ett
  avstängt lager bär inte kvar sitt senaste fel. Kortet och tiden för
  senaste uppdatering följer lagrets egen klocka.
- En station helt utan mätvärde räknas som i service, i stället för att
  visas med 0,00 µSv/h.

### 2026-11-10 (elpris: rättelser efter kodgranskning)
- Ett elområde vars dagsfil inte går att hämta behåller de priser det hade,
  medan de andra uppdateras. Förut fällde en enda misslyckad fil av åtta
  hela svaret. Ett svar där någon fil saknades frågas om efter 5 minuter i
  stället för 15.
- Priserna sparas per datum. Efter midnatt är gårdagens "i morgon" dagens
  priser även när Elpriset just nu inte svarar; förut låg gårdagens priser
  kvar under "I dag" i upp till sex timmar, utan pris "nu".
- Proxyn lämnar Elpriset just nu i fred i 5 minuter efter en hämtning där
  inget gick att läsa, och svarar under tiden med de senaste priserna,
  märkta `X-Data-Stale`. Loggraden skrivs en gång per hämtning.
- "I morgon" räknas som nästa kalenderdag i stället för 24 timmar framåt,
  som blev fel en timme per år vid vardera omställningen mellan sommar-
  och vintertid.
- Ett ritfel loggas som ritfel, inte hämtfel, och ritas om en minut senare.
  Ett avstängt lager bär inte kvar sitt senaste fel. Priset "nu", färgen
  och kortet följer lagrets egen klocka.

### 2026-11-10 (kollektivtrafikstörningar: rättelser efter kodgranskning)
- Störningar som hämtats medan en operatörs hållplatslista laddas ned
  sparas och placeras ut när listan finns, utan att Trafiklab tillfrågas
  igen. Förut frågades alla 16 operatörer varje minut tills listan fanns,
  vilket kunde tömma nyckelns månadskvot (30 000 anrop) på drygt ett dygn
  med lagret påslaget.
- När alla operatörer misslyckas (till exempel med slut kvot) lämnas
  Trafiklab i fred en kvart och den senaste listan visas, märkt som
  gammal. En operatör som misslyckas ensam behåller sina senaste
  störningar i upp till två timmar, i stället för att tappa dem.
- Hållplatslistorna förnyas var fjortonde dag i stället för var sjunde: 16
  operatörer en gång i veckan behövde cirka 69 nedladdningar i månaden,
  medan gratisnivån (Bronze) tillåter 50; nu högst cirka 48.
- En avstängd hiss, rulltrappa eller entré räknas som övrig störning, inte
  som stängd hållplats; stationen trafikeras som vanligt (8 av dagens 396
  störningar). "Trafikeras ej", "trafikerar ej" och "stannar ej" räknas som
  stängd hållplats, som varianterna med "inte".
- Lagret ritar inte om de cirka 460 prickarna varannan minut när svaret är
  detsamma (proxyn svarar likadant en kvart), men korten läser alltid de
  senaste texterna. Mätt i förhandsvisningen: en oförändrad uppdatering tar
  cirka 4 ms. Ett ritfel loggas som ritfel och görs om; ett avstängt lager
  bär inte kvar sitt senaste fel; tiden följer lagrets egen klocka.

### 2026-11-10 (genomgång av alla svenska källors villkor)
- Alla svenska källor är genomgångna. Avsnittet i Avgränsningar heter nu
  **Källor med oklara eller särskilda villkor** och listar strålning,
  sjöväder, SR:s trafikmeddelanden, elpris, Swedavia, Kolada och OpenSky
  utöver kraftsystemet, med vad som gäller för var och en.
- **SR:s trafikmeddelanden** följer SR:s API-villkor: kortet visar hela
  meddelandet som SR publicerat det (förut kortades det till fyra rader),
  anger Sveriges Radio och öppnar sverigesradio.se/trafik vid klick på
  kortet, med text på alla 12 språk.
- **Kolada** anges som "Kolada" i dossiern, som Kolada ber om, i stället för
  "Kolada (RKA)".
- Licensraderna under ⓘ: elpriset säger "Fri att använda enligt Elpriset
  just nu; priserna kommer från Nord Pool via ENTSO-E", SR:s trafik nämner
  SR:s API-villkor, och sjövädret säger "Ingen angiven licens; källan anges".
  DATA_SOURCES.md har samma uppgifter.

### 2026-11-10 (egna nycklar och källornas villkor)
- README, Kom igång och avsnittet **Avgränsningar och säkerhet** säger nu
  rakt ut att varje användare skaffar egna nycklar och att källornas
  villkor gäller; koden är fri (MIT), datan inte alltid. OpenSky (flyg) får
  bara användas icke-kommersiellt och ska anges som källa vid offentlig
  användning.
- OpenSky står i nyckeltabellen och bland de valfria nycklarna i Kom igång.
- Ny punkt i Avgränsningar: varje ny källa prövas (gränssnitt, licens,
  dataägarens godkännande, villkor och vad den tillför helheten) innan den
  byggs in, och utfallet skrivs in där.

### 2026-11-10 (kraftsystemet: reserv från ENTSO-E)
- Kraftsystemets adresser (`/api/power-grid`, `/day`, `/week`) kan läsas
  från ENTSO-E:s transparensplattform i stället för Svenska kraftnäts
  kontrollrum. Det är avstängt från början, och kontrollrummet är kvar som
  standard. Reserven slås på med
  `POWER_GRID_SOURCE=entsoe` och en gratis nyckel i `ENTSOE_SECURITY_TOKEN`
  (stöds bara via `.env` än så länge, inte under KOPPLA PÅ).
- Svaren har samma form som kontrollrummets, så lagret och KRAFT-panelen
  fungerar som förut: fysiska flöden på de 14 förbindelserna (båda
  riktningarna), produktion per kraftslag och förbrukning summerade över
  SE1–SE4, och veckan direkt från ENTSO-E i stället för sparade dagar.
  Svaret bär `source: "entsoe"`.
- En uppdatering är 36 förfrågningar (ENTSO-E tillåter 400 i minuten per
  nyckel) och sparas en kvart. Efter ett fel lämnas ENTSO-E i fred i 1
  minut, och en avvisad nyckel skickas inte om. Nyckeln skickas bara till
  ENTSO-E och syns aldrig i svar eller loggar.

### 2026-11-10 (avgränsningar och säkerhet)
- Nytt avsnitt **Avgränsningar och säkerhet** överst i den här filen. Det
  samlar gränserna som tidigare låg utspridda i loggen (inga personer, inga
  polisfordon, bara butiker, ingen insamling från webbsidor, nycklar) och
  nämner de två svenska källor som då saknade publicerad licens (Svenska
  kraftnäts kontrollrum och Strålsäkerhetsmyndigheten).
- Skälet är frågan om vad en sammanställning av öppna källor blir, som
  kom upp i en kommentar på LinkedIn.

### 2026-11-10 (SR trafik: rättelser efter kodgranskning)
- Kortet läser alltid den senaste texten från SR. Förut bytte lagret ut
  sina rader bara när ett meddelandes id, prioritet eller skapandetid
  ändrades, så en omskriven rubrik, beskrivning eller plats visades
  först när något annat i listan ändrades. Prickarna ritas om bara när
  någon av dem skulle se annorlunda ut (plats, prioritet, kategori).
- Proxyn lämnar SR i fred i 1 minut efter en misslyckad hämtning och
  svarar under tiden med den senaste listan, märkt `X-Data-Stale` (eller
  502 om ingen finns). Loggraden och cachen skrivs en gång per hämtning.
- En ritning som misslyckades loggas som ritfel, inte hämtfel, och görs
  om vid nästa uppdatering. Ett avstängt lager bär inte kvar sitt senaste
  fel. Tiden för senaste uppdatering följer lagrets egen klocka.

### 2026-11-10 (väglag: rättelser efter kodgranskning)
- Kartan ändras på plats i stället för att alla linjer och prickar tas
  bort och ritas om så fort något ändras: nya rader läggs till, de som
  försvunnit tas bort, och en rad ritas om bara om dess typ, allvarlighet
  eller geometri ändrats. Mätt i förhandsvisningen med dagens data (818
  sträckor, 2 905 händelser, cirka 2 800 ritade): en uppdatering med 2
  nya händelser låste sidan i cirka 0,2–0,3 s och gör det nu i cirka
  0,03–0,07 s, vilket är tiden för att tolka svaret. Knapparna rör bara
  sina egna rader: normalt väglag på från cirka 0,29 till 0,09 s, av
  från 0,18 till 0,04 s; mindre händelser på från 0,18 till 0,07 s, av
  från 0,28 till 0,12 s. Första ritningen tar lika lång tid som förut.
- Kortet läser alltid den senaste texten från Trafikverket. Förut
  behöll lagret en händelses gamla text, tid och plats tills något annat
  i listan ändrades.
- Händelser av typen "Väglag" (t.ex. blixthalka) och trafikmeddelandet
  "Brand i fordon" räknas som hinder (orange) i stället för grått.
- En vald rad som lämnar kartan, för att den är över eller för att en
  knapp dolt den, tappar sitt kort.
- En ritning som misslyckades loggas som ritfel, inte hämtfel, och görs
  om från början vid nästa uppdatering. Ett avstängt lager bär inte kvar
  sitt senaste fel. Tiden för senaste uppdatering följer lagrets egen
  klocka. Kommentaren om lagrets delningskod är rättad (0j, inte 9).

### 2026-11-10 (vägväder och Trafikverkets proxy: rättelser efter kodgranskning)
- Den gemensamma proxyn för Trafikverket (vägväder och väglag) lämnar
  Trafikverket i fred i 1 minut efter en misslyckad hämtning och svarar
  under tiden med den senaste ögonblicksbilden, märkt `X-Data-Stale`
  (eller 502 om ingen finns). En avvisad nyckel skickas inte om vid
  varje fråga; svaret under pausen säger fortfarande att nyckeln
  avvisades. Loggraden och cachen skrivs en gång per hämtning.
- En vägväderstation vars mätning passerar en timme ritas blekt även när
  datan står still, som under ett avbrott hos Trafikverket. Förut
  räknades blekningen bara om när mätvärdena ändrades.
- En ritning som misslyckades loggas som ritfel, inte hämtfel, och görs
  om vid nästa uppdatering. Ett avstängt lager bär inte kvar sitt senaste
  fel. Blekningen och tiden för senaste uppdatering följer lagrets egen
  klocka.

### 2026-11-10 (SMHI-varningar och krisinformation: rättelser efter kodgranskning)
- Bara en nyhet som Krisinformation märkt med Sverige ritas som "Gäller
  hela Sverige". En nyhet om utlandet, om ett område som ortsregistret
  inte känner, eller helt utan område ritas fortfarande mitt i landet,
  men kortet visar det område nyheten anger, eller "Krisinformation
  anger ingen plats" (ny text på alla 12 språk).
- Nyheter som varken publicerats eller uppdaterats på tre dygn släpps av
  proxyn: `/v3/news?days=3` svarar även med äldre (i dag en 92 timmar
  gammal nyhet om ett oväder som redan passerat). VMA berörs inte.
- När Krisinformation inte svarar behålls den senaste krislistan i högst
  1 timme, i stället för utan tidsgräns, så att ett VMA som upphört inte
  ligger kvar på kartan.
- Proxyn lämnar SMHI och Krisinformation i fred i 1 minut efter en
  misslyckad hämtning och svarar under tiden med den senaste
  ögonblicksbilden, märkt `X-Data-Stale` (eller 502 om ingen finns).
  Loggraden och cachen skrivs en gång per hämtning.
- En ritning som misslyckades loggas som ritfel, inte hämtfel, och görs
  om vid nästa uppdatering. Ett avstängt lager bär inte kvar sitt senaste
  fel. Tiden för senaste uppdatering följer lagrets egen klocka.

### 2026-11-10 (SMHI-väder: rättelser efter kodgranskning)
- Lagret ritar om när en stations vind, byar eller nederbörd ändras, inte
  bara temperaturen eller mättiden. Förut kunde vind som kom tillbaka efter
  en misslyckad hämtning saknas i upp till en timme (grå prickar i
  vindläget, kort utan vind).
- Proxyn lämnar SMHI i fred i 1 minut efter en misslyckad hämtning och
  svarar under tiden med de senaste mätningarna, märkta `X-Data-Stale`
  (eller 502 om inga finns). Ett svar där vind-, by- eller
  nederbördsfilen saknades sparas 1 minut i stället för 10. Loggraden och
  cachen skrivs en gång per hämtning.
- En ritning som misslyckades loggas som ritfel, inte hämtfel, och görs
  om vid nästa uppdatering. Ett avstängt lager bär inte kvar sitt senaste
  fel. Prognosens halvtimmesgräns följer lagrets egen klocka.
- Symbolen för närmaste dygnet är den första i prognosen (vädret nu), som
  kommentaren i koden sade; förut togs den från mitten av dygnet, kl. 06
  nästa morgon om man klickade kl. 18. Dagarna har kvar middagens symbol.
- Prognosen sammanfattas med en enda datumformaterare i stället för en ny
  per tidssteg (cirka 100 per prognos).

### 2026-11-10 (polishändelser: rättelser efter kodgranskning; dev-servern)
- Kategorierna läser "rån" som ett eget ord: "Trafikolycka, smitning
  från" är trafik och "Olaga intrång" stöld och skadegörelse, inte våld
  och hot (8 av 500 notiser i dagens lista hade fel färg). "Mordbrand"
  och "Sjukdom/olycksfall" räknas till bränder och olyckor; "Farligt
  föremål, misstänkt", "Detonation" och "Bombhot" till våld och hot.
- Proxyn lämnar Polisen i fred i 1 minut efter en misslyckad hämtning
  och svarar under tiden med den senaste listan, märkt `X-Data-Stale`
  (eller 502 om ingen finns). Loggraden och cachen skrivs en gång per
  hämtning, inte en gång per väntande fråga.
- En ritning som misslyckades loggas som ritfel, inte hämtfel. Ett
  avstängt lager bär inte kvar sitt senaste fel. Tidsfönstret och de
  ljusa prickarna för färska notiser följer lagrets egen klocka.
- En tid utan tidszon läses som svensk tid, sommar eller vinter, i
  stället för alltid vintertid. En koordinat med en tom halva släpps i
  stället för att bli 0. Kortets rubrik slutar inte på " · " när
  notisen saknar ort.
- Dev-servern bevakar inte längre halvfärdiga nedladdningar
  (`*.crdownload`, `*.part`, `*.tmp`). En nedladdning som webbläsaren
  höll låst i projektmappen fick bevakningen att krascha med EBUSY och
  stängde servern; provat med en låst fil efter rättningen.

### 2026-11-10 (blixtnedslag: rättelser efter kodgranskning)
- Prickarna ändras på plats varje minut i stället för att alla tas bort
  och ritas om: nya nedslag läggs till, de som passerat en timme tas
  bort, och bara de som bytt åldersklass får ny färg. Mätt i
  förhandsvisningen med en minuts normal omsättning: 2 000 nedslag gick
  från cirka 0,1–0,2 s hack till under 0,01 s, 5 000 från cirka 0,3–0,4 s
  till cirka 0,02 s och 20 000 från cirka 1,2–2,5 s till cirka 0,1 s.
  Första ritningen, när lagret slås på, tar lika lång tid som förut.
- Proxyn lämnar DMI i fred i 1 minut efter en misslyckad hämtning och
  svarar under tiden med den senaste listan, märkt `X-Data-Stale` (eller
  502 om ingen finns). Loggraden om en lyckad hämtning skrivs en gång per
  hämtning, inte en gång per väntande fråga.
- Ett nedslag utan angiven toppström får ingen rad om ström på kortet, i
  stället för "0 kA toppström". Ett nedslag utan koordinater släpps, i
  stället för att hamna på longitud 0.
- En ritning som misslyckades loggas som ritfel, inte hämtfel, och görs
  om från början vid nästa omgång i stället för att vänta en minut.
- Ett valt nedslag som passerar en timme tappar sitt kort samtidigt som
  pricken, inte upp till ett par minuter senare.
- Ett avstängt lager bär inte kvar sitt senaste fel. En geoid som inte
  gick att ladda efterfrågas igen nästa gång lagret slås på. Kortet säger
  "1 sensor" i stället för "1 sensorer", på alla 12 språk. Tiden för
  senaste uppdatering följer samma klocka som resten av lagret.

### 2026-11-10 (fartkameror: rättelser efter kodgranskning)
- En kameraplats utan känd riktning ritas som en prick utan pil, och
  kortet säger ingenting om riktning. Det gäller både platser som saknar
  riktning och platser där Trafikverket anger 0 grader, vilket oftast står
  för ingen riktning alls. Förut ritades de som en pil rakt norrut. I dag
  är det 45 av 2 825 platser. Priset är att de få platser som verkligen
  pekar rakt norrut också blir prickar. Förklaringen har fått en egen rad
  för prickarna, på alla 12 språk.
- Länet läses ur alla värden i Trafikverkets lista, inte bara det första,
  och serverloggen räknar de länsnummer som inte gick att läsa. Loggen
  visar att Trafikverket självt skickar länsnummer 0 för 360 platser. De
  saknar därför fortfarande län på kortet.
- Proxyn lämnar Trafikverket i fred i 5 minuter efter en misslyckad
  hämtning och svarar under tiden med den senaste listan, märkt
  `X-Data-Stale` (eller 502 om ingen finns). Ett tomt svar räknas som en
  misslyckad hämtning i stället för att sparas ett dygn.
- En trasig koordinat ("-", "1.2.3") släpps inte igenom. En plats som
  kommer två gånger ritas en gång, och en ritning som misslyckades görs om
  vid nästa omgång.
- En halv position (`?lat=59` utan `lon`) besvaras med 400 i stället för
  200 med noll kameror.
- Vägnamn klipps vid 40 tecken i stället för 12, så Saltsjöbadsleden
  står utskrivet.
- Ett nytt namn, en ny väg eller ett nytt län på en plats når kortet utan
  omladdning. Loggraden om en lyckad hämtning skrivs en gång per hämtning,
  inte en gång per väntande fråga.
- Ett valt kort släpps när vyn zoomas ut bortom 400 km, där markörerna
  ändå är dolda. Stadsdossierns "visa kamera" väntar upp till 35 sekunder
  på lagrets första läsning i stället för 5, och ger upp direkt om
  läsningen misslyckades. Ett avstängt lager bär inte kvar sitt senaste
  fel.

### 2026-11-10 (brandstationer: rättelser efter kodgranskning)
- Ett klick på ett kort är aldrig ett klick på marken. Förut räknades
  bara kort som ledde till en sida som klickbara, och bara lagrets egna:
  ett klick på brandstationens kort avmarkerade stationen, och ett klick
  på ett annat lagers kort avmarkerade eller valde det som låg bakom.
  Rättat i de 17 lager som bara kände sina egna kort: brandstationer,
  fartkameror, blixtnedslag, elpris, strålning, vattenföring, vägväder,
  sjöväder, SMHI-väder, SR trafik, kollektivtrafikstörningar,
  polishändelser, vägläge, SMHI-varningar och krisinformation, samt
  originalets drönarzoner, brandområden och GhostMaps. Kort med länk
  öppnar sidan som förut; kort utan länk gör ingenting.
- Brandstationernas proxy lämnar MCF i fred i 5 minuter efter en
  misslyckad hämtning och svarar under tiden med den senaste listan (eller
  502 om ingen finns), som polisstationerna och skyddsrummen.
- En avklippt lista släpps inte igenom: en full sida (1 000 rader) eller
  en länk till nästa sida räknas som avklippt även när svaret saknar
  antal.
- Kortets rubrik bär ortsnamnet bara när stationen ligger inom 5 km från
  centralorten, annars står det bara BRANDSTATION. Raden "X km från Y"
  finns kvar. Förut kunde en station sex mil från Kiruna heta
  BRANDSTATION · KIRUNA.

### 2026-11-10 (markhöjder: rättelser efter kodgranskning)
- Höjderna syns efter varje svar, inte först när hela omgången är klar.
  De punkter som fått höjd (64 platser per fråga) flyttas på plats med den
  gemensamma hjälpen `src/layers/liftEntities.js`; lagret ritas inte om.
  Uppmätt på fartkamerorna (2 825 punkter, första besöket): första
  höjderna efter 0,6 s i stället för 44 s, 45 frågor som förut, och ingen
  paus över 50 ms vid något lyft (förut en omritning på cirka 0,2 s).
  Gäller 15 lager; kraftsystemet har ett par dussin platser i ett enda
  svar och ritar om som förut.
- Höjder som webbläsaren redan sparat ligger på plats före första
  ritningen. Ett påslag ritar en gång i stället för två och frågar
  ingenting; av och på under samma besök ritar inte om något.
- Skyddsrum: raderna i en ny vy frågas före det som var kvar av den gamla,
  och rader som lämnat vyn frågas inte alls.
- Ett fel mitt i en omgång behåller det som redan hämtats. Efter ett fel
  frågas ingenting, inte heller nya rader, förrän väntetiden gått ut (2
  minuter, fördubblas upp till 30).
- Webbläsarens lager kastar den plats som använts minst nyligen, inte den
  äldst skrivna. Skyddsrummen, vars rader kommer och går, har ett eget
  lager (10 000 platser) och kan inte tränga ut de fasta lagrens höjder
  (20 000 platser).
- Rader som försvunnit glöms i minnet (platsens höjd finns kvar till de
  kommer tillbaka), och en rad som flyttas under samma id frågas om.
- Smått: `place()` är klar när dess rader är inne, även med en fråga
  redan ute; ett fel i lagrets egen ritning loggas inte som ett
  misslyckat uppslag; en avbruten fråga lämnar sin tur vidare; höjder som
  en annan flik sparat tas över i stället för att skrivas över.
- Inte kontrollerat: terrängvägens gräns på 90 frågor per minut delas med
  CCTV och markplan. Markhöjderna tar högst 60 per minut, men summan är
  inte uppmätt.

### 2026-11-10 (omritning under samma id når kartan)
- När ett lager ritade om sina punkter under oförändrade id (nya
  markhöjder, ny färg) fick Cesium aldrig veta det: en borttagning och ett
  tillägg under samma id inom en och samma paus av händelserna tar ut
  varandra, så kartan fortsatte rita de gamla punkterna. Markhöjderna
  hämtades alltså men syntes inte. Den gemensamma hjälpen
  `src/layers/redrawEntities.js` tar bort det gamla innan händelserna
  pausas och används nu på alla 20 ställen där de svenska lagren ritar om
  (19 lager och stadsdossiern). Kraftsystemet har redan egna id per
  omritning och är orört.
- Kostnad: omritningen når nu kartan på riktigt. På det största lagret
  (2 825 fartkameror) tar den en engångspaus på ungefär 0,2 sekunder när
  höjderna kommer; att slå av och på ett lager ritar inte om något.
- Kraftsystemets kort: flödena och produktionsraden kan vara från olika
  kvartar. Då står båda tiderna ("flöden 10:45 · produktion 10:30") i
  stället för en tid som daterar den ena fel.

### 2026-11-10 (kraftsystemet: rättelser efter kodgranskning)
- Ett klick på ett kort (lagrets eget eller ett annat lagers) räknas inte
  som ett klick på marken; elområdets kort är alltid träffbart.
- Efter midnatt visas gårdagen inte längre som "hittills i dag": dygnet är
  tomt tills första kvarten kommer ("Inga kvartsvärden ännu i dag"), och
  veckan räknar inte gårdagen två gånger. Servern frågar aldrig
  Svenska kraftnät om ett annat datum än dagens.
- Kartan får flödena även när produktionen inte gick att hämta (tidigare
  502); produktionen visar då senast kända värde, högst två timmar
  gammalt, annars streck.
- Sommar- och vintertid: dygnsdiagrammet går från svensk midnatt till nästa
  (23, 24 eller 25 timmar) och veckans datum stegas per kalenderdag.
- Ett saknat värde visas som streck, inte som 0 MW; en förbindelse som
  förekommer två gånger räknas en gång. Produktionsraden tar alla
  kraftslag ur samma kvart.
- Panelen säger när den visar äldre data ("Äldre data från ...") och när en
  uppdatering misslyckades; ett misslyckat eller gammalt dygn hämtas om
  vid nästa läsning. "Laddar" visas bara medan något faktiskt hämtas.
- Efter en misslyckad hämtning väntar servern en minut innan nästa försök;
  samtidiga förfrågningar delar på en hämtning.
- Lagret läser var femte minut (servern höll redan svaret i fem minuter),
  ritar inte om något när svaret är oförändrat och begär bildrutor för
  de rörliga linjerna bara när någon förbindelse är i bild.
- Effekt skrivs så att värdet inte avrundas bort (250 MW i stället för
  0,3 GW); y-axeln har enheten i bildtexten. Panelens rad heter
  nettoexport och nettoimport, eftersom den summerar nettot per kvart.
- Smått: ett framlyft land som försvinner ur svaret släpper nedtoningen,
  ett öppet kort byter språk direkt och punkterna flyttas när markhöjder
  kommer in.
- Tester för servern, posterna, källan, kartlagret, korten, diagrammet och
  panelen.

### 2026-11-10 (butikskedjor: rättelser efter kodgranskning)
- Ett klick på ett kort (lagrets eget eller ett annat lagers) räknas inte
  som ett klick på marken; butikens kort är alltid träffbart.
- City Gross ligger under Axfood (helägt av Axfood sedan 1 november 2024)
  och Apoteksgruppen under Kronans Apotek (sammanslagna hösten 2022): nio
  kedjor och nio knappar. Gamla rader i ögonblicksbilden förs över när de
  läses.
- Samma butik kartlagd två gånger (punkt och byggnadsyta) visas som en:
  samma kedja inom 20 m, eller inom 45 m när den ena är en yta och
  konceptet är detsamma.
- Butikens webblänk visas bara när den går till kedjans egen domän; http
  blir https.
- Apotek som enligt namnet tillhör en annan kedja (t.ex. "Apotek Hjärtat …"
  taggat som Apoteket) hamnar hos rätt kedja; ombud visas inte.
- "Öppettider kontrollerade" visas bara när butiken har öppettider; avstånd
  avrundas innan enheten väljs (995 m blir 1,0 km).
- Öppettider: fler skrivsätt läses ("Mo-Fr 07:00-20:00, Sa-Su 08:00-20:00",
  "Sa, Su", "07:00 - 23:00").
- Byggskriptet: statuskontroll och omförsök mot SCB och Wikidata, vägrar
  skriva över ögonblicksbilden om en kedja tappat över 20 % av butikerna
  (utom med `--force`), sparar inte längre webbplats och grundår, och
  huvudkontor bara när det ligger i Sverige. Skriptet har inte körts;
  rättelserna görs när raderna läses, så Lidls rad (svenskt
  organisationsnummer, tyskt huvudkontor) rättas först vid nästa handkörda
  bygge.

### 2026-11-10 (polisstationer: rättelser efter kodgranskning)
- Ett klick på ett annat lagers kort räknades som ett klick på marken och
  släckte den valda stationen, eller valde stationen bakom kortet. Ett
  klick som hamnar på något kort räknas nu inte som ett klick på marken;
  stationens eget kort är alltid träffbart och öppnar sidan på polisen.se
  när den finns.
- Sju stationer ligger några kvarter från en passexpedition (Göteborg City
  20 m från Passcentralen, Stockholm Kungsholmen 190 m) och fick raden
  "…, 0 km". Avstånd under en kilometer står nu i meter, avrundade till
  tiotal, och avrundas innan enheten väljs.
- 43 stationer lämnar ut pass men tar inte emot ansökningar. De hette
  "Reception, inga pass"; klassen heter nu "Reception, ingen passansökan"
  och kortets rad "Närmaste passansökan: …". Färgklasserna är desamma.
- En station som byter namn, adress eller webbsida ritas om; förut jämfördes
  bara id, läge och tjänster.
- Efter en misslyckad hämtning lämnas Polisen i fred i fem minuter i stället
  för att få ett nytt försök vid varje fråga; under tiden visas den senaste
  listan som inaktuell (eller 502 om ingen finns).
- Tester för klick, kort, omritning och pausen.

### 2026-11-09 (skyddsrum: rättelser efter kodgranskning)
- Lagret stängde av sig självt när kameran hann flytta sig innan förra
  svaret kommit: den avbrutna hämtningen räknades som ett fel. En hämtning
  som en nyare har gått om är nu inget fel; bara en som avbryts av att
  lagret stängs av är det.
- Ett klick på det valda skyddsrummets eget kort släcker inte längre
  markeringen: kortet är träffbart i etikettlagret, och ett klick som
  hamnar på något kort räknas inte som ett klick på marken.
- Avstängt behåller lagret varken punkter eller lista, och `setParams` gör
  ingenting medan lagret är av.
- I en lutad vy når kartrutan till horisonten och blev bredare än de 3° som
  servern svarar för, så lagret bad om inzoomning fast kameran stod lågt.
  Lagret frågar nu efter en ruta på högst 3° kring skärmens mitt
  (`clipViewBox`), så de närmaste skyddsrummen ritas även då. Antalet "i
  vyn" gäller den rutan.
- Efter en misslyckad hämtning lämnas MCF i fred i fem minuter i stället för
  att få ett nytt försök vid varje fråga; under tiden visas den senaste
  ögonblicksbilden som inaktuell. En ruta eller mittpunkt utanför jordklotet
  nekas, och en ruta som är precis 3° bred räknas inte längre som för bred
  på grund av avrundning.
- Avståndet avrundas innan enheten väljs: 996 m står som "1 km", inte
  "1 000 m".
- Gemensamma markhöjder (`groundHeights.js`): rader från en nyare vy som
  kommer medan en höjdfråga pågår frågas direkt när den är klar, i stället
  för att vänta på nästa kameraflytt.

### 2026-11-09 (sjukhus och akuter: rättelser efter kodgranskning)
- Ett klick på det valda sjukhusets eget kort släcker inte längre
  markeringen: kortet är träffbart i etikettlagret, och ett klick som
  hamnar på något kort (lagrets eget eller ett annat lagers) räknas inte som
  ett klick på marken.
- `setParams` gör ingenting medan lagret är av.
- Alingsås lasarett ritades grått fast Socialstyrelsen redovisar det
  tillsammans med Kungälvs sjukhus som "Sjukhusen i väster". Båda får nu de
  gemensamma siffrorna (67 sjukhus med statistik i stället för 66), och
  kortet säger att de gäller samlat.
- Faktabladets publiceringsdatum var fel: 2026-06-16 enligt
  Socialstyrelsens publikationssida, inte 2026-05-25. Datumet står nu i
  faktabladets fil och följer med ögonblicksbilden in i lagret i stället för
  att vara inskrivet i koden.
- Året är inte längre inskrivet i lagret och texterna. Lagret läser
  `statistics.year` ur ögonblicksbilden och visar det året mot året innan,
  så nästa års faktablad kräver ingen ändring i lagrets kod eller
  översättningar. Bygget avbryter om faktabladet saknar rikets median för
  året.
- De handkörda byggena (`scripts/lib/osmSnapshot.mjs`, som även butiks- och
  kommunbyggena använder) behåller inte längre ett Overpass-svar med
  `remark`: en fråga som fått slut på tid eller minne svarar 200 med det den
  hunnit samla. Ett sådant svar räknas som misslyckat och nästa spegel
  prövas, som i appens egen Overpass-transport. Saknas en markhöjd i svaret
  från Re:Earth avbryts bygget i stället för att lämna raden utan höjd.
- Kvar att känna till: butiksbyggets hämtning av befolkningsrutor och
  Wikidata saknar statuskontroll och nya försök, och avståndet räknas på
  fyra ställen med var sin kopia av samma formel.

### 2026-11-09 (kommuner och län: rättelser efter kodgranskning)
- Ett klick på ett annat lagers objekt (ett sjukhus, en kamera) markerar
  inte längre kommunen under det. Bara kartan själv och lagrets egna linjer
  räknas som mark (`scenePick.isSurfacePick`), och klickpunkten tas från ytan
  linjerna ligger på (`pickGroundPosition`) i stället för ellipsoiden.
- Ett klick på kommunens eget kort faller inte längre igenom och släcker
  markeringen: kortet är nu träffbart i etikettlagret.
- Med knappen Län släckt försvann även de kommungränser som råkar vara
  länsgränser, så kommunerna längs länsgränsen stod öppna. De ritas nu som
  kommungränser från en egen datakälla som fylls första gången den behövs.
  Namnen följer knapparna: är den ena sorten släckt visas den andra på alla
  höjder.
- Knapparna och kartbytet bygger inte längre om linjerna. Varje sorts linjer
  ligger i en egen datakälla som bara tänds och släcks, och vid byte mellan
  globen och 3D-rutorna ändras bara linjernas yta, och bara medan lagret är på.
- Fem linjer som förenklingen krympt till en punkt ritas inte (1 787 + 411
  linjer i stället för 1 792 + 411).
- `setParams` gör ingenting medan lagret är av, och radens kartmitt nollas
  när lagret stängs av.
- Byggskriptet avbryter om SCB publicerar en ny månad mellan två anrop (annars
  kunde två perioder blandas under ett datum) och avkodar linjerna med lagrets
  egen `decodeLine`. SCB lägger från referensår 2025 brus på småtal (Cell Key
  Method), så ett län behöver inte vara exakt summan av sina kommuner; båda
  visas som SCB publicerar dem.
- Kvar att känna till: de flesta andra svenska lagers kort är inte träffbara,
  så ett klick på ett sådant kort kan fortfarande nå kommunen under det.
  Etiketter och kort står på höjd 0, och radens kartmitt räknas mot
  ellipsoiden.

### 2026-11-09 (kommuner och län)
- Nytt lager **Kommuner och län (Sverige)** (delningstoken `0f`) under
  Infrastructure, efter Sjukhus och akuter: gränserna för Sveriges 290
  kommuner och 21 län.
- Gränserna kommer från OpenStreetMap via det handkörda
  `scripts/build-municipalities.mjs`. SCB:s öppna gränsfiler (CC0) prövades
  först men är förenklade för statistikkartor (cirka 34 punkter per kommun)
  och såg kantiga ut mot flygbilderna. Varje gränslinje lagras en gång och
  delas av kommunerna på båda sidor, så grannar möts exakt; linjerna är
  förenklade med 25 m tolerans (cirka 56 000 punkter, 600 kB). Gränser till
  havs (`maritime=yes`) används för ytorna men ritas inte.
- Linjerna ligger på marken (terrängen, eller 3D-rutorna när globen är dold,
  som undervattenskablarna) och ritas i en batch per färg; markeringen av en
  vald kommun ligger i en egen datakälla så att ett klick aldrig bygger om
  gränslinjerna. Namnen visas via appens etikettlager: länen på hög höjd,
  kommunerna närmare, högst 40 åt gången närmast kartans mitt.
- Folkmängden är SCB:s senaste månadssiffra (tabell TAB6473, augusti 2026)
  och samma månad året innan, så kortet visar förändringen på ett år.
  Namnen tas från SCB ("Stockholm", inte OSM:s "Stockholms kommun"). SCB:s
  årstabell slutar på 2024; den nyare månadstabellen hittades genom att
  jämföra tabellernas senaste period.
- Raden visar kommun, län och folkmängd för kartans mitt; ett klick på en
  kommun markerar den med vit kontur och visar län, folkmängd med datum,
  länets folkmängd och kommunkod. Knapparna Kommuner och Län tänder och
  släcker respektive linjer.

### 2026-11-09 (sjukhus och akuter)
- Nytt lager **Sjukhus och akuter (Sverige)** (delningstoken `0g`) under
  Infrastructure, efter Skyddsrum. Sverige har inga öppna livetider för
  akuten (1177, Vården i siffror och Socialstyrelsens API saknar dem), så
  lagret visar Socialstyrelsens årsstatistik i stället: faktabladet
  "Statistik om akutmottagningar, väntetider och besök 2025" (art.nr
  2026-6-10339, publicerat 2026-06-16), bilaga 1 med besök, mediantid till
  läkare och median total vistelsetid per akutmottagning för 2024 och 2025.
  Siffrorna ligger tolkade i `src/data/local_data/se_hospitals/akut-2025.json`
  (62 mottagningar, stickprov mot PDF:en i testet).
- Sjukhusen kommer från OpenStreetMap (ODbL) via det handkörda
  `scripts/build-hospitals.mjs`: cirka 120 sjukhus i Sverige, utan
  vårdcentraler, mottagningar, ingångar och dubbletter. Varje akutmottagning
  är kopplad till sitt sjukhus för hand; där Socialstyrelsen redovisar flera
  sjukhus samlat (Sahlgrenska, Hallands sjukhus, Skaraborgs sjukhus) får
  varje sjukhus de gemensamma siffrorna och kortet säger det. Markhöjder från
  Re:Earth Terrain ligger i ögonblicksbilden, så appen hämtar ingenting
  efter den första läsningen.
- Stora prickar är akutmottagningarna, färgade efter medianen jämfört med
  rikets: mer än 15 % kortare, inom 15 % eller längre. Ett reglage växlar
  mellan tid till läkare och total vistelsetid. Raden listar de fem närmaste
  akutmottagningarna från kartans mitt, eller med knappen "Kortast i vyn"
  de fem med kortast median i vyn; listan följer kameran ur minnet. Små
  grå prickar är övriga sjukhus.
- Kortet visar medianerna 2025 med 2024 inom parentes, rikets medianer,
  besök 2025 och förändringen mot 2024, att det är årsmedianer för vuxna och
  inte aktuell väntetid, samt "Akut livshotande: ring 112 · Rådgivning: 1177".
- Byggskriptens gemensamma delar (Overpass med speglar och cache, land för en
  punkt, markhöjder) ligger nu i `scripts/lib/osmSnapshot.mjs`, som även
  `build-company-stores.mjs` använder. Åland räknas nu som eget område så
  att Ålands centralsjukhus inte hamnar i Sverige.

### 2026-11-09 (skyddsrum)
- Nytt lager **Skyddsrum (Sverige)** (delningstoken `0h`) under
  Infrastructure, efter Polisstationer: MCF:s register över Sveriges cirka
  63 000 skyddsrum med 6,8 miljoner platser, från MCF:s INSPIRE-tjänst
  (ingen nyckel; metadatan anger inga begränsningar och inga villkor).
- Servern hämtar hela registret en gång per dygn (sju sidor) och svarar på
  varje vy ur minnet (`/api/shelters`), så MCF får en hämtning per dygn hur
  mycket kartan än flyttas.
- Skyddsrummen visas när kameran är under 40 km: de 1 500 närmaste kartans
  mitt, storlek efter antal platser, grönturkosa eller orange för
  tillfällig begränsning. Raden visar antal skyddsrum och platser i vyn och
  de fem närmaste med avstånd; ett klick i listan flyger dit och öppnar
  kortet. Kortet visar skyddsrummets nummer, fastighet, platser och att
  skyddsrum används vid höjd beredskap, när VMA uppmanar till det.
- Adressfältet hos MCF är fastighetsbeteckningen (kvarter och nummer), inte
  gatuadressen, och står därför som "Fastighet".

### 2026-11-09 (svenska texter efter granskningen i originalet)
- Granskningen av den svenska översättningen i originalprojektet (PR #1630)
  är införd här också: exportknapparna i Senaste bilder heter EXP. A/B så
  att de får plats, "1 HÖRT" i singular, INTE FARA ÖVER genomgående, VÄ/HÖ
  för vänster/höger (V är väst på kompassen), STYRD KURS och KURS Ö. GRUND
  hålls isär, MIK i tipset, antal först där plural saknas, "inaktivt ljud",
  OSÄKER, KN för knop, riktiga ellipser, Ladda ned och VÄNTLÄGE, Olagligt
  ingripande och FÖRHANDSVY.
- `sv.json` ingår nu i formatkontrollen, och 42 onödiga rader i listan över
  strängar som får vara likadana som på engelska är borttagna.

### 2026-11-09 (kom igång: guide och nycklar i appen)
- Ny guide [docs/KOM-IGANG.md](docs/KOM-IGANG.md): installera med Pinokio,
  Docker eller Node, skaffa de gratis nycklarna och hitta i appen. Länkad
  överst i README.
- Trafikverket, Trafiklab och Swedavia finns nu i appens nyckelpanel
  **KOPPLA PÅ**, direkt efter Google. Den som installerar klistrar in sina
  gratisnycklar i appen i stället för att redigera `.env`; appen sparar dem
  och startar om. Pinokio-startaren för också vidare de fem svenska
  nycklarna.

### 2026-11-09 (apotek i Butikskedjor)
- Butikskedjor visar nu också apoteken hos Apotek Hjärtat (229), Apoteket
  (333), Kronans Apotek (271), Apoteksgruppen (53) och DOZ Apotek (45, före
  detta Lloyds Apotek), med en knapp per kedja. Totalt 4 132 butiker och
  apotek, med OSM-data från 9 november.
- Apotek är `amenity=pharmacy` i OpenStreetMap, inte butiker, så byggskriptet
  frågar efter apotek för apotekskedjorna. Kedjornas Wikidata-id kommer från
  Name Suggestion Index. Ett apotek har alltid kedjans namn som koncept,
  också när OSM lägger till orten ("Apotek Hjärtat Stattena").
- Företagsraden i kortet visar ägarförhållanden där de är säkra: Apotek
  Hjärtat och ICA är del av ICA Gruppen, Apoteket och Systembolaget är
  statligt ägda. (Wikidata saknar Apotek Hjärtats ägare och anger
  "Regeringskansliet" för de statliga, så det står i koden i stället.)
- Byggskriptet underkänner nu Overpass-svar med data äldre än 14 dagar och
  frågar nästa server: en spegel svarade med OSM-data från juni.

### 2026-11-09 (Datalager: källor och omfattning)
- Varje lager med svenska data har ett märke på källraden: **SE** för
  våra egna lager (18 st) och **+SE** för originalets lager där vi lagt
  till svenska data (Kollektivtrafik, Kameror, Regnradar, Blixttäthet,
  Luftkvalitet).
- ⓘ-knappen i slutet av källraden fäller ut källa, omfattning, hur ofta
  datan uppdateras och licens. I +SE-lagren står vårt tillägg och
  originalets del var för sig, så att det syns vad som kommer varifrån.
- Kollektivtrafikens källrad säger nu "GTFS-RT · Trafiklab · Trafikverket"
  i stället för bara "GTFS-RT".
- Filter överst i Datalager: *Alla lager* eller *Svenska data*. Med
  svenska data visas bara de 23 lagren med svenska data, plus andra lager
  som är påslagna, så att inget som är på försvinner ur listan. Valet
  sparas i webbläsaren.
- Allt kommer ur en enda tabell, `src/ui/layerProvenance.js`. Avsnittet
  *Källor och omfattning per lager* här ovanför skrivs ur samma tabell med
  `node scripts/sweden-sources.mjs`, och ett test larmar om de glider isär.
  Ett test kräver också att varje nytt svenskt lager får en rad i tabellen.
  Översatt till alla 12 språk.

### 2026-11-09 (polisstationer)
- Nytt lager **Polisstationer (Sverige)** (delningstoken `0i`) under
  Infrastructure, efter Brandstationer: Polisens 261 stationer från
  Polisens öppna API (`polisen.se/api/policestations`, ingen nyckel,
  Polisen anges som källa). Servern hämtar listan en gång per dygn
  (`/api/police-stations`) och visar den senaste i upp till en vecka om
  Polisen inte svarar.
- Prickarna färgas efter receptionen: mörkblå där man kan ansöka om pass
  och id-kort (110), ljusblå för andra ärenden som att anmäla brott eller
  lämna in hittegods (100), grå där Polisen inte anger några
  besökstjänster (51).
- Klick på en station visar adress och tjänster, och för stationer utan
  passansökan den närmaste stationen med pass. Klick på kortet öppnar
  stationens sida på polisen.se, där öppettiderna står (de finns inte i
  API:t).
- Bara det Polisen själv publicerar för allmänheten; inga insatser eller
  rörelser. Lagret ligger på markhöjd precis som brandstationerna och är
  avstängt för röststyrning, som övriga svenska lager.

### 2026-11-09 (uppdaterad från originalet: 30 PR:er)
- Originalets senaste 300 commits är inslagna. Vår app är grunden: där
  båda ändrat samma sak gäller vårt beteende, och originalets nya lager
  är avslagna tills man slår på dem.
- Nytt från originalet: fartygens bryggvy (gå in i cockpit på ett valt
  AIS-fartyg, titta runt med pilarna, bryggradar), satellitens omloppsvy
  (åk med en satellit, sensorstråk, zoom, nadir), satellitklasser med
  egna knappar (stationer, avbildning, telekom, Starlink, sonder, skrot),
  världsklocka med tidslinje för uppskjutningar, ritmarkeringar med
  åtgärder, nytt lager **Wildlife Sightings** (iNaturalist; heter Djur-
  och naturobservationer på svenska), trafiklinjer som alternativ till
  prickar, åldersfilter i S2 GhostMaps, kameror från Island och fler
  kamerakällor, samt rättelser i röst, chatt och sökning.
- Cockpit: originalet kräver inte längre att Kontakter är på, bara att
  ämnets eget lager är på. Vår knapp vid kartan och C-tangenten går nu
  direkt in, och fungerar för flygplan, fartyg och satelliter. Vår väg
  som först startade Kontakter är borttagen.
- C-tangenten: originalet har slutat låta C växla cockpit, eftersom C
  också öppnar kamerorna. Vi behåller växlingen: C går in i och ur
  cockpit när något är valt som går att gå in i, annars öppnar C
  kamerorna som förut. Originalets fyra tester för detta är omskrivna.
- Röststyrning: originalets tillägg fyllde röstassistentens promptbudget
  (55 500 tecken), så **Road Conditions (Sweden)** stängs av för
  röststyrning precis som våra övriga svenska lager och originalets nya
  djurlager. Lagret fungerar som vanligt i övrigt.
- Kameror: vi behåller vårt automatval som följer vyn, och originalets
  nya omval när en kamera faller bort följer med.
- Delningstoken: originalets nya lager tog token 9, så **Road Conditions
  (Sweden)** flyttar till `0j` i vår egen nedräkningsserie, där originalet
  aldrig hamnar. Gamla delade länkar med vägförhållanden öppnar i stället
  djurobservationerna.
- 202 nya svenska strängar för originalets nya delar.

### 2026-11-09 (kraftsystemet: veckokurva)
- KRAFT-panelen har val mellan I dag och Vecka. Svenska kraftnät lämnar
  bara ut innevarande dygn, så servern sparar varje dygn den ser i
  .gev-cache/power-grid-days/ (åtta dygn, äldre tas bort). När lagret
  väl har använts hämtar servern dygnet var 15:e minut så länge den är
  igång, så att dygnet blir helt även om ingen tittar vid midnatt.
- Veckan ritas per kvart med en markering per dygn och veckodagar under;
  tider då servern inte var igång blir luckor, och panelen säger varför.
  Kurvan fylls på dag för dag från och med i dag.

### 2026-11-09 (kraftsystemet: dygnskurva)
- Ny panel KRAFT i högerkanten medan Kraftsystemet är på: dygnet hittills
  per kvart, produktionen staplad per kraftslag (kärnkraft, vatten, vind,
  värme, övrigt) med förbrukningen som linje, och under den utbytet med
  grannländerna, export uppåt och import nedåt. Pekaren över diagrammet
  läser av en kvart; annars visas senaste kvarten. Summerat i GWh:
  producerat, förbrukat, ut och in.
- Data från samma kontrollrumstjänst (ny serverväg /api/power-grid/day,
  cache 5 min). Svenska kraftnät lämnar bara ut innevarande dygn (tidigare
  datum ger 403), så panelen visar i dag; gårdagen skulle kräva att
  servern sparar dygnen själv.

### 2026-11-09 (kraftsystemet: import och export)
- Raden för Kraftsystemet visar Sveriges import, export och netto för
  senaste kvarten, nettot per grannland (Finland, Norge, Danmark, Tyskland,
  Polen, Litauen) och en växel Alla / Import / Export / Inrikes. En knapp
  per land lyfter fram dess förbindelser och tonar ner resten.
- Pilarna är rörliga vinklar i flödets riktning, snabbare ju större
  flödet är (stilla för den som valt reducerad rörelse i systemet).
  Scenen ritar bara vid behov, så lagret ber om ca 15 bilder i sekunden
  medan något rör sig, en fjärdedel av kontinuerlig ritning.
  Etiketterna säger varifrån och vart, t.ex. "Polen → SE4 · 459 MW", på
  läsarens språk.
- Svenska kraftnäts flödeskarta ligger ungefär en timme efter, så raden
  skriver "Kl. 10:45" i stället för "Nu".
- Rättat: linjerna fick samma id vid varje omritning, och Cesium behöll då
  de gamla; en förbindelse som bytt riktning kunde visa den gamla pilen
  tills sidan laddades om.
- Markhöjderna (groundHeights.js) sparas nu i webbläsaren och hämtas i
  gemensam takt, högst ett anrop i sekunden, eftersom höjdproxyn tillåter
  90 anrop i minuten per klient och alla lager vid första laddningen
  behövde ungefär så många. Senare besök behöver inga höjdanrop.

### 2026-11-09 (alla svenska lager på marken utan mätning mot 3D-rutorna)
- De tio återstående svenska lagren med punkter fästa mot 3D-rutorna får
  samma markhöjd via appens höjdtjänst: elpriser, gammastrålning,
  kraftnät (elområden och grannländernas ändpunkter), vattenföring,
  vägförhållanden (händelsepunkterna), sjöväder, SMHI-varningar (VMA och
  krismeddelanden), SMHI-väder, Sveriges Radio trafik och
  kollektivtrafikstörningar. Vägarnas linjer och varningsområdena är kvar
  som förut: de ritas som markklassning på grafikkortet och mäter inte
  höjd per ruta. Med alla 15 svenska lagren påslagna och fotorealistiska
  3D-rutor: värsta bildrutan 21 ms. Originalets egna lager är orörda.

### 2026-11-09 (väderstationer, polishändelser och blixtnedslag)
- Samma rättelse för de tre sista lagren som fäste punkterna mot 3D-rutorna.
  Väderstationer vid väg (813, även temperaturetiketterna) och
  polishändelser (500, på kommunens höjd även när de sprids runt den) får
  markhöjd via appens höjdtjänst. Blixtnedslag (upp till 20 000 vid åska,
  byts varje minut) frågar inte Re:Earth alls: de ritas på geoidmodellens
  höjd, ungefär havsnivån, vilket räcker eftersom DMI anger 0,5–2 km
  osäkerhet i positionen. Med alla sex berörda lagren påslagna och
  fotorealistiska 3D-rutor: värsta bildrutan 20 ms under samma rörelser.

### 2026-11-09 (brandstationer och fartkameror: rycken borta)
- Samma frysning som Butikskedjor hade, mätt med fotorealistiska 3D-rutor över
  Stockholm: brandstationerna (841) gav ryck på upp till 937 ms när kartan
  rörde sig, och fartkamerorna (2 825) hör till samma sort. Ett avstängt
  lager fortsatte dessutom kosta tills sidan laddades om, eftersom
  punkterna bara döljs. Båda lagren hämtar nu sina markhöjder i bakgrunden
  via appens egen höjdtjänst (Re:Earth, diskcachad 30 dagar, geoidmodellen
  som reserv) och fästs bara mot jordglobens terräng. Gemensam modul
  src/layers/groundHeights.js. Med båda påslagna: värsta bildrutan 15 ms,
  samma som utan lager.
- Om Re:Earth inte svarar ritas punkten på geoidmodellens höjd (ungefär
  havsnivån) och frågas om efter 2, 4, 8 … upp till 30 minuter tills en
  riktig höjd kommer, så att den inte ser förskjuten ut i lutad vy i
  fjällen. Bara höjden påverkas; latitud och longitud ändras aldrig.

### 2026-11-09 (butikskedjor: frysningen borta)
- Appen frös i 2–3 sekunder per bildruta med Butikskedjor påslaget och
  fotorealistiska 3D-rutor, tydligast när man klickade på en butik. Orsaken
  var de 3 201 punkterna fästa vid marken (CLAMP_TO_GROUND): för varje ny
  3D-ruta mätte Cesium höjden igen för varje butik inom rutan och läste
  tillbaka rutans geometri från grafikkortet (75 000 anrop på tre
  bildrutor). Varje butik har nu sin markhöjd i ögonblicksbilden (Re:Earth
  Terrain, CC BY 4.0, samma källa som appen redan använder) och fästs bara
  mot jordglobens terräng, som är billig; med fotorealistiska 3D-rutor ligger
  punkten kvar på sin egen höjd.

### 2026-11-09 (mer butiksdata)
- Butikskortet visar nu mer, bara från öppna källor och utan nya nycklar:
  om butiken är öppen nu och när den stänger eller öppnar (läst ur
  OSM-öppettiderna; former som inte går att läsa säkert visas inte),
  när öppettiderna senast kontrollerades på plats, kartlagd yta i m²
  (när butiken är ritad som byggnad, ca 40 %), telefon, rullstolsanpassning,
  paketombud, närmaste namngivna hållplats inom 600 m (OSM, 93 % av
  butikerna), hur många som bor inom 2 km (SCB:s öppna befolkningsrutor
  1 km, CC0, 2025) och de närmaste butikerna från andra kedjor med avstånd
  plus antal kedjebutiker inom 5 km. Klick på kortet öppnar butikens egen
  webbsida när OSM har en (55 %).
- Rättat: landsgränsfiltret jämförde bara med Sverige och grannländerna,
  så butiker i Estland, Lettland och Litauen hamnade på närmaste svenska
  kust. Lidl hade 47 baltiska butiker för mycket (nu 209) och Coop 2 (nu
  777). Totalt 3 201 butiker. Hållplatsnamn som bara är en plattformsbokstav
  ("B", "C1") hoppas över.

### 2026-11-08 (Coop saknade butiker)
- Butikskedjorna hittade bara 481 av Coops drygt 800 butiker. Coop är märkt
  på flera sätt i OpenStreetMap: ett äldre Wikidata-id ("Coop (Sweden)", ca
  190 butiker), egna id:n för X:-tra och Coop Forum, och ca 140 butiker med
  bara namnet ("Coop …", "Stora Coop …"). Nu räknas alla id:n, och en butik
  utan id hittas på namnet, för alla kedjor. Coop visas som Stora Coop,
  Coop och X:-tra. Coop har nu 779 butiker (tidigare 481), och alla kedjor
  ökade något: totalt 3 250 butiker.

### 2026-11-08 (butikskedjor)
- Nytt lager **Butikskedjor (Sverige)** (delningstoken `0k`) under
  Infrastructure: butikerna för ICA (Nära, Supermarket, Kvantum, Maxi), Coop,
  Axfood (Willys, Hemköp), Lidl, City Gross och Systembolaget. En knapp per
  företag visar eller döljer det; legenden räknar butiker per koncept. Klick
  ger adress, öppettider och företaget med organisationsnummer och
  huvudkontor. Bara butiker visas, inga lager, kontor eller bankomater.
- Butikerna kommer från OpenStreetMap (ODbL), matchade på kedjornas
  `brand:wikidata`, och ligger som en ögonblicksbild i
  `src/data/local_data/se_company_stores/stores.json`. Den byggs om för hand
  ungefär en gång i veckan med `node scripts/build-company-stores.mjs`;
  appen frågar aldrig Overpass själv (originalets regel: bara egna servrar).
  Företagsfakta hämtas från Wikidata när ögonblicksbilden byggs.
- Företagens egna butikssökare används inte: ica.se blockerar automatisk
  åtkomst, och en lista hämtad därifrån omfattas av företagets
  databasrätt. All the Places (CC0) valdes bort av samma skäl.

### 2026-11-08 (blixtnedslag från DMI)
- Nytt lager **Blixtnedslag (Sverige)** (delningstoken `0l`) under Weather,
  direkt under blixtlagret: varje blixturladdning som DMI:s sensornät och
  grannländernas sensorer lokaliserar, den senaste timmen. Punkterna färgas
  efter ålder (vit de senaste 5 minuterna, sedan gul, orange och röd). Stora
  punkter är nedslag i marken, små är blixtar i molnet. Klick ger klockslag,
  typ, toppström i kA och antal sensorer.
- `/api/lightning-strikes` frågar DMI:s öppna API (CC BY 4.0, ingen
  nyckel) om den senaste timmen över Norden högst en gång i minuten,
  nyaste först, högst 20 000 urladdningar.
- Noggrannheten är 0,5–2 km nära Danmark och sämre längre norrut. Det
  står på kortet och i lagrets beskrivning, tillsammans med att lagret
  inte är en varning.
- Hittades via EU:s dataportal (data.europa.eu). Testat med ett riktigt
  åskväder från 5 juli 2026 som spelades upp som om det pågick.

### 2026-11-08 (blixtar över Europa och brandstationer)
- Blixtlagret har en ny region, **Europa**, som nu är förvald. Den visar
  EUMETSAT:s blixtkamera på vädersatelliten MTG: blixtar sedda från rymden,
  räknade per 2 km-ruta under 5 minuter, var 5:e minut och oftast 10–15
  minuter efter. Både molnblixtar och nedslag räknas. Täckning 0–70° N,
  70° V–70° Ö. Ingen nyckel och ingen avgift. Den amerikanska NOAA-produkten
  finns kvar under knappen Amerika. Delningslänkar skriver regionen som
  `lo=l.p.a` (Amerika); Europa skrivs inte ut eftersom den är förvald.
- SMHI:s egna blixtdata valdes bort: realtidsflödet är en betaltjänst och
  det fria arkivet ligger en dag efter.
- Nytt lager **Brandstationer (Sverige)** (delningstoken `0m`) under
  Infrastructure: räddningstjänstens 841 stationer från MCF:s register,
  färgade efter högsta beredskapsform. Klick ger ett kort med beredskap och
  avstånd till närmaste centralort. Stationerna saknar namn i registret,
  och MCF anger att positionernas noggrannhet varierar.
- Hittades via Sveriges dataportal (dataportal.se). Röst av för lagret som
  för övriga svenska lager; alla tolv språk.

### 2026-11-08 (länk till LinkedIn-inlägget)
- README länkar till LinkedIn-inlägget om bygget, under rubriken.

### 2026-11-08 (under utveckling)
- README har en rad under introt, på svenska och engelska: projektet är en
  grund som byggs vidare på, nya datalager kommer löpande och ändringarna
  loggas här.

### 2026-11-08 (nämn projektet om du bygger vidare)
- README har ett nytt avsnitt "Bygger du vidare?" på svenska och engelska:
  behåll LICENSE med båda copyrightraderna (licensens krav), nämn och länka
  projektet (en begäran, med en färdig rad att klistra in), och ge egna
  projekt ett eget namn.
- Ny `CITATION.cff` så att GitHub visar knappen "Cite this repository" med
  Kaj Obst som upphovsman och originalet som referens.

### 2026-11-07 (riktlinjer för bidrag)
- `CONTRIBUTING.md` och `SECURITY.md` börjar med ett svenskt stycke (och en
  rad på engelska): det här är forken, inte originalet; issues och pull
  requests granskas när tid finns; svenska delar rapporteras här, originalets
  delar i originalet; säkerhetsproblem privat via forkens Security-flik.
  Bidrag får inte innehålla nycklar eller personuppgifter, nya källor ska
  vara öppna och stå i DATA_SOURCES.md, och originalets gräns mot att spåra
  personer gäller.
- Ärendemallarnas länkar (`.github/ISSUE_TEMPLATE/config.yml`) pekar på
  forken för säkerhet, kom igång och kända problem, plus en länk till
  originalets issues för fel i originalets delar.

### 2026-11-07 (README och genomlysning inför publikt repo)
- `README.md` har ett svenskt block överst: vad forken är, erkännande av
  originalet (Bilawal Sidhu och Sameh Khamis, MIT), att forken saknar
  koppling till originalets upphovsmän, siffrorna 110+ / 21 / 30 / 14,
  åtta bilder och kom-igång på svenska. Originalets README följer orörd
  under en avdelare.
- Nya bilder i `docs/media/sverige/` (WebP och en GIF på 6,5 MB), tagna i
  appen med Google Photorealistic 3D Tiles och källhänvisningen synlig i
  bild; förtecknade i `docs/media/README.md`.
- `LICENSE` har en andra copyrightrad för de svenska tilläggen; originalets
  rad och villkor står kvar.
- Tabellen "Vad som är tillagt" tar med flygtavlan, flygvädret, cockpit,
  fartkameror, dossierns nyare flikar, Sverige-turen och sparläget, och
  nyckeltabellen Swedavias två nycklar.
- Genomlysning: hela historiken (3 075 commits) söktes igenom efter
  värdena i `.env` och vanliga nyckelmönster (Google, AWS, GitHub, privata
  nycklar m.fl.) utan träff; `.env`, `.gev-cache/` och `.claude/` har
  aldrig checkats in. Inga lokala sökvägar i filerna.

### 2026-11-07 (fartkameror)
- Nytt lager **Speed Cameras (Sweden)** (delningstoken 0n) under
  Infrastructure: Trafikverkets cirka 2 800 fasta trafiksäkerhetskameror
  som gula pilar vridna åt det håll kameran pekar. Pilarna syns när vyn är
  inom ungefär 400 km. Klick på en pil visar väg, platsnamn, riktning
  (t.ex. "riktad 101° (öster)") och län.
- Dossierns NU-flik visar "24 trafiksäkerhetskameror inom 15 km" (Uppsala)
  och de fem närmaste med väg och avstånd. Klick på en rad slår på lagret,
  flyger dit och visar kamerans kort.
- Det är platser, inte aktiva kameror: polisen flyttar utrustningen mellan
  platserna, vilket står i kortet och i lagrets förklaring.
- Ny adress `/api/speed-cameras` på den befintliga Trafikverket-nyckeln;
  listan sparas ett dygn. Polisbilars positioner är inte offentliga och
  byggs inte.

### 2026-11-07 (sevärt i staden)
- Ny flik **SEVÄRT** i dossiern (flikarna ligger nu i två rader): slott
  och borgar, fästningar, kyrkor och domkyrkor, museer, runstenar,
  fornlämningar och ruiner, herrgårdar, minnesmärken, natur (vattenfall,
  naturreservat, nationalparker) och fyrar inom 12 km, från Wikidata, t.ex.
  Uppsala: Uppsala slott, Gustavianum, Ärkebiskopsborgen, Gamla Uppsala.
  Högst 40 och högst 8 av en sort; de med Wikipedia-artikel, bild eller
  en sevärd sort först.
- Varje plats pekas ut på kartan som en prick i sin sorts färg med namn.
  Klick i listan eller på kartan väljer platsen: den blir guldfärgad,
  kameran flyger in söderifrån och listan visar bild (Wikimedia Commons)
  och länk till Wikipedia. Medan en plats är vald byter dossiern inte stad
  om platsen ligger i grannkommunen.
- Ny adress `/api/city-sights` (sparas ett dygn per stad).

### 2026-11-07 (besöksräknare)
- Dossierns huvud visar "Besök 4 · första 5 nov." för en stämplad stad.
- PASS-fliken visar antal besök totalt, en lista **Mest besökta** (städer
  med fler än ett besök, ×antal) och antal vid de senaste stämplarna.
- Ett återbesök räknas först tio minuter efter det förra, så att
  panorering fram och tillbaka mellan två städer inte räknar upp.

### 2026-11-07 (norrsken i natt)
- Dossierns NU-flik har en rad "Norrsken i natt: chansen är låg/möjlig/
  god/hög" med prognostiserat Kp under kvällens mörka timmar mot det Kp
  orten behöver (Kiruna 1 … Malmö 7), NOAA:s stormskala (G1…), andel
  moln från SMHI, när det är mörkt (solen under −10°) och bästa timmen,
  t.ex. Västerås i kväll: möjlig, Kp 4,7 väntas, här räcker 5, 13 % moln.
- Knappen "Visa norrskensovalen på kartan" slår på originalets
  OVATION-lager (NOAA:s norrskensoval).
- Ny adress `/api/aurora-outlook` (ny fil `server/providers/auroraOutlook.js`;
  originalets `aurora.js` för OVATION-lagret är orört).

### 2026-11-07 (Krisinformation och VMA)
- Nyckelfritt från Krisinformation.se (Myndigheten för civilt försvar) via
  `/api/krisinformation` (VMA och de senaste tre dygnens nyheter, två
  minuters cache).
- Ett aktivt VMA var som helst i Sverige visas som röd banner överst i
  appen med område och "Läs mer"; den kan stängas för sidans livstid.
- Dossierns NU-flik har en del Krisinformation.se: VMA för kommunen eller
  länet i rött, därefter de senaste nyheterna för kommunen, länet eller
  hela landet ("Hela Sverige").

### 2026-11-07 (sparläge för Google 3D)
- Varje start med Google Photorealistic 3D Tiles förbrukar en session av
  Cesium ions gratiskvot (1 000 per månad); den tog slut i november,
  främst genom automatiska testkörningar.
- Ny knapp **3D/2D** i hörnraden: med 3D på laddas Google 3D-staden som
  förut; i sparläge (2D, bärnstensfärgad) startar jordgloben på Esris
  nyckelfria satellitbild och inga 3D-rutor hämtas, alltså ingen session.
  Valet sparas i webbläsaren; ett byte laddar om sidan (vyn behålls i
  adressen).
- `?globe=lite` tvingar sparläge för en laddning (alla automatiska
  kontroller använder det framöver), `?globe=3d` tvingar 3D.
- Alternativ till ion: egen `GOOGLE_MAPS_API_KEY` med Map Tiles API
  påslaget, så hämtas 3D-rutorna direkt från Google.

### 2026-11-07 (dagens rutter på globen)
- Flygplatstavlan har en globknapp, "Dagens rutter på kartan": tavlan
  stängs och varje destination för flygplatsens avgångar i dag ritas som
  en båge från flygplatsen (tjockare för fler flyg, högre för längre
  sträckor) med namn och antal, t.ex. "Helsingfors · 13". Kameran ser rakt
  ner över rutternas tyngdpunkt. Arlanda i dag: 72 destinationer, 162
  avgångar.
- En remsa på kartan ("Rutter i dag: …") öppnar tavlan igen och har ✕ för
  att dölja rutterna. Klick på en destination (etikett eller punkt)
  öppnar tavlan filtrerad på dess avgångar.
- Positionerna kommer från OurAirports (public domain), hämtas högst en
  gång i veckan och sparas i `.gev-cache/ourairports/` (ca 580 kB);
  `/api/airport-routes?iata=ARN` grupperar dagens avgångar per destination.

### 2026-11-07 (flygväder METAR/TAF)
- Nyckelfritt flygväder från NOAA Aviation Weather Center
  (aviationweather.gov) via `/api/aviation-weather?ids=ESSA,…` (högst sex
  ICAO-koder, varje station sparas tio minuter).
- Flygplatstavlan: en väderrad under rubriken med flygkategori i färg
  (VFR grön, MVFR blå, IFR röd, LIFR lila), t.ex. "VFR · 260° 8 kt ·
  10 km eller mer · CAVOK · 3 °C", och en ny flik **Väder** med avkodad
  vind, sikt, moln, väder, temperatur/daggpunkt och QNH samt rå METAR och
  TAF. Raden öppnar fliken.
- Cockpitens SWEDAVIA-kort visar vädret på varje sträckas flygplats.

### 2026-11-07 (Swedavia i cockpit)
- Cockpit visar ett SWEDAVIA-kort under färdplanen när planet avgår från
  eller ankommer till en Swedavia-flygplats i dag: avgång och/eller
  ankomst med tid ("Startade 11:29", "Beräknad 12:50 · om 2 min"),
  försening, terminal, gate, bagageband och flygplatsens egen rad. På
  telefon (där briefingfönstret är dolt) en remsa under VISNING/RADIO.
  Läses om varannan minut medan cockpit flyger planet.
- Ny adress `/api/airport-flight?callsign=&registration=&airports=`: söker
  planets rader på rutans ändar (IATA eller ICAO), på flygplatsen det
  följdes från på tavlan och i alla dagslistor som redan finns, utan
  extra anrop för dem. Anropssignalen går före; registreringen ensam
  (flygplanet flyger flera sträckor om dagen) ger bara sträckan som pågår.
- Tavlan skiljer på planet i luften (fylld knapp) och flygplanet som ännu
  flyger sträckan innan, t.ex. SK020:s plan på väg in som SK1420
  (streckad knapp, "Följ planet, som är på väg in").
- Flygplatslistan har nu även ICAO-koder.

### 2026-11-07 (läsbarhet och textstorlek)
- Mätning av all synlig text i cockpit (1600×900): 104 av 145 texter var
  under 10 px (35 under 8 px, minst 5–6 px) och 62 var svagare än 60 %.
- Ny knapp **Aa** i hörnraden bredvid språkväljaren (även i cockpit och på
  telefon) växlar Normal → Större → Störst; valet sparas i webbläsaren och
  **Större** är standard. Normal är originalets utseende.
- Större/Störst lyfter cockpitens minsta text (skalor, kontaktkortet,
  signallistan, färdplanen, visionsväljaren, väder- och verktygsknappar,
  sidopanelernas rubriker) till ett golv och den svaga vitgrå texten till
  78/88 % täckning; de cyanfärgade rubrikerna behåller färgen. Sidokorten
  blir lite bredare och signalfönstrets långa rader slutar med … i
  stället för att skjuta innehållet över kanten. Efter: 0 texter under
  8 px i cockpit (Större), allt minst 11 px (Störst).
- Telefon (alla storlekar): VISNING och RADIO flyttas från fart- och
  höjdsiffrorna upp under rollskalan, flygets metarad hålls på en rad och
  visionsväljaren visar pilar utan orden FÖRRA/NÄSTA.
- Stadsdossiern och flygplatstavlan har större grundtext (minst ~9 px).
- Allt i den egna filen `src/ui/styles/sverige-legibility.css` (laddas
  före Cyber-temat, som ska vara sist), så originalets stilfiler är
  orörda och kommande synkar inte krockar.

### 2026-11-07 (flygplatstavla, steg 3: från tavla till plan i luften)
- Rader vars plan finns i flyglagrets data får en gul flygplansknapp, och
  utfällda detaljer får "Följ planet". Ett klick stänger tavlan och låser
  kameran på planet (därifrån finns Cockpit som vanligt), t.ex. BA785 som
  startade 10:29 och följdes över Nederländerna på FL388.
- Matchningen sker på Swedavias anropssignal (det transpondern sänder,
  "BAW785"), annars på registreringen med eller utan bindestreck
  ("SEROH" mot "SE-ROH"). Flyglagrets kontakter läses högst var 20:e
  sekund medan tavlan visas.
- Är flyglagret avstängt erbjuder tavlans fot "Slå på", och raderna får
  sina knappar när de första positionerna kommit in.

### 2026-11-07 (flygplatstavla, steg 4: köer över terminalerna)
- När vyn stannar inom 20 km från Arlanda, Landvetter eller Bromma (under
  40 km höjd) får varje säkerhetskontroll en punkt och en etikett på sin
  egen position från Swedavia, t.ex. "T5 · 2 min · Snabbspår 0 min":
  grön under 5 minuter, gul 5–14, orange från 15 eller när Swedavia
  säger att kön svämmar över. Läses om var tredje minut medan vyn stannar.
- Etiketterna ritas av appens world-overlay (som övriga lager); ett klick
  på etikett eller punkt öppnar tavlans flik Säkerhet.
- Tavlans köer har knappen "Visa på kartan", som stänger tavlan och
  flyger in söderifrån över terminalen.
- Under dossierns filmiska ankomstrunda (30 s) rör sig kameran hela
  tiden; kortet och etiketterna kommer när rundan slutar eller avbryts.

### 2026-11-07 (flygplatstavla, steg 2: tavlan)
- Ny panel: en Swedavia-flygplats hela dag som en avgångstavla, med
  flikarna Avgångar, Ankomster och Säkerhet (den sista bara på Arlanda,
  Landvetter och Bromma). Raderna står i planerad ordning; en gul linje
  "Nu" visar var dagen är och tavlan scrollar dit när den öppnas.
  Försenade flyg visar ursprunglig och ny tid, avgångna dämpas, inställda
  blir röda och Swedavias egen rad ("Gå till gate", "Boarding",
  "Försenad till …") skiftar med split-flap.
- Klick på en rad fäller ut detaljer: flygbolag, codeshare, planerad,
  beräknad och faktisk tid, terminal, incheckningsdiskar, gate och dess
  öppettider, bagageband med första och sista väska, Schengen/utrikes/
  inrikes, anropssignal och flygplanets registrering.
- Sökfält (flygnummer med eller utan mellanslag, stad på svenska eller
  engelska, IATA-kod, flygbolag), knapp för i dag/i morgon och
  uppdatering var tredje minut medan tavlan är öppen och sidan syns.
- Öppnas med "Hela tavlan" vid varje flygplats i dossierns NU-flik, eller
  från kortet som dyker upp när vyn stannar över en Swedavia-flygplats
  (inom 6 km, under 25 km höjd). På telefon fyller tavlan skärmen.
- Flygplatslistan ligger nu i `src/data/swedaviaAirports.js`, delad av
  servern och tavlan. NU-fliken visar Swedavias rad i första hand.

### 2026-11-07 (flygplatstavla, steg 1: hela dagen på servern)
- Ny adress `/api/airport-board?iata=ARN` (`&date=tomorrow`,
  `&only=security`): en Swedavia-flygplats hela dag i båda riktningar,
  även flyg som redan gått, med anmärkningsraden från flygplatsens egna
  skärmar ("Gå till gate", "Försenad till 16:15", "Sista bagage") och dess
  ton, incheckningsdiskar, gatens öppning och stängning, bagageband,
  mellanlandningar, codeshare, registrering, anropssignal och
  Schengen/utrikes/inrikes. Köerna kommer med kontrollpunktens position.
- Dossierns NU-flik och tavlan läser samma dagslista (sparad tre minuter),
  så tavlan kostar inga extra anrop när dossiern redan visar flygplatsen.

### 2026-11-05 (flyg och säkerhetskontroll i stadsdossiern)
- Fliken NU visar nu flyg för städer inom 45 km från någon av Swedavias tio
  flygplatser (högst två, den största först – Stockholm får Arlanda och
  Bromma): nästa fyra avgångar och ankomster med destination, tid,
  Swedavias status (beräknad, planerad, inställt), flygbolag, terminal och
  gate. Sent på kvällen fortsätter tavlan på morgondagens flyg, märkta
  "i morgon".
- På Arlanda, Landvetter och Bromma visas även beräknad kö i
  säkerhetskontrollen per terminal (orange från 15 minuter).
- Nycklar: `SWEDAVIA_FLIGHTINFO_KEY` och `SWEDAVIA_WAITTIME_KEY` (gratis på
  apideveloper.swedavia.se, ca 10 000 anrop i månaden var). Svaren sparas
  fem minuter per flygplats och varje nyckel stannar vid 320 anrop per dygn;
  därefter visas senast hämtade tavla. Utan nyckel syns inget flyg.
- Källraden i panelen nämner nu Trafikverket, TomTom och Swedavia när
  deras uppgifter visas.

### 2026-11-05 (synk, utökad tur och mobil)
- Synk med originalet: 18 nya commits (bussar och BRT i Rio de Janeiro,
  leverantörens namn i Kontakter- och Cockpit-räknarna). Konflikterna i
  README och kollektivtrafikens flödeslista löstes genom att behålla båda.
- Turen "Sverige just nu" har två nya bilder före Arlanda: vattenföring i
  Norrland och strålningsövervakning (nu nio bilder, ca 85 s). Ett sparat
  scenprojekt där turen inte redigerats får de nya bilderna automatiskt;
  en redigerad tur lämnas orörd.
- Mobil: panelen STAD visas nu i Kontext-bladet (den saknade regler och
  blev osynlig på telefon) och tar sin egen höjd där; titelkortet vid
  ankomst ligger ovanför flikraden.

### 2026-11-05 (besökspass och filmisk ankomst)
- Stadsdossiern har en femte flik, PASS. Varje svensk ort du besöker får
  en stämpel som sparas i webbläsaren, och fliken visar hur många av de
  290 kommunerna du besökt, fyra utmaningar med förloppsstapel (alla 21
  residensstäder, en ort i varje län, tre orter norr om polcirkeln, alla
  kommuner) och de senaste stämplarna med datum.
- "Visa min resa på kartan" ritar stämplarna som guldpunkter på globen,
  sammanbundna i den ordning du besökte dem.
- Filmisk ankomst: första besöket i en ort ger ett titelkort (namn,
  invånare, grundår, län) och kameran cirklar långsamt ett varv runt
  centrum. Ett klick, en tangent, scrollhjul, en annan flygning, en scen
  eller cockpit avbryter direkt. Kan stängas av i PASS-fliken.
- Startvyn och delade länkar räknas inte som resor: under appens första
  20 sekunder ges ingen stämpel och ingen ankomst.
- Dossierns faktadel sparas bara tio minuter (i stället för ett dygn) när
  någon källa inte svarade, och servern loggar vilken.

### 2026-11-05 (tåg och köer i stadsdossiern)
- Fliken NU visar nu de sex nästa avgångarna från stadens station
  (Trafikverket: centralstationen före andra, inom 8 km) med destination,
  spår, tågtyp, beräknad tid och försening samt Trafikverkets orsak, och
  inställda tåg markerade. "Spår x" (ersättningsbuss) döljs.
- Under "Köer runt staden" listas de tre köer inom 12 km som ger störst
  fördröjning (TomTom Traffic Incidents): väg, längd, extra minuter och
  sträcka. Kräver TomTom-nyckeln; utan den visas inget avsnitt.
- Flikens delar visas var för sig så fort de kommer fram, i stället för
  att vänta på genomgångens väder (som också hämtar nyheter och kan ta
  över 10 sekunder).

### 2026-11-05 (stadsdossiern med senaste siffrorna)
- Tätortens folkmängd kommer nu från SCB:s årliga tabell inom senaste
  tätortsgränsen, t.ex. Gävle 86 981 (2025) i stället för Wikidatas
  86 533 (2023).
- Kommunens folkmängd, kvinnor och män kommer från SCB:s månadsstatistik,
  t.ex. Gävle 104 008 (augusti 2026). Kolada är kvar som reserv och för
  tioårskurvan.
- Kommunvalet är 2026 års slutliga resultat från Valmyndigheten, med
  valdeltagande. Lokala partier på minst 3 % visas med namn (t.ex.
  Skärgårdspartiet i Värmdö), övriga summeras. Valmyndigheten har bara
  Excel-filer, så servern hämtar den en gång (ca 11 MB), packar bara upp
  de två kommunbladen och sparar resultatet i `.gev-cache/city-dossier/`.
  SCB har ännu inte lagt in valet 2026 i sitt API.
- Wikipedias inledning kan fortfarande nämna äldre siffror; den texten är
  Wikipedias egen.

### 2026-11-05 (stadsdossier)
- Ny panel STAD i högerkanten. När kameran stannar under 80 km höjd och
  mitten av vyn ligger inom 2 mil från en svensk kommuns centralort visar
  den orten i fyra flikar:
  - OM STADEN: stadsvapen, foto och inledning från Wikipedia (med
    källangivelse och länk), grundår och höjd över havet (Wikidata).
  - BEFOLKNING: tätortens och kommunens folkmängd, kvinnor/män,
    medelålder och en kurva över de senaste tio åren (Kolada).
  - SAMHÄLLE: skattesats, medianinkomst, arbetslöshet, valdeltagande och
    partiernas andelar i senaste kommunvalet som staplar (Kolada).
  - NU: väder och varningar (SMHI och Krisinformation via cockpitens
    genomgång), närmaste luftmätning, Polisens händelser i kommunen senaste
    dygnet, sol upp och ned (midnattssol och polarnatt i norr) och en knapp
    som spelar lokalradio.
- Panelen öppnas av sig själv första gången, som Senaste bilder.
  Faktadelen hämtas via `/api/city-dossier` och sparas ett dygn per kommun.
- Lokalradion söker först "P4 <stad>", sedan "P4 <län>" och tar annars
  närmaste svenska station. Radiokatalogen innehåller bara P4 Stockholm
  och P4 Göteborg, så de flesta städer får närmaste av dem.
- Wikidata-uppslaget tar den föredragna folkmängdsuppgiften (Stockholm har
  en per kommundel) och provar flera namn på centralorten (t.ex.
  "Salemstaden" och "Salem").

### 2026-11-05 (vattenföring från SMHI)
- Nytt lager "Vattenföring (Sverige)" (delningstoken `0o`), under Väder:
  SMHI:s mätstationer i vattendragen (vid testet 154), med storlek och
  färg efter senaste kvartens flöde (under 1, 1–10, 10–50, 50–150 och
  150 m³/s eller mer) och flödet skrivet bredvid de största. Ett klick
  ger ett kort med flödet, om det stigit, sjunkit eller legat still
  senaste timmen, vattendrag och avrinningsområde samt mättid.
- En enda förfrågan till SMHI:s hydrologi-API ger alla stationer, högst
  var 15:e minut och bara när lagret frågar. Vattenstånd och
  vattentemperatur finns inte för alla stationer på en gång i API:t och
  visas därför inte.

### 2026-11-05 (strålning från Strålsäkerhetsmyndigheten)
- Nytt lager "Strålning (Sverige)" (delningstoken `0p`), under
  Infrastruktur: Strålsäkerhetsmyndighetens gammastationer, det nationella
  varningsnätet, med senaste timmens omgivningsdosrat i µSv/h. Färgerna är
  SSM:s egen skala, värdet står bredvid varje station och ett klick ger ett
  kort med värdet, den normala bakgrunden i Sverige (0,05–0,3 µSv/h) och
  mättiden. Stationer i service visas grå; flyttade stationer som tystnat
  i tre dagar tas bort (vid testet 23 aktiva, 2 i service).
- Källan är det GeoJSON-dokument SSM:s öppna karta läser
  (karttjanst.ssm.se/gammastationer). Ingen nyckel, men ingen licens anges,
  så SSM anges som källa med länk. EURDEP valdes bort: där tillhör datan
  varje land och kräver skriftligt tillstånd.

### 2026-11-05 (scenen "Sverige just nu")
- Scener: ny inbyggd tur, "Sverige just nu" (ca 65 s, sju bilder), sist i
  scenlistan. Den visar SMHI:s varningar över landet, väder nu, tåg och
  störningar runt Stockholm, elflöden mellan elområdena, norrsken över
  Kiruna, sjöväder i skärgården och till sist planen runt Arlanda. Varje
  bild tänder sitt eget lager och släcker de andra. Ett sparat scenprojekt
  får turen automatiskt efter "Omniscience Pullback". Scener kan inte följa
  ett plan eller gå in i cockpit (originalets scenspelare stänger av
  spårning under uppspelning), så turen slutar ovanför Arlanda. Bilden med
  tåg väntar några sekunder första gången medan kollektivtrafiken laddas,
  och norrskenet syns bara när det är mörkt.

### 2026-11-05 (svensk lägesbild i cockpiten)
- Cockpit: när planet är inom 50 km från en svensk kommuns centralort
  hämtar genomgången svenska källor. Plats blir orten och länet (t.ex.
  "Kopparberg, Örebro län") i stället för originalets grova naturområde
  ("Northern European Plain"). Temperatur, vind, himmel och nederbörd
  kommer från SMHI:s punktprognos för aktuell timme ("Väderdata från
  SMHI"). Lokalt-sidan listar SMHI-varningar som gäller där planet är och
  VMA i hela landet eller inom 10 mil, annars "Inga varningar gäller".
  Nyheterna söks på svenska, senaste veckan och nyast först (SVT, SR,
  lokaltidningar). Sveriges Radios eget API provades men har inga färska
  lokala nyheter för de flesta P4-regioner. Utanför Sverige är allt som
  i originalet.
- Synk med originalet: inget nytt sedan förra synken. Hämtningen av
  originalet tar nu bara `main`; originalets sidogrenar saknade objekt och
  fick `git fetch` att avbrytas.

### 2026-11-05 (cockpit direkt från ett klickat plan)
- Cockpit: när ett plan är valt visas en COCKPIT-knapp nere till höger vid
  kartan. Ett klick (eller `C`) slår på Kontakter om det är avstängt och går
  direkt in i cockpit på samma plan, precis som röstkommandot "Enter
  cockpit". Misslyckas det stängs Kontakter igen. I originalet låg knappen
  bara i Kontext → Kontakter, och `C` gjorde ingenting förrän Kontakter var
  på. Originalets test som kräver att knappen saknas är ändrat därefter.

### 2026-11-05 (klickkort för luftkvalitetsstationer)
- Luftkvalitet: ett klick på en stations ring öppnar nu ett kort med
  stationens namn, EAQI-värde och hälsorisk, de uppmätta halterna
  (t.ex. "NO2 4.9 · PM10 12.9 µg/m³"), mättiden och källan (SMHI eller ECCC).
  Klick på tom mark stänger kortet; det uppdateras vid ny data och stängs om
  stationen slutar rapportera. Originalet hade inget kort för stationerna.
- Radbrytningen `foldText` ligger nu i `src/ui/cardText.js` så att
  luftkvalitetspaketet kan använda den utan att dra med SMHI-varningarnas
  moduler; SMHI-varningarna, Polisen, Sveriges Radio och störningslagret
  importerar den därifrån.

### 2026-11-05 (luftkvalitetslistan räknar det som syns på skärmen)
- Luftkvalitet: listan "sämsta mätningarna i vyn" missade stationer nära
  skärmens överkant. Cesiums vyrektangel provar bara skärmens fyra hörn, och på
  en glob når mitten av överkanten längre norrut än hörnen (vid testet slutade
  rektangeln vid 64,9° N fast Luleå och Piteå på 65,3–65,6° N syntes). Listan
  tar nu med de stationer vars punkt ligger inom bilden och på globens synliga
  sida.

### 2026-11-05 (luftkvalitetslistan följer kameran)
- Luftkvalitet: Väder-kortets lista "sämsta mätningarna i vyn" räknades bara om
  när ny data kom (var 20:e minut), så den kunde visa Stockholm när man tittade
  på Gävle. Listan räknas nu om varje gång kameran har stannat. (Felet finns i
  originalet men märktes först när svenska stationer kom till.)

### 2026-11-05 (störningskortet radbryts)
- Kollektivtrafikstörningar: kortets rader radbryts inte av sig själva, så ett
  långt meddelande blev en enda rad som gick utanför skärmen åt båda håll.
  Rubrik och meddelandetext viks nu till rader om högst 80 tecken (rubrik högst
  2, text högst 3 rader), som SMHI-varningarna och Polisens händelser redan gör.

### 2026-11-05 (kollektivtrafikstörningar från Trafiklab)
- Nytt lager "Kollektivtrafikstörningar (Sverige)" under Events: de 16
  regionala trafikbolagens aktuella störningar (GTFS-RT ServiceAlerts) som
  punkter vid de hållplatser de gäller. Rött = hållplats stängd eller
  trafikeras inte, gult = flyttad, blått = annan störning. Klick visar
  trafikbolagets meddelande och hur länge det gäller.
- Använder den befintliga nyckeln `TRAFIKLAB_GTFS_RT_KEY` (ingen ny nyckel).
  Hämtas högst var 15:e minut och bara när lagret är på, ca 64 anrop i timmen
  av nyckelns månadskvot.
- Hållplatsernas lägen kommer ur trafikbolagens statiska GTFS (`stops.txt`) i
  samma nedladdning som linjenumren, så lagret kostar inga extra statiska
  nedladdningar framöver. De statiska nedladdningarna görs nu en i taget
  (Trafiklab svarade 429 på många samtidiga), och en tom koordinat i
  `stops.txt` räknas som saknad i stället för 0.
- Hallandstrafiken har inget störningsflöde (404) och visas därför utan
  störningar. Delningskod `0q`.
- Första körningen: Trafiklab svarade 429 på de statiska nedladdningarna för
  Skåne, Dalarna, Gävleborg och Västernorrland (nyckelns kvot). De behåller
  sina linjenummer och försöker igen efter 6 timmar; deras störningar syns
  när hållplatserna är hämtade.
### 2026-11-04 (kraftsystemet från Svenska kraftnät)
- Nytt lager "Kraftsystemet (Sverige)" under Infrastructure: en pil på var och
  en av de 14 förbindelserna till och mellan elområdena SE1–SE4 (och till
  Norge, Finland, Danmark, Tyskland, Polen och Litauen), i flödesriktningen och
  lika tjock som flödet, med MW utskrivet. Blått = mellan svenska elområden,
  grönt = in till Sverige, orange = ut från Sverige.
- Klick på ett elområde: import och export, varje förbindelses flöde, och
  Sveriges produktion (kärnkraft, vatten, vind, övrigt) och förbrukning just nu.
- Data: Svenska kraftnäts kontrollrum (samma tjänst som sidan
  svk.se/om-kraftsystemet/kontrollrummet använder, ingen nyckel) via
  `/api/power-grid`, högst var 5:e minut. Tjänsten är odokumenterad och har
  ingen publicerad licens; källan anges som Svenska kraftnät.
- Delningskod `0r`.
### 2026-11-04 (luftkvalitet i Sverige från SMHI)
- Lagret "Air quality" (Luftkvalitet) under Weather visar nu även svenska
  mätstationer, inte bara Kanada. Varje station får det europeiska
  luftkvalitetsindexet EAQI (1–6) efter sitt sämsta ämne av NO2, PM10, PM2.5
  och O3, och färgas med lagrets fyra band (1–2 låg, 3 måttlig, 4 hög, 5–6
  mycket hög). Kortet visar halterna, t.ex. "NO2 23,7 · PM10 12 µg/m³".
- Data: SMHI:s Datavärdskap luft (öppna data, CC BY 4.0, ingen nyckel) via
  `/api/air-quality-se`. SMHI har ca 1 300 serier för de fyra ämnena men de
  flesta är nedlagda, så servern letar upp de aktiva en gång i veckan (tar ett par
  minuter, sparas i `.gev-cache/smhi-air-quality-series.json`)
  och hämtar sedan bara dem, högst var 15:e minut. Första gången lagret slås
  på visas Kanada direkt och Sverige när sökningen är klar.
- EAQI räknas här på timvärden för alla fyra ämnena (EEA använder
  dygnsmedel för partiklar), så partikelvärdena kan slå något snabbare.
- Kanada (ECCC AQHI) ligger kvar. Faller ett av nätverken visas det andra.
### 2026-11-04 (väder nu och prognos från SMHI)
- Nytt lager "Väder nu (Sverige)" under Weather: SMHI:s ca 185 väderstationer med
  senaste timvärdet, färgade efter lufttemperatur (knapp VIND byter till
  medelvind). De kallaste (eller blåsigaste) värdena skrivs ut (knapp VÄRDEN).
- Klick på en station: "Nu: +2,7 °C, vind 1,0 m/s, byar 2,0, 0,0 mm senaste
  timmen", sedan SMHI:s prognos för platsen – närmaste dygnet med väderikon,
  lägsta/högsta temperatur, byar och nederbörd – och de tre följande dagarna.
- Data: SMHI metobs (fyra parametrar, var 10:e minut) och SMHI:s nya
  punktprognos snow1g (som ersatt pmp3g), båda CC BY 4.0 utan nyckel. Prognosen
  hämtas först när man klickar och sparas en halvtimme per plats.
- Delningskod `0s`. Punkt 2 och 3 från listan blev samma lager.

### 2026-11-04 (norrskensprognos)
- Nytt lager "Norrskensprognos" under Weather: NOAA:s OVATION-modell, chansen för
  norrsken rakt ovanför den närmaste halvtimmen, som ett mjukt lysande band på
  110 km höjd (där norrskenet lyser) över norra halvklotet. Grönt från ca 5 %,
  gult från 30 %, rött från 50 %.
- Panelen visar Kp-index (0 lugnt – 9 extrem storm) och chansen över Kiruna,
  Luleå, Umeå, Östersund, Sundsvall, Västerås, Stockholm, Göteborg och Malmö.
- Fri amerikansk data (NOAA SWPC), ingen nyckel, uppdateras var 10:e minut.
  Delningskod `0t`. I kväll: Kp 1,7, 22 % över Kiruna.

### 2026-11-04 (synk med originalet, sen kväll)
- 34 nya commits: bränder (NASA FIRMS) visas som värmekarta på avstånd, med färg
  från glöd till vitglödgad, filter för brandintensitet (FRP) och säkerhet, och en
  reglage för fläckstorlek; arabisk chatt-autokomplettering. De nya brandtexterna
  översattes till svenska. Bara listan över texter som är samma som engelska
  krockade; den slogs ihop per språk.

### 2026-11-04 (sjöväder från Sjöfartsverket)
- Nytt lager "Sjöväder (Sverige)" under Weather: Sjöfartsverkets ViVa-stationer
  (ca 160 med mätvärden: egna, SMHI:s och hamnarnas) längs kusten, i Vänern,
  Vättern, Mälaren och kanalerna. Färg efter medelvind (upp till 4, 4–8, 8–13,
  13–20 kuling, över 20 storm m/s) eller, med knappen VATTENSTÅND, efter
  vattenstånd mot medelvattenstånd. Värdena skrivs ut för de stationer som
  sticker ut mest (knapp VÄRDEN). Grå prick = stationen mäter inte det som visas.
- Klick ger kort med vind, byvind och riktning, vattenstånd, vatten- och
  lufttemperatur, våghöjd och mättid.
- ViVa svarar en station per anrop, så servern går igenom alla, sex åt gången
  (ca 2,5 s), högst var 10:e minut och bara när lagret är på. Ingen nyckel.
  Delningskod `0u`. I kväll blåser det mest i Bottenviken, ca 12 m/s.

### 2026-11-04 (Sveriges Radios trafikmeddelanden)
- Nytt lager "Trafikmeddelanden (SR)" under Events: de meddelanden SR:s
  trafikredaktioner publicerar (ca 150 i kväll) som punkter, färg och storlek
  efter prioritet: mycket allvarlig (röd), stor händelse (orange), störning (gul),
  information (blå), mindre störning (grå). Knappar VÄGTRAFIK, KOLLEKTIVTRAFIK,
  PLANERAT (av från början) och ÖVRIGT.
- Klick ger kort med typ och väg, plats, meddelandet och tid.
- Sveriges Radios öppna API, ingen nyckel; innehållet visas som SR publicerar det,
  med SR som källa. Hämtas var 3:e minut. Delningskod `0v`.

### 2026-11-04 (elpris per elområde)
- Nytt lager "Electricity Prices (Sweden)" (svenska: Elpris) under Infrastructure:
  de fyra elområdena SE1 Luleå, SE2 Sundsvall, SE3 Stockholm och SE4 Malmö som
  färgade punkter med pris, t.ex. "SE3 · 1,31 kr". Knappar: NU (kvarten nu,
  standard), IDAG (dagens snitt) och IMORGON (morgondagens snitt, när auktionen
  publicerat det).
- Färger: grönt upp till 0,50 kr/kWh, gulgrönt till 1, gult till 2, orange till 3,
  rött över 3. Klick ger kort med priset nu, dagens lägsta/högsta med klockslag,
  snitt och morgondagen.
- Spotpris per kvart från elprisetjustnu.se (Nord Pool, gratis, ingen nyckel),
  utan moms, nätavgift och energiskatt. Ingen öppen karta över elområdenas
  gränser används; varje område är en punkt inne i området.
- Delningskod `0w`; röststyrningen hoppar över lagret.

### 2026-11-04 (VMA och krisinformation)
- Varningslagret "Weather Warnings (Sweden)" visar nu också Krisinformation.se:
  VMA (viktigt meddelande till allmänheten) som stora röda punkter och
  myndigheternas krisnyheter från de senaste tre dygnen som blå punkter.
  Knappen KRISINFO slår av och på; den är på från början.
- Meddelandena anger ett område men sällan en koordinat: en kommun hamnar vid
  centralorten, ett län i snittet av länets centralorter och "hela Sverige" mitt
  i landet (Flataklocken). Kortet säger vilket, visar ingressen, tid och avsändare
  och öppnar meddelandet på krisinformation.se. Texten är svenska, som MSB
  publicerar den.
- Hämtas tillsammans med SMHI:s varningar var 5:e minut (ingen nyckel). Om
  Krisinformation inte svarar fungerar varningarna ändå och senaste listan behålls.
- I kväll: ingen VMA, två krisnyheter för hela landet.

### 2026-11-04 (tågförseningar)
- Tågen i Transit färgas efter försening: lila som förut när de går i tid,
  rosa vid 3–14 minuter sent och magenta vid 15 minuter eller mer (färger som
  inget annat trafikslag använder).
- Tågkortet visar förseningen överst, t.ex. "7 min sen · avgick från Stockholm C",
  och slutstationen ("Mot Uppsala C").
- Data: Trafikverkets `TrainAnnouncement` (samma nyckel). Servern hämtar
  stationsanropen sedan förra hämtningen, högst en gång per minut, och sparar
  det senaste per tåg i tre timmar; stationsnamnen hämtas en gång per dygn.
  Misslyckas en hämtning behålls de senaste förseningarna och positionerna
  påverkas inte. I kväll hade 199 av 203 tåg en försening kopplad.

### 2026-11-04 (svenskt gränssnitt)
- Appen finns nu på svenska: alla ca 3 000 texter i `src/i18n/locales/sv.json`.
  Webbläsare på svenska får svenska direkt; annars väljs Svenska under
  språkknappen (globen nere till höger) eller med `?lang=sv` i adressen.
- Stil och ordlista står i `docs/translations/sv.md` (t.ex. lager, flöde, luftfartyg,
  fartyg, tagning, förval, väglag, notis). Imperativ utan "du", sammansatta ord
  ihop, decimalkomma och mellanslag före enheter och %. Siffror och datum
  formateras svenskt av webbläsaren (−0,8 °C).
- Med svenska som språk visar SMHI-varningarna SMHI:s egen svenska text.
- 157 texter är medvetet samma som på engelska (koder som HDG och FOV,
  produktnamn, städer, musikgenrer, ord som stavas likadant); de står under
  `sv` i `src/i18n/same-as-english.json`.
- Några långa etiketter kortades så att de får plats, t.ex. VISUELLA FÖRVAL.

### 2026-11-04 (Polisens händelser)
- Nytt lager "Police Events (Sweden)" under Events: Polisens 500 senaste
  händelsenotiser (öppna data, ingen nyckel, källa Polismyndigheten) som prickar
  färgade efter kategori: våld och hot, trafik, bränder och olyckor, stöld och
  skadegörelse, narkotika och fylleri, försvunna personer, övrigt. Knappar för
  24 H (standard), 3 DAYS och ALL (ca 10 dagar); länens natt- och
  kvällssammanfattningar ligger bakom SUMMARIES.
- Polisens API ger bara länets mittkoordinat. Kommunen står däremot sist i
  rubriken ("… Trafikolycka, Göteborg"), så servern placerar varje notis vid
  kommunens centralort ur en tabell över alla 290 kommuner (genererad från
  Wikidata, CC0). Flera notiser på samma ort sprids i en spiral runt centralorten
  så att alla går att klicka på; notiser för hela länet har vit ring och ligger i
  länets mitt. Kortet säger rakt ut att platsen är ungefärlig.
- Klick på en prick ger rubrik, sammanfattning, tid och länk till notisen på
  polisen.se. Notiserna är preliminära och publiceras ofta några timmar efteråt.
- Delningskod `0x`. Röststyrningen hoppar över lagret, som för de andra svenska
  lagren.

### 2026-11-04 (SMHI:s vädervarningar)
- Nytt lager "Weather Warnings (Sweden)" under Weather, direkt under Rain radar: SMHI:s
  konsekvensbaserade vädervarningar (CC BY 4.0, ingen nyckel) som ytor i gult, orange
  och rött. Varningar som inte börjat än ritas blekare med streckad kant (knapp UPCOMING).
  SMHI:s meddelanden, t.ex. risk för vattenbrist, höga flöden och brandrisk, ligger bakom
  knappen MESSAGES eftersom de ofta täcker hela län i veckor.
- Klick på en yta ger ett kort med nivå och händelse, område och län, tidsfönster,
  "Vad händer?" och första rådet ur "Vad ska jag tänka på?". Texten är på svenska när
  appen är på svenska och annars på engelska (SMHI skriver båda). Klick på kortet öppnar
  SMHI:s varningssida.
- Servern hämtar SMHI:s varnings-JSON var 5:e minut (`/api/smhi-warnings`) och visar
  senaste läget som inaktuellt i upp till en timme om SMHI inte svarar.
- Delningskod `0y`. Röststyrningen hoppar över lagret, som för vägvädret.

### 2026-11-04 (vägväder)
- Nytt lager "Road Weather (Sweden)" under Events, direkt under väglaget: Trafikverkets
  ca 830 vägväderstationer (samma nyckel som kamerorna, CC0). Prickarna färgas efter
  vägbanans temperatur (knapp AIR byter till lufttemperatur) i klasserna ≤ −10, −10…−5,
  −5…0, 0…+3, +3…+8 och över +8 °C. Inzoomat skrivs temperaturen bredvid varje station
  (knapp VALUES).
- Vit ring = halkrisk, appens egen bedömning: vägbanan ≤ 0 °C och kallare än daggpunkten
  (rimfrost) eller nederbörd på den, eller is/snö uppmätt av en vägbanesensor när vägen
  är högst +1 °C. Knappen ICE RISK ONLY visar bara de stationerna.
- Klick på en station ger ett kort med vägbana, luft, daggpunkt, fukt, vind och byar,
  nederbörd senaste 30 min, sikt under 10 km, vägbanesensorns läge och friktion (där den
  finns) och mättid. Data uppdateras var 5:e minut; stationer utan mätning på 6 timmar
  visas inte.
- Svenska lager får delningskoder bakifrån i serien `00`–`0z`: vägväder är `0z`, nästa blir
  `0y`, `0x` … Originalets nästa lager tar `00`, `01` …, så de krockar inte på länge.
  (Koder längre bak, som `zz`, skulle göra varje delningslänk ~170 byte längre.)
- Röststyrningen hoppar över vägvädret: originalets röstprompt är redan vid sin
  storleksgräns, precis som för deras eget luftrumslager.
- Trafikverkets gemensamma serverdel (nyckel, cache, stale-läge) ligger nu i
  `server/providers/trafikverketProxy.js` och delas av väglag och vägväder.

### 2026-11-04 (synk med originalet, kväll)
- 28 nya commits från originalet: kameradata för Bosch MIC, infrastrukturlagrets
  markprovtagning och rättade översättningar för textchatten. Språkfilerna krockade
  bara där båda sidor lagt till texter sist; de slogs ihop nyckel för nyckel.

### 2026-11-04 (OPERA-radar för Europa)
- Ny radarknapp "Europe" i Rain radar: EUMETNETs OPERA-komposit av ett 150-tal
  europeiska väderradarer (CC BY 4.0, ingen nyckel), var 5:e minut med ~4 minuters
  fördröjning. Fyller luckorna utanför SMHI:s täckning – norska kusten, Finland,
  Danmark, Baltikum – och resten av Europa. Nordics (SMHI) är fortfarande standard.
- Servern läser OPERA:s GeoTIFF (1 km, Lambert azimutal ytriktig projektion),
  krymper till 2 km med starkaste ekot per ruta och räknar om till
  latitud/longitud; samma färgklasser som SMHI från 5 dBZ och samma tunna
  täckningslinje.
- Skillnad mot SMHI: OPERA visar starkaste ekot på någon höjd, så nederbörd i
  luften som inte når marken syns också (t.ex. runt fronter) och bilden kan se
  blötare ut. I fjällen ser norska radarer också skurar som svenska radarer
  skjuter över. OPERA:s regnintensitetsprodukt (RATE) provades men kommer bara
  var 15:e minut och stämde inte bättre med SMHI.
- Delningslänk: `lo=v.p.e` (Europe), `v.p.n` (Nordics), `v.p.u` (USA).

### 2026-11-04 (radarns täckningsgräns)
- En tunn ljus linje markerar kanten på SMHI:s radartäckning. Innanför betyder
  "inget" uppehåll; utanför (t.ex. Norges väst- och nordkust, östra Finland) finns
  ingen data. Jämfört med MET Norways nordiska radarbild: över Sverige stämmer
  SMHI-bilden (nästan torrt 2026-11-04 förmiddag); skurarna längs norska kusten
  ligger utanför SMHI:s räckvidd.

### 2026-11-04 (SMHI-radar)
- Ny radarprodukt "Rain radar · Nordics" från SMHI:s öppna radarkomposit, standard
  i radarlagret (knapp för USA finns kvar). Servern räknar om SMHI:s bild från
  SWEREF 99 TM till latitud/longitud, tar bara med färgade nederbördspixlar och
  bygger tidslinjen av de senaste 13 bilderna (en timme, var 5:e minut).
- Teckenförklaring från SMHI:s färgklasser (5–55+ dBZ); källangivelse SMHI (CC BY 4.0).

### 2026-11-04 (kamerapanelens startkamera)
- Kamerapanelen startar på kameran närmast vyn (t.ex. Vallbymotet i Västerås) i
  stället för katalogens första kamera i Austin. Under 30 s efter start följer valet
  med när vyn sätter sig (inflygning, sparad vy); en kamera du själv väljer
  (klick, PREV/NEXT, listan, NEAREST, delningslänk) ändras aldrig.

### 2026-11-04 (startvy)
- Ny laddning utan delningslänk flyger till Västerås i stället för Austin, TX
  (`HOME_VIEW` i `src/camera.js`); laddningstexten "Flying to {place}..." översatt
  till alla 11 språk. En sparad vy i adressfältet vinner fortfarande.

### 2026-11-04 (synk med originalet)
- Hämtade 51 nya commits från bilawalsidhu/gods-eye-view: bl.a. lagret
  "Prohibited & Restricted Airspace" (FAA, drönarluftrum), kamerakällan Houston
  (TranStar, avstängd utan TxDOT:s tillstånd) och skriven AI-chatt.
- Originalets drönarlager tog delningstoken 8, så "Road Conditions (Sweden)"
  flyttade till token 9. Testernas låsta antal och token-fixturer följer med.

### 2026-11-04
- Kamerabilder: Trafikverket har bytt bildadresser till
  `…/v2/Images/data/road.infrastructure.camera/…`; valideringen följer nu det nya
  formatet (alla 1 553 kameror i stället för 804).
- Kamerahöjd: alla svenska kameror har fått verklig markhöjd; reservhöjden är
  nätets median 33 m (var 60 m, vilket fick kameror vid Mälaren att sväva ~58 m).
- Kamerariktning: väglagskameror (749 st) publicerar ingen riktning och riktas nu
  längs närmaste väg i NVDB. Axeln stämmer inom 30° för 85 % av kamerorna med känd
  riktning; fram/bak är osäkert och de visas därför som uppskattade (ESTIMATED).
- Tåg: tågflödet räknas uttryckligen som tåg (hastighetstak ~400 km/h), så tåg i
  ~200 km/h inte längre stoppas som "omöjlig förflyttning".
- Väglag och händelser: avstängda vägar egen kategori (vit prick, röd ring);
  hastighetsbegränsningar och körfältsavstängningar samlade som "mindre", dolda som
  standard; inga blå händelsefärger (blått = is/snö); händelsesträckor streckade.

### 2026-11-03
- Trafikverkets vägkameror som ny kamerakälla.
- Trafikverkets tåg och Trafiklabs regionala kollektivtrafik i kollektivtrafiklagret,
  med nycklar på serversidan och täckning i tre cirklar så att Oslo och Helsingfors
  inte hämtar svensk data.
- Nytt lager "Road Conditions (Sweden)" (delningstoken 9; var 8 tills originalets drönarlager tog den), översatt till appens
  11 språk.
