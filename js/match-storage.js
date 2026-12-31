/* ==========================================================================
   FindBack Match — Safe Versioned LocalStorage Operations
   - Never overwrites sample listings (window.LF_LISTINGS)
   - Safely handles invalid or corrupted JSON
   - Avoids storing large base64 images
   ========================================================================== */

(function (global) {
  "use strict";

  const REPORTS_KEY = "lf_demo_reports_v1";
  const REQUESTS_KEY = "lf_demo_requests_v1";
  const MAX_IMAGE_DATA_URL_CHARS = 150000; // ~150 KB safeguard

  function safeReadArray(key) {
    try {
      const raw = global.localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function safeWriteArray(key, arr) {
    try {
      global.localStorage.setItem(key, JSON.stringify(arr));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function getDemoReports() {
    const items = safeReadArray(REPORTS_KEY);
    return items.filter(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        (item.status === "lost" || item.status === "found")
    );
  }

  function addDemoReport(report) {
    if (!report || typeof report !== "object") return { ok: false, reason: "Invalid report" };

    const safeReport = {
      id: report.id || "demo-" + Date.now(),
      status: report.status === "found" ? "found" : "lost",
      category: String(report.category || "items").toLowerCase(),
      subcategory: String(report.subcategory || "Other"),
      title: String(report.title || "").trim(),
      color: String(report.color || "").trim(),
      location: String(report.location || "").trim(),
      date: String(report.date || new Date().toISOString().slice(0, 10)),
      shortDescription: String(report.shortDescription || "").trim(),
      image: "./assets/images/category-" + (["people", "pets", "items"].includes(String(report.category).toLowerCase()) ? String(report.category).toLowerCase() : "items") + ".jpg",
      imageAlt: String(report.title || "Demonstration report image"),
      recovered: false,
      isDemo: true
    };

    if (
      typeof report.image === "string" &&
      report.image.startsWith("data:image/") &&
      report.image.length <= MAX_IMAGE_DATA_URL_CHARS
    ) {
      safeReport.image = report.image;
    }

    const existing = getDemoReports();
    existing.unshift(safeReport);
    const saved = safeWriteArray(REPORTS_KEY, existing);
    return { ok: saved, report: safeReport };
  }

  function getAllListings() {
    const base = Array.isArray(global.LF_LISTINGS) ? global.LF_LISTINGS : [];
    const demo = getDemoReports();
    return [...demo, ...base];
  }

  function getRecoveryRequests() {
    return safeReadArray(REQUESTS_KEY);
  }

  function saveRecoveryRequest(entry) {
    const requests = getRecoveryRequests();
    const record = {
      id: "req-" + Date.now(),
      matchId: String(entry.matchId || ""),
      lostId: String(entry.lostId || ""),
      foundId: String(entry.foundId || ""),
      requesterName: String(entry.requesterName || "").trim(),
      contactInfo: String(entry.contactInfo || "").trim(),
      note: String(entry.note || "").trim(),
      createdAt: new Date().toISOString()
    };
    requests.unshift(record);
    const saved = safeWriteArray(REQUESTS_KEY, requests);
    return { ok: saved, record };
  }

  function removeDemoReport(reportId) {
    const existing = getDemoReports();
    const filtered = existing.filter((item) => item.id !== reportId);
    return safeWriteArray(REPORTS_KEY, filtered);
  }

  function clearDemoData() {
    try {
      global.localStorage.removeItem(REPORTS_KEY);
      global.localStorage.removeItem(REQUESTS_KEY);
    } catch (_err) {
      // Ignore storage errors
    }
  }

  global.LFStorage = {
    REPORTS_KEY,
    REQUESTS_KEY,
    getDemoReports,
    addDemoReport,
    removeDemoReport,
    getAllListings,
    getRecoveryRequests,
    saveRecoveryRequest,
    clearDemoData
  };
})(window);
