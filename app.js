// Phone view of 현황판: issue 1 of the private ai-room repo, written every minute by board.py. Read only.
// This page holds no data. The access key is typed once on the phone, stays in its browser, and goes to api.github.com only (CSP).
// The labels below are board.py's own words: test_app.cjs runs both together, so a renamed line fails there.
'use strict';
const URL_ = 'https://api.github.com/repos/orderflow-desk/ai-room/issues/1', KEY = 'ai-room-key';
const $ = (id) => document.getElementById(id), main = $('main');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let board = null, shown = '';

function parse(body) {
  const at = body.match(/마지막 갱신: (\d{4}-\d\d-\d\d) (\d\d:\d\d)/), part = {};
  for (const p of body.split(/^---\s*$/m)[0].split(/^## /m).slice(1)) part[p.split(/[\n(]/)[0].trim()] = p;
  // value of "- label...: value" in a section, '' when board.py left the line out
  const get = (sec, label) => (part[sec] || '').match(new RegExp('^- ' + label + '[^:\\n]*:[ ]*(.*)$', 'm'))?.[1].trim() || '';
  const dated = (s) => [...s.matchAll(/(\d\d)-(\d\d)(?: (\d\d:\d\d))? (.+?)(?= \/ \d\d-\d\d |$)/g)].map((m) => ({ day: `${+m[1]}.${+m[2]}`, hour: m[3] || '', title: m[4] }));
  const N = '네이버', W = '워드프레스', D = '티스토리', C = 'AI 단톡방';
  return {
    at: at && new Date(`${at[1]}T${at[2]}:00+09:00`),
    alerts: [...(part['지금 볼 것'] || '').matchAll(/^- (🔴|🟡) (.+)$/gmu)].map((m) => ({ bad: m[1] === '🔴', text: m[2] })),
    prs: [...(part[N] || '').matchAll(/^\| \d+ \| (.+?) \| (.+?) \|$/gm)].map((m) => ({ title: m[1], step: m[2] })),
    done: (get(N, '오늘 발행 폴더에 넣은 글').match(/\d\d:\d\d /g) || []).length,
    left: (part[N] || '').match(/예약 안 된 완성 글 (\d+)편/)?.[1] ?? '-',
    until: get(N, '네이버 예약').match(/^(\d\d)-(\d\d) (\d\d:\d\d)까지/),
    watcher: get(N, '감시기'), claude: get(N, '클로드'),
    today: get(W, '오늘의 글').replace(/^(\S+ )/u, ''), booked: dated(get(W, '예약 글')), live: dated(get(W, '최근 공개')), n8n: get(W, 'n8n'),
    wire: part[D] && { todo: get(D, '쓸 차례 글감'), stock: part[D].match(/완성 글 (\d+)편/)?.[1] ?? '-', watcher: get(D, '감시기'), prs: [...part[D].matchAll(/^\| (?!글 \||-)(.+?) \| (.+?) \|$/gm)].map((m) => ({ title: m[1], step: m[2] })) },
    muse: get(C, '뮤즈 페이지'), backup: get('PC 백업', '매일').match(/(\d{4}-\d\d-\d\d) (\d\d:\d\d)/),
    raw: body.split(/^---\s*$/m)[0].trim(),
  };
}

const who = (s) => (/🔴/u.test(s) ? 'bad' : (s.match(/클로드|뮤즈|피클/) || [''])[0].replace('클로드', 'claude').replace('뮤즈', 'muse').replace('피클', 'pickle'));
const rows = (list, none) => (list.length ? `<ul class="dated">${list.map((x) => `<li><time>${x.day}<small>${x.hour}</small></time><span>${esc(x.title)}</span></li>`).join('')}</ul>` : `<p class="none">${none}</p>`);
const steps = (prs) => prs.length ? `<h3>작업 중</h3><ul>${prs.map((p) => `<li><span>${esc(p.title)}</span><span class="step ${who(p.step)}">${esc(p.step.replace(/🔴\s*/u, ''))}</span></li>`).join('')}</ul>` : '';
const light = (name, text, bad = !/🟢/u.test(text)) => `<div><i class="dot ${bad ? 'bad' : ''}"></i><span>${name}<small>${esc(text.replace(/^[🟢🔴]\s*/u, '') || '모름')}</small></span></div>`;

function html(b) {
  return (b.alerts.length ? `<section class="alert"><h2>확인할 일</h2><ul>${b.alerts.map((a) => `<li><i class="dot ${a.bad ? 'bad' : 'warn'}"></i><span>${esc(a.text)}</span></li>`).join('')}</ul></section>` : '') +
    `<section><h2>네이버</h2><div class="tiles"><div><b>${b.done}</b>오늘 완성</div><div><b>${b.prs.filter((p) => !p.title.startsWith('[규칙]')).length}</b>작업 중</div><div><b>${esc(b.left)}</b>예약 안 됨</div></div>
<p class="plain">${b.until ? `예약은 <b>${+b.until[1]}월 ${+b.until[2]}일 ${b.until[3]}</b>까지 차 있습니다.` : '예약된 글이 기록에 없습니다.'}</p>
${steps(b.prs)}</section>
<section><h2>워드프레스</h2><h3>예약된 글</h3>${rows(b.booked, '예약된 글이 없습니다.')}<h3>최근 공개</h3>${rows(b.live, '읽지 못했습니다.')}<p class="plain"><b>저녁 7시 작업</b><br>${esc(b.today || '기록 없음')}</p></section>
${b.wire ? `<section><h2>티스토리</h2><div class="tiles"><div><b>${b.wire.prs.length}</b>작업 중</div><div><b>${esc(b.wire.stock)}</b>발행 안 됨</div></div>
<p class="plain"><b>쓸 차례</b><br>${esc(b.wire.todo || '없음')}</p>${steps(b.wire.prs)}</section>` : ''}
<section><h2>기계 상태</h2><div class="sys">${light('네이버 감시기', b.watcher)}${b.wire ? light('티스토리 감시기', b.wire.watcher) : ''}${light('n8n', b.n8n)}${light('뮤즈 연결', b.muse)}${light('PC 백업', b.backup ? `${+b.backup[1].slice(5, 7)}.${+b.backup[1].slice(8)} ${b.backup[2]} 성공` : '', !b.backup)}</div>
<p class="plain">클로드: ${esc(b.claude || '모름')}</p></section>
<details><summary>원문 전체 보기</summary><pre>${esc(b.raw)}</pre></details>`;
}

function head() { // runs often: the age must stay right even when nothing new arrives
  if (!board) return;
  const min = board.at ? Math.max(0, Math.floor((Date.now() - board.at) / 60e3)) : Infinity, off = min > 10, n = board.alerts.length;
  $('top').className = off ? 'off' : board.alerts.some((a) => a.bad) ? 'bad' : n ? 'warn' : '';
  $('state').textContent = off ? 'PC가 꺼졌거나 멈춤' : n ? `확인할 일 ${n}건` : '막힌 곳 없음';
  $('time').textContent = min === Infinity ? '갱신 시각을 읽지 못했습니다' : (min < 1 ? '방금' : min < 60 ? `${min}분 전` : `${Math.floor(min / 60)}시간 전`) + ' 갱신' + (off ? ', 아래는 그때 내용입니다' : '');
}

function login() {
  board = null; shown = ''; $('top').className = ''; $('state').textContent = '처음 한 번만'; $('time').textContent = '열쇠를 넣으면 다음부터 바로 열립니다';
  main.innerHTML = '<section><label for="key">열쇠</label><input id="key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_로 시작하는 글자"><button id="paste">복사한 열쇠 붙여넣기</button><button id="enter">시작하기</button><p class="plain">열쇠는 이 휴대폰에만 저장됩니다.</p></section>';
  const say = (t) => { $('note').textContent = t; $('note').hidden = false; };
  $('enter').onclick = () => {
    const k = $('key').value.replace(/\s/g, ''); // a copied key can carry a line break
    if (!/^(github_pat_|ghp_)\w{20,}$/.test(k)) return say(k ? `열쇠가 아닙니다(${k.length}글자). github_pat_로 시작하는 글자를 처음부터 끝까지 복사해 주세요.` : '열쇠 칸이 비어 있습니다.');
    try { localStorage.setItem(KEY, k); } catch { return say('이 브라우저가 저장을 막고 있습니다. Safari의 개인정보 보호 창이면 일반 창에서 열어 주세요.'); }
    main.innerHTML = ''; $('note').hidden = true; $('state').textContent = '불러오는 중'; load();
  };
  $('paste').onclick = async () => { try { $('key').value = await navigator.clipboard.readText(); $('enter').click(); } catch { say('붙여넣기가 막혔습니다. 열쇠 칸을 길게 눌러 붙여 넣어 주세요.'); } };
}

async function load() {
  const key = localStorage.getItem(KEY);
  if (!key) return board === null && !$('key') && login();
  try {
    const r = await fetch(URL_, { cache: 'no-store', headers: { Authorization: 'Bearer ' + key, Accept: 'application/vnd.github+json' } });
    if (r.status === 401 || (!board && r.status === 404)) { localStorage.removeItem(KEY); login(); throw Error(r.status === 401 ? '열쇠가 틀렸거나 기간이 끝났습니다. 새 열쇠를 넣어 주세요.' : '이 열쇠로는 현황판을 볼 수 없습니다. 저장소와 권한을 확인해 주세요.'); }
    if (!r.ok) throw Error('GitHub가 답하지 않습니다 (' + r.status + '). 1분 뒤 다시 읽습니다.');
    board = parse((await r.json()).body || '');
    const next = html(board);
    if (next !== shown) { const open = main.querySelector('details')?.open; main.innerHTML = shown = next; main.querySelector('details').open = !!open; }
    $('note').hidden = true; head();
  } catch (e) {
    $('note').textContent = e instanceof TypeError ? '인터넷에 연결되지 않았습니다.' : e.message; $('note').hidden = false; head();
  }
}

$('reload').onclick = load;
document.onvisibilitychange = () => { if (!document.hidden) load(); };
setInterval(() => { if (!document.hidden) load(); }, 60e3);
load();
