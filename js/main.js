/**
 * AQ VAR — site behavior
 * Sections: mobile nav, pet-tag flip, hero video, gallery grid, FAQ accordion,
 * order form (Web3Forms), init.
 */

document.addEventListener("DOMContentLoaded", () => {
  initMobileNav();
  initLangDropdown();
  initTagFlip();
  initHeroVideo();
  initVideoModal();
  initLightbox();
  initGalleryGrid();
  initFaq();
  initOrderForm();
  if (window.AQVAR_i18nInit) window.AQVAR_i18nInit();
});

/* ---------- MOBILE NAV ---------- */
function initMobileNav() {
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");
  if (!menuToggle || !navLinks) return;

  menuToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  navLinks.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => navLinks.classList.remove("open")),
  );
}

/* ---------- PET TAG FLIP ---------- */
function initTagFlip() {
  const tag = document.getElementById("petTag");
  const swayWrap = document.getElementById("tagSwayWrap");
  if (!tag) return;

  // Pause the idle sway animation while flipped or hovered/focused, so
  // it never fights with the flip transition (see the CSS comment on
  // .tag-sway-wrap for why they're on separate elements now).
  function syncSway() {
    if (!swayWrap) return;
    const shouldPause =
      tag.classList.contains("flipped") ||
      tag.matches(":hover") ||
      tag.matches(":focus-visible");
    swayWrap.classList.toggle("paused", shouldPause);
  }

  function toggleTag() {
    tag.classList.toggle("flipped");
    syncSway();
  }
  tag.addEventListener("click", toggleTag);
  tag.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleTag();
    }
  });
  tag.addEventListener("mouseenter", syncSway);
  tag.addEventListener("mouseleave", syncSway);
  tag.addEventListener("focus", syncSway);
  tag.addEventListener("blur", syncSway);
}

/* ---------- HERO BACKGROUND VIDEO ---------- */
function initHeroVideo() {
  const heroSection = document.getElementById("heroSection");
  const video = document.getElementById("heroBgVideo");
  const soundBtn = document.getElementById("heroSoundBtn");
  if (!heroSection || !video) return;

  // Respect reduced-motion preference — never attempt the video, keep
  // the default static paper hero.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  function activate() {
    heroSection.classList.add("has-video");
    video.classList.add("is-loaded");
    if (soundBtn) soundBtn.hidden = false;
  }

  function fallback() {
    // No file at media/hero-bg.mp4 yet (or it failed to load) — stay on
    // the default paper hero exactly as if this feature didn't exist.
    heroSection.classList.remove("has-video");
    video.classList.remove("is-loaded");
    if (soundBtn) soundBtn.hidden = true;
  }

  video.addEventListener("loadeddata", activate);
  video.addEventListener("error", fallback, true);

  // Only start fetching/playing once the hero is actually in view.
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (video.preload !== "auto") {
              video.preload = "auto";
              video.load();
            }
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.15 },
    );
    io.observe(heroSection);
  } else {
    video.preload = "auto";
    video.load();
  }
}

/* ---------- HERO SOUND -> VIDEO MODAL ----------
   Background video must stay muted to autoplay, so "unmute" instead
   opens the same clip, with sound, in a modal — picking up from
   roughly where the background loop currently is. */
function initVideoModal() {
  const soundBtn = document.getElementById("heroSoundBtn");
  const bgVideo = document.getElementById("heroBgVideo");
  const modal = document.getElementById("videoModal");
  const player = document.getElementById("videoModalPlayer");
  const closeBtn = document.getElementById("videoModalClose");
  if (!soundBtn || !modal || !player || !closeBtn) return;

  function open() {
    const source = bgVideo?.currentSrc || bgVideo?.querySelector("source")?.src;
    if (source) player.src = source;
    player.muted = false;
    player.currentTime = bgVideo?.currentTime || 0;
    bgVideo?.pause();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    player.play().catch(() => {});
    closeBtn.focus();
  }

  function close() {
    player.pause();
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    bgVideo?.play().catch(() => {});
  }

  soundBtn.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) close();
  });
}

/* ---------- MOBILE LANGUAGE DROPDOWN ---------- */
function initLangDropdown() {
  const dropdown = document.getElementById("langDropdown");
  const toggle = document.getElementById("langDropdownToggle");
  const label = document.getElementById("langDropdownLabel");
  const menu = document.getElementById("langDropdownMenu");
  if (!dropdown || !toggle || !menu) return;

  function close() {
    dropdown.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  }
  function open() {
    dropdown.classList.add("open");
    toggle.setAttribute("aria-expanded", "true");
  }

  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (dropdown.classList.contains("open")) close();
    else open();
  });
  menu.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", close);
  });
  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });

  // keep the visible dropdown label ("KA"/"EN"/"RU") synced with the
  // active language, including the very first applyLang() on load
  window.addEventListener("aqvar:langchange", (e) => {
    if (label && e.detail?.lang) label.textContent = e.detail.lang.toUpperCase();
  });
}

