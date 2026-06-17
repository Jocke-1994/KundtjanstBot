const topics = [
  {
    title: "Nummerportering",
    facts: [
      { text: "Klart senast 1 arbetsdag efter överlämning från gammal operatör", level: "B" },
      { text: "Inga portningsavgifter hos Telenor", level: "R" },
      { text: "Möjligt även med bindningstid kvar — gammal operatör kan kräva avgift", level: "R" },
      { text: "Gäller bara svenska mobilnummer", level: "R" },
      { text: "Kräver Telenor-abonnemang och SIM innan portering", level: "B" },
    ],
  },
  {
    title: "Roaming",
    facts: [
      { text: "41 länder utan extra kostnad: alla EU/EES + USA, UK, Thailand, Malaysia, Turkiet m.fl.", level: "B" },
      { text: "Inkommande samtal ingår i de 41 länderna (EU-reglering)", level: "B" },
      { text: "112 alltid gratis oavsett land och operatör", level: "B" },
      { text: "MMS ingår på samma villkor som SMS i EU/EES", level: "B" },
      { text: "WiFi fungerar alltid — bara mobildata kräver data-roaming på", level: "B" },
      { text: "Kanarieparöarna och Azorerna ingår i EU-roaming", level: "B" },
      { text: "Hotspot/tethering fungerar precis som hemma", level: "B" },
      { text: "eSIM: identiska regler som fysiskt SIM vid roaming", level: "B" },
      { text: "Kryssning / flygplan: satellitroaming ingår INTE — kan bli extremt dyrt", level: "B" },
      { text: "Gränsområden: välj Telenor-nätverk manuellt om fel nät kopplas upp", level: "B" },
      { text: "Ringa till land utanför EU från EU-land — extra kostnad", level: "B" },
    ],
  },
  {
    title: "Avsluta abonnemang",
    facts: [
      { text: "Utan bindningstid: 1 månads uppsägningstid", level: "R" },
      { text: "Med bindningstid: återstående avgifter förfaller vid förtida uppsägning", level: "B" },
      { text: "Avbetalad utrustning: återstående belopp kan förfalla", level: "B" },
      { text: "Säg upp via 020-22 22 22 eller Mitt Telenor (app/webb)", level: "B" },
    ],
  },
  {
    title: "Spärra SIM-kort",
    facts: [
      { text: "Ring 020-22 22 22 omedelbart", level: "B" },
      { text: "Från utlandet: +46 708 222 222 (gratis)", level: "B" },
      { text: "Kan spärras via Mitt Telenor-appen om internet finns", level: "B" },
      { text: "Kunden ansvarar för all användning fram till bekräftad spärr", level: "B" },
      { text: "112 fungerar alltid även med spärrat SIM — EU-lagkrav", level: "B" },
      { text: "Nytt SIM: kostnad enligt prislista, gratis vid tekniskt fel", level: "B" },
    ],
  },
  {
    title: "Kontakta kundtjänst",
    facts: [
      { text: "020-22 22 22 (eller slå 222 från Telenormobil)", level: "B" },
      { text: "Från utlandet: +46 708 222 222 (gratis)", level: "B" },
      { text: "Vardagar 08:00–18:00", level: "R" },
      { text: "Stängt lördagar, söndagar och helgdagar", level: "R" },
      { text: "Mitt Telenor-appen: självbetjäning dygnet runt", level: "B" },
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
        </div>
      </div>
      <div className="kb-content">
        {topics.map((topic) => (
          <div key={topic.title} className="kb-topic">
            <h3 className="kb-topic-title">{topic.title}</h3>
            <ul className="kb-facts">
              {topic.facts.map((f, i) => (
                <li key={i} className="kb-fact">
                  <span className={`kb-badge ${f.level}`}>{f.level}</span>
                  {f.text}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
