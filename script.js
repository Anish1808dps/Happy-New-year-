// Remastered interactions and animations
const tapSound = document.getElementById('tapSound');
const ambientSound = document.getElementById('ambientSound');
const ambientToggle = document.getElementById('ambientToggle');
const bgCanvas = document.getElementById('bgCanvas');
const confettiCanvas = document.getElementById('confettiCanvas');

function vibrate(p) { if (navigator.vibrate) navigator.vibrate(p); }
function tap() {
  try { tapSound.currentTime = 0; tapSound.play().catch(()=>{}); } catch(e){}
  vibrate(20);
}

// Simple screen navigation
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) {
    el.classList.add('active');
    // focus for keyboard users
    el.focus?.();
  }
}

/* NAV BUTTONS & TAP */
document.querySelectorAll('[data-next]').forEach(btn => {
  btn.addEventListener('click', () => { tap(); showScreen(btn.dataset.next); });
});
document.querySelectorAll('.tappable').forEach(card => {
  card.addEventListener('click', () => { tap(); showScreen(card.dataset.next); });
  card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); showScreen(card.dataset.next); } });
});

/* TYPEWRITER */
document.querySelectorAll('[data-type]').forEach(el => {
  const text = el.textContent.trim();
  el.textContent = '';
  let i = 0;
  const speed = 28;
  const type = () => {
    if (i < text.length) {
      el.textContent += text[i++];
      setTimeout(type, speed);
    }
  };
  type();
});

/* SWIPE UP (touch) + keyboard: ArrowUp/Enter fallback */
document.querySelectorAll('[data-swipe-next]').forEach(screen => {
  let startY = 0;
  screen.addEventListener('touchstart', e => startY = e.touches[0].clientY, {passive:true});
  screen.addEventListener('touchend', e => {
    if (startY - e.changedTouches[0].clientY > 80) { tap(); showScreen(screen.dataset.swipeNext || screen.dataset.swipeNext); }
  });
  screen.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tap();
      showScreen(screen.dataset.swipeNext || screen.dataset.swipeNext);
    }
  });
});

