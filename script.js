// =========================================================
// script.js - interaksi portofolio Silfa (v2, 3D parallax)
// =========================================================
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 1. Tahun otomatis di footer
document.getElementById("year").textContent = new Date().getFullYear();

// 2. Navbar: bayangan saat di-scroll
const nav = document.getElementById("nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 30);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// 3. Menu hamburger (HP)
const toggle = document.getElementById("navToggle");
const links = document.getElementById("navLinks");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
links.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    links.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  })
);

// 4. Animasi muncul saat di-scroll
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduce) {
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }),
    { threshold: 0.12 }
  );
  revealEls.forEach((el, i) => { el.style.setProperty("--rd", (i % 4) * 90 + "ms"); io.observe(el); });
} else {
  revealEls.forEach((el) => el.classList.add("in"));
}

// 5. Menu aktif sesuai section
const sections = document.querySelectorAll("main section[id]");
const menuLinks = document.querySelectorAll(".nav__links a");
const spy = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (e.isIntersecting)
      menuLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id));
  }),
  { rootMargin: "-45% 0px -50% 0px" }
);
sections.forEach((s) => spy.observe(s));

// 6. Filter galeri
const filterBtns = document.querySelectorAll(".filters button");
const items = document.querySelectorAll("#galleryGrid .item");
filterBtns.forEach((btn) =>
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
    const f = btn.dataset.filter;
    items.forEach((it) => it.classList.toggle("hide", f !== "all" && it.dataset.cat !== f));
  })
);

// 7. Ukuran tile mengikuti rasio asli tiap karya (16:9, 9:16, dll.)
items.forEach((it) => {
  const img = it.querySelector("img");
  const vid = it.querySelector("video");
  const setRatio = (w, h) => { if (w && h) it.style.aspectRatio = w + " / " + h; };
  if (img) {
    if (img.complete && img.naturalWidth) setRatio(img.naturalWidth, img.naturalHeight);
    else img.addEventListener("load", () => setRatio(img.naturalWidth, img.naturalHeight));
  }
  if (vid) vid.addEventListener("loadedmetadata", () => setRatio(vid.videoWidth, vid.videoHeight));
  if (img || vid) { it.tabIndex = 0; it.setAttribute("role", "button"); }
});

// 7b. Karya dengan beberapa slide (mis. undangan pink + klasik): ganti slide di dalam tile
items.forEach((it) => {
  if (!it.dataset.slides) return;
  it.querySelectorAll(".slide").forEach((s) => {
    const im = s.querySelector("img");
    if (im) s.style.setProperty("--bgimg", 'url("' + im.getAttribute("src") + '")');
  });
  it.dataset.cur = "0";
  // titik penanda dibuat sesuai jumlah slide
  const dots = it.querySelector(".dots");
  if (dots) dots.innerHTML = [...it.querySelectorAll(".slide")].map((_, k) => (k ? "<i></i>" : '<i class="on"></i>')).join("");
});
function setSlide(it, i) {
  const slides = it.querySelectorAll(".slide");
  const dots = it.querySelectorAll(".dots i");
  const n = slides.length;
  i = (i + n) % n;
  it.dataset.cur = i;
  slides.forEach((s, k) => s.classList.toggle("on", k === i));
  dots.forEach((d, k) => d.classList.toggle("on", k === i));
  const lab = (it.dataset.labels || "").split("|")[i];
  const cap = it.querySelector("figcaption");
  if (lab && cap) cap.textContent = lab;
}
document.querySelectorAll(".slide-nav").forEach((b) =>
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    const it = b.closest(".item");
    setSlide(it, +it.dataset.cur + (b.classList.contains("slide-nav--next") ? 1 : -1));
  })
);

// 7c. Klik karya untuk membukanya lebih besar (lightbox)
const lb = document.getElementById("lb");
const lbStage = document.getElementById("lbStage");
const lbCap = document.getElementById("lbCap");
let lbIndex = -1;

