/* THE SCORE ESTIMATE (Ramy, 25 Dec 2026): one rule and one set of words for every Reading and Listening figure.
   It holds no test content. me.html, test.html and the Diagnostic load it; test.html also writes it into each
   paid test as the test opens (scoreFix), so the 30 paid tests follow the same rule without being repacked.

   THE RULE
   - % right over Module 1 + the Module 2 taken, x 30 = an equivalent 0-30 score, read off the table ETS published
     to link its old section scores to the 1-6 bands (ets.org score-scale-update, Jan 2026). As before.
   - NO BAND FROM GUESSING. The chance line is the lowest score that blind guessing reaches less than 1 time in 10:
     a 1 in 4 chance on each four-option question the student met, nothing on a typed gap (exact binomial tail).
     Below the line there is no estimate (band null). The line comes from the test's own counts, never a fixed number.
   - AFTER THE EASIER MODULE the estimate stops at band 4.5 (that module carries nothing above B2, and B2 is 4 to 4.5).
   - AFTER THE HARDER MODULE the estimate stays at band 4 or above only when Module 2 itself was answered at or above
     its own chance line. Reaching the harder module and then guessing is not B2 evidence.
   - A RANGE, NOT ONE FIGURE. No measurement-error data exists, so this is a rule of thumb from the test's length:
     half a band either side on a full test, one band either side on the short Diagnostic, half a band on an
     average. Clipped to 1.0-6.0. The range is worked out when a figure is shown; only the middle band is stored.
   - EVERY FIGURE SAYS ESTIMATE. The old-scale figures use ETS's comparison through cxScoreComparison. */
