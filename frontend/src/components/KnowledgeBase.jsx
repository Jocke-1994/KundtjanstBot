const topics = [
  {
    title: "Nummerportering",
    qa: [
      { q: "Hur lång tid tar nummerporteringen?", a: "Senast en arbetsdag efter att numret överlämnats från din nuvarande operatör.", level: "B" },
      { q: "Kostar det något att porta mitt nummer?", a: "Hänvisa till telenor.se — priset varierar beroende på abonnemang.", level: "H" },
      { q: "Kan jag porta ett nummer från ett kontantkort?", a: "Generellt ja, men villkoren kan skilja sig. Hänvisa till telenor.se.", level: "H" },
      { q: "Vad händer med mitt gamla abonnemang när jag portar?", a: "Det upphör hos din gamla operatör från det datum porteringen genomförs.", level: "B" },
      { q: "Vad händer om jag har bindningstid kvar hos min gamla operatör?", a: "Du kan fortfarande porta numret, men kan bli skyldig att betala återstående bindningstid till din gamla operatör.", level: "R" },
      { q: "Kan jag ångra en nummerportering?", a: "Hänvisa till kundtjänst — 020-22 22 22.", level: "H" },
      { q: "Behåller jag mitt nummer om jag uppgraderar abonnemang inom Telenor?", a: "Ja, du behöver inte porta när du byter abonnemang internt hos Telenor.", level: "R" },
      { q: "Kan jag porta ett utländskt nummer till Telenor?", a: "Nej, nummerportering gäller bara svenska mobilnummer.", level: "R" },
      { q: "Vad händer med mitt gamla SIM-kort efter porteringen?", a: "Det slutar fungera från det datum porteringen genomförs.", level: "R" },
      { q: "Måste jag ha ett SIM-kort från Telenor innan porteringen?", a: "Ja, beställ ett abonnemang hos Telenor och ange att du vill porta numret vid beställningen.", level: "B" },
      { q: "Kan jag porta mitt nummer om jag inte betalat min gamla operatör?", a: "Hänvisa till telenor.se — obetalda skulder kan blockera portering.", level: "H" },
    ],
  },
  {
    title: "Roaming",
    qa: [
      { q: "Kostar det att använda mobilen utomlands?", a: "Inom de 41 länderna: nej, ingår utan extra kostnad. Utanför: ja, extra avgifter tillkommer.", level: "B" },
      { q: "Kostar det att ta emot samtal utomlands?", a: "Inom EU/EES och de 41 länderna: nej, inkommande samtal ingår.", level: "B" },
      { q: "Fungerar MMS utomlands?", a: "Ja, MMS ingår i roaming inom EU/EES på samma villkor som SMS.", level: "B" },
      { q: "Vad händer om jag inte aktiverat data-roaming?", a: "Mobildata fungerar inte. WiFi fungerar alltid oavsett inställning. Samtal och SMS fungerar normalt.", level: "B" },
      { q: "Fungerar hotspot/tethering utomlands?", a: "Ja, fungerar precis som hemma och drar från din vanliga datamängd.", level: "R" },
      { q: "Fungerar eSIM på samma sätt som vanligt SIM utomlands?", a: "Ja, eSIM fungerar identiskt med fysiskt SIM-kort — inga skillnader i regler eller täckning.", level: "R" },
      { q: "Ingår Kanarieparöarna och Azorerna?", a: "Ja, de ingår i EU-roaming trots att de geografiskt ligger utanför Europas fastland.", level: "B" },
      { q: "Kan jag ringa 112 utomlands?", a: "Ja, alltid gratis oavsett land och oavsett om du har täckning hos Telenor.", level: "B" },
      { q: "Kostar det att ringa till ett land utanför EU när jag är i ett EU-land?", a: "Ja, extra kostnad tillkommer. T.ex. ringa Australien när du är i Spanien.", level: "B" },
      { q: "Vad gäller på kryssningsfartyg och båtar?", a: "Satellitroaming ombord ingår INTE — kan bli extremt dyrt. Stäng av roaming vid vistelse på internationellt vatten.", level: "B" },
      { q: "Vad gäller på flygplan?", a: "In-flight roaming via satellit ingår INTE — kan bli dyrt. Aktivera flygplansläge under flygning.", level: "B" },
      { q: "Min telefon kopplar upp mot ett annat lands nät nära gränsen?", a: "Gå till inställningar → mobilnät → välj nätverk manuellt → välj Telenor.", level: "R" },
      { q: "Hur kollar jag priser för länder utanför de 41?", a: "Skicka ett SMS med landsnamnet till 10615, eller besök telenor.se/roaming.", level: "B" },
    ],
  },
  {
    title: "Avsluta abonnemang",
    qa: [
      { q: "Hur säger jag upp mitt abonnemang?", a: "Via Mitt Telenor (app eller telenor.se) eller ring 020-22 22 22.", level: "B" },
      { q: "Hur lång uppsägningstid har jag?", a: "Utan bindningstid: 1 månads uppsägningstid. Med bindningstid: återstående avgifter förfaller.", level: "B" },
      { q: "Kan jag avsluta mitt abonnemang i förtid?", a: "Ja, men återstående avgifter för bindningstiden förfaller vid förtida uppsägning.", level: "B" },
      { q: "Vad händer med min telefon om jag köpt den på avbetalning?", a: "Återstående belopp för utrustningen kan förfalla vid förtida uppsägning. Kontakta kundtjänst för exakt belopp.", level: "B" },
      { q: "Kan jag behålla mitt nummer när jag avslutar?", a: "Ja, du kan porta numret till en annan operatör i samband med att du avslutar.", level: "R" },
      { q: "Kan jag pausa mitt abonnemang istället för att avsluta?", a: "Hänvisa till kundtjänst — 020-22 22 22.", level: "H" },
      { q: "Kan Telenor säga upp mitt abonnemang?", a: "Ja, vid avtalsbrott, utebliven betalning (efter påminnelse) eller missbruk av tjänsten.", level: "B" },
      { q: "Kan jag säga upp via telefon utanför öppettiderna?", a: "Nej, kundtjänst är öppen vardagar 08:00–18:00. Du kan logga in på Mitt Telenor dygnet runt.", level: "B" },
    ],
  },
  {
    title: "Spärra SIM-kort",
    qa: [
      { q: "Hur spärrar jag mitt SIM-kort?", a: "Ring 020-22 22 22 omedelbart (från utlandet: +46 708 222 222, gratis). Eller via Mitt Telenor-appen.", level: "B" },
      { q: "Är jag ansvarig för samtal som görs innan jag spärrar?", a: "Ja, du ansvarar för all användning fram tills Telenor mottagit din spärrningsbegäran.", level: "B" },
      { q: "Kan jag ringa 112 med ett spärrat SIM-kort?", a: "Ja, nödsamtal (112) fungerar alltid oavsett SIM-status — EU-lagkrav.", level: "B" },
      { q: "Kan jag spärra SIM-kortet utan att ringa kundtjänst?", a: "Ja, via Mitt Telenor-appen eller telenor.se om du har internettillgång.", level: "B" },
      { q: "Kostar det att beställa nytt SIM-kort?", a: "Kostnad enligt Telenors prislista. Om SIM-kortet blivit obrukbart av tekniska skäl: nytt kort utan kostnad.", level: "B" },
      { q: "Kan jag ta emot samtal och SMS med ett spärrat SIM?", a: "Nej. Undantag: 112 fungerar alltid.", level: "R" },
      { q: "Kan jag spärra SIM-kortet om jag befinner mig utomlands?", a: "Ja, ring +46 708 222 222 (gratis från utlandet). Eller via Mitt Telenor-appen.", level: "B" },
    ],
  },
  {
    title: "Kontakta kundtjänst",
    qa: [
      { q: "Vilket nummer ringer jag till Telenors kundtjänst?", a: "020-22 22 22 (eller slå 222 från din Telenormobil). Från utlandet: +46 708 222 222 (gratis).", level: "B" },
      { q: "Har Telenor öppet på lördagar?", a: "Nej, stängt lördagar och helgdagar. Mitt Telenor-appen fungerar dygnet runt.", level: "B" },
      { q: "Har Telenor öppet på söndagar?", a: "Nej, stängt på söndagar. Mitt Telenor-appen fungerar dygnet runt.", level: "B" },
      { q: "Vad behöver jag ha redo när jag ringer?", a: "Ditt personnummer eller kundnummer.", level: "B" },
      { q: "Kan jag undvika telefonkö?", a: "Ja, Mitt Telenor-appen löser de flesta ärenden på några minuter utan kö.", level: "B" },
      { q: "Kan jag chatta med kundtjänst?", a: "Hänvisa till telenor.se — eventuell chattfunktion finns där.", level: "H" },
      { q: "Kan jag ringa kundtjänst från utlandet om jag har problem med roaming?", a: "Ja, ring +46 708 222 222 — gratis att ringa från utlandet.", level: "B" },
    ],
  },
];

const levelLabel = { B: "Bekräftad", R: "Rimlig", H: "Hänvisa" };

export default function KnowledgeBase() {
  return (
    <div className="kb-panel">
      <div className="panel-header">
        <span className="panel-title">Kunskapsbas</span>
        <div className="kb-legend">
          <span className="kb-badge B">B</span> Bekräftad
          <span className="kb-badge R">R</span> Rimlig
          <span className="kb-badge H">H</span> Hänvisa
        </div>
      </div>
      <div className="kb-content">
        {topics.map((topic) => (
          <div key={topic.title} className="kb-topic">
            <h3 className="kb-topic-title">{topic.title}</h3>
            {topic.qa.map((item, i) => (
              <div key={i} className="kb-qa">
                <div className="kb-question">{item.q}</div>
                <div className="kb-answer">
                  <span className={`kb-badge ${item.level}`} title={levelLabel[item.level]}>{item.level}</span>
                  {item.a}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
