(function () {
 var SUPABASE_URL = "https://gmwdrebvnrugrlvssthr.supabase.co";  var SUPABASE_ANON_KEY = "sb_publishable_zf6VFUIMKVkiOBr-x4s54g_5rym7ZDo";
  var $ = function (id) {
    return document.getElementById(id);
  };

  // الأصناف
  UI.loadCategories(function (cats) {
    var box = $("home-cats");
    cats.forEach(function (c, i) {
      var a = document.createElement("a");
      a.className = "cat-tile reveal";
      a.href = "./menu.html?cat=" + encodeURIComponent(c.id);
      a.style.transitionDelay = i * 60 + "ms";
      var catImg = c.image || c.img_url || c.image_url;
      if (catImg) a.style.backgroundImage = 'url("' + catImg + '")';
      var s = document.createElement("span");
      s.textContent = i18n.pick(c, "name");
      a.appendChild(s);
      box.appendChild(a);
    });
  });

  // الأكثر طلباً: المنتجات اللي فيها "popular": true (أول 4)
  UI.loadAll(function (all) {
    var pop = all.filter(function (p) {
      return p.popular === true || p.popular === "true";
    });
    if (!pop.length) pop = all;
    pop.slice(0, 4).forEach(function (p, i) {
      $("home-popular").appendChild(UI.productCard(p, i));
    });
  });

  // معرض مصغّر من جدول gallery في Supabase
  var xhr = new XMLHttpRequest();
  xhr.open("GET", SUPABASE_URL + "/rest/v1/gallery?select=*&order=id.asc&limit=6", true);
  xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
  xhr.setRequestHeader("Authorization", "Bearer " + SUPABASE_ANON_KEY);

  xhr.onload = function () {
    if (xhr.status >= 200 && xhr.status < 300) {
      try {
        var d = JSON.parse(xhr.responseText);
        var box = $("home-gallery");
        (Array.isArray(d) ? d : d.images || []).slice(0, 6).forEach(function (g) {
          var imgSrc = g.src || g.img_url || g.image_url;
          if (!imgSrc) return;
          var a = document.createElement("a");
          a.href = "./gallery.html";
          var img = document.createElement("img");
          img.src = imgSrc;
          img.alt = i18n.pick(g, "alt");
          img.loading = "lazy";
          a.appendChild(img);
          box.appendChild(a);
        });
      } catch (e) {}
    }
  };

  xhr.send();
})();
