(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const garden = $("garden"), music = $("music"), sound = $("sound"), replay = $("replay");
  const rose = $("touchRose"), envelope = $("openLetter");
  const scenes = [...document.querySelectorAll(".scene")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const messages = {
    welcome: "Коледна изненада. Открий вълшебството.",
    walk: "Сред хилядите коледни светлини има една, запалена специално за теб.",
    bud: "Докосни розата, за да разцъфне.",
    bloom: "Розата разцъфна. Хриси.",
    message: "Отвори тайното писмо.",
    final: "Честит имен ден, Хриси!"
  };
  let scene = "welcome", run = 0, timers = [], musicOn = true, started = false, fade = 0, autoEnded = false;
  let snow, magic, width = 0, height = 0, flakes = [], sparks = [], nameParticles = [], nameStart = 0;
  let previous = performance.now();

  function after(fn, ms) {
    const currentRun = run;
    timers.push(setTimeout(() => { if (currentRun === run) fn(); }, ms));
  }
  function show(id) {
    scene = id;
    garden.dataset.scene = id;
    scenes.forEach(s => {
      const current = s.id === id;
      s.classList.toggle("active", current);
      s.setAttribute("aria-hidden", current ? "false" : "true");
      s.inert = !current;
    });
    rose.disabled = id !== "bud";
    envelope.disabled = id !== "message";
    replay.hidden = id === "welcome";
    $("announcement").textContent = messages[id] || "";
  }
  function volume(value) { try { music.volume = value; } catch (_) {} }
  function soundDisplay() {
    sound.textContent = musicOn ? "♫ Музика" : "♪ Без звук";
    sound.setAttribute("aria-label", musicOn ? "Музика включена. Натисни за изключване." : "Музика изключена. Натисни за включване.");
    sound.setAttribute("aria-pressed", String(musicOn));
  }
  function play() {
    if (!musicOn) return;
    cancelAnimationFrame(fade);
    volume(.75);
    const promise = music.play();
    if (promise && promise.catch) promise.catch(() => { musicOn = false; soundDisplay(); });
  }
  function fadeMusic() {
    if (!musicOn || music.paused) return;
    const began = performance.now(), initial = music.volume;
    const currentRun = run;
    function frame(t) {
      if (currentRun !== run || !musicOn) return;
      const progress = Math.min(1, (t - began) / 5200);
      volume(initial * (1 - progress));
      if (progress < 1) fade = requestAnimationFrame(frame);
      else {
        music.pause();
        volume(.75);
        musicOn = false;
        autoEnded = true;
        soundDisplay();
      }
    }
    fade = requestAnimationFrame(frame);
  }
  sound.addEventListener("click", () => {
    musicOn = !musicOn;
    autoEnded = false;
    soundDisplay();
    if (musicOn) play(); else { cancelAnimationFrame(fade); music.pause(); }
  });

  function begin() {
    if (started) return;
    started = true;
    play(); // A direct tap permits audio playback in mobile browsers.
    show("walk");
    after(() => show("bud"), reduced ? 1800 : 5100);
  }
  $("start").addEventListener("click", begin);

  rose.addEventListener("click", () => {
    if (scene !== "bud") return;
    const rect = rose.getBoundingClientRect(), parent = garden.getBoundingClientRect();
    burst(rect.left - parent.left + rect.width * .5, rect.top - parent.top + rect.height * .25, reduced ? 20 : 100, false);
    show("bloom");
    if (!reduced) after(formName, 230);
    after(() => show("message"), reduced ? 2200 : 5700);
  });

  envelope.addEventListener("click", () => {
    if (scene !== "message" || envelope.classList.contains("open")) return;
    envelope.classList.add("open");
    envelope.disabled = true;
    const rect = envelope.getBoundingClientRect(), parent = garden.getBoundingClientRect();
    burst(rect.left - parent.left + rect.width / 2, rect.top - parent.top + rect.height * .21, reduced ? 18 : 95, true);
    after(() => {
      show("final");
      $("final").scrollTop = 0;
      after(fadeMusic, 15000);
    }, reduced ? 300 : 2150);
  });

  replay.addEventListener("click", () => {
    run++;
    timers.forEach(clearTimeout);
    timers = [];
    cancelAnimationFrame(fade);
    sparks = []; nameParticles = []; nameStart = 0;
    envelope.classList.remove("open");
    music.pause(); music.currentTime = 0; volume(.75);
    // Keep an explicit mute preference; returning to the intro avoids an accidental jump.
    if (autoEnded) { musicOn = true; autoEnded = false; soundDisplay(); }
    started = false;
    show("welcome");
  });

  function fit(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.8);
    const rect = garden.getBoundingClientRect();
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }
  function resize() {
    const rect = garden.getBoundingClientRect();
    width = rect.width; height = rect.height;
    snow = fit($("snow")); magic = fit($("magic"));
    const count = reduced ? 20 : Math.min(100, Math.max(38, Math.floor(width * height / 5500)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: .65 + Math.random() * 1.9, a: .2 + Math.random() * .57,
      speed: 13 + Math.random() * 32, phase: Math.random() * 6.28
    }));
    if (scene === "bloom" && nameStart) {
      nameParticles = [];
      nameStart = 0;
    }
  }
  window.addEventListener("resize", resize, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize, { passive: true });
  resize();

  function burst(x, y, count, hearts) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 16 + Math.random() * 165;
      sparks.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 35,
        life: 1.4 + Math.random() * 2.3, r: 1 + Math.random() * 2.9,
        heart: hearts && i % 8 === 0, rotation: Math.random() * 4 - 2
      });
    }
  }
  function formName() {
    if (scene !== "bloom") return;
    const elem = $("name"), er = elem.getBoundingClientRect(), gr = garden.getBoundingClientRect();
    const computed = getComputedStyle(elem);
    const stencil = document.createElement("canvas");
    stencil.width = Math.ceil(er.width);
    stencil.height = Math.ceil(er.height);
    if (!stencil.width || !stencil.height) return;
    const ctx = stencil.getContext("2d", { willReadFrequently: true });
    ctx.font = computed.fontStyle + " " + computed.fontWeight + " " + computed.fontSize + " " + computed.fontFamily;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("Хриси", stencil.width / 2, stencil.height / 2);
    const pixels = ctx.getImageData(0, 0, stencil.width, stencil.height).data;
    const hop = Math.max(3, Math.round(stencil.width / 90));
    const targets = [];
    for (let y = 0; y < stencil.height; y += hop) {
      for (let x = 0; x < stencil.width; x += hop) {
        if (pixels[(y * stencil.width + x) * 4 + 3] > 170) {
          targets.push({x: er.left - gr.left + x, y: er.top - gr.top + y});
        }
      }
    }
    nameParticles = targets.filter((_,i) => i % Math.max(1,Math.ceil(targets.length/470)) === 0).map((target, i) => {
      const f = flakes[i % flakes.length];
      return {sx:f.x, sy:f.y, tx:target.x, ty:target.y, phase:Math.random(), r:1+Math.random()*1.5};
    });
    nameStart = performance.now();
  }
  function heart(ctx, x, y, r, rotation) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(rotation); ctx.scale(r,r);
    ctx.beginPath(); ctx.moveTo(0,.72);
    ctx.bezierCurveTo(-1.3,-.05,-.8,-1.15,0,-.55);
    ctx.bezierCurveTo(.8,-1.15,1.3,-.05,0,.72);
    ctx.fill(); ctx.restore();
  }
  function tick(t) {
    const dt = Math.min(.05, Math.max(0,(t-previous)/1000));
    previous = t;
    snow.clearRect(0,0,width,height);
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.x += Math.sin(t*.00065+f.phase) * 10 * dt;
      if(f.y>height+5){f.y=-5;f.x=Math.random()*width;}
      if(f.x<0)f.x=width; if(f.x>width)f.x=0;
      snow.globalAlpha=f.a;
      snow.fillStyle=scene==="bloom"?"#ffeac3":"#f2f7ff";
      snow.beginPath(); snow.arc(f.x,f.y,f.r,0,Math.PI*2); snow.fill();
    }
    snow.globalAlpha=1;
    magic.clearRect(0,0,width,height);
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i]; p.life-=dt;
      if(p.life<=0){sparks.splice(i,1);continue;}
      p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=14*dt;
      p.vx*=Math.pow(.985,dt*60);
      magic.globalAlpha=Math.min(1,p.life*.9);
      magic.fillStyle=p.heart?"#d96f80":"#ffdc90";
      magic.shadowColor=p.heart?"#fa7185":"#ffd287"; magic.shadowBlur=6;
      if(p.heart) heart(magic,p.x,p.y,p.r*2.7,p.rotation);
      else {magic.beginPath();magic.arc(p.x,p.y,p.r,0,Math.PI*2);magic.fill();}
    }
    if(scene==="bloom" && nameStart){
      const seconds=(t-nameStart)/1000;
      for(const p of nameParticles){
        const q=Math.max(0,Math.min(1,(seconds-p.phase*.4)/1.8));
        const e=1-Math.pow(1-q,3);
        magic.globalAlpha=Math.max(0,Math.min(.9,q*2,3.8-seconds));
        magic.fillStyle="#ffe1a0"; magic.shadowColor="#f9b65c"; magic.shadowBlur=5;
        const x=p.sx+(p.tx-p.sx)*e+Math.sin(q*Math.PI)*18*Math.sin(p.phase*8);
        const y=p.sy+(p.ty-p.sy)*e;
        magic.beginPath(); magic.arc(x,y,p.r,0,Math.PI*2); magic.fill();
      }
      if(seconds>4){nameParticles=[];nameStart=0;}
    }
    magic.globalAlpha=1; magic.shadowBlur=0;
    requestAnimationFrame(tick);
  }
  soundDisplay(); show("welcome"); requestAnimationFrame(tick);
})();
