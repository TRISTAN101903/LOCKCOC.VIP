"use strict";
/* ratio.js - chọn tỷ lệ khung khi chụp/quay: 1:1, 4:5, 3:4, 9:16, 4:3, 16:9. Ảnh/video đăng lên đúng tỷ lệ đã chụp. */
(function () {
  var pg = document.getElementById("page-camera"), vf = document.getElementById("viewfinder");
  if (!pg || !vf || typeof cam === "undefined") return;
  var LIST = [["1:1", 1], ["4:5", 4 / 5], ["3:4", 3 / 4], ["9:16", 9 / 16], ["4:3", 4 / 3], ["16:9", 16 / 9]], idx = 0;
  try { var s = localStorage.getItem("lc_ratio"); for (var i = 0; i < LIST.length; i++) if (LIST[i][0] === s) idx = i; } catch (e) { idx = 0; }
  var btn = document.createElement("button"); btn.type = "button"; btn.className = "ratio-btn"; btn.setAttribute("aria-label", "Đổi tỷ lệ khung");
  var ico = document.createElement("i"), txt = document.createElement("span"); btn.append(ico, txt); vf.appendChild(btn);
  function plain() {
    if (pg.classList.contains("booth-on")) return false;
    var on = document.querySelector(".cam-modes .mode-pill.on:not(.tool)");
    return !on || on.textContent.trim() === "Ảnh";
  }
  function overlays(W, H) {
    var cs = vf.querySelectorAll("canvas.fx-canvas, canvas.look-canvas");
    for (var k = 0; k < cs.length; k++) { if (cs[k].width !== W || cs[k].height !== H) { cs[k].width = W; cs[k].height = H; } }
  }
  function sync() {
    var ok = plain(), r = ok ? LIST[idx][1] : 1;
    cam.ratio = r; vf.style.aspectRatio = String(r); vf.dataset.rv = String(r);
    var W = r >= 1 ? 540 : Math.round(540 * r), H = r >= 1 ? Math.round(540 / r) : 540; overlays(W, H);
    btn.classList.toggle("hidden", !ok); txt.textContent = LIST[idx][0];
    ico.style.aspectRatio = String(r >= 1 ? r : r); ico.style.width = r >= 1 ? "16px" : Math.round(16 * r) + "px"; ico.style.height = r >= 1 ? Math.round(16 / r) + "px" : "16px";
    if (window.lcFit) window.lcFit();
  }
  btn.addEventListener("click", function (e) {
    e.stopPropagation(); if (rec.active) return;
    idx = (idx + 1) % LIST.length; try { localStorage.setItem("lc_ratio", LIST[idx][0]); } catch (x) { /* bỏ qua */ }
    sync(); if (typeof haptic === "function") haptic(8);
  });
  btn.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  if (window.MutationObserver) {
    var mo = new MutationObserver(function () { sync(); });
    mo.observe(pg, { attributes: true, attributeFilter: ["class"] });
    var mp = pg.querySelector(".cam-modes"); if (mp) mo.observe(mp, { attributes: true, subtree: true, attributeFilter: ["class"] });
  }
  var mt = 0; setTimeout(sync, 200); setTimeout(sync, 1200);
  window.lcRatio = { sync: sync, get label() { return LIST[idx][0]; } };
})();
