/* ETS published comparison table, not an official result. The 0–120 column gives
   lower bounds (for example 95+), not a single score. Sections use 0–30 ranges.
   https://www.ets.org/toefl/institutions/ibt/score-scale-update.html */
(function (global) {
  const table = {
    '1':   ['0+',   '0–1',  '0–1',  '0–2',  '0–4'],
    '1.5': ['12+',  '2',    '2–3',  '3–6',  '5–9'],
    '2':   ['24+',  '3',    '4–5',  '7–10', '10–12'],
    '2.5': ['34+',  '4–5',  '6–8',  '11–12','13–15'],
    '3':   ['44+',  '6–11', '9–12', '13–14','16–17'],
    '3.5': ['58+',  '12–17','13–16','15–16','18–19'],
    '4':   ['72+',  '18–21','17–19','17–20','20–22'],
    '4.5': ['86+',  '22–23','20–21','21–23','23–24'],
    '5':   ['95+',  '24–26','22–25','24–26','25–26'],
    '5.5': ['107+', '27–28','26–27','27–28','27'],
    '6':   ['114+', '29–30','28–30','29–30','28–30']
  };
  const columns = { Overall:0, Reading:1, Listening:2, Writing:3, Speaking:4 };
  global.cxScoreComparison = function (section, band) {
    if (band === null || band === undefined || band === '') return '';
    const number = Number(band), row = table[String(number)], i = columns[section];
    if (!row || i === undefined) return '';
    const next = i === 0 && table[String(number + 0.5)];
    return { value:row[i], scale:i === 0 ? 120 : 30, isThreshold:i === 0, nextThreshold:next ? next[0] : '' };
  };
})(typeof window === 'undefined' ? globalThis : window);
