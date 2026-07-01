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
- [ ] Onboarding-flöde för ny tenant (wizard i admin)

### Beroenden
```
#120 → #121 → #122 → #123
             ↓
            #124
             ↓
        #125 → #126
             ↓
   #127 → #128 → #129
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
