/* Shared header, navigation, footer, and theme toggle. */
(function () {
  const S = window.SITE || { root: "", section: "", title: "" };
  const root = String(S.root || "");
  const P = (path) => root + String(path).replace(/^\//, "");

  const links = [
    ["About", "about/index.html", "About"],
    ["Academics", "academics/index.html", "Academics"],
    ["Sports", "sports/index.html", "Sports"],
    ["Music", "music/index.html", "Music"],
    ["Projects", "projects/index.html", "Projects"],
    ["Achievements", "achievements/index.html", "Achievements"],
    ["Résumé", "resume/index.html", "Résumé"],
    ["Contact", "contact/index.html", "Contact"]
  ];

  function linkHtml(current) {
    return links.map(([label, href, section]) => {
      const currentAttr = section === current ? ' aria-current="page"' : "";
      return `<a href="${P(href)}"${currentAttr}>${label}</a>`;
    }).join("");
  }

  const header = document.getElementById("site-header");
  if (header) {
    header.className = "site-header";
    header.innerHTML = `
      <div class="header-bar">
        <a class="brand" href="${P("index.html")}">
          <span class="mark" aria-hidden="true">NL</span>
          <span class="brand-name">Nolan Law<small>Oakbank</small></span>
        </a>
        <nav class="nav-desktop" aria-label="Primary">${linkHtml(S.section)}</nav>
        <a class="icon-btn" href="${P("search/index.html")}" aria-label="Search the site">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        </a>
        <button class="icon-btn" id="theme-toggle" type="button" aria-pressed="false" aria-label="Switch to light theme">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
        </button>
        <button class="icon-btn menu-btn" id="menu-open" type="button" aria-expanded="false" aria-controls="nav-dialog" aria-label="Open menu"><span></span></button>
      </div>
      <div class="wrap crumbs" id="crumbs"></div>`;
  }

  const dialog = document.createElement("div");
  dialog.id = "nav-dialog";
  dialog.className = "nav-dialog";
  dialog.hidden = true;
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-label", "Site menu");
  dialog.innerHTML = `
    <header>
      <strong>Menu</strong>
      <button class="icon-btn" id="menu-close" type="button" aria-label="Close menu">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </header>
    <nav aria-label="Primary">${linkHtml(S.section)}</nav>`;
  document.body.appendChild(dialog);

  const menuBtn = document.getElementById("menu-open");
  const closeBtn = document.getElementById("menu-close");
  let lastFocus = null;

  function focusable(node) {
    return [...node.querySelectorAll('a, button, input, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => !el.disabled && el.offsetParent !== null);
  }
  function openMenu() {
    lastFocus = document.activeElement;
    dialog.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("nav-lock");
    const items = focusable(dialog);
    (items[0] || closeBtn).focus();
  }
  function closeMenu() {
    dialog.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("nav-lock");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }
  menuBtn?.addEventListener("click", openMenu);
  closeBtn?.addEventListener("click", closeMenu);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeMenu();
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusable(dialog);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const crumbs = document.getElementById("crumbs");
  if (crumbs) {
    const parts = [`<li><a href="${P("index.html")}">Home</a></li>`];
    if (S.section && S.section !== "Home") {
      const match = links.find((item) => item[2] === S.section);
      if (match && S.title !== S.section) parts.push(`<li><a href="${P(match[1])}">${S.section}</a></li>`);
      else if (match) parts.push(`<li aria-current="page">${S.section}</li>`);
    }
    if (S.title && S.title !== S.section && S.title !== "Home") {
      parts.push(`<li aria-current="page">${S.title}</li>`);
    }
    if (parts.length > 1 || (S.section && S.section !== "Home")) {
      crumbs.innerHTML = `<nav aria-label="Breadcrumb"><ol>${parts.join("")}</ol></nav>`;
    } else {
      crumbs.remove();
    }
  }

  const themeBtn = document.getElementById("theme-toggle");
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const light = theme === "light";
    themeBtn?.setAttribute("aria-pressed", String(light));
    themeBtn?.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", light ? "#f3efe6" : "#0c0b09");
    document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }
  themeBtn?.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    try { localStorage.setItem("nl-theme", next); } catch (err) { /* storage blocked */ }
    applyTheme(next);
  });
  applyTheme(document.documentElement.getAttribute("data-theme") || "dark");

  const footer = document.getElementById("site-footer");
  if (footer) {
    const year = new Date().getFullYear();
    footer.className = "site-footer";
    footer.innerHTML = `
      <div class="wrap-wide footer-grid">
        <div>
          <a class="brand" href="${P("index.html")}"><span class="mark" aria-hidden="true">NL</span><span class="brand-name">Nolan Law</span></a>
          <p class="meta" style="margin:0.7rem 0 0;max-width:28rem">Grade 12 in Oakbank, Manitoba. Draft-legal triathlete, robotics, and local software. Updated December 2026.</p>
        </div>
        <nav class="footer-links" aria-label="Utility">
          <a href="${P("contact/index.html")}">Contact</a>
          <a href="${P("search/index.html")}">Search</a>
          <a href="${P("accessibility.html")}">Accessibility</a>
          <a href="${P("privacy.html")}">Privacy</a>
          <a href="${P("sitemap.xml")}">Sitemap</a>
        </nav>
        <div class="socials" aria-label="Social">
          <a href="https://instagram.com/nolanlaw22" target="_blank" rel="noopener noreferrer" aria-label="Instagram @nolanlaw22">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm10 2H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm-5 3.2A3.8 3.8 0 1 1 8.2 12 3.8 3.8 0 0 1 12 8.2zm0 1.6A2.2 2.2 0 1 0 14.2 12 2.2 2.2 0 0 0 12 9.8zM17.4 6.9a.9.9 0 1 1-.9.9.9.9 0 0 1 .9-.9z"/></svg>
          </a>
          <a href="https://github.com/SirFloppyArms" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.17-3.37-1.17-.45-1.16-1.1-1.47-1.1-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.86v2.76c0 .26.18.58.69.48A10 10 0 0 0 12 2z"/></svg>
          </a>
          <a href="mailto:nolan.law@yahoo.com" aria-label="Email Nolan Law">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7.2L4.4 7h15.2L12 12.2zM4 17h16V8.4l-8 5.2-8-5.2V17z"/></svg>
          </a>
        </div>
      </div>
      <div class="wrap-wide legal">
        <span>© ${year} Nolan Law</span>
        <span>Static HTML, CSS, and JavaScript</span>
      </div>`;
  }
})();
