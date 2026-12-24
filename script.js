document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.querySelector(".menu-toggle");
  const mainNav = document.querySelector(".main-nav");
  const yearEl = document.querySelector("#current-year");
  const config = window.MATEMATIK_CONFIG ?? {};

  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // İletişim bağlantıları
  const whatsappLinks = document.querySelectorAll(".whatsapp-link");
  const emailLink = document.querySelector(".email-link");
  const instagramLink = document.querySelector(".instagram-link");
  const phone = typeof config.whatsappPhone === "string"
    ? config.whatsappPhone.replace(/\D/g, "")
    : "";
  const email = typeof config.email === "string" ? config.email.trim() : "";
  const instagramUsername = typeof config.instagramUsername === "string"
    ? config.instagramUsername.trim().replace(/^@/, "")
    : "";

  if (phone) {
    whatsappLinks.forEach((link) => {
      link.href = `https://wa.me/${phone}`;
    });
  }
  if (email && emailLink) emailLink.href = `mailto:${email}`;
  if (instagramUsername && instagramLink) {
    instagramLink.href = `https://www.instagram.com/${encodeURIComponent(instagramUsername)}/`;
  }

  // Yorum kartlarını kesintisiz kayma için çoğalt
  const track = document.querySelector(".testimonials-track");
  if (track && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    [...track.children].forEach((card) => {
      const copy = card.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.append(copy);
    });
    track.classList.add("is-moving");
  }

  // Mobil menü
  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Menüyü aç" : "Menüyü kapat");
      mainNav.classList.toggle("is-open", !isOpen);
    });

    mainNav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        mainNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Menüyü aç");
      }
    });
  }

  // Video Vitrin: Liste Seçimi
  const mainPlayer = document.querySelector("#main-video-player");
  const mainKicker = document.querySelector("#main-video-kicker");
  const mainTitle = document.querySelector("#main-video-title");
  const playlistItems = document.querySelectorAll(".playlist-item");

  playlistItems.forEach((item) => {
    item.addEventListener("click", () => {
      const { src, kicker, title } = item.dataset;
      if (!mainPlayer || !src) return;

      playlistItems.forEach((btn) => {
        btn.classList.toggle("is-active", btn === item);
        btn.setAttribute("aria-pressed", String(btn === item));
      });

      mainPlayer.pause();
      mainPlayer.poster = item.querySelector("img")?.src ?? "";
      mainPlayer.src = src;
      mainPlayer.load();

      if (mainKicker && kicker) mainKicker.textContent = kicker;
      if (mainTitle && title) mainTitle.textContent = title;

      mainPlayer.play().catch(() => {});
    });
  });
});
