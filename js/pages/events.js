(function () {
 var SUPABASE_URL = "https://gmwdrebvnrugrlvssthr.supabase.co";  var SUPABASE_ANON_KEY = "sb_publishable_zf6VFUIMKVkiOBr-x4s54g_5rym7ZDo";
  var list = document.getElementById("ev-list");
  var empty = document.getElementById("ev-empty");

  function show(items) {
    empty.hidden = items.length > 0;
    items.forEach(function (ev) {
      var card = UI.el("article", "card event reveal");
      var imgSrc = ev.imgUrl || ev.img_url;
      if (imgSrc) {
        var img = UI.el("img");
        img.src = imgSrc;
        img.alt = i18n.pick(ev, "title");
        img.loading = "lazy";
        card.appendChild(img);
      }
      card.appendChild(UI.el("h3", "", i18n.pick(ev, "title")));

      var dt = ev.date ? new Date(ev.date + "T00:00:00") : null;
      var dateText =
        dt && !isNaN(dt)
          ? dt.toLocaleDateString(i18n.lang === "ar" ? "ar" : "en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })
          : ev.date || "";
      var meta = [dateText, ev.time].filter(Boolean).join(" • ");
      if (meta) card.appendChild(UI.el("p", "meta", meta));

      var desc = i18n.pick(ev, "description");
      if (desc) card.appendChild(UI.el("p", "d", desc));
      list.appendChild(card);
    });
  }

  var xhr = new XMLHttpRequest();
  xhr.open("GET", SUPABASE_URL + "/rest/v1/events?select=*&order=date.asc", true);
  xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
  xhr.setRequestHeader("Authorization", "Bearer " + SUPABASE_ANON_KEY);

  xhr.onload = function () {
    if (xhr.status >= 200 && xhr.status < 300) {
      try {
        var d = JSON.parse(xhr.responseText);
        var all = Array.isArray(d) ? d : d.events || [];
        var today = new Date();
        today.setHours(0, 0, 0, 0);
        // الفعاليات المنتهية بتختفي أوتوماتيك
        var up = all
          .filter(function (e) {
            if (!e.date) return true;
            var dt = new Date(e.date + "T00:00:00");
            return isNaN(dt) || dt >= today;
          })
          .sort(function (a, b) {
            return String(a.date || "").localeCompare(String(b.date || ""));
          });
        show(up);
      } catch (e) {
        empty.hidden = false;
      }
    } else {
      console.error("Events error:", xhr.status, xhr.responseText);
      empty.hidden = false;
    }
  };

  xhr.onerror = function () {
    empty.hidden = false;
  };

  xhr.send();
})();
