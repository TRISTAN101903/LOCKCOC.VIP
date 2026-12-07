"use strict";
/* jobpoll.js - đăng video chạy nền: server trả mã tác vụ, app hỏi lại đến khi xong (chịu được rớt mạng ngắn) */
(function () {
  if (typeof api !== "function") return;
  var _api = api;
  function sleepMs(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  api = async function (path, opts) {
    var res = await _api.apply(this, arguments);
    if (path !== "/api/post" || !res || !res.job) return res;
    var note = null; try { note = toast("Server đang xử lý video… bạn có thể để app mở, không cần chờ nhìn.", "msg", 900000); } catch (e) { /* bỏ qua */ }
    var t0 = Date.now(), fails = 0;
    try {
      while (Date.now() - t0 < 15 * 60 * 1000) {
        await sleepMs(2500);
        var d;
        try { d = await _api("/api/post/job/" + res.job); fails = 0; }
        catch (e) {
          if (/Đăng nhập|đăng nhập|khoá|khóa/.test(e.message || "")) throw e;
          if (/Không thấy tác vụ/.test(e.message || "")) throw e;
          if (++fails > 30) throw new Error("Mất kết nối với server quá lâu. Kiểm tra bảng tin xem bài đã lên chưa.");
          continue;
        }
        if (d.state === "done") return { ok: true, id: d.id };
        if (d.state === "error") throw new Error(d.error || "Đăng video thất bại.");
      }
      throw new Error("Xử lý video quá lâu, hãy thử clip ngắn hơn.");
    } finally { if (note && note.close) note.close(); }
  };
})();
