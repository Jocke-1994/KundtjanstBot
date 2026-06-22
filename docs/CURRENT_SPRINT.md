# Nuvarande Sprint

## Sprint 2 — Testa och verifiera boten

### Klar
- [x] TELENOR_BOT_CLAUDE.md skapad och granskad
- [x] docs/-struktur skapad
- [x] GitHub issues skapade
- [x] GitHub project board skapat
- [x] Scaffold backend — ASP.NET Core 10 WebAPI
- [x] Scaffold frontend — React + Vite
- [x] Implementera ChatController
- [x] Implementera ClaudeService (med felhantering och ILogger)
- [x] Implementera CacheService
- [x] Implementera InputValidationService
- [x] Implementera Chat.jsx
- [x] Automatiserat testskript (tests/run-tests.ps1)

### Kvar att göra
- [x] Utöka kunskapsbasen med roaming edge cases (PR #22)
- [x] Skapa KNOWLEDGE_BASE.md med Q&A för alla 5 ämnen (PR #24)
- [x] fix: skapa results-mapp automatiskt i testskriptet (PR #26)
- [x] feat: logga svarstid och cache-träffar (PR #28)
- [x] feat: logga token-användning från Claude API (PR #30)
- [x] feat: 12 roaming edge case-frågor i testskriptet, totalt 42 (PR #32)
- [x] feat: konfigurerbar rate limit via appsettings.json (PR #34)
- [x] fix: encoding-fel i run-tests.ps1 (PR #37)
- [x] fix: ta bort emojis från botens svar (PR #38)
- [x] Hämta API-nyckel med credits från lärare
- [x] Starta backend (`cd backend; dotnet run`) och frontend (`cd frontend; npm run dev`)
- [x] Kör testskriptet: `.\tests\run-tests.ps1` — 42/42 OK
- [x] feat: KnowledgeBaseService med persistent JSON-KB (PR #48)
- [x] feat: tre-kolumns layout med AI-panel och live KB-panel (PR #49)
- [ ] Verifiera RIMLIG-märkta svar i KNOWLEDGE_BASE.md mot telenor.se
- [ ] Granska svar och justera systemprompt vid behov
- [ ] Styling av chattgränssnitt (issue #8)

## Sprint 3 — Post-MVP och testare

### Klar
- [x] Deploy backend till Railway (issue #9)
- [x] Deploy frontend till Vercel (issue #10)
- [x] feat: ta bort demo-simulering från live-appen (PR #79)
- [x] feat: /admin-route och ren chattvy på root (PR #81)
- [x] feat: logga frågor och svar med källtyp (PR #83)
- [x] feat: persistent logg till JSON-fil (PR #85)
- [x] feat: PIN-skydd för /admin (PR #87)
- [x] Stänga gamla issues #3–#10
- [x] feat: logg-polling var 5:e sekund (PR #89)
- [x] fix: systemprompt — självbetjäning före telefon (PR #93)
- [x] feat: expanderbara logg-rader med fråga och svar (PR #94)
- [x] feat: dragbar logg-panel med localStorage (PR #96)
- [x] fix: PIN-modal automatiskt vid utgången session (PR #100, #101)
- [x] feat: PostgreSQL via EF Core — persistent lagring (PR #105)
- [x] feat: Telenor-branding och ansvarsfriskrivning i header (PR #107)
- [x] feat: mobiloptimering — 100dvh, iOS safe-area, touch-drag (PR #109, #111)

### Kvar att göra
- [ ] Mobiloptimering — fortfarande problem som ej identifierats, återkommer nästa session
- [ ] Telenors varumärke — kontrollera om namnet får användas
- [ ] Flera ämnen per fråga — KB-sökning för mer än ett ämne i samma meddelande
- [ ] Flerstegskonversation — mer granulär KB-träff vid ämneskifte
- [ ] Benchmarktester mot Telenors bot (issue #11)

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
