(function () {
  var SUPABASE_URL = "https://gmwdrebvnrugrlvssthr.supabase.co";
  var SUPABASE_KEY = "sb_publishable_zf6VFUIMKVkiOBr-x4s54g_5rym7ZDo"; // ضع هنا Publishable key من الصورة
  var BUCKET = "menu-images";
  var TOKEN_KEY = "okqa_admin_session";

  var $ = function (id) { return document.getElementById(id); };

  function getSession() {
    try { return JSON.parse(localStorage.getItem(TOKEN_KEY) || "null"); }
    catch (e) { return null; }
  }
  function setSession(s) {
    try {
      if (s) localStorage.setItem(TOKEN_KEY, JSON.stringify(s));
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }

  function req(method, path, body, isFile, cb) {
    var session = getSession();
    var bearer = (session && session.access_token) || SUPABASE_KEY;
    var xhr = new XMLHttpRequest();
    xhr.open(method, SUPABASE_URL + path, true);
    xhr.setRequestHeader("apikey", SUPABASE_KEY);
    xhr.setRequestHeader("Authorization", "Bearer " + bearer);

    if (isFile) {
      xhr.setRequestHeader("Content-Type", body.type || "application/octet-stream");
    } else if (body) {
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.setRequestHeader("Prefer", "return=representation");
    }

    xhr.onload = function () {
      var data = null;
      try { data = xhr.responseText ? JSON.parse(xhr.responseText) : null; }
      catch (e) { data = xhr.responseText; }
      if (xhr.status >= 200 && xhr.status < 300) cb(null, data);
      else cb(data || ("HTTP " + xhr.status), null);
    };
    xhr.onerror = function () { cb("خطأ في الاتصال بالشبكة", null); };
    xhr.send(body ? (isFile ? body : JSON.stringify(body)) : null);
  }

  function notify(text, isErr) {
    var m = $("status-msg");
    m.textContent = text;
    m.style.color = isErr ? "#c62828" : "#1b5e20";
  }

  function toggleUI() {
    var hasAuth = !!(getSession() && getSession().access_token);
    $("login-box").hidden = hasAuth;
    $("panel").hidden = !hasAuth;
    if (hasAuth) {
      loadCats();
      loadProds();
    }
  }

  // تسجيل الدخول
  $("login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    $("login-msg").textContent = "جاري الدخول...";
    req("POST", "/auth/v1/token?grant_type=password", {
      email: $("email").value.trim(),
      password: $("password").value
    }, false, function (err, res) {
      if (err) {
        $("login-msg").textContent = "فشل تسجيل الدخول، تأكد من البريد وكلمة المرور.";
        $("login-msg").style.color = "#c62828";
        return;
      }
      setSession(res);
      $("login-msg").textContent = "";
      toggleUI();
    });
  });

  $("logout-btn").addEventListener("click", function () {
    setSession(null);
    toggleUI();
  });

  // تحميل وعرض الأصناف
  function loadCats() {
    req("GET", "/rest/v1/categories?select=*&order=id.asc", null, false, function (err, rows) {
      if (err || !Array.isArray(rows)) return;
      var sel = $("prod-cat");
      var box = $("cats-list");
      sel.innerHTML = '<option value="">اختر الصنف</option>';
      box.innerHTML = "";

      rows.forEach(function (c) {
        var opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = (c.name_ar || c.name) + " (" + c.id + ")";
        sel.appendChild(opt);

        var row = document.createElement("div");
        row.className = "list-item";
        row.innerHTML = "<span><b>" + (c.name_ar || c.name) + "</b> — " + c.id + "</span>";
        var del = document.createElement("button");
        del.className = "del";
        del.textContent = "حذف";
        del.onclick = function () {
          req("DELETE", "/rest/v1/categories?id=eq." + encodeURIComponent(c.id), null, false, function (e2) {
            if (e2) return notify("تعذر حذف الصنف (قد يحتوي منتجات)", true);
            notify("تم حذف الصنف");
            loadCats();
            loadProds();
          });
        };
        row.appendChild(del);
        box.appendChild(row);
      });
    });
  }

  // إضافة صنف
  $("cat-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var payload = {
      id: $("cat-id").value.trim(),
      name_ar: $("cat-name-ar").value.trim(),
      name: $("cat-name").value.trim(),
      image: $("cat-img").value.trim() || null
    };
    req("POST", "/rest/v1/categories", payload, false, function (err) {
      if (err) return notify("فشل إضافة الصنف: " + JSON.stringify(err), true);
      notify("تم إضافة الصنف بنجاح");
      $("cat-form").reset();
      loadCats();
    });
  });

  // تحميل وعرض المنتجات
  function loadProds() {
    req("GET", "/rest/v1/products?select=*&order=id.desc", null, false, function (err, rows) {
      if (err || !Array.isArray(rows)) return;
      var box = $("prods-list");
      box.innerHTML = "";
      rows.forEach(function (p) {
        var row = document.createElement("div");
        row.className = "list-item";
        row.innerHTML = "<span><b>" + (p.name_ar || p.name) + "</b> — السعر: " + p.price + "</span>";
        var del = document.createElement("button");
        del.className = "del";
        del.textContent = "حذف";
        del.onclick = function () {
          req("DELETE", "/rest/v1/products?id=eq." + encodeURIComponent(p.id), null, false, function (e2) {
            if (e2) return notify("فشل حذف المنتج", true);
            notify("تم حذف المنتج");
            loadProds();
          });
        };
        row.appendChild(del);
        box.appendChild(row);
      });
    });
  }

  // رفع صورة ثم إضافة منتج
  $("prod-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var file = $("prod-file").files[0];

    function saveProduct(imgUrl) {
      var payload = {
        category_id: $("prod-cat").value,
        name_ar: $("prod-name-ar").value.trim(),
        name: $("prod-name").value.trim(),
        price: Number($("prod-price").value) || 0,
        description_ar: $("prod-desc-ar").value.trim() || null,
        description: $("prod-desc").value.trim() || null,
        img_url: imgUrl || null,
        popular: $("prod-popular").checked
      };
      req("POST", "/rest/v1/products", payload, false, function (err) {
        if (err) return notify("فشل حفظ المنتج: " + JSON.stringify(err), true);
        notify("تم حفظ المنتج بنجاح");
        $("prod-form").reset();
        loadProds();
      });
    }

    if (!file) return saveProduct(null);

    var ext = file.name.split(".").pop() || "jpg";
    var fileName = Date.now() + "." + ext;
    notify("جاري رفع الصورة...");

    req("POST", "/storage/v1/object/" + BUCKET + "/" + fileName, file, true, function (err) {
      if (err) return notify("فشل رفع الصورة: " + JSON.stringify(err), true);
      var publicUrl = SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/" + fileName;
      saveProduct(publicUrl);
    });
  });

  toggleUI();
})();