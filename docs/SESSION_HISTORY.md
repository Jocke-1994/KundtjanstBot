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
