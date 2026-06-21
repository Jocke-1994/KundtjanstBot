import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5142";
const LEVEL_TITLE = { B: "Bekräftad", R: "Rimlig", H: "Hänvisa", AI: "AI-genererat" };

export default function KnowledgeBase({ refreshTrigger, mockData, scanIndex, matchFound }) {
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    if (mockData) {
      setEntries(mockData);
      return;
    }
    fetch(`${API_URL}/api/kb`)
      .then((r) => r.json())
      .then(setEntries)
      .catch(() => {});
  }, [refreshTrigger, mockData]);

  const rowClass = (flatIndex) => {
    if (flatIndex === scanIndex) {
      return matchFound ? " kb-row--match" : " kb-row--scanning";
    }
    return "";
  };

  // Platta ut entries till en indexerbar lista för scanning
  let flatIndex = 0;
  const grouped = entries.reduce((acc, e) => {
    (acc[e.category] ??= []).push({ ...e, flatIndex: flatIndex++ });
    return acc;
  }, {});

  return (
    <div className="kb-panel">
      <div className="panel-header">
        <span className="panel-title">Kunskapsbas</span>
        <span className="kb-count">{entries.length} poster</span>
      </div>
      <div className="kb-content">
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category} className="kb-topic">
            <h3 className="kb-topic-title">{category}</h3>
            {items.map((item) => (
              <div key={item.flatIndex} className={`kb-qa${item.level === "AI" ? " kb-qa--ai" : ""}${rowClass(item.flatIndex)}`}>
                <div className="kb-question">{item.question}</div>
                <div className="kb-answer">
                  <span className={`kb-badge ${item.level}`} title={LEVEL_TITLE[item.level]}>
                    {item.level}
                  </span>
                  {item.answer}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
