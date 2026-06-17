# Kunskapsbas — Telenor Kundtjänstbot

Mänskligt läsbar version av botens kunskapsbank. Uppdatera denna fil och systempromten i `backend/Services/ClaudeService.cs` i samma PR.

**Konfidensnivåer:**
- `[BEKRÄFTAD]` — EU-reglering eller finns i Telenors officiella dokumentation
- `[RIMLIG]` — generell telekomkunskap, bör verifieras mot telenor.se
- `[HÄNVISA]` — Telenor-specifik, hänvisa alltid till telenor.se eller 020-22 22 22

---

## 1. Nummerportering

### Vad är nummerportering?
Nummerportering innebär att du behåller ditt befintliga mobilnummer när du byter till Telenor från en annan operatör.

### Vanliga frågor

**Hur lång tid tar nummerporteringen?**
Telenor tillhandahåller tjänsten senast en arbetsdag efter att numret överlämnats från din nuvarande operatör. `[BEKRÄFTAD]`

**Kostar det något att porta mitt nummer?**
Hänvisa till telenor.se — priset varierar beroende på abonnemang. `[HÄNVISA]`

**Kan jag porta ett nummer från ett kontantkort?**
Generellt ja, men villkoren kan skilja sig. Hänvisa till telenor.se. `[HÄNVISA]`

**Vad händer med mitt gamla abonnemang när jag portar?**
Det upphör hos din gamla operatör från det datum porteringen genomförs. Kontrollera om du har bindningstid som kan ge extra kostnader. `[BEKRÄFTAD]`

**Vad händer om jag har bindningstid kvar hos min gamla operatör?**
Du kan fortfarande porta numret, men du kan bli skyldig att betala återstående bindningstid till din gamla operatör. Telenor kan inte hjälpa med detta — kontakta din gamla operatör. `[RIMLIG]`

**Kan jag ångra en nummerportering?**
Hänvisa till kundtjänst — 020-22 22 22. `[HÄNVISA]`

**Behåller jag mitt nummer om jag uppgraderar abonnemang inom Telenor?**
Ja, du behöver inte porta när du byter abonnemang internt hos Telenor. `[RIMLIG]`

**Kan jag porta ett utländskt nummer till Telenor?**
Nej, nummerportering gäller bara svenska mobilnummer. `[RIMLIG]`

**Vad händer med mitt gamla SIM-kort efter porteringen?**
Det slutar fungera från det datum porteringen genomförs. `[RIMLIG]`

**Måste jag ha ett SIM-kort från Telenor innan porteringen?**
Ja, beställ ett abonnemang hos Telenor och ange att du vill porta numret vid beställningen. `[BEKRÄFTAD]`

**Kan jag porta mitt nummer om jag inte betalat min gamla operatör?**
Hänvisa till telenor.se och din gamla operatör — obetalda skulder kan blockera portering. `[HÄNVISA]`

### Hänvisa alltid till telenor.se eller 020-22 22 22 för
- Exakt kostnad för nummerportering
- Ångra en genomförd portering
- Problem med pågående portering

---

## 2. Roaming — använda mobilen utomlands

### Vad ingår utan extra kostnad (de 41 länderna)
Alla EU/EES-länder samt: USA, Storbritannien, Thailand, Malaysia, Turkiet, Schweiz, Andorra, Serbien, Montenegro, Gibraltar, Moldavien, Ukraina, Svalbard, San Marino, Vatikanstaten, Ceuta och Melilla.

| Tjänst | Ingår? | Konfidens |
|---|---|---|
| Mobildata (surf) | Ja | BEKRÄFTAD |
| Utgående samtal | Ja | BEKRÄFTAD |
| Inkommande samtal | Ja | BEKRÄFTAD (EU-reglering) |
| SMS (utgående) | Ja | BEKRÄFTAD |
| SMS (inkommande) | Ja | BEKRÄFTAD (EU-reglering) |
| MMS | Ja | BEKRÄFTAD (EU-reglering) |
| WiFi | Ja (oberoende av roaming-inställning) | BEKRÄFTAD |
| Hotspot/tethering | Ja (drar från din datamängd) | RIMLIG |
| Nödsamtal (112) | Alltid gratis | BEKRÄFTAD (EU-reglering) |

