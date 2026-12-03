/* ===== Outils communs aux overlays Dr. Pop Culture ===== */
const API = 'https://script.google.com/macros/s/AKfycbwF0YulQ-r4ro_DULDwkA2EAFy7mRIqqiwPry3ACQja3Z70jgTeG3V0Z8L2IMAcFKpgCw/exec';
const ORDRE = ['commune', 'rare', 'epique', 'legendaire', 'mythique'];
const LAB = { commune: 'COMMUNE', rare: 'RARE', epique: 'ÉPIQUE', legendaire: 'LÉGENDAIRE', mythique: 'MYTHIQUE' };
const PARAMS = new URLSearchParams(location.search);
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const melange = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Chargement des données par balise <script> (JSONP) : fonctionne aussi dans le navigateur de Streamlabs
let nApi = 0;
function api(params) {
  return new Promise((ok, ko) => {
    const cb = '__dpc' + (++nApi) + '_' + Date.now();
    const q = new URLSearchParams(params); q.set('callback', cb); q.set('_', Date.now());
    const s = document.createElement('script');
    const fin = () => { window[cb] = function () {}; s.remove(); clearTimeout(t); }; // réponse tardive ignorée sans erreur
    const t = setTimeout(() => { fin(); ko(new Error('délai dépassé')); }, 20000);
    window[cb] = data => { fin(); ok(data); };
    s.onerror = () => { fin(); ko(new Error('API injoignable')); };
    s.src = API + '?' + q;
    document.head.appendChild(s);
  });
}

function miniCarte(c) {
  const ini = String(c.nom).split(/\s+/).map(m => m[0] || '').join('').slice(0, 3).toUpperCase();
  const visu = c.image ? '<img src="' + esc(c.image) + '" alt="">' : '<div class="ini">' + esc(ini) + '</div>';
  return '<div class="mc ' + c.rarete + '" style="--c:var(--' + c.rarete + ')"><div class="in">' + visu +
    '<div class="bas"><div class="nom">' + esc(c.nom) + '</div><div class="rar">' + '★'.repeat(ORDRE.indexOf(c.rarete) + 1) + ' ' + LAB[c.rarete] + '</div></div></div></div>';
}

/* ----- sons générés (graves et ronds : pas de « ding » aigu) ----- */
let AC = null;
function audio() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); return AC; }
function bruit(duree) {
  const ac = audio(), b = ac.createBuffer(1, ac.sampleRate * duree, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = b; return s;
}
// montée (riser) : souffle filtré qui monte
function sonRiser(duree = 2.2, vol = .35) {
  const ac = audio(), s = bruit(duree), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(3000, t + duree);
  g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(vol, t + duree * .95); g.gain.linearRampToValueAtTime(0, t + duree);
  s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + duree);
}
// impact grave (boom)
function sonImpact(vol = .9) {
  const ac = audio(), t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + .6);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.2);
  const s = bruit(.4), f = ac.createBiquadFilter(), g2 = ac.createGain();
  f.type = 'lowpass'; f.frequency.value = 900; g2.gain.setValueAtTime(.5 * vol, t); g2.gain.exponentialRampToValueAtTime(0.001, t + .35);
  s.connect(f).connect(g2).connect(ac.destination); s.start(t);
}
// whoosh
function sonWhoosh(vol = .4) {
  const ac = audio(), s = bruit(.7), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(1600, t + .25); f.frequency.exponentialRampToValueAtTime(300, t + .7);
  g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(vol, t + .2); g.gain.exponentialRampToValueAtTime(0.001, t + .7);
  s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + .7);
}

/* ----- confettis ----- */
function confettis(n = 150) {
  let cv = $('#confetti');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv); }
  const cx = cv.getContext('2d'); cv.width = 1920; cv.height = 1080;
  const cols = ['#c6ff3d', '#ff2e88', '#22e4ff', '#ffb627', '#b35cff', '#ff1f4b'];
  const ps = Array.from({ length: n }, () => ({ x: 960 + (Math.random() - .5) * 500, y: 540, vx: (Math.random() - .5) * 30, vy: -Math.random() * 28 - 8, r: Math.random() * 12 + 8, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6 }));
  let f = 0;
  (function boucle() {
    cx.clearRect(0, 0, 1920, 1080);
    ps.forEach(p => { p.vy += .7; p.x += p.vx; p.y += p.vy; p.a += .2; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore(); });
    if (++f < 150) requestAnimationFrame(boucle); else cx.clearRect(0, 0, 1920, 1080);
  })();
}

/* ----- bandeau défilant commun ----- */
function bandeau(el, extra = []) {
  const msgs = ['Tape <em>!carte</em> toutes les 5 minutes', 'Ta collection : <em>!album</em>', 'Les <i>mythiques</i> n\'existent qu\'en 3 exemplaires', 'drpopculturepro.github.io'].concat(extra);
  const html = msgs.map(m => '<span>' + m + '</span><span>✦</span>').join('');
  el.innerHTML = '<div class="piste">' + html + html + html + html + '</div>';
}