/* --------- PARALLAX/STARS BACKGROUND (canvas) --------- */
(function setupBackground() {
  const canvas = bgCanvas;
  const ctx = canvas.getContext('2d');
  let w, h, stars = [];
  const STAR_COUNT = 120;

  function resize() {
    w = canvas.width = innerWidth;
    h = canvas.height = innerHeight;
    stars = [];
    for (let i=0;i<STAR_COUNT;i++){
      stars.push({
        x: Math.random()*w,
        y: Math.random()*h,
        r: Math.random()*1.7 + 0.3,
        speed: 0.1 + Math.random()*0.6,
        twinkle: Math.random()*1.2
      });
    }
  }

  function draw(time){
    ctx.clearRect(0,0,w,h);
    // subtle radial glow
    const grd = ctx.createLinearGradient(0,0,w,h);
    grd.addColorStop(0, 'rgba(255,255,255,0.02)');
    grd.addColorStop(1, 'rgba(0,0,0,0.02)');
    ctx.fillStyle = grd;
    ctx.fillRect(0,0,w,h);

    // stars
    for (let s of stars){
      s.x += (s.speed * 0.25);
      if (s.x > w+10) s.x = -10;
      const tw = Math.abs(Math.sin((time/1000)*s.twinkle));
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${0.35*tw})`;
      ctx.arc(s.x, s.y, s.r + tw*0.8, 0, Math.PI*2);
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }

  addEventListener('resize', resize, {passive:true});
  resize();
  requestAnimationFrame(draw);
})();

/* --------- POLAROID DRAG + INERTIA --------- */
(function polaroids() {
  const photos = document.querySelectorAll('.polaroid');
  photos.forEach(photo => {
    let offsetX=0, offsetY=0, startX=0, startY=0;
    let lastX=0, lastY=0, vx=0, vy=0;
    let dragging=false, lastTime=0;

    const rect = photo.getBoundingClientRect();
    // ensure positioned reference
    photo.style.left = rect.left + 'px';
    photo.style.top = rect.top + 'px';
    photo.style.position = 'absolute';

    photo.addEventListener('pointerdown', e => {
      photo.setPointerCapture(e.pointerId);
      offsetX = e.clientX - photo.offsetLeft;
      offsetY = e.clientY - photo.offsetTop;
      startX = e.clientX; startY = e.clientY;
      lastX = e.clientX; lastY = e.clientY;
      lastTime = performance.now();
      photo.style.zIndex = 1000;
      dragging = true;
      vibrate(8);
    });

    photo.addEventListener('pointermove', e => {
      if (!dragging) return;
      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      vx = (e.clientX - lastX) / dt;
      vy = (e.clientY - lastY) / dt;
      lastX = e.clientX; lastY = e.clientY; lastTime = now;

      const x = e.clientX - offsetX;
      const y = e.clientY - offsetY;
      const rot = Math.max(-18, Math.min(18, (x - window.innerWidth/2) / 25));
      photo.style.left = x + 'px';
      photo.style.top = y + 'px';
      photo.style.transform = `rotate(${rot}deg) scale(1.03)`;
    });

    photo.addEventListener('pointerup', () => {
      photo.releasePointerCapture && photo.releasePointerCapture();
      dragging = false;
      // inertia animation
      let px = parseFloat(photo.style.left || 0);
      let py = parseFloat(photo.style.top || 0);
      let decay = 0.98;
      let anim;
      const step = () => {
        vx *= decay; vy *= decay;
        px += vx * 16;
        py += vy * 16;
        // keep within viewport bounds softly
        px = Math.max(-200, Math.min(window.innerWidth+200, px));
        py = Math.max(-200, Math.min(window.innerHeight+200, py));
        photo.style.left = px + 'px';
        photo.style.top = py + 'px';
        photo.style.transform = `rotate(${Math.max(-18, Math.min(18, (px - window.innerWidth/2) / 25))}deg)`;
        if (Math.abs(vx) > 0.001 || Math.abs(vy) > 0.001) {
          anim = requestAnimationFrame(step);
        } else {
          cancelAnimationFrame(anim);
          photo.style.transform = '';
          photo.style.zIndex = '';
        }
      };
      step();
    });

    photo.addEventListener('pointercancel', () => photo.dispatchEvent(new PointerEvent('pointerup')));
    // accessibility: keyboard nudge
    photo.tabIndex = 0;
    photo.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') photo.style.left = (parseFloat(photo.style.left||0) + 20) + 'px';
      if (e.key === 'ArrowLeft') photo.style.left = (parseFloat(photo.style.left||0) - 20) + 'px';
      if (e.key === 'ArrowUp') photo.style.top = (parseFloat(photo.style.top||0) - 20) + 'px';
      if (e.key === 'ArrowDown') photo.style.top = (parseFloat(photo.style.top||0) + 20) + 'px';
    });
  });

  // Shuffle button
  const shuffleBtn = document.getElementById('shuffleBtn');
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', () => {
      tap();
      const photosArr = Array.from(document.querySelectorAll('.polaroid'));
      photosArr.forEach(p => {
        p.style.left = (Math.random() * (window.innerWidth * 0.5)) + 'px';
        p.style.top = (Math.random() * (window.innerHeight * 0.35)) + 'px';
        p.style.transform = `rotate(${(Math.random()*30)-15}deg)`;
      });
    });
  }
})();

/* --------- GOLDEN TICKET: scratch-to-reveal --------- */
(function scratchTicket() {
  const ticket = document.getElementById('ticketCard');
  const scratch = document.getElementById('scratchCanvas');
  if (!ticket || !scratch) return;
  const rect = () => ticket.getBoundingClientRect();
  const ctx = scratch.getContext('2d');
  let w, h;
  function resize(){ w = scratch.width = rect().width; h = scratch.height = rect().height; scratch.style.width = w+'px'; scratch.style.height = h+'px'; cover(); }
  function cover(){
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = '#b8a07a';
    ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation = 'destination-out';
    // add textured top
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i=0;i<300;i++){
      ctx.fillRect(Math.random()*w, Math.random()*h, Math.random()*2+1, Math.random()*2+1);
    }
    // now prepare for scratching
    ctx.globalCompositeOperation = 'destination-out';
  }
  resize();
  addEventListener('resize', resize, {passive:true});

  let isDown = false;
  function scratchAt(x,y){
    const radius = 18;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI*2);
    ctx.fill();
  }

  function pointerDown(e){
    isDown = true;
    scratch.style.pointerEvents = 'auto';
    const r = rect();
    scratchAt(e.clientX - r.left, e.clientY - r.top);
  }
  function pointerMove(e){
    if (!isDown) return;
    const r = rect();
    scratchAt(e.clientX - r.left, e.clientY - r.top);
  }
  function pointerUp(){
    isDown = false;
    checkReveal();
  }

  scratch.addEventListener('pointerdown', pointerDown);
  scratch.addEventListener('pointermove', pointerMove);
  addEventListener('pointerup', pointerUp);

  // fallback for click/tap if canvas not available (small screens)
  ticket.addEventListener('click', () => {
    tap();
    // quick reveal if user taps
    showScreen('hold');
  });

  // If too much cleared, reveal
  function checkReveal(){
    const pixels = ctx.getImageData(0,0,w,h).data;
    let cleared = 0;
    for (let i=3;i<pixels.length;i+=4){
      if (pixels[i] === 0) cleared++;
    }
    const percent = (cleared / (w*h)) * 100;
    if (percent > 22) {
      // full reveal
      tap();
      setTimeout(()=> showScreen('hold'), 450);
      // clear listeners
      scratch.removeEventListener('pointerdown', pointerDown);
      scratch.removeEventListener('pointermove', pointerMove);
      addEventListener('pointerup', ()=>{});
    }
  }
})();

/* --------- HOLD BUTTON WITH PROGRESS + keyboard support --------- */
(function holdProgress() {
  const holdBtn = document.getElementById('holdBtn');
  const ring = document.querySelector('.progress-ring circle');
  if (!holdBtn || !ring) return;
  const full = 390; // dasharray
  ring.style.strokeDasharray = full;
  let progress = 0;
  let holdStart = 0, rafId;
  const HOLD_MS = 1700;

  function render() { // translate progress [0..1] to dashoffset
    const offset = full - (full * progress);
    ring.style.strokeDashoffset = offset;
  }

  function startHold() {
    tap();
    vibrate(15);
    holdStart = performance.now();
    cancelAnimationFrame(rafId);
    const frame = (t) => {
      const dt = t - holdStart;
      progress = Math.min(1, dt / HOLD_MS);
      render();
      if (progress >= 1) {
        vibrate([40,20,60]);
        showFinal();
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };
    rafId = requestAnimationFrame(frame);
  }

  function stopHold() {
    cancelAnimationFrame(rafId);
    progress = 0;
    render();
  }

  // pointer + keyboard
  holdBtn.addEventListener('pointerdown', (e) => { holdBtn.setPointerCapture?.(e.pointerId); startHold(); });
  addEventListener('pointerup', stopHold);
  holdBtn.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); startHold(); }
  });
  holdBtn.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { stopHold(); }
  });

  function showFinal(){
    // small delay for celebration
    setTimeout(() => {
      showScreen('final');
      launchConfetti();
    }, 220);
  }
})();

/* --------- CONFETTI (canvas) --------- */
(function confetti() {
  const canvas = confettiCanvas;
  const ctx = canvas.getContext('2d');
  let w, h, particles = [], anim;
  function resize(){ w = canvas.width = innerWidth; h = canvas.height = innerHeight; }
  addEventListener('resize', resize, {passive:true}); resize();

  function launchConfetti() {
    particles = [];
    const count = 120;
    for (let i=0;i<count;i++){
      particles.push({
        x: innerWidth/2 + (Math.random()-0.5)*200,
        y: innerHeight/3 + (Math.random()-0.5)*60,
        vx: (Math.random()-0.5)*6,
        vy: Math.random()*-8 - 2,
        size: Math.random()*8 + 6,
        rot: Math.random()*360,
        color: `hsl(${Math.floor(Math.random()*360)},80%,60%)`,
        life: Math.random()*70 + 80,
      });
    }
    cancelAnimationFrame(anim);
    anim = requestAnimationFrame(frame);
    setTimeout(()=> { /* auto-stop after a while */ }, 5000);
  }

  function frame(){
    ctx.clearRect(0,0,w,h);
    for (let p of particles){
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.26; // gravity
      p.rot += p.vx * 2;
      p.life--;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI/180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size*0.6);
      ctx.restore();
    }
    particles = particles.filter(p => p.life > 0 && p.y < h+200);
    if (particles.length > 0) anim = requestAnimationFrame(frame);
  }

  // expose
  window.launchConfetti = launchConfetti;
})();

/* --------- AMBIENT SOUND / TOGGLE --------- */
(function ambient() {
  if (!ambientToggle || !ambientSound) return;
  ambientToggle.addEventListener('click', () => {
    const playing = ambientToggle.getAttribute('aria-pressed') === 'true';
    if (!playing) {
      ambientSound.play().catch(()=>{ /* audio may be blocked until interaction */});
      ambientToggle.textContent = 'Pause Ambience';
      ambientToggle.setAttribute('aria-pressed','true');
    } else {
      ambientSound.pause();
      ambientToggle.textContent = 'Play Ambience';
      ambientToggle.setAttribute('aria-pressed','false');
    }
    tap();
  });
})();

/* --------- Restart button --------- */
document.getElementById('restartBtn')?.addEventListener('click', () => {
  tap();
  // reset simple states and return to intro
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  showScreen('intro');
});

/* accessibility: keyboard nav via Tab + Enter is supported by focusable elements */

/* ------- small guidance for missing audio: fallback beep via WebAudio -------- */
(function audioFallback(){
  if (!tapSound || tapSound.readyState === 0) {
    // create tiny beep function fallback
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    window.simpleBeep = () => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 880;
      g.gain.value = 0.0001;
      o.connect(g); g.connect(ctx.destination);
      const now = ctx.currentTime;
      g.gain.linearRampToValueAtTime(0.08, now + 0.01);
      o.start(now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      o.stop(now + 0.14);
    };
    const originalTap = tap;
    window.tap = function(){ originalTap(); try{ window.simpleBeep(); }catch(e){} };
  }
})();

/* initial focus */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelector('.screen.active')?.focus();
});

/* tell user how we progressed (small narration) */
console.log('Remastered UI loaded — animations, scratch ticket, draggable polaroids, confetti, ambient sound, and accessible hold progress ready.');