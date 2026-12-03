/* Sổ tay tiếng Đức — bộ hiển thị dùng chung cho mọi bài.
   Mỗi trang bài học chỉ cần khai báo window.LESSON = {...} rồi nạp file này. */
(function () {
  const L = window.LESSON, LIST = window.LESSONS || [];
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = a => [...new Set(a)];

  /* ---------- lưu tiến độ (chỉ trên trình duyệt này) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem("dt-" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("dt-" + k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- giọng đọc ---------- */
  const V = {};
  let rate = store.get("rate", 0.85);
  function pickVoices() {
    if (!("speechSynthesis" in window)) { showWarn(); return; }
    const vs = speechSynthesis.getVoices();
    V.de = vs.find(v => /^de/i.test(v.lang) && /google|anna|helena|markus|petra|katja/i.test(v.name)) || vs.find(v => /^de/i.test(v.lang));
    V.en = vs.find(v => /^en-(US|GB)/i.test(v.lang) && /google|samantha|daniel|karen/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang));
    if (vs.length && !V.de) showWarn();
  }
  function showWarn() {
    const w = $("#warn"); if (w) w.hidden = false;
  }
  function speak(text, lang = "de") {
    return new Promise(res => {
      if (!("speechSynthesis" in window) || !text) return res();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "en" ? "en-US" : "de-DE";
      if (V[lang]) u.voice = V[lang];
      u.rate = rate;
      u.onend = res; u.onerror = res;
      speechSynthesis.speak(u);
    });
  }
  const stop = () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const LETTER_SAY = { "ß": "Eszett", "Y": "Ypsilon" };
  const sayLetter = l => speak(LETTER_SAY[l] || l);
  function flash(el, p) { document.querySelectorAll(".playing").forEach(x => x.classList.remove("playing")); el.classList.add("playing"); p.then(() => el.classList.remove("playing")); }
  if ("speechSynthesis" in window) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }

  /* ---------- thanh công cụ ---------- */
  function topbar(home) {
    const hideEn = store.get("hideEn", false), hideVi = store.get("hideVi", false);
    document.body.classList.toggle("hide-en", hideEn);
    document.body.classList.toggle("hide-vi", hideVi);
    return `<div class="top"><div class="wrap">
      <a class="home" href="${home}">📓 Sổ tay tiếng Đức</a>
      <div class="tools">
        <button class="tg ${hideEn ? "off" : ""}" data-tg="En">🇬🇧 EN</button>
        <button class="tg ${hideVi ? "off" : ""}" data-tg="Vi">🇻🇳 VI</button>
        <label class="speed">🐢<input type="range" min="0.5" max="1.1" step="0.05" value="${rate}" id="rate">🐇</label>
      </div></div></div>`;
  }
  function bindTop() {
    document.querySelectorAll("[data-tg]").forEach(b => b.onclick = () => {
      const k = "hide" + b.dataset.tg, v = !store.get(k, false);
      store.set(k, v); b.classList.toggle("off", v);
      document.body.classList.toggle("hide-" + b.dataset.tg.toLowerCase(), v);
    });
    const r = $("#rate"); if (r) r.oninput = () => { rate = parseFloat(r.value); store.set("rate", rate); };
  }

  /* ---------- tiện ích hiển thị ---------- */
  function deHTML(de) {
    const m = /^(der|die|das)\s(.+)$/.exec(de);
    return m ? `<span class="g-${m[1]}">${esc(m[1])}</span> ${esc(m[2])}` : esc(de);
  }
  const toItem = a => Array.isArray(a) ? { de: a[0], pr: a[1], en: a[2], vi: a[3], note: a[4] } : a;

  function rowsHTML(items) {
    return `<div class="rows">${items.map((it, i) => {
      it = toItem(it);
      return `<div class="row" role="button" tabindex="0" data-i="${i}">
        <span class="sp">🔊</span>
        <div><span class="de">${deHTML(it.de)}</span>${it.pr ? `<span class="pr">/${esc(it.pr)}/</span>` : ""}</div>
        <div class="tr">${it.en ? `<span class="en">${esc(it.en)}</span>` : ""}${it.vi ? `<span class="vi">${esc(it.vi)}</span>` : ""}</div>
        ${it.note ? `<div class="note">💡 ${it.note}</div>` : ""}
      </div>`;
    }).join("")}</div>`;
  }
  function bindRows(sec, items) {
    sec.querySelectorAll(".row").forEach(r => {
      const it = toItem(items[+r.dataset.i]);
      const go = e => {
        stop();
        if (e && e.target.closest(".en") && it.en) flash(r, speak(it.en, "en"));
        else flash(r, speak(it.say || it.de.replace(/\(.*?\)/g, "")));
      };
      r.onclick = go; r.onkeydown = e => { if (e.key === "Enter") go(); };
    });
  }

  /* ---------- trang bài học ---------- */
  function renderLesson() {
    const idx = LIST.findIndex(x => x.num === L.num);
    const prev = LIST[idx - 1], next = LIST[idx + 1];
    let n = 0;
    const secs = L.sections.map((s, si) => {
      n++;
      const id = "s" + si;
      let body = "";
      if (s.type === "vocab") body = rowsHTML(s.items);
      else if (s.type === "grammar") body = `<div class="gram">${s.html}</div>`;
      else if (s.type === "dialog") body = `<div style="margin-bottom:10px"><button class="btn sm" data-playall>▶️ Nghe cả đoạn</button></div><div class="dlg">${s.lines.map((l, i) =>
        `<div class="bub ${i % 2 ? "r" : ""}" role="button" data-i="${i}"><div class="who">${esc(l[0])}</div><div class="de">${esc(l[1])}</div><span class="en">${esc(l[2])}</span><span class="vi">${esc(l[3])}</span></div>`).join("")}</div>`;
      else if (s.type === "alphabet") body = `<div class="abc">${s.letters.map((d, i) =>
        `<div class="lt" role="button" data-i="${i}"><div class="big">${d[0]}${d[0] !== "ß" ? `<small>${d[0].toLowerCase()}</small>` : ""}${d[6] ? '<span class="attn">chú ý</span>' : ""}</div>
         <div class="nm">🔊 ${esc(d[1])}</div><div class="ex"><b>${esc(d[2])}</b> /${esc(d[3])}/<br><span class="en">${esc(d[4])}</span><br><span class="vi">${esc(d[5])}</span></div></div>`).join("")}</div>`;
      return `<section class="sec" id="${id}"><h2><span class="n">${n}</span>${esc(s.title)}</h2>${s.intro ? `<p class="intro">${s.intro}</p>` : ""}${body}</section>`;
    }).join("");

    document.title = `Bài ${L.num}: ${L.title.vi} · Sổ tay tiếng Đức`;
    document.body.innerHTML = topbar("../index.html") + `<main class="wrap">
      <div class="warn" id="warn" hidden>⚠️ Máy bạn chưa có giọng đọc tiếng Đức. Hãy mở bằng Chrome/Safari hoặc cài giọng "Deutsch" trong cài đặt giọng nói của máy.</div>
      <div class="flag"><i></i><i></i><i></i></div>
      <div class="kicker">Bài ${L.num} · Lektion ${L.num} · Lesson ${L.num}</div>
      <h1>${esc(L.title.vi)}</h1>
      <p class="tri"><span class="de">🇩🇪 ${esc(L.title.de)}</span> · <span class="en noflag">🇬🇧 ${esc(L.title.en)}</span></p>
      <div class="goals"><b>🎯 Sau bài này bạn sẽ:</b><ul>${L.goals.map(g => `<li>${g}</li>`).join("")}</ul>
        <div class="toc">${L.sections.map((s, i) => `<a href="#s${i}">${i + 1}. ${esc(s.short || s.title)}</a>`).join("")}<a href="#quiz">🎯 Luyện tập</a><a href="#write" id="tocw">✍️ Luyện viết</a></div></div>
      ${secs}
      <section class="sec" id="quiz"><h2><span class="n">✓</span>Luyện tập · Übung · Practice</h2><div id="qbox"></div></section>
      <section class="sec" id="write"><h2><span class="n">✍️</span>Luyện viết · Schreiben</h2><p class="intro">Nhìn nghĩa, tự gõ từ tiếng Đức. Dùng các nút <b>ä ö ü ß</b> để gõ ký tự đặc biệt.</p><div id="wbox"></div></section>
      <nav class="pn">${prev ? `<a href="${prev.file}"><small>← Bài trước</small>${esc(prev.vi)}</a>` : `<a href="../index.html"><small>←</small>Mục lục</a>`}
        ${next ? `<a class="nx" href="${next.file}"><small>Bài tiếp →</small>${esc(next.vi)}</a>` : `<a class="nx" href="../index.html"><small>→</small>Mục lục</a>`}</nav>
      <footer>Chạm vào chữ tiếng Đức để nghe · chạm vào dòng 🇬🇧 để nghe tiếng Anh · nút EN/VI để ẩn bản dịch và tự kiểm tra</footer>
    </main>`;
    bindTop();

    L.sections.forEach((s, si) => {
      const sec = $("#s" + si);
      if (s.type === "vocab") bindRows(sec, s.items);
      if (s.type === "grammar") sec.querySelectorAll("[data-say]").forEach(el => el.onclick = () => { stop(); speak(el.dataset.say, el.dataset.lang || "de"); });
      if (s.type === "dialog") {
        const bubs = sec.querySelectorAll(".bub");
        bubs.forEach(b => b.onclick = e => {
          stop(); const l = s.lines[+b.dataset.i];
          flash(b, e.target.closest(".en") ? speak(l[2], "en") : speak(l[1]));
        });
        sec.querySelector("[data-playall]").onclick = async () => {
          stop(); await wait(50);
          for (let i = 0; i < s.lines.length; i++) { const p = speak(s.lines[i][1]); flash(bubs[i], p); await p; await wait(350); }
        };
      }
      if (s.type === "alphabet") sec.querySelectorAll(".lt").forEach(el => el.onclick = async () => {
        stop(); const d = s.letters[+el.dataset.i];
        const p = (async () => { await sayLetter(d[0]); await wait(300); await speak(d[2]); })(); flash(el, p);
      });
    });
    renderQuizStart();
    const wb = $("#wbox");
    if (wb && window.DTWrite) {
      const all = []; L.sections.forEach(s => { if (s.type === "vocab") s.items.forEach(i => all.push(toItem(i))); });
      if (!DTWrite.trainer(wb, all, { key: L.num, store, speak: t => { stop(); speak(t); } })) { $("#write").remove(); const t = $("#tocw"); if (t) t.remove(); }
    } else { const w = $("#write"); if (w) w.remove(); const t = $("#tocw"); if (t) t.remove(); }
  }

  /* ---------- luyện tập ---------- */
  function poolItems() {
    const out = [];
    L.sections.forEach(s => { if (s.type === "vocab" && s.quiz !== false) s.items.forEach(i => out.push(toItem(i))); });
    return out;
  }
  function makeQuestions() {
    const items = poolItems(), Q = [], conf = L.quiz || {};
    const kinds = conf.kinds || ["meaning", "listen", "reverse"];
    const pickOthers = (arr, key, ans, n = 3) => shuffle(uniq(arr.map(x => x[key]).filter(v => v && v !== ans))).slice(0, n);
    const clean = s => s.replace(/\s*\(.*?\)/g, "");

    if (kinds.includes("meaning")) items.forEach(it => {
      const ans = it.vi; Q.push({ k: "meaning", prompt: `<p class="qp">Nghĩa của từ/câu này là gì?</p><div class="qq">${deHTML(it.de)}</div>`,
        opts: shuffle([ans, ...pickOthers(items, "vi", ans)]), ans, say: clean(it.de), sayFirst: true, extra: it.en });
    });
    if (kinds.includes("listen")) items.forEach(it => {
      const ans = clean(it.de); Q.push({ k: "listen", prompt: `<p class="qp">Nghe và chọn đúng</p>`, play: ans,
        opts: shuffle([ans, ...shuffle(uniq(items.map(x => clean(x.de)).filter(v => v !== ans))).slice(0, 3)]), ans, say: ans });
    });
    if (kinds.includes("reverse")) items.forEach(it => {
      const ans = clean(it.de); Q.push({ k: "reverse", prompt: `<p class="qp">Tiếng Đức nói thế nào?</p><div class="qs"><span class="en">${esc(it.en)}</span><br><span class="vi">${esc(it.vi)}</span></div>`,
        opts: shuffle([ans, ...shuffle(uniq(items.map(x => clean(x.de)).filter(v => v !== ans))).slice(0, 3)]), ans, say: ans });
    });
    if (kinds.includes("article")) items.filter(it => /^(der|die|das) /.test(it.de)).forEach(it => {
      const [art, ...rest] = it.de.split(" "); const noun = rest.join(" ");
      Q.push({ k: "article", prompt: `<p class="qp">Chọn mạo từ đúng</p><div class="qq">___ ${esc(noun)}</div><div class="qs"><span class="en">the ${esc(it.en.replace(/^(a|an|the) /, ""))}</span> · <span class="vi">${esc(it.vi)}</span></div>`,
        opts: ["der", "die", "das"], ans: art, say: it.de, fixed: true });
    });
    if (kinds.includes("letter")) {
      const letters = L.sections.find(s => s.type === "alphabet").letters.map(d => d[0]);
      letters.forEach(l => Q.push({ k: "letter", prompt: `<p class="qp">Nghe tên chữ cái và chọn đúng</p>`, playLetter: l,
        opts: shuffle([l, ...shuffle(letters.filter(x => x !== l)).slice(0, 3)]), ans: l, sayLetter: l }));
    }
    (conf.custom || []).forEach(c => Q.push({ k: "custom",
      prompt: `<p class="qp">${esc(c.ask || "Điền vào chỗ trống")}</p><div class="qq" style="font-size:22px">${esc(c.q)}</div>${c.en || c.vi ? `<div class="qs">${c.en ? `<span class="en">${esc(c.en)}</span><br>` : ""}${c.vi ? `<span class="vi">${esc(c.vi)}</span>` : ""}</div>` : ""}`,
      opts: shuffle(c.opts.includes(c.a) ? c.opts : [c.a, ...c.opts]), ans: c.a, say: c.say || (c.q.includes("___") ? c.q.replace("___", c.a) : null), why: c.why }));

    // trộn: lấy cân bằng giữa các dạng
    const byK = {}; shuffle(Q).forEach(q => (byK[q.k] = byK[q.k] || []).push(q));
    const total = conf.count || 12, out = [];
    const ks = Object.keys(byK);
    while (out.length < total && ks.some(k => byK[k].length)) for (const k of shuffle(ks)) { if (byK[k].length && out.length < total) out.push(byK[k].pop()); }
    return shuffle(out);
  }

  let QS = [], qi = 0, score = 0;
  function renderQuizStart() {
    const best = store.get("best-" + L.num, null);
    $("#qbox").innerHTML = `<div class="center">
      <p class="intro" style="margin-top:8px">${(L.quiz && L.quiz.count) || 12} câu hỏi trộn ngẫu nhiên từ bài này: nghe, dịch, điền từ. Mỗi lần làm sẽ ra câu khác nhau.</p>
      ${best != null ? `<p>🏅 Điểm cao nhất của bạn: <b>${best}%</b></p>` : ""}
      <button class="btn" id="qstart">▶️ Bắt đầu</button></div>`;
    $("#qstart").onclick = () => { QS = makeQuestions(); qi = 0; score = 0; showQ(); };
  }
  function showQ() {
    stop();
    if (qi >= QS.length) return showResult();
    const q = QS[qi];
    const box = $("#qbox");
    box.innerHTML = `<div class="qbar"><span>Câu ${qi + 1}/${QS.length}</span><span>Đúng: ${score}</span></div>
      <div class="prog"><i style="width:${qi / QS.length * 100}%"></i></div>
      ${q.prompt}
      ${q.play || q.playLetter ? `<div class="center"><button class="btn" id="qplay" style="font-size:20px">🔊 Nghe lại</button></div>` : ""}
      <div class="opts">${q.opts.map(o => `<button class="opt">${esc(o)}</button>`).join("")}</div>
      <div class="fb" id="qfb"></div>
      <div style="text-align:right;margin-top:8px"><button class="btn" id="qnext" hidden>Câu tiếp ➜</button></div>`;
    const play = () => { stop(); if (q.play) speak(q.play); if (q.playLetter) sayLetter(q.playLetter); };
    if (q.play || q.playLetter) { $("#qplay").onclick = play; setTimeout(play, 250); }
    if (q.sayFirst) setTimeout(() => speak(q.say), 250);
    let done = false;
    box.querySelectorAll(".opt").forEach(b => b.onclick = async () => {
      if (done) return; done = true;
      const ok = b.textContent === q.ans; if (ok) score++;
      box.querySelectorAll(".opt").forEach(x => { if (x.textContent === q.ans) x.classList.add("ok"); else if (x === b) x.classList.add("no"); });
      const fb = $("#qfb"); fb.className = "fb " + (ok ? "ok" : "no");
      fb.innerHTML = (ok ? ["Richtig! ✅", "Sehr gut! 🌟", "Chính xác! 🎉", "Super! 👏"][Math.random() * 4 | 0] : `Chưa đúng — đáp án: <b>${esc(q.ans)}</b>`) +
        (q.extra ? ` <span class="en">${esc(q.extra)}</span>` : "") + (q.why ? `<div style="font-weight:500;color:var(--muted);margin-top:4px">💡 ${q.why}</div>` : "");
      $(".qbar span:last-child").textContent = "Đúng: " + score;
      const nx = $("#qnext"); nx.hidden = false; nx.onclick = () => { qi++; showQ(); };
      stop(); if (q.sayLetter) sayLetter(q.sayLetter); else if (q.say) speak(q.say);
    });
  }
  function showResult() {
    const pct = Math.round(score / QS.length * 100);
    const best = store.get("best-" + L.num, 0); if (pct > best) store.set("best-" + L.num, pct);
    const msg = pct >= 90 ? "Ausgezeichnet! Xuất sắc 🏆" : pct >= 70 ? "Gut gemacht! Làm tốt lắm 👍 Bạn có thể sang bài tiếp." : "Weiter üben! Ôn lại phần trên rồi làm lại nhé 💪";
    $("#qbox").innerHTML = `<div class="center"><div class="result">${pct}%</div><p>${score}/${QS.length} câu đúng</p><p><b>${msg}</b></p>
      <button class="btn" id="qagain">🔄 Làm lại</button></div>`;
    $("#qagain").onclick = () => { QS = makeQuestions(); qi = 0; score = 0; showQ(); };
  }

  /* ---------- trang mục lục ---------- */
  function renderIndex() {
    document.body.innerHTML = topbar("index.html") + `<main class="wrap">
      <div class="cover">
        <div class="kicker">Deutsch-Heft · German Notebook</div>
        <h1>📓 Sổ tay học tiếng Đức</h1>
        <p class="tri">Học từ con số 0, mỗi bài một trang, có đối chiếu <span class="en noflag">🇬🇧 tiếng Anh</span> và <span class="vi noflag">🇻🇳 tiếng Việt</span>.</p>
      </div>
      <div class="quick">
        <a class="qcard" href="lich-hoc-a1.html"><b>📅 Lịch học A1</b><span>91 ngày · checklist từng ngày</span></a>
        <a class="qcard" href="games.html"><b>🎮 Sân chơi</b><span>5 trò chơi, XP, cấp độ, chuỗi ngày</span></a>
        <a class="qcard" href="https://phihung0131.github.io/hoc-tieng-duc/anki/tieng-duc-a1.apkg"><b>🃏 Bộ thẻ Anki A1</b><span>Tải file .apkg · hướng dẫn trong Lịch học</span></a>
      </div>
      ${[1, 2, 3].map(m => {
        const ls = LIST.filter(x => (x.month || 1) === m);
        if (!ls.length) return "";
        const titles = { 1: "Tháng 1 · Nền tảng", 2: "Tháng 2 · Cuộc sống hằng ngày", 3: "Tháng 3 · Thành phố, sức khỏe & quá khứ" };
        const done = ls.filter(x => store.get("best-" + x.num, 0) >= 70).length;
        return `<h2 class="mhead">A1 · ${titles[m]} <span class="muted">${done}/${ls.length}</span></h2><div class="lessons">${ls.map(x => {
          const b = store.get("best-" + x.num, null);
          return `<a class="lcard" href="lessons/${x.file}"><div class="num">${x.num}</div>
            <div><div class="t">${esc(x.vi)}</div><div class="s">🇩🇪 ${esc(x.de)} · <span class="en noflag">🇬🇧 ${esc(x.en)}</span></div></div>
            <span class="badge ${b >= 70 ? "done" : ""}">${b == null ? "Chưa học" : b >= 70 ? "✓ " + b + "%" : b + "%"}</span></a>`;
        }).join("")}</div>`;
      }).join("")}
      <div class="lessons"><div class="lcard soon"><div class="num">A2</div><div><div class="t">Giai đoạn A2</div><div class="s">Sẽ được thêm sau khi xong A1</div></div><span class="badge">Sắp có</span></div></div>
      <section class="sec how"><h2><span class="n">?</span>Cách dùng sổ tay</h2><ul>
        <li>🔊 Chạm vào bất kỳ chữ tiếng Đức nào để nghe phát âm. Chạm vào dòng 🇬🇧 để nghe tiếng Anh.</li>
        <li>🙈 Bấm <b>EN</b> / <b>VI</b> trên thanh trên cùng để ẩn bản dịch và tự kiểm tra trí nhớ.</li>
        <li>🐢 Kéo thanh tốc độ để đọc chậm lại.</li>
        <li>🎯 Mỗi bài có phần luyện tập cuối trang. Đạt từ 70% trở lên thì sang bài tiếp.</li>
        <li>🎨 Màu danh từ: <b class="g-der">der</b> = giống đực, <b class="g-die">die</b> = giống cái, <b class="g-das">das</b> = giống trung.</li>
      </ul></section>
      <footer>Tiến độ được lưu trên trình duyệt của bạn.</footer></main>`;
    bindTop();
  }

  /* ---------- trang lịch học (checklist từng ngày) ---------- */
  function renderSchedule() {
    const S = window.SCHEDULE, lv = S.level, KEY = "chk-" + lv;
    const DAY = 864e5;
    const isoToday = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
    let start = store.get("start-" + lv, null);
    if (!start) { start = isoToday(); store.set("start-" + lv, start); }
    let chk = store.get(KEY, {});
    const allDays = S.weeks.flatMap(w => w.days);
    const total = allDays.reduce((s, d) => s + d.items.length, 0);
    const WD = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
    const dateOf = n => new Date(Date.parse(start + "T00:00:00") + (n - 1) * DAY);
    const fmt = dt => `${WD[dt.getDay()]}, ${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const todayN = () => Math.floor((Date.parse(isoToday() + "T00:00:00") - Date.parse(start + "T00:00:00")) / DAY) + 1;
    const doneIn = d => d.items.filter((_, i) => chk[d.d + "-" + i]).length;

    const guide = `
      <details class="sec gd" open><summary><h2><span class="n">1</span>Mỗi ngày học như thế nào? (75 phút)</h2></summary>
        <p>Ngày thường học <b>khoảng 75 phút</b>. Ngày 6 và 7 của mỗi tuần là <b>buổi dài (~2 giờ)</b>, nên chọn ngày bắt đầu là thứ Hai để hai buổi này rơi vào cuối tuần.</p>
        <ol class="steps">
          <li><b>10 phút Anki</b>, luôn làm đầu tiên: ôn thẻ đến hạn trước, rồi học thẻ mới của bài đang học.</li>
          <li><b>25–30 phút bài mới trong sổ tay</b>: chạm nghe <i>mọi</i> từ, đọc to theo. Lần 2 bấm nút <b>VI</b> để che nghĩa và tự kiểm tra.</li>
          <li><b>15 phút nghe</b>: <b>2 tuần đầu</b> chơi Sân chơi và nghe lại hội thoại trong sổ tay (chưa xem video tiếng Đức, vì chưa đủ từ để hiểu). <b>Từ tuần 3</b> xem một tập Nicos Weg A1 (video khoảng 2 phút, kèm bài tập): mở bản <b>tiếng Anh</b>, đọc phần Script bên cạnh, xem 2 lần, lần 2 nói nhại theo. Chỉ cần nhận ra vài từ quen là đạt.</li>
          <li><b>10–20 phút viết hoặc nói</b>: làm đúng đề trong checklist, viết tay vào một quyển vở riêng.</li>
        </ol>
        <div class="box">💡 Bài học 3 ngày: <b>Ngày 1</b> từ vựng → <b>Ngày 2</b> ngữ pháp và hội thoại → <b>Ngày 3</b> luyện tập, viết và nói. Luyện tập phải đạt <b>≥ 70%</b> rồi mới sang bài mới.</div>
      </details>
      <details class="sec gd"><summary><h2><span class="n">2</span>Tài liệu cho giai đoạn A1</h2></summary>
        <table class="tbl"><tr><th>Tài liệu</th><th>Dùng để</th><th>Khi nào</th></tr>
          <tr><td><b>Sổ tay này</b> (Bài 1–25)</td><td>Tài liệu chính: từ vựng, ngữ pháp, hội thoại, luyện tập</td><td>Mỗi ngày</td></tr>
          <tr><td><b>Bộ thẻ Anki A1</b></td><td>Nhớ từ lâu dài (thẻ được tạo từ chính các bài trong sổ tay)</td><td>Mỗi ngày, 10 phút</td></tr>
          <tr><td><a href="https://learngerman.dw.com/en/nicos-weg/c-36519789" target="_blank" rel="noopener"><b>DW – Nicos Weg A1 (bản tiếng Anh)</b></a></td><td>Nghe tình huống thật: 76 tập ngắn, có Script và bài tập bằng tiếng Anh. DW không có tiếng Việt; nếu trang hiện tiếng khác, vào menu ☰ → Langue/Language → English. Miễn phí</td><td>Từ tuần 3, 1 tập/ngày</td></tr>
          <tr><td><a href="https://www.youtube.com/@EasyGerman" target="_blank" rel="noopener"><b>Easy German</b></a> (YouTube)</td><td>Phỏng vấn người Đức trên phố, có phụ đề Đức + Anh</td><td>Chủ nhật</td></tr>
          <tr><td><a href="https://www.goethe.de/ins/vn/de/m/sta/hcm/prf/gzsd1/ueb.html" target="_blank" rel="noopener"><b>Đề thi thử Goethe A1</b></a> (Übungssatz 01, 02)</td><td>Thi thử đúng định dạng, có file nghe và đáp án</td><td>Tuần 13</td></tr>
          <tr><td>Giáo trình Menschen A1 / Netzwerk neu A1 <i>(không bắt buộc)</i></td><td>Làm thêm bài tập cùng chủ đề</td><td>Buổi dài</td></tr>
        </table>
      </details>
      <details class="sec gd"><summary><h2><span class="n">3</span>Cài bộ thẻ Anki</h2></summary>
        <ol class="steps">
          <li>Cài <b>Anki</b> trên máy tính (miễn phí, apps.ankiweb.net) hoặc <b>AnkiDroid</b> trên Android (miễn phí). iPhone dùng AnkiMobile (trả phí).</li>
          <li>Tải file <a href="https://phihung0131.github.io/hoc-tieng-duc/anki/tieng-duc-a1.apkg"><b>tieng-duc-a1.apkg</b></a> rồi mở bằng Anki (File → Import).</li>
          <li>Bộ thẻ chia thành các deck con <b>Bài 01 … Bài 25</b>. Mỗi từ có 2 thẻ: Đức → nghĩa và nghĩa → Đức. Thẻ tự đọc tiếng Đức nếu máy có giọng Deutsch.</li>
          <li>Chỉ học deck con của bài <b>đang học</b>, không học trước. Đặt <b>New cards/day = 20</b>.</li>
          <li>Bấm <b>Again</b> nếu quên, <b>Good</b> nếu nhớ. Đừng bấm Easy quá nhiều.</li>
        </ol>
        <div class="box">⚠️ Nếu bạn mở sổ tay trong khung xem của Claude, nút tải file có thể không hoạt động. Hãy mở bản trên GitHub Pages để tải.</div>
      </details>
      <details class="sec gd"><summary><h2><span class="n">4</span>Nếu bị chậm lịch</h2></summary>
        <ul>
          <li>Trễ 1–2 ngày: bỏ phần "Nếu có giáo trình" và gộp vào buổi dài cuối tuần.</li>
          <li>Trễ hơn 1 tuần: bấm <b>Đổi ngày bắt đầu</b> lùi lại, đừng học dồn. Anki thì vẫn làm mỗi ngày.</li>
          <li>Ngày quá bận: chỉ làm Anki 10 phút. Giữ chuỗi ngày quan trọng hơn học nhiều.</li>
        </ul>
      </details>`;

    document.title = "Lịch học " + lv + " · Sổ tay tiếng Đức";
    document.body.innerHTML = topbar("index.html") + `<main class="wrap">
      <div class="flag"><i></i><i></i><i></i></div>
      <div class="kicker">Lộ trình ${lv} · 13 tuần · 91 ngày</div>
      <h1>📅 Lịch học ${lv} từng ngày</h1>
      <p class="tri">Đánh dấu từng việc khi làm xong. Tiến độ được lưu trên trình duyệt này.</p>
      <div class="stats" id="stats"></div>
      <div class="startrow"><label>Ngày bắt đầu: <input type="date" id="start" value="${start}"></label>
        <button class="btn sm" id="gotoday">📍 Đến hôm nay</button></div>
      ${guide}
      <div id="weeks"></div>
      <footer>Muốn bắt đầu lại từ đầu? <button class="tg" id="reset">Xóa toàn bộ đánh dấu</button></footer>
    </main>`;
    bindTop();

    function stats() {
      const done = Object.values(chk).filter(Boolean).length;
      const daysDone = allDays.filter(d => doneIn(d) === d.items.length).length;
      const t = todayN();
      $("#stats").innerHTML = `
        <div><b>${t < 1 ? "Chưa bắt đầu" : t > 91 ? "Đã hết 91 ngày" : "Ngày " + t}</b><span>hôm nay</span></div>
        <div><b>${daysDone}/91</b><span>ngày hoàn thành</span></div>
        <div><b>${Math.round(done / total * 100)}%</b><span>${done}/${total} việc</span></div>
        <div class="bar"><i style="width:${done / total * 100}%"></i></div>`;
    }
    function render() {
      const t = todayN();
      $("#weeks").innerHTML = S.weeks.map(w => {
        const cur = w.days.some(d => d.d === t);
        const wd = w.days.filter(d => doneIn(d) === d.items.length).length;
        return `<details class="sec week" ${cur ? "open" : ""} id="w${w.w}"><summary><h2><span class="n">T${w.w}</span>${esc(w.title)}</h2>
          <span class="wmeta">Bài ${w.lessons.join(", ")} · ${wd}/7 ngày ✓</span></summary>
          ${w.days.map(d => {
            const dn = doneIn(d), full = dn === d.items.length, mins = d.items.reduce((s, i) => s + i.m, 0);
            return `<div class="day ${d.d === t ? "today" : ""} ${full ? "full" : ""}" id="d${d.d}">
              <div class="dh"><div><b>Ngày ${d.d}</b> · <span class="muted">${fmt(dateOf(d.d))}</span>${d.d === t ? ' <span class="badge now">Hôm nay</span>' : ""}<div class="dl">${esc(d.label)}</div></div>
                <div class="dr">${d.lesson ? `<a class="btn sm" href="lessons/bai-${String(d.lesson).padStart(2, "0")}.html">Mở Bài ${d.lesson} →</a>` : ""}<span class="muted">${dn}/${d.items.length} · ~${mins}′</span></div></div>
              <ul class="chk">${d.items.map((it, i) => `<li><label><input type="checkbox" data-k="${d.d}-${i}" ${chk[d.d + "-" + i] ? "checked" : ""}><span>${esc(it.t)}</span>${it.m ? `<em>${it.m}′</em>` : ""}</label></li>`).join("")}</ul></div>`;
          }).join("")}</details>`;
      }).join("");
      document.querySelectorAll("[data-k]").forEach(cb => cb.onchange = () => {
        chk[cb.dataset.k] = cb.checked; if (!cb.checked) delete chk[cb.dataset.k];
        store.set(KEY, chk);
        const dayEl = cb.closest(".day"), d = allDays.find(x => "d" + x.d === dayEl.id);
        const dn = doneIn(d); dayEl.classList.toggle("full", dn === d.items.length);
        dayEl.querySelector(".dr .muted").textContent = `${dn}/${d.items.length} · ~${d.items.reduce((s, i) => s + i.m, 0)}′`;
        stats();
      });
      stats();
    }
    $("#start").onchange = e => { if (e.target.value) { start = e.target.value; store.set("start-" + lv, start); render(); } };
    $("#gotoday").onclick = () => {
      const t = Math.min(91, Math.max(1, todayN())), el = $("#d" + t);
      if (el) { el.closest("details").open = true; el.scrollIntoView({ behavior: "smooth", block: "start" }); }
    };
    $("#reset").onclick = () => {
      const b = $("#reset");
      if (b.dataset.sure) { chk = {}; store.set(KEY, chk); render(); b.textContent = "Đã xóa"; delete b.dataset.sure; }
      else { b.dataset.sure = 1; b.textContent = "Bấm lần nữa để xác nhận xóa"; }
    };
    render();
  }

  window.DT = { speak, stop, store };
  if (window.SCHEDULE) renderSchedule(); else if (L) renderLesson(); else renderIndex();
})();
