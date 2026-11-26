// playtrustissues.com home: the stream's chat and viewer count, the three "trust him" cards, the five world panels, the header.
// Chat lines are the game's own (game.js CHAT_LINES); the counts are decoration, marked aria-hidden in the page.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // header turns solid once the page moves
  const bar = $('#bar'), onScroll = () => bar.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---- the stream: chat rooting against you, a viewer count that never sits still ----
  const WHO = [['bot1', '#3ef2ff'], ['mom', '#ff7ab8'], ['xX_unc_Xx', '#f2c400'], ['skibidi_dev', '#ff8a3d'], ['mid_enjoyer', '#b28cff'], ['touchgrass99', '#7bc043'],
    ['ratio_king', '#ff5fa2'], ['npc_7', '#9aa0aa'], ['lowkey_lurker', '#5bc0eb'], ['clip_goblin', '#ffd76a'], ['no_thoughts', '#c9ced6']];
  const SAY = ['new level who dis', 'lock in unc', 'this one looks normal 🤨', 'chat is this real', 'i have a bad feeling about this', 'attempt 14 💀', 'run it back unc',
    'the spikes were RIGHT there', 'bro trusted the door 😭', 'FAKE EXIT LMAOOO', 'the floor was optional', 'sliced 💀', 'he is cooked. literally', 'BONK', 'cannon had aim',
    'the definition of insanity is this guy', 'ok THIS is the one. copium', 'he walked into it like an NPC', 'trust issues is the name of the game unc', 'pookie try again'];
  const chat = $('#chat'), viewers = $('#viewers'), uptime = $('#uptime');
  let n = 1284, secs = 47 * 60 + 12, k = Math.floor(Math.random() * SAY.length), live = true;
  const line = () => {
    const [name, col] = WHO[Math.floor(Math.random() * WHO.length)], li = document.createElement('li');
    li.innerHTML = `<b style="color:${col}">${name}</b>`; li.append(SAY[k++ % SAY.length]);
    chat.append(li); while (chat.children.length > 9) chat.firstElementChild.remove();
  };
  for (let i = 0; i < 6; i++) line();
  if (!calm) {
    const hero = $('.hero');
    new IntersectionObserver(([e]) => { live = e.isIntersecting; }).observe(hero);
    setInterval(() => { if (live && !document.hidden) line(); }, 1700);
    setInterval(() => {
      if (!live || document.hidden) return;
      n = Math.max(900, n + Math.round((Math.random() - .45) * 23)); viewers.textContent = n.toLocaleString('en-IN');
      secs += 1; const h = Math.floor(secs / 3600), m = Math.floor(secs / 60) % 60, s = secs % 60;
      uptime.textContent = [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
    }, 1000);
  }

  // ---- the signature: take his advice ----
  $$('.lie').forEach(card => {
    const btn = $('.btn-trust', card), truth = $('.truth', card);
    btn.addEventListener('click', () => {
      const on = !card.classList.contains('sprung');
      card.classList.toggle('sprung', on); btn.setAttribute('aria-pressed', on);
      btn.textContent = on ? 'Never again' : 'Trust him';
      truth.textContent = on ? truth.dataset.truth : '';
    });
  });

  // ---- the worlds: one panel open; hover opens on a mouse, tap or Enter everywhere ----
  const ws = $$('.w');
  const open = w => ws.forEach(x => { const on = x === w; x.classList.toggle('is-open', on); $('button', x).setAttribute('aria-expanded', on); });
  ws.forEach(w => {
    $('button', w).addEventListener('click', () => open(w));
    w.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(w); });
  });
})();
