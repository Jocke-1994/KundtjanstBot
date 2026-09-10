# Nuvarande Sprint

## Sprint 4 — Multi-tenancy och SaaS-plattform

### Fas 1 — Multi-tenancy grund (databas + backend)
- [x] feat: Company-modell och databasmigrering (issue #120, PR #130)
- [x] feat: API-nyckel-middleware för tenant-identifiering (issue #121, PR #131)
- [x] feat: dynamisk systemprompt per tenant (issue #122, PR #132)
- [x] feat: KB och konversationslogg scopade per tenant (issue #123, PR #133)

### Fas 2 — Embed-script
- [x] feat: chat.js embed-script för extern integration (issue #124, PR #134 + #135)

### Fas 3 — Feedback
- [x] feat: Feedback-modell och endpoint (issue #125, PR #141)
- [x] feat: tumme upp/ner i chattwidgeten (issue #126, PR #141)

### Fas 4 — Rapporter och företagshantering
- [x] feat: företagshantering i admin-dashboard (issue #127, PR #136)
- [x] feat: rapport-vy per tenant i admin-dashboard (issue #128, PR #139)
- [x] feat: global rapport-vy i admin-dashboard (issue #129, PR #139)

### Fas 5 — Widget-förbättringar och KB-verktyg
- [x] feat: levande chat-bubbla med animerad hälsning (issue #143, PR #144)
- [x] feat: CSV-import av KB per tenant (issue #142, PR #145)
- [x] feat: auto-generera KB från webbplats-URL med AI (issue #146, PR #147)
- [x] feat: företagslogotyp i chat-bubblan (issue #148, PR #149) ⚠️ Railway-deploy ej verifierat — kontrollera vid /start

### Nästa sprint (förslag)
- [x] Verifiera PR #149 / logotyp-funktionen på Railway — fixat 2026-06-30 (RENAME COLUMN i psql)
- [x] Redigera företagsnamn i admin (PR #154, Closes #150)
- [x] Scrapa hemsida-knapp på befintliga företagskort (PR #155, Closes #151)
- [x] Förbättrad CSV-mall med företagsnamn och exempelrader (PR #156, Closes #152)
- [x] KB-antal och logo-thumbnail på företagskort (PR #157, Closes #153)
- [x] Statistik/feedback-vy i admin (PR #158, Closes #125)
- [x] Rensa gamla KB-poster per tenant (DELETE endpoint) (PR #159, Closes #159)

### Fas 6.5 — Feedbackförbättringar och bugfixar (session 23)
- [x] fix: tokens in/ut visade alltid 0 i rapporter (PR #199, Closes #197)
- [x] feat: visa feedback per konversation i logg-panelen (PR #200, Closes #198)
- [x] feat: feedbacklista med fråga och svar i rapportvyn (PR #202, Closes #201)

### Fas 6 — Onboarding och hostad chattsida
Mål: gör det möjligt att sälja till kunder oavsett om de har en utvecklare eller inte.
Hostad chattsida (#161) blir universallösningen (funkar för alla), script-embedden (chat.js, finns sen tidigare) blir en uppgradering för kunder med utvecklare, med installationsguider (#164) som sänker tröskeln ytterligare.

- [x] Hemsida- och prisplan-fält på Company-modellen (issue #160)
- [x] Hostad chattsida per tenant, `/chat/:companyId` (issue #161)
- [x] Onboarding-wizard i admin — modal (issue #162, PR #208, uppföljning #211)
- [x] Wizard visar chattlänk + embedkod efter skapande (issue #163, PR #213)

### Framtida funktioner (parkerade)
- [ ] Realtidsintegration mot samhällsinformation-appen (issue #203)
- [ ] Installationsguide per plattform: WordPress, Wix, Squarespace (issue #164)
- [ ] AI-assisterad utökning av kunskapsbanken — fler QA per körning + granskningssteg (issue #204)
- [ ] Admin-dashboard som PWA (issue #205)
- [ ] Notiser: dagssammanfattning och missade svar (issue #206)
- [ ] Per-tenant hälsningstext och callout i chattbubblan (issue #207)
- [ ] Epic: publik självbetjänings-signup för nya kunder (issue #209) — visionen bakom Fas 6, wizardern är prototypen
- [ ] Tidsbegränsad giltighet på KB-poster — kampanj / gäller-från / upphör-från (issue #212)
- [ ] CORS-policy hårdkodar *.vercel.app — göra origins konfigurerbara innan egen domän sätts upp (issue #214)
- [ ] Regenerera API-nyckel per företag (issue #215)
- [x] Skicka boteskalering till Samhällsinformations supportinkorg, med kvalitetskontroll (PR #221, Closes #218)
- [x] Hänvisa till KB vid eskalering, nudge vid osäkert AI-svar (PR #222, Closes #219) — verifierat i skarp drift 2026-08-04 (se SESSION_HISTORY)
- [ ] Schemalagd omsynk av KB mot Samhällsinformations FAQ (issue #220) — nästa naturliga steg, bygger på #146/#147

### Roll-genomgång (session 26) — förslag från kund/användare/superadmin-kartläggning
- [ ] Widget-anpassning (färger/position) för kund (issue #223)
- [ ] Testläge/förhandsgranskning av boten för kund (issue #224)
- [ ] Statushälsa för superadmin — Claude API/cache/eskaleringsleverans (issue #225)
- [ ] KB-ändringshistorik — vem ändrade vad, när (issue #226)
- [ ] Kvot/användningssynlighet för kund (issue #227) — väntar på riktiga prisnivåer (#204-området)

### Pausad 2026-08-04 (session 25) — nästa steg
- Föreslagen prioritet: #220, eller #214 (CORS hårdkodning — latent bugg, inte akut men bör göras innan egen domän)
- Ingen aktiv tenant har `SupportEscalationUrl` konfigurerad just nu — KB-hänvisningstexten från #219 är därför fortfarande ej stickprovad live (låg risk, enkel strängkonkatenering)

### Beroenden
```
#120 → #121 → #122 → #123
             ↓
            #124
             ↓
        #125 → #126
             ↓
   #127 → #128 → #129

#160 → #162 → #163
#161 ───────↗    ↓
                #164
```

---

## Tidigare sprintar

### Sprint 2 + 3 — Klar
- [x] Scaffold backend + frontend
- [x] ChatController, ClaudeService, InputValidationService
- [x] KnowledgeBaseService (persistent JSON → PostgreSQL)
- [x] Deploy: Railway (backend) + Vercel (frontend)
- [x] Admin-dashboard med PIN-skydd
- [x] Konversationslogg med LogPanel
- [x] Rebrandning till Lumio (PR #116)
- [x] HasMultipleQuestions (PR #117)
- [x] Snabbsvarsknappar vid AI-svar (PR #119)

---

## Kom igång på ny dator
```
git clone https://github.com/Jocke-1994/KundtjanstBot.git
cd KundtjanstBot

# Skapa backend/appsettings.Development.json med API-nyckeln:
# { "CLAUDE_API_KEY": "sk-ant-api03-..." }

# Starta backend
cd backend
dotnet run

# Starta frontend (nytt terminalfönster)
cd ../frontend
npm install
npm run dev

# Kör testskript (ytterligare ett terminalfönster)
cd ..
.\tests\run-tests.ps1
```
