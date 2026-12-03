/* Dùng chung mọi trang: chế độ sáng/tối + luyện viết (ä ö ü ß) */
(function () {
  "use strict";
  /* ---------- sáng / tối ---------- */
  var KEY = "dt-theme";
  function saved() { try { var v = JSON.parse(localStorage.getItem(KEY)); return v === "light" || v === "dark" ? v : null; } catch (e) { return null; } }
  function apply(t) { var r = document.documentElement; if (t) r.setAttribute("data-theme", t); else r.removeAttribute("data-theme"); }
  function current() { return saved() || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); }
  apply(saved());
  function mountBtn() {
    if (document.getElementById("dt-theme-btn")) return;
    var st = document.createElement("style");
    st.textContent = "#dt-theme-btn{position:fixed;right:14px;bottom:14px;z-index:60;width:46px;height:46px;border-radius:50%;border:1px solid var(--line,#ccc);background:var(--paper,#fff);color:var(--ink,#111);font-size:21px;line-height:1;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.25)}#dt-theme-btn:hover{transform:scale(1.07)}";
    var b = document.createElement("button");
    b.id = "dt-theme-btn"; b.type = "button";
    function paint() { var d = current() === "dark"; b.textContent = d ? "☀️" : "🌙"; b.title = d ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"; b.setAttribute("aria-label", b.title); }
    b.onclick = function () {
      var t = current() === "dark" ? "light" : "dark";
      try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {}
      apply(t); paint();
    };
    paint();
    document.head.appendChild(st); document.documentElement.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountBtn); else mountBtn();

  /* ---------- luyện viết ---------- */
  var SPECIAL = ["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"];
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var tidy = function (s) { return String(s == null ? "" : s).normalize("NFC").replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim(); };
  var punct = function (s) { return s.replace(/[.,!?;:…]/g, "").replace(/\s+/g, " ").trim(); };
  var fold = function (s) { return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss"); };
  var strip = function (s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss"); };
  var clean = function (s) { return String(s || "").replace(/\s*\(.*?\)/g, ""); };

  /* so sánh câu trả lời. ok=true là chấp nhận; msg là lời nhắn thêm */
  function check(input, answer) {
    var a = punct(tidy(clean(answer))), i = punct(tidy(input));
    if (!i) return { ok: false, kind: "empty", msg: "Bạn chưa viết gì." };
    if (i === a) return { ok: true, kind: "exact", msg: "" };
    var m = /^(der|die|das) (.+)$/.exec(a);
    if (i.toLowerCase() === a.toLowerCase()) return { ok: true, kind: "case", msg: "Đúng chữ! Nhớ viết hoa danh từ: <b>" + esc(a) + "</b>" };
    if (fold(i) === fold(a)) return { ok: true, kind: "alt", msg: "Đúng! Chuẩn là <b>" + esc(a) + "</b>. Viết ae/oe/ue/ss chỉ dùng khi bàn phím không có ä ö ü ß." };
    if (m && strip(i) === strip(m[2])) return { ok: false, kind: "noart", msg: "Thiếu mạo từ <b>der / die / das</b>." };
    if (strip(i) === strip(a)) return { ok: false, kind: "accent", msg: "Gần đúng rồi! Kiểm tra lại dấu <b>ä ö ü ß</b>." };
    return { ok: false, kind: "wrong", msg: "" };
  }
  function insertAt(input, c) {
    var s = input.selectionStart == null ? input.value.length : input.selectionStart, e2 = input.selectionEnd == null ? s : input.selectionEnd;
    input.value = input.value.slice(0, s) + c + input.value.slice(e2);
    var p = s + c.length; try { input.setSelectionRange(p, p); } catch (x) {}
  }
  var ALT = { KeyA: "ä", KeyO: "ö", KeyU: "ü", KeyS: "ß" };
  var COLON = { a: "ä", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü", s: "ß", S: "ß" };
  function field() {
    var i = document.createElement("input");
    i.type = "text"; i.className = "wi"; i.lang = "de";
    ["autocomplete", "autocorrect", "autocapitalize", "spellcheck"].forEach(function (k) { i.setAttribute(k, k === "spellcheck" ? "false" : k === "autocomplete" ? "off" : "off"); });
    i.setAttribute("enterkeyhint", "done"); i.setAttribute("placeholder", "Gõ tiếng Đức… (a: o: u: s: hoặc Alt+a/o/u/s)");
    /* gõ nhanh không cần chuột: Alt+a/o/u/s, hoặc gõ a: o: u: s: */
    i.addEventListener("keydown", function (e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && ALT[e.code]) {
        e.preventDefault(); var c = ALT[e.code]; insertAt(i, e.shiftKey && c !== "ß" ? c.toUpperCase() : c);
      }
    });
    i.addEventListener("input", function (e) {
      if (e.data !== ":") return;
      var pos = i.selectionStart, prev = i.value.charAt(pos - 2);
      if (pos >= 2 && COLON[prev]) { i.value = i.value.slice(0, pos - 2) + COLON[prev] + i.value.slice(pos); try { i.setSelectionRange(pos - 1, pos - 1); } catch (x) {} }
    });
    return i;
  }
  function bar(input) {
    var d = document.createElement("div"); d.className = "cbar"; d.setAttribute("role", "group"); d.setAttribute("aria-label", "Ký tự đặc biệt");
    SPECIAL.forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = c; b.setAttribute("aria-label", "chèn " + c);
      b.addEventListener("mousedown", function (e) { e.preventDefault(); });
      b.addEventListener("click", function () { input.focus(); insertAt(input, c); });
      d.appendChild(b);
    });
    return d;
  }
  function mask(ans, n) {
    var out = "", k = 0;
    for (var x = 0; x < ans.length; x++) { var ch = ans[x]; if (ch === " ") { out += "  "; continue; } out += (k < n ? ch : "_") + " "; k++; }
    return out.trim();
  }
  var BAD = /[€²→↔\/–…]/;
  function kind(de) {
    var c = tidy(clean(de));
    if (!c || BAD.test(c) || / - /.test(c)) return null;
    var toks = c.split(" ");
    if (toks.length <= 3 && !/[.,!?;:]/.test(c)) return "word";
    if (toks.length <= 9) return "phrase";
    return null;
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0; var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* bộ luyện viết dùng trong trang bài học */
  function trainer(root, items, o) {
    o = o || {};
    var W = [], P = [];
    items.forEach(function (it) { var k = kind(it.de); if (k === "word") W.push(it); else if (k === "phrase") P.push(it); });
    if (W.length < 4 && P.length < 4) return 0;
    var mode = W.length >= 4 ? "word" : "phrase", S;
    var store = o.store, bestKey = "wbest-" + o.key + "-";
    function pool() { return mode === "word" ? W : P; }
    function begin() { S = { list: shuffle(pool()).slice(0, 10), i: 0, ok: 0, hint: 0, done: false }; draw(); }
    function draw() {
      var seg = '<div class="seg">' + (W.length >= 4 ? '<button type="button" data-m="word" class="' + (mode === "word" ? "on" : "") + '">Từ vựng (' + W.length + ")</button>" : "") +
        (P.length >= 4 ? '<button type="button" data-m="phrase" class="' + (mode === "phrase" ? "on" : "") + '">Mẫu câu (' + P.length + ")</button>" : "") + "</div>";
      var best = store ? store.get(bestKey + mode, 0) : 0;
      if (S.i >= S.list.length) {
        var pct = Math.round(S.ok / S.list.length * 100);
        if (store && pct > best) { store.set(bestKey + mode, pct); best = pct; }
        root.innerHTML = '<div class="wr">' + seg + '<div class="wr-card"><div class="wr-big">' + (pct >= 80 ? "🎉" : pct >= 50 ? "👍" : "💪") + '</div><h3>' + S.ok + "/" + S.list.length + " đúng (" + pct + '%)</h3><p class="wr-note">Kỷ lục: ' + best + '%</p><button type="button" class="btn" id="wr-again">Luyện lại</button></div></div>';
        root.querySelector("#wr-again").onclick = begin; bindSeg(); return;
      }
      var it = S.list[S.i], ans = tidy(clean(it.de));
      root.innerHTML = '<div class="wr">' + seg + '<div class="wr-top"><span>Câu ' + (S.i + 1) + "/" + S.list.length + "</span><span>✔ " + S.ok + "</span></div>" +
        '<div class="wr-card"><div class="wr-q">' + esc(it.vi || "") + '</div><div class="wr-en">' + esc(it.en || "") + "</div>" +
        '<div class="wr-mask" aria-hidden="true">' + esc(mask(ans, S.hint)) + '</div><div id="wr-in"></div><div id="wr-bar"></div>' +
        '<div class="wr-btns"><button type="button" class="btn sm" id="wr-say">🔊 Nghe</button><button type="button" class="btn sm" id="wr-hint">💡 Gợi ý</button><button type="button" class="btn sm" id="wr-skip">Bỏ qua</button><button type="button" class="btn" id="wr-ok">Kiểm tra</button></div>' +
        '<div class="wr-fb" id="wr-fb" role="status"></div></div>' +
        '<p class="wr-tip"><b>Gõ nhanh không cần chuột:</b> <kbd>Alt</kbd>+<kbd>a</kbd>/<kbd>o</kbd>/<kbd>u</kbd>/<kbd>s</kbd> hoặc gõ <b>a:</b> <b>o:</b> <b>u:</b> <b>s:</b> để ra ä ö ü ß (ví dụ <b>Mu:tter</b> → Mütter). <kbd>Enter</kbd> để kiểm tra rồi sang câu tiếp. Điện thoại: giữ phím a / o / u / s. Danh từ viết hoa, kèm der / die / das.</p></div>';
      var inp = field(); root.querySelector("#wr-in").appendChild(inp); root.querySelector("#wr-bar").appendChild(bar(inp));
      var locked = false;
      function finish(ok, msg) {
        locked = true; if (ok) S.ok++;
        var fb = root.querySelector("#wr-fb");
        fb.innerHTML = (ok ? '<span class="ok">✔ Đúng!</span> ' : '<span class="bad">✘ Đáp án: <b>' + esc(ans) + "</b></span> ") + (msg || "");
        inp.readOnly = true;
        var b = root.querySelector("#wr-ok"); b.textContent = S.i + 1 >= S.list.length ? "Xem kết quả" : "Tiếp →"; b.onclick = nextQ;
        if (o.speak) o.speak(ans);
      }
      function nextQ() { S.i++; S.hint = 0; draw(); }
      function go() {
        if (locked) return nextQ();
        var r = check(inp.value, ans);
        if (r.kind === "empty") { root.querySelector("#wr-fb").innerHTML = '<span class="bad">' + r.msg + "</span>"; return; }
        finish(r.ok, r.msg);
      }
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } });
      root.querySelector("#wr-ok").onclick = go;
      root.querySelector("#wr-say").onclick = function () { if (o.speak) o.speak(ans); inp.focus(); };
      root.querySelector("#wr-hint").onclick = function () { if (locked) return; S.hint = Math.min(S.hint + 1, Math.max(1, ans.replace(/ /g, "").length - 1)); root.querySelector(".wr-mask").textContent = mask(ans, S.hint); inp.focus(); };
      root.querySelector("#wr-skip").onclick = function () { if (!locked) finish(false, ""); };
      bindSeg(); if (S.i > 0 || o.autofocus) inp.focus();
    }
    function bindSeg() { root.querySelectorAll(".seg button").forEach(function (b) { b.onclick = function () { mode = b.dataset.m; begin(); }; }); }
    begin();
    return Math.max(W.length, P.length);
  }
  window.DTWrite = { check: check, field: field, bar: bar, mask: mask, esc: esc, clean: clean, trainer: trainer };
})();
