"use strict";
/* rollcall.js - Rollcall tuần: gom tối đa 6 ảnh bạn đăng trong 7 ngày gần nhất thành một tấm ảnh để đăng lại */
(function () {
  if (typeof el !== "function" || typeof openOverlay !== "function") return;
  var LAY = {
    1: [[0, 0, 1, 1]],
    2: [[0, 0, 1, .495], [0, .505, 1, .495]],
    3: [[0, 0, 1, .495], [0, .505, .495, .495], [.505, .505, .495, .495]],
    4: [[0, 0, .495, .495], [.505, 0, .495, .495], [0, .505, .495, .495], [.505, .505, .495, .495]],
    5: [[0, 0, .495, .495], [.505, 0, .495, .495], [0, .505, .323, .495], [.339, .505, .323, .495], [.677, .505, .323, .495]],
    6: [[0, 0, .323, .495], [.339, 0, .323, .495], [.677, 0, .323, .495], [0, .505, .323, .495], [.339, .505, .323, .495], [.677, .505, .323, .495]]
  };
  function pad(n) { return String(n).padStart(2, "0"); }
  function dm(ts) { var d = new Date(ts * 1000); return pad(d.getDate()) + "/" + pad(d.getMonth() + 1); }
  function pick(all) {
    var from = Date.now() / 1000 - 7 * 86400, mine = all.filter(function (m) { return m._mine && !m.video && (m.ts || 0) >= from; });
    if (mine.length > 6) { var step = mine.length / 6, out = []; for (var i = 0; i < 6; i++) out.push(mine[Math.floor(i * step)]); mine = out; }
    return mine.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
  }
  function loadImg(url) {
    return new Promise(function (res) {
      var im = new Image(); im.crossOrigin = "anonymous"; var t = setTimeout(function () { res(null); }, 6000);
      im.onload = function () { clearTimeout(t); res(im); }; im.onerror = function () { clearTimeout(t); res(null); }; im.src = url;
    });
  }
  function cover(ctx, im, x, y, w, h) {
    var r = im.naturalWidth / im.naturalHeight, tr = w / h, sw, sh;
    if (r > tr) { sh = im.naturalHeight; sw = sh * tr; } else { sw = im.naturalWidth; sh = sw / tr; }
    ctx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
  }
  async function render(items, range) {
    var W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
    var x = c.getContext("2d"), M = 54, top = 214, gh = H - top - 120, gw = W - M * 2, lay = LAY[items.length], G = 0;
    x.fillStyle = "#14120d"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#d9b25a"; x.font = "700 78px system-ui, 'Segoe UI', Roboto, sans-serif"; x.textBaseline = "alphabetic"; x.fillText("Rollcall", M, 128);
    x.fillStyle = "rgba(255,255,255,.62)"; x.font = "500 34px system-ui, 'Segoe UI', Roboto, sans-serif"; x.fillText("Tuần " + range, M, 176);
    var ims = await Promise.all(items.map(function (m) { return loadImg(m.image); }));
    lay.forEach(function (r, i) {
      var rx = M + r[0] * gw, ry = top + r[1] * gh, rw = r[2] * gw, rh = r[3] * gh;
      x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
      if (ims[i]) cover(x, ims[i], rx, ry, rw, rh); else { x.fillStyle = "#2a251a"; x.fillRect(rx, ry, rw, rh); }
      x.restore();
    });
    x.fillStyle = "rgba(255,255,255,.5)"; x.font = "500 30px system-ui, 'Segoe UI', Roboto, sans-serif"; x.textAlign = "left"; x.fillText("LockCOC", M, H - 54);
    x.textAlign = "right"; x.fillText(items.length + " khoảnh khắc", W - M, H - 54);
    return new Promise(function (res, rej) { try { c.toBlob(function (b) { b ? res(b) : rej(new Error("toBlob")); }, "image/jpeg", 0.92); } catch (e) { rej(e); } });
  }
  async function open() {
    if (typeof window.lcLoadAll !== "function") return toast("Chưa tải được ảnh, thử lại sau", "error");
    var all; try { all = await window.lcLoadAll(); } catch (e) { return toast("Chưa tải được ảnh của bạn", "error"); }
    var items = pick(all);
    if (items.length < 2) return toast("Tuần này bạn mới đăng " + items.length + " ảnh. Cần ít nhất 2 ảnh để tạo Rollcall.", "msg");
    var range = dm(items[0].ts) + " – " + dm(items[items.length - 1].ts);
    var ov = openOverlay("rc-ov"), poster = el("div", { class: "rc-poster" }), grid = el("div", { class: "rc-grid" });
    LAY[items.length].forEach(function (r, i) {
      var cell = el("div", { class: "rc-cell" }); cell.style.left = r[0] * 100 + "%"; cell.style.top = r[1] * 100 + "%"; cell.style.width = r[2] * 100 + "%"; cell.style.height = r[3] * 100 + "%";
      cell.appendChild(imgEl(safeUrl(items[i].image))); grid.appendChild(cell);
    });
    poster.append(el("div", { class: "rc-head" }, el("b", {}, "Rollcall"), el("span", {}, "Tuần " + range)), grid,
      el("div", { class: "rc-foot" }, el("span", {}, "LockCOC"), el("span", {}, items.length + " khoảnh khắc")));
    var post = el("button", { class: "btn primary", type: "button" }, el("span", { class: "btn-label" }, "Đăng Rollcall")), close = el("button", { class: "btn small", type: "button" }, el("span", { class: "btn-label" }, "Đóng"));
    close.addEventListener("click", function () { closeOverlay(ov); });
    post.addEventListener("click", async function () {
      post.disabled = true; post.querySelector(".btn-label").textContent = "Đang ghép ảnh…";
      try { var blob = await render(items, range); closeOverlay(ov); openEditor({ kind: "photo", image: blob, name: "rollcall.jpg" }); }
      catch (e) { post.disabled = false; post.querySelector(".btn-label").textContent = "Đăng Rollcall"; toast("Không xuất được ảnh (ảnh nguồn chặn sao chép). Bạn có thể chụp màn hình tấm này.", "error"); }
    });
    ov.append(el("div", { class: "rc-wrap" }, poster, el("div", { class: "rc-act" }, post, close)));
  }
  window.lcRollcall = { open: open };
})();
