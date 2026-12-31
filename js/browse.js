/* ==========================================================================
   Phase 2 + Phase 3 + FindBack Match — Dashboard Controller
   ========================================================================== */

(function () {
  "use strict";

  const categories = window.LF_CATEGORIES || {};

  const state = {
    mode: "lost",       // "lost" | "found" | "match"
    category: "all",    // "all" | "people" | "pets" | "items"
    subcategory: "all", // "all" | specific subcategory string
    location: "all",    // "all" | specific location string
    dateDays: "all",    // "all" | "2" | "7" | "30"
    query: "",
    sort: "newest"      // "newest" | "oldest"
  };

  // DOM Elements
  const modeButtons = document.querySelectorAll(".mode-btn");
  const categoryTabs = document.querySelectorAll(".cat-tab");
  const subcategoryBar = document.getElementById("subcategory-bar");
  const subcategoryLabel = document.getElementById("subcategory-label");
  const subcategoryChips = document.getElementById("subcategory-chips");
  const searchInput = document.getElementById("search-input");
  const searchClear = document.getElementById("search-clear");
  const locationFilter = document.getElementById("location-filter");
  const dateFilter = document.getElementById("date-filter");
  const clearFiltersBtn = document.getElementById("clear-filters-btn");
  const sortSelect = document.getElementById("sort-select");
  const listingsSection = document.getElementById("listings-section");
  const listingsHeading = document.getElementById("listings-heading");
  const listingsCount = document.getElementById("listings-count");
  const listingsGrid = document.getElementById("listings-grid");
  const emptyState = document.getElementById("empty-state");
  const resetFiltersBtn = document.getElementById("reset-filters-btn");

  // Individual Listing Detail & Lightbox DOM Elements
  const listingModalBackdrop = document.getElementById("listing-modal-backdrop");
  const listingModalTaxonomy = document.getElementById("listing-modal-taxonomy");
  const listingModalTitle = document.getElementById("listing-modal-title");
  const listingModalBody = document.getElementById("listing-modal-body");
  const closeListingModalBtn = document.getElementById("close-listing-modal");
  const lightboxBackdrop = document.getElementById("lightbox-backdrop");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const closeLightboxBtn = document.getElementById("close-lightbox");

  // FindBack Match DOM Elements
  const matchCountPill = document.getElementById("match-count-pill");
  const matchSection = document.getElementById("match-section");
  const matchList = document.getElementById("match-list");
  const matchModalBackdrop = document.getElementById("match-modal-backdrop");
  const matchModalBody = document.getElementById("match-modal-body");
  const closeMatchModalBtn = document.getElementById("close-match-modal");

  // Add Demo Report DOM Elements
  const headerReportBtn = document.getElementById("header-report-btn");
  const listingsAddBtn = document.getElementById("listings-add-btn");
  const addedItemBanner = document.getElementById("added-item-banner");
  const openDemoReportBtn = document.getElementById("open-demo-report-btn");
  const reportModalBackdrop = document.getElementById("report-modal-backdrop");
  const closeReportModalBtn = document.getElementById("close-report-modal");
  const demoReportForm = document.getElementById("demo-report-form");
  const demoStatusSelect = document.getElementById("demo-status");
  const demoCategorySelect = document.getElementById("demo-category");
  const demoSubcategorySelect = document.getElementById("demo-subcategory");
  const demoColorInput = document.getElementById("demo-color");
  const demoTitleInput = document.getElementById("demo-title");
  const demoLocationInput = document.getElementById("demo-location");
  const demoDateInput = document.getElementById("demo-date");
  const demoDescInput = document.getElementById("demo-desc");
  const demoPhotoInput = document.getElementById("demo-photo");
  const previewReportBtn = document.getElementById("preview-report-btn");
  const previewCardImg = document.getElementById("preview-card-img");
  const previewCardBadge = document.getElementById("preview-card-badge");
  const previewCardTaxonomy = document.getElementById("preview-card-taxonomy");
  const previewCardTitle = document.getElementById("preview-card-title");
  const previewCardDesc = document.getElementById("preview-card-desc");
  const previewCardLocation = document.getElementById("preview-card-location");
  const previewCardDate = document.getElementById("preview-card-date");
  const reportDemoConfirmation = document.getElementById("report-demo-confirmation");

  let uploadedPreviewDataUrl = "";

  function getListings() {
    if (window.LFStorage && typeof window.LFStorage.getAllListings === "function") {
      return window.LFStorage.getAllListings();
    }
    return Array.isArray(window.LF_LISTINGS) ? window.LF_LISTINGS : [];
  }

  let initialListingId = "";
  let lastFocusedEl = null;

  function syncURL(listingId) {
    if (!window.history || typeof window.history.replaceState !== "function") return;
    const params = new URLSearchParams();
    if (state.mode && state.mode !== "lost") params.set("mode", state.mode);
    if (state.category && state.category !== "all") params.set("category", state.category);
    if (listingId) params.set("listing", listingId);
    const qs = params.toString();
    const nextUrl = window.location.pathname + (qs ? "?" + qs : "");
    window.history.replaceState(null, "", nextUrl);
  }

  function updateModalScrollLock() {
    const anyOpen =
      (listingModalBackdrop && !listingModalBackdrop.hidden) ||
      (matchModalBackdrop && !matchModalBackdrop.hidden) ||
      (reportModalBackdrop && !reportModalBackdrop.hidden) ||
      (lightboxBackdrop && !lightboxBackdrop.hidden);
    document.body.classList.toggle("modal-open", Boolean(anyOpen));
  }

  function initFromURL() {
    const params = new URLSearchParams(window.location.search);
    const cat = (params.get("category") || "").toLowerCase();
    const mode = (params.get("mode") || "").toLowerCase();
    initialListingId = params.get("listing") || "";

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
    div.textContent = str == null ? "" : String(str);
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

  const MAJOR_INDIAN_CITIES = [
    "Bengaluru",
    "Pune",
    "Mumbai",
    "Delhi",
    "Bhopal",
    "Indore",
    "Nashik",
    "Vijayapura",
    "Hubballi",
    "Latur"
  ];

  function populateLocationFilter() {
    if (!locationFilter) return;
    const current = state.location;
    const listingLocs = Array.from(
      new Set(
        getListings()
          .filter((i) => i.recovered !== true && i.location)
          .map((i) => i.location.trim())
      )
    ).sort((a, b) => a.localeCompare(b));

    const cityOptions = MAJOR_INDIAN_CITIES.map(
      (city) => `<option value="${escapeHTML(city)}">${escapeHTML(city)}</option>`
    ).join("");

    const specificOptions = listingLocs
      .filter((loc) => !MAJOR_INDIAN_CITIES.includes(loc))
      .map((loc) => `<option value="${escapeHTML(loc)}">${escapeHTML(loc)}</option>`)
      .join("");

    locationFilter.innerHTML =
      '<option value="all">All Locations</option>' +
      `<optgroup label="Major Indian Cities">${cityOptions}</optgroup>` +
      (specificOptions
        ? `<optgroup label="Listing Locations">${specificOptions}</optgroup>`
        : "");

    const allValues = ["all", ...MAJOR_INDIAN_CITIES, ...listingLocs];
    if (allValues.includes(current)) {
      locationFilter.value = current;
    } else {
      state.location = "all";
      locationFilter.value = "all";
    }
  }

  function matchesDateRange(isoDate, daysLimit) {
    if (daysLimit === "all") return true;
    const limit = parseInt(daysLimit, 10);
    if (!limit || !isoDate) return true;
    const itemDate = new Date(isoDate + "T00:00:00");
    if (Number.isNaN(itemDate.getTime())) return true;
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.floor((todayMidnight - itemDate) / (1000 * 60 * 60 * 24));
    return diffDays <= limit;
  }

  function updateClearFiltersButton() {
    if (!clearFiltersBtn) return;
    const hasFilter =
      state.category !== "all" ||
      state.subcategory !== "all" ||
      state.location !== "all" ||
      state.dateDays !== "all" ||
      state.query.trim().length > 0;
    clearFiltersBtn.hidden = !hasFilter;
  }

  function matchesLocationFilter(itemLocation, selectedLocation) {
    if (selectedLocation === "all") return true;
    if (!itemLocation) return false;
    return itemLocation.toLowerCase().includes(selectedLocation.toLowerCase());
  }

  function getFilteredListings() {
    const q = state.query.trim().toLowerCase();

    return getListings()
      .filter((item) => {
        if (item.recovered === true) return false;
        if (item.status !== state.mode) return false;
        if (state.category !== "all" && item.category !== state.category) return false;
        if (state.subcategory !== "all" && item.subcategory !== state.subcategory) return false;
        if (!matchesLocationFilter(item.location, state.location)) return false;
        if (!matchesDateRange(item.date, state.dateDays)) return false;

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
      .sort((a, b) => {
        const diff = new Date(b.date) - new Date(a.date);
        return state.sort === "oldest" ? -diff : diff;
      });
  }

  function openLightbox(src, alt, caption) {
    if (!lightboxBackdrop || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || caption || "Enlarged listing photograph";
    lightboxCaption.textContent = caption || "";
    lightboxBackdrop.hidden = false;
    updateModalScrollLock();
    closeLightboxBtn.focus();
  }

  function closeLightbox() {
    if (!lightboxBackdrop) return;
    lightboxBackdrop.hidden = true;
    updateModalScrollLock();
  }

  function openListingModal(item) {
    if (!listingModalBackdrop || !listingModalBody || !item) return;
    lastFocusedEl = document.activeElement;

    const catText = categories[item.category]?.label || item.category;
    const statusText = item.status === "lost" ? "Lost Report" : "Found Report";
    listingModalTaxonomy.textContent = `${statusText} · ${catText} · ${item.subcategory}`;
    listingModalTitle.textContent = item.title;

    let matchCount = 0;
    if (window.FindBackMatch) {
      const allMatches = window.FindBackMatch.findMatches(getListings(), { minScore: 35 });
      matchCount = allMatches.filter(
        (m) => m.lostReport.id === item.id || m.foundReport.id === item.id
      ).length;
    }

    const matchShortcutHTML =
      matchCount > 0
        ? `<div style="margin-top: 1rem;">
             <button type="button" id="detail-view-matches-btn" class="btn btn-primary">
               View ${matchCount} Potential ${matchCount === 1 ? "Match" : "Matches"} in FindBack Match &rarr;
             </button>
           </div>`
        : "";

    const removeDemoHTML = item.isDemo
      ? `<div style="margin-top: 0.75rem;">
           <button type="button" id="detail-remove-demo-btn" class="btn btn-secondary" style="font-size: var(--text-xs);">
             Remove My Added Item
           </button>
         </div>`
      : "";

    listingModalBody.innerHTML = `
      <div class="detail-modal-grid">
        <div>
          <button type="button" id="detail-photo-zoom" class="detail-photo-btn" aria-label="View larger photograph of ${escapeHTML(item.title)}">
            <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.imageAlt || item.title)}">
            <span class="detail-zoom-hint">Click to enlarge</span>
          </button>
        </div>

        <div>
          <p style="margin: 0; font-size: var(--text-base); color: var(--color-ink); line-height: 1.6;">
            ${escapeHTML(item.shortDescription)}
          </p>

          <div class="detail-info-list">
            <div class="detail-info-row">
              <strong>Location</strong>
              <span>${escapeHTML(item.location || "Not specified")}</span>
            </div>
            <div class="detail-info-row">
              <strong>Date Reported</strong>
              <span>${escapeHTML(formatDate(item.date))}</span>
            </div>
            <div class="detail-info-row">
              <strong>Colour</strong>
              <span>${escapeHTML(item.color || "Not specified")}</span>
            </div>
            <div class="detail-info-row">
              <strong>Identifying Details</strong>
              <span>${escapeHTML(item.identifyingDetails || "See description above.")}</span>
            </div>
            <div class="detail-info-row">
              <strong>Contact &amp; Verification</strong>
              <span>${escapeHTML(item.contactNote || "Use FindBack Match to inspect potential matches.")}</span>
            </div>
          </div>
          ${matchShortcutHTML}
          ${removeDemoHTML}
        </div>
      </div>
    `;

    const zoomBtn = listingModalBody.querySelector("#detail-photo-zoom");
    if (zoomBtn) {
      zoomBtn.addEventListener("click", () => {
        openLightbox(item.image, item.imageAlt, item.title);
      });
    }

    const viewMatchesBtn = listingModalBody.querySelector("#detail-view-matches-btn");
    if (viewMatchesBtn) {
      viewMatchesBtn.addEventListener("click", () => {
        closeListingModal();
        state.mode = "match";
        renderModeButtons();
        renderSubcategoryBar();
        renderActiveView();
      });
    }

    const removeDemoBtn = listingModalBody.querySelector("#detail-remove-demo-btn");
    if (removeDemoBtn && window.LFStorage) {
      removeDemoBtn.addEventListener("click", () => {
        window.LFStorage.removeDemoReport(item.id);
        if (addedItemBanner) addedItemBanner.hidden = true;
        closeListingModal();
        populateLocationFilter();
        renderActiveView();
      });
    }

    listingModalBackdrop.hidden = false;
    syncURL(item.id);
    updateModalScrollLock();
    closeListingModalBtn.focus();
  }

  function closeListingModal() {
    if (!listingModalBackdrop) return;
    listingModalBackdrop.hidden = true;
    syncURL("");
    updateModalScrollLock();
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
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
          <article class="listing-card" data-id="${escapeHTML(item.id)}" tabindex="0" role="button" aria-label="View details for ${escapeHTML(item.title)}">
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
              <span class="listing-card-action">View details &amp; photo &rarr;</span>
              <div class="listing-meta">
                <span>${escapeHTML(item.location)}</span>
                <time datetime="${escapeHTML(item.date)}">${escapeHTML(formatDate(item.date))}</time>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    listingsGrid.querySelectorAll(".listing-card").forEach((card) => {
      const openHandler = () => {
        const item = filtered.find((entry) => entry.id === card.dataset.id);
        if (item) openListingModal(item);
      };
      card.addEventListener("click", openHandler);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openHandler();
        }
      });
    });
  }

  function openMatchModal(matchObj) {
    if (!matchModalBackdrop || !matchModalBody || !window.FindBackRenderer) return;
    lastFocusedEl = document.activeElement;
    window.FindBackRenderer.renderMatchModalContent(matchModalBody, matchObj);
    matchModalBackdrop.hidden = false;
    updateModalScrollLock();
    closeMatchModalBtn.focus();
  }

  function closeMatchModal() {
    if (!matchModalBackdrop) return;
    matchModalBackdrop.hidden = true;
    updateModalScrollLock();
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function renderMatches() {
    if (!window.FindBackMatch || !window.FindBackRenderer) return;
    const q = state.query.trim().toLowerCase();
    let matches = window.FindBackMatch.findMatches(getListings(), {
      category: state.category,
      minScore: 35
    });

    if (state.location !== "all") {
      matches = matches.filter(
        (m) =>
          matchesLocationFilter(m.lostReport.location, state.location) ||
          matchesLocationFilter(m.foundReport.location, state.location)
      );
    }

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
    updateClearFiltersButton();
    syncURL(listingModalBackdrop && !listingModalBackdrop.hidden ? initialListingId : "");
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

  function resetAllFilters() {
    state.category = "all";
    state.subcategory = "all";
    state.location = "all";
    state.dateDays = "all";
    state.query = "";
    searchInput.value = "";
    searchClear.hidden = true;
    if (locationFilter) locationFilter.value = "all";
    if (dateFilter) dateFilter.value = "all";
    renderCategoryTabs();
    renderSubcategoryBar();
    renderActiveView();
  }

  function populateDemoSubcategories() {
    if (!demoCategorySelect || !demoSubcategorySelect) return;
    const cat = demoCategorySelect.value;
    const subs = categories[cat]?.subcategories || ["Other"];
    demoSubcategorySelect.innerHTML = subs
      .map((s) => `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`)
      .join("");
  }

  function updateReportPreview() {
    if (!previewCardTitle) return;
    const status = demoStatusSelect ? demoStatusSelect.value : "lost";
    const cat = demoCategorySelect ? demoCategorySelect.value : "items";
    const sub = demoSubcategorySelect ? demoSubcategorySelect.value : "Other";
    const title = (demoTitleInput?.value || "").trim() || "Your Report Title";
    const desc =
      (demoDescInput?.value || "").trim() ||
      "Enter details on the left to see a live preview of your report.";
    const loc = (demoLocationInput?.value || "").trim() || "Location";
    const dateVal = demoDateInput?.value || "";

    previewCardBadge.textContent = status === "found" ? "Found" : "Lost";
    previewCardBadge.className =
      "status-badge " + (status === "found" ? "status-badge--found" : "status-badge--lost");

    const catLabel = categories[cat]?.label || cat;
    previewCardTaxonomy.textContent = `${catLabel} · ${sub}`;
    previewCardTitle.textContent = title;
    previewCardDesc.textContent = desc;
    previewCardLocation.textContent = loc;
    previewCardDate.textContent = dateVal ? formatDate(dateVal) : "Today";

    if (uploadedPreviewDataUrl) {
      previewCardImg.src = uploadedPreviewDataUrl;
    } else {
      previewCardImg.src = `./assets/images/category-${cat}.jpg`;
    }
  }

  function openReportModal() {
    if (!reportModalBackdrop) return;
    populateDemoSubcategories();
    if (demoStatusSelect) {
      demoStatusSelect.value = state.mode === "found" ? "found" : "lost";
    }
    if (demoDateInput && !demoDateInput.value) {
      demoDateInput.value = new Date().toISOString().slice(0, 10);
    }
    if (reportDemoConfirmation) {
      reportDemoConfirmation.hidden = true;
    }
    updateReportPreview();
    reportModalBackdrop.hidden = false;
    updateModalScrollLock();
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

    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        state.sort = sortSelect.value;
        renderListings();
      });
    }

    if (locationFilter) {
      locationFilter.addEventListener("change", () => {
        state.location = locationFilter.value;
        renderActiveView();
      });
    }

    if (dateFilter) {
      dateFilter.addEventListener("change", () => {
        state.dateDays = dateFilter.value;
        renderActiveView();
      });
    }

    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener("click", resetAllFilters);
    }

    resetFiltersBtn.addEventListener("click", resetAllFilters);

    // Listing detail modal & lightbox events
    if (closeListingModalBtn) {
      closeListingModalBtn.addEventListener("click", closeListingModal);
    }
    if (listingModalBackdrop) {
      listingModalBackdrop.addEventListener("click", (e) => {
        if (e.target === listingModalBackdrop) closeListingModal();
      });
    }
    if (closeLightboxBtn) {
      closeLightboxBtn.addEventListener("click", closeLightbox);
    }
    if (lightboxBackdrop) {
      lightboxBackdrop.addEventListener("click", (e) => {
        if (e.target === lightboxBackdrop) closeLightbox();
      });
    }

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
    if (headerReportBtn) {
      headerReportBtn.addEventListener("click", openReportModal);
    }
    if (listingsAddBtn) {
      listingsAddBtn.addEventListener("click", openReportModal);
    }
    if (openDemoReportBtn) {
      openDemoReportBtn.addEventListener("click", openReportModal);
    }

    if (closeReportModalBtn && reportModalBackdrop) {
      closeReportModalBtn.addEventListener("click", () => {
        reportModalBackdrop.hidden = true;
        updateModalScrollLock();
      });
      reportModalBackdrop.addEventListener("click", (e) => {
        if (e.target === reportModalBackdrop) {
          reportModalBackdrop.hidden = true;
          updateModalScrollLock();
        }
      });
    }

    if (demoCategorySelect) {
      demoCategorySelect.addEventListener("change", () => {
        populateDemoSubcategories();
        updateReportPreview();
      });
    }

    [demoStatusSelect, demoSubcategorySelect, demoTitleInput, demoLocationInput, demoDateInput, demoDescInput].forEach((el) => {
      if (el) {
        el.addEventListener("input", updateReportPreview);
        el.addEventListener("change", updateReportPreview);
      }
    });

    if (previewReportBtn) {
      previewReportBtn.addEventListener("click", updateReportPreview);
    }

    if (demoPhotoInput) {
      demoPhotoInput.addEventListener("change", () => {
        const file = demoPhotoInput.files && demoPhotoInput.files[0];
        if (!file) {
          uploadedPreviewDataUrl = "";
          updateReportPreview();
          return;
        }
        if (!file.type || !file.type.startsWith("image/")) {
          if (reportDemoConfirmation) {
            reportDemoConfirmation.hidden = false;
            reportDemoConfirmation.textContent = "Please select a valid image file (JPG, PNG, or WebP).";
          }
          demoPhotoInput.value = "";
          uploadedPreviewDataUrl = "";
          updateReportPreview();
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
          uploadedPreviewDataUrl = String(ev.target?.result || "");
          if (reportDemoConfirmation) reportDemoConfirmation.hidden = true;
          updateReportPreview();
        };
        reader.readAsDataURL(file);
      });
    }

    if (demoReportForm) {
      demoReportForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!window.LFStorage) return;

        const titleVal = demoTitleInput.value.trim();
        const locVal = demoLocationInput.value.trim();
        const descVal = demoDescInput.value.trim();

        if (!titleVal || !locVal || !descVal) {
          if (reportDemoConfirmation) {
            reportDemoConfirmation.hidden = false;
            reportDemoConfirmation.textContent = "Please enter a valid title, location, and description.";
          }
          return;
        }

        const addedStatus = demoStatusSelect.value === "found" ? "found" : "lost";
        const result = window.LFStorage.addDemoReport({
          status: addedStatus,
          category: demoCategorySelect.value,
          subcategory: demoSubcategorySelect.value,
          color: demoColorInput.value.trim(),
          title: titleVal,
          location: locVal,
          date: demoDateInput.value,
          shortDescription: descVal,
          image: uploadedPreviewDataUrl
        });

        uploadedPreviewDataUrl = "";
        demoReportForm.reset();
        reportModalBackdrop.hidden = true;
        updateModalScrollLock();
        populateLocationFilter();

        state.mode = addedStatus;
        state.category = "all";
        state.subcategory = "all";
        state.location = "all";
        state.dateDays = "all";
        state.query = "";
        searchInput.value = "";
        searchClear.hidden = true;
        if (locationFilter) locationFilter.value = "all";
        if (dateFilter) dateFilter.value = "all";

        renderModeButtons();
        renderCategoryTabs();
        renderSubcategoryBar();
        renderActiveView();

        if (addedItemBanner && result && result.report) {
          let matchNote = "";
          if (window.FindBackMatch) {
            const matches = window.FindBackMatch.findMatches(getListings(), { minScore: 35 }).filter(
              (m) => m.lostReport.id === result.report.id || m.foundReport.id === result.report.id
            );
            if (matches.length > 0) {
              matchNote = ` <button type="button" id="banner-view-matches" class="btn btn-secondary" style="min-height: 36px; padding: 0.25rem 0.75rem; font-size: var(--text-xs); margin-left: 0.5rem;">View ${matches.length} Potential ${matches.length === 1 ? "Match" : "Matches"} &rarr;</button>`;
            }
          }
          addedItemBanner.hidden = false;
          addedItemBanner.innerHTML = `<strong>Added to ${addedStatus === "found" ? "Found" : "Lost"} Directory:</strong> &ldquo;${escapeHTML(titleVal)}&rdquo; is now listed locally in your browser.${matchNote}`;
          const jumpBtn = addedItemBanner.querySelector("#banner-view-matches");
          if (jumpBtn) {
            jumpBtn.addEventListener("click", () => {
              addedItemBanner.hidden = true;
              state.mode = "match";
              renderModeButtons();
              renderSubcategoryBar();
              renderActiveView();
            });
          }
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (lightboxBackdrop && !lightboxBackdrop.hidden) {
          closeLightbox();
        } else {
          closeListingModal();
          closeMatchModal();
          if (reportModalBackdrop) reportModalBackdrop.hidden = true;
        }
      }
    });
  }

  initFromURL();
  populateLocationFilter();
  bindEvents();
  renderModeButtons();
  renderCategoryTabs();
  renderSubcategoryBar();
  renderActiveView();

  if (initialListingId) {
    const target = getListings().find((item) => item.id === initialListingId);
    if (target) openListingModal(target);
  }
})();
