(function () {
  var SUPABASE_URL = "https://gmwdrebvnrugrlvssthr.supabase.co";
  var SUPABASE_ANON_KEY = "sb_publishable_zf6VFUIMKVkiOBr-x4s54g_5rym7ZDo";
  var BUCKET = "menu-images";
  var SESSION_KEY = "okqa_admin_session";

  var $ = function (id) {
    return document.getElementById(id);
  };

  var configRowId = null;
  var currentConfigData = {};

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function setSession(s) {
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  function setMsg(id, text, isErr) {
    var n = $(id);
    if (!n) return;
    n.textContent = text || "";
    n.className = "msg " + (isErr ? "err" : "ok");
  }

  function api(method, path, body, isFile, cb) {
    var session = getSession();
    var token = (session && session.access_token) || SUPABASE_ANON_KEY;
    var xhr = new XMLHttpRequest();
    xhr.open(method, SUPABASE_URL + path, true);
    xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
    xhr.setRequestHeader("Authorization", "Bearer " + token);

    if (isFile) {
      xhr.setRequestHeader("Content-Type", body.type || "application/octet-stream");
    } else if (body !== undefined && body !== null) {
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.setRequestHeader("Prefer", "return=representation");
    }

    xhr.onload = function () {
      var data = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch (e) {
        data = xhr.responseText;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        cb(null, data);
      } else {
        if (xhr.status === 401 && path.indexOf("/auth/v1/") !== 0) {
          setSession(null);
          showAuth();
        }
        var errText = (data && (data.msg || data.message || data.error_description)) || "HTTP " + xhr.status;
        cb(errText, data);
      }
    };

    xhr.onerror = function () {
      cb("خطأ في الاتصال بالشبكة", null);
    };

    if (body === undefined || body === null) xhr.send();
    else if (isFile) xhr.send(body);
    else xhr.send(JSON.stringify(body));
  }

  function uploadFile(folder, file, cb) {
    if (!file) return cb(null, "");
    var cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    var objectPath = folder + "/" + Date.now() + "_" + cleanName;
    api("POST", "/storage/v1/object/" + BUCKET + "/" + objectPath, file, true, function (err) {
      if (err) return cb(err, "");
      var publicUrl = SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/" + objectPath;
      cb(null, publicUrl);
    });
  }

  function showAuth() {
    $("login-box").classList.remove("hidden");
    $("panel-box").classList.add("hidden");
  }

  function showPanel() {
    var s = getSession();
    $("login-box").classList.add("hidden");
    $("panel-box").classList.remove("hidden");
    $("user-email").textContent = (s && s.user && s.user.email) || "";
    loadCategories();
    loadProducts();
    loadEvents();
    loadGallery();
    loadConfig();
  }

  /* التبويبات */
  document.querySelectorAll(".tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.getAttribute("data-tab");
      document.querySelectorAll(".tab-btn").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      ["menu", "events", "gallery", "general"].forEach(function (name) {
        $("tab-" + name).classList.toggle("hidden", name !== target);
      });
    });
  });

  /* تسجيل الدخول والخروج */
  $("login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    setMsg("login-msg", "", false);
    api(
      "POST",
      "/auth/v1/token?grant_type=password",
      {
        email: $("email").value.trim(),
        password: $("password").value,
      },
      false,
      function (err, data) {
        if (err || !data || !data.access_token) {
          setMsg("login-msg", err || "فشل تسجيل الدخول", true);
          return;
        }
        setSession(data);
        showPanel();
      },
    );
  });

  $("logout-btn").addEventListener("click", function () {
    setSession(null);
    showAuth();
  });

  /* ---------- Categories ---------- */
  function loadCategories() {
    api("GET", "/rest/v1/categories?select=*&order=id.asc", null, false, function (err, rows) {
      if (err) return;
      var list = Array.isArray(rows) ? rows : [];
      var sel = $("prod-cat");
      sel.innerHTML = list
        .map(function (c) {
          return '<option value="' + c.id + '">' + (c.name_ar || c.name) + " (" + c.id + ")</option>";
        })
        .join("");

      var box = $("cat-list");
      box.innerHTML = "";
      list.forEach(function (c) {
        var row = document.createElement("div");
        row.className = "row-item";
        row.innerHTML = '<div class="row-left">' + (c.image ? '<img class="thumb" src="' + c.image + '" alt="">' : "") + "<div><strong>" + (c.name_ar || c.name) + "</strong> — <span>" + c.id + "</span></div>" + "</div>";
        var del = document.createElement("button");
        del.type = "button";
        del.className = "danger";
        del.textContent = "حذف";
        del.addEventListener("click", function () {
          api("DELETE", "/rest/v1/categories?id=eq." + encodeURIComponent(c.id), null, false, function (e2) {
            if (!e2) {
              loadCategories();
              loadProducts();
            }
          });
        });
        row.appendChild(del);
        box.appendChild(row);
      });
    });
  }

  $("cat-form").addEventListener("submit", function (e) {
    e.preventDefault();
    setMsg("cat-msg", "جاري الحفظ...", false);
    var file = $("cat-file").files[0];
    uploadFile("categories", file, function (upErr, imgUrl) {
      if (upErr) return setMsg("cat-msg", upErr, true);
      api(
        "POST",
        "/rest/v1/categories",
        {
          id: $("cat-id").value.trim(),
          name_ar: $("cat-name-ar").value.trim(),
          name: $("cat-name").value.trim(),
          image: imgUrl || null,
        },
        false,
        function (err) {
          if (err) return setMsg("cat-msg", err, true);
          $("cat-form").reset();
          setMsg("cat-msg", "تم حفظ الصنف", false);
          loadCategories();
        },
      );
    });
  });

  /* ---------- Products ---------- */
  function loadProducts() {
    api("GET", "/rest/v1/products?select=*&order=id.desc", null, false, function (err, rows) {
      if (err) return;
      var list = Array.isArray(rows) ? rows : [];
      var box = $("prod-list");
      box.innerHTML = "";
      list.forEach(function (p) {
        var img = p.img_url || (Array.isArray(p.images) && p.images[0]) || "";
        var row = document.createElement("div");
        row.className = "row-item";
        row.innerHTML = '<div class="row-left">' + (img ? '<img class="thumb" src="' + img + '" alt="">' : "") + "<div><strong>" + (p.name_ar || p.name) + "</strong> — السعر: " + p.price + (p.popular ? " ★" : "") + "</div>" + "</div>";
        var del = document.createElement("button");
        del.type = "button";
        del.className = "danger";
        del.textContent = "حذف";
        del.addEventListener("click", function () {
          api("DELETE", "/rest/v1/products?id=eq." + p.id, null, false, function (e2) {
            if (!e2) loadProducts();
          });
        });
        row.appendChild(del);
        box.appendChild(row);
      });
    });
  }

  $("prod-form").addEventListener("submit", function (e) {
    e.preventDefault();
    setMsg("prod-msg", "جاري الرفع والحفظ...", false);
    var file = $("prod-file").files[0];
    uploadFile("products", file, function (upErr, imgUrl) {
      if (upErr) return setMsg("prod-msg", upErr, true);
      api(
        "POST",
        "/rest/v1/products",
        {
          category_id: $("prod-cat").value,
          name_ar: $("prod-name-ar").value.trim(),
          name: $("prod-name").value.trim(),
          price: Number($("prod-price").value) || 0,
          tagline_ar: $("prod-tag-ar").value.trim(),
          tagline: $("prod-tag").value.trim(),
          description_ar: $("prod-desc-ar").value.trim(),
          description: $("prod-desc").value.trim(),
          img_url: imgUrl || null,
          images: imgUrl ? [imgUrl] : [],
          popular: $("prod-popular").checked,
        },
        false,
        function (err) {
          if (err) return setMsg("prod-msg", err, true);
          $("prod-form").reset();
          setMsg("prod-msg", "تم حفظ المنتج", false);
          loadProducts();
        },
      );
    });
  });

  /* ---------- Events ---------- */
  function loadEvents() {
    api("GET", "/rest/v1/events?select=*&order=id.desc", null, false, function (err, rows) {
      if (err) return;
      var list = Array.isArray(rows) ? rows : [];
      var box = $("ev-list");
      box.innerHTML = "";
      list.forEach(function (ev) {
        var row = document.createElement("div");
        row.className = "row-item";
        row.innerHTML = '<div class="row-left">' + (ev.img_url ? '<img class="thumb" src="' + ev.img_url + '" alt="">' : "") + "<div><strong>" + (ev.title_ar || ev.title) + "</strong>" + (ev.date ? " — " + ev.date : "") + "</div>" + "</div>";
        var del = document.createElement("button");
        del.type = "button";
        del.className = "danger";
        del.textContent = "حذف";
        del.addEventListener("click", function () {
          api("DELETE", "/rest/v1/events?id=eq." + ev.id, null, false, function (e2) {
            if (!e2) loadEvents();
          });
        });
        row.appendChild(del);
        box.appendChild(row);
      });
    });
  }

  $("event-form").addEventListener("submit", function (e) {
    e.preventDefault();
    setMsg("ev-msg", "جاري الحفظ...", false);
    var file = $("ev-file").files[0];
    uploadFile("events", file, function (upErr, imgUrl) {
      if (upErr) return setMsg("ev-msg", upErr, true);
      api(
        "POST",
        "/rest/v1/events",
        {
          title_ar: $("ev-title-ar").value.trim(),
          title: $("ev-title").value.trim(),
          description_ar: $("ev-desc-ar").value.trim(),
          description: $("ev-desc").value.trim(),
          date: $("ev-date").value || null,
          time: $("ev-time").value.trim() || null,
          img_url: imgUrl || null,
        },
        false,
        function (err) {
          if (err) return setMsg("ev-msg", err, true);
          $("event-form").reset();
          setMsg("ev-msg", "تم حفظ الفعالية", false);
          loadEvents();
        },
      );
    });
  });

  /* ---------- Gallery ---------- */
  function loadGallery() {
    api("GET", "/rest/v1/gallery?select=*&order=id.desc", null, false, function (err, rows) {
      if (err) return;
      var list = Array.isArray(rows) ? rows : [];
      var box = $("gal-list");
      box.innerHTML = "";
      list.forEach(function (g) {
        var row = document.createElement("div");
        row.className = "row-item";
        row.innerHTML = '<div class="row-left">' + '<img class="thumb" src="' + g.src + '" alt="">' + "<div><strong>" + (g.alt_ar || g.alt || "صورة") + "</strong></div>" + "</div>";
        var del = document.createElement("button");
        del.type = "button";
        del.className = "danger";
        del.textContent = "حذف";
        del.addEventListener("click", function () {
          api("DELETE", "/rest/v1/gallery?id=eq." + g.id, null, false, function (e2) {
            if (!e2) loadGallery();
          });
        });
        row.appendChild(del);
        box.appendChild(row);
      });
    });
  }

  $("gallery-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var file = $("gal-file").files[0];
    if (!file) return setMsg("gal-msg", "اختر صورة أولاً", true);
    setMsg("gal-msg", "جاري الرفع...", false);
    uploadFile("gallery", file, function (upErr, url) {
      if (upErr) return setMsg("gal-msg", upErr, true);
      api(
        "POST",
        "/rest/v1/gallery",
        {
          src: url,
          alt_ar: $("gal-alt-ar").value.trim(),
          alt: $("gal-alt").value.trim(),
        },
        false,
        function (err) {
          if (err) return setMsg("gal-msg", err, true);
          $("gallery-form").reset();
          setMsg("gal-msg", "تمت الإضافة إلى المعرض", false);
          loadGallery();
        },
      );
    });
  });

  /* ---------- General (Config) ---------- */
  function fillConfigForm(d) {
    var oh = d.openingHours || {};
    var mp = d.map || {};
    var pr = d.price || {};
    $("cfg-brand").value = d.brand || "";
    $("cfg-lang").value = d.defaultLang || "ar";
    $("cfg-wa").value = d.whatsappNumber || "";
    $("cfg-insta").value = d.instagramUrl || "";
    $("cfg-msg-url").value = d.messengerUrl || "";
    $("cfg-tables").value = d.tablesCount !== undefined ? d.tablesCount : "";
    $("cfg-open").value = oh.open || "";
    $("cfg-close").value = oh.close || "";
    $("cfg-lat").value = mp.lat !== undefined ? mp.lat : "";
    $("cfg-lng").value = mp.lng !== undefined ? mp.lng : "";
    $("cfg-map-url").value = mp.url || "";
    $("cfg-divider").value = pr.divider !== undefined ? pr.divider : 1;
    $("cfg-show-old").checked = Boolean(pr.showOld);
  }

  function loadConfig() {
    api("GET", "/rest/v1/config?select=*&order=id.asc&limit=1", null, false, function (err, rows) {
      if (err) return;
      if (Array.isArray(rows) && rows.length > 0) {
        configRowId = rows[0].id;
        currentConfigData = rows[0].data || {};
      } else {
        configRowId = null;
        currentConfigData = {};
      }
      fillConfigForm(currentConfigData);
    });
  }

  $("cfg-form").addEventListener("submit", function (e) {
    e.preventDefault();
    setMsg("cfg-msg", "جاري الحفظ...", false);
    var nextData = Object.assign({}, currentConfigData, {
      brand: $("cfg-brand").value.trim(),
      defaultLang: $("cfg-lang").value,
      whatsappNumber: $("cfg-wa").value.trim(),
      instagramUrl: $("cfg-insta").value.trim(),
      messengerUrl: $("cfg-msg-url").value.trim(),
      tablesCount: Number($("cfg-tables").value) || 0,
      openingHours: {
        open: $("cfg-open").value.trim(),
        close: $("cfg-close").value.trim(),
      },
      map: {
        lat: Number($("cfg-lat").value) || 0,
        lng: Number($("cfg-lng").value) || 0,
        url: $("cfg-map-url").value.trim(),
      },
      price: {
        divider: Number($("cfg-divider").value) || 1,
        showOld: $("cfg-show-old").checked,
      },
    });

    if (configRowId !== null) {
      api("PATCH", "/rest/v1/config?id=eq." + configRowId, { data: nextData }, false, function (err) {
        if (err) return setMsg("cfg-msg", err, true);
        currentConfigData = nextData;
        setMsg("cfg-msg", "تم حفظ الإعدادات", false);
      });
    } else {
      api("POST", "/rest/v1/config", { data: nextData }, false, function (err, rows) {
        if (err) return setMsg("cfg-msg", err, true);
        if (Array.isArray(rows) && rows[0]) configRowId = rows[0].id;
        currentConfigData = nextData;
        setMsg("cfg-msg", "تم إنشاء وحفظ الإعدادات", false);
      });
    }
  });

  if (getSession()) showPanel();
  else showAuth();
})();
