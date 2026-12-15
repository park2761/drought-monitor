// 화면 조정판 — 주소 끝에 #edit 를 붙이면 오른쪽에 조정판이 뜬다 (방문자에게는 안 보임)
// 슬라이더로 크기·여백을 바꿔 보고, [코드 복사] → Claude 에게 붙여넣거나 common.css 맨 아래에 붙이면 저장된다.
(function () {
  if (location.hash !== '#edit') return;
  const cs = getComputedStyle;
  const q = s => document.querySelector(s);
  const px = (el, p) => el ? Math.round(parseFloat(cs(el)[p])) : 0;
  // [이름, 최소, 최대, 현재값 읽기, CSS 만들기]
  const bgpos = (el, i) => { const v = cs(el).backgroundPosition.split(' ')[i] || '50%'; return Math.round(parseFloat(v)); };
  const ITEMS = [
    ['대문 높이', 250, 700, () => px(q('.h2-hero'), 'height'),
      v => `body.home2 .h2-hero{height:${v}px}`],
    ['대문 사진 위치 (← · →)', 0, 100, () => bgpos(q('.h2-hero'), 0),
      v => `body.home2 .h2-hero{background-position-x:${v}%}`],
    ['대문 사진 위치 (↑ · ↓)', 0, 100, () => bgpos(q('.h2-hero'), 1),
      v => `body.home2 .h2-hero{background-position-y:${v}%}`],
    ['대문 사진 확대 (%) — 좌우 이동이 안 되면 먼저 키우기', 100, 220, () => 100,
      v => `body.home2 .h2-hero{background-size:max(${v}%, ${Math.ceil(q('.h2-hero').offsetHeight * 4.085)}px) auto}`],
    ['대문 제목 크기', 24, 72, () => px(q('.h2-txt h1'), 'fontSize'),
      v => `body.home2 .h2-txt h1{font-size:${v}px}`],
    ['영문 문구 크기', 10, 24, () => px(q('.h2-txt p'), 'fontSize'),
      v => `body.home2 .h2-txt p{font-size:${v}px}`],
    ['대문 글자 위치 (↑ · ↓)', 10, 400, () => px(q('.h2-txt'), 'top'),
      v => `body.home2 .h2-txt{top:${v}px}`],
    ['통계 카드 폭', 240, 520, () => px(q('.h2-stats'), 'width'),
      v => `body.home2 .h2-stats{width:${v}px}`],
    ['통계 카드 위치 (아래에서)', 0, 300, () => px(q('.h2-stats'), 'bottom'),
      v => `body.home2 .h2-stats{bottom:${v}px}`],
    ['통계 숫자 크기', 14, 44, () => px(q('.h2-stats b'), 'fontSize'),
      v => `body.home2 .h2-stats b{font-size:${v}px}`],
    ['통계 이름 크기', 10, 20, () => px(q('.h2-stats span'), 'fontSize'),
      v => `body.home2 .h2-stats span{font-size:${v}px}`],
    ['섹션 제목 크기 (주요 연구내용 등)', 14, 32, () => px(q('.h2-t h2'), 'fontSize'),
      v => `body.home2 .h2-t h2{font-size:${v}px}`],
    ['섹션 사이 간격', 6, 80, () => px(q('.h2-main'), 'rowGap'),
      v => `body.home2 .h2-main{gap:${v}px}`],
    ['연구내용 카드 높이', 50, 220, () => px(q('.h2-card'), 'height'),
      v => `body.home2 .h2-card{height:${v}px}`],
    ['카드 제목 크기', 12, 26, () => px(q('.h2-card b'), 'fontSize'),
      v => `body.home2 .h2-card b{font-size:${v}px}`],
    ['카드 아이콘 크기', 16, 60, () => px(q('.h2-card .top svg'), 'width'),
      v => `body.home2 .h2-card .top svg{width:${v}px;height:${v}px}`],
    ['카드 사진 크기', 0, 120, () => px(q('.h2-card>img'), 'width'),
      v => `body.home2 .h2-card>img{width:${v}px;height:${v}px;${v ? '' : 'display:none'}}`],
    ['연구성과 띠 높이', 60, 220, () => px(q('.h2-band'), 'height'),
      v => `body.home2 .h2-band{height:${v}px}`],
    ['연구성과 띠 제목 크기', 14, 32, () => px(q('.h2-band h2'), 'fontSize'),
      v => `body.home2 .h2-band h2{font-size:${v}px}`],
    ['띠 아이콘 글자 크기', 11, 24, () => px(q('.h2-links a'), 'fontSize'),
      v => `body.home2 .h2-links>*{font-size:${v}px}`],
    ['공지 글자 크기', 11, 22, () => px(q('.h2-notice li'), 'fontSize'),
      v => `body.home2 .h2-notice li{font-size:${v}px}`],
    ['참여기관 박스 높이', 40, 140, () => px(q('.h2-orgs div'), 'height'),
      v => `body.home2 .h2-orgs div{height:${v}px}`],
    ['참여기관 글자 크기', 11, 26, () => px(q('.h2-orgs div'), 'fontSize'),
      v => `body.home2 .h2-orgs div{font-size:${v}px!important}`],
  ];
  const tune = document.createElement('style'); document.head.appendChild(tune);
  const box = document.createElement('div');
  box.innerHTML = `<style>
#tunebox{position:fixed;top:76px;right:12px;width:290px;max-height:calc(100vh - 90px);overflow:auto;z-index:50;background:#fff;color:#12202a;
 border:1px solid #c2cbd0;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.25);font:13px/1.4 "IBM Plex Sans KR","Malgun Gothic",sans-serif;padding:12px 14px}
#tunebox h3{margin:0 0 8px;font-size:15px;display:flex;justify-content:space-between;align-items:center}
#tunebox label{display:block;margin:8px 0 2px}#tunebox label b{float:right;font-weight:600;color:#7a5534}
#tunebox input{width:100%;accent-color:#7a5534}
#tunebox .btns{display:flex;gap:6px;margin-top:12px}#tunebox button{flex:1;padding:7px;border:1px solid #c2cbd0;border-radius:8px;background:#fff;cursor:pointer}
#tunebox button.main{background:#7a5534;border-color:#7a5534;color:#fff}#tunebox .msg{color:#5e6d47;margin-top:6px;min-height:1em}
#tunebox.min .body{display:none}</style>
<div id="tunebox"><h3>화면 조정판 <button id="tmin" style="flex:none;padding:2px 8px">접기</button></h3><div class="body"></div></div>`;
  document.body.appendChild(box);
  const body = box.querySelector('.body'), start = [], cur = [];
  ITEMS.forEach(([name, min, max, get], i) => {
    start[i] = cur[i] = get();
    body.insertAdjacentHTML('beforeend',
      `<label>${name}<b id="tv${i}">${cur[i]}</b></label><input type="range" min="${min}" max="${max}" step="1" value="${cur[i]}" data-i="${i}">`);
  });
  body.insertAdjacentHTML('beforeend',
    '<div class="btns"><button id="treset">처음으로</button><button id="tcopy" class="main">코드 복사</button></div><div class="msg" id="tmsg"></div>');
  const css = () => ITEMS.map((it, i) => cur[i] !== start[i] ? it[4](cur[i]) : '').filter(Boolean).join('\n');
  body.addEventListener('input', e => {
    const i = +e.target.dataset.i; if (isNaN(i)) return;
    cur[i] = +e.target.value; q('#tv' + i).textContent = cur[i]; tune.textContent = css(); q('#tmsg').textContent = '';
  });
  q('#treset').onclick = () => {
    body.querySelectorAll('input').forEach((el, i) => { el.value = cur[i] = start[i]; q('#tv' + i).textContent = start[i]; });
    tune.textContent = ''; q('#tmsg').textContent = '처음 값으로 돌렸어요';
  };
  q('#tcopy').onclick = async () => {
    const t = css();
    if (!t) { q('#tmsg').textContent = '바꾼 값이 없어요'; return; }
    const text = '/* 화면 조정판에서 고친 값 */\n' + t + '\n';
    try { await navigator.clipboard.writeText(text); q('#tmsg').textContent = '복사됐어요 — Claude 에게 붙여넣어 주세요'; }
    catch { prompt('아래 내용을 복사하세요', text); }
  };
  q('#tmin').onclick = () => { const m = q('#tunebox').classList.toggle('min'); q('#tmin').textContent = m ? '펼치기' : '접기'; };
})();