### Vanliga frågor

**Kostar det att använda mobilen utomlands?**
Inom de 41 länderna: nej, ingår utan extra kostnad. Utanför: ja, extra avgifter tillkommer. `[BEKRÄFTAD]`

**Kostar det att ta emot samtal utomlands?**
Inom EU/EES och de 41 länderna: nej, inkommande samtal ingår. `[BEKRÄFTAD]`

**Kostar det att ta emot SMS utomlands?**
Nej, inkommande SMS är alltid gratis inom EU/EES. `[BEKRÄFTAD]`

**Fungerar MMS utomlands?**
Ja, MMS ingår i roaming inom EU/EES på samma villkor som SMS. `[BEKRÄFTAD]`

**Vad händer om jag inte aktiverat data-roaming?**
Mobildata fungerar inte. WiFi fungerar alltid oavsett inställning. Samtal och SMS fungerar normalt. `[BEKRÄFTAD]`

**Fungerar hotspot/tethering utomlands?**
Ja, fungerar precis som hemma och drar från din vanliga datamängd. `[RIMLIG]`

**Fungerar eSIM på samma sätt som vanligt SIM utomlands?**
Ja, eSIM fungerar identiskt med fysiskt SIM-kort — inga skillnader i regler eller täckning. `[RIMLIG]`

**Ingår Kanarieparöarna och Azorerna?**
Ja, de ingår i EU-roaming trots att de geografiskt ligger utanför Europas fastland. `[BEKRÄFTAD]`

**Kan jag ringa 112 utomlands?**
Ja, alltid gratis oavsett land och oavsett om du har täckning hos Telenor. `[BEKRÄFTAD]`

**Kostar det att ringa till ett land utanför EU när jag är i ett EU-land?**
Ja, extra kostnad tillkommer. T.ex. ringa Australien när du är i Spanien. `[BEKRÄFTAD]`

**Vad gäller på kryssningsfartyg och båtar?**
Satellitroaming ombord ingår INTE — kan bli extremt dyrt. Stäng av roaming helt vid vistelse på internationellt vatten. `[BEKRÄFTAD]`

**Vad gäller på flygplan?**
In-flight roaming via satellit ingår INTE — kan bli dyrt. Aktivera flygplansläge under flygning. `[BEKRÄFTAD]`

**Min telefon verkar koppla upp mot ett annat lands nät nära gränsen?**
Nära landsgränser kan telefonen av misstag koppla upp mot ett grannlands nät. Lösning: inställningar → mobilnät → välj nätverk manuellt → välj Telenor. `[RIMLIG]`

**Är datahastigheten densamma utomlands?**
Hänvisa till telenor.se — hastigheten beror på det lokala nätets kapacitet och kan skilja sig från Sverige. `[HÄNVISA]`

**Gäller roaming för prepaid/kontantkort?**
Hänvisa till telenor.se — reglerna varierar per kort. `[HÄNVISA]`

**Hur länge kan jag vara utomlands och använda roaming?**
EU:s fair use-policy kräver att roaming används vid tillfällig vistelse — inte om du är permanent bosatt utomlands. Exakt gräns varierar per abonnemang. `[HÄNVISA]`

**Gäller samma roaming-regler för barn- och familjeabonnemang?**
Hänvisa till telenor.se. `[HÄNVISA]`

**Hur kollar jag priser för länder utanför de 41?**
Skicka ett SMS med landsnamnet till 10615, eller besök telenor.se/roaming. `[BEKRÄFTAD]`

### Hänvisa alltid till telenor.se eller 020-22 22 22 för
- Priser utanför de 41 länderna
- Prepaid/kontantkort roaming-villkor
- Familjeabonnemang roaming-villkor
- Fair use-policy (exakt datagräns)
- Abonnemang som löper ut under resa

---

## 3. Avsluta abonnemang

### Vanliga frågor

