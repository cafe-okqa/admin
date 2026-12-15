(function () {
 var SUPABASE_URL = "https://gmwdrebvnrugrlvssthr.supabase.co";  var SUPABASE_ANON_KEY = "sb_publishable_zf6VFUIMKVkiOBr-x4s54g_5rym7ZDo";
  var box = document.getElementById("g-grid");
  var empty = document.getElementById("g-empty");

  function lightbox(src, alt) {
    var o = document.createElement("div");
    o.className = "lightbox";
    var img = document.createElement("img");
    img.src = src;
    img.alt = alt;
    o.appendChild(img);
    function close() {
      o.remove();
      document.removeEventListener("keydown", esc);
    }
    function esc(e) {
      if (e.key === "Escape") close();
    }
    o.addEventListener("click", close);
    document.addEventListener("keydown", esc);
    document.body.appendChild(o);
  }

  var xhr = new XMLHttpRequest();
  xhr.open("GET", SUPABASE_URL + "/rest/v1/gallery?select=*&order=id.asc", true);
  xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
  xhr.setRequestHeader("Authorization", "Bearer " + SUPABASE_ANON_KEY);

  xhr.onload = function () {
    if (xhr.status >= 200 && xhr.status < 300) {
      try {
        var d = JSON.parse(xhr.responseText);
        var imgs = Array.isArray(d) ? d : d.images || [];
        empty.hidden = imgs.length > 0;
        imgs.forEach(function (g) {
          var imgSrc = g.src || g.img_url || g.image_url;
          if (!imgSrc) return;
          var img = document.createElement("img");
          img.src = imgSrc;
          img.alt = i18n.pick(g, "alt");
          img.loading = "lazy";
          img.addEventListener("click", function () {
            lightbox(imgSrc, img.alt);
          });
          box.appendChild(img);
        });
      } catch (e) {
        empty.hidden = false;
      }
    } else {
      console.error("Gallery error:", xhr.status, xhr.responseText);
      empty.hidden = false;
    }
  };

  xhr.onerror = function () {
    empty.hidden = false;
  };

  xhr.send();
})();
