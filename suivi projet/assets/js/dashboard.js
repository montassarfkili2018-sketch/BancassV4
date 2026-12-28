// ============================================================================
// BANCASSV4 — dashboard.js
// Logique d'affichage du dashboard de pilotage global.
// Données : BANCASS_PROJECT (project-data.js).
// Aucune dépendance serveur : tout fonctionne hors ligne.
// ============================================================================

(function () {
  "use strict";

  const DATA = typeof window !== "undefined" && window.BANCASS_PROJECT ? window.BANCASS_PROJECT : null;

  /* ------------------------------------------------------------------ */
  /* Thème clair / sombre                                               */
  /* ------------------------------------------------------------------ */
  function initTheme() {
    const btn = document.getElementById("theme-toggle");
    const icon = document.getElementById("theme-icon");
    const root = document.documentElement;

    function apply(theme) {
      if (theme === "dark") {
        root.setAttribute("data-theme", "dark");
        if (icon) icon.textContent = "☀️";
        if (btn) btn.setAttribute("aria-pressed", "true");
      } else {
        root.removeAttribute("data-theme");
        if (icon) icon.textContent = "����";
        if (btn) btn.setAttribute("aria-pressed", "false");
      }
      try { localStorage.setItem("bancass_theme", theme); } catch (e) {}
    }

    const saved = (function () {
      try { return localStorage.getItem("bancass_theme"); } catch (e) { return null; }
    })();
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    apply(saved || (prefersDark ? "dark" : "light"));

    if (btn) {
      btn.addEventListener("click", function () {
        const isDark = root.hasAttribute("data-theme");
        apply(isDark ? "light" : "dark");
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Helpers DOM                                                        */
  /* ------------------------------------------------------------------ */
  function $ (sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$ (sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }
  function html (el, str) { if (el) el.innerHTML = str; return el; }
  function text (el, str) { if (el) el.textContent = str; return el; }

  function fmtDate (iso) {
    if (!iso) return "—";
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  // Format long « 25 décembre 2026 » utilisé dans les en-têtes et pieds de page
  function fmtDateLong (iso) {
    if (!iso) return "—";
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }

  // Date de mise à jour centralisée : project-data.js expose DATA.projet.dernierMiseAJour
  // (une éventuelle clé plate DATA.dateMiseAJour / DATA.dernierMiseAJour reste acceptée).
  function dateMiseAJour () {
    if (!DATA) return null;
    return DATA.dateMiseAJour || (DATA.projet && DATA.projet.dernierMiseAJour) || DATA.dernierMiseAJour || null;
  }

  function badgeClass (statut) {
    switch (String(statut).toUpperCase()) {
      case "TERMINE": return "badge--termine";
      case "EN_COURS": return "badge--encours";
      case "A_DEMARRER": return "badge--demarrer";
      case "BLOQUE": return "badge--bloque";
      default: return "badge--neutral";
    }
  }

  function progressColor (avancement) {
    const n = Number(avancement) || 0;
    if (n >= 100) return "badge--termine";
    if (n >= 40) return "badge--encours";
    return "badge--demarrer";
  }

  /* ------------------------------------------------------------------ */
  /* Navigation active                                                  */
  /* ------------------------------------------------------------------ */
  function setActiveNav () {
    const page = document.body.dataset.page || "";
    $$(".nav a").forEach(function (a) {
      const href = a.getAttribute("href") || "";
      const match = page && href && page.indexOf(href.replace(".html", "")) !== -1;
      a.classList.toggle("active", match);
    });
  }

  /* ------------------------------------------------------------------ */
  /* KPI row (index.html)                                               */
  /* ------------------------------------------------------------------ */
  function renderKPI () {
    const container = $("#kpi-container");
    if (!container || !DATA) return;

    const modules = DATA.modules;
    const totalModules = modules.length;
    const termines = modules.filter(m => m.statut === "TERMINE").length;
    const encours = modules.filter(m => m.statut === "EN_COURS").length;
    const bloques = modules.filter(m => m.statut === "BLOQUE").length;
    const moyenne = totalModules ? Math.round(modules.reduce((s, m) => s + (m.avancement || 0), 0) / totalModules) : 0;

    const kpis = [
      { label: "Modules terminés", value: termines + " / " + totalModules, delta: termines + " livrés", deltaClass: termines === totalModules ? "kpi-delta--up" : "kpi-delta--neutral" },
      { label: "Avancement global", value: moyenne + "%", delta: "moyenne modules", deltaClass: "kpi-delta--neutral" },
      { label: "Tests frontend", value: DATA.tests.frontend.passes + " / " + DATA.tests.frontend.total, delta: "0 échec", deltaClass: "kpi-delta--up" },
      { label: "Anomalies ouvertes", value: DATA.tests.anomalies.ouvertes, delta: DATA.tests.anomalies.critiques + " critique(s)", deltaClass: DATA.tests.anomalies.critiques > 0 ? "kpi-delta--down" : "kpi-delta--up" },
    ];

    html(container, kpis.map(function (k) {
      return [
        '<div class="kpi-card">',
        '  <span class="kpi-label">' + escapeHtml(k.label) + '</span>',
        '  <strong class="kpi-value">' + escapeHtml(k.value) + '</strong>',
        '  <span class="kpi-delta ' + escapeHtml(k.deltaClass) + '">' + escapeHtml(k.delta) + '</span>',
        '</div>',
      ].join("");
    }).join(""));
  }

  /* ------------------------------------------------------------------ */
  /* Tableau des modules (suivi-modules.html)                           */
  /* ------------------------------------------------------------------ */
  function renderModules () {
    const container = $("#modules-table-body");
    if (!container || !DATA) return;

    html(container, DATA.modules.map(function (m) {
      return [
        '<tr>',
        '  <td><strong>' + escapeHtml(m.nom) + '</strong><br><span class="small">' + escapeHtml(m.code) + ' · ' + escapeHtml(m.responsable) + '</span></td>',
        '  <td>' + fmtDate(m.dernierMiseAJour) + '</td>',
        '  <td><span class="badge ' + badgeClass(m.statut) + '">' + escapeHtml(m.statut) + '</span></td>',
        '  <td>' + (m.avancement || 0) + '%</td>',
        '  <td><div class="progress"><div class="progress-bar ' + progressColor(m.avancement) + '" style="width:' + (m.avancement || 0) + '%" role="progressbar" aria-valuenow="' + (m.avancement || 0) + '" aria-valuemin="0" aria-valuemax="100"></div></div></td>',
        '  <td><span class="badge ' + badgeClass(m.verdict) + '">' + escapeHtml(m.verdict) + '</span></td>',
        '  <td class="num">' + (m.testsPasse || 0) + " / " + (m.tests || 0) + '</td>',
        '  <td class="num">' + (m.anomaliesOuvertes || 0) + '</td>',
        '  <td class="cta"><a href="suivi-technique.html#module-' + escapeHtml(m.id) + '">Détail</a></td>',
        '</tr>',
      ].join("");
    }).join(""));
  }

  /* ------------------------------------------------------------------ */
  /* Tableau technique (suivi-technique.html)                           */
  /* ------------------------------------------------------------------ */
  function renderTechnique () {
    const renderSection = function (id, items) {
      const container = $(id);
      if (!container) return;
      html(container, items.map(function (it) {
        return [
          '<tr>',
          '  <td><strong>' + escapeHtml(it.domaine) + '</strong></td>',
          '  <td>' + escapeHtml(it.valeur) + '</td>',
          '  <td><span class="badge ' + badgeClass(it.statut) + '">' + escapeHtml(it.statut) + '</span></td>',
          '</tr>',
        ].join("");
      }).join(""));
    };
    renderSection("#tech-frontend-body", DATA.stack.frontend);
    renderSection("#tech-backend-body", DATA.stack.backend);
    renderSection("#tech-infra-body", DATA.stack.infrastructure);
  }

  /* ------------------------------------------------------------------ */
  /* Tests / recette (suivi-tests-recette.html)                         */
  /* ------------------------------------------------------------------ */
  function renderTests () {
    const f = DATA.tests.frontend;
    const b = DATA.tests.backend;

    function stat (id, label, value, delta, deltaClass) {
      const el = $(id);
      if (!el) return;
      html(el, [
        '<span class="kpi-label">' + escapeHtml(label) + '</span>',
        '<strong class="kpi-value">' + escapeHtml(value) + '</strong>',
        '<span class="kpi-delta ' + escapeHtml(deltaClass) + '">' + escapeHtml(delta) + '</span>',
      ].join(""));
    }
    stat("#fe-total", "Tests frontend", f.total + "", f.passes + " réussis", "kpi-delta--up");
    stat("#fe-echecs", "Échecs frontend", f.echecs + "", "0 échec", "kpi-delta--up");
    stat("#be-total", "Tests backend", b.total + "", b.passes + " réussis", "kpi-delta--up");
    stat("#be-echecs", "Échecs backend", b.echecs + "", "0 échec", "kpi-delta--up");
    stat("#anom-ouvertes", "Anomalies ouvertes", DATA.tests.anomalies.ouvertes + "", DATA.tests.anomalies.critiques + " critique(s)", DATA.tests.anomalies.critiques > 0 ? "kpi-delta--down" : "kpi-delta--up");

    // Tableau détail suites
    function renderSuiteTable (id, title, items) {
      const container = $(id);
      if (!container) return;
      html(container, [
        '<table class="stat-table">',
        '  <thead><tr><th>Suite</th><th>Tests</th><th>Réussis</th><th>Échecs</th><th>Statut</th></tr></thead>',
        '  <tbody>' + items.map(function (it) {
          return '<tr><td><strong>' + escapeHtml(it.suite) + '</strong></td><td class="num">' + it.tests + '</td><td class="num">' + it.passes + '</td><td class="num">' + (it.tests - it.passes) + '</td><td><span class="badge badge--termine">' + escapeHtml(it.statut) + '</span></td></tr>';
        }).join("") + '</tbody>',
        '</table>',
      ].join(""));
    }
    renderSuiteTable("#fe-suites-body", "Frontend", f.detail);
    renderSuiteTable("#be-suites-body", "Backend", b.detail);

    // Tableau recette
    const recetteBody = $("#recette-table-body");
    if (recetteBody) {
      html(recetteBody, DATA.tests.recette.map(function (r) {
        return [
          '<tr>',
          '  <td><strong>' + escapeHtml(r.module) + '</strong></td>',
          '  <td>' + escapeHtml(r.phase) + '</td>',
          '  <td><span class="badge ' + (r.statut === "VALIDÉ" ? "badge--termine" : r.statut === "EN_ATTENTE" ? "badge--encours" : "badge--neutral") + '">' + escapeHtml(r.statut) + '</span></td>',
          '  <td>' + escapeHtml(r.parcours) + '</td>',
          '  <td class="num">' + (r.tests || 0) + '</td>',
          '  <td>' + fmtDate(r.date) + '</td>',
          '</tr>',
        ].join("");
      }).join(""));
    }
  }

  /* ------------------------------------------------------------------ */
/* Dates de mise à jour (haut de page / pied de page)                   */
/* ------------------------------------------------------------------ */
  function renderDates () {
    const iso = dateMiseAJour();
    const long = fmtDateLong(iso);
    // Attributs data-date sur des éléments hôtes (index.html: #date-maj, #footer-date)
    $$("[data-date-maj]").forEach(function (el) { text(el, long); });
    // Variantes par id, dans l'ordre d'apparition historique des pages
    ["#date-maj", "#footer-date", "#date-maj-footer", "#footer-date-index"].forEach(function (sel) {
      const el = $(sel);
      if (el) text(el, long);
    });
    // Dates par composant (suivi-tests-recette.html) : project-data.js expose
    // tests.frontend.dernierMiseAJour et tests.backend.dernierMiseAJour.
    function fillDate (sel, isoPart) {
      const el = $(sel);
      if (!el) return;
      text(el, fmtDateLong(isoPart));
    }
    fillDate("#date-fe", DATA.tests && DATA.tests.frontend ? DATA.tests.frontend.dernierMiseAJour : iso);
    fillDate("#date-be", DATA.tests && DATA.tests.backend ? DATA.tests.backend.dernierMiseAJour : iso);
  }

  /* ------------------------------------------------------------------ */
  /* Anomalies et risques (suivi-anomalies-risques.html)                */
  /* ------------------------------------------------------------------ */
  function renderAnomalies () {
    const tbody = $("#anomalies-table-body");
    if (tbody && DATA) {
      html(tbody, DATA.anomalies.map(function (a) {
        const rowClass = a.gravite === "Critique" ? "anomaly-card--danger" : a.gravite === "Majeure" ? "anomaly-card--warn" : "";
        return [
          '<tr class="' + escapeHtml(rowClass) + '">',
          '  <td><strong>' + escapeHtml(a.id) + '</strong></td>',
          '  <td>' + escapeHtml(a.module) + '</td>',
          '  <td>' + escapeHtml(a.titre) + '</td>',
          '  <td><span class="badge ' + (a.gravite === "Critique" ? "badge--bloque" : a.gravite === "Majeure" ? "badge--encours" : "badge--neutral") + '">' + escapeHtml(a.gravite) + '</span></td>',
          '  <td><span class="badge ' + badgeClass(a.statut) + '">' + escapeHtml(a.statut) + '</span></td>',
          '  <td>' + fmtDate(a.dateOuverture) + '</td>',
          '  <td>' + escapeHtml(a.proprietaire) + '</td>',
          '  <td class="small">' + escapeHtml(a.commentaire) + '</td>',
          '</tr>',
        ].join("");
      }).join(""));
    }

    // Remplissage dynamique des KPI anomalies si présents sur la page
    const anomOuvertesEl = $("#anom-ouvertes");
    const anomCritiquesEl = $("#anom-critiques");
    const anomMajeuresEl = $("#anom-majeures");
    const anomMineuresEl = $("#anom-mineures");
    if (DATA.tests && DATA.tests.anomalies) {
      if (anomOuvertesEl) anomOuvertesEl.textContent = DATA.tests.anomalies.ouvertes;
      if (anomCritiquesEl) anomCritiquesEl.textContent = DATA.tests.anomalies.critiques;
      if (anomMajeuresEl) anomMajeuresEl.textContent = DATA.tests.anomalies.majeures;
      if (anomMineuresEl) anomMineuresEl.textContent = DATA.tests.anomalies.mineures;
    }
    // Corps du tableau des risques (réf : suivi-anomalies-risques.html #risques-table-body)
    const rbody = $("#risques-table-body");
    if (rbody && DATA) {
      html(rbody, DATA.risques.map(function (r) {
        return [
          '<tr>',
          '  <td><strong>' + escapeHtml(r.id) + '</strong></td>',
          '  <td>' + escapeHtml(r.libelle) + '</td>',
          '  <td><span class="badge ' + (r.probabilite === "Élevée" ? "badge--bloque" : r.probabilite === "Moyenne" ? "badge--encours" : "badge--neutral") + '">' + escapeHtml(r.probabilite) + '</span></td>',
          '  <td><span class="badge ' + (r.impact === "Élevé" ? "badge--bloque" : r.impact === "Moyen" ? "badge--encours" : "badge--neutral") + '">' + escapeHtml(r.impact) + '</span></td>',
          '  <td><span class="badge ' + badgeClass(r.statut) + '">' + escapeHtml(r.statut) + '</span></td>',
          '  <td class="small">' + escapeHtml(r.attenuant) + '</td>',
          '</tr>',
        ].join("");
      }).join(""));
    }
  }

  /* ------------------------------------------------------------------ */
  /* Historique (historique-avancement.html)                            */
  /* ------------------------------------------------------------------ */
  function renderHistorique () {
    const container = $("#histo-list");
    if (!container || !DATA) return;
    // Plus récent en premier
    const items = [...DATA.historique].sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });
    html(container, items.map(function (h) {
      return [
        '<div class="histo-row">',
        '  <div class="histo-date">' + fmtDate(h.date) + '</div>',
        '  <div class="histo-action">' + escapeHtml(h.action) + '</div>',
        '  <div class="histo-module">' + escapeHtml(h.module) + '</div>',
        '</div>',
      ].join("");
    }).join(""));
  }

  /* ------------------------------------------------------------------ */
  /* Endpoints mockés / non mockés (suivi-technique.html)               */
  /* ------------------------------------------------------------------ */
  function renderEndpoints () {
    const mock = $("#endpoints-mock-body");
    const real = $("#endpoints-real-body");
    if (mock && DATA) {
      html(mock, DATA.endpointsMockes.map(function (e) {
        return [
          '<tr>',
          '  <td><strong>' + escapeHtml(e.categorie) + '</strong></td>',
          '  <td class="small">' + escapeHtml(e.methodes.join(", ")) + '</td>',
          '  <td class="small" style="font-family: ui-monospace, monospace;">' + escapeHtml(e.url) + '</td>',
          '  <td class="small">' + escapeHtml(e.mockMode) + '</td>',
          '</tr>',
        ].join("");
      }).join(""));
    }
    if (real && DATA) {
      html(real, DATA.endpointsNonMockes.map(function (e) {
        return [
          '<tr>',
          '  <td><strong>' + escapeHtml(e.categorie) + '</strong></td>',
          '  <td class="small" style="font-family: ui-monospace, monospace;">' + escapeHtml(e.url) + '</td>',
          '  <td class="small">' + escapeHtml(e.raison) + '</td>',
          '</tr>',
        ].join("");
      }).join(""));
    }
  }

  /* ------------------------------------------------------------------ */
  /* Détails par module (suivi-technique.html anchors)                  */
  /* ------------------------------------------------------------------ */
  function renderModuleDetails () {
    const container = $("#module-details");
    if (!container || !DATA) return;
    const hash = location.hash.replace("#", "");
    if (!hash.startsWith("module-")) return;
    const id = hash.replace("module-", "");
    const m = DATA.modules.find(function (x) { return x.id === id; });
    if (!m) return;
    html(container, [
      '<div class="card">',
      '  <h2>' + escapeHtml(m.nom) + ' <span class="small">(' + escapeHtml(m.code) + ')</span></h2>',
      '  <p class="small">' + escapeHtml(m.commentaire) + '</p>',
      '  <h3>Jalons</h3>',
      '  <table class="stat-table">',
      '    <thead><tr><th>Jalon</th><th>Date</th><th>Statut</th></tr></thead>',
      '    <tbody>' + (m.jalons || []).map(function (j) {
        return '<tr><td><strong>' + escapeHtml(j.nom) + '</strong></td><td>' + fmtDate(j.date) + '</td><td><span class="badge ' + badgeClass(j.statut) + '">' + escapeHtml(j.statut) + '</span></td></tr>';
      }).join("") + '</tbody>',
      '  </table>',
      '</div>',
    ].join(""));
  }

  /* ------------------------------------------------------------------ */
  /* Escape HTML                                                        */
  /* ------------------------------------------------------------------ */
  function escapeHtml (str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /* ------------------------------------------------------------------ */
  /* Initialisation                                                     */
  /* ------------------------------------------------------------------ */
  function init () {
    if (!DATA) {
      console.warn("[BANCASS] project-data.js non chargé — données indisponibles.");
      return;
    }
    initTheme();
    setActiveNav();
    renderKPI();
    renderModules();
    renderTechnique();
    renderTests();
    renderAnomalies();
    renderHistorique();
    renderEndpoints();
    renderModuleDetails();
    renderDates();

    // Re-rendre les détails de module au changement de hash
    window.addEventListener("hashchange", renderModuleDetails);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Expose pour tests éventuels
  window.BANCASS_DASHBOARD = { init, renderKPI, renderModules, renderTechnique, renderTests, renderAnomalies, renderHistorique, renderEndpoints, renderModuleDetails, renderDates };
})();