(function (global) {
  const TABLE = {
    reading:   [[6,29],[5.5,27],[5,24],[4.5,22],[4,18],[3.5,12],[3,6],[2.5,4],[2,3],[1.5,2],[1,0]],
    listening: [[6,28],[5.5,26],[5,22],[4.5,20],[4,17],[3.5,13],[3,9],[2.5,6],[2,4],[1.5,2],[1,0]]
  };
  const LOWER_CAP = 4.5, UPPER_FLOOR = 4, GUESS = 0.25, RARE = 0.10;
  const NONE = 'No estimate', DASH = '\u2013';
  const has = b => !(b === null || b === undefined || b === '') && isFinite(Number(b));
  const one = n => Number(n).toFixed(1);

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
  /* one section: right of total on a path (stage 'lower' or 'upper'); m2right of Module 2, which has m2mc four-option
     questions; mc four-option questions in all. Returns {band, eq}; band is null when guessing could reach the score. */
  function section(key, right, total, stage, m2right, m2mc, mc) {
    const eq = Math.round(30 * (total ? right / total : 0));
    if (right < line(mc)) return { band: null, eq };
    const row = (TABLE[key] || TABLE.reading).find(r => eq >= r[1]);
    let b = row ? row[0] : 1;
    if (stage === 'lower') b = Math.min(b, LOWER_CAP);
    if (stage === 'upper' && m2right >= line(m2mc)) b = Math.max(b, UPPER_FLOOR);
    return { band: b, eq };
  }
  /* the same, from a test page's own answer rows ({ok, mod, type, typed}). A reopened report (view) keeps the band it
     was saved with, so the report and the student's page never disagree. */
  function forRows(sec, rows, stage, view) {
    const open = x => !(x.typed || x.type === 'cw'), m2 = rows.filter(x => x.mod === 2);
    const right = rows.filter(x => x.ok).length;
    const out = section(sec.key, right, rows.length, stage, m2.filter(x => x.ok).length, m2.filter(open).length, rows.filter(open).length);
    const kept = view && view.sum && view.sum.bands;
    if (kept && Object.prototype.hasOwnProperty.call(kept, sec.name)) out.band = has(kept[sec.name]) ? Number(kept[sec.name]) : null;
    return out;
  }
  function range(band, half) {
    if (!has(band)) return null;
    const b = Number(band), h = Number(half) || 0;
    return [Math.max(1, b - h), Math.min(6, b + h)];
  }
  /* "3.5–4.5", a single "4.0" when half is 0, or "No estimate" */
  function text(band, half) {
    const r = range(band, half);
    return !r ? NONE : r[0] === r[1] ? one(r[0]) : one(r[0]) + DASH + one(r[1]);
  }
  /* the same for a big figure: a range never breaks, and the words are set smaller than a figure */
  function html(band, half) {
    return has(band) ? '<span style="white-space:nowrap">' + text(band, half) + '</span>'
      : '<span style="display:inline-block;font-size:.62em;line-height:1.25">' + NONE + '</span>';
  }
  /* a Reading or Listening cell at the end of Writing and Speaking. The test page prints this inside its big figure
     and closes the box itself, so the "Estimate: x / 30" line is opened here as the next line of the cell. */
  function endCell(sectionName, band, half) {
    return html(band, half) + (has(band) ? '</div><div class="pct">' + oldLine(sectionName, band, half) : '');
  }
  /* the average of the sections, to the nearest half band; none when any section has no estimate */
  function average(bands) {
    if (!bands.length || !bands.every(has)) return null;
    return Math.round(bands.reduce((a, b) => a + Number(b), 0) / bands.length * 2) / 2;
  }
  /* the number a part is saved with. The store needs one to mark the part done; no page prints it. */
  function partBand(bands) {
    const got = bands.filter(has);
    return got.length ? Math.max(1, Math.round(got.reduce((a, b) => a + Number(b), 0) / got.length * 2) / 2) : 1;
  }
  /* the old-scale figures for a band's range: "12–23" of 30 for a section (the bottom of the lower band to the top of
     the upper band), "58–94" of 120 overall (the lower band's threshold to one below the threshold after the upper band) */
  function oldScale(sectionName, band, half) {
    const r = range(band, half), look = global.cxScoreComparison;
    if (!r || !look) return null;
    const lo = look(sectionName, r[0]), hi = look(sectionName, r[1]);
    if (!lo || !hi) return null;
    const first = s => parseInt(s, 10), last = s => parseInt(String(s).split(DASH).pop(), 10);
    if (lo.isThreshold) {
      const top = hi.nextThreshold ? first(hi.nextThreshold) - 1 : 120;
      return { value: first(lo.value) + DASH + top, scale: 120 };
    }
    const a = first(lo.value), b = last(hi.value);
    return { value: a === b ? String(a) : a + DASH + b, scale: 30 };
  }
  function oldLine(sectionName, band, half) {
    const x = oldScale(sectionName, band, half);
    return x ? 'Estimate: ' + x.value + ' / ' + x.scale : '';
  }
  const WORDS = {
    none: NONE,
    guess: 'A score this low can come from guessing, so we can\u2019t estimate a band from it.',
    overallNone: 'An overall estimate needs a band in every section.',
    rough: 'A first rough band',
    every: 'Every figure here is an estimate from a practice test, not an official TOEFL score. The figures out of 30 and 120 use the comparison ETS published with its earlier score scale.'
  };
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* the cards at the top of a Reading and Listening result screen. per: [{sec:{name}, band, right, total}] */
  function hero(per, overall, half) {
    const many = ['one', 'two', 'three'][per.length - 1];
    // a card with no estimate carries a sentence, so it asks for more width and takes its own row on a phone
    return per.map(p => '<div class="score"' + (has(p.band) ? '' : ' style="flex-basis:260px"') + '><div class="lab">' + esc(p.sec.name) + '</div><div class="big">' + html(p.band, half) + '</div>'
        + (has(p.band) ? '<div class="pct">' + oldLine(p.sec.name, p.band, half) + '</div><div class="pct">' + p.right + ' of ' + p.total + ' right</div>'
          : '<div class="pct">' + p.right + ' of ' + p.total + ' right. ' + WORDS.guess + '</div>') + '</div>').join('')
      + '<div class="score overall"><div class="lab">' + esc(per.map(p => p.sec.name).join(' & ')) + ' average</div><div class="big">' + html(overall, 0.5) + '</div>'
      + '<div class="pct">' + (has(overall) ? 'Estimate. A full TOEFL overall score averages all four sections' + (per.length < 4 ? '; this test has ' + many + '.' : '.') : WORDS.overallNone) + '</div></div>';
  }
  /* the note under the results: how the estimate is made. half is 1 on the short Diagnostic. */
  function note(half) {
    return 'Bands run from 1 to 6 in half steps, as on the TOEFL iBT since January 2026. These are <b>estimates</b> from one practice test, not official scores. '
      + 'We turn your share of right answers into a score out of 30 (our own step) and read the band from the table ETS published to link its old 0\u201330 scores to the new bands. '
      + (half >= 1 ? 'This short test gives a first rough band, so we show a range of one band either side. ' : 'One test cannot be exact, so we show a range of half a band either side. ')
      + 'Module 2 counts too: after the easier module the estimate stops at band 4.5, and after the harder module it stays at band 4 or above when you answer that module better than guessing would. '
      + 'A score that guessing could reach gets no estimate. The real test may differ.';
  }
  global.cxEst = { line, section, forRows, range, text, html, endCell, average, partBand, oldScale, oldLine, hero, note, has, words: WORDS, table: TABLE };
})(typeof window === 'undefined' ? globalThis : window);
