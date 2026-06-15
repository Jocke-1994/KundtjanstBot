# Tech Stack

## Backend
- **ASP.NET Core 8** — .NET-ekosystem, stark typning, inbyggd rate limiting och DI
- **IMemoryCache** — in-memory cache för MVP, ersätts med PostgreSQL i V2
- **HttpClient** — anrop mot Claude API

## Frontend
- **React 18** — komponentbaserat, brett ekosystem
- **Vite** — snabb dev-server och build

## AI
- **Claude API** — modell: claude-sonnet-4-6
- Hanterar naturligt språk för de 5 MVP-ämnena
- Anropas bara när frågan inte finns i cache

## Deploy
- **Vercel** — frontend (pekas mot /frontend-mappen i monorepo)
- **Railway** — backend (pekas mot /backend-mappen i monorepo)

## Säkerhet
- InputValidationService — blocklista mot prompt injection
- Rate limiting — 15 anrop per 2 minuter per IP (inbyggt i ASP.NET Core 8)
