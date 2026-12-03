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

  // ---- the signature: take his advice. unc walks into it; the count only goes up ----
  const tally = { t: $('#trusted'), d: $('#died') }, sprung = new Set(), end = $('.lies-end');
  const bump = (el) => { el.textContent = String(+el.textContent + 1); };
  $$('.lie').forEach(card => {
    const btn = $('.btn-trust', card), truth = $('.truth', card), kind = card.dataset.trap, T = [];
    const at = (ms, fn) => T.push(setTimeout(fn, calm ? 0 : ms));
    const reset = () => { T.splice(0).forEach(clearTimeout); card.className = 'lie'; truth.textContent = ''; btn.textContent = 'Trust him'; btn.setAttribute('aria-pressed', 'false'); };
    const die = () => { card.classList.add('sprung', 'shake', 'stop'); bump(tally.d); truth.textContent = truth.dataset.truth; btn.textContent = 'Trust him again'; btn.disabled = false;
      sprung.add(kind); if (sprung.size === 3 && end) end.hidden = false; at(450, () => card.classList.remove('shake')); };
    if (kind === 'door') { // the button is a door too: the first time a mouse comes near, it steps aside
      let dodged = false;
      btn.addEventListener('pointerenter', e => { if (dodged || e.pointerType !== 'mouse' || calm) return; dodged = true; btn.style.translate = '120% 0'; setTimeout(() => { btn.style.translate = ''; }, 900); });
    }
    btn.addEventListener('click', () => {
      if (card.classList.contains('sprung')) reset();
      bump(tally.t); btn.disabled = true; btn.setAttribute('aria-pressed', 'true'); btn.textContent = kind === 'host' ? 'relaxing…' : 'trusting…';
      card.classList.add('go');
      if (kind === 'floor') { at(1200, () => card.classList.add('drop')); at(1500, die); }
      else if (kind === 'door') { at(1300, () => card.classList.add('bite')); at(1800, die); }
      else { at(900, () => card.classList.add('glitch')); at(1500, die); }
    });
  });

  // ---- the worlds: one panel open; hover opens on a mouse, tap or Enter everywhere ----
  const ws = $$('.w');
  const open = w => ws.forEach(x => { const on = x === w; x.classList.toggle('is-open', on); $('button', x).setAttribute('aria-expanded', on); });
  ws.forEach(w => {
    $('button', w).addEventListener('click', () => open(w));
    w.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(w); });
  });

  // ---- headings wipe in as they arrive ----
  if (!calm && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    $$('main h2').forEach(h => { h.classList.add('rv'); io.observe(h); });
  }

  // ---- the last button: the first time a mouse comes for it, it steps aside, then gives up ----
  const go = $('#lastgo'), nope = $('.last .nope');
  if (go && !calm) {
    let fled = false;
    go.addEventListener('pointerenter', e => {
      if (fled || e.pointerType !== 'mouse') return; fled = true; go.style.translate = (Math.random() < .5 ? '-' : '') + '160% 0';
      nope.textContent = "lol. you trusted a button. ok fine, it's back."; setTimeout(() => { go.style.translate = ''; }, 1100);
    });
  }
})();
