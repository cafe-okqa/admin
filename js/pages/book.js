(function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  var H = (window.CFG && window.CFG.openingHours) || {};
  var guests = 2,
    MIN = 1,
    MAX = 20;

  function pad(n) {
    return String(n).padStart(2, "0");
  }
  var d0 = new Date();
  var today = d0.getFullYear() + "-" + pad(d0.getMonth() + 1) + "-" + pad(d0.getDate());
  $("b-date").min = today;

  function paint() {
    $("g-val").textContent = guests;
  }
  $("g-minus").addEventListener("click", function () {
    if (guests > MIN) guests--;
    paint();
  });
  $("g-plus").addEventListener("click", function () {
    if (guests < MAX) guests++;
    paint();
  });

  // التحقق من ساعات الدوام (يدعم الدوام بعد منتصف الليل)
  function inHours(t) {
    var o = H.open || "08:00",
      c = H.close || "00:00";
    if (c === "00:00") c = "24:00";
    return c > o ? t >= o && t <= c : t >= o || t <= c;
  }

  function fail(key) {
    $("b-err").textContent = i18n.t(key);
  }

  function fmtTime(v) {
    var p = v.split(":").map(Number);
    return (p[0] % 12 || 12) + ":" + pad(p[1]) + " " + (p[0] < 12 ? "صباحاً" : "مساءً");
  }
  function fmtDate(v) {
    var p = v.split("-").map(Number);
    var day = new Date(p[0], p[1] - 1, p[2]).toLocaleDateString("ar", { weekday: "long" });
    return day + " " + pad(p[2]) + "/" + pad(p[1]) + "/" + p[0];
  }

  $("b-form").addEventListener("submit", function (e) {
    e.preventDefault();
    $("b-err").textContent = "";
    var name = $("b-name").value.trim(),
      date = $("b-date").value,
      time = $("b-time").value,
      notes = $("b-notes").value.trim();
    if (!name) return fail("errName");
    if (!date) return fail("errDate");
    if (!time) return fail("errTime");
    if (!inHours(time)) return fail("errHours");
    var n = new Date();
    if (date === today && time <= pad(n.getHours()) + ":" + pad(n.getMinutes())) return fail("errPast");

    var lines = ["*حجز جديد - " + UI.brand + "*", "──────────", "الاسم: " + name, "عدد الأشخاص: " + guests, "التاريخ: " + fmtDate(date), "الساعة: " + fmtTime(time)];
    if (notes) lines.push("الملاحظات: " + notes);
    window.open(UI.waUrl + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");
  });

  paint();
})();