**Hur säger jag upp mitt abonnemang?**
Via Mitt Telenor (app eller telenor.se) eller ring 020-22 22 22. `[BEKRÄFTAD]`

**Hur lång uppsägningstid har jag?**
Utan bindningstid: 1 månads uppsägningstid. Med bindningstid: återstående avgifter för bindningstiden förfaller. `[BEKRÄFTAD]`

**Kan jag avsluta mitt abonnemang i förtid?**
Ja, men återstående avgifter för bindningstiden förfaller vid förtida uppsägning. `[BEKRÄFTAD]`

**Vad händer med min telefon om jag köpt den på avbetalning?**
Återstående belopp för utrustningen kan förfalla vid förtida uppsägning. Kontakta kundtjänst för exakt belopp. `[BEKRÄFTAD]`

**Kan jag behålla mitt nummer när jag avslutar?**
Ja, du kan porta numret till en annan operatör i samband med att du avslutar. `[RIMLIG]`

**Kan jag pausa mitt abonnemang istället för att avsluta?**
Hänvisa till kundtjänst — 020-22 22 22. `[HÄNVISA]`

**Kan någon annan säga upp mitt abonnemang åt mig?**
Hänvisa till kundtjänst — kräver troligen fullmakt. `[HÄNVISA]`

**Kan Telenor säga upp mitt abonnemang?**
Ja, Telenor kan säga upp avtalet med omedelbar verkan vid avtalsbrott, utebliven betalning (efter påminnelse) eller missbruk av tjänsten. `[BEKRÄFTAD]`

**Får jag tillbaka pengar om jag redan betalat månaden och sedan avslutar?**
Hänvisa till kundtjänst — beror på betalningsperiod och avtal. `[HÄNVISA]`

**Vad händer med mitt nummer när abonnemanget avslutas?**
Numret frigörs och kan tilldelas annan kund om du inte portar det till en ny operatör. `[RIMLIG]`

**Kan jag säga upp via telefon utanför öppettiderna?**
Nej, kundtjänst är öppen vardagar 08:00–18:00. Du kan däremot logga in på Mitt Telenor dygnet runt. `[BEKRÄFTAD]`

### Hänvisa alltid till telenor.se eller 020-22 22 22 för
- Exakt kostnad vid förtida uppsägning
- Pausa abonnemang
- Uppsägning med fullmakt
- Återbetalning vid avslut

---

## 4. Spärra SIM-kort

### Vanliga frågor

**Hur spärrar jag mitt SIM-kort?**
Ring 020-22 22 22 omedelbart (från utlandet: +46 708 222 222, gratis). Eller via Mitt Telenor-appen om du har internettillgång. `[BEKRÄFTAD]`

**Är jag ansvarig för samtal som görs innan jag spärrar?**
Ja, du ansvarar för all användning fram tills Telenor mottagit din spärrningsbegäran. `[BEKRÄFTAD]`

**Kan jag ringa 112 med ett spärrat SIM-kort?**
Ja, nödsamtal (112) fungerar alltid oavsett SIM-status — detta är ett lagkrav inom EU. `[BEKRÄFTAD]`

**Kan jag spärra SIM-kortet utan att ringa kundtjänst?**
Ja, via Mitt Telenor-appen eller telenor.se om du har internettillgång. `[BEKRÄFTAD]`

**Kostar det att beställa nytt SIM-kort?**
Kostnad enligt Telenors aktuella prislista. Om SIM-kortet blivit obrukbart av tekniska skäl får du nytt kort utan kostnad. `[BEKRÄFTAD]`

**Hur lång tid tar det att få nytt SIM-kort?**
Hänvisa till telenor.se — leveranstid är inte specificerad i kunskapsbasen. `[HÄNVISA]`

**Kan jag tillfälligt spärra SIM-kortet och sedan låsa upp det?**
Hänvisa till kundtjänst. `[HÄNVISA]`

**Vad händer med mitt nummer när SIM-kortet är spärrat?**
Numret finns kvar och kopplas till ditt nya SIM-kort när du beställer ett. `[RIMLIG]`

