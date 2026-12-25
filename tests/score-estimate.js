/* THE SCORE ESTIMATE (Ramy, 25 Dec 2026): one rule and one set of words for every Reading and Listening figure.
   It holds no test content. me.html, test.html and the Diagnostic load it; test.html also writes it into each
   paid test as the test opens (scoreFix), so the 30 paid tests follow the same rule without being repacked.

   THE RULE
   - % right over Module 1 + the Module 2 taken, x 30 = an equivalent 0-30 score, read off the table ETS published
     to link its old section scores to the 1-6 bands (ets.org score-scale-update, Jan 2026). As before.
   - NO BAND FROM GUESSING. The chance line is the lowest score that blind guessing reaches less than 1 time in 10:
     a 1 in 4 chance on each four-option question the student met, nothing on a typed gap (exact binomial tail).
     Below the line no band is estimated (band null). The line comes from the test's own counts, never a fixed number.
   - BELOW THE LINE THE STUDENT IS STILL TOLD SOMETHING: "3.0 or lower" (LOW). A weak student who tried is below the
     line as often as a guesser, and "nothing" would also take away the overall figure. In every test here the table
     reads the highest score under the line as band 3.0 or less, and guessing can only lift a score, so the limit is
     true for all of them (section() reports any test where it would not be: see `over`). Only null is stored.
   - AFTER THE EASIER MODULE the middle of the range stops at band 4.5 (that module carries nothing above B2, and B2
     is 4 to 4.5). The range itself may reach 5.0: the module cannot show more, which is not proof there is no more.
   - AFTER THE HARDER MODULE the estimate stays at band 4 or above only when Module 2 itself was answered at or above
     its own chance line. Reaching the harder module and then guessing is not B2 evidence.
   - A RANGE, NOT ONE FIGURE. No measurement-error data exists, so this is a rule of thumb from the test's length:
     half a band either side on a full test; one band either side on the short Diagnostic, for its sections, its
     average and its overall figure alike (an average must not look more exact than its parts). Clipped to 1.0-6.0.
     The range is worked out when a figure is shown; only the middle band is stored.
   - AN AVERAGE WITH A SECTION BELOW THE LINE counts that section at LOW and is shown as "x or lower".
   - THE WORDS (Ramy, 25 Dec 2026, later the same day): no card, list line or badge says "estimate", and there is no
     warning sentence; the range says it. A figure converted to the earlier 0-30 or 0-120 scale says "about" (the
     middle band's row of ETS's comparison; the whole range's span was too wide to mean anything). How the band is
     worked out is told once, in the note under the results. The Diagnostic prints no old-scale line at all: a
     starting band is all it claims. */
