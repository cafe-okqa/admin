// يحمّل الإعدادات أولاً من Supabase، ثم i18n ثم ui ثم سكربت الصفحة (حسب data-page)
(function () {
 var SUPABASE_URL = "https://gmwdrebvnrugrlvssthr.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_zf6VFUIMKVkiOBr-x4s54g_5rym7ZDo";
  var page = document.body.getAttribute("data-page");

  function load(list) {
    var i = 0;
    (function next() {
      if (i >= list.length) return;
      var s = document.createElement("script");
      s.src = "./js/" + list[i++] + ".js";
      s.onload = next;
      s.onerror = function () {
        console.error("Failed to load", s.src);
        next();
      };
      document.head.appendChild(s);
    })();
  }

  function start() {
    load(["i18n", "ui"].concat(page ? ["pages/" + page] : []));
  }

  // جلب الإعدادات من جدول config في Supabase بدلاً من ./data/config.json
  var x = new XMLHttpRequest();
  x.open("GET", SUPABASE_URL + "/rest/v1/config?select=*", true);
  x.setRequestHeader("apikey", SUPABASE_ANON_KEY);
  x.setRequestHeader("Authorization", "Bearer " + SUPABASE_ANON_KEY);

  x.onload = function () {
    if (x.status >= 200 && x.status < 300) {
      try {
        var rows = JSON.parse(x.responseText);
        // إذا كان الجدول يحتوي صفاً واحداً نأخذه، وإذا كان مفاتيح/قيم ندمجها
        if (Array.isArray(rows) && rows.length > 0) {
          window.CFG = rows[0].data || rows[0];
        } else {
          window.CFG = {};
        }
      } catch (e) {
        console.error("Invalid config response from Supabase", e);
        window.CFG = {};
      }
    } else {
      console.error("Failed to fetch config from Supabase:", x.status, x.responseText);
      window.CFG = {};
    }
    start();
  };

  x.onerror = function () {
    console.error("Network error while loading config from Supabase");
    window.CFG = {};
    start();
  };

  x.send();
})();
