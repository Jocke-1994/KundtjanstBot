# Session History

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

## 2026-06-15 (session 2)
- Diagnostiserade HTTP 400 från Claude API — felsvar loggades aldrig (issue #18)
- Lade till ILogger<ClaudeService> och IsSuccessStatusCode-kontroll i ClaudeService.SendAsync (PR #19, merged)
- Felorsak identifierad: Anthropic-kontot saknar API-credits (ej kodfel)
- Skapade automatiserat testskript tests/run-tests.ps1 med 30 frågevarianter för alla 5 MVP-ämnen (PR #20, merged)
- Filer ändrade: backend/Services/ClaudeService.cs, tests/run-tests.ps1, .gitignore
- GitHub issues skapade: #17 (testskript), #18 (API-felhantering)
- Nästa steg: hämta API-nyckel med credits från lärare, kör testskriptet, verifiera att boten svarar korrekt
