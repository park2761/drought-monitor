(function () {
  var $ = function (id) { return document.getElementById(id); };
  var P = window.PLAT, D = window.DASH.D; P.rep = P.rep.filter(function (r) { return r.m >= '2025-12'; });
  var NOW = new Date().toISOString().slice(0, 10), TODAY = NOW, TM = TODAY.slice(0, 7), NM = TM;
  function eom(m) { return m === NM ? NOW : m + '-31'; }
  function short(sd) { return sd.replace('전남광주통합특별시', '전남광주').replace('특별자치도', '').replace('특별자치시', '').replace('특별시', '').replace('광역시', '').replace(/^(충청|전라|경상)(북|남)도$/, function (_, a, b) { return a[0] + b; }).replace(/도$/, ''); }
  function n0(v) { return v == null ? '–' : Math.round(v).toLocaleString(); }
  function n1(v) { return v == null ? '–' : (Math.round(v * 10) / 10).toLocaleString(); }
  function ymk(m) { return m.slice(0, 4) + '년 ' + (+m.slice(5)) + '월'; }
  function addM(m, k) { var y = +m.slice(0, 4), mo = +m.slice(5) - 1 + k; y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; return y + '-' + ('0' + (mo + 1)).slice(-2); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ── 자료 정리 ── */
  var DAMS = Object.keys(P.dam);
  function damLast() { var ms = Object.keys(P.dam[DAMS[0]].st).filter(function (m) { return m <= TM && DAMS.every(function (d) { return P.dam[d].st[m] != null; }); }).sort(); return ms[ms.length - 1]; }
  var FF = {}; // 시도 short -> {ym: row}
  Object.keys(P.ff).forEach(function (k) {
    var sk = short(k), tg = sk === '전남광주' ? ['전남', '광주'] : [sk];
    tg.forEach(function (t) { FF[t] = FF[t] || {}; P.ff[k].forEach(function (r) { FF[t][r[0]] = r; }); });
  });
  function ffSeries(sd) { var o = FF[sd] || {}; return Object.keys(o).sort().filter(function (m) { return m <= TM; }).map(function (m) { return o[m]; }); }
  // 산불 위험: 시군구 -> 지도 코드
  var R = D.r.map(function (a) { return { code: a[0], sd: short(a[1]), sgg: a[2], d: a[3] }; });
  var BYN = {}; R.forEach(function (r) { BYN[r.sd + '|' + r.sgg] = r.code; });
  var METRO = { '서울': '11000', '부산': '26000', '대구': '27000', '인천': '28000', '광주': '29000', '대전': '30000', '울산': '31000', '세종': '36110' };
  var WF = {}; // code -> [mean, max, name]
  Object.keys(P.wf.sg).forEach(function (k) {
    var x = P.wf.sg[k], sd = short(x[0]), sg = x[1].split(' ')[0], code;
    if (sd === '전남광주') { code = /구$/.test(sg) ? '29000' : BYN['전남|' + sg]; sd = /구$/.test(sg) ? '광주' : '전남'; }
    else code = BYN[sd + '|' + sg] || METRO[sd];
    if (!code) return;
    var o = WF[code]; if (!o) WF[code] = [x[2], x[3], 1]; else { o[0] += x[2]; o[2]++; o[1] = Math.max(o[1], x[3]); }
  });
  Object.keys(WF).forEach(function (c) { WF[c][0] = WF[c][0] / WF[c][2]; });
  var WFS = P.wf.series.filter(function (r) { return r[0] <= TODAY; });
  var DOCS = P.docs.filter(function (d) { return !/테스트|테스터/.test(d[1]); });

  /* ── 그래프 도우미 ── */
  function chart(o) { // o: {keys, series:[{v:{k:val}, c, dash, w}], band:{lo:{},hi:{},c}, h, unit, mark}
    var W = o.W || 760, H = o.h || 230, L = 46, Rr = 10, T = 12, B = 26, ks = o.keys, n = ks.length;
    var vals = []; o.series.forEach(function (s) { ks.forEach(function (k) { if (s.v[k] != null) vals.push(s.v[k]); }); });
    if (o.band) ks.forEach(function (k) { if (o.band.lo[k] != null) vals.push(o.band.lo[k], o.band.hi[k]); });
    var y0 = Math.min.apply(null, vals), y1 = Math.max.apply(null, vals), pad = (y1 - y0) * .08 || 1; y0 -= pad; y1 += pad;
    if (o.zero) y0 = Math.min(0, y0);
    var X = function (i) { return L + (n < 2 ? 0 : i * (W - L - Rr) / (n - 1)); }, Y = function (v) { return T + (y1 - v) / (y1 - y0) * (H - T - B); };
    var g = '';
    for (var t = 0; t <= 4; t++) { var v = y0 + (y1 - y0) * t / 4; g += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#eee7de"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="10" fill="#8a8178">' + (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString() : Math.round(v * 10) / 10) + '</text>'; }
    var step = Math.max(1, Math.round(n / 10));
    ks.forEach(function (k, i) { if (i % step === 0) g += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10" fill="#8a8178">' + (k.length > 7 ? k.slice(2, 7).replace('-', '.') + (k.length > 7 ? '' : '') : "'" + k.slice(2, 4) + '.' + (+k.slice(5))) + '</text>'; });
    if (o.mark) { var mi = ks.indexOf(o.mark); if (mi >= 0) g += '<line x1="' + X(mi) + '" x2="' + X(mi) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#3a2818" stroke-dasharray="3 3"/><text x="' + (X(mi) + 4) + '" y="' + (T + 10) + '" font-size="10" fill="#3a2818">지금</text>'; }
    if (o.band) { var up = '', dn = ''; var idx = []; ks.forEach(function (k, i) { if (o.band.lo[k] != null) idx.push(i); });
      if (idx.length) { up = idx.map(function (i) { return X(i).toFixed(1) + ',' + Y(o.band.hi[ks[i]]).toFixed(1); }).join(' '); dn = idx.slice().reverse().map(function (i) { return X(i).toFixed(1) + ',' + Y(o.band.lo[ks[i]]).toFixed(1); }).join(' ');
        g += '<polygon points="' + up + ' ' + dn + '" fill="' + (o.band.c || '#d9902f') + '" opacity=".18"/>'; } }
    o.series.forEach(function (s) { var d = '', on = false; ks.forEach(function (k, i) { var v = s.v[k]; if (v == null) { on = false; return; } d += (on ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); on = true; });
      g += '<path d="' + d + '" fill="none" stroke="' + s.c + '" stroke-width="' + (s.w || 2) + '"' + (s.dash ? ' stroke-dasharray="5 4"' : '') + '/>'; });
    return '<svg class="ch" viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>';
  }
  function spark(vs, c) { var a = vs.filter(function (v) { return v != null; }); if (a.length < 2) return ''; var mn = Math.min.apply(null, a), mx = Math.max.apply(null, a), n = vs.length;
    var d = vs.map(function (v, i) { return v == null ? '' : (i ? 'L' : 'M') + (i * 200 / (n - 1)).toFixed(1) + ' ' + (32 - (v - mn) / ((mx - mn) || 1) * 28).toFixed(1); }).join('');
    return '<svg viewBox="0 0 200 34" preserveAspectRatio="none"><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>'; }
  function delta(a, b, unit, inv) { if (a == null || b == null) return ''; var d = a - b, p = b ? d / b * 100 : 0, cls = (inv ? d < 0 : d > 0) ? 'up' : 'dn';
    return '<span class="d ' + cls + '">' + (d > 0 ? '▲' : '▼') + ' ' + Math.abs(Math.round(p * 10) / 10) + '%</span>'; }
  function lgd(items) { return '<div class="lgd">' + items.map(function (x) { return '<span><i style="background:' + x[1] + (x[2] ? ';background:repeating-linear-gradient(90deg,' + x[1] + ' 0 5px,transparent 5px 8px)' : '') + '"></i>' + x[0] + '</span>'; }).join('') + '</div>'; }

  /* ── KPI ── */
  function kpis() {
    var lm = damLast(), pm = addM(lm, -12), st = 0, stp = 0;
    DAMS.forEach(function (d) { st += P.dam[d].st[lm] || 0; stp += P.dam[d].st[pm] || 0; });
    var ms = []; for (var i = -23; i <= 0; i++) ms.push(addM(lm, i));
    var damSp = ms.map(function (m) { var s = 0; DAMS.forEach(function (d) { s += P.dam[d].st[m] || 0; }); return s; });
    var bc = P.mk['배추'].act, bk = Object.keys(bc).sort(), bl = bk[bk.length - 1];
    var fs = ffSeries('전국'), fl = fs[fs.length - 1], fp = fs[fs.length - 13];
    var wl = WFS[WFS.length - 1], wp = WFS[Math.max(0, WFS.length - 31)];
    return [
      { k: 'dam', t: '댐 저수량', sub: DAMS.join('·') + ' 4곳', v: n0(st), u: '백만㎥', d: delta(st, stp, '', true), s: ymk(lm) + ' · 전년 같은 달 대비', sp: spark(damSp, '#2f5fb3') },
      { k: 'mk', t: '배추 도매가격', sub: '월 평균', v: n0(bc[bl]), u: '원/kg', d: delta(bc[bl], bc[addM(bl, -12)]), s: ymk(bl) + ' · 전년 같은 달 대비', sp: spark(bk.slice(-24).map(function (k) { return bc[k]; }), '#5f8a4a') },
      { k: 'ff', t: '신선식품 물가지수', sub: '전국', v: n1(fl[2]), u: '', d: delta(fl[2], fp && fp[2]), s: ymk(fl[0]) + ' · 전년 같은 달 대비', sp: spark(fs.slice(-24).map(function (r) { return r[2]; }), '#d9902f') },
      { k: 'wf', t: '산불 위험지수', sub: '시군구 평균', v: n1(wl[1]), u: '', d: delta(wl[1], wp[1]), s: wl[0].replace(/-/g, '.') + ' · 한 달 전 대비 · 최고 ' + n0(wl[2]), sp: spark(WFS.slice(-60).map(function (r) { return r[1]; }), '#c8352b') }];
  }

  /* ── 상세 그래프 ── */
  var ST = { v: 'D', dt: 'sum', it: '강릉|배추|고랭지배추', ffk: 3, k: 'dam', dam: DAMS[0], item: '배추', sd: '전국', sel: '' };
  function detail(k) {
    if (k === 'dam') {
      var d = P.dam[ST.dam], ks = Object.keys(d.st).concat(Object.keys(d.pr)).filter(function (m, i, a) { return a.indexOf(m) === i; }).sort();
      var lo = {}, hi = {}, glo = {}, ghi = {}; Object.keys(d.pr).forEach(function (m) { if (m >= TM) { lo[m] = d.pr[m][2]; hi[m] = d.pr[m][3]; glo[m] = d.pr[m][0]; ghi[m] = d.pr[m][1]; } });
      return '<div class="chh">' + DAMS.map(function (x) { return '<button type="button" data-dam="' + x + '" class="' + (x === ST.dam ? 'on' : '') + '">' + x + '댐</button>'; }).join('') + '</div>' +
        '<div class="ct"><h2>' + ST.dam + '댐 저수량</h2><small>백만㎥ · 월</small></div>' + chart({ keys: ks, series: [{ v: d.st, c: '#2f5fb3' }], band: { lo: lo, hi: hi, c: '#2f5fb3' }, mark: TM }) +
        lgd([['실측 저수량', '#2f5fb3'], ['예측 범위', 'rgba(47,95,179,.3)']]) +
        '<div class="ct" style="margin-top:14px"><h2>' + ST.dam + '댐 수력발전량</h2><small>MWh · 월</small></div>' + chart({ keys: ks, series: [{ v: d.gp, c: '#b8ab9c', dash: 1 }, { v: d.ga, c: '#7a5534' }], band: { lo: glo, hi: ghi, c: '#7a5534' }, mark: TM, h: 200 }) +
        lgd([['실적', '#7a5534'], ['계획', '#b8ab9c', 1], ['예측 범위', 'rgba(122,85,52,.3)']]);
    }
    if (k === 'mk') {
      var m = P.mk[ST.item], ks2 = Object.keys(m.act).concat(Object.keys(m.band)).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort();
      var lo2 = {}, hi2 = {}, py = {}; Object.keys(m.band).forEach(function (x) { lo2[x] = m.band[x][0]; hi2[x] = m.band[x][1]; py[x] = m.band[x][2] || null; });
      return '<div class="chh">' + Object.keys(P.mk).map(function (x) { return '<button type="button" data-item="' + x + '" class="' + (x === ST.item ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</div>' +
        '<div class="ct"><h2>' + ST.item + ' 도매가격</h2><small>원/kg · 월 평균</small></div>' + chart({ keys: ks2, series: [{ v: py, c: '#c4bab0', dash: 1 }, { v: m.act, c: '#5f8a4a' }], band: { lo: lo2, hi: hi2, c: '#5f8a4a' }, mark: TM, h: 260 }) +
        lgd([['실측 가격', '#5f8a4a'], ['예측 범위', 'rgba(95,138,74,.3)'], ['전년 평균', '#c4bab0', 1]]);
    }
    if (k === 'ff') {
      var sds = ['전국'].concat(Object.keys(FF).filter(function (x) { return x !== '전국' && x !== '전남광주'; }));
      var s = ffSeries(ST.sd), ks3 = s.map(function (r) { return r[0]; }), mk = function (j) { var o = {}; s.forEach(function (r) { o[r[0]] = r[j]; }); return o; };
      return '<div class="chh">' + sds.map(function (x) { return '<button type="button" data-sd="' + x + '" class="' + (x === ST.sd ? 'on' : '') + '">' + x + '</button>'; }).join('') + '</div>' +
        '<div class="ct"><h2>' + ST.sd + ' 신선식품 물가지수</h2><small>2020 = 100 · 월</small></div>' + chart({ keys: ks3, series: [{ v: mk(1), c: '#8a8178', dash: 1 }, { v: mk(2), c: '#d9902f', w: 2.6 }, { v: mk(3), c: '#5f8a4a' }, { v: mk(4), c: '#c8352b' }], h: 260 }) +
        lgd([['신선식품', '#d9902f'], ['채소', '#5f8a4a'], ['과실', '#c8352b'], ['총지수', '#8a8178', 1]]);
    }
    if (k === 'wf') {
      var ks4 = WFS.map(function (r) { return r[0]; }), me = {}, mx = {}; WFS.forEach(function (r) { me[r[0]] = r[1]; mx[r[0]] = r[2]; });
      var top = Object.keys(P.wf.sg).map(function (c) { return P.wf.sg[c]; }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 10);
      return '<div class="g2"><div><div class="ct"><h2>산불 위험지수 추이</h2><small>일 · 전국 시군구</small></div>' + chart({ keys: ks4, series: [{ v: mx, c: '#e8a99f' }, { v: me, c: '#c8352b', w: 2.4 }], h: 260 }) + lgd([['시군구 평균', '#c8352b'], ['가장 높은 시군구', '#e8a99f']]) + '</div>' +
        '<div><div class="ct"><h2>위험 높은 시군구</h2><small>' + P.wf.date.replace(/-/g, '.') + ' 기준</small></div><table class="dl2"><tr><th>지역</th><th style="text-align:right">평균</th><th style="text-align:right">최고</th></tr>' + top.map(function (x) { return '<tr><td>' + short(x[0]) + ' <b>' + x[1] + '</b></td><td style="text-align:right">' + n1(x[2]) + '</td><td style="text-align:right">' + n0(x[3]) + '</td></tr>'; }).join('') + '</table></div></div>';
    }
    return '';
  }
  function kpiRow(clickable) { return '<div class="kp4">' + kpis().map(function (x) { return '<div class="kp' + (clickable && ST.k === x.k ? ' on' : '') + '" data-k="' + x.k + '"><div class="t">' + x.t + '<small>' + x.sub + '</small></div><div class="v">' + x.v + '<small>' + x.u + '</small></div>' + x.d + '<div class="s">' + x.s + '</div>' + x.sp + '</div>'; }).join('') + '</div>'; }
  function docsTable(lim, q, ty) {
    var a = DOCS.filter(function (d) { return (!q || d[1].indexOf(q) >= 0 || d[2].indexOf(q) >= 0) && (!ty || d[4] === ty); });
    return '<table class="dl2"><tr><th>제목</th><th>기관</th><th>유형</th><th>분야</th><th>등록일</th></tr>' + a.slice(0, lim).map(function (d) { return '<tr><td><b>' + esc(d[1]) + '</b></td><td>' + esc(d[2]) + '</td><td><span class="tg">' + d[4] + '</span></td><td>' + d[5] + '</td><td>' + d[3].replace(/-/g, '.') + '</td></tr>'; }).join('') + '</table><div class="dnote">' + a.length + '건' + (a.length > lim ? ' 중 ' + lim + '건' : '') + '</div>';
  }
  function catalog() {
    var rows = [['댐 저수량·수위', '충주·대청·합천·소양강', Object.keys(P.dam[DAMS[0]].st).sort()[0], damLast(), '월'],
      ['댐 수력발전량(계획·실적)', '4개 댐', '2021-01', TM, '일·월'],
      ['댐 발전량·저수량 예측', '4개 댐', Object.keys(P.dam[DAMS[0]].pr).sort()[0], Object.keys(P.dam[DAMS[0]].pr).sort().pop(), '월'],
      ['배추·양파 도매가격', '도매시장별', Object.keys(P.mk['배추'].act).sort()[0], Object.keys(P.mk['배추'].act).sort().pop(), '일'],
      ['배추·양파 가격 예측', '품목·품종별', Object.keys(P.mk['배추'].band).sort()[0], Object.keys(P.mk['배추'].band).sort().pop(), '일·월'],
      ['신선식품 물가지수', '전국·17개 시도', ffSeries('전국')[0][0], ffSeries('전국').slice(-1)[0][0], '월'],
      ['산불 위험지수', '시군구', P.wf.series[0][0], P.wf.date, '하루 4회'],
      ['산불 관련 기사', '시도·시군구', P.news[0][0], P.news.slice(-1)[0][0], '일']];
    return '<table class="dl2 cat"><tr><th>자료</th><th>단위 지역</th><th>기간</th><th>갱신</th></tr>' + rows.map(function (r) { return '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2].replace(/-/g, '.') + ' ~ ' + r[3].replace(/-/g, '.') + '</td><td>' + r[4] + '</td></tr>'; }).join('') + '</table>';
  }

  /* ── 지도 ── */
  var VB = [196, -6, 548, 824];
  function wfCol(v) { return v == null ? '#eee8e1' : v >= 60 ? '#8e2a1e' : v >= 45 ? '#c8352b' : v >= 35 ? '#e5832f' : v >= 25 ? '#e3b23c' : '#9cc58a'; }
  function ffCol(v) { return v == null ? '#eee8e1' : v >= 10 ? '#8e2a1e' : v >= 5 ? '#c8352b' : v >= 0 ? '#e3b23c' : '#6f93d0'; }
  function mapSvg(layer) {
    var lf = {}; Object.keys(FF).forEach(function (sd) { var s = ffSeries(sd), l = s[s.length - 1], p = s[s.length - 13]; if (l && p) lf[sd] = (l[2] - p[2]) / p[2] * 100; });
    var paths = R.filter(function (r) { return r.sd !== '제주' && r.sgg !== '울릉군'; }).concat(R.filter(function (r) { return r.sd === '제주'; }));
    return '<svg viewBox="' + VB.join(' ') + '">' + R.filter(function (r) { return r.sgg !== '울릉군'; }).map(function (r) {
      var v = layer === 'wfl' ? (WF[r.code] || [])[1] : layer === 'wf' ? (WF[r.code] || [])[0] : lf[r.sd], c = layer === 'wfl' ? (v == null ? '#eee8e1' : lvl(v)[1]) : layer === 'wf' ? wfCol(v) : ffCol(v);
      var tr = r.sd === '제주' ? ' transform="translate(356,-190)"' : '';
      return '<path d="' + r.d + '" fill="' + c + '"' + tr + ' data-sd="' + r.sd + '" class="' + (ST.sel && ST.sel === r.sd ? 'sel' : '') + '"><title>' + r.sd + ' ' + r.sgg + ' · ' + (v == null ? '자료 없음' : layer !== 'ff' ? '산불 위험 ' + n1(v) : '신선식품 전년비 ' + n1(v) + '%') + '</title></path>'; }).join('') + '</svg>';
  }
  function sidePanel() {
    var sd = ST.sel || '전국', s = ffSeries(sd), ks = s.map(function (r) { return r[0]; }), o = {}; s.forEach(function (r) { o[r[0]] = r[2]; });
    var DAMSD = { '충주': '충북', '대청': '충북', '합천': '경남', '소양강': '강원' };
    var dams = DAMS.filter(function (d) { return !ST.sel || DAMSD[d] === ST.sel; });
    var nw = P.news.filter(function (x) { return !ST.sel || short(x[2]) === ST.sel; }).slice(-6).reverse();
    var wfs = Object.keys(P.wf.sg).map(function (c) { return P.wf.sg[c]; }).filter(function (x) { return !ST.sel || short(x[0]) === ST.sel || (short(x[0]) === '전남광주' && /전남|광주/.test(ST.sel)); }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 5);
    return '<div class="side"><h3>' + sd + (ST.sel ? ' <button type="button" class="dmall" data-clr="1">전국 보기</button>' : '') + '</h3>' +
      '<div class="ct"><h2>신선식품 물가지수</h2><small>월</small></div>' + (ks.length ? chart({ keys: ks, series: [{ v: o, c: '#d9902f', w: 2.4 }], h: 170 }) : '<div class="dnote">자료 없음</div>') +
      '<div class="ct" style="margin-top:10px"><h2>산불 위험 높은 곳</h2><small>' + P.wf.date.replace(/-/g, '.') + '</small></div><table class="dl2">' + wfs.map(function (x) { return '<tr><td>' + x[1] + '</td><td style="text-align:right">' + n1(x[2]) + '</td></tr>'; }).join('') + '</table>' +
      '<div class="ct" style="margin-top:10px"><h2>댐</h2></div>' + (dams.length ? '<table class="dl2">' + dams.map(function (d) { var lm = damLast(); return '<tr><td><b>' + d + '댐</b></td><td style="text-align:right">' + n0(P.dam[d].st[lm]) + '백만㎥ ' + delta(P.dam[d].st[lm], P.dam[d].st[addM(lm, -12)], '', true) + '</td></tr>'; }).join('') + '</table>' : '<div class="dnote">이 지역에 자료가 있는 댐이 없습니다</div>') +
      '<div class="ct" style="margin-top:10px"><h2>산불 관련 기사</h2></div><ul class="nws">' + (nw.length ? nw.map(function (x) { return '<li>' + esc(x[1]) + '<small>' + x[0].replace(/-/g, '.') + ' · ' + short(x[2]) + '</small></li>'; }).join('') : '<li class="dnote">기사 없음</li>') + '</ul></div>';
  }


  /* ── D · 플랫폼 구성 ── */
  function lvl(v) { return v < 51 ? ['낮음', '#5f8a4a'] : v < 66 ? ['보통', '#d9a52b'] : v < 86 ? ['높음', '#e5832f'] : ['매우높음', '#c8352b']; }
  function mkLast(key) { var a = P.mkd[key].a, ks = Object.keys(a).sort(); return { k: ks, v: a, l: ks[ks.length - 1], p: ks[ks.length - 2] }; }
  function wfTop() { return Object.keys(P.wf.sg).map(function (c) { return P.wf.sg[c]; }).sort(function (a, b) { return b[3] - a[3]; }); }
  function dKpis() {
    function gk(it) { var a = P.garak[it], ks = Object.keys(a).sort().filter(function (k) { return k <= TODAY; }), l = ks[ks.length - 1], p = ks[ks.length - 2]; if (p && (Date.parse(l) - Date.parse(p)) > 5 * 864e5) p = null; return { k: ks, v: a, l: l, p: p }; }
    function pill(a, b, lab) { if (a == null || b == null) return ''; var d = (a - b) / (b || 1) * 100, r = Math.round(d * 10) / 10; return '<span class="pill dlt ' + (r > 0 ? 'up' : r < 0 ? 'dn' : '') + '">' + lab + ' ' + (r > 0 ? '+' : '') + r + '%</span>'; }
    function md(d) { return (+d.slice(5, 7)) + '.' + (+d.slice(8, 10)); }
    function card(t, sub, v, u, pl, sp, note) { return '<div class="dk"><div class="kt">' + t + '<small>' + sub + '</small></div><div class="kn"><b>' + v + '</b><span>' + u + '</span>' + pl + '</div><div class="ksp">' + (sp || '') + '</div><div class="s">' + note + '</div></div>'; }
    var b = gk('배추'), o = gk('양파'), hd = P.dam['합천'], hk = Object.keys(hd.ga).filter(function (m) { return m <= TM && hd.ga[m] != null; }).sort(), hl = hk[hk.length - 1], hp = hk[hk.length - 2];
    var fs = ffSeries('전국'), fl = fs[fs.length - 1], fp = fs[fs.length - 2];
    // 산불: 이번 달이면 최신(예보 포함) 시군구 최고, 지난 달이면 그 달 최고
    var wv = null, wnote = '자료 없음', wsp = '';
    if (TM === NM) { var t = wfTop()[0]; wv = t[3]; wnote = short(t[0]) + ' ' + t[1] + ' · ' + md(P.wf.date) + (P.wf.date > NOW ? ' 예보' : ''); }
    else { var a = P.wf.series.filter(function (r) { return r[0].slice(0, 7) === TM; }); if (a.length) { var mx = a.reduce(function (x, r) { return r[2] > x[2] ? r : x; }); wv = mx[2]; wnote = md(mx[0]) + ' · 그 달 가장 높았던 날'; } }
    if (wv != null) wsp = spark(WFS.slice(-60).map(function (r) { return r[2]; }), '#c8352b'); else wnote = '이 달 자료 없음';
    var L = wv == null ? null : lvl(wv);
    return '<div class="dk5">' +
      card('산불위험지수', '전국 시군구 최고', wv == null ? '–' : n0(wv), '', L ? '<span class="pill lv" style="background:' + L[1] + '">' + L[0] + '</span>' : '', wsp, wnote) +
      card('고랭지배추', '가락시장 도매가', b.l ? n0(b.v[b.l]) : '–', '원/10kg망', b.p ? pill(b.v[b.l], b.v[b.p], '전일') : '', spark(b.k.slice(-60).map(function (k) { return b.v[k]; }), '#5f8a4a'), b.l ? b.l.replace(/-/g, '.') + ' 거래' : '이 달까지 자료 없음') +
      card('양파', '가락시장 도매가', o.l ? n0(o.v[o.l]) : '–', '원/kg', o.p ? pill(o.v[o.l], o.v[o.p], '전일') : '', spark(o.k.slice(-60).map(function (k) { return o.v[k]; }), '#2f5fb3'), o.l ? o.l.replace(/-/g, '.') + ' 거래' : '이 달까지 자료 없음') +
      card('수력발전량', '합천댐', hl ? n0(hd.ga[hl]) : '–', 'MWh/월', hl ? pill(hd.ga[hl], hd.ga[hp], '전월') : '', spark(hk.slice(-12).map(function (k) { return hd.ga[k]; }), '#7a5534'), hl ? ymk(hl) : '자료 없음') +
      card('신선식품물가지수', '전국', fl ? n1(fl[2]) : '–', '2020=100', fl ? pill(fl[2], fp && fp[2], '전월') : '', spark(fs.slice(-12).map(function (r) { return r[2]; }), '#d9902f'), fl ? ymk(fl[0]) : '자료 없음') + '</div>';
  }
  function repMini(r) {
    function bars(a, n, c) { var mx = a[0] ? a[0][1] : 1; return a.slice(0, n).map(function (x) { return '<div class="rb"><span>' + x[0] + '</span><span class="bar"><i style="width:' + Math.round(x[1] / mx * 100) + '%;background:' + c + '"></i></span><b>' + x[1] + '</b></div>'; }).join(''); }
    return '<div class="rpx"><div><div class="subhead">영향 분야</div>' + bars(r.im, 5, '#c8352b') + '</div>' +
      '<div><div class="subhead">시도</div>' + bars(r.sd, 5, '#7a5534') + '</div>' +
      '<div><div class="subhead">기사가 많은 시군구</div>' + bars(r.sg, 5, '#b0874f') + '<div class="kw">' + r.kw.slice(0, 6).map(function (k) { return '#' + esc(k); }).join(' ') + '</div></div>' +
      '<div><div class="subhead">최근 기사</div><ul class="nws">' + r.art.slice(0, 4).map(function (a) { return '<li><a href="' + esc(a[2]) + '" target="_blank" rel="noopener">' + esc(a[1]) + '</a><small>' + a[0].replace(/-/g, '.') + ' · ' + (a[3] || '') + '</small></li>'; }).join('') + '</ul><button type="button" class="lk" data-rp="' + r.m + '">리포트 자세히 ›</button></div></div>';
  }
  function repRow(r, open) { return '<button type="button" class="rpr' + (open ? ' on' : '') + '" data-rx="' + r.m + '"><b>' + r.m.slice(0, 4) + '년 ' + (+r.m.slice(5)) + '월호</b><span>감지 시도 <em>' + r.sd.length + '</em>/17</span><span>분석 기사 <em>' + r.n.toLocaleString() + '</em>건</span><span class="rs">' + r.sd.slice(0, 5).map(function (x) { return x[0]; }).join(' · ') + '</span><i>' + (open ? '접기 ▴' : '펼치기 ▾') + '</i></button>' + (open ? repMini(r) : ''); }
  function dSum() {
    var RP = P.rep.filter(function (r) { return r.m <= TM; });
    return '<div class="ct"><h2>가뭄 영향 지표</h2><small>' + ymk(TM) + ' 기준</small></div>' + dKpis() +
      '<div class="ct" style="margin-top:18px"><h2>가뭄영향 리포트</h2><small>뉴스 기사를 분석해 매월 만든 리포트</small><button type="button" class="lk" data-dt="rep">전체 보기 ›</button></div><section class="cc">' +
      (RP.length ? RP.slice(0, 3).map(function (r, i) { var ox = ST.rx == null ? RP[0].m : ST.rx; return repRow(r, r.m === ox); }).join('') : '<div class="dnote">이 달까지 나온 리포트가 없습니다</div>') + '</section>';
  }
  function dIdx() {
    var IT = [['강릉|배추|고랭지배추', '강릉 고랭지배추'], ['합천|양파|1키로/상', '합천 양파'], ['dam', '수력발전량 (합천댐)']], h = '';
    h += '<div class="ct"><h2>예측형 지표</h2><small>실측과 예측을 같은 시간축에 겹쳐 표시</small></div><section class="cc"><div class="itab">' + IT.map(function (x) { return '<button type="button" data-it="' + x[0] + '" class="' + (ST.it === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (ST.it === 'dam') {
      var d = P.dam['합천'], ks = Object.keys(d.ga).concat(Object.keys(d.pr)).filter(function (m, i, a) { return a.indexOf(m) === i; }).sort(), lo = {}, hi = {}; Object.keys(d.pr).forEach(function (m) { if (m >= TM) { lo[m] = d.pr[m][0]; hi[m] = d.pr[m][1]; } });
      var hk = Object.keys(d.ga).filter(function (m) { return m <= TM && d.ga[m] != null; }).sort(), hl = hk[hk.length - 1];
      h += '<div class="phd"><div><span class="pv">' + n0(d.ga[hl]) + '</span><span class="pu">MWh/월 · ' + ymk(hl) + '</span></div></div>' + chart({ keys: ks, series: [{ v: d.gp, c: '#b8ab9c', dash: 1, w: 1.3 }, { v: d.ga, c: '#7a5534', w: 1.8 }], band: { lo: lo, hi: hi, c: '#7a5534' }, mark: TM, h: 200, W: 1150 }) + lgd([['실측', '#7a5534'], ['계획', '#b8ab9c', 1], ['예측 범위', 'rgba(122,85,52,.3)']]);
    } else {
      var m = P.mkd[ST.it], ka = Object.keys(m.a).sort().filter(function (k) { return k <= TODAY; }), last = ka[ka.length - 1], kp = Object.keys(m.p).filter(function (x) { return x > ka[Math.max(0, ka.length - 365)] && x <= addM(TM, 6) + '-31'; }), keys = ka.slice(-365).concat(kp).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort();
      if (!last) { var k0 = Object.keys(m.a).sort()[0]; h += '<div class="dm-na" style="padding:30px;text-align:center;color:var(--muted)">' + ymk(TM) + '까지의 실측 자료가 없습니다 · ' + ymk(k0.slice(0, 7)) + '부터 제공</div>'; } else {
      var yAgo = (+last.slice(0, 4) - 1) + last.slice(4), ya = m.a[yAgo];
      var ac = P.acc[ST.it.split('|').slice(0, 2).join('|')] || {}, ay = Object.keys(ac).sort();
      h += '<div class="phd"><div><span class="pv">' + n0(m.a[last]) + '</span><span class="pu">원/kg · ' + last.replace(/-/g, '.') + '</span>' + (ya ? '<span class="pc">전년 같은 날 ' + n0(ya) + '원 ' + delta(m.a[last], ya) + '</span>' : '') + '</div>' +
        (ay.length ? '<div class="pe">예측 평균 오차율 <b>' + ac[ay[ay.length - 1]] + '%</b><span>' + ay.map(function (y) { return "'" + y.slice(2) + ' ' + ac[y]; }).join(' · ') + '</span></div>' : '') + '</div>' +
        chart({ keys: keys, series: [{ v: m.p, c: '#c8352b', dash: 1, w: 1.3 }, { v: m.a, c: '#1e3252', w: 1.5 }], mark: last, h: 200, W: 1150 }) + lgd([['실측치', '#1e3252'], ['예측치', '#c8352b', 1]]); }
    }
    h += '</section>';
    var hPred = h; h = '';
    var tops = wfTop(), today = WFS[WFS.length - 1];
    var fsd = Object.keys(FF).filter(function (x) { return x !== '전국' && x !== '전남광주'; }).map(function (sd) { var s = ffSeries(sd), l = s[s.length - 1]; return [sd, l ? l[ST.ffk] : null]; }).filter(function (x) { return x[1] != null; }).sort(function (a, b) { return b[1] - a[1]; });
    var fs = ffSeries('전국'), fl = fs[fs.length - 1], fp = fs[fs.length - 2], fy = fs[fs.length - 13], o = {}; fs.slice(-13).forEach(function (r) { o[r[0]] = r[ST.ffk]; });
    var mxv = Math.max.apply(null, fsd.map(function (x) { return x[1]; })), FK = { 2: '신선식품', 3: '채소', 4: '과실' };
    h += '<div class="ct" style="margin-top:6px"><h2>지수형 지표</h2></div><div class="g2">' +
      '<section class="cc"><div class="ct"><h2>산불위험지수 — 전국 시군구</h2><small>' + P.wf.date.replace(/-/g, '.') + ' 기준</small></div><div class="wfg"><div class="mapw">' + mapSvg('wfl') + '<div class="wlg">' + [['낮음', '#5f8a4a'], ['보통', '#d9a52b'], ['높음', '#e5832f'], ['매우높음', '#c8352b']].map(function (x) { return '<span style="background:' + x[1] + '">' + x[0] + '</span>'; }).join('') + '</div></div>' +
      '<div><div class="subhead">위험 높은 지역<small>전국 평균 ' + n1(today ? today[1] : null) + '</small></div><table class="dl2">' + tops.slice(0, 6).map(function (x) { var L = lvl(x[3]); return '<tr><td><b>' + x[1] + '</b><br><small style="color:var(--muted)">' + short(x[0]) + '</small></td><td style="text-align:right;font-size:18px;font-weight:900">' + n0(x[3]) + '</td><td><span class="lvl" style="background:' + L[1] + '">' + L[0] + '</span></td></tr>'; }).join('') + '</table></div></div></section>' +
      '<section class="cc"><div class="ct"><h2>신선식품물가지수</h2><small>출처 : 통계청 소비자물가조사 · 시도별</small></div><div class="chh">' + [2, 3, 4].map(function (k) { return '<button type="button" data-ffk="' + k + '" class="' + (ST.ffk === k ? 'on' : '') + '">' + FK[k] + '</button>'; }).join('') + '</div>' +
      '<div class="big">' + n1(fl[ST.ffk]) + '<small>2020=100 · ' + ymk(fl[0]) + '</small></div><div style="font-size:12px">전월대비 ' + delta(fl[ST.ffk], fp && fp[ST.ffk]) + ' · 전년동월대비 ' + delta(fl[ST.ffk], fy && fy[ST.ffk]) + '</div>' +
      chart({ keys: Object.keys(o).sort(), series: [{ v: o, c: '#1e3252', w: 2.4 }], h: 170 }) +
      '<div class="subhead" style="margin-top:8px">시도별<small>' + FK[ST.ffk] + ' 지수 높은 순</small></div><div class="sdl">' + fsd.slice(0, 6).map(function (x) { return '<div class="r"><span>' + x[0] + '</span><span class="bar"><i style="width:' + Math.round((x[1] - 80) / (mxv - 80) * 100) + '%"></i></span><b style="text-align:right">' + n1(x[1]) + '</b><span></span></div>'; }).join('') + '</div></section></div>';
    return h.replace('<div class="ct" style="margin-top:6px">', '<div class="ct">') + '<div style="height:14px"></div>' + hPred;
  }
  function repCard(r) { return '<div class="rpk" data-rp="' + r.m + '" style="background:#fff;border:1px solid #eee7de;border-radius:12px;padding:14px;cursor:pointer"><b style="font-size:15px;color:var(--head)">' + r.m.slice(0, 4) + '년 ' + (+r.m.slice(5)) + '월호</b><div style="font-size:12px;color:var(--muted);margin:4px 0 8px">감지 시도 ' + r.sd.length + '/17 · 분석 기사 ' + r.n.toLocaleString() + '건</div>' + r.sd.slice(0, 5).map(function (x) { return '<span class="tg">#' + x[0] + '</span> '; }).join('') + '</div>'; }
  var RCOL = ['#eee8e1', '#f1e3cf', '#e0c08f', '#c98f4f', '#9c5e2c', '#5e3518'], RBRK = [1, 10, 30, 60, 100];
  function rcol(n) { if (!n) return RCOL[0]; var i = 0; while (i < RBRK.length && n >= RBRK[i]) i++; return RCOL[i]; }
  var SD17 = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
  function repMap(r) {
    return '<svg viewBox="' + VB.join(' ') + '">' + R.filter(function (x) { return x.sgg !== '울릉군'; }).map(function (x) {
      var q = r.sx[x.sd], n = q ? q.n : 0, tr = x.sd === '제주' ? ' transform="translate(356,-190)"' : '';
      return '<path d="' + x.d + '" fill="' + rcol(n) + '"' + tr + ' data-rs="' + x.sd + '" class="' + (ST.rs === x.sd ? 'sel' : '') + '"><title>' + x.sd + ' · 기사 ' + n + '건</title></path>'; }).join('') + '</svg>';
  }
  function repDetail(r) {
    var sds = SD17.filter(function (s) { return r.sx[s]; }).sort(function (a, b) { return r.sx[b].n - r.sx[a].n; }), none = SD17.filter(function (s) { return !r.sx[s]; });
    var top = r.sg[0], im3 = r.im.slice(0, 3).map(function (x) { return x[0]; }).join(' · '), mi = r.im[0] ? r.im[0][1] : 1;
    var h = '<div class="ct"><button type="button" class="lk" data-rp="" style="margin:0 10px 0 0">‹ 리포트 목록</button><h2>' + r.m.slice(0, 4) + '년 ' + (+r.m.slice(5)) + '월 가뭄영향 리포트</h2><small>분석 기사 ' + r.n.toLocaleString() + '건 · 감지 시도 ' + sds.length + '/17</small></div>' +
      '<section class="cc"><div class="rsum"><b>이번 호 개요</b><p>전국 ' + sds.length + '/17개 시도, ' + r.nsg + '개 시군구에서 가뭄 관련 기사 ' + r.n.toLocaleString() + '건이 감지되었습니다.' +
      (top ? ' 기사가 가장 많은 곳은 <em>' + top[0] + '(' + top[1] + '건)</em>이며,' : '') + ' 주요 영향 분야는 <em>' + im3 + '</em>입니다.</p><div class="kw">' + r.kw.map(function (k) { return '#' + esc(k); }).join(' ') + '</div></div>' +
      '<div class="rgrid"><div><div class="mapw rmap">' + repMap(r) + '</div><div class="rlg">' + ['0', '1~9', '10~29', '30~59', '60~99', '100~'].map(function (t, i) { return '<span><i style="background:' + RCOL[i] + '"></i>' + t + '</span>'; }).join('') + '<small>시도별 기사 수</small></div>' +
      '</div>' +
      '<div><div class="subhead">시도별 현황 <small>기사 많은 순 · 지도나 이름을 누르면 펼쳐집니다</small></div>' + sds.map(function (s) {
        var q = r.sx[s], on = ST.rs === s, qm = q.im[0] ? q.im[0][1] : 1;
        return '<div class="rsd' + (on ? ' on' : '') + '"><button type="button" data-rs="' + s + '"><i style="background:' + rcol(q.n) + '"></i><b>' + s + '</b><span><em>' + q.n + '</em>건</span><span class="rs">' + q.im.slice(0, 2).map(function (x) { return x[0]; }).join(' · ') + '</span><span class="rs2">' + q.sg.slice(0, 3).map(function (x) { return x[0]; }).join(' · ') + '</span><u>' + (on ? '접기 ▴' : '펼치기 ▾') + '</u></button>' +
          (on ? '<div class="rsx"><div><div class="subhead">시군구</div><div class="chips">' + (q.sg.length ? q.sg.map(function (x) { return '<span>' + x[0] + ' <b>' + x[1] + '</b></span>'; }).join('') : '<span>시군구 미기재</span>') + '</div>' +
            '<div class="subhead" style="margin-top:10px">영향 분야</div>' + q.im.map(function (x) { return '<div class="rb"><span>' + x[0] + '</span><span class="bar"><i style="width:' + Math.round(x[1] / qm * 100) + '%;background:#c8352b"></i></span><b>' + x[1] + '</b></div>'; }).join('') + '</div>' +
            '<div><div class="subhead">최근 기사</div><ul class="nws">' + q.art.map(function (a) { return '<li><a href="' + esc(a[2]) + '" target="_blank" rel="noopener">' + esc(a[1]) + '</a><small>' + a[0].replace(/-/g, '.') + ' · ' + a[3] + '</small></li>'; }).join('') + '</ul></div></div>' : '') + '</div>';
      }).join('') + (none.length ? '<div class="dnote" style="margin-top:8px">기사 없음 : ' + none.join(' · ') + '</div>' : '') + '</div></div>' +
      '</section>';
    return h;
  }
  function dRep() { var r = ST.rp && P.rep.filter(function (x) { return x.m === ST.rp; })[0]; if (r) return repDetail(r);
    var RP = P.rep;
    return '<div class="ct"><h2>가뭄영향 리포트</h2><small>뉴스 기사를 분석해 매월 만든 리포트 · ' + RP.length + '건</small></div><section class="cc">' + (RP.length ? RP.map(function (x) { return repRow(x, false).replace('data-rx=', 'data-rp=').replace('펼치기 ▾', '보기 ›'); }).join('') : '<div class="dnote">이 달까지 나온 리포트가 없습니다</div>') + '</section>'; }
  function docCard(d) { return '<div class="doc"><b>' + esc(d[1]) + '</b><div class="m">' + esc(d[2]) + ' · 수정일 ' + d[3].replace(/-/g, '.') + ' · 조회 ' + d[6] + '</div>' + (d[8] || []).map(function (x) { return '<span class="tg" style="background:#1e3252;color:#fff">' + x + '</span> '; }).join('') + '<span class="tg">문서성격 ' + d[4] + '</span> <span class="tg">주제 ' + d[5] + '</span> <span class="tg">출처 ' + d[7] + '</span></div>'; }
  function dDocs() {
    var uniq = function (j) { return DOCS.map(function (d) { return d[j]; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }); };
    var a = DOCS.filter(function (d) { return (!ST.q || d[1].indexOf(ST.q) >= 0 || d[2].indexOf(ST.q) >= 0) && (!ST.f4 || d[4] === ST.f4) && (!ST.f5 || d[5] === ST.f5) && (!ST.f7 || d[7] === ST.f7); });
    var pg = ST.pg || 0, per = 10, np = Math.max(1, Math.ceil(a.length / per)); if (pg >= np) pg = ST.pg = 0;
    function sel(id, j, lab) { return '<select id="' + id + '"><option value="">' + lab + ' 전체</option>' + uniq(j).map(function (x) { return '<option' + (ST[id] === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>'; }
    return '<section class="cc"><div class="ct"><h2>가뭄 자료실</h2><small>보고서 · 정책 · 연구 자료</small></div><div class="srch"><input id="q" placeholder="제목·기관으로 검색" value="' + esc(ST.q || '') + '">' + sel('f4', 4, '문서성격') + sel('f5', 5, '주제영역') + sel('f7', 7, '출처') + '</div>' +
      '<div class="dnote" style="margin:0 0 8px">총 ' + a.length + '건 · ' + (pg + 1) + ' / ' + np + ' 페이지</div>' + a.slice(pg * per, pg * per + per).map(docCard).join('') +
      '<div class="chh" style="justify-content:center">' + Array.apply(null, Array(np)).map(function (_, i) { return '<button type="button" data-pg="' + i + '" class="' + (i === pg ? 'on' : '') + '">' + (i + 1) + '</button>'; }).join('') + '</div></section>';
  }
  var MS = []; (function () { for (var m = '2022-01'; m <= NM; m = addM(m, 1)) MS.push(m); })();
  function mbar() { var y = TM.slice(0, 4), ys = MS.map(function (m) { return m.slice(0, 4); }).filter(function (x, i, a) { return a.indexOf(x) === i; }), i = MS.indexOf(TM);
    return '<div class="mbar"><span class="ml0">기준 월</span><button type="button" data-mm="-1" aria-label="이전 달"' + (i <= 0 ? ' disabled' : '') + '>‹</button><select id="mselY" aria-label="기준 연도">' + ys.map(function (x) { return '<option value="' + x + '"' + (x === y ? ' selected' : '') + '>' + x + '년</option>'; }).join('') + '</select><select id="mselM" aria-label="기준 월">' +
      ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map(function (mm) { var ok = MS.indexOf(y + '-' + mm) >= 0; return '<option value="' + mm + '"' + (ok ? '' : ' disabled') + (TM.slice(5) === mm ? ' selected' : '') + '>' + (+mm) + '월</option>'; }).join('') + '</select><button type="button" data-mm="1" aria-label="다음 달"' + (i >= MS.length - 1 ? ' disabled' : '') + '>›</button></div>'; }
  function setMonth(m) { if (MS.indexOf(m) < 0) return; TM = m; ST.rx = null; TODAY = eom(m); WFS = P.wf.series.filter(function (r) { return r[0] <= TODAY; }); render(); }
  var APIS = (function () {
    var Y = ['year', '조회 대상 연도 (YYYY)'], Mo = ['month', '조회 대상 월 (M)'], LOC = ['location', '조회 대상 지역명', '강릉'], DAM = ['damName', '조회 대상 댐 명칭', '합천'];
    var R0 = [['result', 'String', '결과 상태 (SUCCESS 또는 ERROR)']], ER = [['error', 'Object | null', '오류 발생 시 code, message, data를 포함합니다.']];
    function rs(a) { return R0.concat(a, ER); }
    return [
      ['농산물', '월간 시장 가격 및 반입량 예측 정보', 'agrimarket/market-price', '특정 지역의 특정 연월에 대한 농산물 예측 가격, 반입량 및 전년 대비 변동 추이를 조회합니다.', [Y, Mo, LOC],
        rs([['data.year', 'String', '예측 연도'], ['data.month', 'String', '예측 월'], ['data.location', 'String', '지역명'], ['data.priceInfo', 'Object', '가격 관련 예측 정보 (하한/상한가, 전년평균, 변동률 등)'], ['data.volumeInfo', 'Object', '반입량 관련 예측 정보 (하한/상한량, 전년평균, 변동률 등)']])],
      ['농산물', '일자별 가격 예측 정보', 'agrimarket/daily-price', '특정 연월의 일자별 농산물 가격 예측치와 전년 대비 변동 정보를 조회합니다.', [Y, Mo, LOC],
        rs([['data.location', 'String', '지역명'], ['data.item', 'String', '품목명'], ['data.variety', 'String', '품종명'], ['data.calendarData', 'List', '일자별 예측 데이터 상세 리스트'], ['data.calendarData[].predictionDate', 'LocalDate', '예측 기준 일자'], ['data.calendarData[].predictedPrice', 'Integer', '예측 가격'], ['data.calendarData[].changeDescription', 'String', '변동 내용 설명']])],
      ['농산물', '일간 시장 반입량 및 가격 트렌드', 'agrimarket/daily-market', '특정 연월의 일별 시장 반입량과 평균 도매가격 추이를 조회합니다.', [Y, Mo, LOC],
        rs([['data.monthlyTrend', 'List', '일별 트렌드 데이터 리스트'], ['data.monthlyTrend[].trendDate', 'LocalDate', '데이터 기준 일자'], ['data.monthlyTrend[].marketVolume', 'Long', '시장 반입량'], ['data.monthlyTrend[].avgWholesalePrice', 'Integer', '평균 도매가격']])],
      ['신선식품', '신선 채소 물가지수', 'freshfood/fresh-vegetable', '지역별 신선 채소 물가지수 현황과 등급별 요약 통계를 제공합니다.', [Y, Mo],
        rs([['data.baseDate', 'String', '데이터 기준 일자 (YYYY-MM-DD)'], ['data.provinceData', 'List', '지역별 물가지수 및 등급 정보'], ['data.provinceData[].code', 'Number', '지역 코드'], ['data.provinceData[].province', 'String', '시도명'], ['data.provinceData[].freshVegetableIndex', 'Number', '신선 채소 물가지수'], ['data.provinceData[].grade', 'String', '등급'], ['data.summary', 'Object', '등급별 지역 수 카운트 (veryHigh, high, normal, low, veryLow)']])],
      ['신선식품', '신선 과실 물가지수', 'freshfood/fresh-fruit', '지역별 신선 과실 물가지수 현황과 등급별 요약 통계를 제공합니다.', [Y, Mo],
        rs([['data.baseDate', 'String', '데이터 기준 일자 (YYYY-MM-DD)'], ['data.provinceData', 'List', '지역별 물가지수 및 등급 정보'], ['data.provinceData[].freshFruitIndex', 'Number', '신선 과실 물가지수'], ['data.summary', 'Object', '등급별 지역 수 카운트 (veryHigh, high, normal, low, veryLow)']])],
      ['수력발전', '댐별 월간 예측 정보', 'hydropower/monthly-predict', '특정 댐의 월간 예상 발전량 및 예상 저수량 범위를 조회합니다.', [Y, Mo, DAM],
        rs([['data.damName', 'String', '댐 이름'], ['data.damCode', 'String', '댐 코드'], ['data.predictedPowerGenerationDto', 'Object', '예상 발전량 정보 (하한/상한)'], ['data.predictedWaterStorageDto', 'Object', '예상 저수량 정보 (하한/상한)']])],
      ['수력발전', '댐별 월간 비교 데이터', 'hydropower/monthly-comparison', '특정 댐의 전년 동월 및 전월 대비 발전량, 평균 저수량 비교 데이터를 제공합니다.', [Y, Mo, DAM],
        rs([['data.damName', 'String', '댐 이름'], ['data.damCode', 'String', '댐 코드'], ['data.hydroGenerationLastYearMonthDto', 'Object', '전년 동월 대비 발전량 실적 및 변동률'], ['data.hydroGenerationLastMonthDto', 'Object', '전월 대비 발전량 실적 및 변동률'], ['data.averageWaterStorageLastMonthDto', 'Object', '전월 대비 평균 저수량 및 변동률']])],
      ['수력발전', '댐별 월간 발전 실적', 'hydropower/monthly-generation', '선택한 연도의 월별 계획 발전량 대비 실제 발전량 실적 리스트를 조회합니다.', [Y, DAM],
        rs([['data.damName', 'String', '댐 이름'], ['data.monthlyGenerationDto', 'List', '월별 발전 실적 리스트'], ['data.monthlyGenerationDto[].year', 'String', '실적 연도'], ['data.monthlyGenerationDto[].month', 'String', '실적 월'], ['data.monthlyGenerationDto[].plannedMwh', 'Integer', '계획 발전량 (MWh)'], ['data.monthlyGenerationDto[].actualMwh', 'Integer', '실제 발전량 (MWh)']])],
      ['수력발전', '댐별 월간 저수 현황', 'hydropower/monthly-reservoir', '선택한 연도의 월별 평균 수위 및 저수량 현황 리스트를 조회합니다.', [Y, DAM],
        rs([['data.damName', 'String', '댐 이름'], ['data.damCode', 'String', '댐 코드'], ['data.monthlyReservoirStatusDto', 'List', '월별 저수 현황 리스트'], ['data.monthlyReservoirStatusDto[].waterLevelElm', 'Integer', '평균 수위 (EL.m)'], ['data.monthlyReservoirStatusDto[].waterStorageMcm', 'Integer', '저수량 (백만m3)']])],
      ['산불위험', '산불 위험 지수 예보', 'wild-fire-risk/forecast', '특정 일시 기준 향후 3일간의 시군구별 산불 위험 등급 예보를 조회합니다.', [['year', '연도'], ['month', '월'], ['day', '일']],
        rs([['data', 'List', '3일치 예보 데이터 리스트'], ['data[].targetDate', 'String', '예보 타겟 일자'], ['data[].targetTime', 'String', '예보 타겟 시간'], ['data[].regionData', 'List', '지역별 위험 지수 및 등급 (very_high, high, moderate, low)'], ['data[].regionData[].regionCode', 'String', '시군구 지역 코드'], ['data[].regionData[].riskLevel', 'String', '위험 등급'], ['data[].regionData[].indexValue', 'Number', '위험 지수']])],
      ['산불위험', '산불 관련 뉴스 기사', 'wild-fire-risk/news-article', '특정 연월에 발생한 산불 관련 주요 뉴스 기사 및 감성 분석 키워드를 조회합니다.', [['year', '연도'], ['month', '월']],
        rs([['data[].id', 'int', '고유 ID'], ['data[].publishDate', 'String', '발행 일자'], ['data[].title', 'String', '기사 제목'], ['data[].linkUrl', 'String', '기사 원문 링크'], ['data[].provinceName', 'String', '광역지자체명'], ['data[].cityName', 'String', '기초지자체명'], ['data[].category', 'String', '뉴스 카테고리'], ['data[].sentiment', 'String', '감정 분류 (긍정/부정/중립)'], ['data[].keywords', 'String', '기사 핵심 키워드']])]];
  })();
  function dApi() {
    var B = 'https://open-api.infradna.io.kr/api/v1/', i = ST.api || 0, a = APIS[i];
    var dv = { year: NM.slice(0, 4), month: String(+NM.slice(5)), day: String(+NOW.slice(8, 10)) };
    if (/freshfood|comparison/.test(a[2])) { var pm = addM(NM, -1); dv.year = pm.slice(0, 4); dv.month = String(+pm.slice(5)); }
    var qs = a[4].map(function (p) { return p[0] + '=' + encodeURIComponent(p[2] || dv[p[0]]); }).join('&'), url = B + a[2] + (qs ? '?' + qs : '');
    var CC = { '농산물': '#5f8a4a', '신선식품': '#d9902f', '수력발전': '#2f5fb3', '산불위험': '#c8352b' };
    var cnt = {}; APIS.forEach(function (x) { cnt[x[0]] = (cnt[x[0]] || 0) + 1; });
    return '<div class="ct"><h2>Open API 센터</h2><small>' + Object.keys(cnt).map(function (k) { return k + ' ' + cnt[k] + '종'; }).join(' · ') + ' 엔드포인트 제공 · 출처 : 가뭄영향정보플랫폼</small></div>' +
      '<div class="apg"><div class="apl">' + APIS.map(function (x, j) { return '<button type="button" data-api="' + j + '" class="' + (j === i ? 'on' : '') + '"><em style="color:' + CC[x[0]] + '">' + x[0] + '</em><b>' + x[1] + '</b><code>GET /api/v1/' + x[2] + '</code></button>'; }).join('') + '</div>' +
      '<section class="cc apd"><div class="aph"><span class="apm">GET</span><code>/api/v1/' + a[2] + '</code></div><p>' + a[3] + '</p>' +
      '<div class="subhead">Request Parameters</div><table class="apit"><thead><tr><th>이름</th><th>위치</th><th>타입</th><th>필수</th><th>예시 값</th><th>설명</th></tr></thead><tbody>' +
      a[4].map(function (p) { return '<tr><td><b>' + p[0] + '</b></td><td>query</td><td>String</td><td>N</td><td>' + (p[2] || dv[p[0]]) + '</td><td>' + p[1] + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="subhead">Response Data</div><table class="apit"><thead><tr><th>필드명</th><th>타입</th><th>설명</th></tr></thead><tbody>' +
      a[5].map(function (r) { return '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('') + '</tbody></table></section>' +
      '<section class="cc apr"><div class="subhead">요청 예시</div><label>method</label><div class="apv">GET</div><label>path</label><div class="apv">/api/v1/' + a[2] + (qs ? '?' + esc(decodeURIComponent(qs)) : '') + '</div>' +
      '<label>curl</label><pre class="apc">curl \\\n  "' + esc(url) + '"</pre><div class="apb"><button type="button" data-copy="' + esc('curl "' + url + '"') + '">curl 복사</button><a href="' + esc(url) + '" target="_blank" rel="noopener">결과 보기 ›</a></div>' +
      '<div class="subhead" style="margin-top:16px">인증 상태</div><div class="apv">인증키 없이 공개 조회</div><a class="lk2" href="https://infradna.io.kr/?view=api" target="_blank" rel="noopener">플랫폼 API 센터 바로가기 ›</a></section></div>';
  }
  function renderD() {
    var T = [['sum', '종합 현황', '정형 데이터', '가뭄 영향 지표와 리포트 한눈에'], ['idx', '예측·지수', '정형 데이터', '농산물·발전량 예측, 산불·물가 지수'], ['rep', '가뭄영향 리포트', '비정형 데이터', '뉴스 기사로 본 월별 가뭄 영향'], ['docs', '가뭄 자료실', '비정형 데이터', '보고서·정책·연구 자료'], ['api', 'Open API', 'API', '']];
    var btn = function (t) { return '<button type="button" data-dt="' + t[0] + '" class="' + (ST.dt === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; };
    var h = '<div class="dtab"><div class="dg"><em>정형 데이터</em><div>' + T.slice(0, 2).map(btn).join('') + '</div></div><i></i><div class="dg"><em>비정형 데이터</em><div>' + T.slice(2, 4).map(btn).join('') + '</div></div><i></i><div class="dg"><em>데이터 연계</em><div>' + T.slice(4).map(btn).join('') + '</div></div></div>';
    h = '<div class="dbar">' + h + (ST.dt === 'sum' || ST.dt === 'idx' ? mbar() : '') + '</div>';
    if (ST.dt === 'sum') h += dSum(); else if (ST.dt === 'idx') h += dIdx(); else if (ST.dt === 'docs') h += dDocs(); else if (ST.dt === 'api') h += dApi();
    else if (ST.dt === 'rep') h += dRep(); else h += '<section class="cc"><div class="ct"><h2>가뭄영향 리포트</h2><small>뉴스 기사 자동 분석 · 월간</small></div><div class="dm-na" style="padding:30px;text-align:center;color:var(--muted)">리포트 자료가 아직 없습니다 · 내려받은 DB의 월간 리포트 표(drought_monthly_report 등)가 비어 있습니다</div></section>';
    return h;
  }

  /* ── 화면 ── */
  function render() {
    var h = '';
    if (ST.v === 'D') { h = renderD(); }
    else if (ST.v === 'A') {
      h = kpiRow(true) + '<section class="cc" style="margin-top:14px">' + detail(ST.k) + '</section>' +
        '<section class="cc"><div class="ct"><h2>자료실</h2><small>보고서·자료</small></div>' + docsTable(8) + '</section>' +
        '<section class="cc"><div class="ct"><h2>제공 자료</h2></div>' + catalog() + '</section>';
    } else if (ST.v === 'B') {
      var lay = ST.lay || 'wf';
      h = '<section class="cc"><div class="g2"><div class="mapw"><div class="chh"><button type="button" data-lay="wf" class="' + (lay === 'wf' ? 'on' : '') + '">산불 위험지수 (시군구)</button><button type="button" data-lay="ff" class="' + (lay === 'ff' ? 'on' : '') + '">신선식품 물가 전년비 (시도)</button></div>' + mapSvg(lay) +
        (lay === 'wf' ? '<div class="wlg"><span style="background:#9cc58a">~25</span><span style="background:#e3b23c">25~35</span><span style="background:#e5832f">35~45</span><span style="background:#c8352b">45~60</span><span style="background:#8e2a1e">60~</span></div>'
                      : '<div class="wlg"><span style="background:#6f93d0">하락</span><span style="background:#e3b23c">0~5%</span><span style="background:#c8352b">5~10%</span><span style="background:#8e2a1e">10%~</span></div>') +
        '<div class="dnote">지역을 누르면 오른쪽에 그 시도 자료가 나옵니다</div></div>' + sidePanel() + '</div></section>' + kpiRow(false);
    } else {
      h = '<section class="cc"><div class="ct"><h2>자료실</h2><small>보고서·자료 ' + DOCS.length + '건</small></div><div class="srch"><input id="q" placeholder="제목·기관 검색" value="' + esc(ST.q || '') + '"><select id="ty"><option value="">유형 전체</option>' +
        DOCS.map(function (d) { return d[4]; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).map(function (t) { return '<option' + (ST.ty === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' + docsTable(15, ST.q, ST.ty) + '</section>' +
        '<section class="cc"><div class="ct"><h2>제공 자료</h2><small>가뭄 영향 지표</small></div>' + catalog() + '</section>' + kpiRow(false);
    }
    $('view').innerHTML = h;
    var sy = $('mselY'), sm = $('mselM');
    if (sy) sy.onchange = function () { var y = this.value, ms = MS.filter(function (m) { return m.slice(0, 4) === y; }); setMonth(ms.indexOf(y + TM.slice(4)) >= 0 ? y + TM.slice(4) : ms[ms.length - 1]); };
    if (sm) sm.onchange = function () { setMonth($('mselY').value + '-' + this.value); };
    ['f4', 'f5', 'f7'].forEach(function (id) { var e = $(id); if (e) e.onchange = function () { ST[id] = this.value; ST.pg = 0; render(); }; });
    var q = $('q'); if (q) { q.oninput = function () { ST.q = this.value; ST.pg = 0; var p = this.selectionStart; render(); var n = $('q'); n.focus(); n.setSelectionRange(p, p); }; var ty = $('ty'); if (ty) ty.onchange = function () { ST.ty = this.value; render(); }; }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-v]'); if (t && t.closest('.vsw')) { ST.v = t.getAttribute('data-v'); document.querySelectorAll('.vsw button').forEach(function (b) { b.classList.toggle('on', b === t); }); render(); return; }
    t = e.target.closest('[data-api]'); if (t) { ST.api = +t.getAttribute('data-api'); render(); return; }
    t = e.target.closest('[data-copy]'); if (t) { var v = t.getAttribute('data-copy'); try { navigator.clipboard.writeText(v); } catch (x) {} t.textContent = '복사됨'; setTimeout(function () { t.textContent = 'curl 복사'; }, 1200); return; }
    t = e.target.closest('[data-rs]'); if (t) { var rs = t.getAttribute('data-rs'); ST.rs = ST.rs === rs ? '' : rs; render(); return; }
    t = e.target.closest('[data-rx]'); if (t) { var mx = t.getAttribute('data-rx'), cur = ST.rx == null ? (P.rep.filter(function (r) { return r.m <= TM; })[0] || {}).m : ST.rx; ST.rx = cur === mx ? '' : mx; render(); return; }
    t = e.target.closest('[data-mm]'); if (t) { setMonth(MS[MS.indexOf(TM) + (+t.getAttribute('data-mm'))]); return; }
    t = e.target.closest('[data-dt]'); if (t) { ST.dt = t.getAttribute('data-dt'); render(); return; }
    t = e.target.closest('[data-rp]'); if (t) { ST.rp = t.getAttribute('data-rp'); ST.rs = ''; if (ST.rp) ST.dt = 'rep'; render(); return; }
    t = e.target.closest('[data-it]'); if (t) { ST.it = t.getAttribute('data-it'); render(); return; }
    t = e.target.closest('[data-ffk]'); if (t) { ST.ffk = +t.getAttribute('data-ffk'); render(); return; }
    t = e.target.closest('[data-pg]'); if (t) { ST.pg = +t.getAttribute('data-pg'); render(); return; }
    t = e.target.closest('.kp[data-k]'); if (t && ST.v === 'A') { ST.k = t.getAttribute('data-k'); render(); return; }
    t = e.target.closest('[data-dam]'); if (t) { ST.dam = t.getAttribute('data-dam'); render(); return; }
    t = e.target.closest('[data-item]'); if (t) { ST.item = t.getAttribute('data-item'); render(); return; }
    t = e.target.closest('[data-sd]'); if (t && t.tagName === 'BUTTON') { ST.sd = t.getAttribute('data-sd'); render(); return; }
    t = e.target.closest('[data-lay]'); if (t) { ST.lay = t.getAttribute('data-lay'); render(); return; }
    t = e.target.closest('.mapw path[data-sd]'); if (t) { ST.sel = t.getAttribute('data-sd'); render(); return; }
    if (e.target.closest('[data-clr]')) { ST.sel = ''; render(); }
  });
  render();
})();
