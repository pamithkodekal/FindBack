/* ==========================================================================
   Phase 2 — Main Lost & Found Dashboard Controller
   ========================================================================== */

(function () {
  "use strict";

  const categories = window.LF_CATEGORIES || {};
  const listings = Array.isArray(window.LF_LISTINGS) ? window.LF_LISTINGS : [];

  const state = {
    mode: "lost",       // "lost" | "found"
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
  const listingsHeading = document.getElementById("listings-heading");
  const listingsCount = document.getElementById("listings-count");
  const listingsGrid = document.getElementById("listings-grid");
  const emptyState = document.getElementById("empty-state");
  const resetFiltersBtn = document.getElementById("reset-filters-btn");

  function initFromURL() {
    const params = new URLSearchParams(window.location.search);
    const cat = (params.get("category") || "").toLowerCase();
    const mode = (params.get("mode") || "").toLowerCase();

    if (mode === "lost" || mode === "found") {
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
    if (state.category === "all" || !categories[state.category]) {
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
        renderListings();
      });
    });
  }

  function getFilteredListings() {
    const q = state.query.trim().toLowerCase();

    return listings
      .filter((item) => {
        if (item.status !== state.mode) return false;
        if (state.category !== "all" && item.category !== state.category) return false;
        if (state.subcategory !== "all" && item.subcategory !== state.subcategory) return false;

        if (q) {
          const haystack = [
            item.title,
            item.category,
            item.subcategory,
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

  function bindEvents() {
    modeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        renderModeButtons();
        renderListings();
      });
    });

    categoryTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        state.category = tab.dataset.category;
        state.subcategory = "all";
        renderCategoryTabs();
        renderSubcategoryBar();
        renderListings();
      });
    });

    searchInput.addEventListener("input", () => {
      state.query = searchInput.value;
      searchClear.hidden = state.query.length === 0;
      renderListings();
    });

    searchClear.addEventListener("click", () => {
      searchInput.value = "";
      state.query = "";
      searchClear.hidden = true;
      searchInput.focus();
      renderListings();
    });

    resetFiltersBtn.addEventListener("click", () => {
      state.category = "all";
      state.subcategory = "all";
      state.query = "";
      searchInput.value = "";
      searchClear.hidden = true;
      renderCategoryTabs();
      renderSubcategoryBar();
      renderListings();
    });
  }

  initFromURL();
  bindEvents();
  renderModeButtons();
  renderCategoryTabs();
  renderSubcategoryBar();
  renderListings();
})();
