// 공통 — 메뉴, 단계 기준, 지도, 툴팁, 선 그래프, CSV 받기. 모든 화면이 함께 쓴다.

// 메뉴 — [주소, 이름] 또는 [이름, [[주소, 이름], …]](펼침 메뉴). 화면을 추가하면 여기 한 줄.
const MENU = [
  ['about.html', '연구단 소개'],
  ['service.html', '가뭄 정보 서비스'],   // 대시보드 한 화면 (예전 dashboard.html·maps.html 은 메뉴에서 뺌)
  ['cases.html', '과거 가뭄 사례'], ['data.html', '가뭄 데이터'],
];
(function drawHeader() {
  const here = location.pathname.split('/').pop() || 'index.html';
  const link = (href, label) => `<a href="${href}"${href === here ? ' class="on" aria-current="page"' : ''}>${label}</a>`;
  const h = document.getElementById('top');
  if (h) h.innerHTML = '<div class="in"><a class="brand" href="index.html">재난안전 공동연구 기술개발<small>실측기반 가뭄영향평가 및 대응기술 개발</small></a><nav>' +
    MENU.map(([a, b]) => Array.isArray(b)
      ? `<div class="grp"><a href="${b[0][0]}"${b.some(([x]) => x === here) ? ' class="on"' : ''}>${a}</a><div class="sub">${b.map(([x, y]) => link(x, y)).join('')}</div></div>`
      : link(a, b)).join('') +
    '</nav></div>';
  const f = document.querySelector('footer.foot');
  if (f) f.innerHTML = '<div class="in"><p>실측기반 가뭄영향평가 및 대응기술 개발</p></div>';
})();

// 가뭄 단계 기준(IDI·SPI·SRSI·SSMI 공통). 연구단 결정으로 바뀌면 여기 숫자만 고친다. 색은 기존 운영 사이트와 같은 계열.
const STAGES = [
  {name: '정상', max: Infinity, color: 'var(--g0)', ink: '#12202a'},
  {name: '관심', max: -1.0, color: 'var(--g1)', ink: '#fff'},
  {name: '주의', max: -1.5, color: 'var(--g2)', ink: '#12202a'},
  {name: '경계', max: -2.0, color: 'var(--g3)', ink: '#12202a'},
  {name: '심각', max: -2.5, color: 'var(--g4)', ink: '#fff'},
];
// 이 자료 받기 — 가뭄 데이터 화면과 같은 주소(api/data.csv)
// 로컬 날짜 → 'YYYY-MM-DD' (toISOString 은 UTC 라 한국 시간 자정이 전날로 바뀜)
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const csvLink = (ds, from, to, code = '') =>
  `<a class="dl" href="api/data.csv?ds=${ds}&from=${from}&to=${to}${code ? '&code=' + code : ''}">CSV 받기</a>`;
function stageOf(v) {
  if (v == null) return null;
  let s = 0;
  STAGES.forEach((st, i) => { if (v <= st.max) s = i; });
  return s;
}
const NO_DATA = {name: '자료 없음', color: 'var(--nd)', ink: '#5f6c75'};
const stageInfo = i => (i == null ? NO_DATA : STAGES[i]);

async function getJSON(url) {
  const r = await fetch(url);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `${r.status} ${url}`);
  return j;
}
function showError(e) {
  const box = document.getElementById('err');
  box.textContent = '자료를 불러오지 못했습니다 — ' + e.message;
  box.hidden = false;
  console.error(e);
}
const fmt = (v, d = 2) => (v == null ? '–' : (+v).toFixed(d));
const el = (tag, attrs = {}, html = '') => {
  const n = document.createElementNS(tag === 'svg' || attrs._svg ? 'http://www.w3.org/2000/svg' : 'http://www.w3.org/1999/xhtml', tag);
  for (const [k, v] of Object.entries(attrs)) if (k !== '_svg') n.setAttribute(k, v);
  if (html) n.innerHTML = html;
  return n;
};
const svgEl = (tag, attrs = {}) => el(tag, {...attrs, _svg: 1});

// ── 툴팁 ─────────────────────────────────────────
const tip = document.createElement('div');
tip.className = 'tip';
document.body.appendChild(tip);
function showTip(e, html) {
  tip.innerHTML = html;
  tip.style.display = 'block';
  const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8);
  const y = Math.min(e.clientY + 14, innerHeight - tip.offsetHeight - 8);
  tip.style.left = x + 'px';
  tip.style.top = y + 'px';
}
const hideTip = () => (tip.style.display = 'none');

// ── 시군구 지도 ───────────────────────────────────
let SGG = null;
async function loadMap() {
  SGG = SGG || (await getJSON('sgg.json'));
  return SGG;
}
// paint(code) → {fill, tip}; onPick(code) 클릭 시
function drawMap(box, paint, onPick, selected) {
  box.innerHTML = '';
  const svg = svgEl('svg', {viewBox: `0 0 ${SGG.w} ${SGG.h}`, role: 'img', 'aria-label': '시군구 가뭄 지도'});
  for (const [code, f] of Object.entries(SGG.f)) {
    const p = paint(code, f);
    const path = svgEl('path', {d: f.d, fill: p.fill});
    if (code === selected) path.classList.add('sel');
    path.addEventListener('mousemove', e => showTip(e, `<b>${f.s} ${f.n === f.s ? '' : f.n}</b><br>${p.tip}`));
    path.addEventListener('mouseleave', hideTip);
    path.addEventListener('click', () => onPick(code));
    svg.appendChild(path);
  }
  box.appendChild(svg);
}
function stageLegend(box) {
  box.innerHTML = [...STAGES.map((s, i) =>
    `<span><i style="background:${s.color}"></i>${s.name}${i ? ` (≤ ${s.max})` : ''}</span>`),
    `<span><i style="background:${NO_DATA.color}"></i>${NO_DATA.name}</span>`].join('');
}
const sggName = code => {
  const f = SGG && SGG.f[code];
  return f ? (f.n === f.s ? f.n : `${f.s} ${f.n}`) : code;
};

