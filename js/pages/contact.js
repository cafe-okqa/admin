(function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  $("c-form").addEventListener("submit", function (e) {
    e.preventDefault();
    $("c-err").textContent = "";
    var name = $("c-name").value.trim(),
      msg = $("c-msg").value.trim();
    if (!msg) {
      $("c-err").textContent = i18n.t("errMessage");
      return;
    }
    var lines = ["*رسالة جديدة - " + UI.brand + "*", "──────────"];
    if (name) lines.push("الاسم: " + name);
    lines.push("الرسالة: " + msg);
    window.open(UI.waUrl + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");
  });
})();
