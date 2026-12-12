/* Sortable, filterable tables and an accessible details dialog. */
(function () {
  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(() => {
    const root = (window.SITE && window.SITE.root) || "";
    document.querySelectorAll("[data-table]").forEach((mount) => init(mount, root));
  });

  async function init(mount, root) {
    const kind = mount.dataset.table;
    const status = mount.querySelector("[data-status]");
    try {
      if (kind === "triathlon") await triathlon(mount, root);
      else if (kind === "grades") await grades(mount, root);
      else if (kind === "running") await running(mount, root);
      else if (kind === "hockey") await hockey(mount, root);
      if (status) status.hidden = true;
    } catch (err) {
      if (status) status.textContent = "The table could not be loaded from the data file.";
      console.error(err);
    }
  }

  function esc(value) {
    return String(value ?? "—")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function tableShell(mount, caption, headers) {
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    const table = document.createElement("table");
    table.innerHTML = `<caption>${caption}</caption><thead><tr>${
      headers.map((h, i) => `<th scope="col"${h.sort ? "" : ""}><button type="button" data-col="${i}">${h.label}</button></th>`).join("")
    }${headers.some((h) => h.details) ? "" : ""}</tr></thead><tbody></tbody>`;
    wrap.appendChild(table);
    mount.appendChild(wrap);
    return table;
  }

  function wireSort(table) {
    const headers = [...table.querySelectorAll("th")];
    headers.forEach((th, index) => {
      const button = th.querySelector("button");
      if (!button) return;
      button.addEventListener("click", () => {
        const dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
        headers.forEach((other) => other.removeAttribute("aria-sort"));
        th.setAttribute("aria-sort", dir);
        const tbody = table.querySelector("tbody");
        const rows = [...tbody.querySelectorAll("tr")];
        const asc = dir === "ascending";
        rows.sort((a, b) => compare(a.cells[index].dataset.sort || a.cells[index].textContent, b.cells[index].dataset.sort || b.cells[index].textContent, asc));
        rows.forEach((row) => tbody.appendChild(row));
      });
    });
  }

  function compare(a, b, asc) {
    const an = Number(a);
    const bn = Number(b);
    let result;
    if (a && b && !Number.isNaN(Date.parse(a)) && !Number.isNaN(Date.parse(b)) && /^\d{4}/.test(a)) {
      result = Date.parse(a) - Date.parse(b);
    } else if (!Number.isNaN(an) && !Number.isNaN(bn) && a !== "" && b !== "") {
      result = an - bn;
    } else {
      result = String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
    }
    return asc ? result : -result;
  }

  function wireSearch(input, table) {
    if (!input) return;
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      table.querySelectorAll("tbody tr").forEach((row) => {
        const hit = row.textContent.toLowerCase().includes(q);
        row.hidden = !hit;
        if (hit) shown += 1;
      });
      const live = input.closest(".toolbar")?.querySelector("[data-count]");
      if (live) live.textContent = `${shown} shown`;
    });
  }

  function dialog() {
    let node = document.getElementById("detail-modal");
    if (node) return node;
    node = document.createElement("div");
    node.id = "detail-modal";
    node.className = "modal";
    node.hidden = true;
    node.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="detail-title"><header><h2 id="detail-title"></h2><button class="icon-btn" type="button" data-close aria-label="Close details"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div data-body></div></div>`;
    document.body.appendChild(node);
    let returnFocus = null;
    function close() {
      node.hidden = true;
      if (returnFocus) returnFocus.focus();
    }
    node.addEventListener("click", (event) => { if (event.target === node) close(); });
    node.querySelector("[data-close]").addEventListener("click", close);
    node.addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
    node.openWith = (title, body, opener) => {
      returnFocus = opener || document.activeElement;
      node.querySelector("#detail-title").textContent = title;
      node.querySelector("[data-body]").innerHTML = body;
      node.hidden = false;
      node.querySelector("[data-close]").focus();
    };
    return node;
  }

  function detailButton(label, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-ghost";
    button.style.padding = "0.35rem 0.7rem";
    button.textContent = label;
    button.addEventListener("click", () => onClick(button));
    return button;
  }

  async function triathlon(mount, root) {
    const res = await fetch(root + "assets/data/triathlon-results.json");
    const data = await res.json();
    data.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const table = tableShell(mount, "Race archive. Times and places come from Nolan’s log unless a source is named in the details.", [
      { label: "Date" }, { label: "Race" }, { label: "Type" }, { label: "Time" }, { label: "Place" }, { label: "Details" }
    ]);
    const modal = dialog();
    const tbody = table.querySelector("tbody");
    data.forEach((race) => {
      const tr = document.createElement("tr");
      const splits = race.splits || {};
      const splitRows = Object.entries(splits).map(([key, value]) => [key.toUpperCase(), value]);
      tr.innerHTML = `
        <td data-sort="${esc(race.date)}">${esc(race.date)}</td>
        <td>${esc(race.event_name)}</td>
        <td>${esc(race.type)}</td>
        <td>${esc(race.chip_time || "—")}</td>
        <td>${esc(race.overall_place || "—")}</td>
        <td></td>`;
      tr.lastElementChild.appendChild(detailButton("Details", (button) => {
        const rows = [
          ["Event", race.event_name],
          ["Date", race.date],
          ["Location", race.location || "—"],
          ["Distance", race.distance_category || "—"],
          ["Type", race.type || "—"],
          ...splitRows,
          ["Time", race.chip_time || "—"],
          ["Place", race.overall_place || "—"],
          ["Notes", race.notes || "—"]
        ];
        const source = race.source_url
          ? `<p><a href="${esc(race.source_url)}">Source</a></p>`
          : "";
        modal.openWith(race.event_name, `<table class="detail-table"><tbody>${
          rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")
        }</tbody></table>${source}`, button);
      }));
      tbody.appendChild(tr);
    });
    wireSort(table);
    wireSearch(mount.parentElement.querySelector("[data-filter]"), table);
  }

  async function grades(mount, root) {
    const res = await fetch(root + "assets/data/grades.json");
    const data = await res.json();
    data.sort((a, b) => a.grade_level - b.grade_level);
    const table = tableShell(mount, "Grades 1 through 9, from Nolan’s report-card archive. Later years are not published.", [
      { label: "Year" }, { label: "Grade" }, { label: "Average" }, { label: "Top subject" }, { label: "Details" }
    ]);
    const modal = dialog();
    const tbody = table.querySelector("tbody");
    data.forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${esc(row.year)}</td>
        <td data-sort="${esc(row.grade_level)}">${esc(row.grade_level)}</td>
        <td data-sort="${parseFloat(row.overall_average) || 0}">${esc(row.overall_average)}</td>
        <td>${esc(row.top_subject)}</td>
        <td></td>`;
      tr.lastElementChild.appendChild(detailButton("Subjects", (button) => {
        const subjects = (row.subjects || []).map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.grade)}</td></tr>`).join("");
        const note = row.notes ? `<p>${esc(row.notes)}</p>` : "";
        modal.openWith(`Grade ${row.grade_level}`, `<p>${esc(row.year)} · average ${esc(row.overall_average)}</p>${note}<table class="detail-table"><tbody>${subjects}</tbody></table>`, button);
      }));
      tbody.appendChild(tr);
    });
    wireSort(table);
    wireSearch(mount.parentElement.querySelector("[data-filter]"), table);
  }

  function ordinal(raw) {
    const n = parseInt(String(raw).replace(/\D/g, ""), 10);
    if (!n) return raw || "—";
    const mod = n % 100;
    const suffix = (mod >= 11 && mod <= 13) ? "th" : (["th", "st", "nd", "rd"][n % 10] || "th");
    return `${n}${suffix}`;
  }

  async function running(mount, root) {
    const res = await fetch(root + "assets/data/running-results.csv");
    const text = await res.text();
    const rows = text.trim().split(/\r?\n/).slice(1).filter(Boolean).map((line) => {
      const cells = line.split(",");
      return {
        date: cells[1],
        event: cells[2],
        city: cells[3],
        distance: cells[4],
        time: cells[5],
        place: ordinal(cells[9] || cells[10] || "")
      };
    });
    const table = tableShell(mount, "Road races recorded in the site archive. The file has eight races, from 2015 to 2019.", [
      { label: "Date" }, { label: "Race" }, { label: "Distance" }, { label: "Time" }, { label: "Place" }
    ]);
    const tbody = table.querySelector("tbody");
    rows.forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td data-sort="${esc(row.date)}">${esc(row.date)}</td><td>${esc(row.event)} <span class="meta">· ${esc(row.city)}</span></td><td>${esc(row.distance)}</td><td>${esc(row.time)}</td><td>${esc(row.place)}</td>`;
      tbody.appendChild(tr);
    });
    wireSort(table);
    wireSearch(mount.parentElement.querySelector("[data-filter]"), table);
  }

  function num(value) {
    if (value === undefined || value === null || value === "" || value === "-") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  function show(value) {
    const n = num(value);
    return n === null ? "—" : String(n);
  }

  async function hockey(mount, root) {
    const res = await fetch(root + "assets/data/season-stats.json");
    const data = await res.json();
    const personal = tableShell(mount, "Personal season totals from Nolan’s hockey log.", [
      { label: "Season" }, { label: "Team" }, { label: "Level" }, { label: "GP" }, { label: "G" }, { label: "A" }, { label: "PTS" }, { label: "Notes" }
    ]);
    const tbody = personal.querySelector("tbody");
    (data.personal || []).forEach((row) => {
      const g = num(row.goals);
      const a = num(row.assists);
      const pts = g === null || a === null ? "—" : String(g + a);
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${esc(row.season)}</td><td>${esc(row.team)}</td><td>${esc(row.level)}</td><td>${esc(show(row.games))}</td><td>${esc(show(row.goals))}</td><td>${esc(show(row.assists))}</td><td>${esc(pts)}</td><td>${esc(row.notes || "—")}</td>`;
      tbody.appendChild(tr);
    });
    wireSort(personal);

    const teamMount = document.createElement("div");
    teamMount.style.marginTop = "1.2rem";
    mount.appendChild(teamMount);
    const team = tableShell(teamMount, "Team season records stored alongside the personal log. A dash in the file is shown as not recorded.", [
      { label: "Season" }, { label: "Team" }, { label: "Level" }, { label: "GP" }, { label: "W" }, { label: "L" }, { label: "T" }, { label: "PTS" }, { label: "Notes" }
    ]);
    const teamBody = team.querySelector("tbody");
    (data.team || []).forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${esc(row.season)}</td><td>${esc(row.team)}</td><td>${esc(row.level)}</td><td>${esc(show(row.games))}</td><td>${esc(show(row.wins))}</td><td>${esc(show(row.losses))}</td><td>${esc(show(row.ties))}</td><td>${esc(show(row.points))}</td><td>${esc(row.notes || "—")}</td>`;
      teamBody.appendChild(tr);
    });
    wireSort(team);
  }
})();
