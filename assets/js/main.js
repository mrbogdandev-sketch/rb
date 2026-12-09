(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const header = document.getElementById("site-header");
  const navShell = document.getElementById("nav-shell");
  const navToggle = document.getElementById("nav-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  const navLinks = Array.from(document.querySelectorAll("[data-nav]"));

  /* ---------- год ---------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- жидкое стекло следует за курсором ---------- */
  if (navShell) {
    navShell.addEventListener("pointermove", (event) => {
      const rect = navShell.getBoundingClientRect();
      navShell.style.setProperty("--glass-x", `${event.clientX - rect.left}px`);
      navShell.style.setProperty("--glass-y", `${event.clientY - rect.top}px`);
    });

    navShell.addEventListener("pointerleave", () => {
      navShell.style.removeProperty("--glass-x");
      navShell.style.removeProperty("--glass-y");
    });
  }

  /* ---------- состояние шапки при скролле ---------- */
  let ticking = false;
  const syncHeader = () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(syncHeader);
        ticking = true;
      }
    },
    { passive: true }
  );
  syncHeader();

  /* ---------- мобильное меню ---------- */
  const setMenu = (open) => {
    if (!navToggle || !mobileMenu) return;

    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    mobileMenu.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
  };

  if (navToggle) {
    navToggle.addEventListener("click", () => {
      setMenu(navToggle.getAttribute("aria-expanded") !== "true");
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });

  const desktopQuery = window.matchMedia("(min-width: 901px)");
  const onDesktopChange = (event) => {
    if (event.matches) setMenu(false);
  };

  if (desktopQuery.addEventListener) {
    desktopQuery.addEventListener("change", onDesktopChange);
  } else if (desktopQuery.addListener) {
    desktopQuery.addListener(onDesktopChange);
  }

  /* ---------- активный пункт навигации ---------- */
  const setActive = (id) => {
    navLinks.forEach((link) => {
      const isCurrent = Boolean(id) && link.dataset.nav === id;
      link.classList.toggle("is-active", isCurrent);
      if (isCurrent) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  /* ---------- подсветка раздела ---------- */
  let flashTimer = null;

  const flashSection = (section) => {
    if (!section) return;

    section.classList.remove("is-flashing");
    void section.offsetWidth;
    section.classList.add("is-flashing");

    window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => {
      section.classList.remove("is-flashing");
    }, 1850);
  };

  /* ---------- якорные ссылки ---------- */
  const scrollToSection = (id, { updateHash = true, flash = true } = {}) => {
    const target = document.getElementById(id);
    if (!target) return false;

    if (id === "top") {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    } else {
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }

    if (updateHash) {
      try {
        window.history.pushState(null, "", `#${id}`);
      } catch (error) {
        /* file:// и некоторые встроенные браузеры не разрешают pushState */
      }
    }

    if (flash && id !== "top") {
      window.setTimeout(() => flashSection(target), reduceMotion ? 0 : 520);
    }

    return true;
  };

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href || href.length < 2) return;

      const id = href.slice(1);
      if (!document.getElementById(id)) return;

      event.preventDefault();
      setMenu(false);
      scrollToSection(id);

      if (id === "top") {
        setActive(null);
      } else if (targetIsNavSection(id)) {
        setActive(id);
      }
    });
  });

  function targetIsNavSection(id) {
    const target = document.getElementById(id);
    return Boolean(target && target.hasAttribute("data-nav-section"));
  }

  /* ---------- активный раздел при прокрутке ---------- */
  const sections = Array.from(document.querySelectorAll("[data-nav-section]"));

  const updateActiveSection = () => {
    const line = window.innerHeight * 0.35;
    let current = null;

    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= line && rect.bottom > line) {
        current = section.dataset.navSection;
      }
    });

    setActive(current);
  };

  let scrollTicking = false;

  window.addEventListener(
    "scroll",
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        scrollTicking = false;
        updateActiveSection();
      });
    },
    { passive: true }
  );

  window.addEventListener("resize", updateActiveSection, { passive: true });
  updateActiveSection();

  /* ---------- появление блоков ---------- */
  const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }

  /* ---------- хэш при открытии и переходах ---------- */
  const flashFromHash = () => {
    const id = window.location.hash.slice(1);
    if (!id) return;

    const target = document.getElementById(id);
    if (!target) return;

    if (target.hasAttribute("data-nav-section")) setActive(id);
    window.setTimeout(() => {
      target.scrollIntoView({ behavior: "auto", block: "start" });
      flashSection(target);
    }, 240);
  };

  window.addEventListener("load", flashFromHash);
  window.addEventListener("hashchange", () => {
    const id = window.location.hash.slice(1);
    if (!id) {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      setActive(null);
      return;
    }

    const target = document.getElementById(id);
    if (!target) return;

    if (target.hasAttribute("data-nav-section")) setActive(id);
    window.setTimeout(() => {
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      flashSection(target);
    }, 120);
  });

  /* =========================================================
     Правила: Markdown + аккордеоны
     ========================================================= */

  const rulesSource = document.getElementById("rules-source");
  const rulesRoot = document.getElementById("rules-root");
  const rulesToggleAll = document.getElementById("rules-toggle-all");
  const rulesToggleLabel = document.getElementById("rules-toggle-label");

  const escapeHtml = (value) =>
    String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const renderInline = (value) =>
    escapeHtml(value)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(
        /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
      );

  const fallbackMarkdown = (markdown) =>
    markdown
      .split(/\n{2,}/)
      .map((rawBlock) => {
        const block = rawBlock.trim();
        if (!block) return "";

        if (block.startsWith(">")) {
          const text = block
            .split("\n")
            .map((line) => line.replace(/^>\s?/, ""))
            .join(" ");
          return `<blockquote>${renderInline(text)}</blockquote>`;
        }

        if (/^[-*]\s/m.test(block)) {
          const items = block
            .split("\n")
            .filter((line) => /^[-*]\s/.test(line))
            .map((line) => `<li>${renderInline(line.replace(/^[-*]\s/, ""))}</li>`)
            .join("");
          return `<ul>${items}</ul>`;
        }

        return `<p>${renderInline(block).replace(/\n/g, "<br>")}</p>`;
      })
      .join("");

  const renderMarkdown = (markdown) => {
    if (window.marked && typeof window.marked.parse === "function") {
      window.marked.setOptions({ gfm: true, breaks: false });
      return window.marked.parse(markdown);
    }
    return fallbackMarkdown(markdown);
  };

  const parseRules = (source) => {
    const sections = [];
    let section = null;
    let item = null;

    const closeItem = () => {
      if (!item || !section) return;
      item.markdown = item.lines.join("\n").trim();
      delete item.lines;
      section.items.push(item);
      item = null;
    };

    const closeSection = () => {
      closeItem();
      if (!section) return;
      section.markdown = section.lines.join("\n").trim();
      delete section.lines;
      sections.push(section);
      section = null;
    };

    source.split(/\r?\n/).forEach((line) => {
      if (line.startsWith("## ")) {
        closeSection();
        section = { title: line.slice(3).trim(), lines: [], items: [] };
        return;
      }

      if (line.startsWith("### ")) {
        closeItem();
        if (section) item = { title: line.slice(4).trim(), lines: [] };
        return;
      }

      if (item) {
        item.lines.push(line);
      } else if (section) {
        section.lines.push(line);
      }
    });

    closeSection();
    return sections;
  };

  if (rulesSource && rulesRoot) {
    const parsed = parseRules(rulesSource.textContent.trim());
    let ruleId = 0;
    let firstItem = null;

    parsed.forEach((section) => {
      const isNote = section.items.length === 0;
      const numberMatch = section.title.match(/^(\d+)\.\s*(.*)$/);
      const groupNumber = numberMatch ? numberMatch[1] : "";
      const groupTitle = numberMatch ? numberMatch[2] : section.title;
      const groupDisplayTitle = groupTitle.replace(/\s*\([^()]*\)\s*$/, "").trim() || groupTitle;

      if (isNote) {
        const note = document.createElement("aside");
        note.className = "rules-note";
        note.innerHTML = `
          <div class="rules-note__head">
            <span aria-hidden="true">!</span>
            <h3>${escapeHtml(groupTitle)}</h3>
          </div>
          <div class="rules-note__body">${renderMarkdown(section.markdown)}</div>
        `;
        rulesRoot.appendChild(note);
        return;
      }

      const group = document.createElement("section");
      group.className = "rules-group";
      group.setAttribute("aria-label", groupNumber ? `${groupNumber}. ${groupTitle}` : groupTitle);

      group.innerHTML = `
        <div class="rules-group__head">
          <h3 class="rules-group__title">${escapeHtml(groupDisplayTitle)}</h3>
        </div>
        <div class="rules-group__list"></div>
      `;

      const list = group.querySelector(".rules-group__list");

      section.items.forEach((ruleItem) => {
        ruleId += 1;
        const rule = document.createElement("div");
        rule.className = "rule";

        const panelId = `rule-panel-${ruleId}`;
        const triggerId = `rule-trigger-${ruleId}`;

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "rule__trigger";
        trigger.id = triggerId;
        trigger.setAttribute("aria-expanded", "false");
        trigger.setAttribute("aria-controls", panelId);
        trigger.innerHTML = `
          <span class="rule__title">${escapeHtml(ruleItem.title)}</span>
          <span class="rule__icon" aria-hidden="true"></span>
        `;

        const panel = document.createElement("div");
        panel.className = "rule__panel";
        panel.id = panelId;
        panel.setAttribute("role", "region");
        panel.setAttribute("aria-labelledby", triggerId);
        panel.setAttribute("aria-hidden", "true");
        panel.inert = true;

        const inner = document.createElement("div");
        inner.className = "rule__panel-inner";

        const body = document.createElement("div");
        body.className = "rule__body";

        const markdown = document.createElement("div");
        markdown.className = "rule__markdown";
        markdown.innerHTML = renderMarkdown(ruleItem.markdown);

        body.appendChild(markdown);
        inner.appendChild(body);
        panel.appendChild(inner);
        rule.append(trigger, panel);
        list.appendChild(rule);

        trigger.addEventListener("click", () => {
          setRuleState(trigger, panel, trigger.getAttribute("aria-expanded") !== "true");
          updateToggleAll();
        });

        if (!firstItem) firstItem = { trigger, panel };
      });

      rulesRoot.appendChild(group);
    });

    const getAllTriggers = () => Array.from(rulesRoot.querySelectorAll(".rule__trigger"));

    const setRuleState = (trigger, panel, open) => {
      trigger.setAttribute("aria-expanded", String(open));
      panel.setAttribute("aria-hidden", String(!open));
      panel.inert = !open;
    };

    const updateToggleAll = () => {
      if (!rulesToggleAll || !rulesToggleLabel) return;
      const triggers = getAllTriggers();
      const openCount = triggers.filter(
        (trigger) => trigger.getAttribute("aria-expanded") === "true"
      ).length;
      const allOpen = triggers.length > 0 && openCount === triggers.length;

      rulesToggleAll.setAttribute("aria-expanded", String(allOpen));
      rulesToggleLabel.textContent = allOpen ? "Свернуть все" : "Раскрыть все";
    };

    if (rulesToggleAll) {
      rulesToggleAll.addEventListener("click", () => {
        const triggers = getAllTriggers();
        const shouldOpen = rulesToggleAll.getAttribute("aria-expanded") !== "true";

        triggers.forEach((trigger) => {
          const panel = document.getElementById(trigger.getAttribute("aria-controls"));
          if (panel) setRuleState(trigger, panel, shouldOpen);
        });

        updateToggleAll();
      });
    }

    if (firstItem) {
      setRuleState(firstItem.trigger, firstItem.panel, true);
    }
    updateToggleAll();
  }
})();
