"use strict";
/* uisound.js - âm thanh giao diện êm tai (tạo bằng WebAudio, không tải file): chuyển mục, chạm nút, mở/đóng bảng, báo thành công/lỗi */
(function () {
  var KEY = "lc_uisnd", ac = null, last = 0, master = null;
  function on() { try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; } }
  function set(v) { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) { /* bỏ qua */ } }
  function ctx() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return ac; }
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    try { ac = new A(); master = ac.createGain(); master.gain.value = 0.8; var c = ac.createDynamicsCompressor(); master.connect(c); c.connect(ac.destination); } catch (e) { ac = null; }
    return ac;
  }
  function tone(f, t, d, v, type, f2) {
    var o = ac.createOscillator(), g = ac.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.03);
  }
  function whoosh(t, up) {
    var len = Math.floor(ac.sampleRate * 0.2), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0), i;
    for (i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len);
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = "bandpass"; f.Q.value = 1.1;
    f.frequency.setValueAtTime(up ? 380 : 1500, t); f.frequency.exponentialRampToValueAtTime(up ? 1500 : 380, t + 0.18);
    g.gain.value = 0.07; s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  var NOTES = { feed: 523.25, friends: 587.33, camera: 659.25, plus: 783.99, chat: 698.46, me: 880 };
  var snd = {
    tab: function (p) { var t = ac.currentTime, f = NOTES[p] || 660; tone(f, t, 0.16, 0.085, "sine"); tone(f * 2, t, 0.09, 0.02, "triangle"); },
    tap: function () { var t = ac.currentTime; tone(1500, t, 0.035, 0.035, "sine", 1100); },
    open: function () { var t = ac.currentTime; whoosh(t, true); tone(440, t, 0.14, 0.04, "sine", 660); },
    close: function () { var t = ac.currentTime; whoosh(t, false); tone(520, t, 0.12, 0.03, "sine", 340); },
    ok: function () { var t = ac.currentTime; tone(784, t, 0.14, 0.07); tone(1175, t + 0.08, 0.22, 0.06); },
    error: function () { var t = ac.currentTime; tone(262, t, 0.16, 0.07, "triangle"); tone(196, t + 0.11, 0.22, 0.07, "triangle"); }
  };
  function play(name, arg, gap) {
    if (!on()) return; var n = performance.now(); if (n - last < (gap || 45)) return;
    if (!ctx()) return; last = n; try { snd[name](arg); } catch (e) { /* bỏ qua */ }
  }
  window.lcUiSound = { play: play, on: on, set: set };

  document.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest("#shutter, #btn-video, .no-snd, input, textarea, .scrim")) return;
    var nb = t.closest("#nav button");
    if (nb) { play("tab", nb.dataset.go, 20); return; }
    if (t.closest("button, .chip, .mode-pill, [role=tab], [role=button], a[href], .pl-row, .pick-row, .nb-card")) play("tap");
  }, true);

  /* báo kết quả, mở/đóng bảng */
  if (typeof toast === "function") { var _t = toast; toast = function (m, type) { var r = _t.apply(this, arguments); play(type === "error" ? "error" : "ok", 0, 300); return r; }; }
  if (typeof openOverlay === "function") { var _o = openOverlay; openOverlay = function () { play("open", 0, 150); return _o.apply(this, arguments); }; }
  if (typeof closeOverlay === "function") { var _c = closeOverlay; closeOverlay = function (o) { if (o && !o._closing) play("close", 0, 150); return _c.apply(this, arguments); }; }
  if (typeof bottomSheet === "function") { var _b = bottomSheet; bottomSheet = function () { play("open", 0, 150); var r = _b.apply(this, arguments); if (r && r.close) { var cl = r.close; r.close = function () { play("close", 0, 150); return cl.apply(this, arguments); }; } return r; }; }

  /* công tắc trong Hồ sơ */
  function mount() {
    var host = document.querySelector("#page-me .me-actions"); if (!host) return false; if (host.querySelector(".ui-snd")) return true;
    var lab = function () { return "Âm thanh giao diện: " + (on() ? "Bật" : "Tắt"); };
    var b = el("button", { class: "btn small ui-snd no-snd", type: "button" }, el("span", { class: "btn-label" }, lab()));
    b.addEventListener("click", function () { set(!on()); b.querySelector(".btn-label").textContent = lab(); if (on()) play("ok", 0, 0); });
    host.appendChild(b); return true;
  }
  if (!mount()) { var n = 0, iv = setInterval(function () { if (mount() || ++n > 40) clearInterval(iv); }, 500); }
})();
