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

  // ---- the HUD: the header says which world you are in, like the game's ----
  const WN = ['', 'Warm-up', 'Touch grass', 'Group chat', 'Cooked', 'Final boss'], hudW = $('#hud-w'), hudN = $('#hud-n'), hudD = $('#hud-d'), sk = $('.hud .sk');
  if ('IntersectionObserver' in window && hudW) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const w = +e.target.dataset.world; hudW.textContent = 'W' + w; hudN.textContent = WN[w]; } }), { rootMargin: '-45% 0px -50% 0px' });
    $$('[data-world]').forEach(s => io.observe(s));
  }
  let deaths = 0;
  const died = () => { deaths++; hudD.textContent = deaths; sk.classList.toggle('bump', false); void sk.offsetWidth; sk.classList.toggle('bump', true); };

  // ---- the stage: his tip, your choice, unc dies either way ----
  const st = $('#stage');
  if (st) {
    const R = [
      { k: 'floor', tip: 'The floor is solid. Walk.', stamp: 'FELL', truth: 'It was not. Floors drop, saws wake up, spikes come out of nowhere. A surprise the first time, fair the second.', chat: ['he WALKED 💀', 'the floor was optional', 'trust issues unlocked'] },
      { k: 'door', tip: "That's the exit. Go.", stamp: 'FAKE EXIT', truth: 'It was a door with teeth. The real exit is wherever he did not point. He remembers what got you, and he will bring it up.', chat: ['bro trusted the door 😭', 'FAKE EXIT LMAOOO', 'chomped'] },
      { k: 'host', tip: "I'm just the host. Relax.", stamp: 'BOSSED', truth: 'He is the final boss. Five worlds, then him, then one more twist. Most people never see it. That is the point.', chat: ['HE WAS THE BOSS??', 'the horns were a hint', 'unc is cooked'] },
    ];
    const WHO2 = [['ratio_king', '#ff5fa2'], ['clip_goblin', '#ffd76a'], ['npc_7', '#9aa0aa'], ['xX_unc_Xx', '#f2c400'], ['lowkey_lurker', '#5bc0eb']];
    const tip = $('#tip'), truth = $('#truth'), stamp = $('#stamp'), n = $('#lie-n'), chat2 = $('#stchat'), unc = $('.st-unc'), saw = $('.st-saw'), face = $('.st-cam .face');
    const bt = { trust: $('#trust'), dont: $('#dont'), next: $('#next'), play: $('#endplay') }, T = [];
    let r = 0, talking = 0, fr = 0;
    const at = (ms, fn) => T.push(setTimeout(fn, calm ? 0 : ms));
    const px = x => (st.clientWidth * x) + 'px';
    // the facecam: frames 0-17 talk while he types, 18 still, 19 blink (the game's own sheet, 5 x 4)
    const frame = () => { face.style.backgroundPosition = `${(fr % 5) * 25}% ${Math.floor(fr / 5) * 33.333}%`; };
    setInterval(() => { if (calm || document.hidden) return; fr = talking > 0 ? (fr + 1) % 18 : Math.random() < 0.06 ? 19 : 18; if (talking > 0) talking--; frame(); }, 85);
    const type = txt => { talking = Math.round(txt.length * 1.2); if (calm) { tip.textContent = txt; return; } let i = 0; const go = () => { tip.textContent = txt.slice(0, ++i); if (i < txt.length) T.push(setTimeout(go, 34)); }; go(); };
    const show = keys => Object.entries(bt).forEach(([k, b]) => { b.hidden = !keys.includes(k); });
    const say = lines => lines.forEach((t, i) => at(250 + i * 380, () => {
      const [w, c] = WHO2[(r + i) % WHO2.length], li = document.createElement('li'); li.innerHTML = `<b style="color:${c}">${w}</b>`; li.append(t); chat2.append(li);
      while (chat2.children.length > 4) chat2.firstElementChild.replaceWith();
    }));
    const load = i => {
      T.splice(0).forEach(clearTimeout); r = i; const L = R[i];
      st.className = 'stage'; st.dataset.round = L.k; n.textContent = i + 1; truth.textContent = ''; chat2.textContent = ''; stamp.textContent = L.stamp;
      unc.style.transition = 'none'; unc.style.setProperty('--x', px(0.1)); void unc.offsetWidth; unc.style.transition = '';
      saw.src = `/play/tex/paint/saw_w${[1, 4, 5][i]}.webp`;
      type(L.tip); show(['trust', 'dont']); bt.trust.disabled = bt.dont.disabled = false;
      const w = [1, 4, 5][i]; if (hudW && i) { hudW.textContent = 'W' + w; hudN.textContent = WN[w]; } // the HUD follows the stage's world
    };
    const die = () => {
      const L = R[r]; st.classList.add('dead'); st.classList.remove('walk'); died(); say(L.chat); if (!truth.textContent) truth.textContent = L.truth; talking = 30;
      at(700, () => {
        if (r < R.length - 1) { show(['next']); bt.next.focus({ preventScroll: true }); }
        else { truth.textContent = "Three for three. You'll fit right in."; show(['play']); }
      });
    };
    bt.trust.addEventListener('click', () => {
      bt.trust.disabled = bt.dont.disabled = true; const k = R[r].k;
      if (k === 'floor') { st.classList.add('walk'); unc.style.setProperty('--x', px(0.42)); at(1250, () => st.classList.add('drop')); at(1650, die); }
      else if (k === 'door') { st.classList.add('walk'); unc.style.setProperty('--x', px(0.74)); at(1300, () => st.classList.add('eaten')); at(1700, die); }
      else { type('Gotcha.'); st.classList.add('boss'); at(1400, die); }
    });
    bt.dont.addEventListener('click', () => { // smart. too bad: standing still is also a trap
      bt.trust.disabled = bt.dont.disabled = true; type('Smart. Too bad.'); stamp.textContent = 'SAWED';
      st.style.setProperty('--sx', (st.clientWidth * 0.1 + unc.offsetWidth / 2) + 'px');
      at(700, () => st.classList.add('sawn')); at(1150, () => { truth.textContent = 'Not trusting him is also a trap. He planned for both. ' + R[r].truth; die(); });
    });
    bt.next.addEventListener('click', () => load(r + 1));
    load(0);
  }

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