(function (global) {
  const TABLE = {
    reading:   [[6,29],[5.5,27],[5,24],[4.5,22],[4,18],[3.5,12],[3,6],[2.5,4],[2,3],[1.5,2],[1,0]],
    listening: [[6,28],[5.5,26],[5,22],[4.5,20],[4,17],[3.5,13],[3,9],[2.5,6],[2,4],[1.5,2],[1,0]]
  };
  const LOWER_CAP = 4.5, UPPER_FLOOR = 4, GUESS = 0.25, RARE = 0.10, LOW = 3;
  const NONE = 'No band', DASH = '\u2013';
  const has = b => !(b === null || b === undefined || b === '') && isFinite(Number(b));
  const one = n => Number(n).toFixed(1);
  const half2 = v => Math.round(v * 2) / 2;

  /* the chance line for mc four-option questions: the lowest k with P(guesser gets k or more) < 1 in 10 */
  function line(mc) {
    mc = Math.max(0, Math.floor(Number(mc) || 0));
    let p = Math.pow(1 - GUESS, mc), tail = 1;          // p = P(exactly k), tail = P(k or more)
    for (let k = 0; k <= mc; k++) {
      if (tail < RARE) return k;
      tail -= p;
      p = p * (mc - k) / (k + 1) * GUESS / (1 - GUESS);
    }
    return mc + 1;
  }
  const tableBand = (key, right, total) => { const eq = Math.round(30 * (total ? right / total : 0)), row = (TABLE[key] || TABLE.reading).find(r => eq >= r[1]); return { band: row ? row[0] : 1, eq }; };
  /* one section: right of total on a path (stage 'lower' or 'upper'); m2right of Module 2, which has m2mc four-option
     questions; mc four-option questions in all. Returns {band, eq}; band is null when guessing could reach the score
     (then low is true, and over is true if this test's table would read a score under the line above LOW). */
  function section(key, right, total, stage, m2right, m2mc, mc) {
    const t = tableBand(key, right, total), at = line(mc);
    if (right < at) return { band: null, eq: t.eq, low: true, over: tableBand(key, at - 1, total).band > LOW };
    let b = t.band;
    if (stage === 'lower') b = Math.min(b, LOWER_CAP);
    if (stage === 'upper' && m2right >= line(m2mc)) b = Math.max(b, UPPER_FLOOR);
    return { band: b, eq: t.eq };
  }
  const open = x => !(x.typed || x.type === 'cw');
  function fresh(sec, rows, stage) {
    const m2 = rows.filter(x => x.mod === 2);
    return section(sec.key, rows.filter(x => x.ok).length, rows.length, stage, m2.filter(x => x.ok).length, m2.filter(open).length, rows.filter(open).length);
  }
  /* the same, from a test page's own answer rows ({ok, mod, type, typed}). A reopened report (view) keeps the band it
     was saved with, so the report and the student's page never disagree. */
  function forRows(sec, rows, stage, view) {
    const out = fresh(sec, rows, stage);
    const kept = view && view.sum && view.sum.bands;
    if (kept && Object.prototype.hasOwnProperty.call(kept, sec.name)) out.band = has(kept[sec.name]) ? Number(kept[sec.name]) : null;
    return out;
  }
  /* true when a reopened report shows a band the rule would not give today (it was saved under the earlier rule) */
  function earlier(per) {
    return !!per && per.some(p => { if (!p.rows || !p.sec) return false; const now = fresh(p.sec, p.rows, (p.route && p.route.stage) || 'upper').band; return (has(now) ? Number(now) : null) !== (has(p.band) ? Number(p.band) : null); });
  }
  function range(band, half) {
    if (!has(band)) return null;
    const b = Number(band), h = Number(half) || 0;
    return [Math.max(1, b - h), Math.min(6, b + h)];
  }
  /* "3.5–4.5", a single "4.0" when half is 0, or "No band" */
  function text(band, half) {
    const r = range(band, half);
    return !r ? NONE : r[0] === r[1] ? one(r[0]) : one(r[0]) + DASH + one(r[1]);
  }
  /* "3.0 or lower": a section below the chance line, or an average that counts one */
  const lowText = band => one(has(band) ? band : LOW) + ' or lower';
  const words = t => '<span style="display:inline-block;font-size:.62em;line-height:1.25;white-space:nowrap">' + t + '</span>';
  /* the same for a big figure: a range never breaks, and words are set smaller than a figure. On a test page a
     section with no band is always one below the chance line. */
  function html(band, half) {
    return has(band) ? '<span style="white-space:nowrap">' + text(band, half) + '</span>' : words(lowText());
  }
  /* a Reading or Listening cell at the end of Writing and Speaking. The test page prints this inside its big figure
     and closes the box itself, so the "About x / 30" line is opened here as the next line of the cell. */
  function endCell(sectionName, band, half) {
    const old = has(band) ? oldLine(sectionName, band, half) : '';
    return html(band, half) + (old ? '</div><div class="pct">' + old : '');
  }
  /* the average of the sections, to the nearest half band; none when any section has no band */
  function average(bands) {
    if (!bands.length || !bands.every(has)) return null;
    return half2(bands.reduce((a, b) => a + Number(b), 0) / bands.length);
  }
  /* the average for showing: {band, low}. A section below the chance line counts at LOW, and low says so. */
  function overall(bands) {
    if (!bands.length) return null;
    return { band: half2(bands.reduce((a, b) => a + (has(b) ? Number(b) : LOW), 0) / bands.length), low: !bands.every(has) };
  }
  /* the number a part is saved with. The store needs one to mark the part done; no page prints it. */
  function partBand(bands) {
    const got = bands.filter(has);
    return got.length ? Math.max(1, half2(got.reduce((a, b) => a + Number(b), 0) / got.length)) : 1;
  }
  /* the old-scale figures for the middle band: "18–21" of 30 for a section (its row of ETS's comparison), "72–85" of
     120 overall (the band's threshold to one below the next band's). */
  function oldScale(sectionName, band) {
    const look = global.cxScoreComparison, x = has(band) && look ? look(sectionName, Number(band)) : null;
    if (!x) return null;
    if (x.isThreshold) return { value: parseInt(x.value, 10) + DASH + (x.nextThreshold ? parseInt(x.nextThreshold, 10) - 1 : 120), scale: 120 };
    return { value: String(x.value), scale: 30 };
  }
  /* "About 18–21 / 30". Nothing on the short Diagnostic (half 1 or more). */
  function oldLine(sectionName, band, half) {
    const x = Number(half) >= 1 ? null : oldScale(sectionName, band);
    return x ? 'About ' + x.value + ' / ' + x.scale : '';
  }
  const WORDS = {
    none: NONE,
    few: 'Too few right answers to place you more exactly.',
    overallNone: 'An overall band needs a band in every section.',
    overallLow: 'A section had too few right answers to place exactly, so this is the highest the average could be.',
    starting: 'Your starting band',
    old: 'The figures out of 30 and 120 use the comparison ETS published with its earlier score scale.',
    earlier: 'This report keeps the bands it was first given, under our earlier rule. The rule we use now is this. '
  };
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* the cards at the top of a Reading and Listening result screen. per: [{sec:{name}, band, right, total}].
     The average is worked out here (the second argument is no longer used). */
  function hero(per, unused, half) {
    const many = ['one', 'two', 'three'][per.length - 1], all = overall(per.map(p => p.band));
    // a card below the chance line carries a sentence, so it asks for more width and takes its own row on a phone
    return per.map(p => { const old = oldLine(p.sec.name, p.band, half);
        return '<div class="score"' + (has(p.band) ? '' : ' style="flex-basis:260px"') + '><div class="lab">' + esc(p.sec.name) + '</div><div class="big">' + html(p.band, half) + '</div>'
        + (has(p.band) ? (old ? '<div class="pct">' + old + '</div>' : '') + '<div class="pct">' + p.right + ' of ' + p.total + ' right</div>'
          : '<div class="pct">' + p.right + ' of ' + p.total + ' right. ' + WORDS.few + '</div>') + '</div>'; }).join('')
      + '<div class="score overall"' + (all.low ? ' style="flex-basis:260px"' : '') + '><div class="lab">' + esc(per.map(p => p.sec.name).join(' & ')) + ' average</div><div class="big">' + (all.low ? words(lowText(all.band)) : html(all.band, half)) + '</div>'
      + '<div class="pct">' + (all.low ? WORDS.overallLow : 'A full TOEFL overall score averages all four sections' + (per.length < 4 ? '; this test has ' + many + '.' : '.')) + '</div></div>';
  }
  /* the note under the results: how the band is worked out (the one place the word estimate is used). half is 1 on the short Diagnostic. per (the same list as
     hero's) lets a report saved under the earlier rule say so. */
  function note(half, per) {
    return (earlier(per) ? WORDS.earlier : '')
      + 'Bands run from 1 to 6 in half steps, as on the TOEFL iBT since January 2026. '
      + 'We count your right answers, turn your share into a score out of 30 (our own step) and read the band from the table ETS published to link its old 0\u201330 scores to the new bands. '
      + (half >= 1 ? 'This short test gives a starting band, so every range is one band either side. ' : 'One practice test gives an estimate, so we show a range of half a band either side. ')
      + 'Module 2 counts too: after the easier module the middle of the range stops at band 4.5, and after the harder module it stays at band 4 or above when you answer that module better than guessing would. '
      + 'A score that guessing alone could reach is too low to place exactly, so it reads \u201c' + lowText() + '\u201d.';
  }
  global.cxEst = { line, section, forRows, earlier, range, text, lowText, html, endCell, average, overall, partBand, oldScale, oldLine, hero, note, has, words: WORDS, table: TABLE, low: LOW };
})(typeof window === 'undefined' ? globalThis : window);
