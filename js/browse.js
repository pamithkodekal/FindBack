/* ==========================================================================
   Phase 2 + FindBack Match — Dashboard Controller
   ========================================================================== */

(function () {
  "use strict";

  const categories = window.LF_CATEGORIES || {};

  const state = {
    mode: "lost",       // "lost" | "found" | "match"
    category: "all",    // "all" | "people" | "pets" | "items"
    subcategory: "all", // "all" | specific subcategory string
    query: ""
  };

  // DOM Elements
  const modeButtons = document.querySelectorAll(".mode-btn");
  const categoryTabs = document.querySelectorAll(".cat-tab");
  const subcategoryBar = document.getElementById("subcategory-bar");
  const subcategoryLabel = document.getElementById("subcategory-label");
  const subcategoryChips = document.getElementById("subcategory-chips");
  const searchInput = document.getElementById("search-input");
  const searchClear = document.getElementById("search-clear");
  const listingsSection = document.getElementById("listings-section");
  const listingsHeading = document.getElementById("listings-heading");
  const listingsCount = document.getElementById("listings-count");
  const listingsGrid = document.getElementById("listings-grid");
  const emptyState = document.getElementById("empty-state");
  const resetFiltersBtn = document.getElementById("reset-filters-btn");

  // FindBack Match DOM Elements
  const matchCountPill = document.getElementById("match-count-pill");
  const matchSection = document.getElementById("match-section");
  const matchList = document.getElementById("match-list");
  const matchModalBackdrop = document.getElementById("match-modal-backdrop");
  const matchModalBody = document.getElementById("match-modal-body");
  const closeMatchModalBtn = document.getElementById("close-match-modal");

  // Add Demo Report DOM Elements
  const openDemoReportBtn = document.getElementById("open-demo-report-btn");
  const reportModalBackdrop = document.getElementById("report-modal-backdrop");
  const closeReportModalBtn = document.getElementById("close-report-modal");
  const demoReportForm = document.getElementById("demo-report-form");
  const demoCategorySelect = document.getElementById("demo-category");
  const demoSubcategorySelect = document.getElementById("demo-subcategory");
  const demoDateInput = document.getElementById("demo-date");

  function getListings() {
    if (window.LFStorage && typeof window.LFStorage.getAllListings === "function") {
      return window.LFStorage.getAllListings();
    }
    return Array.isArray(window.LF_LISTINGS) ? window.LF_LISTINGS : [];
  }

  function initFromURL() {
    const params = new URLSearchParams(window.location.search);
    const cat = (params.get("category") || "").toLowerCase();
    const mode = (params.get("mode") || "").toLowerCase();

    if (mode === "lost" || mode === "found" || mode === "match") {
      state.mode = mode;
    }
    if (cat === "people" || cat === "pets" || cat === "items") {
      state.category = cat;
    }
  }

  function formatDate(isoDate) {
    const parsed = new Date(isoDate + "T00:00:00");
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function updateMatchCountBadge() {
    if (!matchCountPill || !window.FindBackMatch) return;
    const allMatches = window.FindBackMatch.findMatches(getListings(), { minScore: 35 });
    matchCountPill.textContent = String(allMatches.length);
  }

  function renderModeButtons() {
    modeButtons.forEach((btn) => {
      const isActive = btn.dataset.mode === state.mode;
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function renderCategoryTabs() {
    categoryTabs.forEach((tab) => {
      const isActive = tab.dataset.category === state.category;
      tab.setAttribute("aria-selected", String(isActive));
    });
  }

  function renderSubcategoryBar() {
    if (state.mode === "match" || state.category === "all" || !categories[state.category]) {
      subcategoryBar.hidden = true;
      subcategoryChips.innerHTML = "";
      return;
    }

    const catConfig = categories[state.category];
    subcategoryLabel.textContent = catConfig.label + ":";
    subcategoryBar.hidden = false;

    const options = ["all", ...catConfig.subcategories];
    subcategoryChips.innerHTML = options
      .map((sub) => {
        const label = sub === "all" ? "All " + catConfig.label : sub;
        const pressed = state.subcategory === sub ? "true" : "false";
        return `<button type="button" class="subcat-chip" data-subcategory="${escapeHTML(sub)}" aria-pressed="${pressed}">${escapeHTML(label)}</button>`;
      })
      .join("");

    subcategoryChips.querySelectorAll(".subcat-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        state.subcategory = chip.dataset.subcategory;
        renderSubcategoryBar();
        renderActiveView();
      });
    });
  }

  function getFilteredListings() {
    const q = state.query.trim().toLowerCase();

    return getListings()
      .filter((item) => {
        if (item.recovered === true) return false;
        if (item.status !== state.mode) return false;
        if (state.category !== "all" && item.category !== state.category) return false;
        if (state.subcategory !== "all" && item.subcategory !== state.subcategory) return false;

        if (q) {
          const haystack = [
            item.title,
            item.category,
            item.subcategory,
            item.color || "",
            item.location,
            item.shortDescription
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function renderListings() {
    const filtered = getFilteredListings();
    const modeLabel = state.mode === "lost" ? "Lost" : "Found";
    const catLabel =
      state.category === "all"
        ? ""
        : " · " + (categories[state.category]?.label || state.category);

    listingsHeading.textContent = `Recent ${modeLabel} Listings${catLabel}`;
    listingsCount.textContent = `${filtered.length} ${filtered.length === 1 ? "notice" : "notices"}`;

    if (filtered.length === 0) {
      listingsGrid.innerHTML = "";
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    listingsGrid.innerHTML = filtered
      .map((item) => {
        const badgeClass =
          item.status === "lost" ? "status-badge--lost" : "status-badge--found";
        const statusText = item.status === "lost" ? "Lost" : "Found";
        const catText = categories[item.category]?.label || item.category;

        return `
          <article class="listing-card" data-id="${escapeHTML(item.id)}">
            <div class="listing-media">
              <img
                src="${escapeHTML(item.image)}"
                alt="${escapeHTML(item.imageAlt || item.title)}"
                loading="lazy"
                width="800"
                height="600"
              >
              <span class="status-badge ${badgeClass}">${statusText}</span>
            </div>
            <div class="listing-body">
              <span class="listing-taxonomy">${escapeHTML(catText)} &middot; ${escapeHTML(item.subcategory)}</span>
              <h3 class="listing-title">${escapeHTML(item.title)}</h3>
              <p class="listing-desc">${escapeHTML(item.shortDescription)}</p>
              <div class="listing-meta">
                <span>${escapeHTML(item.location)}</span>
                <time datetime="${escapeHTML(item.date)}">${escapeHTML(formatDate(item.date))}</time>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function openMatchModal(matchObj) {
    if (!matchModalBackdrop || !matchModalBody || !window.FindBackRenderer) return;
    window.FindBackRenderer.renderMatchModalContent(matchModalBody, matchObj);
    matchModalBackdrop.hidden = false;
    closeMatchModalBtn.focus();
  }

  function closeMatchModal() {
    if (!matchModalBackdrop) return;
    matchModalBackdrop.hidden = true;
  }

  function renderMatches() {
    if (!window.FindBackMatch || !window.FindBackRenderer) return;
    const q = state.query.trim().toLowerCase();
    let matches = window.FindBackMatch.findMatches(getListings(), {
      category: state.category,
      minScore: 35
    });

    if (q) {
      matches = matches.filter((m) => {
        const text = [
          m.lostReport.title,
          m.lostReport.shortDescription,
          m.lostReport.location,
          m.foundReport.title,
          m.foundReport.shortDescription,
          m.foundReport.location
        ]
          .join(" ")
          .toLowerCase();
        return text.includes(q);
      });
    }

    window.FindBackRenderer.renderMatchList(matchList, matches, openMatchModal);
  }

  function renderActiveView() {
    updateMatchCountBadge();
    if (state.mode === "match") {
      listingsSection.hidden = true;
      matchSection.hidden = false;
      renderMatches();
    } else {
      matchSection.hidden = true;
      listingsSection.hidden = false;
      renderListings();
    }
  }

  function populateDemoSubcategories() {
    if (!demoCategorySelect || !demoSubcategorySelect) return;
    const cat = demoCategorySelect.value;
    const subs = categories[cat]?.subcategories || ["Other"];
    demoSubcategorySelect.innerHTML = subs
      .map((s) => `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`)
      .join("");
  }

  function bindEvents() {
    modeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        renderModeButtons();
        renderSubcategoryBar();
        renderActiveView();
      });
    });

    categoryTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        state.category = tab.dataset.category;
        state.subcategory = "all";
        renderCategoryTabs();
        renderSubcategoryBar();
        renderActiveView();
      });
    });

    searchInput.addEventListener("input", () => {
      state.query = searchInput.value;
      searchClear.hidden = state.query.length === 0;
      renderActiveView();
    });

    searchClear.addEventListener("click", () => {
      searchInput.value = "";
      state.query = "";
      searchClear.hidden = true;
      searchInput.focus();
      renderActiveView();
    });

    resetFiltersBtn.addEventListener("click", () => {
      state.category = "all";
      state.subcategory = "all";
      state.query = "";
      searchInput.value = "";
      searchClear.hidden = true;
      renderCategoryTabs();
      renderSubcategoryBar();
      renderActiveView();
    });

    // Match modal events
    if (closeMatchModalBtn) {
      closeMatchModalBtn.addEventListener("click", closeMatchModal);
    }
    if (matchModalBackdrop) {
      matchModalBackdrop.addEventListener("click", (e) => {
        if (e.target === matchModalBackdrop) closeMatchModal();
      });
    }

    // Demo report modal events
    if (openDemoReportBtn && reportModalBackdrop) {
      openDemoReportBtn.addEventListener("click", () => {
        populateDemoSubcategories();
        if (demoDateInput && !demoDateInput.value) {
          demoDateInput.value = new Date().toISOString().slice(0, 10);
        }
        reportModalBackdrop.hidden = false;
      });
    }

    if (closeReportModalBtn && reportModalBackdrop) {
      closeReportModalBtn.addEventListener("click", () => {
        reportModalBackdrop.hidden = true;
      });
      reportModalBackdrop.addEventListener("click", (e) => {
        if (e.target === reportModalBackdrop) reportModalBackdrop.hidden = true;
      });
    }

    if (demoCategorySelect) {
      demoCategorySelect.addEventListener("change", populateDemoSubcategories);
    }

    if (demoReportForm) {
      demoReportForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!window.LFStorage) return;

        window.LFStorage.addDemoReport({
          status: document.getElementById("demo-status").value,
          category: demoCategorySelect.value,
          subcategory: demoSubcategorySelect.value,
          color: document.getElementById("demo-color").value,
          title: document.getElementById("demo-title").value,
          location: document.getElementById("demo-location").value,
          date: demoDateInput.value,
          shortDescription: document.getElementById("demo-desc").value
        });

        demoReportForm.reset();
        reportModalBackdrop.hidden = true;
        state.mode = "match";
        renderModeButtons();
        renderSubcategoryBar();
        renderActiveView();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMatchModal();
        if (reportModalBackdrop) reportModalBackdrop.hidden = true;
      }
    });
  }

  initFromURL();
  bindEvents();
  renderModeButtons();
  renderCategoryTabs();
  renderSubcategoryBar();
  renderActiveView();
})();
