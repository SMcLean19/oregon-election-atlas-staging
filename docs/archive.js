// Elections archive (public edition, archive build only): an election picker and a replay slider that steps
// through every update the site published on election night and in the days of counting after it.
// Snapshots live in data/archive/<election>/<stamp>/live_*.json, listed in data/archive/<election>/index.json.
(function () {
  if (!window.OEA_ARCHIVE || !window.OEAArchive) return;
  const $ = (s) => document.querySelector(s);
  const pick = $('#arch-pick'), slider = $('#arch-slider'), label = $('#arch-label'), play = $('#arch-play'), note = $('#arch-replay-note');
  let steps = [], election = pick.value, timer = null, token = 0;
  const tz = { timeZone: 'America/Los_Angeles' };
  const when = (iso) => new Date(iso).toLocaleString('en-US', { ...tz, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const n = (v) => (v == null ? '' : Number(v).toLocaleString('en-US'));

  function describe(i) {
    const s = steps[i];
    if (!s) return '';
    const last = i === steps.length - 1;
    return `${last ? 'Latest count' : `Update ${i + 1} of ${steps.length}`} · ${when(s.as_of)} · ${n(s.ballots)} ballots counted`;
  }
  async function show(i) {
    const my = ++token;
    label.textContent = describe(i);
    slider.setAttribute('aria-valuetext', describe(i));
    note.hidden = i === steps.length - 1;
    try {
      await window.OEAArchive.show(`${election}/${steps[i].id}`, () => my === token);
    } catch (e) {
      if (my === token) label.textContent = 'This update could not be loaded. Try again.';
    }
  }
  function stop() {
    clearInterval(timer); timer = null;
    play.textContent = 'Play';
    play.setAttribute('aria-pressed', 'false');
  }
  play.addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (+slider.value >= steps.length - 1) slider.value = 0;
    play.textContent = 'Pause';
    play.setAttribute('aria-pressed', 'true');
    show(+slider.value);
    timer = setInterval(() => {
      const next = +slider.value + 1;
      if (next > steps.length - 1) { stop(); return; }
      slider.value = next;
      show(next);
    }, 1600);
  });
  slider.addEventListener('input', () => { stop(); show(+slider.value); });
  pick.addEventListener('change', () => { stop(); election = pick.value; load(); });

  async function load() {
    const r = await fetch(`data/archive/${election}/index.json`, { cache: 'no-cache' });
    steps = await r.json();
    slider.max = String(steps.length - 1);
    slider.value = String(steps.length - 1);
    label.textContent = describe(steps.length - 1);
    note.hidden = true;
  }
  load().catch(() => { label.textContent = 'The replay could not be loaded.'; slider.disabled = true; play.disabled = true; });
})();
