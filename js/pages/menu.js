(function () {
  // دالة فورية التنفيذ لعزل المتغيرات ضمن نطاق هذا الملف ومنع تسربها للنطاق العام
  var tabs = document.getElementById("tabs"); // عنصر حاوية أزرار التبويبات (الأصناف) في الصفحة
  var grid = document.getElementById("grid"); // عنصر حاوية شبكة عرض بطاقات المنتجات
  var cats = []; // مصفوفة لتخزين قائمة الأصناف المحمّلة
  var token = 0; // عداد تسلسلي لتمييز أحدث طلب تحميل وتجاهل الطلبات السابقة

  function show(list) {
    // دالة لعرض قائمة المنتجات داخل الشبكة أو رسالة عدم وجود عناصر
    grid.innerHTML = ""; // تفريغ الشبكة قبل عرض العناصر الجديدة
    if (!list.length) {
      // التحقق مما إذا كانت القائمة فارغة
      var p = document.createElement("p"); // إنشاء عنصر فقرة نصية للرسالة
      p.className = "muted center"; // إضافة كلاسات التنسيق والتوسيط
      p.style.gridColumn = "1 / -1"; // جعل الرسالة تمتد عبر كامل أعرض الشبكة
      p.textContent = i18n.t("noItems"); // تعيين نص "لا توجد عناصر" المترجم حسب اللغة
      grid.appendChild(p); // إضافة الفقرة إلى الشبكة
      return; // إنهاء الدالة لعدم وجود منتجات لعرضها
    }
    list.forEach(function (item, i) {
      // المرور على كل منتج في القائمة مع فهرسه
      grid.appendChild(UI.productCard(item, i)); // إنشاء بطاقة المنتج وإضافتها إلى الشبكة
    });
  }

  function select(id) {
    // دالة لتفعيل تبويب صنف معين وتحديث الرابط وتحميل منتجاته
    var my = ++token; // يتجاهل الطلبات القديمة عند الضغط السريع
    UI.qa(".tab", tabs).forEach(function (b) {
      // المرور على جميع أزرار التبويبات داخل tabs
      b.classList.toggle("is-active", b.getAttribute("data-id") === id); // تفعيل كلاس is-active على التبويب المختار فقط
    });
    try {
      // محاولة تحديث رابط المتصفح دون إعادة تحميل الصفحة
      history.replaceState(null, "", "?cat=" + encodeURIComponent(id)); // تحديث معامل cat في شريط العنوان
    } catch (e) {} // تجاهل الخطأ إذا منعت البيئة تعديل السجل (مثل بعض بيئات file://)
    if (id === "all") {
      // إذا تم اختيار تبويب "الكل"
      UI.loadAll(function (l) {
        // تحميل جميع المنتجات من كافة الأصناف
        if (my === token) show(l); // عرض المنتجات فقط إذا كان هذا الطلب هو الأحدث
      });
    } else {
      // إذا تم اختيار صنف محدد
      var c = cats.filter(function (x) {
        // البحث في الأصناف عن الصنف المطابق للمعرف id
        return x.id === id; // شرط تطابق معرف الصنف
      })[0]; // أخذ أول صنف مطابق
      if (c)
        // التأكد من وجود الصنف
        UI.loadProducts(c, function (l) {
          // تحميل منتجات هذا الصنف
          if (my === token) show(l); // عرض المنتجات فقط إذا كان هذا الطلب هو الأحدث
        });
    }
  }

  UI.loadCategories(function (list) {
    // تحميل قائمة الأصناف عند بدء تشغيل السكربت
    cats = list; // حفظ قائمة الأصناف في المتغير cats
    var items = [{ id: "all", label: i18n.t("all") }].concat(
      // إنشاء قائمة التبويبات مبتدئة بتبويب "الكل"
      list.map(function (c) {
        // تحويل كل صنف إلى كائن يحتوي على المعرف والاسم المترجم
        return { id: c.id, label: i18n.pick(c, "name") }; // إرجاع معرف الصنف واسمه حسب اللغة الحالية
      }),
    );
    items.forEach(function (it) {
      // المرور على كل عنصر تبويب لإنشاء زره
      var b = document.createElement("button"); // إنشاء عنصر زر HTML
      b.type = "button"; // تحديد نوع الزر كزر عادي وليس إرسال نموذج
      b.className = "tab"; // تعيين كلاس التنسيق الخاص بالتبويب
      b.textContent = it.label; // تعيين نص الزر باسم الصنف أو "الكل"
      b.setAttribute("data-id", it.id); // تخزين معرف الصنف في خاصية data-id
      b.addEventListener("click", function () {
        // ربط حدث النقر على الزر بدالة select
        select(it.id); // اختيار هذا الصنف وتحميل منتجاته
      });
      tabs.appendChild(b); // إضافة زر التبويب إلى حاوية التبويبات
    });
    var want = new URLSearchParams(location.search).get("cat") || "all"; // قراءة الصنف المطلوب من رابط الصفحة أو "all" افتراضياً
    var ok = // التحقق مما إذا كان الصنف المطلوب صالحاً وموجوداً في القائمة
      want === "all" || // صحيح إذا كان المطلوب "الكل"
      list.some(function (c) {
        // أو إذا طابق معرف أي صنف في القائمة
        return c.id === want; // شرط وجود الصنف
      });
    select(ok ? want : "all"); // تحديد الصنف المطلوب إذا كان صالحاً وإلا الرجوع إلى "all"
  });
})(); // إنهاء واستدعاء الدالة الفورية