/* ---------- GALLERY GRID (plain photos, no slider) ---------- */
function initGalleryGrid() {
  const grid = document.getElementById("galleryGrid");
  const rawItems = window.AQVAR_GALLERY || [];
  if (!grid || !rawItems.length) return;

  // Each entry can be a plain path string, or (for future flexibility)
  // an object like { src, alt, placeholder: true, titleKey } — but the
  // simple case is just a list of file paths, forEach'd straight in.
  const items = rawItems.map((item) =>
    typeof item === "string" ? { src: item } : item,
  );

  grid.innerHTML = "";
  items.forEach((item, i) => grid.appendChild(buildItem(item, i)));

  function buildItem(item, index) {
    if (item.placeholder) {
      const div = document.createElement("div");
      div.className = "g-item placeholder";
      div.innerHTML = `
        <div class="ph-icon">${item.type === "video" ? "🎥" : "📷"}</div>
        <div class="ph-title" data-i18n="${item.titleKey}"></div>
        <div class="ph-path">${item.src}</div>
      `;
      return div;
    }

    const div = document.createElement("div");
    div.className = "g-item";
    div.innerHTML = `
      <img src="${item.src}" alt="${item.alt || "AQ VAR"}" loading="lazy" />
      ${item.tagKey ? `<span class="g-tag" data-i18n="${item.tagKey}"></span>` : ""}
    `;
    div.addEventListener("click", () => openLightbox(items, index));
    return div;
  }

  // re-apply translations to freshly injected grid nodes
  window.addEventListener("aqvar:langchange", () => {
    if (window.AQVAR_currentLang) window.AQVAR_i18nApply(window.AQVAR_currentLang);
  });
}

/* ---------- LIGHTBOX (click a photo to see it full, uncropped) ---------- */
let AQVAR_lightboxItems = [];
let AQVAR_lightboxIndex = 0;

function initLightbox() {
  const lightbox = document.getElementById("lightbox");
  const img = document.getElementById("lightboxImg");
  const closeBtn = document.getElementById("lightboxClose");
  const prevBtn = document.getElementById("lightboxPrev");
  const nextBtn = document.getElementById("lightboxNext");
  if (!lightbox || !img) return;

  function show(index) {
    const items = AQVAR_lightboxItems;
    if (!items.length) return;
    AQVAR_lightboxIndex = (index + items.length) % items.length;
    const item = items[AQVAR_lightboxIndex];
    img.src = item.src;
    img.alt = item.alt || "";
    const showNav = items.length > 1;
    prevBtn.style.display = showNav ? "flex" : "none";
    nextBtn.style.display = showNav ? "flex" : "none";
  }

  window.openLightboxImpl = function (items, index) {
    AQVAR_lightboxItems = items;
    show(index);
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  };

  function close() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  closeBtn.addEventListener("click", close);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) close();
  });
  prevBtn.addEventListener("click", () => show(AQVAR_lightboxIndex - 1));
  nextBtn.addEventListener("click", () => show(AQVAR_lightboxIndex + 1));

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(AQVAR_lightboxIndex - 1);
    if (e.key === "ArrowRight") show(AQVAR_lightboxIndex + 1);
  });
}

function openLightbox(items, index) {
  if (window.openLightboxImpl) window.openLightboxImpl(items, index);
}

/* ---------- FAQ ACCORDION ---------- */
function initFaq() {
  const items = document.querySelectorAll(".faq-item");
  items.forEach((item) => {
    const btn = item.querySelector(".faq-q");
    btn?.addEventListener("click", () => {
      const isOpen = item.getAttribute("data-open") === "true";
      items.forEach((i) => i.setAttribute("data-open", "false"));
      item.setAttribute("data-open", isOpen ? "false" : "true");
    });
  });
}

/* ---------- ORDER FORM (Web3Forms, no backend to host/maintain) ---------- */
function initOrderForm() {
  const form = document.getElementById("orderForm");
  const toast = document.getElementById("formToast");
  const submitBtn = document.getElementById("submitBtn");
  if (!form || !toast) return;

  function showToast(kind, key) {
    const dict =
      (window.AQVAR_I18N && window.AQVAR_I18N[window.AQVAR_currentLang]) || {};
    toast.textContent = dict[key] || "";
    toast.className = `toast show ${kind}`;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 7000);
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const accessKey = window.AQVAR_CONFIG?.WEB3FORMS_ACCESS_KEY;
    if (!accessKey || accessKey.startsWith("REPLACE_WITH")) {
      // Config not filled in yet — say so clearly instead of pretending
      // the order went through.
      showToast("error", "form.toast.notconfigured");
      return;
    }

    const formData = new FormData(form);
    formData.append("access_key", accessKey);
    formData.append("subject", "New AQ VAR tag order");
    formData.append("from_name", "AQ VAR website");

    submitBtn?.classList.add("loading");
    submitBtn && (submitBtn.disabled = true);

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
      });
      const result = await res.json();

      if (result.success) {
        showToast("success", "form.toast.success");
        form.reset();
      } else {
        showToast("error", "form.toast.error");
      }
    } catch (err) {
      showToast("error", "form.toast.error");
    } finally {
      submitBtn?.classList.remove("loading");
      submitBtn && (submitBtn.disabled = false);
    }
  });
}
