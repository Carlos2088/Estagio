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
    } catch (_) {}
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

  /* Efeito de onda suave nas bolinhas do background */
  function initWaveBackground() {
    if (typeof document === "undefined" || !document.body) return;
    if (document.getElementById("mp-bg-wave")) return;

    const canvas = document.createElement("canvas");
    canvas.id = "mp-bg-wave";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.position = "fixed";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "-1";
    document.body.prepend(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let t = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const isLight = document.body.classList.contains("light-mode");
      const spacing = 30;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;

      for (let ix = 0; ix < cols; ix++) {
        const baseX = ix * spacing;
        for (let iy = 0; iy < rows; iy++) {
          const baseY = iy * spacing;
          const pulse = (Math.sin(baseX * 0.015 + baseY * 0.015 - t) + 1) * 0.5;
          const radius = 1.0 + pulse * 0.65;
          const alpha = (isLight ? 0.05 : 0.06) + pulse * (isLight ? 0.09 : 0.12);

          ctx.beginPath();
          ctx.arc(baseX, baseY, radius, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(15, 23, 42, ${alpha.toFixed(3)})`
            : `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }

      if (!reduceMotion) {
        t += 0.018;
        requestAnimationFrame(draw);
      }
    }

    draw();
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(getSavedTheme());
    initWaveBackground();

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
