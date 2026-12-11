"use strict";
/* forgot.js - Quên mã khóa: đăng nhập lại Locket để tạo mã MỚI (mã cũ vô hiệu) */
(function () {
  if (typeof api !== "function" || typeof el !== "function") return;
  var reset = false, note = null;
  function loginForm() { return document.getElementById("form-login"); }
  function mark(on) {
    reset = on;
    var f = loginForm(); if (!f) return;
    if (note) { note.remove(); note = null; }
    if (on) { note = el("p", { class: "fine", style: { color: "#ffd479" } }, "Đang tạo lại mã khóa: đăng nhập tài khoản Locket để nhận mã mới. Mã cũ sẽ không dùng được nữa."); f.insertBefore(note, f.firstChild); }
  }
  var _api = api;
  api = async function (path, opts) {
    if (path === "/api/login" && reset && opts && opts.json) {
      opts = Object.assign({}, opts, { json: Object.assign({}, opts.json, { reset_code: true }) });
      var r = await _api.call(this, path, opts); mark(false); return r;
    }
    return _api.call(this, path, opts);
  };
  function mount() {
    var form = document.getElementById("form-lock"), other = document.getElementById("lock-other");
    if (!form || !other || document.getElementById("lock-forgot")) return;
    var b = el("button", { class: "btn block", type: "button", id: "lock-forgot" }, el("span", { class: "btn-label" }, "Quên mã khóa? Tạo mã mới"));
    b.addEventListener("click", function () { if (typeof showLogin === "function") { showLogin(true); mark(true); } });
    form.insertBefore(b, other);
  }
  mount();
  /* nút thoát chế độ tạo lại mã khi quay về màn khoá */
  var o = document.getElementById("lock-other"); if (o) o.addEventListener("click", function () { mark(false); }, true);
})();
