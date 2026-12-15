if (localStorage.getItem("login_email") && localStorage.getItem("login_password")) {
  document.getElementById("sign-in").classList.remove("hidden");
  document.getElementById("pre-log-in").textContent = localStorage.getItem("login_email");
  document.getElementById("pre-log-in").addEventListener("click", function () {
    document.getElementById("email").value = localStorage.getItem("login_email");
    document.getElementById("password").value = localStorage.getItem("login_password");
  });
}
// دالة فورية التنفيذ (IIFE) لعزل المتغيرات ومنع تسربها إلى النطاق العام window
(function () {
  // رابط مشروع Supabase الأساسي
  var SUPABASE_URL = "https://gmwdrebvnrugrlvssthr.supabase.co";
  // المفتاح العام (Publishable / Anon Key) للمصادقة وطلبات REST وStorage
  var SUPABASE_ANON_KEY = "sb_publishable_zf6VFUIMKVkiOBr-x4s54g_5rym7ZDo";
  // اسم الـ Bucket المخصص لتخزين صور القائمة والفعاليات والمعرض
  var BUCKET = "menu-images";
  // مفتاح حفظ بيانات جلسة تسجيل الدخول في localStorage
  var SESSION_KEY = "okqa_admin_session";

  // دالة مختصرة لجلب عنصر HTML عبر id
  var $ = function (id) {
    return document.getElementById(id);
  };

  // تخزين معرف الصف الحالي في جدول config (إذا كان موجوداً)
  var configRowId = null;
  // تخزين كائن الإعدادات (JSONB) الحالي للمحافظة على أي مفاتيح إضافية عند التحديث
  var currentConfigData = {};

  // حالة تعديل المنتج الحالي (null عند الإضافة، أو معرف المنتج عند التعديل)
  var editingProductId = null;
  var editingProductRecord = null;

  // قراءة جلسة المستخدم المخزنة محلياً وإرجاع كائن أو null
  function getSession() {
    try {
      // تحويل نص JSON المخزن في localStorage إلى كائن
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch (e) {
      // إرجاع null في حال تلف البيانات أو حظر التخزين المحلي
      return null;
    }
  }

  function saveLogInInfo(email, password) {
    try {
      localStorage.setItem("login_email", email);
      localStorage.setItem("login_password", password);
    } catch (e) {}
  }

  // حفظ جلسة تسجيل الدخول في localStorage أو حذفها عند تمرير null
  function setSession(s) {
    try {
      // إذا وُجدت جلسة نخزنها كنص JSON، وإلا نحذف المفتاح
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  // عرض رسالة حالة أو خطأ أسفل النماذج وتلوينها حسب النوع
  function setMsg(id, text, isErr) {
    // جلب عنصر الرسالة حسب id
    var n = $(id);
    // الخروج بأمان إذا لم يكن العنصر موجوداً
    if (!n) return;
    // تعيين نص الرسالة (أو تفريغه)
    n.textContent = text || "";
    // تطبيق كلاس الخطأ (err) أو النجاح (ok)
    n.className = "msg " + (isErr ? "err" : "ok");
  }

  // دالة عامة لإرسال طلبات HTTP غير متزامنة إلى Supabase (Auth, REST, Storage)
  function api(method, path, body, isFile, cb) {
    // جلب الجلسة الحالية لاستخدام access_token الخاص بالمستخدم المسجل إذا وُجد
    var session = getSession();
    // استخدام توكن الجلسة للمصادقة، أو المفتاح العام كاحتياطي
    var token = (session && session.access_token) || SUPABASE_ANON_KEY;
    // إنشاء كائن XMLHttpRequest لإرسال الطلب
    var xhr = new XMLHttpRequest();
    // فتح الاتصال بالمسار المطلوب على Supabase
    xhr.open(method, SUPABASE_URL + path, true);
    // إرسال هيدر apikey المطلوب من Supabase
    xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
    // إرسال هيدر Authorization بصيغة Bearer Token
    xhr.setRequestHeader("Authorization", "Bearer " + token);

    // إذا كان الطلب رفع ملف ثنائي إلى Storage
    if (isFile) {
      // تحديد نوع الملف (MIME type) أو نوع افتراضي
      xhr.setRequestHeader("Content-Type", body.type || "application/octet-stream");
    } else if (body !== undefined && body !== null) {
      // إذا كان الطلب يحمل بيانات JSON (مثل POST أو PATCH)
      xhr.setRequestHeader("Content-Type", "application/json");
      // طلب إرجاع السجلات المنشأة أو المعدلة من Supabase
      xhr.setRequestHeader("Prefer", "return=representation");
    }

    // معالجة الاستجابة عند وصولها من الخادم
    xhr.onload = function () {
      var data = null;
      try {
        // محاولة تحليل نص الاستجابة كـ JSON إذا لم يكن فارغاً
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch (e) {
        // الاحتفاظ بالنص الخام إذا لم يكن JSON صالحاً
        data = xhr.responseText;
      }
      // اعتبار الحالة ناجحة إذا كانت بين 200 و299
      if (xhr.status >= 200 && xhr.status < 300) {
        // استدعاء callback بدون خطأ وتمرير البيانات
        cb(null, data);
      } else {
        // إذا انتهت صلاحية التوكن (401) في طلب غير طلب تسجيل الدخول، نسجل الخروج ونعرض شاشة الدخول
        if (xhr.status === 401 && path.indexOf("/auth/v1/") !== 0) {
          setSession(null);
          showAuth();
        }
        // استخراج رسالة الخطأ من استجابة Supabase أو استخدام رمز الحالة HTTP
        var errText = (data && (data.msg || data.message || data.error_description)) || "HTTP " + xhr.status;
        // تمرير نص الخطأ والبيانات إلى callback
        cb(errText, data);
      }
    };

    // معالجة فشل الاتصال بالشبكة قبل وصول استجابة HTTP
    xhr.onerror = function () {
      cb("خطأ في الاتصال بالشبكة", null);
    };

    // إرسال الطلب حسب نوع المحتوى (بدون جسم، ملف مباشرة، أو JSON مسلسَل)
    if (body === undefined || body === null) xhr.send();
    else if (isFile) xhr.send(body);
    else xhr.send(JSON.stringify(body));
  }

  // رفع ملف صورة إلى مجلد داخل Bucket وإرجاع الرابط العام (Public URL)
  function uploadFile(folder, file, cb) {
    // إذا لم يتم اختيار ملف، نرجع بدون خطأ ورابط فارغ
    if (!file) return cb(null, "");
    // تنظيف اسم الملف من الرموز الخاصة والفراغات لتجنب مشاكل المسار
    var cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    // بناء مسار فريد للملف داخل المجلد باستخدام الطابع الزمني Date.now()
    var objectPath = folder + "/" + Date.now() + "_" + cleanName;
    // رفع الملف عبر endpoint التخزين في Supabase Storage
    api("POST", "/storage/v1/object/" + BUCKET + "/" + objectPath, file, true, function (err) {
      // إيقاف العملية وإرجاع الخطأ في حال فشل الرفع
      if (err) return cb(err, "");
      // تكوين الرابط العام المباشر للصورة بعد الرفع
      var publicUrl = SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/" + objectPath;
      // إرجاع الرابط العام بنجاح
      cb(null, publicUrl);
    });
  }

  // إظهار صندوق تسجيل الدخول وإخفاء لوحة الإدارة
  function showAuth() {
    $("login-box").classList.remove("hidden");
    $("panel-box").classList.add("hidden");
  }

  // إظهار لوحة الإدارة وتعبئة بيانات المستخدم وتحميل جميع الأقسام
  function showPanel() {
    // قراءة الجلسة الحالية لعرض بريد المستخدم
    var s = getSession();
    // إخفاء شاشة الدخول
    $("login-box").classList.add("hidden");
    // إظهار لوحة التحكم
    $("panel-box").classList.remove("hidden");
    // عرض البريد الإلكتروني للمستخدم المسجل إن وُجد
    $("user-email").textContent = (s && s.user && s.user.email) || "";
    // تحميل الأصناف (Categories)
    loadCategories();
    // تحميل المنتجات (Products)
    loadProducts();
    // تحميل الفعاليات (Events)
    loadEvents();
    // تحميل المعرض (Gallery)
    loadGallery();
    // تحميل الإعدادات العامة (Config)
    loadConfig();
  }

  /* التبويبات */
  // ربط حدث النقر على كل زر تبويب للتنقل بين أقسام اللوحة
  document.querySelectorAll(".tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      // قراءة اسم التبويب المستهدف من الخاصية data-tab
      var target = btn.getAttribute("data-tab");
      // تفعيل الكلاس active على الزر المضغوط فقط وإزالته عن البقية
      document.querySelectorAll(".tab-btn").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      // إظهار القسم المطابق للتبويب وإخفاء بقية الأقسام
      ["menu", "events", "gallery", "general"].forEach(function (name) {
        $("tab-" + name).classList.toggle("hidden", name !== target);
      });
    });
  });

  /* تسجيل الدخول والخروج */
  // معالجة إرسال نموذج تسجيل الدخول عبر البريد وكلمة المرور
  $("login-form").addEventListener("submit", function (e) {
    // منع إعادة تحميل الصفحة الافتراضية للنموذج
    e.preventDefault();
    // مسح أي رسالة خطأ سابقة
    setMsg("login-msg", "", false);
    // طلب access_token من Supabase Auth باستخدام كلمة المرور
    api(
      "POST",
      "/auth/v1/token?grant_type=password",
      {
        email: $("email").value.trim(),
        password: $("password").value,
      },
      false,
      function (err, data) {
        // عرض رسالة الخطأ إذا فشل الطلب أو لم يرجع access_token
        if (err || !data || !data.access_token) {
          setMsg("login-msg", err || "فشل تسجيل الدخول", true);
          return;
        }

        setSession(data);
        saveLogInInfo($("email").value.trim(), $("password").value);
        showPanel();
      },
    );
  });

  // معالجة النقر على زر تسجيل الخروج ومسح الجلسة والعودة لشاشة الدخول
  $("logout-btn").addEventListener("click", function () {
    setSession(null);
    showAuth();
  });

  /* ---------- Categories ---------- */
  // جلب الأصناف من جدول categories وتحديث قائمة الاختيار وقائمة العرض
  function loadCategories() {
    api("GET", "/rest/v1/categories?select=*&order=id.asc", null, false, function (err, rows) {
      // الخروج إذا حدث خطأ في الجلب
      if (err) return;
      // التأكد من أن النتيجة مصفوفة
      var list = Array.isArray(rows) ? rows : [];
      // تعبئة قائمة اختيار الصنف في نموذج إضافة المنتج
      var sel = $("prod-cat");
      sel.innerHTML = list
        .map(function (c) {
          return '<option value="' + c.id + '">' + (c.name_ar || c.name) + " (" + c.id + ")</option>";
        })
        .join("");

      // تفريغ حاوية عرض الأصناف وإعادة بنائها
      var box = $("cat-list");
      box.innerHTML = "";
      list.forEach(function (c) {
        // إنشاء صف لكل صنف
        var row = document.createElement("div");
        row.className = "row-item";
        // إضافة صورة الصنف (إن وجدت) واسمه ومعرّفه
        row.innerHTML = '<div class="row-left">' + (c.image ? '<img class="thumb" src="' + c.image + '" alt="">' : "") + "<div><strong>" + (c.name_ar || c.name) + "</strong> — <span>" + c.id + "</span></div>" + "</div>";
        // إنشاء زر حذف الصنف
        var del = document.createElement("button");
        del.type = "button";
        del.className = "danger";
        del.textContent = "حذف";
        // ربط حدث الحذف بطلب DELETE حسب id الصنف
        del.addEventListener("click", function () {
          api("DELETE", "/rest/v1/categories?id=eq." + encodeURIComponent(c.id), null, false, function (e2) {
            // إعادة تحميل الأصناف والمنتجات بعد الحذف الناجح
            if (!e2) {
              loadCategories();
              loadProducts();
            }
          });
        });
        // إلحاق زر الحذف بالصف ثم إلحاق الصف بالحاوية
        row.appendChild(del);
        box.appendChild(row);
      });
    });
  }

  // معالجة إرسال نموذج إضافة صنف جديد مع رفع صورة اختيارية
  $("cat-form").addEventListener("submit", function (e) {
    e.preventDefault();
    setMsg("cat-msg", "جاري الحفظ...", false);
    // قراءة ملف الصورة المختار إن وُجد
    var file = $("cat-file").files[0];
    // رفع الصورة إلى مجلد categories في Storage أولاً
    uploadFile("categories", file, function (upErr, imgUrl) {
      if (upErr) return setMsg("cat-msg", upErr, true);
      // إدراج الصنف الجديد في جدول categories عبر POST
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
          // تصفير النموذج وعرض رسالة نجاح وتحديث القائمة
          $("cat-form").reset();
          setMsg("cat-msg", "تم حفظ الصنف", false);
          loadCategories();
        },
      );
    });
  });

  /* ---------- Products ---------- */
  // إعادة نموذج المنتج إلى وضع الإضافة
  function resetProductForm() {
    editingProductId = null;
    editingProductRecord = null;
    $("prod-form").reset();
    $("prod-form-title").textContent = "إضافة منتج جديد (Products)";
    $("prod-submit-btn").textContent = "رفع الصورة وحفظ المنتج";
    $("prod-cancel-btn").classList.add("hidden");
  }

  // تعبئة نموذج المنتج ببيانات منتج موجود لبدء تعديله
  function startEditProduct(p) {
    editingProductId = p.id;
    editingProductRecord = p;
    $("prod-cat").value = p.category_id || "";
    $("prod-name-ar").value = p.name_ar || "";
    $("prod-name").value = p.name || "";
    $("prod-price").value = p.price !== undefined && p.price !== null ? p.price : "";
    $("prod-tag-ar").value = p.tagline_ar || "";
    $("prod-tag").value = p.tagline || "";
    $("prod-desc-ar").value = p.description_ar || "";
    $("prod-desc").value = p.description || "";
    $("prod-popular").checked = Boolean(p.popular);
    $("prod-file").value = "";

    $("prod-form-title").textContent = "تعديل المنتج #" + p.id;
    $("prod-submit-btn").textContent = "حفظ التعديلات";
    $("prod-cancel-btn").classList.remove("hidden");
    setMsg("prod-msg", "", false);
    $("prod-form").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("prod-cancel-btn").addEventListener("click", function () {
    resetProductForm();
    setMsg("prod-msg", "", false);
  });

  // جلب المنتجات من جدول products وعرضها مع إمكانية التعديل والحذف
  function loadProducts() {
    api("GET", "/rest/v1/products?select=*&order=id.desc", null, false, function (err, rows) {
      if (err) return;
      var list = Array.isArray(rows) ? rows : [];
      var box = $("prod-list");
      box.innerHTML = "";
      list.forEach(function (p) {
        // اختيار رابط الصورة من img_url أو أول عنصر في مصفوفة images
        var img = p.img_url || (Array.isArray(p.images) && p.images[0]) || "";
        var row = document.createElement("div");
        row.className = "row-item";
        // عرض صورة المنتج واسمه وسعره وعلامة ★ إذا كان popular
        row.innerHTML = '<div class="row-left">' + (img ? '<img class="thumb" src="' + img + '" alt="">' : "") + "<div><strong>" + (p.name_ar || p.name) + "</strong> — السعر: " + p.price + (p.popular ? " ★" : "") + "</div>" + "</div>";

        var actions = document.createElement("div");
        actions.className = "row-actions";

        // زر تعديل المنتج
        var edit = document.createElement("button");
        edit.type = "button";
        edit.className = "secondary";
        edit.textContent = "تعديل";
        edit.addEventListener("click", function () {
          startEditProduct(p);
        });

        // زر حذف المنتج
        var del = document.createElement("button");
        del.type = "button";
        del.className = "danger";
        del.textContent = "حذف";
        del.addEventListener("click", function () {
          // حذف المنتج من Supabase حسب id وتحديث القائمة
          api("DELETE", "/rest/v1/products?id=eq." + p.id, null, false, function (e2) {
            if (!e2) {
              if (editingProductId === p.id) resetProductForm();
              loadProducts();
            }
          });
        });

        actions.appendChild(edit);
        actions.appendChild(del);
        row.appendChild(actions);
        box.appendChild(row);
      });
    });
  }

  // معالجة إرسال نموذج إضافة منتج جديد أو تعديل منتج قائم
  $("prod-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var isEditing = editingProductId !== null;
    setMsg("prod-msg", isEditing ? "جاري حفظ التعديلات..." : "جاري الرفع والحفظ...", false);
    var file = $("prod-file").files[0];

    // رفع صورة المنتج إلى مجلد products في Storage (إذا تم اختيار ملف جديد)
    uploadFile("products", file, function (upErr, imgUrl) {
      if (upErr) return setMsg("prod-msg", upErr, true);

      var prevImg = (editingProductRecord && editingProductRecord.img_url) || null;
      var prevImages = editingProductRecord && Array.isArray(editingProductRecord.images) ? editingProductRecord.images : [];

      var finalImgUrl = imgUrl || (isEditing ? prevImg : null);
      var finalImages = imgUrl ? [imgUrl] : isEditing ? prevImages : [];

      var payload = {
        category_id: $("prod-cat").value,
        name_ar: $("prod-name-ar").value.trim(),
        name: $("prod-name").value.trim(),
        price: Number($("prod-price").value) || 0,
        tagline_ar: $("prod-tag-ar").value.trim(),
        tagline: $("prod-tag").value.trim(),
        description_ar: $("prod-desc-ar").value.trim(),
        description: $("prod-desc").value.trim(),
        img_url: finalImgUrl,
        images: finalImages,
        popular: $("prod-popular").checked,
      };

      if (isEditing) {
        api("PATCH", "/rest/v1/products?id=eq." + editingProductId, payload, false, function (err) {
          if (err) return setMsg("prod-msg", err, true);
          resetProductForm();
          setMsg("prod-msg", "تم تحديث المنتج بنجاح", false);
          loadProducts();
        });
      } else {
        api("POST", "/rest/v1/products", payload, false, function (err) {
          if (err) return setMsg("prod-msg", err, true);
          $("prod-form").reset();
          setMsg("prod-msg", "تم حفظ المنتج", false);
          loadProducts();
        });
      }
    });
  });

  /* ---------- Events ---------- */
  // جلب الفعاليات من جدول events وعرضها مع زر الحذف
  function loadEvents() {
    api("GET", "/rest/v1/events?select=*&order=id.desc", null, false, function (err, rows) {
      if (err) return;
      var list = Array.isArray(rows) ? rows : [];
      var box = $("ev-list");
      box.innerHTML = "";
      list.forEach(function (ev) {
        var row = document.createElement("div");
        row.className = "row-item";
        // عرض صورة الفعالية (إن وجدت) وعنوانها وتاريخها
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

  // معالجة إرسال نموذج إضافة فعالية جديدة
  $("event-form").addEventListener("submit", function (e) {
    e.preventDefault();
    setMsg("ev-msg", "جاري الحفظ...", false);
    var file = $("ev-file").files[0];
    // رفع صورة الفعالية إلى مجلد events في Storage (اختياري)
    uploadFile("events", file, function (upErr, imgUrl) {
      if (upErr) return setMsg("ev-msg", upErr, true);
      // إدراج الفعالية في جدول events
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
  // جلب صور المعرض من جدول gallery وعرضها مع زر الحذف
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

  // معالجة إرسال نموذج إضافة صورة للمعرض (يتطلب اختيار ملف صورة)
  $("gallery-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var file = $("gal-file").files[0];
    // التحقق من وجود ملف قبل بدء الرفع
    if (!file) return setMsg("gal-msg", "اختر صورة أولاً", true);
    setMsg("gal-msg", "جاري الرفع...", false);
    // رفع الصورة إلى مجلد gallery في Storage
    uploadFile("gallery", file, function (upErr, url) {
      if (upErr) return setMsg("gal-msg", upErr, true);
      // إضافة سجل الصورة بالرابط العام والأوصاف إلى جدول gallery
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
  // تعبئة حقول نموذج الإعدادات من كائن data المحمّل من قاعدة البيانات
  function fillConfigForm(d) {
    // استخراج الكائنات الفرعية بأمان لتجنب أخطاء undefined
    var oh = d.openingHours || {};
    var mp = d.map || {};
    var pr = d.price || {};
    // تعبئة كل حقل بقيمته الحالية أو قيمة افتراضية مناسبة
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

  // جلب أول صف من جدول config وحفظ معرفه وبياناته وتعبئة النموذج
  function loadConfig() {
    api("GET", "/rest/v1/config?select=*&order=id.asc&limit=1", null, false, function (err, rows) {
      if (err) return;
      // إذا وُجد صف، نخزن id وdata؛ وإلا نعتبر الجدول فارغاً ليتم إنشاؤه عند الحفظ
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

  // معالجة حفظ الإعدادات العامة (تحديث الصف الحالي بـ PATCH أو إنشاء صف جديد بـ POST)
  $("cfg-form").addEventListener("submit", function (e) {
    e.preventDefault();
    setMsg("cfg-msg", "جاري الحفظ...", false);
    // دمج الإعدادات القديمة مع القيم الجديدة المعدّلة من النموذج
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

    // إذا كان هناك صف مسبق في config نعدّله عبر PATCH، وإلا ننشئ صفاً جديداً عبر POST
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

  // نقطة البداية عند تحميل الملف: عرض اللوحة مباشرة إذا كانت هناك جلسة مخزنة، أو إظهار شاشة الدخول
  if (getSession()) showPanel();
  else showAuth();
})();
