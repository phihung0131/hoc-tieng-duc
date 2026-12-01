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
        <div class="toc">${L.sections.map((s, i) => `<a href="#s${i}">${i + 1}. ${esc(s.short || s.title)}</a>`).join("")}<a href="#quiz">🎯 Luyện tập</a></div></div>
      ${secs}
      <section class="sec" id="quiz"><h2><span class="n">✓</span>Luyện tập · Übung · Practice</h2><div id="qbox"></div></section>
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
      <div class="lessons">${LIST.map(x => {
        const b = store.get("best-" + x.num, null);
        return `<a class="lcard" href="lessons/${x.file}"><div class="num">${x.num}</div>
          <div><div class="t">${esc(x.vi)}</div><div class="s">🇩🇪 ${esc(x.de)} · <span class="en noflag">🇬🇧 ${esc(x.en)}</span></div></div>
          <span class="badge ${b >= 70 ? "done" : ""}">${b == null ? "Chưa học" : b >= 70 ? "✓ " + b + "%" : b + "%"}</span></a>`;
      }).join("")}
        <div class="lcard soon"><div class="num">${LIST.length + 1}</div><div><div class="t">Bài tiếp theo…</div><div class="s">Sẽ được thêm vào đây</div></div><span class="badge">Sắp có</span></div>
      </div>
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

  window.DT = { speak, stop, store };
  if (L) renderLesson(); else renderIndex();
})();
