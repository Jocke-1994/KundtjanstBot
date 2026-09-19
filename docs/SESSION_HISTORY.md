# Session History

## 2026-09-17/18 (session 28)
- Joakim testade händelsefrågor live i Samhällsinformations chatt ("Har det
  hänt något i Jönköping idag?") och fick "Något gick fel, försök igen."
  istället för ett svar — skickade en skärmdump av felet
- Diagnos via Railway-loggar (KundtjanstBot-backend, inte Samhällsinformation
  — första försöket fick fel loggkälla): `Claude API 400: "tools: Input
  should be a valid array"`. Lokal JSON-repro bekräftade orsaken:
  `ClaudeService.CallClaudeAsync` skickade alltid med `tools`-nyckeln sedan
  #238 (array eller `null`), och Anthropics API avvisar `"tools": null` —
  nyckeln måste utelämnas helt, inte bara sättas till null
- Omfattning värre än den enskilda frågan: samma fel kan drabba **all
  chatt** för tenants utan `EventsSearchUrl` konfigurerad, inte bara
  händelsefrågor
- fix: bygg request-body som `Dictionary<string, object?>` och lägg bara
  till `tools` när `useTools` är sant (PR #240, Closes #239)
- Verifierat: dotnet build (0 fel/varningar), npm run build (OK), fristående
  JSON-serialiseringstest som bekräftar att `tools` nu utelämnas korrekt.
  `tests/run-tests.ps1` fortsatt överhoppad (#191). Manuell verifiering i
  skarp drift rekommenderas efter merge
- Städade även bort en stray "claude"-textrad som legat okommitterad i denna
  fils rubrik sedan tidigare

## 2026-09-12/13 (session 27)
- Roll-labels (`roll:användare`/`roll:kund`/`roll:superadmin`) skapade och
  applicerade på 21 av 22 öppna issues (#191 undantaget, ren dev-tooling).
  Ny boardstatus `Idé` tillagd före `Todo` (native option-id, Todo/In
  Progress/Done behöll sina gamla ID:n) — #164, #203, #205, #206, #209
  flyttade dit som ovettade
- Joakim utvecklar parallellt **Samhällsinformation** (separat repo, egen
  Claude-session) — första riktiga kunden. Klistrade in frågor från den
  sessionen om launch-readiness. Se [[project_samhallsinformation_cross_repo]]
  i minnessystemet
- Svarade på tre launch-readiness-frågor genom att faktiskt läsa koden
  (inte gissa): ingen disclaimer visas för riktiga tenants (bara den gamla
  Lumio-demovyn har en hårdkodad), `LOW_CONFIDENCE`-mekanismen är modellens
  egen självskattning utan oberoende verifiering, och — viktigast — kollade
  `/api/public/8/config` live och hittade `hasEscalation: false` för
  Samhällsinformation trots att #221/#222 byggdes med dem som målgrupp
- feat: generisk varningstext i chatten (PR #234, Closes #233) — "Svar kan
  innehålla fel — dubbelkolla viktig information." i både chat.js och
  Chat.jsx, gäller alla tenants
- Rättade ett eget fel innan det byggdes: föreslog `SupportEscalationUrl`-
  fält i admin, men det fanns redan (`CompaniesPanel.jsx` rad 415-425) — min
  grep missade det pga camelCase vs PascalCase. Stängde det onödiga issuet
  (#232) direkt
- Skrev en tenant-specifik systemprompt åt Samhällsinformation tillsammans
  med deras Claude-instans (fram och tillbaka via Joakim) — upptäckte att
  frågan "Vad har hänt i Stockholm idag?" avslöjade att en tom systemprompt
  är farligare än avsaknad disclaimer: ingen ämnesspärr fanns mot att boten
  gissar på riktiga händelser. Slutversionen inkluderar en uttrycklig spärr
  mot att svara på live-händelsedata
- fix: `SystemPrompt` saknades i `AdminController`s API-svar (PR #236,
  Closes #235) — sparades korrekt i databasen men visades tom vid
  återöppning eftersom `GET`/`PATCH /api/admin/companies` aldrig
  returnerade fältet. Ren visningsbugg, ingen dataförlust. Bekräftat
  åtgärdat av Joakim i skarp drift
- Bot-namn **IRIS** fortsatt provisoriskt, ej implementerat i kod
- feat: live-händelsefrågor i chatten via Claude tool-use (PR #238,
  Closes #237) — boten kan nu svara på t.ex. "Vad har hänt i Stockholm
  idag?" genom att anropa Samhällsinformations nya publika endpoint
  (`GET /api/events/search-public`), specad fram och tillbaka mellan de
  två Claude-sessionerna. Bara aktivt för tenants med nya
  `Company.EventsSearchUrl` konfigurerad
  - `EventsSearchService` trunkerar `content` till 600 tecken/händelse
    (Krisinformation kan annars vara en hel artikel, upp till ~2500 tecken)
  - `ClaudeService.SendAsync` fick en enrundad tool-use-loop — känd
    begränsning: om Claude vill söka igen efter första resultatet faller
    det tillbaka på ett generiskt felmeddelande. Medvetet uppskjutet,
    Joakim vill hellre se om det faktiskt behövs via loggarna
    (`usedTool: true` + kort/konstigt svar) innan det byggs ut
  - Viktig fix upptäckt under arbetet: verktygsassisterade svar cachas nu
    INTE i KB (`ChatController` skippar `_kb.AddEntry` när
    `result.UsedTool`) — annars hade dagens tidskänsliga svar serverats
    som "sanning" på en liknande fråga imorgon via `FindEntry`s
    fuzzy-matchning
  - Under specrundan hittade vi en 500-bugg i Samhällsinformations
    `from`/`to`-datumparsning (kraschade på allt utom full ISO-8601 med
    `Z`) — de fixade den innan vi började bygga
  - **Öppet efter merge:** Samhällsinformations systemprompt säger
    fortfarande uttryckligen att boten saknar tillgång till
    live-händelsedata — måste uppdateras av dem, annars används det nya
    verktyget aldrig. Inte bekräftat gjort än

## 2026-09-10/11 (session 26)
- Rollgenomgång: strukturerade upp vad slutanvändare, kund (admin-dashboard-
  tenant) och superadmin (Joakim) ska kunna göra idag vs. vad som saknas.
  Resulterade i fem nya issues: #223 (widget-anpassning färg/position),
  #224 (testläge/förhandsgranskning), #225 (statushälsa superadmin),
  #226 (KB-ändringshistorik), #227 (kvot/användningssynlighet)
- Återupplivade GitHub Project **"KundtjanstBot MVP"** (#10) som riktig
  backlogg — hade bara legat oanvänd sen de 11 första scaffold-issuesen.
  Alla öppna issues tillagda under status `Todo`. `docs/CURRENT_SPRINT.md`
  slimmad till att peka på boardet istället för att duplicera listan
- Hittade och rättade eget fel: #227 refererade felaktigt till "#204-
  området" som beroende för prisnivåer — #204 handlar egentligen om
  KB-utökning, inte prissättning. Skapade #228 ("Riktiga prisnivåer med
  funktionsmatris") och länkade #227 som **native blocked by #228** via
  GitHub GraphQL (`addBlockedBy`) — inte en label, se resonemang i chatten
- Diskuterat men INTE genomfört än: roll-labels (`roll:användare/kund/
  superadmin`) på boardet, samt en egen `Idé`/`Brainstorm`-statuskolumn
  före `Todo` för ovettade förslag (t.ex. #164, #203, #205, #209) — plocka
  upp det här igen om det blir aktuellt
- Bot-namn: **IRIS** valt provisoriskt ("tillsvidare") — se minnessystemet,
  `project_bot_naming.md`. "Lumio" ligger kvar i koden, ej omdöpt än
- feat: ny ikon + pillerform för chattbubblan (PR #231, Closes #230)
  - `#lumio-bubble` i `backend/wwwroot/chat.js`: cirkel (56×56, 50%) →
    piller (64×48, radius 24px). Standard-SVG:n byts från outline-bubbla
    till fylld rundad bubbla med svans + prickhål (hålet ritas i knappens
    egen bakgrundsfärg). Samma formändring för `.lumio-has-logo`-varianten
  - Baserat på en referensbild Joakim skickade; godkänt efter
    förhandsgranskning i ett Artifact-mockup (proportioner bekräftade)
  - Tester medvetet överhoppade (Joakims beslut) — `tests/run-tests.ps1`
    kräver lokal backend mot delad prod-databas och är redan känt trasig
    av orelaterad orsak (#191). Ren frontend/statisk ändring, ingen
    backend-yta berörd
  - Skapade också **#229** ("Kundvalbara ikondesigner för chattbubblan")
    för det bredare förslaget om ett ikongalleri kunden kan välja mellan —
    separat issue, inte samma sak som standardikon-bytet i #230
  - PR öppen, ej mergad än — kör `/verify` efter merge

## 2026-08-04 (session 25 forts.)
- feat: hänvisa till KB och nudge vid osäkert AI-svar (PR #222, Closes #219)
  - `ClaudeService.SendAsync` appendar en global instruktion till systemprompten:
    avsluta svaret med en dold `[LOW_CONFIDENCE]`-markör om frågan är
    företagsrelaterad men inte kan besvaras konkret (kontospecifikt, mänsklig
    bedömning) — aldrig för helt orelaterade frågor. Markören strippas innan
    svaret returneras, gäller alla tenants utan att röra deras SystemPrompt
  - Diskuterat och avstämt under `/plan`: headerns "Prata med support"-knapp
    (#218) förblir ALLTID synlig/oblockerad — göms eller spärras aldrig även
    om boten "tror" den svarat rätt. Nudgen är ett tillägg ovanpå, inte en
    ersättning, för att inte låsa ute besökare som faktiskt behöver en människa
  - KB-svar får en kort hänvisning till "Vanliga frågor", men bara för tenants
    med `SupportEscalationUrl` konfigurerad
  - Ej manuellt testat mot riktiga Claude-anrop innan merge (medvetet val,
    Joakim valde att hoppa över — samma avvägning som PR #213). Bör
    stickprovas i skarp drift vid /verify
- Filer ändrade: backend/Models/ChatResponse.cs, Services/ClaudeService.cs,
  Controllers/ChatController.cs, frontend/src/components/Chat.jsx, index.css,
  views/PublicChatView.jsx

## 2026-08-04 (session 25)
- Joakim la till `docs/KUNDTJANSTBOT_INTEGRATION_SPEC.md` och `docs/KUNDTJANSTBOT_KUNSKAPSBAS.md`
  — underlag från en Claude-instans i Samhällsinformation-repot (första riktiga live-kunden)
  för att koppla boten mot deras supportinkorg. Bekräftad Railway-URL:
  `samhallsinformation-production.up.railway.app`
- Diskussion ledde till tre nya issues, brutna ur samma tråd: #218 (skicka eskalering med
  kvalitetskontroll), #219 (hänvisa till KB, eskalera bara vid faktisk brist — beror på #218),
  #220 (schemalagd KB-synk mot Samhällsinformations FAQ, bygger på befintlig scrape-funktion
  #146/#147)
- feat: skicka boteskalering till Samhällsinformations supportinkorg (PR #221, Closes #218)
  - Nytt `SupportEscalationUrl`-fält per tenant på `Company` (samma mönster som `Website`)
  - `EscalationService` + `EscalationController` (mirrorar `FeedbackController`), kräver
    kontaktmejl, egen rate limit-policy (5/10 min per företag)
  - `InputValidationService` fick en ny `ContainsBlockedPattern`-metod — `IsSafe`s
    500-teckensgräns är tänkt för enskilda chattmeddelanden, inte hela konversationstranskript
  - `CompanyController.GetConfig` exponerar bara `hasEscalation: bool`, aldrig URL:en, till klienten
  - "Prata med support"-knapp i `Chat.jsx` — UX-justerad efter Joakims livetest: förtydligande
    text om att hela konversationen skickas, och att e-post bara är för att kunna få svar
    (fortsatt tekniskt obligatoriskt — Samhällsinformations eget API kräver det för anonyma ärenden)
  - Verifierat end-to-end mot lokal mock-supportinkorg (lyckad sändning, tomt e-postfält,
    blockerat innehåll, ej konfigurerad tenant, rate limit) + manuellt av Joakim i webbläsaren
  - `tests/run-tests.ps1` failar fortfarande på grund av det sedan tidigare öppna, orelaterade
    felet i #191 (saknar X-Api-Key) — inte adresserat i den här sessionen
- Filer ändrade: backend/Models/Company.cs, Services/EscalationService.cs (ny),
  Services/InputValidationService.cs, Controllers/EscalationController.cs (ny),
  Controllers/CompanyController.cs, Controllers/AdminController.cs, Program.cs,
  Migrations/20260804132004_AddCompanySupportEscalationUrl, frontend/src/components/Chat.jsx,
  CompaniesPanel.jsx, index.css, views/PublicChatView.jsx

## 2026-07-26 (session 24)
- feat: onboarding-wizard i admin — modal (PR #208, Closes #162; uppföljning PR #211)
  - Ny `OnboardingWizardModal.jsx` ersätter det gamla inline "Skapa nytt företag"-formuläret
    i `CompaniesPanel.jsx`
  - Flöde: Namn/Hemsida/Prisplan → `POST /api/admin/companies` → auto-scrapar hemsidan
    (`POST /api/admin/kb/scrape/{id}`) om URL angavs → visar resultat
  - PR #211 (uppföljning efter live-test): hemsida-placeholder bytt från support-URL till
    ren domän (fältet lagras som `Website`, inte en scrape-hint); prisplan bytt från fritt
    textfält till tre klickbara nivåkort (Bas/Standard/Premium) med mock-funktionsmatris
    — riktigt innehåll är inte beslutat, se #204
  - Verifierat lokalt av Joakim (utan hemsida ifylld) — fungerade

- feat: wizard visar chattlänk och embedkod efter skapande (PR #213, Closes #163)
  - Done-steget visar nu hostad chattlänk (`{origin}/chat/{id}`) och embedkod
    (`<script src="{API_URL}/chat.js" data-api-key="...">`) sida vid sida, båda kopierbara
  - Ersatte den tidigare fristående API-nyckel-raden — nyckeln finns redan inbakad i embedkoden
  - OBS: ej manuellt testat lokalt innan merge (medvetet val — lokal körning skriver ändå
    till produktionsdatabasen). Bör stickprovas i skarp drift vid tillfälle.

- Backlogg loggad i `docs/CURRENT_SPRINT.md` efter diskussion under sessionen: #204
  (AI-KB-utökning, uppdaterad med full spec — multi-URL, PDF-uppladdning, granskningslista,
  sök), #207 (per-tenant hälsningstext), #209 (epic: publik självbetjänings-signup), #210
  (wizard-polish, ingår i PR #211), #212 (tidsbegränsad giltighet på KB-poster)

## 2026-07-27 (session 24 forts.)
- feat: genväg till kunskapsbasen från företagsraden (PR #217, Closes #216)
  - Ny knapp "Kunskapsbas →" på varje företagsrad i CompaniesPanel.jsx
  - AdminView.jsx håller en `kbFocusCompany`-state som sätts av genvägen och nollställs vid
    vanlig menynavigering (`handleNavigate`), så Kunskapsbas-vyn hoppar direkt till rätt
    tenant via genvägen men visar GlobalView vid manuell navigering
  - KnowledgeBasePanel.jsx tar emot en valfri `initialTenant`-prop
  - Diskuterat samtidigt: CORS hårdkodar `*.vercel.app` (#214, inte akut — ingen domän vald
    än), regenerera API-nyckel (#215, scenarion: tappad nyckel / felklick vid skapande),
    betalning/fakturering avvaktar tills #209 är aktuellt

## 2026-07-03 (session 23 forts.)
- feat: feedbacklista med fråga och svar i rapportvyn (PR #202, Closes #201)
  - Ny endpoint GET /api/admin/reports/{companyId}/feedbacks — returnerar all feedback
    (positiv + negativ) med tillhörande fråga och svar via Include mot ConversationLog,
    stödjer datum-filter (from/to) precis som övriga rapport-endpoints
  - ReportsPanel: feedbacklista med expanderbara rader ersätter gamla
    "Negativ feedback med kommentarer"-sektionen
  - Varje rad visar tumme-ikon + trunkerad fråga + datum; expanderad rad visar
    full fråga, svar och eventuell kommentar
  - Verifierat: POST /api/feedback (negativ med kommentar, logId 22) → 200 OK;
    feedbacklista-endpointen deployad men kräver admin-token för manuell verifiering
    i webbläsaren

## 2026-07-03 (session 23)
- fix: tokens in/ut visade alltid 0 i rapporter (PR #199, Closes #197)
  - Rotorsak: ClaudeApiResponse.Usage hade PascalCase-propertyn (InputTokens/OutputTokens)
    men Claude API svarar med snake_case (input_tokens/output_tokens).
    PropertyNameCaseInsensitive hanterar bara versalskillnader, inte understräck —
    deserialiseringen misslyckades tyst och tokens sparades alltid som 0 i databasen.
  - Fix: lade till [JsonPropertyName] på Usage-klassen i backend/Models/ClaudeApiResponse.cs
  - Verifierat mot produktion: POST /api/chat returnerade tokensIn: 3177, tokensOut: 80

- feat: visa feedback per konversation i logg-panelen (PR #200, Closes #198)
  - GET /api/log inkluderar nu feedback-status (isPositive, comment) per logg-post
    via join mot Feedbacks-tabellen i LogController.cs
  - LogPanel.jsx visar 👍/👎 och eventuell kommentar i expanderad rad
  - Verifierat mot produktion: POST /api/feedback (positiv + negativ med kommentar) → 200 OK
  - OBS: logg-vyn i admin (feedback i expanderad rad) verifieras manuellt i webbläsaren

## 2026-07-03 (session 22)
- feat: fritt datumfilter och expanderbara Topp 10-frågor i Rapporter (PR #196, Closes #195)
  - ReportsController.GetByCompany tar emot valfria query-params from/to (yyyy-MM-dd),
    filtrerar hela tenant-rapporten utifrån perioden — oförändrat beteende utan filter
  - "Daglig volym" visar alla dagar i vald period istället för fasta senaste 7 dagarna
    när ett filter är aktivt
  - Ny endpoint GET /api/admin/reports/{companyId}/question?text=...&from=...&to=...
  - TopQuestionRow fäller ut varje Topp 10-fråga vid klick (datum, tid, svar)
  - Verifierat i webbläsare: filter 2026-07-01–07-02 räknade om alla siffror korrekt,
    Rensa filter återställde till all-time/senaste 7 dagar
  - OBS: en Chrome-flik fastnade under testning av datumfälten (orelaterat till koden,
    löstes med ny flik) — form_input mot elementref fungerar tillförlitligt för att
    sätta <input type="date">, till skillnad från simulerad tangentbordsinmatning som
    ger fel resultat i segmenterade datumfält

## 2026-07-03 (session 21)
- feat: visa dagens konversationer i Daglig volym, Rapporter (PR #194, Closes #193)
  - Ny endpoint GET /api/admin/reports/{companyId}/day/{datum}
  - DailyVolumeRow-komponent i ReportsPanel.jsx fäller ut dagens konversationer
    (tid, källa, fråga, svar) inline vid klick, samma stil som Logg-panelen
  - Verifierat i webbläsare: expand/collapse fungerar, dagar utan konversationer
    är inte klickbara

## 2026-07-02 (session 20)
- fix: rapportvyn per tenant var tom pga saknad Feedbacks-tabell (PR #192, Closes #190)
  - Rotorsak: Migrations/20260629130000_AddFeedbackTable.cs och 20260629150000_AddCompanyLogoUrl.cs
    var handskrivna utan matchande .Designer.cs/[Migration]-attribut — EF Core kände aldrig
    igen dem, så Migrate() applicerade dem aldrig, trots att de legat i repot sedan session 16/17
  - Feedbacks-tabellen har därför aldrig funnits i databasen — ReportsController.GetByCompany
    kraschade (42P01) när tenant-vyn hämtade feedbackstatistik, och ReportsPanel.jsx gjorde
    res.json() utan att kolla statuskod så sidan blev tom istället för att visa ett fel
  - Konsekvens som upptäcktes samtidigt: POST /api/feedback (tumme upp/ner i chattwidgeten)
    har sannolikt failat tyst i produktion sedan funktionen lades till (PR #141)
  - Åtgärd: tog bort de två orphanade migreringsfilerna, återställde modellsnapshoten till
    sant läge, genererade en ny korrekt migrering (AddFeedbackTableAndCompanyLogoUrl) —
    Feedbacks-tabell + LogoUrl-kolumn idempotent (IF NOT EXISTS, då LogoUrl redan fanns i
    produktions-DB sedan tidigare manuell fix i session 17)
  - Verifierat: migreringen kördes rent mot produktions-DB (delad med lokal dev), tenant-vyn
    i Rapporter visar nu korrekt data för Lumio i webbläsaren, inga konsolfel
  - OBS: tests/run-tests.ps1 saknar X-Api-Key sedan API-nyckel-middleware infördes (session 14)
    och failar med 401 på alla 42 frågor — orelaterat till denna fix, loggat som issue #191

## 2026-07-02 (session 19)
- /verify: main uppdaterad med feat: välkomstmeddelande vid chattstart (PR #183, Closes #182)
  - Verifierat i webbläsare lokalt: hälsningen "Hej! Jag är Lumios virtuella assistent. Vad kan jag
    hjälpa dig med?" visas på `/` och på `/chat/1`, hämtas dynamiskt via PublicChatView →
    GET /api/public/{companyId}/config
  - Verifierat att hälsningen inte skickas som konversationshistorik: POST /api/chat gav 200 OK på
    första riktiga frågan (inget 400-fel från Claude)
  - Städade tre lokala branches som redan var mergade men aldrig borttagna:
    feat/chat-welcome-message (PR #183), fix/mobile-send-button-overflow (PR #181),
    fix/remove-widget-from-app-pages (PR #179)
  - OBS: backend/appsettings.Development.json pekar mot produktions-DATABASE_URL på Railway,
    inte en lokal databas — dev och prod delar alltså data

## 2026-06-15 (session 1)
- Skapade och granskade TELENOR_BOT_CLAUDE.md — projektblueprint för Telenor-boten
- Lade till rate limiting, sliding window för konversationshantering, health check och utökad cache-strategi i TELENOR_BOT_CLAUDE.md
- Skapade docs/-struktur (SESSION_HISTORY, CURRENT_SPRINT, TECH_STACK, ARCHITECTURE)
- Skapade GitHub issues för hela MVP-scopet
- Skapade GitHub project board
- Scaffoldade backend (ASP.NET Core 10) och frontend (React + Vite)
- Implementerade ChatController, ClaudeService, CacheService, InputValidationService, Chat.jsx
- Lade till rate limiting (15 req/2 min), CORS, health check i Program.cs
- API-nyckel läggs i backend/appsettings.Development.json (gitignorerad)

## 2026-07-01 (session 18)
- fix: dölj admin-PIN som prickar vid inmatning (PR #176, Closes #175)
  - AdminPinModal.jsx: siffer-rutorna bytte type="text" → type="password"
  - Upptäckt av användaren efter att backend-hashningen (#172) var på plats
- fix: förhindra trunkerad hash vid kopiering till Railway (PR #174)
  - hash-admin-pin.ps1 kopierar nu båda raderna direkt till urklipp (Set-Clipboard) istället
    för att förlita sig på manuell markering i en radbruten terminalrad
  - Rotorsak till "Fel PIN-kod" efter första försöket med #172
- fix: hasha admin-PIN istället för klartext i konfiguration (issue #172, Closes #172)
  - Services/PinHasher.cs (ny) — PBKDF2-SHA256, saltad, 210 000 iterationer
  - AdminController.Verify verifierar mot ADMIN_PIN_HASH istället för klartext-PIN
  - AdminTokenService signerar tokens med ny separat ADMIN_TOKEN_SECRET (kunde tidigare inte
    återanvända PIN:et som HMAC-nyckel eftersom hashen är saltad/enkelriktad)
  - backend/scripts/hash-admin-pin.ps1 — genererar hash lokalt, PIN:et lämnar aldrig datorn
  - Klart: ADMIN_PIN_HASH + ADMIN_TOKEN_SECRET satta i Railway via raw editor, gamla ADMIN_PIN
    borttagen, inloggning verifierad av användaren i produktion
- fix: radbrytningsdrift i model-snapshot kraschade produktions-backend (PR #169 + #170, Closes #168)
  - PR #167 genererade en migration lokalt på Windows, vilket fick model-snapshoten att spara
    Lumio-systemprompten med \r\n medan git/Railway (Linux) faktiskt har \n — EF:s
    PendingModelChangesWarning kraschade appen redan vid start
  - PR #169: akut fix av snapshoten (matchade Linux/prod, men bröt lokal Windows-dev)
  - PR #170: permanent fix — LumioSystemPrompt normaliseras med .Replace("\r\n", "\n"),
    const → static readonly. Verifierat med `dotnet ef migrations has-pending-model-changes`
    och ren start lokalt på Windows
- feat: hostad chattsida per tenant, /chat/:companyId (issue #161, Closes #161)
  - ApiKeyMiddleware känner igen /api/public/{companyId}/... och slår upp tenant via ID
    istället för X-Api-Key (404 om företaget inte finns eller är inaktivt)
  - ChatController/CompanyController/FeedbackController återanvänder befintliga actions via
    en andra rutt-attribut — ingen duplicerad logik
  - Chat.jsx: nya companyId/companyName-props växlar mellan publikt och widget-läge
  - Ny PublicChatView.jsx + route i App.jsx
  - Verifierat i webbläsare: chatt, KB-svar, feedback, 404 för inaktivt/obefintligt företag
- feat: hemsida- och prisplan-fält på Company-modellen (issue #160, Closes #160)
  - Website och PricingPlan (nullable) tillagda på Company
  - AdminController: CreateCompany, UpdateCompany, GetCompanies läser/skriver fälten
  - EF Core-migration AddCompanyWebsiteAndPricingPlan
  - Planerade Fas 6 — onboarding och hostad chattsida (issues #160-#164): hostad chattsida blir universallösning för kunder utan utvecklare, script-embed + installationsguider för kunder med utvecklare

## 2026-06-30 (session 17)
- feat: rensa KB-poster per tenant i admin-dashboard (PR #159, Closes #159)
  - KnowledgeBaseService.ClearEntries() tar bort alla poster + rensar cache
  - DELETE /api/admin/kb/{companyId} med X-Admin-Token-skydd
  - "Rensa KB"-knapp i KB-panelen när kbCount > 0, med bekräftelsedialog
  - kbCount uppdateras direkt i UI utan sidomladdning
- feat: feedback-statistik i rapport-vy per tenant (PR #158, Closes #125)
  - Nöjdhet-kort med procent + thumbs-räkning i TenantView
  - Negativa kommentarer visas i röd sektion med datum (max 20)
- feat: KB-antal och logo-thumbnail på företagskort (PR #157, Closes #153)
  - GET /api/admin/companies returnerar KbCount per företag
  - Logo-thumbnail (24px cirkel) bredvid företagsnamnet om logoUrl finns
  - KB-antal visas som badge direkt på kortet
- feat: förbättrad CSV-mall med företagsnamn och exempelrader (PR #156, Closes #152)
  - GET /api/admin/kb/template tar companyId som query-param
  - Filnamnet inkluderar företagsnamnet, kommentarrad överst, 6 exempelrader
  - CSV-parsern hoppar över rader som börjar med # eller Kategori
- feat: scrapa hemsida-knapp på befintliga företagskort (PR #155, Closes #151)
  - Dedikerad "Scrapa hemsida"-knapp direkt på varje kort
  - KB-panelen renodlad till CSV-only
- feat: redigera företagsnamn i admin-dashboard (PR #154, Closes #150)
  - UpdateCompanyRequest utökat med Name-fältet
  - UpdateCompany sätter company.Name om icke-tom sträng skickas
  - editNames-state i CompaniesPanel, namnfält högst upp i Systemprompt-expandern
- fix: LogoUrl-kolumnen saknades i Railway-databasen (PR #149 var mergad men migrationen körde aldrig)
  - Rotorsak: manuellt skapad migration registrerades i __EFMigrationsHistory utan att ALTER TABLE exekverades
  - Dessutom skrevs kolumnnamnet fel (LogoURL istället för LogoUrl) vid manuell ALTER TABLE
  - Åtgärd: RENAME COLUMN "LogoURL" TO "LogoUrl" direkt via psql på Railway
  - Verifierat: admin-dashboard och chat-widget fungerar korrekt på Railway

## 2026-06-29 (session 16 forts. 7)
- feat: företagslogotyp i chat-bubblan (PR #149, Closes #148)
  - LogoUrl (nullable) på Company-modellen + manuell EF Core-migration AddCompanyLogoUrl
  - CompanyController: GET /api/company/config (kräver X-Api-Key, returnerar name + logoUrl)
  - chat.js hämtar config vid laddning — ersätter SVG med cirkelcroppat logo-foto (vit bubbla), uppdaterar header-namn dynamiskt
  - AdminController: PATCH utökat med logoUrl, GET companies returnerar nu logoUrl
  - Logo-URL-fält med inline cirkelförhandsvisning i systemprompt-expandern

## 2026-06-29 (session 16 forts. 6)
- feat: auto-generera KB från webbplats-URL (PR #147, Closes #146)
  - ClaudeService.ExtractAsync — one-shot JSON-extraktion med Haiku
  - POST /api/admin/kb/scrape/{companyId} — fetch + HTML-stripping + Claude-extraktion
  - KB-panelen omstrukturerad: webbplats (primär) + CSV (fallback)

## 2026-06-29 (session 16 forts. 5)
- feat: CSV-import av KB per tenant i admin (PR #145, Closes #142)
  - GET /api/admin/kb/template — laddar ner CSV-mall
  - POST /api/admin/kb/import/{companyId} — parsar och sparar KbEntries, uppdaterar cache
  - "Importera KB"-panel per företagskort i CompaniesPanel

## 2026-06-29 (session 16 forts. 4)
- feat: levande chat-bubbla med pratbubbla (PR #144, Closes #143)
  - Bubblan glider in nerifrån vid sidladdning
  - Pratbubbla med typindikator → "Behöver du hjälp?" efter 2.8s
  - Tonar bort efter 15s, försvinner direkt vid klick

## 2026-06-29 (session 16 forts. 3)
- feat: feedback med tumme upp/ner och kommentar (PR #141, Closes #125 + #126)
  - Feedback-modell + EF Core-migration AddFeedbackTable
  - POST /api/feedback med nullable Comment-fält
  - ChatController returnerar ConversationLogId i alla svar
  - 👍/👎 under varje bot-svar i Chat.jsx och embed-widgeten (chat.js)
  - 👎 öppnar inline kommentarsfält, skickar kommentar med feedbacken
- Sprint 4 helt klar — alla issues #120–#129 + #125–#126 klara

## 2026-06-29 (session 16 forts. 2)
- feat: rapporter per tenant och global översikt (PR #139, Closes #128 + #129)
  - ReportsController: GET /api/admin/reports/global och /{companyId}
  - ReportsPanel.jsx: global översikt + tenant-detalj (källfördelning, daglig volym, top 10 frågor)
  - Sidebar.jsx: lagt till Rapporter som menyval
- feat: ta bort företag och mockdata (PR #140)
  - DELETE /api/admin/companies/{id}, skyddar Lumio (id=1)
  - CompaniesPanel: röd ✕-knapp per rad med bekräftelsedialog
  - Startup-seed av 3 mockföretag i Development (Elbolaget AB, BankDemo Sverige, Försäkringsbolaget)
- Sprint 4 i stort sett klar — återstår feedback (#125-#126)

## 2026-06-29 (session 16 forts.)
- feat: företagshantering med sidebar i admin-dashboard (PR #136, Closes #127)
  - AdminController: GET/POST/PATCH /api/admin/companies med X-Admin-Token-skydd
  - Sidebar.jsx: glider in från vänster med backdrop, menyval Chatt och Företag
  - CompaniesPanel.jsx: lista tenants, kopiera API-nyckel, toggle aktiv/inaktiv, redigera systemprompt, skapa nytt företag
  - AdminView.jsx: hamburger-knapp, sidebar-state, activeView-routing
- Hoppade över Fas 3 (#125-#126, feedback) — körde direkt på #127 per användarens önskemål
- Nästa: rapporter per tenant (#128) eller global rapport (#129)

## 2026-06-29 (session 16)
- feat: chat.js embed-script för extern integration (PR #134, Closes #124)
  - wwwroot/chat.js: floating bubble-widget, injicerar all CSS, skickar X-Api-Key, sparar historik i sessionStorage
  - Program.cs: AllowWidget CORS-policy (AllowAnyOrigin) + UseStaticFiles
  - ChatController: [EnableCors("AllowWidget")]
  - frontend/index.html: script-tag med %VITE_API_URL%/%VITE_API_KEY% för lokal testning
- fix: animerad typindikator med studsande prickar (PR #135)
  - Ersätter statisk '...' med tre CSS-animerade prickar (keyframe bounce, staggered delay)
- Nästa: Fas 3 — issue #125 Feedback-modell och endpoint

## 2026-06-26 (session 15)
- Granskade och uppdaterade Sprint 4-issues (#120–#129) — lade till Lumio-seed, admin-undantag, per-tenant rate limiting, floating bubble-design och tydligare CORS-krav
- feat: Company-modell och EF Core-migrationer (PR #130, Closes #120)
- feat: API-nyckel-middleware och per-tenant rate limiting (PR #131, Closes #121)
- feat: dynamisk systemprompt per tenant (PR #132, Closes #122)
- feat: KB och konversationslogg scopade per tenant (PR #133, Closes #123)
- Fas 1 av Sprint 4 helt klar
- OBS: VITE_API_KEY=lmb_lumio_demo är satt i Vercel men ej verifierat i produktion ännu
- Nästa: Fas 2 — issue #124 embed-script (floating bubble + chat.js)

## 2026-06-25 (session 14)
- feat: API-nyckel-middleware och per-tenant rate limiting (PR #131, Closes #121)
  - ApiKeyMiddleware läser X-Api-Key, slår upp Company i DB, sätter CompanyId i HttpContext.Items
  - Undantar /api/admin, /api/log, /api/kb och /health
  - Returnerar 401 om nyckel saknas, ogiltig eller inaktivt företag
  - Rate limiting ändrat från global till per-tenant (60 req/min per CompanyId)
  - Chat.jsx skickar X-Api-Key via VITE_API_KEY (fallback lmb_lumio_demo)
  - OBS: Vercel behöver miljövariabeln VITE_API_KEY=lmb_lumio_demo
- Filer ändrade: backend/Middleware/ApiKeyMiddleware.cs (ny), Program.cs, appsettings.json, frontend/src/components/Chat.jsx
- feat: Company-modell och EF Core-migrationer (PR #130, Closes #120)
  - Ny Company-modell med Id, Name, ApiKey, SystemPrompt, IsActive, CreatedAt
  - CompanyId (FK) lagd på KbEntry och ConversationLog
  - AppDbContext uppdaterad med DbSet<Company>, relationer, unik index på ApiKey, HasData för Lumio-seed
  - EnsureCreated() ersatt med Migrate() — EF Core-migrationer körs automatiskt vid startup
  - Initial migration InitialSchema skapad
  - KnowledgeBaseService och ChatController sätter CompanyId=1 tills middleware finns (#121)
- Filer ändrade: backend/Models/Company.cs (ny), Models/KbEntry.cs, Models/ConversationLog.cs, Data/AppDbContext.cs, Program.cs, Services/KnowledgeBaseService.cs, Controllers/ChatController.cs, Migrations/*

## 2026-06-25 (session 14)
- Granskade och uppdaterade Sprint 4-issues (#120–#129) — lade till Lumio-seed, admin-undantag, per-tenant rate limiting, floating bubble-design och tydligare CORS-krav
- feat: Company-modell och EF Core-migrationer (PR #130, Closes #120)
  - Ny Company-modell med Id, Name, ApiKey, SystemPrompt, IsActive, CreatedAt
  - CompanyId (FK) lagd på KbEntry och ConversationLog
  - AppDbContext uppdaterad med DbSet<Company>, relationer, unik index på ApiKey, HasData för Lumio-seed
  - EnsureCreated() ersatt med Migrate() — EF Core-migrationer körs automatiskt vid startup
  - Initial migration InitialSchema skapad
  - KnowledgeBaseService och ChatController sätter CompanyId=1 tills middleware finns (#121)
- OBS: Railway-databasen måste återställas (drop + recreate) vid nästa deploy pga övergång från EnsureCreated till Migrate
- Filer ändrade: backend/Models/Company.cs (ny), Models/KbEntry.cs, Models/ConversationLog.cs, Data/AppDbContext.cs, Program.cs, Services/KnowledgeBaseService.cs, Controllers/ChatController.cs, Migrations/*

## 2026-06-25 (session 14)
- Planerade multi-tenancy och SaaS-plattform i sin helhet
- Diskuterade licensmodell, embed-script, API-nyckel och KB per tenant
- Beslut: KB per tenant (isolerad data per kund, olika branscher)
- Beslut: plattformsägare (Joakim) äger all infrastruktur och data, kunder får nyckel + embed-script
- Skapade 10 GitHub issues (#120–#129) för hela plattformsomskrivningen
- Uppdaterade CURRENT_SPRINT.md med Sprint 4

## 2026-06-25 (session 13)
- feat: snabbsvarsknappar vid AI-svar (PR #119)
  - ChatResponse.Suggestions fylls med 3 KB-frågor från matchande kategori
  - KnowledgeBaseService.GetSuggestions() matchar kategori på nyckelord
  - Chat.jsx visar knappar under botsvaret, klick skickar direkt
  - index.css: .message-group, .suggestions, .suggestion-btn
- Filer ändrade: backend/Models/ChatResponse.cs, Services/KnowledgeBaseService.cs, Controllers/ChatController.cs, frontend/src/components/Chat.jsx, frontend/src/index.css

## 2026-06-25 (session 12)
- fix: kb.json hade kvar Git-konfliktmarkörer från rebase i session 11 — kraschade KnowledgeBaseService (PR #118)
- fix: tömde KbEntries-tabellen i Railway via psql TRUNCATE, seedade om med 98 Lumio-poster
- fix: disclaimer i Chat.jsx: "fiktivt exempelföretag" → "fiktivt telekomföretag" (PR #118)
- Verifierat 24 frågor mot alla 8 KB-kategorier — alla korrekta Lumio-svar, inga Telenor-rester
- Filer ändrade: backend/Data/kb.json, frontend/src/components/Chat.jsx

## 2026-06-25 (session 11)
- feat: rebrandning till Lumio — systemprompt, ChatController, Chat.jsx, index.css (PR #116)
  - Telenor/Exempelföretag → Lumio genomgående
  - Kontaktuppgifter: 010-12345, +46 10 12345, lumio.se
  - Öppettider: vardagar 09–18, lördag/söndag 10–15
  - Terminologi: porta/portering → flytta/nummerflyttning
  - Bindningstid blockerar nummerflyttning (ej bara "kostar pengar")
  - Ångra nummerflyttning: upp till 24h innan
  - Pausaregel: max 3 månader, alla fakturor betalda, 12 månaders väntetid efteråt
  - Fiktiv-bolagsfriskrivning i chat-headern
- feat: kb.json — 49 gamla Telenor-poster ersatta med 98 Lumio-poster i 8 kategorier (PR #116)
- feat: hoppa över KB-lookup vid flera frågor i samma prompt — HasMultipleQuestions (PR #117)
- Filer ändrade: backend/Services/ClaudeService.cs, Controllers/ChatController.cs, Data/kb.json, frontend/src/components/Chat.jsx, frontend/src/index.css

## 2026-06-22 (session 10)
- fix: systemprompt-prioritet — självbetjäning (app/webb) före telefon i SPÄRRA SIM, AVSLUTA ABONNEMANG, KONTAKTA KUNDTJÄNST (PR #93)
- feat: expanderbara logg-rader — klick på rad visar full fråga och svar (PR #94)
- feat: dragbar logg-panel med localStorage — dra handtag upp/ned, höjd sparas (PR #96)
- fix: logg-poll rensar inte loggen vid 401/nätverksfel (PR #98)
- fix: PIN-modal visas automatiskt vid utgången session — onSessionExpired-callback (PR #100)
- fix: överblivet setSessionExpired-anrop kraschade admin-sidan (PR #101, hotfix)
- feat: PostgreSQL via EF Core — Npgsql 10, AppDbContext, IDbContextFactory, EnsureCreated, KB seedas från kb.json vid tom DB (PR #105)
- feat: förtydliga Telenor-branding och ansvarsfriskrivning i chat-header (PR #107)
- feat: mobiloptimering — 100dvh, iOS safe-area, touch-drag på logg-panel, admin döljer AI/KB på mobil (PR #109)
- fix: skicka-knapp och loggtabell overflow på mobil — reducerad padding, Svarstid/Tokens döljs på mobil (PR #111)
- Filer ändrade: backend/Services/ClaudeService.cs, ConversationLogService.cs, KnowledgeBaseService.cs, Data/AppDbContext.cs, Program.cs, Models/KbEntry.cs, frontend/src/components/LogPanel.jsx, views/AdminView.jsx, index.css, index.html, components/Chat.jsx

## 2026-06-22 (session 9)
- Stängde gamla issues #3–#10 (alla implementerade i tidigare sessioner)
- feat: logg-polling var 5:e sekund — LogPanel hämtar /api/log automatiskt, frågor från / syns i /admin inom 5 sek (PR #89)
- feat: PIN-skydd för /admin — AdminPinModal, AdminTokenService, POST /api/admin/verify, /api/log kräver X-Admin-Token (PR #87, session 8 men verifierat nu)

## 2026-06-22 (session 8)
- feat: ta bort demo-simulering från live-appen — raderade DemoModeSelector.jsx, mockKb.js, all simuleringslogik och KB-sweeper ur App.jsx (PR #79)
- feat: /admin-route och ren chattvy på root — installerade react-router-dom, ChatView på /, AdminView på /admin med admin-bar, vercel.json för SPA-routing (PR #81)
- feat: logga frågor och svar med källtyp — ConversationLog-modell, ConversationLogService (in-memory), LogController GET /api/log, ChatController loggar kb/ai/blocked, LogPanel i /admin (PR #83)
- feat: persistent logg till JSON-fil — ConversationLogService laddar/sparar Data/logs.json vid startup/Add(), samma mönster som KnowledgeBaseService (PR #85)
- Filer ändrade: frontend/src/App.jsx, views/ChatView.jsx, views/AdminView.jsx, components/LogPanel.jsx, index.css, vercel.json, backend/Controllers/ChatController.cs, LogController.cs, Models/ConversationLog.cs, Services/ConversationLogService.cs, Data/logs.json, Program.cs

## 2026-06-17 (session 7)
- feat: KnowledgeBaseService — persistent JSON-KB med Levenshtein edit distance <=2, ersätter CacheService (PR #48)
- 47 seed-poster från befintlig kunskapsbas, ny endpoint GET /api/kb
- ChatController-flöde: validering → KB-sökning → KB-träff (source=kb) / Claude API (source=ai) → spara i KB
- feat: AI-panel vertikalt delad — övre: händelseförlopp med steg-bullets, nedre: AI-detaljer (modell, ms, tokens) (PR #49)
- KB-panelen hämtar från GET /api/kb och uppdateras live när nytt AI-svar sparas
- Filer ändrade: backend/Services/KnowledgeBaseService.cs, backend/Data/kb.json, backend/Controllers/KbController.cs, backend/Controllers/ChatController.cs, frontend/src/components/AiPanel.jsx, KnowledgeBase.jsx, App.jsx, index.css

## 2026-06-17 (session 6)
- fix: encoding-fel i run-tests.ps1 — em-streck bröt PowerShell-parsern, ersatt med ASCII + UTF-8 BOM (PR #37)
- fix: ta bort emojis — lade till "Använd aldrig emojis" i systempromten (PR #38)
- Testkörning: 42/42 OK mot Claude API med ny nyckel

## 2026-06-17 (session 5)
- feat: konfigurerbar rate limit via appsettings.json (PR #34, merged)
- Program.cs läser PermitLimit och WindowMinutes från IConfiguration (fallback 15/2 min)
- appsettings.json — produktionsvärden 15 req / 2 min
- appsettings.Development.json (gitignorerad) — 100 req / 1 min, testskriptet kan nu köra alla 42 frågor
- Nästa steg: hämta API-nyckel med credits, lägg in i appsettings.Development.json, kör testskriptet

## 2026-06-17 (session 4)
- Förberedde loggning och testinfrastruktur inför API-testkörning
- fix: skapa results-mapp automatiskt i testskriptet (PR #26)
- feat: logga svarstid och cache-träffar i ClaudeService + ChatController (PR #28)
- feat: logga token-användning (InputTokens/OutputTokens) från Claude API (PR #30)
- feat: lade till 12 roaming edge case-frågor i testskriptet, totalt 42 frågor (PR #32)
- Filer ändrade: tests/run-tests.ps1, backend/Services/ClaudeService.cs, backend/Controllers/ChatController.cs, backend/Models/ClaudeApiResponse.cs
- Nästa steg: hämta API-nyckel med credits, kör testskriptet, verifiera svar

## 2026-06-17 (session 3)
- Simulerade jobbig kund på ämnet roaming — identifierade edge cases och kunskapsluckor
- Lade till 11 roaming-edge cases i systempromten (inkommande samtal, 112, MMS, WiFi, eSIM, hotspot, flygplan, kryssningsfartyg, gränsområden m.fl.) — PR #22, merged
- Skapade docs/KNOWLEDGE_BASE.md — mänskligt läsbar kunskapsbas med konfidensnivåer
- Utökade KNOWLEDGE_BASE.md med ~50 Q&A-par för alla 5 MVP-ämnen — PR #24, merged
- Uppdaterade systempromten med bekräftade fakta: 112 på spärrat SIM, spärra från utlandet, helger
- Filer ändrade: backend/Services/ClaudeService.cs, docs/KNOWLEDGE_BASE.md
- Nästa steg: hämta API-nyckel med credits, kör testskriptet, verifiera att boten svarar korrekt

## 2026-06-15 (session 2)
- Diagnostiserade HTTP 400 från Claude API — felsvar loggades aldrig (issue #18)
- Lade till ILogger<ClaudeService> och IsSuccessStatusCode-kontroll i ClaudeService.SendAsync (PR #19, merged)
- Felorsak identifierad: Anthropic-kontot saknar API-credits (ej kodfel)
- Skapade automatiserat testskript tests/run-tests.ps1 med 30 frågevarianter för alla 5 MVP-ämnen (PR #20, merged)
- Filer ändrade: backend/Services/ClaudeService.cs, tests/run-tests.ps1, .gitignore
- GitHub issues skapade: #17 (testskript), #18 (API-felhantering)
- Nästa steg: hämta API-nyckel med credits från lärare, kör testskriptet, verifiera att boten svarar korrekt
