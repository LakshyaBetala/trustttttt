// Trust Issues: a troll platformer where the narrator lies.
(() => {
  'use strict';

  const T = 40, W = 1280, H = 720, STEP = 1 / 120, GHOST_DELAY = 60;
  // level size in tiles (set per level; single-screen levels are 32×18 and the camera never moves) and the camera
  let COLS = 32, ROWS = 18, LW = W, LH = H, camX = 0, camY = 0, camPX = 0, camPY = 0, tk = 1, zm = 1, zmP = 1, camVX = 0, camVY = 0, camVZ = 0, camGY = 0, lookX = 0, camSnap = true, punch = null; // zm: camera zoom (1 = the whole 1280×720 frame) // camP*: camera at the previous sim step (frames interpolate)
  const PH = {
    g: 2400, jv: 820, run: 330, accG: 4200, accA: 2600, maxFall: 1100, coyote: 0.09, buffer: 0.12, cut: 2.2,
    hang: 0.6, hangV: 90, slide: 140, wjx: 360, wjy: 780, wjLock: 0.14, wallCoyote: 0.1, spring: 1250,
    crumble: 0.32, crumbleBack: 3,
  };
  const FONT = '"Barlow SC", "Segoe UI", Roboto, sans-serif'; // body & UI (OFL font in www/fonts); DISPLAY is the condensed headline face
  const DISPLAY = '"Bebas Neue", Impact, "Arial Narrow", sans-serif'; // headings & logo (OFL font in www/fonts)
  const WORLDS = window.WORLDS; // worlds may have different sizes: everything below indexes through startOf/sizeOf
  const LEVELS = WORLDS.flatMap(w => w.levels);
  const STARTS = WORLDS.reduce((a, w) => (a.push(a[a.length - 1] + w.levels.length), a), [0]); // flat index where each world starts
  const sizeOf = w => WORLDS[w].levels.length, startOf = w => STARTS[w];
  const worldOf = i => { let w = 0; while (w + 1 < WORLDS.length && i >= STARTS[w + 1]) w++; return w; }, subOf = i => i - STARTS[worldOf(i)];
  const sizeAt = i => sizeOf(worldOf(i));
  // When Menace is equipped the narrator is scared of you: it stops insulting and starts helping (a little).
  const TAUNTS_MENACE = [
    'ok. that one was on me. the floor moved.', 'respectfully, that was the saw cheating.', 'you were robbed. i saw it. i did it.', 'my bad. that trap was not supposed to work.',
    'sorry sorry sorry. one more. you got this.', 'i would like to formally apologise to your thumbs.', 'that was unfair and i am scared to say it was me.', 'please don\'t look at me like that. go again.',
  ];

  // ---------- the ending arc (World 5): the narrator gets scared from level 10, is gone on 14, comes back as the boss on 15 ----------
  // Scenes are dialogue between YOU (the hero talks for the first time) and the narrator. Unskippable the first time; replays get SKIP.
  const SCENES = {
    intro: [ // runners: his back, 2009, mom, "unc". every joke grows out of the premise: a 31-year-old who looks 40, on store wi-fi at 2 AM
      { who: 'mc', t: 'landlord changed the wi-fi password. again. because of "rent". allegedly.' },
      { who: 'mc', t: '2 AM. 24/7 store wi-fi. third energy drink. my back hurts and i am just STANDING.' },
      { who: 'mc', t: 'ooh. "FREE FLASH GAMES. like 2009." best year of my life. *tap*', fx: 'tap' },
      { who: 'sys', t: 'CONNECTED · lowkey_narr8r IS LIVE', fx: 'live' },
      { who: 'narr', t: "chat. CHAT. someone actually tapped the ad. we are SO back. the haters said it couldn't be done." },
      { who: 'narr', t: 'ok let me read him. hoodie from 2014. holding his lower back. while STANDING. bro is buffering irl.' },
      { who: 'narr', t: "AGE SCAN. calling it now, chat: this man is FORTY. minimum.", fx: 'scan' },
      { who: 'mc', t: 'FORTY?? i am 31. THIRTY. ONE. i have a skincare routine. it is water.', fx: 'age31' },
      { who: 'narr', t: "31?? and he looks like THAT? nah chat. not 40. worse. he's UNC. certified. laminated. UNC.", fx: 'unc', m: 'laugh' },
      { who: 'mc', t: 'who said that. why is my phone talking. is this a tiktok live? do i have to send a rose?' },
      { who: 'narr', t: "it's a stream, unc. three viewers. two bots and my mom. mom's the one typing in all caps." },
      { who: 'narr', t: "if tonight doesn't go viral, mom takes the ring light back. so. sorry in advance.", fx: 'capture' },
      { who: 'mc', t: "why is the floor TILES. why is my body a STICK. …why does the stick's BACK hurt." },
      { who: 'narr', t: 'welcome to my game. five worlds. no checkpoints. i give tips. you trust me.' },
      { who: 'mc', t: 'last time someone said "trust me" i bought crypto. at the top.' },
      { who: 'narr', t: 'lost money AND aura in one move. he is in aura debt. unc behaviour.', m: 'laugh' },
      { who: 'narr', t: 'but this game is fair. no cap.' },
      { who: 'mc', t: 'no cap? what is no cap. is it a hat thing? should i be wearing a hat?' },
      { who: 'narr', t: 'OMG this UNCCCCC!!! 😭😭', fx: 'omg', m: 'shock' },
      { who: 'narr', t: 'no cap = no lie. NO. LIE. it is not a hat. bro. BRO. it is 2026. even my MOM knows this one.', m: 'sus' },
      { who: 'mc', t: 'ok. no lie. fine. i beat every flash game in 2009. ask anyone. from 2009.' },
      { who: 'narr', t: "he said 2009 AGAIN. chat, clip that. it's giving final words. it's giving obituary." },
      { who: 'narr', t: "here's the deal, unc: clear all 5 worlds and i let you go. die, and that world starts over." },
      { who: 'narr', t: 'oh. and that number in the corner? that is your aura. you start with 20.' }, // the aura rules, told as part of the deal
      { who: 'mc', t: 'aura. like… a vibe score?' },
      { who: 'narr', t: 'every death costs one. clearing levels earns it back. skins cost aura.' },
      { who: 'narr', t: 'go below zero and the shop leaves you on read.', m: 'laugh' },
      { who: 'mc', t: 'so it is a credit score.' },
      { who: 'narr', t: '…yeah. it is a credit score, unc.', m: 'sus' },
      { who: 'sys', t: 'GOAL · CLEAR 5 WORLDS · ESCAPE THE STREAM', fx: 'goal' },
    ],
    to2: [ // W1 -> W2: banned from the terrace
      { who: 'narr', t: 'bad news. the society secretary saw the stream. we are banned from the terrace.', m: 'sus' },
      { who: 'mc', t: 'YOU are banned. i live here. well. not here. on a stick.' },
      { who: 'narr', t: "new location: the park. chat voted. 'unc needs to touch grass.' 94%.", m: 'laugh' },
      { who: 'mc', t: 'it is 3 AM. the park is closed.' },
      { who: 'narr', t: 'the park is never closed for content.' },
      { who: 'sys', t: 'WORLD 2 · TOUCH GRASS' },
    ],
    to3: [ // W2 -> W3: mom made a group about it
      { who: 'narr', t: 'the park guard called your mom. she made a group chat about it.', m: 'laugh' },
      { who: 'mc', t: 'my mom does not know how to make a group chat.' },
      { who: 'narr', t: "she added 47 aunties. you are trending in 'Family Only ❤️🙏'." },
      { who: 'mc', t: '…take me anywhere. please.' },
      { who: 'narr', t: 'say less. into the group chat you go.' },
      { who: 'sys', t: 'WORLD 3 · GROUP CHAT' },
    ],
    to4: [ // W3 -> W4: the forwards set the market on fire
      { who: 'narr', t: 'you left the group. the aunties took that personally.', m: 'sus' },
      { who: 'narr', t: 'they forwarded it 10,000 times. the servers caught fire. so did the market.' },
      { who: 'mc', t: 'how does a forward set a market on fire?' },
      { who: 'narr', t: 'good morning messages, unc. very powerful.', m: 'laugh' },
      { who: 'mc', t: 'fine. what is next.' },
      { who: 'narr', t: 'you are cooked. literally. world 4.' },
      { who: 'sys', t: 'WORLD 4 · COOKED' },
    ],
    to5: [ // W4 -> W5: he becomes the boss
      { who: 'narr', t: 'okay. chat wants a boss fight. i do not have a boss.' },
      { who: 'mc', t: 'then let me go home.' },
      { who: 'narr', t: '…or. i could be the boss.', m: 'laugh' },
      { who: 'mc', t: 'you are a voice in my phone.' },
      { who: 'narr', t: 'and you are in my room now. welcome to the studio, unc. touch nothing. especially the ring light.' },
      { who: 'sys', t: 'WORLD 5 · FINAL BOSS' },
    ],
    gone: [
      { who: 'mc', t: '…hello?' },
      { who: 'mc', t: 'no "skill issue". no "no cap". i FINALLY learned what those mean.' },
      { who: 'mc', t: 'he was scared of me. and now he is just… gone.' },
      { who: 'mc', t: 'it is so quiet. why is quiet worse.' },
      { who: 'sys', t: 'THE NARRATOR IS NO LONGER HERE' },
    ],
    enter: [
      { who: 'mc', t: 'the last door. no voice. no tricks. just walk.' },
      { who: 'sys', t: 'SIGNAL FOUND', fx: 'glitch' },
      { who: 'narr', t: 'did you miss me?', fx: 'enter' },
      { who: 'mc', t: 'you ran away.' },
      { who: 'narr', t: 'i REGROUPED, unc. totally different thing.' },
      { who: 'narr', t: 'nobody was supposed to get this far. not one player. not even my mom.' },
      { who: 'mc', t: 'then stop talking and move.' },
      { who: 'narr', t: 'say less. i am the level now.', fx: 'grow' },
      { who: 'sys', t: 'lowkey_narr8r LEFT THE CHAT · ENTERED THE LEVEL' },
    ],
    end: [ // the stream finale: unc walks out of the game, the stream goes viral, and he puts the narrator in it
      { who: 'narr', t: 'wait. wait wait wait. you touched the real one.', fx: 'shrink' },
      { who: 'narr', t: 'that was my last trap. i do not have another one.' },
      { who: 'mc', t: 'then open the door.' },
      { who: 'sys', t: 'EXIT FOUND · SIGNAL RESTORED', fx: 'escape' },
      { who: 'mc', t: 'concrete. REAL concrete. i am never touching a tile again.' },
      { who: 'narr', t: 'chat. why is the viewer count doing that.', fx: 'climb' },
      { who: 'sys', t: '1,204,331 WATCHING · TRENDING #1', fx: 'viral' },
      { who: 'narr', t: '1.2 MILLION?? mom. MOM. the ring light stays!!', m: 'laugh' },
      { who: 'mc', t: 'about that.', fx: 'turn' },
      { who: 'mc', t: 'you streamed me for five worlds. your turn, narr8r.', fx: 'swap' },
      { who: 'narr', t: 'why is the floor made of TILES. why is my body a stick.' },
      { who: 'mc', t: 'welcome to your game. five worlds. no checkpoints. i give tips. you trust me.' },
      { who: 'narr', t: 'ok ok. that door says EXIT. EXIT means exit. right??', fx: 'fake' },
      { who: 'sys', t: 'mom subscribed to unc_irl', fx: 'mom' },
      { who: 'mc', t: 'skill issue. …wait. did i finally use that right?' },
      { who: 'narr', t: 'PERFECTLY. he learned. five worlds and he LEARNED. now let me OUT.' },
      { who: 'mc', t: 'no cap. ending stream.', fx: 'off' },
    ],
  };
  // The narrator's voiced lines. Each one: [English bubble, English performance, Hinglish bubble, Hinglish performance].
  // The bubble may carry an expression (💀 😭 👀); the performance never reads one aloud: it is acted with a tag
  // ([dry chuckle], [sighs], [wheezing laugh]) and only the words meant to be spoken are spoken. Hindi words are written
  // in Devanagari for the voice so they are pronounced right. Voice files: sfx/<en|hi>_<key>.ogg (scripts/sounds.js).
  const LINES = {
    g_tilt1: ["giving up? everyone does. you're everyone.", "[dry, sarcastic] Giving up? Everyone does. [laughs] You're everyone.", "haar maan li? sab yahi karte hain. tu bhi kar.", "[dry, sarcastic] हार मान ली? सब यही करते हैं. [laughs] तू भी कर."],
    g_tilt2: ["quit. you were never finishing this anyway.", "[deadpan, dry] Quit. You were never finishing this anyway.", "chhod de. waise bhi tujhse khatam nahi hona tha.", "[deadpan, dry] छोड़ दे. वैसे भी तुझसे ख़त्म नहीं होना था."],
    g_tilt3: ["leave. i'm saving this clip for the group chat.", "[gleeful, sarcastic] Leave. I'm saving this clip for the group chat.", "ja. ye clip main group mein daal raha hoon.", "[gleeful, sarcastic] जा. ये clip मैं group में डाल रहा हूँ."],
    g_tilt4: ["angrier you get, worse you play. look at you.", "[dry, slow] Angrier you get, worse you play. [laughs] Look at you.", "jitna gussa, utna kharab khel. dekh khud ko.", "[dry, slow] जितना गुस्सा, उतना ख़राब खेल. [laughs] देख ख़ुद को."],
    g_tilt5: ["one level. ONE. and you're crying.", "[dry chuckle] One level. ONE. [sarcastic] And you're crying.", "ek level. EK. aur tu ro raha hai.", "[dry chuckle] एक level. एक! [sarcastic] और तू रो रहा है."],
    g_tilt6: ["gonna quit? knew it. you're that type.", "[smug, sarcastic] Gonna quit? Knew it. You're that type.", "quit karega? pata tha. tu wahi type hai.", "[smug, sarcastic] Quit करेगा? पता था. तू वही type है."],
    g_hu15: ["twice? that's normal. ...it isn't, actually.", "[warm, reassuring] Twice? That's normal. [teasing] It isn't, actually.", "do baar? log ise aankh band karke karte hain.", "[dry, surprised] दो बार? [sarcastic] लोग इसे आँख बंद करके करते हैं."],
    g_hu16: ["one more try? yeah, one more. last one. promise.", "[sly, tempting] One more try? Yeah, one more. [giggles] Last one. Promise.", "ek aur try? kar le. hum sab hans lenge.", "[sly, dry] एक और try? कर ले. [laughing] हम सब हँस लेंगे."],
    g_hu17: ["you were so close... i lied. you weren't.", "[warm, impressed] You were so close... [teasing] I lied. You weren't.", "tu itna close tha... jhooth. kabhi nahi tha.", "[fake impressed] तू इतना close था... [sarcastic, chuckling] झूठ. कभी नहीं था."],
    g_quit1: ["go on. ninety percent quit right here.", "[smug, calm] Go on. Ninety percent quit right here.", "haan ja. tu wahi 90% hai jo bhaag jaate hain.", "[dry, sarcastic] हाँ जा. तू वही नब्बे percent है जो भाग जाते हैं."],
    g_quit2: ["leave. i'll be right here. waiting.", "[sweet, menacing] Leave. I'll be right here. [whispers] Waiting.", "ja bhai. main sabko bataunga tu bhaag gaya.", "[dry, gleeful] जा भाई. [sarcastic] मैं सबको बताऊँगा तू भाग गया."],
    g_win1: ["that was luck. the next one won't be.", "[unimpressed] That was luck. [deadpan] The next one won't be.", "luck tha. aur luck do baar nahi aata.", "[unimpressed, dry] Luck था. [sarcastic] और luck दो बार नहीं आता."],
    g_win2: ["that was a bug. i let it happen.", "[dismissive] That was a bug. I let it happen.", "bug tha. tera skill nahi, mera bug.", "[dismissive, dry] Bug था. [sarcastic] तेरा skill नहीं, मेरा bug."],
    g_win3: ["fine. now the real level starts.", "[deadpan, quiet] Fine. Now the real level starts.", "chal, ek jeet. ab asli level dekh, rona aayega.", "[dry, sly] चल, एक जीत. [sarcastic] अब असली level देख, रोना आएगा."],
    // v2.70 the personal roasts, the trust advice and the jump gaslight (said by nag(), above die())
    g_hu1: ["three times? on this level? wait for the next one.", "[amused] Three times? On this level? [laughs] Wait for the next one.", "teen baar? tu tutorial ke laayak bhi nahi.", "[dry chuckle] तीन बार? [dry, sarcastic] तू tutorial के लायक भी नहीं."],
    g_hu2: ["that was the easy level. genuinely. the easiest.", "[sincere] That was the easy level. Genuinely. The easiest.", "ye easy level tha. bacche pehli baar mein karte.", "[condescending, slow] ये easy level था. [dry] बच्चे पहली बार में करते."],
    g_hu3: ["ninety-nine percent of people do this first try.", "[casual, fake sincere] Ninety-nine percent of people do this first try.", "99% log pehli baar mein karte hain. tu 1% hai.", "[condescending] निन्यानवे percent लोग पहली बार में करते हैं. [dry chuckle] तू वो एक percent है."],
    g_hu4: ["ten deaths in one world. the next one ends you.", "[mock concern] Ten deaths in one world. [whispers] The next one ends you.", "dus maut ek world mein. agla tujhe kha jayega.", "[dry, sing-song] दस मौत एक world में. [sarcastic, slow] अगला world तुझे खा जाएगा."],
    g_hu5: ["forty deaths. congrats. you're the Joker now.", "[dry applause] Forty deaths! Congrats. You're the Joker now.", "chaalis paar. badhai ho, ab tu Joker hai.", "[dry applause, quick] चालीस पार! बधाई हो, अब तू Joker है!"],
    g_hu6: ["bro, just stop. delete it. go to sleep.", "[gentle, caring] Bro, just stop. Delete it. Go to sleep.", "bhai rehne de. ye game tere liye nahi bana.", "[mock pity, sarcastic] भाई रहने दे. ये game तेरे लिए नहीं बना."],
    g_hu7: ["uninstall is in settings. just saying.", "[innocent, casual] Uninstall is in settings. Just saying.", "uninstall settings mein hai. kaam aayega.", "[innocent, dry] Uninstall settings में है. [laughs] काम आएगा."],
    g_hu8: ["there was no trap there. you fell on your own.", "[calm, certain] There was no trap there. You fell on your own.", "wahan trap tha hi nahi. tu khud kooda. khud.", "[dry, laughing] वहाँ trap था ही नहीं. तू ख़ुद कूदा. [sarcastic] ख़ुद."],
    g_hu9: ["my grandma did this one first try.", "[proud] My grandma did this one first try.", "meri nani ne ek baar mein kiya. chashma pehen ke.", "[proud, dry] मेरी नानी ने एक बार में किया. [sarcastic] चश्मा पहन के."],
    g_hu10: ["you're the reason there's no easy mode.", "[deadpan] You're the reason there's no easy mode.", "tere jaise logon ke liye easy mode nahi banta.", "[condescending, sarcastic] तेरे जैसे लोगों के लिए easy mode नहीं बनता."],
    g_hu11: ["expensive skin. free-trial skill.", "[disgusted] Expensive skin. Free-trial skill.", "mehenga skin liya. skill dukaan pe nahi milti.", "[dry] महँगा skin लिया. [sarcastic] Skill दुकान पे नहीं मिलती."],
    g_hu12: ["breathe. then uninstall.", "[calm breathing coach] Breathe. [deadpan] Then uninstall.", "saans le bhai. phir uninstall kar. aaram se.", "[mock calm, breathing coach] साँस ले भाई. [sarcastic] फिर uninstall कर. आराम से."],
    g_hu13: ["five times on one level. the game is playing you.", "[amused] Five times on one level. The game is playing you.", "paanch baar? game tujhe khel raha hai, tu nahi.", "[dry chuckle] पाँच बार? [sarcastic] Game तुझे खेल रहा है, तू नहीं."],
    g_hu14: ["eight times. even the level feels bad now.", "[pitying] Eight times. Even the level feels bad now.", "aath baar. ab toh trap bhi bore ho gaya.", "[dry yawn] आठ बार. [sarcastic] अब तो trap भी bore हो गया."],
    g_adv1: ["take the left one. trust me, left is right.", "[confident, friendly] Take the left one. Trust me, left is right.", "left wala le le. meri baat maan, left sahi hai.", "[confident, friendly] Left वाला ले ले. मेरी बात मान, left सही है."],
    g_adv2: ["the right door. trust me on this one.", "[confident, friendly] The right door. Trust me on this one.", "right wala door. bharosa rakh, bhai.", "[confident, friendly] Right वाला door. भरोसा रख, भाई."],
    g_adv3: ["when did i say that? i was joking.", "[innocent, then giggling] When did I say that? I was joking.", "maine kab bola? tu toh kisi pe bhi bharosa karta.", "[innocent, then dry chuckle] मैंने कब बोला? [sarcastic] तू तो किसी पे भी भरोसा करता."],
    g_adv4: ["i told you. nobody listens.", "[smug] I told you. Nobody listens.", "maine bola tha. sunne ke liye dimaag chahiye.", "[smug, dry] मैंने बोला था. [sarcastic] सुनने के लिए दिमाग चाहिए."],
    g_adv5: ["don't stand on that button. there's no exit.", "[serious, low] Don't stand on that button. There's no exit.", "is button pe mat khada ho. exit hi nahi hai.", "[serious, low] इस button पे मत खड़ा हो. Exit ही नहीं है."],
    g_adv6: ["press it. nothing will happen. promise.", "[sweet, reassuring] Press it. Nothing will happen. Promise.", "daba de. kuch nahi hoga. promise.", "[sweet, reassuring] दबा दे. कुछ नहीं होगा. Promise."],
    g_adv7: ["honestly, it's a bug. just quit.", "[sympathetic] Honestly, it's a bug. Just quit.", "ye game mein bug hai. haan, bug tu hai.", "[fake sympathetic] ये game में bug है. [sarcastic, chuckling] हाँ, bug तू है."],
    g_jump1: ["don't. you can't make that.", "[worried, slow] Don't. You can't make that.", "mat kar. tere se nahi hoga. kabhi nahi hua.", "[dry, slow] मत कर. तेरे से नहीं होगा. [sarcastic] कभी नहीं हुआ."],
    g_jump2: ["you died right here last time, didn't you?", "[remembering, amused] You died right here last time, didn't you?", "yahin mara tha. aur yahin marega. dekh.", "[sly, dry] यहीं मरा था. [sarcastic] और यहीं मरेगा. देख."],
    g_jump3: ["my heart is racing. and i'm not even playing.", "[nervous, breathless] My heart is racing. And I'm not even playing.", "mereko toh aisa dhak dhak horela hai.", "[nervous old man, breathless, fast] मेरे को तो ऐसा धक धक होरेला है!"],
    g_jump4: ["this time for sure. ...no, i'm kidding.", "[encouraging] This time for sure! [giggles] No, I'm kidding.", "is baar pakka! ...pakka marega.", "[fake encouraging] इस बार पक्का! [dry chuckle] पक्का मरेगा."],
    g_jump5: ["slowly... slowly... okay, now die.", "[whispering, tense] Slowly... slowly... [sarcastic] Okay, now die!", "dheere... dheere... haan, ab mar.", "[whispering, tense] धीरे... धीरे... [sarcastic] हाँ, अब मर!"],
    g_out1: ["a suggestion, bro. cartoons. they're on right now.", "[mock helpful] A suggestion, bro. [dry] Cartoons. They're on right now.", "bhai, ek suggestion. ja, tu cartoon dekh.", "[mock helpful] भाई, एक suggestion. [dry] जा, तू cartoon देख."],
    g_out2: ["brooo. the second-hand embarrassment. i felt that.", "[cringing, drawn out] Brooo. [sarcastic] The second-hand embarrassment. I felt that.", "brooo. second hand embarrassment ho rahi hai.", "[cringing, drawn out] ब्रोooo. [sarcastic] Second hand embarrassment हो रही है."],
    g_out3: ["found the perfect game for you. it's Candy Crash.", "[fake excited] Found the perfect game for you! [deadpan] It's Candy Crash.", "tere liye ek must game dhoonda. Candy Crash.", "[fake excited] तेरे लिए एक must game ढूँढा! [deadpan] Candy Crash."],
    g_out4: ["this is above your pay grade. Pogo isn't.", "[condescending, dry] This is above your pay grade. [sarcastic] Pogo isn't.", "ye toh tere pay grade ke upar hai. tu Pogo dekh.", "[condescending, dry] ये तो तेरे pay grade के ऊपर है. [sarcastic] तू Pogo देख."],
    g_out5: ["in Subway Surfurs, the first train would get you.", "[dry chuckle] In Subway Surfurs, the first train would get you.", "Subway Surfurs mein bhi pehli train teri.", "[dry chuckle] Subway Surfurs में भी पहली train तेरी."],
    g_out6: ["in Temple Rum, even the monkey is faster.", "[sarcastic, slow] In Temple Rum, even the monkey is faster.", "Temple Rum mein bandar bhi tujhse aage hai.", "[sarcastic, slow] Temple Rum में बंदर भी तुझसे आगे है."],
    g_out7: ["Talking Tim plays better than you. he's a cat.", "[deadpan] Talking Tim plays better than you. [beat] He's a cat.", "Talking Tim tujhse achha khelta. billi hai wo.", "[deadpan] Talking Tim तुझसे अच्छा खेलता. [beat] बिल्ली है वो."],
    g_out8: ["the Flappy Bard pipes have more skill than you.", "[dry] The Flappy Bard pipes have more skill than you.", "Flappy Bard ke pipe mein bhi tujhse zyada skill.", "[dry] Flappy Bard के pipe में भी तुझसे ज़्यादा skill."],
    g_out9: ["Angry Birbs fly better than you jump.", "[amused, dry] Angry Birbs fly better than you jump.", "Angry Birbs tujhse achha udte hain. gulel se.", "[amused, dry] Angry Birbs तुझसे अच्छा उड़ते हैं. [sarcastic] गुलेल से."],
    g_out10: ["Minecaft has a peaceful mode. just saying.", "[innocent] Minecaft has a peaceful mode. [beat] Just saying.", "Ludo Kang mein dice khelta hai. wahi tera level.", "[innocent] Ludo Kang में dice खेलता है. [dry] वही तेरा level."],
    g_out11: ["can you find uninstall on your own? or should i?", "[sweet, helpful] Can you find uninstall on your own? [sarcastic] Or should I?", "uninstall mil jayega? ya wo bhi main karun?", "[sweet, helpful] Uninstall मिल जाएगा? [sarcastic] या वो भी मैं करूँ?"],
    g_out12: ["my little cousin cleared this. on a calculator.", "[casual] My little cousin cleared this. [deadpan] On a calculator.", "mere chhote cousin ne ye calculator pe kiya tha.", "[casual] मेरे छोटे cousin ने ये [deadpan] calculator पे किया था."],
    g_out13: ["in Fruit Ninji, you'd be the fruit.", "[dry chuckle] In Fruit Ninji, you'd be the fruit.", "Chhota Bheen ne ye level laddoo khaate kiya.", "[dry chuckle] छोटा भीन ने ये level लड्डू खाते-खाते किया."],
    g_out14: ["Pepper Pig just watched that. she's worried.", "[mock concerned] Pepper Pig just watched that. [deadpan] She's worried.", "Doremon ke gadget bhi tujhe nahi bacha sakte.", "[mock concerned] Doremon के gadget भी तुझे नहीं बचा सकते."],
    g_afk1: ["sleep, bro. sleep. you must be so tired.", "[soft, mock lullaby] Sleep, bro. Sleep. [gently] You must be so tired. [soft chuckle]", "so ja bhai, so ja. thak gaya hoga na.", "[soft, mock lullaby] सो जा भाई, सो जा. [gently] थक गया होगा ना. [soft chuckle]"],
    g_afk2: ["put the phone down? smartest move all day.", "[impressed, dry] Put the phone down? [sarcastic] Smartest move all day.", "phone rakh diya? aaj ka sabse smart move.", "[impressed, dry] Phone रख दिया? [sarcastic] आज का सबसे smart move."],
    g_afk3: ["rest up. the traps aren't going anywhere.", "[warm, sarcastic] Rest up. [sly] The traps aren't going anywhere.", "aaram kar le. traps kahin nahi ja rahe.", "[warm, sarcastic] आराम कर ले. [sly] Traps कहीं नहीं जा रहे."],
    g_afk4: ["you alive? or did the game win already?", "[mock worried] You alive? [dry] Or did the game win already?", "zinda hai? ya game ne tujhe khel liya?", "[mock worried] ज़िंदा है? [dry] या game ने तुझे खेल लिया?"],
    // the first time each kind of trap gets you (once per session)
    c_slice: ['the saw was right there. spinning. loudly. 💀', '[dry chuckle] The saw was right there. Spinning. Loudly.', 'saw wahin tha bhai. ghoom raha tha. zor se. 💀', '[dry chuckle] Saw वहीं था भाई. घूम रहा था. ज़ोर से.'],
    c_bonk: ['bonked. by a ball. on a rope.', '[amused] Bonked. By a ball. On a rope.', 'ball se bonk. rassi wali ball se.', '[amused] Ball से bonk. रस्सी वाली ball से.'],
    c_impale: ['spikes. pointy side up. hope that helps.', '[deadpan] Spikes. Pointy side up. Hope that helps.', 'spikes. nukeela side upar. bas itna yaad rakh.', '[deadpan] Spikes. नुकीला side ऊपर. बस इतना याद रख.'],
    c_zap: ['red beam. famously not safe.', '[deadpan] Red beam. Famously not safe.', 'laal beam. safe nahi hoti, unc.', '[deadpan] लाल beam. Safe नहीं होती, unc.'],
    c_melt: ["floor is lava. that's not a bit. that's the floor.", "[matter-of-fact] Floor is lava. That's not a bit. That's the floor.", 'floor is lava. mazaak nahi. sach mein lava hai.', '[matter-of-fact] Floor is lava. मज़ाक नहीं. सच में lava है.'],
    c_ice: ['taken out by an icicle. in this economy.', '[sighs] Taken out by an icicle. In this economy.', 'icicle se out. kya din aa gaye.', '[sighs] Icicle से out. क्या दिन आ गए.'],
    c_blast: ['sniped. he never saw it. i did. 👀', '[smug] Sniped. He never saw it. I did.', 'sniped. usko nahi dikha. mujhe dikha tha. 👀', '[smug] Sniped. उसको नहीं दिखा. मुझे दिखा था.'],
    c_fall: ['gravity check. gravity won.', '[deadpan] Gravity check. Gravity won.', 'gravity check. gravity jeet gayi.', '[deadpan] Gravity check. Gravity जीत गई.'],
    c_flat: ['flattened. he is a pancake now.', '[amused] Flattened. He is a pancake now.', 'chapta. ekdum paratha ban gaya.', '[amused] चपटा. एकदम पराठा बन गया.'],
    c_glitch: ['ratioed by the game itself.', '[chuckles] Ratioed by the game itself.', 'game ne hi ratio kar diya.', '[chuckles] Game ने ही ratio कर दिया.'],
    // death counts on one level
    n3: ["three. okay. it's a pattern now.", "Three. Okay. It's a pattern now.", 'teen. ab ye pattern ban gaya.', 'तीन. अब ये pattern बन गया.'],
    n5: ["five. bro is farming L's.", "Five. Bro is farming L's.", 'paanch. bhai L farm kar raha hai.', 'पाँच. भाई L farm कर रहा है.'],
    n7: ['seven. SIX SEVEN. sorry. chat made me.', 'Seven. [excited] Six, seven! [sheepish] Sorry. Chat made me.', 'saat. SIX SEVEN. sorry. chat ne bola.', 'सात. [excited] Six, seven! [sheepish] Sorry. चैट ने बोला.'],
    n10: ['ten. chat, do we tell him?', '[whispers] Ten. Chat, do we tell him?', 'dus. chat, bata dein isko?', '[whispers] दस. चैट, बता दें इसको?'],
    n12: ["twelve. here's a hint: skill issue.", "[deadpan] Twelve. Here's a hint: skill issue.", 'baarah. ek hint deta hoon: skill issue.', '[deadpan] बारह. एक hint देता हूँ: skill issue.'],
    n15: ['fifteen. i flipped the screen. you earned it.', 'Fifteen. I flipped the screen. You earned it.', 'pandrah. screen ulti kar di. tune kamaya hai.', 'पंद्रह. Screen उल्टी कर दी. तूने कमाया है.'],
    n20: ["twenty. i said i'd make it easier. i lied.", "Twenty. I said I'd make it easier. [chuckles] I lied.", 'bees. bola tha easy karunga. jhooth tha.', 'बीस. बोला था easy करूँगा. [chuckles] झूठ था.'],
    n25: ['twenty-five. uninstalling is also a strategy.', '[gently] Twenty-five. Uninstalling is also a strategy.', 'pachees. uninstall bhi ek strategy hai.', '[gently] पच्चीस. Uninstall भी एक strategy है.'],
    n30: ['thirty. you live here now. pay rent.', 'Thirty. You live here now. Pay rent.', 'tees. ab tu yahin rehta hai. kiraya de.', 'तीस. अब तू यहीं रहता है. किराया दे.'],
    // what you just did
    same: ["same spot. it didn't move. you did.", "[dry chuckle] Same spot. It didn't move. You did.", 'same jagah. wo nahi hila. tu hila.', '[dry chuckle] Same जगह. वो नहीं हिला. तू हिला.'],
    same2: ['again? there? okay.', '[confused] Again? There? ...Okay.', 'phir se? wahin? theek hai.', '[confused] फिर से? वहीं? ...ठीक है.'],
    fast: ['speedrun to the respawn. respect.', '[amused] Speedrun to the respawn. Respect.', 'respawn ka speedrun. respect.', '[amused] Respawn का speedrun. Respect.'],
    fast2: ["he didn't even load in. 😭", "[wheezing laugh] He didn't even load in.", 'abhi load bhi nahi hua tha. 😭', '[wheezing laugh] अभी load भी नहीं हुआ था.'],
    far: ["right at the door. that's the painful one.", "[winces] Right at the door. That's the painful one.", 'darwaze pe aake. ye wala dukhta hai.', '[winces] दरवाज़े पे आके. ये वाला दुखता है.'],
    far2: ['so close i almost felt bad. almost.', 'So close I almost felt bad. [chuckles] Almost.', 'itna paas. mujhe bura lagne wala tha. lagne wala.', 'इतना पास. मुझे बुरा लगने वाला था. [chuckles] लगने वाला.'],
    troll: ['you trusted the door. rookie.', '[laughs] You trusted the door. Rookie.', 'darwaze pe bharosa? naya hai kya.', '[laughs] दरवाज़े पे भरोसा? नया है क्या.'],
    troll2: ['it said exit. i say a lot of things.', '[smug] It said exit. I say a lot of things.', 'exit likha tha. main bhi bahut kuch bolta hoon.', '[smug] Exit लिखा था. मैं भी बहुत कुछ बोलता हूँ.'],
    // clears
    ft3: ["three clean. okay, who's coaching you?", "Three clean. Okay, who's coaching you?", 'teen clean. coaching kaun de raha hai?', 'तीन clean. Coaching कौन दे रहा है?'],
    ft5: ["five in a row. chat, i'm a little scared.", "[nervous] Five in a row. Chat, I'm a little scared.", 'paanch lagataar. chat, thoda dar lag raha hai.', '[nervous] पाँच लगातार. Chat, थोड़ा डर लग रहा है.'],
    // each world, once
    wc1: ["okay. that was clean. don't tell chat i said that.", "[reluctant] Okay. That was clean. Don't tell chat I said that.", 'theek hai. clean tha. chat ko mat batana.', '[reluctant] ठीक है. Clean था. चैट को मत बताना.'],
    wc2: ['world done. my mom is going to hear about this.', 'World done. My mom is going to hear about this.', 'world khatam. mummy ko bataunga ye.', 'World ख़त्म. मम्मी को बताऊँगा ये.'],
    run: ['RUN, UNC. RUN.', '[sarcastic, mock-hype] Run, unc. RUN!', 'BHAAG UNC. BHAAG.', '[sarcastic, mock-hype] भाग unc. भाग!'],
    ko: ['no. NO. my stream— chat do NOT clip this.', '[panicking] No. NO! My stream! Chat, do NOT clip this!', 'nahi. NAHI. meri stream— chat, clip MAT karna.', '[panicking] नहीं. नहीं! मेरी stream! Chat, clip मत करना!'],
    close: ['ahhh. almost. almost.', '[painful groan] Ahhh... almost... [groaning louder] almost!', 'itna paas. itna cooked. phir se.', '[laughing] इतना पास. इतना cooked. फिर से.'],
    // memes, each tied to a moment: death six then seven, the first death of a session, three deaths in twelve seconds, idling
    n6: ["six. chat, do NOT say seven.", "[warning] Six. Chat, do NOT say seven.", "chhe. chat, ab saat mat bolna.", "[चेतावनी] छह. चैट, अब सात मत बोलना."],
    canon: ['first death. canon event. i cannot interfere.', '[solemn] First death. Canon event. I cannot interfere.', 'pehli death. canon event. main beech mein nahi aa sakta.', '[solemn] पहली death. Canon event. मैं बीच में नहीं आ सकता.'],
    crash: ['he is about to crash out. chat, back up.', '[whispers] He is about to crash out. Chat, back up.', 'ye crash out karne wala hai. chat, peeche hato.', '[whispers] ये crash out करने वाला है. चैट, पीछे हटो.'],
    // roasts: a shuffled pool for the deaths nothing more specific claims
    r1: ["that jump was so bad the floor apologised.", "[deadpan] That jump was so bad... the floor apologised.", "jump itni bekaar thi ki floor ne sorry bola.", "[deadpan] जंप इतनी बेकार थी कि फ़्लोर ने सॉरी बोला."],
    r2: ['he is so cooked. well done. literally.', '[amused] He is so cooked. Well done. Literally.', 'ye toh poora cooked hai. well done. sach mein.', '[amused] ये तो पूरा cooked है. Well done. सच में.'],
    r3: ["unc is so washed he's dry clean only now.", "[amused] Unc is so washed... he's dry clean only now.", "unc itna washed hai ki ab sirf dry clean hota hai.", "[मज़े से] अंकल इतना वॉश्ड है कि अब सिर्फ़ ड्राई क्लीन होता है."],
    r4: ['you thought that would work? delulu.', '[amused] You thought that would work? Delulu.', 'laga tha ho jayega? delulu.', '[amused] लगा था हो जाएगा? Delulu.'],
    r5: ["chat, is he cooked? yes. next.", "[streamer voice] Chat, is he cooked? [deadpan] Yes. Next.", "glaze nahi kar raha, par ye teri best death thi.", "[mock sincere] Glaze नहीं कर रहा, पर ये तेरी best death थी."],
    r7: ["that was a choice. a wrong one. but a choice.", "[slowly] That was a choice. A wrong one. But a choice.", "ye ek choice thi. galat thi. par choice thi.", "[धीरे से] ये एक चॉइस थी. ग़लत थी. पर चॉइस थी."],
    r8: ['noted. clipped. posted.', '[brisk] Noted. Clipped. Posted.', 'note kiya. clip kiya. post bhi kar diya.', '[brisk] Note किया. Clip किया. Post भी कर दिया.'],
    r9: ["this is the tutorial level. and you're losing to it.", "[gently] This is the tutorial level... And you're losing to it.", "tutorial level hai bhai. aur tu haar raha hai.", "[प्यार से] ट्यूटोरियल लेवल है भाई... और तू हार रहा है."],
    r10: ["unc. spikes are pointy.", "[tired] Unc. [deadpan] Spikes are pointy.", "unc. bhai. mere bhai. spikes nukeele hote hain. baat ho chuki hai.", "[थका हुआ] अंकल. भाई. मेरे भाई. स्पाइक्स नुकीले होते हैं. बात हो चुकी है."],
    r11: ["chat, is this real? he died to THAT?", "[streamer, disbelief] Chat, is this real? He died to THAT?", "trap ne mehnat bhi nahi ki. wo lunch break pe tha.", "[हँसते हुए] ट्रैप ने मेहनत भी नहीं की. वो लंच ब्रेक पे था."],
    r12: ['chat, be nice. he is thirty-one.', '[mock gentle] Chat, be nice. He is thirty-one.', 'chat, pyaar se. ikattees ka hai ye.', '[mock gentle] चैट, प्यार से. इकत्तीस का है ये.'],
    st1: ["okay. okay. he's cooking.", '[impressed] Okay. Okay. He is cooking.', 'okay. okay. ye toh cook kar raha hai.', '[impressed] Okay. Okay. ये तो cook कर रहा है.'],
    st2: ["don't get comfortable.", '[low] Do not get comfortable.', 'zyada comfortable mat ho.', '[low] ज़्यादा comfortable मत हो.'],
    st3: ['who gave unc the cheat codes?', '[suspicious] Who gave unc the cheat codes?', 'unc ko cheat codes kisne diye?', '[suspicious] अंक को cheat codes किसने दिए?'],
    st4: ['this is not in my script.', '[nervous laugh] This is... not in my script.', 'ye meri script mein nahi tha.', '[nervous laugh] ये... मेरी script में नहीं था.'],
    r13: ['skill issue. diagnosed.', '[deadpan] Skill issue. Diagnosed.', 'skill issue. pakka diagnosis.', '[deadpan] Skill issue. पक्का diagnosis.'],
    r14: ['aura? gone. reduced to atoms.', '[amused] Aura? Gone. Reduced to atoms.', 'aura? khatam. tata. bye bye.', '[amused] Aura? ख़तम. टाटा. बाय बाय.'],
    r15: ["that jump was chopped. fully chopped.", "[wincing] That jump was chopped. [deadpan] Fully chopped.", "tu aise jump karta hai jaise har jump ka paisa lagta ho.", "[सूखे स्वर में] तू ऐसे जंप करता है जैसे हर जंप का पैसा लगता हो."],
    r16: ["chat's grandma cleared this. blindfolded.", "[amused] Chat's grandma cleared this. Blindfolded.", 'chat ki dadi ne ye clear kiya tha. aankh band karke.', '[amused] चैट की दादी ने ये clear किया था. आँख बंद करके.'],
    r17: ['the floor took that personally.', '[amused] The floor took that personally.', 'floor ne dil pe le liya.', '[amused] Floor ने दिल पे ले लिया.'],
    r18: ["certified unc moment. someone check his blood pressure.", "[laughing] Certified unc moment. Someone check his blood pressure.", "certified unc moment. koi iska BP check karo.", "[हँसते हुए] सर्टिफ़ाइड अंकल मोमेंट. कोई इसका बी-पी चेक करो."],
    r19: ['screenshot that. frame it. cry.', '[brisk] Screenshot that. Frame it. Cry.', 'screenshot le. frame kara. phir ro.', '[brisk] Screenshot ले. Frame करा. फिर रो.'],
    r20: ["even a clanker would've made that jump.", "[dry] Even a clanker would've made that jump.", 'loading screen tujhse accha khelti hai.', '[dry] Loading screen तुझसे अच्छा खेलती है.'],
    r21: ["six, seven... brain cells. total.", "[counting] Six, seven... [deadpan] brain cells. Total.", "bold strategy thi. galat thi, par bold.", "[mock impressed] Bold strategy थी. ग़लत थी, पर bold."],
    r22: ["he's him? no. he is not him.", "[hyped, then deadpan] He's him? [deadpan] No. He is not him.", 'ikattees saal ka experience. ek bhi kaam nahi aaya.', '[mock impressed] इकत्तीस साल का experience. एक भी काम नहीं आया.'],
    r23: ["that's not a death. that's a donation.", "[amused] That's not a death. That's a donation.", 'ye death nahi thi. ye daan tha.', '[amused] ये death नहीं थी. ये दान था.'],
    r25: ["GTA 6 loaded faster than your brain.", "[dry] GTA six loaded faster than your brain.", "jump ko rating? six... seven. moye moye.", "[sing-song] Jump को rating? Six... seven. मोये मोये."],
    r26: ["mogged. by a floor tile.", "[deadpan] Mogged. By a floor tile.", "floor tile ne mog kar diya. gajab bezzati hai.", "[deadpan] Floor tile ने mog कर दिया. गज़ब बेइज़्ज़ती है."],
    r27: ["absolute cinema. terrible gameplay.", "[in awe] Absolute cinema. [deadpan] Terrible gameplay.", "emotional damage. bas kar pagle, rulayega kya. 💀", "[fake crying] Emotional damage. बस कर पगले, रुलाएगा क्या."],
    r28: ["the trap was ragebait. you bit.", "[amused] The trap was ragebait. You bit.", "bhai ka flop era chal raha hai. picture abhi baaki hai.", "[mock sad] भाई का flop era चल रहा है. पिक्चर अभी बाकी है."],
    r29: ["you died so fast the respawn button got whiplash.", "[wheezing laugh] You died so fast the respawn button got whiplash.", "itni jaldi mara ki respawn button ki gardan mud gayi.", "[हँसी रोकते हुए] इतनी जल्दी मरा कि रिस्पॉन बटन की गर्दन मुड़ गई."],
    r30: ["only in Ohio do people die like that.", "[baffled] Only in Ohio do people die like that.", "trap ko ignore kiya. trap ne byaaj samet lauta diya.", "[sing-song] Trap को ignore किया. Trap ने ब्याज समेत लौटा दिया."],
    r31: ["low cortisol. lower IQ.", "[very relaxed] Low cortisol. [deadpan] Lower IQ.", "ye dukh kaahe khatam nahi hota hai be.", "[exasperated] ये दुख काहे ख़तम नहीं होता है बे."],
    r32: ["main character energy. side character skills.", "[dry] Main character energy. Side character skills.", "main character wali energy. extra wali skills.", "[dry] Main character वाली energy. Extra वाली skills."],
    r33: ["that death lives rent free in my head now.", "[delighted] That death lives rent free in my head now.", "rasode mein kaun tha? tu tha. aur tu hi mara.", "[dramatic] रसोड़े में कौन था? तू था. और तू ही मरा."],
    r34: ["npc behaviour. walked straight into it.", "[flat] NPC behaviour. Walked straight into it.", "NPC wali harkat. seedha ghus gaya.", "[flat] NPC वाली हरकत. सीधा घुस गया."],
    r35: ["even the lonely penguin had a plan.", "[documentary narrator, disappointed] Even the lonely penguin had a plan.", "bas ek chill guy. jo phir se mar gaya.", "[chill] बस एक chill guy. जो फिर से मर गया."],
    r36: ["unc status: confirmed. aura: missing.", "[announcer] Unc status: confirmed. [deadpan] Aura: missing.", "respawn ka speedrun. ek number. world record.", "[sports commentator] Respawn का speedrun. एक नंबर. World record."],
    r37: ["you locked in so hard you forgot to jump.", "[deadpan] You locked in so hard... you forgot to jump.", "itna lock in hua ki jump karna hi bhool gaya.", "[deadpan] इतना लॉक इन हुआ कि जंप करना ही भूल गया."],
    r38: ["ate. left no crumbs. the trap, i mean.", "[amused] Ate. Left no crumbs. The trap, I mean.", "trap ne khaya. ek crumb nahi chhoda.", "[amused] Trap ने खाया. एक crumb नहीं छोड़ा."],
    r39: ["what's up, brother? oh. dead again.", "[loud, cheerful] What's up, brother? [deadpan] Oh. Dead again.", "ekdum brainrot gameplay. mujhe toh swaad aa gaya.", "[delighted] एकदम brainrot gameplay. मुझे तो स्वाद आ गया."],
    r40: ["your controller is pressing charges.", "[deadpan] Your controller is pressing charges.", "tera phone tujhpe FIR karne wala hai.", "[deadpan] तेरा phone तुझपे FIR करने वाला है."],
    r24: ["massive L. no refunds.", "[streamer voice] Massive L! [deadpan] No refunds.", "L. bada wala L. poori ABCD sharminda hai.", "[आह भरते हुए] एल. बड़ा वाला एल. पूरी ए-बी-सी-डी शर्मिंदा है."],
    idle: ['you good, unc? blink twice.', '[concerned] You good, unc? Blink twice.', 'theek hai unc? do baar palak jhapka.', '[concerned] ठीक है अंक? दो बार पलक झपका.'],
    farm: ['stop aura farming and move.', '[deadpan] Stop aura farming and move.', 'aura farming band kar. chal aage.', '[deadpan] Aura farming बंद कर. चल आगे.'],
    l1: ["chat, he's locked in. place your bets on how long.", "[whispers] Chat, he's locked in. Place your bets on how long.", "chat, ye lock in hai. bet lagao kitni der tikega.", "[फुसफुसाते हुए] चैट, ये लॉक इन है. बेट लगाओ कितनी देर टिकेगा."],
    l2: ["unc is moving like it is a monday.", "[amused] Unc is moving like it is a Monday.", "unc aise chal raha hai jaise monday ho.", "[amused] अंक ऐसे चल रहा है जैसे Monday हो."],
    l3: ["chat put money on the floor. smart money.", "[amused] Chat put money on the floor. Smart money.", "chat ne floor pe paisa lagaya hai. sahi bet hai.", "[मज़े से] चैट ने फ़्लोर पे पैसा लगाया है. सही बेट है."],
    l4: ["i can hear his knees from here.", "[amused] I can hear his knees from here.", "yahan tak iske ghutno ki awaaz aa rahi hai.", "[amused] यहाँ तक इसके घुटनों की आवाज़ आ रही है."],
    l5: ["fun fact: none of this is safe. not fun. just a fact.", "[cheerful] Fun fact: none of this is safe. [flat] Not fun. Just a fact.", "fun fact: yahan kuch bhi safe nahi hai. fun nahi hai. bas fact hai.", "[ख़ुशी से] फ़न फ़ैक्ट: यहाँ कुछ भी सेफ़ नहीं है. [सपाट] फ़न नहीं है. बस फ़ैक्ट है."],
    l6: ["he thinks he is him. he is not him.", "[deadpan] He thinks he is him. He is not him.", "isko lagta hai ye hero hai. ye side actor hai.", "[deadpan] इसको लगता है ये hero है. ये side actor है."],
    l7: ["aura check. ...still loading.", "[mock suspense] Aura check. ...Still loading.", "aura check. ...abhi tak loading.", "[mock suspense] Aura check. ...अभी तक loading."],
    l8: ["every step he takes, i am clipping.", "[sing-song] Every step he takes, I am clipping.", "har step pe clip kar raha hoon. thumbnail ready hai.", "[sing-song] हर step पे clip कर रहा हूँ. Thumbnail ready है."],
    l9: ["back in my day... oh wait, that is your line, unc.", "[old man voice, then normal] Back in my day... oh wait, that is your line, unc.", "humare zamane mein... oh wait, ye toh tera dialogue hai, unc.", "[old man voice, then normal] हमारे ज़माने में... oh wait, ये तो तेरा dialogue है, अंक."],
    l10: ["he is cooking. the kitchen is on fire, though.", "[amused] He is cooking. The kitchen is on fire, though.", "cook toh kar raha hai. par kitchen mein aag lagi hai.", "[amused] Cook तो कर रहा है. पर kitchen में आग लगी है."],
    l11: ["chat, act natural. he is almost at the trap.", "[whispers] Chat, act natural. He is almost at the trap.", "chat, normal raho. trap aane wala hai.", "[whispers] चैट, normal रहो. Trap आने वाला है."],
    l12: ["someone tell him. ...nah.", "[giggling] Someone tell him. ...Nah.", "koi bata do isko. ...nahi, rehne do.", "[giggling] कोई बता दो इसको. ...नहीं, रहने दो."],
    idle2: ['bro is buffering.', '[amused] Bro is buffering.', 'bhai buffer ho raha hai.', '[amused] भाई buffer हो रहा है.'],
    same3: ['same spot. are you paying rent there?', '[dry chuckle] Same spot. Are you paying rent there?', 'same jagah. kiraya de raha hai kya wahan?', '[dry chuckle] Same जगह. किराया दे रहा है क्या वहाँ?'],
    c_fall2: ['bro thought there was a floor. 💀', '[wheezing laugh] Bro thought there was a floor.', 'bhai ko laga floor hoga. 💀', '[wheezing laugh] भाई को लगा floor होगा.'],
    c_impale2: ['congrats. you are a kebab now.', '[amused] Congrats. You are a kebab now.', 'badhai ho. seekh kebab ban gaya.', '[amused] बधाई हो. सीख़ कबाब बन गया.'],
    c_slice2: ['sliced. diced. not even seasoned.', '[amused] Sliced. Diced. Not even seasoned.', 'kaat diya. chhaant diya. masala bhi nahi lagaya.', '[amused] काट दिया. छाँट दिया. मसाला भी नहीं लगाया.'],
    c_bonk2: ['bonk. go to respawn jail.', '[amused] Bonk. Go to respawn jail.', 'bonk. seedha respawn jail.', '[amused] Bonk. सीधा respawn jail.'],
    c_zap2: ['saw the laser. chose violence. against himself.', '[amused] Saw the laser. Chose violence. Against himself.', 'laser dekha. phir bhi ghus gaya. himmat hai.', '[amused] Laser देखा. फिर भी घुस गया. हिम्मत है.'],
    c_flat2: ['new skin unlocked: paper.', '[amused] New skin unlocked. Paper.', 'naya skin unlock. kaagaz.', '[amused] नया skin unlock. काग़ज़.'],
    r6: ['negative aura. actually negative.', '[deadpan] Negative aura. Actually negative.', 'negative aura. sach mein negative.', '[deadpan] Negative aura. सच में negative.'],
    // the boss fight: he talks while he throws words (b), while he hunts (bh), and when you reach his door (bp)
    b1: ['this is MY stream, unc.', '[smug] This is MY stream, unc.', 'ye MERI stream hai, unc.', '[smug] ये मेरी stream है, अंक.'],
    b2: ['dodge that. chat wrote it.', '[taunting] Dodge that. Chat wrote it.', 'isse bach. chat ne likha hai.', '[taunting] इससे बच. चैट ने लिखा है.'],
    b3: ['you are doing great. for a tutorial.', '[mock sweet] You are doing great. For a tutorial.', 'bahut badhiya. tutorial ke hisaab se.', '[mock sweet] बहुत बढ़िया. Tutorial के हिसाब से.'],
    b4: ['my words hit harder than your jumps.', 'My words hit harder than your jumps.', 'mere shabd teri jump se zyada lagte hain.', 'मेरे शब्द तेरी jump से ज़्यादा लगते हैं.'],
    b5: ['still here? okay. respect. a tiny bit.', '[grudging] Still here? Okay. Respect. A tiny bit.', 'abhi bhi yahin? theek hai. thodi si izzat.', '[grudging] अभी भी यहीं? ठीक है. थोड़ी सी इज़्ज़त.'],
    sg1: ['it said JUMP HERE. you jumped. here. reading pays off.', '[impressed] It said jump here. You jumped. Here. Reading pays off.', 'likha tha JUMP HERE. tu yahin kooda. padhai kaam aayi.', '[हैरानी से] लिखा था जंप हियर. तू यहीं कूदा. पढ़ाई काम आई.'],
    dnp: ['you pressed the DO NOT PRESS button. of course you did. ...it was the door.', '[exasperated] You pressed the do-not-press button. Of course you did... [sighs] It was the door.', 'DO NOT PRESS daba diya. obviously. ...wahi darwaza tha.', '[झुँझलाते हुए] डू नॉट प्रेस दबा दिया. ज़ाहिर है... [आह] वही दरवाज़ा था.'],
    pl1: ['bro got mario karted. by a real banana.', '[wheezing laugh] Bro got Mario Karted. By a real banana.', 'bhai kele pe phisla. poora chat dekh raha tha. khaandaan ki izzat gayi.', '[हँसते हुए] भाई केले पे फिसला. पूरा चैट देख रहा था. ख़ानदान की इज़्ज़त गई.'],
    fin1: ['FINALLY. chat, clip that. CLIP IT.', '[screaming] FINALLY! Chat, clip that! Clip it!', 'FINALLY. chat, clip karo. CLIP KARO.', '[चिल्लाते हुए] फ़ाइनली! चैट, क्लिप करो! क्लिप करो!'],
    fin2: ['after ALL that?? ok. that was actually cold.', '[stunned] After ALL that? ...Okay. That was actually cold.', 'itne attempts ke baad?? theek hai. ye sach mein cold tha.', '[stunned] इतने अटेम्प्ट्स के बाद? ...ठीक है. ये सच में कोल्ड था.'],
    bsp: ['quick word from our sponsor: your knees. they are not doing well.', '[ad-read voice] Quick word from our sponsor: your knees. They are not doing well.', 'ek chhota sa break. sponsor: tere ghutne. haalat kharab hai.', '[ad-read voice] एक छोटा सा break. Sponsor: तेरे घुटने. हालत ख़राब है.'],
    bh1: ["don't look back. i am RIGHT there.", "[sarcastic, sly whisper] Don't look back. I am RIGHT there.", 'peeche mat dekh. main WAHIN hoon.', '[sarcastic, sly whisper] पीछे मत देख. मैं वहीं हूँ.'],
    bh2: ['faster, unc. chat is counting.', '[sarcastic, mock-hype] Faster, unc! Chat is counting!', 'tez bhaag, unc. chat gin rahi hai.', '[sarcastic, mock-hype] तेज़ भाग, अंक! चैट गिन रही है!'],
    bp: ['wait. wait wait wait. not the door.', '[panicking] Wait. Wait, wait, wait. Not the door!', 'ruk. ruk ruk ruk. darwaza nahi.', '[panicking] रुक. रुक रुक रुक. दरवाज़ा नहीं!'],
    // THE CLIMB: falls instead of deaths
    k_fall1: ['and down he goes.', '[amused] And down he goes.', 'aur ye gaya neeche.', '[amused] और ये गया नीचे.'],
    k_fall2: ['gravity sends its regards.', '[deadpan] Gravity sends its regards.', 'gravity ne salaam bheja hai.', '[deadpan] Gravity ने सलाम भेजा है.'],
    k_fall3: ['that looked expensive. 💀', '[dry chuckle] That looked expensive.', 'ye mehnga pada. 💀', '[dry chuckle] ये महँगा पड़ा.'],
    k_great1: ['ALL the way down. all of it. 😭', '[wheezing laugh] ALL the way down. All of it.', 'POORA neeche. ekdum poora. 😭', '[wheezing laugh] पूरा नीचे. एकदम पूरा.'],
    k_great2: ['back to the lobby, unc.', '[laughing] Back to the lobby, unc.', 'wapas lobby mein, unc.', '[laughing] वापस lobby में, अंक.'],
    k_great3: ['that was ten minutes of your life. gone.', '[mock sympathy] That was ten minutes of your life. Gone.', 'das minute ki mehnat. khatam.', '[mock sympathy] दस मिनट की मेहनत. ख़त्म.'],
    k_push1: ['shoved. by a bar. embarrassing.', '[amused] Shoved. By a bar. Embarrassing.', 'ek dande ne dhakka de diya. sharam kar.', '[amused] एक डंडे ने धक्का दे दिया. शर्म कर.'],
    k_push2: ['that bar has more aura than you.', '[deadpan] That bar has more aura than you.', 'us dande ka aura tujhse zyada hai.', '[deadpan] उस डंडे का aura तुझसे ज़्यादा है.'],
    k_push3: ['it pushed. you went. simple.', '[dry chuckle] It pushed. You went. Simple.', 'usne dhakka diya. tu chala gaya. simple.', '[dry chuckle] उसने धक्का दिया. तू चला गया. Simple.'],
    k_warp1: ['wrong door. all the way back. 💀', '[wheezing laugh] Wrong door. All the way back.', 'galat darwaza. poora wapas neeche. 💀', '[wheezing laugh] ग़लत दरवाज़ा. पूरा वापस नीचे.'],
    k_warp2: ['all that climbing. for the fake one.', '[mock sympathy] All that climbing. For the fake one.', 'itni chadhai. nakli wale ke liye.', '[mock sympathy] इतनी चढ़ाई. नक़ली वाले के लिए.'],
    k_fall4: ['wow. just... wow.', '[disappointed] Wow. Just... wow.', 'waah. bas... waah.', '[disappointed] वाह. बस... वाह.'],
    k_great4: ['all that height. back to zero. love that for you.', '[fake sweet] All that height. Back to zero. Love that for you.', 'itni unchai. wapas zero. bahut badhiya.', '[fake sweet] इतनी ऊँचाई. वापस zero. बहुत बढ़िया.'],
    k_top: ['he actually did it. chat, i need a minute.', '[stunned] He actually did it. Chat, I need a minute.', 'isne sach mein kar diya. chat, ek minute do mujhe.', '[stunned] इसने सच में कर दिया. चैट, एक मिनट दो मुझे.'],
  };
  // English packs with their own slang: [bubble, performance] per key. A key that is missing uses the LINES words in that pack's voice.
  const PACKS = {
    hi: { // Hinglish / Hindi lines that replace the plain ones in LINES (memes, and wording that read as a translation): [roman bubble, Devanagari performance]
      // Death roasts and memes, Hinglish half (the rest are in PACKS.in). The order they play in is fixed: memeLine(), above die().
      g_tilt1: ["haar maan li? sab yahi karte hain. tu bhi kar.", "[dry, sarcastic] हार मान ली? सब यही करते हैं. [laughs] तू भी कर."],
      g_tilt2: ["chhod de. waise bhi tujhse khatam nahi hona tha.", "[deadpan, dry] छोड़ दे. वैसे भी तुझसे ख़त्म नहीं होना था."],
      g_tilt3: ["ja. ye clip main group mein daal raha hoon.", "[gleeful, sarcastic] जा. ये clip मैं group में डाल रहा हूँ."],
      g_tilt4: ["jitna gussa, utna kharab khel. dekh khud ko.", "[dry, quick] जितना गुस्सा, उतना ख़राब खेल. देख ख़ुद को."],
      g_tilt5: ["ek level. EK. aur tu ro raha hai.", "[dry chuckle] एक level. एक! [sarcastic] और तू रो रहा है."],
      g_tilt6: ["quit karega? pata tha. tu wahi type hai.", "[smug, sarcastic] Quit करेगा? पता था. तू वही type है."],
      g_hu15: ["do baar? log ise aankh band karke karte hain.", "[dry, surprised] दो बार? [sarcastic] लोग इसे आँख बंद करके करते हैं."],
      g_hu16: ["ek aur try? kar le. hum sab hans lenge.", "[sly, dry] एक और try? कर ले. [laughing] हम सब हँस लेंगे."],
      g_hu17: ["tu itna close tha... jhooth. kabhi nahi tha.", "[fake impressed] तू इतना close था... [sarcastic, chuckling] झूठ. कभी नहीं था."],
      g_quit1: ["haan ja. tu wahi 90% hai jo bhaag jaate hain.", "[dry, sarcastic] हाँ जा. तू वही नब्बे percent है जो भाग जाते हैं."],
      g_quit2: ["ja bhai. main sabko bataunga tu bhaag gaya.", "[dry, gleeful] जा भाई. [sarcastic] मैं सबको बताऊँगा तू भाग गया."],
      g_win1: ["luck tha. aur luck do baar nahi aata.", "[unimpressed, dry] Luck था. [sarcastic] और luck दो बार नहीं आता."],
      g_win2: ["bug tha. tera skill nahi, mera bug.", "[dismissive, dry] Bug था. [sarcastic] तेरा skill नहीं, मेरा bug."],
      g_win3: ["chal, ek jeet. ab asli level dekh, rona aayega.", "[dry, sly] चल, एक जीत. [sarcastic] अब असली level देख, रोना आएगा."],
      g_hu1: ["teen baar? tu tutorial ke laayak bhi nahi.", "[dry chuckle] तीन बार? [dry, sarcastic] तू tutorial के लायक भी नहीं."],
      g_hu2: ["ye easy level tha. bacche pehli baar mein karte.", "[condescending, slow] ये easy level था. [dry] बच्चे पहली बार में करते."],
      g_hu3: ["99% log pehli baar mein karte hain. tu 1% hai.", "[condescending, quick] निन्यानवे percent पहली बार में करते हैं. [dry] तू एक percent है."],
      g_hu4: ["dus maut ek world mein. agla tujhe kha jayega.", "[dry, quick] दस मौत एक world में. [sarcastic] अगला तुझे खा जाएगा."],
      g_hu5: ["chaalis paar. badhai ho, ab tu Joker hai.", "[dry applause, quick] चालीस पार! बधाई हो, अब तू Joker है!"],
      g_hu6: ["bhai rehne de. ye game tere liye nahi bana.", "[mock pity, sarcastic] भाई रहने दे. ये game तेरे लिए नहीं बना."],
      g_hu7: ["uninstall settings mein hai. kaam aayega.", "[innocent, dry] Uninstall settings में है. [laughs] काम आएगा."],
      g_hu8: ["wahan trap tha hi nahi. tu khud kooda. khud.", "[dry, laughing] वहाँ trap था ही नहीं. तू ख़ुद कूदा. [sarcastic] ख़ुद."],
      g_hu9: ["meri nani ne ek baar mein kiya. chashma pehen ke.", "[proud, dry] मेरी नानी ने एक बार में किया. [sarcastic] चश्मा पहन के."],
      g_hu10: ["tere jaise logon ke liye easy mode nahi banta.", "[condescending, sarcastic] तेरे जैसे लोगों के लिए easy mode नहीं बनता."],
      g_hu11: ["mehenga skin liya. skill dukaan pe nahi milti.", "[dry] महँगा skin लिया. [sarcastic] Skill दुकान पे नहीं मिलती."],
      g_hu12: ["saans le bhai. phir uninstall kar. aaram se.", "[mock calm, breathing coach] साँस ले भाई. [sarcastic] फिर uninstall कर. आराम से."],
      g_hu13: ["paanch baar? game tujhe khel raha hai, tu nahi.", "[dry chuckle] पाँच बार? [sarcastic] Game तुझे खेल रहा है, तू नहीं."],
      g_hu14: ["aath baar. ab toh trap bhi bore ho gaya.", "[dry yawn] आठ बार. [sarcastic] अब तो trap भी bore हो गया."],
      g_adv1: ["left wala le le. meri baat maan, left sahi hai.", "[confident, friendly] Left वाला ले ले. मेरी बात मान, left सही है."],
      g_adv2: ["right wala door. bharosa rakh, bhai.", "[confident, friendly] Right वाला door. भरोसा रख, भाई."],
      g_adv3: ["maine kab bola? tu toh kisi pe bhi bharosa karta.", "[innocent, then dry chuckle] मैंने कब बोला? [sarcastic] तू तो किसी पे भी भरोसा करता."],
      g_adv4: ["maine bola tha. sunne ke liye dimaag chahiye.", "[smug, dry] मैंने बोला था. [sarcastic] सुनने के लिए दिमाग चाहिए."],
      g_adv5: ["is button pe mat khada ho. exit hi nahi hai.", "[sly whisper, playful] इस button पे मत खड़ा हो. Exit ही नहीं है."],
      g_adv6: ["daba de. kuch nahi hoga. promise.", "[sweet, reassuring] दबा दे. कुछ नहीं होगा. Promise."],
      g_adv7: ["ye game mein bug hai. haan, bug tu hai.", "[fake sympathetic] ये game में bug है. [sarcastic, chuckling] हाँ, bug तू है."],
      g_jump1: ["mat kar. tere se nahi hoga. kabhi nahi hua.", "[dry, slow] मत कर. तेरे से नहीं होगा. [sarcastic] कभी नहीं हुआ."],
      g_jump2: ["yahin mara tha. aur yahin marega. dekh.", "[sly, dry] यहीं मरा था. [sarcastic] और यहीं मरेगा. देख."],
      g_jump3: ["mereko toh aisa dhak dhak horela hai.", "[nervous old man, breathless, fast] मेरे को तो ऐसा धक धक होरेला है!"],
      g_jump4: ["is baar pakka! ...pakka marega.", "[fake encouraging] इस बार पक्का! [dry chuckle] पक्का मरेगा."],
      g_jump5: ["dheere... dheere... haan, ab mar.", "[whispering, tense] धीरे... धीरे... [sarcastic] हाँ, अब मर!"],
      g_out1: ["bhai, ek suggestion. ja, tu cartoon dekh.", "[mock helpful] भाई, एक suggestion. [dry] जा, तू cartoon देख."],
      g_out2: ["brooo. second hand embarrassment ho rahi hai.", "[cringing, drawn out] ब्रोooo. [sarcastic] Second hand embarrassment हो रही है."],
      g_out3: ["tere liye ek must game dhoonda. Candy Crash.", "[fake excited] तेरे लिए एक must game ढूँढा! [deadpan] Candy Crash."],
      g_out4: ["ye toh tere pay grade ke upar hai. tu Pogo dekh.", "[condescending, dry] ये तो तेरे pay grade के ऊपर है. [sarcastic] तू Pogo देख."],
      g_out5: ["Subway Surfurs mein bhi pehli train teri.", "[dry chuckle] Subway Surfurs में भी पहली train तेरी."],
      g_out6: ["Temple Rum mein bandar bhi tujhse aage hai.", "[sarcastic, slow] Temple Rum में बंदर भी तुझसे आगे है."],
      g_out7: ["Talking Tim tujhse achha khelta. billi hai wo.", "[deadpan] Talking Tim तुझसे अच्छा खेलता. [beat] बिल्ली है वो."],
      g_out8: ["Flappy Bard ke pipe mein bhi tujhse zyada skill.", "[dry] Flappy Bard के pipe में भी तुझसे ज़्यादा skill."],
      g_out9: ["Angry Birbs tujhse achha udte hain. gulel se.", "[amused, dry] Angry Birbs तुझसे अच्छा उड़ते हैं. [sarcastic] गुलेल से."],
      g_out10: ["Ludo Kang mein dice khelta hai. wahi tera level.", "[innocent] Ludo Kang में dice खेलता है. [dry] वही तेरा level."],
      g_out11: ["uninstall mil jayega? ya wo bhi main karun?", "[sweet, helpful] Uninstall मिल जाएगा? [sarcastic] या वो भी मैं करूँ?"],
      g_out12: ["mere chhote cousin ne ye calculator pe kiya tha.", "[casual] मेरे छोटे cousin ने ये [deadpan] calculator पे किया था."],
      g_out13: ["Chhota Bheen ne ye level laddoo khaate kiya.", "[dry chuckle] छोटा भीन ने ये level लड्डू खाते-खाते किया."],
      g_out14: ["Doremon ke gadget bhi tujhe nahi bacha sakte.", "[mock concerned] Doremon के gadget भी तुझे नहीं बचा सकते."],
      g_afk1: ["so ja bhai, so ja. thak gaya hoga na.", "[soft, mock lullaby] सो जा भाई, सो जा. [gently] थक गया होगा ना. [soft chuckle]"],
      g_afk2: ["phone rakh diya? aaj ka sabse smart move.", "[impressed, dry] Phone रख दिया? [sarcastic] आज का सबसे smart move."],
      g_afk3: ["aaram kar le. traps kahin nahi ja rahe.", "[warm, sarcastic] आराम कर ले. [sly] Traps कहीं नहीं जा रहे."],
      g_afk4: ["zinda hai? ya game ne tujhe khel liya?", "[mock worried] ज़िंदा है? [dry] या game ने तुझे खेल लिया?"],
      ri_idle2: ["kumbhkaran ki aulad, uth ja!", "[sarcastic landlord impression, exaggerated] कुंभकरण की औलाद, उठ जा!"],
      ri_idle3: ["hello, Kabira speaking. unc zinda hai?", "[deep kidnapper on the phone] Hello, कबीरा speaking. [whispers] अंक ज़िंदा है?"],
      ri_idle5: ["screenshot hai kya? hil toh sahi.", "[baffled] Screenshot है क्या? हिल तो सही!"],
      ri_idle6: ["soch raha hai? dimaag kahan se aaya?", "[amused] सोच रहा है? [deadpan] दिमाग कहाँ से आया?"],
      ri_idle7: ["wifi gaya ya himmat?", "[teasing] Wifi गया, या हिम्मत?"],
      ri_idle8: ["chai peene gaya kya? mere liye bhi la.", "[casual] चाय पीने गया क्या? मेरे लिए भी ला."],
      ri_gap6: ["itna sannata kyun hai, bhai?", "[old blind man, slow, echoing, puzzled] इतना सन्नाटा क्यों है भाई?"],
      ri_gap2: ["ye narrator ka style hai!", "[proud old man, nasal, smug swagger] ये narrator का style है!"],
      ri_gap3: ["paisa hi paisa hoga! pehle zinda toh reh.", "[greedy, excited] पैसा ही पैसा होगा! [deadpan] पहले ज़िंदा तो रह."],
      ri_gap4: ["abhi mazaa aayega na, bhidu.", "[tapori, grinning] अभी मज़ा आएगा ना, भिडू!"],
      ri_gap5: ["all is well. ...jhooth bola maine.", "[soothing] All is well. [whispers, giggling] झूठ बोला मैंने."],
      ri_gap7: ["bhai ka confidence dekho. skill mat dekho.", "[hyping up] भाई का confidence देखो! [deadpan] Skill मत देखो."],
      ri_gap9: ["sab moh maya hai. aage wala gap nahi.", "[calm holy man] सब मोह माया है. [deadpan] आगे वाला gap नहीं."],
      ri_gap10: ["kya gunda banega re tu? jump toh seekh.", "[villain, laughing] क्या गुंडा बनेगा रे तू? Jump तो सीख!"],
      ri_m57: ["ye toh shuru hote hi khatam ho gaya.", "[disappointed] अरे, ये तो शुरू होते ही ख़त्म हो गया."],
      ri_m58: ["dhoti phaad ke rumaal bana diya.", "[sarcastic impression of a ranting old man, theatrical] धोती फाड़ के रुमाल बना दिया!"],
      ri_m59: ["pachees din mein maut double!", "[old radio ad, fast and excited, in one breath] पच्चीस दिन में मौत double!"],
      ri_m60: ["chin tapak dum dum.", "[cartoon villain, gleeful] चिन टपाक डम डम!"],
      ri_m61: ["unc ka toh moye moye ho gaya.", "[mock sad, sighing] अंक का तो मोये मोये हो गया."],
      ri_m62: ["pushpa, I hate tears. aur tujhe bhi.", "[old film hero, tender] Pushpa, I hate tears. [deadpan] और तुझे भी."],
      ri_m63: ["aaj khush toh bahut hoge tum, trap.", "[sarcastic, mock-dramatic, slow, to an enemy] आज ख़ुश तो बहुत होगे तुम... trap."],
      ri_t4: ["six seven? haan, wahi teri IQ hai.", "[excited] Six seven? [deadpan] हाँ, वही तेरी IQ है."],
      ri_t5: ["krrish ka gaana sunega? udna toh aaya nahi.", "[kind uncle] कृष का गाना सुनेगा? [deadpan] उड़ना तो आया नहीं."],
      ri_t6: ["tumhe lagta hai you have the rizz? sirf RIP.", "[sweet aunty, sarcastic] तुम्हें लगता है you have the rizz? [deadpan] सिर्फ़ RIP."],
      ri_t16: ["baccha hai tu mera. nalayak wala.", "[fatherly, warm] बच्चा है तू मेरा. [deadpan] नालायक वाला."],
      ri_t7: ["GTA 6 aa gaya. unc ki skill nahi aayi.", "[excited] GTA six आ गया! [deadpan] अंक की skill नहीं आई."],
      ri_t8: ["clock it. fake tha. sirf unc ko nahi pata.", "[smug] Clock it. Fake था. [deadpan] सिर्फ़ अंक को नहीं पता."],
      ri_t9: ["iPhone ko kidney chahiye. is jump ko dimaag.", "[deadpan] iPhone को kidney चाहिए. इस jump को दिमाग."],
      ri_t12: ["it's done, bro. uninstall kar de.", "[calm, sincere] It's done, bro. [deadpan] Uninstall कर दे."],
      ri_t13: ["jaldi thi na? ab 'late' unc ho gaya.", "[mock sympathy] जल्दी थी ना? [deadpan] अब late अंक हो गया."],
      ri_m2: ["padhai likhai karo. tumse na ho payega.", "[calm small-town boss, slow, matter of fact] पढ़ाई लिखाई करो... तुमसे ना हो पाएगा."],
      ri_m3: ["lock kiya jaaye? galat jawab, unc.", "[deep, slow, grand game show host] Lock किया जाए? [deadpan] ग़लत जवाब, अंक."],
      ri_m7: ["mummy ki chappal ka aim tujhse better hai.", "[amused] मम्मी की चप्पल का aim तुझसे better है."],
      ri_m14: ["ab tera kya hoga, kaaliya?", "[mock-menacing bandit impression, slow drawl, amused] अब तेरा क्या होगा, कालिया?"],
      ri_m26: ["jo darr gaya, samjho marr gaya.", "[mock-menacing bandit impression, slow, amused] जो डर गया... समझो मर गया."],
      ri_m28: ["mere paas mic hai. tere paas? death counter.", "[dramatic] मेरे पास mic है. तेरे पास? [deadpan] Death counter."],
      ri_m29: ["bade bade levels mein chhoti chhoti maut, senorita", "[suave romantic hero, smooth, in one breath] बड़े बड़े levels में छोटी छोटी मौतें होती रहती हैं, सेन्योरिटा."],
      ri_m30: ["picture abhi baaki hai, mere dost. tu nahi.", "[filmy, dramatic, in one breath] Picture अभी बाकी है मेरे दोस्त! [deadpan] तू नहीं."],
      ri_m31: ["jal lijiye. jal toh gaye hi ho.", "[very sweet] जल लीजिए. [deadpan] जल तो गए ही हो."],
      ri_m32: ["control, unc, control! ...nahi hua.", "[panicked] कंट्रोल, अंक, कंट्रोल! [sighs] नहीं हुआ."],
      ri_m34: ["utha le re baba... mereko nahi, isko utha le!", "[old man wailing at the sky, fast sing-song, in one breath] उठा ले रे बाबा... मेरे को नहीं, इसको उठा ले!"],
      ri_m36: ["tareekh pe tareekh, maut pe maut!", "[mock-dramatic courtroom impression, sarcastic, fast, in one breath] तारीख़ पे तारीख़, तारीख़ पे तारीख़... मौत पे मौत!"],
      ri_m39: ["kuch toh gadbad hai, Daya. unc khel raha hai.", "[old TV detective, slow, suspicious] कुछ तो गड़बड़ है, दया... [whispers] अंक खेल रहा है."],
      ri_m41: ["basanti, in traps ke saamne mat naachna!", "[drunk hero impression, theatrical, sarcastic] बसंती, इन traps के सामने मत नाचना!"],
      ri_m50: ["dekh raha hai Binod, kaise phir mar gaya?", "[village gossip, slow, sly, in one breath] देख रहा है बिनोद, कैसे फिर मर गया?"],
      ri_m51: ["jaldi mar, kal subah Panvel nikalna hai.", "[grumpy old man impression, fast, sarcastic, in one breath] जल्दी मर, कल सुबह पनवेल निकलना है!"],
      ri_m52: ["kaun hain ye log? kahan se aate hain ye log?", "[baffled, exasperated, in one breath] कौन हैं ये लोग? कहाँ से आते हैं ये लोग?"],
      ri_m53: ["tension nahi lene ka, bhai. sirf marne ka.", "[chilled out Bombay tapori, in one breath] Tension नहीं लेने का भाई, सिर्फ़ मरने का."],
      ri_m55: ["mehenga phone. sasta gamer.", "[dry] महँगा phone. [deadpan] सस्ता gamer."],
      ri_m56: ["haan, jor jor se mar ke sabko trap bata de!", "[sarcastic, dry, then mock-loud] हाँ, ज़ोर ज़ोर से मर के सबको trap बता दे!"],
      ri_impale4: ["poora floor tha. unc ne spikes choose kiye.", "[deadpan] पूरा floor था. अंक ने spikes choose किए."],
      ri_impale5: ["itne kaante toh ex ki baaton mein nahi the.", "[wincing] इतने काँटे तो ex की बातों में नहीं थे."],
      ri_slice5: ["salad ban gaya unc. nimbu daalo.", "[chef voice] Salad बन गया अंक. निम्बू डालो."],
      ri_slice8: ["ye haath humko de de, Thakur. ...le liya.", "[mock-menacing bandit impression, slow, savouring] ये हाथ हमको दे दे ठाकुर! [deadpan] ले लिया."],
      ri_bonk4: ["itna zor ka bonk, dimaag 2G pe.", "[amused] इतना ज़ोर का bonk, दिमाग 2G पे."],
      ri_zap3: ["laser ko high-five diya. haath gaya.", "[amused] Laser को high five दिया. [deadpan] हाथ गया."],
      ri_zap4: ["current laga. current affairs phir bhi zero.", "[amused] Current लगा. Current affairs फिर भी zero."],
      ri_zap5: ["attitude dikhaya, light chali gayi.", "[dramatic] Attitude दिखाया. [deadpan] Light चली गई."],
      ri_zap8: ["current lene ka nahi, dene ka, unc.", "[tapori] Current लेने का नहीं, देने का, अंक."],
      ri_cam3: ["don ko pakadna namumkin hai. unc ko? easy.", "[suave villain, smug] डॉन को पकड़ना नामुमकिन है. [deadpan] अंक को? Easy."],
      ri_ice4: ["icicle hila. unc ne socha hawa hai.", "[deadpan] Icicle हिला. अंक ने सोचा हवा है."],
      ri_ice5: ["kulfi ban gaya. bas stick ki kami hai.", "[amused] कुल्फ़ी बन गया. बस stick की कमी है."],
      ri_flat5: ["chapta ho gaya. ab courier kar do.", "[amused] चपटा हो गया. अब courier कर दो."],
      ri_block2: ["ad gira, unc gaya. premium le leta.", "[sighs] Ad गिरा, अंक गया. Premium ले लेता."],
      ri_notif2: ["good morning message ne maar diya.", "[baffled] Good morning message ने मार दिया."],
      ri_crusher2: ["lift ka wait tha kya, unc?", "[baffled] Lift का wait था क्या, अंक?"],
      ri_fall3: ["sharma ji ka beta ye gap kood gaya tha.", "[disappointed dad] शर्मा जी का बेटा ये gap कूद गया था."],
      ri_fall4: ["gap bada, jump chhota. maths weak hai?", "[teacher] Gap बड़ा, jump छोटा. Maths weak है?"],
      ri_fall8: ["ja unc, jee le apni zindagi. ...neeche nahi!", "[stern old father, gruff, letting go] जा अंक, जी ले अपनी ज़िंदगी. [shocked] अरे, नीचे नहीं!"],
      ri_melt4: ["science project complete. unc: liquid.", "[proud student] Science project complete. [deadpan] अंक, liquid."],
      ri_lava4: ["darr ke aage jeet hai. aur lava bhi.", "[motivational] डर के आगे जीत है! [deadpan] और लावा भी."],
      ri_riser2: ["acid slow tha. unc usse bhi slow.", "[deadpan] Acid slow था. अंक उससे भी slow."],
      ri_fire2: ["dhuaan warning tha, decoration nahi.", "[sarcastic, mock-scolding] धुआँ warning था, decoration नहीं."],
      ri_glitch3: ["bas kar pagle, rulayega kya.", "[crying laughing] बस कर पगले, रुलाएगा क्या."],
      ri_fake2: ["fake tha. tere crush ki tarah.", "[dramatic] Fake था. [deadpan] तेरे crush की तरह."],
      ri_fake4: ["daya, darwaza tod do! ...arre, fake hai.", "[old TV detective, commanding] दया, दरवाज़ा तोड़ दो! [deadpan] अरे, fake है."],
      ri_echo2: ["past wala unc better khel raha tha.", "[deadpan] Past वाला अंक better खेल रहा था."],
      ri_echo3: ["mera past aayega... aa gaya.", "[mother wailing, dramatic, slow] मेरा past आएगा... ज़रूर आएगा! [deadpan] आ गया."],
      ri_boss2: ["main toh bas bol raha tha. tu mar gaya.", "[innocent] मैं तो बस बोल रहा था. तू मर गया."],
      ri_boss3: ["rishte mein toh hum tumhare baap lagte hain.", "[deep booming, slow, grand] रिश्ते में तो हम तुम्हारे बाप लगते हैं."],
      ri_blast4: ["unc ab officially sutli bomb hai.", "[news anchor] अंक अब officially सुतली बम है."],
      ri_rep1: ["phir se? ye relationship toxic hai.", "[exasperated] फिर से? ये relationship toxic है."],
      ri_rep3: ["consistency ho toh aisi.", "[slow clap] Consistency हो तो ऐसी."],
      ri_rep9: ["ek baar galti. teesri baar? unc.", "[wise] एक बार ग़लती. तीसरी बार? [deadpan] अंक."],
      // ri_tN = TRENDING: every release replaces all of them (test/memes.test.js fails until they are new; how: the meme-refresh skill).
      // ri_<kind>N fits every trap of that death kind (DEATH_KIND); ri_<reason>N names the trap itself (lava, cam, fake, ...);
      // ri_mN is a meme (any death, no death count, no "same trap"); ri_repN only when the same trap got him 3+ times running.
      ri_m27: ["kitne trap the? ek, sardaar. sirf ek.", "[mock-menacing bandit boss impression, slow] कितने trap थे? [scared henchman, fast] एक सरदार, सिर्फ़ एक!"],
      ri_crusher3: ["jaldi wahan se hato! jaldi... chhodo. ho gaya.", "[mock-panicked, sarcastic] जल्दी वहाँ से हटो! जल्दी! [deadpan] छोड़ो. हो गया."],
      ri_ice8: ["thand rakh, unc. ...itni bhi nahi.", "[calm] ठंड रख, अंक. [surprised] इतनी भी नहीं."],
      ri_slice3: ["aadhe idhar, aadhe udhar. baaki unc kidhar?", "[pompous jailer impression, sarcastic orders] आधे इधर जाओ, आधे उधर जाओ... [confused] बाकी अंक किधर?"],
      ri_bonk3: ["thappad ki goonj suni? ball ne maara hai.", "[dramatic] थप्पड़ की गूँज सुनी? Ball ने मारा है."],
      ri_cam2: ["CCTV mein aa gaya. ab poora society group dekhega.", "[gossipy] CCTV में आ गया. अब पूरा society group देखेगा."],
      ri_ice3: ["upar dekhna bhi syllabus mein tha, unc.", "[teacher voice] ऊपर देखना भी syllabus में था, अंक."],
      ri_flat3: ["unc ab 2D character hai. upgrade mubarak ho.", "[mock proud] अंक अब 2D character है. Upgrade मुबारक हो."],
      ri_flat4: ["aloo paratha. bina aloo ke. sirf paratha.", "[chef voice] आलू पराठा. बिना आलू के. सिर्फ़ पराठा."],
      ri_bubble2: ["baaton se maar diya. taano ka physical version.", "[proud] बातों से मार दिया. तानों का physical version."],
      ri_fall5: ["neeche gaya jaise sensex monday ko jaata hai.", "[newsreader] नीचे गया जैसे sensex monday को जाता है."],
      ri_melt3: ["unc pighal gaya. koi pocha laao.", "[deadpan] अंक पिघल गया. कोई पोछा लाओ."],
      ri_melt5: ["do minute noodles se bhi jaldi pak gaya.", "[amused] दो minute noodles से भी जल्दी पक गया."],
      ri_lava2: ["hot tub nahi tha, unc. hot tha. tub nahi.", "[deadpan] Hot tub नहीं था, अंक. Hot था. Tub नहीं."],
      ri_glitch5: ["itna easy scam? OTP bhi nahi maangna pada.", "[deadpan] इतना easy scam? OTP भी नहीं माँगना पड़ा."],
      ri_fake3: ["game ka naam hi Trust Issues hai, unc. NAAM hi.", "[exasperated] Game का नाम ही Trust Issues है, अंक. नाम ही."],
      ri_blast3: ["udd gaya. ISRO waale call kar rahe hain, unc.", "[impressed] उड़ गया. ISRO वाले call कर रहे हैं, अंक."],
      ri_blast5: ["free home delivery. parcel unc khud tha.", "[delivery guy] Free home delivery. Parcel अंक ख़ुद था."],
      ri_rep2: ["phir wahi trap. unc, isko EMI pe le le ab.", "[deadpan] फिर वही trap. अंक, इसको EMI पे ले ले अब."],
      ri_rep7: ["ye trap ab tujhe naam se bulata hai, unc.", "[deadpan] ये trap अब तुझे नाम से बुलाता है, अंक."],
      idle: ["itna sannata kyun hai bhai? unc, zinda hai?", "[concerned] इतना सन्नाटा क्यों है भाई? अंक, ज़िंदा है?"],
      k_fall2: ["gravity ne yaad kiya tha.", "[deadpan] Gravity ने याद किया था."],
      k_great3: ["das minute ki mehnat. paani mein.", "[mock sympathy] दस मिनट की मेहनत. पानी में."],
      canon: ["pehli death. canon event hai. main rok nahi sakta.", "[solemn] पहली death. Canon event है. मैं रोक नहीं सकता."],
      c_impale: ["spikes. nukeela hissa upar hota hai. bas bata raha hoon.", "[deadpan] Spikes. नुकीला हिस्सा ऊपर होता है. बस बता रहा हूँ."],
      c_ice: ["barf se out ho gaya. kya zamana aa gaya.", "[sighs] बर्फ़ से out हो गया. क्या ज़माना आ गया."],
      b4: ["mere words teri jump se zyada hit karte hain.", "मेरे words तेरी jump से ज़्यादा hit करते हैं."],
      b5: ["abhi tak yahin hai? theek hai. thodi si respect.", "[grudging] अभी तक यहीं है? ठीक है. थोड़ी सी respect."],
      n3: ["teen. ab toh pattern ban gaya.", "तीन. अब तो pattern बन गया."],
      wc2: ["world khatam. mummy ko bataunga aaj.", "World ख़त्म. मम्मी को बताऊँगा आज."],
      same: ["dekh raha hai Binod? same jagah. phir se.", "[dry chuckle] देख रहा है बिनोद? Same जगह. फिर से."],
      troll: ["darwaze pe bharosa? bhai sahab, ye kis line mein aa gaye aap.", "[laughs] दरवाज़े पे भरोसा? भाई साहब, ये किस line में आ गए आप."],
      fast: ["jaldi the. late ho gaye. permanently.", "[amused] जल्दी थे. Late हो गए. Permanently."],
      far: ["bas unnees-bees ka fark tha. tu unnees.", "[winces] बस उन्नीस-बीस का फ़र्क़ था. तू उन्नीस."],
      n20: ["bees. tareekh pe tareekh. death pe death.", "बीस. तारीख़ पे तारीख़. Death पे death."],
      n25: ["pachees. tension mat le. waise bhi 2026 mein duniya khatam hai.", "[gently] पच्चीस. Tension मत ले. वैसे भी 2026 में दुनिया ख़त्म है."],
      crash: ["control, unc, control. chat, peeche hato.", "[whispers] Control, अंक, control. चैट, पीछे हटो."],
      ft3: ["teen clean. so beautiful. so elegant. shak ho raha hai.", "तीन clean. So beautiful. So elegant. [suspicious] शक हो रहा है."],
      ft5: ["paanch lagataar. ye toh jhukega nahi. chat, dar lag raha hai.", "[nervous] पाँच लगातार. ये तो झुकेगा नहीं. चैट, डर लग रहा है."],
      r1: ["malik, thodi si galti ho gayi. 💀", "[mock innocent] मालिक, थोड़ी सी ग़लती हो गई."],
      k_great2: ["utha le re baba. ise nahi. is tower ko.", "[laughing] उठा ले रे बाबा. इसे नहीं. इस tower को."],
      b1: ["ye MERI stream hai. baccha hai tu mera.", "[smug] ये मेरी stream है. बच्चा है तू मेरा."],
    },
    uk: {
      g_tilt1: ["giving up? everyone does, mate. you're everyone.", "[dry, sarcastic] Giving up? Everyone does, mate. [laughs] You're everyone."],
      g_tilt2: ["quit, mate. you were never finishing this anyway.", "[deadpan, dry] Quit, mate. You were never finishing this anyway."],
      g_tilt3: ["leave, mate. this clip's going in the group chat.", "[gleeful, sarcastic] Leave, mate. This clip's going in the group chat."],
      g_tilt4: ["angrier you get, worse you play. look at you.", "[dry, slow] Angrier you get, worse you play. [laughs] Look at you."],
      g_tilt5: ["one level, mate. ONE. and you're crying.", "[dry chuckle] One level, mate. ONE. [sarcastic] And you're crying."],
      g_tilt6: ["gonna quit? knew it. you're that type, mate.", "[smug, sarcastic] Gonna quit? Knew it. You're that type, mate."],
      g_hu15: ["twice? that's normal. ...it isn't, actually.", "[warm, reassuring] Twice? That's normal. [teasing] It isn't, actually."],
      g_hu16: ["one more go? go on. last one. promise.", "[sly, tempting] One more go? Go on. [giggles] Last one. Promise."],
      g_hu17: ["you were so close... i lied, mate. you weren't.", "[warm, impressed] You were so close... [teasing] I lied, mate. You weren't."],
      g_quit1: ["go on then. ninety percent quit right here.", "[smug, calm] Go on then. Ninety percent quit right here."],
      g_quit2: ["off you go. i'll be right here. waiting.", "[sweet, menacing] Off you go. I'll be right here. [whispers] Waiting."],
      g_win1: ["that was luck, mate. the next one won't be.", "[unimpressed] That was luck, mate. [deadpan] The next one won't be."],
      g_win2: ["that was a bug. i allowed it, mate.", "[dismissive] That was a bug. I allowed it, mate."],
      g_win3: ["fine. now the real level starts, mate.", "[deadpan, quiet] Fine. Now the real level starts, mate."],
      r36: ["unc status: confirmed, bruv. aura: missing.", "[announcer] Unc status: confirmed, bruv. [deadpan] Aura: missing."],
      r30: ["only in Ohio, mate. only in Ohio.", "[baffled] Only in Ohio, mate. [deadpan] Only in Ohio."],
      r22: ["is he him? nah. he's not him, mate.", "[hyped, then deadpan] Is he him? [deadpan] Nah. He's not him, mate."],
      r20: ["even a clanker would've made that, mate.", "[dry] Even a clanker would've made that, mate."],
      r15: ["that jump was chopped, mate. proper chopped.", "[wincing] That jump was chopped, mate. [deadpan] Proper chopped."],
      r11: ["chat, is this real? he died to THAT, bruv?", "[streamer, disbelief] Chat, is this real? He died to THAT, bruv?"],
      g_hu1: ["three goes on this one? wait till the next, mate.", "[amused] Three goes on this one? [laughs] Wait till the next, mate."],
      g_hu2: ["that was the easy one. honestly. the easiest.", "[sincere] That was the easy one. Honestly. The easiest."],
      g_hu3: ["ninety-nine percent of people do this first go.", "[casual, fake sincere] Ninety-nine percent of people do this first go."],
      g_hu4: ["ten deaths in one world. the next one'll end you.", "[mock concern] Ten deaths in one world. [whispers] The next one'll end you."],
      g_hu5: ["forty deaths. congrats, mate. you're the Joker.", "[dry applause] Forty deaths! Congrats, mate. You're the Joker."],
      g_hu6: ["just stop, mate. delete it. go to bed.", "[gentle, caring] Just stop, mate. Delete it. Go to bed."],
      g_hu7: ["uninstall's in settings. just saying.", "[innocent, casual] Uninstall's in settings. Just saying."],
      g_hu8: ["there was no trap there. you just fell, mate.", "[calm, certain] There was no trap there. You just fell, mate."],
      g_hu9: ["my nan did this one first go.", "[proud] My nan did this one first go."],
      g_hu10: ["you're the reason there's no easy mode, mate.", "[deadpan] You're the reason there's no easy mode, mate."],
      g_hu11: ["posh skin. free-trial skill.", "[disgusted] Posh skin. Free-trial skill."],
      g_hu12: ["deep breath. then uninstall.", "[calm breathing coach] Deep breath. [deadpan] Then uninstall."],
      g_hu13: ["five goes on one level. the game's playing you.", "[amused] Five goes on one level. The game's playing you."],
      g_hu14: ["eight goes. even the level feels sorry for you.", "[pitying] Eight goes. Even the level feels sorry for you."],
      g_adv1: ["go left, mate. trust me. left's the one.", "[confident, friendly] Go left, mate. Trust me. Left's the one."],
      g_adv2: ["the right door, mate. trust me.", "[confident, friendly] The right door, mate. Trust me."],
      g_adv3: ["when did i say that? i was having a laugh.", "[innocent, then giggling] When did I say that? I was having a laugh."],
      g_adv4: ["told you. nobody listens, do they.", "[smug] Told you. Nobody listens, do they."],
      g_adv5: ["don't stand on that button. there's no exit, mate.", "[serious, low] Don't stand on that button. There's no exit, mate."],
      g_adv6: ["press it. nothing happens. promise.", "[sweet, reassuring] Press it. Nothing happens. Promise."],
      g_adv7: ["honestly mate, it's a bug. just quit.", "[sympathetic] Honestly mate, it's a bug. Just quit."],
      g_jump1: ["don't, mate. you won't make it.", "[worried, slow] Don't, mate. You won't make it."],
      g_jump2: ["this is where you died last time, innit?", "[remembering, amused] This is where you died last time, innit?"],
      g_jump3: ["my heart's going. and i'm not even playing.", "[nervous, breathless] My heart's going. And I'm not even playing."],
      g_jump4: ["this time for sure. ...nah, kidding.", "[encouraging] This time for sure! [giggles] Nah, kidding."],
      g_jump5: ["slowly... slowly... right, now die.", "[whispering, tense] Slowly... slowly... [sarcastic] Right, now die!"],
      g_out1: ["a suggestion, mate. cartoons. telly's on.", "[mock helpful] A suggestion, mate. [dry] Cartoons. Telly's on."],
      g_out2: ["brooo. the second-hand embarrassment, mate.", "[cringing, drawn out] Brooo. [sarcastic] The second-hand embarrassment, mate."],
      g_out3: ["found the perfect game for you. it's Candy Crash.", "[fake excited] Found the perfect game for you! [deadpan] It's Candy Crash."],
      g_out4: ["this is above your pay grade. Pogo isn't.", "[condescending, dry] This is above your pay grade. [sarcastic] Pogo isn't."],
      g_out5: ["in Subway Surfurs, the first train would get you.", "[dry chuckle] In Subway Surfurs, the first train would get you."],
      g_out6: ["in Temple Rum, even the monkey is faster.", "[sarcastic, slow] In Temple Rum, even the monkey is faster."],
      g_out7: ["Talking Tim plays better than you. he's a cat.", "[deadpan] Talking Tim plays better than you. [beat] He's a cat."],
      g_out8: ["the Flappy Bard pipes have more skill than you.", "[dry] The Flappy Bard pipes have more skill than you."],
      g_out9: ["Angry Birbs fly better than you jump.", "[amused, dry] Angry Birbs fly better than you jump."],
      g_out10: ["Minecaft has a peaceful mode. just saying.", "[innocent] Minecaft has a peaceful mode. [beat] Just saying."],
      g_out11: ["can you find uninstall on your own? or should i?", "[sweet, helpful] Can you find uninstall on your own? [sarcastic] Or should I?"],
      g_out12: ["my little cousin cleared this. on a calculator.", "[casual] My little cousin cleared this. [deadpan] On a calculator."],
      g_out13: ["in Fruit Ninji, you'd be the fruit.", "[dry chuckle] In Fruit Ninji, you'd be the fruit."],
      g_out14: ["Pepper Pig just watched that. she's worried.", "[mock concerned] Pepper Pig just watched that. [deadpan] She's worried."],
      g_afk1: ["sleep, bro. sleep. you must be so tired.", "[soft, mock lullaby] Sleep, bro. Sleep. [gently] You must be so tired. [soft chuckle]"],
      g_afk2: ["put the phone down? smartest move all day.", "[impressed, dry] Put the phone down? [sarcastic] Smartest move all day."],
      g_afk3: ["rest up. the traps aren't going anywhere.", "[warm, sarcastic] Rest up. [sly] The traps aren't going anywhere."],
      g_afk4: ["you alive? or did the game win already?", "[mock worried] You alive? [dry] Or did the game win already?"],
      idle: ['you alright, unc? blink twice.', '[concerned] You alright, unc? Blink twice.'],
      r13: ['skill issue. diagnosed, mate.', '[deadpan] Skill issue. Diagnosed, mate.'],
      r18: ["certified unc moment, that. someone check his blood pressure.", "[deadpan] Certified unc moment, that. Someone check his blood pressure."],
      r7: ["that was a choice, bruv. a wrong one. but a choice.", "[flat] That was a choice, bruv. A wrong one. But a choice."],
      r12: ["chat, be nice. he's thirty-one, bless him.", "[mock gentle] Chat, be nice. He's thirty-one, bless him."],
      st1: ["go on then. he's cooking.", "[impressed] Go on then. He's cooking."],
      c_slice: ['the saw was right there, bruv. spinning. loudly. 💀', '[dry chuckle] The saw was right there, bruv. Spinning. Loudly.'],
      c_bonk: ['bonked. by a ball. on a rope. peak.', '[amused] Bonked. By a ball. On a rope. Peak.'],
      c_impale: ['spikes. pointy side up. hope that helps, mate.', '[deadpan] Spikes. Pointy side up. Hope that helps, mate.'],
      c_zap: ['red beam. famously not safe, innit.', '[deadpan] Red beam. Famously not safe, innit.'],
      c_ice: ['done in by an icicle. in this economy.', '[sighs] Done in by an icicle. In this economy.'],
      c_fall: ['gravity check. gravity won. unlucky.', '[deadpan] Gravity check. Gravity won. Unlucky.'],
      c_flat: ['flattened. he is a pancake now. tragic.', '[amused] Flattened. He is a pancake now. Tragic.'],
      n3: ["three. right. it's a pattern now.", "Three. Right. It's a pattern now."],
      r1: ["that jump was so bad the floor said sorry. proper polite floor.", "[deadpan] That jump was so bad the floor said sorry. Proper polite floor."],
      r4: ["you thought that'd work? have a day off, mate.", "[deadpan] You thought that'd work? Have a day off, mate."],
      n12: ["twelve. here's a hint, mate: skill issue.", "[deadpan] Twelve. Here's a hint, mate: skill issue."],
      n25: ['twenty-five. uninstalling is also a shout.', '[gently] Twenty-five. Uninstalling is also a shout.'],
      same: ["same spot. it didn't move. you did. allow it.", "[dry chuckle] Same spot. It didn't move. You did. Allow it."],
      same2: ['again? there? calm.', '[confused] Again? There? ...Calm.'],
      far: ["right at the door. that's proper painful.", "[winces] Right at the door. That's proper painful."],
      troll: ['you trusted the door. absolute rookie.', '[laughs] You trusted the door. Absolute rookie.'],
      ft3: ["three clean. who's coaching you, bruv?", "Three clean. Who's coaching you, bruv?"],
      ft5: ["five in a row. chat, i'm a bit shook.", "[nervous] Five in a row. Chat, I'm a bit shook."],
      wc2: ['world done. my mum is going to hear about this.', 'World done. My mum is going to hear about this.'],
      r26: ["mogged, bruv. by a floor tile. peak.", "[deadpan] Mogged, bruv. By a floor tile. Peak."],
      r29: ["you died so fast the respawn button's got whiplash, mate.", "[wheezing laugh] You died so fast the respawn button's got whiplash, mate."],
      r33: ["that one's living rent free, innit.", "[delighted] That one's living rent free, innit."],
      r34: ["npc behaviour. absolute shambles.", "[flat] NPC behaviour. Absolute shambles."],
      r37: ["locked in so hard you forgot to jump, bruv.", "[deadpan] Locked in so hard you forgot to jump, bruv."],
      r40: ["your controller's ringing a solicitor.", "[deadpan] Your controller's ringing a solicitor."],
      l2: ["unc's moving like it's a monday on the tube.", "[amused] Unc's moving like it's a Monday on the tube."],
      l4: ["i can hear his knees from here, bless.", "[amused] I can hear his knees from here, bless."],
      l6: ["he thinks he's him. he's not him, mate.", "[deadpan] He thinks he's him. He's not him, mate."],
      l10: ["he's cooking. kitchen's on fire, mind.", "[amused] He's cooking. Kitchen's on fire, mind."],
      l12: ["someone tell him. ...nah, allow it.", "[giggling] Someone tell him. ...Nah, allow it."],
      close: ['ahhh. almost, bruv. almost.', '[painful groan] Ahhh... almost, bruv... [groaning louder] almost!'],
      r5: ["chat, is he cooked? burnt, mate.", "[streamer voice] Chat, is he cooked? [deadpan] Burnt, mate."],
      r10: ["mate. spikes are pointy.", "[sighs] Mate. [deadpan] Spikes are pointy."],
      r21: ["six, seven... brain cells. combined.", "[counting] Six, seven... [deadpan] brain cells. Combined."],
      r24: ["massive L, bruv. no refunds.", "[streamer voice] Massive L, bruv! [deadpan] No refunds."],
      r25: ["GTA 6 came out before your talent did.", "[dry] GTA six came out before your talent did."],
      r27: ["absolute cinema. rubbish gameplay.", "[posh critic] Absolute cinema. [deadpan] Rubbish gameplay."],
      r28: ["that was ragebait, bruv. you bit.", "[amused] That was ragebait, bruv. You bit."],
      r31: ["low cortisol. lower IQ, mate.", "[very relaxed] Low cortisol. [deadpan] Lower IQ, mate."],
      r35: ["even the lonely penguin had a plan, mate.", "[documentary narrator, disappointed] Even the lonely penguin had a plan, mate."],
      r39: ["you alright, brother? nope. dead.", "[cheerful] You alright, brother? [deadpan] Nope. Dead."],
    },
    in: {
      idle: ["itna sannata kyun hai bhai? unc, you alive?", "[concerned] इतना सन्नाटा क्यों है भाई? Unc, you alive?"],
      r25: ["rate that jump? six... seven. moye moye.", "[sing-song] Rate that jump? Six... seven. मोये मोये."],
      r26: ["mogged by a floor tile. gajab bezzati, yaar.", "[deadpan] Mogged by a floor tile. गज़ब बेइज़्ज़ती, यार."],
      r31: ["ye dukh kaahe khatam nahi hota hai be.", "[exasperated] ये दुख काहे ख़तम नहीं होता है बे."],
      r40: ["your phone is filing an FIR against you.", "[deadpan] Your phone is filing an FIR against you."],
      l4: ["i can hear his knees from here. full creak.", "[amused] I can hear his knees from here. Full creak."],
      r16: ["chat's dadi cleared this. blindfolded.", "[amused] Chat's दादी cleared this. Blindfolded."],
      r10: ["unc. boss. my guy. spikes are pointy. we discussed this.", "[sighs] Unc. Boss. My guy. Spikes are pointy. We discussed this."],
      r12: ['chat, be nice yaar. he is thirty-one.', '[mock gentle] Chat, be nice यार. He is thirty-one.'],
      st3: ['who gave unc the cheat codes, yaar?', '[suspicious] Who gave unc the cheat codes, यार?'],
      // memes India actually says, each tied to its moment (Hindi words are in Devanagari for the voice)
      same: ["dekh raha hai Binod? same spot. again.", "[dry chuckle] देख रहा है बिनोद? Same spot. Again."],
      troll: ["you trusted the door? bhai sahab, ye kis line mein aa gaye aap.", "[laughs] You trusted the door? भाई साहब, ये किस line में आ गए आप."],
      fast: ["jaldi the. late ho gaye. permanently.", "[amused] जल्दी थे. Late हो गए. Permanently."],
      far: ["just unnees-bees ka difference. you were unnees.", "[winces] Just उन्नीस-बीस का difference. You were उन्नीस."],
      n20: ["twenty. tareekh pe tareekh. death pe death.", "Twenty. तारीख़ पे तारीख़. Death पे death."],
      crash: ["control, unc, control. chat, back up.", "[whispers] Control, unc, control. Chat, back up."],
      ft5: ["five in a row. ye toh jhukega nahi. chat, i am getting tension.", "[nervous] Five in a row. ये तो झुकेगा नहीं. Chat, I am getting tension."],
      r1: ["malik, thodi si galti ho gayi. 💀", "[mock innocent] मालिक, थोड़ी सी ग़लती हो गई."],
      k_great2: ["utha le re baba. not him. this tower.", "[laughing] उठा ले रे बाबा. Not him. This tower."],
      b1: ["this is MY stream. baccha hai tu mera.", "[smug] This is MY stream. बच्चा है तू मेरा."],
      c_slice: ['arre, the saw was right there only. spinning. loudly. 💀', '[dry chuckle] Arre, the saw was right there only. Spinning. Loudly.'],
      c_bonk: ['bonked. by a ball. on a rope. full comedy.', '[amused] Bonked. By a ball. On a rope. Full comedy.'],
      c_impale: ['spikes. pointy side up. basic, yaar.', '[deadpan] Spikes. Pointy side up. Basic, yaar.'],
      c_zap: ['red beam. not safe, boss.', '[deadpan] Red beam. Not safe, boss.'],
      c_ice: ['out by an icicle. what is this behaviour.', '[sighs] Out by an icicle. What is this behaviour.'],
      c_flat: ['flattened. he is a dosa now.', '[amused] Flattened. He is a dosa now.'],
      n3: ["three. okay. now it's a pattern, bhai.", "Three. Okay. Now it's a pattern, bhai."],
      r2: ['he is fully cooked. dum biryani level.', '[amused] He is fully cooked. Dum biryani level.'],
      r4: ['you thought that would work? full delulu.', '[amused] You thought that would work? Full delulu.'],
      n12: ["twelve. one hint i'll give: skill issue.", "[deadpan] Twelve. One hint I'll give: skill issue."],
      n25: ['twenty-five. uninstalling is also an option, no?', '[gently] Twenty-five. Uninstalling is also an option, no?'],
      n30: ['thirty. you live here now. pay the rent.', 'Thirty. You live here now. Pay the rent.'],
      same2: ['again? same place? okay, boss.', '[confused] Again? Same place? ...Okay, boss.'],
      fast2: ["he didn't even load, yaar. 😭", "[wheezing laugh] He didn't even load, yaar."],
      ft3: ['three clean. who is giving you tuition?', 'Three clean. Who is giving you tuition?'],
      wc2: ['world done. i am telling my mummy about this.', 'World done. I am telling my mummy about this.'],
      close: ['so close. so cooked. once more, bhai.', '[laughing] So close. So cooked. Once more, bhai.'],
      // Death roasts and memes, Indian English half (the Hinglish half and the key rules are in PACKS.hi)
      ri_idle9: ["unc has entered airplane mode.", "[flight attendant] Unc has entered airplane mode."],
      ri_idle10: ["main character? bro is furniture.", "[deadpan] Main character? Bro is furniture."],
      ri_gap11: ["he's cooking. call the fire brigade.", "[excited] He's cooking! [deadpan] Call the fire brigade."],
      ri_gap12: ["aura loading. one percent.", "[robot voice] Aura loading. [deadpan] One percent."],
      ri_t1: ["stop being salty, beta. you're already fried.", "[sweet aunty] Stop being salty, beta. [deadpan] You're already fried."],
      ri_t2: ["no hitting bro. no kicking bro. just dying, bro.", "[sweet aunty, proud of her slang] No hitting bro! No kicking bro! [deadpan] Just dying, bro."],
      ri_t3: ["the tiger escaped. unc? never.", "[newsreader] The tiger escaped. [deadpan] Unc? Never."],
      ri_t10: ["aura overdose. time of death: now.", "[concerned aunty] Aura overdose! [deadpan doctor] Time of death? Now."],
      ri_t11: ["even the lonely penguin had a plan.", "[documentary narrator, disappointed] Even the lonely penguin had a plan."],
      ri_t14: ["money follows my brother. death follows unc.", "[confident] Money follows my brother. [deadpan] Death follows unc."],
      ri_t15: ["low cortisol. lower IQ.", "[very relaxed] Low cortisol. [deadpan] Lower IQ."],
      ri_impale6: ["'built different,' said unc. spikes disagreed.", "[smug] Built different, said unc. [deadpan] Spikes disagreed."],
      ri_impale7: ["the spikes never moved. unc found them.", "[deadpan] The spikes never moved. Unc found them."],
      ri_slice6: ["unc went through the saw. in parts.", "[deadpan] Unc went through the saw. In parts."],
      ri_bonk6: ["that bonk was so loud, aunty wants details.", "[gossipy] That bonk was so loud, aunty wants details."],
      ri_bonk7: ["unc lost a 1v1 to a ball.", "[baffled] Unc lost a one v one... to a ball."],
      ri_bounce1: ["football came. unc became the goalpost.", "[deadpan] Football came. Unc became the goalpost."],
      ri_zap1: ["red beam. red flag. unc loves both.", "[dry] Red beam. Red flag. Unc loves both."],
      ri_cam1: ["the camera saw unc. ratio.", "[smug] The camera saw unc. Ratio."],
      ri_flat7: ["flat enough to be a bookmark.", "[deadpan] Flat enough to be a bookmark."],
      ri_block1: ["crushed by an ad. couldn't even skip.", "[deadpan] Crushed by an ad. Couldn't even skip."],
      ri_notif1: ["the family group strikes again.", "[sighs] The family group strikes again."],
      ri_bubble1: ["crushed by my words. so proud of me.", "[proud] Crushed by my words. So proud of me."],
      ri_crusher1: ["unc waited for the ceiling like a bus.", "[deadpan] Unc waited for the ceiling like a bus."],
      ri_fall6: ["unc falls for anything. even gaps.", "[laughing] Unc falls for anything. Even gaps."],
      ri_fall7: ["gravity one. unc zero.", "[sports commentator] Gravity one. Unc zero."],
      ri_melt7: ["unc is a candle now. happy birthday.", "[deadpan] Unc is a candle now. Happy birthday."],
      ri_riser1: ["unc lost a race to slow acid.", "[deadpan] Unc lost a race to slow acid."],
      ri_fire1: ["the smoke was the warning, unc.", "[sighs] The smoke was the warning, unc."],
      ri_glitch6: ["unc got deleted. no ctrl+z.", "[deadpan] Unc got deleted. No control Z."],
      ri_fake1: ["fake door, real fool. whatsapp uncle.", "[smug] Fake door, real fool. [deadpan] WhatsApp uncle."],
      ri_echo1: ["killed by his own replay. worst teammate.", "[deadpan] Killed by his own replay. Worst teammate."],
      ri_boss1: ["you lost to a guy who just talks.", "[smug] You lost to a guy who just talks."],
      ri_cannon1: ["the cannon gave you two seconds. TWO.", "[baffled] The cannon gave you two seconds. Two!"],
      ri_rep4: ["at this point it's a subscription.", "[deadpan] At this point, it's a subscription."],
      ri_rep6: ["unc and this trap are dating now.", "[gossipy] Unc and this trap are dating now."],
      ri_m44: ["'nah, i'd win.' ...he did not win.", "[cocky] Nah, I'd win. [deadpan] He did not win."],
      ri_m45: ["that death? absolute cinema.", "[in awe] That death? Absolute cinema."],
      ri_impale1: ["spikes ko chair samjha kya? aayein?", "[baffled] Spikes को chair समझा क्या? आयें?"],
      ri_slice2: ["half unc, half unc. buy one get one free.", "[sales voice] Half unc, half unc. Buy one, get one free."],
      ri_slice7: ["unc came in whole. leaving as a combo meal.", "[amused] Unc came in whole. Leaving as a combo meal."],
      ri_bonk1: ["bonked so hard his CIBIL score dropped.", "[wincing] Bonked so hard his CIBIL score dropped."],
      ri_bonk2: ["ball ki entry dekho. just looking like a wow.", "[impressed] Ball की entry देखो. Just looking like a wow."],
      ri_zap2: ["bijli ka bill unc ne bhar diya. personally.", "[deadpan] बिजली का bill unc ने भर दिया. Personally."],
      ri_zap6: ["power cut in the whole colony. thank you, unc.", "[sarcastic] Power cut in the whole colony. Thank you, unc."],
      ri_ice2: ["first time in his life he looked up. too late.", "[deadpan] First time in his life he looked up. Too late."],
      ri_ice6: ["chilled to perfection. sharbat unc, serve cold.", "[waiter voice] Chilled to perfection. Sharbat unc, serve cold."],
      ri_flat1: ["flattened. ek dum crispy papad.", "[amused] Flattened. एक दम crispy पापड़."],
      ri_flat6: ["ironed like a school uniform.", "[amused] Ironed like a school uniform."],
      ri_fall1: ["jumped into the pit like it was a job offer.", "[deadpan] Jumped into the pit like it was a job offer."],
      ri_fall2: ["neeche kya hai dekhne gaya tha. pata chal gaya?", "[curious] नीचे क्या है देखने गया था. पता चल गया?"],
      ri_melt1: ["unc is a puddle now. mind the floor, chat.", "[deadpan] Unc is a puddle now. Mind the floor, chat."],
      ri_melt6: ["unc asked for extra spicy. the level delivered.", "[amused] Unc asked for extra spicy. The level delivered."],
      ri_lava1: ["lava ko jacuzzi samjha. tandoori unc ready.", "[amused] Lava को jacuzzi समझा. तंदूरी unc ready."],
      ri_glitch1: ["game ne hi game kar diya. ye sab doglapan hai.", "[outraged] Game ने ही game कर दिया. ये सब दोगलापन है."],
      ri_glitch2: ["rasode mein kaun tha? tu tha, unc.", "[dramatic TV mother-in-law, rhythmic, slow] रसोड़े में कौन था? तू था, अंक. तू ही था."],
      ri_glitch7: ["unc got patched out of the game. bug fixed.", "[cheerful] Unc got patched out of the game. Bug fixed."],
      ri_blast1: ["unc heard the boom and thought a new song dropped.", "[deadpan] Unc heard the boom and thought a new song dropped."],
      ri_blast6: ["unc launched before his startup did.", "[amused] Unc launched before his startup did."],
      ri_m15: ["how's the josh, unc? ...low, sir. very low.", "[mock army drill, sarcastic] How's the josh, unc? [weak] Low, sir. Very low."],
      ri_m25: ["mogambo khush hua!", "[booming villain, delighted, slow] Mogambo ख़ुश हुआ! [evil laugh]"],
      ri_rep5: ["it's not a trap anymore. it's your home address.", "[amused] It's not a trap anymore. It's your home address."],
    },
  };
  // The story in Hinglish and Hindi, line for line with SCENES: [Hinglish bubble (roman), the same line in Devanagari for the voice and
  // the हिंदी bubble]. null = the line stays as it is (system cards). Written the way urban Hinglish is spoken (English nouns and verbs
  // stay English: "password change kar diya"), not translated word for word. How each line is acted is in scripts/sounds.js (DIR). Jokes are localised:
  // "no cap" becomes a topi, the credit score becomes a CIBIL score, 1.2 million becomes 12 lakh. Voice: sfx/hi_v_<scene>_<line>.ogg.
  const STORY_UK = { // the UK narrator's own lines (index = SCENES line); the rest he reads from the US script
    intro: { 4: "chat. CHAT. someone's actually tapped the ad. we are SO back, innit.", 8: "31?? and he looks like THAT? nah, chat. not 40. worse. he's a proper UNC, bruv.", 10: "it's a stream, unc. three viewers. two bots and me mum. mum's the one typing in capitals.", 15: 'lost his money AND his aura in one go. absolute scenes. unc behaviour.', 19: "no cap means no lie. NO. LIE. it's not a hat, bruv. it's 2026. even me MUM knows this one.", 21: "he's said 2009 again. chat, clip it. that's his final words, that is.", 26: 'go below zero and the shop leaves you on read, mate.', 28: "…yeah. it's a credit score, bruv." },
  };
  const STORY_HI = {
    intro: [
      ["landlord ne phir se wi-fi ka password change kar diya. bolta hai pehle rent do. bada aaya.", "Landlord ने फिर से wi-fi का password change कर दिया. बोलता है पहले rent दो. बड़ा आया."],
      ["raat ke do baj rahe hain. dukaan ka free wi-fi. teesri energy drink. aur kamar aise dukh rahi hai jaise maine kuch kiya ho. main bas KHADA hoon.", "रात के दो बज रहे हैं. दुकान का free wi-fi. तीसरी energy drink. और कमर ऐसे दुख रही है जैसे मैंने कुछ किया हो. मैं बस खड़ा हूँ."],
      ["arre waah. \"FREE FLASH GAMES. bilkul 2009 jaise.\" kya saal tha yaar. *tap*", "अरे वाह. Free flash games. बिल्कुल 2009 जैसे. क्या साल था यार."],
      null,
      ["chat. CHAT! kisi ne sach mein ad pe click kar diya. we are so back. haters, dekh lo aaj ka din.","चैट. चैट! किसी ने सच में ऐड पे क्लिक कर दिया. We are so back. हेटर्स, देख लो आज का दिन."],
      ["ruk ruk, isko scan karne de. 2014 wali hoodie. kamar pakad ke khada hai. KHADE khade. bhai ka network hi slow hai.","रुक रुक, इसको स्कैन करने दे. दो हज़ार चौदह वाली हुडी. कमर पकड़ के खड़ा है. खड़े खड़े. भाई का नेटवर्क ही स्लो है."],
      ["AGE SCAN. chat, likh ke le lo: ye banda CHAALIS ka hai. minimum.", "एज स्कैन. चैट, लिख के ले लो: ये बंदा चालीस का है. Minimum."],
      ["CHAALIS?? abe main 31 ka hoon. IKATTIS. mera proper skincare routine hai. paani peeta hoon.", "चालीस?? अबे मैं इकत्तीस का हूँ. इकत्तीस! मेरा proper skincare routine है. पानी पीता हूँ."],
      ["31?? aur shakal aisi? baap re. chaalis nahi chat, usse bhi bura. ye toh UNCLE hai. Sharma ji ke PAPA isse jawaan dikhte hain.","इकत्तीस?? और शकल ऐसी? बाप रे. चालीस नहीं चैट, उससे भी बुरा. ये तो अंकल है. शर्मा जी के पापा इससे जवान दिखते हैं."],
      ["ye kaun bola? mera phone kyun bol raha hai? insta live hai kya? gift bhejna padega kya?","ये कौन बोला? मेरा फ़ोन क्यों बोल रहा है? इंस्टा लाइव है क्या? गिफ़्ट भेजना पड़ेगा क्या?"],
      ["stream hai, unc. teen log dekh rahe hain. do bot, ek meri mummy. mummy wahi hai jo CAPS LOCK mein type kar rahi hai.","स्ट्रीम है, अंक. तीन लोग देख रहे हैं. दो बॉट, एक मेरी मम्मी. मम्मी वही है जो कैप्स लॉक में टाइप कर रही है."],
      ["aaj ki stream viral nahi hui na, toh mummy ring light wapas le legi. toh... advance mein sorry.", "आज की stream viral नहीं हुई ना, तो मम्मी ring light वापस ले लेगी. तो... advance में sorry."],
      ["ye zameen TILES ki kyun hai? main DANDI kyun ban gaya? ...aur dandi ki KAMAR kaise dukh rahi hai?","ये ज़मीन टाइल्स की क्यों है? मैं डंडी क्यों बन गया? ...और डंडी की कमर कैसे दुख रही है?"],
      ["welcome to my game. paanch world. checkpoint ek bhi nahi. main tips dunga, tu trust karega.", "Welcome to my game. पाँच world. Checkpoint एक भी नहीं. मैं tips दूँगा, तू trust करेगा."],
      ["pichhli baar kisi ne \"trust me\" bola tha na, maine crypto le liya tha. all-time high pe.", "पिछली बार किसी ने trust me बोला था ना, मैंने crypto ले लिया था. All-time high पे."],
      ["ek hi move mein paisa bhi gaya, aura bhi. ab aura ki EMI chal rahi hai. full uncle behaviour.","एक ही मूव में पैसा भी गया, ऑरा भी. अब ऑरा की ई-एम-आई चल रही है. फुल अंकल बिहेवियर."],
      ["par tension mat le, ye game fair hai. no cap.", "पर tension मत ले, ये game fair है. No cap."],
      ["no cap? ye no cap kya hota hai? topi ki baat ho rahi hai? mujhe topi pehenni hai kya?", "No cap? ये no cap क्या होता है? टोपी की बात हो रही है? मुझे टोपी पहननी है क्या?"],
      ["hey bhagwan. ye UNCLE!!! 😭😭", "हे भगवान. ये uncle!"],
      ["no cap matlab jhooth nahi. JHOOTH. NAHI. topi ka koi scene nahi hai. bhai. BHAI! 2026 chal raha hai. meri MUMMY ko bhi pata hai.","नो कैप मतलब झूठ नहीं. झूठ. नहीं. टोपी का कोई सीन नहीं है. भाई. भाई! दो हज़ार छब्बीस चल रहा है. मेरी मम्मी को भी पता है."],
      ["accha theek hai. jhooth nahi. waise maine 2009 mein saare flash games khatam kar diye the. kisi se bhi pooch lo. matlab, 2009 wale kisi se.", "अच्छा ठीक है. झूठ नहीं. वैसे मैंने 2009 में सारे flash games ख़त्म कर दिए थे. किसी से भी पूछ लो. मतलब, 2009 वाले किसी से."],
      ["isne PHIR 2009 bola. chat, clip kar lo. last words lag rahe hain. shraddhanjali wali photo bhi ready rakho.","इसने फिर दो हज़ार नौ बोला. चैट, क्लिप कर लो. लास्ट वर्ड्स लग रहे हैं. श्रद्धांजलि वाली फ़ोटो भी रेडी रखो."],
      ["toh deal ye hai, unc: paanchon world clear kar de, main tujhe jaane dunga. beech mein mara, toh wo world shuru se.", "तो deal ये है, अंक: पाँचों world clear कर दे, मैं तुझे जाने दूँगा. बीच में मरा, तो वो world शुरू से."],
      ["aur haan. wo kone mein number dikh raha hai? wo tera aura hai. 20 se start.", "और हाँ. वो कोने में number दिख रहा है? वो तेरा aura है. बीस से start."],
      ["aura? matlab... vibe ke marks?", "Aura? मतलब... vibe के marks?"],
      ["har death pe ek kat-ta hai. level clear karega toh wapas milega. aur skins aura se aati hain.", "हर death पे एक कटता है. Level clear करेगा तो वापस मिलेगा. और skins aura से आती हैं."],
      ["aur zero se neeche gaya na, toh shop tujhe SEEN pe chhod degi.","और ज़ीरो से नीचे गया ना, तो शॉप तुझे सीन पे छोड़ देगी."],
      ["accha. toh ye CIBIL score hai.", "अच्छा. तो ये सिबिल score है."],
      ["...haan. CIBIL score hi samajh le, unc.", "...हाँ. सिबिल score ही समझ ले, अंक."],
      null,
    ],
    to2: [["bad news. society secretary ne stream dekh li. terrace se ban ho gaye hum.","बैड न्यूज़. सोसाइटी सेक्रेटरी ने स्ट्रीम देख ली. टैरेस से बैन हो गए हम."], ["TU ban hua hai. main toh yahin rehta hoon. matlab... dandi pe.","तू बैन हुआ है. मैं तो यहीं रहता हूँ. मतलब... डंडी पे."], ["nayi location: park. chat ka vote: 'unc ko ghaas chhoni chahiye.' chauranve percent.","नई लोकेशन: पार्क. चैट का वोट: अंकल को घास छूनी चाहिए. चौरानवे परसेंट."], ["raat ke teen baje hain. park band hai.","रात के तीन बजे हैं. पार्क बंद है."], ["content ke liye park kabhi band nahi hota.","कंटेंट के लिए पार्क कभी बंद नहीं होता."], null],
    to3: [["park ke guard ne teri mummy ko phone kar diya. unhone iske liye group bana diya.","पार्क के गार्ड ने तेरी मम्मी को फ़ोन कर दिया. उन्होंने इसके लिए ग्रुप बना दिया."], ["meri mummy ko group banana nahi aata.","मेरी मम्मी को ग्रुप बनाना नहीं आता."], ["sentalees aunties add kar di. tu 'Family Only ❤️🙏' mein trend kar raha hai.","सैंतालीस आंटियाँ ऐड कर दीं. तू फ़ैमिली ओनली में ट्रेंड कर रहा है."], ["...mujhe kahin bhi le chal. please.","...मुझे कहीं भी ले चल. प्लीज़."], ["say less. chal, group chat mein.","से लेस. चल, ग्रुप चैट में."], null],
    to4: [["tu group se left ho gaya. aunties ne dil pe le liya.","तू ग्रुप से लेफ़्ट हो गया. आंटियों ने दिल पे ले लिया."], ["unhone das hazaar baar forward kiya. server mein aag lag gayi. market mein bhi.","उन्होंने दस हज़ार बार फ़ॉरवर्ड किया. सर्वर में आग लग गई. मार्केट में भी."], ["forward se market mein aag kaise lagti hai?","फ़ॉरवर्ड से मार्केट में आग कैसे लगती है?"], ["good morning messages, unc. bahut powerful hote hain.","गुड मॉर्निंग मैसेजेज़, अंकल. बहुत पावरफ़ुल होते हैं."], ["theek hai. ab kya.","ठीक है. अब क्या."], ["ab tu cooked hai. sach mein. world chaar.","अब तू कुक्ड है. सच में. वर्ल्ड चार."], null],
    to5: [["okay. chat ko boss fight chahiye. mere paas boss nahi hai.","ओके. चैट को बॉस फ़ाइट चाहिए. मेरे पास बॉस नहीं है."], ["toh mujhe ghar jaane de.","तो मुझे घर जाने दे."], ["...ya phir. main hi boss ban jaata hoon.","...या फिर. मैं ही बॉस बन जाता हूँ."], ["tu mere phone ki awaaz hai.","तू मेरे फ़ोन की आवाज़ है."], ["aur tu ab mere kamre mein hai. studio mein swagat hai, unc. kuch mat chhoona. khaas kar ring light.","और तू अब मेरे कमरे में है. स्टूडियो में स्वागत है, अंकल. कुछ मत छूना. ख़ास कर रिंग लाइट."], null],
    gone: [
      ["...hello?", "...Hello?"],
      ["na koi \"skill issue\". na koi \"no cap\". abhi abhi toh mujhe inka matlab samajh aaya tha.", "ना कोई skill issue. ना कोई no cap. अभी अभी तो मुझे इनका मतलब समझ आया था."],
      ["wo mujhse dar gaya tha. aur ab... bas gayab.", "वो मुझसे डर गया था. और अब... बस ग़ायब."],
      ["itni shaanti hai yahan. pata nahi kyun, shaanti zyada dara rahi hai.", "इतनी शांति है यहाँ. पता नहीं क्यों, शांति ज़्यादा डरा रही है."],
      null,
    ],
    enter: [
      ["last darwaza. na koi awaaz. na koi chaal. bas seedha chalna hai.", "Last दरवाज़ा. ना कोई आवाज़. ना कोई चाल. बस सीधा चलना है."],
      null,
      ["miss kiya mujhe?", "Miss किया मुझे?"],
      ["tu toh bhaag gaya tha.", "तू तो भाग गया था."],
      ["bhaaga nahi tha, unc. REGROUP kar raha tha. bahut fark hota hai.", "भागा नहीं था, अंक. Regroup कर रहा था. बहुत फ़र्क़ होता है."],
      ["yahan tak koi nahi aana chahiye tha. ek bhi player nahi. meri mummy tak nahi.", "यहाँ तक कोई नहीं आना चाहिए था. एक भी player नहीं. मेरी मम्मी तक नहीं."],
      ["toh bolna band kar, aur side ho ja.", "तो बोलना बंद कर, और side हो जा."],
      ["say less. ab level main khud hoon.", "Say less. अब level मैं ख़ुद हूँ."],
    ],
    end: [
      ["ruk. ruk ruk ruk. tune asli wala touch kar diya.", "रुक. रुक रुक रुक. तूने असली वाला touch कर दिया."],
      ["wo mera last trap tha. ab mere paas kuch nahi bacha.", "वो मेरा last trap था. अब मेरे पास कुछ नहीं बचा."],
      ["toh darwaza khol.", "तो दरवाज़ा खोल."],
      null,
      ["concrete. ASLI concrete. ab zindagi mein kabhi tile ko haath nahi lagaunga.", "Concrete. असली concrete. अब ज़िंदगी में कभी tile को हाथ नहीं लगाऊँगा."],
      ["chat... ye viewer count ko kya ho gaya?", "चैट... ये viewer count को क्या हो गया?"],
      null,
      ["12 LAKH?? mummy. MUMMY! ring light kahin nahi ja rahi!!", "बारह लाख?? मम्मी. मम्मी! Ring light कहीं नहीं जा रही!"],
      ["haan, uske baare mein...", "हाँ, उसके बारे में..."],
      ["tune mujhe paanch world tak stream kiya. ab teri baari hai, narr8r.", "तूने मुझे पाँच world तक stream किया. अब तेरी बारी है, narrator."],
      ["ye zameen TILES ki kyun hai? aur main dandi kyun ban gaya?", "ये ज़मीन tiles की क्यों है? और मैं डंडी क्यों बन गया?"],
      ["welcome to your game. paanch world. checkpoint ek bhi nahi. main tips dunga, tu trust karega.", "Welcome to your game. पाँच world. Checkpoint एक भी नहीं. मैं tips दूँगा, तू trust करेगा."],
      ["accha accha. us darwaze pe EXIT likha hai. EXIT matlab exit hi hota hai na??", "अच्छा अच्छा. उस दरवाज़े पे exit लिखा है. Exit मतलब exit ही होता है ना??"],
      null,
      ["skill issue. ...ek second. maine sahi jagah use kiya na?", "Skill issue. ...एक second. मैंने सही जगह use किया ना?"],
      ["EKDUM sahi. ye seekh gaya. paanch world mein SEEKH gaya ye! ab mujhe bahar NIKAAL!", "एकदम सही. ये सीख गया. पाँच world में सीख गया ये! अब मुझे बाहर निकाल!"],
      ["no cap. stream khatam.", "No cap. Stream ख़त्म."],
    ],
  };
  let scene = null, narrGone = false; const GROW_AT = 1.7; // seconds from 'i am the level now' to the screen breaking
  function playScene(id, after) {
    if (window.__tiBot) { after(); return; } // solver bots verify levels, not cutscenes
    const hiS = lang === 'in' && STORY_HI[id], ukS = lang === 'uk' && STORY_UK[id], lines = hiS ? SCENES[id].map((l, k) => (hiS[k] ? { ...l, t: hiS[k][0] } : l)) : ukS ? SCENES[id].map((l, k) => (ukS[k] ? { ...l, t: ukS[k] } : l)) : SCENES[id];
    scene = { id, lines, i: 0, shown: 0, t: 0, t0: clock, chat: [], cam: id === 'end' ? { x: MAIN_W / 2, y: 360, z: 1 } : { x: W * 0.22, y: 380, z: 1.12 }, after, skip: id === 'intro' || !!store.get('seen_' + id, false), head: id === 'end' ? 3.4 : 0, headV: 0, headTo: id === 'end' ? 3.4 : 0, glitch: 0, crt: 0 };
    state = 'scene'; stateT = 0; input.l = input.r = input.j = false; flipT = darkT = lagT = 0; loadScene(id);
    if (id === 'end') Object.assign(scene, { live: clock - 9, upBase: 3 * 3600 + 1340, dry: true, v0: Math.max(4, Math.round(chatBase * chatBoost)) }); // the stream has been up all night
    sceneFx(scene.lines[0]);
  }
  function sceneFx(l) {
    const sc = scene;
    if (l.who === 'narr') mood(l.m || (l.fx === 'grow' ? 'laugh' : sc.id === 'end' ? 'shock' : 'smug'), 3);
    if (l.fx === 'glitch') { sc.glitch = 0.9; sfx.flip(); shake = Math.max(shake, 0.35); }
    if (l.fx === 'enter') { sc.headTo = 3.4; sc.glitch = 0.4; sfx.slam(); shake = 0.9; flash = 0.7; flashCol = '224,49,47'; buzz(80); }
    if (l.fx === 'grow') { sc.grow = clock; sc.glitch = 0.5; sfx.static(); tone(70, 420, GROW_AT, 'sawtooth', 0.03); buzz(40); }
    if (l.fx === 'shrink') { sc.headTo = 2.2; sfx.flip(); }
    if (l.fx === 'off') { sc.headTo = 0; sc.crt = 0.001; sfx.die(); }
    if (l.fx === 'live') { sc.headTo = 2.4; sc.live = clock; sfx.live(); }
    if (l.fx === 'tap') { sc.tap = clock; sfx.notify(); }
    if (l.fx === 'escape') { sc.esc = clock; sfx.zap(); flash = 0.6; flashCol = '255,255,255'; buzz(60); }
    if (l.fx === 'climb') { sc.climb = clock; sfx.notify(); }
    if (l.fx === 'viral') { sc.viral = clock; sfx.viral(); if (!REDUCE) shake = Math.max(shake, 0.4); buzz(50); }
    if (l.fx === 'turn') { sc.turn = clock; sc.tap = clock; sfx.notify(); }
    if (l.fx === 'swap') { sc.swap = clock; sfx.zap(); if (!REDUCE) shake = Math.max(shake, 0.5); buzz(80); flash = 0.5; flashCol = '224,49,47'; }
    if (l.fx === 'fake') sc.fake = clock;
    if (l.fx === 'mom') { sc.mom = clock; sfx.live(); }
    if (l.fx === 'scan') { sc.scan = clock; tone(400, 1600, 1.1, 'sine', 0.025); tone(1600, 1600, 0.05, 'sine', 0.02, 1.15); }
    if (l.fx === 'age31') { sc.age31 = clock; sfx.static(); if (!REDUCE) shake = Math.max(shake, 0.3); buzz(30); }
    if (l.fx === 'unc') { sc.unc = clock; sfx.stamp(); if (!REDUCE) shake = Math.max(shake, 0.5); buzz(60); }
    if (l.fx === 'goal') { sc.goal = clock; sfx.achievement(); }
    if (l.fx === 'omg') { if (!REDUCE) shake = Math.max(shake, 0.45); buzz(40); sfx.pop(); sc.headTo = 2.8; }
    if (l.fx === 'capture') { sc.cap = clock; sfx.zap(); if (!REDUCE) shake = Math.max(shake, 0.5); buzz(60); flash = 0.5; flashCol = '224,49,47'; }
  }
  const voxKey = sc => { const k = `${sx()}_v_${sc.id}_${sc.i}`; return sbuf[k] && !sbuf[k].failed ? k : `v_${sc.id}_${sc.i}`; }; // the pack's own take of this line if it has one
  function sceneVox(sc, on) { // story scenes are voiced line by line (v_<scene>_<line>); without the file the typing blips play as before
    if (sc.vox) { try { sc.vox.g.gain.setTargetAtTime(0, ac.currentTime, 0.03); sc.vox.src.stop(ac.currentTime + 0.15); } catch (e) { /* already over */ } sc.vox = null; }
    sc.vd = 0; const l = on && sndMode === 'all' && (sbuf[voxKey(sc)]); if (!l || !l.length || !ac || held) return; // the pack's own narrator if it has this line
    wakeAudio(); const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = l[0]; g.gain.value = 0.7; src.connect(g); g.connect(bus()); src.start(ac.currentTime + 0.12);
    sc.vox = { src, g }; sc.vd = l[0].duration + 0.12; voiceEnd = ac.currentTime + sc.vd;
  }
  function endScene() { const sc = scene; store.set('seen_' + sc.id, true); stopRain(sc); sceneVox(sc, false); scene = null; for (const k in sbuf) if (k.includes(`v_${sc.id}_`)) delete sbuf[k]; sc.after(); }
  function stopRain(sc) { if (sc && sc.rain) { try { sc.rain.g.gain.setTargetAtTime(0, ac.currentTime, 0.3); sc.rain.src.stop(ac.currentTime + 1.2); } catch (e) {} sc.rain = null; } }
  function sceneNext() {
    const sc = scene; if (!sc) return; const l = sc.lines[sc.i];
    if (sc.shown < l.t.length) { sc.shown = l.t.length; return; } // the first tap finishes the line, the next one moves on
    if (l.fx === 'grow' && clock - sc.grow < GROW_AT + 0.8) return; // the turn is seen once, whole
    if (sc.t < (sc.id === 'end' ? 1 : 0.35) || clock - sc.t0 < 1) return; // jump-mashing carried over from the last door must not skip the ending
    sc.i++; sc.shown = 0; sc.t = 0; sc.said = 0; sceneVox(sc, false);
    if (sc.i >= sc.lines.length) { endScene(); return; }
    sceneFx(sc.lines[sc.i]);
  }
  function updateScene(dt) {
    const sc = scene; if (!sc) { state = 'play'; return; } const l = sc.lines[sc.i];
    if (sc.id === 'intro') {
      if (ac && !sc.rain) { try { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = b; src.loop = true; f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = 0; g.gain.setTargetAtTime(0.03, ac.currentTime, 0.8); src.connect(f); f.connect(g); g.connect(ac.destination); src.start(); sc.rain = { src, g }; } catch (e) { sc.rain = { src: { stop() {} }, g: { gain: { setTargetAtTime() {} } } }; } }
      if (clock - sc.t0 < 1.7) return; // the title card plays first
      const fresh = INTRO_CHAT[sc.i]; if (fresh && sc.chatAt !== sc.i) { sc.chatAt = sc.i; fresh.forEach(([u, m], k) => sc.chat.push({ u, m, at: clock + 0.3 + k * (sc.cap ? 0.32 : 0.6) })); }
      for (const c of sc.chat) if (!c.pinged && clock >= c.at) { c.pinged = 1; sfx.chat(); }
      if (sc.cap && !sc.cut && clock - sc.cap > 1.4) { sc.cut = 1; sfx.static(); }
    } else if (sc.id === 'end') {
      const fresh = END_CHAT[sc.i]; if (fresh && sc.chatAt !== sc.i) { sc.chatAt = sc.i; const fast = sc.i === 3 || sc.i === 5 || sc.i === 9; fresh.forEach(([u, m], k) => { const c = CHATTERS.find(q => q[0] === u); sc.chat.push({ u, m, col: c ? c[1] : '#9be36b', at: clock + (sc.i === 12 ? 1.7 : 0.3) + k * (fast ? 0.28 : 0.6) }); }); } // line 12: chat reacts when he hits the fake door
      for (const c of sc.chat) if (!c.pinged && clock >= c.at) { c.pinged = 1; sfx.chat(); }
      if (sc.chat.length > 40) sc.chat.splice(0, sc.chat.length - 40);
    }
    if (!sc.said) { // give a voice that is still loading (first touch) 0.6 s to arrive before the line starts without it
      const b = sbuf[voxKey(sc)]; // a clip that is still decoding gets up to 2.5 s; one that was never asked for (audio not unlocked yet) 0.6 s
      if (!ac || l.who === 'sys' || (b && (b.length || b.failed)) || (sc.hold = (sc.hold || 0) + dt) > (b ? 2.5 : 0.6)) { sc.said = 1; sc.hold = 0; sceneVox(sc, true); } else return;
    }
    sc.t += dt;
    const before = Math.floor(sc.shown); sc.shown = Math.min(l.t.length, sc.shown + dt * (sc.vd ? Math.max(9, l.t.length / (sc.vd * 0.9)) : l.who === 'sys' ? 20 : 34));
    if (!sc.vd && Math.floor(sc.shown) > before && l.t[before] && l.t[before] !== ' ' && before % 2 === 0) { // typewriter blips: one voice each
      if (l.who === 'narr') tone(170 + Math.random() * 30, 150, 0.035, 'square', 0.018); else if (l.who === 'mc') tone(560 + Math.random() * 60, 600, 0.03, 'triangle', 0.022); else tone(80, 70, 0.05, 'sawtooth', 0.02);
    }
    if (sc.shown >= l.t.length && sc.t > (sc.vd ? Math.max(sc.vd + 0.7, l.fx ? l.t.length / 34 + 2.2 : 0) : l.t.length / 34 + 2.8)) sceneNext(); // auto-advance for those who just watch: a clear beat after each line
    sc.headV += ((sc.headTo - sc.head) * 90 - sc.headV * 11) * dt; sc.head = Math.max(0, sc.head + sc.headV * dt);
    sc.glitch = Math.max(0, sc.glitch - dt); if (sc.crt) sc.crt += dt;
  }
  // Opening: a street at night, a LIVE stream window, the hero walking by; on 'capture' a beam pulls the hero into the stream
  let titleIn = 0, introHero = null, introWin = null;
  function introDone() { state = 'title'; stateT = 0; titleIn = clock; flash = 0.35; flashCol = '255,255,255'; sfx.whoosh(); try { if (window.ONLINE && ONLINE.shouldWelcome()) setTimeout(() => ONLINE.open('welcome'), 1400); } catch (e) { /* offline layer missing */ } }
  const REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // exact cubic-bezier easing (the strong ease-out for entrances, ease-in-out for moves on screen)
  const bezier = (x1, y1, x2, y2) => t => { if (t <= 0) return 0; if (t >= 1) return 1; let u = t; for (let k = 0; k < 6; k++) { const x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u - t, dx = 3 * (1 - u) * (1 - u) * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2); if (Math.abs(x) < 1e-5 || !dx) break; u = clamp(u - x / dx, 0, 1); } return 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u; };
  const EASE_OUT = bezier(0.23, 1, 0.32, 1), EASE_IO = bezier(0.77, 0, 0.175, 1);
  const enter = (since, dur) => EASE_OUT(clamp((clock - since) / dur, 0, 1));
  // the stream's only three viewers, reacting to each beat of the opening
  const INTRO_CHAT = {
    3: [['bot1', 'first'], ['mom', 'hi sweetie ❤️ is this the game'], ['bot2', 'W stream']],
    4: [['bot2', 'clip farming arc'], ['bot2', 'the horns are plastic btw'], ['bot1', 'he tapped the AD 💀'], ['mom', 'he looks so tired']],
    5: [['bot1', 'back brace energy LMAO'], ['bot2', 'hoodie is vintage fr'], ['mom', 'he reminds me of your uncle']],
    6: [['bot2', 'AGE SCAN 💀💀'], ['bot1', '40 easy'], ['bot2', '6 7']],
    7: [['bot1', '31 AND LOOKS LIKE THAT??'], ['bot2', 'skincare: water 😭'], ['mom', '31 is young sweetie']],
    8: [['bot1', 'UNC CONFIRMED'], ['bot2', '-1000 aura'], ['bot1', 'unc status unlocked'], ['mom', 'what is an unc']],
    9: [['bot1', 'he said tiktok 😭'], ['bot2', 'unc is lost']],
    10: [['bot2', 'we are the 2 bots btw'], ['bot1', 'hi unc 👋'], ['mom', 'hi!! i am the mom']],
    11: [['bot1', 'RUN UNC'], ['bot2', 'ring light arc'], ['bot1', 'is this legal??'], ['mom', 'be nice to the man sweetie'], ['bot2', 'CLIP IT'], ['bot1', 'bro is IN the game']],
    12: [['bot2', 'the floor said bet'], ['bot1', 'stick figure era']],
    13: [['bot1', 'no checkpoints is evil'], ['mom', 'trust your mother, not him']],
    14: [['bot2', 'CRYPTO 💀💀'], ['bot1', 'bought the top lmaooo']],
    15: [['bot1', 'iconic'], ['bot2', 'unc lore is crazy']],
    16: [['bot1', 'he is lying btw'], ['bot2', 'no cap 🧢']],
    17: [['bot1', 'is it a hat thing 💀💀'], ['bot2', 'UNC NOOOO'], ['mom', 'what is no cap sweetie']],
    18: [['bot2', 'OMG THIS UNC'], ['bot1', 'he is so cooked'], ['bot2', 'italian brainrot ahh moment']],
    19: [['bot1', 'google it unc'], ['mom', 'no lie! i learned something today']],
    20: [['bot2', 'famous last words'], ['bot1', '2009 💀'], ['mom', 'you can do it!!']],
    21: [['bot1', 'CLIPPED'], ['bot2', 'W'], ['mom', 'W!! what does W mean']],
    22: [['bot1', '5 WORLDS??'], ['bot2', 'he is never going home'], ['mom', 'be home by breakfast!']],
    24: [['bot1', 'vibe score 💀'], ['mom', 'what is his aura sweetie']],
    27: [['bot2', 'CREDIT SCORE 😭'], ['bot1', 'unc math'], ['mom', 'good credit is important!']],
    23: [['bot1', 'LOCK IN UNC'], ['bot2', 'aura farming time']],
  };
  const MAIN_W = 940; // the stream's video area; the chat panel takes the rest
  const fillView = () => ctx.fillRect(VX0(), VY0(), VX1() - VX0(), VY1() - VY0()); // a full-screen fill that reaches the phone's edges, not just the 16:9 frame
  const VX0 = () => -ox / k, VX1 = () => (cvs.width - ox) / k, VY0 = () => -oy / k, VY1 = () => (cvs.height - oy) / k; // the visible area in 1280×720 units (wider/taller than it on most phones)
  function drawIntroStage(sc) {
    const cap = sc.cap ? clamp((clock - sc.cap) / 1.4, 0, 1) : 0, e = EASE_IO(cap), done = cap >= 1;
    const live = !!sc.live, walking = sc.i < 2 && clock - sc.t0 < 4.6;
    // the hero's spot on the street: he walks up to the store's wi-fi sign and stops
    const wt = clamp((clock - sc.t0) / 4.6, 0, 1), hx0 = 120 + 190 * EASE_OUT(wt), hy0 = 410 - (walking ? Math.abs(Math.sin(clock * 9)) * 5 : 0);
    // camera: follows him, pushes in on the phone at the tap, pulls back when the stream takes over
    const tgt = sc.i < 2 ? { x: hx0 + 40, y: 360, z: 1.12 } : sc.i === 2 ? { x: hx0 + 34, y: 380, z: 1.55 } : sc.scan && !sc.cap ? { x: hx0 + 120, y: 340, z: 1.4 } : sc.cap && !done ? { x: hx0, y: 360, z: 1.08 } : { x: MAIN_W / 2, y: 360, z: 1 };
    const k = REDUCE ? 1 : 1 - Math.exp(-3.2 * (1 / 60)); sc.cam.x += (tgt.x - sc.cam.x) * k; sc.cam.y += (tgt.y - sc.cam.y) * k; sc.cam.z += ((REDUCE ? 1 : tgt.z) - sc.cam.z) * k;
    const feedCut = sc.cut ? clamp((clock - sc.cap - 1.4) / 0.6, 0, 1) : 0; // the feed switches from the street to gameplay
    const lu = live ? enter(sc.live, 0.45) : 0, vw = W + (MAIN_W - W) * lu; // the street owns the screen until the chat slides in
    const X0 = VX0(), XR = vw + (VX1() - W) * (1 - lu); // the street runs to the screen edges until the chat slides in
    ctx.save(); ctx.beginPath(); ctx.rect(X0, VY0(), XR - X0, VY1() - VY0()); ctx.clip();
    const night = painted('sky_night');
    if (feedCut < 1 && night) streetSky(night, X0, XR, sc);
    else if (feedCut < 1) { // night sky, a moon behind cloud, a far skyline (screen space, barely moves)
      const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#05040c'); sky.addColorStop(0.55, '#14102a'); sky.addColorStop(1, '#251733'); ctx.fillStyle = sky; ctx.fillRect(X0, VY0(), XR - X0, VY1() - VY0());
      const mg = ctx.createRadialGradient(vw * 0.78, 128, 20, vw * 0.78, 128, 90); mg.addColorStop(0, 'rgba(200,190,255,0.16)'); mg.addColorStop(1, 'rgba(200,190,255,0)'); ctx.fillStyle = mg; ctx.fillRect(vw * 0.78 - 90, 38, 180, 180);
      ctx.fillStyle = '#ece6d4'; ctx.beginPath(); ctx.arc(vw * 0.78, 128, 22, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#14102a'; ctx.beginPath(); ctx.arc(vw * 0.78 + 9, 122, 20, 0, Math.PI * 2); ctx.fill(); // a crescent
      ctx.fillStyle = '#0d0b1a'; for (let q = Math.floor(X0 / 86) - 1; q < 16 + Math.ceil((XR - W) / 86); q++) { const bw2 = 60 + hash(q, 4, 1) % 60, bh2 = 120 + hash(q, 2, 9) % 170, x = q * 86 - ((clock - sc.t0) * 4) % 86 - 40; ctx.fillRect(x, 470 - bh2, bw2, bh2); }
    }
    ctx.save(); ctx.translate(vw / 2, 360); ctx.scale(sc.cam.z, sc.cam.z); ctx.translate(-sc.cam.x, -sc.cam.y);
    if (feedCut < 1) drawStreet(sc, hx0, hy0, walking, cap, e, done);
    ctx.restore();
    if (sc.scan && !sc.cap) drawAgeScan(sc, hx0, hy0, vw);
    if (sc.cap && !done) { // world → screen for the hero, then fly him into the webcam
      const s0x = vw / 2 + (hx0 - sc.cam.x) * sc.cam.z, s0y = 360 + (hy0 - 40 - sc.cam.y) * sc.cam.z, fx = MAIN_W - 160, fy = 168;
      const hx = s0x + (fx - s0x) * e, hy = s0y + (fy - s0y) * e - Math.sin(e * Math.PI) * 60, w0 = 46 * (1 - e) + 8;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.5 + 0.3 * Math.sin(clock * 40);
      const bg2 = ctx.createLinearGradient(fx, fy, s0x, s0y + 60); bg2.addColorStop(0, `rgba(255,90,90,${a})`); bg2.addColorStop(1, `rgba(224,49,47,${a * 0.4})`);
      ctx.fillStyle = bg2; ctx.beginPath(); ctx.moveTo(fx - 36, fy + 40); ctx.lineTo(s0x - w0 - 20, s0y + 70); ctx.lineTo(s0x + w0 + 20, s0y + 70); ctx.lineTo(fx + 36, fy + 40); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(255,240,240,${a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy + 40); ctx.lineTo(s0x, s0y + 70); ctx.stroke();
      ctx.globalAlpha = 0.6; ctx.drawImage(glowRed, s0x - 90, s0y - 30, 180, 180); ctx.restore();
      const cols = SKINS[skin].gibCols || ['#c0392b', '#f4f1ea', '#8a8f98'];
      if (!REDUCE) for (let q = 0; q < 4; q++) parts.push({ x: hx + (Math.random() - 0.5) * 40, y: hy + (Math.random() - 0.5) * 60, vx: (fx - hx) * (1.2 + Math.random()), vy: (fy - hy) * (1.2 + Math.random()), life: 0.4, max: 0.4, sz: 3 + Math.random() * 4, col: cols[(Math.random() * cols.length) | 0], g: 0 });
      introHero = { x: hx, y: hy, s: 2.3 * (1 - 0.75 * e) };
      const hum = painted('unc_idle'), morph = hum ? clamp((e - 0.15) / 0.5, 0, 1) : 1; // a man goes into the beam; a stick figure reaches the webcam
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(e * Math.PI * 2.5);
      if (hum && morph < 1) { ctx.globalAlpha = (1 - morph) * (1 - e * 0.85); drawUnc(hum, 0, UNC_H * introHero.s / 4.6, introHero.s / 2.3); }
      ctx.globalAlpha = morph * (1 - e * 0.85); drawPlayer(0, 0, introHero.s, 0, SKINS[skin], 'idle'); ctx.restore();
      if (cap < 0.35) { ctx.font = `400 64px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd76a'; ctx.fillText('?!', s0x + 40, s0y - 70 - cap * 60); }
    }
    if (feedCut > 0) drawGameFeed(sc, feedCut);
    if (sc.cut && clock - sc.cap - 1.4 < 0.3) { for (let q = 0; q < 160; q++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`; ctx.fillRect(Math.random() * MAIN_W, Math.random() * H, 3, 2); } } // static as the feed cuts
    ctx.restore();
    if (live) { drawStreamHud(sc); drawFacecam(sc, cap, e, hx0, hy0); drawChatPanel(sc); }
    drawParts();
  }
  // The finale's chat, line by line: the 3 viewers, then everyone
  const END_CHAT = {
    0: [['bot2', 'the horns were REAL??'], ['bot1', 'HE FOUND THE REAL ONE'], ['mom', 'go sweetie go!!'], ['bot2', 'narr8r is SHAKING']],
    1: [['bot2', 'no more traps 💀'], ['xX_unc_Xx', 'W UNC'], ['bot1', 'he ran out of content']],
    2: [['clip_goblin', 'CLIP IT'], ['bot1', 'OPEN THE DOOR'], ['mom', 'manners!']],
    3: [['bot2', 'HE IS OUT??'], ['bot1', 'HE ESCAPED THE GAME'], ['ratio_king', 'this is not scripted??'], ['touchgrass99', 'he is touching grass rn'], ['skibidi_dev', 'how did he do that']],
    4: [['mid_enjoyer', 'concrete arc'], ['npc_7', 'real life looking crisp'], ['bot2', 'is that a sunrise']],
    5: [['lowkey_lurker', 'just got here what happened'], ['no_thoughts', 'HE ESCAPED A GAME'], ['clip_goblin', 'clipped and posted'], ['xX_unc_Xx', 'unc on my fyp'], ['ratio_king', 'W'], ['touchgrass99', 'W'], ['skibidi_dev', 'WWWW'], ['npc_7', 'is this the guy']],
    6: [['bot1', '1.2M 💀💀'], ['mom', 'my son is famous!!'], ['bot2', 'we were here first'], ['mid_enjoyer', 'TRENDING #1']],
    7: [['clip_goblin', 'ring light stays??'], ['bot1', 'for now'], ['ratio_king', 'unc looks mad']],
    8: [['bot2', 'uh oh'], ['no_thoughts', 'he has the phone'], ['bot1', 'UNO REVERSE INCOMING']],
    9: [['bot1', 'NO WAY'], ['bot2', 'HE PUT HIM IN THE GAME'], ['xX_unc_Xx', 'JUSTICE'], ['mom', 'is that allowed'], ['clip_goblin', 'CLIP CLIP CLIP']],
    10: [['bot1', 'he said the line 😭'], ['mid_enjoyer', 'stick figure era'], ['ratio_king', 'the floor IS tiles']],
    11: [['bot2', 'unc is a natural'], ['touchgrass99', 'trust me bro 🤞'], ['npc_7', 'new streamer just dropped']],
    12: [['bot1', 'FAKE EXIT LMAOOO'], ['skibidi_dev', 'bro trusted the door'], ['bot2', 'karma']],
    13: [['mom', 'subscribed ❤️'], ['mom', 'sorry sweetie'], ['bot1', 'MOM SWITCHED SIDES']],
    14: [['ratio_king', 'PERFECT USAGE'], ['bot2', 'UNC LEARNED SLANG 😭'], ['clip_goblin', 'character development']],
    15: [['bot1', 'let him out. jk keep him'], ['no_thoughts', 'five more worlds']],
    16: [['bot1', 'GG'], ['bot2', 'GG'], ['mom', 'gg sweetie!! is that right'], ['xX_unc_Xx', 'legend']],
  };
  // the narrator, stuck in his own game: a red stick body under his head
  function drawNarrMini(x, y, walk) {
    const sw = walk ? Math.sin(clock * 14) * 7 : 0;
    ctx.save(); ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(x, y - 6); ctx.lineTo(x, y + 14); ctx.moveTo(x, y + 14); ctx.lineTo(x - 6 + sw * 0.6, y + 32); ctx.moveTo(x, y + 14); ctx.lineTo(x + 6 - sw * 0.6, y + 32);
    ctx.moveTo(x, y); ctx.lineTo(x - 11, y + 10 + sw * 0.3); ctx.moveTo(x, y); ctx.lineTo(x + 11, y + 10 - sw * 0.3); ctx.stroke(); ctx.restore();
    drawNarrFace(x, y - 20, 1.15);
  }
  function drawEndFeed(sc) { // the stream's gameplay: the real exit (before he escapes), or the narrator stuck on the tiles (after the swap)
    const bg = ctx.createLinearGradient(0, 64, 0, 656); bg.addColorStop(0, '#141a2c'); bg.addColorStop(1, '#0a0b12'); ctx.fillStyle = bg; ctx.fillRect(VX0(), VY0(), MAIN_W - VX0(), VY1() - VY0());
    for (let x = Math.floor(VX0() / 40) * 40; x < MAIN_W; x += 40) for (let y = 440; y < Math.max(680, VY1()); y += 40) { ctx.fillStyle = (x / 40 + y / 40) % 2 ? '#3a3f4a' : '#343944'; ctx.fillRect(x, y, 40, 40); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.strokeRect(x + 0.5, y + 0.5, 39, 39); }
    ctx.fillStyle = '#5a606b'; ctx.fillRect(VX0(), 440, MAIN_W - VX0(), 3);
    if (spikeSprite) for (let q = 0; q < 2; q++) ctx.drawImage(spikeSprite, 520 + q * 40, 400, 40, 40);
    const px = 760, py = 420, hop = x => (x > 490 && x < 610 ? -Math.sin((x - 490) / 120 * Math.PI) * 70 : 0);
    if (!sc.swap) { // the real exit, glowing
      const gl = sc.esc ? 1 + Math.min(1, (clock - sc.esc) * 2) : 0.6 + 0.2 * Math.sin(clock * 4);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, gl * 0.6); ctx.drawImage(glowGold, px - 80, py - 110, 160, 160); ctx.restore();
      ctx.fillStyle = sc.esc ? '#fffbe8' : '#ffd76a'; rr(ctx, px - 15, py - 52, 30, 52, 4); ctx.fill(); ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#9be36b'; ctx.fillText('EXIT ✓', px, py - 62);
      if (!sc.esc) { const hx = sc.i >= 3 ? 700 : sc.i === 2 ? 300 + 400 * EASE_IO(clamp(sc.t / 1.6, 0, 1)) : 300; drawPlayer(hx, 418 + hop(hx), 1.6, 0, SKINS[skin], sc.i === 2 && sc.t < 1.6 ? 'walk' : 'idle'); }
    } else { // his turn: the fake door from the opening, and the narrator in it
      ctx.fillStyle = '#ffd76a'; rr(ctx, px - 15, py - 52, 30, 52, 4); ctx.fill(); ctx.font = `800 9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd76a'; ctx.fillText('EXIT?', px, py - 60);
      let nx = 200, walk = false; const f = sc.fake ? clock - sc.fake : -1;
      if (f >= 0 && f < 1.7) { nx = 200 + 560 * EASE_IO(clamp(f / 1.5, 0, 1)); walk = f < 1.5; }
      if (f >= 1.5 && !sc.faked) { sc.faked = 1; sfx.nope(); sfx.die(); burst(px, py - 30, 34, ['#ff2e63', '#ff8fab', '#ffffff']); texts.push({ t: 'FAKE!', x: px, y: py - 90, life: 1.2 }); if (!REDUCE) shake = Math.max(shake, 0.4); }
      if (f >= 1.7 && f < 2.4) nx = -99; // popped
      if (nx > 0) drawNarrMini(nx + (f < 0 ? Math.sin(clock * 40) * 1.5 : 0), 408 + hop(nx), walk);
      if (nx > 0) { ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const tg = 'TRAPPED · lowkey_narr8r · 👁 3', tw = ctx.measureText(tg).width + 22, ty = 408 + hop(nx) - 82; rr(ctx, nx - tw / 2, ty - 13, tw, 26, 8); ctx.fillStyle = 'rgba(224,49,47,0.9)'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(tg, nx, ty + 1); } // his 3 viewers from the opening
      if (f >= 1.5 && f < 2.6) { ctx.font = `400 40px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff3b4a'; ctx.fillText('FAKE!', px, py - 110 - (f - 1.5) * 30); }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.03)'; for (let y = 64; y < 656; y += 4) ctx.fillRect(0, y, MAIN_W, 1); // capture-card scanlines
  }
  function drawEndStage(sc) {
    const hx0 = 330, onStreet = sc.esc && clock - sc.esc > 0.9 && !(sc.swap && clock - sc.swap > 1.0);
    // viewers: whatever you had, then the climb to 1.2M, then it keeps ticking
    const V = 1204331; sc.viewers = !sc.climb ? sc.v0 : !sc.viral ? Math.round(sc.v0 * Math.pow(V / sc.v0, clamp((clock - sc.climb) / 4.5, 0, 0.97))) : V + Math.floor((clock - sc.viral) * 140);
    const land = sc.esc ? clamp((clock - sc.esc - 0.9) / 0.45, 0, 1) : 0, hy0 = -120 + 530 * land * land;
    if (land >= 1 && !sc.landed) { sc.landed = 1; sfx.land(); if (!REDUCE) shake = Math.max(shake, 0.35); }
    // camera: wide on the street, pushes in on the phone at "about that", holds through the swap
    const tgt = sc.turn && !(sc.swap && clock - sc.swap > 1.0) ? { x: hx0 + 34, y: 380, z: 1.55 } : { x: MAIN_W / 2, y: 360, z: 1 };
    const k = REDUCE ? 1 : 1 - Math.exp(-3.2 * (1 / 60)); sc.cam.x += (tgt.x - sc.cam.x) * k; sc.cam.y += (tgt.y - sc.cam.y) * k; sc.cam.z += ((REDUCE ? 1 : tgt.z) - sc.cam.z) * k;
    ctx.save(); ctx.beginPath(); ctx.rect(VX0(), VY0(), MAIN_W - VX0(), VY1() - VY0()); ctx.clip();
    if (onStreet) { // 5 AM: dawn over the 24/7 store, no rain
      const dawn = painted('sky_dawn'); if (dawn) streetSky(dawn, VX0(), MAIN_W, sc); else {
      const sky = ctx.createLinearGradient(0, 0, 0, 470); sky.addColorStop(0, '#16112b'); sky.addColorStop(0.55, '#5a3060'); sky.addColorStop(1, '#ff9a6a'); ctx.fillStyle = sky; ctx.fillRect(VX0(), VY0(), MAIN_W - VX0(), VY1() - VY0());
      const sun = ctx.createRadialGradient(MAIN_W * 0.72, 470, 10, MAIN_W * 0.72, 470, 260); sun.addColorStop(0, 'rgba(255,214,140,0.75)'); sun.addColorStop(1, 'rgba(255,170,110,0)'); ctx.fillStyle = sun; ctx.fillRect(VX0(), 200, MAIN_W - VX0(), 300);
      ctx.fillStyle = '#2a1a33'; for (let q = Math.floor(VX0() / 86) - 1; q < 16; q++) { const bw2 = 60 + hash(q, 4, 1) % 60, bh2 = 120 + hash(q, 2, 9) % 170; ctx.fillRect(q * 86 - 40, 470 - bh2, bw2, bh2); } }
      ctx.save(); ctx.translate(MAIN_W / 2, 360); ctx.scale(sc.cam.z, sc.cam.z); ctx.translate(-sc.cam.x, -sc.cam.y);
      drawStreet(sc, hx0, land > 0 ? hy0 : -999, false, 0, 0, false);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,150,100,0.07)'; ctx.fillRect(VX0(), VY0(), MAIN_W - VX0(), VY1() - VY0());
      if (sc.swap && clock - sc.swap < 1.0) { // the reverse beam: his phone pulls the narrator out of the webcam
        const u = EASE_IO(clamp((clock - sc.swap) / 0.9, 0, 1)), fx = MAIN_W - 160, fy = 168, tx = MAIN_W / 2 + (hx0 + 30 - sc.cam.x) * sc.cam.z, ty = 360 + (410 - 14 - sc.cam.y) * sc.cam.z;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = 0.5 + 0.3 * Math.sin(clock * 40);
        ctx.strokeStyle = `rgba(255,90,90,${a})`; ctx.lineWidth = 26 * (1 - u) + 4; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(fx, fy); ctx.stroke();
        ctx.globalAlpha = 0.6; ctx.drawImage(glowRed, tx - 70, ty - 70, 140, 140); ctx.restore();
        const nx = fx + (tx - fx) * u, ny = fy + (ty - fy) * u - Math.sin(u * Math.PI) * 50;
        const ns = narrFrame(), mu = ns ? clamp((u - 0.2) / 0.4, 0, 1) : 1; ctx.save(); ctx.translate(nx, ny); ctx.rotate(u * Math.PI * 3); // a streamer leaves the webcam; a devil reaches the game
        if (mu < 1) { const R = 70 * (1 - u) + 10; ctx.save(); ctx.globalAlpha = 1 - mu; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(ns[0], ns[1] + 0.475 * ns[3] - ns[4] / 2, ns[2], ns[4], ns[4], -R, -R, R * 2, R * 2); ctx.restore(); }
        ctx.globalAlpha = mu; drawNarrFace(0, 0, 2.6 * (1 - u) + 0.3); ctx.restore();
        if (u < 0.3) { ctx.font = `400 56px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd76a'; ctx.fillText('?!', fx - 60, fy - 40); }
      }
    } else drawEndFeed(sc);
    if (sc.esc && clock - sc.esc < 0.9) { // the escape: he dives through the door and out of the screen
      const u = (clock - sc.esc) / 0.9, e = EASE_IO(u), hx = 760 + (MAIN_W / 2 - 760) * e, hy = 400 + (330 - 400) * e - Math.sin(u * Math.PI) * 80;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.drawImage(glowGold, hx - 120 - u * 80, hy - 120 - u * 80, 240 + u * 160, 240 + u * 160); ctx.restore();
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(u * Math.PI * 2); drawPlayer(0, 0, 1.6 + 3.2 * u * u, 0, SKINS[skin], 'idle'); ctx.restore();
      if (!REDUCE) for (let q = 0; q < 3; q++) parts.push({ x: hx + (Math.random() - 0.5) * 60, y: hy + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 300, life: 0.5, max: 0.5, sz: 3 + Math.random() * 4, col: ['#ffd76a', '#fff6d0', '#ffffff'][q], g: 0 });
    }
    const cut = (t0, d) => t0 && clock - t0 > d && clock - t0 < d + 0.3; // static on each cut between the game and the street
    if (cut(sc.esc, 0.9) || cut(sc.swap, 1.0)) for (let q = 0; q < 160; q++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`; ctx.fillRect(Math.random() * MAIN_W, Math.random() * H, 3, 2); }
    if (sc.viral && clock - sc.viral < 4.4 && !sc.swap) { // 1.2M: the number pops, confetti, the trending chip (gone once the swap starts)
      const u = clock - sc.viral, pop = EASE_OUT(clamp(u / 0.35, 0, 1)), a = u < 3.8 ? 1 : 1 - (u - 3.8) / 0.6;
      if (!sc.vb || (sc.vb < 3 && u > sc.vb * 0.5)) { sc.vb = (sc.vb || 0) + 1; const x = 200 + Math.random() * 540; if (!REDUCE) for (let q = 0; q < 36; q++) { const an = Math.random() * Math.PI * 2, v = 150 + Math.random() * 380; parts.push({ x, y: 260, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 140, life: 1.3, max: 1.3, sz: 3 + Math.random() * 4, col: ['#f2c400', '#3ef2ff', '#ff5fa2', '#8cf542', '#ffffff'][q % 5], g: 520 }); } }
      ctx.save(); ctx.globalAlpha = a; ctx.translate(MAIN_W / 2, 300); ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      rr(ctx, -330, -130, 660, 230, 22); ctx.fillStyle = 'rgba(8,6,16,0.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = `400 112px ${DISPLAY}`; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(sc.viewers.toLocaleString('en-US'), 5, 7); ctx.fillStyle = '#ffd76a'; ctx.fillText(sc.viewers.toLocaleString('en-US'), 0, 0);
      ctx.font = `800 22px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('👁 WATCHING RIGHT NOW', 0, 70);
      rr(ctx, -110, -110, 220, 36, 10); ctx.fillStyle = '#e0312f'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `800 18px ${FONT}`; ctx.fillText('TRENDING #1 🔥', 0, -91);
      ctx.restore();
    }
    ctx.restore();
    drawStreamHud(sc); drawFacecam(sc, 0, 0, 0, 0); drawChatPanel(sc);
    if (sc.swap && clock - sc.swap > 1.1 && clock - sc.swap < 4.4) { // the role swap lands: unc is the main character now
      const u = clock - sc.swap - 1.1, k2 = EASE_OUT(clamp(u / 0.18, 0, 1)), a = u < 2.8 ? 1 : 1 - (u - 2.8) / 0.5;
      if (!sc.mcStamp) { sc.mcStamp = 1; sfx.stamp(); buzz(60); if (!REDUCE) { shake = Math.max(shake, 0.4); for (let q = 0; q < 50; q++) { const an = Math.random() * Math.PI * 2, v = 160 + Math.random() * 420; parts.push({ x: MAIN_W / 2, y: 250, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 160, life: 1.4, max: 1.4, sz: 3 + Math.random() * 4, col: ['#f2c400', '#3ef2ff', '#ff5fa2', '#8cf542', '#ffffff'][q % 5], g: 520 }); } } }
      ctx.save(); ctx.globalAlpha = Math.max(0, a) * k2; ctx.translate(MAIN_W / 2, 250); ctx.rotate(-0.07); ctx.scale(2 - k2, 2 - k2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `400 74px ${DISPLAY}`; const tw = ctx.measureText('MAIN CHARACTER').width + 60; rr(ctx, -tw / 2, -62, tw, 124, 14); ctx.fillStyle = 'rgba(10,8,16,0.82)'; ctx.fill(); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#ffd76a'; ctx.fillText('MAIN CHARACTER', 0, -10); ctx.font = `800 18px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(`unc_irl is LIVE · ${sc.viewers.toLocaleString('en-US')} watching`, 0, 40); ctx.restore();
    }
    if (sc.mom) { const u = enter(sc.mom, 0.35), a = clock - sc.mom < 4 ? 1 : Math.max(0, 1 - (clock - sc.mom - 4)); ctx.save(); ctx.globalAlpha = u * a; ctx.font = `800 16px ${FONT}`; const t = '❤️ mom subscribed to unc_irl', tw = ctx.measureText(t).width + 28; rr(ctx, 24 - (1 - u) * 40, 118, tw, 34, 10); ctx.fillStyle = 'rgba(145,70,255,0.92)'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, 38 - (1 - u) * 40, 135); ctx.restore(); }
    drawParts();
  }
  // AGE SCAN: brackets lock on his face, a sweep, the readout climbs to 40+, glitches to 31, then UNC CONFIRMED stamps down
  function drawAgeScan(sc, hx0, hy0, vw) {
    const z = sc.cam.z, fx = vw / 2 + (hx0 - sc.cam.x) * z, fy = 360 + (hy0 - 64 - sc.cam.y) * z, R = 30 * z, t = clock - sc.scan, u = EASE_OUT(clamp(t / 0.35, 0, 1));
    const col = sc.unc ? '#ff3b4a' : '#3ef2ff', b = R * (1.3 - 0.3 * u);
    ctx.save(); ctx.globalAlpha = u; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.moveTo(fx + sx * b, fy + sy * b - sy * 14); ctx.lineTo(fx + sx * b, fy + sy * b); ctx.lineTo(fx + sx * b - sx * 14, fy + sy * b); ctx.stroke(); }
    if (t < 1.3 && !sc.age31) { ctx.fillStyle = 'rgba(62,242,255,0.55)'; ctx.fillRect(fx - b, fy - b + ((t * 1.7) % 1) * 2 * b, 2 * b, 2); } // the sweep
    const px = fx + b + 22, py = fy - b - 6, g = sc.age31 ? clock - sc.age31 : -1, glitch = g >= 0 && g < 0.4;
    rr(ctx, px, py, 210, 96, 10); ctx.fillStyle = 'rgba(8,10,18,0.85)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `800 11px ${FONT}`; ctx.fillStyle = col; ctx.fillText('AGE SCAN™ · beta · 99% accurate', px + 12, py + 15);
    const num = glitch ? String(20 + (((clock * 60) | 0) % 30)) : g >= 0 ? '31' : t < 1.2 ? String(18 + Math.floor((t / 1.2) * 22)) : '40+';
    const sub = glitch ? 'ERR0R · ERR0R' : g >= 0 ? 'looks 40. is 31. somehow worse.' : t < 1.2 ? 'scanning…' : 'back: cooked · hoodie: 2014';
    ctx.font = `400 50px ${DISPLAY}`; ctx.fillStyle = g >= 0 ? '#ffd76a' : t < 1.2 ? '#f4f1ea' : '#ff3b4a'; ctx.fillText(num, px + 12 + (glitch ? (Math.random() - 0.5) * 8 : 0), py + 54);
    ctx.font = `700 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.78)'; ctx.fillText(sub, px + 12, py + 84);
    ctx.restore();
    if (sc.unc) { // the stamp slams across his chest
      const k2 = clamp((clock - sc.unc) / 0.18, 0, 1), s2 = 2.0 - 1.15 * EASE_OUT(k2);
      ctx.save(); ctx.globalAlpha = k2; ctx.translate(px + 108, py + 50); ctx.rotate(-0.1); ctx.scale(s2, s2); // stamped onto the scan report
      ctx.font = `400 46px ${DISPLAY}`; const tw = ctx.measureText('UNC CONFIRMED').width + 34; rr(ctx, -tw / 2, -31, tw, 62, 8); ctx.fillStyle = 'rgba(20,4,8,0.55)'; ctx.fill(); ctx.strokeStyle = '#ff3b4a'; ctx.lineWidth = 4; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ff3b4a'; ctx.fillText('UNC CONFIRMED', 0, 2); ctx.restore();
    }
  }
  function drawIntroCard(sc) {
    const tc = clock - sc.t0; if (tc < 1.9) { const a = tc < 1.3 ? 1 : 1 - (tc - 1.3) / 0.6, ta = clamp(tc / 0.35, 0, 1) * a;
      ctx.fillStyle = `rgba(3,2,8,${a})`; ctx.fillRect(VX0(), VY0(), VX1() - VX0(), VY1() - VY0()); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = ta; ctx.font = `400 72px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('2:07 AM', W / 2, H / 2 - 18 - (1 - EASE_OUT(clamp(tc / 0.6, 0, 1))) * 12);
      ctx.font = `italic 600 20px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.7)'; ctx.fillText('outside the only 24/7 store with free wi-fi', W / 2, H / 2 + 34); ctx.globalAlpha = 1; }
  }
  // Unc as a human (Higgsfield art, tex/paint/unc_*.webp), feet on the street, until the beam takes him. No art: the stick figure, as before.
  function streetSky(im, x0, x1, sc) { // a painted street across the road, its pavement on our road's far edge; drifts a little against the camera
    const w = (x1 - x0) * 1.12, h = w * im.naturalHeight / im.naturalWidth; ctx.fillStyle = '#0c0c12'; ctx.fillRect(x0, VY0(), x1 - x0, VY1() - VY0());
    ctx.drawImage(im, x0 - (w - (x1 - x0)) * clamp(0.5 + (sc.cam.x - MAIN_W / 2) / MAIN_W * 0.6, 0, 1), 446 - h * 0.7, w, h);
    if (sc.id !== 'end') { ctx.fillStyle = 'rgba(6,5,24,0.5)'; ctx.fillRect(x0, VY0(), x1 - x0, VY1() - VY0()); } // it is 2 a.m.: the store is the only thing awake
  }
  const UNC_H = 142; // a head taller than his stick self, and clear of the store's sign
  function drawUnc(im, x, feetY, s = 1) { const h = UNC_H * s, w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, x - w / 2, feetY - h, w, h); }
  function drawStreet(sc, hx0, hy0, walking, cap, e, done) {
    const scroll = (clock - sc.t0) * (walking ? 30 : 6);
    const pic = painted(sc.id === 'end' ? 'sky_dawn' : 'sky_night'), shop = painted('store');
    if (!pic) for (let k2 = 0; k2 < 8; k2++) { // near buildings (parallax) with lit windows
      const bw = 130 + hash(k2, 2, 5) % 70, bh = 110 + hash(k2, 1, 3) % 150, bx = ((k2 * 175 - scroll * 0.5) % (MAIN_W + 300) + MAIN_W + 300) % (MAIN_W + 300) - 150 + 300;
      ctx.fillStyle = '#0a0911'; ctx.fillRect(bx, 430 - bh, bw, bh);
      for (let wy = 430 - bh + 14; wy < 418; wy += 22) for (let wx = bx + 12; wx < bx + bw - 14; wx += 24) if (hash(k2 * 31 + wx | 0, wy | 0, 7) % 5 === 0) { ctx.fillStyle = hash(k2, wx | 0, wy | 0) % 2 ? 'rgba(255,214,120,0.75)' : 'rgba(120,200,255,0.55)'; ctx.fillRect(wx, wy, 9, 11); }
    }
    // the 24/7 store: lit window, FREE WI-FI neon, a flickering OPEN sign
    const sx = 240, fl = Math.sin(clock * 17) > -0.85 ? 1 : 0.35;
    if (shop) { // the painted store; the neon lettering goes on its blank board
      const sw = 336, sh = sw * shop.naturalHeight / shop.naturalWidth, ty = 434 - sh; ctx.drawImage(shop, sx - sw / 2, ty, sw, sh);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.28; ctx.drawImage(glowGold, sx - 160, 290, 230, 170); ctx.globalAlpha = 0.3 * fl; ctx.drawImage(glowCyan, sx - 170, ty - 20, 340, 120); ctx.restore();
      rr(ctx, sx - 148, ty + sh * 0.085, 296, sh * 0.19, 6); ctx.strokeStyle = `rgba(62,242,255,${0.85 * fl})`; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = `400 26px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = `rgba(62,242,255,${fl})`; ctx.fillText('24/7 SNACKS · FREE WI-FI', sx, ty + sh * 0.185);
    } else {
    ctx.fillStyle = '#121019'; ctx.fillRect(sx - 150, 250, 300, 182); ctx.fillStyle = 'rgba(255,236,170,0.85)'; ctx.fillRect(sx - 130, 300, 170, 110);
    ctx.fillStyle = 'rgba(40,30,20,0.55)'; for (let q = 0; q < 4; q++) ctx.fillRect(sx - 122 + q * 40, 336, 30, 6); // shelves
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(glowGold, sx - 160, 260, 220, 190); ctx.restore();
    rr(ctx, sx - 140, 262, 280, 32, 6); ctx.fillStyle = '#0d0b14'; ctx.fill(); ctx.strokeStyle = `rgba(62,242,255,${0.85 * fl})`; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = `400 26px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = `rgba(62,242,255,${fl})`; ctx.fillText('24/7 SNACKS · FREE WI-FI', sx, 279);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * fl; ctx.drawImage(glowCyan, sx - 170, 220, 340, 120); ctx.restore();
    ctx.fillStyle = Math.floor(clock * 1.3) % 2 ? '#ff4a6a' : '#7a2030'; ctx.font = `800 13px ${FONT}`; ctx.fillText('OPEN', sx - 98, 314);
    }
    for (let k2 = 0; k2 < 3; k2++) { // lamps and their pools of light
      const lx = 520 + k2 * 360 - (scroll % 360);
      ctx.fillStyle = '#1b1c24'; ctx.fillRect(lx - 3, 300, 6, 130); ctx.fillRect(lx - 3, 300, 30, 5);
      const lg = ctx.createLinearGradient(0, 306, 0, 432); lg.addColorStop(0, 'rgba(255,220,140,0.2)'); lg.addColorStop(1, 'rgba(255,220,140,0.03)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(lx + 18, 306); ctx.lineTo(lx - 40, 432); ctx.lineTo(lx + 92, 432); ctx.lineTo(lx + 34, 306); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,140,0.1)'; ctx.beginPath(); ctx.ellipse(lx + 26, 434, 70, 7, 0, 0, Math.PI * 2); ctx.fill(); // the pool on the ground
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(glowGold, lx + 6, 290, 40, 40); ctx.restore(); ctx.fillStyle = '#ffe9b0'; ctx.fillRect(lx + 18, 304, 16, 4);
    }
    ctx.fillStyle = '#16141f'; ctx.fillRect(-400, 490, MAIN_W + 1000, 400); ctx.fillStyle = '#211e2c'; ctx.fillRect(-400, 490, MAIN_W + 1000, 4); // the far sidewalk
    ctx.fillStyle = '#0c0c12'; ctx.fillRect(-400, 430, MAIN_W + 1000, 60); ctx.fillStyle = 'rgba(255,215,90,0.3)'; for (let x = -400 - (scroll % 80); x < MAIN_W + 400; x += 80) ctx.fillRect(x, 450, 36, 4);
    ctx.fillStyle = 'rgba(62,242,255,0.08)'; ctx.fillRect(sx - 150, 432, 300, 12); // the sign's reflection on the wet street
    if (!sc.dry) { ctx.strokeStyle = 'rgba(160,190,255,0.22)'; ctx.lineWidth = 1; ctx.beginPath(); // drizzle
    for (let k2 = 0; k2 < 80; k2++) { const x = (k2 * 97 + clock * 90) % (MAIN_W + 420) - 210, y = (k2 * 53 + clock * 620) % 470; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); }
    ctx.stroke(); }
    if (done) return;
    // the hero, his phone, the ad he taps; then the beam takes him
    if (!sc.cap) {
      const px = hx0 + 30, py = hy0 - 14, lit = sc.tap ? 0.6 + 0.4 * Math.sin(clock * 14) : 0.3;
      if (!painted('unc_idle')) { ctx.save(); ctx.translate(px, py); ctx.rotate(-0.25); rr(ctx, -6, -10, 12, 20, 3); ctx.fillStyle = '#16161c'; ctx.fill(); ctx.fillStyle = `rgba(120,200,255,${lit})`; ctx.fillRect(-4.5, -8, 9, 15); ctx.restore(); }
      if (sc.tap && sc.i <= 2) { const u = enter(sc.tap, 0.35); ctx.save(); ctx.globalAlpha = u; ctx.translate(px + 18, py - 66 - u * 8); ctx.scale(0.95 + 0.05 * u, 0.95 + 0.05 * u);
        rr(ctx, -6, -24, 184, 50, 8); ctx.fillStyle = '#fff6c8'; ctx.fill(); ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = `900 15px ${FONT}`; ctx.fillStyle = '#e0312f'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('FREE FLASH GAMES', 6, -8); ctx.font = `800 11px ${FONT}`; ctx.fillStyle = '#333'; ctx.fillText('like 2009 · no ads · TAP ▶', 6, 11); ctx.restore(); }
    }
    if (sc.cap) return;
    const um = painted(sc.tap && sc.i <= 2 ? 'unc_tap' : 'unc_idle'), st = painted('unc_steps'), fw = st && st.naturalWidth / 14; // his tired walk: a strip of 14 frames, 1.67 s a cycle
    introHero = { x: hx0, y: hy0, s: 2.3 };
    if (um && st && walking) { const f = Math.floor((clock - sc.t0) / 1.67 * 14) % 14; ctx.drawImage(st, f * fw, 0, fw, st.naturalHeight, hx0 - UNC_H * fw / st.naturalHeight / 2, 410 + p.h / 2 - UNC_H, UNC_H * fw / st.naturalHeight, UNC_H); }
    else if (um) drawUnc(um, hx0, hy0 + p.h / 2); else drawPlayer(hx0, hy0, 2.3, 0, SKINS[skin], walking ? 'walk' : 'idle');
  }
  function drawGameFeed(sc, a) { // after the capture the stream shows gameplay: World 1's rooftops, unc drops in as a stick figure, and the stage acts out what the narrator says
    ctx.save(); ctx.globalAlpha = a;
    const X0 = VX0(), Y0 = VY0(), Y1 = Math.max(H, VY1()), FY = 440, i = sc.i, lt = sc.t || 0, AW = MAIN_W - X0;
    if (bgLayer) { const k2 = Math.max(AW / W, (Y1 - Y0) / H); ctx.drawImage(bgLayer, X0 + (AW - W * k2) / 2, Y0 + (Y1 - Y0 - H * k2) / 2, W * k2, H * k2); if (bgNear) ctx.drawImage(bgNear, 0, 0, bgNear.width / 2, bgNear.height, X0, FY - bgNear.height / kb * 0.62, AW, bgNear.height / kb); }
    else { const bg = ctx.createLinearGradient(0, 64, 0, 656); bg.addColorStop(0, '#141a2c'); bg.addColorStop(1, '#0a0b12'); ctx.fillStyle = bg; ctx.fillRect(X0, Y0, AW, Y1 - Y0); }
    const gp = groundPaint(ctx); ctx.fillStyle = gp || '#343944'; ctx.fillRect(X0, FY, AW, Y1 - FY); // the game's own roof tiles
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(X0, FY, AW, 6); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(X0, FY, AW, 2);
    if (spikeSprite) for (let q = 0; q < 2; q++) ctx.drawImage(spikeSprite, 520 + q * 40, 400, 40, 40);
    // the exit: a lit door, its sign not sure of itself
    const px = 780; ctx.fillStyle = 'rgba(255,215,106,0.16)'; ctx.beginPath(); ctx.ellipse(px, FY - 30, 70, 50, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2233'; rr(ctx, px - 22, FY - 66, 44, 66, 5); ctx.fill(); ctx.fillStyle = '#ffd76a'; rr(ctx, px - 16, FY - 60, 32, 60, 4); ctx.fill(); ctx.fillStyle = '#c79f00'; ctx.beginPath(); ctx.arc(px + 9, FY - 30, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = Math.sin(clock * 5) > -0.6 ? '#ffd76a' : 'rgba(255,215,106,0.3)'; ctx.fillText('EXIT?', px, FY - 78);
    // "this game is fair. no cap.": a spike answers him
    if (i >= 16) { const u = i === 16 ? EASE_OUT(clamp((lt - 0.5) / 0.16, 0, 1)) : 1; if (i === 16 && u > 0 && !sc.spk) { sc.spk = 1; sfx.shink(); } if (spikeSprite && u > 0) { ctx.save(); ctx.beginPath(); ctx.rect(360, FY - 44, 44, 44); ctx.clip(); ctx.drawImage(spikeSprite, 362, FY - 40 * u, 40, 40); ctx.restore(); } }
    // unc falls out of the sky into the level: a man went into the beam, a stick figure lands
    const dt0 = clock - sc.cap - 1.5, fu = clamp(dt0 / 0.5, 0, 1), hy = dt0 < 0 ? -200 : -70 + (418 + 70) * fu * fu;
    if (fu >= 1 && !sc.landed) { sc.landed = 1; burst(300, FY, 16, ['#f4f1ea', '#9aa0aa', '#f2c400']); sfx.land(); if (!REDUCE) shake = Math.max(shake, 0.3); }
    const sq = fu >= 1 ? Math.max(0, 0.18 - (dt0 - 0.5)) / 0.18 * 0.22 : 0, look = i === 12 && lt > 0.6 && lt < 3.4 ? (Math.floor(lt * 2.2) % 2 ? -1 : 1) : 1;
    introHero = { x: 300, y: hy, s: 1.6 };
    if (dt0 > 0) { ctx.save(); ctx.translate(300, hy); ctx.scale(look * (1 + sq), 1 - sq); if (i === 12 && !REDUCE) ctx.rotate(Math.sin(clock * 30) * 0.03); drawPlayer(0, 0, 1.6, 0, SKINS[skin], 'idle'); ctx.restore(); }
    if (i === 12 && lt > 0.4) { ctx.font = `400 ${44 + Math.sin(clock * 8) * 3}px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd76a'; ctx.fillText('?!', 336, 316); }
    // "last time someone said trust me i bought crypto. at the top."
    if (i === 14) { const u = EASE_OUT(clamp((lt - 0.8) / 0.35, 0, 1)), x0 = 380, y0 = 268, w = 170, h = 92; ctx.save(); ctx.globalAlpha = a * u; ctx.translate(0, (1 - u) * 16);
      rr(ctx, x0, y0, w, h, 10); ctx.fillStyle = 'rgba(10,10,16,0.82)'; ctx.fill(); ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#ff6a6a'; ctx.fillText('UNC COIN  −94%', x0 + 10, y0 + 16);
      const pts = [0.2, 0.05, 0.12, 0.45, 0.4, 0.7, 0.66, 0.95], prog = clamp((lt - 0.9) / 1.2, 0, 1) * (pts.length - 1); ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 3; ctx.beginPath();
      for (let q = 0; q <= prog; q++) { const xx = x0 + 12 + q * (w - 24) / (pts.length - 1), yy = y0 + 28 + pts[q] * (h - 40); q ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); ctx.restore(); }
    // "five worlds" and "clear all 5": the five worlds fly in, the first one lit
    if (i === 13 || i === 22) for (let n = 0; n < 5; n++) {
      const u = EASE_OUT(clamp((lt - 0.3 - n * 0.12) / 0.45, 0, 1)); if (u <= 0) continue; const cw = 140, ch = 74, x = 64 + n * (cw + 12), y = 252 + (1 - u) * 40, im = painted('sky_w' + (n + 1));
      ctx.save(); ctx.globalAlpha = a * u; rr(ctx, x, y, cw, ch, 9); ctx.save(); ctx.clip();
      if (im && im.complete && im.naturalWidth) { const k3 = Math.max(cw / im.naturalWidth, ch / im.naturalHeight); ctx.drawImage(im, x + (cw - im.naturalWidth * k3) / 2, y + (ch - im.naturalHeight * k3) / 2, im.naturalWidth * k3, im.naturalHeight * k3); } else { ctx.fillStyle = '#2e2547'; ctx.fillRect(x, y, cw, ch); }
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y + ch - 24, cw, 24); ctx.restore();
      rr(ctx, x, y, cw, ch, 9); ctx.lineWidth = 3; ctx.strokeStyle = n === 0 ? '#f2c400' : '#15161c'; ctx.stroke();
      ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#f4f1ea'; ctx.fillText(`${n + 1} · ${WORLDS[n].name}`, x + cw / 2, y + ch - 12); ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.03)'; for (let y = 64; y < 656; y += 4) ctx.fillRect(0, y, MAIN_W, 1); // capture-card scanlines
    ctx.restore(); introWin = { x: MAIN_W / 2, y: 360, w: MAIN_W, h: 592 };
  }
  function drawStreamHud(sc) { // LIVE badge, uptime, viewers; the stream title along the bottom
    const u = enter(sc.live, 0.4), up = Math.floor((clock - sc.live) + (sc.upBase || 132)), hh = String(Math.floor(up / 3600)).padStart(2, '0'), mm = String(Math.floor(up / 60) % 60).padStart(2, '0'), ss = String(up % 60).padStart(2, '0'), vw = sc.viewers !== undefined ? fmtView(sc.viewers) : sc.cap && clock - sc.cap > 1 ? 4 : 3;
    ctx.save(); ctx.globalAlpha = u; ctx.translate(0, (1 - u) * -16);
    rr(ctx, 20, 76, 62, 26, 6); ctx.fillStyle = '#e0312f'; ctx.fill(); ctx.fillStyle = Math.floor(clock * 2) % 2 ? '#fff' : 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(34, 89, 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('LIVE', 43, 90);
    ctx.font = `800 14px ${FONT}`; const hudT = `${hh}:${mm}:${ss}  ·  👁 ${vw}`, hw = ctx.measureText(hudT).width + 22; rr(ctx, 90, 76, Math.max(132, hw), 26, 6); ctx.fillStyle = 'rgba(10,10,16,0.75)'; ctx.fill(); ctx.fillStyle = '#e8e8ee'; ctx.fillText(hudT, 100, 90);
    ctx.restore();
  }
  function drawStreamTitle(sc) {
    if (!sc.live) return; const u = enter(sc.live, 0.4), game = sc.id === 'end' || (sc.cap && clock - sc.cap > 1.4);
    ctx.save(); ctx.globalAlpha = u; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `800 15px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(sc.id === 'end' ? (sc.swap ? 'narr8r plays his own game (he trusted me) 💀' : sc.esc ? 'HE ESCAPED THE GAME?? (not clickbait)' : 'unc vs my game (he trusted me) 💀') : game ? 'unc vs my game (he trusted me) 💀' : '2am stream, nobody is here lol', 24, 24);
    ctx.font = `700 12px ${FONT}`; ctx.fillStyle = game ? '#ff6a6a' : 'rgba(170,140,255,0.9)'; ctx.fillText(sc.id === 'end' ? (sc.swap ? `unc_irl · ${BRAND.name.toUpperCase()}` : `${BRAND.name.toUpperCase()} · final level`) : game ? `${BRAND.name.toUpperCase()} · just started` : 'Just Chatting', 24, 45);
    ctx.restore();
  }
  function drawFacecam(sc, cap, e, hx0, hy0) { // the streamer's webcam
    const u = enter(sc.live, 0.5), x = MAIN_W - 300 + (1 - u) * 340, y = 84, w = 280, h = 168;
    ctx.save(); rr(ctx, x, y, w, h, 14); ctx.fillStyle = '#120f1c'; ctx.fill(); ctx.save(); rr(ctx, x, y, w, h, 14); ctx.clip();
    const sw = sc.swap ? clock - sc.swap : -1, uim = painted('unc_cam');
    const cover = (im, bob) => { const k2 = Math.max(w / im.naturalWidth, h / im.naturalHeight) * (1 + bob); ctx.drawImage(im, x + (w - im.naturalWidth * k2) / 2, y + (h - im.naturalHeight * k2) / 2, im.naturalWidth * k2, im.naturalHeight * k2); };
    if (sw < 0.12) drawNarrFeed(x, y, w, h);
    else if (sw < 1.2) { for (let q = 0; q < 140; q++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.45})`; ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 3, 2); } } // he got yanked out
    else if (uim) cover(uim, 0); else drawPlayer(x + w / 2, y + 205, 3.6, 0, SKINS[skin], 'idle'); // unc's webcam now: back home, a person again, at dawn
    ctx.restore(); rr(ctx, x, y, w, h, 14); ctx.strokeStyle = sw >= 1.2 ? '#f2c400' : '#e0312f'; ctx.lineWidth = 3; ctx.stroke();
    const his = sw < 1.2; rr(ctx, x + 10, y + h - 34, his ? 150 : 76, 26, 8); ctx.fillStyle = 'rgba(10,10,16,0.82)'; ctx.fill(); if (his) drawNarrFace(x + 26, y + h - 20, 0.5); // his channel's logo is a devil: the one he turns into
    ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f4f1ea'; ctx.fillText(his ? 'lowkey_narr8r' : 'unc_irl', x + (his ? 46 : 20), y + h - 21);
    ctx.restore();
  }
  function drawChatPanel(sc) { // a real stream chat down the right side: three viewers, a lot of opinions
    const u = enter(sc.live, 0.45), x = MAIN_W + (1 - u) * 340, y = 64, w = Math.max(W, VX1()) - MAIN_W, h = 592;
    ctx.save(); ctx.fillStyle = 'rgba(14,12,22,0.94)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = 'rgba(145,70,255,0.9)'; ctx.fillRect(x, y, 3, h);
    ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText('STREAM CHAT', x + 18, y + 22);
    ctx.textAlign = 'right'; ctx.fillText(`👁 ${sc.viewers !== undefined ? fmtView(sc.viewers) : sc.cap && clock - sc.cap > 1 ? 4 : 3}`, x + w - 16, y + 22); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x + 12, y + 40, w - 24, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y + 44, w, h - 50); ctx.clip();
    const shown = sc.chat.filter(c => clock >= c.at); let cy = y + h - 22;
    for (let q = shown.length - 1; q >= 0 && cy > y + 50; q--) {
      const c = shown[q], m = enter(c.at, 0.22), col = c.u === 'mom' ? '#ff7ab8' : c.col || (c.u === 'bot1' ? '#3ef2ff' : '#9be36b');
      ctx.font = `600 16px ${FONT}`; const lines = wrap(`${c.u}: ${c.m}`, w - 64), hgt = lines.length * 22;
      const yy = cy - hgt + (1 - m) * 12; ctx.globalAlpha = m; ctx.textAlign = 'left';
      if (c.u === 'mom') { ctx.fillStyle = 'rgba(255,122,184,0.08)'; ctx.fillRect(x + 8, yy - 4, w - 16, hgt + 6); }
      rr(ctx, x + 16, yy + 3, 16, 16, 4); ctx.fillStyle = col; ctx.fill(); ctx.fillStyle = '#111'; ctx.font = `900 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(c.u === 'mom' ? '♥' : c.u.startsWith('bot') ? 'B' : c.u.replace(/[^a-z]/gi, '')[0].toUpperCase(), x + 24, yy + 12);
      ctx.textAlign = 'left'; ctx.font = `600 16px ${FONT}`;
      lines.forEach((ln, k) => { const lx = x + 40, ly = yy + 11 + k * 22;
        if (k === 0) { const nm = `${c.u}:`; ctx.font = `800 16px ${FONT}`; ctx.fillStyle = col; ctx.fillText(nm, lx, ly); const nw = ctx.measureText(nm + ' ').width; ctx.font = `600 16px ${FONT}`; ctx.fillStyle = '#ecebf2'; ctx.fillText(ln.slice(nm.length + 1), lx + nw, ly); }
        else { ctx.fillStyle = '#ecebf2'; ctx.fillText(ln, lx, ly); } });
      cy -= hgt + 10;
    }
    ctx.restore(); ctx.globalAlpha = 1;
    const fadeTop = ctx.createLinearGradient(0, y + 44, 0, y + 90); fadeTop.addColorStop(0, 'rgba(14,12,22,1)'); fadeTop.addColorStop(1, 'rgba(14,12,22,0)'); ctx.fillStyle = fadeTop; ctx.fillRect(x + 3, y + 44, w - 3, 46); // older messages scroll away
    ctx.restore();
  }
  // His webcam comes back as the whole wall. On 'i am the level now' the plastic horns turn real, the screen breaks, and the devil climbs out of it.
  function drawEnterFeed(sc) {
    const g = sc.grow ? clock - sc.grow : -1, k2 = Math.max(0.02, sc.head / 3.4), hx = W / 2, hy = 262, w = 620 * k2, h = 349 * k2, broke = g >= GROW_AT, u = g - GROW_AT;
    const glow = broke ? 340 * EASE_OUT(clamp(u / 0.4, 0, 1)) : w * 0.7; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = broke ? 0.9 : 0.45 + 0.35 * clamp(g / GROW_AT, 0, 1); ctx.drawImage(glowRed, hx - glow, hy - glow, glow * 2, glow * 2); ctx.restore();
    if (!broke) {
      const q = clamp(g / GROW_AT, 0, 1), jit = REDUCE ? 0 : (sc.glitch > 0 ? 14 : q * q * 10);
      ctx.save(); ctx.translate(hx + (Math.random() - 0.5) * jit, hy + (Math.random() - 0.5) * jit); ctx.scale(1 + q * 0.06, 1 + q * 0.06);
      ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 16); ctx.clip(); ctx.save(); ctx.scale(1 + q * 0.25, 1 + q * 0.25); drawNarrFeed(-w / 2, -h / 2, w, h); ctx.restore();
      drawStatic(-w / 2, -h / 2, w, h, sc.glitch > 0 ? 0.55 : 0.1); ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = -h / 2; y < h / 2; y += 5) ctx.fillRect(-w / 2, y, w, 1.5);
      if (q > 0) { ctx.fillStyle = `rgba(224,20,30,${0.28 * q})`; ctx.fillRect(-w / 2, -h / 2, w, h); }
      if (g > 1) { ctx.strokeStyle = 'rgba(255,240,240,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); const c = clamp((g - 1) / (GROW_AT - 1), 0, 1); for (let n = 0; n < 11; n++) { const a = n * 0.571 + 0.2, L2 = 380 * c; ctx.moveTo(0, -10); ctx.lineTo(Math.cos(a) * L2 * 0.45 + 9, -10 + Math.sin(a) * L2 * 0.45 - 6); ctx.lineTo(Math.cos(a + 0.12) * L2, -10 + Math.sin(a + 0.12) * L2); } ctx.stroke(); }
      ctx.restore(); rr(ctx, -w / 2, -h / 2, w, h, 16); ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 4; ctx.stroke();
      if (k2 > 0.8) { rr(ctx, -w / 2 + 14, h / 2 - 44, 168, 30, 8); ctx.fillStyle = 'rgba(10,10,16,0.82)'; ctx.fill(); drawNarrFace(-w / 2 + 34, h / 2 - 28, 0.58); ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f4f1ea'; ctx.fillText('lowkey_narr8r', -w / 2 + 56, h / 2 - 28); }
      ctx.restore(); return;
    }
    if (!sc.broke) { sc.broke = 1; sfx.slam(); sfx.static(); shake = 1; flash = 0.8; flashCol = '224,49,47'; buzz(120); }
    const dv = painted('narr_devil'); // the pieces of the screen
    if (dv && u < 1.2 && !REDUCE) for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
      const cw = 620 / 8, ch = 349 / 5, x0 = (c + 0.5) * cw - 310, y0 = (r + 0.5) * ch - 174, n = hash(r, c, 7), sp = 1 + (n % 100) / 70;
      ctx.save(); ctx.globalAlpha = 1 - u / 1.2; ctx.translate(hx + x0 * (1 + u * 2.6 * sp), hy + y0 * (1 + u * 2.2 * sp) + 520 * u * u); ctx.rotate(((n >> 4) % 10 - 5) * u); ctx.drawImage(dv, c * dv.naturalWidth / 8, r * dv.naturalHeight / 5, dv.naturalWidth / 8, dv.naturalHeight / 5, -cw / 2, -ch / 2, cw, ch); ctx.restore();
    }
    const e = clamp(u / 0.5, 0, 1); drawNarrFace(hx, hy + Math.sin(clock * 1.6) * 6, 1 + 6 * (EASE_OUT(e) + 0.18 * Math.sin(e * Math.PI)));
  }
  function drawScene() {
    const sc = scene; if (!sc) return; const l = sc.lines[sc.i], t = stateT;
    const stage = sc.id === 'intro' || sc.id === 'end';
    ctx.fillStyle = `rgba(4,3,10,${Math.min(stage ? 0.35 : 0.78, t * 2)})`; ctx.fillRect(VX0(), VY0(), VX1() - VX0(), VY1() - VY0());
    if (sc.id === 'intro') drawIntroStage(sc); else if (sc.id === 'end') drawEndStage(sc);
    if (sc.id === 'enter' && sc.head > 0.02) drawEnterFeed(sc);
    if (sc.id === 'gone') { // a dead feed where the narrator used to be
      const x = W / 2 - 150, y = 110, w = 300, h = 190;
      rr(ctx, x, y, w, h, 14); ctx.fillStyle = '#0b0b10'; ctx.fill(); ctx.save(); rr(ctx, x, y, w, h, 14); ctx.clip();
      for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`; ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 2, 2); }
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x, y + ((clock * 90) % h), w, 14); ctx.restore();
      ctx.font = `400 40px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(244,241,234,0.85)'; ctx.fillText('NO SIGNAL', W / 2, y + h / 2);
      ctx.font = `800 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.4)'; ctx.fillText('0 VIEWERS · LIVE ENDED', W / 2, y + h - 18);
    }
    // cinematic bars
    const bar = 64 * Math.min(1, t * 3); ctx.fillStyle = '#000'; ctx.fillRect(VX0(), VY0(), VX1() - VX0(), bar - VY0()); ctx.fillRect(VX0(), H - bar, VX1() - VX0(), VY1() - H + bar); // bars reach the screen edges
    const txt = l.t.slice(0, Math.floor(sc.shown)), done = sc.shown >= l.t.length;
    if (l.who === 'sys') {
      const jx = sc.glitch > 0 ? (Math.random() - 0.5) * 10 : 0;
      const cxs = stage ? MAIN_W / 2 : W / 2, maxW = (stage ? MAIN_W : W) - 80; let fs = 56; ctx.font = `400 ${fs}px ${DISPLAY}`; while (fs > 30 && ctx.measureText(l.t).width > maxW) { fs -= 2; ctx.font = `400 ${fs}px ${DISPLAY}`; } // long system lines shrink to fit
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(62,242,255,0.5)'; ctx.fillText(txt, cxs + jx - 3, 560); ctx.fillStyle = 'rgba(255,40,60,0.5)'; ctx.fillText(txt, cxs + jx + 3, 560);
      ctx.fillStyle = '#f4f1ea'; ctx.fillText(txt, cxs + jx, 560);
    } else { // the dialogue box: YOU on the left, the narrator on the right
      const mc = l.who === 'mc', bx = stage ? 24 : 150, by = 470, bw = stage ? MAIN_W - 48 : W - 300, bh = 130;
      rr(ctx, bx, by, bw, bh, 18); ctx.fillStyle = 'rgba(14,15,22,0.94)'; ctx.fill(); ctx.strokeStyle = mc ? '#f2c400' : '#e0312f'; ctx.lineWidth = 2.5; ctx.stroke();
      const px = mc ? bx + 18 : bx + bw - 118;
      ctx.save(); rr(ctx, px, by + 15, 100, 100, 14); ctx.clip(); ctx.fillStyle = mc ? '#1d1f29' : '#1d1726'; ctx.fillRect(px, by + 15, 100, 100);
      const hu = mc && scene && ((scene.id === 'intro' && !scene.cap) || (scene.id === 'end' && scene.esc)) && painted('unc_idle'); // still human: before the beam, and after he escapes
      if (hu) { const k2 = 100 / (0.32 * hu.naturalHeight); ctx.drawImage(hu, px + 50 - 0.52 * hu.naturalWidth * k2, by + 65 - 0.17 * hu.naturalHeight * k2, hu.naturalWidth * k2, hu.naturalHeight * k2); }
      else if (mc) drawPlayer(px + 50, by + 80, 1.6, 0, SKINS[skin], 'idle'); ctx.restore();
      if (!mc && sc.swap && clock - sc.swap > 0.9) drawNarrFace(px + 50, by + 70, 1.75); // he is in the game now: no camera, only the devil
      else if (!mc) drawNarrCam(px, by + 15, 100);
      rr(ctx, px, by + 15, 100, 100, 14); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.2; ctx.stroke();
      const tag = mc ? 'YOU' : 'NARRATOR'; ctx.font = `400 22px ${DISPLAY}`; const tw = ctx.measureText(tag).width + 24, tx0 = mc ? bx + 18 : bx + bw - 18 - tw;
      rr(ctx, tx0, by - 16, tw, 30, 8); ctx.fillStyle = mc ? '#f2c400' : '#e0312f'; ctx.fill(); ctx.fillStyle = mc ? '#111' : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, tx0 + tw / 2, by);
      ctx.font = `700 27px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.textAlign = 'left'; const tx = mc ? bx + 140 : bx + 30, maxW = bw - 170;
      wrap(txt, maxW).slice(0, 2).forEach((ln, k) => ctx.fillText(ln, tx, by + 50 + k * 36));
      if (done && Math.floor(clock * 2.5) % 2) { ctx.fillStyle = mc ? '#f2c400' : '#e0312f'; ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText('▼', mc ? bx + bw - 22 : bx + bw - 136, by + bh - 18); }
    }
    if (sc.glitch > 0) { for (let i = 0; i < 9; i++) { const y = Math.random() * H; ctx.fillStyle = Math.random() < 0.5 ? 'rgba(62,242,255,0.18)' : 'rgba(255,40,60,0.18)'; ctx.fillRect(0, y, W, 4 + Math.random() * 14); } }
    if (sc.id === 'intro') drawIntroCard(sc);
    if (stage) drawStreamTitle(sc);
    if (sc.id === 'end' && sc.crt) { const k2 = Math.max(0.004, 1 - sc.crt * 2.4), bh2 = H * k2; ctx.fillStyle = '#000'; ctx.fillRect(VX0(), VY0(), VX1() - VX0(), (H - bh2) / 2 - VY0()); ctx.fillRect(VX0(), (H + bh2) / 2, VX1() - VX0(), VY1() - (H + bh2) / 2); if (k2 < 0.05) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(W / 2 - 300 * (1 - sc.crt), H / 2 - 1, 600 * (1 - sc.crt), 2); } } // the whole stream switches off like an old TV
    if (sc.skip) { if (stage) button(W - 150, 12, 132, 40, 'SKIP ▶▶', () => endScene(), false); else button(W - 170, 78, 130, 40, 'SKIP ▶▶', () => endScene(), false); }
  }
  // Menace's narrator is terrified of you: a panicked hello on every world start, a yelp when FEAR saves you, hype when you clear
  const MENACE_HI = [
    "oh no. it's you. ok. ok. i'll be nice. customer service voice on.", "menace detected. the traps asked for a day off. i said no. i'm scared.",
    "hi bestie!! love the fit!! please don't look at the camera.", "chat keeps typing: he is cooked. chat means me.",
    "i had tips prepared. then i saw you. no tips. just fear.",
  ];
  const BOSS_WORDS = ['skill issue', 'trust me', 'cope', 'ratio', 'sit down', 'no cap', 'cooked', 'mid', 'L', 'bye'];
  const MENACE_YELP = ["AH. it flinched. it's scared of you too.", "the trap blinked first. respect.", "they slow down for you. honestly same.", "that trap just saw your face and panicked."];
  const MENACE_WIN = ["W. absolute menace. i'm not crying, you are.", "that door opened out of respect.", "clean. i'll tell the traps you were nice to them.", "certified menace behaviour. please leave."];
  let yelpT = -99;
  // Read the level and tell the truth about 1–2 things: fake floor tiles, a camera, an icicle, a cannon rhythm, a belt into something, lava, spikes, a fake exit.
  function menaceWarnings(all) {
    const out = [];
    for (let y = 0; y < ROWS && out.length < 4; y++) for (let x = 0; x < COLS && out.length < 4; x++) { const c = grid[y][x]; if ((c === 'F' || c === 'C') && !out.some(o => o.k === 'floor')) out.push({ k: 'floor', t: 'Real talk: some floor ahead is fake. It breaks. Jump it.' }); if (c === '~' && !out.some(o => o.k === 'lava')) out.push({ k: 'lava', t: 'Lava down there. It is real. I checked. (Actually checked.)' }); if (c === 'w' && !out.some(o => o.k === 'win')) out.push({ k: 'win', t: 'The glass panes only hold you while they glow. Count the blink.' }); }
    for (const h of hazards) {
      if (h.type === 'cam' && !out.some(o => o.k === 'cam')) out.push({ k: 'cam', t: 'Camera ahead. The beam stops at blocks. Hide under one, then go.' });
      if (h.type === 'drop' && !out.some(o => o.k === 'drop')) out.push({ k: 'drop', t: 'Icicle ahead. Do NOT stop under it. Run, it misses.' });
      if (h.type === 'cannon' && !out.some(o => o.k === 'cannon')) out.push({ k: 'cannon', t: `Cannon fires every ${(h.every || 1.5).toFixed(1)}s at head height. Stay low, jump between shots.` });
      if (h.type === 'ball' && !out.some(o => o.k === 'ball')) out.push({ k: 'ball', t: 'Ball is on a metronome. Wait for the far swing, then commit.' });
      if (h.type === 'flag' && !out.some(o => o.k === 'flag')) out.push({ k: 'flag', t: 'That checkpoint flag is a liar. Walk past it. Never stop on it.' });
      const tip = { button: 'Buttons. Whatever he says about one, the opposite is closer to the truth.', tele: 'Teleport pads. One leads to a fake door. And jump the pad in the last room.', roll: 'The balls roll on a rhythm. Hop them, or wait one out.', wall: 'Spike walls: look at the gap, not at him. High gap, jump. Low gap, stay down.', door: 'The door runs when you get close. If it ends up over a pit, jump into it.' }[h.type] || (h.pop && h.lethal ? 'Those spikes sit on a spring. They lunge once, then sleep. Bait them, wait, go.' : '');
      if (tip && !out.some(o => o.k === h.type)) out.push({ k: h.type, t: tip });
    }
    if (portals.some(q => q.fake) && !out.some(o => o.k === 'fake')) out.push({ k: 'fake', t: 'One of the doors is fake. The real one is usually further than you want.' });
    if (portals.some(q => q.troll) && !out.some(o => o.k === 'troll')) out.push({ k: 'troll', t: 'The exit will move when you touch it. Be ready to go back.' });
    if (all) return out;
    const n = Math.min(out.length, 1 + (hash(playerSeed, li, 7) % 2)); // 1 or 2 warnings, fixed per player and sublevel
    return out.slice(0, n).map(o => o.t);
  }
  // what killed you gets its own line (used on the first and every third death to that cause; generic taunts otherwise)
  const CAUSE = {
    boss: ['caught. by me. personally.', 'that was not a trap. that was me.', 'i am the level. the level got you.'],
    bubble: ['words hurt. literally.', 'you got talked down to. physically.', 'that was a strongly worded message.'],
    pit: ['gravity remains undefeated.', 'the hole was right there. in the open. labelled.', 'you walked off like it was a choice. it was.'],
    bounce: ['the ball bounces. you do not. noted.', 'footballed. ratio.', 'it went up. you went under it. at the wrong time.'],
    notif: ['killed by a notification. most relatable death in the game.', 'should have muted the group chat.', 'low ones you jump. high ones you walk under.'],
    fire: ['the vent smoked first. you read it as decor.', 'medium rare. the smoke was the warning.', 'a flame on a timer. a timer, unc.'],
    echo: ['you stopped. you caught up with you.', 'killed by your own past. relatable.', 'your shadow had one job. you gave it the chance.'],
    lava: ['lava is not a vibe. it is a temperature.', 'crispy. extra crispy.', 'you tested the lava. the lava passed.'],
    spikes: ['the spikes were not hiding. you were just not looking.', 'pointy things point. that is the whole bit.', 'spikes: stationary. you: not.'],
    saw: ['the saw has a schedule. you did not read it.', 'circular. predictable. still got you.', 'saw said hi. you said bye.'],
    ball: ['the ball swings on a clock. you swung on vibes.', 'wrecking ball did what it says on the tin.', 'it was literally going back and forth.'],
    cannon: ['the cannon has a rhythm. you had a guess.', 'cannon fodder. it is literally in the name.', 'you dodged nothing. impressive.'],
    laser: ['the wall of red was not a suggestion.', 'outrun by a laser. it was not even sprinting.', 'should have moved on the first flicker.'],
    riser: ['the acid was patient. you were not fast.', 'drowned in a liquid that was clearly rising.', 'the floor is lava, remix: the floor is acid.'],
    cam: ['caught on camera. literally.', 'the beam stops at blocks. you stopped in the beam.', 'smile for the camera. no. not like that.'],
    drop: ['you stopped under an icicle. a dripping icicle.', 'the ice drips before it drops. that was the tell.', 'icicle: 1. standing still: 0.'],
    crusher: ['the ceiling came down. you stayed. bold.', 'crushed. flatter than your 401k.', 'you heard the slam coming. you stayed.'],
    block: ['the ad blocked you. that is its whole job.', 'you got crushed by a popup. frame it.', 'skip ad in 5. you lasted 2.'],
    fake: ['that door was so fake it had a LinkedIn.', 'the real one is further. it always is.', 'fake exit. real death. classic.'],
  };
  // The title dares you to leave (reverse psychology: the ego does the rest).
  const DARES = [
    ['FOR STRONG HEARTS ONLY.', 'if you quit things early, close this now. nobody will know. except me.'],
    ["BET YOU CAN'T BEAT WORLD 1.", "the narrator lies. the floor lies. you'll rage-quit, then come back in 10 seconds."],
    ['MOST PEOPLE QUIT AT LEVEL 3.', 'you are probably most people. that is fine. the exit is the home button.'],
    ['DO NOT PLAY THIS.', 'it was made for people who finish things. be honest with yourself.'],
    ['THIS GAME IS NOT FOR YOU.', 'prove me wrong or uninstall. both are valid. one is easier.'],
    ['YOU WILL NOT FINISH THIS.', 'nobody has to know you tried. go on. leave.'],
  ];
  // And he has a word for the count of deaths (all of them, ever).
  const MILE = {
    10: 'ten deaths. this is the free trial of suffering. the full version is longer.',
    25: '25 deaths. thinking of leaving? i would not blame you. most people do, right about now.',
    50: '50. ok. some willpower. but this is where sensible people stop. be sensible.',
    75: '75. damn. still here. but this has to be it. right? …right?',
    100: '100 deaths. you are not brave. you are just too stubborn to stop. respect. sort of.',
    150: '150. i have run out of ways to ask you to leave.',
    200: '200. at this point the game is playing you. it is winning.',
    300: '300. tell your family you are fine. they are asking in chat.',
    500: '500 deaths. fine. you live here now. rent is due on the first.',
    1000: 'one thousand. i was wrong about you. do not tell chat i said that.',
  };
  const causeCount = {}; let lastCause = 'skill';
  const CAUSE_NAME = { bounce: 'a football', notif: 'a notification', fire: 'fire vent', echo: 'your own shadow', bubble: 'words', boss: 'him. personally.', pit: 'fell in a hole', lava: 'lava', spikes: 'spikes', saw: 'the saw', ball: 'wrecking ball', cannon: 'cannonball', laser: 'the laser', riser: 'acid', cam: 'security camera', drop: 'icicle', crusher: 'crusher', block: 'a popup', fake: 'a fake exit', skill: 'skill issue' };
  const TAUNTS = [
    'that was an unc moment. respectfully.', 'caught in 4k. chat clipped it already.', "it's giving lag. it was not lag.", 'cooked. medium rare.', 'bro thought he was him.',
    'the level said "bet".', 'npc behaviour, respectfully.', 'lowkey tragic. highkey funny.', 'delulu was the solulu. until it wasn\'t.', 'main character? nah. side quest.',
    'you chose that. with your whole chest.', 'the level took your aura. no refunds.', 'lock in, unc. or don\'t. my mom is watching either way.', 'mid jump. mid life.', "unc jumped like it's 2009. it is not 2009.",
    'you fumbled a straight line.', 'rizzless. aura-less. lifeless.', 'crying is free. aura is not.', 'clip it. post it. get ratioed.',
    'that jump had a millennial pause in it.', 'your thumbs filed a complaint.', 'even the NPC is embarrassed for you.', 'that jump was a cry for help.', 'gravity: 1. you: still 0.', 'the traps are getting bored of you.', 'skill issue is now a medical term.', 'your ancestors watched that. they logged off.', 'bro got cooked by a free flash game.', 'your back made the noise again. chat heard it.',
  ];
  // In-game props only: styled as game cards, never as OS/system dialogs (store policy).
  const POPUPS = {
    ad: { w: 360, h: 120, title: 'Sponsored', body: 'New traps near you. Tap to die.', foot: 'SKIP AD IN 5 · fake ad, real block' },
    rate: { w: 300, h: 90, title: 'Rate this trap?', body: '★★★★★', foot: 'the stars are also a trap' },
    battery: { w: 260, h: 70, title: '⚡ 1% aura', body: 'Low Aura Mode on', foot: '' },
    easy: { w: 330, h: 104, title: 'EASY MODE unlocked', body: 'TAP TO ENABLE', foot: 'tapping does nothing. enabling does nothing.' },
  };
  // Stick-figure skins: ink = line colour, head = head fill, acc = accessory, extra = outfit detail.
  // Five skins; the first two are reachable with starter aura, the last is the grind.
  // Six skins, six tiers. price / tier / blurb (3 lines, each fits the card) / fx = the in-game cosmetic the skin brings.
  // Perks (campaign only), one per skin, stronger up the price ladder:
  //   Sigma LOCK IN (grazes miss after 5 deaths on a level) < Delulu MANIFEST (every 10 deaths, a level-3+ death costs one
  //   level) < Rizz CHARM (chasers start 0.5 s late, cannons 1.2× slower) < GOAT HALO (one save every world run) <
  //   Menace FEAR + TERROR (every trap and projectile 20% slower, plus one save every world run).
  //   rank = the meter on the shop card. Looks-only skins (Classic, NPC, Ohio) have no perks.
  // perk lines: [one sentence, shown on the level card] | [detail].
  const SKINS = {
    classic: { pop: '#ffe14d', tie: 'NO GIMMICK: the default. the narrator respects it. a little.', name: 'Classic', price: 0, tier: 'DEFAULT', tierCol: '#9aa0aa', ink: '#15161c', head: '#f3e6d3', face: '#15161c', scarf: '#19c3b1', fx: '',
      blurb: 'The OG. No drip, pure skill.|Respect the default. It has seen|things. Mostly spikes.', effect: 'classic motion trail. nothing else.' },
    npc: { pop: '#ffffff', tie: 'BACKGROUND CHARACTER: your World 5 replay can barely find him. it starts 0.4 s late.', name: 'NPC', price: 20, tier: 'NPC TIER', tierCol: '#8fa3c7', ink: '#6b7280', head: '#9ca3af', face: '#374151', blank: true, hood: '#4b5260', fx: 'npc',
      blurb: 'Grey. Blank. Feels nothing.|Walks into the saw. Relatable.|Head empty. No thoughts. Vibes.', effect: 'his route, dotted on the floor · "…" when he stands still' },
    ohio: { pop: '#b8ff2e', tie: 'ALREADY LAGGING: lag spikes do nothing to him. you cannot lag Ohio.', name: 'Ohio', price: 50, tier: 'MID', tierCol: '#8cf542', ink: '#0f2a0a', head: '#d4ff7a', face: '#0f2a0a', hoodie: '#39b54a', glitch: true, fx: 'ohio',
      blurb: 'Only in Ohio. Glitches on purpose.|Physics is a suggestion there.|Lime hoodie. Cursed energy.', effect: 'glitch jitter · lime and pink scan lines' },
    sigma: { pop: '#c9d1ff', tie: 'NO FEEDBACK: a rake cannot slap him back. he does not take feedback.', name: 'Sigma', price: 100, tier: 'GRINDSET', tierCol: '#c9ced6', ink: '#0b0b0f', head: '#e8d8c3', face: '#0b0b0f', acc: 'shades', suit: '#1a1a24', limb: '#77778c', fx: 'sigma',
      blurb: 'Shades on. Grindset on. Suit pressed.|No perk. He says he does not need one.|He is wrong, but he looks good.', effect: 'two silver pinstripes trail behind him' },
    delulu: { tieS: 'DELULU IS THE SOLULU: fans blow UP for her', pop: '#ff6ad5', tie: 'DELULU IS THE SOLULU: tower downdrafts blow UP for her. she manifested it.', name: 'Delulu', price: 200, tier: 'MANIFESTS', tierCol: '#ffa6e8', ink: '#5a2a66', head: '#fff0f7', face: '#5a2a66', hoodie: '#ff8fd8', acc: 'star', glow: 'pink', fx: 'delulu', perks: { star: 1 }, rank: 1,
      blurb: 'Pink hoodie. Star clip. Zero evidence.|She does not believe in pits. Once a|run, the pit agrees and gives her back.', effect: 'pink glow · pastel stars on every jump',
      perk: 'MANIFEST: once per world run, the first pit you fall into throws you back out.|The star on your head and the badge under the level number are lit while it is ready.' },
    grass: { tieS: 'HOME TURF: hidden rakes glow for him', pop: '#7dff5a', tie: 'HOME TURF: rakes hiding in the grass glow for him before he steps on one.', name: 'Touch Grass', price: 300, tier: 'LATE JUMP', tierCol: '#7bd04a', ink: '#14532d', head: '#f6e3c8', face: '#14532d', hoodie: '#3fa34d', limb: '#f6e3c8', acc: 'leaf', fx: 'grass', perks: { grass: 1 }, rank: 2,
      blurb: 'Went outside once. Came back calm.|Runs off a ledge and still jumps:|the air waits for him a moment longer.', effect: 'a leaf on his head · grass kicked up as he runs',
      perk: 'LATE JUMP: you can still jump for a moment after running off a ledge.|Half as long again as anyone else gets.' },
    rizz: { tieS: 'ON THE LIST: bouncers let him in', pop: '#3ee8ff', tie: 'ON THE LIST: bouncers lift the velvet rope and let him straight in.', name: 'Rizz', price: 500, tier: 'CHARMS TRAPS', tierCol: '#3ee0ff', ink: '#0e2a5a', head: '#f6d8c8', face: '#0e2a5a', acc: 'crown', hoodie: '#19c8ff', fx: 'rizz', perks: { charm: 1 }, rank: 3,
      blurb: 'Electric fit. Crown. Unspoken rizz.|Even the traps hesitate a beat|before they go for him. Just a beat.', effect: 'hearts float up when you chill',
      perk: 'CHARM: lasers and acid start half a second late, cannons fire slower.|Hearts and a timer ring show the traps hesitating.' },
    ghost: { tieS: 'SEES LIES: lying signs say LIE', pop: '#d9e2ff', tie: 'SEES LIES: lying JUMP HERE signs turn see-through, with LIE stamped on them.', name: 'Ghost', price: 750, tier: 'SEES LIES', tierCol: '#cfd3da', ink: '#2a3050', head: '#eef1ff', face: '#2a3050', hood: '#c9d2ff', limb: '#dfe4ff', glow: 'cyan', spirit: true, fx: 'ghost', perks: { ghost: 1 }, rank: 3,
      blurb: 'Died so often it stuck.|Fake portals, fake coins and ice that will|never fall look faint to him. Only to him.', effect: 'see-through · hovers · a pale trail',
      perk: 'SEES LIES: fake doors, trap buttons, fake coins and fake icicles get a 👻 stamp.|Icicles that really fall are stamped FALLS.' },
    goat: { tieS: 'GOAT: footballs bounce off him', pop: '#ffd23f', tie: 'GOAT: footballs bounce off him. they know who the GOAT is.', name: 'GOAT', price: 1000, tier: 'EXTRA LIFE', tierCol: '#f2c400', ink: '#e9eefc', head: '#ffffff', face: '#3d4a8a', acc: 'halo', glow: 'gold', chain: true, fx: 'goat', perks: { lives: 1 }, rank: 4,
      blurb: 'Touched grass. Came back with a halo.|The halo eats one hit per world run|so the GOAT never dies on the first mistake.', effect: 'gold light trail while you move',
      perk: 'HALO: one free hit every world run. Falls respawn you on the spot.|A save slows time for a beat. The halo dims once it is used.' },
    menace: { tieS: 'TERROR: your replay is scared of you', pop: '#ff2a6d', tie: 'TERROR: your World 5 replay is scared of you. it waits 0.8 s longer.', name: 'Menace', price: 2000, tier: 'TRAPS FEAR YOU', tierCol: '#ff3b1f', ink: '#1a0a0a', head: '#2a1414', face: '#ffb02e', hoodie: '#e3192b', limb: '#ff6040', acc: 'horns', glow: 'ember', fx: 'menace', perks: { fear: 1, terror: 1 }, rank: 5,
      blurb: 'Red hoodie. Little horns. Big problem.|Traps flinch and slow down near him.|The narrator stops insulting. Out of fear.', effect: 'fire trail · red glow · the narrator sweats',
      perk: 'FEAR + TERROR: all traps 20% slower; once a run, your killer dies of fright.|Fake doors and floors glitch red near you. The narrator is scared of you.' },
  };
  // per-skin voice: jump pitch/timbre and an extra death flourish (everything stays ≤ 0.1 gain)
  SKINS.npc.voice = { pitch: 0.8, wave: 'triangle' };
  SKINS.ohio.voice = { pitch: 1.1, wave: 'square', extra: () => tone(900, 300, 0.05, 'square', 0.02, 0.05), die: () => { for (let i = 0; i < 4; i++) tone(200 + Math.random() * 800, 100, 0.05, 'square', 0.03, i * 0.06); } };
  SKINS.sigma.voice = { pitch: 0.7, air: 900, die: () => tone(120, 40, 0.5, 'sine', 0.08) };
  SKINS.rizz.voice = { pitch: 1.15, die: () => [880, 1100, 1320].forEach((f, i) => tone(f, f * 0.5, 0.12, 'triangle', 0.03, i * 0.05)) };
  SKINS.goat.voice = { pitch: 1.25, extra: () => tone(1320, 1320, 0.08, 'triangle', 0.02), die: () => [1047, 784, 523].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.04, i * 0.1)) };
  SKINS.menace.voice = { pitch: 0.6, wave: 'sawtooth', air: 600, die: () => { noise(0.5, 0.12, 180); tone(55, 30, 0.8, 'sawtooth', 0.06); } };
  SKINS.delulu.voice = { pitch: 1.3, extra: () => tone(1760, 2200, 0.06, 'sine', 0.02), die: () => [1568, 1760, 2093].forEach((f, i) => tone(f, f, 0.1, 'sine', 0.03, i * 0.04)) };
  // death burst colours per skin
  SKINS.ohio.gibCols = ['#8cff3a', '#ff2ea6', '#ffffff']; SKINS.sigma.gibCols = ['#2b2b33', '#8a8f98', '#c9ced6']; SKINS.rizz.gibCols = ['#19c8ff', '#ff5fa2', '#ffffff'];
  SKINS.goat.gibCols = ['#ffd76a', '#fff6d0', '#ffffff']; SKINS.menace.gibCols = ['#ff3b1f', '#ff8a1f', '#2a1414']; SKINS.delulu.gibCols = ['#ffa6e8', '#c9b6ff', '#fff6a6'];
  // Perk strengths (test/ease.js measures how much each one eases the whole game for an imprecise player).
  const PERK = { lockAfter: 5, lockScope: 'all', lockMargin: 5, charmDelay: 0.5, charmCannon: 1.2, fearSlow: 0.8, fearRadius: 150, rewindCharge: 10 };
  const runStarts = {}; // world index → world runs started this session
  const lockDeaths = {}; // sublevel → deaths there this session (Sigma locks in after PERK.lockAfter)
  let rwC = 0; // Delulu MANIFEST charge, loaded once the store exists
  const lockedIn = () => PK().lockIn && li >= 0 && (lockDeaths[li] || 0) >= PERK.lockAfter;
  const PK = () => (li < 0 || (window.__tiBot && !window.__tiPerks) ? {} : SKINS[skin].perks || {}); // perk flags: campaign only, never for bots
  const TIE = id => li >= 0 && !window.__tiBot && skin === id; // a skin's tie-in with the newer props (SKINS[].tie): campaign only, never for bots
  function tieSay(id, line, chat) { if (once.has('tie_' + id)) return; once.add('tie_' + id); say(line); narr.hidden = false; narr.restoreAt = clock + 3.2; mood('shock', 1.5); if (chat) chatSay([chat]); floatText(SKINS[skin].name.toUpperCase() + ' · ' + SKINS[skin].tie.split(':')[0], SKINS[skin].pop, false); }

  const LOGIN = [5, 10, 15, 20, 25, 30, 40], DAILY_AURA = 10, START_AURA = 20, DEBT_FLOOR = -50, FRIEND_AURA = 5, FRIEND_CAP_PER_DAY = 3;
  const ACH = [
    { id: 'first_clear', name: 'First door', desc: 'Clear a level.', aura: 5 },
    { id: 'first_death', name: 'First blood', desc: 'Die once. Everyone does.', aura: 2 },
    { id: 'deaths10', name: 'Ten and counting', desc: '10 deaths in the campaign or Daily.', aura: 5 },
    { id: 'deaths100', name: 'Century of L\'s', desc: '100 deaths total.', aura: 10 },
    { id: 'deaths500', name: 'Certified', desc: '500 deaths. Framed.', aura: 25 },
    { id: 'world1', name: 'Warmed up', desc: 'Clear World 1.', aura: 10 },
    { id: 'world3', name: 'Halfway there', desc: 'Clear World 3.', aura: 15 },
    { id: 'all_worlds', name: 'No cap', desc: 'Finish all five worlds.', aura: 50 },
    { id: 'deathless_world', name: 'Flawless', desc: 'Clear a world without dying.', aura: 40 },
    { id: 'chaos', name: 'Chaos agent', desc: 'Reach room 10 in CHAOS ∞.', aura: 15 },
    { id: 'daily1', name: 'Daily driver', desc: 'Clear a Daily Trap.', aura: 5 },
    { id: 'daily5', name: 'Regular', desc: 'Clear Dailies on 5 different days.', aura: 20 },
    { id: 'login7', name: 'Week one', desc: '7-day login streak.', aura: 20 },
    { id: 'skin1', name: 'Drip check', desc: 'Buy a skin.', aura: 5 },
    { id: 'all_skins', name: 'Wardrobe', desc: 'Own every skin.', aura: 100 },
    { id: 'architect', name: 'Architect', desc: 'Beat your own level in the creator.', aura: 10 },
    { id: 'friend', name: 'Trust fall', desc: 'Clear a friend\'s level.', aura: 5 },
    { id: 'second_wind', name: 'Second wind', desc: 'Survive a hit with an extra life.', aura: 5 },
    { id: 'speed', name: 'Speedrunner', desc: 'Clear a campaign level (not the first) within 3 s of moving.', aura: 5 },
    { id: 'needle', name: 'Thread the needle', desc: '25 near misses.', aura: 10 },
    { id: 'gullible', name: 'Gullible', desc: 'Walk into 5 fake exits.', aura: 5 },
    { id: 'afk', name: 'AFK andy', desc: 'Stand still for 30 seconds in a level.', aura: 3 },
    { id: 'sub100', name: 'Grinder', desc: 'Clear 100 campaign levels (replays count).', aura: 25 },
    { id: 'uno', name: 'Uno reverse', desc: 'Wear Menace and catch the narrator in the last level.', aura: 25 },
  ];
  let achQueue = [];
  let achGot0 = null; const achSet = () => achGot0 || (achGot0 = new Set(store.get('ach', []))); // loaded once on first use: even if storage fails mid-session, nothing pays twice
  function unlock(id) {
    if (window.__tiNoAch) return;
    const a = ACH.find(x => x.id === id); if (!a || achSet().has(id)) return;
    achSet().add(id); store.set('ach', [...achSet()]); aura += a.aura; saveMeta(); auraPulse = 1; noteAura(a.aura);
    const last = achQueue[achQueue.length - 1];
    if (last && last.t < 0.3) last.list.push(a); else { achQueue.push({ a, list: [a], t: 0 }); sfx.achievement(); } // several at once share one ribbon
  }
  const bump = (k, n = 1) => { const v = (store.get('cnt_' + k, 0) | 0) + n; store.set('cnt_' + k, v); return v; };
  const WORLD_AURA = 40, RECLEAR_AURA = 10, ALL_WORLDS_AURA = 100, SUB_AURA = 3; // +3 first clear of a sublevel, −1 per death, +40 first world clear, +10 re-clear, +100 once for all five worlds

  const cvs = document.getElementById('c');
  const ctx = cvs.getContext('2d', { alpha: false }); // opaque: every frame paints the full background; cheaper to composite on phones

  // ---------- storage (best effort: may be blocked) ----------
  const store = {
    get(key, d) { try { const v = localStorage.getItem('ti_' + key); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(key, v) { try { localStorage.setItem('ti_' + key, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  rwC = store.get('rwCharge', 0) | 0;

  // ---------- audio (synthesized, no asset files) ----------
  let sndMode = 'all'; // 'all' | 'novoice' (effects only, bubbles tick instead) | 'off'. Read from the save below.
  let ac = null, noiseBuf = null, held = false; // held: an ad is on screen, nothing may wake the audio
  function unlockAudio() {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended' && !held && sndMode !== 'off') ac.resume();
      loadSamples(); loadLines(); if (scene) loadScene(scene.id);
    } catch (e) { ac = null; }
  }
  // a perk just saved you: a coloured chip over the hero naming the perk (rate-limited) + the run tally
  function perkSave(label) {
    perkSaves++; if (clock - saveT < 0.9) return; saveT = clock;
    const sk = SKINS[skin]; texts.push({ t: `${label} · SAVED`, x: p.x + p.w / 2, y: p.y - 34, life: 1.1, col: sk.tierCol, size: 20, vy: -40 });
    tone(1200, 1600, 0.08, 'triangle', 0.04);
    if (label === 'FEAR' && clock - yelpT > 12) { yelpT = clock; say(MENACE_YELP[perkSaves % MENACE_YELP.length]); mood('shock', 1); narr.restoreAt = clock + 2.2; } // the narrator flinches with the trap
  }
  function bus() { // per audio context, built once
    if (ac.__bus) return ac.__bus;
    const g = ac.createGain(), c = ac.createDynamicsCompressor(), l = ac.createDynamicsCompressor();
    g.gain.value = 2.6;
    c.threshold.value = -18; c.knee.value = 10; c.ratio.value = 5; c.attack.value = 0.003; c.release.value = 0.16;
    l.threshold.value = -2; l.knee.value = 0; l.ratio.value = 20; l.attack.value = 0.001; l.release.value = 0.08;
    g.connect(c); c.connect(l); l.connect(ac.destination);
    return (ac.__bus = g);
  }
  let vScale = 1; // positional one-shots: at() scales every tone/noise it triggers by the source's distance from the hero
  // Recorded props: Kenney "Impact Sounds" (CC0, www/sfx/LICENSE-kenney.txt), decoded once on the first touch.
  // Each play picks a random take and nudges the pitch so repeats never sound copy-pasted.
  const SAMPLES = { meow: ['p_meow'], moo: ['p_moo'], beep: ['p_beep'], squeak: ['p_squeak'], fakedeath: ['p_fakedeath'], charge: ['p_charge'], flutter: ['p_flutter'], bonk: ['p_bonk'], boing: ['p_boing'], ding: ['p_ding'], sizzle: ['p_sizzle'], fanfare: ['p_fanfare'], spray: ['p_spray'], ignite: ['p_ignite'], msgpop: ['p_msgpop'], unsend: ['p_unsend'], shadow: ['p_shadow'], lagspike: ['p_lagspike'], drywall: ['p_drywall'], stone: [0, 1, 2, 3, 4].map(n => 'impactMining_00' + n), metal: [0, 1, 2].map(n => 'impactMetal_light_00' + n), metalH: [0, 1, 2].map(n => 'impactMetal_heavy_00' + n), glass: [0, 1, 2].map(n => 'impactGlass_light_00' + n), thud: [0, 1, 2].map(n => 'impactPunch_heavy_00' + n), plate: [0, 1, 2].map(n => 'impactPlate_heavy_00' + n), step: [0, 1, 2, 3, 4].map(n => 'footstep_concrete_00' + n), soft: [0, 1, 2].map(n => 'impactSoft_medium_00' + n),
    // ElevenLabs (scripts/sounds.js): one sound per way to die, the stream's reactions, the narrator (19, streamer), the unc (31)
    ...Object.fromEntries(['d_slice', 'd_impale', 'd_zap', 'd_melt', 'd_ice', 'd_blast', 'd_fall', 'd_flat', 'd_glitch', 's_airhorn', 's_scratch', 's_ooh', 's_cheer', 's_crt', 's_tabla', 's_boom', 's_shankh', 's_sadtune', 'mu_violin', 'mu_brass', 'mu_edm', 'mu_piano', 'mu_phonk', 'mu_soap', 'mu_shehnai', 'mu_villain', 'mu_wait', 'mu_joker'].map(n => [n, [n]])),
    n_l: [1, 2, 3, 4, 5].map(n => 'n_l' + n), u_g: [3, 4, 5, 6].map(n => 'u_g' + n), u_l: [1, 2, 3, 4, 5, 6].map(n => 'u_' + n) };
  const sbuf = {}; let samplesAsked = false;
  function loadSamples() {
    if (samplesAsked || !ac || typeof fetch !== 'function') return; samplesAsked = true;
    for (const k in SAMPLES) for (const n of SAMPLES[k]) fetch('sfx/' + n + '.ogg').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(buf => { (sbuf[k] = sbuf[k] || []).push(buf); }).catch(() => { /* the synth recipe covers it */ });
  }
  function sample(k, vol, rate = 1, when = 0) { // false when not loaded yet: the caller falls back to its synth recipe
    if (sndMode === 'off') return true; const l = sbuf[k]; if (!ac || !l || !l.length) return false; if (vScale < 0.03) return true; wakeAudio();
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = l[(Math.random() * l.length) | 0]; src.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
    g.gain.value = vol * vScale; src.connect(g); g.connect(bus()); src.start(ac.currentTime + when); return true;
  }
  // Voice rules (the whole mix follows them):
  //  1. One voice at a time. A new line needs 1.2 s of quiet after the last one, or it is skipped (the bubble still shows).
  //  2. A death plays in order: the prop's own sound at once, the unc's short grunt under it, then after 0.9 s at most one
  //     voice line. Which one is decided by the death count on the level, never by chance: the narrator's count lines
  //     (1, 3, 5, 7, 10...), the unc every 4th death, a narrator laugh on the other even deaths.
  //  3. A voiced bubble waits for the voice, types at the speed he talks (no typing tick under speech), and stays until
  //     0.6 s after he is done.
  //  4. Nothing plays under an ad, in the background, or in bot runs.
  let voiceEnd = 0, voiceN = 0;
  function voice(k, vol = 0.55, when = 0, force = false) { // returns the line's length in seconds, 0 if it stays quiet
    const l = sbuf[k]; if (!ac || !l || !l.length || held || window.__tiBot || sndMode !== 'all') return 0;
    wakeAudio(); const t = ac.currentTime + when; if (!force && t < voiceEnd + 1.2) return 0;
    const buf = l[voiceN++ % l.length], src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf; g.gain.value = vol; src.connect(g); g.connect(bus()); src.start(t); voiceSrc = src;
    voiceEnd = t + buf.duration; lastVox = { buf, at: rt() + when }; return buf.duration;
  }
  function speak(k, when = 0.9, force = false) { // the narrator says the line that is in his bubble
    const d = voice(k, 0.6, when, force); if (!d) return false;
    narr.voiced = true; narr.wait = when; narr.cps = Math.max(12, narr.text.length / (d * 0.85)); narr.restoreAt = clock + when + d + 0.6; return true;
  }
  let lang = store.get('lang', 'en'); // the narrator: 'en' (US), 'uk', 'in' (India: one narrator who switches between English and Hinglish from line to line, the way people do)
  sndMode = store.get('snd', 'all'); const SND = { all: 'ALL', novoice: 'NO VOICE', off: 'OFF' };
  function setSnd(v) { sndMode = SND[v] ? v : 'all'; store.set('snd', sndMode); try { if (ac) { if (sndMode === 'off') ac.suspend(); else if (!held) ac.resume(); } } catch (e) { /* audio is optional */ } if (sndMode !== 'off') sfx.tick(); }
  const LANGS = { en: 'US', uk: 'UK', in: 'INDIA' }; if (!LANGS[lang]) lang = 'in'; // older saves: Hinglish and Hindi are part of India now
  // India: each line lives in one of his two tongues, fixed per line, so only one clip per line is ever decoded (two full packs was
  // 110 MB of audio in memory). The lines written specially for one pack (the memes) stay in it; the rest split about 60/40.
  const hiKey = k => (PACKS.hi[k] && !PACKS.in[k]) || (!(PACKS.in[k] && !PACKS.hi[k]) && (k.length * 7 + k.charCodeAt(0) + k.charCodeAt(k.length - 1)) % 5 < 3);
  const vx = k => (lang === 'in' && hiKey(k) ? 'hi' : lang), vk = k => vx(k) + '_' + k, sx = () => (lang === 'in' ? 'hi' : lang), tx = k => (vx(k) === 'hi' ? (PACKS.hi[k] ? PACKS.hi[k][0] : LINES[k][2]) : ((PACKS[lang] || {})[k] || LINES[k])[0]); // vx: the pack a line is said in; vk: its clip; sx: the pack the story is told in
  let voiceDec = null; // voices decode at 24 kHz: 350 clips take half the memory
  const fetchClip = n => { if (sbuf[n]) return; sbuf[n] = []; fetch('sfx/' + n + '.ogg').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then(b => new Promise((ok, no) => (voiceDec || (voiceDec = typeof OfflineAudioContext === 'undefined' ? ac : new OfflineAudioContext(1, 1, 24000))).decodeAudioData(b, ok, no))).then(buf => { if (sbuf[n]) sbuf[n].push(buf); }).catch(() => { if (sbuf[n]) sbuf[n].failed = true; /* the bubble and its typing tick still carry the line */ }); };
  function loadScene(id) { // one clip per spoken line: the pack's own take where it has one (UK: the narrator; India: both voices), the US take otherwise
    if (!ac || typeof fetch !== 'function') return;
    SCENES[id].forEach((l, k) => { if (l.who !== 'sys') fetchClip(lang === 'uk' && l.who === 'narr' ? `uk_v_${id}_${k}` : lang === 'in' && STORY_HI[id] && STORY_HI[id][k] ? `hi_v_${id}_${k}` : `v_${id}_${k}`); });
  }
  function loadLines() { // only the chosen language's voice is loaded
    if (!ac || typeof fetch !== 'function') return;
    const names = [...new Set([...Object.keys(LINES), ...(lang === 'in' ? [...Object.keys(PACKS.in), ...Object.keys(PACKS.hi)] : [])])].map(vk).sort((x, y) => /_ri_/.test(y) - /_ri_/.test(x)), want = new Set(names); // the memes first // India: + its own pack-only lines (v2.60 roasts)
    for (const k in sbuf) if (/^(en|uk|in|hi)_(?!v_)/.test(k) && !want.has(k)) delete sbuf[k]; // another narrator's lines: about 50 MB decoded
    names.forEach(fetchClip);
  }
  // Comment rules (so he is funny, never a loop):
  //  1. Optional comments keep at least 8 s apart; laughs 14 s. Count lines, first-times and the boss always get through.
  //  2. Every pool is a shuffled bag: no line repeats until its pool is used up. Once-only lines are said once per session.
  //  3. A death picks ONE comment, most specific first: boss near-miss > death count (3, 5, 6, 7, 10... each said once per session) > a fake
  //     exit that just fooled you (once per level) > three deaths in 12 s ("crash out", once per level) > the first death of the
  //     session ("canon event") > the same spot twice > dying at the door > dying in the first 1.5 s > the first time this kind
  //     of trap gets you in this world > a roast from the pool (every 3rd death) > the unc (every 6th) > a laugh.
  //  4. Clean clears are worth a word at a streak of 1, 3 and 5, once each. A long grind (8+ deaths) always gets one.
  //  5. Each world gets one opening line, once. With the Menace skin he is too scared to joke.
  let killPrev = '', killRun = 0, talkAt = -99, runStreak = 0, lastDie = null, lastGrp = '', lastLine = ''; const bags = {}, saidOnce = new Set(), dieTimes = [], sessDeaths = {}; // runStreak: levels cleared since the last death; sessDeaths: deaths per world this session
  const pick = (...keys) => { let b = bags[keys[0]]; if (!b || !b.length) b = bags[keys[0]] = keys.slice().sort(() => Math.random() - 0.5); return b.pop(); };
  const talking = () => !!ac && sndMode === 'all' && !held && ac.currentTime < voiceEnd; // he is mid-line
  function comment(k, when = 0.9, must = false) {
    if (narrGone || window.__tiBot || (!must && clock - talkAt < 8)) return false;
    chatter = false; say(lastLine = tx(k), true); narr.hidden = false; narr.restoreAt = clock + when + 2.6; speak(vk(k), when, must); talkAt = clock; return true;
  }
  // a few seconds of troll music under a death line, in a fixed order
  let muAt = 0, chatter = false, voiceSrc = null; // chatter: what he is saying is gap talk, which a death may cut off
  const TROLL_MUSIC = ['mu_violin', 'mu_brass', 'mu_edm', 'mu_piano', 'mu_phonk'], trollMusic = () => { const l = lang === 'in' ? ['mu_soap', 'mu_brass', 'mu_shehnai', 'mu_edm', 'mu_violin', 'mu_villain', 'mu_phonk', 'mu_piano'] : TROLL_MUSIC; sample(l[muAt++ % l.length], 0.22); };
  // India's death lines play in a FIXED order, the same for every player (no dice): meme, classic, classic, roast, and round again.
  //   the same trap 3, 5, 7.. times running -> a combo line (ri_rep); turn 1 of 4 -> a trending meme (ri_t), turns 2 and 3 -> a classic (ri_m);
  //   turn 4 -> a roast of what killed him: the trap's own lines first (ri_lava..), then its kind's (ri_melt..).
  // Which one: the least-played line that fits this death; a line made for this kind of death (MEME_FIT) goes before a general one; then the
  // lowest number. The counts are saved. A line counts only when it was really said, so a death while he is still talking skips nothing.
  // A new release starts its trending memes fresh.
  const MEME_RELEASE = '2.72'; // must equal the game version: test/memes.test.js
  const MEME_FIT = { // where each meme plays: only on these kinds of death (DEATH_KIND). Not listed = it works on any death
    ri_t1: ['melt', 'zap', 'blast'], // "already fried"
    ri_t2: ['bonk', 'flat'], // "no hitting, no kicking"
    ri_t3: ['impale', 'slice', 'blast'], // the tiger that got away
    ri_t5: ['fall'], // Krrish, who can fly
    ri_t8: ['glitch'], // "fake tha"
    ri_m3: ['glitch', 'fall'], ri_m58: ['slice'], ri_m63: ['impale', 'slice', 'blast', 'melt', 'zap'], ri_m7: ['bonk', 'flat', 'fall'], ri_m31: ['melt'], ri_m32: ['fall', 'slice', 'bonk'],
  };
  let memeAt = null;
  let wUsed = { w: -2, s: new Set() }; const fresh = (w, l) => { if (wUsed.w !== w) wUsed = { w, s: new Set() }; const f = l.filter(k => !wUsed.s.has(k)); return f.length ? f : l; }; // a meme said in this world waits for the next world
  function memeLine(reason, kind, run, world = -1) {
    if (!memeAt) { memeAt = store.get('memeAt', null); if (!memeAt || typeof memeAt !== 'object' || !memeAt.n) memeAt = { n: {} }; if (memeAt.v !== MEME_RELEASE) { memeAt.v = MEME_RELEASE; memeAt.turn = 0; for (const k in memeAt.n) if (/^ri_t\d/.test(k)) delete memeAt.n[k]; } }
    const num = k => +k.match(/\d+$/)[0], of = x => Object.keys(PACKS.hi).concat(Object.keys(PACKS.in)).filter(k => k.replace(/\d+$/, '') === 'ri_' + x).sort((x1, x2) => num(x1) - num(x2));
    const own = (reason && reason !== kind ? of(reason) : []).concat(of(kind)), turn = (memeAt.turn | 0) % 4, combo = run >= 3 && run % 2 === 1;
    const deck = combo ? 'rep' : turn === 0 ? 't' : turn < 3 || !own.length ? 'm' : 'own', heard = k => memeAt.n[k] | 0, fits = k => (MEME_FIT[k] ? 0 : 1);
    const k = fresh(world, (deck === 'own' ? own : of(deck)).filter(k => !MEME_FIT[k] || MEME_FIT[k].includes(kind))).map((k, i) => ({ k, i })).sort((x, y) => heard(x.k) - heard(y.k) || fits(x.k) - fits(y.k) || x.i - y.i).map(x => x.k)[0];
    if (!k || !comment(k, 0.45, true)) return false;
    memeAt.n[k] = heard(k) + 1; wUsed.s.add(k); if (!combo) memeAt.turn = (turn + 1) % 4; store.set('memeAt', memeAt);
    trollMusic();
    return true;
  }
  // While he is alive: 'idle' (standing still) and 'gap' (nothing said for a while). Same fixed order, least-played first. A death cuts it off.
  function gapLine(deck, world = -1) {
    if (!memeAt) memeAt = store.get('memeAt', null) || { n: {}, v: MEME_RELEASE, turn: 0 };
    const num = k => +k.match(/\d+$/)[0], heard = k => memeAt.n[k] | 0, ks = Object.keys(PACKS.hi).concat(Object.keys(PACKS.in)).filter(x => x.replace(/\d+$/, '') === 'ri_' + deck).sort((x, y) => heard(x) - heard(y) || num(x) - num(y)); const k = fresh(world, ks)[0];
    if (!k || !comment(k, 0.1, true)) return false;
    memeAt.n[k] = heard(k) + 1; wUsed.s.add(k); store.set('memeAt', memeAt); chatter = true; return true;
  }
  // The personal lines (g_*): they beat any meme, cut off what he was saying, and each is said once per world per session.
  const OUTS = Array.from({ length: 14 }, (_, i) => 'out' + (i + 1)), AFKS = ['afk1', 'afk2', 'afk3', 'afk4'];
  const nag = (k, when = 0.45, id = k) => { if (narrGone || window.__tiBot || saidOnce.has(id)) return false; if (talking()) { try { voiceSrc.stop(); } catch (e) { /* over */ } voiceEnd = 0; } chatter = false; if (!comment('g_' + k, when, true)) return false; saidOnce.add(id); return true; };
  const quitDare = () => { const w = li >= 0 ? worldOf(li) : -1; if (w < 0 || endless || (sessDeaths[w] || 0) < 8 || narrGone || window.__tiBot) return; const k = ['g_quit1', 'g_quit2'].find(x => !saidOnce.has(x)); if (!k) return; saidOnce.add(k); toast(tx(k)); voice(vk(k), 0.6, 0.15, true); if (window.NOTIFY && store.get('nAsked', false)) G.later(2, () => NOTIFY.ask()); }; // leaving after a bad run: he dares you to
  // TILT: what a player about to quit looks like, read from how they play. A death spiral (6 in 90 s), dying within 2 s of the
  // start (raging, not playing), dying earlier on a level than before (getting worse), 6+ deaths on one level or 20+ in a world.
  // Score 3 or more and he goes for it: once every 75 s at most, each line once per world. Standing still after a death and
  // staring at the restart screen are read the same way (they are deciding whether to bother).
  const tiltLog = [], reach = {}; let tiltAt = -99;
  function tilted(ld, wn, early, x) { const r = reach[li] || 0; reach[li] = Math.max(r, x); const worse = ld >= 3 && x < r * 0.6; while (tiltLog.length && clock - tiltLog[0] > 90) tiltLog.shift(); tiltLog.push(clock); return (tiltLog.length >= 6 ? 2 : 0) + (early ? 1 : 0) + (worse ? 1 : 0) + (ld >= 6 ? 1 : 0) + (wn >= 20 ? 1 : 0); }
  const tiltLine = (when = 0.45) => { if (clock - tiltAt < 75 || li < 0) return false; const w = worldOf(li), k = ['tilt1', 'tilt4', 'tilt5', 'tilt6', 'tilt2', 'tilt3'].find(x => !saidOnce.has(x + '@' + w)); if (!k || !nag(k, when, k + '@' + w)) return false; tiltAt = clock; return true; };
  let advice = null, jokerAt = 0; const jokers = new Set(); // advice: which door he pointed at on this level, and whether it was true
  function advise() { // a level with one real door and a fake one: he tells you which to take. True or a lie, fixed per level and attempt (no dice)
    advice = null; if (li < 0 || endless || narrGone || window.__tiBot || (A.warpFake && L.tower)) return;
    const real = portals.filter(q => !q.fake && !q.troll), fake = portals.filter(q => q.fake), n = lockDeaths[li] | 0;
    if (real.length !== 1 || !fake.length || n % 3) return; // the first attempt, then every third death here: not every time
    const f = fake.reduce((a, b) => (Math.abs(b.x - real[0].x) < Math.abs(a.x - real[0].x) ? b : a)), truth = hash(playerSeed, li, n) % 2 === 0, at = truth ? real[0] : f, other = truth ? f : real[0];
    advice = { li, truth }; G.later(1.6, () => { if (state === 'play' && !talking()) nag(at.x < other.x ? 'adv1' : 'adv2', 0.1, 'adv' + li + ':' + n); });
  }
  const firstTime = (id, k, when, must) => !saidOnce.has(id) && comment(k, when, must) && !!saidOnce.add(id);
  let lastSound = 0; // performance.now() of the last sound: a silent menu lets the audio stream sleep (big battery win on Android)
  const wakeAudio = () => { lastSound = performance.now(); if (ac.state === 'suspended' && !held && sndMode !== 'off' && document.visibilityState === 'visible' && !(typeof OfflineAudioContext !== 'undefined' && ac instanceof OfflineAudioContext)) ac.resume(); }; // never resume an offline render mid-callback (renderSfx)
  function tone(f0, f1, dur, type, vol, when = 0) {
    if (!ac || vScale < 0.03 || sndMode === 'off') return; vol *= vScale; wakeAudio();
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const att = Math.min(0.006, dur * 0.2); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); // soft attack: no click
    o.connect(g); g.connect(bus()); o.start(t); o.stop(t + dur + 0.05);
  }
  // noise(dur, vol, freq, type='lowpass', when=0): filtered noise burst. All sounds are synthesized; gains stay ≤ 0.2.
  function noise(dur, vol, freq, type = 'lowpass', when = 0, f1 = 0) { // f1: sweep the filter to f1 over the sound (whooshes)
    if (!ac || vScale < 0.03 || sndMode === 'off') return; vol *= vScale; wakeAudio();
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ac.currentTime + when, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); if (type === 'bandpass') f.Q.value = 2.5;
    const att = Math.min(0.008, dur * 0.2); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus()); src.start(t); src.stop(t + dur + 0.05);
  }
  const sfx = {
    // movement: a breathy whoosh under a soft tone, a thud with a little dust on landing
    jump: () => { const v = SKINS[skin].voice || {}; noise(0.09, 0.05, v.air || 1800, 'highpass'); tone((v.pitch || 1) * 280, (v.pitch || 1) * 520, 0.1, v.wave || 'sine', 0.05); if (v.extra) v.extra(); },
    wall: () => { if (!sample('soft', 0.04, 1.35)) { noise(0.08, 0.05, 1200, 'bandpass'); } tone(240, 600, 0.09, 'triangle', 0.015); },
    land: () => { if (!sample('step', 0.055, 0.9)) { tone(140, 55, 0.08, 'sine', 0.1); noise(0.05, 0.05, 500); } },
    // death: a wet crunch, a body thud, then a low boom that hangs
    die: () => { const v = SKINS[skin].voice || {}; noise(0.08, 0.18, 2400, 'bandpass'); noise(0.3, 0.16, 700); tone((v.pitch || 1) * 300, 45, 0.45, 'sawtooth', 0.045); tone(70, 30, 0.6, 'sine', 0.12, 0.03); if (v.die) v.die(); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => { tone(f, f, 0.16, 'triangle', 0.06, i * 0.07); tone(f * 2, f * 2, 0.12, 'sine', 0.02, i * 0.07); }); noise(0.25, 0.03, 6000, 'highpass', 0.28); },
    collapse: () => { if (!sample('stone', 0.18, 0.72)) noise(0.5, 0.11, 380, 'lowpass', 0, 160); tone(58, 32, 0.5, 'sine', 0.05); sample('stone', 0.08, 0.9, 0.09); }, // stone giving way: a heavy crack, a rumble, debris
    crack: () => { if (!sample('stone', 0.1, 1.15)) { noise(0.09, 0.08, 2000, 'bandpass'); noise(0.06, 0.04, 3600, 'highpass', 0.04); } },
    shatter: () => { if (!sample('glass', 0.15, 1.05)) { for (let i = 0; i < 4; i++) tone(2400 + i * 700, 1800 + i * 500, 0.12, 'triangle', 0.025, i * 0.03); noise(0.2, 0.08, 5000, 'highpass'); } },
    pop: () => { tone(1000, 180, 0.09, 'square', 0.04); noise(0.03, 0.04, 3000, 'highpass'); },
    flip: () => tone(180, 900, 0.3, 'triangle', 0.06),
    spring: () => { tone(200, 1100, 0.2, 'sine', 0.1); noise(0.06, 0.04, 2000, 'bandpass'); },
    slam: () => { if (!sample('plate', 0.22, 0.75)) noise(0.3, 0.3, 250); tone(80, 38, 0.3, 'sine', 0.1); },
    whoosh: () => { noise(0.3, 0.16, 2000, 'bandpass'); noise(0.22, 0.05, 600, 'lowpass', 0.02); },
    tick: () => tone(1400, 1400, 0.012, 'square', 0.008),
    boom: () => { if (!sample('metalH', 0.22, 0.7)) { noise(0.08, 0.2, 900, 'bandpass'); noise(0.35, 0.16, 300); } tone(100, 35, 0.3, 'sine', 0.1); },
    sizzle: () => { noise(0.5, 0.2, 2600, 'bandpass'); noise(0.4, 0.08, 400); },
    laser: () => { tone(110, 112, 0.5, 'sawtooth', 0.02); tone(220, 224, 0.5, 'sine', 0.025); noise(0.3, 0.02, 3000, 'highpass'); }, // laser powering up: an electric hum
    achievement: () => { [660, 880, 1320].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.06, i * 0.09)); noise(0.3, 0.03, 7000, 'highpass', 0.2); },
    // the opening: a phone ding, the stream going live, the capture zap, feed static, chat pops
    notify: () => { tone(1320, 1320, 0.09, 'sine', 0.05); tone(1760, 1760, 0.14, 'sine', 0.05, 0.1); },
    live: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, f * 1.01, 0.12, 'square', 0.028, i * 0.06)); noise(0.5, 0.04, 3000, 'highpass', 0.05); },
    zap: () => { tone(1600, 80, 0.7, 'sawtooth', 0.05); noise(0.6, 0.12, 1200, 'bandpass'); tone(60, 30, 0.8, 'sine', 0.12, 0.1); },
    static: () => noise(0.28, 0.1, 5000, 'highpass'),
    chat: () => tone(1900 + Math.random() * 300, 2100, 0.03, 'sine', 0.008),
    // props: every trap has its own voice; the positional ones go through at() so off-screen traps stay quiet
    thump: () => { tone(90, 38, 0.24, 'sine', 0.035); if (!sample('thud', 0.12, 0.7)) { noise(0.16, 0.06, 420); noise(0.035, 0.03, 1400, 'bandpass'); } }, // cannon: a recorded thud on a low boom
    shink: () => { if (!sample('metal', 0.07, 1.4)) { tone(3150, 2900, 0.12, 'triangle', 0.016); tone(4270, 4050, 0.09, 'triangle', 0.011, 0.005); noise(0.05, 0.03, 7000, 'highpass'); } }, // spikes: a light metal hit
    nope: () => { tone(220, 210, 0.13, 'triangle', 0.035); tone(165, 158, 0.2, 'triangle', 0.035, 0.12); }, // a fake exit: soft two-note "nuh-uh"
    swoosh: () => noise(0.42, 0.09, 260, 'bandpass', 0, 900), // wrecking ball: air rushing past, filter sweeps up as it passes
    creak: () => { noise(0.2, 0.02, 320, 'bandpass', 0, 220); tone(118, 86, 0.22, 'triangle', 0.01); }, // floor about to go: a low grind under the recorded crack
    bip: () => tone(1800, 1800, 0.035, 'sine', 0.01), // camera: a quiet servo chirp
    trombone: () => [392, 370, 349, 294].forEach((f, i) => tone(f, i === 3 ? f * 0.94 : f, i === 3 ? 0.5 : 0.2, 'triangle', 0.022, i * 0.22)), // the checkpoint walks off
    blop: () => { const f = 160 + Math.random() * 120; tone(f, f * 2.6, 0.06, 'sine', 0.03); }, // lava bubble: a pop rises in pitch
    rise: () => { tone(55, 95, 1.0, 'sine', 0.035); noise(1.0, 0.03, 380, 'lowpass', 0, 700); }, // acid starts rising: a deep gurgle
    stamp: () => { tone(90, 50, 0.22, 'square', 0.08); noise(0.15, 0.2, 1500, 'bandpass'); }, // a grade slams down
    viral: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.18, 'square', 0.03, i * 0.05)); noise(0.6, 0.05, 6000, 'highpass', 0.25); },
  };
  // a one-shot from a point in the level: louder the closer it is to the hero, silent past R px
  function at(x, y, fn, R = 520) { const d = Math.hypot(x - (p.x + p.w / 2), y - (p.y + p.h / 2)), k = 1 - d / R; if (k <= 0) return; vScale = 0.2 + 0.8 * k; try { fn(); } finally { vScale = 1; } }
  // Ambient loops for the two closest noisy props (saw whine, belt hum, lava rumble, acid hiss, laser buzz, elevator motor).
  // Nodes exist only while a prop is in earshot, so a quiet room costs nothing.
  const loopNoise = () => { const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; return n; };
  const LOOPS = {
    saw: () => { const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(); a.type = b.type = 'sawtooth'; a.frequency.value = 230; b.frequency.value = 237; f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 1.5; a.connect(f); b.connect(f); return { srcs: [a, b], out: f, vol: 0.028 }; },
    belt: () => { const n = loopNoise(), f = ac.createBiquadFilter(), o = ac.createOscillator(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 320; o.type = 'square'; o.frequency.value = 55; g.gain.value = 0.25; n.connect(f); o.connect(g); g.connect(f); return { srcs: [n, o], out: f, vol: 0.05 }; },
    lava: () => { const n = loopNoise(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; n.connect(f); return { srcs: [n], out: f, vol: 0.08 }; },
    acid: () => { const n = loopNoise(), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2400; n.connect(f); return { srcs: [n], out: f, vol: 0.03 }; },
    laser: () => { const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(); a.type = 'sawtooth'; b.type = 'square'; a.frequency.value = 92; b.frequency.value = 184.6; f.type = 'lowpass'; f.frequency.value = 1100; a.connect(f); b.connect(f); return { srcs: [a, b], out: f, vol: 0.028 }; },
    motor: () => { const o = ac.createOscillator(), n = loopNoise(), f = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = 68; f.type = 'lowpass'; f.frequency.value = 600; n.connect(f); o.connect(f); return { srcs: [o, n], out: f, vol: 0.035 }; },
  };
  const loops = {}; let loopT = 0, blopT = 0, creakT = -9, sleepT = 0;
  function audioSleep() { // menus that have been silent for 4 s let the audio stream sleep; the next sound wakes it
    if (!ac || ac.state !== 'running' || adBusy || breakT || (sleepT += STEP) < 0.5) return; sleepT = 0;
    const quiet = state !== 'play' && state !== 'dead' && state !== 'win' && state !== 'load' && state !== 'scene';
    if (quiet && performance.now() - lastSound > 4000 && !Object.keys(loops).length) ac.suspend();
  }
  function ambience(dt) { // every step; re-picks the two loudest sources ten times a second
    if (!ac || !noiseBuf || (loopT -= dt) > 0) return; loopT = 0.1;
    const want = {};
    if (state === 'play' && ac.state === 'running') {
      const hx = p.x + p.w / 2, hy = p.y + p.h / 2, add = (k, d) => { const v = 1 - d / 440; if (v > (want[k] || 0)) want[k] = v; };
      for (const h of hazards) if (h.type === 'saw' && h.bx > -900) add('saw', Math.hypot(h.bx - hx, h.by - hy));
      for (const m of movers) if (m.speed) add('motor', Math.hypot(m.x + m.w / 2 - hx, m.y - hy));
      if (laser && laser.delay <= 0) add('laser', Math.abs(laser.x - hx) * 0.5);
      if (riser && riser.delay <= 0) add('acid', Math.max(0, riser.y - hy) * 0.6);
      const tx0 = Math.floor(hx / T), ty0 = Math.floor(hy / T);
      for (let ty = Math.max(0, ty0 - 6); ty <= Math.min(ROWS - 1, ty0 + 6); ty++) { const row = grid[ty]; for (let tx = Math.max(0, tx0 - 10); tx <= Math.min(COLS - 1, tx0 + 10); tx++) { const c = row[tx]; if (c === '[' || c === ']') add('belt', Math.hypot((tx + 0.5) * T - hx, (ty + 0.5) * T - hy)); else if (c === '~') add('lava', Math.hypot((tx + 0.5) * T - hx, (ty + 0.5) * T - hy)); } }
    }
    const top = Object.keys(want).sort((a, b) => want[b] - want[a]).slice(0, 2);
    for (const k in LOOPS) {
      const v = top.includes(k) ? want[k] : 0; let L = loops[k];
      if (v > 0 && !L) { try { const n = LOOPS[k](), g = ac.createGain(); g.gain.value = 0; n.out.connect(g); g.connect(bus()); n.srcs.forEach(q => q.start()); L = loops[k] = { ...n, g, off: 0 }; } catch (e) { continue; } }
      if (!L) continue;
      L.g.gain.setTargetAtTime(v * L.vol, ac.currentTime, 0.12);
      if (v > 0) L.off = 0; else if (!L.off) L.off = clock; else if (clock - L.off > 0.7) { L.srcs.forEach(q => { try { q.stop(); } catch (e) { /* already stopped */ } }); L.g.disconnect(); delete loops[k]; }
    }
    if (top.includes('lava') && (blopT -= 0.1) <= 0) { blopT = 0.7 + Math.random() * 1.2; vScale = 0.2 + 0.4 * want.lava; sfx.blop(); vScale = 1; }
  }

  // W5's last level: dying within a few tiles of the real exit gets the slow-mo, the zoom, the stamp and a crying narrator
  let soClose = null, menHide = 0, trollAt = -9;
  // World grades: deaths in a world since you last cleared it
  const wDeaths = store.get('wd', []), gradeOf = d => (d <= 10 ? 'S' : d <= 20 ? 'A' : d <= 30 ? 'B' : d <= 40 ? 'C' : 'J'); // the owner's scale: deaths in the world since it was last cleared; over 40 is the Joker
  const GRADE_LINE = { S: 'S TIER · the traps filed a complaint', A: 'A · lowkey cracked', B: 'B · mid, but it cleared', C: 'C · you passed. the floor did not.', J: 'J · JOKER. the whole chat is laughing.' };
  const GRADE_COL = { S: '#ffd76a', A: '#9be36b', B: '#3ef2ff', C: '#ff8a5b', J: '#c58bff' };
  let lastGrade = null;

  // ---------- stream chat during levels ----------
  // The stream never ended: a small corner chat reacts to what actually happens in this level (how you died, near misses,
  // the checkpoint walking off, flips, clean streaks), snitches one true thing about the level after a few deaths, and stays
  // quiet while you concentrate. Viewers grow with your progress. Text only: cheap on battery.
  const CHATTERS = [['bot1', '#3ef2ff'], ['bot2', '#9be36b'], ['mom', '#ff7ab8'], ['xX_unc_Xx', '#f2c400'], ['skibidi_dev', '#ff8a3d'], ['mid_enjoyer', '#b28cff'], ['touchgrass99', '#7bc043'], ['ratio_king', '#ff5fa2'], ['npc_7', '#9aa0aa'], ['lowkey_lurker', '#5bc0eb'], ['clip_goblin', '#ffd76a'], ['no_thoughts', '#c9ced6']];
  const CHAT_LINES = {
    start: ['new level who dis', 'lock in unc', 'here we go again 😭', 'this one looks normal 🤨', 'he is SO back', 'chat is this real', 'unc check the back brace first', 'erm what the sigma', 'i have a bad feeling about this', 'aura farming arc starts NOW'],
    retry: ['attempt {n} 💀', 'again 😭', 'bro is NOT giving up', 'run it back unc', 'ok THIS is the one. copium', 'unc is crashing out', 'pookie try again', 'the definition of insanity is this guy'],
    death: {
      spikes: ['the spikes were RIGHT there', 'spikes 1, unc 0', 'pointy floor diff', 'he walked into it like an NPC'], fake: ['bro trusted the door 😭', 'FAKE EXIT LMAOOO', 'it said exit tho', 'trust issues is the name of the game unc'],
      lava: ['he is cooked. literally', 'lava said hi', 'unc got air fried', 'only in ohio'], pit: ['into the void', 'the floor was optional', 'gravity diff', 'he fell off. literally'],
      saw: ['sliced 💀', 'the saw was spinning for a reason', 'saw diff', 'fanum taxed by a saw'], ball: ['BONK', 'wrecking ball moment', 'he came in like a—', 'unc got bonked'],
      cannon: ['headshot', 'cannon had aim', 'should have ducked unc', 'cannon is him fr'], laser: ['the red wall was not a vibe', 'outrun by a laser 😭', 'laser diff'],
      riser: ['the acid was RIGHT there', 'swimming lessons needed', 'unc cannot swim confirmed'], drop: ['icicle ratio', 'dont stand under stuff unc', 'brain freeze'],
      cam: ['caught in 4k', 'the camera saw EVERYTHING', 'security footage goes crazy'], boss: ['HE GOT HIM', 'narr8r is cracked', 'boss diff', 'final boss said sit down'], bubble: ['words hurt fr', 'killed by a speech bubble 😭', 'got yapped to death'],
      any: ['L', 'L + ratio', 'clip it', '-1000 aura', 'skill issue fr', 'F in chat', 'unc fell off', 'he is cooked', '💀💀💀', 'NPC behaviour', 'bro thinks he is him', 'my disappointment is immeasurable'],
    },
    same: ['same trap {k} times 💀', 'he keeps doing that', 'pattern recognition: 0', 'learning arc loading…', 'unc has a type and it is that trap', 'groundhog day ahh run'],
    close: ['OOOH', 'that was CLOSE', 'by a pixel', 'my heart cant take this', 'clean dodge', 'aura +100', 'sheeesh'],
    flag: ['the checkpoint LEFT 💀', 'checkpoint said bye', 'trust issues fr', 'it had legs??', 'even the checkpoint ghosted him'],
    flip: ['UPSIDE DOWN??', 'gravity said nah', 'ceiling is the floor now', 'australia mode'], dark: ['who turned off the lights', 'blackout arc', 'i cant see either', 'unc forgot to pay the electric bill'],
    vote: ['I VOTED FOR THAT 😭', 'chat stop voting', 'democracy was a mistake', 'poll closed. he is cooked', '1 sec warning is generous ngl'],
    invert: ['controls flipped lmaooo', 'left is right now', 'his thumbs are confused', 'unc brain buffering'], moved: ['IT MOVED 💀', 'the exit ran away', 'scripted', 'exit said not today'],
    streak: ['he is LOCKED in', 'unc is cooking', 'W run??', 'dont choke dont choke', 'ok he is kinda him', 'aura farming rn', 'lowkey cracked', 'mewing on the traps', 'unc got that dawg in him'],
    idle: ['is he afk', 'unc fell asleep', 'hello??', 'thinking arc', 'he is scared lol', 'unc reading the terms and conditions', 'bro is buffering'],
    win: ['W', 'W unc', 'GG', 'ate that', 'no crumbs', 'LETS GOOO', 'unc is goated', 'him fr', 'aura +1000', 'sheeeesh', 'EZ 🗿', 'that was clean ngl'],
    first: ['FIRST TRY??', 'sus. first try', 'no way that was first try', 'unc is HIM', 'speedrunner arc'],
    soclose: ['NOOOOOO', 'final level diff 💀', 'clip it clip it', 'the narrator is cooking him', 'cry and retry unc', 'run it back'],
    boss: ['RUN UNC RUN', 'HE IS THE LEVEL NOW', 'THE HORNS ARE REAL??', 'bro became his own logo', 'final boss music in my head', 'this is the final boss??'], flee: ['THE NARRATOR IS RUNNING 💀', 'uno reverse', 'chase him unc', 'narr8r scared of the fit'],
    sweat: ['the narrator is SWEATING 💀', 'narr8r hiding from unc lmao', 'he is scared of the fit', 'narr8r -1000 aura'],
  };
  const CHAT_TRUTH = { floor: 'psst some floor ahead breaks. jump it', lava: 'the lava is real btw', win: 'glass only holds while it glows', cam: 'hide under a block from the camera', drop: 'dont stop under the icicle', cannon: 'the cannon is on a beat. go between shots', ball: 'wait for the far swing then go', flag: 'the checkpoint is fake. dont stop on it', fake: 'one door is fake. the real one is further', troll: 'the exit moves when you touch it. be ready' };
  let chatPing = -9, chatOn = null, chatQ = [], chatMsgs = [], chatGap = 0, streakT = 0, streakX = 0, chatIdle = 0, chatBoost = 1, chatBase = 4, chatA = 1;
  const chatCd = {}, pickChat = a => a[Math.floor(Math.random() * a.length)];
  const chatEnabled = () => (chatOn === null ? (chatOn = store.get('chatOn', true)) : chatOn) && !window.__tiBot && (li >= 0 || customFrom === 'daily');
  let viewDrop = { n: 0, t: -9 };
  let bossDrain = 1; // the last level: the share of his audience still watching (drawBossBar sets it), so the chat and the bar show one number
  const viewBase = () => (li >= 0 && !endless ? 9 + 4 * worldOf(li) : chatBase), viewersNow = () => Math.round((li >= 0 && !endless ? viewBase() * Math.pow(1.6, subOf(li)) : chatBase) * chatBoost * (li >= 0 && L && L.outro === 'end' ? bossDrain : 1));
  const fmtView = n => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n));
  function chatSay(list, delay = 0, vars = {}) { // queue one message from a random chatter (not the same one twice in a row)
    if (!chatEnabled() || chatQ.length >= 8) return;
    let u = pickChat(CHATTERS); if (chatQ.length && chatQ[chatQ.length - 1].u === u[0]) u = CHATTERS[(CHATTERS.indexOf(u) + 1) % CHATTERS.length];
    chatQ.push({ u: u[0], col: u[1], m: pickChat(list).replace('{n}', vars.n).replace('{k}', vars.k), at: clock + delay });
  }
  function chatEvent(kind, a) {
    if (!chatEnabled()) return;
    const cool = (k, sec) => { if (clock - (chatCd[k] || -99) < sec) return false; chatCd[k] = clock; return true; };
    if (kind === 'start') { chatBase = 4 * Math.pow(1.08, cleared.filter(c => typeof c === 'number').length); if (levelDeaths === 0 && cool('start', 3)) chatSay(CHAT_LINES.start, 0.9); streakT = 0; streakX = p.x; chatIdle = 0; return; }
    if (kind === 'death') {
      streakT = 0; chatBoost = Math.min(3, chatBoost * 1.01);
      if (soClose) { CHAT_LINES.soclose.forEach((m, k) => chatSay([m], 0.15 + k * 0.22)); chatBoost = Math.min(3, chatBoost * 1.05); return; }
      const D = CHAT_LINES.death, c = causeCount[a] || 0;
      chatSay(D[a] || D.any, 0.25);
      if (c >= 3 && c % 2 === 1) chatSay(CHAT_LINES.same, 0.7, { k: c }); else if (Math.random() < 0.5) chatSay(D.any, 0.7);
      if (levelDeaths >= 4 && levelDeaths % 3 === 1) { const t = menaceWarnings(true).map(o => CHAT_TRUTH[o.k]).filter(Boolean); if (t.length) chatSay([t[(levelDeaths / 3 | 0) % t.length]], 1.3); } // a viewer snitches one true thing about this level
      else if (levelDeaths >= 2 && Math.random() < 0.5) chatSay(CHAT_LINES.retry, 1.4, { n: levelDeaths + 1 });
      return;
    }
    if (kind === 'win') { chatBoost = Math.min(3, chatBoost * 1.04); chatSay(levelDeaths === 0 && li >= 0 && !cleared.includes(li) ? CHAT_LINES.first : CHAT_LINES.win, 0.2); if (Math.random() < 0.6) chatSay(CHAT_LINES.win, 0.6); return; }
    if (CHAT_LINES[kind] && cool(kind, kind === 'close' ? 4 : kind === 'sweat' ? 15 : 2)) chatSay(CHAT_LINES[kind], 0.15);
  }
  function chatTick(dt) {
    if (!chatEnabled()) { chatQ.length = 0; chatMsgs.length = 0; return; }
    if (state === 'play') { // clean streaks and idling, judged on the hero's real progress
      streakT += dt; chatIdle = Math.abs(p.vx) < 5 && p.onGround ? chatIdle + dt : Math.min(chatIdle, 0);
      if (streakT > 11 && Math.abs(p.x - streakX) > 240) { streakT = 0; streakX = p.x; chatBoost = Math.min(3, chatBoost * 1.02); chatSay(CHAT_LINES.streak); }
      if (chatIdle > 5) { chatIdle = -20; chatSay(CHAT_LINES.idle); }
    }
    chatGap -= dt;
    if (chatQ.length && chatGap <= 0 && clock >= chatQ[0].at) { const c = chatQ.shift(); c.t0 = clock; chatMsgs.push(c); if (chatMsgs.length > 4) chatMsgs.shift(); chatGap = 0.32; if (state !== 'play' && clock - chatPing > 1.2) { chatPing = clock; sfx.chat(); } } // pings only off-play, rate-limited
    while (chatMsgs.length && clock - chatMsgs[0].t0 > 6) chatMsgs.shift();
  }
  function drawChat() { // top-left under the level label: a slim glass card; fades when the hero runs behind it
    if (!chatEnabled()) return;
    const x = 20, y0 = 104, w = 312, n = chatMsgs.length, h = 34 + n * 25, hx = (p.x + p.w / 2 - camX) * zm, hy = (p.y + p.h / 2 - camY) * zm, inside = state === 'play' && hx < x + w + 30 && hy > y0 - 30 && hy < y0 + h + 30;
    chatA += ((inside ? 0.18 : 1) - chatA) * 0.15;
    ctx.save(); ctx.globalAlpha = chatA; ctx.textBaseline = 'middle';
    rr(ctx, x, y0, w, h, 12); ctx.fillStyle = 'rgba(12,11,20,0.46)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(145,70,255,0.85)'; ctx.fillRect(x, y0 + 10, 3, h - 20);
    rr(ctx, x + 12, y0 + 8, 46, 18, 5); ctx.fillStyle = '#e0312f'; ctx.fill(); // LIVE pill
    ctx.fillStyle = Math.floor(clock * 2) % 2 ? '#fff' : 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(x + 20, y0 + 17, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText('LIVE', x + 26, y0 + 17.5);
    ctx.font = `700 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.7)'; { const vt = `👁 ${fmtView(viewersNow())}`; ctx.font = `800 13px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(vt, x + 66, y0 + 17.5); let vx2 = x + 66 + ctx.measureText(vt).width + 8; if (clock - viewDrop.t < 2 && viewDrop.n > 0) { const dt2 = `−${fmtView(viewDrop.n)}`; ctx.fillStyle = '#ff5a6e'; ctx.fillText(dt2, vx2, y0 + 17.5); vx2 += ctx.measureText(dt2).width + 8; } ctx.font = `700 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText('viewers', vx2, y0 + 17.5); }
    let y = y0 + 42;
    for (const c of chatMsgs) {
      const age = clock - c.t0, a = Math.min(1, age / 0.18) * Math.min(1, (6 - age) / 0.6), dx = (1 - EASE_OUT(Math.min(1, age / 0.25))) * -14;
      ctx.globalAlpha = chatA * Math.max(0, a);
      rr(ctx, x + 12 + dx, y - 7, 14, 14, 4); ctx.fillStyle = c.col; ctx.fill(); ctx.font = `900 9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#111'; ctx.fillText(c.u === 'mom' ? '♥' : c.u.replace(/[^a-z]/gi, '')[0].toUpperCase(), x + 19 + dx, y + 0.5);
      ctx.textAlign = 'left'; ctx.font = `800 14px ${FONT}`; const nm = c.u + ':', nw = c.nw || (c.nw = ctx.measureText(nm + ' ').width); ctx.fillStyle = c.col; ctx.fillText(nm, x + 32 + dx, y); // name width measured once per message
      ctx.font = `600 14px ${FONT}`; ctx.fillStyle = '#f2f0f8'; ctx.fillText(c.m, x + 32 + nw + dx, y, w - 44 - nw);
      y += 25;
    }
    ctx.restore();
  }


  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no haptics */ } };

  // ---------- helpers ----------
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = v => Math.round(clamp(f < 0 ? v * (1 + f) : v + (255 - v) * f, 0, 255)); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  let noiseTile = null; // 128 px of sparse white specks (~1 per 80 px²), alpha 0–0.4: TV static and lens grain come from random crops of it
  const getNoiseTile = () => noiseTile || (noiseTile = (() => { const c = mk(128, 128), x = c.getContext('2d'); for (let i = 0; i < 210; i++) { x.fillStyle = `rgba(255,255,255,${(Math.random() * 0.4).toFixed(2)})`; x.fillRect(Math.random() * 127, Math.random() * 127, 1.5, 1.5); } return c; })());
  function drawStatic(x, y, w, h, a = 1) { const t = getNoiseTile(), sw = Math.min(128, w), sh = Math.min(128, h), a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * a; ctx.drawImage(t, Math.random() * (128 - sw), Math.random() * (128 - sh), sw, sh, x, y, w, h); ctx.globalAlpha = a0; }
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function hexMix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = sh => Math.round(lerp((pa >> sh) & 255, (pb >> sh) & 255, t));
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  }
  function glowSprite(rgb) {
    const c = mk(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},0.9)`); g.addColorStop(0.35, `rgba(${rgb},0.35)`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return c;
  }

  // ---------- canvas, scaling, pre-rendered layers ----------
  let dpr = 1, sw = 1, sh = 1, k = 1, kb = 1, ox = 0, oy = 0;
  let bgLayer = null, bgNear = null, bgNearY = 0, tileLayer = null, spikeSprite = null, paneSprite = null, tilesDirty = true;
  // Photo textures (CC0 / Pixabay, see assets/third_party/LICENSES.md). Everything falls back to procedural art until loaded.
  const TEX = {};
  // Style B: flat fills, one dark outline. Red is only on things that kill, yellow on things that do something.
  const OL = '#15161c', BONE = '#f4f1ea', RED = '#ff2e63', YEL = '#f2c400', SLATE = '#5b5870', IRON = '#2b2a3a';
  const paint = (c, fill, lw = 3) => { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = OL; c.stroke(); } };
  const rr4 = (c, X, Y, w, h, a, b, d, e) => { c.beginPath(); c.moveTo(X + a, Y); c.lineTo(X + w - b, Y); if (b) c.arcTo(X + w, Y, X + w, Y + b, b); c.lineTo(X + w, Y + h - d); if (d) c.arcTo(X + w, Y + h, X + w - d, Y + h, d); c.lineTo(X + e, Y + h); if (e) c.arcTo(X, Y + h, X, Y + h - e, e); c.lineTo(X, Y + a); if (a) c.arcTo(X, Y, X + a, Y, a); c.closePath(); }; // a box with its own radius per corner: top-left, top-right, bottom-right, bottom-left
  const texOk = im => !!(im && im.complete && im.naturalWidth > 0);
  if (typeof Image !== 'undefined') {
    for (const n of []) { /* style B: no photo textures */ const im = new Image(); im.onload = () => { tilesDirty = true; }; im.src = `tex/${n}.jpg`; TEX[n] = im; }
    for (const n of []) { const im = new Image(); im.src = `tex/${n}.png`; TEX[n] = im; }
    // Optional art for props and backgrounds (scripts/art.js imports it from art/incoming and lists it in tex/art.json). A prop with
    // no image is drawn by code as before, and collision never depends on the image: each one is fitted to the prop's own box.
    if (typeof fetch === 'function') fetch('tex/art.json').then(r => (r.ok ? r.json() : [])).then(list => { for (const f of list) { if (!f.startsWith('bg_w')) continue; const n = f.replace(/\.\w+$/, ''), im = new Image(); im.onload = () => { if (n.startsWith('bg_w')) bgLayer = renderBg(); else if (n === 'spikes') spikeSprite = renderSpike(); }; im.src = 'tex/' + f; TEX[n] = im; } }).catch(() => { /* no art pack: everything is drawn by code */ });
  }
  // draw a random 96px crop of a 512px texture into a tile (seeded so the layer is stable)
  const texTile = (x, im, X, Y, rnd, size = T) => { const s = 96, w = im.naturalWidth, h = im.naturalHeight; x.drawImage(im, Math.floor(rnd() * (w - s)), Math.floor(rnd() * (h - s)), s, s, X, Y, size + 0.5, size + 0.5); };
  const haloDark = glowSprite('10,8,18'), glowCyan = glowSprite('62,242,255'), glowGold = glowSprite('255,200,60'), glowViolet = glowSprite('178,107,255'), glowRed = glowSprite('255,70,40'), glowPink = glowSprite('255,150,220'), glowEmber = glowSprite('255,232,214'); // ember: a pale rim for red skins on red skies
  const POPG = {}, popGlow = c => POPG[c] || (POPG[c] = glowSprite(hexRgb(c).join(','))); // each skin's pop colour as a soft glow
  const GLOWS = { ember: () => glowEmber, gold: () => glowGold, red: () => glowRed, pink: () => glowPink, cyan: () => glowCyan };

  // Battery saver: 30 fps and a lighter canvas. AUTO turns it on at ≤ 20% battery while not charging.
  let saverMode = 'auto', lowBatt = false, camMode = 'close', fdEma = 16.7; // saverMode: auto (every refresh, 30 at low battery) | on (30) | 60 | max (every refresh: 120 on a 120 Hz phone)
  const saverOn = () => saverMode === 'on' || (saverMode === 'auto' && lowBatt);
  function watchBattery() {
    try {
      if (!navigator.getBattery) return;
      navigator.getBattery().then(b => {
        const check = () => { const was = saverOn(); lowBatt = b.level <= 0.2 && !b.charging; if (saverOn() !== was) { resize(); if (saverOn()) toast('Battery low. Saver on: 30 fps.'); } };
        check(); b.addEventListener('levelchange', check); b.addEventListener('chargingchange', check);
      }).catch(() => {});
    } catch (e) { /* no battery API */ }
  }
  // Adaptive resolution: if gameplay frames run slow (weak GPU), the canvas resolution steps down a little, and steps back up when
  // there is headroom. It never goes below a readable floor (sharp text matters more than a few frames), and it is not carried
  // into the next session: v2.35 phones that had dropped to 45% looked smeared every launch after one slow boss fight.
  let resUp = false, resScale = 1, resCeil = 1, perfN = 0, perfSum = 0, perfFastT = 0; // resCeil: never climb back to a scale that proved too slow
  function perfSample(ms) {
    if (state !== 'play' || ms > 250) return; // only gameplay frames; ignore stalls from tab switches
    perfN++; perfSum += ms;
    if (perfN < 90) return;
    const avg = perfSum / perfN; perfN = 0; perfSum = 0;
    const target = 1000 / (saverOn() ? 30 : 60);
    if (avg > target * 1.45 && resScale > 0.7) { resCeil = Math.min(resCeil, resScale * 0.95); resScale = Math.max(0.7, resScale * 0.85); perfFastT = 0; resize(); }
    else if (avg < target * 1.08 && resScale < resCeil) { if ((perfFastT += 1) >= 4) { perfFastT = 0; resUp = true; } } // applied on the next level load
    else perfFastT = 0;
  }
  const lowFx = () => !!window.Capacitor || phoneUI() || resScale < 0.9; // v2.59: phones, the app, or a struggling device: no canvas filters
  const phoneUI = () => sw > 0 && sh > 0 && Math.min(sw / W, sh / H) < 0.72; // a phone held sideways: the 1280x720 canvas is drawn at about half size, so menus need bigger plates
  function resize() {
    sw = window.innerWidth; sh = window.innerHeight;
    dpr = Math.max(Math.min(window.devicePixelRatio || 1, resScale < 0.8 ? 1.2 : 1.5), Math.min(window.devicePixelRatio || 1, saverOn() ? 1.5 : 2, Math.sqrt((saverOn() ? 1.6e6 : 2.6e6) / (sw * sh))) * resScale); // floor: the screen's own density up to 1.5x, so canvas text stays sharp on phones // ≤ ~2.6 Mpx of canvas: sharp on phones, kinder on big screens and batteries
    cvs.width = Math.round(sw * dpr); cvs.height = Math.round(sh * dpr);
    cvs.style.width = sw + 'px'; cvs.style.height = sh + 'px';
    const s = Math.min(sw / W, sh / H);
    k = s * dpr; ox = (sw - W * s) / 2 * dpr; oy = (sh - H * s) / 2 * dpr;
    kb = Math.max(sw / W, sh / H) * 1.04 * dpr;
    bgLayer = renderBg(); spikeSprite = renderSpike(); paneSprite = null; tilesDirty = true; tk = Math.min(k, Math.sqrt(14e6 / (LW * LH)));
  }

  // Dusk sky, distant city, fog: grounded and quiet so the props read as real objects.
  // Each world has its own look: sky gradient, sun colour, skyline inks, window lights, fog, a tint over the tiles and an ember colour.
  const THEMES = [
    { sky: ['#0e131c', '#2a3447', '#6a5a66', '#c4885c', '#2b2a33'], sun: ['#fff2d0', '#ffb366', '255,190,120'], far: '#1c2230', near: '#121722', win: 'rgba(255,220,150,0.7)', fog: '40,36,48', tint: 'rgba(0,0,0,0)', ember: '220,210,200', ground: '#4b4a68', band: '#ff8a3c', light: [0.72, 0.62], rim: '#ffd29a', haze: '#a8676a' },
    { sky: ['#07110c', '#0f2a1b', '#1c4a2c', '#6fbf4a', '#0d1a10'], sun: ['#eafff0', '#7fff8a', '120,255,140'], far: '#0e1f14', near: '#0a150d', win: 'rgba(190,255,180,0.6)', fog: '20,40,24', tint: 'rgba(60,200,90,0.07)', ember: '160,255,170', ground: '#2f4a45', band: '#7bd04a', light: [0.22, 0.34], rim: '#eaffb8', haze: '#2a7563' },
    { sky: ['#06060e', '#120f2a', '#2a1f55', '#5a3fb0', '#0b0818'], sun: ['#eef0ff', '#8f7bff', '150,120,255'], far: '#161230', near: '#0d0b1d', win: 'rgba(170,190,255,0.75)', fog: '24,18,46', tint: 'rgba(120,90,255,0.08)', ember: '180,170,255', ground: '#4a3238', band: '#9fb4c7', light: [0.5, 0.98], rim: '#ffb868', haze: '#7a2a1c' },
    { sky: ['#120602', '#3a1206', '#7a2a0a', '#e2641c', '#1a0804'], sun: ['#fff0c8', '#ff8a2a', '255,120,40'], far: '#2a0f08', near: '#180805', win: 'rgba(255,170,90,0.75)', fog: '46,18,8', tint: 'rgba(255,90,30,0.09)', ember: '255,150,70', ground: '#3a2f5e', band: '#b06cff', light: [0.74, 0.3], rim: '#d2f7a4', haze: '#2a1e5c' },
    { sky: ['#03060c', '#071226', '#0c2440', '#1a6a9a', '#040a12'], sun: ['#e0f6ff', '#3ec8ff', '60,200,255'], far: '#0a1626', near: '#060d18', win: 'rgba(120,220,255,0.7)', fog: '8,20,34', tint: 'rgba(40,160,255,0.08)', ember: '120,220,255', ground: '#1c2e3a', band: '#d9b98a', light: [0.7, 0.4], rim: '#e8f6ff', haze: '#10304a' }, // v2.44: his studio went cold blue (red on red after World 4's lava hid the red boss and Menace)
  ];
  let themeIdx = 0;
  const theme = () => THEMES[themeIdx] || THEMES[0];
  // Painted backdrops (Higgsfield art, 2026-11-25): a far picture per world (tex/paint/sky_wN.webp) and a near rooftop row with a clear
  // sky (row_wN.webp) that repeats as the camera moves. Loaded only when a world needs it; a missing file keeps the drawn scene below.
  const painted = n => { let im = TEX[n]; if (!im && typeof Image !== 'undefined') { im = TEX[n] = new Image(); im.onload = () => { if (/^(sky|row)_w/.test(n)) bgLayer = renderBg(); else if (/^(ground|body|edge)_/.test(n)) tilesDirty = true; else if (n.startsWith('spk_')) spikeSprite = renderSpike(); }; im.src = `tex/paint/${n}.webp`; } return texOk(im) ? im : null; };
  const PROP_ART = new Set(['pw_chai', 'pw_shake', 'pw_phone', 'pw_chilli', 'pw_headset', 'cr_squirrel', 'cr_cat', 'cr_cow', 'cr_vacuum', 'x_switch', 'w1_tank', 'w1_dish', 'w2_palm', 'w2_board', 'w3_fridge', 'w3_chairs', 'w4_lpg', 'w4_pots', 'w5_chair', 'w5_pc', 'w1_wball', 'w2_log', 'w3_ac', 'w4_cooker', 'w5_monitor', 'w1_ladder', 'w2_lamp', 'w3_rack', 'w4_pole', 'w5_ring', 'w1_cball', 'w2_fball', 'w3_chappal', 'w4_belan', 'w5_pad', 'x_peel', 'x_can', 'prop_pigeon', 'prop_rake', 'prop_football', 'prop_grill', 'prop_sprinkler', 'prop_vent', 'tw_broom', 'tw_drum', 'tw_mower', 'tw_card', 'tw_phone', 'tw_pan', 'tw_cylinder', 'tw_hand', ...[1, 2, 3, 4, 5].flatMap(w => ['spk_w' + w, 'saw_w' + w])]); // spk/saw: each world's own spikes and saw // Higgsfield, 2026-11-28 // filled as the painted props land in tex/paint
  // v2.50: props painted from each world's own backdrop (Higgsfield, the backdrop as style reference), then graded into that world's haze once,
  // so they sit in the scene: W1 rooftops, W2 park, W3 balconies, W4 market, W5 streamer room
  const WART = { drop: ['w1_wball', 'w2_log', 'w3_ac', 'w4_cooker', 'w5_monitor'], pole: ['w1_ladder', 'w2_lamp', 'w3_rack', 'w4_pole', 'w5_ring'], pj: ['w1_cball', 'w2_fball', 'w3_chappal', 'w4_belan', 'w5_pad'], d1: ['w1_tank', 'w2_palm', 'w3_fridge', 'w4_lpg', 'w5_chair'], d2: ['w1_dish', 'w2_board', 'w3_chairs', 'w4_pots', 'w5_pc'] }; // d1/d2: the dominoes before the bridge
  const TINT = {};
  const worldArt = n => { const im = propArt(n); if (!im || typeof document === 'undefined') return null; const key = n + '|' + themeIdx; if (TINT[key]) return TINT[key]; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.14; g.fillStyle = theme().haze; g.fillRect(0, 0, c.width, c.height); return (TINT[key] = c); };
  const wa = kind => worldArt(WART[kind][Math.max(0, Math.min(4, themeIdx))]);
  const propArt = n => { if (!PROP_ART.has(n)) return null; const im = painted(n); return im && im.complete && im.naturalWidth ? im : null; };
  function groundPaint(x) { // a repeating fill for the tile layer, or null: 300 units wide; the picture's edges already meet
    const im = painted('ground_w' + (themeIdx + 1)); if (!im || typeof DOMMatrix === 'undefined') return null;
    const f = x.createPattern(im, 'repeat'); if (!f || !f.setTransform) return null;
    f.setTransform(new DOMMatrix().scale(300 / im.naturalWidth)); return f;
  }
  const NEAR_ROWS = { 0: 1.14, 1: 1.1 }; // the worlds with a near row, and how high it stands (the others are seen from close up: nothing belongs in front)
  function paintedBg(sky, row) {
    const c = mk(W * kb, H * kb), x = c.getContext('2d'); x.scale(kb, kb);
    const s = Math.max(W / sky.naturalWidth, H / sky.naturalHeight); x.drawImage(sky, (W - sky.naturalWidth * s) / 2, (H - sky.naturalHeight * s) / 2, sky.naturalWidth * s, sky.naturalHeight * s);
    const hz = x.createLinearGradient(0, 0, 0, H); hz.addColorStop(0, `rgba(${theme().fog},0)`); hz.addColorStop(0.5, `rgba(${theme().fog},0.12)`); hz.addColorStop(1, `rgba(${theme().fog},0.45)`); x.fillStyle = hz; x.fillRect(0, 0, W, H); // the play band steps back so the hero and the traps own it
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.4)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
    bgNear = null;
    if (row) { // two copies, the second mirrored, so the strip's ends always meet without a seam; hazed, so nothing in it can pass for something on the floor
      const rh = W * row.naturalHeight / row.naturalWidth, fh = rh * 1.4, n = mk(2 * W * kb, fh * kb), nx = n.getContext('2d'), strip = () => { nx.drawImage(row, 0, 0, W, rh); nx.drawImage(row, 0, row.naturalHeight - 2, row.naturalWidth, 1, 0, rh - 1, W, fh - rh + 1); };
      nx.scale(kb, kb); strip(); nx.save(); nx.translate(2 * W, 0); nx.scale(-1, 1); strip(); nx.restore();
      nx.globalCompositeOperation = 'source-atop'; nx.fillStyle = `rgba(${theme().fog},0.64)`; nx.fillRect(0, 0, 2 * W, fh); nx.globalCompositeOperation = 'source-over';
      bgNear = n; bgNearY = H - rh * NEAR_ROWS[themeIdx];
    }
    return c;
  }
  function renderBg() {
    const art = painted('sky_w' + (themeIdx + 1)); if (art) return paintedBg(art, NEAR_ROWS[themeIdx] ? painted('row_w' + (themeIdx + 1)) : null);
    const c = mk(W * kb, H * kb); let x = c.getContext('2d'); x.scale(kb, kb); // x is swapped to the near layer's context while the near row draws
    const nears = [], near = (top, fn) => nears.push({ top, fn, seed }); // a row that sits closer: drawn later on its own layer
    let seed = 1234567 + themeIdx * 9973; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const sky = stops => { const g = x.createLinearGradient(0, 0, 0, H); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, W, H); };
    const disc = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
    const towers = (baseY, col, minH, maxH, win, top) => { let xx = -20; while (xx < W + 20) { const w = 36 + rnd() * 72, h = minH + rnd() * (maxH - minH); x.fillStyle = col; x.fillRect(xx, baseY - h, w, h + 400); if (top) top(xx, baseY - h, w, col); if (win) { x.fillStyle = win; for (let wy = baseY - h + 14; wy < baseY - 10; wy += 17) for (let wx = xx + 8; wx < xx + w - 10; wx += 14) if (rnd() < 0.22) x.fillRect(wx, wy, 5, 8); } xx += w + 3 + rnd() * 14; } };
    const hills = (baseY, amp, col, f, ph) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 12) x.lineTo(px, baseY - amp * (0.5 + 0.5 * Math.sin(px * f + ph)) - amp * 0.25 * Math.sin(px * f * 2.7 + ph * 2)); x.lineTo(W, H); x.fill(); };
    const cloud = (cx, cy, s, col) => { x.fillStyle = col; for (const [dx, dy, r] of [[-1.1, 0.1, 0.55], [-0.4, -0.25, 0.8], [0.45, -0.1, 0.68], [1.15, 0.15, 0.48]]) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); x.fill(); } x.fillRect(cx - 1.3 * s, cy + 0.05 * s, 2.7 * s, 0.6 * s); };
    if (themeIdx === 1) { // Touch grass: evening over the hills, trees, fireflies
      sky([[0, '#0f3038'], [0.5, '#1f6a5c'], [0.8, '#7fc47a'], [1, '#d9e89a']]);
      disc(W * 0.22, H * 0.34, 150, 'rgba(240,255,200,0.10)'); disc(W * 0.22, H * 0.34, 96, 'rgba(240,255,200,0.16)'); disc(W * 0.22, H * 0.34, 58, '#f4ffd0');
      cloud(W * 0.62, H * 0.2, 46, 'rgba(255,255,255,0.14)'); cloud(W * 0.86, H * 0.32, 34, 'rgba(255,255,255,0.12)'); cloud(W * 0.4, H * 0.12, 28, 'rgba(255,255,255,0.1)');
      hills(H * 0.66, 120, '#3c8a66', 0.006, 1); hills(H * 0.76, 90, '#2a6e55', 0.009, 4);
      for (let i = 0; i < 16; i++) { const tx = rnd() * W, ty = H * 0.74 - rnd() * 50, s = 16 + rnd() * 18; x.fillStyle = '#143f37'; x.fillRect(tx - 2.5, ty, 5, s * 1.6); disc(tx, ty - s * 0.3, s, '#1c5546'); disc(tx - s * 0.5, ty + s * 0.2, s * 0.7, '#1c5546'); disc(tx + s * 0.55, ty + s * 0.15, s * 0.72, '#1c5546'); }
      near(0.76, () => { x.fillStyle = '#123a33'; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 12) x.lineTo(px, H * 0.9 - 70 * (0.5 + 0.5 * Math.sin(px * Math.PI * 6 / W + 2)) - 17 * Math.sin(px * Math.PI * 16 / W + 4)); x.lineTo(W, H); x.fill(); }); // the front hills repeat every screen width, so the strip wraps without a seam
      for (let i = 0; i < 40; i++) disc(rnd() * W, H * 0.45 + rnd() * H * 0.45, 1.6 + rnd() * 1.4, `rgba(232,255,150,${0.35 + rnd() * 0.5})`);
    } else if (themeIdx === 2) { // the works: furnace sky, chimneys, smoke, a gantry
      sky([[0, '#1d0a12'], [0.45, '#6a1f1a'], [0.8, '#d9591c'], [1, '#ffb347']]);
      disc(W * 0.5, H * 0.95, 330, 'rgba(255,190,90,0.16)'); disc(W * 0.5, H * 0.95, 210, 'rgba(255,210,120,0.2)');
      const stack = (xx, top, w, col) => { if (rnd() < 0.55) { const cw = 12 + rnd() * 10, ch = 60 + rnd() * 90, cx = xx + w * (0.2 + rnd() * 0.5); x.fillStyle = col; x.fillRect(cx, top - ch, cw, ch + 2); x.fillStyle = 'rgba(40,14,18,0.3)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(cx + cw / 2 + k * 11 + rnd() * 6, top - ch - 10 - k * 15, 12 + k * 5, 0, Math.PI * 2); x.fill(); } } };
      towers(H * 0.72, '#4a1a1c', 60, 210, null, stack);
      x.strokeStyle = 'rgba(42,14,18,0.75)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, H * 0.5); x.lineTo(W, H * 0.44); x.stroke(); x.lineWidth = 3; for (let px = 60; px < W; px += 130) { x.beginPath(); x.moveTo(px, H * 0.5 - px * 0.047); x.lineTo(px, H * 0.9); x.stroke(); } // a gantry across the yard
      near(0.28, () => towers(H * 0.84, '#22090e', 30, 150, 'rgba(255,170,80,0.9)', stack));
      for (let i = 0; i < 46; i++) { x.fillStyle = `rgba(255,${150 + Math.floor(rnd() * 80)},70,${0.3 + rnd() * 0.5})`; x.fillRect(rnd() * W, rnd() * H, 2.5, 2.5); }
    } else if (themeIdx === 3) { // Cooked: a sick green moon, aerials and dishes, acid rain
      sky([[0, '#0b0820'], [0.55, '#241a52'], [1, '#4a2c7c']]);
      disc(W * 0.74, H * 0.3, 170, 'rgba(170,255,140,0.07)'); disc(W * 0.74, H * 0.3, 112, 'rgba(170,255,140,0.12)'); disc(W * 0.74, H * 0.3, 70, '#c8f59a'); disc(W * 0.74 - 22, H * 0.3 - 14, 13, '#aee07e'); disc(W * 0.74 + 20, H * 0.3 + 20, 9, '#aee07e');
      const aerial = (xx, top, w, col) => { const r = rnd(); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 3; if (r < 0.4) { const ax = xx + w * 0.5, ah = 40 + rnd() * 70; x.beginPath(); x.moveTo(ax, top); x.lineTo(ax, top - ah); for (let k = 1; k < 4; k++) { x.moveTo(ax - 10 + k * 2, top - ah * k / 4); x.lineTo(ax + 10 - k * 2, top - ah * k / 4); } x.stroke(); disc(ax, top - ah, 3, '#ff2e63'); } else if (r < 0.7) { const ax = xx + w * 0.4; x.fillRect(ax - 2, top - 16, 4, 16); x.beginPath(); x.ellipse(ax + 4, top - 22, 15, 9, -0.6, 0, Math.PI * 2); x.fill(); x.fillStyle = col; } };
      towers(H * 0.74, '#2c1f5e', 60, 240, null, aerial); near(0.45, () => towers(H * 0.86, '#150e33', 30, 160, 'rgba(190,255,150,0.75)', aerial));
      x.strokeStyle = 'rgba(180,255,150,0.16)'; x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i < 110; i++) { const px = rnd() * W, py = rnd() * H; x.moveTo(px, py); x.lineTo(px - 6, py + 22); } x.stroke();
    } else if (themeIdx === 4) { // his studio: curtains, the ring light, screens, the sign
      sky([[0, '#16060b'], [1, '#451320']]);
      for (let px = 0; px < W; px += 46) { x.fillStyle = (px / 46) % 2 ? 'rgba(0,0,0,0.22)' : 'rgba(255,90,110,0.05)'; x.fillRect(px, 0, 46, H); } // curtain folds
      disc(W * 0.7, H * 0.4, 250, 'rgba(255,230,220,0.05)'); disc(W * 0.7, H * 0.4, 190, 'rgba(255,230,220,0.07)');
      x.strokeStyle = '#fff1e6'; x.lineWidth = 26; x.beginPath(); x.arc(W * 0.7, H * 0.4, 138, 0, Math.PI * 2); x.stroke(); x.strokeStyle = 'rgba(21,22,28,0.55)'; x.lineWidth = 5; x.beginPath(); x.arc(W * 0.7, H * 0.4, 152, 0, Math.PI * 2); x.stroke(); x.fillStyle = '#12050a'; x.fillRect(W * 0.7 - 7, H * 0.4 + 150, 14, 400);
      for (const [mx, my, mw, mh] of [[90, 150, 230, 130], [150, 330, 170, 100], [360, 210, 150, 90]]) { rr(x, mx, my, mw, mh, 10); x.fillStyle = '#12050a'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#6a2030'; x.stroke(); x.fillStyle = 'rgba(255,60,90,0.14)'; x.fillRect(mx + 12, my + 12, mw - 24, mh - 24); x.fillStyle = 'rgba(255,255,255,0.1)'; for (let k = 0; k < 4; k++) x.fillRect(mx + 20, my + 24 + k * 18, (mw - 60) * (0.4 + rnd() * 0.6), 6); }
      rr(x, 96, 96, 92, 36, 8); x.fillStyle = '#e0312f'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#12050a'; x.stroke(); x.font = `800 20px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('● LIVE', 142, 115);
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, H * 0.86, W, H * 0.14);
    } else { // Warm-up: rooftops at dusk
      sky([[0, '#262340'], [0.42, '#6f4868'], [0.72, '#e2875a'], [1, '#f6b872']]);
      disc(W * 0.72, H * 0.62, 230, 'rgba(255,225,170,0.10)'); disc(W * 0.72, H * 0.62, 170, 'rgba(255,225,170,0.14)'); disc(W * 0.72, H * 0.62, 118, '#ffdca4');
      cloud(W * 0.2, H * 0.2, 40, 'rgba(255,220,200,0.12)'); cloud(W * 0.52, H * 0.13, 30, 'rgba(255,220,200,0.1)');
      const tank = (xx, top, w, col) => { const r = rnd(); x.fillStyle = col; if (r < 0.28) { const tx = xx + w * 0.3; x.fillRect(tx, top - 26, 22, 18); x.fillRect(tx + 2, top - 8, 3, 8); x.fillRect(tx + 17, top - 8, 3, 8); x.beginPath(); x.moveTo(tx - 3, top - 26); x.lineTo(tx + 11, top - 36); x.lineTo(tx + 25, top - 26); x.fill(); } else if (r < 0.55) x.fillRect(xx + w * 0.6, top - 20 - rnd() * 22, 3.5, 44); };
      towers(H * 0.74, '#57486a', 60, 270, null, tank); x.fillStyle = 'rgba(226,135,90,0.18)'; x.fillRect(0, H * 0.6, W, H * 0.4);
      near(0.48, () => towers(H * 0.84, '#2a2740', 30, 190, 'rgba(255,214,140,0.9)', tank));
    }
    // depth: the far layer is softened (a touch of blur) and hazed in the world's fog colour, so it sits behind the play and never competes with it
    let out = c;
    if (nears.length && !saverOn()) { const b = mk(c.width, c.height), bx = b.getContext('2d'); bx.filter = `blur(${(1.3 * kb).toFixed(2)}px)`; bx.drawImage(c, 0, 0); bx.filter = 'none'; out = b; x = bx; x.setTransform(kb, 0, 0, kb, 0, 0); } // without canvas filters (old Safari) it is a plain copy
    if (nears.length) { const hz = x.createLinearGradient(0, 0, 0, H); hz.addColorStop(0, `rgba(${theme().fog},0)`); hz.addColorStop(0.5, `rgba(${theme().fog},0.16)`); hz.addColorStop(1, `rgba(${theme().fog},0.5)`); x.fillStyle = hz; x.fillRect(0, 0, W, H); }
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 1.0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.4)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
    bgNear = null;
    if (nears.length) { // drawn three times, one period apart, so the strip tiles without a seam
      const top = Math.min(...nears.map(q => q.top)) * H, n = mk(W * kb, (H - top) * kb); x = n.getContext('2d');
      for (const q of nears) for (const off of [-W, 0, W]) { seed = q.seed; x.setTransform(kb, 0, 0, kb, off * kb, -top * kb); q.fn(); }
      bgNear = n; bgNearY = top;
    }
    return out;
  }

  // Two steel spikes on a base plate (sprite, drawn flipped for ceiling spikes).
  function renderSpike() {
    const c = mk(T * k, T * k), x = c.getContext('2d'); x.scale(k, k);
    { const im = propArt('spk_w' + (themeIdx + 1)); if (im) { const h = T * 0.92; x.drawImage(im, 0, T - h, T, h); return c; } } // the world's own spikes, standing on the tile's floor
    x.beginPath(); x.rect(2, T - 5, T - 4, 5); paint(x, IRON, 2);
    for (let i = 0; i < 2; i++) { // bone white, red at the tip: the colour of everything that kills
      const bx = i * 20 + 10, tri = () => { x.beginPath(); x.moveTo(bx - 8, T - 5); x.lineTo(bx, 5); x.lineTo(bx + 8, T - 5); x.closePath(); };
      tri(); paint(x, BONE, 0); x.beginPath(); x.moveTo(bx - 3.2, 17); x.lineTo(bx, 5); x.lineTo(bx + 3.2, 17); x.closePath(); paint(x, RED, 0); tri(); paint(x, null, 2.5);
    }
    return c;
  }

  // Static solids are baked into one layer. Crumble (C) and falling (F) tiles bake as plain concrete so they look like
  // the floor around them; a tile that has started cracking is left out and drawn live from a crop taken of its intact look.
  // Bakes solid tiles into tileLayer. With a rect it redraws only those tiles (a crumble event touches 9 tiles, not the
  // whole level). Each tile seeds its own noise from hash(tx, ty), so any tile can be redrawn alone and look the same.
  let dirtyRects = [];
  const markTiles = (tx0, ty0, tx1, ty1) => { dirtyRects.push([Math.max(0, tx0 - 2), Math.max(0, ty0 - 1), Math.min(COLS - 1, tx1 + 2), ROWS - 1]); }; // down to the bottom: the shading of everything under a changed tile depends on it
  function renderTiles(rect) {
    const cw = Math.ceil(LW * tk), chh = Math.ceil(LH * tk);
    if (!tileLayer || tileLayer.width !== cw || tileLayer.height !== chh) { tileLayer = mk(cw, chh); rect = null; }
    const c = tileLayer, x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
    const [ax, ay, bx, by] = rect || [0, 0, COLS - 1, ROWS - 1];
    if (rect) x.clearRect(ax * T * tk, ay * T * tk, (bx - ax + 1) * T * tk, (by - ay + 1) * T * tk); else x.clearRect(0, 0, cw, chh);
    x.scale(tk, tk);
    if (rect) { x.save(); x.beginPath(); x.rect(ax * T, ay * T, (bx - ax + 1) * T, (by - ay + 1) * T); x.clip(); }
    const at = (tx, ty) => (tx >= 0 && tx < COLS && ty >= 0 && ty < ROWS ? grid[ty][tx] : '');
    const isS = (tx, ty) => { const ch = at(tx, ty); return ch === '#' || ch === 'H' || ch === 'C' || ch === 'F' || ch === '[' || ch === ']'; };
    const th = theme(), R = 9, S = (tx, ty) => (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS ? true : isS(tx, ty)); // past the map's edge counts as solid: no outline where the level leaves the screen
    const col = (tx, ty) => { let d = 0; while (d < 6 && ty - d > 0 && isS(tx, ty - d - 1)) d++; return d < 6 && ty - d === 0 ? 6 : d; };
    const depth = (tx, ty) => Math.min(col(tx, ty), tx > 0 && isS(tx - 1, ty) ? col(tx - 1, ty) : 9, tx < COLS - 1 && isS(tx + 1, ty) ? col(tx + 1, ty) : 9); // the shallowest of this column and its neighbours, so a wall standing on the floor casts no dark stripe down through it // solid tiles above this one; a column that reaches the top of the map is as dark as it gets
    const tone = d => shade(th.ground, -0.085 * d);
    const wn = themeIdx + 1, bim = painted('body_w' + wn), eim = painted('edge_w' + wn), ok = im => !!(im && im.complete && im.naturalWidth && typeof DOMMatrix !== 'undefined');
    const bodyPat = ok(bim) ? x.createPattern(bim, 'repeat') : null, edgePat = ok(eim) ? x.createPattern(eim, 'repeat-x') : null, EH = edgePat ? 18 : 13; // the world's painted ground (Higgsfield, 2026-11-29): a body and a top edge
    if (bodyPat && bodyPat.setTransform) bodyPat.setTransform(new DOMMatrix().scale(160 / bim.naturalWidth));
    const oc = A && A.ownW ? Math.round(A.ownW / T) : 0, edgeCol = tx => tx === 0 || tx === COLS - 1 || (oc > 0 && (tx === oc - 1 || tx === oc)); // the map's ends, and the end of a level's own screen where a second part goes on
    const ghost = (tx, ty) => edgeCol(tx) && at(tx, ty) === '#' && !isS(tx - 1, ty) && !isS(tx + 1, ty); // end pillars: still solid, no longer drawn, so a level is not a box
    const gp = bodyPat ? null : groundPaint(x);
    const lg = x.createLinearGradient(0, 0, 0, T); lg.addColorStop(0, '#ff6a1a'); lg.addColorStop(0.5, '#c42a05'); lg.addColorStop(1, '#5a0d02');
    for (let ty = ay; ty <= by; ty++) for (let tx = ax; tx <= bx; tx++) {
      if (at(tx, ty) === '~') { const o = at(tx, ty - 1) === '~' ? 0 : 6; x.save(); x.translate(tx * T, ty * T); x.fillStyle = lg; x.fillRect(0, o, T + 0.5, T - o + 0.5); x.restore(); continue; } // lava body: static, baked once
      if (ghost(tx, ty)) continue; // where the pillar was: nothing. The screen's edge is the level's edge
      if (!isS(tx, ty) || crumbles.has(ty * COLS + tx)) continue; // a crumbling tile is drawn live while it breaks
      const X = tx * T, Y = ty * T, eT = !S(tx, ty - 1), eB = !S(tx, ty + 1), eL = !S(tx - 1, ty), eR = !S(tx + 1, ty), d = depth(tx, ty);
      const g = x.createLinearGradient(0, Y, 0, Y + T); g.addColorStop(0, tone(d)); g.addColorStop(1, tone(Math.min(6, d + 1)));
      rr4(x, X, Y, T + (eR ? 0 : 0.5), T + (eB ? 0 : 0.5), eT && eL ? R : 0, eT && eR ? R : 0, eB && eR ? R : 0, eB && eL ? R : 0); if (bodyPat) { x.fillStyle = bodyPat; x.fill(); x.fillStyle = `rgba(10,8,18,${Math.min(0.65, 0.1 * d + (themeIdx === 0 ? 0.26 : 0.1))})`; x.fill(); } else { x.fillStyle = g; x.fill(); } // painted: deeper tiles sit in shadow
      x.save(); x.clip();
      if (at(tx, ty) === 'H') { // a climbing panel: dark plate, rivets, hazard paint on the open sides
        x.fillStyle = IRON; x.fillRect(X, Y, T + 0.5, T + 0.5);
        x.fillStyle = SLATE; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(X + 8 + i * 12, Y + 8 + j * 12, 2.2, 0, Math.PI * 2); x.fill(); }
        for (const [ex, on] of [[X, eL], [X + T - 6, eR]]) if (on) { x.fillStyle = YEL; x.fillRect(ex, Y, 6, T); x.fillStyle = OL; for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(ex, Y + i * 10); x.lineTo(ex + 6, Y + i * 10 + 5); x.lineTo(ex + 6, Y + i * 10 + 10); x.lineTo(ex, Y + i * 10 + 5); x.fill(); } }
      } else {
        if (eT) { if (edgePat) { edgePat.setTransform(new DOMMatrix().translate(0, Y).scale(EH / eim.naturalHeight)); x.fillStyle = edgePat; x.fillRect(X, Y, T + 0.5, EH); } else { x.fillStyle = th.band; x.fillRect(X, Y, T + 0.5, 13); } }
        else if (!gp && hash(tx, ty, 5) % 4 === 0) { x.fillStyle = 'rgba(21,22,28,0.2)'; rr(x, X + 4 + hash(tx, ty, 6) % 10, Y + 7 + hash(tx, ty, 7) % 18, 22, 8, 4); x.fill(); } // a few quiet marks so a big wall is not one flat slab
      }
      x.restore();
    }
    if (gp) { // the painted ground: one fill for every solid tile at once (below the coloured band), so no tile edge can show
      x.beginPath();
      for (let ty = ay; ty <= by; ty++) for (let tx = ax; tx <= bx; tx++) {
        if (!isS(tx, ty) || ghost(tx, ty) || at(tx, ty) === 'H' || crumbles.has(ty * COLS + tx)) continue;
        const X = tx * T, y0 = ty * T + (S(tx, ty - 1) ? 0 : 13), y1 = ty * T + T, eB = !S(tx, ty + 1), l = eB && !S(tx - 1, ty) ? R : 0, r = eB && !S(tx + 1, ty) ? R : 0;
        x.moveTo(X, y0); x.lineTo(X + T, y0); x.lineTo(X + T, y1 - r); if (r) x.quadraticCurveTo(X + T, y1, X + T - r, y1); x.lineTo(X + l, y1); if (l) x.quadraticCurveTo(X, y1, X, y1 - l); x.closePath();
      }
      x.globalCompositeOperation = 'soft-light'; x.fillStyle = gp; x.fill(); x.globalCompositeOperation = 'source-over';
    }
    // the band's highlight and the shadows, one rectangle per run of tiles: see-through paint laid tile by tile would show a seam at every tile
    for (let ty = ay; ty <= by; ty++) for (const top of [true, false]) {
      const on = tx => tx >= 0 && tx < COLS && isS(tx, ty) && !ghost(tx, ty) && at(tx, ty) !== 'H' && !crumbles.has(ty * COLS + tx) && !S(tx, top ? ty - 1 : ty + 1);
      for (let tx = 0; tx < COLS; tx++) { if (!on(tx)) continue; let e = tx; while (on(e + 1)) e++;
        const X0 = tx * T, X1 = (e + 1) * T, Y = ty * T, a = S(tx - 1, ty) ? 0 : 9, b = S(e + 1, ty) ? 0 : 9;
        if (top) { if (!edgePat) { x.fillStyle = 'rgba(255,255,255,0.45)'; x.fillRect(X0 + a, Y + 4.5, X1 - X0 - a - b, 2.5); } x.fillStyle = 'rgba(21,22,28,0.28)'; x.fillRect(X0 + 2, Y + EH, X1 - X0 - 4, 5); }
        else { x.fillStyle = 'rgba(21,22,28,0.3)'; x.fillRect(X0 + a, Y + T - 5, X1 - X0 - a - b, 5); }
        tx = e; }
    }
    if (hairline.size) { // hairline cracks: short, thin, low contrast. There if you look, gone if you run
      x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
      for (const key of hairline) { const tx = key % COLS, ty = (key - tx) / COLS; if (rect && (tx < ax || tx > bx || ty < ay || ty > by)) continue; if (!isS(tx, ty) || crumbles.has(key)) continue;
        const segs = crackPath(hash(tx, ty, 7)).slice(0, 6);
        for (const [w, col, off] of [[1.4, 'rgba(0,0,0,0.45)', 0], [0.8, 'rgba(255,255,255,0.14)', 0.9]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (const [x0, y0, x1, y1] of segs) { x.moveTo(tx * T + T / 2 + x0, ty * T + T / 2 + y0 + off); x.lineTo(tx * T + T / 2 + x1, ty * T + T / 2 + y1 + off); } x.stroke(); }
      }
      x.restore();
    }
    // the outline, in a second pass so no neighbour's fill paints over it: only edges that face open air
    const o0 = rect ? Math.max(0, ax - 1) : 0, o1 = rect ? Math.max(0, ay - 1) : 0, o2 = rect ? Math.min(COLS - 1, bx + 1) : COLS - 1, o3 = rect ? Math.min(ROWS - 1, by + 1) : ROWS - 1;
    x.strokeStyle = OL; x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
    for (let ty = o1; ty <= o3; ty++) for (let tx = o0; tx <= o2; tx++) {
      if (!isS(tx, ty) || ghost(tx, ty) || crumbles.has(ty * COLS + tx)) continue;
      const X = tx * T, Y = ty * T, eT = !S(tx, ty - 1), eB = !S(tx, ty + 1), eL = !S(tx - 1, ty), eR = !S(tx + 1, ty);
      if (eT) { x.moveTo(X + (eL ? R : 0), Y); x.lineTo(X + T - (eR ? R : 0), Y); if (eR) x.arcTo(X + T, Y, X + T, Y + R, R); }
      if (eR) { x.moveTo(X + T, Y + (eT ? R : 0)); x.lineTo(X + T, Y + T - (eB ? R : 0)); if (eB) x.arcTo(X + T, Y + T, X + T - R, Y + T, R); }
      if (eB) { x.moveTo(X + T - (eR ? R : 0), Y + T); x.lineTo(X + (eL ? R : 0), Y + T); if (eL) x.arcTo(X, Y + T, X, Y + T - R, R); }
      if (eL) { x.moveTo(X, Y + T - (eB ? R : 0)); x.lineTo(X, Y + (eT ? R : 0)); if (eT) x.arcTo(X, Y, X + R, Y, R); }
    }
    x.stroke();
    if (rect) x.restore();
    return c;
  }

  // ---------- game state ----------
  let state = 'title', stateT = 0, clock = 0;
  let li = 0, L = LEVELS[0], A = LEVELS[0], grid = LEVELS[0].map.map(r => r.split(''));
  let spikes = [], portals = [], debris = [], crushers = [], parts = [], texts = [], movers = [], blocks = [], timers = [], hazards = [], bullets = [];
  let runSeed = 1, forcedVariant = -1, variantIdx = 0;
  let moved = false, pendingChasers = [], moveStart = 0;
  const onMove = fn => { if (moved) fn(); else pendingChasers.push(fn); };
  let charmT = 0, charmMax = 0.5;
  const charm = () => { if (!PK().charm) return 0; charmMax = PERK.charmDelay; charmT = charmMax; perkSaves++; texts.push({ t: `♥ charmed · +${PERK.charmDelay}s`, x: p.x + p.w / 2, y: p.y - 28, life: 1.2, col: '#ff5fa2', size: 20, vy: -30 }); return PERK.charmDelay; }; // Rizz perk: chasers hesitate
  // Each player gets their own trap layout per sublevel, decided once on first launch and kept forever (learnable,
  // and different from a friend's). Bots force a variant through __ti.start(i, v).
  const playerSeed = (() => { try { let s = localStorage.getItem('ti_seed'); if (!s) { s = String(1 + Math.floor(Math.random() * 1e9)); localStorage.setItem('ti_seed', s); } return +s; } catch (e) { return 7; } })();
  let laser = null, riser = null, s = {}, mem = {}, pb = { was: -1, isNew: false }, grav = 1, inverted = false, winQ = null, winFrom = null, invT = 0, invMax = 1, gravT = 0;
  // copy of one baked tile, so a breaking tile and its fragments keep the exact concrete they were disguised as
  const tileImg = (tx, ty) => { if (!tileLayer) return null; const c = mk(T * tk, T * tk); c.getContext('2d').drawImage(tileLayer, tx * T * tk, ty * T * tk, T * tk, T * tk, 0, 0, T * tk, T * tk); return c; };
  // break a tile into n×n chunks of its own picture that tumble away, plus dust
  function shatter(tx, ty, img, n, dy = 0, delay = 0, kick = 1) {
    const sz = T / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) debris.push({
      x: tx * T + i * sz, y: ty * T + dy + j * sz, w: sz, h: sz, img, sx: i * sz, sy: j * sz,
      vx: ((i + 0.5) / n - 0.5) * 140 * kick + (Math.random() - 0.5) * 40, vy: -Math.random() * 90 * kick - (1 - j / n) * 40,
      r: 0, vr: (Math.random() - 0.5) * 9, d: delay + Math.random() * 0.04,
    });
    puff(tx * T + T / 2, ty * T + dy + 4, 5);
    for (let i = 0; i < 6; i++) parts.push({ x: tx * T + Math.random() * T, y: ty * T + dy + Math.random() * T, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 120, life: 0.5, max: 0.5, sz: 1.5 + Math.random() * 2, col: '#6c717c', g: 1100 });
  }
  let deaths = store.get('deaths', 0) | 0, levelDeaths = 0, lastTaunt = -1;
  let aura = store.get('aura', START_AURA) | 0, streak = store.get('streak', 0) | 0, lastDay = store.get('lastDay', '');
  let skin = store.get('skin', 'classic'), owned = store.get('owned', ['classic']), cleared = store.get('cleared', []), best = store.get('best', 0) | 0;
  let unlocked = clamp(store.get('unlocked', 1) | 0, 1, WORLDS.length), selWorld = clamp(store.get('selWorld', 0) | 0, 0, unlocked - 1);
  // The owner's codes (typed under FRIEND'S CODE, or CODE in the shop): invincible, restart on the same level, every world open.
  // Only their hashes are in the build. They stay on until MAIN MENU is pressed and are never saved.
  const cheat = { god: false, level: false, worlds: 0, pick: false, keep: false }; // keep: test mode stays on through MAIN MENU until the code is typed again
  // Practice: one level alone, nothing counts.
  let practice = false; // worlds: 0 = off, else the real number of open worlds to go back to
  const cyrb = str => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); a = Math.imul(a ^ ch, 2654435761); b = Math.imul(b ^ ch, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return 4294967296 * (2097151 & b) + (a >>> 0); };
  const OWNER = { 7109336230515687: 'pick' }; // v2.59: the only owner code left is ANY LEVEL (the user removed the rest)
  function cheatOff() { if (cheat.keep) return; /* test mode (the all-in-one code) survives MAIN MENU */ if (cheat.worlds) { unlocked = cheat.worlds; selWorld = Math.min(selWorld, unlocked - 1); } cheat.god = cheat.level = false; cheat.worlds = 0; }
  function owner(code) {
    const k = OWNER[cyrb(String(code || '').toLowerCase().replace(/[^a-z0-9]/g, ''))]; if (!k) return false;
    if (k === 'pick') { cheat.pick = !cheat.pick; cheat.keep = cheat.pick; if (cheat.pick && !cheat.worlds) { cheat.worlds = unlocked; unlocked = WORLDS.length; } toast(cheat.pick ? 'ANY LEVEL: on. PRACTICE is now 🔧 ANY LEVEL (a real run from there).' : 'ANY LEVEL: off'); sfx.win(); return true; }
    return false;
  }
  if (!SKINS[skin]) skin = 'classic';
  const toasts = [], gibs = []; let deathFx = null, bossKO = 0;
  let hits = [], auraShown = aura, auraPulse = 0;
  const toast = text => { if (state === 'play') toasts.length = 0; toasts.push({ text, t: 2.6 }); }; // during play only the newest one shows
  // aura chips. Gains: a gold chip lifts, sparkles and flies into the HUD counter. Losses: a red chip cracks, shakes and
  // drops while the counter shudders.
  let auraShake = 0, auraFlash = 0, auraDelta = 0, auraDeltaT = 0; // flash: +1 gold / −1 red fade; delta: the running change shown beside the counter
  const noteAura = n => { auraDelta = (auraDeltaT > 0 ? auraDelta : 0) + n; auraDeltaT = 1.6; auraFlash = n > 0 ? 1 : -1; };
  const floatText = (t, col, hud = true) => {
    const loss = col === '#e0312f', x = p.x + p.w / 2, y = p.y - (loss ? 74 : 18); // a loss floats clear of the body, so the death itself reads
    const m = /^([+−-])(\d+) AURA/.exec(t); if (m) noteAura((m[1] === '+' ? 1 : -1) * +m[2]);
    texts.push({ t, x, y, life: loss ? 1.2 : 1.5, col, size: loss ? 26 : 30, hud, loss, vy: loss ? -22 : -60 });
    if (loss) auraShake = 1;
    else for (let i = 0; i < 10; i++) parts.push({ x: x + (Math.random() - 0.5) * 50, y: y + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 80, life: 0.9, max: 0.9, sz: 2 + Math.random() * 3, col: '#ffe08a', g: -60 });
  };
  const saveMeta = () => {
    store.set('aura', aura); store.set('streak', streak); store.set('lastDay', lastDay); store.set('skin', skin); store.set('owned', owned);
    store.set('cleared', cleared); store.set('best', best); store.set('unlocked', cheat.worlds || unlocked); store.set('selWorld', selWorld);
    try { if (window.ONLINE) ONLINE.saveSoon(); } catch (e) { /* offline layer missing */ }
  };

  // No checkpoints: a death anywhere past a world's first sublevel restarts that world.
  // No checkpoints anywhere: every death past a world's first sublevel restarts that world from sublevel 1.
  const gateOf = () => 0;
  // Spice: random per-attempt events on top of the fixed variant. All cosmetic or physical-but-avoidable (the easy-mode popup
  // is a block like the ad). Chosen fresh every attempt so no two tries feel identical.
  const NPC_LINES = ['gg', 'skip this one fr', 'the exit is fake btw', 'i did this first try', 'bro is still here?', 'jump. no wait.', 'you dropped this: 👑', 'my cousin beat this blindfolded', 'the floor is lava. jk. spikes.', 'i rated this trap 1 star. it rated me 0.', 'not an npc. you are tho.', 'lock in.'];
  let mercy = false, runDeaths = 0, perkSaves = 0, saveT = 0, runStartMs = Date.now(); // runStartMs: when this attempt at the world (or the custom level) began, for the boards
  // perkSaves: times the skin's perk made the difference this world run // deaths since this world run started (Flawless achievement)
  // CHAOS ∞: one endless run of single-screen rooms, a checkpoint every 5 (a death sends you back to it); from room 6 the
  // game-changing curveballs join, and room 10, 15, 20… are blackouts;
  // rooms come from your unlocked worlds, later worlds mix in as you go deeper, the tempo ramps to World 5's, a fresh trap
  // variant every room. Deaths are free; only rooms past your best pay aura (so it cannot be farmed).
  let endless = null; // { depth, best, seed }
  const ENDLESS_TEMPO = d => Math.min(1.25, 1 + 0.012 * d);
  function endlessPool(d) {
    const top = Math.min(unlocked - 1, Math.floor(d / 4)), out = []; // a new world joins the pool every 4 rooms
    for (let i = 0; i < LEVELS.length; i++) { const L0 = LEVELS[i]; if (worldOf(i) <= top && L0.map.length === 18 && L0.map[0].length === 32 && !L0.intro && !L0.absent) out.push(i); }
    return out;
  }
  function endlessRoom(d) { const pool = endlessPool(d), late = pool.filter(i => worldOf(i) === Math.min(unlocked - 1, Math.floor(d / 4))); const from = late.length && hash(endless.seed, d, 3) % 3 ? late : pool; return from[hash(endless.seed, d, 9) % from.length]; }
  function startEndless() {
    endless = { depth: 0, said: {}, best: store.get('endlessBest', 0) | 0, seed: 1 + Math.floor(Math.random() * 1e9) }; chaos = true; runSeed = endless.seed;
    loadLevel(endlessRoom(0)); cardText = { big: 'CHAOS ∞', small: 'a checkpoint every 5 rooms. how deep can you go?' }; cardT = 0;
  }
  const blackout = () => !!endless && endless.depth >= 9 && endless.depth % 5 === 4;
  const CHAOS_HYPE = { 5: 'checkpoint. chat is awake now. the curveballs are real from here.', 9: 'room 10. lights out. every fifth room is a blackout now. vibes only.',
    15: 'room 16?? my mom just followed. do not embarrass me.', 20: 'tempo is maxed. you are faster than my wi-fi. respectfully, how.',
    30: "ok you're him. stream is NOT ending tho.", 50: 'fifty rooms. this is my whole channel now.' };
  function endlessNext() {
    endless.depth++;
    if (endless.depth > endless.best) { endless.best = endless.depth; store.set('endlessBest', endless.best); aura += 2; auraPulse = 1; saveMeta(); floatText('+2 AURA · new depth', '#f2c400'); if (endless.depth >= 10) unlock('chaos'); }
    loadLevel(endlessRoom(endless.depth)); fade = 1; sfx.whoosh();
    cardText = blackout() ? { big: `ROOM ${endless.depth + 1} · BLACKOUT`, small: 'lights out. the spikes are still there.' } : { big: `ROOM ${endless.depth + 1}`, small: `${L.title} · tempo ×${ENDLESS_TEMPO(endless.depth).toFixed(2)}` }; cardT = 0;
    if (CHAOS_HYPE[endless.depth] && !endless.said[endless.depth]) { endless.said[endless.depth] = 1; say(CHAOS_HYPE[endless.depth]); } // once per run, not on every checkpoint replay
  }

  let spiceAt = 0, chaos = false, attemptStart = 0, idleT = 0, flips = [], idleSaid = false, paceSaid = false, gapSaid = false, nearSaid = false;
  // Curveballs. Levels play the same every time (same traps, same props), so worlds 1–4 only get jokes. World 5 (one per
  // level attempt) and the Daily also get the ones that touch the game: popup block, picture freeze, gravity + hands.
  const SPICE = [
    () => say(['Pro tip: jump now. Trust.', 'Hold still for 3 seconds. Trust me.', 'There is a secret exit behind you. trust.', 'The next trap is a lie. This sentence too.', 'Your friend did this one first try. Allegedly.'][Math.floor(Math.random() * 5)]),
    () => G.card('LEVEL SKIPPED', 'jk. you wish.'),
    () => toast('🏆 Achievement: still here'),
    () => { auraShown = -99; auraShake = 0.6; texts.push({ t: 'AURA −∞', x: p.x + p.w / 2, y: p.y - 24, life: 0.8, col: '#e0312f', size: 22, vy: -30 }); },
    () => { mood('laugh', 1.2); say('lol'); },
  ];
  const SPICE_DAILY = [
    () => { lagT = 0.3; lagShown = false; toast('Connection lost. jk, it was never connected.'); },
    () => { const kind = levelDeaths >= 4 ? 'easy' : 'rate'; G.popup(kind, p.x + p.w / 2 + 260, 0.8); G.later(3.3, () => { const i = blocks.findIndex(b => b.kind === kind); if (i >= 0) { burst(blocks[i].x + blocks[i].w / 2, blocks[i].y + blocks[i].h / 2, 12, ['#f4f1ff']); blocks.splice(i, 1); sfx.pop(); } }); }, // closes itself: never a permanent wall
    () => upsideDown(8),
  ];
  let manifest = 0, rewinding = false, rewindCard = null; // Delulu: a charged MANIFEST (one every 10 deaths), spent by a death on level 3+
  const SAVES = 3; let saves = 0; // sponsor saves per world run, from level 2: one short ad each (instant with NO ADS); a world restart refills them
  let lives = 0; // one save per world run (GOAT halo / Menace terror), armed when a world starts from level 1
  let shieldT = 0, lockT = 99; // GOAT shield seconds left; Sigma LOCK IN: seconds since a hazard was last in range (drives the rings), no time scaling anywhere
  // Delulu charges MANIFEST with deaths it did not absorb; the charge persists across sessions
  function chargePerks(wasLives, wasM) {
    if (li < 0) return; const pk = PK();
    if (pk.manifest && !wasM && ++rwC >= PERK.rewindCharge) { rwC = 0; (() => { manifest = 1; store.set('rwReady', 1); G.later(0.4, () => { texts.push({ t: 'MANIFEST CHARGED ✨', x: p.x + p.w / 2, y: p.y - 40, life: 1.6, col: '#ffa6e8', size: 24, vy: -30 }); sfx.achievement(); }); })(); }
    if (pk.manifest) store.set('rwCharge', rwC);
  }
  let contSaid = false;
  function afterDeath() { contSaid = false; const wl = lives, wm = manifest; afterDeath0(); if (lives === wl && manifest === wm) chargePerks(wl, wm); }
  function afterDeath0() {
    if (cheat.level || practice) { resetAttempt(); return; } // the owner's code, or practice: the same level again, wherever it is in the world
    if (endless) { // CHAOS ∞: a checkpoint every 5 rooms (rooms 1, 6, 11…); a death sends you back to it
      const cp = Math.floor(endless.depth / 5) * 5;
      if (endless.depth === cp) { resetAttempt(); return; }
      endless.depth = cp; loadLevel(endlessRoom(cp)); fade = 1; sfx.whoosh(); cardText = { big: `CHECKPOINT · ROOM ${cp + 1}`, small: 'every 5 rooms. back you go.' }; cardT = 0; return;
    }
    if (li < 0 || subOf(li) === gateOf(li)) { resetAttempt(); return; }
    if (manifest > 0 && subOf(li) >= 2) { // Delulu: rewind one sublevel instead of the restart screen; from level 3 on (2 → 1 is just a restart)
      manifest--; store.set('rwReady', manifest); perkSaves++; sfx.whoosh(); const small = 'the game believed you. one level back, not the start.';
      rewinding = true; rewindCard = { big: 'MANIFESTED ✨', small }; startLoad(li - 1);
      return;
    }
    if (lives > 0) { lives--; perkSaves++; slowT = 0.7; resetAttempt(); const m = PK().terror; say(m ? 'the level got scared and gave you a redo. same spot. once per run.' : 'Halo spent. Same spot, no restart. New halo next run.'); floatText(m ? 'TERROR · the level flinched' : 'HALO · respawn here', m ? '#ff3b1f' : '#f2c400', false); burst(p.x + p.w / 2, p.y + p.h / 2, 30, m ? ['#ff3b1f', '#ff8c28', '#1a0a0a'] : ['#ffd76a', '#fff6d0', '#ffffff']); return; }
    pb.pct = Math.round(100 * clamp((p.x - 2 * T) / Math.max(T, LW - 6 * T), 0, 0.99));
    { const far = subOf(li), key = 'reach' + worldOf(li), was = store.get(key, -1); pb = { was, isNew: far > was, pct: pb.pct }; if (far > was) store.set(key, far); } // how far you got: beating your own best is the reason to go again
    state = 'continue'; stateT = 0;
    if (pb.isNew && !holdContinue()) toast(`★ NEW BEST · reached ${subOf(li) + 1}/${sizeAt(li)}`);
  }
  // The death screen stays up only when there is something to read or choose: a new best in this world, the last level's slow-motion kill,
  // or a sponsor save on offer (from level 2, while this run has saves left).
  const sponsorSave = () => !!MONEY() && !endless && li >= 0 && saves > 0 && subOf(li) >= 1;
  const SAVE_SAY = ['sponsored by caffeine. go.', "the sponsor believes in you. i don't.", "last sponsor. after this you're on your own, unc."];
  const adBlocked = () => { const M = MONEY(); return !!(M && M.adBlocked && M.adBlocked()); };
  function useSave() { // v2.59: a save is paid for with a watched ad (NO ADS owners: free). No ad, no save
    const go = () => { if (state !== 'continue' || saves <= 0) return; saves--; resetAttempt(); say(SAVE_SAY[SAVES - 1 - saves] || SAVE_SAY[0]); narr.restoreAt = clock + 3; mood('sus', 2); floatText(`SAVE · ${saves}/${SAVES} left`, '#7fd8ff', false); };
    if (store.get('adsFree', false)) go(); else if (canReward()) watchAd(go); else toast(adBlocked() ? 'ad blocker on: saves need one ad. turn it off for this site, or get NO ADS.' : 'the ad is still loading. try again in a few seconds.');
  }
  const holdContinue = () => !!soClose || sponsorSave(); // a new best no longer stops you: it is a banner on the way back in (afterDeath0)
  let quick = false;
  function quickRestart() { stuckOffer(); quick = true; loadLevel(li - subOf(li) + gateOf(li)); quick = false; state = 'play'; stateT = 0; fade = 1; sfx.whoosh(); }
  function restartRun() { const go = () => { stuckOffer(); sfx.whoosh(); if (li < 0) loadLevel(-1); else startLoad(li - subOf(li) + gateOf(li)); }; if (li >= 0 && (sessDeaths[worldOf(li)] || 0) >= 3) afterBreak(go, true); else go(); } // from the third death in a world this session, a restart may be an ad break (afterBreak decides)
  // Pause menu: resume, restart (sublevel 1 / gate / custom retry) or back to the title.
  function pause() { if (state === 'play') { state = 'pause'; stateT = 0; cardT = 9; input.l = input.r = input.j = false; sfx.pop(); } }
  function resume() { state = 'play'; stateT = 0; }
  function toTitle() { cheatOff(); practice = false; challenge = null; flipT = darkT = lagT = 0; chaos = false; endless = null; state = 'title'; stateT = 0; hudHidden = false; if (li < 0 && customFrom === 'editor' && window.__editor) state = 'editor'; }
  // 7-day calendar: claimed days lit, today pulsing, tomorrow's reward shown. Tap CLAIM to dismiss.
  function drawLoginCard() {
    hits = []; // modal: nothing under it is tappable
    const c = loginCard; c.t += 1 / 60;
    ctx.fillStyle = 'rgba(5,4,10,0.72)'; fillView();
    const cw = 760, chh = 330, x = W / 2 - cw / 2, y = H / 2 - chh / 2 - 20, day = (c.streak - 1) % 7;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(ctx, x + 4, y + 10, cw, chh, 18); ctx.fill();
    rr(ctx, x, y, cw, chh, 18); ctx.fillStyle = '#1a1c23'; ctx.fill(); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `400 46px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(c.first ? 'DAY 1. YOU SHOWED UP.' : `DAY ${c.streak} · STREAK`, W / 2, y + 42);
    ctx.font = `italic 600 16px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.7)';
    ctx.fillText(c.first ? `${START_AURA} aura to your name. Come back tomorrow, the ladder starts.` : `+${c.gain} AURA banked. Miss a day and the ladder resets. No cap.`, W / 2, y + 78);
    const n = LOGIN.length, bw = 86, gap = 12, bx0 = W / 2 - (n * bw + (n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) {
      const bx = bx0 + i * (bw + gap), by = y + 110, claimed = c.first ? false : i <= day, today = !c.first && i === day, hot = today || (c.first && i === 0), pulse = hot ? 1 + Math.sin(c.t * 6) * 0.04 : 1; // hot: where you are on the ladder
      ctx.save(); ctx.translate(bx + bw / 2, by + 55); ctx.scale(pulse, pulse);
      rr(ctx, -bw / 2, -55, bw, 110, 12); ctx.fillStyle = claimed ? 'rgba(242,196,0,0.18)' : 'rgba(255,255,255,0.05)'; ctx.fill();
      ctx.strokeStyle = hot ? '#f2c400' : claimed ? 'rgba(242,196,0,0.5)' : 'rgba(255,255,255,0.14)'; ctx.lineWidth = hot ? 3 : 1; ctx.stroke(); if (hot && !today) { ctx.fillStyle = 'rgba(242,196,0,0.12)'; ctx.fill(); }
      ctx.font = `800 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText(`DAY ${i + 1}`, 0, -38);
      const mg = ctx.createRadialGradient(-5, -6, 2, 0, 0, 20); mg.addColorStop(0, '#fff1b8'); mg.addColorStop(0.5, '#e5b52e'); mg.addColorStop(1, '#8a6410');
      ctx.fillStyle = claimed || today ? mg : '#3a3d45'; ctx.beginPath(); ctx.arc(0, -6, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = claimed || today ? '#5a3f08' : '#777'; ctx.font = `400 18px ${DISPLAY}`; ctx.fillText('A', 0, -5);
      ctx.font = `800 15px ${FONT}`; ctx.fillStyle = claimed || today ? '#f2c400' : 'rgba(244,241,234,0.45)'; ctx.fillText(`+${LOGIN[i]}`, 0, 24);
      if (claimed && !today) { ctx.fillStyle = '#7bc043'; ctx.font = `800 14px ${FONT}`; ctx.fillText('✓', 0, 42); }
      ctx.restore();
    }
    button(W / 2 - 120, y + chh - 62, 240, 48, c.first ? 'LET\'S GO' : 'CLAIM', () => { loginCard = null; sfx.win(); }, true);
  }
  function drawPractice() { // every level of the chosen world you have reached in a real run; tap one to play it alone
    ctx.fillStyle = '#15161c'; fillView(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `400 64px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(cheat.pick ? `🔧 ANY LEVEL · WORLD ${selWorld + 1}` : `PRACTICE · WORLD ${selWorld + 1}`, W / 2, 74);
    ctx.font = `italic 600 17px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText('any level you have reached. a death puts you back on the same level. no aura, no progress, no witnesses.', W / 2, 120);
    const first = startOf(selWorld), n = sizeOf(selWorld), reach = cheat.pick ? n - 1 : Math.min(n - 1, Math.max(0, store.get('reach' + selWorld, -1), ...cleared.filter(c => typeof c === 'number' && worldOf(c) === selWorld).map(c => subOf(c) + 1)));
    const cols = 5, bw = 228, bh = 60, x0 = W / 2 - (cols * (bw + 12) - 12) / 2;
    for (let i = 0; i < n; i++) { const x = x0 + (i % cols) * (bw + 12), y = 158 + Math.floor(i / cols) * (bh + 12), open = i <= reach;
      button(x, y, bw, bh, open ? `${i + 1} · ${LEVELS[first + i].title}` : `${i + 1} · 🔒`, () => { if (!open) { toast('reach it in a real run first.'); return; } if (cheat.pick) { practice = false; forcedVariant = -1; runSeed = 1 + Math.floor(Math.random() * 1e9); unlockAudio(); startLoad(first + i); return; } practice = true; forcedVariant = -1; runSeed = 1 + Math.floor(Math.random() * 1e9); loadLevel(first + i); }, false); }
    WORLDS.forEach((w, i) => { const open = i < unlocked; button(W / 2 - 330 + i * 134, 500, 124, 44, open ? `WORLD ${i + 1}` : '🔒', () => { if (open) { selWorld = i; saveMeta(); } }, open && i === selWorld); });
    button(70, 640, 170, 50, '← TITLE', () => { state = 'title'; stateT = 0; }, false);
  }
  function drawPause() {
    const ph = phoneUI(); // phones: the panel takes the whole screen, every plate and switch is thumb-sized
    ctx.fillStyle = 'rgba(7,8,12,0.74)'; fillView();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!ph) { ctx.font = `400 78px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('PAUSED', W / 2, 108); }
    if (!ph) { ctx.font = `italic 600 18px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.55)'; ctx.fillText('the traps are also resting. they needed it.', W / 2, 152); }
    const cw = ph ? 1220 : 800, cx0 = W / 2 - cw / 2, cy0 = ph ? 30 : 182, chh = ph ? 660 : 400;
    rr(ctx, cx0, cy0, cw, chh, 22); ctx.fillStyle = 'rgba(22,23,30,0.92)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(W / 2, cy0 + 28, 1, chh - 56); // divider
    // left: what to do next
    const lx = cx0 + 34, lw2 = ph ? 530 : 330, b1 = ph ? 100 : 72, b2 = ph ? 82 : 58, g = ph ? 18 : 20, top = ph ? 96 : 34;
    if (ph) { ctx.textAlign = 'left'; ctx.font = `400 60px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('PAUSED', lx, cy0 + 52); ctx.textAlign = 'center'; }
    button(lx, cy0 + top, lw2, b1, 'RESUME', resume, true);
    button(lx, cy0 + top + b1 + g, lw2, b2, li < 0 ? 'RETRY LEVEL' : `RESTART FROM ${gateOf(li) + 1}/${sizeAt(li)}`, () => { if (li < 0) loadLevel(-1); else startLoad(li - subOf(li) + gateOf(li)); }, false);
    button(lx, cy0 + top + b1 + b2 + 2 * g, lw2, b2, li < 0 && customFrom === 'editor' ? 'BACK TO EDITOR' : 'MAIN MENU', () => { quitDare(); afterBreak(toTitle, true); }, false);
    const iy = cy0 + top + b1 + 2 * b2 + 3 * g + (ph ? 28 : 18);
    ctx.textAlign = 'left'; ctx.font = `700 ${ph ? 21 : 13}px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.5)';
    ctx.fillText(li < 0 ? (customFrom === 'daily' ? `Daily #${custom.daily}` : 'custom level') : `World ${worldOf(li) + 1} · ${WORLDS[worldOf(li)].name} · level ${subOf(li) + 1}/${sizeAt(li)}`, lx + 4, iy);
    ctx.fillText(`☠ ${levelDeaths} on this level · ${deaths} total`, lx + 4, iy + (ph ? 32 : 24));
    if (MONEY() && MONEY().privacyRequired()) { ctx.textAlign = 'center'; button(ph ? lx : W / 2 + 34, ph ? iy + 60 : cy0 + 396, ph ? lw2 : 332, ph ? 62 : 44, 'PRIVACY CHOICES (ADS)', () => MONEY().showPrivacyOptions(), false); }
    // right: switches
    if (chatOn === null) chatOn = store.get('chatOn', true);
    const rx = W / 2 + 34, rw = ph ? 560 : 332, RH = ph ? 78 : 48, step = ph ? 88 : 54;
    ctx.textAlign = 'left'; ctx.font = `800 ${ph ? 18 : 13}px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.5)'; ctx.fillText('SETTINGS', rx + 4, cy0 + (ph ? 40 : 44));
    const row = (y, label, sub, on, fn, chip) => {
      rr(ctx, rx, y, rw, RH, 14); ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
      ctx.textAlign = 'left'; ctx.font = `800 ${ph ? 27 : 16}px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(label, rx + 18, y + (sub ? RH * 0.36 : RH / 2));
      if (sub) { ctx.font = `600 ${ph ? 18 : 11.5}px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.5)'; ctx.fillText(sub, rx + 18, y + RH * 0.72, rw - (ph ? 190 : 140)); }
      if (chip) { ctx.font = `800 ${ph ? 19 : 13}px ${FONT}`; const tw = ctx.measureText(chip).width + (ph ? 30 : 22), chH = ph ? 38 : 26; rr(ctx, rx + rw - 16 - tw, y + (RH - chH) / 2, tw, chH, chH / 2); ctx.fillStyle = on ? '#f2c400' : 'rgba(255,255,255,0.12)'; ctx.fill(); ctx.textAlign = 'center'; ctx.fillStyle = on ? '#14120a' : '#d8d6cf'; ctx.fillText(chip, rx + rw - 16 - tw / 2, y + RH / 2 + 1); }
      else { const tW = ph ? 72 : 52, tH = ph ? 38 : 28, sx = rx + rw - tW - 18, sy = y + (RH - tH) / 2; rr(ctx, sx, sy, tW, tH, tH / 2); ctx.fillStyle = on ? '#f2c400' : 'rgba(255,255,255,0.14)'; ctx.fill(); ctx.fillStyle = on ? '#14120a' : '#d8d6cf'; ctx.beginPath(); ctx.arc(sx + (on ? tW - tH / 2 : tH / 2), sy + tH / 2, tH / 2 - 4, 0, Math.PI * 2); ctx.fill(); }
      hits.push({ x: rx, y, w: rw, h: RH, fn: () => { fn(); sfx.tick(); } });
    };
    { // the one you change most first
      const rows = [
        ['SOUND', null, sndMode !== 'off', () => setSnd({ all: 'novoice', novoice: 'off', off: 'all' }[sndMode]), SND[sndMode]],
        ['NARRATOR', null, true, () => { const o = Object.keys(LANGS); setLang(o[(o.indexOf(lang) + 1) % o.length]); }, LANGS[lang] || LANGS.en],
        ['STREAM CHAT', null, chatOn, () => { chatOn = !chatOn; store.set('chatOn', chatOn); }],
        ['FRAME RATE', fpsSub(), saverMode !== 'auto', () => setFps({ auto: '60', 60: 'max', max: 'on', on: 'auto' }[saverMode]), FPS_CHIP[saverMode]],
        ['BIG BUTTONS', 'larger touch pads', padK > 1, () => { padK = padK > 1 ? 1 : 1.25; store.set('bigPads', padK > 1); }],
      ];
      rows.forEach(([l, sb, on, fn, chip], n) => row(cy0 + (ph ? 62 : 62) + n * step, l, sb, on, fn, chip));
    }
    ctx.textAlign = 'center';
  }
  const FPS_CHIP = { auto: 'AUTO', on: '30', 60: '60', max: '120' };
  function setFps(v) { saverMode = FPS_CHIP[v] ? v : 'auto'; store.set('saver', saverMode); resize(); }
  const fpsSub = () => (saverOn() ? '30 fps · longer battery' : saverMode === 'max' ? 'as smooth as your screen' : saverMode === '60' ? '60 fps' : 'smooth · 30 at 20% battery') + (!saverOn() && fdEma < 40 ? ` · ${Math.round(1000 / fdEma)} fps` : '');
  let lastWorldGain = 0, wcSpark = true;
  let gpOn = false;
  function worldClear(fin) {
    { const M = MONEY(); if (M && M.happy) M.happy(); }
    flipT = darkT = lagT = 0;
    if (li < 0) {
      state = 'worldclear'; stateT = 0; fade = 0; sfx.win();
      if (window.__editor && customFrom === 'editor') { window.__editor.verified(custom, levelDeaths); unlock('architect'); }
      if (customFrom === 'daily') { const k = 'daily' + custom.daily, prev = store.get(k, null), dd = dailyDeaths(); if (window.ONLINE && !cheat.god && !cheat.level && !cheat.worlds) try { ONLINE.dailyClear({ deaths: dd, ms: Date.now() - runStartMs }); } catch (e) { /* optional */ } if (prev === null || dd < prev) store.set(k, dd); if (prev === null) { unlock('daily1'); if (bump('dailies') >= 5) unlock('daily5'); aura += DAILY_AURA; saveMeta(); floatText(`+${DAILY_AURA} AURA · daily`, '#f2c400'); } }
      else if (customFrom === 'title' && custom.rows) {
        // friend's levels: +5 once per level, at most 3 rewarded levels per day (codes are free to mint)
        const k = 'cl_' + (window.CUSTOM ? window.CUSTOM.hashRows(custom.rows) : custom.title), dayKey = 'fl_' + localDay(new Date()), n = store.get(dayKey, 0) | 0;
        if (!store.get(k, false) && n < FRIEND_CAP_PER_DAY) { store.set(k, true); store.set(dayKey, n + 1); unlock('friend'); aura += FRIEND_AURA; saveMeta(); floatText(`+${FRIEND_AURA} AURA · friend's level (${n + 1}/${FRIEND_CAP_PER_DAY} today)`, '#f2c400'); }
        else floatText(store.get(k, false) ? 'already cleared. no aura.' : 'friend quota done for today.', '#9aa0aa', false);
      }
      return;
    }
    const w = worldOf(li);
    if (window.ONLINE && !cheat.god && !cheat.level && !cheat.worlds) try { ONLINE.worldClear({ world: w + 1, deaths: wDeaths[w] || 0, ms: Date.now() - runStartMs }); } catch (e) { /* optional */ }
    { const d = wDeaths[w] || 0, g = gradeOf(d), best = store.get('grades', {}); lastGrade = { g, d, best: best[w] }; if (!best[w] || 'SABCJ'.indexOf(g) < 'SABCJ'.indexOf(best[w])) { best[w] = g; store.set('grades', best); } wDeaths[w] = 0; store.set('wd', wDeaths); }
    wcDoubled = false; if (w < PROG.length) offerUp(PROG[w], `WORLD ${w + 1} CLEARED`); if (w === 0 && !store.get('w1At', 0)) store.set('w1At', Date.now());
    state = 'worldclear'; stateT = 0; fade = 0; if (!fin) { sample('s_airhorn', 0.15, 1, 0.25); voice(vk(L.tower ? 'k_top' : pick('wc1', 'wc2')), 0.4, 1.7, true); } /* softer than his usual 0.6: the clear screen is quiet and these clips run hot (the user found it too loud) */ // the stream celebrates, then he admits it (after a tower: "he actually did it")
    if (cheat.worlds && w + 2 > cheat.worlds) cheat.worlds = Math.min(WORLDS.length, w + 2); // a world cleared while every world is open still counts afterwards
    if (w + 2 > unlocked) unlocked = Math.min(WORLDS.length, w + 2);
    const firstW = !cleared.includes('w' + w), gainW = (firstW ? WORLD_AURA : RECLEAR_AURA) + (chaos ? 10 : 0); lastWorldGain = gainW; wcSpark = false; chaos = false;
    if (firstW) cleared.push('w' + w);
    if (window.NOTIFY && NOTIFY.on && !store.get('nAsked', false)) { store.set('nAsked', true); G.later(2.6, () => { toast(lang === 'in' ? 'notifications on kar. taaki yaad dila sakun tu kitna bura hai. 🔔' : lang === 'uk' ? "turn on notifications, mate. so I can remind you how bad you are. 🔔" : 'turn on notifications. so I can remind you how bad you are. 🔔'); G.later(1.4, () => NOTIFY.ask()); }); } // asked once here, once more at a quit dare
    if (w === 0) unlock('world1'); if (w === 2) unlock('world3'); if (runDeaths === 0) unlock('deathless_world'); if (chaos) unlock('chaos');
    if (WORLDS.every((_, k) => cleared.includes('w' + k))) unlock('all_worlds');
    if (WORLDS.every((_, k) => cleared.includes('w' + k)) && !store.get('allBonus', false)) { store.set('allBonus', true); aura += ALL_WORLDS_AURA; G.later(2.2, () => floatText(`+${ALL_WORLDS_AURA} AURA · ALL WORLDS`, '#f2c400')); }
    aura += gainW; auraPulse = 1; noteAura(gainW); // the clear screen shows the payout itself
    selWorld = Math.min(w + 1, unlocked - 1); saveMeta(); sfx.win();
  }
  function nextWorld() {
    shopModal = null;
    const w = worldOf(li);
    if (w + 1 < WORLDS.length) { const nx = startOf(w + 1), sc = 'to' + (w + 2); if (SCENES[sc]) playScene(sc, () => loadLevel(nx)); else loadLevel(nx); } // v2.54: a short scene: why we are moving
    else { state = 'end'; stateT = 0; fade = 1; endBurst = 0; endStamped = false; endAt = -1; stingCue = {}; narrGone = true; }
  }
  // Transition between sublevels: a panel wipes over, the next level loads behind it, a fake loading bar stalls at 99%.
  const TIPS = [
    'loading… it does not actually load. this is for the vibes.', 'tip: the floor is in on it.', 'calibrating lies…', 'downloading skill… 404.',
    'your aura is being reviewed.', 'hydrate. then suffer.', "tip: jump. or don't. both are wrong.", 'the exit is real. source: trust me bro.',
    'chat is placing bets. not on you.', 'tip: trust nothing. especially tips.', 'he said this one is easy. he says a lot of things.',
    'unc is locked in. allegedly.', 'respawning your dignity…', 'this one is free. (it is not.)',
  ];

  let loadNext = -1, loadT = 0, loadTip = '', loadLabel = '', loadWorld = '', loadHold = 0;
  function setLang(v) { lang = LANGS[v] ? v : 'en'; store.set('lang', v); loadLines(); setTimeout(() => voice(vk('r18'), 0.6, 0, true), 500); } // he says a line so you hear the choice
  let setupBack = false; // opened from the title as SETTINGS: DONE goes back instead of starting the stream
  function drawSetup() {
    ctx.fillStyle = '#0b0c11'; fillView();
    const g = ctx.createRadialGradient(W / 2, 250 + Math.sin(clock * 0.7) * 24, 40, W / 2, 260, 720); g.addColorStop(0, 'rgba(224,49,47,0.20)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; fillView();
    const u = clamp(stateT / 0.45, 0, 1), e = 1 - Math.pow(1 - u, 3); ctx.save(); ctx.globalAlpha = e; ctx.translate(0, (1 - e) * 26);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ph = phoneUI(), compact = ph || setupBack; // SETTINGS from the title: every switch on one screen; phones: thumb-sized
    if (!compact) {
      const live = Math.sin(clock * 5) > 0; rr(ctx, W / 2 - 92, 34, 184, 28, 14); ctx.fillStyle = 'rgba(224,49,47,0.18)'; ctx.fill(); ctx.font = `800 13px ${FONT}`; ctx.fillStyle = live ? '#ff5a4d' : '#a33'; ctx.fillText('●  STREAM SETUP', W / 2, 49);
      ctx.font = `400 76px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('BEFORE WE GO LIVE', W / 2, 112);
      drawNarrCam(W / 2 - 56, 160, 112); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `italic 600 20px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.78)'; ctx.fillText({ uk: '"quick setup, unc. how d\'you want me talking, bruv?"', in: '"jaldi setup kar le, unc. how should i talk, bata na."' }[lang] || '"quick setup, unc. how should i talk to you?"', W / 2, 290);
    } else { ctx.font = `400 ${ph ? 60 : 64}px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.textAlign = ph ? 'left' : 'center'; ctx.fillText(setupBack ? 'SETTINGS' : 'BEFORE WE GO LIVE', ph ? 40 : W / 2, ph ? 52 : 74); ctx.textAlign = 'center'; }
    if (chatOn === null) chatOn = store.get('chatOn', true);
    const wide = ph ? 760 : 460, bh = ph ? 64 : 44, bx0 = ph ? W / 2 - 250 : W / 2 - 230;
    const row = (y, label, opts) => {
      ctx.textAlign = 'right'; ctx.font = `800 ${ph ? 24 : 17}px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.66)'; ctx.fillText(label, bx0 - 20, y + bh / 2); ctx.textAlign = 'center';
      const bw = (wide - 12 * (opts.length - 1)) / opts.length; opts.forEach(([t, on, fn], k) => button(bx0 + k * (bw + 12), y, bw, bh, t, fn, on));
    };
    const rows = [
      ['NARRATOR', [['US', lang === 'en', () => setLang('en')], ['UK', lang === 'uk', () => setLang('uk')], ['INDIA', lang === 'in', () => setLang('in')]]],
      ['SOUND', [['ALL', sndMode === 'all', () => setSnd('all')], ['NO VOICE', sndMode === 'novoice', () => setSnd('novoice')], ['OFF', sndMode === 'off', () => setSnd('off')]]],
    ];
    if (setupBack) rows.push(
      ['STREAM CHAT', [['ON', !!chatOn, () => { chatOn = true; store.set('chatOn', true); }], ['OFF', !chatOn, () => { chatOn = false; store.set('chatOn', false); }]]],
      ['FRAME RATE', [['AUTO', saverMode === 'auto', () => setFps('auto')], ['30', saverMode === 'on', () => setFps('on')], ['60', saverMode === '60', () => setFps('60')], ['120', saverMode === 'max', () => setFps('max')]]],
      ['BIG BUTTONS', [['ON', padK > 1, () => { padK = 1.25; store.set('bigPads', true); }], ['OFF', padK <= 1, () => { padK = 1; store.set('bigPads', false); }]]]);
    const y0 = compact ? (ph ? 104 : 140) : 340, step = ph ? 84 : compact ? 60 : 60;
    rows.forEach(([l, o], n) => row(y0 + n * step, l, o));
    const done = () => { if (setupBack) { setupBack = false; state = 'title'; stateT = 0; return; } store.set('setup', true); sfx.win(); if (!store.get('seen_intro', false)) playScene('intro', introDone); else { state = 'title'; stateT = 0; titleIn = clock; } };
    if (ph) button(W - 24 - 240, 14, 240, 70, setupBack ? 'DONE' : 'GO LIVE', done, true);
    else button(W / 2 - 180, compact ? y0 + rows.length * step + 24 : 548, 360, 66, setupBack ? 'DONE' : 'GO LIVE', done, true);
    if (!setupBack) { ctx.font = `600 ${ph ? 18 : 14}px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.42)'; ctx.fillText('chat, battery saver and big buttons are in the pause menu', W / 2, ph ? 700 : 652); }
    ctx.restore();
  }
  // The towers (www/climb.js, one per world): a miss is a fall, never a death. Height is in tiles ("m") above the floor.
  let climb = null, spawnPt = { x: 0, y: 0 };
  function climbTick(dt) { // how high he stands, how far the last fall was, and what the narrator makes of it
    const C = climb.tw, h = Math.max(0, Math.round((C.FLOOR * T - (p.y + p.h)) / T));
    if (!p.onGround) { if ((climb.air += dt) > 0.75 && p.vy > 600 && !climb.whistled) { climb.whistled = true; sample('d_fall', 0.3); } return; } // a long drop whistles
    const fell = climb.ground - h; climb.ground = h; climb.air = 0; climb.whistled = false;
    if (h > climb.top) climb.top = h;
    if (h > climb.best) { climb.best = h; store.set('climbBest' + climb.k, h); }
    if (fell >= 9) { // a fall worth feeling: 9 m shakes, 15 m gets a word, the great fall always does
      shake = Math.max(shake, Math.min(0.9, fell / 40)); buzz(60); floatText(`−${fell} m`, '#e0312f', false);
      const pushed = clock - (climb.pushT || -9) < 3;
      if (fell >= 30 || (h <= 1 && fell >= 18)) { sample('s_ooh', 0.3, 1, 0.1); chatEvent('death', 'pit'); comment(pick('k_great1', 'k_great2', 'k_great3', 'k_great4'), 0.6, true); } // the great fall
      else if (pushed) comment(pick('k_push1', 'k_push2', 'k_push3'), 0.4);
      else if (fell >= 15) comment(pick('k_fall1', 'k_fall2', 'k_fall3', 'k_fall4'), 0.4);
    }
  }
  function startLoad(i) {
    loadNext = i; loadT = 0; loadTip = TIPS[hash(runSeed, i, deaths) % TIPS.length];
    loadLabel = `W${worldOf(i) + 1} · ${subOf(i) + 1}/${sizeAt(i)}`; loadWorld = String(WORLDS[worldOf(i)].name || '').toUpperCase().split('').join(' ');
    state = 'load'; stateT = 0; hudHidden = false; loadHold = 0;
  }
  function updateLoad(dt) {
    loadT += dt;
    if (loadNext >= 0 && loadT >= 0.3) { loadLevel(loadNext); loadNext = -1; state = 'load'; fade = 0; }
    if (loadNext < 0 && loadT > 0.52 && loadT < 0.56 && talking() && (loadHold += dt) < 1) loadT -= dt; // he is mid-line: the card waits a moment, not a speech
    if (loadT >= 0.78) { state = 'play'; stateT = 0; }
  }
  function drawLoad() {
    const t = loadT, slide = t < 0.22 ? 1 - ease(t / 0.22) : t > 0.56 ? -ease((t - 0.56) / 0.22) : 0; // 1 = off right, -1 = off left
    const x0 = slide * (W + 160);
    ctx.save(); ctx.translate(x0, 0);
    ctx.fillStyle = '#111318'; ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(W + 80, 0); ctx.lineTo(W + 160, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    for (let y = 0; y < H; y += 60) { const xl = -80 + y / 9, xr = W + 80 + y / 9; ctx.beginPath(); ctx.moveTo(xl + 2, y); ctx.lineTo(xl - 44, y + 30); ctx.lineTo(xl + 9, y + 60); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(xr - 2, y); ctx.lineTo(xr + 44, y + 30); ctx.lineTo(xr + 5, y + 60); ctx.closePath(); ctx.fill(); } // the panel is a jaw: teeth on both edges
    ctx.fillStyle = '#f2c400'; ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(-70, 0); ctx.lineTo(10, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 18px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(loadWorld, W / 2, 186);
    ctx.font = `400 120px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(loadLabel, W / 2, 270);
    ctx.font = `italic 600 24px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.7)'; ctx.fillText(talking() && lastLine ? `“${lastLine}”` : loadTip, W / 2, 338);
    const bw = 420, bx = W / 2 - bw / 2, by = 428, prog = t < 0.6 ? Math.min(0.99, t / 0.5) : t < 0.8 ? 0.99 : 1;
    rr(ctx, bx - 3, by - 3, bw + 6, 20, 10); ctx.fillStyle = '#15161c'; ctx.fill(); rr(ctx, bx, by, bw, 14, 7); ctx.fillStyle = '#3d4350'; ctx.fill();
    ctx.save(); rr(ctx, bx, by, Math.max(14, bw * prog), 14, 7); ctx.clip(); ctx.fillStyle = '#f2c400'; ctx.fillRect(bx, by, bw, 14); ctx.fillStyle = '#15161c'; for (let k = -1; k < bw / 20 + 1; k++) { ctx.beginPath(); ctx.moveTo(bx + k * 20 + 2, by + 14); ctx.lineTo(bx + k * 20 + 11, by + 14); ctx.lineTo(bx + k * 20 + 21, by); ctx.lineTo(bx + k * 20 + 12, by); ctx.fill(); } ctx.restore(); // hazard tape, the way the sweeper bar is painted
    { const hx = bx + bw * prog, hg = ctx.createRadialGradient(hx, by - 20, 2, hx, by - 20, 34); hg.addColorStop(0, 'rgba(244,241,234,0.22)'); hg.addColorStop(1, 'rgba(244,241,234,0)'); ctx.fillStyle = hg; ctx.fillRect(hx - 34, by - 54, 68, 68); // a soft backlight: he is dark on a dark card
      drawPlayer(hx, by - 15 - Math.abs(Math.sin(clock * 14)) * 2, 1, 0, undefined, prog < 1 ? 'walk' : 'idle'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; } // the unc jogs the bar himself
    ctx.font = `700 16px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(`${Math.round(prog * 100)}%${prog === 0.99 ? '  (stuck. relatable.)' : ''}`, W / 2, 464);
    drawNarrCam(W / 2 - 48, 504, 96);
    ctx.restore();
  }
  // Deterministic per (run, sublevel, attempt): the bot harness forces a variant, players get a fresh one each death.
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };

  // local calendar day, zero padded: same shape as the UTC dates older saves hold, and the same day daily.js uses
  const localDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let loginCard = null;
  function claimDaily() {
    const d = new Date(), today = localDay(d);
    if (lastDay === today) return;
    const yesterday = localDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
    const first = !lastDay;
    streak = first ? 0 : lastDay === yesterday ? streak + 1 : 1; lastDay = today; // first launch = day 0: nothing claimed yet, tomorrow is rung 1
    // the ladder cycles weekly: day 1 → 5 … day 7 → 40, day 8 → 5 again. First launch pays nothing (you start at exactly 10).
    const gain = streak ? LOGIN[(streak - 1) % LOGIN.length] : 0, next = LOGIN[streak % LOGIN.length];
    aura += gain; saveMeta(); if (streak >= 7) unlock('login7');
    loginCard = { streak, gain, first, t: 0 }; sfx.pop(); // drawn over the title until CLAIM (the aura is already yours)
    auraPulse = 1;
  }

  // Each skin's in-game effect: cosmetic only (particles, text, a glitch), never physics.
  let fxT = 0, fxN = 0;
  function skinFx(dt) {
    const sk = SKINS[skin], cx = p.x + p.w / 2, cy = p.y + p.h / 2, idle = p.onGround && Math.abs(p.vx) < 10, moving = Math.abs(p.vx) > 120 || !p.onGround;
    fxT += dt;
    const dash = (dx, y, w, h, col, life) => parts.push({ x: cx - p.face * dx, y, vx: 0, vy: 0, life, max: life, sz: h, w, h, col, g: 0 }); // a flat bar that stays where it was dropped and fades
    if (sk.fx === 'npc') { if (idle && fxT > 1.6) { fxT = 0; texts.push({ t: '…', x: cx + 14, y: p.y - 10, life: 1.1, col: '#9aa0aa', size: 18, vy: -14 }); }
      else if (moving && p.onGround && fxT > 0.04) { fxT = 0; dash(12, grav < 0 ? p.y + 1 : p.y + p.h - 1, 8, 2, '#8fa3c7', 0.8); } } // his route, dotted on the floor behind him
    else if (sk.fx === 'ohio') { if (moving && fxT > 0.02) { fxT = 0; fxN++; dash(16 + fxN % 2 * 8, cy + (fxN % 3 - 1) * 11, 10 + fxN * 7 % 3 * 6, 2, fxN % 2 ? '#8cff3a' : '#ff2ea6', 0.25); } } // scan lines on three fixed rows, lime then pink
    else if (sk.fx === 'rizz') { if (idle && fxT > 0.55) { fxT = 0; texts.push({ t: '♥', x: cx + (Math.random() - 0.5) * 24, y: p.y - 6, life: 1.0, col: Math.random() < 0.5 ? '#ff5fa2' : '#ffd1e6', size: 14 + Math.random() * 8, vy: -45 }); } }
    else if (sk.fx === 'menace') { if (moving && fxT > 0.03) { fxT = 0; for (let i = 0; i < 2; i++) parts.push({ x: cx - p.face * (4 + Math.random() * 10), y: cy + 4 + Math.random() * 10, vx: -p.face * 20 + (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 90, life: 0.45, max: 0.45, sz: 3 + Math.random() * 4, col: ['#ff3b1f', '#ff8a1f', '#ffd21f'][i % 3], g: -120 }); } }
    else if (sk.fx === 'grass') { if (moving && p.onGround && fxT > 0.07) { fxT = 0; parts.push({ x: cx - p.face * 8, y: p.y + p.h - 2, vx: -p.face * (30 + Math.random() * 50), vy: -70 - Math.random() * 70, life: 0.5, max: 0.5, sz: 2.5 + Math.random() * 2.5, col: Math.random() < 0.5 ? '#7bd04a' : '#3fa34d', g: 420 }); } }
    else if (sk.fx === 'ghost') { if (moving && fxT > 0.06) { fxT = 0; parts.push({ x: cx - p.face * 6, y: cy + (Math.random() - 0.5) * 28, vx: -p.face * 18, vy: -12, life: 0.6, max: 0.6, sz: 4 + Math.random() * 5, col: 'rgba(205,218,255,0.32)', g: -30 }); } }
    else if (sk.fx === 'goat') { if (moving && fxT > 0.04) { fxT = 0; parts.push({ x: cx + (Math.random() - 0.5) * 14, y: cy + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 20, vy: -20, life: 0.7, max: 0.7, sz: 1.5 + Math.random() * 2.5, col: Math.random() < 0.6 ? '#ffd76a' : '#fff6d0', g: -50 }); } }
  }
  // shortcut: test-only promo codes, remove before the store release
  const RELEASE = !!window.__TI_RELEASE; // store build: test codes and unwired store buttons are left out
  const PROMO = RELEASE ? {} : { rizz12345: { aura: 500 }, rizzler12345: { aura: 2000 }, worldall12345: { worlds: true }, boss12345: { boss: true }, reset12345: { reset: true } };
  function redeem(code) {
    if (owner(code)) return;
    const key = String(code || '').trim().toLowerCase(), c = PROMO[key];
    if (!c) { toast('Not a code. Nice try.'); sfx.die(); return; }
    if (c.reset) { try { Object.keys(localStorage).filter(k => k.startsWith('ti_')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* storage blocked */ } toast('Everything reset. Fresh unc. Reloading…'); setTimeout(() => location.reload(), 700); return; } // reusable; real Play purchases come back on the next restore
    if (c.boss) { const last = LEVELS.length - 1; toast('Boss test: the last level. Reusable.'); loadLevel(last); playScene(LEVELS[last].intro, () => startLoad(last)); return; } // reusable: straight to the final boss, entrance scene included
    const used = store.get('redeemed', []).map(u => String(u).toLowerCase()); if (used.includes(key)) { toast('Already used. Codes are one-time. Nice try.'); sfx.die(); return; } used.push(key); store.set('redeemed', used);
    if (c.aura) { aura += c.aura; auraPulse = 1; toast(`+${c.aura} AURA. Testing privileges.`); }
    if (c.worlds) { unlocked = WORLDS.length; toast('All worlds unlocked. Testing privileges.'); }
    saveMeta(); sfx.win();
  }
  // ---------- ads + purchases (www/monetize.js → window.MONEY; missing = no ads, no store) ----------
  // Rewarded ads are always the player's choice and name the reward first. The one full-screen ad sits at a natural break
  // (leaving a world-clear screen): never in World 1 or after the last world, at most once per 5 minutes, never within
  // 5 minutes of a rewarded ad, never for NO ADS owners, and a 1 s "sponsor break" card always announces it.
  const MONEY = () => window.MONEY || null;
  let adBusy = false, lastRewardAt = -1e12, lastInterAt = -1e12, breakSurprise = false, breakT = 0, breakNext = null, breakShown = false, buying = false, wcDoubled = false;
  const audioHold = on => { held = on; try { if (ac) { if (on) ac.suspend(); else ac.resume(); } } catch (e) { /* audio is optional */ } };
  const skuPrice = sku => { const M = MONEY(); return (M && M.price(sku)) || (M && M.SKUS[sku] && M.SKUS[sku].fallback) || ''; };
  const canReward = () => { const M = MONEY(); return !!(M && M.rewardedReady()); };
  const starterLeft = () => { const t0 = store.get('w1At', 0); return !store.get('starterBought', false) && t0 ? Math.max(0, 48 * 3600e3 - (Date.now() - t0)) : 0; }; // ms left on the starter offer
  function watchAd(onReward) {
    const M = MONEY(); if (!M || adBusy) return;
    if (!M.rewardedReady()) { toast('No ad ready yet. Give it a minute.'); return; }
    adBusy = true; audioHold(true);
    M.showRewarded().then(ok => { adBusy = false; audioHold(false); if (ok) { lastRewardAt = Date.now(); onReward(); } else toast('Ad closed early: no reward this time.'); }, () => { adBusy = false; audioHold(false); });
  }
  // surprise: an unannounced break at a natural pause (main menu, a restart after 3+ deaths): 35% chance, never in World 1, never
  // on the boss level, never on install day, at most one per 4 min. The game itself is never interrupted; NO ADS removes them.
  function afterBreak(next, surprise) {
    const M = MONEY(), now = Date.now(), w = li >= 0 ? worldOf(li) : -1, today = localDay(new Date()), first = store.get('firstDay', null) || (store.set('firstDay', today), today);
    const okWorld = surprise === 'menu' ? w > 0 && first !== today : surprise ? w > 0 && !(li >= 0 && L.outro === 'end') && first !== today && Math.random() < 0.35 : w > 0 && w + 1 < WORLDS.length;
    if (!M || store.get('adsFree', false) || !okWorld || now - lastInterAt < (surprise ? 240e3 : 300e3) || now - lastRewardAt < 300e3 || !(M.interstitialReady() || adBlocked())) { next(); return; }
    lastInterAt = now; breakT = clock; breakNext = next; breakShown = false; breakSurprise = surprise || false; sfx.notify();
  }
  function updateBreak() { // a second after the card goes up, the ad; then the next world
    if (!breakT || breakShown || clock - breakT < 1) return;
    breakShown = true; audioHold(true);
    const done = () => { audioHold(false); breakT = 0; const n = breakNext; breakNext = null; if (n) n(); if (breakSurprise) { const pr = skuPrice('no_ads'); toast(`that ad took 30 seconds of my life.${pr ? ` NO ADS is ${pr}.` : ''} just saying.`); } };
    if (adBlocked()) { setTimeout(done, 8000); return; } // no ad can show: the same pause an ad would take
    MONEY().showInterstitial().then(done, done);
  }
  function drawBreak() { // the stream's "brb" card: LIVE goes grey, the ad is announced, nothing under it is tappable
    hits = []; const u = clamp((clock - breakT) / 0.25, 0, 1);
    ctx.fillStyle = `rgba(7,6,14,${0.92 * u})`; fillView();
    ctx.save(); ctx.globalAlpha = u; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    rr(ctx, W / 2 - 46, H / 2 - 92, 92, 30, 7); ctx.fillStyle = '#5a5f6b'; ctx.fill(); ctx.font = `800 15px ${FONT}`; ctx.fillStyle = '#e8e8ee'; ctx.fillText('● LIVE', W / 2, H / 2 - 76);
    ctx.font = `400 72px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('brb · sponsor break', W / 2, H / 2 - 8);
    ctx.font = `600 18px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.65)'; if (adBlocked()) { ctx.fillText(`ad blocker on, so: 8 seconds of nothing instead. ${Math.max(0, Math.ceil(9 - (clock - breakT)))}…`, W / 2, H / 2 + 50); ctx.fillText('ads keep this game free. turn the blocker off here, or get NO ADS in the shop.', W / 2, H / 2 + 80); } else ctx.fillText(breakSurprise === 'menu' ? 'one short ad, then the main menu. NO ADS in the shop removes these.' : breakSurprise ? 'one short ad, then right back. NO ADS in the shop removes these.' : 'one short ad, then the next world. NO ADS in the shop removes these.', W / 2, H / 2 + 50);
    ctx.restore();
  }
  function grantSku(sku, o = {}) { // the only place a purchase pays out (monetize.js calls it once per purchase / restore)
    const M = MONEY(), info = M && M.SKUS[sku]; if (!info) return;
    let got = 0, refund = 0; const fresh = [], dup = [];
    if (info.type === 'consumable') { if (!o.restored) { got = info.aura; if (sku === 'deal_aura') store.set('dealAuraDay', localDay(new Date())); } }
    else if (!store.get('paid_' + sku, false)) { store.set('paid_' + sku, true); got = info.aura; if (info.lives) store.set('bankLives', (store.get('bankLives', 0) | 0) + info.lives); } // a one-time product's aura (and banked lives): once, the first time it is seen
    if (sku === 'starter_pack' || sku === 'aura_starter') store.set('starterBought', true);
    if (info.adsFree) store.set('adsFree', true);
    if (info.supporter) store.set('supporter', true);
    if (info.worlds) unlocked = WORLDS.length;
    for (const id of info.skins === 'all' ? Object.keys(SKINS) : info.skins || []) { // a skin you already had pays its aura price instead: never pay twice for nothing
      if (!SKINS[id]) continue;
      if (!owned.includes(id)) { owned.push(id); fresh.push(id); } else if (!o.restored && SKINS[id].price) { refund += SKINS[id].price; dup.push(SKINS[id].name); }
    }
    if (got + refund) { aura += got + refund; noteAura(got + refund); auraPulse = 1; }
    if (!o.restored) {
      if (fresh.length) { skin = fresh[fresh.length - 1]; unlock('skin1'); }
      const msg = [info.skins === 'all' ? 'EVERYTHING unlocked. every world, every skin, no ads.' : fresh.length ? `${fresh.map(id => SKINS[id].name).join(' + ')} unlocked. Equipped.` : '',
        refund ? `already had ${dup.join(' + ')}: +${refund} aura instead.` : '', got ? `+${got} AURA.` : ''].filter(Boolean).join(' ');
      if (msg) { toast(fresh.length ? msg : msg + ' the narrator saw that. he is nervous.'); if (fresh.length) sfx.win(); else sfx.achievement(); }
    } else if (got) toast(`+${got} AURA. the narrator saw that. he is nervous.`);
    if (Object.keys(SKINS).every(k => owned.includes(k))) unlock('all_skins');
    saveMeta();
  }
  // Offers: a perk skin + aura far under the everyday packs. The daily deal is one a day, picked once per local day from what you can
  // still use (a skin you own is never offered), kept until midnight. Each skin offer can be bought once ever; the aura deal once a day.
  const DEALS = ['deal_rizz', 'deal_ghost', 'deal_goat', 'deal_menace', 'deal_aura'];
  // Progression offers, one at a time for 24 h: clearing World 1-4 offers the skin that helps most in the next one; a third world
  // restart in one session offers the cheapest perk skin you still lack. Same products as the daily deal, so nothing is sold twice.
  const PROG = ['deal_rizz', 'deal_ghost', 'deal_goat', 'deal_menace'];
  function offerUp(sku, why) {
    const M = MONEY(); if (!M || M.web || !sku || !M.SKUS[sku] || dealDone(sku)) return;
    const o = store.get('offer', null); if (o && o.until > Date.now() && M.SKUS[o.sku] && !dealDone(o.sku)) return; // one live offer at a time
    store.set('offer', { sku, why, until: Date.now() + 24 * 3600e3 });
  }
  const offerNow = () => { const o = store.get('offer', null), M = MONEY(); return o && o.until > Date.now() && M && !M.web && M.SKUS[o.sku] && !dealDone(o.sku) ? o : null; };
  const restarts = {};
  function stuckOffer() { if (li < 0 || endless || !MONEY()) return; const w = worldOf(li); if ((restarts[w] = (restarts[w] || 0) + 1) === 3) offerUp(PROG.find(k => MONEY().SKUS[k] && !dealDone(k)), 'STUCK? 3 RESTARTS'); }
  const toMidnight = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d - Date.now(); };
  const dealDone = sku => (sku === 'deal_aura' ? store.get('dealAuraDay', '') === localDay(new Date()) : store.get('paid_' + sku, false) || (MONEY().SKUS[sku].skins || []).some(id => owned.includes(id)));
  function dailyDeal() {
    const M = MONEY(); if (!M || M.web) return null;
    const day = localDay(new Date()), cur = store.get('deal', null);
    if (cur && cur.day === day && M.SKUS[cur.sku]) return cur.sku;
    const ok = DEALS.filter(k => M.SKUS[k] && M.price(k) && !dealDone(k)); if (!ok.length) return null; // store not loaded yet: ask again later, don't lock the day
    const sku = ok[Math.floor((Date.now() - new Date().getTimezoneOffset() * 60e3) / 864e5) % ok.length];
    store.set('deal', { day, sku }); return sku;
  }
  // What an offer is worth: its aura plus its skins' aura prices, at the Vault's rate (the best everyday price in the shop), in the
  // player's own currency from Play. So the struck-out price is true in every country, and never a made-up number.
  const saving = sku => {
    const M = MONEY(), info = M && M.SKUS[sku], a = info && M.amount && M.amount(sku), v = a && M.amount('aura_5000'); if (!v || a.cur !== v.cur) return null;
    const eq = info.aura + (info.skins || []).reduce((t, id) => t + ((SKINS[id] && SKINS[id].price) || 0), 0), f = a.n % 1 ? 2 : 0, n = Math.round(eq * v.n / M.SKUS.aura_5000.aura * 10 ** f) / 10 ** f;
    if (!(n > a.n)) return null;
    try { return { was: new Intl.NumberFormat(undefined, { style: 'currency', currency: a.cur, minimumFractionDigits: f, maximumFractionDigits: f }).format(n), pct: Math.round((1 - a.n / n) * 100) }; } catch (e) { return null; }
  };
  function buySku(sku) {
    const M = MONEY(); if (!M || buying) return; buying = true; sfx.tick();
    M.buy(sku).then(ok => { buying = false; if (!ok) toast('No purchase. Your aura is safe. Your wallet too.'); }, () => { buying = false; toast('The store is not answering. Try again in a sec.'); });
  }
  let shopPage = 0, shopModal = null;
  function buySkin(id, sure) {
    const sk = SKINS[id];
    const what = sk.perk ? ' ' + sk.perk.split('|').slice(0, 2).join(' ') : '';
    if (owned.includes(id)) { skin = id; saveMeta(); toast(`${sk.name} equipped.${what}`); sfx.win(); return; }
    if (aura < 0) { toast(`You're ${-aura} aura in debt. The shop doesn't take IOUs. Do the Daily.`); sfx.die(); return; }
    if (aura < sk.price) { toast(`Need ${sk.price - aura} more aura. Grind, unc.`); sfx.die(); return; }
    if (!sure && sk.price) { shopModal = { buy: id, t: clock }; sfx.pop(); return; } // a tap only asks; the popup's BUY spends
    aura -= sk.price; owned.push(id); skin = id; saveMeta(); noteAura(-sk.price); unlock('skin1'); if (Object.keys(SKINS).every(k => owned.includes(k))) unlock('all_skins'); const pk = sk.perks || {}; // charged perks come ready on purchase: you see them work on your next run, no grind first
    if (pk.manifest) store.set('rwReady', 1);
    toast(`${sk.name} bought. Aura -${sk.price}.${pk.manifest ? ' MANIFEST charged and ready.' : ''}${what}`); sfx.win();
  }
  let finT = 0; // a FINALLY clear holds the win a little longer: the comeback is the moment
  let shake = 0, flash = 0, flashCol = '255,46,99', fade = 0, cardT = 9, cardText = null, hudHidden = false, fakeT = -9; // fakeT: when the last fake death began
  let jumpMult = 1, hyperT = 0, dizzyT = 0, gravMult = 1, moonT = 0;
  let alertT = -9; // v2.53: a red ! over his head the moment something big is coming (the drop, the chase)
  let powK = '', powT = 0, powLag = 0; // v2.52 the power-up you are on (one at a time) and its seconds left; powLag: the headset's next hiccup
  const POW = { // every power-up has an upside and a stupid downside; typed by the narrator, never voiced
    chai: { icon: '☕', name: 'DOUBLE JUMP', what: 'jump again in mid-air', art: 'pw_chai', col: '#e8c27a', t: 8, say: '☕ cutting chai. double jump unlocked. the shaking is free.', sayIn: '☕ cutting chai. double jump. haath kaanp rahe hain, normal hai.' },
    shake: { icon: '💪', name: 'UNPUSHABLE', what: 'bouncers and rakes cannot move you', art: 'pw_shake', col: '#c9a27a', t: 9, say: '💪 protein shake. nothing can push you now. you also walk like a fridge.', sayIn: '💪 protein shake. ab koi dhakka nahi de sakta. chal fridge jaisi rahi hai.' },
    phone: { icon: '📱', name: 'SLOW-MO', what: 'everything moves slower', art: 'pw_phone', col: '#ff6b6b', t: 6, say: '📱 phone on 1%. everything slows down. so does your phone.', sayIn: '📱 phone 1% pe. sab slow ho gaya. phone bhi.' },
    chilli: { icon: '🌶️', name: 'FIRE-PROOF', what: 'fire cannot hurt you · you cannot stop running', art: 'pw_chilli', col: '#7dff5a', t: 7, say: '🌶️ green chilli. fire cannot touch you. you cannot stop running.', sayIn: '🌶️ hari mirch. aag kuch nahi karegi. tu ruk nahi payega.' },
    headset: { icon: '🎧', name: 'SEES LIES', what: 'fake floors, doors and buttons light up', art: 'pw_headset', col: '#3ee8ff', t: 10, say: '🎧 RGB headset. you can see the fake stuff. your wifi cannot.', sayIn: '🎧 RGB headset. fake cheezein dikhengi. wifi nahi chalega.' },
    moon: { icon: '🌙', name: 'MOON BOOTS', what: 'low gravity: jump way higher', col: '#cfd8ff', t: 5, say: '🌙 moon boots. now you can fail in low gravity.', sayIn: '🌙 moon boots. ab tu chaand pe hai. wahan bhi fail hoga.' },
    drink: { icon: '⚡', name: 'HYPER', what: 'faster, and you jump further', art: 'x_can', col: '#b8ff2e', t: 3.4, say: '⚡ 2 AM energy drink. unc has entered his final form.', sayIn: '⚡ raat 2 baje ki energy drink. unc ka final form.' },
  };
  function powEnd() { if (powK === 'chai' && !p.wings) p.jumps = 1; if (powK === 'moon') { gravMult = 1; moonT = 0; } if (powK === 'drink') { runMult = 1; jumpMult = 1; hyperT = 0; } powK = ''; powT = 0; }
  function powStart(k) {
    if (powK) powEnd(); const P = POW[k]; powK = k; powT = P.t; powLag = 1.2;
    if (k === 'chai') { p.jumps = 2; p.jumpsLeft = p.onGround ? 1 : Math.max(p.jumpsLeft || 0, 1); } else if (k === 'moon') { gravMult = 0.55; moonT = P.t; } else if (k === 'drink') { runMult = 1.45; jumpMult = 1.16; hyperT = P.t; }
    burst(p.x + p.w / 2, p.y + p.h / 2, 16, [P.col, '#ffffff']); sfx.flip(); cardText = { big: P.icon + ' ' + P.name, small: `${P.what} · ${P.t} s` }; cardT = 0; say(lang === 'in' ? P.sayIn : P.say); // the big card in the middle says what it does narr.hidden = false; narr.restoreAt = clock + 2.6;
  }
  const SEES = () => !!PK().ghost || powK === 'headset'; // Ghost's eyes, or the headset's // moonT/gravMult: MOON BOOTS (v2.51) // v2.47: HYPER (the 2 AM energy drink: faster, higher) and dizzy (after a bouncer shove or a rake: he sways, a little slower)
  let runMult = 1, lagT = 0, lagShown = false, flipT = 0, darkT = 0;
  const once = new Set();
  let ghostPrev = null, ghostCur = [], ghostI = 0;
  const spikeAnim = new Map(), crumbles = new Map(), springAnim = new Map(), hairline = new Set(); // hairline: cells with a crack you only see if you look
  const narr = { text: '', shown: 0, restoreAt: 0, blink: 3, hidden: false, mood: 'smug', moodUntil: 0 };
  const mood = (m, sec) => { narr.mood = m; narr.moodUntil = clock + sec; };
  const p = {
    x: 0, y: 0, w: 26, h: 26, vx: 0, vy: 0, onGround: false, coyote: 0, buffer: 0, face: 1, sx: 1, sy: 1, blink: 2,
    trail: [], tt: 0, ride: null, lock: 0, wc: 0, lastWall: 0,
  };
  const input = { l: false, r: false, j: false, jPressed: false };
  let lastDir = 1; // when LEFT and RIGHT are both held, the one pressed last wins (never a dead stop)
  let touchMode = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const embers = Array.from({ length: 28 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 4 + Math.random() * 10, ph: Math.random() * 6.28, c: '220,210,200' }));
  const qLevel = location.protocol === 'http:' ? parseInt(new URLSearchParams(location.search).get('level'), 10) : NaN; // dev server only: the app runs on https://localhost
  // shortcut: ?level=N is a dev/test entry point only; a normal run always starts at level 1 (runs are continuous).
  let startLevel = clamp(qLevel ? qLevel - 1 : 0, 0, LEVELS.length - 1);

  const tileAt = (tx, ty) => (tx < 0 || tx >= COLS ? '#' : ty < 0 || ty >= ROWS ? '.' : grid[ty][tx]);
  const BELT = 110; // px/s a conveyor carries whatever stands on it
  const winOn = () => Math.sin((clock - attemptStart) * 2.2) > -0.2; // window platforms: solid ~57% of the time, 2.9 s cycle, phase from the attempt start
  const solid = (tx, ty) => { const c = tileAt(tx, ty); return c === '#' || c === 'H' || c === 'C' || c === 'F' || c === '[' || c === ']' || c === 'K' || (c === 'w' && winOn()); }; // K: a crusher that has landed and become a step (solid, drawn as the crusher)
  const grip = (tx, ty) => tileAt(tx, ty) === 'H';
  const ghostPos = () => {
    const i = ghostI - GHOST_DELAY;
    return ghostPrev && i >= 0 && i * 2 < ghostPrev.length ? { x: ghostPrev[i * 2], y: ghostPrev[i * 2 + 1] } : null;
  };
  const view = () => {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    return {
      cx, cy, tx: Math.floor(cx / T), ty: Math.floor(cy / T), onGround: p.onGround, vx: p.vx, vy: p.vy, inv: inverted, tempo: tempo(), win: winOn(),
      wall: p.onGround ? 0 : wallSide(0), riding: !!p.ride, movers: movers.map(m => ({ x: m.x, y: m.y, w: m.w, dir: Math.sign(m.dx) })),
      blocks: blocks.map(b => ({ x: b.x, w: b.w, top: b.y, st: b.st, kind: b.kind })),
      hazards: hazards.map(h => ({ type: h.type, x: h.bx, y: h.by, tile: h.x !== undefined ? h.x : h.x0, pop: !!h.pop, rest: h.rest > 0, home: h.pop ? h.x0 * T : 0, lethal: h.lethal === true, id: h.id, down: !!h.down, y0: h.y0, y1: h.y1, live: !!h.live, ex: h.ex, ey: h.ey, fire: h.fire === true, aim: !!h.aim, u: h.u, cards: h.cards, jy: h.jy, ret: !!h.ret, saw: !!h.saw, on: !!h.on, th: h.th, om: h.om, pj: !!h.pj, done: !!h.done, sunk: !!h.sunk, bridge: !!h.bridge, st: h.st, stop: h.stop, ready: !!h.ready, gone: !!h.gone })), size: p.w, bubbles: crushers.filter(c => c.text).map(c => ({ x: c.x, w: c.w, wait: c.wait })), bullets: bullets.map(b => ({ x: b.x, y: b.y, vx: b.vx })),
    };
  };

  function rebuildSpikes() {
    spikes = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = grid[y][x]; if (c === '^' || c === 'v') spikes.push({ x, y, c }); }
  }
  // World 5 from level 10: the narrator is scared of you, more every level (0 → 1 by level 13)
  // World tempo: traps, cameras, cannons and projectiles run a notch faster each world (World 1 is the baseline); chasers do not
  // Curveball ladder for Worlds 1-4 (World 5 is v2.3: always one). CB_RATE: chance an attempt gets one. CB_HARD: chance it is a
  // real one (a lag spike or a pop-up block that closes itself) instead of a joke. Never the gravity flip: that stays World 5's.
  const CB_RATE = [0.5, 0.65, 0.8, 0.95], CB_HARD = [0.3, 0.45, 0.6, 0.75];
  // Each World 1-4 level has its own plan, the same on every attempt: whether a curveball comes, when, and whether it is a real
  // one. The share of levels with one (and with a real one) follows the ladder exactly, so each world is harder than the last.
  const TROLLS = [ // W1 uses the first two, W2 three, W3 four, W4 all five. Every one can be waited out by standing still.
    () => SPICE_DAILY[0](), () => SPICE_DAILY[1](),
    () => { G.speed(1.5); say('sponsored by caffeine. two seconds.', true); narr.restoreAt = clock + 2.6; G.later(2.4, () => G.speed(1)); },
    () => { G.dark(1.4); say('lights out. vibes only.', true); narr.restoreAt = clock + 2.6; },
    () => { G.flipScreen(1.6); say('new camera angle. chat voted.', true); narr.restoreAt = clock + 2.6; },
  ], TROLL_N = [2, 3, 4, 5];
  const CB_PLAN = [];
  function cbPlan(i) {
    if (!CB_PLAN.length) for (let w = 0; w < WORLDS.length; w++) {
      const n = sizeOf(w), s0 = startOf(w), order = Array.from({ length: n }, (_, k) => k).sort((a, b) => hash(9173, s0 + a, 7) - hash(9173, s0 + b, 7));
      const on = Math.round((CB_RATE[w] === undefined ? 1 : CB_RATE[w]) * n), hard = Math.round((CB_HARD[w] || 0) * on);
      order.forEach((k, r) => { const h = hash(4421, s0 + k, 3); CB_PLAN[s0 + k] = { on: r < on, hard: r < hard, kind: h % (TROLL_N[w] || 1), at: 1.2 + ((h >>> 8) % 280) / 100 }; });
    }
    return CB_PLAN[i] || { on: false, hard: false, kind: 0, at: 2 };
  }
  // Hazard speed per world. TEMPO is v2.3 (World 5 stays on it). Worlds 1-4 run on the faster TEMPO_HARD, except the levels in
  // TEMPO_KEEP: there the solver bot only clears the v2.3 speed, so a faster one is not proven beatable (retime the bot to lift it).
  const TEMPO = [1, 1.08, 1.14, 1.2, 1.25], TEMPO_HARD = [1.1, 1.18, 1.23, 1.25, 1.25], TEMPO_KEEP = new Set(['2-3', '2-4', '3-5', '3-15', '4-18']);
  const worldTempo = () => { const w = worldOf(li); return TEMPO_KEEP.has(`${w + 1}-${subOf(li) + 1}`) ? TEMPO[w] || 1 : TEMPO_HARD[w] || 1; };
  const tempo = () => li < 0 ? 1 : endless ? Math.max(worldTempo(), ENDLESS_TEMPO(endless.depth)) : worldTempo();
  const fearOf = () => li >= 0 && worldOf(li) === WORLDS.length - 1 && subOf(li) <= 12 ? clamp((subOf(li) - 8) / 4, 0, 1) : 0; // levels 10–13 only: gone on 14, back as the boss on 15
  const FEAR_TAILS = [[''], [' …right?', ' i think', ' ok?'], [' please.', ' …why are you still here.', ' stop looking at me.'], [' PLEASE.', ' i am begging.', ' you are scaring chat.'], [' i am leaving after this.', ' i mean it. i am leaving.', ' my hands are shaking.']];
  const FEAR_DEATH = [
    [],
    ['ha. see? you die. like everyone. right?', 'that was the trap working. as designed. by me. on purpose.', 'ok you died but you looked very confident. stop that.'],
    ['why do you keep getting up.', 'please stay down. for like a minute. i need a minute.', 'that one was mine. i think. was it mine?'],
    ['forty cameras on you and you are still coming.', 'stay dead. stay dead. stay dead.', 'chat says i should run. chat is never right. chat is right.'],
    ['if you clear this i am logging off. not a threat. a plan.', 'i can hear you breathing through the screen.', 'ok ok ok. you win. no. wait. you do not. yes you do.'],
  ];
  function fearful(t) { // stutter the first word and trail off: the scarier you get, the worse it gets
    const tier = Math.round(fearOf() * 4); if (!tier || !t) return t;
    const tails = FEAR_TAILS[tier], out = tier >= 2 ? t.replace(/^(\W*)([A-Za-z])/, (m, a, c) => `${a}${c}-${c.toLowerCase()}`) : t;
    return out + tails[hash(li, t.length, 5) % tails.length];
  }
  function say(text, raw) { if (narrGone && !raw) return; narr.text = raw ? text : fearful(text); narr.shown = 0; narr.restoreAt = 0; narr.voiced = false; narr.wait = 0; narr.cps = 45; }
  let nbMemo = { t: null, b: null }, hudR = 240; // hudR: where the HUD strip on the left ends (set as it is drawn)
  function narrBox() {
    if (nbMemo.t === narr.text && nbMemo.b) { ctx.font = `700 ${nbMemo.b.size}px ${FONT}`; return nbMemo.b; } // same line: same box
    let size = 24;
    ctx.font = `700 ${size}px ${FONT}`;
    while (ctx.measureText(narr.text).width > 720 && size > 17) { size--; ctx.font = `700 ${size}px ${FONT}`; }
    const two = ctx.measureText(narr.text).width > 720, bw = two ? 840 : Math.min(840, Math.max(360, ctx.measureText(narr.text).width + 104));
    nbMemo = { t: narr.text, b: { x: W / 2 - (bw + 14) / 2, y: 14, w: bw + 14, h: two ? 86 : 70, two, size } }; return nbMemo.b; // 840+14 wide max: clear of the level label (ends ~230) and the aura counter (starts ~1090)
  }

  // API the level scripts use to troll the player.
  const ownW = x => (A.ownW && !(x > A.ownW) ? A.ownW : LW); // a long level: its own screen keeps its own width for whatever is placed inside it
  const G = {
    get skin() { return li >= 0 && !window.__tiBot ? skin : ''; }, tie: (id, line, chat) => tieSay(id, line, chat),
    get mem() { return mem; },
    get variant() { return variantIdx; },
    get grav() { return grav; }, get inv() { return inverted; },
    get ghostActive() { return !!ghostPos(); },
    collapse(x0, x1, y0, y1) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (!'#CFH'.includes(grid[y][x])) continue;
        const cr = crumbles.get(y * COLS + x); shatter(x, y, (cr && cr.img) || tileImg(x, y), 2, 0, (x - x0) * 0.025 + (y - y0) * 0.015, 1.2);
        grid[y][x] = '.'; crumbles.delete(y * COLS + x);
      }
      markTiles(x0, y0, x1, y1); shake = Math.max(shake, 0.35); sfx.collapse();
    },
    spikes(x0, x1, y, c = '^') {
      for (let x = x0; x <= x1; x++) { grid[y][x] = c; spikeAnim.set(y * COLS + x, clock); }
      rebuildSpikes(); at((x0 + x1 + 1) / 2 * T, y * T, sfx.shink, 900);
    },
    movePortal(i, tx, ty, dur = 0.45) {
      const q = portals[i];
      q.fx = q.x; q.fy = q.y; q.tx = tx * T + T / 2; q.ty = ty * T + T / 2; q.mt = 0; q.md = dur; sfx.whoosh();
    },
    portalIdle: i => portals[i].md === 0,
    addPortal(tx, ty, fake = false) { // returns the new door's number
      const q = { x: tx * T + T / 2, y: ty * T + T / 2, md: 0, mt: 0, fake, troll: false, dead: false };
      portals.push(q); burst(q.x, q.y, 20, ['#3ef2ff', '#b26bff', '#ffffff']); sfx.whoosh(); return portals.length - 1;
    },
    warp(tx, ty) { // the hero is put in cell (tx, ty), standing still
      burst(p.x + p.w / 2, p.y + p.h / 2, 14, ['#3ef2ff', '#b26bff', '#ffffff']); p.x = (tx + 0.5) * T - p.w / 2; p.y = (ty + 1) * T - p.h; p.vx = p.vy = 0; p.buffer = 0; p.coyote = 0; p.px = p.x; p.py = p.y; p.trail = []; teleAt = clock + 0.35; camSnap = true; punchAt(p.x + p.w / 2, p.y + p.h / 2, 0.16, 0, 0.08, 0.55); // and a jump pressed just before the door is forgotten: you arrive standing, not jumping. The view drops in on him
      burst(p.x + p.w / 2, p.y + p.h / 2, 14, ['#3ef2ff', '#b26bff', '#ffffff']); flash = 0.3; flashCol = '62,242,255'; sfx.whoosh();
    },
    gravity(g) { grav = g; p.onGround = false; p.coyote = 0; p.ride = null; sfx.flip(); chatEvent('flip'); },
    invert(v) { inverted = v; invT = 0; sfx.flip(); if (v) chatEvent('invert'); },
    invertFor(sec) { inverted = true; invT = invMax = sec; sfx.flip(); buzz(40); chatEvent('invert'); }, // flips back by itself (the ⇄ tag counts down)
    crusher(cx, wait = 0, step = false) { const w = step ? 80 : 90; crushers.push({ x: step ? Math.round((cx - w / 2) / T) * T : clamp(cx - w / 2, T, ownW(cx) - T - w), y: wait ? camY + 6 : camY - 100, w, h: step ? 80 : 70, vy: 1200, wait, landed: false, step }); }, // step: two tiles square; once it has landed it is safe and solid, something to climb // with `wait` it hangs in view first, shaking, its shadow on the floor
    // chasers arm on the player's first input of the attempt, never while they are still reading the level
    laser(speed, delay = 0.5) { onMove(() => { laser = { x: speed > 0 ? -40 : ownW() + 40, speed, delay: delay + charm() }; }); },
    riser(speed, delay = 0.5) { onMove(() => { riser = { y: LH + 10, speed, delay: delay + charm() }; }); },
    riserSpeed(v) { if (riser) riser.speed = v; },
    doubleJump(on = true) { p.jumps = on ? 2 : 1; },
    hairline(x0, x1, y0, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) hairline.add(y * COLS + x); markTiles(x0, y0, x1, y1); }, // a thin crack drawn into the tile and nothing else: what it means is up to the trap
    set(x0, x1, y, c) { for (let x = x0; x <= x1; x++) { grid[y][x] = c; crumbles.delete(y * COLS + x); } markTiles(x0, y, x1, y); rebuildSpikes(); },
    // hazard specs (tiles may be fractional): {type:'ball', x, y, len, speed, amp} pendulum from pivot (x,y);
    // {type:'saw', x0, y0, x1, y1, speed} patrols between points; {type:'cannon', x, y, dir, every, speed} fires bullets.
    hazard(h) { const m = makeHazard(h), b = hazards.find(x => x.type === 'boss' && x.canvas); if (b) { m.born = clock; m.fx = b.bx; m.fy = b.by; b.cast = clock; mood('laugh', 0.5); } hazards.push(m); sfx.pop(); }, // on his canvas a new prop is planted by him: it remembers where his hand was
    shoot(x, y, vx, vy = 0) { bullets.push({ x, y, vx, vy, r: 10 }); sfx.pop(); },
    dropBubble(wait = 0.6) { blocks.push({ ...narrBox(), kind: 'narr', vy: 0, st: 'wait', t: wait }); narr.hidden = true; },
    popup(kind, cx, wait = 0.8) {
      const d = POPUPS[kind];
      blocks.push({ kind, x: clamp(cx - d.w / 2, T, ownW(cx) - T - d.w), y: camY + 18, w: d.w, h: d.h, vy: 0, st: 'wait', t: wait }); sfx.pop();
    },
    crate(tx, ty) { blocks.push({ kind: 'crate', x: tx * T + 2, y: (ty + 1) * T - 36, w: 36, h: 36, vy: 0, st: 'rest' }); }, // a box in cell (tx, ty) you can push and stand on
    speed(m) { runMult = m; sfx.flip(); },
    size(n) { p.y += p.h - n; p.w = p.h = n; p.sx = 1.5; p.sy = 0.6; sfx.pop(); },
    boom(tx, ty, r = 2.2, fuse = 0) { // a blast centred on a cell: kills inside r tiles. With a fuse, the kill circle is drawn on the spot first
      if (fuse > 0) { hazards.push(makeHazard({ type: 'blast', x: tx, y: ty, rad: r, fuse })); sfx.tick(); return; }
      const x = (tx + 0.5) * T, y = (ty + 0.5) * T; burst(x, y, 40, ['#ff8a3d', '#ffd76a', '#ffffff', '#3a3f4b']); shake = Math.max(shake, 0.7); flash = 0.5; flashCol = '255,180,80'; sfx.collapse(); buzz(80);
      if (state === 'play' && Math.hypot(p.x + p.w / 2 - x, p.y + p.h / 2 - y) < r * T) die('bomb');
    },
    tall(sec) { tallT = tallMax = sec; sfx.pop(); }, // stretched to twice his height for `sec` seconds
    remove(id) { for (const h of hazards) if (h.id === id && h.type !== 'gone') { if (h.bx > -900) burst(h.bx, h.by, 10, ['#f4f1ea', '#8a8f98']); h.type = 'gone'; h.r = 0; h.bx = h.by = -999; } }, // a prop is taken away (never spliced: this may run inside the hazard loop)
    bossCanvas(x0, x1) { const h = hazards.find(h => h.type === 'boss'); if (h) { h.canvas = 1; h.cz = 0; h.fire = false; h.cx0 = x0 * T; h.cx1 = x1 * T; } },
    ext() { s.ext = 1; runMult = 1; p.jumps = p.wings ? 2 : 1; if (p.w !== 26) { p.y += p.h - 26; p.w = p.h = 26; } },
    killPortal(i) { const q = portals[i]; if (q && !q.dead) { q.dead = true; burst(q.x, q.y, 24, ['#3ef2ff', '#b26bff', '#15161c']); sfx.nope(); } },
    lag(sec) { lagT = sec; lagShown = false; if (!sample('lagspike', 0.6)) sfx.flip(); },
    flipScreen(sec) { flipT = sec; sfx.flip(); },
    calm() { if (grav < 0) { grav = 1; p.onGround = false; } inverted = false; flipT = 0; darkT = 0; laser = null; riser = null; },
    dark(sec) { darkT = sec; chatEvent('dark'); },
    once: key => (once.has(key) ? false : (once.add(key), true)),
    back(small) {
      G.later(0.5, () => { loadLevel(li - 1); cardText = { big: 'SKILL ISSUE', small: small || `back to level ${li + 1}` }; cardT = 0; });
    },
    dropHud(wait = 0.5) {
      hudHidden = true;
      crushers.push({ x: W - 56 - 150, y: 26, w: 150, h: 46, vy: 0, wait, landed: false, label: `AURA ${aura}`, shatter: true });
    },
    confetti(tx, ty) { for (let k = 0; k < 5; k++) burst((tx + k * 0.9 - 1.8) * T, ty * T, 22, ['#f2c400', '#ff2e63', '#3ef2ff', '#7cff6b', '#ffffff']); if (!sample('fanfare', 0.6)) sfx.win(); },
    later(sec, fn) { timers.push({ t: sec, fn }); },
    card(big, small) { cardText = { big, small }; cardT = 0; },
    poke(id) { const h = hazards.find(q => q.id === id); if (h) h.poked = clock; }, // a trap's switch: a button tells its prop to go
    voice: k => comment(k, 0.1, true),
    fakeDeath() { fakeT = clock; shake = Math.max(shake, 0.45); buzz(40); if (!sample('fakedeath', 0.65)) sfx.boom(); }, // the stream says you died. you did not
    say(text) { say(text); if (state === 'play' && stateT > 0.4) mood('sus', 1.6); },
  };

  let custom = null, customFrom = 'title';
  function loadLevel(i) {
    li = i; L = i < 0 ? custom : LEVELS[i];
    if (endless && i >= 0 && window.GAUNTLET && window.__tiParts !== false) { // Chaos, rolled per room from the run's seed: half the rooms closed (one screen), a quarter one continuous trap room, a quarter with a second part behind the door
      const GA = window.GAUNTLET, roll = hash(endless.seed, endless.depth, 21) % 4;
      if (roll === 2) L = GA.chaosRun(endless.seed, endless.depth, worldOf(i)); else if (roll === 3) L = GA.chaosDoor(L, endless.seed, endless.depth, worldOf(i)) || GA.chaosRun(endless.seed, endless.depth, worldOf(i));
    }
    levelDeaths = 0; chatEvent('start'); bossKO = 0; bossDrain = 1; trollAt = -9;
    if (i >= 0) climb = L.tower ? { k: L.tower.k, tw: L.tower, ground: 0, top: 0, best: store.get('climbBest' + L.tower.k, 0), air: 0, whistled: false, intro: clock + 1.3, half: false, near: false } : null;
    if (resUp) { resUp = false; resScale = Math.min(resCeil, resScale / 0.85); resize(); }
    cardT = 0; cardText = null; fade = 1; mem = {}; ghostPrev = null;
    const wasRewind = rewinding;
    const save1 = PK().lives || PK().terror; // GOAT halo / Menace terror: one save every world run
    if (i >= 0 && (endless ? endless.depth === 0 && !levelDeaths : subOf(i) === 0) && !rewinding) { runDeaths = 0; perkSaves = 0; lives = save1 ? 1 : 0; saves = SAVES; runStartMs = Date.now(); }
    if (!save1) lives = 0;
    manifest = PK().manifest ? store.get('rwReady', 0) | 0 : 0; // Delulu: a charged MANIFEST waits until used
    rewinding = false; // a world run starts: extra lives / rewinds are armed (not on a MANIFEST rewind)
    if (i >= 0 && subOf(i) === 0 && !endless) cardText = { big: `WORLD ${worldOf(i) + 1} · ${WORLDS[worldOf(i)].name.toUpperCase()}`, small: WORLDS[worldOf(i)].tagline || '' };
    if (rewindCard) { cardText = rewindCard; rewindCard = null; }
    if (i >= 0 && !endless && i + 1 > best) { best = i + 1; saveMeta(); }
    if (challenge && i === challenge.li) { cardText = { big: `THIS LEVEL COOKED THEM ${challenge.d}×`, small: 'your turn. deaths are free. bragging is not.' }; cardT = 0; }
    narrGone = !!L.absent; // W5-14: the narrator is gone. No lines, no roasts, a dead feed.
    resetAttempt(); if (narrGone) say('[ the narrator is no longer here ]', true); else if (!(quick && (talking() || narr.restoreAt > clock))) say(A.say); // on a quick restart he is still roasting you: he does not talk over himself
    if (i >= 0 && skin === 'menace' && !window.__tiBot) { const w = subOf(i) === 0 && !wasRewind ? [MENACE_HI[hash(playerSeed, i, 3) % MENACE_HI.length]] : []; w.forEach((t, k) => G.later(2.8 + k * 3.2, () => { say(t); narr.restoreAt = clock + 3.2; mood('shock', 1); })); } // Menace: a panicked hello; he is too scared to give tips (the stream chat snitches instead)
    // after the reset (which clears timers): announce the skin's perk at the top of every world run
    if (i >= 0 && !endless && subOf(i) === 0 && !wasRewind && store.get('supporter', false) && !window.__tiBot) G.later(4.2, () => { say(['shout-out to our SUPPORTER. legend. still gonna end you tho.', 'supporter in the building. chat be nice. i will not.', 'a SUPPORTER. ok. thank you. this changes nothing. (it changes a little)'][worldOf(i) % 3]); narr.restoreAt = clock + 3.5; });
    if (i >= 0 && (endless ? endless.depth === 0 : subOf(i) === 0) && !wasRewind && SKINS[skin].perk && !challenge) { const l = SKINS[skin].perk.split('|'); G.later(1.4, () => G.card(`${SKINS[skin].name.toUpperCase()} PERK`, l[0])); }
  }
  // Custom (player-made) levels run outside the world structure: no aura, retry on death, back to where you came from.
  function loadCustom(level, from = 'title') { custom = level; customFrom = from; forcedVariant = -1; runStartMs = Date.now(); loadLevel(-1); }
  function leaveCustom() { flipT = darkT = lagT = 0; state = customFrom === 'editor' && window.__editor ? 'editor' : 'title'; stateT = 0; }

  const makeHazard = h => ({ ...h, t: h.phase || 0, bx: -999, by: -999, r: h.r || (h.type === 'ball' ? 26 : h.type === 'saw' ? 22 : h.type === 'boss' ? 38 : h.type === 'roll' ? 17 : 0) });
  // a button answers once: to the hero standing on it, or to a ball rolling over it
  const press = h => { h.down = clock; sfx.tick(); sfx.pop(); buzz(25); shake = Math.max(shake, 0.12); if (A.onButton) A.onButton(s, h.id, G, view()); };
  let teleAt = 0; // teleporter pads rest for a moment after a jump, so two pads cannot ping-pong you

  const deathMarks = new Map(); // li → [{x,y}] where you died this session (drawn as faint skulls: a map of your own mistakes)
  function resetAttempt() {
    soClose = null;
    if (li >= 0 && levelDeaths > 0) texts.push({ t: `ATTEMPT ${levelDeaths + 1}`, x: camX + W / zm / 2, y: camY + 150 / zm, life: 1.1, col: 'rgba(244,241,234,0.9)', size: 34, vy: -25 });
    const vs = L.variants || [];
    const w5 = li >= 0 && worldOf(li) === WORLDS.length - 1; upsideRuns = 0;
    // the same traps every time you play a level (rolled once per player); only Chaos Run (opt-in) re-rolls per attempt
    variantIdx = vs.length ? (forcedVariant >= 0 ? forcedVariant % vs.length : endless ? hash(runSeed, li, endless.depth) % vs.length : chaos ? hash(runSeed, li, levelDeaths) % vs.length : hash(playerSeed, li, 0) % vs.length) : 0; // Chaos: a fresh variant every attempt
    attemptStart = clock; tallT = 0; if (li < 0 || subOf(li) === 0) starUsed = false; idleT = 0; /* Delulu's catch: one per world run, back when the run starts again */ flips = []; idleSaid = false; paceSaid = false;
    mercy = false; // removed: a level must have the same traps every time // the panic level: suddenly nothing is there
    spiceAt = (li >= 0 || customFrom === 'daily') && forcedVariant < 0 && !window.__tiBot && (chaos || w5 || customFrom === 'daily' || (li >= 0 && !endless ? cbPlan(li).on : Math.random() < 0.35)) && !L.intro && !L.absent && !L.tower ? clock + (li >= 0 && !w5 && !chaos && !endless ? cbPlan(li).at : 1 + Math.random() * 3) : 0; // humans only: bots verify the base level
    A = Object.assign({}, L, vs[variantIdx] || {});
    if (L.ext && (!endless || L.chaosExt) && window.__tiParts !== false) A = L.ext(A); // the long version: this level's own screen, then its trap run, on one map
    if (mercy) { A = Object.assign({}, A, { hazards: [], tick: null, onJump: null, onTroll: L.onTroll, say: ['…this one is free. no trap. i swear.', 'nothing here. walk. yes it is suspicious.', 'free level. why are you not moving.'][deaths % 3] }); }
    grid = (A.map || L.map).map(r => r.split(''));
    // the backdrop: a world's own; CHAOS ∞ rotates the five room by room, the Daily takes one by the day
    const ti2 = endless ? endless.depth % 5 : li >= 0 ? worldOf(li) : customFrom === 'daily' && window.DAILY ? window.DAILY.dayNumber() % 5 : 0; if (ti2 !== themeIdx) { themeIdx = ti2; bgLayer = renderBg(); spikeSprite = renderSpike(); for (const e of embers) e.c = theme().ember; }
    ROWS = grid.length; COLS = grid[0].length; LW = COLS * T; LH = ROWS * T; camX = camY = camPX = camPY = 0; camSnap = true; punch = null; tk = Math.min(k, Math.sqrt(14e6 / (LW * LH)));
    portals = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = grid[y][x];
      if (c === 'P') { grid[y][x] = '.'; p.x = x * T + (T - p.w) / 2; p.y = (y + 1) * T - p.h; spawnPt = { x: p.x, y: p.y }; }
      else if (c === 'O') {
        grid[y][x] = '.';
        const n = portals.length;
        portals.push({ x: x * T + T / 2, y: y * T + T / 2, md: 0, mt: 0, fake: !!(A.fake && A.fake.includes(n)), troll: !!(A.troll && A.troll.includes(n)), dead: false });
      }
    }
    hazards = (A.props ? A.props() : A.hazards || []).map(makeHazard).filter(h => !mercy || h.type === 'npc'); bullets = [];
    const POWAT = { '0:12': ['shake', 'bouncer'], '1:3': ['chai', 'football'], '1:10': ['shake', 'rake'], '1:13': ['phone', 'flip'], '1:14': ['chai', 'latefloor'], '2:1': ['phone', 'notif'], '2:8': ['phone', 'flip'], '2:10': ['shake', 'bouncer'], '2:15': ['headset', 'fakedoor'], '3:2': ['chilli', 'flame'], '3:9': ['chilli', 'flame'], '4:12': ['shake', 'bouncer'], '4:16': ['phone', 'flip'] }; // each one makes THAT trap easier: shake walks through the bouncer / rake, chai jumps the balls and the long gap, the phone slows the cards and the flips, the headset marks the fake door, chilli walks through fire // v2.55: one level in six or so; each right before the trap it helps with
    { const pa = li >= 0 && !endless ? POWAT[worldOf(li) + ':' + subOf(li)] : null, run = pa && L.long && L.long.runOf ? L.long.runOf(L.map) : null, q = run && run.parts.find(q => q.name === pa[1]);
      if (q) { // 3 to 7 tiles before the trap, on solid floor, clear of other hazards: you take it, read the card, then meet the trap
        const hx = h => (h.x !== undefined ? h.x : h.x0 !== undefined ? h.x0 : -99), ok = x => solid(x, 13) && solid(x - 1, 13) && solid(x + 1, 13) && !solid(x, 12) && !solid(x, 11) && !hazards.some(h => Math.abs(hx(h) - x) < 2);
        let at = -1; for (let x = q.x0 - 3; x >= q.x0 - 7 && at < 0; x--) if (ok(x)) at = x; for (let x = q.x0 - 1; x <= q.x0 + 2 && at < 0; x++) if (solid(x, 13) && !solid(x, 12)) at = x;
        if (at >= 0) hazards.push(makeHazard({ type: 'pow', x: at, k: pa[0] })); } }
    movers = (A.movers || []).map(m => {
      const ax = m.x0 * T, ay = m.y * T, bx = m.x1 * T, by = (m.y1 === undefined ? m.y : m.y1) * T;
      return { ax, ay, bx, by, x: ax, y: ay, py: ay, w: m.w * T, h: 14, speed: m.speed, d: 0, dir: 1, dx: 0, dy: 0 };
    });
    Object.assign(p, { w: 26, h: 26, vx: 0, vy: 0, onGround: false, coyote: 0, buffer: 0, face: 1, sx: 1, sy: 1, trail: [], ride: null, lock: 0, wc: 0, lastWall: 0, jumps: A.doubleJump ? 2 : 1, jumpsLeft: 0 });
    grav = 1; inverted = false; invT = 0; gravT = 0; laser = null; riser = null; debris = []; crushers = []; blocks = []; timers = []; s = {};
    runMult = 1; jumpMult = 1; hyperT = 0; dizzyT = 0; gravMult = 1; moonT = 0; powK = ''; powT = 0; p.wings = 0; lagT = 0; flipT = 0; darkT = 0; moved = false; pendingChasers = []; lockT = 99; shieldT = 0;
    narr.hidden = false; hudHidden = false; ghostCur = []; ghostI = 0;
    if (blackout()) darkT = 99;
    spikeAnim.clear(); crumbles.clear(); springAnim.clear(); hairline.clear(); rebuildSpikes(); tilesDirty = true;
    state = 'play'; stateT = 0;
    // rage escalation: the game gets pettier the longer you are stuck on one sublevel
    if (levelDeaths === 10) G.later(0.3, () => G.card('HINT', 'go left. trust me.'));
    if (levelDeaths >= 15 && levelDeaths % 5 === 0) flipT = 2;
    if (levelDeaths === 20) G.later(0.3, () => G.card('SKILL ISSUE DETECTED', 'easier mode: no.'));
    advise(); nearSaid = false; gapSaid = false;
    if (jokerAt && li >= 0) { jokerAt = 0; G.later(0.6, () => { G.card('🃏 RANK: J · JOKER', lang === 'in' ? 'chaalis maut paar. S, A, B, C: sab gaye.' : 'forty deaths. S, A, B, C: all gone.'); G.confetti(p.x / T, p.y / T - 2); }); }
  }

  // ---------- physics ----------
  function hitBlock() {
    for (const b of blocks) if (b.st === 'rest' && p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y) return b;
    return null;
  }
  function moveX(d) {
    if (!d) return;
    p.x += d;
    const y0 = Math.floor(p.y / T), y1 = Math.floor((p.y + p.h - 0.01) / T);
    const tx = d > 0 ? Math.floor((p.x + p.w - 0.01) / T) : Math.floor(p.x / T);
    for (let ty = y0; ty <= y1; ty++) if (solid(tx, ty)) { p.x = d > 0 ? tx * T - p.w : (tx + 1) * T; p.vx = 0; break; }
    const b = hitBlock();
    if (b && b.kind === 'crate' && p.onGround && pushCrate(b, d)) p.vx = Math.sign(d) * Math.min(Math.abs(p.vx), 150); // it moves, heavily: you push at a walk
    else if (b) { p.x = d > 0 ? b.x - p.w : b.x + b.w; p.vx = 0; }
  }
  // A crate goes where you push it until something solid is in the way, and drops if the floor ends under it.
  function pushCrate(b, d) {
    const nx = d > 0 ? p.x + p.w : p.x - b.w, y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - 1) / T), tx = d > 0 ? Math.floor((nx + b.w - 0.01) / T) : Math.floor(nx / T);
    for (let ty = y0; ty <= y1; ty++) if (solid(tx, ty)) return false;
    b.x = nx; const under = Math.floor((b.y + b.h + 1) / T); if (!solid(Math.floor(b.x / T), under) && !solid(Math.floor((b.x + b.w - 1) / T), under)) { b.st = 'fall'; b.vy = 0; }
    return true;
  }
  function moveY(d) {
    if (!d) return;
    p.y += d;
    const x0 = Math.floor(p.x / T), x1 = Math.floor((p.x + p.w - 0.01) / T);
    const ty = d > 0 ? Math.floor((p.y + p.h - 0.01) / T) : Math.floor(p.y / T);
    const bl = solid(x0, ty), br = solid(x1, ty);
    if (bl || br) {
      const head = d * grav < 0;
      // corner correction: slide past a ceiling corner that only clips a few pixels
      if (head && bl && !br && (x0 + 1) * T - p.x <= 7) p.x = (x0 + 1) * T;
      else if (head && br && !bl && p.x + p.w - x1 * T <= 7) p.x = x1 * T - p.w;
      else if (d > 0) { p.y = ty * T - p.h; p.vy = 0; if (grav > 0) p.onGround = true; }
      else { p.y = (ty + 1) * T; p.vy = 0; if (grav < 0) p.onGround = true; }
    }
    const b = hitBlock();
    if (b) {
      if (d > 0) { p.y = b.y - p.h; p.vy = 0; if (grav > 0) p.onGround = true; }
      else { p.y = b.y + b.h; p.vy = 0; if (grav < 0) p.onGround = true; }
    }
  }
  function wallSide(dir) {
    const y0 = Math.floor((p.y + 2) / T), y1 = Math.floor((p.y + p.h - 2) / T);
    const lx = Math.floor((p.x - 1) / T), rx = Math.floor((p.x + p.w + 1) / T);
    let l = false, r = false;
    for (let ty = y0; ty <= y1; ty++) { if (grip(lx, ty)) l = true; if (grip(rx, ty)) r = true; }
    return l && r ? (dir || 1) : r ? 1 : l ? -1 : 0;
  }
  function moveMover(m, dt) {
    const len = Math.hypot(m.bx - m.ax, m.by - m.ay) || 1;
    m.d += m.speed * dt * m.dir;
    if (m.d >= len) { m.d = len; m.dir = -1; } else if (m.d <= 0) { m.d = 0; m.dir = 1; }
    const nx = lerp(m.ax, m.bx, m.d / len), ny = lerp(m.ay, m.by, m.d / len);
    m.dx = nx - m.x; m.dy = ny - m.y; m.py = m.y; m.x = nx; m.y = ny;
  }

  function updatePlay(dt) {
    p.px = p.x; p.py = p.y;
    if (window.__tiBot) (A.extBot && s.ext ? A.extBot : window.__tiBot)(view(), input, s); // past the level's own screen, the trap run's solver takes over
    if (!moved && (input.l || input.r || input.jPressed)) { moved = true; moveStart = clock; for (const f of pendingChasers) f(); pendingChasers = []; }
    for (const m of movers) moveMover(m, dt);
    if (p.ride) { moveX(p.ride.dx); p.y = p.ride.y - p.h; }
    let dir = input.l && input.r ? lastDir : (input.r ? 1 : 0) - (input.l ? 1 : 0);
    if (powK === 'chilli' && state === 'play') dir = p.face || 1; // the chilli: you cannot stop running
    if (inverted) dir = -dir;
    p.buffer = input.jPressed ? PH.buffer : Math.max(0, p.buffer - dt);
    if (p.buffer > 0 && p.onGround && hazards.some(h => h.type === 'gum' && p.x + p.w / 2 > h.x0 * T && p.x + p.w / 2 < (h.x1 + 1) * T && Math.abs(p.y + p.h - h.y * T) < 6)) { // gum: the jump does not happen. he strains and stays
      p.buffer = 0; p.coyote = 0; p.sx = 1.18; p.sy = 0.84; if (input.jPressed) { sfx.pop(); texts.push({ t: 'stuck', x: p.x + p.w / 2, y: p.y - 14, life: 0.6, col: '#ff8fd8', size: 15, vy: -24 }); }
    }
    shieldT = Math.max(0, shieldT - dt); lockT += dt; charmT = Math.max(0, charmT - dt);
    if (p.lock > 0) p.lock -= dt;
    else {
      const target = dir * PH.run * runMult * (dizzyT > 0 ? 0.82 : 1), acc = (p.onGround ? PH.accG : PH.accA) * dt; // physics stays exactly as the 138 bot routes were tuned
      p.vx = p.vx < target ? Math.min(target, p.vx + acc) : Math.max(target, p.vx - acc);
      if (dir) p.face = dir;
    }
    const wall = p.onGround ? 0 : wallSide(dir);
    if (wall) { p.wc = PH.wallCoyote; p.lastWall = wall; } else p.wc = Math.max(0, p.wc - dt);
    p.coyote = p.onGround ? PH.coyote * (PK().grass ? 1.5 : 1) : Math.max(0, p.coyote - dt); // Touch Grass: a longer moment in which a jump off a ledge still counts
    if (p.buffer > 0 && p.coyote <= 0 && p.wc <= 0 && p.jumpsLeft > 0 && input.jPressed) { p.jumpsLeft--; p.vy = -PH.jv * 0.92 * grav * jumpMult; p.buffer = 0; p.sx = 0.72; p.sy = 1.32; sfx.wall(); for (let i = 0; i < 8; i++) parts.push({ x: p.x + p.w / 2 + (Math.random() - 0.5) * 24, y: p.y + p.h, vx: (Math.random() - 0.5) * 80, vy: 30 + Math.random() * 60, life: 0.4, max: 0.4, sz: 2 + Math.random() * 2, col: '#cfe9ff', g: 0 }); }
    if (p.onGround) p.jumpsLeft = (p.jumps || 1) - 1;
    if (p.buffer > 0 && (p.coyote > 0 || p.wc > 0)) {
      if (p.coyote > 0) { p.vy = -PH.jv * grav * jumpMult; sfx.jump(); if (skin === 'delulu') for (let i = 0; i < 7; i++) texts.push({ t: '✦', x: p.x + p.w / 2 + (Math.random() - 0.5) * 36, y: p.y + p.h - Math.random() * 10, life: 0.7, col: ['#ffa6e8', '#c9b6ff', '#fff6a6'][i % 3], size: 10 + Math.random() * 10, vy: -40 - Math.random() * 60 }); }
      else { p.vy = -PH.wjy * grav; p.vx = -p.lastWall * PH.wjx; p.lock = PH.wjLock; p.face = -p.lastWall; sfx.wall(); }
      p.buffer = 0; p.coyote = 0; p.wc = 0; p.onGround = false; p.ride = null; p.sx = 0.72; p.sy = 1.32;
      puff(p.x + p.w / 2, grav > 0 ? p.y + p.h : p.y, 5);
      if (A.onJump) A.onJump(s, view(), G);
    }
    const falling = p.vy * grav;
    const gm = falling < 0 && !input.j ? PH.cut : input.j && Math.abs(p.vy) < PH.hangV ? PH.hang : 1;
    p.vy += PH.g * grav * gm * dt * gravMult;
    if (wall && dir === wall && p.vy * grav > PH.slide) p.vy = PH.slide * grav;
    if (p.vy * grav > PH.maxFall) p.vy = PH.maxFall * grav;
    const was = p.onGround, impact = Math.abs(p.vy), prevBottom = p.y + p.h;
    moveX(p.vx * dt);
    p.onGround = false;
    moveY(p.vy * dt);
    p.ride = null;
    if (grav > 0 && p.vy >= 0 && !p.onGround) {
      for (const m of movers) {
        if (p.x + p.w > m.x + 2 && p.x < m.x + m.w - 2 && prevBottom <= m.py + 1 && p.y + p.h >= m.y) {
          p.y = m.y - p.h; p.vy = 0; p.onGround = true; p.ride = m; break;
        }
      }
    }
    if (p.onGround && !was && impact > 350) { p.sx = 1.3; p.sy = 0.72; sfx.land(); puff(p.x + p.w / 2, grav > 0 ? p.y + p.h : p.y, 4); }
    // skid dust when reversing at speed
    if (p.onGround && Math.abs(p.vx) > 120 && dir === -Math.sign(p.vx)) { p.skidT = (p.skidT || 0) + dt; if (p.skidT > 0.04) { p.skidT = 0; puff(p.x + p.w / 2 - Math.sign(p.vx) * 8, grav > 0 ? p.y + p.h : p.y, 2); } }
    if (p.onGround && !p.ride) {
      const fy = grav > 0 ? Math.floor((p.y + p.h + 1) / T) : Math.floor((p.y - 1) / T);
      for (let tx = Math.floor(p.x / T); tx <= Math.floor((p.x + p.w - 0.01) / T); tx++) {
        const key = fy * COLS + tx, c = tileAt(tx, fy);
        if ((c === 'C' || c === 'F') && !crumbles.has(key)) { crumbles.set(key, { t: 0, gone: false, noReturn: c === 'F', img: tileImg(tx, fy), seed: hash(tx, fy, 3) }); markTiles(tx, fy, tx, fy); if (clock - creakT > 0.35) { creakT = clock; sfx.crack(); sfx.creak(); } } // one creak per step, not per tile
      }
    }
    if (p.onGround && !p.ride) {
      // conveyor: the tile under either foot carries you; rollers are drawn live over the baked concrete
      const fy = grav > 0 ? Math.floor((p.y + p.h + 1) / T) : Math.floor((p.y - 1) / T);
      let push = 0; for (let tx = Math.floor(p.x / T); tx <= Math.floor((p.x + p.w - 0.01) / T); tx++) { const c = tileAt(tx, fy); if (c === '[') push = -1; else if (c === ']') push = 1; }
      if (push) moveX(push * BELT * dt);
    }
    springs();
    if ((p.tt += dt) > 0.025) {
      p.tt = 0;
      if (Math.abs(p.vx) > 40 || !p.onGround) { p.trail.push({ x: p.x + p.w / 2, y: p.y + p.h / 2 }); if (p.trail.length > 7) p.trail.shift(); }
      else if (p.trail.length) p.trail.shift();
      skinFx(0.025);
    }
    if (A.ghost) { ghostCur.push(Math.round(p.x), Math.round(p.y)); ghostI++; }
    if (spiceAt && clock >= spiceAt) { spiceAt = 0; const pool = (li < 0 && customFrom === 'daily') || (li >= 0 && worldOf(li) === WORLDS.length - 1) || (endless && endless.depth >= 5) ? SPICE.concat(SPICE_DAILY) : li >= 0 && !endless && cbPlan(li).hard && !laser && !riser ? [TROLLS[cbPlan(li).kind]] : SPICE; pool[Math.floor(Math.random() * pool.length)](); } // spiceAt fires once per attempt: World 5 gets at most one
    if (li >= 0 && !window.__tiBot) { // live commentary: standing around, pacing
      idleT = p.onGround && Math.abs(p.vx) < 5 ? idleT + dt : 0;
      if (idleT > 30 && state === 'play' && moved && li >= 0) unlock('afk');
      if (idleT > [6, 20][+idleSaid] || (idleSaid >= 2 && idleT > 20 + (idleSaid - 1) * 30)) if (!talking() && clock - talkAt > 6) { if (idleSaid === 1) sample('mu_wait', 0.18); idleSaid = +idleSaid + 1; if (idleSaid === 1 && li >= 0 && (lockDeaths[li] | 0) >= 3 && clock - attemptStart < 12 && tiltLine(0.1)) { /* he died, came back and is not moving: deciding whether to bother */ } else if (idleSaid >= 2 && li >= 0 && AFKS.some(k => !saidOnce.has(k + '@' + worldOf(li))) && nag(AFKS.find(k => !saidOnce.has(k + '@' + worldOf(li))), 0.1, AFKS.find(k => !saidOnce.has(k + '@' + worldOf(li))) + '@' + worldOf(li))) { /* gone quiet: so ja bhai */ } else if (idleSaid === 1 && li >= 0 && (lockDeaths[li] | 0) >= 4 && nag('adv7', 0.1, 'adv7@' + worldOf(li))) { /* stuck here: it must be a bug */ } else if (lang === 'in' ? !gapLine('idle', worldOf(li)) : !comment(pick('idle', 'farm', 'idle2'), 0.1)) { say(['you good?', "the level won't solve itself. move.", "afk? the traps aren't.", 'take your time. the traps are patient.'][deaths % 4]); narr.restoreAt = clock + 3; } } // standing still: at 3 s, then every 8
      if (state === 'play' && moved && !hazards.some(h => h.type === 'boss') && !gapSaid && clock - talkAt > 25 && clock - attemptStart > 6 && !talking()) { gapSaid = true; if (lang === 'in') gapLine('gap', worldOf(li)); else comment(pick('l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9', 'l10', 'l11', 'l12'), 0.1); }
      if (!nearSaid && state === 'play' && p.onGround && Math.abs(p.vx) > 60 && (lockDeaths[li] | 0) >= 2 && clock - talkAt > 12 && !talking()) { const m = (deathMarks.get(li) || []).find(d => Math.abs(d.y - (p.y + p.h / 2)) < 90 && (d.x - (p.x + p.w / 2)) * Math.sign(p.vx) > 70 && (d.x - (p.x + p.w / 2)) * Math.sign(p.vx) < 200); if (m) { nearSaid = true; const j = ['jump1', 'jump2', 'jump3', 'jump4', 'jump5'], w = worldOf(li), k = j.find(x => !saidOnce.has(x + '@' + w)); if (k) nag(k, 0.05, k + '@' + w); } }
      if (p.onGround && Math.abs(p.vx) > 60 && (!flips.length || Math.sign(p.vx) !== flips[flips.length - 1].d)) { flips.push({ d: Math.sign(p.vx), t: clock }); if (flips.length > 8) flips.shift(); }
      if (!paceSaid && flips.length >= 6 && clock - flips[0].t < 5) { paceSaid = true; say(["pacing won't help. it's the other way.", 'left, right, left. the door is still there.'][deaths % 2]); narr.restoreAt = clock + 3; }
    }
    if (A.tick) A.tick(s, view(), G, dt);
    checkHazards();
  }

  function springs() {
    const x0 = Math.floor(p.x / T), x1 = Math.floor((p.x + p.w - 0.01) / T), y0 = Math.floor(p.y / T), y1 = Math.floor((p.y + p.h - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (tileAt(tx, ty) !== 'S' || p.vy * grav < 0) continue;
      const sx = tx * T, sy = ty * T;
      if (p.x + p.w > sx + 4 && p.x < sx + T - 4 && p.y + p.h > sy + T - 16 && p.y < sy + T) {
        p.vy = -PH.spring * grav; p.onGround = false; p.coyote = 0; p.ride = null; p.sx = 0.7; p.sy = 1.4;
        springAnim.set(ty * COLS + tx, clock); sfx.spring();
        return;
      }
    }
  }

  function updateFx(dt) {
    for (let i = timers.length - 1; i >= 0; i--) { if ((timers[i].t -= dt) <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } }
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      if ((d.d -= dt) > 0) continue;
      d.vy += PH.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.vr * dt;
      if (d.y > LH + 80) debris.splice(i, 1);
    }
    for (const [key, c] of crumbles) {
      c.t += dt;
      const tx = key % COLS, ty = (key - tx) / COLS;
      if (!c.gone && c.t >= PH.crumble) {
        c.gone = true; grid[ty][tx] = '.'; shatter(tx, ty, c.img, c.noReturn ? 2 : 3, 5, 0, c.noReturn ? 0.6 : 1);
        if (c.noReturn) { crumbles.delete(key); sfx.collapse(); }
        markTiles(tx, ty, tx, ty); // neighbours re-bake their exposed edges
      } else if (c.gone && c.t >= PH.crumble + PH.crumbleBack) {
        const sx = tx * T, sy = ty * T;
        if (!(p.x < sx + T && p.x + p.w > sx && p.y < sy + T && p.y + p.h > sy)) { grid[ty][tx] = 'C'; crumbles.delete(key); markTiles(tx, ty, tx, ty); }
      }
    }
    for (let i = crushers.length - 1; i >= 0; i--) {
      const c = crushers[i];
      if (c.wait > 0) { c.wait -= dt; continue; }
      if (c.landed) continue;
      const cf = (PK().fear ? PERK.fearSlow : 1) * tempo(); c.vy += 5000 * dt * cf; c.y += c.vy * dt * cf;
      const ty = Math.floor((c.y + c.h) / T);
      let hitGround = false;
      for (let tx = Math.floor(c.x / T); tx <= Math.floor((c.x + c.w - 1) / T); tx++) if (ty >= 0 && ty < ROWS && solid(tx, ty)) hitGround = true;
      if (hitGround) {
        c.y = ty * T - c.h; shake = Math.max(shake, 0.6); sfx.slam(); buzz(30);
        if (c.shatter) { burst(c.x + c.w / 2, c.y + c.h, 30, ['#ff6b9d', '#ff2e63', '#ffffff']); crushers.splice(i, 1); continue; }
        c.landed = true;
        if (c.step) { const tx0 = Math.round(c.x / T); for (let dy = 1; dy <= 2; dy++) for (let dx = 0; dx < 2; dx++) if (grid[ty - dy] && (grid[ty - dy][tx0 + dx] === '.' || grid[ty - dy][tx0 + dx] === '^')) grid[ty - dy][tx0 + dx] = 'K'; c.safe = true; rebuildSpikes(); } // it buries any spikes it lands on
      }
      if (c.y > LH + 200) c.landed = true;
    }
    for (const b of blocks) {
      if (b.st === 'wait') { if ((b.t -= dt) <= 0) b.st = 'fall'; continue; }
      if (b.st !== 'fall') continue;
      const bf = (PK().fear ? PERK.fearSlow : 1) * tempo(); b.vy += 3000 * dt * bf; b.y += b.vy * dt * bf;
      const ty = Math.floor((b.y + b.h) / T);
      let hitGround = false;
      for (let tx = Math.floor(b.x / T); tx <= Math.floor((b.x + b.w - 1) / T); tx++) if (ty >= 0 && ty < ROWS && solid(tx, ty)) hitGround = true;
      if (hitGround) {
        b.y = ty * T - b.h; b.st = 'rest'; shake = Math.max(shake, 0.7); sfx.slam(); buzz(40);
        // a player still overlapping the block when it settles is crushed, never ejected
        if (state === 'play' && p.x < b.x + b.w && p.x + p.w > b.x && p.y < b.y + b.h && p.y + p.h > b.y) die();
      }
    }
    const fear = PK().fear ? 1 : 0, FR = PERK.fearRadius, FS = PERK.fearSlow, scared = (x, y) => fear && Math.abs(x - (p.x + p.w / 2)) < FR && Math.abs(y - (p.y + p.h / 2)) < FR; // Menace FEAR
    const fs = (fear ? FS : 1) * tempo(); // world tempo (each world a notch faster), Menace: everything 20% slower
    const fc = fear ? FS : 1; // chasers keep their designed speed (they are tuned to be barely escapable); only Menace slows them
    if (laser) { if (laser.delay > 0) { laser.delay -= dt; if (laser.delay <= 0) sfx.laser(); } else laser.x += laser.speed * dt * fc; }
    if (riser) { if (riser.delay > 0) { riser.delay -= dt; if (riser.delay <= 0) sfx.rise(); } else riser.y -= riser.speed * dt * fc; }
    for (const h of hazards) {
      const near = h.bx !== undefined && h.bx > -900 && scared(h.bx, h.by); h.fear = near ? clock : h.fear;
      h.t += dt * fs;
      if (h.type === 'ball') {
        if (h.fv !== undefined) { // the chain snapped: it drops and smashes on the first solid tile
          if (h.bx > -900) { h.fv += 1500 * dt * fs; h.by += h.fv * dt * fs; if (h.by > LH + 100 || solid(Math.floor(h.bx / T), Math.floor((h.by + h.r) / T))) { burst(h.bx, h.by + h.r, 18, ['#5b6069', '#8e949d', '#6a4a36']); shake = Math.max(shake, 0.35); sfx.boom(); buzz(30); h.bx = h.by = -999; } }
        } else {
          const a = (h.amp || 1.1) * Math.sin(h.t * h.speed); h.bx = h.x * T + Math.sin(a) * h.len; h.by = h.y * T + Math.cos(a) * h.len;
          const sg = a > 0; if (h.sg !== undefined && sg !== h.sg) at(h.bx, h.by, sfx.swoosh, 380); h.sg = sg; // whoosh through the bottom of each swing
          // snap: past column h.snap, the moment the ball is right over your head, the chain gives (fixed rule, timing is yours)
          if (h.snap !== undefined && (p.x + p.w / 2) / T >= h.snap && Math.abs(h.bx - (p.x + p.w / 2)) < 36 && h.by < p.y - 110) { h.fv = 0; sfx.crack(); texts.push({ t: 'SNAP', x: h.bx, y: h.by - 40, life: 0.9, col: '#ff4a3c', size: 26, vy: -30 }); }
        }
      }
      else if (h.type === 'sweep') {
        let u;
        if (h.pop) { // a piston: waits at x0, punches out to x1 the moment you step within reach on its floor, holds, then creeps back
          const near = Math.abs(p.y + p.h - h.y * T) < 46 && Math.abs(p.x + p.w / 2 - h.x0 * T) < 210 && state === 'play';
          h.e = h.e || 0;
          if (h.rest > 0) h.rest -= dt; else if (!h.out && near) { h.out = 1; sfx.pop(); } // after a punch it sleeps for a while: bait it, wait, go
          if (h.out === 1) { if ((h.e = Math.min(1, h.e + dt * 5)) >= 1) { h.out = 2; h.hold = 0.45; } }
          else if (h.out === 2) { if ((h.hold -= dt) <= 0) h.out = 3; }
          else if (h.out === 3) { if ((h.e = Math.max(0, h.e - dt * 0.9)) <= 0) { h.out = 0; h.rest = 2.2; } }
          u = h.e;
        } else u = (1 - Math.cos(h.t * h.speed)) / 2;
        const nx = lerp(h.x0 * T, h.x1 * T, u), dx = h.bx > -900 ? nx - h.bx : 0; h.bx = nx; h.by = h.y * T - 13;
        const hh = h.big ? 30 : 13; // a tower piston is a full block: you cannot hop it, only time it
        if (state === 'play' && Math.abs(p.x + p.w / 2 - h.bx) < 22 + p.w / 2 && Math.abs(p.y + p.h / 2 - (h.y * T - hh)) < hh + p.h / 2) {
          if (h.lethal) { die('spikes'); if (state !== 'play') return; continue; } // the spike sled (a halo shield takes the hit: carry on)
          const side = p.x + p.w / 2 >= h.bx ? 1 : -1; // out the side you are on, at the bar's own pace plus a shove
          p.x = clamp(h.bx + side * (22 + p.w / 2) - p.w / 2 + dx, T, LW - T - p.w); p.vx = side * Math.max(Math.abs(p.vx) * 0.25, h.pop ? 260 : 130);
          if (h.pop && h.out === 1) { p.vx = side * (h.big ? 640 : 520); p.vy = h.big ? -330 : -280; p.onGround = false; p.lock = 0.2; } // the spring: a punch throws you, it does not nudge
          if (clock - (h.hit || -9) > 0.6) { h.hit = clock; sfx.wall(); buzz(20); } if (climb) climb.pushT = clock;
        }
      }
      else if (h.type === 'blast') { h.bx = (h.x + 0.5) * T; h.by = (h.y + 0.5) * T; if (h.t >= h.fuse) { h.type = 'gone'; G.boom(h.x, h.y, h.rad); h.bx = h.by = -999; } } // a lit bomb: its circle shows, then it goes off
      else if (h.type === 'beam') { // a laser between two points (tiles): steady, or on for `on` seconds then off for `off`; amp / ampx slide it
        if (h.from) { h.x0 = (h.from.bx + h.eye * 13) / T; h.y0 = (h.from.by + 2) / T; } // a beam from the boss's eye follows his face
        const tt = h.t - (h.wait || 0), u = h.on ? Math.max(0, tt) % (h.on + h.off) : 0, k = Math.sin(h.t * (h.speed || 2)), oy = h.amp ? k * h.amp * T : 0, ox = h.ampx ? k * h.ampx * T : 0;
        if (h.wake && !h.woke) { if (Math.abs(p.x + p.w / 2 - h.x0 * T) < h.wake * T) h.woke = 1; h.t = 0; } // `wake`: off until the hero is that many tiles away, then it starts its cycle live
        h.live = tt >= 0 && (!h.wake || !!h.woke) && (!h.on || u < h.on); h.pre = tt < 0 || (!h.live && !!h.on && (!h.wake || !!h.woke) && h.on + h.off - u < 0.45);
        if (h.once && tt > h.on) { h.type = 'gone'; h.live = false; h.ex = undefined; } if (h.fire && h.live && !h.was) at(h.x0 * T, h.y0 * T, () => { if (!sample('ignite', 0.55)) sfx.boom(); }, 900); h.was = h.live; h.bx = h.x0 * T + ox; h.by = h.y0 * T + oy; h.ex = h.x1 * T + ox; h.ey = h.y1 * T + oy;
      }
      else if (h.type === 'button') { // a floor plunger (tile x, on top of floor row y): the level answers through onButton(s, id, G)
        h.bx = (h.x + 0.5) * T; h.by = h.y * T - 5;
        const on = (p.onGround && Math.abs(p.x + p.w / 2 - h.bx) < 18 && Math.abs(p.y + p.h - h.y * T) < 4) || blocks.some(b => b.kind === 'crate' && b.st === 'rest' && Math.abs(b.x + b.w / 2 - h.bx) < 22 && Math.abs(b.y + b.h - h.y * T) < 6); // you, or a crate, standing on it
        if (!h.down && state === 'play' && on) press(h);
        else if (!h.down && !h.warned && state === 'play' && li >= 0 && !((lockDeaths[li] | 0) % 3) && Math.abs(p.x + p.w / 2 - h.bx) < 3 * T && Math.abs(p.y + p.h - h.y * T) < 2 * T && clock - talkAt > 5 && !talking()) { h.warned = 1; nag(hash(playerSeed, li, lockDeaths[li] | 0) % 2 ? 'adv5' : 'adv6', 0.05, 'btn' + li + ':' + (lockDeaths[li] | 0)); }
        else if (h.down && h.again && !on && clock - h.down > 0.5) h.down = 0; // `again`: it pops back up when you step off, so a wrong press can be put right
      }
      else if (h.type === 'gum') { h.bx = (h.x0 + h.x1 + 1) / 2 * T; h.by = h.y * T; } // a strip of gum on floor row y, tiles x0..x1: see the jump code
      else if (h.type === 'birds') { // pigeons sitting on the floor, one on each tile listed in `at`; they all take off when you come within 3.5 tiles. They never sit on a floor that is not there
        h.bx = (h.at[0] + h.at[h.at.length - 1] + 1) / 2 * T; h.by = 13 * T;
        if (!h.off && state === 'play' && h.at.some(t => Math.abs((t + 0.5) * T - (p.x + p.w / 2)) < 3.5 * T)) { h.off = clock; at(h.bx, h.by, () => { if (!sample(['flutter', 'squeak', 'meow', 'moo', 'beep'][Math.max(0, Math.min(4, themeIdx))], 0.55)) sfx.whoosh(); }, 900); }
      }
      else if (h.type === 'rake') { // a rake lying tines-up in the grass at tile x. Step on it and the handle swings up and smacks you back the way you came
        h.bx = (h.x + 0.5) * T; h.by = 13 * T; h.k = h.k || 0;
        if (TIE('grass') && !h.sw && Math.abs(p.x - h.bx) < 6 * T) tieSay('grass', 'how did you see that rake. oh. you touch grass. right.', 'grass skin spotted the rake 🌱');
        if (!h.sw && state === 'play' && p.onGround && Math.abs(p.x + p.w / 2 - h.bx) < 15 && Math.abs(p.y + p.h - 13 * T) < 6) { const sg = TIE('sigma') || powK === 'shake'; h.sw = clock; h.k = sg ? 0 : h.dur || 0.34; if (sg) tieSay('sigma', 'the rake hit him. he did not take the feedback.', 'SIGMA DOESNT TAKE FEEDBACK 💀'); else { p.vy = -300; p.onGround = false; dizzyT = 1.2; } shake = Math.max(shake, 0.4); at(h.bx, h.by, () => { if (!sample('bonk', 0.75)) sfx.boom(); }, 900); }
        if (h.k > 0) { h.k -= dt; moveX(-(h.force || 820) * dt); }
      }
      else if (h.type === 'bounce') { // a football bouncing in place at tile x: up to amp tiles high, once every per seconds (ph shifts it)
        const u = (h.t / h.per + (h.ph || 0)) % 1; h.u = u;
        h.bx = (h.x + 0.5) * T; h.by = 13 * T - h.r - Math.sin(Math.PI * u) * h.amp * T; h.spin = (h.spin || 0) + dt * 7;
        if (h.lu !== undefined && u < h.lu) at(h.bx, 13 * T, () => { if (!sample('boing', 0.4)) sfx.pop(); }, 700); h.lu = u;
      }
      else if (h.type === 'notif') { // notification cards sliding in along the floor from x1 toward x0, one every `every` s. pat says each card's row: L low (jump it), H high (walk under it)
        h.bx = (h.x0 + h.x1) / 2 * T; h.by = 11 * T; h.cards = []; h.hit = 0; // touching is decided fresh every frame
        const tt = h.t - (h.wait || 0), n = Math.floor(tt / h.every);
        if (tt >= 0) for (let k = Math.max(0, n - 8); k <= n; k++) {
          const x = h.x1 * T - (tt - k * h.every) * h.speed * T; if (x < h.x0 * T || x > h.x1 * T) continue; // swiped away at the stream's start
          const low = h.pat[k % h.pat.length] === 'L', y = (low ? 12.1 : 10.3) * T, w = 2.6 * T, hh = 0.8 * T; h.cards.push({ x, y, w, h: hh, k, low });
          if (state === 'play' && p.x < x + w - 4 && p.x + p.w > x + 4 && p.y < y + hh - 3 && p.y + p.h > y + 3) { h.hit = 1; h.cause = 'notif'; }
        }
        if (h.lastN !== undefined && n > h.lastN) at(h.x1 * T, 11 * T, () => { if (!sample('ding', 0.25)) sfx.pop(); }, 1100); h.lastN = n;
      }
      else if (h.type === 'grill') { // grill bars over the floor, tiles x0..x1: they heat up under your feet, and cool slowly when you get off. Too long on them and you are cooked
        h.bx = (h.x0 + h.x1 + 1) / 2 * T; h.by = 13 * T; h.heat = h.heat || 0;
        const cx = p.x + p.w / 2, on = state === 'play' && p.onGround && cx > h.x0 * T && cx < (h.x1 + 1) * T && Math.abs(p.y + p.h - 13 * T) < 6;
        h.heat = on ? h.heat + dt : Math.max(0, h.heat - dt * 0.5);
        if (on && (h.sz = (h.sz || 0) - dt) <= 0) { h.sz = 0.3; at(cx, 13 * T, () => { if (!sample('sizzle', 0.4)) sfx.tick(); }, 600); }
        h.hit = h.heat > (h.max || 0.9) ? 1 : 0; h.cause = 'fire';
      }
      else if (h.type === 'ad') { // v2.50 SKIP AD: an ad on the wall at tile `wall` counts down from 3 once you pass `from`. Then its Skip button drops onto the floor
        // and runs to the next of `stops` every time you reach it. The last time it is pressed: the ad, and the wall, are gone
        h.bx = (h.wall + 0.5) * T; h.by = 9 * T; h.si = h.si || 0; h.stop = h.stops[h.si];
        if (!h.t0 && state === 'play' && p.x + p.w / 2 > h.from * T) { h.t0 = clock; say(lang === 'in' ? 'chhota sa ad break. ads se hi ghar chalta hai, unc.' : lang === 'uk' ? 'quick ad break, innit. ads keep the lights on.' : 'quick ad break. ads keep the lights on, unc.'); }
        if (h.t0 && !h.ready && clock - h.t0 > 3) { h.ready = clock; h.hop = clock; if (!sample('ding', 0.5)) sfx.pop(); }
        if (h.ready && !h.gone && state === 'play' && p.onGround && Math.abs(p.x + p.w / 2 - (h.stop + 0.5) * T) < 18 && clock - h.hop > 0.35) {
          if (h.si < h.stops.length - 1) { h.from2 = h.stop; h.si++; h.stop = h.stops[h.si]; h.hop = clock; if (!sample('boing', 0.5)) sfx.pop(); chatSay(['the skip button RAN 💀', 'skip button said nah', 'it has LEGS??', 'unc is chasing an ad']); }
          else { h.gone = clock; G.collapse(h.wall, h.wall, 6, 12); sfx.win(); say(['congrats. you skipped an ad. biggest win of your life.', 'you chased an ad for ten seconds. it took your dignity for longer.'][deaths % 2]); }
        }
      }
      else if (h.type === 'chain') { // v2.51 CHAIN REACTION: a button; across the gap, three things of this world stand in a row (dom: right to left, then the tall one at base).
        // Something of this world comes flying, knocks the first into the second, the second into the tall one, and the tall one falls over the gap: the bridge.
        // Then the thing that started it rolls back along the bridge at you
        h.bx = h.base * T; h.by = 11 * T; const D = h.dom || [], ds = h.ds || (h.ds = D.map(() => ({}))), hitX = D.length ? D[0].base : h.base;
        if (h.poked && !h.go) { h.go = clock; if (!sample('charge', 0.3)) sfx.whoosh(); }
        if (h.go && !h.hit0) { h.px = (h.from - 11 * (clock - h.go)) * T; h.py = 10.6 * T + Math.sin((clock - h.go) * 4) * 8; if (h.px <= hitX * T + 14) { h.hit0 = clock; if (D.length) ds[0].t0 = clock; else h.hitT = clock; sfx.wall(); shake = Math.max(shake, 0.25); } }
        for (let k = 0; k < D.length; k++) { const d = ds[k]; if (!d.t0) continue; const u = clamp((clock - d.t0) / 0.5, 0, 1); d.ang = u * u * Math.PI / 2; if (u > 0.8 && !d.next) { d.next = 1; sfx.wall(); shake = Math.max(shake, 0.2); if (k + 1 < D.length) ds[k + 1].t0 = clock; else h.hitT = clock; } }
        if (h.hitT) { const u = clamp((clock - h.hitT) / 0.7, 0, 1); h.ang = u * u * Math.PI / 2; if (u >= 1 && !h.down) { h.down = clock; G.set(h.x0, h.x1, 13, '#'); shake = Math.max(shake, 0.45); sfx.collapse(); } }
        if (h.down && !h.ret && clock - h.down > 0.4) { h.ret = 1; hazards.push(makeHazard({ type: 'roll', pj: 1, r: 18, x0: h.base + 0.5, x1: h.x0 - 9, y: 13, speed: 5.5, gap: 99 })); }
      }
      else if (h.type === 'pow') { // a power-up floating over the floor at tile x (kind k). Bots never take them: every level is beatable without
        h.bx = (h.x + 0.5) * T; h.by = 12.2 * T + Math.sin(clock * 3 + h.x) * 5;
        if (!h.got && state === 'play' && !window.__tiBot && Math.abs(p.x + p.w / 2 - h.bx) < 20) { h.got = clock; powStart(h.k); }
        if (h.got && powK !== h.k && clock - h.got > 2) h.got = 0; // back for another go once it has run out // you get it passing its column, on the floor or over it
      }
      else if (h.type === 'kick') { // v2.52 THE KICK: a ball (this world's thing) at tile x. Walk into it and it rolls ahead through the whole stretch: it hits the pole on
        // the near side of the gap (the pole falls over it: a bridge), presses the button that opens the wall, and drops into the last pit and fills it.
        // Do not kick it and the gap is too wide: walk back and kick it. Nothing here can lock you out
        const R = 0.5 * T; if (h.cx === undefined) h.cx = (h.x + 0.5) * T;
        if (!h.on && state === 'play' && Math.abs(p.x + p.w / 2 - h.cx) < R + 12 && p.y + p.h > 12.4 * T) { h.on = clock; sfx.wall(); buzz(30); say(['you kicked it. no reason. just vibes.', 'kicked it like it owed you money.'][deaths % 2]); }
        if (h.on && !h.sunk) {
          const stopAt = (h.pole * T) - R;
          if (!h.bridge && h.cx >= stopAt) { h.cx = stopAt; if (!h.poleHit) { h.poleHit = clock; sfx.wall(); shake = Math.max(shake, 0.25); } }
          else h.cx += 6.2 * T * dt;
          for (const b of hazards) if (b.type === 'button' && !b.down && Math.abs(b.bx - h.cx) < 16) press(b);
          if (h.cx >= (h.p0 + 0.5) * T) { h.sunk = clock; h.fv = 0; } // over the last pit: it drops
        }
        if (h.poleHit && !h.bridge) { const u = clamp((clock - h.poleHit) / 0.7, 0, 1); h.ang = u * u * Math.PI / 2; if (u >= 1) { h.bridge = clock; G.set(h.g0, h.g1, 13, '#'); shake = Math.max(shake, 0.4); sfx.collapse(); } }
        if (h.sunk) { h.fv += 2400 * dt; h.fy = (h.fy || 0) + h.fv * dt; h.cx += 3 * T * dt; } h.bx = h.cx; h.by = 13 * T - R + (h.fy || 0); // falling, for real
      }
      else if (h.type === 'flip') { // v2.52 THE FLIP: two sets of platforms over one long pit, only one set real at a time (A at first). Headbutt a switch and the sets swap:
        // the one under you goes, the next one comes. Flip when you are already in the air. Wrong flip? flip again (until you fall, anyway)
        h.st = h.st || 'a'; h.bx = (h.A[0][0] + h.B[h.B.length - 1][1]) / 2 * T; h.by = 12 * T; const cx = p.x + p.w / 2;
        for (const sw of h.sw) if (state === 'play' && p.vy * grav < 0 && cx > sw * T - 4 && cx < (sw + 1) * T + 4 && p.y < 11 * T + 2 && p.y > 10 * T - 12 && clock - (h.cool || -9) > 0.35) {
          h.cool = clock; h.st = h.st === 'a' ? 'b' : 'a'; h.flips = (h.flips || 0) + 1; h.swAt = sw;
          for (const [a, b] of h.st === 'a' ? h.A : h.B) G.set(a, b, 13, '#'); for (const [a, b] of h.st === 'a' ? h.B : h.A) G.set(a, b, 13, '.');
          sfx.tick(); sfx.flip(); shake = Math.max(shake, 0.15); if (h.flips === 1) say(['click. the floor moved. you did that.', 'oh you found the switch. the floor did not consent.'][deaths % 2]);
        }
      }
      else if (h.type === 'tell') { h.bx = (h.x + 0.5) * T; h.by = h.y * T; } // a world's tell animal sitting by the real door (THE FORK)
      else if (h.type === 'chaser') { // v2.51 THE CHASE: past tile trig a giant one of this world's things (a cricket ball, a football, mom's chappal, a belan, a controller) rolls in
        // from tile start behind you, too big to jump. A small hole waits in the floor; a pit too wide to jump at p0..p1. Hide in the hole: it rolls over you, drops into the pit, and fills it
        const R = h.R * T;
        if (!h.on && state === 'play' && p.x + p.w / 2 > h.trig * T) { h.on = clock; alertT = clock; h.cx = h.start * T; shake = Math.max(shake, 0.4); buzz(50); if (!sample('charge', 0.5)) sfx.whoosh(); }
        const mid = (h.p0 + h.p1 + 1) / 2 * T, half = (h.p1 - h.p0 + 1) / 2 * T, wedge = 13 * T + Math.sqrt(Math.max(0, R * R - half * half)); // where its centre rests, jammed between the pit walls
        if (h.on && !h.sunk) { h.cx += h.speed * T * dt; if (h.cx >= mid) { h.cx = mid; h.sunk = clock; shake = Math.max(shake, 0.9); sfx.boom(); burst(h.cx, 13 * T, 20, ['#8a7a6a', '#5a5048']); if (state === 'play' && p.y > 13 * T) { say(['it got stuck in the pit. so now it is a bridge. physics. you are welcome.', 'look at that. it jammed. like your career.'][deaths % 2]); narr.restoreAt = clock + 3; } } }
        const drop = h.sunk ? Math.min(1, (clock - h.sunk) / 0.28) : 0; h.bx = h.on ? h.cx : -999; h.by = (13 * T - R) + drop * drop * (wedge - (13 * T - R)) - (drop >= 1 ? Math.max(0, Math.sin((clock - h.sunk - 0.28) * 18) * 6 * Math.exp(-(clock - h.sunk) * 6)) : 0); h.hit = 0;
        if (h.sunk && drop >= 1 && state === 'play' && p.vy * grav >= 0) { const dx = p.x + p.w / 2 - h.bx; if (Math.abs(dx) < R * 0.97) { const top = h.by - Math.sqrt(R * R - dx * dx); if (p.y + p.h >= top - 4 && p.y + p.h <= top + 22) { p.y = top - p.h; p.vy = 0; p.onGround = true; p.coyote = PH.coyote; } } } // walk over its back
        if (h.on && !h.sunk && state === 'play' && p.y + p.h < 13 * T + 6 && Math.hypot(h.bx - (p.x + p.w / 2), h.by - (p.y + p.h / 2)) < R + 8) { h.hit = 1; h.cause = 'flat'; }
      }
      else if (h.type === 'moon') { // v2.51 MOON BOOTS: a bubble at tile x; walk into it: low gravity for 4.5 s (floaty, high, very hard to land where you meant)
        h.bx = (h.x + 0.5) * T; h.by = 12.4 * T + Math.sin(clock * 3) * 5;
        if (!h.got && state === 'play' && Math.abs(p.x + p.w / 2 - h.bx) < 22 && Math.abs(p.y + p.h / 2 - h.by) < 30) { h.got = clock; powStart('moon'); }
        if (h.got && powK !== 'moon' && clock - h.got > 1) h.got = 0; // it ran out before the wall? the bubble is back: never stranded
      }
      else if (h.type === 'slam') { // v2.50 THE DROP: pass tile trig and something enormous from this world comes down on tiles x0..x1, far too wide to outrun.
        // The same moment the floor cracks open at hx (two tiles wide, two deep): get in the hole. It slams, sits, and lifts away
        if (!h.on && state === 'play' && p.x + p.w / 2 > h.trig * T) { h.on = clock; alertT = clock; G.collapse(h.hx, h.hx + 1, 13, 14); if (!sample('charge', 0.5)) sfx.whoosh(); }
        const e = h.on ? clock - h.on : -1; h.e = e; h.hit = 0; h.bx = (h.x0 + h.x1 + 1) / 2 * T; h.by = 12 * T;
        if (e >= 0.78 && !h.landed) { h.landed = 1; shake = Math.max(shake, 1.1); buzz(120); sfx.boom(); if (sfx.slam) sfx.slam(); for (let q = h.x0; q <= h.x1; q += 2) burst(q * T, 13 * T, 4, ['#8a7a6a', '#5a5048']); }
        if (e >= 0.74 && e < 1.7 && state === 'play') { const cx = p.x + p.w / 2; if (cx > h.x0 * T && cx < (h.x1 + 1) * T && p.y + p.h < 13 * T + 8) { h.hit = 1; h.cause = 'flat'; } }
        if (e > 1.7 && !h.said) { h.said = 1; if (state === 'play' && p.y > 13 * T) say(['hiding in a hole. finally, a place that matches your career.', 'look at him. lying in a ditch. like his savings.', 'unc found his natural habitat. a hole.'][(h.x0 + deaths) % 3]); }
        if (e > 2.6) h.done = 1;
      }
      else if (h.type === 'peel') { // v2.47 a banana peel on the floor at tile x: step on it and you skid the way you were going (fast, half a second, you can still jump)
        h.bx = (h.x + 0.5) * T; h.by = 13 * T - 6;
        if (!h.got && state === 'play' && p.onGround && Math.abs(p.x + p.w / 2 - h.bx) < 14 && p.y + p.h > 13 * T - 8) { h.got = clock; h.dir = p.face || 1; dizzyT = 1.1; if (!sample('scratch', 0.5)) sfx.whoosh(); comment('pl1', 0.05, true); }
        if (h.got && clock - h.got < 0.55 && state === 'play') { moveX(h.dir * 620 * dt); p.sx = 1.25; p.sy = 0.8; }
      }
      else if (h.type === 'can') { // v2.47 the 2 AM energy drink on the floor at tile x: walk over it and he chugs it. HYPER for 3.4 s: faster, higher, legs everywhere
        h.bx = (h.x + 0.5) * T; h.by = 13 * T - 20;
        if (!h.got && state === 'play' && Math.abs(p.x + p.w / 2 - h.bx) < 16 && p.y + p.h > 13 * T - 44) { h.got = clock; powStart('drink'); burst(h.bx, h.by, 14, ['#b8ff2e', '#1a1a1a', '#ffffff']); }
        if (h.got && powK !== 'drink' && clock - h.got > 1) h.got = 0; // ran out before the pit? another can: never stranded
      }
      else if (h.type === 'bouncer') { // a bouncer behind a velvet rope at tile x, 2.4 tiles tall: walk into him and he shoves you back down the street.
        // v2.47: he copies your jumps. Jump in front of him and he jumps too, so over his head is closed. Bait him: hop, then run under him while he is up
        h.bx = (h.x + 0.6) * T; h.k = h.k || 0; h.jy = h.jy || 0; h.jv = h.jv || 0; const x0 = h.x * T, x1 = (h.x + 1.2) * T, bot = 13 * T - h.jy, top = bot - 2.4 * T; h.by = bot - 1.2 * T;
        if (!h.jy && !h.jt && state === 'play' && p.vy * grav < -400 && p.x + p.w < x0 + 6 && p.x + p.w > x0 - 5 * T && !TIE('rizz')) h.jt = clock + 0.12; // you jumped in front of him: he comes with you
        if (h.jt && clock >= h.jt) { h.jt = 0; h.jv = 640; h.jumps = (h.jumps || 0) + 1; at(h.bx, bot, sfx.whoosh, 700); }
        if (h.jv || h.jy > 0) { h.jy += h.jv * dt; h.jv -= 1450 * dt; if (h.jy <= 0) { h.jy = 0; h.jv = 0; shake = Math.max(shake, 0.25); at(h.bx, 13 * T, () => { if (!sample('bonk', 0.3)) sfx.boom(); }, 800); } }
        if (TIE('rizz')) { if (p.x + p.w > x0 - 2 * T && p.x < x1) { h.open = 1; tieSay('rizz', "he's on the list. of course he's on the list.", 'BOUNCER LET RIZZ IN 😭😭'); } } // Rizz: the rope comes down
        else if (!(h.k > 0) && state === 'play' && powK !== 'shake' && p.x + p.w > x0 + 4 && p.x < x1 - 4 && p.y + p.h > top + 6 && p.y < bot - 4) { h.k = 0.4; h.shove = clock; dizzyT = 1.4; p.vy = -240; p.onGround = false; shake = Math.max(shake, 0.3); at(h.bx, h.by, () => { if (!sample('bonk', 0.45)) sfx.boom(); }, 900); say(['not on the list.', 'dress code, unc.', 'members only. you are not a member.', 'he said no. respect it.'][(h.n = (h.n || 0) + 1) % 4]); }
        if (h.k > 0) { h.k -= dt; moveX(-950 * dt); }
      }
      else if (h.type === 'plank') { // a plank over a gap on two ropes; once you come, a saw flies in at plank height, cuts both ropes, and the plank drops into a bridge
        h.bx = (h.x0 + h.x1 + 1) / 2 * T; h.by = 8.5 * T;
        if (!h.go && state === 'play' && (h.wait ? h.poked : p.x > (h.x0 - 4) * T)) { h.go = clock; at(h.from * T, h.by, () => { if (!sample('charge', 0.25)) sfx.whoosh(); }, 1100); }
        if (h.go) { h.sx = (h.from - 4 * (clock - h.go)) * T;
          if (!h.c1 && h.sx <= (h.x1 + 0.7) * T) { h.c1 = clock; sfx.shink && sfx.shink(); }
          if (!h.c2 && h.sx <= (h.x0 + 0.3) * T) { h.c2 = clock; sfx.shink && sfx.shink(); }
          if (h.c2 && !h.down && clock - h.c2 > 0.35) { h.down = clock; G.set(h.x0, h.x1, 13, '#'); shake = Math.max(shake, 0.3); sfx.collapse(); }
          if (h.back && h.down && !h.ret && clock - h.down > 0.5) { h.ret = 1; hazards.push(makeHazard({ type: 'roll', saw: 1, r: 20, x0: h.from, x1: h.x0 - 9, y: 13, speed: 5.5, gap: 99 })); } } // it hits the wall and comes back along your new bridge
      }
      else if (h.type === 'sign') { h.bx = (h.x + 0.5) * T; h.by = 12 * T; if (TIE('ghost') && Math.abs(p.x - h.bx) < 7 * T) tieSay('ghost', 'you can see the sign is lying. that is so unfair. to me.', 'ghost sees the lies 👻'); } // a sign on a post; it falls with the floor it stands on
      else if (h.type === 'dish') { h.bx = (h.x + 0.5) * T; h.by = h.y * T; const b = hazards.find(q => q.id === h.beam); const aim = b && (b.woke || !b.wake) ? 1 : 0; h.aim = (h.aim || 0) + (aim - (h.aim || 0)) * Math.min(1, dt * 5); if (b && b.pre && !h.charged) { h.charged = 1; at(h.bx, h.by, () => { if (!sample('charge', 0.3)) sfx.tick(); }, 900); } if (b && b.live) h.charged = 0; }
      else if (h.type === 'glitch') { h.bx = (h.x0 + h.x1 + 1) / 2 * T; h.by = (h.y0 + h.y1 + 1) / 2 * T; } // a lag zone: static over tiles x0..x1, rows y0..y1. What the lag does is up to the trap
      else if (h.type === 'jet') { // a sprinkler on the floor at cell (x, y): water along dir for len tiles, hgt rows tall; on for `on` s then off for `off` (no on = always). It shoves, it never kills
        if (h.wake && !h.woke) { if (Math.abs(p.x + p.w / 2 - (h.x + 0.5) * T) < h.wake * T) h.woke = 1; h.t = 0; } // wake: still until you are that many tiles away
        const tt = h.t - (h.wait || 0), u = h.on ? Math.max(0, tt) % (h.on + h.off) : 0;
        h.live = tt >= 0 && (!h.wake || !!h.woke) && (!h.on || u < h.on); h.pre = !h.live && (!h.wake || !!h.woke) && !!h.on && (tt < 0 ? -tt < 0.55 : h.on + h.off - u < 0.55); h.bx = (h.x + 0.5) * T; h.by = (h.y + 0.6) * T;
        const a = h.dir > 0 ? (h.x + 0.5) * T : (h.x + 0.5 - h.len) * T, b = a + h.len * T, cx = p.x + p.w / 2;
        if (h.live && !h.was) at(h.bx, h.by, () => { if (!sample('spray', 0.5)) sfx.whoosh(); }, 900); h.was = h.live;
        if (h.live && state === 'play' && cx > a && cx < b && p.y + p.h > (h.y + 1 - (h.hgt || 3)) * T && p.y < (h.y + 1) * T) moveX(h.dir * (h.force || 520) * dt);
      }
      else if (h.type === 'msg') { // a chat message you can stand on: cells x0..x1 of row y. "typing…" once you pass tile `from`, then it is there; `life` s after you first stand on it, it is unsent (del: at once)
        h.bx = (h.x0 + h.x1 + 1) / 2 * T; h.by = h.y * T; const cx = p.x + p.w / 2;
        if (!h.st) { if (cx > (h.from !== undefined ? h.from : h.x0 - 7) * T) { h.st = 1; h.k = 0; } }
        else if (h.st === 1) { h.k += dt; if (h.k >= (h.at || 0.6)) { h.st = 2; h.k = 0; G.set(h.x0, h.x1, h.y, '#'); if (!sample('msgpop', 0.28)) sfx.pop(); } }
        else if (h.st === 2) {
          if (!h.stood && p.onGround && cx > h.x0 * T - 6 && cx < (h.x1 + 1) * T + 6 && Math.abs(p.y + p.h - h.y * T) < 8) { h.stood = 1; h.k = 0; }
          if (h.stood) h.k += dt;
          if (h.stood && ((h.del && h.k > 0.1) || (h.life && h.k > h.life))) { h.st = 3; G.set(h.x0, h.x1, h.y, '.'); burst(h.bx, h.by, 12, ['#b8a6ff', '#ffffff']); if (!sample('unsend', 0.3)) sfx.whoosh(); }
        }
      }
      else if (h.type === 'echo') { // your shadow: once you pass tile x0 it walks your exact path `lag` s behind you, until it reaches tile x1. Touch it and you are done
        const cx = p.x + p.w / 2; h.rec = h.rec || []; h.ri = h.ri || 0; h.hit = 0; if (!h.on) { h.bx = h.x0 * T; h.by = 12.5 * T; }
        if (!h.on && state === 'play' && cx > h.x0 * T) { h.on = 1; if (TIE('menace')) tieSay('menace', 'even your replay is scared of you. it is waiting a second.', 'the replay is SCARED 😭'); else if (TIE('npc')) tieSay('npc', 'the replay is buffering. he is an npc. there is no data.', 'replay cant find the npc lmao'); burst(cx, p.y + p.h / 2, 14, ['#ff2e63', '#3ef2ff']); if (!sample('shadow', 0.6)) sfx.whoosh(); }
        if (h.on && !h.done) {
          h.rec.push([clock, p.x, p.y, p.w, p.h, p.face, p.onGround && Math.abs(p.vx) > 30]);
          h.lg = h.lag + (TIE('menace') ? 0.8 : TIE('npc') ? 0.4 : 0); // scared of Menace, can't find the NPC
          while (h.ri + 1 < h.rec.length && clock - h.rec[h.ri + 1][0] >= h.lg) h.ri++;
          if (h.ri > 600) { h.rec.splice(0, h.ri); h.ri = 0; } // the replay keeps only what it still has to walk: the buffer no longer grows for the whole level
          const r = h.rec[h.ri];
          if (clock - r[0] >= h.lg) { h.ex = r[1]; h.ey = r[2]; h.ew = r[3]; h.eh = r[4]; h.ef = r[5]; h.em = r[6]; h.bx = r[1] + r[3] / 2; h.by = r[2] + r[4] / 2;
            if (h.bx > h.x1 * T) { h.done = 1; h.bx = -999; burst(r[1] + r[3] / 2, r[2] + r[4] / 2, 16, ['#ff2e63', '#3ef2ff']); }
            else if (state === 'play' && Math.abs(h.bx - cx) < (p.w + h.ew) / 2 - 7 && Math.abs(h.by - (p.y + p.h / 2)) < (p.h + h.eh) / 2 - 7) { h.hit = 1; h.cause = 'echo'; } }
          if (h.ri > 3000) { h.rec.splice(0, h.ri); h.ri = 0; }
        }
      }
      else if (h.type === 'fan' && h.drop) { // a tower's downdraft: hung over the centre shaft, h tiles above row y. It blows `on` s, rests `off` s (spinning up for the last 0.5)
        h.bx = (h.x + h.w / 2) * T; h.by = (h.y - h.h) * T; const c = (h.t += dt) % (h.on + h.off), was = h.live; h.live = c < h.on; h.u = h.live ? h.on - c : h.on + h.off - c; // u: seconds until it changes
        if (h.live && !was) at(h.bx, h.by, sfx.whoosh, 700);
        if (h.live && state === 'play' && p.x + p.w / 2 > h.x * T && p.x + p.w / 2 < (h.x + h.w) * T && p.y + p.h > (h.y - h.h) * T && p.y < (h.y + 1) * T) { if (TIE('delulu')) { p.vy = Math.max(p.vy - 2600 * dt, -480); tieSay('delulu', 'the fan is blowing UP for her. she manifested it. i hate it here.', 'delulu is the solulu fr'); } else { p.vy = Math.min(p.vy + 5200 * dt, 720); p.coyote = 0; } }
      }
      else if (h.type === 'fan') { // a fan in a pit: tiles x..x+w-1, its base on row y, lifting anything within h tiles above it. Off, it is scenery
        h.bx = (h.x + h.w / 2) * T; h.by = h.y * T;
        if (h.on !== false && state === 'play' && p.x + p.w / 2 > h.x * T && p.x + p.w / 2 < (h.x + h.w) * T && p.y + p.h > (h.y - h.h) * T && p.y < (h.y + 1) * T) { p.vy = Math.max(p.vy - 5400 * dt, -560); p.onGround = false; p.coyote = 0; }
      }
      else if (h.type === 'coin') { // a coin in cell (x, y). They all look the same and none is worth anything: a real one rings, a `fake` one pops; either way the level answers through onButton(s, id, G)
        h.bx = (h.x + 0.5) * T; h.by = (h.y + 0.5) * T + (h.solid ? 0 : Math.sin(clock * 3 + h.x) * 3);
        if (h.solid) { if (grid[h.y] && grid[h.y][h.x] === '.') grid[h.y][h.x] = 'K'; } // a solid coin is a block in its cell: it does not bob, it cannot be taken, you can stand on it
        else if (state === 'play' && Math.abs(p.x + p.w / 2 - h.bx) < 22 && Math.abs(p.y + p.h / 2 - h.by) < 24) {
          const x = h.bx, y = h.by; h.type = 'gone'; h.bx = h.by = -999;
          if (h.fake) { burst(x, y, 8, ['#cfd3da', '#8a8f98']); texts.push({ t: 'fake', x, y: y - 16, life: 0.9, col: '#9aa0aa', size: 16, vy: -30 }); sfx.pop(); }
          else { burst(x, y, 12, ['#f2c400', '#fff3b0', '#ffffff']); texts.push({ t: '+0', x, y: y - 16, life: 0.9, col: '#f2c400', size: 20, vy: -40 }); sfx.tick(); } // a coin is worth nothing. it is there to be wanted
          if (A.onButton) A.onButton(s, h.id, G, view());
        }
      }
      else if (h.type === 'tele') { // a pad in cell (x, y): touch it and you stand in cell `to`, still moving
        h.bx = (h.x + 0.5) * T; h.by = (h.y + 0.5) * T;
        if (state === 'play' && clock > teleAt && Math.abs(p.x + p.w / 2 - h.bx) < 16 && Math.abs(p.y + p.h / 2 - h.by) < 22) {
          if (h.home) { burst(h.bx, h.by, 14, ['#3ef2ff', '#b26bff', '#ffffff']); sfx.whoosh(); teleAt = clock + 1; G.later(0.05, () => { resetAttempt(); say(['back to the start. the door lied. like me.', 'wrong door. the level is free though. again.'][deaths % 2]); narr.restoreAt = clock + 3; }); continue; } // THE FORK's wrong pad: the whole level again, nothing lost
          burst(h.bx, h.by, 14, ['#3ef2ff', '#b26bff', '#ffffff']); p.x = (h.to[0] + 0.5) * T - p.w / 2; p.y = (h.to[1] + 1) * T - p.h; p.vy = 0; p.px = p.x; p.py = p.y; p.trail = []; teleAt = clock + 0.35;
          burst(p.x + p.w / 2, p.y + p.h / 2, 14, ['#3ef2ff', '#b26bff', '#ffffff']); sfx.whoosh(); flash = 0.25; flashCol = '62,242,255'; buzz(20); if (A.onTele) A.onTele(s, h.id, G);
        }
      }
      else if (h.type === 'roll') { // a ball rolls floor row y from x0 to x1 and drops out; the next one comes `gap` seconds later
        const d = Math.abs(h.x1 - h.x0) * T, v = (h.speed || 5) * T, u = (h.t % (d / v + (h.gap === undefined ? 0.8 : h.gap))) * v / d;
        if (u >= 1) { if (h.bx > -900) burst(h.bx, h.by, 8, ['#5b6069', '#8e949d']); h.bx = h.by = -999; }
        else {
          h.bx = lerp(h.x0 * T, h.x1 * T, u); h.by = h.y * T - h.r;
          for (const b of hazards) if (state === 'play' && b.type === 'button' && !b.down && b.y === h.y && Math.abs(b.bx - h.bx) < 14) press(b); // it presses the button you jumped over
          if (h.lethal === false && state === 'play' && Math.abs(p.x + p.w / 2 - h.bx) < h.r + p.w / 2 - 3 && Math.abs(p.y + p.h / 2 - h.by) < h.r + p.h / 2 - 3) { // the rubber one does not kill: it bowls you over, the way it is going
            const dir = Math.sign(h.x1 - h.x0); p.vx = dir * 430; p.vy = -300; p.onGround = false; p.lock = 0.25; p.x = clamp(p.x + dir * 6, T, LW - T - p.w);
            if (clock - (h.hit || -9) > 0.6) { h.hit = clock; sfx.wall(); buzz(30); shake = Math.max(shake, 0.2); } if (climb) climb.pushT = clock;
          }
        }
      }
      else if (h.type === 'door') { // exit i has legs: it runs to its next stop when you come close; after the last stop it may hover to (x1, y1) and back
        const q = portals[h.i || 0], n = h.n || 0, stops = h.stops || [];
        if (q && !q.dead) {
          if (n < stops.length) { if (q.md === 0 && state === 'play' && Math.hypot(q.x - p.x - p.w / 2, q.y - p.y - p.h / 2) < (h.near || 120)) { h.n = n + 1; G.movePortal(h.i || 0, stops[n][0], stops[n][1], 0.35); if (A.onDoor) A.onDoor(s, n + 1, G); } }
          else if (h.x1 !== undefined && q.md === 0) { if (h.hx === undefined) { h.hx = q.x; h.hy = q.y; h.t = 0; q.fly = 1; } const u = (1 - Math.cos(h.t * (h.speed || 1.5))) / 2; q.x = lerp(h.hx, (h.x1 + 0.5) * T, u); q.y = lerp(h.hy, (h.y1 + 0.5) * T, u); }
          h.bx = q.x; h.by = q.y;
        }
      }
      else if (h.type === 'wall') { // a wall of spikes crosses the level once, from x0 to x1. The only way through is its window (rows y0..y1)
        const u = h.t * (h.speed || 5) / Math.abs(h.x1 - h.x0);
        if (u >= 1) h.bx = -999;
        else {
          h.bx = lerp(h.x0 * T, h.x1 * T, u); h.by = (h.y0 + h.y1 + 1) / 2 * T;
          if (state === 'play' && p.x + p.w - 4 > h.bx - 12 && p.x + 4 < h.bx + 12 && !(p.y + 4 >= h.y0 * T && p.y + p.h - 4 <= (h.y1 + 1) * T)) { die('spikes'); if (state !== 'play') return; }
        }
      }
      else if (h.type === 'saw') { const u = (1 - Math.cos(h.t * h.speed)) / 2; h.bx = lerp(h.x0 * T, h.x1 * T, u); h.by = lerp(h.y0 * T, h.y1 * T, u); }
      else if (h.type === 'npc') {
        if (h.line === undefined) h.line = NPC_LINES[Math.floor(Math.random() * NPC_LINES.length)];
        h.px = Math.sin(h.t * 0.7 + (h.x * 1.3)) * 28; if (h.col === undefined) h.col = ['#4b5260', '#5a2a66', '#8a0f0f', '#0e2a5a', '#39b54a'][Math.floor(Math.random() * 5)];
        const nx = (h.x + 0.5) * T + h.px, d = Math.abs(p.x + p.w / 2 - nx);
        if (!h.said && d < 90) { h.said = 1; texts.push({ t: h.line, x: nx, y: h.y * T - 14, life: 2.2, col: '#f4f1ea', size: 16, vy: -8 }); sfx.tick(); }
        h.face = p.x + p.w / 2 < nx ? -1 : 1;
      }
      else if (h.type === 'drop') {
        // hangs until something passes close underneath, then falls and shatters on the first solid tile. A steady runner
        // clears it (0.6 s to fall 12 tiles); hesitating under it is the death.
        const hx = (h.x + 0.5) * T;
        if (!h.st) { if (!h.dud && Math.abs(p.x + p.w / 2 - hx) < 70 && p.y > h.y * T) { h.st = 1; h.vy = 0; h.py = (h.y + 1) * T; sfx.crack(); } }
        else if (h.st === 1) {
          const fk = fs; if (scared(hx, h.py)) h.fear = clock;
          h.vy += PH.g * dt * fk; h.py += h.vy * dt * fk;
          const ty = Math.floor((h.py + 2) / T), tx = Math.floor(hx / T);
          if ((ty >= 0 && ty < ROWS && solid(tx, ty)) || h.py > LH + 40) { h.st = 2; burst(hx, h.py, 14, ['#dff6ff', '#9ad4ff', '#ffffff']); puff(hx, h.py, 4); sfx.shatter(); shake = Math.max(shake, 0.2); }
        }
      }
      else if (h.type === 'cam') {
        // a camera on the ceiling sweeps a red beam between two angles; the beam stops at the first solid tile
        const sp = h.speed || 1.2, a = (h.a0 ?? -0.8) + ((h.a1 ?? 0.8) - (h.a0 ?? -0.8)) * (0.5 + 0.5 * Math.sin(h.t * sp));
        const cx = (h.x + 0.5) * T, cy = (h.y + 1) * T, dx = Math.sin(a), dy = Math.cos(a);
        let len = 0; while (len < 900) { const px = cx + dx * len, py = cy + dy * len; if (px < 0 || px > LW || py > LH || solid(Math.floor(px / T), Math.floor(py / T))) break; len += 10; }
        h.bx = cx; h.by = cy; h.ex = cx + dx * len; h.ey = cy + dy * len;
        if (state === 'play' && clock - (h.bip || 0) > 1.2) { const qx = p.x + p.w / 2 - cx, qy = p.y + p.h / 2 - cy, u = clamp(qx * dx + qy * dy, 0, len); if (Math.hypot(qx - dx * u, qy - dy * u) < 90) { h.bip = clock; sfx.bip(); } } // the beam is close: beep
      }
      else if (h.type === 'flag') {
        // st 0 waiting → 1 cheering (planted, text) → 2 walking off → 3 gone
        if (!h.st && Math.abs(p.x + p.w / 2 - (h.x + 0.5) * T) < 22 && Math.abs(p.y + p.h - (h.y + 1) * T) < 30) { h.st = 1; h.t = 0; sfx.pop(); texts.push({ t: 'CHECKPOINT!', x: (h.x + 0.5) * T, y: h.y * T - 30, life: 1.0, col: '#7bc043', size: 24, vy: -30 }); }
        else if (h.st === 1 && h.t > 0.9) { h.st = 2; h.t = 0; at((h.x + 0.5) * T, h.y * T, sfx.trombone, 900); chatEvent('flag'); say(h.line || 'Checkpoints aren\'t real. Never were. Bye.'); if (!narrGone) texts.push({ t: 'jk', x: (h.x + 0.5) * T, y: h.y * T - 30, life: 0.9, col: '#e0312f', size: 22, vy: -30 }); }
        else if (h.st === 2) { h.wx = (h.wx || 0) + 150 * dt; if (h.wx > LW) h.st = 3; }
      }
      else if (h.type === 'boss') { // the last level: the narrator in person. Phase 1 he looms over you and throws his words; phase 2 (after the last lie) he hunts you
        const hx = p.x + p.w / 2, hy = p.y + p.h / 2;
        if (!h.flee && state === 'play' && (h.talk = (h.talk === undefined ? 7 : h.talk) - dt) <= 0) { h.talk = h.p2 ? 9 : 13; comment(h.p2 ? pick('bh1', 'bh2') : pick('b1', 'b2', 'b3', 'b4', 'b5'), 0.1); } // a taunt every 13 s, every 9 s on the hunt
        if (h.p2 && !h.flee && !h.panic && portals.some(q => !q.fake && !q.dead && Math.hypot(q.x - hx, q.y - hy) < 240)) { h.panic = 1; comment('bp', 0, true); } // you are about to win
        if (h.canvas) { // his canvas: he flies over you; a ten-second clock: quiet, 1.45 s of aiming (dotted), 0.35 s of fire
          if (!h.cz) { h.cz = 1; h.zap = 0; h.idle = 0; h.bx = hx; h.by = camY + 88; }
          h.lethal = false; h.bx += (hx - h.bx) * Math.min(1, dt * 2.6); h.by += (camY + 88 + Math.sin(clock * 2) * 8 - h.by) * Math.min(1, dt * 2.2);
          h.zap += dt; const u = h.zap % 10, was = h.fire === true; h.aim = u > 8.2 && u <= 9.65; h.fire = u > 9.65;
          let hit = null; h.zx = hx; h.zy = hy; // the ray from his eyes to you stops at the first solid tile
          { const n = Math.ceil(Math.hypot(hx - h.bx, hy - h.by) / 10); for (let k = 2; k < n; k++) { const x = h.bx + (hx - h.bx) * k / n, y = h.by + (hy - h.by) * k / n; if (solid(Math.floor(x / T), Math.floor(y / T))) { hit = [Math.floor(x / T), Math.floor(y / T)]; h.zx = x; h.zy = y; break; } } }
          if (h.fire && !was) { sfx.laser(); shake = Math.max(shake, 0.4); mood('laugh', 0.8); } // shelters hold: hiding is the whole point
          if (h.fire && !hit && state === 'play') { die('laser'); if (state !== 'play') return; }
          let roof = false; for (let ty = Math.floor(p.y / T) - 1; ty >= Math.max(1, Math.floor(p.y / T) - 6); ty--) if (solid(Math.floor(hx / T), ty)) roof = true;
          h.idle = p.onGround && Math.abs(p.vx) < 20 && !roof && state === 'play' ? h.idle + dt : 0; // what he says becomes real: it lands on whoever stands still in the open
          if (h.idle > 1.2) { h.idle = 0; crushers.push({ x: clamp(hx - 46, 4, LW - 96), y: h.by + 34, w: 92, h: 38, wait: 0.7, vy: 0, shatter: true, text: BOSS_WORDS[(h.n = (h.n || 0) + 1) % BOSS_WORDS.length] }); h.cast = clock; sfx.pop(); }
          continue;
        }
        if (!s.t) {
          if (h.bx < -900) { h.bx = hx; h.by = -90; h.fire = 3.2; G.later(0.8, () => G.card(li < 0 ? 'HE IS THE TOWER' : 'PHASE 1 · HE IS THE LEVEL', li < 0 ? 'dodge his words. reach the top.' : 'dodge his words. reach the balcony.')); }
          h.bx += (clamp(hx, 120, LW - 220) - h.bx) * Math.min(1, dt * 1.3); h.by += (camY + 88 + Math.sin(clock * 2) * 8 - h.by) * Math.min(1, dt * 2.2);
          h.fire -= dt * fs; h.lethal = false;
          if (h.fire <= 0 && p.onGround && h.n === 4 && !h.ad) { h.ad = 1; h.fire = 4.5; G.card('⏸ SPONSORED SEGMENT', 'this boss fight is brought to you by: your knees.'); G.confetti(hx / T, hy / T - 3); comment('bsp', 0.2, true); chatSay(['bro is doing an AD mid boss fight 💀', 'ad read in the final boss lmaooo', 'skip ad']); mood('laugh', 2); } // a breather in the middle of phase 1: he reads an ad
          if (h.fire <= 0 && p.onGround) { // WORDS HURT: a speech bubble hangs over where you stand, then slams down
            h.fire = h.every || 2.3;
            let roof = false; for (let ty = Math.floor(p.y / T) - 1; ty >= Math.max(1, Math.floor(p.y / T) - 6); ty--) if (solid(Math.floor(hx / T), ty)) roof = true;
            if (!roof) {
              const n = (h.n = (h.n || 0) + 1);
              if (n % 3 === 0) { // LOOK AT ME: a laser from each eye. Every other time they land either side of you instead of on you
                const wide = n % 2 ? 0 : 2.4 * T;
                for (const sd of [-1, 1]) hazards.push(makeHazard({ type: 'beam', from: h, eye: sd, x0: 0, y0: 0, x1: (hx + sd * wide) / T, y1: (p.y + p.h) / T, on: 0.45, off: 99, wait: 0.9, once: 1 }));
                sfx.laser();
              } else { crushers.push({ x: clamp(hx - 46, 4, LW - 96), y: h.by + 34, w: 92, h: 38, wait: 0.9, vy: 0, shatter: true, text: BOSS_WORDS[n % BOSS_WORDS.length] }); sfx.pop(); }
              h.cast = clock; mood('laugh', 0.6);
            }
          }
        } else {
          if (!h.p2) { h.p2 = clock; h.bx = LW - 60; h.by = hy; shake = Math.max(shake, 0.8); sfx.slam(); buzz(90); mood('shock', 99); burst(h.bx, h.by, 40, ['#e0312f', '#ff8f78', '#1a0a0a']); h.flee = !!PK().fear; if (!h.flee) { voice(vk('run'), 0.65, 0.3, true); G.later(1.6, () => { G.hazard({ type: 'jet', x: 19, y: 1, dir: -1, len: 7.5, hgt: 2, force: 380 }); G.later(0.5, () => { say('a sprinkler. to slow you down. wait. which way is that pointing.'); narr.restoreAt = clock + 3; }); }); } chatEvent(h.flee ? 'flee' : 'boss'); G.later(1.3, () => G.card(h.flee ? 'PHASE 2 · HE RUNS' : 'PHASE 2 · HE HUNTS', h.flee ? 'touch him. he faints.' : 'ceiling. spawn. do not look back.')); if (h.flee) G.later(1.0, () => { say('NOPE. nope nope nope. YOU chase ME now?? i did not sign up for this.'); narr.restoreAt = clock + 3; }); }
          if (h.flee) { // Menace: the hunt flips. he runs, you chase; touch him and he faints
            h.lethal = false;
            if (!h.caught) { const dx = h.bx - hx, dy = h.by - hy, d = Math.hypot(dx, dy) || 1, sp = 150 * fs; h.bx = clamp(h.bx + dx / d * sp * dt, 50, LW - 50); h.by = clamp(h.by + dy / d * sp * dt, 50, LH - 50);
              if (d < h.r + 18 && clock - h.p2 > 1) { h.caught = clock; unlock('uno'); burst(h.bx, h.by, 50, ['#ff3b1f', '#ffd76a', '#ffffff']); sfx.stamp(); shake = Math.max(shake, 0.6); buzz(60); texts.push({ t: 'CAUGHT', x: h.bx, y: h.by - 70, life: 1.4, col: '#ff3b1f', size: 40, vy: -30 }); say("OK OK OK. you win. i'm just a little guy. i'm JUST a little guy."); narr.restoreAt = clock + 3.5; chatSay(['HE CAUGHT HIM 💀', 'uno reverse complete', 'menace behaviour']); } }
            else if (clock - h.caught > 0.7) h.bx = h.by = -999; // fainted off stream
          }
          else h.lethal = clock - h.p2 > 0.8;
          if (h.lethal) { const dx = hx - h.bx, dy = hy - h.by, d = Math.hypot(dx, dy) || 1, sp = (h.speed || 300) * fs; h.bx += dx / d * sp * dt; h.by += dy / d * sp * dt; if (Math.random() < dt * 30) parts.push({ x: h.bx + (Math.random() - 0.5) * 50, y: h.by + (Math.random() - 0.5) * 50, vx: 0, vy: -30, life: 0.6, max: 0.6, sz: 3 + Math.random() * 4, col: Math.random() < 0.5 ? '#e0312f' : '#2a1414' }); }
        }
      }
      else if (h.type === 'cannon') {
        const every = (h.every || 1.5) * (PK().charm ? PERK.charmCannon : 1); // charm perk
        if (h.t >= every) { h.t -= every; if (PK().charm) texts.push({ t: '♥', x: (h.x + 0.5) * T, y: h.y * T - 10, life: 0.6, col: '#ff5fa2', size: 16, vy: -50 }); bullets.push({ x: (h.x + 0.5) * T + (h.dir || 1) * 24, range: h.range, y: (h.y + 0.5) * T, vx: (h.dir || 1) * (h.speed || 420), vy: 0, r: 10 }); at((h.x + 0.5) * T, (h.y + 0.5) * T, sfx.thump, 760); if (Math.abs((h.x + 0.5) * T - p.x) < 640) shake = Math.max(shake, 0.12); }
      }
    }
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      const fk = fs; if (scared(b.x, b.y)) b.fear = clock;
      b.x += b.vx * dt * fk; b.y += b.vy * dt * fk;
      if (b.range !== undefined && (b.range -= Math.abs(b.vx) * dt * fk) <= 0) { burst(b.x, b.y, 6, ['#6b7079', '#b8bec8']); bullets.splice(i, 1); continue; } // custom cannons reach one screen
      if (b.x < -20 || b.x > LW + 20 || b.y < -20 || b.y > LH + 20 || solid(Math.floor(b.x / T), Math.floor(b.y / T))) { burst(b.x, b.y, 6, ['#6b7079', '#b8bec8']); bullets.splice(i, 1); }
    }
    for (const q of portals) {
      if (q.md <= 0) continue;
      q.mt += dt;
      const e = ease(Math.min(1, q.mt / q.md));
      q.x = lerp(q.fx, q.tx, e); q.y = lerp(q.fy, q.ty, e);
      if (q.mt >= q.md) q.md = 0;
    }
  }

  function checkHazards() {
    if (tallT > 0) tallT -= STEP;
    for (let ty = Math.floor(p.y / T); ty <= Math.floor((p.y + p.h - 1) / T); ty++) for (let tx = Math.floor(p.x / T); tx <= Math.floor((p.x + p.w - 1) / T); tx++) if (tileAt(tx, ty) === 'j') { // wings first: nothing below (a lethal touch in test mode) may skip them
      { grid[ty][tx] = '.'; p.jumps = 2; p.jumpsLeft = 1; p.wings = 1; sfx.win(); burst(tx * T + T / 2, ty * T + T / 2, 16, ['#ffffff', '#cfe9ff']); texts.push({ t: 'DOUBLE JUMP', x: p.x + p.w / 2, y: p.y - 26, life: 1.2, col: '#cfe9ff', size: 22, vy: -30 }); }
      }
    if (cheat.god) { if (p.y + p.h > LH) { p.y = LH - p.h; p.vy = -1600; } else if (p.y < 0 && grav < 0) { p.y = 0; p.vy = 1600; } } // invincible: the bottom of a pit throws you back up (1600 clears the deepest floor even with the jump button released)
    if (PK().star && !starUsed && grav > 0 && p.y > LH + 30 && state === 'play') { // Delulu: the first pit of a world run is not real. A star throws her back up; where she lands is up to her
      starUsed = true; perkSaves++; p.y = LH - p.h - 2; p.vy = -1700; p.vx *= 0.5; punchAt(p.x + p.w / 2, LH - 60, 0.18, 0.08, 0.2, 0.5); burst(p.x + p.w / 2, LH - 6, 26, ['#ffa6e8', '#c9b6ff', '#fff6a6']);
      texts.push({ t: 'MANIFESTED ✦', x: clamp(p.x + p.w / 2, camX + 90 / zm, camX + W / zm - 90 / zm), y: LH - 70, life: 1.3, col: '#ffa6e8', size: 24, vy: -40 }); sfx.win(); say('she believed there was a floor. there was. once.');
    }
    if (p.y > LH + 60 || p.y + p.h < -60) return die('pit');
    const inv = shieldT > 0 || cheat.god; // shield (or the owner's invincible): lethal checks skipped below, portals still work
    const lk = lockedIn(), sc = PERK.lockScope, gOn = k => lk && (sc === 'all' || sc === k);
    const m = lk && sc === 'all' ? PERK.lockMargin : 3, ax = p.x + m, ay = p.y + m, bx = p.x + p.w - m, by = p.y + p.h - m; // Sigma perk: 3 px more grace on every side
    const hit = (x0, y0, x1, y1) => bx > x0 && ax < x1 && by > y0 && ay < y1;
    const circle = (cx, cy, r) => { const dx = cx - clamp(cx, ax, bx), dy = cy - clamp(cy, ay, by); return dx * dx + dy * dy < r * r; };
    const nearMiss = (cx, cy, r, key) => { if (!s.nm) s.nm = {}; if (!s.nm[key] && !circle(cx, cy, r) && circle(cx, cy, r + 9)) { s.nm[key] = 1; if (key[0] === 'h' && PK().fear) { const hz = hazards[+key.slice(1)]; if (hz && hz.fear && clock - hz.fear < 0.1) perkSave('FEAR'); } if (li >= 0 && bump('near') >= 25) unlock('needle'); chatEvent('close'); texts.push({ t: ['CLOSE.', 'that pixel carried.', 'by a hair.'][(deaths + hazards.length) % 3], x: p.x + p.w / 2, y: p.y - 22, life: 0.8, col: '#f4f1ea', size: 20 }); sfx.tick(); } };
    if (!inv) {
    const grazed = (cx, cy, r) => { if (!lk) return false; const gx = p.x + 3, gy = p.y + 3, hx = p.x + p.w - 3, hy = p.y + p.h - 3, dx = cx - clamp(cx, gx, hx), dy = cy - clamp(cy, gy, hy); return dx * dx + dy * dy < r * r; };
    const mg = PERK.lockMargin, circleG = (cx, cy, r, k) => { if (!gOn(k) || sc === 'all') return circle(cx, cy, r); const gx = p.x + mg, gy = p.y + mg, hx = p.x + p.w - mg, hy = p.y + p.h - mg, dx = cx - clamp(cx, gx, hx), dy = cy - clamp(cy, gy, hy); return dx * dx + dy * dy < r * r; };
    { const hh = hazards.find(h => h.hit && h.type !== 'gone' && (h.type === 'echo' || h.cause)); if (hh) { hh.hit = 0; return die(hh.cause || hh.type); } } // spent: a shield or a banked life takes one hit, not one per frame // props that kill by their own rule: the echo, notifications, the grill
    for (const h of hazards) if (h.r && !(h.gone > clock) && h.lethal !== false) { if (circleG(h.bx, h.by, h.r, 'swing')) { if (TIE('goat') && (h.type === 'bounce' || h.skin === 'football')) { h.gone = clock + 1.5; burst(h.bx, h.by, 14, ['#ffd23f', '#ffffff']); sample('boing', 0.5); tieSay('goat', 'the ball bounced off him. footballs know who the GOAT is.', 'GOAT JUGGLED IT ⚽🐐'); continue; } return die(h.saw ? 'saw' : h.type === 'roll' ? 'ball' : h.type); } if (gOn('swing') && grazed(h.bx, h.by, h.r)) perkSave('LOCK IN'); nearMiss(h.bx, h.by, h.r, 'h' + hazards.indexOf(h)); }
    for (const h of hazards) {
      if (h.type === 'drop' && h.st === 1) { const hx = (h.x + 0.5) * T; if (hit(hx - 7, h.py - 30, hx + 7, h.py + 2)) return die('drop'); }
      else if ((h.type === 'cam' || (h.type === 'beam' && h.live)) && h.ex !== undefined) {
        // distance from the hero box's centre to the beam segment, against half the box plus the beam's width
        const top = h.type === 'beam' ? ay - p.h * 0.36 - (tallT > 0 ? 62 : 0) : ay; // a laser is tested against the drawn figure, head included
        const cx = (ax + bx) / 2, cy = (top + by) / 2, vx = h.ex - h.bx, vy = h.ey - h.by, L2 = vx * vx + vy * vy || 1, u = clamp(((cx - h.bx) * vx + (cy - h.by) * vy) / L2, 0, 1);
        const qx = h.bx + vx * u, qy = h.by + vy * u;
        if (Math.abs(qx - cx) < (bx - ax) / 2 + (h.fw || 3) && Math.abs(qy - cy) < (by - top) / 2 + 3) return die(h.type === 'beam' ? (h.fire ? 'fire' : 'laser') : 'cam');
      }
    }
    for (const b of bullets) { if (circleG(b.x, b.y, b.r, 'bullets')) return die('cannon'); if (gOn('bullets') && grazed(b.x, b.y, b.r)) perkSave('LOCK IN'); if (b.fear && clock - b.fear < 0.1 && circle(b.x, b.y, b.r + 9)) perkSave('FEAR'); nearMiss(b.x, b.y, b.r, 'b' + bullets.indexOf(b)); }
    for (const sp of spikes) {
      const sx = sp.x * T, sy = sp.y * T;
      if (sp.c === '^' ? hit(sx + 5, sy + 18, sx + 35, sy + 40) : hit(sx + 5, sy, sx + 35, sy + 22)) return die('spikes');
    }
    if (PK().lockIn) { // LOCK IN: anything lethal within 90 px gets a warning ring (drawn by the hazard itself)
      let any = false;
      for (const h of hazards) { if (h.r) { if (circle(h.bx, h.by, h.r + 90)) { h.warn = clock; any = true; } } else if (h.type === 'drop' && h.st === 1 && circle((h.x + 0.5) * T, h.py - 16, 100)) { h.warn = clock; h.bx = (h.x + 0.5) * T; h.by = h.py - 16; h.r = 0; any = true; } }
      for (const b of bullets) if (circle(b.x, b.y, b.r + 90)) { b.warn = clock; any = true; }
      if (any) { if (lockT > 1.5) sfx.tick(); lockT = 0; }
    }
    { // lava: any overlap with the pool below its surface line kills; wings: touching grants a double jump for the level
      const x0 = Math.floor(ax / T), x1 = Math.floor(bx / T), y0 = Math.floor(ay / T), y1 = Math.floor(by / T);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const c = tileAt(tx, ty);
        if (c === '~' && by > ty * T + 10) { sfx.sizzle(); return die('lava'); }
      }
    }
    for (const c of crushers) if (c.wait <= 0 && !c.safe && hit(c.x, c.y, c.x + c.w, c.y + c.h)) return die(c.text ? 'bubble' : 'crusher');
    for (const b of blocks) if (b.st === 'fall' && hit(b.x, b.y, b.x + b.w, b.y + b.h)) return die('block');
    if (laser && laser.delay <= 0 && (laser.speed > 0 ? p.x < laser.x : p.x + p.w > laser.x)) return die('laser');
    if (riser && p.y + p.h - 4 > riser.y) return die('riser');
    const gp = ghostPos();
    if (gp && hit(gp.x + 5, gp.y + 5, gp.x + p.w - 5, gp.y + p.h - 5)) return die();
    }
    for (const q of portals) {
      if (q.md > 0 || q.dead) continue;
      const dx = q.x - (p.x + p.w / 2), dy = q.y - (p.y + p.h / 2);
      if (dx * dx + dy * dy >= 26 * 26) continue;
      if (q.troll) {
        q.dead = true; burst(q.x, q.y, 30, ['#3ef2ff', '#b26bff', '#ffffff']); sfx.win(); flash = 0.8; flashCol = '255,255,255';
        if (A.onTroll) { A.onTroll(s, view(), G); trollAt = clock; sample('s_scratch', 0.35); } chatEvent('moved');
        continue;
      }
      if (q.fake) {
        q.dead = true; texts.push({ t: 'FAKE!', x: q.x, y: q.y - 40, life: 1.2 }); if (li >= 0 && bump('fake') >= 5) unlock('gullible');
        burst(q.x, q.y, 30, ['#ff2e63', '#ff8fab', '#ffffff']); sfx.nope();
        if (A.warpFake) { // a tower's fake door does not kill: it puts you back on the floor, every metre of the climb gone
          const lost = Math.max(0, Math.round((spawnPt.y - p.y) / T)); p.x = spawnPt.x; p.y = spawnPt.y; p.vx = p.vy = 0; p.onGround = false;
          flash = 0.9; flashCol = '255,46,99'; shake = 1; buzz(120); sample('s_ooh', 0.3, 1, 0.1); chatEvent('death', 'fake'); floatText(`−${lost} m · wrong door`, '#e0312f', false);
          if (climb) { climb.ground = 0; climb.air = 0; } comment(pick('k_warp1', 'k_warp2'), 0.7, true); continue;
        }
        return die('fake');
      }
      return win(q);
    }
  }

  const WALL = new Set(['pit', 'laser', 'riser']); // a sweep or a fall cannot be shielded: the extra life respawns you in place instead (afterDeath)
  const dailyDeaths = () => store.get('dd' + custom.daily, 0) | 0;
  // Daily / World 5 curveball: gravity AND hands flip together for 2.2 s (the ⇄ tag counts down). Daily: at most twice per
  // attempt; World 5: at most once per level attempt. Chases included, never mid-jump (it waits for you to land), and only
  // where a ceiling catches you. The campaign has it built
  // into two fixed chase moments instead (W4-12 and W5-12), the same every play.
  let upsideRuns = 0;
  function upsideDown(tries) {
    const daily = li < 0 && customFrom === 'daily', w5 = li >= 0 && worldOf(li) === WORLDS.length - 1;
    if (state !== 'play' || !(daily || w5) || upsideRuns >= (daily ? 2 : 1) || grav < 0 || inverted || hazards.some(h => h.type === 'wall' && h.bx > -900)) { mood('laugh', 1.2); say('lol'); return; } // never under a crossing spike wall: its window is on the floor
    if (!p.onGround) { if (tries > 0) G.later(0.25, () => upsideDown(tries - 1)); return; } // not at the time of a jump
    let roof = false; for (let ty = Math.floor(p.y / T) - 1; ty >= 0; ty--) if (solid(Math.floor((p.x + p.w / 2) / T), ty)) { roof = true; break; }
    if (!roof) { mood('laugh', 1.2); say('lol'); return; }
    upsideRuns++; G.gravity(-1); gravT = 2.2; G.invertFor(2.2); say('Upside down AND backwards. 2 seconds. Vibe check.');
  }
  // Menace TERROR: the thing that would have killed you is scared off instead (saws and balls ghost out, bullets pop,
  // icicles shatter, chasers get knocked back), with a longer shield than GOAT's
  function terror() {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, near = (x, y, r) => Math.abs(x - cx) < r && Math.abs(y - cy) < r;
    for (const h of hazards) {
      if (h.r && near(h.bx, h.by, 150)) { h.gone = clock + 1.8; burst(h.bx, h.by, 16, ['#ff3b1f', '#ff8c28', '#2a1414']); }
      if (h.type === 'drop' && h.st === 1 && near((h.x + 0.5) * T, h.py, 150)) { h.st = 2; burst((h.x + 0.5) * T, h.py, 14, ['#dff6ff', '#ff3b1f']); }
    }
    for (let i = bullets.length - 1; i >= 0; i--) if (near(bullets[i].x, bullets[i].y, 170)) { burst(bullets[i].x, bullets[i].y, 8, ['#ff3b1f', '#ffffff']); bullets.splice(i, 1); }
    if (laser) laser.x -= Math.sign(laser.speed) * 220; if (riser) riser.y += 220;
    shieldT = 1.6; flashCol = '255,59,31'; shake = Math.max(shake, 0.6); sfx.slam(); buzz(60);
    for (let k = 0; k < 3; k++) G.later(k * 0.12, () => burst(p.x + p.w / 2, p.y + p.h / 2, 22, ['#ff3b1f', '#ff8c28', '#1a0a0a']));
    texts.push({ t: 'TERROR · it died of fright', x: cx, y: p.y - 30, life: 1.6, col: '#ff3b1f', size: 26, vy: -30 });
    say(['IT RAN. it saw you and it RAN. new rule: nobody touches menace.', 'that trap just quit. on the spot. i am also considering quitting.', 'did that trap just faint??'][deaths % 3]); mood('shock', 2); narr.restoreAt = clock + 2.6;
  }
  const STAMP = { spikes: 'SPIKED', pit: 'FELL OFF', saw: 'SLICED', ball: 'BONKED', cannon: 'SNIPED', laser: 'ZAPPED', cam: 'SPOTTED', riser: 'MELTED', lava: 'MELTED', drop: 'ICED', block: 'FLATTENED', bomb: 'BLOWN UP', fake: 'FINESSED', boss: "RATIO'D", bubble: 'WORDED' };
  function drawBossBar() { // the last level: his viewers drain as you get through it (half on the way out, half on the way home)
    if (li < 0 || L.outro !== 'end' || state !== 'play') return;
    const bh = hazards.find(h => h.type === 'boss'); if (!bh) return;
    const far = 27 * T, u = bh.canvas ? clamp((p.x - bh.cx0) / (bh.cx1 - bh.cx0), 0, 1) : s.t ? 0.5 + 0.5 * clamp((far - p.x) / (far - 2 * T), 0, 1) : 0.5 * clamp((p.x - 2 * T) / (far - 2 * T), 0, 1), v = bh.canvas ? 0.5 * (1 - u) : 1 - (A.extBot ? u / 2 : u); // with a canvas after it, the screen is the first half of the stream
    const w = 380, x = W / 2 - w / 2, y = 96;
    ctx.fillStyle = 'rgba(12,10,18,0.72)'; rr(ctx, x - 10, y - 8, w + 20, 34, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(x, y + 14, w, 6); ctx.fillStyle = '#e0312f'; ctx.fillRect(x, y + 14, w * v, 6);
    ctx.textBaseline = 'middle'; ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#f4f1ea';
    bossDrain = Math.max(0.02, v); ctx.fillText(`● HIS STREAM · ${fmtView(viewersNow())} still watching`, x, y + 4); ctx.textAlign = 'right'; ctx.fillStyle = '#ff8f78'; ctx.fillText(bh.canvas ? `PHASE 3 · HIS CANVAS · eyes in ${Math.max(0, 9.65 - bh.zap % 10).toFixed(1)}` : s.t ? (bh.flee ? 'PHASE 2 · HE RUNS' : 'PHASE 2 · HE HUNTS') : 'PHASE 1 · WORDS', x + w, y + 4);
  }
  function drawStamp() { // screen space, over the death: the stamp slams in, tilted, then holds
    if (state === 'dead' && deathFx) {
      const u = clamp((clock - deathFx.t) / 0.14, 0, 1), sc = 1.7 - 0.7 * EASE_OUT(u), sx = clamp((deathFx.x - camX) * zm, 200, W - 200), sy = clamp((deathFx.y - camY) * zm - 90, 120, H - 200); // clear of the −1 AURA pop
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.12); ctx.scale(sc, sc); ctx.globalAlpha = u;
      ctx.font = `400 46px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(deathFx.word).width + 34;
      ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 5; rr(ctx, -w / 2, -30, w, 60, 8); ctx.stroke(); ctx.fillStyle = 'rgba(224,49,47,0.16)'; ctx.fill();
      ctx.fillStyle = '#ff4a4a'; ctx.fillText(deathFx.word, 0, 3); ctx.restore();
    }
    if (state === 'win' && bossKO && clock - bossKO > 0.55) { // the final boss: knocked off his own stream
      const u = clamp((clock - bossKO - 0.55) / 0.22, 0, 1), sc = 1.6 - 0.6 * EASE_OUT(u); // sideways: it slides in tilted from the left
      ctx.save(); ctx.translate(W / 2 - (1 - EASE_OUT(u)) * 500, H * 0.36); ctx.rotate(-0.16); ctx.scale(sc, sc); ctx.globalAlpha = u; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `400 90px ${DISPLAY}`; const w = ctx.measureText('STREAM ENDED').width + 56;
      ctx.fillStyle = 'rgba(10,6,14,0.78)'; rr(ctx, -w / 2, -60, w, 120, 12); ctx.fill(); ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = '#ff4a4a'; ctx.fillText('STREAM ENDED', 0, -6); ctx.font = `800 18px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('lowkey_narr8r · 0 viewers · W unc', 0, 40); ctx.restore();
    }
  }
  // Deaths fit what killed you: a saw cuts you in half, spikes pin you, a laser turns you to ash, lava melts you, an icicle
  // shatters you, a cannon blows you back, a falling block flattens you, the boss glitches you out. Everything is a few gibs
  // and pooled-size particle bursts (no per-frame allocation after the hit).
  const DEATH_KIND = { bounce: 'bonk', notif: 'flat', fire: 'melt', echo: 'glitch', saw: 'slice', ball: 'bonk', spikes: 'impale', laser: 'zap', cam: 'zap', lava: 'melt', riser: 'melt', drop: 'ice', cannon: 'blast', pit: 'fall', block: 'flat', crusher: 'flat', bubble: 'flat', flat: 'flat', bomb: 'blast', boss: 'glitch', fake: 'glitch' }; // flat: the giant chaser and the slam
  function deathAnim(reason) {
    const kind = DEATH_KIND[reason] || 'gib', sk = SKINS[skin], cx = p.x + p.w / 2, cy = p.y + p.h / 2, foot = p.y + p.h, cols = sk.gibCols || ['#c0392b', '#8a8f98', sk.head];
    const gib = (x, y, vx, vy, len, o) => { const g = { x, y, vx, vy, r: Math.random() * 6, vr: (Math.random() - 0.5) * 20, len, life: 1.4 }; if (o) Object.assign(g, o); gibs.push(g); };
    const fly = (n, sp, up, dir = 0, o) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + dir + (Math.random() - 0.5) * 2.2; gib(cx, cy, Math.cos(a) * (sp * 0.4 + Math.random() * sp), Math.sin(a) * (up * 0.5 + Math.random() * up), i === 0 ? 0 : 7 + Math.random() * 6, o); } };
    const puff = (n, cl, g, spd, life = 0.7, x = cx, y = cy, sz = 3) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = spd * (0.3 + Math.random() * 0.7); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, sz: sz * (0.6 + Math.random() * 0.8), col: cl[i % cl.length], g }); } };
    switch (kind) {
      case 'slice': gib(cx, cy - 4, -p.face * 120 - 60, -280, 0, { kind: 'top' }); gib(cx, cy + 6, p.face * 60, -90, 0, { kind: 'bot' }); puff(16, ['#fff3b0', '#ffd76a', '#ffffff'], 420, 380, 0.45, cx, cy, 2); break;
      case 'bonk': fly(7, 520, 560); puff(10, ['#ffd76a', '#ffffff'], 0, 260, 0.6); break;
      case 'impale': for (const dx of [-7, 0, 7]) gib(cx + dx, foot - 6, 0, 0, dx ? 9 : 0, { pin: true, r: dx ? Math.PI / 2 + dx * 0.04 : 0 }); fly(4, 220, 300); puff(10, ['#c9ced6', '#ffffff', cols[0]], 300, 200, 0.4, cx, foot - 4, 2); break;
      case 'zap': puff(34, [sk.head, sk.ink, '#ffffff', '#ff4a6a'], -160, 120, 1.0, cx, cy, 3); break;
      case 'melt': puff(10, ['rgba(120,120,130,0.8)', 'rgba(90,90,100,0.7)'], -140, 60, 1.1, cx, foot - 6, 7); puff(10, reason === 'riser' ? ['#b4ff5a', '#7bd12a'] : ['#ff8a1f', '#ffd21f'], 600, 260, 0.6, cx, foot - 4, 3); break;
      case 'ice': fly(6, 300, 380, 0, { ice: true }); puff(18, ['#dff6ff', '#9fd8ff', '#ffffff'], 600, 360, 0.6, cx, cy, 3); break;
      case 'blast': fly(7, 650, 300, -p.face * 0.9); puff(16, ['rgba(70,70,78,0.85)', 'rgba(120,120,128,0.7)'], -40, 220, 0.8, cx, cy, 6); puff(8, ['#ffd21f', '#ff8a1f'], 0, 320, 0.3); break;
      case 'fall': puff(8, ['rgba(200,200,210,0.7)'], 0, 90, 0.5, cx, cy, 4); break;
      case 'flat': puff(14, ['rgba(200,200,210,0.75)', 'rgba(150,150,160,0.6)'], 200, 260, 0.5, cx, foot - 3, 4); break;
      case 'glitch': puff(30, ['#ff3b4a', '#2a1414', '#3ef2ff', '#ffffff'], -60, 200, 0.7, cx, cy, 4); break;
      default: burst(cx, cy, 16, cols); fly(7, 300, 300);
    }
    return kind;
  }
  function die(reason) {
    if (powK === 'chilli' && reason === 'fire' && state === 'play') return; // the chilli: fire cannot touch you
    if (cheat.god && state === 'play') return;
    if (shieldT > 0 && !WALL.has(reason) && state === 'play') return; // shield: nothing lethal lands, whoever asks
    const bank = store.get('bankLives', 0) | 0; // extra lives bought with NO ADS: used once the run's own life is gone
    if ((lives > 0 || bank > 0) && li >= 0 && subOf(li) !== gateOf(li) && !WALL.has(reason) && state === 'play') { // not on level 1: a death there is free, the halo is saved for when it matters
      if (lives <= 0) { lives = 1; store.set('bankLives', bank - 1); floatText(`EXTRA LIFE · ${bank - 1} left`, '#ffd76a', false); }
      lives--; shieldT = 0.9; slowT = 0.7; sfx.win(); unlock('second_wind'); punchAt(p.x + p.w / 2, p.y + p.h / 2, 0.16, 0.08, 0.25, 0.5); perkSaves++; flash = 0.6; flashCol = '255,215,100'; shake = Math.max(shake, 0.3);
      // whatever is crushing the hero right now is removed, so the shield never leaves you buried inside an ad or a crusher
      const over = (x, y, w, h) => p.x < x + w && p.x + p.w > x && p.y < y + h && p.y + p.h > y;
      for (let i = blocks.length - 1; i >= 0; i--) { const b = blocks[i]; if (over(b.x - 6, b.y - 6, b.w + 12, b.h + 12)) { burst(b.x + b.w / 2, b.y + b.h / 2, 18, ['#f4f1ff', '#ffd76a']); if (b.kind === 'narr') narr.hidden = false; blocks.splice(i, 1); } }
      for (let i = crushers.length - 1; i >= 0; i--) { const c = crushers[i]; if (c.wait <= 0 && over(c.x - 6, c.y - 6, c.w + 12, c.h + 12)) { burst(c.x + c.w / 2, c.y + c.h, 18, ['#8a8f98', '#ffd76a']); crushers.splice(i, 1); } }
      if (PK().terror) { terror(); return; }
      burst(p.x + p.w / 2, p.y + p.h / 2, 26, ['#ffd76a', '#fff6d0', '#ffffff']);
      texts.push({ t: 'HALO · hit absorbed', x: p.x + p.w / 2, y: p.y - 30, life: 1.4, col: '#f2c400', size: 26, vy: -30 });
      say('That one bounced off. Halo spent. New one next run.'); mood('shock', 1.5);
      return;
    }
    state = 'dead'; stateT = 0; flipT = 0; darkT = 0; lagT = 0; mood('laugh', 1.6);
    if ((camMode === 'first' || camMode === 'third') && !(L && L.tower) && reason !== 'pit') punchAt(p.x + p.w / 2, p.y + p.h / 2, 0.8, 0, 0.16, 0.55); // the killcam: starts close on him and pulls back
    if (li >= 0 && L.outro === 'end') soClose = { px: p.x + p.w / 2, py: p.y + p.h / 2, qx: p.x + p.w / 2, qy: p.y + p.h / 2 }; // the last level: every death is a slow-mo kill
    if (li >= 0 && !endless) { const w = worldOf(li); wDeaths[w] = (wDeaths[w] || 0) + 1; store.set('wd', wDeaths); const v = viewersNow(); if (v > store.get('pk' + w, 0)) store.set('pk' + w, v); viewDrop = { n: Math.max(0, v - Math.round(viewBase() * chatBoost)), t: clock }; } // they were watching. they have left
    deaths++; levelDeaths++; runDeaths++; store.set('deaths', deaths); if (window.ONLINE && !cheat.god && !cheat.level && !cheat.worlds) try { ONLINE.death(); } catch (e) { /* the boards are optional */ } if (li >= 0) lockDeaths[li] = (lockDeaths[li] || 0) + 1;
    if (li >= 0 || customFrom === 'daily') { const td = bump('deaths'); unlock('first_death'); if (td >= 10) unlock('deaths10'); if (td >= 100) unlock('deaths100'); if (td >= 500) unlock('deaths500'); }
    if (li < 0 && customFrom === 'daily') store.set('dd' + custom.daily, dailyDeaths() + 1);
    if (li < 0 && customFrom !== 'daily') floatText(customFrom === 'editor' ? 'testing · free' : 'custom level · free', '#9aa0aa', false); // codes can't be trusted to be fair
    else if (endless) floatText(`back to room ${Math.floor(endless.depth / 5) * 5 + 1}`, '#9aa0aa', false); // deaths are free in CHAOS ∞
    else if (aura <= DEBT_FLOOR) floatText(`max debt. ${DEBT_FLOOR}. impressive.`, '#9aa0aa', false);
    else if (practice) floatText('practice · free', '#9aa0aa', false);
    else { aura--; saveMeta(); floatText(aura < 0 ? `−1 AURA · debt ${aura}` : '−1 AURA', '#e0312f'); }
    if (A.ghost) ghostPrev = ghostCur;
    const dk = deathAnim(reason);
    shake = 0.7; flash = 0.6; flashCol = '255,46,99'; if (sample('d_' + dk, 0.5)) { vScale = 0.4; sfx.die(); vScale = 1; } else sfx.die(); if (skin !== 'npc') sample('u_g', 0.2, 1, 0.06); buzz(45); hitStop = 0.06; // a lighter flash: the prop's own animation is the show
    deathFx = { x: p.x + p.w / 2, y: p.y + p.h / 2, foot: p.y + p.h, t: clock, word: STAMP[reason] || 'COOKED', kind: dk, face: p.face };
    if (li >= 0) { const m = deathMarks.get(li) || []; m.push({ x: clamp(p.x + p.w / 2, 12, W - 12), y: clamp(p.y + p.h / 2, 70, H - 14) }); if (m.length > 12) m.shift(); deathMarks.set(li, m); } // pit deaths mark the floor edge
    let line;
    const RAGE = { 1: ['ok that one was free. the rest aren\'t.', 'tutorial over. welcome to trust issues.'][deaths % 2], 3: 'three. the level has a win streak now.', 5: ['five. you\'re doing bits now.', 'five. same trap. same you. it\'s giving loop.'][deaths % 2], 7: 'seven. your thumbs are also lying to you.', 10: ['ten. double digits. what is the plan, genuinely.', '10 deaths. the traps put you in their bio.'][deaths % 2], 12: 'fine. a hint: skill issue.', 15: 'fifteen. i flipped the screen. you earned it.', 20: 'twenty. i said i\'d make it easier. i lied. shocker.', 25: 'twenty-five. uninstalling is a strategy too. no judgement. some judgement.', 30: 'thirty. hardest game ever made says hi. it\'s me. i\'m the game.' };
    lastCause = reason || 'skill'; const cc = reason ? (causeCount[reason] = (causeCount[reason] || 0) + 1) : 0;
    const ft = Math.round(fearOf() * 4);
    const trapLine = A.roast && skin !== 'menace' && state === 'dead' ? A.roast(p.x + p.w / 2, levelDeaths) : null;
    if (MILE[deaths]) line = MILE[deaths]; // a round number of deaths: he has been counting
    else if (trapLine) line = trapLine; // he saw exactly which one got you
    else if (ft && skin !== 'menace') line = FEAR_DEATH[ft][(deaths + levelDeaths) % 3];
    else if (RAGE[levelDeaths] && skin !== 'menace' && (levelDeaths > 1 || deaths === 1)) line = RAGE[levelDeaths]; // the 'first death' line only once per game: cause lines own the first death elsewhere
    else if (reason && CAUSE[reason] && skin !== 'menace' && (cc === 1 || cc % 3 === 0)) line = CAUSE[reason][(cc + deaths) % 3];
    else if (aura < 0 && levelDeaths % 3 === 0) line = `Aura debt: ${aura}. The shop doesn't take IOUs.`;
    else if (levelDeaths === 1 && A.taunt && deaths % 3 && skin !== 'menace') line = A.taunt;
    else if (deaths % 7 === 0) line = `Death #${deaths}. Still trusting me?`;
    else if (skin === 'menace') line = TAUNTS_MENACE[(deaths + levelDeaths) % TAUNTS_MENACE.length];
    else { let i; do i = Math.floor(Math.random() * TAUNTS.length); while (i === lastTaunt); lastTaunt = i; line = TAUNTS[i]; }
    if (soClose) { line = ['all five worlds for THIS? cry about it. then retry.', 'the final boss is a skill check. you did not pass.', 'so close. so cooked. run it back, unc.', 'imagine getting this far to play like that.', 'i was nervous for a second. i am not anymore.'][deaths % 5]; mood('laugh', 5); }
    say(line, ft > 0 && skin !== 'menace'); narr.hidden = false; narr.restoreAt = clock + 2.0;
    if (chatter && talking()) { try { voiceSrc.stop(); } catch (e) { /* already over */ } voiceEnd = 0; chatter = false; }
    { // one voiced comment at most, the most specific first (comment rules, above comment())
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2, same = lastDie && lastDie.li === li && Math.hypot(lastDie.x - cx, lastDie.y - cy) < 56, door = portals.some(q => !q.fake && !q.dead && Math.hypot(q.x - cx, q.y - cy) < 190);
      lastDie = { li, x: cx, y: cy }; runStreak = 0; killRun = killPrev === li + ':' + reason ? killRun + 1 : 1; killPrev = li + ':' + reason; // the same trap on the same level, counted on every death (a win resets it)
const wn = li >= 0 ? (sessDeaths[worldOf(li)] = (sessDeaths[worldOf(li)] || 0) + 1) : levelDeaths; dieTimes.push(clock); if (dieTimes.length > 3) dieTimes.shift(); const crash = dieTimes.length === 3 && clock - dieTimes[0] < 12;
      // He roasts every death, in words, 0.45 s after it; the restart screen waits for him to finish (update, state 'dead'). The most
      // specific line first; a kind of line never comes twice running (two "same spot" lines in a row is a loop), and the fallback
      // is a bag of 24 roasts. Nothing if he is still mid-line from before.
      const DW = 0.45, one = (g, k, id) => lastGrp !== g && (id ? firstTime(id, k, DW, true) : comment(k, DW, true)) && !!(lastGrp = g);
      if (soClose) sample('s_ooh', 0.3, 1, 0.2);
      const ld = li >= 0 ? lockDeaths[li] | 0 : levelDeaths, wk = li >= 0 ? worldOf(li) : -1, quiet = clock - talkAt >= 9, ours = (k, id) => nag(k, DW, (id || k) + '@' + wk);
      const cyc = ks => ks.find(k => !saidOnce.has(k + '@' + wk)) && ours(ks.find(k => !saidOnce.has(k + '@' + wk)));
      let mine = false; // a personal roast: the count on this level, the count in this world, the door he lied about
      if (li >= 0 && !endless && !practice && skin !== 'menace' && !soClose) {
        const tilt = tilted(ld, wn, clock - attemptStart < 2, p.x);
        if (tilt >= 3 && (wDeaths[wk] || 0) !== 41 && tiltLine()) mine = true;
        else if ((wDeaths[wk] || 0) === 41 && !jokers.has(wk)) { jokers.add(wk); jokerAt = 1; sample('mu_joker', 0.45, 1, 0.1); chatSay(['JOKER 🃏', '🃏🃏🃏', 'HONK HONK 🤡', 'rank J unlocked 💀'], 1.2); mine = ours('hu5'); }
        else if (advice && advice.li === li && reason === 'fake') mine = nag(advice.truth ? 'adv4' : 'adv3', DW, 'fk' + li + ':' + ld);
        else if (!quiet) { /* the count roasts wait their turn too: the Joker, a tilt and a door he lied about do not */ }
        else if (wn === 10) mine = ours('hu4'); else if (wn === 40) mine = ours('hu6'); else if (wn === 60 || wn === 100) mine = ours('hu7', 'hu7' + wn);
        else if (wn === 18 && skin !== 'classic') mine = ours('hu11');
        else if (crash && wn > 6) mine = ours('hu12');
        else if (ld === 2) mine = cyc(['hu15']); else if (ld === 4) mine = cyc(['hu16']); else if (ld === 7) mine = cyc(['hu17']);
        else if (ld === 3) mine = cyc(['hu1', 'hu2', 'hu3']); else if (ld === 5) mine = cyc(['hu13', 'hu3', 'hu2']); else if (ld === 8) mine = cyc(['hu14', 'hu10']);
        else if (ld === 6 || ld === 11 || ld === 14) mine = cyc(['hu8', 'hu9', 'hu10']);
        else if (ld === 9 || ld === 12 || ld === 16 || (ld >= 18 && ld % 3 === 0) || wn === 25 || wn === 33) mine = cyc(OUTS.slice(playerSeed % OUTS.length).concat(OUTS.slice(0, playerSeed % OUTS.length))); // the comparisons: Candy Crash, Pogo, Temple Rum...
      }
      if (mine) { lastGrp = 'me'; }
      else if (!quiet && !soClose && wn !== 15) { /* he spoke a moment ago: this death gets his face and the bubble, not his voice */ }
      else if ((trapLine && lang !== 'in') || ft || skin === 'menace' || talking()) { /* he has just named the trap that got you, or he is scared (his own lines stand), or still talking */ }
      else if (soClose && one('close', 'close', 'close')) { /* said, once a session */ }
      else if (lang === 'in' && wn !== 15 && wn % 25) { if (memeLine(reason, dk, killRun, wk)) lastGrp = 'r'; } // India: every death roasted, in a fixed order; only the screen flip (15) and round numbers (25, 50..) come first
      else if (LINES['n' + wn] && one('n', 'n' + wn, 'n' + wn)) { if (wn === 15) G.later(1.2, () => { flipT = 4; sfx.flip(); }); } // said: each count line once per session (at fifteen he really does flip the screen)
      else if (clock - trollAt < 6 && one('troll', pick('troll', 'troll2'), 'troll' + li)) { /* said */ }
      else if (crash && one('crash', 'crash', 'crash' + (li >= 0 ? worldOf(li) : ''))) { /* said: once per world */ }
      else if (one('canon', 'canon', 'canon')) { /* said */ }
      else if (same && one('same', pick('same', 'same2', 'same3'))) { /* said */ }
      else if (door && one('far', pick('far', 'far2'))) { /* said */ }
      else if (wn > 1 && clock - attemptStart < 1.5 && one('fast', pick('fast', 'fast2'))) { /* said */ }
      else if ((cc === 1 || cc === 3 || cc % 5 === 0) && LINES['c_' + dk] && one('c', pick(...['c_' + dk, 'c_' + dk + '2'].filter(k => LINES[k])))) { /* said: what killed you, on the 1st and 3rd death by it and every 5th after */ }
      else if (lang === 'in') { if (memeLine(reason, dk, killRun, wk)) lastGrp = 'r'; }
      else { comment(pick(...Array.from({ length: 40 }, (_, n) => 'r' + (n + 1))), DW, true); lastGrp = 'r'; trollMusic(); }
    }
    chatEvent('death', reason);
    clipMoment('death', li >= 0 && !challenge ? lockDeaths[li] || 1 : levelDeaths); if (CLIP.moment) CLIP.moment.line = narr.text; if (levelDeaths % 3 === 0) chatSay(['CLIP IT 💀', 'clip that', 'CLIP IT CLIP IT', 'that one is going on tiktok']);
  }

  function win(q) {
    if (A.onExit && state === 'play' && A.onExit(s, G, q)) return; // a long level: its own door hands you on to the rest of it
    if (challenge && li === challenge.li) { challengeWon(); return; }
    if (practice) { sfx.win(); toast('practice: cleared. it still does not count.'); state = 'practice'; stateT = 0; return; }
    chatEvent('win');
    state = 'win'; stateT = 0; winQ = q; winFrom = { x: p.x + p.w / 2, y: p.y + p.h / 2 }; mood('shock', 2);
    if (li >= 0) { // commentary on how it went
      runStreak++; killPrev = '';
      if (L.tower) { /* the world-clear line is his reaction to the climb (worldClear) */ }
      else if ((lockDeaths[li] | 0) >= 4 && skin !== 'menace' && ['win1', 'win2', 'win3'].some(k => nag(k, 0.5, k + '@' + worldOf(li)))) { /* a hard-won clear: he says it was luck, or a bug he allowed */ }
      else if (runStreak === 3) comment(pick('ft3', 'st1', 'st2'), 0.5, true); // three levels in one go, and five: every time, never the same line twice running
      else if (runStreak === 5) comment(pick('ft5', 'st3', 'st4'), 0.5, true);
      else if (skin === 'menace') say(MENACE_WIN[(deaths + li) % MENACE_WIN.length]); // scared hype instead of silence
      narr.restoreAt = clock + 2.5;
    }
    sfx.win(); flash = 0.8; flashCol = '255,255,255';
    if (li >= 0 && L.outro === 'end') { bossKO = clock; cardT = 9; hitStop = 0.2; shake = 1.2; flash = 1; flashCol = '224,49,47'; buzz(140); say(tx('ko'), true); speak(vk('ko'), 0.5, true); mood('shock', 3); G.later(0.05, () => { sfx.slam(); sfx.boom(); }); G.later(0.6, () => sfx.shatter()); sample('s_cheer', 0.3, 1, 1.1); sample('s_crt', 0.4, 1, 5.4); for (let q = 0; q < 6; q++) chatSay(['W', 'WWWWWW', 'HE DID IT', 'BOSS DISCONNECTED 😭', 'W UNC', 'clip it CLIP IT'], 0.3 + q * 0.22); }
    if (li >= 0 && !endless && !cleared.includes(li)) { cleared.push(li); aura += SUB_AURA; saveMeta(); floatText(`+${SUB_AURA} AURA · first clear`, '#f2c400'); unlock('first_clear'); }
    if (li >= 0) { if (moved && clock - moveStart < 3 && subOf(li) > 0) unlock('speed'); if (bump('subs') >= 100) unlock('sub100'); } // campaign only; timed from the first input
    motes(q.x, q.y - 10, 26);
    if (li >= 0 && !endless && !L.tower && L.outro !== 'end' && (lockDeaths[li] || 0) >= 5 && !finDone[li] && !cheat.god) { // FINALLY: a level that cooked you 5+ times, beaten. The comeback is the clip
      finDone[li] = 1; finT = 1; clipMoment('win', lockDeaths[li]); cardText = { big: 'FINALLY.', small: `${lockDeaths[li]} attempts. chat is losing it.` }; cardT = 0;
      G.confetti(q.x / T, q.y / T - 1); sample('s_cheer', 0.4); sample('s_airhorn', 0.12, 1, 0.25); shake = Math.max(shake, 0.5); buzz(90);
      chatSay(['FINALLYYYY 😭😭', 'HE DID IT', 'CLIP IT CLIP IT', 'chat we witnessed history', 'W UNC', 'aura restored fr']); G.later(0.5, () => chatSay(['GG', 'nah this is cinema 🎬']));
      if (!talking()) comment(pick('fin1', 'fin2'), 0.35, true);
    }
  }

  // ---------- particles & narrator ----------
  function burst(x, y, n, cols) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 150 + Math.random() * 450, life = 0.5 + Math.random() * 0.5;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 150, life, max: life, sz: 3 + Math.random() * 5, col: cols[i % cols.length], g: 1400 });
    }
  }
  // warm dust caught in the doorway light, drifting up
  function motes(x, y, n) {
    for (let i = 0; i < n; i++) { const life = 0.8 + Math.random() * 0.7; parts.push({ x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 50, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 90, life, max: life, sz: 1.5 + Math.random() * 2.5, col: i % 3 ? '#ffe7b0' : '#fff8e6', g: -40 }); }
  }
  function puff(x, y, n) {
    for (let i = 0; i < n; i++) {
      const life = 0.3 + Math.random() * 0.3;
      parts.push({ x: x + (Math.random() - 0.5) * 20, y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 60 * grav, life, max: life, sz: 3 + Math.random() * 3, col: 'rgba(190,185,180,0.6)', g: 0 });
    }
  }
  function updateParts(dt) {
    if (parts.length > 420) parts.splice(0, parts.length - 420); // cap: long chaotic runs never pile up particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      if ((q.life -= dt) <= 0) { parts.splice(i, 1); continue; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - Math.min(1, dt * 1.5);
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      if ((t.life -= dt) <= 0) { texts.splice(i, 1); if (t.hud) auraPulse = 1; continue; }
      if (t.hud && t.life < 0.7) { const k = Math.min(1, dt * 7); t.x += (camX + (W - 120) / zm - t.x) * k; t.y += (camY + 48 / zm - t.y) * k; }
      else t.y += (t.vy || -40) * dt;
    }
    for (let i = gibs.length - 1; i >= 0; i--) {
      const g = gibs[i];
      if ((g.life -= dt) <= 0) { gibs.splice(i, 1); continue; }
      if (g.pin) continue; // stuck on the spikes
      g.vy += 1600 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.r += g.vr * dt;
      const ty = Math.floor((g.y + 4) / T), tx = Math.floor(g.x / T);
      const wx = Math.floor((g.x + Math.sign(g.vx) * 4) / T), wy = Math.floor(g.y / T);
      if (g.vx && solid(wx, wy) && !solid(Math.floor(g.x / T), wy)) { const side = g.vx > 0 ? wx * T : (wx + 1) * T; g.x = side - Math.sign(g.vx) * 4; g.vx *= -0.35; }
      if (g.vy > 0 && solid(tx, ty)) { g.y = ty * T - 4; g.vy *= -0.35; g.vx *= 0.6; g.vr *= 0.5; }
    }
    auraShown += (aura - auraShown) * Math.min(1, dt * 5); auraPulse = Math.max(0, auraPulse - dt * 2); auraShake = Math.max(0, auraShake - dt * 2.5);
    auraFlash *= Math.max(0, 1 - dt * 2.2); auraDeltaT = Math.max(0, auraDeltaT - dt);
  }
  function updateNarr(dt) {
    if (climb && state === 'play' && li >= 0 && L.tower) climbTick(dt);
    if (narr.restoreAt && clock >= narr.restoreAt && state === 'play') say(A.say);
    const before = Math.floor(narr.shown);
    if (narr.wait > 0) narr.wait -= dt; else narr.shown = Math.min(narr.text.length, narr.shown + dt * (narr.cps || 45));
    const now = Math.floor(narr.shown);
    if (now > before && now % 2 === 0 && narr.text[now - 1] !== ' ' && !narr.voiced) sfx.tick();
  }

  // The camera. CLOSE (the default) zooms in where the level scrolls anyway: the runs, and the part behind a door. A level's own
  // first screen, the towers and the boss always show whole, so every trap there stays in view. It looks ahead the way you run,
  // eases out a little at speed, and is sprung (critically damped), not lerped. Vertically it holds the floor you jumped from
  // (no bobbing on every jump) and only follows when you leave the middle of the screen or fall below that floor.
  const CLOSE_Z = 1.25, PHONE_Z = 1.04; // v2.59: phones ~8% further out (user); v2.61: another ~7% (user)
  const sprung = (x, v, to, w, dt) => { v += (-w * w * (x - to) - 2 * w * v) * dt; return [x + v * dt, v]; };
  function camFollow(dt) {
    const lv = L || {}, hx = p.x + p.w / 2, ow = A && A.ownW && A.ownW < LW ? A.ownW : 0, sealed = !!(ow && lv.long && !lv.long.walk), first = !!(ow && hx < ow);
    const x0 = sealed && !first ? ow : 0, x1 = sealed && first ? ow : LW; // behind a door the sealed first screen is out of view, and before it the second part is
    let zw = state === 'title' || lv.tower || (li >= 0 && lv.outro === 'end') || first || camMode !== 'close' || x1 - x0 <= W + 2 * T ? 1 : phoneUI() ? CLOSE_Z * 0.86 : CLOSE_Z;
    if (zw < PHONE_Z && camMode === 'close' && state === 'play' && phoneUI() && !lv.tower && !hazards.some(h => h.type === 'boss')) zw = PHONE_Z; // a phone shows the stage at half size: zoom in so the hero and the props read; the camera follows and looks ahead
    if (zw > 1 && state === 'play') zw = Math.max(1, zw - 0.15 * clamp((Math.abs(p.vx) - 380) / 400, 0, 1) - 0.1 * clamp((Math.abs(p.vy) - 1100) / 800, 0, 1)); // fast: see further
    const span = VX1() - VX0(); // wider than 16:9 (most phones): zoom in until the level fills the whole screen, so no sky beside it ever shows: the screen is the edge
    if (span > W + 1 && state === 'play' && !lv.tower && !hazards.some(h => h.type === 'boss')) zw = Math.max(zw, span / Math.max(1, x1 - x0));
    if (camSnap) { zm = zmP = zw; camVZ = 0; } else { [zm, camVZ] = sprung(zm, camVZ, zw, 4, dt); zm = Math.max(1, zm); }
    const VW = W / zm, VH = H / zm;
    const lk = p.face * (zm > 1.01 ? VW * 0.16 : 60); lookX = camSnap ? lk : lookX + (lk - lookX) * Math.min(1, dt * 3);
    const lo = x0 - VX0() / zm, hi = x1 - VX1() / zm, cl = v => (hi < lo ? (lo + hi) / 2 : clamp(v, lo, hi)); // the whole screen stays inside the level (on 16:9: x0 .. x1 - VW, as before)
    const tx = cl(hx - VW / 2 + lookX + (state === 'play' ? p.vx * 2 / 7 : 0)); // + 2v/w: a spring trails a moving target by that much
    const foot = grav > 0 ? p.y + p.h : p.y;
    if (camSnap || p.onGround || state !== 'play' || (grav > 0 ? foot > camGY : foot < camGY)) camGY = foot;
    const ty = clamp(clamp(grav > 0 ? camGY - VH * 0.76 : camGY - VH * 0.24, p.y + p.h - VH * 0.86, p.y - VH * 0.16), 0, Math.max(0, LH - VH));
    if (camSnap || Math.abs(tx - camX) > VW * 1.5 || Math.abs(ty - camY) > VH * 1.5) { camX = camPX = tx; camY = camPY = ty; camVX = camVY = 0; camSnap = false; }
    else { [camX, camVX] = sprung(camX, camVX, tx, 7, dt); [camY, camVY] = sprung(camY, camVY, ty, 5, dt); camX = cl(camX); camY = clamp(camY, 0, Math.max(0, LH - VH)); }
  }
  // FIRST PERSON. The side-view level is pulled out into a strip FP_CW wide and seen from his eyes, looking the way he faces.
  // Solid things are boxes (the face that looks up, or down, and the face toward you, outlined like everything else); props are
  // cut-outs standing in the strip, drawn by their own drawing code, so a saw is the same saw. Far to near, painter's order.
  // The towers stay in the side view (climbing blind is not a mode, it is a punishment). The side view rides in the top-right corner.
  const FP_F = 600, FP_CW = 150, FP_FAR = 1700, FP_NEAR = 10, FP_EYE = 40; // FP_EYE: his drawn eyes above his feet
  let fpFace = 1, fpTurnT = -9;
  const fpOn = () => (camMode === 'first' || camMode === 'third') && !(L && L.tower) && (state === 'play' || (state === 'dead' && (stateT < 0.16 || lastCause === 'pit')) || (state === 'continue' && lastCause === 'pit') || state === 'win' || state === 'pause'); // a death holds his eyes for a beat, then the camera pulls out of his head to show it
  const hexRgb = hx => { const n = parseInt(hx.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mixRgb = (c, fog, t) => `rgb(${Math.round(c[0] + (fog[0] - c[0]) * t)},${Math.round(c[1] + (fog[1] - c[1]) * t)},${Math.round(c[2] + (fog[2] - c[2]) * t)})`;
  function fpBox(e, x0, x1, y0, y1, top, front, band, cont = false) {
    const da = (x0 - e.x) * e.f, db = (x1 - e.x) * e.f, Df = Math.max(da, db), Dn = Math.max(FP_NEAR, Math.min(da, db));
    if (Df <= FP_NEAR) return;
    const fz = clamp((Dn - 160) / (FP_FAR - 160), 0, 1) * 0.9, hn = FP_CW / 2 * FP_F / Dn, hf = FP_CW / 2 * FP_F / Df, Y = (D, y) => e.h + (y - e.y) * e.g * FP_F / D;
    ctx.lineWidth = clamp(90 / Dn, 0.5, 2.5); ctx.strokeStyle = OL; ctx.lineJoin = 'round';
    const lid = y => { ctx.beginPath(); ctx.moveTo(W / 2 - hn, Y(Dn, y)); ctx.lineTo(W / 2 + hn, Y(Dn, y)); ctx.lineTo(W / 2 + hf, Y(Df, y)); ctx.lineTo(W / 2 - hf, Y(Df, y)); ctx.closePath(); };
    const edges = y => { ctx.beginPath(); ctx.moveTo(W / 2 - hf, Y(Df, y)); ctx.lineTo(W / 2 - hn, Y(Dn, y)); if (!cont) ctx.lineTo(W / 2 + hn, Y(Dn, y)); else ctx.moveTo(W / 2 + hn, Y(Dn, y)); ctx.lineTo(W / 2 + hf, Y(Df, y)); ctx.stroke(); }; // a piece that continues the one before it has no seam
    if (e.y < y0) { lid(y0); ctx.fillStyle = mixRgb(top, e.fog, fz); ctx.fill(); edges(y0); // he is above it: its top
      if (band) { // the world's colour runs along both edges of the track, and a faint line marks every tile: you feel the speed
        const fzf = clamp((Df - 160) / (FP_FAR - 160), 0, 1) * 0.9; ctx.lineWidth = clamp(200 / Dn, 1, 5); ctx.strokeStyle = mixRgb(band, e.fog, (fz + fzf) / 2);
        for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(W / 2 + sd * hn * 0.94, Y(Dn, y0)); ctx.lineTo(W / 2 + sd * hf * 0.94, Y(Df, y0)); ctx.stroke(); }
        ctx.fillStyle = 'rgba(255,255,255,0.045)'; // stone tiles: every other row a shade lighter, so the path reads as laid stone and its speed shows
        for (let x = Math.ceil(Math.min(x0, x1) / T) * T; x < Math.max(x0, x1); x += T) { if ((x / T) % 2) continue; const ta = (x - e.x) * e.f, tb = (x + T - e.x) * e.f, d1 = Math.max(Dn, Math.min(ta, tb)), d2 = Math.min(Df, Math.max(ta, tb)); if (d2 <= d1 + 0.5) continue; const h1 = FP_CW / 2 * FP_F / d1 * 0.94, h2 = FP_CW / 2 * FP_F / d2 * 0.94; ctx.beginPath(); ctx.moveTo(W / 2 - h1, Y(d1, y0)); ctx.lineTo(W / 2 + h1, Y(d1, y0)); ctx.lineTo(W / 2 + h2, Y(d2, y0)); ctx.lineTo(W / 2 - h2, Y(d2, y0)); ctx.closePath(); ctx.fill(); }
        ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 1.2; ctx.beginPath();
        for (const zf of [-0.34, 0, 0.34]) { ctx.moveTo(W / 2 + zf * hn, Y(Dn, y0)); ctx.lineTo(W / 2 + zf * hf, Y(Df, y0)); } // paving along the track
        for (let x = Math.ceil(Math.min(x0, x1) / T) * T; x <= Math.max(x0, x1); x += T) { const D = (x - e.x) * e.f; if (D <= Dn + 0.5 || D >= Df - 0.5) continue; const hw = FP_CW / 2 * FP_F / D, yy = Y(D, y0); ctx.moveTo(W / 2 - hw, yy); ctx.lineTo(W / 2 + hw, yy); }
        ctx.stroke(); ctx.lineWidth = clamp(90 / Dn, 0.5, 2.5); ctx.strokeStyle = OL;
      }
    }
    if (e.y > y1) { lid(y1); ctx.fillStyle = mixRgb(front, e.fog, Math.min(1, fz + 0.25)); ctx.fill(); edges(y1); } // below it: its underside
    if (cont) return; // its front is the piece before it
    const ya = Y(Dn, y0), yb = Y(Dn, y1), t0 = Math.min(ya, yb), hh = Math.abs(yb - ya);
    ctx.fillStyle = mixRgb(front, e.fog, Math.min(1, fz + 0.1)); ctx.fillRect(W / 2 - hn, t0, hn * 2, hh);
    if (band) { const yc = Y(Dn, y0 + 7); ctx.fillStyle = mixRgb(band, e.fog, fz); ctx.fillRect(W / 2 - hn, Math.min(ya, yc), hn * 2, Math.abs(yc - ya)); } // the painted lip, like the side view
    ctx.strokeRect(W / 2 - hn, t0, hn * 2, hh);
  }
  // The 3D view, runner style: the camera rides behind him and a little above, on a soft lag, so a jump lifts him on screen and
  // a drop pulls him away. The track ahead, the props on it, the world's scenery rushing past both sides, the sky lifted so the
  // skyline sits on the horizon. A pit is a cliff into the dark; fall in and the camera stays on the rim and watches him go.
  const CH = { third: { back: 175, up: 92, h: 0.27, ky: 7 }, first: { back: 14, up: 40, h: 0.44, ky: 24 } }; // where the camera rides: behind him and above his feet; the horizon; how tightly it follows up and down
  let fpCam = null, fpGround = null; // fpGround: his feet the last time he stood on something
  function drawFirstPerson() {
    const th = theme(), fw = p.face || 1, g = grav > 0 ? 1 : -1, ia = renderAlpha;
    const ix = p.px === undefined ? p.x : lerp(p.px, p.x, ia), iy = p.py === undefined ? p.y : lerp(p.py, p.y, ia);
    const pit = (state === 'dead' || state === 'continue') && lastCause === 'pit' && deathFx;
    const hcx = pit ? deathFx.x : ix + p.w / 2, feet = pit ? deathFx.foot : g > 0 ? iy + p.h : iy;
    if (state === 'play' && (p.onGround || fpGround === null)) fpGround = feet; if (state !== 'play' && state !== 'dead' && state !== 'continue' && state !== 'pause') fpGround = null;
    const hold = camMode === 'third' && fpGround !== null ? (g > 0 ? Math.min(feet, fpGround + 36) : Math.max(feet, fpGround - 36)) : feet; // 3rd person: a drop pulls him away from the camera, the camera stays by the edge
    const cm = CH[camMode] || CH.third, tx = hcx - fw * cm.back, ty = hold - g * cm.up, dtc = clamp(clock - (fpCam ? fpCam.t : clock), 0, 0.1);
    if (!fpCam || fpCam.f !== fw || Math.abs(tx - fpCam.x) > 420 || Math.abs(ty - fpCam.y) > 420 || (state !== 'play' && state !== 'dead' && state !== 'continue' && state !== 'win')) fpCam = { x: tx, y: ty, f: fw, t: clock };
    else if (!pit || camMode === 'first') { fpCam.x += (tx - fpCam.x) * Math.min(1, dtc * 14); fpCam.y += ((pit ? ty + 1700 * Math.max(0, clock - deathFx.t) ** 2 : ty) - fpCam.y) * Math.min(1, dtc * cm.ky); } // sideways it keeps up; up and down it floats. Through his eyes, a pit takes you down with him
    fpCam.t = clock;
    let ex = fpCam.x, ey = fpCam.y;
    if (state === 'win' && winQ) { const u = EASE_OUT(clamp(stateT / 0.6, 0, 1)); ex = lerp(ex, winQ.x - fw * 24, u); ey = lerp(ey, winQ.y - 10, u); } // the portal takes him, and the camera follows him in
    const Dh = (hcx - ex) * fw, run = state === 'play' && p.onGround && Math.abs(p.vx) > 60, sp = Math.min(1, Math.abs(p.vx) / 330), bob = run && !REDUCE ? Math.sin(clock * 13) * 1.5 * sp : 0;
    let fall = 0, fy = feet; // the pit: he keeps falling, into the dark
    if (pit) { const u = Math.max(0, clock - deathFx.t); fall = clamp(u / 0.9, 0, 1); fy = feet + 1700 * u * u; }
    const h0 = H * cm.h + bob, hy0 = h0 + (fy - ey) * g * FP_F / Math.max(Dh, 40);
    const e = { x: ex, y: ey, f: fw, g, h: h0 - (camMode === 'third' ? clamp(hy0 - (H - 150), 0, 130) : 0), fog: hexRgb(th.haze) }; // he drops below the frame: the camera tips down after him // falling: the camera tips down after him
    const items = [], band = hexRgb(th.band), front = hexRgb(th.ground), top = front.map((v, i) => Math.round(v + (band[i] - v) * 0.22 + 18)), LAVA_T = [255, 138, 40], LAVA_F = [190, 40, 30], c0 = Math.floor(ex / T), back = Dh - 24;
    const acid = riser && riser.y < LH ? riser.y : null;
    let open = new Map(); // runs still growing: "row0,row1,lava" → [near x, far x]. Equal neighbouring columns become one slab
    const shut = (k, v) => { const [r0, r1, lv] = k.split(',').map(Number), xa = Math.min(v[0], v[1]), xb = Math.max(v[0], v[1]), Df = Math.max((xa - ex) * fw, (xb - ex) * fw), deep = r1 === ROWS ? LH + 900 : r1 * T, y1 = acid === null ? deep : Math.min(deep, acid); if ((Df > back || r0 * T > ey + 10) && Df > FP_NEAR && r0 * T < y1) items.push({ D: Df, f: () => fpBox(e, xa, xb, r0 * T, y1, lv ? LAVA_T : top, lv ? LAVA_F : front, lv ? null : band, !!v[2]) }); }; // the ground runs far down: a pit is a cliff
    const groundRef = LH - 5 * T;
    for (let n = -5; n * T < FP_FAR + T; n++) { // every tile column ahead, its solid runs, and the scenery beside it
      const c = c0 + n * fw, now = new Map();
      if (c >= 0 && c < COLS) for (let r = 0; r < ROWS;) {
        const lava = grid[r][c] === '~'; if (!lava && !solid(c, r)) { r++; continue; }
        const r0 = r; while (r < ROWS && (lava ? grid[r][c] === '~' : solid(c, r))) r++;
        const k = r0 + ',' + r + ',' + (lava ? 1 : 0) + (acid === null ? '' : ',' + c), near = fw > 0 ? c * T : (c + 1) * T, far = fw > 0 ? (c + 1) * T : c * T, o = open.get(k);
        if (o && Math.abs(far - o[0]) > 4 * T) { shut(k, o); now.set(k, [o[1], far, 1]); } else now.set(k, o ? [o[0], far, o[2]] : [near, far]); if (o) open.delete(k); // pieces of four tiles at most: painter's order stays right; [2] = continues the piece before it
      }
      for (const [k, v] of open) shut(k, v); open = now;
      if (acid !== null && c >= 0 && c < COLS) { const xa = c * T, xb = xa + T, Df = Math.max((xa - ex) * fw, (xb - ex) * fw); if (Df > back) items.push({ D: Df + 0.01, f: () => fpPlane(e, xa, xb, acid, 'rgba(130,205,55,0.9)') }); }
      for (const sd of [-1, 1]) { // the world either side of the track: a building, a tree, a stack, every few tiles
        const hs = hash(c, sd > 0 ? 71 : 37, themeIdx + 11); if (hs % 5) continue;
        const x0 = c * T, x1 = x0 + T * (1 + (hs >> 4) % 3), z0 = FP_CW / 2 + 34 + (hs >> 6) % 150, z1 = z0 + 70 + (hs >> 9) % 120, yt = groundRef + 40 - ((hs >> 12) % 9) * 34;
        const Df = Math.max((x0 - ex) * fw, (x1 - ex) * fw); if (Df > back + 30 && Math.min((x0 - ex) * fw, (x1 - ex) * fw) < FP_FAR) items.push({ D: Df, f: () => fpScenery(e, x0, x1, sd * z0, sd * z1, yt, LH + 900, hs) });
      }
    }
    for (const [k, v] of open) shut(k, v);
    const box = (x0, x1, y0, y1, t, fr, lip = null) => { const Df = Math.max((x0 - ex) * fw, (x1 - ex) * fw); if (Df > back && Math.min((x0 - ex) * fw, (x1 - ex) * fw) < FP_FAR) items.push({ D: Df, f: () => fpBox(e, x0, x1, y0, y1, t, fr, lip) }); };
    for (const m of movers) box(m.x, m.x + m.w, m.y, m.y + m.h, [150, 160, 175], [90, 96, 110]);
    for (const b of blocks) { if (b.kind === 'crate') box(b.x, b.x + b.w, b.y, b.y + b.h, [232, 184, 119], [211, 154, 85]); else if (b.kind === 'narr') box(b.x, b.x + b.w, b.y, b.y + b.h, [44, 46, 58], [24, 25, 32], [90, 94, 110]); else box(b.x, b.x + b.w, b.y, b.y + b.h, [244, 241, 234], [236, 233, 226], [255, 46, 99]); } // his box like his bubble; ads white with the red bar
    for (const c of crushers) box(c.x, c.x + c.w, c.y, c.y + c.h, [92, 96, 110], [58, 60, 72], [242, 196, 0]);
    const cut = (wx, wy, fn) => { const D = (wx - ex) * fw; if (D <= 30 || D > FP_FAR) return; items.push({ D, f: () => { const k2 = FP_F / D; ctx.save(); ctx.globalAlpha = (camMode === 'third' && D < Dh - 20 ? 0.3 : clamp((D - 30) / 40, 0, 1)) * (1 - clamp((D - FP_FAR * 0.72) / (FP_FAR * 0.28), 0, 1)); /* things fade in from the haze; what he has passed is a ghost between you and him */ ctx.translate(W / 2, e.h + (wy - ey) * g * k2); ctx.scale(k2, k2 * g); ctx.translate(-wx, -wy); fn(); ctx.restore(); ctx.globalAlpha = 1; } }); };
    for (const h of hazards) if (h.bx > -900 && h.r && h.type !== 'boss' && h.type !== 'gone') { // a shadow on the floor under each floating prop
      const tx2 = Math.floor(h.bx / T); let fy2 = -1; for (let r = Math.max(0, Math.floor((h.by + h.r) / T)); r < ROWS; r++) if (solid(tx2, r)) { fy2 = r * T; break; }
      const d = (h.bx - ex) * fw; if (fy2 < 0 || d <= 40 || d > FP_FAR || fy2 - h.by > 9 * T) continue;
      items.push({ D: d + 0.02, f: () => { const k2 = FP_F / d, a = 0.35 * (1 - clamp((fy2 - h.by) / (9 * T), 0, 1)); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(W / 2, e.h + (fy2 - ey) * g * k2, h.r * 1.1 * k2, h.r * 0.28 * k2, 0, 0, Math.PI * 2); ctx.fill(); } });
    }
    for (const h of hazards) if (h.type === 'beam' && !h.fire && h.bx > -900) { const d = Math.max((h.bx - ex) * fw, (h.ex - ex) * fw); if (d > FP_NEAR * 2) items.push({ D: d, f: () => fpBeam(e, h) }); }
    if (laser && laser.delay <= 0) { const d = (laser.x - ex) * fw; if (d > FP_NEAR * 2 && d < FP_FAR) items.push({ D: d, f: () => fpGate(e, d) }); }
    for (const h of hazards) if (h.bx > -900 && h.type !== 'gone' && (h.type !== 'beam' || h.fire) && !(camMode === 'third' && (h.bx - ex) * fw < Dh - 10 && (h.lethal === false || h.type === 'button' || h.type === 'coin' || h.type === 'gum' || h.type === 'fan'))) cut( /* harmless props he has passed are not drawn between you and him */h.bx, h.by, () => { const keep = hazards; hazards = [h]; try { drawHazards(); } finally { hazards = keep; } ctx.globalAlpha = 1; if (h.r || h.type === 'drop') drawWarn(h.bx, h.by, h.r || 14, h.warn, h.fear); });
    for (const q of bullets) cut(q.x, q.y, () => { const keep = bullets; bullets = [q]; try { drawBullets(); } finally { bullets = keep; } });
    for (const q of portals) if (!q.dead) cut(q.x, q.y, () => drawPortal(q));
    for (const sp2 of spikes) { // a row of three across the track: what kills you is never a thin sliver
      const a = spikeAnim.get(sp2.y * COLS + sp2.x), rise = a === undefined ? 1 : clamp((clock - a) / 0.09, 0, 1);
      cut(sp2.x * T + T / 2, sp2.y * T + T / 2, () => { for (const dz of [-FP_CW / 3, 0, FP_CW / 3]) { if (sp2.c === '^') ctx.drawImage(spikeSprite, sp2.x * T + dz, sp2.y * T + (1 - rise) * 26, T, T); else { ctx.save(); ctx.translate(sp2.x * T + dz, sp2.y * T + T); ctx.scale(1, -1); ctx.drawImage(spikeSprite, 0, (1 - rise) * 26, T, T); ctx.restore(); } } });
    }
    if (camMode === 'third' && state !== 'win' && (state !== 'dead' || pit) && (state !== 'continue' || pit) && fall < 1) { // him, from behind; see-through while something lethal is right in front of him, so it is never hidden
      const hcy = feet - g * 13, ahead = (x, y, r = 0) => { const d = (x - hcx) * fw; return d > -10 && d < 120 + r && Math.abs(y - hcy) < 70 + r; };
      const masks = hazards.some(h => h.bx > -900 && h.lethal !== false && h.type !== 'coin' && (h.r || h.type === 'drop') && ahead(h.bx, h.by, h.r || 0)) || spikes.some(q => ahead((q.x + 0.5) * T, (q.y + 0.5) * T)) || bullets.some(q => ahead(q.x, q.y));
      const D = Math.max(Dh, 40), air = state === 'play' && !p.onGround;
      items.push({ D: Dh, f: () => drawBackHero(W / 2, e.h + (fy - ey) * g * FP_F / D, FP_F / D, SKINS[skin], air, run, (masks ? 0.45 : 1) * (1 - fall)) });
    }
    { const lc = hexRgb(th.rim).join(','), gl = ctx.createRadialGradient(W / 2, e.h, 10, W / 2, e.h, 520); gl.addColorStop(0, `rgba(${lc},0.42)`); gl.addColorStop(0.45, `rgba(${lc},0.12)`); gl.addColorStop(1, `rgba(${lc},0)`); ctx.fillStyle = gl; ctx.fillRect(W / 2 - 520, e.h - 520, 1040, 1040); } // the light at the end of the track
    if (fw !== fpFace) { fpFace = fw; fpTurnT = clock; } // he turned round: the view whips across instead of cutting
    const tu = REDUCE ? 1 : clamp((clock - fpTurnT) / 0.18, 0, 1), dead = state === 'dead' && !pit && !REDUCE ? EASE_OUT(clamp(stateT / 0.45, 0, 1)) : 0;
    ctx.save();
    if (tu < 1) { ctx.translate(W / 2, 0); ctx.scale(Math.max(0.06, EASE_OUT(tu)), 1); ctx.translate(-W / 2, 0); }
    if (dead) { ctx.translate(W / 2, H); ctx.rotate(dead * 0.2 * fw); ctx.translate(-W / 2, -H + dead * 40); } // hit: the camera jolts with him
    items.sort((a, b) => b.D - a.D); for (const it of items) it.f();
    if (state === 'play' && Math.abs(p.vx) > 420 && !REDUCE) { // fast: streaks rush out from the vanishing point
      const k3 = clamp((Math.abs(p.vx) - 420) / 400, 0, 1); ctx.strokeStyle = `rgba(255,255,255,${0.22 * k3})`; ctx.lineWidth = 2; ctx.beginPath();
      for (let q = 0; q < 14; q++) { const an = q * 2.399 + Math.floor(clock * 30) * 0.7, r0 = 120 + ((clock * 1400 + q * 97) % 520); ctx.moveTo(W / 2 + Math.cos(an) * r0, e.h + Math.sin(an) * r0 * 0.6); ctx.lineTo(W / 2 + Math.cos(an) * (r0 + 90), e.h + Math.sin(an) * (r0 + 90) * 0.6); }
      ctx.stroke();
    }
    for (const t of texts) if (!t.hud && !t.loss) { // what pops up in the world (+0, stuck, MANIFESTED) shows where it happened
      const D = Math.max((t.x - ex) * fw, Dh), sz = clamp((t.size || 40) * FP_F / D * 0.4, 14, 48);
      if (D > FP_FAR) continue; const ty2 = e.h + (t.y - ey) * g * FP_F / D - 40;
      ctx.font = `900 ${sz}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = clamp(t.life * 2, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(t.t, W / 2 + 2, ty2 + 2); ctx.fillStyle = t.col || '#ff2e63'; ctx.fillText(t.t, W / 2, ty2); ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (pit) { ctx.fillStyle = `rgba(0,0,0,${(camMode === 'first' ? 0.85 : 0.5) * fall})`; fillView(); } // the dark closes over him
    { const hud = texts.filter(t => t.hud || t.loss); if (hud.length) { const keep = texts; texts = hud; ctx.save(); ctx.scale(zm, zm); ctx.translate(-camX, -camY); try { drawTexts(); } finally { texts = keep; ctx.restore(); } } } // aura gains and losses fly to the counter as usual
    if (state === 'play') { // anything lethal closing in from behind him and out of sight: the bottom edge burns red
      let dg2 = 0; const behind = (x, y) => { const b = (hcx - x) * fw - cm.back + 40; if (b > -10 && b < 380 && Math.abs(y - feet) < 240) dg2 = Math.max(dg2, 1 - b / 380); };
      for (const h of hazards) if (h.bx > -900 && h.lethal !== false && (h.r || h.type === 'roll')) behind(h.bx, h.by);
      for (const q of bullets) if (Math.sign(q.vx) === fw) behind(q.x, q.y);
      if (laser && laser.delay <= 0 && Math.sign(laser.speed) === fw) behind(laser.x, feet);
      if (dg2 > 0.02) { const pu = 0.65 + 0.35 * Math.sin(clock * 14), gb = ctx.createLinearGradient(0, H, 0, H - 170); gb.addColorStop(0, `rgba(255,40,70,${0.55 * dg2 * pu})`); gb.addColorStop(1, 'rgba(255,40,70,0)'); ctx.fillStyle = gb; ctx.fillRect(VX0(), H - 170, VX1() - VX0(), VY1() - H + 170);
        ctx.font = `900 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = Math.min(1, dg2 * 1.6); ctx.fillStyle = '#fff'; ctx.fillText('▼ BEHIND YOU ▼', W / 2, H - 24); ctx.globalAlpha = 1; }
    }
    if (darkT > 0) { const dg = ctx.createRadialGradient(W / 2, e.h + 120, 90, W / 2, e.h + 120, 360); dg.addColorStop(0, 'rgba(5,2,15,0)'); dg.addColorStop(1, 'rgba(5,2,15,0.985)'); ctx.fillStyle = dg; fillView(); } // lights out works here too
    if (state === 'dead' && !pit) { ctx.fillStyle = `rgba(150,10,30,${0.22 * clamp(1 - stateT, 0.4, 1)})`; fillView(); }
  }
  const fpQuad = (e, pts) => { ctx.beginPath(); pts.forEach(([d, y, z], i) => { const sx = W / 2 + z * FP_F / d, sy = e.h + (y - e.y) * e.g * FP_F / d; i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }); ctx.closePath(); };
  function fpPlane(e, xa, xb, y, col) { // a flat surface across the track (the rising acid), one column long
    const da = Math.max(FP_NEAR, (xa - e.x) * e.f), db = Math.max(FP_NEAR, (xb - e.x) * e.f), c = FP_CW / 2; if (e.y >= y) return;
    fpQuad(e, [[da, y, -c], [da, y, c], [db, y, c], [db, y, -c]]); ctx.fillStyle = col; ctx.fill();
  }
  function fpGate(e, d) { // the sweeping laser: a wall of light across the track, floor to sky
    const hn = FP_CW / 2 * FP_F / d, ya = e.h + (0 - e.y) * e.g * FP_F / d, yb = e.h + (LH - e.y) * e.g * FP_F / d;
    ctx.fillStyle = 'rgba(255,30,80,0.22)'; ctx.fillRect(W / 2 - hn, Math.min(ya, yb), hn * 2, Math.abs(yb - ya));
    ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = clamp(240 / d, 1.5, 6); ctx.strokeRect(W / 2 - hn, Math.min(ya, yb), hn * 2, Math.abs(yb - ya));
  }
  function fpBeam(e, h) { // a laser between two emitters, stretched across the track: a gate you walk into, or a bar you clear
    const N = FP_NEAR * 2, c = FP_CW / 2; let d1 = (h.bx - e.x) * e.f, d2 = (h.ex - e.x) * e.f, y1 = h.by, y2 = h.ey;
    if (d1 < N && d2 < N) return; if (d1 < N) { y1 += (y2 - y1) * (N - d1) / (d2 - d1); d1 = N; } else if (d2 < N) { y2 += (y1 - y2) * (N - d2) / (d1 - d2); d2 = N; }
    const lw = clamp(220 / Math.min(d1, d2), 1.2, 6);
    fpQuad(e, [[d1, y1, -c], [d1, y1, c], [d2, y2, c], [d2, y2, -c]]);
    if (h.live) { ctx.fillStyle = 'rgba(255,46,99,0.3)'; ctx.fill(); ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = lw; ctx.stroke(); fpQuad(e, [[d1, y1, -c * 0.06], [d1, y1, c * 0.06], [d2, y2, c * 0.06], [d2, y2, -c * 0.06]]); ctx.fillStyle = '#fff'; ctx.fill(); }
    else { ctx.setLineDash([8, 8]); ctx.strokeStyle = h.pre ? 'rgba(255,46,99,0.9)' : 'rgba(255,46,99,0.28)'; ctx.lineWidth = lw * 0.7; ctx.stroke(); ctx.setLineDash([]); }
    for (const [d, y] of [[d1, y1], [d2, y2]]) for (const z of [-c, c]) { const r = clamp(700 / d, 2, 9); ctx.beginPath(); ctx.arc(W / 2 + z * FP_F / d, e.h + (y - e.y) * e.g * FP_F / d, r, 0, Math.PI * 2); ctx.fillStyle = '#15161c'; ctx.fill(); ctx.beginPath(); ctx.arc(W / 2 + z * FP_F / d, e.h + (y - e.y) * e.g * FP_F / d, r * 0.5, 0, Math.PI * 2); ctx.fillStyle = h.live || h.pre ? '#ff2e63' : '#5b6069'; ctx.fill(); }
  }
  // Him from behind, for the 3D view: the back of his head, the run seen from the back, and what his skin wears. Same proportions,
  // outline and colours as the side figure, so it is clearly the same man.
  function drawBackHero(sx, sy, s, sk, air, run, a) {
    if (a <= 0.01 || s <= 0) return;
    const u = 1.87 * s, hh = 26 * u, headR = 4.8 * u, lw = 2.5 * u, sp = Math.min(1, Math.abs(p.vx) / 330), ph = clock * 11, limbC = sk.limb || sk.head;
    const topY = -hh, headY = topY + headR, shY = topY + 2 * headR + 0.6 * u, hipY = shY + (0 - shY) * 0.45;
    const lightLeft = (theme().light || [0.5])[0] < 0.5;
    ctx.save(); ctx.translate(sx, sy); if (grav < 0) ctx.scale(1, -1); ctx.globalAlpha *= a * (sk.spirit ? 0.8 : 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (sk.spirit) ctx.translate(0, (-1.2 + Math.sin(clock * 3) * 0.9) * u);
    if (!air) { ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.ellipse(0, 0, 8 * u, 2 * u, 0, 0, Math.PI * 2); ctx.fill(); }
    if (sk.glow) { const a0 = ctx.globalAlpha; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * 0.45; ctx.drawImage(GLOWS[sk.glow](), -36 * u, topY - 14 * u, 72 * u, 72 * u); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a0; }
    else { const a0 = ctx.globalAlpha, dim = sk === SKINS.sigma || sk === SKINS.npc || sk === SKINS.grass; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * (0.2 + (themeIdx >= 3 ? 0.12 : 0) + (dim ? 0.12 : 0)); /* stronger on the dark red worlds and on the dark skins */ ctx.drawImage(glowEmber, -34 * u, topY - 12 * u, 68 * u, 68 * u); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a0; } // every skin keeps a faint pale rim: none melts into a dusk or a red sky
    const legs = [], arms = [], soles = [];
    for (const sd of [-1, 1]) {
      const lift = air ? 4 * u : run ? Math.max(0, Math.sin(ph + (sd > 0 ? Math.PI : 0))) * 5 * u * sp : 0;
      legs.push([[sd * 1.4 * u, hipY], [sd * (2.4 - lift / (6 * u)) * u, (hipY - lift) / 2 + 1.2 * u], [sd * (1.9 - lift / (8 * u)) * u, -lift]]); if (lift > u) soles.push([sd * (1.9 - lift / (8 * u)) * u, -lift + 0.6 * u]);
      const sw = run ? Math.sin(ph + (sd > 0 ? 0 : Math.PI)) * sp : 0;
      arms.push(air ? [[sd * 3 * u, shY + 0.8 * u], [sd * 5.6 * u, shY - 1.5 * u], [sd * 6 * u, shY - 5 * u]] : [[sd * 3 * u, shY + 0.8 * u], [sd * (4.8 + sw * 0.6) * u, shY + 4.6 * u + sw * 1.6 * u], [sd * (4.2 + sw) * u, shY + 8.8 * u - sw * 4.4 * u]]);
    }
    const line = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
    if (sk.fx === 'menace') { ctx.strokeStyle = '#4a070c'; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(0, hipY + u); ctx.quadraticCurveTo(4 * u * Math.sin(clock * 2.4), 2 * u, 2.5 * u * Math.sin(clock * 2.4 + 1), 4 * u); ctx.stroke(); } // the tail, swinging toward you
    ctx.strokeStyle = OL; ctx.lineWidth = lw * 2; for (const l of [...legs, ...arms]) line(l); ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(0, hipY); ctx.stroke();
    ctx.strokeStyle = limbC; ctx.lineWidth = lw; for (const l of [...legs, ...arms]) line(l);
    for (const [fx, fy2] of soles) { ctx.beginPath(); ctx.ellipse(fx, fy2, 1.7 * u, 1.1 * u, 0, 0, Math.PI * 2); paint(ctx, '#2a2a33', 0.5 * u); } // the sole of the foot that is up
    const cloth = sk.hoodie || sk.suit || sk.hood;
    if (cloth) { ctx.beginPath(); ctx.moveTo(-3.6 * u, shY + 0.4 * u); ctx.quadraticCurveTo(0, shY - 1.2 * u, 3.6 * u, shY + 0.4 * u); ctx.lineTo(2.8 * u, hipY + u); ctx.quadraticCurveTo(0, hipY + 1.6 * u, -2.8 * u, hipY + u); ctx.closePath(); paint(ctx, cloth, 0.6 * u); if (sk.hoodie) { ctx.beginPath(); ctx.ellipse(0, shY + 0.6 * u, 2.6 * u, 1.4 * u, 0, 0, Math.PI); paint(ctx, shade(cloth, -0.2), 0.4 * u); } } // a hood bunched at the back of the neck
    else { ctx.strokeStyle = OL; ctx.lineWidth = lw * 2.4; ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(0, hipY); ctx.stroke(); ctx.strokeStyle = limbC; ctx.lineWidth = lw * 1.5; ctx.stroke(); }
    if (sk.scarf) { const fl = Math.sin(clock * 9) * (run || air ? 1 : 0.3) * u; rr(ctx, -2.4 * u, shY - 1.6 * u, 4.8 * u, 2.2 * u, u); paint(ctx, sk.scarf, 0.6 * u); ctx.beginPath(); ctx.moveTo(0.6 * u, shY - 0.4 * u); ctx.lineTo(2.4 * u + fl, shY + 6 * u); ctx.lineTo(-0.4 * u + fl, shY + 5 * u); ctx.closePath(); paint(ctx, sk.scarf, 0.6 * u); } // the tail hangs down his back and flaps
    ctx.beginPath(); ctx.arc(0, headY, headR, 0, Math.PI * 2); paint(ctx, sk.hood || (sk.blank ? sk.head : sk.hoodie && !sk.acc ? sk.hoodie : sk.ink), 0.85 * u); // the back of his head: hair, hood, or the blank grey
    ctx.strokeStyle = theme().rim; ctx.lineWidth = 0.7 * u; ctx.beginPath(); ctx.arc(0, headY, headR - 0.5 * u, lightLeft ? Math.PI - 0.9 : -0.9, lightLeft ? Math.PI + 0.9 : 0.9); ctx.stroke(); // lit by the world's light
    if (sk.acc === 'shades') { ctx.strokeStyle = '#060608'; ctx.lineWidth = 0.6 * u; ctx.beginPath(); ctx.moveTo(-headR, headY - 0.9 * u); ctx.lineTo(headR, headY - 0.9 * u); ctx.stroke(); } // the strap of his shades
    else if (sk.acc === 'leaf') { const nod = Math.sin(clock * 4) * 0.25 * u, ty = headY - headR; ctx.strokeStyle = OL; ctx.lineWidth = 0.6 * u; ctx.beginPath(); ctx.moveTo(0, ty + 0.4 * u); ctx.lineTo(0, ty - 2 * u); ctx.stroke(); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 2 * u, ty - 2.5 * u + nod * sd, 2.2 * u, 1.15 * u, sd * -0.45, 0, Math.PI * 2); paint(ctx, sd < 0 ? '#7bd04a' : '#5fb53e', 0.5 * u); } }
    else if (sk.acc === 'crown') { const t2 = headY - headR; ctx.beginPath(); ctx.moveTo(-4 * u, t2 + u); ctx.lineTo(-4 * u, t2 - 4 * u); ctx.lineTo(-2 * u, t2 - 1.5 * u); ctx.lineTo(0, t2 - 5 * u); ctx.lineTo(2 * u, t2 - 1.5 * u); ctx.lineTo(4 * u, t2 - 4 * u); ctx.lineTo(4 * u, t2 + u); ctx.closePath(); paint(ctx, '#f0c43a', 0.4 * u); }
    else if (sk.acc === 'horns') for (const hs of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hs * headR * 0.42, headY - headR * 0.82); ctx.quadraticCurveTo(hs * headR * 1.18, headY - headR * 1.1, hs * headR * 0.98, headY - headR * 1.95); ctx.quadraticCurveTo(hs * headR * 0.66, headY - headR * 1.25, hs * headR * 0.12, headY - headR * 0.97); ctx.closePath(); ctx.fillStyle = '#3a0709'; ctx.fill(); }
    else if (sk.acc === 'star') { const ready = !(li >= 0 && starUsed); ctx.globalAlpha *= ready ? 1 : 0.35; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.1 * u : 2.6 * u, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(headR * 0.8 + Math.cos(an) * r, headY - headR * 0.6 + Math.sin(an) * r); } ctx.closePath(); ctx.fillStyle = ready ? `hsl(${(clock * 120) % 360},90%,70%)` : '#ffd84d'; ctx.fill(); ctx.globalAlpha /= ready ? 1 : 0.35; }
    if (sk.acc === 'halo') { const used = li >= 0 && lives === 0 && shieldT <= 0, hy = headY - headR - 3 * u + Math.sin(clock * 2.4) * 0.6 * u; ctx.strokeStyle = used ? 'rgba(255,220,120,0.35)' : '#f0c43a'; ctx.lineWidth = (used ? 0.8 : 1.3) * u; if (used) ctx.setLineDash([2 * u, 2.5 * u]); ctx.beginPath(); ctx.ellipse(0, hy, 6 * u, 1.8 * u, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    if (shieldT > 0 && state === 'play') { ctx.strokeStyle = 'rgba(255,230,140,0.9)'; ctx.lineWidth = 0.6 * u; ctx.beginPath(); ctx.arc(0, -hh / 2, 16 * u, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  // Scenery beside the track: blocks in the world's colours, set back from the edge; lit windows in the city worlds.
  function fpScenery(e, x0, x1, z0, z1, yt, yb, hs) {
    const da = (x0 - e.x) * e.f, db = (x1 - e.x) * e.f, Dn = Math.max(FP_NEAR, Math.min(da, db)), Df = Math.max(da, db); if (Df <= FP_NEAR) return;
    const P = (D, y, z) => [W / 2 + z * FP_F / D, e.h + (y - e.y) * e.g * FP_F / D], th = theme(), base = hexRgb(th.ground), fz = clamp((Dn - 160) / (FP_FAR - 160), 0, 1) * 0.9 + 0.12;
    const dark = base.map(v => v * 0.55), lit = base.map(v => Math.min(255, v * 1.15 + 10)), zi = Math.abs(z0) < Math.abs(z1) ? z0 : z1;
    const quad = pts => { ctx.beginPath(); pts.forEach(([D, y, z], i) => { const [sx, sy] = P(D, y, z); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }); ctx.closePath(); };
    ctx.lineWidth = clamp(70 / Dn, 0.4, 1.8); ctx.strokeStyle = OL;
    quad([[Dn, yt, zi], [Df, yt, zi], [Df, yb, zi], [Dn, yb, zi]]); ctx.fillStyle = mixRgb(dark, e.fog, fz); ctx.fill(); ctx.stroke(); // the side facing the track
    if (e.y < yt) { quad([[Dn, yt, z0], [Dn, yt, z1], [Df, yt, z1], [Df, yt, z0]]); ctx.fillStyle = mixRgb(lit, e.fog, fz); ctx.fill(); ctx.stroke(); }
    { const [lx0, ly0] = P(Dn, yt, z0), [lx1] = P(Dn, yt, z1), [, ly1] = P(Dn, yt + 5, z0); ctx.fillStyle = mixRgb(hexRgb(th.band), e.fog, fz); ctx.fillRect(Math.min(lx0, lx1), ly0, Math.abs(lx1 - lx0), Math.max(1, ly1 - ly0)); } // the roof's painted lip
    const [ax, ay] = P(Dn, yt, z0), [bx, by] = P(Dn, yb, z1); ctx.fillStyle = mixRgb(base, e.fog, fz); ctx.fillRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)); ctx.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
    if ((themeIdx === 0 || themeIdx === 2 || themeIdx === 3) && Math.abs(bx - ax) > 26) { // windows, a few lit
      ctx.fillStyle = th.win; const k = FP_F / Dn, wz = Math.sign(z1);
      for (let r = 0; r < 7; r++) for (let q = 0; q < 6; q++) { const zz = Math.min(Math.abs(z0), Math.abs(z1)) + 10 + q * 17; if (zz > Math.max(Math.abs(z0), Math.abs(z1)) - 10 || hash(hs, r, q) % 3) continue; const [wx, wy] = P(Dn, yt + 12 + r * 24, wz * zz); ctx.fillRect(wx - (wz < 0 ? 6 * k : 0), wy, 6 * k, 9 * k); }
    }
    if (themeIdx === 4 && Math.abs(bx - ax) > 20) { const [lx, ly] = P(Dn, yt + 14, (z0 + z1) / 2); ctx.fillStyle = Math.sin(clock * 3 + hs) > 0 ? '#ff2e3a' : '#5a1018'; ctx.beginPath(); ctx.arc(lx, ly, clamp(500 / Dn, 1.5, 6), 0, Math.PI * 2); ctx.fill(); } // his studio: a red light on each speaker
  }
  function drawInset() { // the side view, small, top right: what is above and behind you
    const iw = 256, ih = 144, x = W - iw - 16, y = 72, m = 0.34, vw = iw / m, vh = ih / m;
    const cx = clamp(p.x + p.w / 2 - vw / 2 + p.face * vw * 0.12, 0, Math.max(0, LW - vw)), cy = clamp(p.y + p.h / 2 - vh * 0.6, 0, Math.max(0, LH - vh));
    ctx.save(); rr(ctx, x, y, iw, ih, 14); ctx.fillStyle = 'rgba(10,9,16,0.7)'; ctx.fill(); ctx.save(); ctx.clip(); ctx.translate(x, y); ctx.scale(m, m);
    const sx = camX, sy = camY, sz = zm, pu = punch; camX = cx; camY = cy; zm = 1; punch = null;
    try { drawWorldLayer(); } finally { camX = sx; camY = sy; zm = sz; punch = pu; }
    ctx.restore(); rr(ctx, x, y, iw, ih, 14); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  }
  // A zoom moment: the view leans in on a point, holds, lets go (arriving through a door, a save). World layer only, never the HUD.
  function punchAt(x, y, z, rise, hold, fall) { punch = { x, y, z, t: clock, rise, hold, fall }; }
  function punchZ() {
    if (!punch || REDUCE) return 1;
    const u = clock - punch.t; if (u > punch.rise + punch.hold + punch.fall) { punch = null; return 1; }
    return 1 + punch.z * (u < punch.rise ? EASE_OUT(u / punch.rise) : u < punch.rise + punch.hold ? 1 : 1 - EASE_OUT((u - punch.rise - punch.hold) / punch.fall));
  }

  // narrator box dock: 0 = top, 1 = bottom. It falls to the bottom when gravity flips or the hero climbs high, on a soft spring
  let dock = 0, dockV = 0, dockWant = 0, narrA = 1, hudA = 1;
  function update(dt) {
    camPX = camX; camPY = camY; zmP = zm;
    if (state === 'play') { const hy = (p.y + p.h / 2 - camY) * zm; dockWant = grav < 0 || hy < (dockWant ? 250 : 160) ? 1 : 0; } else if (state === 'load' || state === 'title') dockWant = 0;
    dockV += ((dockWant - dock) * 120 - dockV * 17) * dt; dock = clamp(dock + dockV * dt, -0.03, 1.03);
    if (state === 'play') {
      if (invT > 0 && (invT -= dt) <= 0) { inverted = false; sfx.flip(); }
      if (gravT > 0 && (gravT -= dt) <= 0) { grav = 1; p.onGround = false; p.coyote = 0; p.ride = null; sfx.flip(); }
      if (powK && (powT -= dt) <= 0) { const k = powK; powEnd(); floatText(k === 'phone' ? 'phone died. back to normal.' : k === 'chai' ? 'chai wore off. sleepy now.' : 'power-up over. back to being you.', '#9aa0aa', false); }
      if (moonT > 0 && (moonT -= dt) <= 0) { gravMult = 1; floatText('back to earth. sadly.', '#9aa0aa', false); }
      if (hyperT > 0 && (hyperT -= dt) <= 0) { runMult = 1; jumpMult = 1; floatText('crash. the energy drink wore off.', '#9aa0aa', false); } if (dizzyT > 0) dizzyT -= dt;
    }
    clock += dt; stateT += dt; cardT += dt;
    shake = Math.max(0, shake - dt * 1.8); flash = Math.max(0, flash - dt * 2.8);
    flipT = Math.max(0, flipT - dt); darkT = Math.max(0, darkT - dt);
    p.sx += (1 - p.sx) * Math.min(1, dt * 12); p.sy += (1 - p.sy) * Math.min(1, dt * 12);
    camFollow(dt);
    if ((p.blink -= dt) < 0) p.blink = 2 + Math.random() * 3;
    if ((narr.blink -= dt) < 0) narr.blink = 2.5 + Math.random() * 3;
    updateNarr(dt); updateParts(dt);
    for (let i = toasts.length - 1; i >= 0; i--) if ((toasts[i].t -= dt) <= 0) toasts.splice(i, 1);
    for (const e of embers) { e.y -= e.v * dt; e.ph += dt; if (e.y < -10) { e.y = H + 10; e.x = Math.random() * W; } }
    ambience(dt); chatTick(dt); updateBreak(); audioSleep();
    { const gp = state === 'play'; if (gp !== gpOn) { gpOn = gp; const M = MONEY(); if (M && M.gameplay) M.gameplay(gp); } } // web portals want gameplayStart/Stop
    if (state === 'play') { updatePlay(dt); if (state === 'play' || state === 'dead') updateFx(dt); maybeCrash(); }
    else if (state === 'load') updateLoad(dt);
    else if (state === 'scene') updateScene(dt);
    else if (state === 'clip') updateClip();
    else if (state === 'crash') updateCrash();
    else if (state === 'dead') { updateFx(dt); if (stateT > (lastCause === 'pit' && fpOn() ? 0.7 : 0.45)) afterDeath(); } // a beat for the hit to land; his roast carries on over the next attempt
    else if (state === 'continue') { if (li >= 0 && stateT > 0.35 && !holdContinue()) quickRestart(); else if (li >= 0 && stateT > 5 && !talking() && !contSaid) { contSaid = true; tiltLine(0.05); } } // an ordinary death: the stamp flashes and you are back at the start of the world, no button, no panel
    else if (state === 'win') {
      updateFx(dt);
      fade = clamp((stateT - (bossKO ? 2.25 : 0.42)) / 0.2, 0, 1);
      if (endless && stateT > 0.5) endlessNext(); // continuous: the next room drops in, no load screen
      else if (stateT > (bossKO ? 2.6 : finT ? 2.6 : 0.62)) { finT = 0;
        if (li >= 0 && subOf(li) < sizeAt(li) - 1 && li + 1 < LEVELS.length) { const nx = li + 1; if (LEVELS[nx].intro) playScene(LEVELS[nx].intro, () => startLoad(nx)); else startLoad(nx); }
        else if (li >= 0 && L.outro) playScene(L.outro, L.outro === 'end' ? () => { worldClear(true); nextWorld(); } : worldClear); // the ending story runs straight into the finale, no world-clear panel between
        else worldClear();
      }
    }
    if (state !== 'win') fade = Math.max(0, fade - dt * 3);
    input.jPressed = false;
  }

  // ---------- rendering ----------
  // Dev hook: renders the app icon / splash from the game's own art so store assets match the game (see assets/).
  let iconMode = '';
  window.__icon = mode => { iconMode = mode; narr.mood = 'smug'; };
  function drawIcon() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const bg = ctx.createRadialGradient(cvs.width / 2, cvs.height * 0.42, 10, cvs.width / 2, cvs.height / 2, cvs.height * 0.75);
    bg.addColorStop(0, '#2a2e38'); bg.addColorStop(1, '#0f1115'); ctx.fillStyle = bg; ctx.fillRect(0, 0, cvs.width, cvs.height);
    ctx.setTransform(k, 0, 0, k, ox, oy);
    if (iconMode === 'splash') { drawLogo(W / 2, H / 2 - 30, 1.25); ctx.font = `italic 600 22px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(244,241,234,0.7)'; ctx.fillText('the narrator lies. the floor lies. jump anyway.', W / 2, H / 2 + 196); return; }
    const cx = W / 2, cy = H / 2 + 14, r = 300;
    ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(cx, cy - 14, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy - 14, r - 14, 0, Math.PI * 2); ctx.stroke();
    narr.blink = 1; narr.shown = narr.text.length; drawNarrFace(cx, cy, 13.5);
  }

  function render() {
    if (iconMode && iconMode !== 'feature') { drawIcon(); return; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const inMenu = state === 'title' || state === 'end';
    const par = inMenu ? Math.sin(clock * 0.3) * 6 : -((p.x + p.w / 2 - camX) * zm - W / 2) / (W / 2) * 8;
    const lift = fpOn() ? -H * ((CH[camMode] || CH.third).h < 0.3 ? 0.42 : 0.3) * kb : 0; // 3D: the skyline up on the horizon, the dark drop under the track
    ctx.drawImage(bgLayer, (cvs.width - W * kb) / 2 + par * dpr, (cvs.height - H * kb) / 2 + lift);
    if (bgNear && !inMenu) { // the near skyline: slides with the camera, slower than the ground, and wraps for ever
      const tw = bgNear.width, off = (((camX * zm * 0.24 - par * 1.6) * kb) % tw + tw) % tw, x0 = (cvs.width - W * kb) / 2 - off, y0 = (cvs.height - H * kb) / 2 + bgNearY * kb + lift;
      ctx.drawImage(bgNear, x0, y0); if (x0 + tw < cvs.width) ctx.drawImage(bgNear, x0 + tw, y0);
    }
    if (lift) { const yb = (cvs.height + H * kb) / 2 + lift - 2, fz = 90 * kb, nr = hexRgb(theme().near).join(','), ag = ctx.createLinearGradient(0, yb - fz, 0, cvs.height); ag.addColorStop(0, `rgba(${nr},0)`); ag.addColorStop(fz / (cvs.height - yb + fz), `rgb(${nr})`); ag.addColorStop(1, '#030205'); ctx.fillStyle = ag; ctx.fillRect(0, yb - fz, cvs.width, cvs.height - yb + fz); } // the sky fades into the drop, no seam
    const tr = Math.min(1, shake), amp = shake > 0 ? (tr * tr * 0.6 + tr * 0.4) * (REDUCE ? 4 : 13) : 0, shx = amp * (Math.sin(clock * 53) + 0.5 * Math.sin(clock * 97)) / 1.5, shy = amp * (Math.cos(clock * 61) + 0.5 * Math.sin(clock * 89)) / 1.5; // smooth trauma shake: small hits barely move, big ones punch
    ctx.setTransform(k, 0, 0, k, ox + shx * k, oy + shy * k);
    // camera punch: a quick zoom toward the hero on death
    if (state === 'dead' && soClose) { const z = 1 + 0.3 * EASE_OUT(clamp(stateT / 0.3, 0, 1)), gx = ((soClose.px + soClose.qx) / 2 - camX) * zm, gy = ((soClose.py + soClose.qy) / 2 - camY) * zm; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-gx, -gy); } // zoom on the gap
    else if (state === 'dead' && stateT < 0.35) { const z = 1 + 0.07 * Math.sin(stateT / 0.35 * Math.PI), px = (p.x + p.w / 2 - camX) * zm, py = (p.y + p.h / 2 - camY) * zm; ctx.translate(px, py); ctx.scale(z, z); ctx.translate(-px, -py); }
    if (flipT > 0) { ctx.translate(W / 2, H / 2); ctx.rotate(Math.PI); ctx.translate(-W / 2, -H / 2); }
    drawEmbers();
    hits = [];
    if (state === 'setup') drawSetup();
    else if (state === 'title') { drawTitle(); if (loginCard && clock - titleIn > 1.6) drawLoginCard(); } // the daily card waits until the title has landed
    else if (state === 'shop') drawShop();
    else if (state === 'trophies') drawTrophies();
    else if (state === 'guide') drawGuide();
    else if (state === 'practice') drawPractice();
    else if (state === 'end') { drawWorld(); drawEnd(); }
    else if (state === 'editor') { if (window.__editor) window.__editor.draw(ED); }
    else if (state === 'continue') { drawWorld(); drawContinue(); }
    else if (state === 'scene') { if (!scene || scene.id !== 'intro') drawWorld(); drawScene();
      if (scene && scene.id === 'intro' && /aura|credit score/i.test((scene.lines[scene.i] || {}).t || '')) { ctx.save(); const pu = 1 + 0.06 * Math.sin(clock * 8); rr(ctx, 20, 112, 170, 44, 12); ctx.fillStyle = 'rgba(20,22,28,0.85)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#f2c400'; ctx.stroke(); ctx.font = `800 26px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f2c400'; ctx.fillText('AURA 20', 38, 135); ctx.translate(214, 134); ctx.rotate(Math.PI); ctx.scale(pu, pu); ctx.fillStyle = '#f2c400'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-6, -11); ctx.lineTo(-6, 11); ctx.closePath(); ctx.fill(); ctx.restore(); } } // the number he is talking about
    else if (state === 'worldclear') { drawWorld(); drawWorldClear(); }
    else if (state === 'load') { drawWorld(); drawLoad(); }
    else if (state === 'pause') { drawWorld(); drawPause(); }
    else if (state === 'clip') { drawWorld(); drawClipUI(); }
    else if (state === 'crash') { drawCrash(); ctx.setTransform(k, 0, 0, k, ox, oy); }
    else drawWorld();
    if (state === 'play' || state === 'dead' || state === 'win' || state === 'continue') { ctx.save(); ctx.setTransform(k, 0, 0, k, ox, oy); drawChat(); drawBossBar(); drawStamp(); drawClipChip(); if (cheat.god || cheat.level || practice) { ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = 'rgba(242,196,0,0.85)'; ctx.fillText([practice && 'PRACTICE · nothing counts', cheat.god && 'INVINCIBLE', cheat.level && 'SAME-LEVEL RESTART'].filter(Boolean).join(' · '), 14, H - 10); } ctx.restore(); }
    if (breakT) drawBreak();
    drawToasts(); drawAchievements(1 / 60);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawTouch();
    if (flash > 0) { ctx.fillStyle = `rgba(${flashCol},${flash * 0.28})`; ctx.fillRect(0, 0, cvs.width, cvs.height); }
    if (fade > 0) { ctx.fillStyle = `rgba(7,2,26,${fade})`; ctx.fillRect(0, 0, cvs.width, cvs.height); }
    if (sh > sw * 1.1) {
      ctx.fillStyle = 'rgba(7,2,26,0.94)'; ctx.fillRect(0, 0, cvs.width, cvs.height);
      ctx.fillStyle = '#e9fdff'; ctx.font = `800 ${22 * dpr}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Rotate your phone ↻', cvs.width / 2, cvs.height / 2);
    }
  }

  function drawEmbers() {
    const a0 = ctx.globalAlpha;
    for (const e of embers) {
      if (e.cc !== e.c) { e.cc = e.c; e.cs = `rgb(${e.c})`; }
      ctx.globalAlpha = a0 * (0.06 + 0.06 * Math.sin(e.ph * 2)); ctx.fillStyle = e.cs;
      ctx.fillRect(e.x + Math.sin(e.ph) * 12, e.y, 2, 2);
    }
    ctx.globalAlpha = a0;
  }

  function drawWorld() {
    if (tilesDirty) { tileLayer = renderTiles(); tilesDirty = false; dirtyRects = []; }
    else if (dirtyRects.length) { for (const r of dirtyRects) renderTiles(r); dirtyRects = []; }
    if (fpOn()) { drawFirstPerson(); drawInset(); } else drawWorldLayer();
    drawWorldScreen();
  }
  function drawWorldLayer() {
    ctx.save();
    { // zoom moments lean in on a point: the spawn, the portal that takes him, a door, a save
      const wz = state === 'win' && winQ && !REDUCE ? 1 + 0.3 * EASE_OUT(clamp(stateT / 0.6, 0, 1)) : 1, sz = state === 'play' && !REDUCE ? 1 + 0.12 * (1 - EASE_OUT(clamp((clock - attemptStart) / 0.6, 0, 1))) : 1, pz = punchZ() * wz * sz;
      if (pz > 1.0005) { const f = wz > 1 ? winQ : sz > 1.0005 ? { x: spawnPt.x + p.w / 2, y: spawnPt.y + p.h / 2 } : punch, fx = (f.x - camX) * zm, fy = (f.y - camY) * zm; ctx.translate(fx, fy); ctx.scale(pz, pz); ctx.translate(-fx, -fy); }
    }
    ctx.scale(zm, zm); ctx.translate(-camX, -camY); // world space until the HUD
    { // blit only the visible part of the baked tiles (big maps are 3× a screen): less fill work on phones
      const vx = clamp(Math.floor(camX + VX0() / zm - 60), 0, LW), vy = clamp(Math.floor(camY + VY0() / zm - 60), 0, LH), vw = Math.min(LW - vx, (VX1() - VX0()) / zm + 120), vh = Math.min(LH - vy, (VY1() - VY0()) / zm + 120);
      if (vw > 0 && vh > 0) ctx.drawImage(tileLayer, vx * tk, vy * tk, vw * tk, vh * tk, vx, vy, vw, vh);
    }
    const lie = PK().fear && state === 'play', hx = p.x + p.w / 2, hy = p.y + p.h / 2; // Menace lie detector
    const tx0 = Math.max(0, Math.floor((camX + VX0() / zm - 80) / T)), tx1 = Math.min(COLS - 1, Math.ceil((camX + VX1() / zm + 80) / T)), ty0 = Math.max(0, Math.floor((camY + VY0() / zm - 80) / T)), ty1 = Math.min(ROWS - 1, Math.ceil((camY + VY1() / zm + 80) / T));
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { // only on-screen tiles
      const c = grid[ty][tx];
      if (lie && c === 'F' && !crumbles.has(ty * COLS + tx) && Math.abs((tx + 0.5) * T - hx) < 170 && Math.abs((ty + 0.5) * T - hy) < 130) drawLie(tx * T, ty * T);
      if (c === '~') drawLava(tx, ty); else if (c === 'w') drawWindow(tx, ty); else if (c === 'j') drawWings(tx, ty);
      if (c === 'S') drawSpring(tx, ty);
      else if (c === '[' || c === ']') drawBelt(tx, ty, c === ']' ? 1 : -1);
      else if ((c === 'C' || c === 'F') && crumbles.has(ty * COLS + tx)) drawBreaking(tx, ty, crumbles.get(ty * COLS + tx));
    }
    flushLava();
    drawHazards();
    for (const h of hazards) if (h.r || h.type === 'drop') drawWarn(h.bx, h.by, h.r || 14, h.warn, h.fear);
    for (const sp of spikes) {
      const a = spikeAnim.get(sp.y * COLS + sp.x), rise = a === undefined ? 1 : clamp((clock - a) / 0.09, 0, 1);
      if (sp.c === '^') ctx.drawImage(spikeSprite, sp.x * T, sp.y * T + (1 - rise) * 26, T, T);
      else { ctx.save(); ctx.translate(sp.x * T, sp.y * T + T); ctx.scale(1, -1); ctx.drawImage(spikeSprite, 0, (1 - rise) * 26, T, T); ctx.restore(); }
    }
    if (li >= 0 && deathMarks.has(li)) { ctx.font = `700 16px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = 0.28; for (const m of deathMarks.get(li)) drawSkull(m.x, m.y, 15, '#f4f1ea', 'rgba(0,0,0,0.6)'); ctx.globalAlpha = 1; }
    for (const m of movers) drawMover(m);
    for (const d of debris) drawDebris(d);
    for (const b of blocks) {
      const jx = b.st === 'wait' ? (Math.random() - 0.5) * 6 : 0;
      if (b.kind === 'narr') drawBubble(b.x + jx, b.y, b.w, b.h); else if (b.kind === 'crate') { rr(ctx, b.x, b.y, b.w, b.h, 6); paint(ctx, '#d39a55', 3); rr(ctx, b.x + 6, b.y + 6, b.w - 12, b.h - 12, 3); paint(ctx, '#e8b877', 2); ctx.strokeStyle = OL; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(b.x + 6, b.y + 6); ctx.lineTo(b.x + b.w - 6, b.y + b.h - 6); ctx.moveTo(b.x + b.w - 6, b.y + 6); ctx.lineTo(b.x + 6, b.y + b.h - 6); ctx.stroke(); } else drawPopup(b, jx);
    }
    for (const c of crushers) drawCrusher(c);
    for (const q of portals) if (!q.dead) drawPortal(q);
    const gp = ghostPos();
    if (gp && state === 'play') drawGhost(gp.x + p.w / 2, gp.y + p.h / 2);
    if (state === 'play') {
      const ia = renderAlpha, ix = p.px === undefined ? p.x : lerp(p.px, p.x, ia), iy = p.py === undefined ? p.y : lerp(p.py, p.y, ia);
      if (spawnFx.a !== attemptStart) spawnFx = { a: attemptStart, x: ix + p.w / 2, y: iy + p.h / 2 };
      const born = clamp((clock - attemptStart) / 0.42, 0, 1); // the first moments of an attempt: a portal drops you and shuts
      if (born < 1) drawVortex(spawnFx.x, spawnFx.y - 8, 1 - born * born);
      drawTrail(); if (hyperT > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55; ctx.drawImage(popGlow('#b8ff2e'), ix + p.w / 2 - 44, iy + p.h / 2 - 50, 88, 88); ctx.restore(); } drawPlayer(ix + p.w / 2, iy + p.h / 2, born < 1 ? 0.35 + 0.65 * (1 - (1 - born) * (1 - born)) : 1, born < 1 ? (1 - born) * -5 : 0);
      if (powK === 'chilli') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(popGlow('#ff6a3d'), ix + p.w / 2 - 40, iy + p.h / 2 - 46, 80, 80); ctx.restore(); }
      if (powK && powK !== 'moon') { const P = POW[powK], im = P.art ? worldArt(P.art) : null; if (im) { const f = p.face || 1, cx2 = ix + p.w / 2, cy2 = iy + p.h / 2;
        if (powK === 'headset') { const ww = 20, hh = ww * im.height / im.width, b = Math.sin(clock * 4) * 2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4; ctx.drawImage(popGlow('#3ee8ff'), cx2 - 18, iy - 58 + b, 36, 36); ctx.restore(); ctx.drawImage(im, cx2 - ww / 2, iy - 50 + b, ww, hh); } // a small icon floating over his head
        else { const hh = powK === 'chilli' ? 12 : 22, ww = Math.min(hh * im.width / im.height, 22), bob = Math.sin(clock * 9) * 1.2; ctx.save(); ctx.translate(cx2 + f * 13, cy2 - 3 + bob); if (f < 0) ctx.scale(-1, 1); ctx.rotate(powK === 'chilli' ? -0.5 : 0.12); ctx.drawImage(im, -ww / 2, -hh / 2, ww, hh); ctx.restore(); } } } // in his hand
      if (clock - alertT < 0.45) { const u = clock - alertT, k2 = Math.min(1, u / 0.06), x = ix + p.w / 2, y = iy - 36; ctx.save(); ctx.translate(x, y); ctx.scale(k2, k2); ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fillStyle = '#e0312f'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.font = `900 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('!', 0, 1); ctx.restore(); } // the alert
      if (moonT > 0) { ctx.save(); ctx.beginPath(); ctx.arc(ix + p.w / 2, iy - 8, 15, 0, Math.PI * 2); ctx.fillStyle = 'rgba(190,215,255,0.16)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(230,240,255,0.7)'; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(ix + p.w / 2 - 9, iy - 17, 4, 3); ctx.restore(); } // an astronaut bubble on his head
      if (dizzyT > 0) { ctx.save(); ctx.font = `900 15px ${FONT}`; ctx.fillStyle = '#ffe14d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for (let q = 0; q < 3; q++) { const a = clock * 6 + q * 2.1; ctx.fillText('★', ix + p.w / 2 + Math.cos(a) * 17, iy - 12 + Math.sin(a) * 5); } ctx.restore(); } // dizzy stars
      if (inverted && state === 'play') { // controls flipped: a ⇄ tag rides above the hero (below it on the ceiling)
        const ty = grav < 0 ? iy + p.h + 26 : iy - 30, pu = 1 + Math.sin(clock * 8) * 0.08; ctx.save(); ctx.translate(ix + p.w / 2, ty); ctx.scale(pu, pu);
        rr(ctx, -17, -11, 34, 22, 11); ctx.fillStyle = 'rgba(178,107,255,0.92)'; ctx.fill(); ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('⇄', 0, 1);
        if (invT > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + (invT / invMax) * Math.PI * 2); ctx.stroke(); }
        ctx.restore();
      }
      if (shieldT > 0) { // GOAT shield: a gold bubble that thins out as it runs down
        const cx = p.x + p.w / 2, cy = p.y + p.h / 2 - 6, r = 34 + Math.sin(clock * 18) * 2, a = Math.min(1, shieldT / 0.3);
        ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowGold, cx - 60, cy - 60, 120, 120); ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = 'rgba(255,230,140,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r - 5, clock * 4, clock * 4 + 1.2); ctx.stroke(); ctx.restore();
      }
    }
    else if (state === 'win') {
      const e = ease(Math.min(1, stateT / 0.5)), fx = winQ.x, fy = winQ.y;
      if (!(li >= 0 && L.outro === 'end')) { // the portal takes him: a tightening spiral, spinning, shrinking to nothing
        const g = e * e, an = e * 9, rad = (1 - e) * 20, sx2 = lerp(winFrom.x, fx, g) + Math.cos(an) * rad, sy2 = lerp(winFrom.y, fy - 14, g) + Math.sin(an) * rad * 0.6;
        drawPlayer(sx2, sy2, 1 - g * 0.96, g * 11);
        ctx.strokeStyle = `rgba(178,107,255,${0.9 * (1 - e)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(fx, fy - 14, 21 + e * 40, 33 + e * 52, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
      ctx.globalAlpha = 1 - e * e; drawPlayer(lerp(winFrom.x, fx, e), lerp(winFrom.y, fy, e), 1 - e * 0.25, 0); ctx.globalAlpha = 1;
      const fl = Math.sin(Math.min(1, stateT / 0.7) * Math.PI);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9 * fl; ctx.drawImage(glowGold, fx - 120, fy - 140, 240, 240);
      const beam = ctx.createLinearGradient(fx, fy - 40, fx, fy + 20); beam.addColorStop(0, 'rgba(255,240,200,0)'); beam.addColorStop(1, 'rgba(255,240,200,0.55)');
      ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(fx - 15, fy - 32); ctx.lineTo(fx + 15, fy - 32); ctx.lineTo(fx + 70, fy + 20); ctx.lineTo(fx - 70, fy + 20); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    }
    drawParts();
    if (riser) drawRiser();
    if (laser) drawLaser();
    if (darkT > 0) {
      const px = p.x + p.w / 2, py = p.y + p.h / 2, g = ctx.createRadialGradient(px, py, 80, px, py, 190);
      g.addColorStop(0, 'rgba(5,2,15,0)'); g.addColorStop(1, 'rgba(5,2,15,0.985)');
      ctx.fillStyle = g; ctx.fillRect(camX + VX0() / zm, camY + VY0() / zm, (VX1() - VX0()) / zm, (VY1() - VY0()) / zm); // the whole visible world, phone edges included
    }
    drawBullets();
    if (charmT > 0 && state === 'play') { // Rizz CHARM: a heart ring around the hero empties while the traps hesitate
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2 - 6, f = charmT / charmMax;
      ctx.save(); ctx.strokeStyle = 'rgba(255,95,162,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 30, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ff5fa2'; ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♥ ' + charmT.toFixed(1) + 's', cx, cy - 42); ctx.restore();
    }
    drawTexts();
    ctx.restore(); // back to screen space
  }
  function drawWorldScreen() {
    if ((LW > W || LH > H) && state === 'play' && !fpOn()) { // the level continues: chevrons on the edge the exit is beyond
      // only when no door is on screen: point at the nearest off-screen one (fakes included, the cue never reveals which is real)
      const live = portals.filter(q => !q.dead), onScreen = live.some(q => (q.x - camX) * zm >= 0 && (q.x - camX) * zm <= W && (q.y - camY) * zm >= 0 && (q.y - camY) * zm <= H);
      const hx = p.x + p.w / 2, hy = p.y + p.h / 2, q = onScreen ? null : live.sort((a, b) => Math.hypot(a.x - hx, a.y - hy) - Math.hypot(b.x - hx, b.y - hy))[0] || null;
      if (q) {
        const sx = (q.x - camX) * zm, sy = (q.y - camY) * zm, off = true;
        if (off) {
          const dx = sx < 0 ? -1 : sx > W ? 1 : 0, dy = sy < 0 ? -1 : sy > H ? 1 : 0, ang = Math.atan2(dy, dx), pulse = 0.5 + 0.5 * Math.sin(clock * 5);
          const ex = clamp(sx, 70, W - 70), ey = clamp(sy, 110, H - 110);
          ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang); ctx.globalAlpha = 0.45 + pulse * 0.45;
          for (let i = 0; i < 3; i++) { const o = i * 14 + pulse * 6; ctx.strokeStyle = i ? 'rgba(242,196,0,0.7)' : '#f2c400'; ctx.lineWidth = 4 - i; ctx.beginPath(); ctx.moveTo(o - 10, -14); ctx.lineTo(o + 2, 0); ctx.lineTo(o - 10, 14); ctx.stroke(); }
          ctx.rotate(-ang); ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#f2c400'; ctx.fillText('CONTINUES', 0, dy ? (dy < 0 ? 34 : -30) : 32); ctx.restore();
        }
      }
    }
    if (!narr.hidden && state !== 'load') { // the box docks top or bottom (see update) and fades when the hero is behind it
      const b = narrBox(), up = 1 - clamp(dock, 0, 1), room = 1076 - hudR, fit = Math.min(1, room / b.w), sc = (1 - (touchMode ? 0.38 : 0.12) * (1 - up)) * (1 - (1 - fit) * up), bcx = W / 2 + (clamp(W / 2, hudR + b.w * sc / 2, 1076 - b.w * sc / 2) - W / 2) * up, bh = b.h * sc, ty = 14 + (H - 28 - bh) * dock;
      const inBox = (x, y, m) => Math.abs((x - camX) * zm - bcx) < b.w * sc / 2 + m && (y - camY) * zm > ty - m && (y - camY) * zm < ty + bh + m;
      const behind = state === 'play' && (inBox(p.x + p.w / 2, p.y + p.h / 2, 28) || hazards.some(h => (h.r && h.type !== 'boss' && inBox(h.bx, h.by, h.r + 6)) || (h.type === 'drop' && h.st === 1 && inBox((h.x + 0.5) * T, h.py, 22))) || bullets.some(q => inBox(q.x, q.y, 12))); // only what moves and kills
      narrA += ((behind ? 0.25 : 1) - narrA) * 0.18;
      const men = skin === 'menace' && state === 'play', hsx = (p.x + p.w / 2 - camX) * zm, hsy = (p.y + p.h / 2 - camY) * zm, near = men && Math.abs(hsx - bcx) < b.w * sc / 2 + 170 && hsy > ty - 170 && hsy < ty + bh + 170;
      if (near && menHide < 0.2) chatEvent('sweat');
      menHide += ((near ? 1 : 0) - menHide) * 0.14; // Menace: the narrator ducks behind the screen edge when you come close
      const top = dock < 0.5, hideY = (bh + 18) * 0.8 * menHide * (top ? -1 : 1), jit = men ? Math.sin(clock * 70) * (0.8 + 2.2 * menHide) : 0;
      ctx.save(); ctx.globalAlpha = narrA; ctx.translate(bcx + jit, ty + hideY); ctx.rotate(clamp(dockV * 0.012, -0.07, 0.07)); ctx.scale(sc, sc); drawBubble(-b.w / 2, 0, b.w, b.h);
      if (men) { // a tiny voice from behind the screen edge
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                if (menHide > 0.4) { ctx.globalAlpha = clamp((menHide - 0.4) / 0.4, 0, 1); ctx.font = `italic 800 22px ${FONT}`; ctx.fillStyle = '#9fd8ff'; ctx.fillText(['eep.', 'nope.', 'pls no.', 'hi. bye.'][Math.floor(clock / 2.5) % 4], 0, top ? b.h + 22 : -22); }
      }
      ctx.restore();
    }
    { const hy = (p.y + p.h / 2 - camY) * zm; hudA += ((state === 'play' && hy < 120 ? 0.28 : 1) - hudA) * 0.15; }
    ctx.save(); ctx.globalAlpha = hudA; drawHud(); ctx.restore(); drawCard(); drawFake();
  }

  // Animated stick figure. The collision box is p.w×p.h; the figure fills it (head at the top, feet at the bottom).
  // pose: derived from the sim (running, jumping, falling, wall sliding, idle) so no animation state is stored.
  // Menace's devil tail, subtle: a long thin whip in near-black crimson that sweeps low behind him and flicks up at the end,
  // a wave running down it (secondary motion that lags the body), a sharp arrowhead tip with a faint ember glow while TERROR
  // is armed. Spent: grey, hanging limp, no glow. Points live in a reused buffer (no garbage per frame).
  const TAILN = 14, tailP = new Float32Array((TAILN + 1) * 2); let tailRun = 0, tailLift = 0;
  function drawTail(face, hipY, sc, lw, ready, inPlay) {
    const runT = inPlay ? clamp(Math.abs(p.vx) / 330, 0, 1) : 0, liftT = inPlay && !p.onGround ? clamp(p.vy * grav / 700, -1, 1) : 0;
    tailRun += (runT - tailRun) * 0.1; tailLift += (liftT - tailLift) * 0.08; // it follows the body a beat late
    const b = -face, r = tailRun, l = tailLift, ph = clock * (ready ? 2.4 : 1.2), amp = ready ? 1 : 0.35;
    const x0 = b * 1.2 * sc, y0 = hipY + 0.8 * sc;
    const x1 = b * (5 + r) * sc, y1 = hipY + (ready ? 6.5 - r * 2 : 9) * sc;
    const x2 = b * (10 + r * 3) * sc, y2 = hipY + (ready ? 6 - r * 3 - l * 2 + Math.sin(ph) * 0.9 * amp : 10.5) * sc;
    const x3 = b * (14.5 + r * 3) * sc, y3 = hipY + (ready ? 1.2 - r * 2 - l * 5 + Math.sin(ph - 1) * 2.2 * amp : 10.2) * sc; // the flick
    for (let k = 0; k <= TAILN; k++) { const t = k / TAILN, u = 1 - t; tailP[k * 2] = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3; tailP[k * 2 + 1] = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3; }
    const width = t => (0.3 - 0.24 * t) * lw, col = ready ? '#4a070c' : '#3a3537';
    ctx.beginPath();
    for (let k = 0; k <= TAILN; k++) { const a = Math.min(k, TAILN - 1), dx = tailP[a * 2 + 2] - tailP[a * 2], dy = tailP[a * 2 + 3] - tailP[a * 2 + 1], d = Math.hypot(dx, dy) || 1, wd = width(k / TAILN); const px = tailP[k * 2] - dy / d * wd, py = tailP[k * 2 + 1] + dx / d * wd; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    for (let k = TAILN; k >= 0; k--) { const a = Math.min(k, TAILN - 1), dx = tailP[a * 2 + 2] - tailP[a * 2], dy = tailP[a * 2 + 3] - tailP[a * 2 + 1], d = Math.hypot(dx, dy) || 1, wd = width(k / TAILN); ctx.lineTo(tailP[k * 2] + dy / d * wd, tailP[k * 2 + 1] - dx / d * wd); }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    if (ready) { ctx.strokeStyle = 'rgba(255,70,60,0.32)'; ctx.lineWidth = 0.4 * sc; ctx.beginPath(); for (let k = 2; k < TAILN; k++) k > 2 ? ctx.lineTo(tailP[k * 2], tailP[k * 2 + 1] - 0.2 * sc) : ctx.moveTo(tailP[k * 2], tailP[k * 2 + 1] - 0.2 * sc); ctx.stroke(); } // a thin sheen on top
    const ang = Math.atan2(y3 - tailP[(TAILN - 1) * 2 + 1], x3 - tailP[(TAILN - 1) * 2]), s2 = sc * 0.9;
    if (ready) { const a0 = ctx.globalAlpha; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * (0.35 + 0.15 * Math.sin(clock * 5)); ctx.drawImage(glowRed, x3 + Math.cos(ang) * 1.6 * s2 - 7 * sc, y3 + Math.sin(ang) * 1.6 * s2 - 7 * sc, 14 * sc, 14 * sc); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a0; } // a faint ember at the tip
    ctx.save(); ctx.translate(x3, y3); ctx.rotate(ang); // the arrowhead: sharp, notched
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0.8 * s2, 0); ctx.lineTo(-0.2 * s2, -1.9 * s2); ctx.lineTo(3.6 * s2, 0); ctx.lineTo(-0.2 * s2, 1.9 * s2); ctx.closePath(); ctx.fill();
    if (ready) { ctx.strokeStyle = 'rgba(255,80,60,0.55)'; ctx.lineWidth = 0.35 * sc; ctx.beginPath(); ctx.moveTo(-0.2 * s2, -1.9 * s2); ctx.lineTo(3.6 * s2, 0); ctx.stroke(); }
    ctx.restore(); ctx.lineWidth = lw;
  }
  // Painted heads (tex/paint/head_<skin>.webp): hair and hoods only, the face stays live. [x, y] is the face circle's centre in the file,
  // where its radius is 60. Set HEADS to null for the drawn heads.
  const HEADS = { classic: [81.1, 98], npc: [75.7, 96.7], ohio: [84.4, 106.6], sigma: [71.6, 93.1], delulu: [88.4, 88.7], grass: [93.2, 109.4], rizz: [88.2, 104.9], ghost: [87.8, 92.9], goat: [90.6, 107.5], menace: [86.5, 118.1] };
  const SKIN_ID = new Map(Object.entries(SKINS).map(([k, v]) => [v, k]));
  function headArt(sk) {
    const id = SKIN_ID.get(sk), at = HEADS && HEADS[id], im = at && painted('head_' + id); if (!im) return null;
    if (!im.ink) { // the same dark outline the body wears: the silhouette in ink, spread 7 px each way, behind the picture
      const w = im.naturalWidth + 20, h = im.naturalHeight + 20, t = mk(w, h), tx = t.getContext('2d'), c = mk(w, h), cx = c.getContext('2d');
      tx.drawImage(im, 10, 10); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = OL; tx.fillRect(0, 0, w, h);
      for (let k = 0; k < 16; k++) cx.drawImage(t, Math.cos(k * Math.PI / 8) * 7, Math.sin(k * Math.PI / 8) * 7);
      cx.drawImage(im, 10, 10); im.ink = c; im.at = at;
    }
    return im;
  }
  let idleAt = 0, poseNow = null, poseT = 0, poseFace = 0; // how long he has stood still; the joint angles he is showing
  function drawPlayer(cx, cy, sc, rot, sk = SKINS[skin], pose) {
    if (sc <= 0.02) return;
    const inPlay = pose === undefined, inkC = sk.limb || sk.head; // limbs in the skin's light colour, outlined dark: they read on any wall
    const moving = inPlay ? Math.abs(p.vx) > 30 : pose === 'walk', air = inPlay ? !p.onGround : false;
    const vy = inPlay ? p.vy * grav : 0, wall = inPlay && air ? wallSide(0) : 0, face = inPlay ? p.face : 1;
    sc *= 1.87; // drawn ~1.2 tiles tall over a forgiving 26px hit box (feet stay on the box bottom); physics never reads this
    const h = p.h * sc, foot = p.h / 2, headR = 4.8 * sc, lw = 2.5 * sc; // one tile tall, limbs thick enough to read on a 6" phone
    const t = clock * (moving ? 11 : 2.2);
    ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot); if (inPlay && grav < 0) ctx.scale(1, -1);
    if (sk.glitch && Math.sin(clock * 9.3) > 0.9) { ctx.translate((Math.random() - 0.5) * 7, 0); ctx.scale(1 + (Math.random() - 0.5) * 0.12, 1); }
    if (inPlay) ctx.scale(p.sx, p.sy);
    if (inPlay && dizzyT > 0) ctx.rotate(Math.sin(clock * 7) * 0.28 * Math.min(1, dizzyT)); // dizzy: he sways like it is 3 AM
    if (inPlay && hyperT > 0) { ctx.translate((Math.random() - 0.5) * 2.5, 0); ctx.scale(0.88, 1.22); } // HYPER: legs for days, and a buzz
    if (inPlay && powK === 'chai') ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2); // chai: the shakes
    if (inPlay && powK === 'shake') ctx.scale(1.32, 1.08); // protein shake: built like a fridge
    if (inPlay && tallT > 0) { const k2 = 1 + clamp(tallT / 0.15, 0, 1) * clamp((tallMax - tallT) / 0.15, 0, 1); ctx.translate(0, p.h / 2); ctx.scale(1 - 0.1 * (k2 - 1), k2); ctx.translate(0, -p.h / 2); }
    if (inPlay && p.onGround) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(0, foot + 1, 10 * sc, 2.5 * sc, 0, 0, Math.PI * 2); ctx.fill(); }
    if (inPlay) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.3; ctx.drawImage(haloDark, -h * 0.8, foot - h * 1.3, h * 1.6, h * 1.6); ctx.globalAlpha = a0; } // a soft shade behind him: he reads on the brightest sky
    if (sk.spirit) { ctx.globalAlpha *= 0.8; ctx.translate(0, (-1.2 + Math.sin(clock * 3) * 0.9) * sc); } // a ghost: you can see through him, and his feet do not quite touch
    if (sk.glow) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(GLOWS[sk.glow](), -40 * sc, -40 * sc, 80 * sc, 80 * sc); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    // joints (y grows downward), laid out from the figure's top: head, neck, shoulders, hips, feet on the box bottom
    const top = foot - h, headY = top + headR, shY = top + 2 * headR + 0.6 * sc, hipY = shY + (foot - shY) * 0.45;
    // two-segment limbs: [thigh, shin] and [upper arm, forearm] angles from straight down, positive = forward (facing)
    let L1, L2, A1, A2, lean = 0, bob = 0;
    const s = Math.sin(t), s2 = Math.sin(t + Math.PI), speedK = inPlay ? Math.min(1, Math.abs(p.vx) / 330) : 0;
    const want = inPlay ? ((input.r ? 1 : 0) - (input.l ? 1 : 0)) * (inverted ? -1 : 1) : 0;
    const skid = inPlay && p.onGround && Math.abs(p.vx) > 120 && want === -Math.sign(p.vx);
    if (wall) { lean = -wall * 0.1; L1 = [0.45, -0.9]; L2 = [0.15, -0.5]; A1 = [1.5, 0.2]; A2 = [-0.3, 0.9]; }
    else if (air) { const up = clamp(-vy / 900, -1, 1); lean = face * 0.1; L1 = [0.7 + up * 0.3, -1.2]; L2 = [-0.35 + up * 0.2, -0.4]; A1 = [Math.PI - 0.5 + (up < 0 ? Math.sin(clock * 18) * 0.25 : 0), 0.3]; A2 = [-(Math.PI - 0.9), -0.3]; }
    else if (skid) { lean = -face * 0.32; L1 = [0.95, -0.25]; L2 = [-0.55, -0.1]; A1 = [-0.9, 0.5]; A2 = [0.7, 0.6]; }
    else if (moving) {
      const amp = 0.35 + 0.5 * speedK; lean = face * 0.22 * speedK; bob = -Math.abs(Math.sin(t)) * 1.4 * sc * speedK;
      L1 = [amp * s, -1.15 * Math.max(0, Math.sin(t - 0.9))]; L2 = [amp * s2, -1.15 * Math.max(0, Math.sin(t + Math.PI - 0.9))]; A1 = [-amp * s, 0.9]; A2 = [-amp * s2, 0.9];
    }
    else {
      const b = Math.sin(t) * 0.04; L1 = [0.1 + b, -0.05]; L2 = [-0.1 - b, -0.05]; A1 = [0.18 + b, 0.55]; A2 = [-0.18 - b, 0.55];
      if (inPlay) {
        if (!idleAt) idleAt = clock;
        const under = q => solid(Math.floor(q / T), Math.floor((p.y + p.h + 2) / T)); // the same test the floor uses: a fake floor is a floor until it breaks, so this never gives one away
        const edge = grav > 0 && !under(p.x + p.w / 2) ? (under(p.x + 1) ? 1 : under(p.x + p.w - 1) ? -1 : 0) : 0;
        if (edge) { const w = Math.sin(clock * 13); lean = -edge * (0.1 + 0.06 * w); A1 = [1.9 + w * 0.7, 0.3]; A2 = [w * 0.7 - 1.9, -0.3]; L2 = [-0.28, -0.1]; } // half over a pit: arms out, rocking back
        else if (state === 'play' && clock - idleAt > 2.4) { // left standing, he is still unc: a hand on the small of his back, and now and then a stretch
          const u = (clock - idleAt - 2.4) % 6, st = u > 3 && u < 4.6 ? Math.sin((u - 3) / 1.6 * Math.PI) : 0;
          lean = -face * (0.03 + 0.09 * st); A2 = [-0.85, 1.55]; A1 = [0.18 + b - 0.9 * st, 0.55 + 0.9 * st]; L1 = [0.16 + 0.08 * st, -0.05];
        }
      }
    }
    if (inPlay) { // joints glide into their next pose instead of popping to it (drawing only: hit boxes never read this)
      if (wall || air || skid || moving) idleAt = 0;
      const to = [...L1, ...L2, ...A1, ...A2, lean], dt = clock - poseT;
      if (!poseNow || dt < 0 || dt > 0.25 || poseFace !== face) poseNow = to; else if (dt > 0) { const g = 1 - Math.exp(-dt * (moving && !air ? 60 : 26)); poseNow = poseNow.map((v, i) => v + (to[i] - v) * g); }
      poseT = clock; poseFace = face; const q = poseNow; L1 = [q[0], q[1]]; L2 = [q[2], q[3]]; A1 = [q[4], q[5]]; A2 = [q[6], q[7]]; lean = q[8];
    }
    ctx.rotate(lean); ctx.translate(0, bob);
    const lt = inPlay ? theme() : null, la = lt ? Math.atan2(lt.light[1] * H - (cy - camY) * zm, lt.light[0] * W - (cx - camX) * zm) * (grav < 0 ? -1 : 1) - lean - (rot || 0) : -2.3; // where the world's light is, seen from him
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = inkC;
    if (sk.fx === 'menace') { drawTail(face, hipY, sc, lw, !inPlay || lives > 0, inPlay); ctx.strokeStyle = inkC; } // behind the body, so it is drawn first
    const limb = (x0, y0, l1, l2, [a1, a2], dir) => {
      const kx = x0 + Math.sin(a1) * l1 * dir, ky = y0 + Math.cos(a1) * l1, fx = kx + Math.sin(a1 + a2) * l2 * dir, fy = ky + Math.cos(a1 + a2) * l2;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    };
    const legLen = foot - hipY, thigh = legLen * 0.52, shin = legLen * 0.52, upper = (hipY - shY) * 0.78, fore = (hipY - shY) * 0.72;
    if (sk.pop) { // the sticker edge (v2.46): a neon band in the skin's own colour outside the dark outline, so every skin reads on every world
      const pw = 1 + 0.07 * Math.sin(clock * 6), wide = sk.hoodie || sk.suit || sk.hood;
      if (inPlay && !sk.glow) { ctx.globalCompositeOperation = 'lighter'; const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.32; ctx.drawImage(popGlow(sk.pop), -34 * sc, foot - h * 0.5 - 34 * sc, 68 * sc, 68 * sc); ctx.globalAlpha = a0; ctx.globalCompositeOperation = 'source-over'; }
      ctx.strokeStyle = sk.pop; ctx.lineWidth = lw * 3.3 * pw;
      limb(0, hipY, thigh, shin, L2, face); limb(0, shY, upper, fore, A2, face); limb(0, hipY, thigh, shin, L1, face); limb(0, shY, upper, fore, A1, face);
      ctx.lineWidth = lw * (wide ? 4 : 3.3) * pw; ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(0, hipY); ctx.stroke();
      ctx.fillStyle = sk.pop; ctx.beginPath(); ctx.arc(0, headY, headR + lw * 1.2 * pw, 0, Math.PI * 2); ctx.fill();
    }
    // the outline: a dark, wider pass under every limb
    ctx.strokeStyle = OL; ctx.lineWidth = lw * 2;
    limb(0, hipY, thigh, shin, L2, face); limb(0, shY, upper, fore, A2, face); limb(0, hipY, thigh, shin, L1, face); limb(0, shY, upper, fore, A1, face);
    ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(0, hipY); ctx.stroke(); 
    ctx.lineWidth = lw;
    // far limbs slightly darker for depth
    ctx.strokeStyle = inPlay ? mixRgb(hexRgb(inkC).map(v => v * 0.82), hexRgb(theme().haze), 0.28) : shade(inkC, -0.22); limb(0, hipY, thigh, shin, L2, face); limb(0, shY, upper, fore, A2, face); ctx.strokeStyle = inkC; // the far side is in the world's shade
    // torso (+ hoodie / suit fill)
    const cloth = sk.hoodie || sk.suit || sk.hood;
    if (cloth) {
      // garment: shoulders wider than the hem, lit from the top-left
      const gg = ctx.createLinearGradient(-3.4 * sc, shY, 3.4 * sc, hipY); gg.addColorStop(0, cloth); gg.addColorStop(1, shade(cloth, -0.35));
      ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(-3.4 * sc, shY + 0.6 * sc); ctx.quadraticCurveTo(0, shY - 1.2 * sc, 3.4 * sc, shY + 0.6 * sc);
      ctx.lineTo(2.7 * sc, hipY + 1 * sc); ctx.quadraticCurveTo(0, hipY + 1.6 * sc, -2.7 * sc, hipY + 1 * sc); ctx.closePath(); ctx.fill();
      if (sk.suit) {
        ctx.fillStyle = '#f1f1f1'; ctx.beginPath(); ctx.moveTo(-1.3 * sc, shY); ctx.lineTo(1.3 * sc, shY); ctx.lineTo(0, shY + 3.2 * sc); ctx.fill(); // shirt
        ctx.fillStyle = '#8a1020'; ctx.beginPath(); ctx.moveTo(-0.5 * sc, shY + 0.5 * sc); ctx.lineTo(0.5 * sc, shY + 0.5 * sc); ctx.lineTo(0.35 * sc, shY + 4.6 * sc); ctx.lineTo(0, shY + 5.4 * sc); ctx.lineTo(-0.35 * sc, shY + 4.6 * sc); ctx.fill(); // tie
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 0.5 * sc; ctx.beginPath(); ctx.moveTo(-1.3 * sc, shY); ctx.lineTo(-0.2 * sc, shY + 5 * sc); ctx.moveTo(1.3 * sc, shY); ctx.lineTo(0.2 * sc, shY + 5 * sc); ctx.stroke(); // lapels
      } else {
        ctx.fillStyle = shade(cloth, -0.25); rr(ctx, -1.9 * sc, hipY - 2.6 * sc, 3.8 * sc, 2 * sc, 0.8 * sc); ctx.fill(); // front pocket
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 0.45 * sc; ctx.beginPath(); ctx.moveTo(-0.8 * sc, shY + 0.3 * sc); ctx.lineTo(-0.9 * sc, shY + 2.8 * sc); ctx.moveTo(0.8 * sc, shY + 0.3 * sc); ctx.lineTo(0.9 * sc, shY + 2.4 * sc); ctx.stroke(); // drawstrings
      }
      ctx.strokeStyle = inkC;
    }
    if (!cloth) { ctx.lineWidth = lw * 1.5; ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(0, hipY); ctx.stroke(); }
    ctx.lineWidth = lw;
    limb(0, hipY, thigh, shin, L1, face); limb(0, shY, upper, fore, A1, face);
    if (sk.embers) for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(255,${120 + i * 40},40,${0.5 + 0.4 * Math.sin(clock * 7 + i)})`; ctx.fillRect(-4 * sc + i * 4 * sc, shY - (clock * 30 + i * 9) % 14 * sc, 2 * sc, 2 * sc); }
    // neck + head (+ hood/hair cap on the back)
    ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(0, headY + headR - 1); ctx.stroke();
    if (sk.scarf) { // his own colour, worn nowhere else on screen: a band at the neck and a tail that trails behind and lifts as he runs
      const b = -face, fl = Math.sin(clock * 9) * (moving || air ? 1 : 0.3) * sc, lift = (speedK * 2.2 + (air ? 1.2 : 0)) * sc;
      ctx.beginPath(); ctx.moveTo(b * 0.8 * sc, shY - 0.6 * sc); ctx.lineTo(b * 7.4 * sc, shY + 1.2 * sc - lift + fl); ctx.lineTo(b * 6.2 * sc, shY + 3.6 * sc - lift + fl * 0.6); ctx.closePath(); paint(ctx, sk.scarf, 0.75 * sc);
      rr(ctx, -2.3 * sc, shY - 1.5 * sc, 4.6 * sc, 2.2 * sc, 1 * sc); paint(ctx, sk.scarf, 0.75 * sc); ctx.strokeStyle = inkC; ctx.lineWidth = lw;
    }
    const ha = headArt(sk);
    if (ha) {
      const q = headR / 60; ctx.save(); ctx.translate(0, headY); ctx.scale(face * q, q); ctx.drawImage(ha.ink, -ha.at[0] - 10, -ha.at[1] - 10); ctx.restore();
      const hs = ctx.createRadialGradient(Math.cos(la) * headR * 0.6, headY + Math.sin(la) * headR * 0.6, headR * 0.1, 0, headY, headR * 1.05); hs.addColorStop(0, 'rgba(255,255,255,0.2)'); hs.addColorStop(0.55, 'rgba(255,255,255,0)'); hs.addColorStop(1, 'rgba(0,0,0,0.12)');
      ctx.fillStyle = hs; ctx.beginPath(); ctx.arc(0, headY, headR, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = inkC;
    } else {
      if (sk.hood) { ctx.fillStyle = sk.hood; ctx.beginPath(); ctx.arc(0, headY, headR + 1.4 * sc, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = sk.head; ctx.beginPath(); ctx.arc(0, headY, headR, 0, Math.PI * 2); ctx.fill();
      const hs = ctx.createRadialGradient(Math.cos(la) * headR * 0.6, headY + Math.sin(la) * headR * 0.6, headR * 0.1, 0, headY, headR * 1.05); hs.addColorStop(0, 'rgba(255,255,255,0.38)'); hs.addColorStop(0.55, 'rgba(255,255,255,0)'); hs.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = hs; ctx.fill(); ctx.lineWidth = 0.85 * sc; ctx.strokeStyle = OL; ctx.stroke();
      if (!sk.hood) { ctx.fillStyle = sk.hoodie || sk.ink; ctx.beginPath(); ctx.arc(0, headY, headR + 0.6, Math.PI + face * 0.2, Math.PI * 2 - face * 0.6, face < 0); ctx.fill(); }
    }
    if (lt) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.85; ctx.strokeStyle = lt.rim; ctx.lineWidth = 0.7 * sc; ctx.beginPath(); ctx.arc(0, headY, headR - 0.45 * sc, la - 0.9, la + 0.9); ctx.stroke(); ctx.globalAlpha = a0; ctx.strokeStyle = inkC; ctx.lineWidth = lw; } // rim light in the world's colour
    if (!sk.blank) {
      const shut = p.blink < 0.12, look = face * 0.3 * headR;
      if (sk.fx === 'menace') { // slit eyes angled down to the nose, a jagged grin
        ctx.strokeStyle = sk.face; ctx.lineCap = 'round'; ctx.lineWidth = 0.17 * headR; ctx.beginPath();
        for (const ex of [-1, 1]) { const x = ex * 0.36 * headR + look; ctx.moveTo(x - ex * 0.2 * headR, headY - (shut ? 0.12 : 0.3) * headR); ctx.lineTo(x + ex * 0.16 * headR, headY - 0.06 * headR); }
        ctx.stroke(); ctx.lineWidth = 0.12 * headR; ctx.lineJoin = 'miter'; ctx.beginPath();
        const my = headY + (air ? 0.36 : 0.3) * headR; for (let q = 0; q <= 6; q++) { const x = look + (q / 6 - 0.5) * 0.84 * headR, y = my + (q % 2 ? 0.1 : -0.04) * headR + Math.abs(q / 6 - 0.5) * -0.16 * headR; q ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke(); ctx.lineJoin = 'round';
      } else {
      const hx0 = p.x + p.w / 2, hy0 = p.y + p.h / 2, scared = inPlay && state === 'play' && (hazards.some(h => (h.r || h.type === 'blast') && h.lethal !== false && h.bx > -900 && Math.abs(h.bx - hx0) < 130 && Math.abs(h.by - hy0) < 130) || crushers.some(c => !c.safe && !c.landed && Math.abs(c.x + c.w / 2 - hx0) < 100) || spikes.some(q => Math.abs((q.x + 0.5) * T - hx0) < 62 && Math.abs((q.y + 0.5) * T - hy0) < 62));
      if (scared) { for (const ex of [-0.4, 0.4]) { ctx.beginPath(); ctx.arc(ex * headR + look, headY - 0.14 * headR, 0.3 * headR, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 0.1 * headR; ctx.strokeStyle = OL; ctx.stroke(); ctx.fillStyle = sk.face; ctx.beginPath(); ctx.arc(ex * headR + look * 1.5, headY - 0.14 * headR, 0.13 * headR, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = sk.face; ctx.beginPath(); ctx.ellipse(look, headY + 0.5 * headR, 0.16 * headR, 0.22 * headR, 0, 0, Math.PI * 2); ctx.fill(); } else {
      ctx.fillStyle = sk.face;
      for (const ex of [-0.36, 0.36]) { if (shut) ctx.fillRect(ex * headR + look - 0.2 * headR, headY - 0.1 * headR, 0.4 * headR, 0.2 * headR); else { ctx.beginPath(); ctx.arc(ex * headR + look, headY - 0.15 * headR, 0.19 * headR, 0, Math.PI * 2); ctx.fill(); } }
      ctx.strokeStyle = sk.face; ctx.lineWidth = 0.19 * headR; ctx.beginPath();
      if (air) ctx.arc(look, headY + 0.42 * headR, 0.25 * headR, 0, Math.PI * 2); else ctx.arc(look, headY + 0.23 * headR, 0.38 * headR, 0.25, Math.PI - 0.25);
      ctx.stroke(); }
      }
      if (sk.fx === 'menace' && (!inPlay || lives > 0)) { const look2 = face * 0.3 * headR, a0 = ctx.globalAlpha; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * (0.5 + 0.15 * Math.sin(clock * 3)); ctx.fillStyle = '#ff2a1a'; for (const ex of [-0.36, 0.36]) { ctx.beginPath(); ctx.arc(ex * headR + look2, headY - 0.15 * headR, 0.17 * headR, 0, Math.PI * 2); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a0; } // TERROR armed: the eyes glow
    }
    const gold = (y0, y1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.45, '#f0c43a'); g.addColorStop(1, '#9a6c0c'); return g; };
    if (sk.acc === 'leaf' && ha) { /* the leaves are in the picture */ }
    else if (sk.acc === 'leaf') { // a sprout on top of his head: a stem and two leaves that nod
      const ty = headY - headR, nod = Math.sin(clock * 4) * 0.25 * sc; ctx.strokeStyle = OL; ctx.lineWidth = 0.6 * sc; ctx.beginPath(); ctx.moveTo(0, ty + 0.4 * sc); ctx.lineTo(0, ty - 2 * sc); ctx.stroke();
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 2 * sc, ty - 2.5 * sc + nod * sd, 2.2 * sc, 1.15 * sc, sd * -0.45, 0, Math.PI * 2); paint(ctx, sd < 0 ? '#7bd04a' : '#5fb53e', 0.5 * sc); }
    }
    else if (sk.acc === 'shades') {
      // two dark lenses on a bridge, following the gaze, with a sliding glint
      const lx = face * 0.3 * headR;
      ctx.fillStyle = '#060608'; ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 0.4 * sc;
      for (const ex of [-2.1, 2.1]) { ctx.beginPath(); ctx.ellipse(ex * sc + lx, headY - 0.9 * sc, 1.7 * sc, 1.25 * sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.fillRect(-0.6 * sc + lx, headY - 1.6 * sc, 1.2 * sc, 0.45 * sc);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; const gl = ((clock * 0.6) % 1.6) - 0.3; ctx.fillRect((-3 + gl * 2.5) * sc + lx, headY - 1.7 * sc, 0.5 * sc, 1.2 * sc);
    }
    else if (sk.acc === 'crown') {
      const top = headY - headR * (ha ? 1.35 : 1); ctx.fillStyle = gold(top - 5 * sc, top + 1); ctx.strokeStyle = '#7a5208'; ctx.lineWidth = 0.4 * sc;
      ctx.beginPath(); ctx.moveTo(-4 * sc, top + 1); ctx.lineTo(-4 * sc, top - 4 * sc); ctx.lineTo(-2 * sc, top - 1.5 * sc); ctx.lineTo(0, top - 5 * sc); ctx.lineTo(2 * sc, top - 1.5 * sc); ctx.lineTo(4 * sc, top - 4 * sc); ctx.lineTo(4 * sc, top + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const [gx, col] of [[-2.4, '#d02040'], [0, '#2c6cf0'], [2.4, '#d02040']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(gx * sc, top - 0.4 * sc, 0.65 * sc, 0, Math.PI * 2); ctx.fill(); }
    }
    else if (sk.acc === 'halo' && inPlay && li >= 0 && lives === 0 && shieldT <= 0) { // used this run: a faint, broken ring
      const hy = headY - headR - 3 * sc; ctx.strokeStyle = 'rgba(255,220,120,0.3)'; ctx.lineWidth = 0.9 * sc; ctx.setLineDash([2 * sc, 2.5 * sc]);
      ctx.beginPath(); ctx.ellipse(0, hy, 6 * sc, 1.8 * sc, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    else if (sk.acc === 'halo') {
      const hy = headY - headR - 3 * sc + Math.sin(clock * 2.4) * 0.6 * sc;
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,220,120,0.35)'; ctx.lineWidth = 3.2 * sc; ctx.beginPath(); ctx.ellipse(0, hy, 6 * sc, 1.8 * sc, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = gold(hy - 2 * sc, hy + 2 * sc); ctx.lineWidth = 1.2 * sc; ctx.beginPath(); ctx.ellipse(0, hy, 6 * sc, 1.8 * sc, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (sk.acc === 'star') { const sx = -headR * 0.75, sy = headY - headR * 0.75, chg = inPlay && li >= 0 && starUsed ? 0.12 : 1; /* the meter: lit while this level's catch is still unspent */ ctx.globalAlpha = 0.3 + 0.7 * chg; ctx.fillStyle = chg >= 1 && inPlay ? `hsl(${(clock * 120) % 360},90%,70%)` : '#ffd84d'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.1 * sc : 2.6 * sc, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
    else if (sk.acc === 'horns') { for (const hs of [-1, 1]) { ctx.fillStyle = '#3a0709'; ctx.beginPath(); ctx.moveTo(hs * headR * 0.42, headY - headR * 0.82); ctx.quadraticCurveTo(hs * headR * 1.18, headY - headR * 1.1, hs * headR * 0.98, headY - headR * 1.95); ctx.quadraticCurveTo(hs * headR * 0.66, headY - headR * 1.25, hs * headR * 0.12, headY - headR * 0.97); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,70,50,0.5)'; ctx.lineWidth = 0.08 * headR; ctx.beginPath(); ctx.moveTo(hs * headR * 0.5, headY - headR * 0.9); ctx.quadraticCurveTo(hs * headR * 1.08, headY - headR * 1.15, hs * headR * 0.98, headY - headR * 1.95); ctx.stroke(); } } // sharp, swept back, a thin red edge
    if (sk.chain) { ctx.strokeStyle = gold(shY, shY + 4 * sc); ctx.lineWidth = 0.7 * sc; ctx.beginPath(); ctx.arc(0, shY - 0.5 * sc, 2.6 * sc, 0.35, Math.PI - 0.35); ctx.stroke(); ctx.fillStyle = '#f0c43a'; ctx.beginPath(); ctx.arc(0, shY + 2.3 * sc, 0.9 * sc, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  // Buttons as physical plates: primary = painted amber steel, secondary = dark brushed steel; both with a drop shadow and screws.
  let pressFx = null; // {x,y,t}: the last tapped button sinks and flashes for a moment
  function button(x, y, w, h, label, fn, primary) {
    const pressed = pressFx && pressFx.x === x && pressFx.y === y && clock - pressFx.t < 0.14;
    ctx.save(); if (pressed) { ctx.translate(x + w / 2, y + h / 2); ctx.scale(0.96, 0.96); ctx.translate(-x - w / 2, -y - h / 2 + 2); }
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, x, y + 6, w, h, 9); ctx.fill(); // flat, like the props: one colour, a darker foot, one hard highlight, a thick dark outline
    rr(ctx, x, y, w, h, 9); ctx.fillStyle = primary ? '#f2c400' : '#3d4350'; ctx.fill();
    ctx.save(); rr(ctx, x, y, w, h, 9); ctx.clip(); ctx.fillStyle = primary ? '#c79f00' : '#2c313b'; ctx.fillRect(x, y + h - Math.max(5, h * 0.16), w, h); ctx.fillStyle = primary ? '#fff3b0' : 'rgba(255,255,255,0.2)'; rr(ctx, x + 9, y + 5, w - 18, 3, 1.5); ctx.fill(); ctx.restore();
    rr(ctx, x, y, w, h, 9); ctx.lineWidth = 3; ctx.strokeStyle = '#15161c'; ctx.stroke();
    let fs = Math.min(phoneUI() ? 28 : 26, h * 0.5); ctx.font = `800 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    while (ctx.measureText(label).width > w - 24 && fs > 11) { fs -= 1; ctx.font = `800 ${fs}px ${FONT}`; } // never spill out of the plate
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; textSk(label, x + w / 2 + 1, y + h / 2 + 2);
    ctx.fillStyle = primary ? '#1a1400' : '#f4f1ea'; textSk(label, x + w / 2, y + h / 2 + 1);
    if (pressed) { rr(ctx, x, y, w, h, 8); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); }
    ctx.restore();
    hits.push({ x, y, w, h, fn });
  }

  function drawAchievements(dt) {
    if (!achQueue.length) return;
    const q = achQueue[0]; q.t += dt; if (q.t > 3 + (q.list.length - 1) * 0.6) { achQueue.shift(); return; }
    const e = q.t < 0.3 ? ease(q.t / 0.3) : q.t > 2.6 ? 1 - ease((q.t - 2.6) / 0.4) : 1, w = 400, h = 72, x = W - 24 - w * e + (1 - e) * 60, y = 96;
    ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(ctx, x + 3, y + 5, w, h, 12); ctx.fill();
    const g = ctx.createLinearGradient(x, y, x + w, y); g.addColorStop(0, '#2a2410'); g.addColorStop(1, '#1a1c23'); ctx.fillStyle = g; rr(ctx, x, y, w, h, 12); ctx.fill(); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.stroke();
    const mg = ctx.createRadialGradient(x + 36 - 5, y + 36 - 6, 2, x + 36, y + 36, 24); mg.addColorStop(0, '#fff1b8'); mg.addColorStop(0.5, '#e5b52e'); mg.addColorStop(1, '#8a6410'); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(x + 36, y + 36, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3f08'; ctx.font = `400 22px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🏆', x + 36, y + 37);
    const many = q.list.length > 1, total = q.list.reduce((n, a) => n + a.aura, 0);
    ctx.textAlign = 'left'; ctx.font = `800 12px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText((many ? `${q.list.length} ACHIEVEMENTS` : 'ACHIEVEMENT') + ' · +' + total + ' AURA', x + 70, y + 20);
    ctx.font = `400 ${many ? 20 : 26}px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(many ? q.list.map(a => a.name.toUpperCase()).join(' · ') : q.a.name.toUpperCase(), x + 70, y + 42, w - 84);
    ctx.font = `600 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.7)'; ctx.fillText(many ? 'see TROPHIES on the title' : q.a.desc, x + 70, y + 60, w - 84);
    ctx.restore();
  }
  let guidePage = 0;
  const GUIDE = [
    ['THE STORY', [
      'You: a 31-year-old millennial. Back pain, rent due, flash game nostalgia.',
      'At 2 AM you tapped an ad for "free flash games, like 2009". Big mistake.',
      'It was a stream. The host: a gen-Z streamer with 3 viewers. Two bots, one mom.',
      'He needs one viral clip: you, dying, in 4K, on loop. So he pulled you into his game.',
      'His tips? Cap. The floor? Cap. The exit sign? Absolutely cap.',
      'Clear all five worlds and he has to end the stream. He has never ended a stream.',
      'Nobody has reached the end of World 5 and said what happens there. Yet.']],
    ['CONTROLS', [
      'Phone: the two left pads run, the big right pad jumps.',
      'Keyboard: ← → or A D to run, Space, W or ↑ to jump, Esc to pause.',
      'Jump: hold for a high jump, tap for a short hop.',
      'Striped walls: jump into them, then jump again to climb.',
      'Springs: hold jump as you land to go highest.']],
    ['THE RULES', [
      'No checkpoints: die past level 1 and the whole world restarts.',
      'Same traps: a level plays the same every time. Your friend gets different ones.',
      'Curveballs: World 5 and the Daily throw one random surprise per attempt.',
      'The narrator: lies. Mostly. Read everything anyway.']],
    ['AURA', [
      'Earn: +3 for a level\'s first clear, +40 for a world\'s first clear, +10 for replays.',
      'Lose: −1 for every death in the campaign and the Daily.',
      'Daily: +10 for the Daily Trap, plus a login bonus that climbs to 40.',
      'Sponsors (optional ads): 2× a world’s aura, +15 in the shop (3 a day), or one save per world.',
      'Debt: under 0 the shop locks until you climb back.',
      'Skins: every one can be earned for free.']],
    ['SKINS', [
      'Classic, NPC, Ohio: looks only.',
      'Sigma: die 5 times on a level and grazes start missing.',
      'Delulu: every 10 deaths, a death on level 3+ only sends you back one level.',
      'Rizz: lasers and acid start later, cannons fire slower.',
      'GOAT: one free hit every world run.',
      'Menace: every trap and projectile 20% slower, and once a run your killer dies of fright.']],
    ['MODES', [
      'Campaign: 5 worlds, 68 levels.',
      'Daily Trap: a new two-screen level every day, the same for everyone.',
      'Chaos ∞: endless rooms, a checkpoint every 5, faster the deeper you go.',
      'Creator: build a level, beat it once, then share its code.',
      'Trophies: 23 of them. Each pays aura once.']],
  ];
  function drawGuide() {
    const [title, items] = GUIDE[guidePage], story = guidePage === 0;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.save(); ctx.font = `400 64px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('HOW IT WORKS', 70, 60); ctx.restore();
    ctx.textAlign = 'right'; ctx.font = `800 18px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText(`${guidePage + 1} / ${GUIDE.length}`, W - 70, 60);
    rr(ctx, 70, 100, W - 140, 500, 16); ctx.fillStyle = 'rgba(16,18,24,0.86)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = `400 42px ${DISPLAY}`; ctx.fillStyle = '#f2c400'; ctx.fillText(title, 110, 150);
    drawNarrCam(W - 200, 116, 86);
    // items: "Lead: text" draws the lead in bold yellow; long items wrap; a clear gap between items
    const x0 = 110, maxW = W - 330, lineH = 32, gap = story ? 14 : 20;
    const laid = items.map(t => { const m = story ? null : t.match(/^([^:]{1,24}): (.*)$/); ctx.font = `600 23px ${FONT}`; const lead = m ? m[1] + ':' : ''; ctx.font = `800 23px ${FONT}`; const lw = lead ? ctx.measureText(lead + ' ').width : 0; ctx.font = `600 23px ${FONT}`; return { lead, lw, lines: wrap(m ? m[2] : t, maxW - lw) }; });
    const total = laid.reduce((a, it) => a + it.lines.length * lineH, 0) + gap * (laid.length - 1);
    let y = Math.max(210, 205 + (370 - total) / 2);
    for (const it of laid) {
      if (!story) { ctx.fillStyle = '#f2c400'; ctx.beginPath(); ctx.arc(x0 - 14, y, 3.5, 0, Math.PI * 2); ctx.fill(); }
      if (it.lead) { ctx.font = `800 23px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(it.lead, x0, y); }
      ctx.font = `600 23px ${FONT}`; ctx.fillStyle = story ? 'rgba(244,241,234,0.92)' : '#f4f1ea';
      it.lines.forEach((l, k) => ctx.fillText(l, x0 + it.lw, y + k * lineH));
      y += it.lines.length * lineH + gap;
    }
    askArt();
    if (story) button(70, 620, 210, 48, '▶ WATCH INTRO', () => playScene('intro', introDone), false);
    if (guidePage > 0) button(70, 620, 150, 48, '◀ BACK', () => { guidePage--; sfx.tick(); }, false);
    if (guidePage < GUIDE.length - 1) button(W - 220, 620, 150, 48, 'NEXT ▶', () => { guidePage++; sfx.tick(); }, true);
    button(W / 2 - 90, 620, 180, 48, 'TITLE', () => { state = 'title'; stateT = 0; }, guidePage === GUIDE.length - 1);
  }
  // Trophies by difficulty: #1 is the easiest, #24 the hardest; 12 per page, tap one to read how to get it
  const ACH_ORDER = ['first_death', 'first_clear', 'afk', 'skin1', 'deaths10', 'gullible', 'architect', 'daily1', 'friend', 'second_wind', 'world1', 'login7', 'speed', 'deaths100', 'needle', 'world3', 'daily5', 'chaos', 'deaths500', 'sub100', 'all_worlds', 'uno', 'deathless_world', 'all_skins'];
  const TIERS = [['EASY', '#8cf542'], ['MEDIUM', '#3ef2ff'], ['HARD', '#ff8a3d'], ['INSANE', '#ff3b4a']];
  let trophyPage = 0, trophyPick = null, trophyT0 = 0;
  const achSorted = () => ACH_ORDER.map(id => ACH.find(a => a.id === id)).filter(Boolean).concat(ACH.filter(a => !ACH_ORDER.includes(a.id)));
  function drawTrophies() {
    const got = achSet(), list = achSorted(), per = 12, pages = Math.ceil(list.length / per);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = `400 64px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('TROPHIES', 76, 58);
    ctx.font = `600 15px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.55)'; ctx.fillText(trophyPage ? 'page 2 · #13–24 · hard → insane' : 'page 1 · #1–12 · easy → medium', 80, 98);
    ctx.textAlign = 'right'; ctx.font = `800 22px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(`${list.filter(a => got.has(a.id)).length} / ${list.length}  ·  AURA ${Math.round(auraShown)}`, W - 76, 58);
    const cols = 4, cw = 270, ch = 128, gap = 16, x0 = (W - (cols * cw + (cols - 1) * gap)) / 2, y0 = 122;
    list.slice(trophyPage * per, trophyPage * per + per).forEach((a, k) => {
      const n = trophyPage * per + k, x = x0 + (k % cols) * (cw + gap), y = y0 + Math.floor(k / cols) * (ch + gap), on = got.has(a.id), [tn, tc] = TIERS[Math.min(3, Math.floor(n / 6))], f = ((n % 6) + 1) / 6;
      rr(ctx, x, y, cw, ch, 14); ctx.fillStyle = on ? 'rgba(242,196,0,0.11)' : 'rgba(20,22,30,0.82)'; ctx.fill(); ctx.strokeStyle = on ? '#f2c400' : 'rgba(255,255,255,0.12)'; ctx.lineWidth = on ? 1.6 : 1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x + 14, y + ch - 12, cw - 28, 3); ctx.fillStyle = tc; ctx.fillRect(x + 14, y + ch - 12, (cw - 28) * f, 3); // how hard, within its tier
      ctx.textAlign = 'left'; ctx.font = `400 22px ${DISPLAY}`; ctx.fillStyle = 'rgba(244,241,234,0.4)'; ctx.fillText(`#${n + 1}`, x + 14, y + 22);
      rr(ctx, x + cw - 82, y + 11, 68, 20, 6); ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill(); ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = tc; ctx.fillText(tn, x + cw - 48, y + 21.5);
      ctx.font = `400 34px ${DISPLAY}`; ctx.globalAlpha = on ? 1 : 0.45; ctx.fillText(on ? '🏆' : '🔒', x + 34, y + 66); ctx.globalAlpha = 1;
      ctx.textAlign = 'left'; ctx.font = `400 23px ${DISPLAY}`; ctx.fillStyle = on ? '#f4f1ea' : 'rgba(244,241,234,0.7)'; ctx.fillText(a.name.toUpperCase(), x + 62, y + 60, cw - 74);
      ctx.font = `800 12px ${FONT}`; ctx.fillStyle = on ? '#9aa0aa' : '#f2c400'; ctx.fillText(on ? 'CLAIMED ✓' : `+${a.aura} AURA · tap for how`, x + 62, y + 88);
      hits.push({ x, y, w: cw, h: ch, fn: () => { trophyPick = a.id; trophyT0 = clock; sfx.pop(); } });
    });
    const pw = pages * 18 + 100, px0 = W / 2 - pw / 2;
    if (trophyPage > 0) button(px0, 568, 44, 40, '‹', () => { trophyPage--; sfx.tick(); }, false);
    if (trophyPage < pages - 1) button(px0 + pw - 44, 568, 44, 40, '›', () => { trophyPage++; sfx.tick(); }, true);
    for (let q = 0; q < pages; q++) { ctx.fillStyle = q === trophyPage ? '#f2c400' : 'rgba(244,241,234,0.3)'; ctx.beginPath(); ctx.arc(W / 2 - (pages - 1) * 9 + q * 18, 588, 5, 0, Math.PI * 2); ctx.fill(); }
    button(76, 640, 180, 50, '← BACK', () => { state = 'title'; stateT = 0; trophyPick = null; }, false);
    if (trophyPick) { // the card: what it is, how to get it, what it pays
      const a = ACH.find(q => q.id === trophyPick), n = list.indexOf(a), on = got.has(a.id), [tn, tc] = TIERS[Math.min(3, Math.floor(n / 6))];
      hits = []; ctx.fillStyle = 'rgba(5,4,10,0.75)'; fillView();
      const mw = 560, mh = 330, mx = W / 2 - mw / 2, my = H / 2 - mh / 2, u = EASE_OUT(clamp((clock - trophyT0) / 0.2, 0, 1));
      ctx.save(); ctx.globalAlpha = u; ctx.translate(W / 2, H / 2); ctx.scale(0.94 + 0.06 * u, 0.94 + 0.06 * u); ctx.translate(-W / 2, -H / 2);
      rr(ctx, mx, my, mw, mh, 18); ctx.fillStyle = '#16171e'; ctx.fill(); ctx.strokeStyle = on ? '#f2c400' : tc; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'center'; ctx.font = `400 64px ${DISPLAY}`; ctx.globalAlpha = u * (on ? 1 : 0.55); ctx.fillText(on ? '🏆' : '🔒', W / 2, my + 70); ctx.globalAlpha = u;
      ctx.font = `400 40px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(a.name.toUpperCase(), W / 2, my + 132);
      ctx.font = `800 13px ${FONT}`; ctx.fillStyle = tc; ctx.fillText(`#${n + 1} OF ${list.length} · ${tn}`, W / 2, my + 164);
      ctx.font = `600 20px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.85)'; wrap(a.desc, mw - 80).slice(0, 2).forEach((ln, k) => ctx.fillText(ln, W / 2, my + 202 + k * 26));
      ctx.font = `800 16px ${FONT}`; ctx.fillStyle = on ? '#9be36b' : '#f2c400'; ctx.fillText(on ? 'CLAIMED ✓' : `REWARD: +${a.aura} AURA`, W / 2, my + 262);
      ctx.restore();
      button(W / 2 - 80, my + mh - 52, 160, 40, 'CLOSE', () => { trophyPick = null; }, false);
      hits.push({ x: 0, y: 0, w: W, h: H, fn: () => { trophyPick = null; } }); // tap anywhere to close
    }
  }
  function drawToasts() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 22px ${FONT}`;
    toasts.forEach((t, i) => {
      const a = Math.min(1, t.t), y = 110 + i * 46, w = ctx.measureText(t.text).width + 40;
      ctx.globalAlpha = a; rr(ctx, W / 2 - w / 2, y - 19, w, 38, 19); ctx.fillStyle = 'rgba(12,4,34,0.85)'; ctx.fill();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#fff3a3'; ctx.fillText(t.text, W / 2, y + 1);
    });
    ctx.globalAlpha = 1;
  }

  function drawContinue() {
    ctx.fillStyle = 'rgba(7,2,26,0.72)'; fillView();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (li < 0) {
      ctx.save(); ctx.font = `900 76px ${FONT}`; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18; ctx.fillStyle = '#f4f1ea'; ctx.fillText('SKILL ISSUE', W / 2, 250); ctx.restore();
      button(W / 2 - 330, 390, 320, 64, 'RETRY', () => resetAttempt(), true);
      button(W / 2 + 10, 390, 320, 64, customFrom === 'editor' ? 'BACK TO EDITOR' : 'QUIT', leaveCustom, false);
      return;
    }
    // phones: the canvas is drawn at about half size, so the panel gets taller buttons and a shorter header
    const ph = phoneUI(), cx = W / 2, bw = ph ? 500 : 360, by0 = ph ? 300 : 400;
    const st = clamp(stateT / 0.25, 0, 1), sc = (1.5 - 0.5 * ease(st)) * (ph ? 0.78 : 1);
    ctx.save(); ctx.translate(cx, ph ? 150 : 232); ctx.scale(sc, sc); ctx.globalAlpha = st; ctx.font = `400 110px ${DISPLAY}`; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText('SKILL ISSUE', 4, 6); ctx.fillStyle = '#ffe9ee'; ctx.fillText('SKILL ISSUE', 0, 0); ctx.restore();
    // cause-of-death stamp: red ink, slightly tilted, lands after the title
    if (stateT > 0.3) {
      const k = clamp((stateT - 0.3) / 0.18, 0, 1), ss = (1.8 - 0.8 * ease(k)) * (ph ? 0.9 : 1), tag = `CAUSE OF DEATH: ${(CAUSE_NAME[lastCause] || lastCause).toUpperCase()}`;
      ctx.save(); ctx.translate(cx, ph ? 222 : 312); ctx.rotate(-0.04); ctx.scale(ss, ss); ctx.globalAlpha = k;
      ctx.font = `400 30px ${DISPLAY}`; const tw = ctx.measureText(tag).width + 36; rr(ctx, -tw / 2, -22, tw, 44, 6); ctx.strokeStyle = '#ff3b4a'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = 'rgba(255,59,74,0.12)'; ctx.fill();
      ctx.fillStyle = '#ff3b4a'; ctx.fillText(tag, 0, 1); ctx.restore();
      if (k >= 1 && stateT < 0.52) shake = Math.max(shake, 0.25);
    }
    ctx.font = `600 ${ph ? 24 : 20}px ${FONT}`; ctx.fillStyle = 'rgba(244,236,255,0.75)';
    textSk(ph ? `World ${worldOf(li) + 1} · ${subOf(li) + 1}/${sizeAt(li)} · ☠ ${deaths}` : `World ${worldOf(li) + 1} · reached ${subOf(li) + 1}/${sizeAt(li)} · ☠ ${deaths} · AURA ${aura} · 👁 peak ${fmtView(store.get('pk' + worldOf(li), 0))}`, cx, ph ? 268 : 356);
    if (!ph && stateT > 0.5 && (pb.isNew || pb.was >= 0)) { ctx.font = `700 17px ${FONT}`; ctx.fillStyle = pb.isNew ? '#f2c400' : 'rgba(244,236,255,0.6)'; textSk(`${pb.pct}% through this level · ` + (pb.isNew ? '★ NEW BEST in this world' : `your best here: ${pb.was + 1}/${sizeAt(li)}`), cx, 381); ctx.font = `600 20px ${FONT}`; }
    if (stateT <= 0.8) return;
    const adOk = sponsorSave(), offer = adOk && !store.get('adsFree', false) && MONEY() && MONEY().SKUS.no_ads;
    let y = by0; const hMain = ph ? 70 : 64, hSave = ph ? 66 : 56, hOffer = ph ? 58 : 50, hMenu = ph ? 54 : 44, gap = ph ? 10 : 14;
    { const pu = 1 + Math.sin(clock * 5) * 0.012; ctx.save(); ctx.translate(cx, y + hMain / 2); ctx.scale(pu, pu); ctx.translate(-cx, -y - hMain / 2); button(cx - bw / 2, y, bw, hMain, soClose ? 'CRY & RETRY' : gateOf(li) ? `RESTART FROM ${gateOf(li) + 1}/${sizeAt(li)}` : 'RESTART WORLD', restartRun, true); ctx.restore(); }
    y += hMain + gap;
    if (adOk) {
      button(cx - bw / 2, y, bw, hSave, `${store.get('adsFree', false) ? '↻ SAVE' : '▶ SPONSOR SAVE'} · ${saves}/${SAVES} left`, useSave, false); y += hSave + 4;
      if (!ph) { ctx.font = `600 14px ${FONT}`; ctx.fillStyle = 'rgba(244,236,255,0.55)'; ctx.textAlign = 'center'; ctx.fillText(`retry ${subOf(li) + 1}/${sizeAt(li)} · ${store.get('adsFree', false) ? 'no ad' : canReward() ? 'one short ad' : adBlocked() ? 'ad blocker on: saves need an ad' : 'ad loading…'} · back to this level, not the world`, cx, y + 10); y += 22; } else y += gap - 4;
      if (offer) { // tired of ads: right under the ad, and the saves stop needing one
        button(cx - bw / 2, y, bw, hOffer, `TIRED OF ADS? NO ADS + 3 ♥ · ${skuPrice('no_ads')}`, () => buySku('no_ads'), false);
        y += hOffer + gap;
      }
    }
    button(cx - (ph ? 170 : 120), y, ph ? 340 : 240, hMenu, 'MAIN MENU', () => { quitDare(); afterBreak(() => { sfx.whoosh(); toTitle(); }, 'menu'); }, false);
    if (!touchMode) { ctx.font = `600 16px ${FONT}`; ctx.fillStyle = 'rgba(244,236,255,0.5)'; ctx.textAlign = 'center'; ctx.fillText('ENTER / SPACE = restart', cx, Math.min(H - 14, y + hMenu + 22)); }
  }

  function drawWorldClear() {
    ctx.fillStyle = 'rgba(7,2,26,0.78)'; fillView();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (li < 0) {
      ctx.save(); ctx.font = `900 72px ${FONT}`; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18; ctx.fillStyle = '#f4f1ea'; ctx.fillText('CLEARED', W / 2, 230); ctx.restore();
      ctx.font = `italic 600 26px ${FONT}`; ctx.fillStyle = '#f2c400'; textSk(`“${L.title}” · ☠ ${levelDeaths} this level`, W / 2, 300);
      if (stateT > 0.6) {
        if (customFrom === 'daily') {
          const dd = dailyDeaths(), text = `${BRAND.name} Daily #${custom.daily}: cleared in ${dd} death${dd === 1 ? '' : 's'} ${'💀'.repeat(Math.min(10, dd))}${dd === 0 ? '🧢 no cap' : ''}${dailyStreak() > 1 ? `\n🔥 ${dailyStreak()}-day streak` : ''}\nYour turn.`;
          button(W / 2 - 170, 390, 340, 64, 'DONE', leaveCustom, true);
        } else if (customFrom === 'code' && L.code) { // you beat a friend's level: pass it on
          const link = levelLink(L.code), text = `I beat "${L.title}" in ${BRAND.name} with ${levelDeaths} death${levelDeaths === 1 ? '' : 's'} 💀. Your turn: ${link || `paste this code in the game (FRIEND'S CODE): ${L.code}`}`;
          button(W / 2 - 350, 390, 340, 64, 'SHARE THIS LEVEL', () => shareText(text, 'Level copied. Send it.'), true);
          button(W / 2 + 10, 390, 340, 64, 'DONE', leaveCustom, false);
        } else button(W / 2 - 170, 390, 340, 64, customFrom === 'editor' ? 'BACK TO EDITOR · share unlocked' : 'DONE', leaveCustom, true);
      }
      return;
    }
    const w = worldOf(li), last = w + 1 >= WORLDS.length;
    // the title slams down like a stamp (overshoot, then settle), light sweeps across it once
    const st = clamp(stateT / 0.35, 0, 1), sc = st < 1 ? 2.2 - 1.2 * ease(st) : 1 + Math.max(0, 0.06 - (stateT - 0.35) * 0.3) * Math.sin((stateT - 0.35) * 40);
    if (st >= 1 && stateT < 0.4) shake = Math.max(shake, 0.4);
    ctx.save(); ctx.translate(W / 2, 205); ctx.scale(sc, sc); ctx.globalAlpha = Math.min(1, st * 1.5);
    ctx.font = `400 108px ${DISPLAY}`; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(`WORLD ${w + 1} CLEARED`, 4, 6);
    const tg = ctx.createLinearGradient(0, -50, 0, 50); tg.addColorStop(0, '#fff8e8'); tg.addColorStop(1, '#d9cfb8'); ctx.fillStyle = tg; ctx.fillText(`WORLD ${w + 1} CLEARED`, 0, 0);
    if (stateT > 0.4 && stateT < 1.4) { const sx = -520 + (stateT - 0.4) * 1040, sg = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.85)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillText(`WORLD ${w + 1} CLEARED`, 0, 0); } // the sweep is glyph-shaped: it is the text, filled with a moving highlight
    ctx.restore();
    ctx.font = `italic 600 24px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.75)'; { const d = lastGrade ? lastGrade.d : deaths; textSk(`“${WORLDS[w].name}” · ☠ ${d} death${d === 1 ? '' : 's'} in this world`, W / 2, 275); }
    // the reward: a gold medallion with the world's payout counting up, sparks when it lands
    if (stateT > 0.45) {
      const rt = clamp((stateT - 0.45) / 0.6, 0, 1), shown = Math.round(lastWorldGain * ease(rt)), pop = 1 + Math.max(0, 0.25 - Math.abs(rt - 1) * 2) * (rt >= 1 ? 1 : 0);
      if (rt >= 1 && !wcSpark) { wcSpark = true; for (let i = 0; i < 24; i++) { const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260; parts.push({ x: W / 2 - 80, y: 335, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.7, max: 0.7, sz: 2 + Math.random() * 3, col: i % 2 ? '#ffd76a' : '#fff4cf', g: 700 }); } sfx.pop(); }
      ctx.save(); ctx.translate(W / 2 - 80, 335); ctx.scale(pop, pop);
      const mg = ctx.createRadialGradient(-6, -8, 2, 0, 0, 26); mg.addColorStop(0, '#fff1b8'); mg.addColorStop(0.5, '#e5b52e'); mg.addColorStop(1, '#8a6410');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#6d4e0b'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 18, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
      ctx.fillStyle = '#5a3f08'; ctx.font = `400 24px ${DISPLAY}`; ctx.fillText('A', 0, 2);
      ctx.restore();
      ctx.textAlign = 'left'; ctx.font = `400 52px ${DISPLAY}`; ctx.fillStyle = '#f2c400'; ctx.fillText(`+${shown} AURA`, W / 2 - 44, 338);
      ctx.font = `600 16px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText(lastWorldGain >= WORLD_AURA ? 'world cleared · balance ' + aura : 're-clear · balance ' + aura, W / 2 - 42, 368); ctx.textAlign = 'center';
    }
    if (lastGrade && stateT > 0.75) { // the grade stamps down beside the payout
      const gt = clamp((stateT - 0.75) / 0.22, 0, 1), gs = 2.2 - 1.2 * EASE_OUT(gt), gx = W / 2 + 380, gy = 300, col = GRADE_COL[lastGrade.g];
      if (gt >= 1 && !lastGrade.stamped) { lastGrade.stamped = 1; sfx.stamp(); shake = Math.max(shake, 0.35); buzz(30); }
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(-0.12); ctx.scale(gs, gs); ctx.globalAlpha = gt;
      if (lastGrade.g === 'S') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = gt * (0.5 + 0.2 * Math.sin(clock * 5)); ctx.drawImage(glowGold, -90, -90, 180, 180); ctx.restore(); }
      ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 37, 0, Math.PI * 2); ctx.stroke();
      ctx.font = `400 64px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(lastGrade.g, 0, 4);
      ctx.restore();
      ctx.save(); ctx.globalAlpha = gt; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = col; ctx.fillText(GRADE_LINE[lastGrade.g], gx, gy + 60);
      if (lastGrade.best && lastGrade.best !== lastGrade.g) { ctx.font = `700 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.55)'; ctx.fillText(`best: ${'SABCJ'.indexOf(lastGrade.best) < 'SABCJ'.indexOf(lastGrade.g) ? lastGrade.best : lastGrade.g}`, gx, gy + 78); }
      ctx.restore();
    }
    if (SKINS[skin].perks && li >= 0 && stateT > 0.9) { ctx.font = `800 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = SKINS[skin].tierCol; ctx.fillText(`${SKINS[skin].name.toUpperCase()} PERK SAVED YOU ${perkSaves} TIME${perkSaves === 1 ? '' : 'S'} THIS RUN`, W / 2, 548); }
    if (stateT > 1.1) {
      const text = `I beat World ${w + 1} "${WORLDS[w].name}" of ${BRAND.name} in ${deaths} deaths 💀. Bet you can't.`;
      button(W / 2 - 350, 390, 340, 64, 'BRAG', () => shareText(text), false);
      button(W / 2 + 10, 390, 340, 64, last ? 'THE END?' : `WORLD ${w + 2}: ${WORLDS[w + 1].name.toUpperCase()}`, () => afterBreak(nextWorld), true);
      if (MONEY() && !wcDoubled && lastWorldGain > 0 && canReward()) {
        button(W / 2 - 350, 470, 340, 48, `▶ AD · 2× AURA (+${lastWorldGain})`, () => watchAd(() => { wcDoubled = true; aura += lastWorldGain; noteAura(lastWorldGain); auraPulse = 1; saveMeta(); sfx.achievement(); toast(`+${lastWorldGain} AURA from the sponsor. double up.`); }), false);
        button(W / 2 + 10, 470, 340, 48, 'CHAOS ∞ · endless, checkpoint every 5', () => startEndless(), false);
      } else button(W / 2 - 170, 470, 340, 48, 'CHAOS ∞ · endless, checkpoint every 5', () => startEndless(), false);
      const of = offerNow(), sv = of && saving(of.sku), sk = of && MONEY().SKUS[of.sku].skins;
      if (of && !shopModal) button(W / 2 - 260, 584, 520, 50, `🎁 ${of.why} · ${sk ? SKINS[sk[0]].name.toUpperCase() + ' PACK' : 'PACK'}${sv ? ` · −${sv.pct}%` : ''} · ${Math.ceil((of.until - Date.now()) / 3600e3)}h`, () => { shopModal = 'packs'; sfx.pop(); }, false);
    }
    drawPacks();
  }

  // One scene, two takes: WITHOUT (Classic dies) then WITH the skin (the perk saves it, and you see how). 2.6 s each.
  function drawPerkDemo(kind, x, y, w, h, sk) {
    const T2 = 2.6, t = clock % (T2 * 2), withPerk = t >= T2, u = t % T2, col = sk.tierCol, gy = y + h - 16;
    const who = withPerk ? sk : SKINS.classic;
    ctx.save(); rr(ctx, x, y, w, h, 10);
    const bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, withPerk ? '#1a1d2b' : '#1b1416'); bg.addColorStop(1, '#0c0d12'); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = withPerk ? col : 'rgba(255,74,60,0.55)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.clip();
    ctx.fillStyle = '#2c3038'; ctx.fillRect(x, gy, w, 16); ctx.fillStyle = '#4d535e'; ctx.fillRect(x, gy, w, 2);
    const hero = (hx, rot = 0, dead = false, lift = 0) => { ctx.save(); if (dead) { ctx.globalAlpha = 0.9; } drawPlayer(hx, gy - 21 - lift, 0.8, rot, who, 'idle'); ctx.restore(); if (dead) { ctx.fillStyle = 'rgba(255,40,30,0.25)'; ctx.beginPath(); ctx.arc(hx, gy - 20, 26, 0, Math.PI * 2); ctx.fill(); } };
    if (!sawSprite) sawSprite = renderSaw();
    const saw = (sx, sy, r) => { ctx.save(); ctx.translate(sx, sy); ctx.rotate(clock * 10); if (texOk(TEX.saw)) ctx.drawImage(TEX.saw, -r, -r, r * 2, r * 2); else ctx.drawImage(sawSprite, -r, -r, r * 2, r * 2); ctx.restore(); };
    const spikes = sx => { if (spikeSprite) ctx.drawImage(spikeSprite, sx - 15, gy - 30, 30, 30); };
    const stamp = (txt, good, at, sy = y + 52) => { if (u < at) return; const q = Math.min(1, (u - at) * 7), sc = q < 1 ? 1.5 - 0.5 * q : 1; // corner stamp: the action stays visible
      ctx.font = `400 24px ${DISPLAY}`; const tw = ctx.measureText(txt).width + 18;
      ctx.save(); ctx.translate(x + w - tw / 2 - 10, sy); ctx.rotate(-0.08); ctx.scale(sc, sc); ctx.globalAlpha = q;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      rr(ctx, -tw / 2, -15, tw, 30, 6); ctx.fillStyle = good ? col : '#ff3b2f'; ctx.fill(); ctx.fillStyle = good ? '#111' : '#fff'; ctx.fillText(txt, 0, 2); ctx.restore(); };
    if (kind === 'star') { // Delulu: she walks straight into a pit
      const ex = x + w * 0.4, far = x + w * 0.6, te = (ex + 8 - (x + 24)) / 78, hx = x + 24 + Math.min(u, 2.3) * 78, fl = u - te;
      ctx.fillStyle = '#0c0d12'; ctx.fillRect(ex, gy, far - ex, 16);
      if (!withPerk) { hero(Math.min(hx, ex + 22), 0, false, fl > 0 ? -fl * fl * 460 : 0); stamp('GONE', false, te + 0.35); }
      else { let lift = 0, xx = hx; if (fl > 0) { xx = ex + 22 + Math.max(0, fl - 0.3) * 78; if (fl < 0.3) lift = -fl * fl * 460; else { const q = clamp((fl - 0.3) / 0.6, 0, 1); lift = -41 * (1 - q) + Math.sin(q * Math.PI) * 44; } }
        if (fl > 0.22 && fl < 0.7) { ctx.fillStyle = '#ffa6e8'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 12, an = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(ex + 26 + Math.cos(an) * r, gy + 30 + Math.sin(an) * r); } ctx.closePath(); ctx.fill(); }
        hero(Math.min(xx, x + w - 24), 0, false, lift); stamp('MANIFESTED', true, te + 0.9); }
    } else if (kind === 'grass') { // Touch Grass: he runs off the ledge and presses jump a moment too late
      const ex = x + w * 0.4, far = x + w * 0.6, tj = (ex + 12 - (x + 24)) / 78, hx = x + 24 + Math.min(u, 2.3) * 78;
      ctx.fillStyle = '#0c0d12'; ctx.fillRect(ex, gy, far - ex, 16);
      if (u > tj - 0.05 && u < tj + 0.6) { ctx.fillStyle = 'rgba(244,241,234,0.9)'; ctx.fillRect(ex + 11, gy - 46, 2, 40); ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText('JUMP pressed here', ex + 6, gy - 40); }
      if (!withPerk) { const fl = Math.max(0, u - tj + 0.06); hero(Math.min(hx, ex + 26), 0, false, -fl * fl * 460); stamp('TOO LATE', false, tj + 0.3); }
      else { const q = clamp((u - tj) / 0.62, 0, 1); hero(hx, 0, false, u > tj ? Math.sin(q * Math.PI) * 34 : 0); stamp('STILL COUNTS', true, tj + 0.62); }
    } else if (kind === 'ghost') { // Ghost: two portals, and the first is the fake one
      const p1 = x + w * 0.5, p2 = x + w * 0.84, hx = x + 24 + u * 78, t1 = (p1 - 8 - x - 24) / 78;
      ctx.save(); if (withPerk) ctx.globalAlpha = 0.28; drawVortex(p1, gy - 22, 0.58); ctx.restore(); drawVortex(p2, gy - 22, 0.58);
      if (!withPerk) { const hit = u >= t1; hero(hit ? p1 - 8 : hx, hit ? Math.min(1.5, (u - t1) * 6) : 0, hit); stamp('FAKE', false, t1 + 0.15); }
      else { hero(Math.min(hx, p2 - 10)); stamp('THE REAL ONE', true, (p2 - 10 - x - 24) / 78); }
    } else if (kind === 'lives') { // GOAT: walk into spikes
      const sp = x + w * 0.58, slow = withPerk && u > 1.35 && u < 1.9, hx = x + 30 + Math.min(u, 1.35) * 78 + (withPerk ? Math.max(0, Math.min(u, 1.9) - 1.35) * 78 * 0.35 + Math.max(0, u - 1.9) * 78 : 0);
      spikes(sp);
      if (!withPerk) { const hit = u > 1.35; hero(hit ? sp - 8 : hx, hit ? Math.min(1.5, (u - 1.35) * 6) : 0, hit); stamp('DEAD', false, 1.5); }
      else { hero(Math.min(hx, x + w - 24)); if (u > 1.3 && u < 2.1) { const a = 1 - (u - 1.3) / 0.8; ctx.strokeStyle = `rgba(255,215,90,${a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(Math.min(hx, x + w - 24), gy - 20, 30 + (u - 1.3) * 20, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = `rgba(255,215,90,${a * 0.25})`; ctx.fill(); }
        if (slow) { ctx.fillStyle = 'rgba(255,215,90,0.9)'; ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('SLOW-MO', x + w / 2, y + 40); } stamp('SAVED', true, 1.95); }
    } else if (kind === 'fear') { // Menace: a saw rolls in; it flinches, touches you, and dies of fright
      const hx = x + w * 0.42, fast = x + w + 20 - u * 165, contact = hx + 14, sx = withPerk ? Math.max(contact, x + w + 20 - u * 165 * 0.8) : fast;
      const touched = sx <= contact + 0.5 && u > 0.6;
      if (withPerk && !touched && sx < hx + 90) { for (let k = 0; k < 2; k++) { ctx.strokeStyle = `rgba(255,140,40,${0.7 - k * 0.3})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, gy - 13, 16 + k * 7 + Math.sin(clock * 20) * 2, 0, Math.PI * 2); ctx.stroke(); } }
      if (!withPerk || !touched) saw(sx, gy - 13, 13);
      else { const f = Math.min(1, (u - 1.2) * 2); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; ctx.fillStyle = k % 2 ? '#ff3b1f' : '#c9ced6'; ctx.fillRect(contact + Math.cos(a) * 40 * f - 3, gy - 13 + Math.sin(a) * 30 * f - 3, 6, 6); } }
      if (!withPerk && fast < hx + 12) { hero(hx, Math.min(1.5, (hx + 12 - fast) / 30), true); stamp('DEAD', false, 1.2); }
      else { hero(hx); if (withPerk && touched) stamp('TERROR', true, 1.35); }
      if (withPerk && !touched) { ctx.fillStyle = '#ff8c28'; ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('20% SLOWER', sx, gy - 42); }
    } else if (kind === 'charm') { // Rizz: a laser wall chases you to the door
      const door = x + w - 26, hx = Math.min(door, x + 44 + u * 80), start = withPerk ? 0.75 : 0.2, lx = u < start ? x + 2 : x + 2 + (u - start) * 112;
      ctx.fillStyle = '#ffd76a'; rr(ctx, door - 9, gy - 40, 18, 40, 3); ctx.fill(); ctx.fillStyle = '#1a1a1a'; ctx.font = `800 8px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('EXIT', door, gy - 46);
      const lg = ctx.createLinearGradient(lx - 30, 0, lx + 4, 0); lg.addColorStop(0, 'rgba(255,30,80,0)'); lg.addColorStop(1, 'rgba(255,30,80,0.55)'); ctx.fillStyle = lg; ctx.fillRect(lx - 30, y, 34, gy - y); ctx.fillStyle = '#ff2b5e'; ctx.fillRect(lx, y, 4, gy - y);
      if (withPerk && u < start) { const f = 1 - u / start; ctx.strokeStyle = '#ff5fa2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 26, y + 48, 12, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#ff5fa2'; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('♥', x + 26, y + 49); ctx.font = `800 10px ${FONT}`; ctx.fillText('the laser is shy', x + 80, y + 49); }
      const caught = !withPerk && lx + 4 >= hx - 8;
      if (caught) { hero(lx + 12, Math.min(1.5, (u - 1.85) * 6), true); stamp('CAUGHT', false, 1.9); } else { hero(hx); if (withPerk && hx >= door) stamp('MADE IT', true, 2.0); }
    } else if (kind === 'lockIn') { // Sigma: a saw skims past at head height
      const hx = x + w * 0.45, sx = x + w + 20 - u * 150, sy = gy - 46;
      if (withPerk) { ctx.strokeStyle = 'rgba(201,206,214,0.6)'; ctx.setLineDash([3, 3]); ctx.strokeRect(hx - 9, gy - 36, 18, 36); ctx.setLineDash([]); if (Math.abs(sx - hx) < 60) { ctx.strokeStyle = '#ff3b2f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, 20 + Math.sin(clock * 18) * 2, 0, Math.PI * 2); ctx.stroke(); } }
      saw(sx, sy, 12);
      const hit = !withPerk && sx < hx + 6;
      if (hit) { hero(hx, Math.min(1.5, (hx + 6 - sx) / 25), true); stamp('DEAD', false, 1.05); }
      else { hero(hx); if (withPerk && sx < hx + 6 && u < 1.4) { ctx.fillStyle = '#e8eaee'; ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('GRAZE MISSED', hx, gy - 66); } if (withPerk) stamp('LOCKED IN', true, 1.5); }
    } else if (kind === 'manifest') { // Delulu: die on level 4 of a run
      const px0 = x + 30, pw = (w - 60) / 4, pipY = y + 44;
      for (let k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(ctx, px0 + k * pw - 11, pipY - 11, 22, 22, 5); ctx.fill(); ctx.fillStyle = 'rgba(244,241,234,0.8)'; ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(k + 1), px0 + k * pw, pipY + 1); if (k < 4) { ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(px0 + k * pw + 13, pipY - 1, pw - 26, 2); } }
      const run = Math.min(3, u / 0.32), back = u > 1.35, dest = withPerk ? 2 : 0, f = back ? Math.min(1, (u - 1.35) * 3) : 0, at = back ? 3 + (dest - 3) * (1 - Math.pow(1 - f, 3)) : run;
      ctx.fillStyle = withPerk ? col : '#f4f1ea'; ctx.beginPath(); ctx.arc(px0 + at * pw, pipY - 20, 5, 0, Math.PI * 2); ctx.fill();
      if (u > 1.0 && u < 1.6) { ctx.fillStyle = '#ff3b2f'; ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'center'; drawSkull(px0 + 3 * pw, pipY + 26, 16, '#ff3b2f'); }
      const spX = x + w * 0.36; spikes(spX); const hx = x + 24 + Math.min(u, 1.0) * (spX - x - 32); hero(u > 1.0 ? spX - 8 : hx, u > 1.0 ? Math.min(1.5, (u - 1.0) * 6) : 0, u > 1.0);
      if (withPerk && back && f < 1) { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + clock * 3; ctx.fillStyle = '#ffd84d'; ctx.font = `800 10px ${FONT}`; ctx.fillText('✦', px0 + at * pw + Math.cos(a) * 14, pipY - 20 + Math.sin(a) * 10); } }
      stamp(withPerk ? 'BACK TO 3' : 'BACK TO 1', withPerk, 1.75, y + 84);
    }
    ctx.restore();
    // take label: which version you are watching
    const lbl = withPerk ? 'WITH ' + sk.name.toUpperCase() : 'WITHOUT PERK';
    ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const lw = ctx.measureText(lbl).width + 16;
    rr(ctx, x + 8, y + 8, lw, 19, 9.5); ctx.fillStyle = withPerk ? col : '#ff3b2f'; ctx.fill(); ctx.fillStyle = withPerk ? '#111' : '#fff'; ctx.fillText(lbl, x + 16, y + 18);
    for (let k = 0; k < 2; k++) { ctx.fillStyle = (k === 1) === withPerk ? (withPerk ? col : '#ff3b2f') : 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.arc(x + w - 24 + k * 12, y + 17, 3.5, 0, Math.PI * 2); ctx.fill(); }
  }
  const askArt = () => { if (askArt.done) return; askArt.done = true; for (const id of Object.keys(SKINS)) { painted('scene_' + id); painted('head_' + id); } }; // the shop's pictures are asked for from the title, so they are there when it opens
  function drawShop() {
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.save(); ctx.font = `400 64px ${DISPLAY}`; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 14; ctx.fillStyle = '#f4f1ea'; ctx.fillText('SKINS', 70, 60); ctx.restore();
    ctx.textAlign = 'right'; ctx.font = `800 26px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(`AURA ${Math.round(auraShown)}`, W - 70, 58);
    const all = Object.keys(SKINS), per = 4, pages = Math.ceil(all.length / per), ids = all.slice(shopPage * per, shopPage * per + per);
    const cw = 280, ch = 400, gap = 16, x0 = (W - (per * cw + (per - 1) * gap)) / 2, y = 96, inner = cw - 24;
    ids.forEach((id, n) => {
      const sk = SKINS[id], x = x0 + n * (cw + gap), tx = x + 12;
      const isOn = id === skin, has = owned.includes(id);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, x + 3, y + 6, cw, ch, 14); ctx.fill();
      rr(ctx, x, y, cw, ch, 14); ctx.fillStyle = 'rgba(22,24,30,0.88)'; ctx.fill();
      const sci = painted('scene_' + id); // where this skin belongs, behind the figure, fading into the card
      if (sci) {
        const sh = sk.perks ? 148 : 186, cut = sci.naturalWidth * sh / cw; ctx.save(); rr(ctx, x, y, cw, ch, 14); ctx.clip(); ctx.drawImage(sci, 0, sci.naturalHeight - cut, sci.naturalWidth, cut, x, y, cw, sh);
        const fd = ctx.createLinearGradient(0, y + sh - 34, 0, y + sh); fd.addColorStop(0, 'rgba(22,24,30,0)'); fd.addColorStop(1, 'rgba(22,24,30,1)'); ctx.fillStyle = fd; ctx.fillRect(x, y + sh - 34, cw, 35);
        if (!has) { ctx.fillStyle = 'rgba(10,10,16,0.35)'; ctx.fillRect(x, y, cw, sh); } ctx.restore(); rr(ctx, x, y, cw, ch, 14);
      }
      const cg = ctx.createLinearGradient(0, y, 0, y + ch); cg.addColorStop(0, 'rgba(255,255,255,0.08)'); cg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = cg; ctx.fill();
      ctx.lineWidth = isOn ? 2.5 : 1.2; ctx.strokeStyle = isOn ? '#f2c400' : has ? 'rgba(244,241,234,0.45)' : 'rgba(255,255,255,0.14)'; ctx.stroke();
      ctx.save(); rr(ctx, x, y, cw, ch, 14); ctx.clip(); ctx.fillStyle = sk.tierCol; ctx.globalAlpha = 0.9; ctx.fillRect(x, y, cw, 5); ctx.globalAlpha = 1; ctx.restore();
      // tier chip + the figure on a lit stand
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `800 11px ${FONT}`; const tw = ctx.measureText(sk.tier).width + 16;
      rr(ctx, tx, y + 16, tw, 18, 9); ctx.fillStyle = sk.tierCol; ctx.fill(); ctx.fillStyle = '#111'; ctx.fillText(sk.tier, tx + 8, y + 25.5);
      const oy = sk.perks ? -38 : 0, fy = y + oy; // perk skins: figure moves up to make room for the demo
      const fg = ctx.createRadialGradient(x + cw / 2, fy + 150, 4, x + cw / 2, fy + 150, 70); fg.addColorStop(0, sk.tierCol + '33'); fg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = fg; ctx.fillRect(x + 10, y + 40, cw - 20, 150 + oy);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x + cw / 2, fy + 168, sk.perks ? 26 : 34, 6, 0, 0, Math.PI * 2); ctx.fill();
      const fsc = sk.perks ? 1.85 : 2.5; drawPlayer(x + cw / 2, fy + 168 - 36 * fsc / 2.5 + Math.sin(clock * 2 + n) * 3, fsc, 0, sk, 'idle');
      ctx.textAlign = 'left'; ctx.font = `400 30px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(sk.name.toUpperCase(), tx, fy + 200);
      // impact meter: five segments lit to the skin's rank, labelled tiny → biggest
      ctx.textAlign = 'right'; ctx.font = `800 11px ${FONT}`; ctx.fillStyle = sk.rank ? sk.tierCol : 'rgba(244,241,234,0.4)'; ctx.fillText(sk.rank ? 'PERK' : 'LOOKS ONLY', x + cw - 12, fy + 192); ctx.textAlign = 'left';
      for (let q = 0; q < 5; q++) { rr(ctx, x + cw - 12 - (5 - q) * 13, fy + 199, 10, 6, 2); ctx.fillStyle = sk.rank && q < sk.rank ? sk.tierCol : 'rgba(255,255,255,0.12)'; ctx.fill(); }
      let ly = fy + 222;
      if (sk.perks) { // the demo does the explaining; one sentence says what you get
        drawPerkDemo(Object.keys(sk.perks)[0], tx - 2, fy + 214, inner + 4, 124, sk); ly = fy + 214 + 124 + 20;
        ctx.font = `700 12.5px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.9)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        for (const l of wrap(sk.perk.split('|')[0], inner)) { ctx.fillText(l, tx, ly); ly += 16; }
        if (sk.tieS) { ctx.font = `800 11.5px ${FONT}`; ctx.fillStyle = sk.pop; ctx.fillText('⚡ ' + sk.tieS, tx, ly + 2, inner); } // one line: the card has no room for two
      } else {
        ctx.font = `italic 600 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.68)';
        for (const l of wrap(sk.blurb.split('|').join(' '), inner)) { ctx.fillText(l, tx, ly); ly += 16; }
        ctx.font = `800 11.5px ${FONT}`; ctx.fillStyle = sk.tierCol; ly += 4; for (const l of wrap('✦ ' + sk.effect, inner)) { ctx.fillText(l, tx, ly); ly += 15; }
        if (sk.tie) { ctx.fillStyle = sk.pop; ly += 3; for (const l of wrap('⚡ ' + sk.tie, inner)) { ctx.fillText(l, tx, ly); ly += 15; } }
      }
      ctx.font = `800 18px ${FONT}`; ctx.fillStyle = isOn ? '#f2c400' : has ? '#9aa0aa' : aura >= sk.price ? '#f2c400' : 'rgba(255,255,255,0.4)';
      ctx.fillText(isOn ? 'EQUIPPED' : has ? 'TAP TO EQUIP' : sk.price ? `${sk.price} AURA${aura >= sk.price ? ' · BUY' : ''}` : 'FREE', tx, y + ch - 20);
      if (!has && sk.price && aura >= sk.price) { ctx.save(); rr(ctx, x, y, cw, ch, 14); ctx.strokeStyle = sk.tierCol; ctx.globalAlpha = 0.35 + 0.3 * Math.sin(clock * 4 + n); ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); } // you can afford this one
      if (!has && sk.price && aura < sk.price && aura >= 0) { ctx.font = `600 12px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.45)'; ctx.textAlign = 'right'; ctx.fillText(`${sk.price - aura} more`, x + cw - 12, y + ch - 20); ctx.textAlign = 'left'; }
      hits.push({ x, y, w: cw, h: ch, fn: () => buySkin(id) });
    });
    // pager: ‹ ● ○ › under the cards
    const pw = pages * 18 + 100, px0 = W / 2 - pw / 2;
    if (shopPage > 0) button(px0, 508, 44, 40, '‹', () => { shopPage--; sfx.tick(); }, false);
    if (shopPage < pages - 1) button(px0 + pw - 44, 508, 44, 40, '›', () => { shopPage++; sfx.tick(); }, true);
    for (let q = 0; q < pages; q++) { ctx.fillStyle = q === shopPage ? '#f2c400' : 'rgba(244,241,234,0.3)'; ctx.beginPath(); ctx.arc(W / 2 - (pages - 1) * 9 + q * 18, 528, 5, 0, Math.PI * 2); ctx.fill(); }
    if (aura < 0) { ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff6b6b'; ctx.fillText(`Aura debt ${aura}: the shop opens again at 0. Clear levels or do the Daily.`, W / 2, 574); }
    // one action row
    button(70, 600, 170, 54, '← TITLE', () => { state = 'title'; stateT = 0; }, false);
    button(256, 600, 230, 54, 'HOW TO EARN AURA', () => { state = 'guide'; stateT = 0; guidePage = GUIDE.findIndex(g => g[0] === 'AURA'); }, false);
    if (MONEY()) { // the store: packs, NO ADS, and a rewarded +15 (3 a day)
      const M = MONEY(), free = store.get('adsFree', false), dk = 'adAura_' + localDay(new Date()), left = 3 - (store.get(dk, 0) | 0); let bx = 502;
      if (!M.web) { const dd = dailyDeal(); button(bx, 600, 200, 54, starterLeft() > 0 ? 'BUY AURA · NEW' : offerNow() || (dd && !dealDone(dd)) ? 'BUY AURA · DEAL' : 'BUY AURA', () => { shopModal = 'packs'; sfx.pop(); }, true); bx += 216; } // web portals: no purchases (their rules)
      if (!RELEASE) { button(bx, 600, 130, 54, 'CODE', () => { if (window.__editor) window.__editor.askPromo(ED, redeem); }, false); bx += 146; }
      if (!M.web) button(bx, 600, 190, 54, free ? 'ADS OFF ✓' : `NO ADS · ${skuPrice('no_ads')}`, () => (free ? toast('You already own the ad-free version.') : buySku('no_ads')), false); if (!M.web) bx += 206;
      if (M.rewardedReady() || left <= 0) button(bx, 600, Math.min(200, W - 24 - bx), 54, left > 0 ? `▶ AD · +15 (${left}/3)` : 'AD · back tomorrow', () => { if (left <= 0) { toast('3 a day. the sponsor has a budget.'); return; } watchAd(() => { store.set(dk, (store.get(dk, 0) | 0) + 1); aura += 15; noteAura(15); auraPulse = 1; saveMeta(); sfx.achievement(); }); }, false);
    }
    drawPacks(); drawConfirm();
  }
  function drawConfirm() { // "spend N aura on this skin?": the figure, what it does, aura before → after, BUY / NOT YET. Nothing under it is tappable.
    const id = shopModal && shopModal.buy; if (!id) return; const sk = SKINS[id], armed = clock - shopModal.t > 0.35; // armed: a double tap on the card can't also hit BUY
    hits = []; ctx.fillStyle = 'rgba(5,4,10,0.78)'; fillView();
    const mw = 560, mh = 430, mx = W / 2 - mw / 2, my = H / 2 - mh / 2;
    rr(ctx, mx, my, mw, mh, 18); ctx.fillStyle = '#16171e'; ctx.fill(); ctx.strokeStyle = sk.tierCol; ctx.lineWidth = 2.5; ctx.stroke();
    const fg = ctx.createRadialGradient(W / 2, my + 120, 6, W / 2, my + 120, 110); fg.addColorStop(0, sk.tierCol + '55'); fg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = fg; ctx.fillRect(mx, my, mw, 240);
    drawPlayer(W / 2, my + 128 + Math.sin(clock * 2) * 3, 2.6, 0, sk, 'idle');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `400 40px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(sk.name.toUpperCase(), W / 2, my + 222);
    ctx.font = `700 14px ${FONT}`; ctx.fillStyle = sk.perks ? sk.tierCol : 'rgba(244,241,234,0.65)';
    const line = sk.perks ? sk.perk.split('|')[0] : '✦ ' + sk.effect; let ly = my + 256; for (const l of wrap(line, mw - 80).slice(0, 2)) { ctx.fillText(l, W / 2, ly); ly += 18; }
    ctx.font = `800 20px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.fillText(`AURA ${aura}  →  ${aura - sk.price}`, W / 2, my + 312);
    button(mx + 30, my + mh - 82, 230, 56, 'NOT YET', () => { shopModal = null; sfx.tick(); }, false);
    button(mx + mw - 290, my + mh - 82, 260, 56, `BUY · ${sk.price} AURA`, () => { if (!armed) return; shopModal = null; buySkin(id, true); }, true);
  }
  function drawPacks() { // the BUY AURA modal: live offers on top (red-marker prices), then the everyday packs. Nothing under it is tappable.
    if (!(shopModal === 'packs' && MONEY() && !MONEY().web)) return;
    hits = []; ctx.fillStyle = 'rgba(5,4,10,0.8)'; fillView();
    const M = MONEY(), mw = 1000, mh = 684, mx = W / 2 - mw / 2, my = H / 2 - mh / 2, st = starterLeft(), fx = mx + 30, fw = mw - 60;
    rr(ctx, mx, my, mw, mh, 18); ctx.fillStyle = '#16171e'; ctx.fill(); ctx.strokeStyle = '#f2c400'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `400 44px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('BUY AURA', W / 2, my + 40);
    ctx.font = `600 15px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.62)'; ctx.fillText('Every skin can be earned free. Packs just skip the grind.', W / 2, my + 74);
    const marker = (t, x, y) => { const w = ctx.measureText(t).width; ctx.fillText(t, x, y); ctx.save(); ctx.strokeStyle = 'rgba(236,28,36,0.95)'; ctx.lineCap = 'round'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 4, y + 2); ctx.quadraticCurveTo(x + w * 0.5, y - 2, x + w + 5, y - 1); ctx.stroke(); ctx.restore(); return w; }; // a red marker through the old price
    let y = my + 92;
    const row = (sku, chip, left, col) => { // one offer: the skin, what you get, what it's worth (struck out), the % sticker, the price
      const info = M.SKUS[sku], done = sku !== 'starter_pack' && dealDone(sku), sv = saving(sku), skId = info.skins && info.skins[0], h = 86;
      rr(ctx, fx, y, fw, h, 14); const g = ctx.createLinearGradient(fx, 0, fx + fw, 0); g.addColorStop(0, col + '38'); g.addColorStop(1, col + '0a'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = done ? 'rgba(255,255,255,0.2)' : col; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.rect(fx, y, 120, h); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25; ctx.drawImage(glowGold, fx + 4, y - 14, 112, 112); ctx.restore();
      if (skId) drawPlayer(fx + 60, y + 50, 1.1, 0, SKINS[skId], 'idle'); else { ctx.textAlign = 'center'; ctx.font = `400 44px ${DISPLAY}`; ctx.fillStyle = '#f2c400'; ctx.fillText('✦', fx + 60, y + h / 2); }
      ctx.textAlign = 'left'; ctx.font = `800 12px ${FONT}`; const c = done ? chip + ' · CLAIMED' : left ? `${chip} · ${Math.floor(left / 3600e3)}h ${Math.floor(left / 60e3) % 60}m left` : chip, cw2 = ctx.measureText(c).width + 18;
      rr(ctx, fx + 122, y + 10, cw2, 22, 7); ctx.fillStyle = done ? '#5a5f6b' : col; ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(c, fx + 131, y + 22);
      ctx.font = `400 30px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(skId ? `${SKINS[skId].name.toUpperCase()} + ${info.aura.toLocaleString()} AURA` : `${info.aura.toLocaleString()} AURA`, fx + 122, y + 50);
      ctx.font = `700 18px ${FONT}`; if (sv) { ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText('worth', fx + 122, y + 73); ctx.fillStyle = 'rgba(244,241,234,0.9)'; marker(sv.was, fx + 122 + ctx.measureText('worth ').width, y + 73); }
      if (sv && !done) { // the sticker
        ctx.save(); ctx.translate(fx + fw - 262, y + h / 2); ctx.rotate(-0.12); const pu = 1 + Math.sin(clock * 6) * 0.04; ctx.scale(pu, pu); rr(ctx, -46, -22, 92, 44, 9); ctx.fillStyle = '#ec1c24'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.textAlign = 'center'; ctx.font = `400 30px ${DISPLAY}`; ctx.fillStyle = '#fff'; ctx.fillText(`−${sv.pct}%`, 0, 2); ctx.restore();
      }
      ctx.textAlign = 'center';
      button(fx + fw - 196, y + h / 2 - 24, 180, 48, done ? (skId ? 'YOURS ✓' : 'BACK TOMORROW') : skuPrice(sku), () => (done ? toast(skId ? 'Already yours.' : 'One a day. The sponsor has a budget.') : buySku(sku)), !done);
      y += h + 12;
    };
    const of = offerNow(), dd = dailyDeal();
    if (st > 0 && M.SKUS.starter_pack) row('starter_pack', 'STARTER · ONE TIME', st, '#8cf542');
    if (of) row(of.sku, of.why, of.until - Date.now(), '#b26bff');
    if (dd && !(of && of.sku === dd)) row(dd, 'DEAL OF THE DAY', toMidnight(), '#ff3b1f');
    // the everyday packs: bigger = more aura for the money (true in every country, PRICING.md); they are the price the offers beat
    const cards = [['aura_120', 'HANDFUL', 'an NPC + an Ohio', 'npc', '#9aa0aa'], ['aura_550', 'POCKET', 'a Rizz + change', 'rizz', '#3ee0ff'], ['aura_1500', 'STACK', 'a GOAT + change', 'goat', '#f2c400'], ['aura_5000', 'VAULT', 'every perk skin', 'menace', '#ff3b1f']].filter(c => M.SKUS[c[0]]);
    const cw = 212, gap = 18, x0 = W / 2 - (cards.length * cw + (cards.length - 1) * gap) / 2, h = Math.min(214, my + mh - 66 - y);
    cards.forEach(([sku, name, sub, sk, col], q) => {
      const x = x0 + q * (cw + gap), best = sku === 'aura_5000', k = h / 214;
      rr(ctx, x, y, cw, h, 14); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#22242e'); g.addColorStop(1, '#121318'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = best ? col : 'rgba(255,255,255,0.14)'; ctx.lineWidth = best ? 2.5 : 1.2; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, 84 * k); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2; ctx.drawImage(glowGold, x + cw / 2 - 60, y, 120, 96 * k); ctx.restore();
      drawPlayer(x + cw / 2, y + 54 * k, 1.2 * k, 0, SKINS[sk], 'idle');
      if (best) { rr(ctx, x + cw / 2 - 62, y - 12, 124, 24, 8); ctx.fillStyle = col; ctx.fill(); ctx.font = `800 12px ${FONT}`; ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.fillText('BEST VALUE', x + cw / 2, y); }
      ctx.textAlign = 'center'; ctx.font = `400 ${Math.round(38 * k)}px ${DISPLAY}`; ctx.fillStyle = col; ctx.fillText(`+${M.SKUS[sku].aura.toLocaleString()}`, x + cw / 2, y + 104 * k);
      ctx.font = `800 13px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(`${name} · ${sub}`, x + cw / 2, y + h - 64);
      button(x + 16, y + h - 48, cw - 32, 38, skuPrice(sku), () => buySku(sku), best);
    });
    button(W / 2 - 80, my + mh - 52, 160, 40, 'CLOSE', () => { shopModal = null; }, false);
  }

  function drawGhost(cx, cy) {
    ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = 0.6;
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowViolet, -50, -50, 100, 100); ctx.globalCompositeOperation = 'source-over';
    rr(ctx, -13, -13, 26, 26, 7); ctx.fillStyle = 'rgba(178,107,255,0.75)'; ctx.fill();
    ctx.strokeStyle = '#e6d4ff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#1a0838'; ctx.lineWidth = 2.2;
    for (const ex of [-5.5, 5.5]) { ctx.beginPath(); ctx.moveTo(ex - 3, -4); ctx.lineTo(ex + 3, 2); ctx.moveTo(ex + 3, -4); ctx.lineTo(ex - 3, 2); ctx.stroke(); }
    ctx.restore();
  }

  function drawTrail() {
    const n = p.trail.length;
    if (n < 3 || Math.abs(p.vx) < 200) return;
    if (SKINS[skin].fx === 'sigma') { // Sigma: two silver pinstripes along his path, like the suit, brightest at his back
      ctx.lineWidth = 1.5; ctx.lineCap = 'butt';
      for (const oy of [-7, 6]) for (let i = 1; i < n; i++) { ctx.strokeStyle = `rgba(214,220,232,${0.8 * i / n})`; ctx.beginPath(); ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y + oy); ctx.lineTo(p.trail[i].x, p.trail[i].y + oy); ctx.stroke(); }
      return;
    }
    ctx.strokeStyle = `rgba(255,255,255,0.12)`; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < n; i++) { const t = p.trail[i]; i ? ctx.lineTo(t.x, t.y) : ctx.moveTo(t.x, t.y); }
    ctx.stroke();
  }

  // The exit: a steel door frame with warm light spilling out (fake ones look identical; that is the point).
  // fake floor seen through by Menace: red hairline cracks that flicker, like the tile is nervous
  function drawLie(x, y) {
    ctx.save(); ctx.globalAlpha = 0.55 + Math.sin(clock * 14 + x) * 0.25; ctx.strokeStyle = '#ff3b1f'; ctx.lineWidth = 1.6; ctx.beginPath();
    ctx.moveTo(x + 6, y + 3); ctx.lineTo(x + 15, y + 14); ctx.lineTo(x + 11, y + 24); ctx.lineTo(x + 22, y + 36);
    ctx.moveTo(x + 15, y + 14); ctx.lineTo(x + 30, y + 10); ctx.lineTo(x + 36, y + 22); ctx.stroke(); ctx.restore();
  }
  // The way out of a level: a dark hole in the air, a violet ring turning round it, dust spiralling in. s scales it (it shrinks shut behind
  // you where you arrive).
  function drawVortex(x, y, s) {
    if (s <= 0.02) return;
    const a0 = ctx.globalAlpha; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); // a0: whatever see-through the caller asked for carries through every part
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * (0.5 + 0.1 * Math.sin(clock * 3)); ctx.drawImage(glowViolet, -62, -66, 124, 132); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a0;
    ctx.beginPath(); ctx.ellipse(0, 0, 21, 33, 0, 0, Math.PI * 2); paint(ctx, '#0b0716', 0);
    ctx.save(); ctx.clip(); // inside: arms turning inward, a brighter core
    for (let a = 0; a < 3; a++) { ctx.strokeStyle = ['#6d3fe0', '#b26bff', '#3ef2ff'][a]; ctx.globalAlpha = a0 * 0.75; ctx.lineWidth = 3.2 - a * 0.6; ctx.beginPath(); for (let t = 0; t <= 1.001; t += 0.07) { const r = 30 * (1 - t), an = clock * 3.2 + a * 2.09 + t * 5.2; ctx.lineTo(Math.cos(an) * r * 0.64, Math.sin(an) * r); } ctx.stroke(); }
    ctx.globalAlpha = a0; ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(0, 0, 2.2 + Math.sin(clock * 9) * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 0, 21, 33, 0, 0, Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = OL; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#8b5cf6'; ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = '#d9c8ff'; ctx.beginPath(); ctx.ellipse(0, 0, 21, 33, 0, clock * 2.2, clock * 2.2 + 1.5); ctx.stroke();
    for (let d = 0; d < 6; d++) { const ph = (clock * 0.7 + d / 6) % 1, an = d * 1.05 + ph * 3, r = 56 * (1 - ph) + 20; ctx.globalAlpha = a0 * ph * 0.9; ctx.fillStyle = d % 2 ? '#b26bff' : '#f4f1ea'; ctx.fillRect(Math.cos(an) * r * 0.7 - 1.5, Math.sin(an) * r - 1.5, 3, 3); } // dust on its way in
    ctx.globalAlpha = a0; ctx.restore();
  }
  let spawnFx = { a: -1, x: 0, y: 0 }, tallT = 0, tallMax = 1, starUsed = false; // where this attempt began (the portal that drops you there); seconds of being stretched tall
  function ghostTag(x, y, txt, col = '#bfe3ff') { // Ghost (SEES LIES, v2.47): a stamp over anything that lies, and over the icicles that really fall
    ctx.save(); ctx.globalAlpha = 0.8 + 0.2 * Math.sin(clock * 5); ctx.font = `900 13px ${FONT}`; const w = ctx.measureText(txt).width + 34; rr(ctx, x - w / 2, y - 12, w, 24, 12); ctx.fillStyle = 'rgba(10,12,24,0.88)'; ctx.fill();
    ctx.setLineDash([4, 3]); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👻 ' + txt, x, y + 1); ctx.restore();
  }
  function drawPortal(q) {
    if (q.fake && SEES()) ghostTag(q.x, q.y - 74, 'FAKE DOOR', '#ff7a95');
    ctx.save(); ctx.translate(q.x, q.y - (q.md > 0 ? 9 : 0)); if (q.fake && SEES()) ctx.globalAlpha *= 0.3;
    if (q.md > 0 || q.fly) { // a door on the move has legs; one that hovers has wings
      ctx.strokeStyle = '#2b2e34'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      if (q.md > 0) { const a = Math.sin(clock * 30) * 7; ctx.moveTo(-7, 20); ctx.lineTo(-7 - a, 30); ctx.moveTo(7, 20); ctx.lineTo(7 + a, 30); }
      else { const f = Math.sin(clock * 22) * 9; for (const sd of [-1, 1]) { ctx.moveTo(sd * 19, -14); ctx.lineTo(sd * 37, -24 + f); ctx.lineTo(sd * 30, -8 + f * 0.4); } }
      ctx.stroke();
    }
    if (!(li >= 0 && L.outro === 'end')) { drawVortex(0, -14, 1); ctx.restore(); } else { // every level ends in a portal; only the last one has a door
    const w = 34, h = 58, top = 20 - h, pulse = 0.85 + Math.sin(clock * 3) * 0.1;
    const spill = ctx.createRadialGradient(0, 0, 4, 0, 0, 84); spill.addColorStop(0, `rgba(255,214,150,${0.42 * pulse})`); spill.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = spill; ctx.fillRect(-90, -84, 180, 110);
    rr4(ctx, -w / 2 - 5, top - 5, w + 10, h + 5, 10, 10, 0, 0); paint(ctx, IRON, 3);
    rr4(ctx, -w / 2, top, w, h, 6, 6, 0, 0); paint(ctx, '#ffb347', 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(-w / 2 + 3, top + 6, 2.5, h - 9);
    ctx.strokeStyle = '#b96a16'; ctx.lineWidth = 2;
    rr(ctx, -w / 2 + 7, top + 7, w - 14, 19, 4); ctx.fillStyle = `rgba(255,246,220,${0.72 + 0.28 * pulse})`; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, top + 7); ctx.lineTo(0, top + 26); ctx.stroke();
    rr(ctx, -w / 2 + 7, top + 32, w - 14, h - 38, 3); ctx.fillStyle = '#ee9526'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(w / 2 - 5.5, top + 29, 2.4, 0, Math.PI * 2); ctx.fill();
    rr(ctx, -w / 2 - 9, 17, w + 18, 5, 2); paint(ctx, IRON, 2);
    ctx.fillStyle = OL; ctx.fillRect(-9, top - 9, 2.5, 5); ctx.fillRect(6.5, top - 9, 2.5, 5);
    rr(ctx, -18, top - 22, 36, 14, 4); paint(ctx, YEL, 2.5);
    ctx.font = `800 10px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = OL; ctx.fillText('EXIT', 0, top - 14.5);
    ctx.restore(); }
    if (q.fake && PK().fear && state === 'play' && Math.abs(q.x - (p.x + p.w / 2)) < 220 && Math.abs(q.y - (p.y + p.h / 2)) < 160) { // Menace lie detector: the fake door glitches
      const g = Math.sin(clock * 30) > 0.3 ? 3 : 0;
      ctx.save(); ctx.translate(q.x + g, q.y); ctx.globalAlpha = 0.45; ctx.fillStyle = '#ff3b1f'; ctx.fillRect(-15, -32, 30, 52);
      ctx.globalAlpha = 1; ctx.font = `400 22px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ff3b1f'; ctx.fillText('CAP', 0, -62); ctx.restore();
    }
  }

  let sawSprite = null;
  function renderSaw() {
    const R = 30, c = mk(R * 2 * k, R * 2 * k), x = c.getContext('2d'); x.scale(k, k); x.translate(R, R);
    const teeth = 14; x.beginPath();
    for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2, b = a + Math.PI * 2 / teeth; x.lineTo(Math.cos(a) * (R - 1.5), Math.sin(a) * (R - 1.5)); x.lineTo(Math.cos(a + 0.17) * (R - 9), Math.sin(a + 0.17) * (R - 9)); x.lineTo(Math.cos(b - 0.05) * (R - 9), Math.sin(b - 0.05) * (R - 9)); }
    x.closePath(); paint(x, BONE, 2.5);
    x.beginPath(); x.arc(0, 0, R - 14, 0, Math.PI * 2); paint(x, '#cfd3da', 2);
    x.strokeStyle = OL; x.lineWidth = 2.2; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; x.moveTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5); x.lineTo(Math.cos(a) * 13.5, Math.sin(a) * 13.5); } x.stroke(); // marks so the spin shows
    x.beginPath(); x.arc(0, 0, 6.5, 0, Math.PI * 2); paint(x, RED, 2);
    x.fillStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.arc(-2, -2, 1.7, 0, Math.PI * 2); x.fill();
    return c;
  }

  function drawBoss(h) {
    if (h.bx < -900) return;
    const live = h.lethal, a0 = ctx.globalAlpha, sc = 3 + (clock - (h.cast || -9) < 0.3 ? 0.25 : 0) + (live ? 0.3 : 0);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * (live ? 0.95 : 0.55); ctx.drawImage(glowRed, h.bx - 120, h.by - 120, 240, 240); ctx.restore();
    if (bossKO) { // knocked out: cracks spread over him, then he spins away, glitching, and blinks off
      const u = clamp((clock - bossKO) / 2.1, 0, 1), c = clamp(u / 0.3, 0, 1), g = clamp((u - 0.3) / 0.7, 0, 1), jx = g > 0 ? (Math.random() - 0.5) * 10 * (1 - g) : 0, e = EASE_IO(g);
      const tx = winQ ? winQ.x : h.bx, ty = winQ ? winQ.y - 20 : h.by, x = h.bx + (tx - h.bx) * e + Math.cos(g * 14) * 60 * (1 - g) * g * 4, y = h.by + (ty - h.by) * e + Math.sin(g * 14) * 40 * (1 - g) * g * 4;
      if (g > 0 && g < 0.95 && !REDUCE) for (let q = 0; q < 3; q++) { const px = x + (Math.random() - 0.5) * 70 * (1 - g), py = y + (Math.random() - 0.5) * 70 * (1 - g), d = Math.hypot(tx - px, ty - py) || 1; parts.push({ x: px, y: py, vx: (tx - px) / d * 260, vy: (ty - py) / d * 260, life: 0.45, max: 0.45, sz: 5 + Math.random() * 4, col: ['#e0312f', '#2a1414', '#ffd76a', '#ff8f78'][q], g: 0 }); } // he breaks into pixels that pour into the exit
      if (g >= 1 && !h.sucked) { h.sucked = 1; burst(tx, ty, 40, ['#e0312f', '#ffd76a', '#ffffff']); sfx.whoosh(); }
      ctx.save(); ctx.translate(x + jx, y); ctx.rotate(g * g * 12); ctx.globalAlpha = a0 * (1 - g * g * g); drawNarrFace(0, 0, sc * (1 - g * 0.92));
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let q = 0; q < 6; q++) { const a = q * 1.05 + 0.3, L2 = 60 * c; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * L2 * 0.5 + 6, Math.sin(a) * L2 * 0.5 - 4); ctx.lineTo(Math.cos(a + 0.2) * L2, Math.sin(a + 0.2) * L2); }
      ctx.stroke(); if (g > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(0,255,255,0.25)'; ctx.fillRect(-50 + jx, -8, 100, 5); ctx.fillStyle = 'rgba(255,0,80,0.3)'; ctx.fillRect(-50 - jx, 12, 100, 4); }
      ctx.restore(); ctx.globalAlpha = a0; return;
    }
    ctx.globalAlpha = a0 * (live ? 1 : 0.88); drawNarrFace(h.bx, h.by, sc);
    if (h.flee && !h.caught) { ctx.fillStyle = '#9fd8ff'; for (let q = 0; q < 3; q++) { const ph = (clock * 1.6 + q / 3) % 1; ctx.beginPath(); ctx.arc(h.bx + (q - 1) * 30, h.by - 40 + ph * 50, 5 - ph * 2, 0, Math.PI * 2); ctx.fill(); } ctx.font = `400 40px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd76a'; ctx.fillText('!!', h.bx + 52, h.by - 58); } // running scared
    if (!live) { ctx.fillStyle = 'rgba(255,90,80,0.12)'; for (let y = -48; y < 48; y += 5) ctx.fillRect(h.bx - 52, h.by + y + ((clock * 30) % 5), 104, 1.5); } // still "on stream": scanlines
    else if (h.p2 && clock - h.p2 < 0.8) { ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(h.bx, h.by, 60 + (clock - h.p2) * 80, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = a0;
  }
  function drawHazards() {
    if (!sawSprite) sawSprite = renderSaw();
    for (const h of hazards) {
      ctx.globalAlpha = h.gone > clock ? 0.22 + 0.1 * Math.sin(clock * 30) : 1; // Menace terror: scared-off traps flicker as ghosts
      if (h.type === 'boss') {
        if (h.canvas && (h.aim || h.fire)) for (const sd of [-13, 13]) { // dotted while he aims, a full beam when he fires; it ends where it hits
          const ln = () => { ctx.beginPath(); ctx.moveTo(h.bx + sd, h.by + 2); ctx.lineTo(h.zx, h.zy); ctx.stroke(); };
          if (h.fire) { ctx.strokeStyle = 'rgba(255,46,99,0.3)'; ctx.lineWidth = 12; ln(); ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 4.5; ln(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ln(); }
          else { ctx.strokeStyle = 'rgba(255,46,99,0.9)'; ctx.lineWidth = 1.6; ctx.setLineDash([7, 7]); ctx.lineDashOffset = -clock * 60; ln(); ctx.setLineDash([]); }
        }
        drawBoss(h); continue;
      }
      if (h.type === 'gone') continue;
      if (h.born && clock - h.born < 0.55 && h.bx > -900) { // planted: a streak from his hand to the spot, and a ring closing on it
        const k = (clock - h.born) / 0.55, x = h.fx + (h.bx - h.fx) * Math.min(1, k * 2.2), y = h.fy + (h.by - h.fy) * Math.min(1, k * 2.2);
        ctx.strokeStyle = `rgba(255,215,106,${0.9 * (1 - k)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(h.fx, h.fy); ctx.lineTo(x, y); ctx.stroke();
        ctx.strokeStyle = `rgba(255,46,99,${1 - k})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(h.bx, h.by, 10 + 60 * (1 - k), 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = Math.min(1, k * 2.2); // and the prop itself fades in as the streak lands
      }
      if (h.type === 'blast') { // the kill circle, drawn at its true size: a red disc that fills as the fuse burns, a dashed edge, a spark at the centre
        const k = clamp(h.t / h.fuse, 0, 1), R = h.rad * T; ctx.fillStyle = `rgba(255,46,99,${0.1 + 0.16 * k})`; ctx.beginPath(); ctx.arc(h.bx, h.by, R, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,46,99,0.22)'; ctx.beginPath(); ctx.arc(h.bx, h.by, R * k, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 3; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -clock * 40; ctx.beginPath(); ctx.arc(h.bx, h.by, R, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = Math.sin(clock * 40) > 0 ? '#fff3b0' : '#ff8a3d'; ctx.beginPath(); ctx.arc(h.bx, h.by, 6, 0, Math.PI * 2); ctx.fill(); continue;
      }
      if (h.type === 'beam' && !h.fire) { // two emitters; the beam itself when live, a faint dotted line when off, a bright one just before it fires
        const ln = () => { ctx.beginPath(); ctx.moveTo(h.bx, h.by); ctx.lineTo(h.ex, h.ey); ctx.stroke(); };
        if (h.live) { ctx.strokeStyle = 'rgba(255,46,99,0.3)'; ctx.lineWidth = 10 + Math.sin(clock * 40) * 2; ln(); ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 4; ln(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.3; ln(); }
        else { ctx.strokeStyle = h.pre ? 'rgba(255,46,99,0.85)' : 'rgba(255,46,99,0.2)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 8]); ln(); ctx.setLineDash([]); }
        for (const [x, y] of [[h.bx, h.by], [h.ex, h.ey]]) { ctx.fillStyle = '#15161c'; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = h.live || h.pre ? '#ff2e63' : '#5b6069'; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
        continue;
      }
      if (h.type === 'birds' && themeIdx > 0) { // v2.52: each world's own tell. Squirrels (park), cats (balconies), cows (market), robot vacuums (stream room): they sit only where the floor is real, and bolt when you come close
        const wi = Math.max(1, Math.min(4, themeIdx)), im = worldArt(['', 'cr_squirrel', 'cr_cat', 'cr_cow', 'cr_vacuum'][wi]), hh = [0, 24, 30, 36, 13][wi], step = [0, 2, 2, 4, 3][wi];
        if (im) for (const [j, t] of h.at.entries()) { if (j % step) continue; const f = h.off ? clock - h.off : 0; if (f > 2.5) continue; const dir = j % 2 ? 1 : -1, ww = hh * im.width / im.height, x = (t + 0.5) * T + dir * f * 300, y = 13 * T - (wi === 1 && h.off ? Math.abs(Math.sin(f * 14)) * 10 : 0);
          ctx.save(); ctx.translate(x, y); if (dir < 0) ctx.scale(-1, 1); ctx.drawImage(im, -ww / 2, -hh, ww, hh); ctx.restore(); }
        continue;
      }
      if (h.type === 'birds') { // pigeons: pecking about, then off they go when you come close
        const im = propArt('prop_pigeon');
        for (const [j, t] of h.at.entries()) {
          const f = h.off ? clock - h.off : 0; if (f > 2.5) continue;
          const dir = j % 2 ? 1 : -1, x = (t + 0.5) * T + ((j * 37) % 11) - 5 + dir * f * (90 + (j * 23) % 60), y = 13 * T - f * f * 220 - f * 120, peck = !h.off && Math.sin(clock * 3 + j * 1.7) > 0.6;
          ctx.save(); ctx.translate(x, y); if (dir < 0) ctx.scale(-1, 1);
          if (im && !h.off) { if (peck) { ctx.translate(4, 0); ctx.rotate(0.35); } ctx.drawImage(im, -16, -31, 32, 32); }
          else {
            if (!h.off) { ctx.strokeStyle = '#d9822b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(-3, 0); ctx.moveTo(3, -4); ctx.lineTo(3, 0); ctx.stroke(); }
            ctx.beginPath(); ctx.ellipse(0, -10, 11, 7, 0, 0, Math.PI * 2); paint(ctx, '#8d93a3', 2);
            const wf = h.off ? Math.sin(clock * 40 + j) * 9 : 0; ctx.beginPath(); ctx.ellipse(-2, -11 - wf * 0.3, 7, 4 + Math.abs(wf) * 0.4, -0.3, 0, Math.PI * 2); paint(ctx, '#6c7282', 1.5);
            const hx = 9, hy = peck ? -6 : -16; ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, Math.PI * 2); paint(ctx, '#7a8090', 1.8); ctx.fillStyle = '#4fbf8a'; ctx.fillRect(hx - 4, hy + 3, 6, 2);
            ctx.fillStyle = '#d9822b'; ctx.beginPath(); ctx.moveTo(hx + 4, hy - 1); ctx.lineTo(hx + 8, hy + 1); ctx.lineTo(hx + 4, hy + 2); ctx.fill(); ctx.fillStyle = '#15161c'; ctx.fillRect(hx + 1, hy - 2, 1.8, 1.8);
          }
          ctx.restore();
        }
        continue;
      }
      if (h.type === 'rake') { // only the tines show in a tuft of grass; the handle lies flat toward you. Stepped on, it swings up, holds, drops back
        const x = h.bx, y = 13 * T, s = h.sw ? clock - h.sw : -1, ang = s < 0 ? 0 : s < 0.12 ? -1.35 * s / 0.12 : s < 0.5 ? -1.35 : -1.35 * Math.max(0, 1 - (s - 0.5) / 0.3);
        const im = propArt('prop_rake');
        if (TIE('grass') && !h.sw) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + 0.25 * Math.sin(clock * 6); ctx.drawImage(popGlow('#7dff5a'), x - 50, y - 40, 100, 60); ctx.restore(); } // Touch Grass sees it
        ctx.save(); ctx.translate(x + 8, y - 3); ctx.rotate(ang);
        if (im) ctx.drawImage(im, -70, -4, 84, 6.3);
        else { ctx.strokeStyle = '#15161c'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-46, 0); ctx.stroke(); ctx.strokeStyle = '#b07a3c'; ctx.lineWidth = 3.5; ctx.stroke(); ctx.fillStyle = '#9aa2ad'; for (let q = 0; q < 4; q++) { rr(ctx, -4 + q * 3.2, -6, 2.2, 8, 1); ctx.fill(); } }
        ctx.restore();
        ctx.fillStyle = '#3f7d3a'; for (let q = 0; q < 8; q++) { const gx = x - 18 + q * 6, gh = 9 + ((q * 5) % 6); ctx.beginPath(); ctx.moveTo(gx, y); ctx.quadraticCurveTo(gx + 2 + Math.sin(clock * 2 + q) * 1.5, y - gh, gx + 4, y); ctx.fill(); }
        continue;
      }
      if (h.type === 'bounce') { // a football, spinning; its shadow grows as it comes down
        const sh = 1 - Math.sin(Math.PI * (h.u || 0)) * 0.6; ctx.fillStyle = `rgba(0,0,0,${0.25 * sh})`; ctx.beginPath(); ctx.ellipse(h.bx, 13 * T - 2, 16 * sh, 4 * sh, 0, 0, Math.PI * 2); ctx.fill();
        const im = propArt('prop_football'); ctx.save(); ctx.translate(h.bx, h.by); ctx.rotate(h.spin || 0);
        if (im) ctx.drawImage(im, -h.r - 1, -h.r - 1, h.r * 2 + 2, h.r * 2 + 2);
        else { ctx.beginPath(); ctx.arc(0, 0, h.r, 0, Math.PI * 2); paint(ctx, '#f4f1ea', 2.5); ctx.fillStyle = '#15161c'; for (let q = 0; q < 5; q++) { const a = q * 1.2566; ctx.beginPath(); ctx.arc(Math.cos(a) * h.r * 0.62, Math.sin(a) * h.r * 0.62, 3.6, 0, Math.PI * 2); ctx.fill(); } ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore(); continue;
      }
      if (h.type === 'notif') { // notification cards: an app dot, a line of text, speed lines behind. The low ones skim the floor, the high ones fly at head height
        const L = ['@everyone', '47 new messages', 'u up?', 'seen 2:14 am', 'typing…', 'missed call', 'reply pls'];
        for (const c of h.cards || []) {
          rr(ctx, c.x, c.y, c.w, c.h, 9); paint(ctx, c.low ? '#efeaff' : '#2b2750', 2.5); ctx.fillStyle = c.low ? '#7c5cff' : '#ff2e63'; ctx.beginPath(); ctx.arc(c.x + 15, c.y + c.h / 2, 8, 0, Math.PI * 2); ctx.fill();
          ctx.font = `600 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = c.low ? '#241f3d' : '#f4f1ea'; ctx.fillText(L[c.k % L.length], c.x + 29, c.y + c.h / 2 + 1, c.w - 36);
          ctx.strokeStyle = 'rgba(180,160,255,0.35)'; ctx.lineWidth = 2; for (let q = 1; q <= 3; q++) { ctx.beginPath(); ctx.moveTo(c.x + c.w + 4 + q * 7, c.y + 6 + q * 3); ctx.lineTo(c.x + c.w + 12 + q * 10, c.y + 6 + q * 3); ctx.stroke(); }
        }
        continue;
      }
      if (h.type === 'grill') { // grill bars over the floor: they glow with the heat under your feet, and smoke once they are hot
        const x0 = h.x0 * T, x1 = (h.x1 + 1) * T, y = 13 * T, k = clamp(h.heat / (h.max || 0.9), 0, 1), im = propArt('prop_grill');
        if (im) ctx.drawImage(im, x0, y - 9, x1 - x0, 13); else { rr(ctx, x0, y - 6, x1 - x0, 8, 3); paint(ctx, '#2a2326', 2); }
        ctx.strokeStyle = k > 0 ? `rgba(255,${Math.round(200 - 140 * k)},${Math.round(60 - 50 * k)},${0.25 + 0.7 * k})` : 'rgba(255,120,40,0.18)'; ctx.lineWidth = 3;
        for (let x = x0 + 6; x < x1 - 2; x += 9) { ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 1); ctx.stroke(); }
        if (k > 0.25) for (let q = 0; q < 3; q++) { const ph = (clock * 1.6 + q * 0.33) % 1; ctx.fillStyle = `rgba(120,110,110,${0.4 * k * (1 - ph)})`; ctx.beginPath(); ctx.arc(clamp(p.x + p.w / 2, x0, x1) + Math.sin(q * 3 + clock * 2) * 8, y - 8 - ph * 40, 4 + ph * 7, 0, Math.PI * 2); ctx.fill(); }
        continue;
      }
      if (h.type === 'sign') { // a road sign on a post: a yellow board, a confident message, an arrow
        let x = h.bx, y = 13 * T; const gone = tileAt(h.x, 13) === '.'; if (gone) { h.fall = h.fall || clock; const t = clock - h.fall; y += t * t * 900; if (t > 1.5) continue; }
        ctx.save(); ctx.translate(x, y); if (gone) ctx.rotate(Math.min(1.2, (clock - h.fall) * 3)); const lie = TIE('ghost'); if (lie) ctx.globalAlpha *= 0.4; // Ghost sees through it
        if (h.poked) { const u = Math.min(1, (clock - h.poked) / 0.4); ctx.rotate(u * u * Math.PI / 2); ctx.scale(1 + 0.6 * u, 1 + 0.6 * u); } // headbutted: it falls over the pit
        { const sim = propArt('prop_sign2'); if (sim) ctx.drawImage(sim, -46, -120, 92, 121); else { ctx.strokeStyle = '#15161c'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -58); ctx.stroke(); ctx.strokeStyle = '#8b6a43'; ctx.lineWidth = 3; ctx.stroke();
        rr(ctx, -40, -96, 80, 40, 6); paint(ctx, '#f2c400', 3); } } ctx.font = `800 13px ${FONT}`; ctx.fillStyle = '#15121f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(h.text, 0, -83, 70);
        if (h.arrow) { const b = Math.sin(clock * 6) * 2; ctx.beginPath(); ctx.moveTo(-8, -72 + b); ctx.lineTo(8, -72 + b); ctx.lineTo(0, -62 + b); ctx.closePath(); ctx.fill(); }
        if (lie) { ctx.globalAlpha = 1; ctx.rotate(-0.25); rr(ctx, -30, -98, 60, 26, 5); ctx.strokeStyle = '#ff2e4d'; ctx.lineWidth = 3.5; ctx.stroke(); ctx.font = `900 18px ${FONT}`; ctx.fillStyle = '#ff2e4d'; ctx.fillText('LIE', 0, -84); }
        ctx.restore(); continue;
      }
      if (h.type === 'ad') { // the ad: a phone-ad card over the wall, counting down; then its Skip button, on little legs, on the floor
        if (h.gone && clock - h.gone > 0.4) continue; const x = h.bx, top = 6 * T - 8, w = 3.4 * T, hh = 7 * T + 8, fade = h.gone ? 1 - (clock - h.gone) / 0.4 : 1;
        ctx.save(); ctx.globalAlpha *= fade; rr(ctx, x - w / 2, top, w, hh, 12); ctx.fillStyle = '#f4f1ea'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; rr(ctx, x - w / 2 + 8, top + 8, 34, 18, 4); ctx.fillStyle = YEL; ctx.fill(); ctx.font = `900 11px ${FONT}`; ctx.fillStyle = OL; ctx.fillText('AD', x - w / 2 + 25, top + 17.5);
        ctx.font = `400 30px ${DISPLAY}`; ctx.fillStyle = '#e0312f'; ctx.fillText('BACK PAIN?', x, top + 56); ctx.font = `700 13px ${FONT}`; ctx.fillStyle = '#2b2a33'; ctx.fillText('doctors HATE this unc', x, top + 80);
        { const can = worldArt('x_can'); if (can) ctx.drawImage(can, x - 18, top + 96, 36, 36 * can.height / can.width); }
        ctx.font = `800 12px ${FONT}`; ctx.fillStyle = '#2b2a33'; ctx.fillText('UNC-BE-GONE™', x, top + 196, w - 16); ctx.font = `700 11px ${FONT}`; ctx.fillText('3 payments of your aura', x, top + 214, w - 16);
        rr(ctx, x - w / 2 + 10, top + hh - 34, w - 20, 24, 12); ctx.fillStyle = 'rgba(20,22,28,0.85)'; ctx.fill(); ctx.font = `800 12px ${FONT}`; ctx.fillStyle = '#fff';
        ctx.fillText(!h.t0 ? 'Ad · 3' : !h.ready ? `Ad · ${Math.max(1, 3 - Math.floor(clock - h.t0))}` : 'Skip Ad ▶|  (it fell off)', x, top + hh - 21.5); ctx.restore();
        if (h.ready && !h.gone) { const u = clamp((clock - h.hop) / 0.35, 0, 1), fx = ((h.from2 !== undefined ? h.from2 : h.wall) + 0.5) * T, sx = lerp(fx, (h.stop + 0.5) * T, u), sy = 13 * T - 16 - Math.sin(u * Math.PI) * 46, run = u < 1;
          ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); for (const d of [-9, 9]) { const k = run ? Math.sin(clock * 30 + d) * 5 : 0; ctx.moveTo(sx + d, sy + 8); ctx.lineTo(sx + d + k, sy + 16); } ctx.stroke(); // legs
          rr(ctx, sx - 30, sy - 11, 60, 22, 11); ctx.fillStyle = 'rgba(20,22,28,0.9)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#f4f1ea'; ctx.stroke(); ctx.font = `800 12px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Skip ▶|', sx, sy + 1); }
        continue;
      }
      if (h.type === 'chain') { // the dominoes, the tall one (it falls over the gap), and what comes flying at them
        const D = h.dom || [], ds = h.ds || [];
        const fallen = (kind, base, H, a, wcap) => { const im = wa(kind); if (!im) { ctx.save(); ctx.translate(base * T, 13 * T); ctx.rotate(-a); rr(ctx, -6, -H, 12, H, 4); paint(ctx, '#8b6a43', 3); ctx.restore(); return; } const w = Math.min(H * im.width / im.height, wcap); ctx.save(); ctx.translate(base * T, 13 * T - Math.sin(a) * Math.min(w, 34) / 2); ctx.rotate(-a); ctx.drawImage(im, -w / 2, -H, w, H); ctx.restore(); };
        for (let k = D.length - 1; k >= 0; k--) fallen(D[k].kind, D[k].base, D[k].H * T, (ds[k] && ds[k].ang) || 0, 2.4 * T);
        fallen('pole', h.base, (h.base - h.x0 + 0.4) * T, h.ang || 0, 1.6 * T);
        const hitX = D.length ? D[0].base : h.base;
        if (h.go && (!h.hit0 || clock - h.hit0 < 0.45)) { const pj = wa('pj'), u = h.hit0 ? clamp((clock - h.hit0) / 0.45, 0, 1) : 0, x = h.hit0 ? hitX * T + 18 + u * 14 : h.px, y = h.hit0 ? lerp(h.py, 12.5 * T, u * u) : h.py;
          ctx.save(); ctx.translate(x, y); ctx.rotate(-clock * 12); if (pj) { const d = 36, dh = d * pj.height / pj.width; ctx.drawImage(pj, -d / 2, -dh / 2, d, dh); } else { ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); paint(ctx, '#c0392b', 3); } ctx.restore(); }
        continue;
      }
      if (h.type === 'pow') { if (h.got) continue; // a power-up: the painted thing itself, floating, its light on the floor under it, a few sparkles
        const P = POW[h.k], im = P.art ? propArt(P.art) : null, bob = Math.sin(clock * 2.6 + h.x) * 5, x = h.bx, y = 12.15 * T + bob, fy = 13 * T;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 + 0.1 * Math.sin(clock * 4); ctx.drawImage(popGlow(P.col), x - 40, fy - 20, 80, 34); ctx.globalAlpha = 0.6 + 0.15 * Math.sin(clock * 4); ctx.drawImage(popGlow(P.col), x - 36, y - 36, 72, 72); ctx.restore(); // the pool of light, the aura round it
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, fy - 1, 10 - bob * 0.4, 3, 0, 0, Math.PI * 2); ctx.fill(); // its shadow breathes as it bobs
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(clock * 1.8 + h.x) * 0.12);
        if (h.k === 'moon') { ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(40,50,90,0.95)'; ctx.beginPath(); ctx.arc(6, -4, 10, 0, Math.PI * 2); ctx.fill(); }
        else if (im) { const box = 46, sc2 = Math.min(box / im.width, box / im.height), ww = im.width * sc2, h2 = im.height * sc2; ctx.drawImage(im, -ww / 2, -h2 / 2, ww, h2); } // bright, not tinted: a power-up should pop
        ctx.restore();
        for (let q = 0; q < 3; q++) { const a = clock * 1.7 + q * 2.1 + h.x, r = 20 + Math.sin(clock * 3 + q) * 3, sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * 0.6, tw = 0.5 + 0.5 * Math.sin(clock * 6 + q * 2); ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * tw})`; ctx.fillRect(sx - 1, sy - 1, 2 + tw, 2 + tw); } // sparkles
        continue; }
      if (h.type === 'kick') { // the pole on the near side (falls right, over the gap) and the ball
        const im = wa('pole'), H = (h.g1 - h.pole + 1.6) * T, a = h.ang || 0;
        if (im) { const w = Math.min(H * im.width / im.height, 1.6 * T); ctx.save(); ctx.translate(h.pole * T, 13 * T - Math.sin(a) * Math.min(w, 34) / 2); ctx.rotate(a); ctx.drawImage(im, -w / 2, -H, w, H); ctx.restore(); }
        const pj = wa('pj'), R = 0.5 * T; if (h.by > LH + 60) continue; ctx.save(); ctx.translate(h.bx, h.by); ctx.rotate(h.bx / R); if (pj) { const d = 2 * R + 6, dh = d * pj.height / pj.width; ctx.drawImage(pj, -d / 2, -dh / 2, d, dh); } else { ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); paint(ctx, '#c0392b', 3); } ctx.restore();
        continue; }
      if (h.type === 'flip') { // the switches hanging on their cables; the platforms that are not there right now, as dashed outlines
        const off = h.st === 'b' ? h.A : h.B; ctx.save(); ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(244,241,234,0.45)'; for (const [a, b] of off) ctx.strokeRect(a * T + 2, 13 * T + 2, (b - a + 1) * T - 4, T - 4); ctx.restore();
        const sim = worldArt('x_switch');
        for (const sw of h.sw) { const x = (sw + 0.5) * T, y = 10 * T, hit = h.swAt === sw && clock - h.cool < 0.25 ? Math.sin((clock - h.cool) * 40) * 3 : 0;
          ctx.strokeStyle = 'rgba(20,20,26,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y + 2); ctx.stroke();
          if (sim) { const ww = 26, hh = ww * sim.height / sim.width; ctx.save(); ctx.translate(x, y + hit); if (h.st === 'b') ctx.scale(-1, 1); ctx.drawImage(sim, -ww / 2, 0, ww, Math.min(hh, 46)); ctx.restore(); } else { rr(ctx, x - 12, y + hit, 24, 30, 4); paint(ctx, '#7c808b', 2.5); } }
        continue; }
      if (h.type === 'tell') { const im = worldArt(['prop_pigeon', 'cr_squirrel', 'cr_cat', 'cr_cow', 'cr_vacuum'][Math.max(0, Math.min(4, themeIdx))]); if (im) { const hh = [30, 26, 34, 40, 14][Math.max(0, Math.min(4, themeIdx))], ww = hh * im.width / im.height; ctx.drawImage(im, h.bx - ww / 2, h.by - hh, ww, hh); } continue; }
      if (h.type === 'chaser') { if (!h.on) continue; const R = h.R * T, im = wa('pj'); // the giant: this world's thing, tumbling
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(h.bx, 13 * T + 3, R * 0.9, 8, 0, 0, Math.PI * 2); if (!h.sunk) ctx.fill();
        ctx.save(); ctx.translate(h.bx, h.by); ctx.rotate(h.bx / R); if (im) { const d = 2 * R + 14, dh = d * im.height / im.width; ctx.drawImage(im, -d / 2, -dh / 2, d, dh); } else { ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); paint(ctx, '#c0392b', 4); } ctx.restore();
        if (!h.sunk && Math.random() < 0.5) burst(h.bx - R * 0.8, 13 * T - 4, 1, ['#8a7a6a']);
        continue;
      }
      if (h.type === 'moon') { if (h.got) continue; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(popGlow('#9fb4ff'), h.bx - 32, h.by - 32, 64, 64); ctx.restore(); // a bubble with a moon in it
        ctx.beginPath(); ctx.arc(h.bx, h.by, 15, 0, Math.PI * 2); ctx.fillStyle = 'rgba(200,215,255,0.22)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(230,240,255,0.8)'; ctx.stroke();
        ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(h.bx, h.by, 8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(40,50,90,0.9)'; ctx.beginPath(); ctx.arc(h.bx + 4, h.by - 3, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(h.bx - 9, h.by - 9, 3, 3); continue; }
      if (h.type === 'slam') { // first its shadow, growing; then the thing itself, painted for this world, slamming down and lifting away
        if (!h.on || h.e > 2.6) continue; const e = h.e, x0 = h.x0 * T, x1 = (h.x1 + 1) * T, w = x1 - x0, cx = (x0 + x1) / 2, sh = clamp(e / 0.7, 0, 1) * (e > 1.7 ? clamp(1 - (e - 1.7) / 0.6, 0, 1) : 1);
        ctx.fillStyle = `rgba(0,0,0,${0.5 * sh})`; ctx.beginPath(); ctx.ellipse(cx, 13 * T + 2, w / 2 * (0.35 + 0.65 * clamp(e / 0.7, 0, 1)), 12, 0, 0, Math.PI * 2); ctx.fill();
        const im = wa('drop'); if (!im) continue;
        const ih = w * im.height / im.width, fall = e < 0.6 ? 0 : clamp((e - 0.6) / 0.18, 0, 1), up = e > 1.7 ? clamp((e - 1.7) / 0.9, 0, 1) : 0;
        const bottom = lerp(-ih - 300, 13 * T + 4, fall * fall) - up * up * (ih + 900) + (e > 0.78 && e < 0.9 ? Math.sin((e - 0.78) * 60) * 4 : 0);
        ctx.drawImage(im, x0, bottom - ih, w, ih);
        continue;
      }
      if (h.type === 'peel') { const u = h.got ? Math.min(1, (clock - h.got) / 0.7) : 0, x = h.bx + (h.dir || 1) * u * 60, y = 13 * T - 2 - Math.sin(u * Math.PI) * 50; if (u < 1) { const im = worldArt('x_peel'); ctx.save(); ctx.translate(x, y); ctx.rotate(u * 9); if (im) ctx.drawImage(im, -24, -20, 48, 24); else { ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.ellipse(0, -6, 18, 6, 0, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); } continue; } // a real banana peel; it flies off when you step on it
      if (h.type === 'can') { if (h.got) continue; const b = Math.sin(clock * 3) * 2, im = worldArt('x_can'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25; ctx.drawImage(popGlow('#b8ff2e'), h.bx - 26, 13 * T - 52, 52, 52); ctx.restore(); if (im) ctx.drawImage(im, h.bx - 8, 13 * T - 42 + b, 16, 41); else { rr(ctx, h.bx - 8, 13 * T - 32 + b, 16, 32, 4); paint(ctx, '#1d1f24', 2.5); } continue; } // a power-up: it glows
      if (h.type === 'bouncer') { // a big man in a black suit and sunglasses, arms crossed, behind a velvet rope on two brass posts
        const x = h.bx, y = 13 * T, sh = h.shove && clock - h.shove < 0.25 ? Math.sin((clock - h.shove) * 40) * 4 : 0;
        for (const px of [x - 34, x - 4]) { rr(ctx, px - 3, y - 30, 6, 30, 2); paint(ctx, '#d4a73a', 2); ctx.beginPath(); ctx.arc(px, y - 31, 5, 0, Math.PI * 2); paint(ctx, '#e8c25a', 2); }
        ctx.strokeStyle = '#c0182a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 34, y - 28); if (h.open) ctx.quadraticCurveTo(x - 38, y - 14, x - 32, y - 2); else ctx.quadraticCurveTo(x - 19, y - 16, x - 4, y - 28); ctx.stroke(); // Rizz: the rope hangs open
        ctx.save(); ctx.translate(x + 10 + sh + (h.open ? 26 : 0), y - (h.jy || 0));
        rr(ctx, -18, -64, 36, 64, 10); paint(ctx, '#1d1d24', 3); rr(ctx, -5, -60, 10, 22, 3); ctx.fillStyle = '#e9e6df'; ctx.fill(); ctx.fillStyle = '#c0182a'; ctx.fillRect(-2, -58, 4, 16); // suit, shirt, tie
        rr(ctx, -22, -46, 44, 12, 6); paint(ctx, '#26262e', 2.5); // crossed arms
        ctx.beginPath(); ctx.arc(0, -78, 15, 0, Math.PI * 2); paint(ctx, '#b07a56', 3); rr(ctx, -13, -84, 26, 8, 3); ctx.fillStyle = '#0b0b10'; ctx.fill(); // head, sunglasses
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-9, -83, 5, 2); ctx.restore();
        continue;
      }
      if (h.type === 'plank') { // the plank on its ropes, and the saw that comes for the ropes (not for you)
        const x0 = h.x0 * T, x1 = (h.x1 + 1) * T, fall = h.c2 ? Math.min(1, (clock - h.c2) / 0.35) : 0, tilt = h.c1 && !h.c2 ? 0.12 : 0, y = h.by + fall * fall * (13 * T - h.by);
        if (!h.down) {
          ctx.strokeStyle = '#8b6a43'; ctx.lineWidth = 3; if (!h.c2) { ctx.beginPath(); ctx.moveTo(x0 + 12, 0); ctx.lineTo(x0 + 12, y); ctx.stroke(); } if (!h.c1) { ctx.beginPath(); ctx.moveTo(x1 - 12, 0); ctx.lineTo(x1 - 12, y); ctx.stroke(); }
          const pim = propArt('prop_plank2'); if (pim) { ctx.save(); ctx.translate(x0, y); ctx.rotate(tilt); ctx.drawImage(pim, 0, 228, 520, 72, -8, -16, x1 - x0 + 16, 30); ctx.restore(); } else { // painted: the board strip of the Higgsfield plank; the ropes are drawn above
          ctx.save(); ctx.translate(x0, y); ctx.rotate(tilt + fall * 0); rr(ctx, 0, -8, x1 - x0, 16, 4); paint(ctx, '#a8763f', 3); ctx.strokeStyle = 'rgba(21,22,28,0.35)'; ctx.lineWidth = 1.5; for (let q = 40; q < x1 - x0; q += 40) { ctx.beginPath(); ctx.moveTo(q, -7); ctx.lineTo(q, 7); ctx.stroke(); } ctx.restore(); }
        } else { const pim = propArt('prop_plank2'); if (pim) ctx.drawImage(pim, 0, 228, 520, 72, x0 - 8, 13 * T - 14, x1 - x0 + 16, 30); } // fallen: it lies on the bridge it became
        if (h.go && h.sx > (h.x0 - 3) * T && texOk(TEX.saw)) { ctx.save(); ctx.translate(h.sx, h.by - 2); ctx.rotate(-clock * 18); ctx.drawImage(TEX.saw, -26, -26, 52, 52); ctx.restore(); } // the world's own saw
        else if (h.go && h.sx > (h.x0 - 3) * T) { const r = 20; ctx.save(); ctx.translate(h.sx, h.by - 2); ctx.rotate(-clock * 18); ctx.beginPath(); for (let q = 0; q < 16; q++) { const a = q / 16 * Math.PI * 2, rr2 = q % 2 ? r : r * 0.78; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); paint(ctx, '#c9ced6', 2.5); ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fillStyle = '#15161c'; ctx.fill(); ctx.restore(); }
        continue;
      }
      if (h.type === 'fan' && h.style === 'water') { // a park fountain: a stone basin at the bottom of the pit and a column of water that carries you
        const x0 = h.x * T, w = h.w * T, y = h.y * T, top = y - h.h * T;
        for (let q = 0; q < 26; q++) { const ph = (clock * 1.3 + q * 0.19) % 1, sx = x0 + 10 + (q * 37 % (w - 20)), sy = y - ph * (y - top); ctx.fillStyle = `rgba(150,215,255,${0.75 * (1 - ph)})`; ctx.beginPath(); ctx.arc(sx + Math.sin(ph * 6 + q) * 4, sy, 3 + (1 - ph) * 2, 0, Math.PI * 2); ctx.fill(); }
        ctx.strokeStyle = 'rgba(170,225,255,0.35)'; ctx.lineWidth = 10; ctx.lineCap = 'round'; for (let q = 0; q < 3; q++) { const sx = x0 + w * (0.25 + q * 0.25); ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + Math.sin(clock * 3 + q) * 6, top + 20); ctx.stroke(); }
        rr(ctx, x0 - 6, y - 16, w + 12, 18, 6); paint(ctx, '#8d8f96', 3); ctx.fillStyle = 'rgba(120,200,255,0.55)'; rr(ctx, x0, y - 13, w, 7, 3); ctx.fill();
        continue;
      }
      if (h.type === 'dish') { // a rooftop satellite dish on a pole: faces up, turns toward you, and its rim glows before it fires
        const b = hazards.find(q => q.id === h.beam), hot = b && (b.live || b.pre), x = h.bx, y = h.by, tx = b ? b.ex : x - 200, ty = b ? b.ey : 13 * T;
        ctx.lineCap = 'round'; ctx.strokeStyle = '#15161c'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, 13 * T); ctx.lineTo(x, y + 8); ctx.stroke(); ctx.strokeStyle = '#8b93a3'; ctx.lineWidth = 3.5; ctx.stroke();
        const ang = -Math.PI / 2 + ((Math.atan2(ty - y, tx - x)) + Math.PI / 2) * (h.aim || 0);
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.beginPath(); ctx.ellipse(-4, 0, 9, 22, 0, 0, Math.PI * 2); paint(ctx, '#d9dde3', 2.6); ctx.beginPath(); ctx.ellipse(-2, 0, 5, 15, 0, 0, Math.PI * 2); ctx.fillStyle = '#b9bfc8'; ctx.fill();
        ctx.strokeStyle = '#15161c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(20, 0); ctx.lineTo(0, 14); ctx.stroke();
        ctx.fillStyle = hot ? '#ff2e63' : '#5b6069'; ctx.beginPath(); ctx.arc(21, 0, hot ? 5.5 + Math.sin(clock * 30) * 1.2 : 4, 0, Math.PI * 2); ctx.fill();
        if (hot) { ctx.strokeStyle = 'rgba(255,46,99,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(-4, 0, 10, 23, 0, 0, Math.PI * 2); ctx.stroke(); }
        ctx.restore(); continue;
      }
      if (h.type === 'glitch') { // a lag zone: blocks of static and an RGB split that never sit still
        const x0 = h.x0 * T, y0 = h.y0 * T, w = (h.x1 - h.x0 + 1) * T, hh = (h.y1 - h.y0 + 1) * T, f = Math.floor(clock * 14);
        for (let q = 0; q < 7; q++) { const r = ((f * 31 + q * 17) % 97) / 97, r2 = ((f * 13 + q * 29) % 89) / 89; ctx.fillStyle = q % 3 === 0 ? 'rgba(255,46,99,0.28)' : q % 3 === 1 ? 'rgba(62,242,255,0.26)' : 'rgba(255,255,255,0.18)'; ctx.fillRect(x0 + r * w, y0 + r2 * hh, 10 + r2 * 34, 3 + r * 6); }
        continue;
      }
      if (h.type === 'beam' && h.fire) { // a vent in the floor: smoke and a glow first, then a column of flame
        const x = h.bx, y0 = Math.max(h.by, h.ey), hgt = Math.abs(h.by - h.ey);
        if (h.pre) { for (let q = 0; q < 4; q++) { const ph = (clock * 2.2 + q * 0.25) % 1; ctx.fillStyle = `rgba(90,80,80,${0.55 * (1 - ph)})`; ctx.beginPath(); ctx.arc(x + Math.sin(q * 2 + clock * 3) * 6, y0 - 8 - ph * 46, 5 + ph * 9, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = 'rgba(255,120,40,0.3)'; ctx.beginPath(); ctx.ellipse(x, y0 - 4, 24, 9, 0, 0, Math.PI * 2); ctx.fill(); }
        if (h.live) { const fl = (k, w, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - w, y0 - 3); for (let q = 0; q <= 8; q++) ctx.lineTo(x - (w * (1 - q / 9) + Math.sin(clock * 30 + q * 1.7 + k) * 3), y0 - 3 - hgt * q / 8); for (let q = 8; q >= 0; q--) ctx.lineTo(x + w * (1 - q / 9) + Math.sin(clock * 27 + q * 2.1 + k) * 3, y0 - 3 - hgt * q / 8); ctx.closePath(); ctx.fill(); };
          fl(0, 17, 'rgba(255,70,20,0.85)'); fl(1, 11, 'rgba(255,170,40,0.95)'); fl(2, 5, 'rgba(255,240,180,0.95)'); }
        { const im = propArt('prop_vent'); if (im) { ctx.drawImage(im, x - 20, y0 - 9, 40, 10); if (!(h.live || h.pre)) { ctx.fillStyle = 'rgba(30,20,20,0.55)'; ctx.fillRect(x - 17, y0 - 7, 34, 6); } } else { rr(ctx, x - 16, y0 - 7, 32, 9, 3); paint(ctx, '#2a2326', 2.5); ctx.fillStyle = h.live || h.pre ? '#ff8a2a' : '#5a4a46'; rr(ctx, x - 10, y0 - 5, 20, 3.5, 1.5); ctx.fill(); } } // a cold vent: the slots go dark
        continue;
      }
      if (h.type === 'jet') { // a sprinkler head on the floor; on, arcs of water along its push; a sputter just before
        const x = h.bx, y = (h.y + 1) * T, d = h.dir, Lx = h.len * T, hs = (h.hgt || 3) * T * 0.3;
        if (h.live || h.pre) { const n = h.live ? 24 : 6;
          if (h.live) { ctx.strokeStyle = 'rgba(160,220,255,0.25)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; for (let ln = 0; ln < 3; ln++) { ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.quadraticCurveTo(x + d * Lx / 2, y - 18 - (ln + 1) * hs * 1.6, x + d * Lx, y - 14); ctx.stroke(); } }
          for (let q = 0; q < n; q++) { const ph = (clock * (h.live ? 2.4 : 0.7) + q / n) % 1, ln = q % 3, xx = x + d * ph * Lx * (h.live ? 1 : 0.25), yy = y - 18 - 4 * ph * (1 - ph) * (ln + 1) * hs * (h.live ? 1 : 0.3); ctx.fillStyle = `rgba(150,215,255,${h.live ? 0.9 - ph * 0.5 : 0.6})`; ctx.beginPath(); ctx.arc(xx, yy, h.live ? 3.5 : 2.4, 0, Math.PI * 2); ctx.fill(); }
        }
        { const im = propArt('prop_sprinkler'); if (im) { ctx.save(); ctx.translate(x, y); ctx.scale(d, 1); ctx.drawImage(im, -15, -26, 32, 26); ctx.restore(); } else { rr(ctx, x - 10, y - 12, 20, 12, 3); paint(ctx, '#4f7a46', 2.5); rr(ctx, x - 4, y - 21, 8, 10, 2); paint(ctx, '#c9d6dc', 2); ctx.fillStyle = '#15161c'; ctx.fillRect(x + d * 3 - 1.5, y - 18, 3, 3); } }
        continue;
      }
      if (h.type === 'msg') { // a chat bubble over the platform it makes: "typing…" first, then the message; a deleted one says so before you trust it
        if (!h.st || h.st === 3) continue;
        const x0 = h.x0 * T - 4, w = (h.x1 - h.x0 + 1) * T + 8, y = h.y * T - 2;
        if (h.st === 1) { rr(ctx, x0 + w / 2 - 34, y - 2, 68, 32, 15); paint(ctx, '#2b2750', 2.5); for (let q = 0; q < 3; q++) { ctx.fillStyle = `rgba(220,215,255,${0.35 + 0.65 * Math.max(0, Math.sin(clock * 9 - q * 0.9))})`; ctx.beginPath(); ctx.arc(x0 + w / 2 - 14 + q * 14, y + 14, 4.5, 0, Math.PI * 2); ctx.fill(); } continue; }
        rr(ctx, x0, y, w, T + 2, 14); paint(ctx, h.del ? '#3a3650' : h.me ? '#7c5cff' : '#efeaff', 2.8);
        ctx.font = `${h.del ? 'italic ' : ''}600 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = h.del ? 'rgba(230,225,255,0.6)' : h.me ? '#fff' : '#241f3d'; ctx.fillText(h.text || 'trust me', x0 + w / 2, y + T / 2, w - 12);
        if (h.stood && h.life && !h.del) { ctx.fillStyle = 'rgba(255,46,99,0.9)'; ctx.fillRect(x0 + 10, y + T - 5, (w - 20) * clamp(1 - h.k / h.life, 0, 1), 3); } // the unsend timer
        continue;
      }
      if (h.type === 'echo') { // your INSTANT REPLAY: you, lag s ago, walking your exact steps. A glitchy copy of your own skin, tagged, between a REC line and a stop line
        const lab = (x, txt, col, blink) => { ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 0.8; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.moveTo(x, 13 * T); ctx.lineTo(x, 8.6 * T); ctx.stroke(); ctx.setLineDash([]); ctx.font = `800 14px ${FONT}`; const w = ctx.measureText(txt).width + 18, y = 8.6 * T - 28; ctx.globalAlpha = blink && Math.sin(clock * 6) < 0 ? 0.6 : 0.95; rr(ctx, x - w / 2, y, w, 24, 12); ctx.fillStyle = 'rgba(8,12,22,0.88)'; ctx.fill(); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 12.5); ctx.restore(); };
        if (!h.on || h.done || h.ex === undefined) continue;
        { const cx = h.ex + h.ew / 2, cy = h.ey + h.eh / 2, j = Math.random() < 0.07 ? (Math.random() - 0.5) * 10 : 0, fx = typeof ctx.filter === 'string' && !lowFx();
          const copy = (dx, f, a) => { ctx.save(); ctx.globalAlpha = a; if (fx) ctx.filter = f; ctx.translate(cx + dx + j, cy); if (h.ef < 0) ctx.scale(-1, 1); drawPlayer(0, 0, 1, 0, SKINS[skin], h.em ? 'walk' : 'idle'); ctx.restore(); };
          if (fx) { copy(-4, 'sepia(1) saturate(8) hue-rotate(275deg)', 0.65); copy(4, 'sepia(1) saturate(8) hue-rotate(140deg)', 0.65); copy(0, 'grayscale(1) brightness(0.5)', 0.85); } // a dark you with magenta and cyan fringes: a replay, not you
          else { // phones: the same read without filters (they run on the CPU there): two coloured outlines, then you, darkened
            ctx.save(); ctx.lineWidth = 3; for (const [dx, col] of [[-4, 'rgba(255,46,99,0.75)'], [4, 'rgba(62,242,255,0.75)']]) { ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(cx + dx + j, cy - 20, 10, 0, Math.PI * 2); ctx.moveTo(cx + dx + j, cy - 10); ctx.lineTo(cx + dx + j, cy + 8); ctx.moveTo(cx + dx + j - 7, cy + 22); ctx.lineTo(cx + dx + j, cy + 8); ctx.lineTo(cx + dx + j + 7, cy + 22); ctx.stroke(); } ctx.restore();
            copy(0, '', 0.8); ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#0a0614'; ctx.beginPath(); ctx.arc(cx + j, cy - 20, 11, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(cx + j - 4, cy - 10, 8, 20); ctx.restore(); }
          ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#9fe8ff'; for (let y = cy - 26; y < cy + 22; y += 4) ctx.fillRect(cx - 16, y, 32, 1.5); ctx.restore(); // scanlines
          ctx.save(); ctx.font = `800 12px ${FONT}`; const tag = `⏪ YOU · ${(h.lg || h.lag).toFixed(1)} s AGO${TIE('menace') ? ' (scared)' : ''}`, w = ctx.measureText(tag).width + 14; rr(ctx, cx - w / 2, cy - 58, w, 20, 10); ctx.fillStyle = 'rgba(8,12,22,0.85)'; ctx.fill(); ctx.fillStyle = '#ff7a95'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, cx, cy - 47.5); ctx.restore(); }
        continue;
      }
      if (h.type === 'gum') { // pink, glossy, a few drips and a bubble
        const x0 = h.x0 * T, x1 = (h.x1 + 1) * T, y = h.y * T; rr(ctx, x0 + 1, y - 5, x1 - x0 - 2, 10, 5); paint(ctx, '#ff8fd8', 2.5);
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; rr(ctx, x0 + 8, y - 3, x1 - x0 - 16, 2.4, 1.2); ctx.fill();
        for (let d = x0 + 16; d < x1 - 8; d += 34) { rr(ctx, d, y + 3, 7, 7 + ((d * 7) % 9), 3.5); paint(ctx, '#ff8fd8', 2); }
        const bx = x0 + ((clock * 14) % Math.max(1, x1 - x0 - 30)) + 15, br = 4 + Math.sin(clock * 5) * 1.5; ctx.beginPath(); ctx.arc(bx, y - 7, br, 0, Math.PI * 2); paint(ctx, '#ffc2ea', 1.6); continue;
      }
      if (h.type === 'fan' && h.drop) { // the downdraft: housing on top, streaks falling down the shaft while it blows, blades turning over as it spins up
        const x0 = h.x * T, w = h.w * T, y = (h.y - h.h) * T, on = h.live, warm = !on && h.u < 0.5;
        if (on) { ctx.strokeStyle = 'rgba(244,241,234,0.42)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); for (let q = 0; q < h.w * 2; q++) { const sx = x0 + 10 + q * (w - 20) / (h.w * 2 - 1), ph0 = (clock * 1.8 + q * 0.37) % 1, up = TIE('delulu'), ph = up ? 1 - ph0 : ph0, sy = y + 30 + ph * (h.h + 1) * T, d = up ? -1 : 1; ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - d * 30 * (1 - ph0)); ctx.moveTo(sx - 5, sy - d * 7); ctx.lineTo(sx, sy); ctx.lineTo(sx + 5, sy - d * 7); } /* Delulu: it blows up for her */ ctx.stroke(); }
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x0 + w / 2 - 2, y - 40, 4, 40); // the rod it hangs from
        rr(ctx, x0 + 3, y - 4, w - 6, 26, 8); paint(ctx, IRON, 3);
        for (let q = 0; q < h.w; q += 2) { const cx = x0 + Math.min(q + 1, h.w - 0.5) * T, a = on ? clock * 24 : warm ? clock * 8 : 0.6; ctx.beginPath(); ctx.arc(cx, y + 9, 11, 0, Math.PI * 2); paint(ctx, SLATE, 2.5); ctx.strokeStyle = BONE; ctx.lineWidth = 3; ctx.beginPath(); for (let b = 0; b < 3; b++) { ctx.moveTo(cx, y + 9); ctx.lineTo(cx + Math.cos(a + b * 2.09) * 9, y + 9 + Math.sin(a + b * 2.09) * 9); } ctx.stroke(); }
        ctx.fillStyle = on ? '#ff4d3d' : warm ? '#ffb02e' : '#77748c'; ctx.beginPath(); ctx.arc(x0 + 12, y + 2, 3.5, 0, Math.PI * 2); ctx.fill(); continue;
      }
      if (h.type === 'fan') { // a housing with blades at the bottom; when it is on, streaks rising through the column it lifts
        const x0 = h.x * T, w = h.w * T, y = h.y * T, on = h.on !== false;
        if (on) { ctx.strokeStyle = 'rgba(244,241,234,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); for (let q = 0; q < h.w * 2; q++) { const sx = x0 + 12 + q * (w - 24) / (h.w * 2 - 1), ph = (clock * 1.5 + q * 0.37) % 1, sy = y - ph * h.h * T; ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 26 * (1 - ph)); } ctx.stroke(); }
        rr(ctx, x0 + 3, y + 4, w - 6, 26, 8); paint(ctx, IRON, 3);
        for (let q = 0; q < h.w; q += 2) { const cx = x0 + (q + 1) * T, a = on ? clock * 22 : 0.6; ctx.beginPath(); ctx.arc(cx, y + 17, 11, 0, Math.PI * 2); paint(ctx, SLATE, 2.5); ctx.strokeStyle = BONE; ctx.lineWidth = 3; ctx.beginPath(); for (let b = 0; b < 3; b++) { ctx.moveTo(cx, y + 17); ctx.lineTo(cx + Math.cos(a + b * 2.09) * 9, y + 17 + Math.sin(a + b * 2.09) * 9); } ctx.stroke(); }
        ctx.fillStyle = on ? '#7bd04a' : '#77748c'; ctx.beginPath(); ctx.arc(x0 + 12, y + 10, 3, 0, Math.PI * 2); ctx.fill(); continue;
      }
      if (h.type === 'coin') { // every coin is drawn the same: the real one, the fake one and the one you can stand on
        const sq = h.solid ? 1 : Math.abs(Math.cos(clock * 2.4 + h.x)), gl = ((clock * 0.9 + h.x * 0.37) % 1.6) / 0.5;
        if ((h.fake || h.lie) && SEES()) ghostTag(h.bx, h.by - 34, h.lie ? 'TRAP' : 'FAKE', h.lie ? '#ff7a95' : '#bfe3ff');
        ctx.save(); ctx.translate(h.bx, h.by); ctx.scale(0.22 + 0.78 * sq, 1); if (h.fake && SEES()) ctx.globalAlpha *= 0.3; // Ghost sees through the fakes
        ctx.beginPath(); ctx.arc(0, 2, 17, 0, Math.PI * 2); paint(ctx, '#a87f00', 0); ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); paint(ctx, YEL, 3);
        ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, Math.PI * 2); ctx.fillStyle = '#ffdf4a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#b89400'; ctx.stroke();
        ctx.font = `400 17px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#8a6a00'; ctx.fillText('A', 0, 1.5);
        if (gl < 1) { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 15.5, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.moveTo(-22 + gl * 40, 18); ctx.lineTo(-16 + gl * 40, 18); ctx.lineTo(-4 + gl * 40, -18); ctx.lineTo(-10 + gl * 40, -18); ctx.fill(); ctx.restore(); }
        ctx.restore(); continue;
      }
      if (h.type === 'npc') { // a grey bystander: idle sway, waves when talking, looks at you
        const nx = (h.x + 0.5) * T + (h.px || 0), ny = (h.y + 1) * T, wave = h.said && clock - (h.wt || (h.wt = clock)) < 1.5, step = Math.sin(clock * 7) * 3;
        ctx.save(); ctx.translate(nx, ny); if ((h.face || 1) < 0) ctx.scale(-1, 1);
        ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; const sw = Math.sin(clock * 1.7) * 1.5;
        ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(sw, -14); ctx.moveTo(sw, -14); ctx.lineTo(-5 - step, 0); ctx.moveTo(sw, -14); ctx.lineTo(5 + step, 0); ctx.stroke(); // body + legs (shuffling)
        ctx.fillStyle = h.col || '#4b5260'; ctx.beginPath(); ctx.moveTo(-6, -27); ctx.lineTo(6, -27); ctx.lineTo(5, -13); ctx.lineTo(-5, -13); ctx.closePath(); ctx.fill(); // hoodie
        ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(-7, -14); ctx.moveTo(0, -24); if (wave) { const a = Math.sin(clock * 14) * 0.5; ctx.lineTo(8 + Math.cos(a) * 8, -32 - Math.sin(a) * 6); } else ctx.lineTo(7, -14); ctx.stroke(); // arms
        ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.arc(0, -35, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#374151'; ctx.fillRect(1, -37, 2, 2); ctx.fillRect(4, -37, 2, 2);
        if (!h.said && Math.abs(p.x + p.w / 2 - nx) < 220) { ctx.fillStyle = 'rgba(244,241,234,0.8)'; ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('…', 0, -50); }
        ctx.restore(); continue;
      }
      if (h.type === 'drop') {
        if (h.st === 2) continue;
        const hx = (h.x + 0.5) * T, top = h.st ? h.py - 34 : (h.y + 1) * T, near = Math.abs(p.x + p.w / 2 - hx), wob = !h.st && near < 140 ? Math.sin(clock * 30) * 1.5 : 0;
        if (!h.st && near >= 170 && !SEES()) continue; // hidden: it is only there once you are close enough for it to matter (Ghost sees them all)
        if (!h.st && SEES()) ghostTag(hx, top - 18, h.dud ? 'FAKE' : 'FALLS', h.dud ? '#bfe3ff' : '#ff7a95');
        ctx.save(); ctx.translate(hx + wob, top); if (!h.st) ctx.globalAlpha *= (SEES() ? 1 : clamp((170 - near) / 30, 0, 1)) * (h.dud && SEES() ? 0.3 : 1);
        if (texOk(TEX.icicle)) ctx.drawImage(TEX.icicle, -9, 0, 18, 34); else {
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.lineTo(3, 18); ctx.lineTo(0, 34); ctx.lineTo(-3, 18); ctx.closePath(); paint(ctx, '#cfeeff', 2.5);
        ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(-1.7, 25); ctx.lineTo(0, 34); ctx.lineTo(1.7, 25); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-5, 3, 2, 12); }
        if (wob) { ctx.fillStyle = 'rgba(200,235,255,0.8)'; ctx.beginPath(); ctx.arc(0, 36 + (clock * 60) % 10, 1.6, 0, Math.PI * 2); ctx.fill(); } // a drip: the tell
        ctx.restore(); continue;
      }
      if (h.type === 'cam') {
        if (h.ex === undefined) continue;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,40,40,0.18)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(h.bx, h.by); ctx.lineTo(h.ex, h.ey); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,90,80,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(h.bx, h.by); ctx.lineTo(h.ex, h.ey); ctx.stroke();
        ctx.fillStyle = 'rgba(255,120,100,0.8)'; ctx.beginPath(); ctx.arc(h.ex, h.ey, 5 + Math.sin(clock * 40) * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // the camera: a dark dome on a bracket, red LED, lens pointing down the beam
        const ang = Math.atan2(h.ey - h.by, h.ex - h.bx);
        ctx.fillStyle = '#2b2e34'; ctx.fillRect(h.bx - 12, h.by - 6, 24, 6);
        ctx.save(); ctx.translate(h.bx, h.by); ctx.rotate(ang);
        if (texOk(TEX.camera)) { if (Math.cos(ang) < 0) ctx.scale(1, -1); ctx.drawImage(TEX.camera, -12, -11, 32, 22); } else {
        rr(ctx, -13, -9, 31, 18, 6); paint(ctx, SLATE, 2.5); ctx.beginPath(); ctx.arc(18, 0, 5.5, 0, Math.PI * 2); paint(ctx, RED, 2.5); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(16.5, -1.5, 1.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        ctx.fillStyle = Math.floor(clock * 2) % 2 ? '#ff2e2e' : '#5a1010'; ctx.beginPath(); ctx.arc(h.bx - 8, h.by + 4, 2.2, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      if (h.type === 'flag') {
        if (h.st === 3) continue;
        const bx = (h.x + 0.5) * T + (h.wx || 0), by = (h.y + 1) * T, walk = h.st === 2, hop = walk ? Math.abs(Math.sin(clock * 14)) * 6 : 0, lean = h.st === 1 ? Math.sin(clock * 20) * 0.08 : walk ? 0.25 : 0;
        ctx.save(); ctx.translate(bx, by - hop); ctx.rotate(lean);
        if (walk) { ctx.strokeStyle = '#2b2e34'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 3, -2); ctx.lineTo(sx * 3 + sx * Math.sin(clock * 14 + (sx > 0 ? 0 : Math.PI)) * 7, 8); ctx.stroke(); } }
        ctx.fillStyle = '#2b2e34'; ctx.fillRect(-6, -4, 12, 4); // base plate
        ctx.fillStyle = '#9aa0aa'; ctx.fillRect(-1.5, -52, 3, 50); // pole
        const flap = Math.sin(clock * 9) * 3;
        ctx.fillStyle = h.st === 2 ? '#e0312f' : '#7bc043'; ctx.beginPath(); ctx.moveTo(1.5, -50); ctx.lineTo(26, -42 + flap); ctx.lineTo(1.5, -32); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.moveTo(1.5, -41); ctx.lineTo(26, -42 + flap); ctx.lineTo(1.5, -32); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = `800 7px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(h.st === 2 ? 'JK' : 'SAVE', 5, -41 + flap * 0.4);
        if (h.st === 2) { ctx.fillStyle = '#fff6e8'; ctx.beginPath(); ctx.arc(0, -56, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#15161c'; ctx.fillRect(-2, -57, 1.2, 1.2); ctx.fillRect(1, -57, 1.2, 1.2); } // a face appears when it leaves
        ctx.restore();
        continue;
      }
      if (h.type === 'ball') {
        const px = h.x * T, py = h.y * T, dx = h.bx - px, dy = h.by - py, len = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx);
        // bracket
        ctx.fillStyle = '#2b2e34'; rr(ctx, px - 10, py - 6, 20, 10, 2); ctx.fill(); ctx.fillStyle = '#5a5f68'; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
        if (h.fv === undefined) { // chain: photo strand along the rope, or drawn links (none once it snapped)
        // chain: photo strand along the rope, or drawn links
        ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
        if (texOk(TEX.chain)) { ctx.rotate(-Math.PI / 2); const cw = TEX.chain.naturalWidth, chh = TEX.chain.naturalHeight; ctx.drawImage(TEX.chain, cw * 0.045, 0, cw * 0.11, Math.min(chh, len * 2.6), -9, -len, 18, len); }
        else {
          const n = Math.floor(len / 11);
          for (let i = 0; i < n; i++) {
            const lx = 6 + i * 11, vert = i % 2 === 0;
            ctx.strokeStyle = vert ? '#8e949d' : '#5b6069'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.ellipse(lx, 0, 6.5, vert ? 3.2 : 1.6, 0, 0, Math.PI * 2); ctx.stroke();
          }
        }
        ctx.restore(); }
        // iron ball: rust texture under a spherical shade
        ctx.save(); ctx.translate(h.bx, h.by);
        ctx.scale(1.2, 1.2); // visual only: the ball's collision radius is unchanged
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(3, 26, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
        for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4 + ang; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.24) * 23, Math.sin(a - 0.24) * 23); ctx.lineTo(Math.cos(a) * 29.5, Math.sin(a) * 29.5); ctx.lineTo(Math.cos(a + 0.24) * 23, Math.sin(a + 0.24) * 23); ctx.closePath(); paint(ctx, BONE, 2); } // studs, kept inside the old picture's size
        ctx.beginPath(); ctx.arc(0, 0, 24.5, 0, Math.PI * 2); paint(ctx, IRON, 3);
        ctx.save(); ctx.clip(); ctx.rotate(ang - Math.PI / 2); ctx.fillStyle = RED; ctx.fillRect(-26, -6, 52, 12); ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 18, 3.5, 4.5); ctx.stroke();
        ctx.restore();
      } else if (h.type === 'button') { // a yellow cap on a dark base; pressed, it dips and rebounds once so the press reads as a hit
        const t = clock - h.down, up = h.down ? 3.5 * (1 - 0.5 * Math.exp(-t * 14) * Math.cos(t * 34)) : 10, x = h.bx, y = h.y * T;
        if (h.lie && !h.down && SEES()) ghostTag(x, y - 44, 'TRAP', '#ff7a95');
        rr(ctx, x - 12, y - 4 - up, 24, up + 3, 4); paint(ctx, h.down ? '#b89400' : YEL, 2.5);
        if (!h.down) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; rr(ctx, x - 8, y - 11.5, 16, 2.5, 1.2); ctx.fill(); }
        rr(ctx, x - 17, y - 5, 34, 6, 2.5); paint(ctx, IRON, 2.5);
      } else if (h.type === 'tele') { // a square of static with a swirl turning in it
        if (texOk(TEX.tele)) { const pu = 1 + Math.sin(clock * 5) * 0.04; ctx.drawImage(TEX.tele, h.bx - 17 * pu, h.by - 17 * pu, 34 * pu, 34 * pu); continue; }
        ctx.save(); ctx.translate(h.bx, h.by); // a pocket portal: the same hole in the air as the exit, small and cyan
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(glowCyan, -34, -34, 68, 68); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); paint(ctx, '#06141c', 0); ctx.save(); ctx.clip();
        for (let q = 0; q < 2; q++) { ctx.strokeStyle = q ? '#f4f1ea' : '#3ef2ff'; ctx.lineWidth = 2.6 - q; ctx.beginPath(); for (let t = 0; t <= 1.001; t += 0.08) { const r = 15 * (1 - t), an = clock * 3.4 + q * Math.PI + t * 5; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.stroke(); }
        ctx.restore(); ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.lineWidth = 7; ctx.strokeStyle = OL; ctx.stroke(); ctx.lineWidth = 3.4; ctx.strokeStyle = '#3ef2ff'; ctx.stroke(); ctx.restore();
      } else if (h.type === 'roll' && h.pj) { if (h.bx > -900) { const im = wa('pj'); ctx.save(); ctx.translate(h.bx, h.by); ctx.rotate(-h.bx / h.r); if (im) { const d = 2 * h.r + 6, dh = d * im.height / im.width; ctx.drawImage(im, -d / 2, -dh / 2, d, dh); } else { ctx.beginPath(); ctx.arc(0, 0, h.r, 0, Math.PI * 2); paint(ctx, '#c0392b', 3); } ctx.restore(); } // it rolls back at you
      } else if (h.type === 'roll' && h.saw) { if (h.bx > -900) { ctx.save(); ctx.translate(h.bx, h.by); ctx.rotate(-clock * 16); if (texOk(TEX.saw)) ctx.drawImage(TEX.saw, -h.r - 7, -h.r - 7, 2 * h.r + 14, 2 * h.r + 14); else ctx.drawImage(sawSprite, -h.r - 6, -h.r - 6, 2 * h.r + 12, 2 * h.r + 12); ctx.restore(); }
      } else if (h.type === 'roll' && h.skin && propArt(h.skin === 'football' ? 'prop_football' : 'tw_' + h.skin)) { // a tower's roller dressed as its world's thing: a drum, a football, a phone, a gas cylinder, a skull
        const im = propArt(h.skin === 'football' ? 'prop_football' : 'tw_' + h.skin), r = h.r + 3; ctx.save(); ctx.translate(h.bx, h.by); ctx.rotate(h.bx / Math.max(8, h.r)); ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore();
      } else if (h.type === 'roll') { // an iron ball (the rubber one that only shoves is red), with a stripe so you see it turn
        if (h.bx > -900) {
          ctx.save(); ctx.translate(h.bx, h.by); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(2, h.r, h.r, 4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.rotate(h.bx / h.r); const ri = TEX[h.lethal === false ? 'roll_rubber' : 'roll']; if (texOk(ri)) { ctx.drawImage(ri, -h.r, -h.r, h.r * 2, h.r * 2); ctx.restore(); continue; }
          ctx.beginPath(); ctx.arc(0, 0, h.r - 1.5, 0, Math.PI * 2); paint(ctx, h.lethal === false ? '#f2a03c' : IRON, 3);
          ctx.strokeStyle = h.lethal === false ? '#fff3dc' : RED; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-h.r + 3, 0); ctx.lineTo(h.r - 3, 0); ctx.stroke(); ctx.restore();
        }
      } else if (h.type === 'wall') { // steel from ceiling to floor, spikes on the face that leads, hazard paint round the window
        if (h.bx > -900) {
          const x = h.bx - 12, top = h.y0 * T, bot = (h.y1 + 1) * T, end = (h.y2 || ROWS - 5) * T, dir = Math.sign(h.x1 - h.x0);
          ctx.fillStyle = SLATE; ctx.fillRect(x, 0, 24, top); ctx.fillRect(x, bot, 24, end - bot); ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.strokeRect(x, -4, 24, top + 4); if (bot < end) ctx.strokeRect(x, bot, 24, end - bot);
          ctx.fillStyle = '#f2c400'; ctx.fillRect(x, top - 6, 24, 6); if (bot < end) ctx.fillRect(x, bot, 24, 6);
          if (h.t < 0.7) { ctx.globalAlpha = 0.55 + 0.45 * Math.sin(clock * 28); ctx.fillStyle = '#e0312f'; ctx.font = `800 40px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', clamp(h.bx + dir * 44, camX + 30, camX + W / zm - 30), (top + bot) / 2); ctx.globalAlpha = 1; } // a mark at the height of the gap, on screen even while the wall is not yet
          ctx.fillStyle = BONE; ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.lineJoin = 'round'; for (let y = 4; y < end - 12; y += 16) if (y + 16 <= top - 6 || y >= bot + 6) { ctx.beginPath(); ctx.moveTo(h.bx + dir * 12, y); ctx.lineTo(h.bx + dir * 26, y + 8); ctx.lineTo(h.bx + dir * 12, y + 16); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        }
      } else if (h.type === 'sweep' && h.skin && !h.pop && propArt('tw_' + h.skin)) { // a tower's sweeper dressed as its world's thing: a broom, a lawnmower, a notification card, a frying pan, his hand
        const im = propArt('tw_' + h.skin), w = 58, hh = w * im.naturalHeight / im.naturalWidth, d = (h.bx - (h.px2 === undefined ? h.bx : h.px2)) < 0 ? -1 : 1; h.px2 = h.bx; ctx.save(); ctx.translate(h.bx, h.by + 13 - hh / 2); ctx.scale(d, 1); ctx.drawImage(im, -w / 2, -hh / 2, w, hh); ctx.restore();
      } else if (h.type === 'sweep') { // a squat steel ram with hazard stripes, an arrow the way it is moving
        const tall = h.big ? 30 / 13 : 1; if (h.big) { ctx.save(); ctx.translate(0, h.y * T); ctx.scale(1, tall); ctx.translate(0, -h.y * T); } // the tower piston: the same ram, a full block tall
        if (h.pop) { // a piston sits on a coil spring bolted to a plate: you can see what is about to throw you
          const s0 = Math.sign(h.x1 - h.x0) || 1, a = h.x0 * T - s0 * 22, b = h.bx - s0 * 22; ctx.strokeStyle = '#8e949d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a - s0 * 5, h.by);
          for (let k = 0; k <= 8; k++) ctx.lineTo(a + (b - a) * k / 8, h.by + (k % 8 ? (k % 2 ? -8 : 8) : 0)); ctx.stroke(); ctx.fillStyle = '#3b4048'; ctx.fillRect(a - s0 * 5 - 3, h.by - 14, 6, 28);
        }
        const x = h.bx - 22, y = h.by - 13, hit = clamp(1 - (clock - (h.hit || -9)) / 0.25, 0, 1), bi = TEX[h.lethal ? 'sled' : h.pop ? 'piston' : 'bar'];
        const arm = h.pop && !h.lethal && !h.out && !(h.rest > 0), mark = () => { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', h.bx, h.by + 1); }; // an armed piston shows its mark; a sleeping one does not
        if (texOk(bi)) { // a picture keeps the moves: it squashes and flashes when it hits, and an armed piston trembles. The sled's picture includes its spikes (15 px above the bar)
          const ih = h.lethal ? 41 : 26; ctx.save(); ctx.translate(h.bx + (arm ? Math.sin(clock * 50) * 0.8 : 0), y + 26); ctx.scale(1 - hit * 0.14, 1 + hit * 0.12); ctx.drawImage(bi, -22, -ih, 44, ih);
          if (hit) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hit * 0.5; ctx.drawImage(bi, -22, -ih, 44, ih); } ctx.restore(); if (arm) mark(); if (h.big) ctx.restore(); continue;
        }
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, x + 2, y + 4, 44, 26, 6); ctx.fill();
        rr(ctx, x, y, 44, 26, 6); ctx.fillStyle = SLATE; ctx.fill();
        ctx.save(); rr(ctx, x, y, 44, 26, 6); ctx.clip(); ctx.fillStyle = '#f2c400'; for (let k = -1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x + k * 14, y + 26); ctx.lineTo(x + k * 14 + 7, y + 26); ctx.lineTo(x + k * 14 + 20, y); ctx.lineTo(x + k * 14 + 13, y); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = `rgba(255,255,255,${0.12 + hit * 0.5})`; ctx.fillRect(x, y, 44, 9); ctx.restore();
        ctx.lineWidth = 3; ctx.strokeStyle = OL; rr(ctx, x, y, 44, 26, 6); ctx.stroke();
        if (h.lethal) { ctx.fillStyle = BONE; ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.lineJoin = 'round'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + 3 + k * 13, y + 1); ctx.lineTo(x + 9.5 + k * 13, y - 15); ctx.lineTo(x + 16 + k * 13, y + 1); ctx.closePath(); ctx.fill(); ctx.stroke(); } } // the spike sled wears its spikes on top
        else if (arm) mark();
        if (h.big) ctx.restore();
      } else if (h.type === 'saw' && propArt('saw_w' + (themeIdx + 1))) { // the world's own saw: same size, same spin, same danger
        const im = propArt('saw_w' + (themeIdx + 1)), r = h.r + 5; ctx.save(); ctx.translate(h.bx, h.by); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(2, 30, 24, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.rotate(clock * 14); ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore();
      } else if (h.type === 'saw') {
        ctx.save(); ctx.translate(h.bx, h.by);
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(2, 30, 24, 4, 0, 0, Math.PI * 2); ctx.fill();
        // motion blur ring + sparks
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.rotate(clock * 14);
        if (texOk(TEX.saw)) ctx.drawImage(TEX.saw, -37, -37, 74, 74); else ctx.drawImage(sawSprite, -36, -36, 72, 72); // drawn 20% over the 22px hit radius
        ctx.rotate(-clock * 14);
        for (let i = 0; i < 3; i++) { const a = clock * 20 + i * 2.1, r = 28 + (clock * 60 + i * 17) % 14; ctx.fillStyle = `rgba(255,${160 + i * 30},60,${0.9 - (r - 28) / 16})`; ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2); }
        ctx.restore();
      } else if (h.type === 'cannon') {
        const x = h.x * T, y = h.y * T, d = h.dir || 1, cx = x + T / 2, cy = y + T / 2;
        ctx.save(); ctx.translate(cx, cy); if (d < 0) ctx.scale(-1, 1); ctx.scale(1.2, 1.2);
        if (texOk(TEX.cannon)) {
          const f = clamp(1 - (h.t % (h.every || 1.5)) * 5, 0, 1), rec = f * 6;
          ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 19, 34, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(TEX.cannon, -42 - rec, -18, 84, 39);
          if (f > 0) { ctx.globalAlpha = f; ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(38, -8, 12 * f, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(160,160,160,0.5)'; ctx.beginPath(); ctx.arc(46, -14, 8 * f, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
          ctx.restore(); continue;
        }
        // wooden carriage + wheel
        ctx.fillStyle = '#5a3b22'; rr(ctx, -16, 2, 26, 12, 3); ctx.fill(); ctx.fillStyle = '#3b2616'; ctx.beginPath(); ctx.arc(-6, 14, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#6b4a2b'; ctx.beginPath(); ctx.arc(-6, 14, 3, 0, Math.PI * 2); ctx.fill();
        // iron barrel
        const g = ctx.createLinearGradient(0, -12, 0, 8); g.addColorStop(0, '#6d7179'); g.addColorStop(0.5, '#2b2e33'); g.addColorStop(1, '#4a4e55');
        ctx.fillStyle = g; rr(ctx, -14, -10, 36, 18, 6); ctx.fill();
        ctx.fillStyle = '#1e2126'; ctx.fillRect(-2, -11, 3, 20); ctx.fillRect(10, -11, 3, 20);
        ctx.fillStyle = '#121418'; ctx.beginPath(); ctx.ellipse(22, -1, 3, 8, 0, 0, Math.PI * 2); ctx.fill();
        const f = clamp(1 - (h.t % (h.every || 1.5)) * 5, 0, 1);
        if (f > 0) { ctx.globalAlpha = f; ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(30, -1, 11 * f, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(120,120,120,0.5)'; ctx.beginPath(); ctx.arc(36, -6, 7 * f, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Bullets are drawn after the blackout overlay so a dark level never hides an incoming shot.
  // Sigma LOCK IN ring: red pulse around a lethal thing that is in range right now
  function drawWarn(x, y, r, warn, fear) {
    if (fear !== undefined && clock - fear < 0.12) { const k = 1 + Math.sin(clock * 30) * 0.06; ctx.save(); ctx.strokeStyle = 'rgba(255,150,40,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(x + Math.sin(clock * 60) * 1.5, y, (r + 8) * k, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); ctx.fillStyle = '#ffa040'; ctx.font = `900 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('😨', x, y - r - 18); }
    if (warn === undefined || clock - warn > 0.12) return;
    const k = 1 + Math.sin(clock * 22) * 0.08;
    ctx.save(); ctx.strokeStyle = 'rgba(255,70,60,0.9)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -clock * 60;
    ctx.beginPath(); ctx.arc(x, y, (r + 10) * k, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#ff4a3c'; ctx.font = `900 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x, y - r - 20);
  }
  function drawBullets() {
    for (const b of bullets) {
      drawWarn(b.x, b.y, b.r, b.warn, b.fear);
      ctx.fillStyle = 'rgba(90,90,90,0.25)'; ctx.beginPath(); ctx.arc(b.x - Math.sign(b.vx) * 14, b.y, 6, 0, Math.PI * 2); ctx.fill();
      if (texOk(TEX.bullet)) { ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2, 0, Math.PI * 2); ctx.fill(); // a pale rim: the dark ball must show in front of dark buildings
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.x / 12); ctx.drawImage(TEX.bullet, -b.r, -b.r, b.r * 2, b.r * 2); ctx.restore(); continue; }
      const g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r); g.addColorStop(0, '#8a8f98'); g.addColorStop(1, '#1b1e23');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // A tile that was just stepped on: it looked like floor until now. Over PH.crumble seconds it sags, tilts, a crack web
  // spreads down from the top edge and grit falls off the underside; then shatter() throws its pieces.
  function drawBreaking(tx, ty, c) {
    if (c.gone) return;
    const q = clamp(c.t / PH.crumble, 0, 1), X = tx * T, Y = ty * T, sgn = c.seed % 2 ? 1 : -1;
    const sag = q * q * 5, tilt = sgn * q * q * 0.06, jit = (Math.random() - 0.5) * 2.5 * q;
    if (Math.floor(c.t * 30) !== Math.floor((c.t - STEP) * 30)) parts.push({ x: X + Math.random() * T, y: Y + T + sag, vx: (Math.random() - 0.5) * 30, vy: 40 * grav, life: 0.4, max: 0.4, sz: 1.5 + Math.random() * 1.5, col: '#5e636d', g: 900 });
    ctx.save(); ctx.translate(X + T / 2 + jit, Y + T / 2 + sag); ctx.rotate(tilt);
    if (c.img) ctx.drawImage(c.img, -T / 2, -T / 2, T, T); else { ctx.fillStyle = '#7b7f88'; ctx.fillRect(-T / 2, -T / 2, T, T); }
    // crack web: a fixed per-tile branching path, revealed in order as q grows (dark groove + a thin lit lip under it)
    const segs = crackPath(c.seed), n = Math.ceil(q * segs.length);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [w, col, off] of [[2.6 + q * 1.5, 'rgba(0,0,0,0.55)', 0], [1.1, 'rgba(255,255,255,0.22)', 1]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
      for (let i = 0; i < n; i++) { const [x0, y0, x1, y1] = segs[i]; ctx.moveTo(x0, y0 + off); ctx.lineTo(x1, y1 + off); }
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(0,0,0,${0.25 * q})`; ctx.fillRect(-T / 2, T / 2 - 4, T, 4);
    ctx.restore();
  }
  const crackCache = new Map();
  function crackPath(seed) {
    if (crackCache.has(seed)) return crackCache.get(seed);
    let z = (seed % 2147483646) + 1; const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
    const segs = [], walk = (x, y, ang, len, depth) => {
      for (let i = 0; i < len && depth < 4; i++) {
        const nx = x + Math.cos(ang) * 7, ny = y + Math.sin(ang) * 7;
        segs.push([x, y, nx, ny]); x = nx; y = ny; ang += (r() - 0.5) * 1.2;
        if (r() < 0.3) walk(x, y, ang + (r() < 0.5 ? 1 : -1) * (0.7 + r() * 0.6), 2 + Math.floor(r() * 3), depth + 1);
      }
    };
    walk(-T / 2 + 6 + r() * (T - 12), -T / 2, Math.PI / 2 + (r() - 0.5) * 0.8, 6, 0);
    crackCache.set(seed, segs); return segs;
  }

  function drawSpring(tx, ty) {
    const a = springAnim.get(ty * COLS + tx), t = a === undefined ? 9 : clock - a, sq = t < 0.8 ? Math.exp(-t * 5) * Math.cos(t * 26) : 0; // squashed, then up past its rest height, then it rings down
    const x = tx * T, base = ty * T + T, top = base - 16 + sq * 8;
    if (texOk(TEX.spring)) { ctx.drawImage(TEX.spring, x + 3, top, T - 6, base - top); return; } // the picture is stretched between pad and floor, so it squashes with the spring
    rr(ctx, x + 4, base - 5, T - 8, 5, 2); paint(ctx, IRON, 2.5);
    for (const [col, lw] of [[OL, 6], ['#cfd3da', 2.4]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 4; i++) ctx.lineTo(x + (i % 2 ? 11 : 29), lerp(base - 6, top + 7, i / 4)); ctx.stroke(); }
    rr(ctx, x + 3, top, T - 6, 8, 3.5); paint(ctx, YEL, 2.5); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x + 7, top + 2, T - 14, 2);
  }

  // lava pool: dark red body, bright wobbling surface, embers; the kill line is 10 px below the surface
  // lava: the body is baked into the tile layer; per frame only the surface moves, batched into one path and one fill
  const lavaTops = [];
  function drawLava(tx, ty) { if (tileAt(tx, ty - 1) !== '~') lavaTops.push(tx, ty); }
  function flushLava() {
    if (!lavaTops.length) return;
    ctx.fillStyle = '#ffb347'; ctx.beginPath();
    for (let n = 0; n < lavaTops.length; n += 2) {
      const tx = lavaTops[n], x = tx * T, y = lavaTops[n + 1] * T; ctx.moveTo(x, y + 10);
      for (let i = 0; i <= 4; i++) ctx.lineTo(x + i * 10, y + 6 + Math.sin((tx * 40 + i * 10) * 0.08 + clock * 3) * 3);
      ctx.lineTo(x + T, y + 14); ctx.closePath();
      if (Math.random() < 0.02) parts.push({ x: x + Math.random() * T, y: y + 6, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 60, life: 0.8, max: 0.8, sz: 2 + Math.random() * 2, col: '#ffb347', g: 60 });
    }
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let n = 0; n < lavaTops.length; n += 4) { const tx = lavaTops[n], x = tx * T, y = lavaTops[n + 1] * T; ctx.globalAlpha = 0.3 + Math.sin(clock * 3 + tx) * 0.08; ctx.drawImage(glowRed, x - 30, y - 40, 110, 100); } // every other tile, a bit wider
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; lavaTops.length = 0;
  }

  // window platform: a glass pane that is solid while lit; fades and flickers before it switches
  function drawWindow(tx, ty) {
    const x = tx * T, y = ty * T, on = winOn(), s = Math.sin((clock - attemptStart) * 2.2), edge = Math.abs(s + 0.2) < 0.25, a = on ? (edge ? 0.5 + Math.sin(clock * 40) * 0.3 : 0.9) : (edge ? 0.25 : 0.12);
    if (!paneSprite) paneSprite = renderPane(); // one pre-rendered pane, stamped with this frame's alpha
    ctx.globalAlpha = a; ctx.drawImage(paneSprite, x, y, T, T); ctx.globalAlpha = 1;
  }
  function renderPane() {
    const c = mk(Math.ceil(T * k), Math.ceil(T * k)), x = c.getContext('2d'); x.scale(k, k);
    rr(x, 1.5, 1.5, T - 3, T - 3, 4); paint(x, '#bfe6ff', 3); // glass: pale blue, outlined like everything else, two hard glints
    x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(8, 17); x.lineTo(17, 8); x.moveTo(13, 23); x.lineTo(16, 20); x.stroke();
    return c;
  }
  // wings pickup: a pair of pale wings hovering, with a soft glow
  function drawWings(tx, ty) {
    const x = tx * T + T / 2, y = ty * T + T / 2 + Math.sin(clock * 3 + tx) * 3, f = Math.sin(clock * 9) * 0.4;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.drawImage(glowCyan, x - 30, y - 30, 60, 60); ctx.restore();
    ctx.fillStyle = '#eef8ff'; for (const sx of [-1, 1]) { ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1); ctx.rotate(f * sx * -1); ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(10, -14, 18, -6); ctx.quadraticCurveTo(14, 2, 8, 6); ctx.quadraticCurveTo(12, 8, 16, 10); ctx.quadraticCurveTo(8, 10, 2, 4); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#cfe9ff'; ctx.beginPath(); ctx.arc(x, y + 1, 3, 0, Math.PI * 2); ctx.fill();
  }

  // conveyor belt over a solid tile: rubber band on rollers, chevrons scrolling in the belt's direction
  function drawBelt(tx, ty, dir) {
    const x = tx * T, y = ty * T, off = ((clock * BELT * dir) % 14 + 14) % 14;
    ctx.fillStyle = '#1b1d22'; ctx.fillRect(x, y, T, 14);
    if (texOk(TEX.rubber)) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, T, 14); ctx.clip(); ctx.globalAlpha = 0.7; ctx.drawImage(TEX.rubber, 0, 0, 160, 56, x - off, y, T + 14, 14); ctx.globalAlpha = 1; ctx.restore(); }
    ctx.fillStyle = 'rgba(242,196,0,0.85)';
    for (let i = -1; i < 4; i++) { const cx = x + i * 14 + off; ctx.beginPath(); ctx.moveTo(cx, y + 3); ctx.lineTo(cx + 4 * dir, y + 7); ctx.lineTo(cx, y + 11); ctx.lineTo(cx + 1.5 * dir, y + 11); ctx.lineTo(cx + 5.5 * dir, y + 7); ctx.lineTo(cx + 1.5 * dir, y + 3); ctx.fill(); }
    ctx.fillStyle = '#3a3e45'; for (const rx of [x + 7, x + T - 7]) { ctx.beginPath(); ctx.arc(rx, y + 7, 5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#8a9099'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(rx, y + 7); ctx.lineTo(rx + Math.cos(clock * 6 * dir) * 4, y + 7 + Math.sin(clock * 6 * dir) * 4); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y + 14, T, 3);
  }

  function drawMover(m) { // the platform never changes: render it once per size, then it is one drawImage per frame
    const key = m.w + ':' + m.h + ':' + k + ':' + texOk(TEX.metal) + texOk(TEX.mover);
    if (m.sk !== key) { m.sk = key; const R = k, c = mk((m.w + 2) * R, (m.h + 6) * R), x = c.getContext('2d'); x.scale(R, R); drawMoverBody(x, { x: 0, y: 0, w: m.w, h: m.h }); m.spr = c; }
    ctx.drawImage(m.spr, m.x, m.y, m.w + 2, m.h + 6);
  }
  function drawMoverBody(c, m) {
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(m.x + 3, m.y + m.h, m.w - 6, 4);
    const mi = TEX.mover; if (texOk(mi)) { const n = mi.naturalWidth, nh = mi.naturalHeight, e = Math.round(n * 0.21), cw = Math.min(m.w / 2, e * m.h / nh); // each end cap is 21% of the picture
      c.drawImage(mi, 0, 0, e, nh, m.x, m.y, cw, m.h); c.drawImage(mi, e, 0, n - 2 * e, nh, m.x + cw, m.y, m.w - 2 * cw, m.h); c.drawImage(mi, n - e, 0, e, nh, m.x + m.w - cw, m.y, cw, m.h); return; }
    rr(c, m.x + 1.5, m.y + 1.5, m.w - 3, m.h - 3, 5); paint(c, SLATE, 3); // striped on top: striped means it moves
    c.save(); rr(c, m.x + 3.5, m.y + 3.5, m.w - 7, Math.min(8, m.h - 7), 2.5); c.clip(); c.fillStyle = YEL; c.fillRect(m.x, m.y, m.w, m.h); c.fillStyle = OL; for (let i = -1; i < m.w / 14 + 1; i++) { c.beginPath(); c.moveTo(m.x + i * 14, m.y + 12); c.lineTo(m.x + i * 14 + 7, m.y + 3); c.lineTo(m.x + i * 14 + 14, m.y + 3); c.lineTo(m.x + i * 14 + 7, m.y + 12); c.fill(); } c.restore();
  }


  function drawDebris(d) {
    const w = d.w || T, h = d.h || T;
    ctx.save(); ctx.translate(d.x + w / 2, d.y + h / 2); ctx.rotate(d.r);
    if (d.img) ctx.drawImage(d.img, d.sx * tk, d.sy * tk, w * tk, h * tk, -w / 2, -h / 2, w, h);
    else { ctx.fillStyle = '#6a6f78'; ctx.fillRect(-w / 2, -h / 2, w, h); }
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-w / 2, -h / 2, w, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-w / 2, h / 2 - 3, w, 3); ctx.fillRect(w / 2 - 2, -h / 2, 2, h);
    ctx.restore();
  }

  function drawCrusher(c) {
    const jx = c.wait > 0 ? (Math.random() - 0.5) * 5 : 0, x = c.x + jx;
    if (c.text) { // the narrator's words, weaponised: a target line and a landing mark while it hangs
      if (c.wait > 0) { const cx = c.x + c.w / 2; let gy = LH; for (let ty = Math.floor((c.y + c.h) / T); ty < ROWS; ty++) if (solid(Math.floor(cx / T), ty)) { gy = ty * T; break; }
        ctx.strokeStyle = 'rgba(224,49,47,0.55)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, c.y + c.h); ctx.lineTo(cx, gy); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = `rgba(224,49,47,${0.25 + 0.2 * Math.sin(clock * 20)})`; ctx.beginPath(); ctx.ellipse(cx, gy, c.w / 2, 7, 0, 0, Math.PI * 2); ctx.fill(); }
      rr(ctx, x, c.y, c.w, c.h, 12); ctx.fillStyle = '#f4f1ea'; ctx.fill(); ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.moveTo(x + 18, c.y - 1); ctx.lineTo(x + 30, c.y - 12); ctx.lineTo(x + 34, c.y - 1); ctx.fill();
      ctx.font = `900 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1a0a0a'; ctx.fillText(c.text.toUpperCase(), x + c.w / 2, c.y + c.h / 2 + 1);
      return;
    }
    if (c.label) {
      rr(ctx, x, c.y, c.w, c.h, 12); ctx.fillStyle = 'rgba(60,8,30,0.92)'; ctx.fill();
      ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 3; ctx.stroke();
      ctx.font = `900 28px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ff6b9d';
      ctx.fillText(c.label, x + c.w / 2, c.y + c.h / 2 + 1);
      return;
    }
    if (texOk(TEX.crusher)) { ctx.drawImage(TEX.crusher, x, c.y, c.w, c.h); return; }
    const tw = (c.w - 8) / 5;
    for (let i = 0; i < 5; i++) { const sx = x + 4 + i * tw; ctx.beginPath(); ctx.moveTo(sx, c.y + c.h - 15); ctx.lineTo(sx + tw / 2, c.y + c.h); ctx.lineTo(sx + tw, c.y + c.h - 15); ctx.closePath(); paint(ctx, BONE, 2.5); }
    rr(ctx, x, c.y, c.w, c.h - 14, 6); paint(ctx, SLATE, 3);
    ctx.save(); ctx.beginPath(); ctx.rect(x + 2, c.y + c.h - 25, c.w - 4, 9.5); ctx.clip(); ctx.fillStyle = RED; ctx.fillRect(x, c.y + c.h - 25, c.w, 10); ctx.fillStyle = OL; for (let i = -1; i < c.w / 16 + 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 16, c.y + c.h - 15); ctx.lineTo(x + i * 16 + 8, c.y + c.h - 25); ctx.lineTo(x + i * 16 + 16, c.y + c.h - 25); ctx.lineTo(x + i * 16 + 8, c.y + c.h - 15); ctx.fill(); } ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(ctx, x + 6, c.y + 6, c.w - 12, 8, 4); ctx.fill();
  }

  function drawLaser() {
    const right = laser.speed < 0;
    if (laser.delay > 0) { if (Math.sin(clock * 30) > 0) { ctx.fillStyle = 'rgba(255,46,99,0.5)'; ctx.fillRect(right ? LW - T - 3 : T, 0, 3, LH); } return; }
    const x = laser.x;
    ctx.fillStyle = 'rgba(255,30,80,0.14)';
    if (right) ctx.fillRect(x, 0, Math.max(0, W - x), H); else ctx.fillRect(0, 0, Math.max(0, x), H);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(x - 26, 0, x + 26, 0);
    g.addColorStop(0, 'rgba(255,40,90,0)'); g.addColorStop(0.5, 'rgba(255,40,90,0.75)'); g.addColorStop(1, 'rgba(255,40,90,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 26, 0, 52, H);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1.5 + (Math.random() - 0.5) * 2, 0, 3, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawRiser() {
    const y = riser.y;
    if (y >= LH) return;
    const g = ctx.createLinearGradient(0, y, 0, LH);
    g.addColorStop(0, 'rgba(150,220,60,0.8)'); g.addColorStop(1, 'rgba(60,110,20,0.95)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, LH);
    for (let x = 0; x <= LW; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.03 + clock * 4) * 4);
    ctx.lineTo(LW, LH); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(230,255,170,0.9)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= LW; x += 32) { const yy = y + Math.sin(x * 0.03 + clock * 4) * 4; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
    ctx.stroke();
    for (let i = 0; i < 12; i++) { const bx = (i * 137 + clock * 20) % W, by = y + 10 + ((i * 53 + clock * 25) % 60); ctx.fillStyle = 'rgba(230,255,170,0.35)'; ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2); ctx.fill(); }
  }

  function drawParts() {
    for (const q of parts) { ctx.globalAlpha = clamp(q.life / q.max, 0, 1); ctx.fillStyle = q.col; const w = q.w || q.sz, h = q.h || q.sz; ctx.fillRect(q.x - w / 2, q.y - h / 2, w, h); }
    if (deathFx && state === 'dead') { // what is left at the spot, by cause
      const t = clock - deathFx.t, k = deathFx.kind, fx = deathFx.x, fy = deathFx.foot, sk2 = SKINS[skin];
      if (k === 'flat') { const u = EASE_OUT(clamp(t / 0.08, 0, 1)); ctx.globalAlpha = 1; ctx.fillStyle = sk2.ink; ctx.beginPath(); ctx.ellipse(fx, fy - 3 * u, 17 + 3 * u, 3.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = sk2.head; ctx.beginPath(); ctx.ellipse(fx + deathFx.face * 11, fy - 4, 7, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = sk2.face; ctx.lineWidth = 1; ctx.beginPath(); const ex = fx + deathFx.face * 11; ctx.moveTo(ex - 3, fy - 5); ctx.lineTo(ex - 1, fy - 3); ctx.moveTo(ex - 1, fy - 5); ctx.lineTo(ex - 3, fy - 3); ctx.moveTo(ex + 1, fy - 5); ctx.lineTo(ex + 3, fy - 3); ctx.moveTo(ex + 3, fy - 5); ctx.lineTo(ex + 1, fy - 3); ctx.stroke(); } // pancake
      else if ((k === 'zap' || k === 'glitch') && t < 0.32) { const a = (1 - t / 0.32) * (Math.sin(clock * 90) > 0 ? 1 : 0.4); ctx.globalAlpha = a; ctx.save(); if (k === 'glitch') ctx.translate((Math.random() - 0.5) * 8, 0); drawPlayer(fx, deathFx.y, 1, 0, sk2, 'idle'); ctx.restore(); } // the afterimage before the ash / glitch takes it
      else if (k === 'melt') { const u = EASE_OUT(clamp(t / 0.4, 0, 1)); ctx.globalAlpha = 0.85; ctx.fillStyle = sk2.head; ctx.beginPath(); ctx.ellipse(fx, fy - 1, 6 + 12 * u, 2 + 1.5 * u, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = sk2.ink; ctx.beginPath(); ctx.ellipse(fx, fy - 1, 4 + 8 * u, 1.2 + u, 0, 0, Math.PI * 2); ctx.fill(); if (t < 0.25) { ctx.globalAlpha = 1 - t / 0.25; ctx.save(); ctx.translate(fx, fy); ctx.scale(1 + t * 1.5, 1 - t * 3.4); drawPlayer(0, -13, 1, 0, sk2, 'idle'); ctx.restore(); } } // sinks into a puddle
      ctx.globalAlpha = 1;
    }
    // the hero in pieces: limb segments and the head, tumbling with gravity
    const sk = SKINS[skin];
    for (const g of gibs) {
      ctx.globalAlpha = clamp(g.life, 0, 1); ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.r);
      if (g.kind === 'top') { ctx.strokeStyle = sk.ink; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, 9); ctx.moveTo(0, 2); ctx.lineTo(-7, 7); ctx.moveTo(0, 2); ctx.lineTo(7, 6); ctx.stroke(); ctx.fillStyle = sk.head; ctx.beginPath(); ctx.arc(0, -9, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, 9); ctx.lineTo(6, 9); ctx.stroke(); } // upper half, a clean cut
      else if (g.kind === 'bot') { ctx.strokeStyle = sk.ink; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-5, 10); ctx.moveTo(0, -4); ctx.lineTo(5, 10); ctx.stroke(); ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(5, -4); ctx.stroke(); } // the legs
      else if (g.len) { ctx.strokeStyle = g.ice ? '#9fd8ff' : sk.ink; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-g.len / 2, 0); ctx.lineTo(g.len / 2, 0); ctx.stroke(); }
      else { ctx.fillStyle = sk.head; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = sk.ink; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = sk.face; ctx.lineWidth = 1.4; ctx.beginPath(); for (const ex of [-2.8, 2.8]) { ctx.moveTo(ex - 1.6, -2.6); ctx.lineTo(ex + 1.6, 0.6); ctx.moveTo(ex + 1.6, -2.6); ctx.lineTo(ex - 1.6, 0.6); } ctx.stroke(); } // X_X
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawTexts() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const t of texts) {
      const sz = (t.size || 40) * (t.hud && t.life < 0.7 ? 0.5 + t.life / 1.4 : 1), jx = t.loss ? Math.sin(clock * 50) * 3 * t.life : 0;
      ctx.font = `900 ${sz}px ${FONT}`; ctx.globalAlpha = clamp(t.life * 2, 0, 1);
      { const hw = ctx.measureText(t.t).width / 2 + 16; t.x = clamp(t.x, camX + hw / zm, camX + (W - hw) / zm); t.y = clamp(t.y, camY + 60 / zm, camY + (H - 30) / zm); }
      if (t.hud || t.loss) {
        const w = ctx.measureText(t.t).width + 22; rr(ctx, t.x + jx - w / 2, t.y - sz * 0.72, w, sz * 1.44, sz * 0.5); ctx.fillStyle = 'rgba(12,12,16,0.75)'; ctx.fill(); ctx.strokeStyle = t.col; ctx.lineWidth = 2; ctx.stroke();
        if (t.loss) { ctx.strokeStyle = 'rgba(224,49,47,0.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(t.x + jx - w * 0.3, t.y - sz * 0.72); ctx.lineTo(t.x + jx - w * 0.1, t.y); ctx.lineTo(t.x + jx + w * 0.05, t.y + sz * 0.72); ctx.stroke(); }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(t.t, t.x + jx + 2, t.y + 2); ctx.fillStyle = t.col || '#ff2e63'; ctx.fillText(t.t, t.x + jx, t.y);
    }
    ctx.globalAlpha = 1;
  }

  // word-wrap for the current ctx.font (shop cards, guide, story scenes)
  const wrap = (text, maxW) => { const out = []; let line = ''; for (const wd of text.split(' ')) { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = wd; } else line = t; } if (line) out.push(line); return out; };
  // A drawn skull: the ☠ glyph renders as a blob in many fonts. Cranium, cheekbones, hollow eyes, nose, toothed jaw.
  function drawSkull(cx, cy, s, col, hole = 'rgba(12,12,18,0.92)') {
    ctx.save(); ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.1, s * 0.44, s * 0.4, 0, Math.PI * 0.82, Math.PI * 2.18); ctx.lineTo(cx + s * 0.27, cy + s * 0.2); ctx.lineTo(cx - s * 0.27, cy + s * 0.2); ctx.closePath(); ctx.fill();
    rr(ctx, cx - s * 0.22, cy + s * 0.14, s * 0.44, s * 0.24, s * 0.06); ctx.fill(); // jaw
    ctx.fillStyle = hole;
    for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + e * s * 0.17, cy - s * 0.06, s * 0.12, s * 0.13, e * 0.25, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(cx, cy + s * 0.06); ctx.lineTo(cx - s * 0.06, cy + s * 0.16); ctx.lineTo(cx + s * 0.06, cy + s * 0.16); ctx.closePath(); ctx.fill();
    for (const tx of [-0.08, 0.08]) ctx.fillRect(cx + tx * s - s * 0.012, cy + s * 0.24, s * 0.025, s * 0.13);
    ctx.restore();
  }
  // fillText that draws every ☠ as the skull above, honouring textAlign and textBaseline
  function textSk(t, x, y) {
    if (!t.includes('☠')) { ctx.fillText(t, x, y); return; }
    const parts = t.split('☠'), m = ctx.font.match(/(\d+(?:\.\d+)?)px/), fs = m ? +m[1] : 16, sw = fs * 0.95, col = ctx.fillStyle;
    const ws = parts.map(q => ctx.measureText(q).width), total = ws.reduce((a, b) => a + b, 0) + sw * (parts.length - 1), al = ctx.textAlign;
    let x0 = al === 'center' ? x - total / 2 : al === 'right' || al === 'end' ? x - total : x;
    const cy = ctx.textBaseline === 'middle' ? y : ctx.textBaseline === 'top' ? y + fs * 0.5 : y - fs * 0.35;
    ctx.textAlign = 'left';
    parts.forEach((q, k) => { ctx.fillText(q, x0, y); x0 += ws[k]; if (k < parts.length - 1) { drawSkull(x0 + sw / 2, cy, fs * 0.9, col); ctx.fillStyle = col; x0 += sw; } });
    ctx.textAlign = al;
  }
  // The narrator's speech bubble; also drawn as a physical block when it falls.
  function drawBubble(bx, by, bw, bh) {
    if (!narr.text) return;
    const box = narrBox(), size = box.size || 24, two = bh > 80 && box.two;
    ctx.font = `700 ${size}px ${FONT}`;
    const ey = by + bh / 2, cs = Math.min(56, bh - 14);
    rr(ctx, bx, by, bw, bh, 14); ctx.fillStyle = 'rgba(18,20,26,0.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5; ctx.stroke();
    drawNarrCam(bx + 7, by + 7, cs);
    ctx.font = `700 ${size}px ${FONT}`; ctx.fillStyle = '#f2f3f5'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const shown = narr.text.slice(0, Math.floor(narr.shown));
    if (two) { // wrap at the last space that fits 700 px, draw two lines
      const words = narr.text.split(' '); let l1 = '', l2 = ''; for (const w of words) { const t = l1 ? l1 + ' ' + w : w; if (!l2 && ctx.measureText(t).width <= bw - cs - 36) l1 = t; else l2 = l2 ? l2 + ' ' + w : w; }
      const n1 = Math.min(shown.length, l1.length), n2 = Math.max(0, shown.length - l1.length - 1);
      ctx.fillText(l1.slice(0, n1), bx + cs + 20, ey - size * 0.55); ctx.fillText(l2.slice(0, n2), bx + cs + 20, ey + size * 0.6);
    } else ctx.fillText(shown, bx + cs + 20, ey + 1);
  }

  // The narrator streams you: a webcam. One sheet per mood (5 x 4 cells cut from one take of him), and the still he turns into
  // for the last level. Until a picture has loaded the feed is static, never a second face.
  const NARR_W = 416, NARR_H = 234;
  const inLevel = () => ['play', 'dead', 'win', 'pause', 'load', 'continue'].includes(state);
  const narrDevil = () => { // he only turns for the final boss: at 'i am the level now', and back as the ending starts
    if (scene) { const g = scene.grow ? clock - scene.grow : -1, e = clock - scene.t0; return scene.id === 'enter' ? g > 0.9 || (g > 0.35 && Math.floor(clock * 14) % 2 > 0) : scene.id === 'end' && (e < 1.2 || (e < 2.1 && Math.floor(clock * 14) % 2 > 0)); }
    return inLevel() && li === LEVELS.length - 1 && !bossKO;
  };
  const narrScared = () => inLevel() && (skin === 'menace' || fearOf() > 0 || !!bossKO || (li >= 0 && clock % 9 < (worldOf(li) - 1) * 2)); // the further you get, the more often it slips
  const narrTalking = () => (scene ? scene.lines[scene.i] && scene.lines[scene.i].who === 'narr' && (scene.shown < scene.lines[scene.i].t.length || (!!scene.vox && talking())) : narr.shown < narr.text.length || talking());
  function narrFrame() { // the picture he is showing right now: [image, x, y, w, h], or null while it loads
    const tk = painted('narr_talk'), lg = painted('narr_laugh'), nv = painted('narr_nervous'), dv = painted('narr_devil');
    if (dv && narrDevil()) return [dv, 0, 0, dv.naturalWidth, dv.naturalHeight];
    const m = narr.mood && clock < narr.moodUntil ? narr.mood : 'smug', q = Math.floor(clock * 9) % 38;
    const [im, c] = m === 'laugh' && lg ? [lg, REDUCE ? 0 : Math.floor(clock * 12) % 20] : (m === 'shock' || narrScared()) && nv ? [nv, REDUCE ? 10 : q < 20 ? q : 38 - q] : [tk, !REDUCE && narrTalking() ? Math.floor(clock * 12) % 18 : narr.blink < 0.14 ? 19 : 18];
    return im && [im, c % 5 * NARR_W, Math.floor(c / 5) * NARR_H, NARR_W, NARR_H];
  }
  function drawNarrFeed(x, y, w, h) { // fills the box with him, his face kept in it
    const f = narrFrame(); if (!f) { ctx.fillStyle = '#120f1c'; ctx.fillRect(x, y, w, h); drawStatic(x, y, w, h); return; }
    const [im, sx, sy, sw, sh] = f, s = Math.max(w / sw, h / sh), cw = w / s, ch = h / s; ctx.drawImage(im, sx + clamp(0.475 * sw - cw / 2, 0, sw - cw), sy + (sh - ch) / 2, cw, ch, x, y, w, h);
  }
  function drawNarrCam(x, y, s) {
    const cx = x + s / 2;
    if (narrGone && !scene) { // dead feed: static and NO SIGNAL (in a scene he is back on it)
      ctx.save(); rr(ctx, x, y, s, s, 9); ctx.clip(); ctx.fillStyle = '#0b0b10'; ctx.fillRect(x, y, s, s);
      drawStatic(x, y, s, s);
      ctx.restore(); rr(ctx, x, y, s, s, 9); ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.font = `800 ${Math.max(7, s * 0.14)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(244,241,234,0.75)'; ctx.fillText('NO SIGNAL', cx, y + s / 2);
      return;
    }
    ctx.save(); rr(ctx, x, y, s, s, 9); ctx.clip(); drawNarrFeed(x, y, s, s); ctx.restore();
    rr(ctx, x, y, s, s, 9); ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.2; ctx.stroke();
    // LIVE tag, the dot blinks
    rr(ctx, x + 3, y + s - 13, 27, 10, 3); ctx.fillStyle = '#e0312f'; ctx.fill();
    ctx.fillStyle = Math.floor(clock * 2) % 2 ? '#fff' : 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(x + 8, y + s - 8, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `800 7.5px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('LIVE', x + 12, y + s - 7.6);
  }

  // The devil: his channel's logo, the boss, and the body he has inside the game. It wears his headset.
  function drawNarrFace(cx, cy, sc) {
    const m = narr.mood && clock < narr.moodUntil ? narr.mood : 'smug';
    const shut = narr.blink < 0.14 || m === 'laugh';
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
    const bob = m === 'laugh' ? Math.sin(clock * 24) * 1.5 : Math.sin(clock * 1.7) * 0.5;
    const tilt = m === 'sus' ? -0.14 : m === 'shock' ? 0.06 : Math.sin(clock * 0.9) * 0.04;
    ctx.translate(0, bob); ctx.rotate(tilt);
    for (const s of [-1, 1]) {
      const hg = ctx.createLinearGradient(s * 10, -8, s * 18, -23); hg.addColorStop(0, '#8f0f14'); hg.addColorStop(0.7, '#ff2f3d'); hg.addColorStop(1, '#ff7a74');
      ctx.strokeStyle = '#17060a'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(s * 11, -8); ctx.quadraticCurveTo(s * 21, -13, s * 17, -24); ctx.quadraticCurveTo(s * 12, -16, s * 6, -13); ctx.closePath(); ctx.stroke(); ctx.fill();
    }
    const g = ctx.createRadialGradient(-6, -8, 2, 0, 0, 18); g.addColorStop(0, '#ff6a5c'); g.addColorStop(0.5, '#e01f2d'); g.addColorStop(1, '#7d0a16');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#17060a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(0, 9, 11, 6, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.beginPath(); ctx.ellipse(-6, -9.5, 4.5, 2.2, -0.6, 0, Math.PI * 2); ctx.fill();
    // eyes: yellow, pupil, glint; track the hero while playing, drift while idle
    const dx = state === 'play' || state === 'dead' ? clamp(((p.x + p.w / 2 - camX) * zm - cx) / 400, -1, 1) : Math.sin(clock * 1.3), dy = state === 'play' ? clamp(((p.y - camY) * zm - cy) / 500, -0.6, 1) : 0;
    const look = m === 'shock' ? 0 : dx * 1.8, lookY = m === 'shock' ? 0 : dy * 1.2, lid = m === 'sus' ? 1.7 : m === 'shock' ? 5 : 3.5;
    for (const ex of [-6, 6]) {
      ctx.fillStyle = shut ? '#3a0a06' : '#ffd92e'; ctx.beginPath(); ctx.ellipse(ex, -3, 4.2, shut ? 0.7 : lid, 0, 0, Math.PI * 2); ctx.fill();
      if (!shut) {
        ctx.save(); ctx.beginPath(); ctx.ellipse(ex, -3, 4.2, lid, 0, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#120505'; ctx.beginPath(); ctx.arc(ex + look, -3 + lookY, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(ex + look - 0.8, -3.8 + lookY, 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    // brows
    ctx.strokeStyle = '#3a0a06'; ctx.lineWidth = 1.9; ctx.lineCap = 'round'; ctx.beginPath();
    const B = m === 'sus' ? [[-10, -9, -3, -7.5], [10, -13.5, 3, -9.5]] : m === 'shock' ? [[-10, -12, -3, -13], [10, -12, 3, -13]] : m === 'laugh' ? [[-10, -8, -3, -9], [10, -8, 3, -9]] : [[-10, -10, -3, -7.5], [10, -10, 3, -7.5]];
    for (const [x0, y0, x1, y1] of B) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
    ctx.stroke();
    // mouth: laughing with teeth, shocked O, talking while the line types, tight sus smirk, or the resting fanged smirk
    const talking = (m === 'smug' || m === 'sus') && narr.shown < narr.text.length;
    ctx.fillStyle = '#2a0806';
    if (m === 'laugh') { ctx.beginPath(); ctx.ellipse(0, 6, 7, 5, 0, 0, Math.PI); ctx.fill(); ctx.fillStyle = '#fff6e8'; ctx.fillRect(-5.5, 6, 11, 2); ctx.fillStyle = '#ff7b7b'; ctx.beginPath(); ctx.ellipse(0, 9.5, 4, 1.8, 0, 0, Math.PI); ctx.fill(); }
    else if (m === 'shock') { ctx.beginPath(); ctx.ellipse(0, 7, 3, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (talking) { const o = 1.5 + Math.abs(Math.sin(clock * 22)) * 3; ctx.beginPath(); ctx.ellipse(1.5, 6, 4.5, o, 0, 0, Math.PI * 2); ctx.fill(); if (o > 3) { ctx.fillStyle = '#fff6e8'; ctx.fillRect(-1.5, 6 - o + 0.5, 6, 1.5); } }
    else if (m === 'sus') { ctx.strokeStyle = '#2a0806'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-5, 6); ctx.quadraticCurveTo(2, 7, 8, 3.5); ctx.stroke(); }
    else { ctx.strokeStyle = '#2a0806'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 5); ctx.quadraticCurveTo(2, 10, 8, 3); ctx.stroke(); ctx.fillStyle = '#fff6e8'; ctx.beginPath(); ctx.moveTo(3.5, 4.5); ctx.lineTo(6.5, 4); ctx.lineTo(5.3, 8); ctx.fill(); }
    // headset: band over the cap, padded cups, boom mic with a foam ball near the mouth
    ctx.strokeStyle = '#0d0e12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -2, 18, Math.PI + 0.35, -0.35); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, -2, 19, Math.PI + 0.6, -0.6); ctx.stroke();
    for (const sx of [-1, 1]) { rr(ctx, sx * 17.5 - 3.5, -5, 7, 11, 3); ctx.fillStyle = '#16171c'; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(sx * 17.5 - 2.2, -3.6, 1.2, 8); }
    ctx.strokeStyle = '#16171c'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-17, 4); ctx.quadraticCurveTo(-15, 12, -7, 11); ctx.stroke();
    ctx.fillStyle = '#25272e'; ctx.beginPath(); ctx.arc(-6, 10.6, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPopup(b, jx) {
    const d = POPUPS[b.kind], x = b.x + jx, y = b.y;
    rr(ctx, x, y, b.w, b.h, 10); ctx.fillStyle = '#f4f1ff'; ctx.fill();
    ctx.strokeStyle = '#2a1a4a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = b.kind === 'ad' ? '#ffb703' : b.kind === 'battery' ? '#ff2e63' : b.kind === 'easy' ? '#7bc043' : '#5d6bff';
    rr(ctx, x, y, b.w, 26, 10); ctx.fill(); ctx.fillRect(x, y + 14, b.w, 12);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `800 15px ${FONT}`; ctx.fillStyle = '#12052e';
    ctx.fillText(d.title, x + 12, y + 13);
    ctx.textAlign = 'right'; ctx.fillText('✕', x + b.w - 12, y + 13);
    ctx.textAlign = 'center'; ctx.font = `900 ${b.kind === 'rate' ? 30 : 22}px ${FONT}`; ctx.fillStyle = b.kind === 'rate' ? '#ffb703' : '#2a1a4a';
    ctx.fillText(d.body, x + b.w / 2, y + 26 + (b.h - 26) * (d.foot ? 0.42 : 0.5));
    if (d.foot) { ctx.font = `700 13px ${FONT}`; ctx.fillStyle = '#6b5a8a'; ctx.fillText(d.foot, x + b.w / 2, y + b.h - 16); }
  }

  function drawHud() {
    ctx.font = `800 22px ${FONT}`; ctx.textBaseline = 'middle';
    if (state === 'play' && powK) { const P = POW[powK], u = clamp(powT / P.t, 0, 1), w = 210, x = W - 46 - w, y = 74; rr(ctx, x, y, w, 26, 13); ctx.fillStyle = 'rgba(20,22,28,0.7)'; ctx.fill(); rr(ctx, x, y, w * u, 26, 13); ctx.fillStyle = P.col + '55'; ctx.fill(); ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(`${P.icon} ${P.name} · ${powT.toFixed(1)}s`, x + 12, y + 13.5); } // the power-up you are on
    if (state === 'play' && powK === 'phone') { ctx.fillStyle = `rgba(0,0,0,${0.25 * (1 - clamp(powT / POW.phone.t, 0, 1))})`; ctx.fillRect(0, 0, W, H); } // the battery dying: the screen dims
    // pause button (top-left), then the level label
    if (state === 'play') {
      rr(ctx, 44, 30, 40, 36, 8); ctx.fillStyle = 'rgba(20,22,28,0.6)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(244,241,234,0.85)'; ctx.fillRect(57, 39, 5, 18); ctx.fillRect(66, 39, 5, 18);
      hits.push({ x: 36, y: 22, w: 56, h: 52, fn: pause });
    }
    // one HUD strip: level label, chaos tag and the death streak share a panel
    const label = li < 0 ? (customFrom === 'daily' ? `DAILY #${custom.daily}` : 'CUSTOM') : endless ? `∞ ROOM ${endless.depth + 1} · CP ${Math.floor(endless.depth / 5) * 5 + 1}` : `W${worldOf(li) + 1} · ${subOf(li) + 1}/${sizeAt(li)}`;
    ctx.font = `400 26px ${DISPLAY}`; let hw = ctx.measureText(label).width + 24; const parts2 = [];
    if (endless) parts2.push([`BEST ${endless.best}`, '#f2c400']); else if (chaos && li >= 0) parts2.push(['CHAOS', '#ff4a3c']);
    if (inverted && state === 'play') parts2.push(['⇄ CONTROLS FLIPPED', '#b26bff']);
    if (li >= 0 && !endless && !practice && MONEY()) parts2.push([`SAVES ${'●'.repeat(saves)}${'○'.repeat(SAVES - saves)}`, saves ? '#7fd8ff' : '#ff6b6b']);
    if (li >= 0 && jokers.has(worldOf(li))) parts2.push(['🃏 JOKER', '#c58bff']);
    if (levelDeaths >= 3) parts2.push([`☠ ${levelDeaths}`, levelDeaths >= 10 ? '#e0312f' : '#ff8a5b']);
    ctx.font = `800 13px ${FONT}`; for (const [t] of parts2) hw += ctx.measureText(t).width + 18;
    rr(ctx, 96, 30, hw, 36, 8); ctx.fillStyle = 'rgba(20,22,28,0.6)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = `400 26px ${DISPLAY}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(label, 108, 49); let px = 108 + ctx.measureText(label).width + 14;
    ctx.font = `800 13px ${FONT}`; for (const [t, col] of parts2) { ctx.fillStyle = col; textSk(t, px, 49 + (t === 'CHAOS' ? Math.sin(clock * 12) * 1.5 : 0)); px += ctx.measureText(t).width + 18; }
    ctx.font = `800 22px ${FONT}`;
    // perk chip under the level label: what your skin is doing for you right now
    if (state === 'play' && li >= 0 && SKINS[skin].perk) {
      const k = skin, pk = PK(), bits = [];
            if (pk.lives) bits.push(shieldT > 0 ? '◯ SHIELD' : lives > 0 ? '◯ HALO READY' : '◯ HALO USED · new one next run');
      if (pk.star) bits.push(starUsed ? '✦ MANIFEST USED · new one next run' : '✦ MANIFEST READY · first pit is free'); if (pk.grass) bits.push('❧ LATE JUMP'); if (pk.ghost) bits.push('◌ SEES LIES');
      if (pk.charm) bits.push(charmT > 0 ? '♥ CHARMED' : '♥ CHARM'); if (pk.lockIn) bits.push(lockedIn() ? (lockT < 0.15 ? '◎ LOCKED IN · grazes miss' : '◎ LOCKED IN') : `◎ LOCK IN ${Math.min(lockDeaths[li] || 0, PERK.lockAfter)}/${PERK.lockAfter}`); if (pk.fear) bits.push('😨 FEAR'); if (pk.terror) bits.push(shieldT > 0 ? '😈 THEY RAN' : lives > 0 ? '😈 TERROR READY' : '😈 TERROR USED · next run'); if (pk.manifest) bits.push(manifest ? '✨ MANIFEST READY' : `✨ MANIFEST ${rwC}/${PERK.rewindCharge}`);
      const txt = bits.join(' · '), on = pk.lives || pk.terror ? lives > 0 || shieldT > 0 : pk.star ? !starUsed : pk.manifest ? manifest > 0 : true;
      if (!txt) { /* no perk active */ } else {
      ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left'; const tw = ctx.measureText(txt).width + 18, cy = 82;
      const br = shieldT > 0 ? 0.35 + Math.abs(Math.sin(clock * 16)) * 0.5 : on ? 0.08 + Math.abs(Math.sin(clock * 2.2)) * 0.12 : 0;
      rr(ctx, 100, cy - 11, tw, 22, 11); ctx.fillStyle = 'rgba(20,22,28,0.6)'; ctx.fill(); if (br) { ctx.fillStyle = SKINS[k].tierCol + Math.round(br * 255).toString(16).padStart(2, '0'); ctx.fill(); } ctx.strokeStyle = on ? SKINS[k].tierCol : 'rgba(255,255,255,0.18)'; ctx.lineWidth = on ? 1.5 : 1; ctx.stroke();
      ctx.fillStyle = on ? SKINS[k].tierCol : 'rgba(244,241,234,0.4)'; ctx.fillText(txt, 109, cy + 1); ctx.font = `800 22px ${FONT}`;
      }
    }
    if (!hudHidden) {
      const sh = auraShake > 0 ? (Math.random() - 0.5) * 8 * auraShake : 0;
      ctx.save(); ctx.translate(W - 56 + sh, 48 + sh * 0.5); ctx.scale(1 + auraPulse * 0.25, 1 + auraPulse * 0.25);
      // colour: gold at rest, red in debt, flashes toward green on a gain and red on a loss
      const base = aura < 0 ? '#e0312f' : '#f2c400', col = auraFlash > 0.05 ? '#9dff6a' : auraFlash < -0.05 ? '#ff5a4a' : base;
      ctx.textAlign = 'right'; ctx.fillStyle = col; ctx.fillText(`AURA ${Math.round(auraShown)}`, 0, 0);
      if (Math.abs(auraFlash) > 0.05) { ctx.globalAlpha = Math.abs(auraFlash) * 0.5; ctx.fillText(`AURA ${Math.round(auraShown)}`, 0, 0); ctx.globalAlpha = 1; }
      ctx.restore();
      if (auraDeltaT > 0 && auraDelta) { // the running delta rides beside the counter and fades
        const a = Math.min(1, auraDeltaT / 0.4), txt = (auraDelta > 0 ? '+' : '−') + Math.abs(auraDelta);
        ctx.save(); ctx.globalAlpha = a; ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'right'; ctx.fillStyle = auraDelta > 0 ? '#9dff6a' : '#ff5a4a'; ctx.fillText(txt, W - 56, 72 - (1 - a) * 8); ctx.restore();
      }
    }
  }

  function drawLag() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, cvs.width, cvs.height);
    const bw = 340 * dpr, bh = 90 * dpr, bx = cvs.width / 2 - bw / 2, by = cvs.height / 2 - bh / 2;
    rr(ctx, bx, by, bw, bh, 12 * dpr); ctx.fillStyle = '#1b1430'; ctx.fill(); ctx.strokeStyle = '#8f6bff'; ctx.lineWidth = 2 * dpr; ctx.stroke();
    ctx.font = `800 ${22 * dpr}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e9fdff';
    ctx.fillText('Reconnecting…', cvs.width / 2, cvs.height / 2 - 8 * dpr);
    ctx.font = `600 ${14 * dpr}px ${FONT}`; ctx.fillStyle = '#9d8bc7'; ctx.fillText('the game is not frozen. you are.', cvs.width / 2, cvs.height / 2 + 20 * dpr);
  }

  // Level / perk card: a cinematic band sweeps in from both sides, the title lands with a small overshoot,
  // the subtitle rises into place; everything slides up and out at the end. Cheap: flat fills, one text shadow.
  function drawFake() { // the fake death: the SKILL ISSUE screen, then "jk. RUN." stamped on it. The game never stops underneath
    const t = clock - fakeT; if (t < 0 || t > 1.5 || state !== 'play') return;
    const a = t < 1.1 ? 1 : 1 - (t - 1.1) / 0.4; ctx.save(); ctx.globalAlpha = a * 0.6; ctx.fillStyle = '#2a0610'; fillView(); ctx.globalAlpha = a;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `400 110px ${DISPLAY}`; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText('SKILL ISSUE', W / 2 + 4, 238); ctx.fillStyle = '#ffe9ee'; ctx.fillText('SKILL ISSUE', W / 2, 232);
    if (t > 0.55) { const k = Math.min(1, (t - 0.55) / 0.12), sc = 1.8 - 0.8 * k; ctx.save(); ctx.translate(W / 2 + 120, 330); ctx.rotate(-0.12); ctx.scale(sc, sc); ctx.font = `400 70px ${DISPLAY}`; ctx.fillStyle = '#ff3b4a'; ctx.fillText('jk. RUN.', 0, 0); ctx.restore(); }
    ctx.restore();
  }
  function drawCard() {
    if (cardT > 1.9 || state === 'pause' || state === 'continue' || state === 'worldclear') return;
    const tIn = clamp(cardT / 0.28, 0, 1), tOut = clamp((cardT - 1.45) / 0.45, 0, 1), e = ease(tIn), a = (1 - tOut) * clamp(cardT / 0.12, 0, 1);
    const big = cardText ? cardText.big : li < 0 ? L.title : `${subOf(li) + 1} / ${sizeAt(li)}`, small = cardText ? cardText.small : li < 0 ? '' : `“${L.title}”`; // a custom level's name is already the big line
    const bandH = 170, by = 236 - tOut * 40, bw = W * e;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,8,14,0.55)'; ctx.fillRect(W / 2 - bw / 2, by, bw, bandH);
    ctx.fillStyle = '#f2c400'; ctx.fillRect(W / 2 - bw / 2, by, bw, 2); ctx.fillRect(W / 2 - bw / 2, by + bandH - 2, bw, 2);
    const sc = 1.25 - 0.25 * e + (tIn >= 1 ? Math.max(0, 0.05 - (cardT - 0.28) * 0.25) * Math.sin((cardT - 0.28) * 36) : 0);
    ctx.save(); ctx.translate(W / 2, by + 62); ctx.scale(sc, sc); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let fs = 96; ctx.font = `400 ${fs}px ${DISPLAY}`; while (ctx.measureText(big).width * 1.25 > W - 80 && fs > 40) { fs -= 4; ctx.font = `400 ${fs}px ${DISPLAY}`; }
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(big, 3, 4); ctx.fillStyle = '#f4f1ea'; ctx.fillText(big, 0, 0); ctx.restore(); // offset shadow instead of a per-frame blur // the card keeps whatever world transform render() set (shake, flip, death zoom)
    ctx.globalAlpha = a * clamp((cardT - 0.15) / 0.25, 0, 1);
    let ss = small.length > 60 ? 24 : 30; ctx.font = `italic 600 ${ss}px ${FONT}`; ctx.fillStyle = '#f2c400'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lines = []; { let line = ''; for (const wd of small.split(' ')) { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > W - 160 && line) { lines.push(line); line = wd; } else line = t; } if (line) lines.push(line); }
    if (lines.length > 2) { ss = 20; ctx.font = `italic 600 ${ss}px ${FONT}`; lines.length = 0; let line = ''; for (const wd of small.split(' ')) { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > W - 120 && line) { lines.push(line); line = wd; } else line = t; } if (line) lines.push(line); }
    const sy = by + 128 + (1 - clamp((cardT - 0.15) / 0.3, 0, 1)) * 14 - (lines.length - 1) * ss * 0.6;
    lines.slice(0, 2).forEach((l, k) => ctx.fillText(l, W / 2, sy + k * ss * 1.2));
    ctx.restore();
  }

  // The name, in one place. The logo is the top word struck out by hand over the bottom word, the narrator peeking over the first letter.
  const BRAND = { name: 'Trust Issues', top: 'TRUST', bottom: 'ISSUES', sticker: 'trust me' };
  const MARK = typeof Image === 'undefined' ? {} : new Image(); MARK.src = 'mark.png'; // {} under the node tests: the title falls back to the drawn face
  function drawLogo(cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    // both words are fitted to the widths the layout was drawn for (a five-letter and a six-letter word), so any name sits in the same block
    ctx.font = `400 150px ${DISPLAY}`; const f1 = Math.min(190, 150 * 286 / ctx.measureText(BRAND.top).width), k1 = Math.min(1, ctx.measureText(BRAND.top).width * f1 / 150 / 286);
    ctx.font = `400 172px ${DISPLAY}`; const f2 = Math.min(216, 172 * 357 / ctx.measureText(BRAND.bottom).width), k2 = Math.min(1, ctx.measureText(BRAND.bottom).width * f2 / 172 / 357), dy = (f2 - 172) * 0.3;
    // caution tape running under the bottom word
    ctx.save(); ctx.translate(0, 118 + dy * 2.2); ctx.rotate(-0.035); rr(ctx, -262 * k2, -14, 524 * k2, 28, 5); ctx.clip(); ctx.fillStyle = '#f2c400'; ctx.fillRect(-262, -14, 524, 28);
    ctx.fillStyle = '#15151b'; for (let x = -300 + ((clock * 24) % 40); x < 280; x += 40) { ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x + 18, 14); ctx.lineTo(x + 38, -14); ctx.lineTo(x + 20, -14); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    // top word: hollow, glitching, struck out by hand
    ctx.font = `400 ${f1}px ${DISPLAY}`; const gl = Math.sin(clock * 6.3) > 0.94 ? 7 : 0, ty = -58 - (f1 - 150) * 0.2;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(62,242,255,0.55)'; ctx.strokeText(BRAND.top, -3 - gl, ty);
    ctx.strokeStyle = 'rgba(255,46,99,0.6)'; ctx.strokeText(BRAND.top, 3 + gl, ty);
    ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 5.5; ctx.strokeText(BRAND.top, 0, ty);
    ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-200 * k1, -44); ctx.quadraticCurveTo(-40 * k1, -76, 70 * k1, -60); ctx.quadraticCurveTo(160 * k1, -50, 214 * k1, -70); ctx.stroke();
    ctx.strokeStyle = 'rgba(224,49,47,0.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-186 * k1, -30); ctx.quadraticCurveTo(10 * k1, -58, 204 * k1, -48); ctx.stroke();
    // bottom word: heavy, inked, a little crooked
    ctx.save(); ctx.rotate(-0.03); ctx.font = `400 ${f2}px ${DISPLAY}`;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(BRAND.bottom, 7, 66 + dy);
    const g = ctx.createLinearGradient(0, 0, 0, 120 + dy * 2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#e9ecf2'); g.addColorStop(1, '#b9bfcc');
    ctx.fillStyle = g; ctx.fillText(BRAND.bottom, 0, 58 + dy); ctx.lineWidth = 3.5; ctx.strokeStyle = '#121218'; ctx.strokeText(BRAND.bottom, 0, 58 + dy);
    ctx.restore();
    // the narrator, peeking over the first letter
    { const mx = -186 * k1, my = -128 - (f1 - 150) * 0.45 + Math.sin(clock * 2) * 3; // the narrator in his headset: the game's logo mark, same as the app icon
      if (MARK.naturalWidth) { ctx.save(); ctx.translate(mx, my - 6); ctx.rotate(-0.12 + Math.sin(clock * 1.3) * 0.04); ctx.drawImage(MARK, -62, -62, 124, 124); ctx.restore(); } else drawNarrFace(mx, my, 1.55); }
    // sticker
    ctx.save(); ctx.translate(236 * k2 + 10, 0); ctx.rotate(0.16); ctx.font = `800 21px ${FONT}`; const sw = ctx.measureText(BRAND.sticker).width + 30; rr(ctx, -sw / 2, -16, sw, 32, 7); ctx.fillStyle = '#e0312f'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(BRAND.sticker, 0, 1); ctx.restore();
    ctx.restore();
  }

  function drawTitle() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (iconMode === 'feature') { // store feature graphic (dev hook): the title's own skyline, the logo and one line, no buttons. Shot at 1024x576 and cropped to 1024x500
      hits = []; ctx.fillStyle = 'rgba(8,6,16,0.2)'; fillView(); drawLogo(W / 2, 330, 1.42); ctx.font = `italic 600 30px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.85)'; ctx.fillText('the narrator lies. the floor lies. jump anyway.', W / 2, 590); return;
    }
    const tin = titleIn ? clamp((clock - titleIn) / 1.3, 0, 1) : 1, sm = u => u * u * (3 - 2 * u);
    if (tin < 1 && introWin) { // the stream window opens up into the whole screen
      const u = sm(clamp(tin / 0.55, 0, 1)), w = introWin;
      ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = '#e0312f'; ctx.lineWidth = 3 + 6 * u;
      rr(ctx, w.x - w.w / 2 + (0 - (w.x - w.w / 2)) * u, w.y - w.h / 2 + (0 - (w.y - w.h / 2)) * u, w.w + (W - w.w) * u, w.h + (H - w.h) * u, 16 * (1 - u)); ctx.stroke(); ctx.restore();
    }
    { // logo: drops in with a little overshoot
      const ly = phoneUI() ? 222 : 250, u = clamp((tin - 0.12) / 0.55, 0, 1), back = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2), y = tin < 1 ? -160 + (ly + 160) * back : ly;
      ctx.save(); ctx.globalAlpha = Math.min(1, u * 3); drawLogo(W / 2, y, phoneUI() ? 0.82 : 1); ctx.restore();
    }
    const uiA = clamp((tin - 0.45) / 0.45, 0, 1);
    ctx.save(); ctx.globalAlpha = uiA;
    const pulse = 1 + Math.sin(clock * 3) * 0.025; // the dare
    const PH = phoneUI(); // phone layout for the rest of the title
    ctx.save(); ctx.translate(W / 2, PH ? 368 : 422); ctx.scale(pulse, pulse); ctx.font = `400 40px ${DISPLAY}`; const dare = DARES[(deaths + new Date().getDate()) % DARES.length]; ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(dare[0], 2, 3); ctx.fillStyle = '#f2c400'; ctx.fillText(dare[0], 0, 0); ctx.restore(); // a different dare each day, and after each death
    ctx.font = `italic 600 20px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.72)';
    if (!PH) ctx.fillText(dare[1], W / 2, 460);
    ctx.restore();
    { // the hero: picked up from the opening, lands on their spot with a squash
      const u = sm(clamp(tin / 0.8, 0, 1)), from = titleIn && introHero ? introHero : null, tx = W / 2 + (PH ? 420 : 330), ty = (PH ? 318 : 492) + Math.sin(clock * 3) * 3;
      const hx = from && tin < 1 ? from.x + (tx - from.x) * u : tx, hy = from && tin < 1 ? from.y + (ty - from.y) * u - Math.sin(u * Math.PI) * 120 : ty, sc = from && tin < 1 ? from.s + (1.7 - from.s) * u : 1.7;
      const land = tin > 0.8 && tin < 1 ? Math.sin((tin - 0.8) / 0.2 * Math.PI) * 0.12 : 0;
      ctx.fillStyle = `rgba(0,0,0,${0.3 * u || 0.3})`; ctx.beginPath(); ctx.ellipse(tx, PH ? 338 : 512, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(hx, hy); ctx.scale(1 + land, 1 - land); drawPlayer(0, 0, sc, 0, SKINS[skin], 'idle'); ctx.restore();
      if (tin > 0.78 && tin < 0.84 && !drawTitle.landed) { drawTitle.landed = 1; burst(tx, PH ? 338 : 512, 14, ['#f4f1ea', '#f2c400']); shake = Math.max(shake, 0.25); sfx.land && sfx.land(); }
      if (tin < 0.5) drawTitle.landed = 0;
    }
    ctx.save(); ctx.globalAlpha = uiA;
    const py = PH ? 420 : 530, phh = PH ? 58 : 56;
    button(PH ? W / 2 - 360 : W / 2 - 250, py, PH ? 360 : 290, phh, `PLAY  ·  WORLD ${selWorld + 1}`, () => anyPress(), true);
    const dayN = window.DAILY ? window.DAILY.dayNumber() : 0, dailyBest = store.get('daily' + dayN, null);
    button(PH ? W / 2 + 225 : W / 2 + 260, py, PH ? 135 : 130, phh, unlocked > 1 ? 'CHAOS ∞' : '∞ 🔒', () => { if (unlocked > 1) { unlockAudio(); startEndless(); } else toast('Clear World 1 to unlock CHAOS ∞.'); }, false);
    button(PH ? W / 2 + 9 : W / 2 + 50, py, PH ? 207 : 200, phh, (dailyBest === null ? `DAILY #${dayN}` : `DAILY ✓ ${dailyBest}☠`) + (dailyStreak() > 1 ? ` 🔥${dailyStreak()}` : ''), () => { if (window.DAILY) { unlockAudio(); claimDaily(); loadCustom(window.DAILY.today(), 'daily'); } }, false);
    const cw = PH ? 158 : 150, gap = 10, x0 = W / 2 - (WORLDS.length * cw + (WORLDS.length - 1) * gap) / 2;
    WORLDS.forEach((w, i) => {
      const open = i < unlocked, x = x0 + i * (cw + gap);
      button(x, PH ? 498 : 596, cw, PH ? 44 : 40, open ? `${i + 1} · ${w.name}` : `${i + 1} · 🔒`, () => { if (open) { selWorld = i; saveMeta(); } else toast(`Locked. Clear world ${i} first.`); }, open && i === selWorld);
    });
    { const th = PH ? 44 : 40, row = [['⚙ SETTINGS', PH ? 144 : 156, () => { setupBack = true; state = 'setup'; stateT = 0; unlockAudio(); }], [cheat.pick ? '🔧 ANY LEVEL' : 'PRACTICE', PH ? 135 : 150, () => { state = 'practice'; stateT = 0; unlockAudio(); }]];
      row.push(['📣 SHARE', PH ? 135 : 130, () => { unlockAudio(); shareText("I'm playing a game where the narrator lies about every floor, door and button. Bet you die before level 3 💀"); }]); // v2.59: tell a friend, from the title
      if (window.ONLINE) row.push(['🏆 LEADERBOARD', PH ? 184 : 200, () => { unlockAudio(); try { ONLINE.open('total'); } catch (e) { toast('the leaderboard is offline. try again in a bit.'); } }], [ONLINE.name ? `👤 ${String(ONLINE.name).slice(0, 12)}` : '👤 ACCOUNT', PH ? 168 : 180, () => { unlockAudio(); try { ONLINE.open('account'); } catch (e) { toast('accounts are offline. try again in a bit.'); } }]);
      let bx = 24; for (const [label, w, fn] of row) { button(bx, PH ? 12 : 18, w, th, label, fn, false); bx += w + 10; } }
    const by = PH ? 584 : 648, bh = PH ? 47 : 40, bx = PH ? -40 : 0, bk = PH ? 0.97 : 1, pe = PH ? 0.9 : 0; // phone: taller plates (v2.61: ~10% smaller, lower)
    button(W / 2 - 460 * bk + bx, by, 110 * bk + 20 * pe, bh, 'GUIDE', () => { state = 'guide'; stateT = 0; guidePage = 0; unlockAudio(); }, false);
    button(W / 2 - 340 * bk + bx + 20 * pe, by, 180 * bk, bh, 'SHOP', () => { state = 'shop'; stateT = 0; unlockAudio(); }, false);
    button(W / 2 - 148 * bk + bx + 20 * pe, by, 200 * bk + 10 * pe, bh, 'CREATE A LEVEL', () => { if (window.__editor) { state = 'editor'; stateT = 0; unlockAudio(); window.__editor.open(ED); } }, false);
    button(W / 2 + 64 * bk + bx + 40 * pe, by, 190 * bk + 10 * pe, bh, "FRIEND'S CODE", () => { if (window.__editor) window.__editor.askCode(ED); }, false);
    button(W / 2 + 266 * bk + bx + 60 * pe, by, 194 * bk + 10 * pe, bh, `🏆 TROPHIES ${achSet().size}/${ACH.length}`, () => { state = 'trophies'; stateT = 0; unlockAudio(); }, false);
    ctx.font = `600 ${PH ? 22 : 17}px ${FONT}`; ctx.fillStyle = 'rgba(244,236,255,0.6)'; ctx.textAlign = 'center';
    if (PH) ctx.translate(0, -14); textSk(`AURA ${aura}  ·  streak ${streak}/7  ·  best W${worldOf(Math.max(0, best - 1)) + 1}-${subOf(Math.max(0, best - 1)) + 1}  ·  ☠ ${deaths}`, W / 2, 705);
    if (!touchMode) { ctx.textAlign = 'right'; ctx.font = `600 14px ${FONT}`; ctx.fillText('← → move · SPACE jump (hold = higher) · striped walls = wall jump', W - 30, 20); }
    ctx.restore();
  }

  let endBurst = 0;
  const RANKS = [[200, 'CERTIFIED MENACE', '#ff3b1f'], [600, 'UNC ENERGY', '#f2c400'], [1e9, 'PROFESSIONAL SUFFERER', '#3ef2ff']];
  const rankOf = d => RANKS.find(q => d <= q[0]);
  const CREDITS = [['unc_irl', 'thanks for watching ❤️', '#f2c400'], ['bot1', 'a game by almmatix', '#3ef2ff'], ['bot2', 'traps: the narrator. all of them.', '#9be36b'], ['mom', 'subscribed. so proud of you unc', '#ff7ab8'], ['clip_goblin', 'every death: clipped', '#ffd76a'], ['lowkey_narr8r', 'pls let me out of level 1', '#e0312f'], ['xX_unc_Xx', 'you are the GOAT. no cap.', '#f2c400'], ['bot1', 'go outside. after one more run tho', '#3ef2ff']];
  let endStamped = false, endAt = -1, stingCue = {}, shareShot = false; // endAt: when the cliffhanger ended and the victory screen began (-1: still running)
  // The cliffhanger: narr8r alone in his own level 1, one viewer, and a sixth door he never built. Any new world can come through it.
  const STING_LEN = 17.6, STING_SLAM = 14.4, STING_DOOR = 9.4, STING_OPEN = 12.5;
  const STING = [[0.9, 'narr', 'ok. level 1. i built this. i know every trap.'], [3.4, 'narr', '…chat? mom? why is it so quiet.'], [6.2, 'narr', 'one viewer! hi. are you a bot?'], [8.2, 'new', 'no.'], [9.9, 'narr', 'i built five worlds. i did NOT build that door.'], [12.7, 'new', 'trust me.']];
  function drawSting(t) {
    const cue = (at, n, f) => { if (t > at && !stingCue[n]) { stingCue[n] = 1; f(); } };
    cue(0.05, 'on', () => sfx.static()); cue(5.6, 'view', () => sfx.notify()); cue(STING_DOOR, 'door', () => { sfx.zap(); buzz(30); }); cue(STING_OPEN, 'open', () => { tone(60, 300, 1.8, 'sawtooth', 0.03); if (!REDUCE) shake = Math.max(shake, 0.3); });
    cue(STING_SLAM, 'slam', () => { sfx.stamp(); buzz(60); if (!REDUCE) shake = Math.max(shake, 0.5); });
    ctx.fillStyle = '#050409'; fillView();
    const on = clamp(t / 0.5, 0, 1), lit = t > STING_DOOR ? (t < STING_DOOR + 0.7 ? Math.floor(t * 16) % 2 : 1) : 0, op = EASE_IO(clamp((t - STING_OPEN) / 1.6, 0, 1)), dx = W / 2 + 250, fy = 470;
    ctx.save(); ctx.globalAlpha = on; // the screen comes back on: the same tiles, nobody watching
    ctx.fillStyle = '#16131f'; ctx.fillRect(VX0(), fy, VX1() - VX0(), VY1() - fy); ctx.fillStyle = '#2a2638'; for (let x = Math.floor(VX0() / 40) * 40; x < VX1(); x += 40) ctx.fillRect(x, fy, 38, 3);
    if (lit) { // the door he did not build
      const R = 210 + op * 520; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = on * (0.5 + 0.5 * op); const gl = ctx.createRadialGradient(dx, fy - 70, 10, dx, fy - 70, R); gl.addColorStop(0, 'rgba(180,140,255,0.75)'); gl.addColorStop(1, 'rgba(120,70,255,0)'); ctx.fillStyle = gl; ctx.fillRect(dx - R, fy - 70 - R, R * 2, R * 2); ctx.restore();
      rr(ctx, dx - 44, fy - 146, 88, 146, 8); ctx.fillStyle = '#2b2142'; ctx.fill(); ctx.fillStyle = '#f3ecff'; ctx.fillRect(dx - 35, fy - 137, 70, 137); // the light behind it
      ctx.fillStyle = '#140d24'; ctx.fillRect(dx - 35, fy - 137, 70 * (1 - op * 0.82), 137); if (op < 0.6) { ctx.fillStyle = '#b48cff'; ctx.beginPath(); ctx.arc(dx - 35 + 60 * (1 - op * 0.82), fy - 66, 4, 0, Math.PI * 2); ctx.fill(); }
      if (op > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = on * op * 0.5; const b = ctx.createLinearGradient(dx, 0, dx - 560, 0); b.addColorStop(0, 'rgba(230,215,255,0.9)'); b.addColorStop(1, 'rgba(160,120,255,0)'); ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(dx + 35, fy - 2); ctx.lineTo(dx - 35, fy - 2); ctx.lineTo(dx - 560, fy + 120); ctx.lineTo(dx + 10, fy + 120); ctx.fill(); ctx.restore(); }
      ctx.font = `400 38px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#d9c5ff'; ctx.fillText('WORLD 6', dx, fy - 176);
    }
    const x = W / 2 - 150 - op * 26 + (t > STING_DOOR && t < STING_DOOR + 0.35 ? Math.sin(t * 90) * 3 : 0); // he flinches at the door, then backs away from it
    if (t > STING_DOOR) mood('shock', 0.3); ctx.save(); ctx.translate(x, fy - 64); ctx.scale(2, 2); drawNarrMini(0, 0, op > 0 && op < 1); ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `800 13px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.5)'; ctx.fillText('LATER THAT MORNING · WORLD 1, LEVEL 1 · 5:12 AM', 28, 40);
    const v = t > 5.6 ? 1 : 0, pop = v ? 1 + 0.5 * (1 - EASE_OUT(clamp((t - 5.6) / 0.4, 0, 1))) : 1; ctx.save(); ctx.translate(W - 80, 42); ctx.scale(pop, pop); rr(ctx, -42, -17, 84, 34, 8); ctx.fillStyle = v ? '#7a3cff' : 'rgba(255,255,255,0.08)'; ctx.fill(); ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('👁 ' + v, 0, 1); ctx.restore();
    const cur = STING.filter(l => t > l[0] && t < STING_SLAM).pop();
    if (cur) {
      const nw = cur[1] === 'new', n = Math.min(cur[2].length, Math.floor((t - cur[0]) * (nw ? 10 : 34))); if (stingCue.n !== n && n % 2 && n < cur[2].length) { if (nw) tone(90, 80, 0.08, 'sawtooth', 0.03); else tone(170 + Math.random() * 30, 150, 0.035, 'square', 0.018); } stingCue.n = n;
      ctx.textAlign = 'center'; ctx.font = `${nw ? 'italic ' : ''}700 30px ${FONT}`; const cw = ctx.measureText((nw ? '???: ' : 'narr8r: ') + cur[2]).width + 48; rr(ctx, W / 2 - cw / 2, 544, cw, 54, 14); ctx.fillStyle = 'rgba(8,6,14,0.85)'; ctx.fill(); ctx.fillStyle = nw ? '#c9a9ff' : '#f4f1ea'; ctx.fillText((nw ? '???: ' : 'narr8r: ') + cur[2].slice(0, n), W / 2, 570);
    }
    if (t > STING_SLAM) { // the slam
      const k = clamp((t - STING_SLAM) / 0.22, 0, 1), sc = 1.8 - 0.8 * EASE_OUT(k); ctx.fillStyle = `rgba(5,4,9,${0.9 * k})`; fillView(); ctx.save(); ctx.translate(W / 2, 320); ctx.rotate(-0.05); ctx.scale(sc, sc); ctx.globalAlpha = on * k; ctx.textAlign = 'center';
      ctx.font = `400 96px ${DISPLAY}`; ctx.fillStyle = '#f2c400'; ctx.fillText('TO BE CONTINUED…', 0, 0); ctx.font = `800 22px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText('WORLD 6 · loading… 1%', 0, 62); ctx.restore();
    }
    ctx.restore();
    button(W - 170, 636, 140, 44, 'SKIP ▶▶', () => { endAt = stateT; sfx.win(); }, false);
  }
  function drawEnd() { // the cliffhanger first, so nothing interrupts the victory screen: dawn, unc on his way home, your rank, a thank-you, and SHARE
    if (endAt < 0) { if (stateT < STING_LEN) { drawSting(stateT); return; } endAt = stateT; sfx.win(); }
    const t = stateT - endAt, cx = 480, tx = 570, rk = rankOf(deaths), dawn = painted('sky_dawn'), at = (d, l = 0.4) => EASE_OUT(clamp((t - d) / l, 0, 1));
    ctx.fillStyle = '#1a1024'; fillView();
    if (dawn) { const vw = VX1() - VX0(), vh = VY1() - VY0(), s2 = Math.max(vw / dawn.naturalWidth, vh / dawn.naturalHeight) * 1.04, w = dawn.naturalWidth * s2, h = dawn.naturalHeight * s2; ctx.drawImage(dawn, VX0() + (vw - w) / 2, VY0() + (vh - h) / 2, w, h); }
    if (!REDUCE || t < 1) { ctx.save(); ctx.translate(cx, 190); ctx.rotate(clock * 0.06); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,226,150,${0.13 * at(0.2, 1)})`; for (let q = 0; q < 12; q++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1100, -90); ctx.lineTo(1100, 90); ctx.fill(); } ctx.restore(); } // sunrise rays
    const sh = ctx.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(40,10,30,0.12)'); sh.addColorStop(0.5, 'rgba(20,8,26,0.16)'); sh.addColorStop(1, 'rgba(10,5,18,0.72)'); ctx.fillStyle = sh; fillView();
    if (t > endBurst) { endBurst += 0.7; const x = 140 + Math.random() * 720, y = 100 + Math.random() * 240; if (!REDUCE) for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, v = 150 + Math.random() * 420; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 1.2 + Math.random() * 0.6, max: 1.6, sz: 3 + Math.random() * 5, col: ['#f2c400', '#3ef2ff', '#ff5fa2', '#8cf542', '#ffffff', '#ffa6e8'][i % 6], g: 520 }); } }
    drawParts();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    { const k = at(0, 0.5); ctx.save(); ctx.globalAlpha = k; ctx.translate(cx, 168 + (1 - k) * 40); ctx.scale(1.25 - 0.25 * k, 1.25 - 0.25 * k); ctx.font = `400 148px ${DISPLAY}`; ctx.lineWidth = 16; ctx.strokeStyle = '#140b1e'; ctx.strokeText('YOU ESCAPED', 0, 0); const g = ctx.createLinearGradient(0, -60, 0, 60); g.addColorStop(0, '#fff6cf'); g.addColorStop(0.55, '#ffd23f'); g.addColorStop(1, '#f08a24'); ctx.fillStyle = g; ctx.fillText('YOU ESCAPED', 0, 0); ctx.restore(); }
    { const k = at(0, 0.5); ctx.save(); ctx.globalAlpha = k; ctx.font = `800 17px ${FONT}`; ctx.fillStyle = '#fff3d6'; ctx.fillText(`${BRAND.name.toUpperCase()}  ·  GAME COMPLETE  ·  NO CAP`, cx, 74); ctx.restore(); }
    { const k = at(0.5, 0.5), um = painted('unc_tap'); if (um) { ctx.save(); ctx.globalAlpha = k; drawUnc(um, 116 - (1 - k) * 80, 704, 2.35); ctx.restore(); } } // the player, human again, phone in hand
    if (t > 2.6) { const k = at(2.6, 0.25); ctx.save(); ctx.globalAlpha = k; ctx.translate(122, 332); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.font = `700 16px ${FONT}`; const q = 'home by breakfast, mom.', w = ctx.measureText(q).width + 24; rr(ctx, -w / 2, -18, w, 36, 12); ctx.fillStyle = '#fff6e8'; ctx.fill(); ctx.beginPath(); ctx.moveTo(-34, 16); ctx.lineTo(-22, 32); ctx.lineTo(-14, 16); ctx.fill(); ctx.fillStyle = '#241830'; ctx.fillText(q, 0, 1); ctx.restore(); }
    if (t > 0.9) { // the rank stamps down
      const k = clamp((t - 0.9) / 0.2, 0, 1), sc = 2 - EASE_OUT(k);
      if (k >= 1 && !endStamped) { endStamped = true; sfx.stamp(); buzz(40); if (!REDUCE) shake = Math.max(shake, 0.4); }
      ctx.save(); ctx.translate(tx + 30, 300); ctx.rotate(-0.03); ctx.scale(sc, sc); ctx.globalAlpha = k;
      ctx.font = `400 52px ${DISPLAY}`; const tw = ctx.measureText(rk[1]).width + 140; rr(ctx, -tw / 2, -34, tw, 68, 10); ctx.fillStyle = 'rgba(10,6,16,0.78)'; ctx.fill(); ctx.strokeStyle = rk[2]; ctx.lineWidth = 4; ctx.stroke();
      ctx.font = `800 14px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.75)'; ctx.textAlign = 'left'; ctx.fillText('RANK', -tw / 2 + 22, 1); ctx.textAlign = 'center';
      ctx.font = `400 52px ${DISPLAY}`; ctx.fillStyle = rk[2]; ctx.fillText(rk[1], 32, 3); ctx.restore();
    }
    if (t > 1.4) { // three numbers count up
      ctx.save(); ctx.globalAlpha = at(1.4); rr(ctx, tx - 340, 346, 680, 76, 16); ctx.fillStyle = 'rgba(14,8,22,0.72)'; ctx.fill(); ctx.restore();
      const k = ease(clamp((t - 1.4) / 1.2, 0, 1)); [[LEVELS.length, 'LEVELS'], [deaths, 'DEATHS'], [Math.round(auraShown), 'AURA']].forEach(([n, lb], q) => { const x = tx - 220 + q * 220; ctx.save(); ctx.globalAlpha = at(1.4 + q * 0.12); ctx.font = `400 50px ${DISPLAY}`; ctx.fillStyle = '#fff6e8'; ctx.fillText(Math.round(n * k).toLocaleString('en-US'), x, 376); ctx.font = `800 13px ${FONT}`; ctx.fillStyle = 'rgba(255,240,220,0.75)'; ctx.fillText(lb, x, 408); ctx.restore(); });
    }
    if (t > 1.9) { // thank you
      const k = at(1.9, 0.5), y = 434 + (1 - k) * 24; ctx.save(); ctx.globalAlpha = k; rr(ctx, tx - 340, y, 680, 146, 18); ctx.fillStyle = 'rgba(14,8,22,0.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,210,63,0.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = `400 46px ${DISPLAY}`; ctx.fillStyle = '#ffd23f'; ctx.fillText('THANK YOU FOR PLAYING', tx, y + 36); ctx.font = `700 20px ${FONT}`; ctx.fillStyle = '#f7f1e6'; ctx.fillText(`You trusted a liar for ${LEVELS.length} levels and still found the real door.`, tx, y + 76); ctx.fillText('He ran out of traps before you ran out of tries.', tx, y + 103);
      ctx.font = `600 14px ${FONT}`; ctx.fillStyle = 'rgba(247,241,230,0.7)'; ctx.fillText('with love (and a lot of spikes), almmatix', tx, y + 128); ctx.restore();
    }
    if (t > 0.6 && !shareShot) { // credits, as unc's stream chat
      const x = W - 300, y = 84, w = 280, h = 340, u = clamp((t - 0.6) / 0.4, 0, 1);
      drawLogo(x + w / 2, 556, 0.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.save(); ctx.globalAlpha = u; rr(ctx, x, y, w, h, 14); ctx.fillStyle = 'rgba(14,12,22,0.9)'; ctx.fill(); ctx.fillStyle = 'rgba(145,70,255,0.9)'; ctx.fillRect(x, y + 12, 3, h - 24);
      ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(244,241,234,0.6)'; ctx.fillText('STREAM CHAT · unc_irl', x + 16, y + 22); ctx.textAlign = 'right'; ctx.fillText('👁 1.2M', x + w - 14, y + 22);
      let cy = y + 54;
      CREDITS.forEach(([n, m, col], q) => { const a0 = 1.2 + q * 0.9; if (t < a0) return; const a = clamp((t - a0) / 0.25, 0, 1); ctx.globalAlpha = u * a; ctx.textAlign = 'left';
        ctx.font = `600 15px ${FONT}`; const lines = wrap(`${n}: ${m}`, w - 44); lines.forEach((ln, k2) => { const ly = cy + k2 * 21 + (1 - a) * 8; if (k2 === 0) { ctx.font = `800 15px ${FONT}`; ctx.fillStyle = col; ctx.fillText(n + ':', x + 16, ly); const nw = ctx.measureText(n + ': ').width; ctx.font = `600 15px ${FONT}`; ctx.fillStyle = '#ecebf2'; ctx.fillText(ln.slice(n.length + 2), x + 16 + nw, ly); } else { ctx.font = `600 15px ${FONT}`; ctx.fillStyle = '#ecebf2'; ctx.fillText(ln, x + 16, ly); } });
        cy += lines.length * 21 + 12; });
      ctx.restore();
    }
    if (shareShot) { drawLogo(W - 168, 190, 0.5); ctx.textAlign = 'center'; ctx.font = `400 44px ${DISPLAY}`; ctx.fillStyle = '#fff6e8'; ctx.fillText('YOUR TURN.', W - 168, 330); ctx.font = `italic 700 18px ${FONT}`; ctx.fillStyle = 'rgba(255,246,232,0.85)'; ctx.fillText('the narrator lies.', W - 168, 374); ctx.fillText('the floor lies. jump anyway.', W - 168, 400); return; }
    if (t > 2.4) {
      button(tx - 340, 602, 400, 64, 'SHARE MY ESCAPE', () => shareCard(`I escaped ${BRAND.name} 💀 ${LEVELS.length} levels, ${deaths} deaths, rank: ${rk[1]}. He ran out of traps before I ran out of tries. Your turn.`), true);
      button(tx + 72, 602, 268, 64, 'TITLE', () => { deaths = 0; store.set('deaths', 0); once.clear(); state = 'title'; stateT = 0; }, false);
      ctx.textAlign = 'center'; ctx.font = `800 15px ${FONT}`; ctx.fillStyle = `rgba(225,208,255,${0.82 + 0.18 * Math.sin(clock * 3)})`; ctx.fillText('TO BE CONTINUED · a sixth door just opened', tx, 694);
    }
  }
  // share the screen itself as an image where the platform can (browser share sheet); otherwise the text
  // text share: the native sheet in the app (WhatsApp, Insta…; Android's WebView has no navigator.share), the browser's on the web, else the clipboard
  const dailyStreak = () => { if (!window.DAILY) return 0; let n = window.DAILY.dayNumber(), k = 0; if (store.get('daily' + n, null) === null) n--; while (n >= 0 && store.get('daily' + n, null) !== null) { k++; n--; } return k; }; // today counts once cleared; yesterday keeps it alive until then
  function shareText(text, copied = 'Copied. Go ruin a group chat.') {
    if (LINK_HOST && !/https?:\/\//.test(text)) text += `\nhttps://${LINK_HOST}/play/`; // v2.59: every brag carries the way in
    const C = window.Capacitor, S = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Share;
    if (S) S.share({ text, dialogTitle: 'Share' }).catch(() => {});
    else if (navigator.share) navigator.share({ text }).catch(() => {});
    else { try { navigator.clipboard.writeText(text); toast(copied); } catch (e) { toast(text); } }
  }
  function shareCard(text) { // the victory screen as a picture, without its buttons
    const fallback = () => shareText(text), C = window.Capacitor, P = C && C.isNativePlatform && C.isNativePlatform() ? C.Plugins : null;
    try {
      shareShot = true; try { render(); } finally { shareShot = false; }
      cvs.toBlob(b => {
        if (!b) return fallback();
        if (P && P.Filesystem && P.Share) { // the app: Android's WebView cannot share files itself, so the picture goes through the cache folder
          const r = new FileReader(); r.onerror = fallback; r.onload = () => P.Filesystem.writeFile({ path: 'trust-issues.png', data: String(r.result).split(',')[1], directory: 'CACHE' }).then(f => P.Share.share({ text, files: [f.uri], dialogTitle: 'Share' }).catch(() => {}), fallback); r.readAsDataURL(b); return;
        }
        const f = new File([b], 'trust-issues.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text }).catch(() => {}); else fallback();
      }, 'image/png');
    } catch (e) { fallback(); }
  }

  // Touch controls: a left/right pad bottom-left, a big jump pad bottom-right. Zones are much larger than the drawn pads.
  function drawTouch() {
    if (!touchMode || !['play', 'dead', 'win', 'load'].includes(state)) return; // not on the pause menu: the pads sat on top of its switches
    const s = Math.min(sw, sh) * dpr, size = s * 0.23 * padK, y = cvs.height - size * 0.62 - s * 0.03, pad = s * 0.05;
    const btn = (x, w, on, kind) => {
      // frosted glass pad: soft fill, hairline edge, top highlight
      rr(ctx, x - w / 2, y - size / 2, w, size, size * 0.22);
      ctx.fillStyle = on ? 'rgba(242,196,0,0.34)' : 'rgba(20,22,28,0.2)'; ctx.fill();
      ctx.lineWidth = 1 * dpr; ctx.strokeStyle = on ? 'rgba(242,196,0,0.8)' : 'rgba(255,255,255,0.16)'; ctx.stroke();
      const hl = ctx.createLinearGradient(0, y - size / 2, 0, y); hl.addColorStop(0, 'rgba(255,255,255,0.10)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hl; rr(ctx, x - w / 2, y - size / 2, w, size / 2, size * 0.22); ctx.fill();
      ctx.fillStyle = on ? '#fff3a3' : 'rgba(255,255,255,0.55)';
      const a = size * 0.18;
      ctx.beginPath();
      if (kind === 'l') { ctx.moveTo(x - a, y); ctx.lineTo(x + a * 0.6, y - a); ctx.lineTo(x + a * 0.6, y + a); }
      else if (kind === 'r') { ctx.moveTo(x + a, y); ctx.lineTo(x - a * 0.6, y - a); ctx.lineTo(x - a * 0.6, y + a); }
      else { ctx.moveTo(x, y - a); ctx.lineTo(x + a, y + a * 0.6); ctx.lineTo(x - a, y + a * 0.6); }
      ctx.closePath(); ctx.fill();
    };
    btn(pad + size * 0.5, size, input.l, 'l'); btn(pad + size * 1.6, size, input.r, 'r'); btn(cvs.width - pad - size * 0.8, size * 1.6, input.j, 'j');
  }

  // ---------- input ----------
  function anyPress() {
    unlockAudio();
    if (state === 'title') { claimDaily(); forcedVariant = -1; runSeed = 1 + Math.floor(Math.random() * 1e9); loadLevel(qLevel ? startLevel : startOf(selWorld)); return true; }
    if (state === 'end') return true; // the finale has its own buttons
    if (state === 'worldclear') { if (stateT > 0.8 && !breakT) { if (li < 0) leaveCustom(); else afterBreak(nextWorld); } return true; }
    return false;
  }
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j', KeyZ: 'j' };
  const portrait = () => sh > sw * 1.1;
  function tap(clientX, clientY) {
    unlockAudio();
    if (portrait()) return true;
    const wx = (clientX * dpr - ox) / k, wy = (clientY * dpr - oy) / k;
    const h = hits.find(r => wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h);
    if (h) { pressFx = { x: h.x, y: h.y, t: clock }; sfx.tick(); h.fn(); return 'btn'; }
    if (state === 'editor') { if (window.__editor) window.__editor.pointer('down', wx, wy); return 'btn'; }
    if (state === 'scene') { sceneNext(); return 'btn'; }
    if (state === 'setup' || state === 'title' || state === 'shop' || state === 'trophies' || state === 'guide' || state === 'practice' || state === 'continue' || state === 'load' || state === 'pause' || state === 'clip' || state === 'crash') return true;
    return anyPress();
  }
  const toWorld = (clientX, clientY) => [(clientX * dpr - ox) / k, (clientY * dpr - oy) / k];
  function pointerMove(clientX, clientY) { if (state === 'editor' && window.__editor) { const [wx, wy] = toWorld(clientX, clientY); window.__editor.pointer('move', wx, wy); } }
  function pointerUp() { if (state === 'editor' && window.__editor) window.__editor.pointer('up', 0, 0); }
  // API handed to the level editor (www/editor.js): drawing helpers and ways back into the game.
  const ED = {
    get ctx() { return ctx; }, get hits() { return hits; }, W, H, T, COLS, ROWS, FONT, DISPLAY, button, rr, toast, get clock() { return clock; },
    drawFigure: (x, y, sc) => drawPlayer(x, y, sc, 0, SKINS[skin], 'idle'), drawNarrFace, spikeSprite: () => spikeSprite,
    play: level => loadCustom(level, 'editor'), playCode: level => loadCustom(level, 'code'), owner, link: code => levelLink(code), share: (text, copied) => shareText(text, copied),
    exit: () => { state = 'title'; stateT = 0; }, unlockAudio, sfx,
  };
  const typing = e => e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName || '');
  const onKeyDown = e => {
    if (typing(e) || (window.ONLINE && ONLINE.isOpen && ONLINE.isOpen())) return; // the boards overlay has the keyboard while it is open
    const a = KEYS[e.code];
    if (a) e.preventDefault();
    if (e.repeat) return;
    if (state === 'shop' || state === 'trophies' || state === 'guide' || state === 'practice') { if (e.code === 'Escape') { if (shopModal) shopModal = null; else if (trophyPick) trophyPick = null; else { state = 'title'; stateT = 0; } } return; }
    if (state === 'editor') { if (window.__editor) window.__editor.key(e.code); return; }
    if (state === 'scene') { if (e.code === 'Escape' && scene && scene.skip) endScene(); else if (a === 'j' || e.code === 'Enter') sceneNext(); return; }
    if (a && a !== 'j') { lastDir = a === 'r' ? 1 : -1; input[a] = true; } // held directions survive load wipes and the continue screen
    if (state === 'load') return;
    if (state === 'pause') { if (e.code === 'Escape' || e.code === 'Enter') resume(); return; }
    if (state === 'clip') { if (e.code === 'Escape' && CLIP.ui && CLIP.ui.st !== 'rec') closeClip(); return; }
    if (state === 'crash') { if (e.code === 'Enter' || a === 'j') crashTo(crash.ph < 2 ? 2 : 3); return; }
    if (e.code === 'KeyC' && (state === 'play' || state === 'win') && CLIP.moment && rt() - CLIP.moment.t < 5.5) { openClip(); return; }
    if (state === 'play' && e.code === 'Escape') { pause(); return; }
    if (state === 'title' && !(e.code === 'Enter' || a === 'j')) return;
    if (state === 'continue') { if (stateT > (li >= 0 && sponsorSave() ? 1.3 : 0.4) && (e.code === 'Escape' || e.code === 'KeyR' || e.code === 'Enter' || a === 'j')) { if (li < 0 && e.code === 'Escape') leaveCustom(); else if (li < 0) resetAttempt(); else restartRun(); } return; }
    if (anyPress()) return;
    if (a === 'j') { input.jPressed = true; input.j = true; }
  };
  const onKeyUp = e => { if (typing(e)) return; const a = KEYS[e.code]; if (a) input[a] = false; };
  addEventListener('keydown', onKeyDown); addEventListener('keyup', onKeyUp);
  for (const ev of ['pointerdown', 'touchstart']) addEventListener(ev, () => unlockAudio(), { passive: true }); // the first touch anywhere (even on the loading cover) starts the sound

  const touches = new Map();
  // Zones follow the drawn pads (left pad 0.06–0.26 s, right pad 0.28–0.48 s, jump pad on the right; s = short screen side):
  // the old 18% split cut the right pad in half, so its left half registered as LEFT and the hero "refused to go back".
  let padK = store.get('bigPads', false) ? 1.25 : 1; // BIG BUTTONS: pads and their touch zones grow together
  const zone = x => { const sc = Math.min(sw, sh); return x < sc * 0.27 * padK ? 'l' : x < sc * 0.5 * padK ? 'r' : x > sw * 0.5 ? 'j' : null; };
  let touchJ = false;
  function syncTouch() { // derives input from the fingers that are down right now (no allocation: runs every frame)
    let l = false, r = false, j = false;
    for (const v of touches.values()) { if (v === 'l') { l = true; lastDir = -1; } else if (v === 'r') { r = true; lastDir = 1; } else if (v === 'j') j = true; }
    if (j && !touchJ) input.jPressed = true; touchJ = j; // a jump press is a new jump finger, never a re-sync
    input.l = l; input.r = r; input.j = j;
  }
  const moveZone = x => (x < Math.min(sw, sh) * 0.27 * padK ? 'l' : 'r'); // a move finger slides between the pads; no dead gap
  cvs.addEventListener('touchstart', e => {
    e.preventDefault(); touchMode = true;
    for (const t of e.changedTouches) {
      if (tap(t.clientX, t.clientY) === 'btn' && state !== 'play' && state !== 'load' && state !== 'dead' && state !== 'win') continue; // a menu button ate this finger
      const z = zone(t.clientX); if (z) touches.set(t.identifier, z); // load wipes and HUD taps still register the thumb on its pad
    }
    syncTouch();
  }, { passive: false });
  cvs.addEventListener('touchmove', e => {
    e.preventDefault();
    if (state === 'editor') { const t0 = e.changedTouches[0]; if (t0) pointerMove(t0.clientX, t0.clientY); return; }
    for (const t of e.changedTouches) { const v = touches.get(t.identifier); if (v === 'l' || v === 'r') touches.set(t.identifier, moveZone(t.clientX)); } // jump stays jump
    syncTouch();
  }, { passive: false });
  const lift = e => { e.preventDefault(); pointerUp(); for (const t of e.changedTouches) touches.delete(t.identifier); syncTouch(); };
  cvs.addEventListener('touchend', lift, { passive: false });
  cvs.addEventListener('touchcancel', lift, { passive: false });
  let mouseDown = false;
  cvs.addEventListener('mousedown', e => { mouseDown = true; tap(e.clientX, e.clientY); });
  cvs.addEventListener('mousemove', e => { if (mouseDown) pointerMove(e.clientX, e.clientY); });
  addEventListener('mouseup', () => { mouseDown = false; pointerUp(); });
  addEventListener('blur', () => { touches.clear(); touchJ = false; input.l = input.r = input.j = false; });

  // shortcut: test hook for test/bot.js level-solver; harmless in release, remove if you want zero globals.
  window.__ti = {
    start: (i, v = -1) => { forcedVariant = v; loadLevel(i); }, step: n => { for (let i = 0; i < n; i++) update(STEP); },
    load: (level, from) => loadCustom(level, from), worldClear: i => { li = i; worldClear(); }, buy: id => buySkin(id, true), get shopModal() { return shopModal; }, openShop: () => { askArt(); state = 'shop'; stateT = 0; }, place: (x, y) => { p.x = x; p.y = y; }, get inverted() { return inverted; }, get audio() { return ac ? ac.state : 'none'; },
    // offline audio check: render sound effects (one at a time, or several at once) and report peak / loudness
    renderSfx: async (names, together = false) => {
      const keep = ac, keepNoise = noiseBuf, out = [];
      const one = async list => {
        const off = new OfflineAudioContext(1, 44100 * 2.5, 44100); ac = off; noiseBuf = null; bus(); ac = keep; // the bus runs (warms up) from t = 0
        off.suspend(0.5).then(() => { ac = off; noiseBuf = null; try { for (const n of list) sfx[n](); } finally { ac = keep; noiseBuf = keepNoise; } off.resume(); }); // sounds start at 0.5 s, like in a running game
        const d = (await off.startRendering()).getChannelData(0); let peak = 0, sum = 0, cnt = 0;
        for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; if (v > 1e-4) { sum += d[i] * d[i]; cnt++; } }
        return { name: list.join('+'), peak: +peak.toFixed(3), rmsDb: cnt ? +(10 * Math.log10(sum / cnt)).toFixed(1) : -999, ms: Math.round(cnt / 44.1) };
      };
      if (together) out.push(await one(names)); else for (const n of names) out.push(await one([n]));
      return out;
    }, get sfxNames() { return Object.keys(sfx); }, get res() { return { scale: resScale, dpr }; }, get grav() { return grav; }, scene: id => playScene(id, toTitle), get narrText() { return narr.text; }, get sceneV() { return scene && { i: scene.i, vd: +(scene.vd || 0).toFixed(2), t: +scene.t.toFixed(2) }; }, get dark() { return darkT; }, get sceneLine() { return scene ? scene.i : -1; }, get sceneId() { return scene && scene.id; }, key: (code, down) => (down ? onKeyDown : onKeyUp)({ code, preventDefault() {} }), render: () => render(), get skins() { return SKINS; }, get texts() { return texts; }, get parts() { return parts; },
    get stateT() { return stateT; }, get lagT() { return lagT; }, get fade() { return fade; },
    variants: i => (LEVELS[i].variants || []).length, get count() { return LEVELS.length; }, get worldSize() { return sizeOf(0); }, worldOf, subOf, sizeOf, startOf,
    get state() { return state; }, get li() { return li; }, get cause() { return lastCause; }, get deaths() { return deaths; }, get variant() { return variantIdx; },
    get shieldT() { return shieldT; }, get hazards() { return hazards; }, perk: PERK, get chasing() { return !!(laser || riser); }, get lockedIn() { return lockT < 0.15; }, get lives() { return lives; }, get lockDeaths() { return lockDeaths; }, get charge() { return { rewind: rwC }; }, get lockOn() { return !!lockedIn(); }, get chaser() { return laser ? { pos: laser.x, delay: laser.delay } : riser ? { pos: riser.y, delay: riser.delay } : null; }, get halo() { return lives > 0; }, get manifest() { return manifest; }, get hazardsFear() { return bullets.some(b => b.fear && clock - b.fear < 0.05) || hazards.some(h => h.fear && clock - h.fear < 0.05); },
    get ach() { return ACH; }, unlock, spice: i => SPICE.concat(SPICE_DAILY)[i](), get chaos() { return chaos; }, set chaos(v) { chaos = v; }, redeem, deal: () => dailyDeal(), endless: () => startEndless(), endlessNext: () => endlessNext(), get endlessRun() { return endless && { ...endless }; }, get tempo() { return tempo(); },
    get spiceAt() { return spiceAt; }, // tests: is a curveball scheduled for this attempt
    winNow: () => win({ x: p.x + p.w / 2, y: p.y }),
    get saves() { return saves; }, useSave, // tests: the sponsor saves of this world run
    kill: reason => die(reason), get cheat() { return cheat; }, get cam() { return { x: camX, y: camY, z: zm }; }, get starUsed() { return starUsed; }, toTitle, // tests: die of a given cause (death animations) // tests: clear the current level from where the hero stands
    endNow: (sting = false) => { state = 'end'; stateT = 0; fade = 1; endBurst = 0; endStamped = false; endAt = sting ? -1 : 0; stingCue = {}; },
    get hero() { return { x: p.x, y: p.y, tx: Math.floor((p.x + p.w / 2) / T), ty: Math.floor((p.y + p.h / 2) / T) }; },
    get clip() { return { frames: CLIP.frames.length, moment: CLIP.moment, ui: CLIP.ui && { st: CLIP.ui.st, size: CLIP.ui.blob ? CLIP.ui.blob.size : 0, type: CLIP.ui.blob ? CLIP.ui.blob.type : '' }, ok: clipOk() }; }, openClip: () => openClip(), shareText: t => shareText(t), levelLink: c => levelLink(c), get crashAt() { return crashAt(); }, openCode: c => openCode(c), get challenge() { return challenge; }, get ties() { return [...once].filter(k => k.startsWith('tie_')); }, pow: k => powStart(k), get powK() { return powK; }, // tests: power-ups get aura() { return aura; }, // tests: CLIP IT and the fake crash
  };

  // ---------- level links ----------
  // A friend's level travels as a link: https://<LINK_HOST>/play/?c=TI1.… opens the app if it is installed (Android App Link,
  // see STORE_COMPLIANCE.md) and otherwise the web build plays it; trustissues://play?c=… always opens the app.
  // LINK_HOST is where the web build is hosted; keep it in sync with linkHost in android/app/build.gradle. Empty = share the code.
  const LINK_HOST = 'playtrustissues.com';
  const levelLink = code => (LINK_HOST ? `https://${LINK_HOST}/play/?c=${encodeURIComponent(code)}` : '');
  let pendingCode = null, booted = false;
  function openCode(code) {
    { const m = /^@(\d+):(\d+)$/.exec(String(code)); if (m) { openChallenge(+m[1], +m[2]); return; } } // ?l= challenge links ride on the same path as level codes
    const run = window.GAUNTLET && window.GAUNTLET.fromCode(code); // ten characters: a trap run
    if (run) { scene = null; loadCustom(run, 'code'); state = 'play'; stateT = 0; return; }
    const CU = window.CUSTOM, c = CU && CU.decode(String(code || '').trim());
    if (!c) { toast('That level link is broken. Ask for a new one.'); return; }
    const level = CU.compile(c); level.rows = c.rows; level.code = String(code).trim(); scene = null; loadCustom(level, 'code'); state = 'play'; stateT = 0;
  }
  function openLink(url) { let c = null; try { const q = new URL(url).searchParams; c = q.get('c'); if (!c && q.get('l') !== null) c = '@' + q.get('l') + ':' + (q.get('d') || 1); } catch (e) { /* not a URL */ } if (!c) return; if (booted) openCode(c); else pendingCode = c; }
  try { const u = new URLSearchParams(location.search), q = u.get('c'); if (q) pendingCode = q; else if (u.get('l') !== null) pendingCode = '@' + u.get('l') + ':' + (u.get('d') || 1); } catch (e) { /* no location */ } // the web build: ?c= in the address
  { const AP = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (AP) { AP.addListener('appUrlOpen', e => openLink(e && e.url)); if (AP.getLaunchUrl) AP.getLaunchUrl().then(r => { if (r && r.url) openLink(r.url); }, () => {}); } } // the app: launched by a link, or a link while running


  // ---------- CLIP IT (v2.46): a death or a comeback leaves the game as a 9:16 video with a challenge link ----------
  // A ring buffer keeps the last 5 s of play as small square frames around the hero (12 fps, 360 px: about 30 MB). After a death or a
  // FINALLY clear a CLIP chip floats under the aura for a few seconds; a tap freezes the game and records those frames, the death sound
  // and the narrator's roast into a vertical video (MediaRecorder), then shares it with a link that opens that exact level as a challenge.
  const rt = () => performance.now() / 1000; // real time: clips play at the speed you saw them, slow-motion included
  const CLIP = { fps: window.Capacitor ? 10 : 12, keep: 5.2, sz: 360, frames: [], free: [], acc: 0, moment: null, ui: null };
  let lastVox = null, challenge = null, finDone = {}; // lastVox: the last voice line { buf, at } (real time); challenge: { li, d } from a ?l= link
  const clipOk = () => typeof MediaRecorder !== 'undefined' && !!cvs.captureStream && !window.__tiBot;
  function clipGrab(dt) {
    if (!(state === 'play' || state === 'dead' || state === 'win') || !clipOk()) return;
    if ((CLIP.acc += dt) < 1 / CLIP.fps) return; CLIP.acc = 0;
    let c = CLIP.free.pop(); if (!c) { c = document.createElement('canvas'); c.width = c.height = CLIP.sz; }
    const s = Math.min(cvs.width, cvs.height), hx = (p.x + p.w / 2 - camX) * zm * k + ox, x0 = clamp(hx - s / 2, 0, cvs.width - s);
    c.getContext('2d').drawImage(cvs, x0, (cvs.height - s) / 2, s, s, 0, 0, CLIP.sz, CLIP.sz);
    CLIP.frames.push({ c, t: rt() });
    while (CLIP.frames.length && rt() - CLIP.frames[0].t > CLIP.keep) CLIP.free.push(CLIP.frames.shift().c);
  }
  function clipMoment(kind, n) { // what the next clip is about: 'death', 'win' (FINALLY) or 'chal' (a challenge beaten)
    if (!clipOk()) return; CLIP.moment = { kind, t: rt(), n, li, w: li >= 0 ? worldOf(li) : -1, line: '', dk: deathFx ? deathFx.kind : '', code: li < 0 && custom && custom.code ? custom.code : '', d: challenge ? challenge.d : 0 };
  }
  const clipLink = m => (m.li >= 0 ? `https://${LINK_HOST}/play/?l=${m.li}&d=${m.n}` : m.code ? levelLink(m.code) : `https://${LINK_HOST}/play/`);
  const clipText = m => (m.kind === 'chal' ? `beat your level in ${m.n}. you needed ${m.d}. 💀 run it back: ${clipLink(m)}` : m.kind === 'win' ? `FINALLY. ${m.n} attempts on one level 😭 your turn: ${clipLink(m)}` : `this level cooked me ${m.n} time${m.n === 1 ? "" : "s"} 💀 bet you can't beat it: ${clipLink(m)}`);
  function drawClipChip() { // the CLIP chip: a few seconds after a death or a FINALLY, under the aura
    const m = CLIP.moment; if (!m || CLIP.ui || !(state === 'play' || state === 'win') || m.kind === 'chal') return;
    const age = rt() - m.t; if (age < 0.5 || age > 5.5) return;
    const x = W - 206, y = 82, w = 160, h = 46, pu = 1 + 0.05 * Math.sin(clock * 10);
    ctx.save(); ctx.globalAlpha = Math.min(1, (5.5 - age) * 2); ctx.translate(x + w / 2, y + h / 2); ctx.scale(pu, pu);
    rr(ctx, -w / 2, -h / 2, w, h, 23); ctx.fillStyle = '#ff2e63'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.font = `900 19px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('🎬 CLIP IT', 0, 1); ctx.restore();
    hits.push({ x: x - 10, y: y - 10, w: w + 20, h: h + 20, fn: openClip });
  }
  function openClip() {
    const m = CLIP.moment; if (!m || CLIP.ui) return;
    const fr = CLIP.frames.filter(f => f.t >= m.t - 4.2 && f.t <= m.t + 0.9);
    if (fr.length < 6 && m.kind !== 'chal') { toast('nothing to clip yet.'); return; }
    CLIP.ui = { back: state, backT: stateT, st: 'rec', fr, out: null, blob: null, t0: rt(), m }; state = 'clip'; input.l = input.r = input.j = false;
    recordClip(CLIP.ui);
  }
  function closeClip() {
    const ui = CLIP.ui; if (!ui) return; CLIP.ui = null; if (ui.rec && ui.rec.state === 'recording') try { ui.rec.stop(); } catch (e) { /* done anyway */ }
    if (ui.back === 'chal') { challenge = null; practice = false; state = 'title'; stateT = 0; return; }
    state = ui.back; stateT = ui.backT; CLIP.moment = null; last = performance.now();
  }
  function recordClip(ui, noMp4) {
    const m = ui.m, out = ui.out || document.createElement('canvas'); out.width = 720; out.height = 1280; ui.out = out;
    const f0 = ui.fr.length ? ui.fr[0].t : m.t, dOff = m.t - f0, fDur = ui.fr.length ? ui.fr[ui.fr.length - 1].t - f0 : 0;
    let dest = null; const stream = out.captureStream(30);
    try { if (ac && ac.state === 'running' && sndMode !== 'off') { dest = ac.createMediaStreamDestination(); stream.addTrack(dest.stream.getAudioTracks()[0]); } } catch (e) { dest = null; } // a suspended context gives a silent track the recorder waits on for ever: no sound, no audio track
    const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].filter(t => !noMp4 || !t.includes('mp4')).find(t => MediaRecorder.isTypeSupported(t)) || '';
    let rec; try { rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 4000000 } : {}); } catch (e) { ui.st = 'fail'; return; }
    const parts = []; rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    rec.onstop = () => { if (CLIP.ui !== ui) return; ui.blob = new Blob(parts, { type: (rec.mimeType || type || 'video/webm').split(';')[0] }); if (!ui.blob.size && !noMp4 && type.includes('mp4')) { ui.st = 'rec'; ui.blob = null; recordClip(ui, true); return; } ui.st = ui.blob.size ? 'done' : 'fail'; }; // a browser that claims mp4 but writes nothing: once more as webm
    const play = (buf, at, vol) => { if (!buf || !dest) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(dest); if (sndMode !== 'off') g.connect(bus()); s.start(ac.currentTime + Math.max(0, at)); };
    const one = k => (sbuf[k] && sbuf[k][0]) || null, vox = lastVox && lastVox.at > m.t - 0.4 && lastVox.at < m.t + 3 ? lastVox : null;
    if (m.kind === 'death') play(one('d_' + m.dk), dOff, 0.5); else { play(one('s_cheer'), dOff, 0.45); play(one('s_airhorn'), dOff + 0.2, 0.15); }
    if (vox) play(vox.buf, dOff + (vox.at - m.t), 0.75);
    ui.hold = Math.max(fDur, vox ? dOff + (vox.at - m.t) + vox.buf.duration : 0) + 0.5; ui.total = ui.hold + 1.8; ui.f0 = f0; ui.rec = rec;
    rec.start(250); ui.t0 = rt();
  }
  function clipLines(o, text, maxW) { const lines = []; let l = ''; for (const wd of String(text).split(' ')) { const t = l ? l + ' ' + wd : wd; if (o.measureText(t).width > maxW && l) { lines.push(l); l = wd; } else l = t; } if (l) lines.push(l); return lines; }
  function clipWrap(o, text, x, y, maxW, lh, maxL) { const lines = clipLines(o, text, maxW).slice(0, maxL); lines.forEach((s, i) => o.fillText(s, x, y + i * lh)); return lines.length; }
  function drawClipFrame(ui, e) { // one frame of the vertical video, e seconds in
    const o = ui.out.getContext('2d'), m = ui.m, W2 = 720;
    const g = o.createLinearGradient(0, 0, 0, 1280); g.addColorStop(0, '#120a24'); g.addColorStop(1, '#05060b'); o.fillStyle = g; o.fillRect(0, 0, W2, 1280);
    o.textAlign = 'center'; o.textBaseline = 'middle';
    if (e > ui.hold) { // the end card
      o.font = `400 120px ${DISPLAY}`; o.fillStyle = '#f2c400'; o.fillText('YOUR TURN.', W2 / 2, 470);
      o.font = `800 40px ${FONT}`; o.fillStyle = '#f4f1ea'; clipWrap(o, m.kind === 'death' ? `this level cooked me ${m.n} time${m.n === 1 ? "" : "s"}.` : m.kind === 'chal' ? `beat it in ${m.n}. they needed ${m.d}.` : `it took me ${m.n} tries.`, W2 / 2, 590, 620, 50, 3);
      o.font = `italic 700 34px ${FONT}`; o.fillStyle = 'rgba(244,241,234,0.75)'; o.fillText('the narrator lies. the floor lies.', W2 / 2, 760);
      rr(o, 110, 860, 500, 92, 46); o.fillStyle = '#ff2e63'; o.fill(); o.font = `900 40px ${FONT}`; o.fillStyle = '#fff'; o.fillText('playtrustissues.com', W2 / 2, 907);
      o.font = `800 30px ${FONT}`; o.fillStyle = 'rgba(244,241,234,0.6)'; o.fillText('TRUST ISSUES · free · link in the caption', W2 / 2, 1010);
      return;
    }
    // header: the stream bar
    rr(o, 40, 44, 104, 44, 10); o.fillStyle = '#e0312f'; o.fill(); o.font = `900 26px ${FONT}`; o.fillStyle = '#fff'; o.fillText('● LIVE', 92, 67);
    o.textAlign = 'left'; o.font = `800 28px ${FONT}`; o.fillStyle = 'rgba(244,241,234,0.85)'; o.fillText('lowkey_narr8r · TRUST ISSUES', 164, 67); o.textAlign = 'center';
    // the caption: what he said (or FINALLY)
    const cap = m.kind === 'death' ? (m.line || 'skill issue.') : m.kind === 'chal' ? `CHALLENGE BEATEN. ${m.n} vs ${m.d}.` : 'FINALLY.';
    o.font = `900 ${cap.length > 60 ? 38 : 46}px ${FONT}`; o.fillStyle = m.kind === 'death' ? '#fff' : '#f2c400'; const nl = Math.min(4, clipLines(o, cap, 640).length); clipWrap(o, cap, W2 / 2, 215 - (nl - 1) * 26, 640, 52, 4);
    // the footage
    let f = ui.fr[0]; for (const q of ui.fr) if (q.t - ui.f0 <= e) f = q;
    if (f) o.drawImage(f.c, 0, 340, W2, W2); else { o.fillStyle = '#000'; o.fillRect(0, 340, W2, W2); }
    o.strokeStyle = '#ff2e63'; o.lineWidth = 6; o.strokeRect(3, 340, W2 - 6, W2);
    // footer: the count
    o.font = `400 92px ${DISPLAY}`; o.fillStyle = m.kind === 'death' ? '#ff4d6d' : '#f2c400'; o.fillText(m.kind === 'death' ? `ATTEMPT #${m.n}` : `${m.n} ATTEMPTS`, W2 / 2, 1135);
    o.font = `800 30px ${FONT}`; o.fillStyle = 'rgba(244,241,234,0.7)'; o.fillText(m.li >= 0 ? `WORLD ${m.w + 1} · LEVEL ${subOf(m.li) + 1} · can you beat it?` : 'can you beat it?', W2 / 2, 1215);
  }
  function updateClip() {
    const ui = CLIP.ui; if (!ui) { state = 'play'; return; }
    if (ui.st !== 'rec' || !ui.rec) return;
    const e = rt() - ui.t0; drawClipFrame(ui, e);
    if (e > ui.total && ui.rec.state === 'recording') { ui.st = 'wrap'; try { ui.rec.stop(); } catch (er) { ui.st = 'fail'; } }
  }
  function shareClip(ui) {
    const m = ui.m, text = clipText(m); if (!ui.blob) { shareText(text); return; }
    const ext = ui.blob.type.includes('mp4') ? 'mp4' : 'webm', name = 'trust-issues-clip.' + ext, C = window.Capacitor, P = C && C.isNativePlatform && C.isNativePlatform() ? C.Plugins : null;
    if (P && P.Filesystem && P.Share) { // the app: Android's WebView cannot share files itself, so the video goes through the cache folder
      const r = new FileReader(); r.onerror = () => shareText(text); r.onload = () => P.Filesystem.writeFile({ path: name, data: String(r.result).split(',')[1], directory: 'CACHE' }).then(f => P.Share.share({ text, files: [f.uri], dialogTitle: 'Post your clip' }).catch(() => {}), () => shareText(text)); r.readAsDataURL(ui.blob); return;
    }
    const f = new File([ui.blob], name, { type: ui.blob.type });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], text }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(ui.blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); // desktop: download it
    shareText(text, 'Clip saved. The challenge link is copied: paste it in the caption.');
  }
  function drawClipUI() { // the game frozen behind; the video on the left as it is made; buttons on the right
    const ui = CLIP.ui; if (!ui) return; const m = ui.m;
    ctx.fillStyle = 'rgba(5,6,11,0.82)'; ctx.fillRect(0, 0, W, H);
    const ph = 600, pw = ph * 720 / 1280, px = W / 2 - pw - 40, py = 60;
    if (ui.out) ctx.drawImage(ui.out, px, py, pw, ph); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.strokeRect(px, py, pw, ph);
    const tx = W / 2 + 20; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    if (m.kind === 'chal') { ctx.font = `400 64px ${DISPLAY}`; ctx.fillStyle = '#f2c400'; ctx.fillText('CHALLENGE BEATEN', tx, 150); ctx.font = `800 24px ${FONT}`; ctx.fillStyle = '#f4f1ea'; ctx.fillText(`you: ${m.n} attempts · them: ${m.d}`, tx, 200); }
    else { ctx.font = `400 64px ${DISPLAY}`; ctx.fillStyle = '#ff2e63'; ctx.fillText(ui.st === 'rec' || ui.st === 'wrap' ? 'COOKING YOUR CLIP…' : ui.st === 'fail' ? 'NO VIDEO ON THIS PHONE' : 'CLIP READY', tx, 150); }
    if (ui.st === 'rec' || ui.st === 'wrap') { const u = clamp((rt() - ui.t0) / (ui.total || 1), 0, 1); rr(ctx, tx, 250, 420, 14, 7); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); rr(ctx, tx, 250, 420 * u, 14, 7); ctx.fillStyle = '#ff2e63'; ctx.fill(); ctx.font = `700 18px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.7)'; ctx.fillText('the game is paused. nothing can kill you here.', tx, 300); }
    else {
      ctx.font = `700 19px ${FONT}`; ctx.fillStyle = 'rgba(244,241,234,0.8)'; ctx.fillText(ui.st === 'fail' ? 'sharing the challenge link instead.' : 'post it. the link opens this exact level for them.', tx, 260);
      button(tx, 320, 420, 70, ui.st === 'fail' ? 'SHARE THE LINK' : m.kind === 'chal' ? 'CLIP IT · SEND IT BACK' : 'POST CLIP', () => shareClip(ui), true);
      button(tx, 410, 420, 60, m.kind === 'chal' ? 'PLAY THE REAL GAME' : 'BACK TO THE LEVEL', closeClip, false);
    }
  }
  // a challenge link: https://<host>/play/?l=<level>&d=<their attempts> opens that level as a one-off; deaths are free; beating it offers a clip back
  function openChallenge(l, d) {
    if (!(l >= 0 && l < LEVELS.length)) { toast('That challenge link is broken. Ask for a new one.'); return; }
    challenge = { li: l, d: Math.max(1, d | 0) }; scene = null; practice = true; forcedVariant = -1; runSeed = 1 + Math.floor(Math.random() * 1e9); unlockAudio(); loadLevel(l);
  }
  function challengeWon() { // you beat the level from the link: the score, and a clip to send back
    const you = levelDeaths + 1; sfx.win(); flash = 0.8; flashCol = '255,255,255'; say(you <= challenge.d ? 'you beat their number. that is so disrespectful. i love it.' : 'cleared. it took you longer than them. we do not talk about it.');
    clipMoment('chal', you); if (CLIP.moment) openClip(); if (CLIP.ui) { CLIP.ui.back = 'chal'; return; } { toast(`CHALLENGE BEATEN · you ${you} · them ${challenge.d}`); challenge = null; practice = false; state = 'title'; stateT = 0; return; }
  }

  // ---------- the fake crash (v2.46, World 3, once per save): the game "stops responding", you land on a fake phone home screen at
  // 2 AM, and the narrator texts you back in. Time is frozen the whole way; you come back exactly where you were. ----------
  let crash = null;
  const crashAt = () => startOf(2) + sizeOf(2) - 5;
  function maybeCrash() {
    if (crash || window.__tiBot || state !== 'play' || li !== crashAt() || practice || challenge || cheat.level || (L && L.tower) || !p.onGround || p.x < LW * 0.4 || store.get('fakecrash', false)) return;
    store.set('fakecrash', true); const snap = document.createElement('canvas'); snap.width = cvs.width; snap.height = cvs.height; snap.getContext('2d').drawImage(cvs, 0, 0);
    crash = { t0: rt(), ph: 0, snap, back: stateT, notif: 0 }; state = 'crash'; input.l = input.r = input.j = false; if (!sample('s_crt', 0.45)) sfx.whoosh(); buzz(80);
  }
  function crashTo(ph) { crash.ph = ph; crash.at = rt(); if (ph === 2) crash.notif = rt() + 1.3; }
  function updateCrash() {
    const e = rt() - crash.t0, u = rt() - (crash.at || crash.t0);
    if (crash.ph === 0 && e > 0.55) crashTo(1);
    else if (crash.ph === 1 && u > 4.5) crashTo(2);
    else if (crash.ph === 2 && crash.notif && rt() > crash.notif && !crash.dinged) { crash.dinged = 1; if (!sample('ding', 0.6)) sfx.pop(); buzz(30); }
    else if (crash.ph === 3 && u > 0.45) { // back in
      state = 'play'; stateT = crash.back; crash = null; last = performance.now(); flash = 0.6; flashCol = '255,255,255';
      say(lang === 'in' ? 'tu sach mein wapas aa gaya?? respect. crash fake tha. meri respect bhi fake hai.' : lang === 'uk' ? 'you actually came back?? respect, mate. the crash was fake. so is my respect.' : 'you actually came back?? respect. the crash was fake. my respect is also fake.');
      narr.hidden = false; narr.restoreAt = clock + 4; talkAt = clock; mood('laugh', 3); chatSay(['HE CAME BACK 😭😭', 'i thought my phone died 💀', 'BRO I CLOSED THE APP FOR REAL', 'the fake crash got me ngl']);
    }
  }
  function drawCrash() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); const cw = cvs.width, ch = cvs.height, s = ch / 720, e = rt() - crash.t0;
    const btn = (x, y, w, h, fn) => hits.push({ x: (x - ox) / k, y: (y - oy) / k, w: w / k, h: h / k, fn }); // device box -> a tap target
    if (crash.ph <= 1) { // the frozen frame, torn, then the dialog over it
      ctx.drawImage(crash.snap, 0, 0);
      if (crash.ph === 0) for (let i = 0; i < 7; i++) { const y = Math.random() * ch, hh = (10 + Math.random() * 60) * s; ctx.drawImage(crash.snap, 0, y, cw, hh, (Math.random() - 0.5) * 60 * s, y, cw, hh); }
      ctx.fillStyle = `rgba(0,0,0,${crash.ph === 0 ? Math.min(0.4, e) : 0.55})`; ctx.fillRect(0, 0, cw, ch);
      if (crash.ph === 1) {
        const w = 560 * s, h = 230 * s, x = (cw - w) / 2, y = (ch - h) / 2; rr(ctx, x, y, w, h, 22 * s); ctx.fillStyle = '#2b2d33'; ctx.fill();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e9e9ee'; ctx.font = `600 ${26 * s}px Roboto, "Segoe UI", sans-serif`; ctx.fillText("Trust Issues isn't responding", x + 34 * s, y + 60 * s);
        ctx.fillStyle = '#a8f0e8'; ctx.font = `500 ${22 * s}px Roboto, "Segoe UI", sans-serif`;
        const wait = crash.waited && rt() - crash.waited < 1.2; ctx.fillText(wait ? 'waiting will not help.' : 'Close app', x + 34 * s, y + 130 * s); if (!wait) ctx.fillText('Wait', x + 34 * s, y + 185 * s);
        btn(x, y + 100 * s, w, 60 * s, () => crashTo(2)); btn(x, y + 160 * s, w, 60 * s, () => { crash.waited = rt(); setTimeout(() => { if (crash && crash.ph === 1) crashTo(2); }, 900); });
      }
      return;
    }
    // the phone's home screen, 2 AM
    const g = ctx.createLinearGradient(0, 0, cw, ch); g.addColorStop(0, '#24164a'); g.addColorStop(0.55, '#0e2a4a'); g.addColorStop(1, '#09101e'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = `600 ${20 * s}px Roboto, "Segoe UI", sans-serif`;
    ctx.textAlign = 'left'; ctx.fillText('2:14', 30 * s, 26 * s); ctx.textAlign = 'right'; ctx.fillText('📶 24/7 STORE WiFi   🔋 3%', cw - 30 * s, 26 * s);
    ctx.textAlign = 'left'; ctx.font = `200 ${150 * s}px Roboto, "Segoe UI", sans-serif`; ctx.fillText('2:14', 70 * s, 250 * s);
    ctx.font = `500 ${26 * s}px Roboto, "Segoe UI", sans-serif`; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText('Tuesday · go to sleep, unc', 78 * s, 350 * s);
    const cur = lang === 'in' ? '₹' : lang === 'uk' ? '£' : '$';
    const apps = [['Messages', '#3ddc84', '💬'], ['Camera', '#5c6bc0', '📷'], ['Crypto ▼94%', '#e53935', '📉'], [`Bank · ${cur}0`, '#1e88e5', '🏦'], ['Gym (never)', '#8d6e63', '🏋️'], ['Mom · 3 missed', '#ec407a', '📞'], ['Settings', '#607d8b', '⚙️'], ['Trust Issues', '#f2c400', '😈']];
    const gx = cw * 0.55, gy = 150 * s, cell = 150 * s;
    apps.forEach(([name, col, ic], i) => {
      const x = gx + (i % 4) * cell, y = gy + Math.floor(i / 4) * (cell + 40 * s), sz = 92 * s, bob = name === 'Trust Issues' && crash.ph === 2 ? Math.sin(rt() * 6) * 4 * s : 0;
      rr(ctx, x, y + bob, sz, sz, 24 * s); ctx.fillStyle = col; ctx.fill(); ctx.font = `${46 * s}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(ic, x + sz / 2, y + sz / 2 + bob);
      ctx.font = `500 ${17 * s}px Roboto, "Segoe UI", sans-serif`; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillText(name, x + sz / 2, y + sz + 22 * s);
      if (name === 'Trust Issues') btn(x - 10 * s, y - 10 * s, sz + 20 * s, sz + 50 * s, () => crashTo(3));
    });
    if (crash.notif && rt() > crash.notif) { // the narrator texts you back in
      const u = EASE_OUT(clamp((rt() - crash.notif) / 0.35, 0, 1)), w = 760 * s, h = 120 * s, x = (cw - w) / 2, y = -h + u * (h + 40 * s);
      rr(ctx, x, y, w, h, 26 * s); ctx.fillStyle = 'rgba(245,245,250,0.97)'; ctx.fill();
      rr(ctx, x + 22 * s, y + 22 * s, 42 * s, 42 * s, 10 * s); ctx.fillStyle = '#f2c400'; ctx.fill(); ctx.font = `${26 * s}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#111'; ctx.fillText('😈', x + 43 * s, y + 44 * s);
      ctx.textAlign = 'left'; ctx.fillStyle = '#555'; ctx.font = `500 ${17 * s}px Roboto, "Segoe UI", sans-serif`; ctx.fillText('Trust Issues · now', x + 78 * s, y + 36 * s);
      ctx.fillStyle = '#111'; ctx.font = `700 ${21 * s}px Roboto, "Segoe UI", sans-serif`; ctx.fillText('lowkey_narr8r', x + 78 * s, y + 66 * s);
      ctx.font = `500 ${20 * s}px Roboto, "Segoe UI", sans-serif`; ctx.fillText(lang === 'in' ? 'jk bhai 😭 wapas aa ja. tu toh accha khel raha tha 🥰' : lang === 'uk' ? 'jk mate 😭 get back in. you were doing so well 🥰' : 'jk 😭 get back in. you were doing so well 🥰', x + 78 * s, y + 96 * s);
      btn(x, y, w, h, () => crashTo(3));
    }
    if (crash.ph === 3) { ctx.fillStyle = `rgba(7,2,26,${clamp((rt() - crash.at) / 0.4, 0, 1)})`; ctx.fillRect(0, 0, cw, ch); }
  }

  // ---------- main loop ----------
  saverMode = store.get('saver', 'auto'); if (saverMode === 'off') saverMode = 'max'; if (!FPS_CHIP[saverMode]) saverMode = 'auto'; // 'off' was v2.30's always-smooth
  if (store.get('viewVer', 0) < 1) { store.set('viewVer', 1); store.set('cam', 'close'); saverMode = 'auto'; store.set('saver', saverMode); } // soft reset: camera and frame-rate picks from the test builds go back to the defaults, once
  camMode = 'close'; resScale = 1; try { localStorage.removeItem('ti_resScale'); } catch (e) { /* storage off: every session starts sharp, and the low scale v2.35 saved is dropped */ } resize(); watchBattery(); // 1st person is retired: side and 3rd person only
  // boot cover (index.html): stays until the fonts are in (max 2.5 s) so the title never flashes in a fallback font
  (() => {
    const boot = document.getElementById && document.getElementById('boot'); if (!boot || !boot.querySelector) return; // real page only (the headless tests have a stub DOM)
    for (const n of PROP_ART) painted(n); // v2.59: props load with the boot bar, not the first time a trap draws them
    const bar = boot.querySelector('.bar i'), t0 = performance.now(), imgs = Object.values(TEX);
    let fontsIn = false, gone = false; if (bar) { bar.style.animation = 'none'; bar.style.transform = 'none'; bar.style.transition = 'width .25s ease-out'; bar.style.width = '6%'; }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fontsIn = true; }); else fontsIn = true;
    const go = () => { if (gone) return; gone = true; if (bar) bar.style.width = '100%'; setTimeout(() => requestAnimationFrame(() => { boot.classList.add('done'); booted = true; if (pendingCode) { const c = pendingCode; pendingCode = null; titleIn = clock; openCode(c); } else if (!store.get('setup', false)) { state = 'setup'; stateT = 0; try { if (window.ONLINE && ONLINE.shouldWelcome()) ONLINE.open('welcome'); } catch (e) { /* online layer missing: play on */ } } else if (!store.get('seen_intro', false)) playScene('intro', introDone); else titleIn = clock; setTimeout(() => boot.remove(), 450); }), 220); }; // the opening starts as the cover fades
    const tick = () => {
      if (gone) return;
      const done = imgs.filter(im => im.complete).length + (fontsIn ? 3 : 0), pct = Math.round(6 + 94 * done / (imgs.length + 3)), t = performance.now() - t0;
      if (bar) bar.style.width = pct + '%';
      const tag = document.getElementById('boottag'); if (tag) tag.textContent = `● LIVE IN ${pct < 40 ? 3 : pct < 80 ? 2 : 1}…`; // countdown follows the real progress
      if ((pct >= 100 && t > 900) || t > 4000) go(); else setTimeout(tick, 90);
    };
    tick();
  })();
  addEventListener('resize', resize);
  claimDaily();
  if (window.ONLINE) try { ONLINE.ready(); } catch (e) { /* offline play never waits on the server */ }
  if (MONEY()) { MONEY().onGrant = grantSku; MONEY().init({ release: RELEASE }).catch(() => {}); } // consent first, then ads and the store
  const planPokes = () => { if (!window.NOTIFY || !NOTIFY.on) return; const k = WORLDS.findIndex((_, i) => !cleared.includes('w' + i)), w = k < 0 ? WORLDS.length - 1 : k, wd = wDeaths[w] || 0; NOTIFY.plan({ lang: lang === 'in' ? 'in' : lang === 'uk' ? 'uk' : 'en', w: w + 1, wd, d: deaths, left: WORLDS.filter((_, i) => !cleared.includes('w' + i)).length, cleared: cleared.some(c => /^w\d/.test(c)), joker: wd > 40 || Object.values(store.get('grades', {})).includes('J'), allDone: k < 0 }); }; // the phone's reminders (notify.js)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { claimDaily(); if (window.NOTIFY) NOTIFY.clear(); if (hidden) { hidden = false; last = performance.now(); acc = 0; requestAnimationFrame(frame); } try { if (ac && ac.state === 'suspended' && !held && sndMode !== 'off') ac.resume(); } catch (e) {} } else { hidden = true; planPokes(); if (state === 'play') pause(); try { if (ac) ac.suspend(); } catch (e) {} } }); // backgrounded: no frames, no audio thread
  let last = performance.now(), acc = 0, renderAlpha = 1, slowT = 0, hitStop = 0; // slowT: GOAT halo save slow-mo; hitStop: the freeze frame on a death
  let hidden = false, lastRaf = performance.now(), rafEma = 16.7;
  function frame(now) {
    if (hidden) return; // resumed by visibilitychange
    const menu = (state === 'title' || state === 'shop' || state === 'trophies' || state === 'end' || state === 'guide' || state === 'practice' || state === 'pause' || state === 'continue' || state === 'worldclear') && !loginCard;
    const raw = now - lastRaf; lastRaf = now; if (raw > 2 && raw < 50) rafEma += (raw - rafEma) * 0.05; // the display's real refresh interval
    const still = state === 'pause' || (state === 'trophies' && !trophyPick) || (state === 'continue' && stateT > 1.5), want = still ? 66 : saverOn() ? (menu ? 50 : 33.3) : menu ? 33.3 : saverMode === '60' ? 16 : 0, n = Math.max(1, Math.round(want / rafEma)), gap = (n - 0.5) * rafEma; // a whole number of refreshes per frame: even pacing, no judder
    if (now - last < gap) { requestAnimationFrame(frame); return; } // menus at half rate: fewer wake-ups on the GPU
    perfSample(now - last); if (state === 'play') fdEma += (now - last - fdEma) * 0.05; // the frame rate you are actually getting, for the settings row
    let dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (hitStop > 0) { hitStop -= dt; dt = 0; } // impact freeze, then the slow-mo
    if (state === 'dead' && stateT < (soClose ? 0.55 : 0.3)) dt *= soClose ? 0.3 : 0.35; // slow-motion death: the clip moment (longer when you were this close)
    if (slowT > 0) { slowT -= dt; dt *= 0.4; }
    if (powK === 'phone' && state === 'play') dt *= 0.55; // the phone on 1%: slow motion (the timer runs on game time, so it lasts longer for real) // GOAT moment after a halo save
    if (bossKO && state === 'win' && clock - bossKO > 0.25 && clock - bossKO < 1.5) dt *= 0.45; // the knockout plays in slow motion
    acc += dt;
    if (touchMode && touches.size) syncTouch(); // a held finger survives pauses, scenes and load wipes without a re-press
    if (portrait()) acc = 0; // paused behind the "rotate your phone" overlay
    try { while (acc >= STEP) { update(STEP); acc -= STEP; } } catch (e) { acc = 0; console.error(e); } // a bad tick must never freeze the game
    renderAlpha = clamp(acc / STEP, 0, 1); // where between the last two sim steps this frame falls (smooth on 90/144 Hz screens)
    // fake lag: the sim keeps running, the picture freezes
    try {
      if (lagT > 0) { lagT -= dt; if (!lagShown) { render(); drawLag(); lagShown = true; } }
      else { const cx = camX, cy = camY, z = zm; camX = lerp(camPX, camX, renderAlpha); camY = lerp(camPY, camY, renderAlpha); zm = lerp(zmP, zm, renderAlpha); render(); clipGrab(Math.min(0.1, raw / 1000)); camX = cx; camY = cy; zm = z; } // the camera between sim steps: smooth scrolling at any refresh rate
    } catch (e) { console.error(e); } // a bad frame must never kill the loop
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
