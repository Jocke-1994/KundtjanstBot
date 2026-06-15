# CLAUDE.md — Generella regler för Claude Code

> Dessa regler gäller för alla projekt. Projektspecifik information finns i respektive projekts egna md-filer.
> Språk: Svenska i alla svar, kommentarer och commit-meddelanden.

---

## Innehåll

- [Flödet](#flödet)
- [Hårda regler](#hårda-regler)
- [MD-filer som alltid ska finnas](#md-filer-som-alltid-ska-finnas)
- [GitHub](#github)
- [Beteende](#beteende)

---

## Flödet

Följ alltid detta flöde — hoppa aldrig över ett steg.

```
/start   → Läs admin-dashboard/docs/SESSION_HISTORY.md och admin-dashboard/docs/CURRENT_SPRINT.md
           Visa vad som är kvar och vad som är nästa steg
           Vänta på instruktion innan något påbörjas

/plan    → Planera nästa steg i detalj
           Presentera planen och vänta på godkännande
           Påbörja ALDRIG implementation utan godkännande

/build   → Skapa ny branch (aldrig jobba på main)
           Implementera det godkända steget
           Håll scope litet — en sak i taget

/test    → Kör alla tester
           Om något failar — stoppa och rapportera
           Inget pushas om tester inte är gröna

/push    → Push till GitHub på aktuell branch
           Uppdatera kopplad GitHub issue
           Uppdatera admin-dashboard/docs/SESSION_HISTORY.md

/verify  → Byt till main
           Pull senaste versionen
           Verifiera att projektet fungerar korrekt
           Ta bort den mergade branchen lokalt — om den inte längre fyller ett syfte
           Rapportera resultatet

/pause   → Spara nuvarande läge
           Uppdatera admin-dashboard/docs/CURRENT_SPRINT.md med vad som är kvar
           Uppdatera admin-dashboard/docs/SESSION_HISTORY.md
```

---

## Hårda regler

Dessa regler ska **alltid** följas — inga undantag.

**Branch:**
- Jobba ALDRIG direkt på main
- Skapa ALLTID en ny branch innan /build
- Namnge branch tydligt: `feat/kort-beskrivning` eller `fix/kort-beskrivning`

**Tester:**
- Kör ALLTID tester innan push
- Om tester failar — stoppa, rapportera, vänta på instruktion

**GitHub:**
- ALLTID ett GitHub-repo med issues
- ALLTID små issues — en sak per issue
- Koppla ALLTID commits och PRs till rätt issue
- Tydliga issue-titlar och beskrivningar på svenska

**Verify:**
- Kör ALLTID /verify efter /push
- Byt till main, pull och verifiera — hoppa aldrig över detta

**Godkännande:**
- Vänta ALLTID på godkännande innan implementation
- Vid destruktiva eller stora ändringar — förklara först, vänta på svar

**Session:**
- Läs ALLTID admin-dashboard/docs/SESSION_HISTORY.md vid /start
- Uppdatera ALLTID admin-dashboard/docs/SESSION_HISTORY.md vid /push och /pause

---

## MD-filer som alltid ska finnas

Dessa filer ska skapas i `docs/` under projektmappen vid projektstart och hållas uppdaterade.

### SESSION_HISTORY.md
Logg över vad som gjorts. Läses vid varje /start så att Claude slipper läsa igenom hela projektet.

```markdown
# Session History

## [Datum]
- Vad som implementerades
- Vilka filer som ändrades
- Länk till GitHub issue/PR
```

### CURRENT_SPRINT.md
Vad som är kvar i nuvarande sprint och vad som planeras härnäst.

```markdown
# Nuvarande Sprint

## Kvar att göra
- [ ] Uppgift 1
- [ ] Uppgift 2

## Nästa sprint
- Planerad funktionalitet
- Eventuella beroenden
```

### TECH_STACK.md
Projektets teknikval och motiveringar. Uppdateras om stacken förändras.

```markdown
# Tech Stack

## Backend
- Teknik, version, varför

## Frontend
- Teknik, version, varför

## Databas
- Teknik, version, varför
```

### ARCHITECTURE.md
Projektets arkitektur och struktur. Anpassas per projekt.

---

## GitHub

**Issues:**
- Skapa ALLTID ett issue innan du börjar jobba på något
- Ett issue = en sak, håll dem små
- Titel: kort och tydlig på svenska
- Beskrivning: vad ska göras och varför
- Koppla alltid branch och PR till rätt issue

**Commits:**
- Små och täta commits
- Tydliga commit-meddelanden på svenska
- Format: `typ: kort beskrivning` (ex: `feat: lägg till login`, `fix: rätta validering`)

**Pull Requests:**
- En PR per issue
- Beskriv vad som gjorts
- Koppla till issue med "Closes #X"

**Varför små issues?**
- Lättare att hantera och granska
- Om Claude tokens tar slut går inget arbete förlorat
- Lättare att återuppta efter /pause

---

## Beteende

**Språk:**
- Svara alltid på svenska
- Skriv kommentarer på svenska
- Commit-meddelanden på svenska

**Förslag vs regler:**
- Hårda regler (se ovan) ska alltid följas
- Om Claude ser förbättringsmöjligheter utöver reglerna ska det markeras tydligt:
  > Ett förslag: ...

**Godkännande:**
- Vänta alltid på godkännande innan implementation påbörjas
- Vid osäkerhet — fråga, anta aldrig

**Scope:**
- Håll varje steg litet och fokuserat
- Gör en sak i taget
- Rapportera alltid vad som gjorts och vad som är nästa steg