**Kan jag ta emot samtal och SMS med ett spärrat SIM?**
Nej, inkommande samtal och SMS fungerar inte på ett spärrat SIM. Undantag: 112 fungerar alltid. `[RIMLIG]`

**Vad händer om jag hittar mitt gamla SIM-kort efter att ha beställt nytt?**
Det gamla SIM-kortet är avaktiverat — det nya gäller. Hänvisa till kundtjänst om du behöver hjälp. `[RIMLIG]`

**Kan jag spärra SIM-kortet om jag befinner mig utomlands?**
Ja, ring +46 708 222 222 (gratis från utlandet). Eller via Mitt Telenor-appen. `[BEKRÄFTAD]`

### Hänvisa alltid till telenor.se eller 020-22 22 22 för
- Exakt kostnad för nytt SIM-kort
- Leveranstid för nytt SIM-kort
- Tillfällig spärrning
- Upplåsning av spärrat SIM

---

## 5. Kontakta kundtjänst

### Kontaktuppgifter
| Kanal | Uppgift | Öppettider |
|---|---|---|
| Telefon (Telenormobil) | 020-22 22 22 eller slå 222 | Vardagar 08:00–18:00 |
| Telefon (annan telefon) | 020-22 22 22 | Vardagar 08:00–18:00 |
| Telefon (från utlandet) | +46 708 222 222 (gratis) | Vardagar 08:00–18:00 |
| Mitt Telenor (app/webb) | telenor.se eller appen | Dygnet runt |

### Vanliga frågor

**Är det gratis att ringa kundtjänst?**
020-nummer är gratis från fasta telefoner i Sverige. Från Telenormobil kan du slå 222 direkt. Hänvisa till telenor.se för info om eventuell kostnad från andra mobiloperatörer. `[RIMLIG]`

**Har Telenor öppet på lördagar?**
Nej, kundtjänst per telefon är stängt på lördagar och helgdagar. Mitt Telenor-appen fungerar dygnet runt för självbetjäning. `[BEKRÄFTAD]`

**Har Telenor öppet på söndagar?**
Nej, stängt på söndagar. Mitt Telenor-appen fungerar dygnet runt. `[BEKRÄFTAD]`

**Vad behöver jag ha redo när jag ringer?**
Ha ditt personnummer eller kundnummer redo för snabbast hjälp. `[BEKRÄFTAD]`

**Kan jag undvika telefonkö?**
Ja, Mitt Telenor-appen löser de flesta ärenden på några minuter utan kö. `[BEKRÄFTAD]`

**Kan jag chatta med kundtjänst?**
Hänvisa till telenor.se — eventuell chattfunktion finns där. `[HÄNVISA]`

**Kan jag mejla kundtjänst?**
Hänvisa till telenor.se för aktuella kontaktmöjligheter. `[HÄNVISA]`

**Har Telenor fysiska butiker?**
Hänvisa till telenor.se för butikssökning. `[HÄNVISA]`

**Hur lång kötid är det normalt?**
Okänt — Mitt Telenor-appen rekommenderas för att undvika kö. `[HÄNVISA]`

**Kan jag ringa kundtjänst från utlandet om jag har problem med roaming?**
Ja, ring +46 708 222 222 — det är gratis att ringa från utlandet. `[BEKRÄFTAD]`

**Kan jag lösa alla ärenden i Mitt Telenor-appen?**
De flesta ärenden går att lösa via appen. För mer komplexa ärenden kan telefon behövas. `[RIMLIG]`

### Hänvisa alltid till telenor.se eller 020-22 22 22 för
- Chattmöjligheter
- E-postkontakt
- Butiksadresser och öppettider
- Kötider och väntetider

---

## Frågor som alltid ska hänvisas vidare

Oavsett ämne — hänvisa alltid till telenor.se eller 020-22 22 22 för:
- Priser på abonnemang och tjänster (förändras löpande)
- Fakturor och betalning
- Kontospecifik information (förbrukning, bindningstid, avbetalning)
- Tekniska fel och driftstörningar
- Beställning av nya produkter
- Kampanjer och erbjudanden
