(function () {
  // دالة فورية التنفيذ لعزل المتغيرات ضمن نطاق هذا الملف فقط
  var $ = function (id) {
    // دالة مختصرة لجلب عنصر من الصفحة بواسطة الـ id الخاص به
    return document.getElementById(id); // إرجاع العنصر المطابق للمعرف
  };
  var q = new URLSearchParams(location.search); // قراءة معاملات الاستعلام (query parameters) من رابط الصفحة الحالي
  var catId = q.get("category") || q.get("cat"); // استخراج معرف الصنف من الرابط سواء كان باسم category أو cat
  var pid = String(q.get("id") || ""); // استخراج معرف المنتج من الرابط وتحويله إلى نص (أو نص فارغ إذا لم يوجد)
  var cur = null, // متغير لتخزين بيانات المنتج الحالي المعروض في الصفحة
    imgs = [], // مصفوفة لتخزين روابط صور المنتج الحالي
    idx = 0, // مؤشر الصورة الحالية المعروضة من مصفوفة imgs
    qty = 1; // الكمية المختارة لإضافتها إلى السلة (تبدأ بـ 1)

  function notFound() {
    // دالة تعرض رسالة "غير موجود" عند عدم العثور على الصنف أو المنتج
    $("p-name").textContent = i18n.t("notFound"); // تعيين نص الرسالة المترجمة في عنصر اسم المنتج
  }

  function paintFav() {
    // دالة لتحديث شكل وحالة زر المفضلة حسب حالة المنتج الحالية
    var on = UI.Favs.has(cur._cat, cur.id); // التحقق مما إذا كان المنتج مضافاً إلى المفضلة
    var b = $("p-fav"); // جلب زر المفضلة من الصفحة
    b.classList.toggle("is-fav", on); // إضافة أو إزالة كلاس is-fav بناءً على حالة المفضلة
    b.innerHTML = '<i class="' + (on ? "fa-solid" : "fa-regular") + ' fa-heart"></i>'; // تبديل أيقونة القلب بين ممتلئة وفارغة
    b.setAttribute("aria-label", i18n.t(on ? "removeFav" : "addFav")); // تحديث الوصف الصوتي للزر حسب اللغة
  }

  function paintImg() {
    // دالة لعرض الصورة الحالية للمنتج والتحكم بأزرار التنقل بين الصور
    $("p-img").src = imgs[idx] || "../../images/logo.jpg"; // تعيين رابط الصورة الحالية في عنصر الصورة
    $("p-img").onerror = function () {
      $("p-img").src = "../../images/logo.jpg";
    };
    $("p-img").alt = i18n.pick(cur, "name"); // تعيين النص البديل للصورة باسم المنتج حسب اللغة
    $("p-prev").hidden = $("p-next").hidden = imgs.length < 2; // إخفاء أزرار السابق والتالي إذا كان للمنتج أقل من صورتين
  }

  function render(p) {
    // دالة لرسم وتعبئة بيانات المنتج بالكامل داخل عناصر الصفحة
    cur = p; // حفظ كائن المنتج في المتغير cur
    var mainImg = p.img_url || p.imgUrl || "";
    imgs = Array.isArray(p.images) && p.images.length ? p.images : mainImg ? [mainImg] : [];
    idx = 0; // إعادة مؤشر الصورة إلى أول صورة
    document.title = i18n.pick(p, "name") + " | " + UI.brand; // تحديث عنوان تبويب المتصفح باسم المنتج والعلامة التجارية
    $("p-name").textContent = i18n.pick(p, "name"); // عرض اسم المنتج حسب اللغة الحالية
    $("p-tag").textContent = i18n.pick(p, "tagline"); // عرض العبارة الترويجية (tagline) للمنتج حسب اللغة
    $("p-desc").textContent = i18n.pick(p, "descreption") || p.description || ""; // عرض وصف المنتج حسب اللغة مع دعم اختلاف اسم الحقل
    $("p-price").innerHTML = ""; // تفريغ حاوية السعر قبل إضافة السعر الجديد
    $("p-price").appendChild(UI.priceBox(p.Price || p.price)); // إنشاء وإضافة صندوق السعر للمنتج
    paintImg(); // عرض صورة المنتج الأولى وتحديث أزرار المعرض
    paintFav(); // تحديث حالة زر المفضلة للمنتج
  }

  $("p-prev").addEventListener("click", function () {
    // مستمع لنقر زر الصورة السابقة
    idx = (idx - 1 + imgs.length) % imgs.length; // الانتقال للصورة السابقة بشكل دائري (يرجع للنهاية إذا كان عند 0)
    paintImg(); // تحديث الصورة المعروضة
  });
  $("p-next").addEventListener("click", function () {
    // مستمع لنقر زر الصورة التالية
    idx = (idx + 1) % imgs.length; // الانتقال للصورة التالية بشكل دائري (يرجع للبداية بعد آخر صورة)
    paintImg(); // تحديث الصورة المعروضة
  });
  $("p-minus").addEventListener("click", function () {
    // مستمع لنقر زر إنقاص الكمية
    if (qty > 1) {
      // التأكد من أن الكمية أكبر من 1 حتى لا تنزل تحت الحد الأدنى
      qty--; // إنقاص الكمية بمقدار 1
      $("p-qty").textContent = qty; // تحديث عرض الكمية في الواجهة
    }
  });
  $("p-plus").addEventListener("click", function () {
    // مستمع لنقر زر زيادة الكمية
    qty++; // زيادة الكمية بمقدار 1
    $("p-qty").textContent = qty; // تحديث عرض الكمية في الواجهة
  });
  $("p-fav").addEventListener("click", function () {
    // مستمع لنقر زر المفضلة
    if (cur) {
      // التأكد من وجود منتج محمّل حالياً
      UI.Favs.toggle(cur); // إضافة المنتج للمفضلة أو إزالته منها
      paintFav(); // تحديث شكل زر المفضلة بعد التبديل
    }
  });
  $("p-add").addEventListener("click", function () {
    // مستمع لنقر زر "أضف إلى الطلب / السلة"
    if (!cur) return; // الخروج إذا لم يكن هناك منتج محمّل
    UI.Cart.add(cur, qty); // إضافة المنتج بالكمية المحددة إلى السلة وتحديث العدادات
    $("p-msg").textContent = i18n.t("added", { qty: qty, name: i18n.pick(cur, "name") }); // عرض رسالة تأكيد الإضافة مع الكمية واسم المنتج
    qty = 1; // إعادة تعيين الكمية المختارة إلى 1 بعد الإضافة
    $("p-qty").textContent = qty; // تحديث عرض الكمية في الواجهة إلى 1
  });

  UI.loadCategories(function (cats) {
    // تحميل قائمة الأصناف أولاً للبحث عن الصنف المطلوب
    var c = cats.filter(function (x) {
      // البحث عن الصنف الذي يطابق معرف catId
      return x.id === catId; // شرط تطابق معرف الصنف
    })[0]; // أخذ أول نتيجة مطابقة
    if (!c) return notFound(); // عرض "غير موجود" إذا لم يتم العثور على الصنف
    UI.loadProducts(c, function (list) {
      // تحميل منتجات الصنف المطابق
      var p = list.filter(function (x) {
        // البحث عن المنتج الذي يطابق معرف pid
        return String(x.id) === pid; // شرط تطابق معرف المنتج كنص
      })[0]; // أخذ أول منتج مطابق
      if (p)
        render(p); // عرض بيانات المنتج إذا تم العثور عليه
      else notFound(); // عرض "غير موجود" إذا لم يتم العثور على المنتج
    });
  });
})(); // إنهاء واستدعاء الدالة الفورية
