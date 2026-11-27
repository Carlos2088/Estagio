(function () {
  const STORAGE_KEY = "motorpoint_front_theme";

  function getSavedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY) || "dark";
    } catch (_) {
      return "dark";
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (_) {
      // Ignora caso o navegador bloqueie o localStorage
    }
  }

  function ensureButton() {
    let btn = document.getElementById("toggle-theme-btn");
    if (btn) return btn;

    btn = document.createElement("button");
    btn.id = "toggle-theme-btn";
    btn.type = "button";
    btn.setAttribute("aria-label", "Alternar entre modo claro e escuro");

    const headerSlot = document.querySelector("[data-theme-slot]");
    if (headerSlot) {
      btn.style.position = "static";
      headerSlot.appendChild(btn);
    } else if (document.body) {
      btn.style.position = "fixed";
      btn.style.top = "12px";
      btn.style.right = "12px";
      btn.style.zIndex = "9999";
      document.body.appendChild(btn);
    }

    return btn;
  }

  function applyTheme(theme) {
    const isLight = theme === "light";
    if (document.body) {
      document.body.classList.toggle("light-mode", isLight);
    }

    const btn = ensureButton();
    if (btn) {
      btn.innerHTML = isLight
        ? '<i class="fa-solid fa-moon"></i><span>Modo Escuro</span>'
        : '<i class="fa-solid fa-sun"></i><span>Modo Claro</span>';
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(getSavedTheme());

    const btn = ensureButton();
    if (btn) {
      btn.addEventListener("click", () => {
        const nextTheme = document.body.classList.contains("light-mode")
          ? "dark"
          : "light";
        saveTheme(nextTheme);
        applyTheme(nextTheme);
      });
    }
  });
})();
