# Kunskapsbas — Telenor Kundtjänstbot

Mänskligt läsbar version av botens kunskapsbank. Uppdatera denna fil och systempromten i `backend/Services/ClaudeService.cs` i samma PR.

---

## Roaming — använda mobilen utomlands

### Grundläggande
- Roaming = använda mobiltelefonen utomlands via ett annat lands nät
- Telenor erbjuder kostnadsfri roaming i **41 länder**: alla EU/EES-länder samt USA, Storbritannien, Thailand, Malaysia, Turkiet, Schweiz, Andorra, Serbien, Montenegro, Gibraltar, Moldavien, Ukraina, Svalbard, San Marino, Vatikanstaten, Ceuta och Melilla
- Aktivera: slå på **data-roaming** i telefonens inställningar

### Vad ingår i de 41 länderna (inga extra kostnader)
| Tjänst | Ingår? |
|---|---|
| Mobildata (surf) | Ja |
| Utgående samtal | Ja |
| Inkommande samtal | Ja (EU-reglering) |
| SMS | Ja |
| MMS | Ja (EU-reglering) |
| WiFi | Ja (kräver ej data-roaming) |
| Hotspot/tethering | Ja (drar från din datamängd) |

### Edge cases

**WiFi**
- WiFi fungerar alltid utomlands oavsett om data-roaming är på eller av
- Endast mobildata kräver att data-roaming är aktiverat

**Nödsamtal**
- 112 är alltid gratis utomlands, oavsett land och operatör (EU-reglering)

**Kanarieparöarna och Azorerna**
- Ingår i EU-roaming trots att de geografiskt ligger utanför Europas fastland

**Ringa till tredje land från EU**
- Ringa *från* ett EU-land *till* ett land utanför EU (t.ex. ringa Australien när du är i Spanien) — extra kostnad tillkommer
- Kontrollera priser: SMS med landsnamnet till **10615** eller **telenor.se/roaming**

**Kryssningsfartyg och båtar**
- Satellitroaming ombord ingår INTE — kan bli extremt dyrt
- Stäng av roaming helt vid vistelse på internationellt vatten

**Flygplan**
- In-flight roaming via satellit ingår INTE — kan bli dyrt
- Aktivera flygplansläge under flygning

**Hotspot/tethering**
- Fungerar utomlands precis som hemma
- Drar från abonnemangets vanliga datamängd

**eSIM**
- Fungerar identiskt med fysiskt SIM-kort — inga skillnader i roaming-regler eller täckning

**Gränsområden**
- Telefonen kan av misstag koppla upp mot ett grannlands nät och ge oväntade kostnader
- Lösning: inställningar → mobilnät → välj nätverk manuellt → välj Telenor

### Hänvisa alltid till telenor.se eller 020-22 22 22 för
- Priser utanför de 41 länderna
- Prepaid/kontantkort — roaming-regler varierar per kort
- Familjeabonnemang — villkor varierar
- Fair use-policy (exakt datagräns per abonnemang)
- Abonnemang som löper ut under resan

---

## Nummerportering

*(Se systempromten — inga kända gap ännu)*

---

## Avsluta abonnemang

*(Se systempromten — inga kända gap ännu)*

---

## Spärra SIM-kort

*(Se systempromten — inga kända gap ännu)*

---

## Kontakta kundtjänst

*(Se systempromten — inga kända gap ännu)*
