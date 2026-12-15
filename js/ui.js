(function () {
  var SUPABASE_URL = "https://gmwdrebvnrugrlvssthr.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_zf6VFUIMKVkiOBr-x4s54g_5rym7ZDo";

  // دالة فورية التنفيذ لعزل المتغيرات وعدم تلويث النطاق العام
  var CFG = window.CFG || {}; // إعدادات الموقع العامة أو كائن فارغ إذا لم تكن معرفة
  var I = window.i18n; // مرجع لأداة الترجمة وتعدد اللغات
  var K = { favs: "okqa_favs" }; // مفتاح التخزين المحلي للمفضلة
  var BRAND = CFG.brand || "okqa"; // اسم العلامة التجارية من الإعدادات أو القيمة الافتراضية

  /* ---------- أدوات ---------- */
  function qa(sel, root) {
    // دالة مساعدة لجلب جميع العناصر المطابقة لمحدد CSS كمصفوفة
    return [].slice.call((root || document).querySelectorAll(sel)); // تحويل NodeList إلى مصفوفة عادية
  }
  function el(tag, cls, text) {
    // دالة مساعدة لإنشاء عنصر HTML مع كلاس ونص اختياري
    var n = document.createElement(tag); // إنشاء العنصر حسب اسم الوسم
    if (cls) n.className = cls; // تعيين الكلاسات إذا تم تمريرها
    if (text !== undefined) n.textContent = text; // تعيين النص إذا تم تمريره
    return n; // إرجاع العنصر الجاهز
  }
  function read(k) {
    // دالة لقراءة مصفوفة من localStorage بأمان
    try {
      var d = JSON.parse(localStorage.getItem(k) || "[]");
      return Array.isArray(d) ? d : [];
    } catch (e) {
      return [];
    }
  }
  function write(k, v) {
    // دالة لحفظ قيمة في localStorage بعد تحويلها لـ JSON
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  }
  function fmt(n) {
    // دالة لتنسيق الأرقام بفواصل الآلاف بالإنجليزية
    return Number(n).toLocaleString("en-US");
  }
  function getJSON(url, ok, fail) {
    // دالة لجلب البيانات عبر طلب XMLHttpRequest غير متزامن مع دعم هيدرات Supabase تلقائياً
    var x = new XMLHttpRequest();
    x.open("GET", url, true);

    // إذا كان الطلب متجهاً إلى Supabase نضيف مفاتيح المصادقة
    if (SUPABASE_URL && url.indexOf(SUPABASE_URL) === 0) {
      x.setRequestHeader("apikey", SUPABASE_ANON_KEY);
      x.setRequestHeader("Authorization", "Bearer " + SUPABASE_ANON_KEY);
    }

    x.onload = function () {
      if (x.status >= 200 && x.status < 300) {
        try {
          ok(JSON.parse(x.responseText));
        } catch (e) {
          console.error("Invalid JSON:", url, e);
          fail && fail(e);
        }
      } else {
        console.error("HTTP " + x.status + ":", url, x.responseText);
        fail && fail(x.status);
      }
    };
    x.onerror = function () {
      console.error("Network error:", url);
      fail && fail("network");
    };
    x.send();
  }

  /* ---------- الأصناف والمنتجات من Supabase ---------- */
  var catsCache = null, // كاش لتخزين الأصناف بعد أول تحميل لتجنب إعادة الطلب
    prodCache = {}; // كائن كاش لتخزين منتجات كل صنف حسب معرفه

  function loadCategories(cb) {
    // تحميل الأصناف من جدول categories في Supabase
    if (catsCache) return cb(catsCache);
    var url = SUPABASE_URL + "/rest/v1/categories?select=*&order=id.asc";
    getJSON(
      url,
      function (d) {
        catsCache = Array.isArray(d) ? d : d.categories || [];
        cb(catsCache);
      },
      function () {
        cb([]);
      },
    );
  }

  function extract(d) {
    // دالة لاستخراج مصفوفة المنتجات من أشكال بيانات JSON المختلفة
    if (Array.isArray(d)) return d;
    if (Array.isArray(d.products)) return d.products;
    var f = Object.keys(d)
      .map(function (k) {
        return d[k];
      })
      .filter(Array.isArray)[0];
    return f || [];
  }

  function loadProducts(cat, cb) {
    // تحميل منتجات صنف معين من جدول products في Supabase
    if (prodCache[cat.id]) return cb(prodCache[cat.id]);
    var url = SUPABASE_URL + "/rest/v1/products?category_id=eq." + encodeURIComponent(cat.id) + "&select=*&order=id.asc";
    getJSON(
      url,
      function (d) {
        var list = extract(d).map(function (p) {
          p._cat = cat.id;
          return p;
        });
        prodCache[cat.id] = list;
        cb(list);
      },
      function () {
        cb([]);
      },
    );
  }

  function loadAll(cb) {
    // تحميل جميع المنتجات من جدول products دفعة واحدة
    var url = SUPABASE_URL + "/rest/v1/products?select=*&order=id.asc";
    getJSON(
      url,
      function (d) {
        var list = extract(d).map(function (p) {
          p._cat = p.category_id || p._cat || "";
          return p;
        });
        cb(list);
      },
      function () {
        cb([]);
      },
    );
  }

  /* ---------- الأسعار ---------- */
  function priceInfo(raw) {
    var old = Number(raw) || 0;
    var P = CFG.price || {};
    var d = Number(P.divider) || 1;
    return { old: old, now: old / d, showOld: d !== 1 && P.showOld !== false };
  }
  function priceBox(raw) {
    var p = priceInfo(raw),
      box = el("div", "price-box");
    var rows = p.showOld
      ? [
          ["new", p.now, "priceNew"],
          ["old", p.old, "priceOld"],
        ]
      : [["new", p.now, "price"]];
    rows.forEach(function (r) {
      var item = el("div", "price-item price-item--" + r[0]);
      item.appendChild(el("span", "price-label", I.t(r[2])));
      var v = el("span", "price-value", fmt(r[1]));
      v.appendChild(el("span", "price-cur", I.t("sy")));
      item.appendChild(v);
      box.appendChild(item);
    });
    return box;
  }

  /* ---------- المفضلة ---------- */
  var Favs = {
    list: function () {
      return read(K.favs);
    },
    has: function (cat, id) {
      return Favs.list().some(function (f) {
        return f._cat === cat && String(f.id) === String(id);
      });
    },
    toggle: function (p) {
      var l = Favs.list();
      var i = l.findIndex(function (f) {
        return f._cat === p._cat && String(f.id) === String(p.id);
      });
      if (i > -1) {
        l.splice(i, 1);
      } else {
        l.push({
          id: p.id,
          _cat: p._cat,
          name: p.name || "",
          name_ar: p.name_ar || "",
          descreption: p.descreption || p.description || "",
          descreption_ar: p.descreption_ar || "",
          Price: p.Price || p.price || 0,
          imgUrl: p.imgUrl || p.img_url || (p.images && p.images[0]) || "",
        });
      }
      write(K.favs, l);
      badges();
      return i === -1;
    },
  };

  function badges() {
    var f = Favs.list().length;
    qa("[data-fav-count]").forEach(function (n) {
      n.textContent = f;
      n.style.display = f ? "" : "none";
    });
  }

  /* ---------- كرت المنتج ---------- */
  function heart(p, onChange) {
    var b = el("button", "heart-btn");
    b.type = "button";
    function paint() {
      var on = Favs.has(p._cat, p.id);
      b.classList.toggle("is-fav", on);
      b.innerHTML = '<i class="' + (on ? "fa-solid" : "fa-regular") + ' fa-heart"></i>';
      b.setAttribute("aria-label", I.t(on ? "removeFav" : "addFav"));
    }
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      e.preventDefault();
      Favs.toggle(p);
      paint();
      if (onChange) onChange();
    });
    paint();
    return b;
  }

  function productCard(p, idx, onFavChange) {
    var card = el("article", "pcard reveal");
    card.style.transitionDelay = Math.min(idx || 0, 8) * 40 + "ms";

    var imgWrap = el("div", "pimg");
    var img = el("img");
    img.src = p.imgUrl || p.img_url || (p.images && p.images[0]) || "";
    img.alt = I.pick(p, "name");
    img.loading = "lazy";
    img.onerror = function () {
      this.onerror = null;
      this.src = "../images/logo.jpg";
    };
    imgWrap.appendChild(img);

    var body = el("div", "pbody");
    body.appendChild(el("h3", "", I.pick(p, "name")));
    body.appendChild(el("p", "", I.pick(p, "descreption") || p.description || ""));
    body.appendChild(priceBox(p.Price || p.price));

    card.appendChild(imgWrap);
    card.appendChild(body);
    card.appendChild(heart(p, onFavChange));
    card.addEventListener("click", function () {
      location.href = "./product.html?category=" + encodeURIComponent(p._cat) + "&id=" + encodeURIComponent(p.id);
    });
    return card;
  }

  /* ---------- روابط من الإعدادات ---------- */
  var WA = "https://wa.me/" + (CFG.whatsappNumber || "");
  var MAP = CFG.map || {};
  var MAPS_URL = MAP.url || "https://www.google.com/maps/search/?api=1&query=" + MAP.lat + "," + MAP.lng;
  var EMBED = "https://maps.google.com/maps?q=" + MAP.lat + "," + MAP.lng + "&z=16&output=embed&hl=" + I.lang;

  function bindLinks() {
    qa("[data-wa]").forEach(function (a) {
      a.href = WA;
      a.target = "_blank";
      a.rel = "noopener";
    });
    qa("[data-insta]").forEach(function (a) {
      a.href = CFG.instagramUrl || "#";
      a.target = "_blank";
      a.rel = "noopener";
    });
    qa("[data-messenger]").forEach(function (a) {
      if (!CFG.messengerUrl) {
        a.style.display = "none";
        return;
      }
      a.href = CFG.messengerUrl;
      a.target = "_blank";
      a.rel = "noopener";
    });
    qa("[data-maps]").forEach(function (a) {
      a.href = MAPS_URL;
      a.target = "_blank";
      a.rel = "noopener";
    });
    qa("[data-map-embed]").forEach(function (f) {
      f.setAttribute("data-src", EMBED);
      if (!f.hasAttribute("data-lazy")) f.src = EMBED;
    });
    qa("[data-cfg]").forEach(function (n) {
      n.textContent = I.cfgText(CFG[n.getAttribute("data-cfg")]);
    });
  }

  /* ---------- الهيدر ---------- */
  var PAGE = location.pathname.split("/").pop() || "index.html";
  function cur(href) {
    return href === PAGE ? " is-current" : "";
  }

  function brandMarkHtml() {
    return '<img class="brand-wordmark" src="../images/okqa-wordmark.svg.svg" alt="' + BRAND + '">';
  }

  function buildHeader() {
    var h = document.getElementById("site-header");
    if (!h) return;
    var links = [
      ["menu.html", "menu"],
      ["gallery.html", "gallery"],
      ["about.html", "about"],
      ["visit.html", "location"],
      ["contact.html", "contact"],
    ];
    h.className = "site-header";
    h.innerHTML =
      '<div class="wrap bar">' +
      '<a class="brand" href="./index.html">' +
      brandMarkHtml() +
      "</a>" +
      '<nav class="links">' +
      links
        .map(function (l) {
          return '<a class="' + cur(l[0]).trim() + '" href="./' + l[0] + '" data-i18n="' + l[1] + '"></a>';
        })
        .join("") +
      "</nav>" +
      '<div class="actions">' +
      '<button type="button" class="btn-ico" data-lang-toggle aria-label="Language"><i class="fa-solid fa-globe"></i><span data-lang-label></span></button>' +
      '<a class="btn-ico" href="./favorites.html" data-i18n-aria="favorites"><i class="fa-regular fa-heart"></i><span class="badge" data-fav-count>0</span></a>' +
      '<button type="button" class="btn-ico" data-open-drawer data-i18n-aria="openMenu"><i class="fa-solid fa-bars"></i></button>' +
      "</div>" +
      "</div>";
  }

  /* ---------- القائمة الجانبية ---------- */
  function buildDrawer() {
    var nav = [
      ["index.html", "fa-house", "home"],
      ["menu.html", "fa-mug-hot", "menu"],
      ["gallery.html", "fa-images", "gallery"],
      ["about.html", "fa-leaf", "about"],
      ["visit.html", "fa-location-dot", "location"],
      ["contact.html", "fa-comments", "contact"],
      ["events.html", "fa-champagne-glasses", "events"],
      ["book.html", "fa-calendar-check", "book"],
      ["favorites.html", "fa-heart", "favorites", "data-fav-count"],
    ];
    var navHtml = nav
      .map(function (n) {
        var badge = n[3] ? '<span class="badge" ' + n[3] + ">0</span>" : "";
        return '<a class="d-link' + cur(n[0]) + '" href="./' + n[0] + '"><i class="fa-solid ' + n[1] + '"></i><span data-i18n="' + n[2] + '"></span>' + badge + "</a>";
      })
      .join("");

    var wrap = el("div");
    wrap.innerHTML = '<div class="overlay" id="overlay"></div>' + '<aside class="drawer" id="drawer" aria-hidden="true">' + '<div class="d-head"><a class="brand" href="./index.html">' + brandMarkHtml() + "</a>" + '<button type="button" class="btn-ico" id="drawer-close" data-i18n-aria="close"><i class="fa-solid fa-xmark"></i></button></div>' + '<div class="d-sec"><p class="d-label" data-i18n="explore"></p>' + navHtml + "</div>" + '<div class="d-sec"><p class="d-label" data-i18n="contactUs"></p>' + '<a class="d-link" data-wa href="#"><i class="fa-brands fa-whatsapp"></i><span data-i18n="whatsapp"></span></a>' + '<a class="d-link" data-insta href="#"><i class="fa-brands fa-instagram"></i><span data-i18n="instagram"></span></a>' + '<a class="d-link" data-messenger href="#"><i class="fa-brands fa-facebook-messenger"></i><span data-i18n="messenger"></span></a></div>' + '<div class="d-sec"><p class="d-label" data-i18n="ourLocation"></p>' + '<div class="d-map"><iframe title="map" data-map-embed data-lazy tabindex="-1" referrerpolicy="no-referrer-when-downgrade"></iframe>' + '<a data-maps href="#" data-i18n-aria="openInMaps"><span data-i18n="openInMaps"></span></a></div></div>' + '<div class="d-end"></div>' + "</aside>";
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
  }

  function wireDrawer() {
    var overlay = document.getElementById("overlay"),
      drawer = document.getElementById("drawer");
    var frame = drawer.querySelector("iframe");
    function open() {
      if (frame && !frame.getAttribute("src")) frame.setAttribute("src", frame.getAttribute("data-src"));
      overlay.classList.add("open");
      drawer.classList.add("open");
      drawer.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }
    function close() {
      overlay.classList.remove("open");
      drawer.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
    qa("[data-open-drawer]").forEach(function (b) {
      b.addEventListener("click", open);
    });
    overlay.addEventListener("click", close);
    document.getElementById("drawer-close").addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
  }

  /* ---------- الفوتر ---------- */
  function buildFooter() {
    var f = document.getElementById("site-footer");
    if (!f) return;
    f.className = "site-footer";
    f.innerHTML = '<div class="wrap foot">' + '<div class="foot-brand"><img src="./images/logo.jpg" alt=""><div><p class="foot-name">' + BRAND + '</p><p data-i18n="footerDesc"></p></div></div>' + '<div class="foot-social">' + '<a data-wa href="#"><i class="fa-brands fa-whatsapp"></i><span data-i18n="whatsapp"></span></a>' + '<a data-insta href="#"><i class="fa-brands fa-instagram"></i><span data-i18n="instagram"></span></a>' + '<a data-maps href="#"><i class="fa-solid fa-location-dot"></i><span data-i18n="location"></span></a>' + "</div>" + "</div>" + '<p class="foot-line" data-i18n="footerTags"></p><p class="foot-copy" data-i18n="footerCopy"></p>';
  }

  /* ---------- ظهور ناعم ---------- */
  var io =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          function (es) {
            es.forEach(function (e) {
              if (e.isIntersecting) {
                e.target.classList.add("in");
                io.unobserve(e.target);
              }
            });
          },
          { threshold: 0.08 },
        )
      : null;
  function watch() {
    qa(".reveal:not(.in)").forEach(function (n) {
      if (io) io.observe(n);
      else n.classList.add("in");
    });
  }

  /* ---------- تشغيل ---------- */
  window.UI = {
    qa: qa,
    el: el,
    fmt: fmt,
    getJSON: getJSON,
    loadCategories: loadCategories,
    loadProducts: loadProducts,
    loadAll: loadAll,
    priceInfo: priceInfo,
    priceBox: priceBox,
    productCard: productCard,
    Favs: Favs,
    refreshBadges: badges,
    waUrl: WA,
    brand: BRAND,
  };

  buildHeader();
  buildDrawer();
  buildFooter();
  bindLinks();
  I.apply(document);
  wireDrawer();
  qa("[data-lang-toggle]").forEach(function (b) {
    b.addEventListener("click", I.toggle);
  });
  badges();
  watch();
  new MutationObserver(watch).observe(document.body, { childList: true, subtree: true });
})();
