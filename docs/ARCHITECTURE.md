# Arkitektur

## Översikt

```
Användare
    ↓
[React Frontend — Vercel]
    ↓ POST /api/chat
[ASP.NET Core Backend — Railway]
    ↓
[InputValidationService] → blockerar prompt injection
    ↓
[CacheService] → returnerar cachat svar om träff
    ↓ (vid cache-miss)
[ClaudeService] → anropar Claude API
    ↓
Svar sparas i cache + returneras till användaren
```

## Mappstruktur

```
KundtjanstBot/
├── backend/
│   ├── Controllers/
│   │   └── ChatController.cs
│   ├── Services/
│   │   ├── ClaudeService.cs
│   │   ├── CacheService.cs
│   │   └── InputValidationService.cs
│   ├── Models/
│   │   ├── ChatRequest.cs
│   │   └── ChatResponse.cs
│   └── Program.cs
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Chat.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── vite.config.js
├── docs/
│   ├── SESSION_HISTORY.md
│   ├── CURRENT_SPRINT.md
│   ├── TECH_STACK.md
│   └── ARCHITECTURE.md
├── CLAUDE.md
├── TELENOR_BOT_CLAUDE.md
└── README.md
```

## Cache-strategi
Cachen fungerar som en växande kunskapsbank. Varje korrekt Claude-svar cachas i 24h.
Över tid minskar andelen frågor som når Claude API — AI används allt mer som fallback.

## Konversationshantering
Sliding window: de 8 senaste meddelandena skickas med varje anrop.
Håller token-kostnaden låg utan att tappa relevant kontext för pågående konversation.