// ── 선 그래프 (단일 축, 단계 배경띠) ─────────────────
// series: [{key, label, color, width, dash}], rows: [{date, key: value}]
function lineChart(box, rows, series, opt = {}) {
  box.innerHTML = '';
  if (!rows.length) { box.innerHTML = '<div class="empty">표시할 자료가 없습니다</div>'; return; }
  const W = 640, H = 260, L = 40, R = 70, T = 10, B = 28;
  const vals = rows.flatMap(r => series.map(s => r[s.key])).filter(v => v != null);
  const lo = opt.lo ?? Math.min(-3, Math.floor(Math.min(...vals))), hi = opt.hi ?? Math.max(2, Math.ceil(Math.max(...vals)));
  const x = i => L + (rows.length === 1 ? 0 : (i * (W - L - R)) / (rows.length - 1));
  const y = v => T + ((hi - v) * (H - T - B)) / (hi - lo);
  const svg = svgEl('svg', {viewBox: `0 0 ${W} ${H}`, width: '100%', role: 'img', 'aria-label': opt.label || '지수 추이'});
  // 단계 배경띠
  if (opt.bands !== false) STAGES.forEach((s, i) => {
    if (!i) return;
    const top = s.max, bot = i < STAGES.length - 1 ? STAGES[i + 1].max : lo;
    if (top <= lo) return;
    svg.appendChild(svgEl('rect', {x: L, width: W - L - R, y: y(top), height: y(Math.max(bot, lo)) - y(top), fill: s.color, opacity: .28}));
  });
  for (const v of opt.ticks || Array.from({length: hi - lo + 1}, (_, k) => lo + k)) {
    svg.appendChild(svgEl('line', {x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: v === 0 ? '#c3c2b7' : '#e1e0d9', 'stroke-width': 1}));
    const t = svgEl('text', {x: L - 6, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#5f6c75'});
    t.textContent = v;
    svg.appendChild(t);
  }
  const step = Math.ceil(rows.length / 8);
  rows.forEach((r, i) => {
    if (i % step && i !== rows.length - 1) return;
    const t = svgEl('text', {x: x(i), y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: '#5f6c75'});
    t.textContent = opt.daily ? r.date.slice(5, 10) : r.date.slice(2, 7);
    svg.appendChild(t);
  });
  const placed = [];
  for (const s of series) {
    let d = '', pen = false;
    rows.forEach((r, i) => {
      const v = r[s.key];
      if (v == null) { pen = false; return; }
      d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1);
      pen = true;
    });
    if (!d) continue;
    svg.appendChild(svgEl('path', {d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2,
      'stroke-dasharray': s.dash || '', 'stroke-linejoin': 'round', 'stroke-linecap': 'round'}));
    // 끝점 직접 라벨 — 색만으로 구분하지 않게
    const last = [...rows.keys()].reverse().find(i => rows[i][s.key] != null);
    let ly = y(rows[last][s.key]) + 4;
    while (placed.some(p => Math.abs(p - ly) < 12)) ly += 12;  // 끝값이 비슷한 선끼리 라벨이 겹치지 않게
    placed.push(ly);
    const t = svgEl('text', {x: x(last) + 6, y: ly, 'font-size': 11, fill: '#43535f'});
    t.textContent = s.short || s.label;
    svg.appendChild(t);
  }
  // 십자선 + 툴팁
  const cross = svgEl('line', {y1: T, y2: H - B, stroke: '#43535f', 'stroke-width': 1, visibility: 'hidden'});
  svg.appendChild(cross);
  const hit = svgEl('rect', {x: L, y: T, width: W - L - R, height: H - T - B, fill: 'transparent'});
  hit.addEventListener('mousemove', e => {
    const b = svg.getBoundingClientRect();
    const px = ((e.clientX - b.left) / b.width) * W;
    const i = Math.max(0, Math.min(rows.length - 1, Math.round(((px - L) / (W - L - R)) * (rows.length - 1))));
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
    showTip(e, `<b>${rows[i].date.slice(0, opt.daily ? 10 : 7)}</b><br>` + series.map(s => {
      const v = rows[i][s.key];
      return `${s.label}: ${fmt(v)} ${v == null || opt.bands === false ? '' : '· ' + stageInfo(stageOf(v)).name}`;
    }).join('<br>'));
  });
  hit.addEventListener('mouseleave', () => { cross.setAttribute('visibility', 'hidden'); hideTip(); });
  svg.appendChild(hit);
  box.appendChild(svg);
  const lg = el('div', {class: 'legend'});
  lg.innerHTML = series.map(s => `<span><i style="background:${s.color}"></i>${s.label}</span>`).join('');
  box.appendChild(lg);
}
