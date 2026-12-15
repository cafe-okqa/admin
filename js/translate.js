let en = {
  heroDescription1: "brewing more than coffee",
  heroDescription2: "we brew experiences",
  heroDescription3: "taste o",
  navBtn: "Explore our menu -->",
  section1Desc1: "Good coffee,",
  section1Desc2: "good mood",
  footerDesc: "Crafted coffee & warm moments every single day.",
  footerWhatsapp: "WhatsApp",
  footerInstagram: "Instagram",
  footerLocation: "Location",
  footerCopy: "© 2026 OKQA. All rights reserved.",
};

let ar = {
  heroDescription1: "نحن نحضّر أكثر من القهوة",
  heroDescription2: "نحن نحضّر تجارب",
  heroDescription3: "مذاق",
  navBtn: "استكشف قائمة طعامنا <--",
  section1Desc1: "قهوة جيدة،",
  section1Desc2: "مزاج جيد",
  footerDesc: "قهوة مختصة ولحظات دافئة كل يوم.",
  footerWhatsapp: "واتساب",
  footerInstagram: "إنستغرام",
  footerLocation: "الموقع",
  footerCopy: "© 2026 OKQA. جميع الحقوق محفوظة.",
};

let currentLanguage = localStorage.getItem("language") || "en";

let langChangeBtn = document.querySelector("#change-lang");
let heroDesc1 = document.getElementById("hero-desc-1");
let heroDesc2 = document.getElementById("hero-desc-2");
let heroDesc3 = document.getElementById("hero-desc-3");
let navBtn = document.getElementById("nav-btn");
let main = document.querySelector("main");

let footerDesc = document.getElementById("footer-desc");
let footerWhatsapp = document.getElementById("footer-whatsapp");
let footerInstagram = document.getElementById("footer-instagram");
let footerLocation = document.getElementById("footer-location");
let footerCopy = document.getElementById("footer-copy");

if (main) {
  main.innerHTML = `
    <p id="sec1-desc-1" class="text-[30px] text-black italic font-bold mt-4 mx-4"></p>
    <p id="sec1-desc-2" class="text-[30px] text-black italic font-bold mx-4"></p>
    <section class="m-4 sm:m-6 flex overflow-x-auto no-scrollbar" id="first-section">
      <img src="images/main/coffee1.jfif" alt="Coffee 1" class="w-56 shrink-0 me-2 rounded-3xl h-[30vh] object-cover" />
      <img src="images/main/coffee2.jfif" alt="Coffee 2" class="w-56 shrink-0 mx-2 rounded-3xl h-[30vh] object-cover" />
      <img src="images/main/coffee3.jfif" alt="Coffee 3" class="w-56 shrink-0 ms-2 rounded-3xl h-[30vh] object-cover" />
    </section>`;
}

let sec1Desc1 = document.getElementById("sec1-desc-1");
let sec1Desc2 = document.getElementById("sec1-desc-2");

function updateContent() {
  let content = currentLanguage === "en" ? en : ar;
  let dir = currentLanguage === "ar" ? "rtl" : "ltr";

  localStorage.setItem("language", currentLanguage);
  localStorage.setItem("direction", dir);
  document.documentElement.setAttribute("dir", dir);
  document.documentElement.setAttribute("lang", currentLanguage);

  if (heroDesc1) heroDesc1.textContent = content.heroDescription1;
  if (heroDesc2) heroDesc2.textContent = content.heroDescription2;
  if (heroDesc3) heroDesc3.textContent = content.heroDescription3;
  if (navBtn) navBtn.textContent = content.navBtn;
  if (sec1Desc1) sec1Desc1.textContent = content.section1Desc1;
  if (sec1Desc2) sec1Desc2.textContent = content.section1Desc2;

  if (footerDesc) footerDesc.textContent = content.footerDesc;
  if (footerWhatsapp) footerWhatsapp.textContent = content.footerWhatsapp;
  if (footerInstagram) footerInstagram.textContent = content.footerInstagram;
  if (footerLocation) footerLocation.textContent = content.footerLocation;
  if (footerCopy) footerCopy.textContent = content.footerCopy;
}

updateContent();

if (langChangeBtn) {
  langChangeBtn.addEventListener("click", () => {
    currentLanguage = currentLanguage === "en" ? "ar" : "en";
    updateContent();
  });
}
