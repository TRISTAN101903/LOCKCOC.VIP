"use strict";
/* imgfix.js - ảnh luôn là JPEG thật trước khi xem trước & đăng (sửa: xem trước vỡ ảnh + Locket báo 403 Permission denied) */
(function () {
  if (typeof openEditor !== "function" || typeof api !== "function") return;
  function head(blob) { return blob.slice(0, 16).arrayBuffer().then(function (b) { return new Uint8Array(b); }).catch(function () { return new Uint8Array(0); }); }
  function kind(h) {
    if (h.length >= 3 && h[0] === 0xFF && h[1] === 0xD8 && h[2] === 0xFF) return "jpeg";
    if (h.length >= 8 && h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4E && h[3] === 0x47) return "png";
    if (h.length >= 12 && h[0] === 0x52 && h[1] === 0x49 && h[2] === 0x46 && h[3] === 0x46 && h[8] === 0x57 && h[9] === 0x45) return "webp";
    if (h.length >= 12 && h[4] === 0x66 && h[5] === 0x74 && h[6] === 0x79 && h[7] === 0x70) return "heic";
    if (h.length >= 4 && h[0] === 0x47 && h[1] === 0x49 && h[2] === 0x46) return "gif";
    return "unknown";
  }
  function decode(blob) {
    return createImageBitmap(blob, { imageOrientation: "from-image" }).catch(function () { return createImageBitmap(blob); }).catch(function () {
      return new Promise(function (res, rej) {
        var u = URL.createObjectURL(blob), im = new Image();
        im.onload = function () { URL.revokeObjectURL(u); res(im); };
        im.onerror = function () { URL.revokeObjectURL(u); rej(new Error("decode")); };
        im.src = u;
      });
    });
  }
  function toJpeg(blob, maxSide, q) {
    return decode(blob).then(function (b) {
      var w = b.width || b.naturalWidth, h = b.height || b.naturalHeight;
      if (!w || !h) throw new Error("empty");
      var k = Math.min(1, maxSide / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
      var c = document.createElement("canvas"); c.width = cw; c.height = ch;
      var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cw, ch); x.imageSmoothingQuality = "high"; x.drawImage(b, 0, 0, cw, ch);
      if (b.close) try { b.close(); } catch (e) { /* bỏ qua */ }
      return new Promise(function (res, rej) {
        c.toBlob(function (o) {
          if (o && o.size > 0) return res(o);
          try {
            var bin = atob(c.toDataURL("image/jpeg", q).split(",")[1]), arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            res(new Blob([arr], { type: "image/jpeg" }));
          } catch (e) { rej(new Error("encode")); }
        }, "image/jpeg", q);
      });
    });
  }
  var BAD = "Không đọc được ảnh này (có thể là HEIC/định dạng lạ). Hãy chụp lại hoặc chọn ảnh JPG/PNG.";
  /* trả ảnh JPEG chuẩn; ảnh jpeg đã tốt & không từ thư viện thì giữ nguyên */
  async function clean(blob, force, maxSide, q) {
    if (!(blob instanceof Blob) || !blob.size) throw new Error("Ảnh bị trống, hãy chụp hoặc chọn lại.");
    var k = kind(await head(blob));
    if (k === "jpeg" && !force) { try { var t = await decode(blob); if (t && t.close) t.close(); return blob; } catch (e) { /* rơi xuống chuyển lại */ } }
    try { return await toJpeg(blob, maxSide || 2048, q || 0.92); } catch (e) { throw new Error(BAD); }
  }
  window.lcCleanImage = clean;

  var _oe = openEditor, reopened = false;
  openEditor = function (init) {
    if (!init || !init.image) return _oe.apply(this, arguments);
    var gallery = !!init.name && init.kind !== "video", self = this;
    function open(i) {
      var r = _oe.call(self, i);
      try {
        var ovs = document.querySelectorAll(".overlay"), ov = ovs[ovs.length - 1], im = ov && ov.querySelector(".preview img");
        if (im) im.addEventListener("error", function () {
          if (reopened) return; reopened = true; setTimeout(function () { reopened = false; }, 4000);
          clean(i.image, true, 2048, 0.92).then(function (nb) { var n = Object.assign({}, i, { image: nb }); try { closeOverlay(ov); } catch (e) { /* bỏ qua */ } _oe.call(self, n); }).catch(function (e) { toast(e.message, "error"); });
        });
      } catch (e) { /* bỏ qua */ }
      return r;
    }
    if (!gallery && init.image.size > 0 && init.image.type === "image/jpeg") return open(init);
    return clean(init.image, gallery, 2048, 0.92).then(function (nb) { return open(Object.assign({}, init, { image: nb })); }).catch(function (e) { toast(e.message || BAD, "error"); });
  };

  var _api = api;
  function copyForm(f) { var n = new FormData(); f.forEach(function (v, k) { if (v instanceof Blob) n.append(k, v, v.name || (k === "image" ? "photo.jpg" : "file")); else n.append(k, v); }); return n; }
  function is403(e) { return /403|permission denied|upload transfer/i.test((e && e.message) || ""); }
  api = async function (path, opts) {
    if (path === "/api/post" && opts && opts.form instanceof FormData) {
      var im = opts.form.get("image");
      opts.form.set("image", await clean(im, false, 2048, 0.92), "photo.jpg");
      try { return await _api.call(this, path, opts); }
      catch (e) {
        if (!is403(e)) throw e;
        /* Locket từ chối lần đầu: nén lại nhỏ hơn rồi thử đúng 1 lần */
        var f2 = copyForm(opts.form);
        try { f2.set("image", await clean(im, true, 1440, 0.86), "photo.jpg"); } catch (er) { throw e; }
        try { return await _api.call(this, path, Object.assign({}, opts, { form: f2 })); }
        catch (e2) {
          if (is403(e2)) throw new Error("Locket từ chối tải ảnh (403). Hãy bấm Hồ sơ → Đăng xuất rồi đăng nhập lại Locket, sau đó đăng lại.");
          throw e2;
        }
      }
    }
    return _api.apply(this, arguments);
  };
})();