// daftar semua "halaman" yang tampil (tiap slide dihitung sendiri)
function entries() {
  const out = [];
  items.forEach((it) => {
    if (it.classList.contains("hide")) return;
    const vid = it.querySelector("video");
    if (it.dataset.slides) {
      const labs = (it.dataset.labels || "").split("|");
      it.dataset.slides.split("|").forEach((src, k) =>
        out.push({ it, slide: k, src, cap: labs[k] || "" })
      );
    } else if (vid) {
      out.push({ it, src: vid.getAttribute("src"), poster: vid.getAttribute("poster") || "", video: true,
        cap: (it.querySelector("figcaption") || {}).textContent || "" });
    } else if (it.querySelector("img")) {
      out.push({ it, src: it.querySelector("img").getAttribute("src"),
        cap: (it.querySelector("figcaption") || {}).textContent || "" });
    }
  });
  return out;
}
function lbShow(en) {
  lbStage.innerHTML = "";
  let el;
  if (en.video) {
    el = document.createElement("video");
    el.src = en.src; el.poster = en.poster;
    el.controls = true; el.autoplay = true; el.playsInline = true;
  } else {
    el = document.createElement("img");
    el.src = en.src; el.alt = "";
  }
  lbStage.appendChild(el);
  lbCap.textContent = en.cap;
}
function lbOpen(it) {
  const list = entries();
  const slide = it.dataset.slides ? +it.dataset.cur || 0 : 0;
  lbIndex = list.findIndex((en) => en.it === it && (en.slide || 0) === slide);
  if (lbIndex < 0) return;
  lbShow(list[lbIndex]);
  lb.hidden = false;
  document.body.style.overflow = "hidden";
}
function lbClose() {
  lb.hidden = true;
  lbStage.innerHTML = ""; // menghentikan video
  document.body.style.overflow = "";
}
function lbStep(d) {
  const list = entries();
  if (!list.length) return;
  lbIndex = (lbIndex + d + list.length) % list.length;
  const en = list[lbIndex];
  if (en.it.dataset.slides) setSlide(en.it, en.slide); // tile ikut pindah slide
  lbShow(en);
}
items.forEach((it) => {
  it.addEventListener("click", () => lbOpen(it));
  it.addEventListener("keydown", (e) => {
    if (e.target !== it) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); it.click(); }
  });
});
document.getElementById("lbClose").addEventListener("click", lbClose);
document.getElementById("lbPrev").addEventListener("click", () => lbStep(-1));
document.getElementById("lbNext").addEventListener("click", () => lbStep(1));
lb.addEventListener("click", (e) => { if (e.target === lb || e.target === lbStage) lbClose(); });
document.addEventListener("keydown", (e) => {
  if (lb.hidden) return;
  if (e.key === "Escape") lbClose();
  if (e.key === "ArrowLeft") lbStep(-1);
  if (e.key === "ArrowRight") lbStep(1);
});

// 8. Efek 3D miring pada kartu (.tilt) saat kursor/jari bergerak
if (!reduce) {
  document.querySelectorAll(".tilt").forEach((el) => {
    const max = el.classList.contains("item") ? 7 : 9;
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.classList.add("is-tilting");
      el.style.setProperty("--ry", (x * max * 2).toFixed(2) + "deg");
      el.style.setProperty("--rx", (-y * max * 2).toFixed(2) + "deg");
    });
    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-tilting");
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--rx", "0deg");
    });
  });
}

// 9. Hero parallax 3D: ikut kursor di laptop, melayang pelan + ikut scroll di HP
const hero = document.getElementById("home");
const scene = document.getElementById("scene");
let tx = 0, ty = 0, cx = 0, cy = 0, hasPointer = false;
if (!reduce) {
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    hasPointer = true;
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  hero.addEventListener("pointerleave", () => { hasPointer = false; });

  // 10. Parallax scroll untuk dekorasi [data-speed]
  const speedEls = document.querySelectorAll("[data-speed]");
  const tick = (t) => {
    // gerak halus otomatis kalau tidak ada kursor (HP / diam)
    if (!hasPointer) {
      const s = window.scrollY / Math.max(hero.offsetHeight, 1);
      tx = Math.sin(t / 2200) * 0.55;
      ty = Math.cos(t / 2900) * 0.4 + Math.min(s, 1.2) * 0.9;
    }
    cx += (tx - cx) * 0.08;
    cy += (ty - cy) * 0.08;
    scene.style.setProperty("--px", cx.toFixed(3));
    scene.style.setProperty("--py", cy.toFixed(3));

    const vh = window.innerHeight;
    speedEls.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const off = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
      el.style.transform = "translate3d(0," + off.toFixed(1) + "px,0)";
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
