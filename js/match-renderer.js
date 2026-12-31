/* ==========================================================================
   FindBack Match — UI Renderer & Interactive Inspection
   ========================================================================== */

(function (global) {
  "use strict";

  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function formatDate(isoDate) {
    if (!isoDate) return "Date not specified";
    const parsed = new Date(isoDate + "T00:00:00");
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function redactSensitiveText(text, category) {
    if (!text) return "";
    if (category !== "people" && category !== "pets") return text;
    // Safeguard: mask phone-like digit sequences or email addresses in People/Pets previews
    return String(text)
      .replace(/\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/g, "[phone hidden for privacy]")
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email hidden for privacy]");
  }

  function renderMatchList(container, matches, onInspect) {
    if (!container) return;

    if (!matches || matches.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-state-title">No potential matches found</h3>
          <p class="empty-state-copy">
            FindBack Match only pairs active Lost and Found reports in matching categories that meet the similarity threshold. Try adding a demonstration report or clearing category filters.
          </p>
        </div>
      `;
      return;
    }

    container.innerHTML = matches
      .map((m) => {
        const confClass =
          m.confidence === "High"
            ? "match-confidence--high"
            : m.confidence === "Moderate"
              ? "match-confidence--moderate"
              : "match-confidence--low";

        const topReasons = m.breakdown
          .filter((b) => b.earned > 0)
          .slice(0, 3)
          .map((b) => `<span class="reason-pill">${escapeHTML(b.label)}: ${escapeHTML(b.status)}</span>`)
          .join("");

        return `
          <article class="match-card" data-match-id="${escapeHTML(m.id)}">
            <div class="match-card-header">
              <div class="match-score-group">
                <span class="match-score-value">${m.score}%</span>
                <span class="match-confidence ${confClass}">${escapeHTML(m.confidence)} Confidence</span>
              </div>
              <span class="eyebrow">${escapeHTML(m.lostReport.category)} &middot; ${escapeHTML(m.lostReport.subcategory || "General")}</span>
            </div>

            <div class="match-pair-grid">
              <div class="match-pair-side">
                <img
                  class="match-thumb"
                  src="${escapeHTML(m.lostReport.image)}"
                  alt="${escapeHTML(m.lostReport.imageAlt || m.lostReport.title)}"
                  loading="lazy"
                >
                <div>
                  <span class="match-side-tag match-side-tag--lost">Lost Report</span>
                  <h3 class="match-side-title">${escapeHTML(m.lostReport.title)}</h3>
                  <p class="match-side-meta">${escapeHTML(m.lostReport.location)} &middot; ${escapeHTML(formatDate(m.lostReport.date))}</p>
                </div>
              </div>

              <div class="match-pair-side">
                <img
                  class="match-thumb"
                  src="${escapeHTML(m.foundReport.image)}"
                  alt="${escapeHTML(m.foundReport.imageAlt || m.foundReport.title)}"
                  loading="lazy"
                >
                <div>
                  <span class="match-side-tag match-side-tag--found">Found Report</span>
                  <h3 class="match-side-title">${escapeHTML(m.foundReport.title)}</h3>
                  <p class="match-side-meta">${escapeHTML(m.foundReport.location)} &middot; ${escapeHTML(formatDate(m.foundReport.date))}</p>
                </div>
              </div>
            </div>

            <div class="match-card-footer">
              <div class="match-reasons-inline">${topReasons}</div>
              <button
                type="button"
                class="btn btn-primary inspect-match-btn"
                data-match-id="${escapeHTML(m.id)}"
              >
                Inspect Match &amp; Explain
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    container.querySelectorAll(".inspect-match-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const matchObj = matches.find((item) => item.id === btn.dataset.matchId);
        if (matchObj && typeof onInspect === "function") {
          onInspect(matchObj);
        }
      });
    });
  }

  function renderMatchModalContent(modalBody, matchObj) {
    if (!modalBody || !matchObj) return;

    const { lostReport, foundReport, score, confidence, breakdown } = matchObj;
    const isSensitive =
      lostReport.category === "people" || lostReport.category === "pets";

    const breakdownHTML = breakdown
      .map((b) => {
        const pct = b.weight > 0 ? Math.round((b.earned / b.weight) * 100) : 0;
        return `
          <div class="breakdown-row">
            <div class="breakdown-row-top">
              <span class="breakdown-label">${escapeHTML(b.label)} &mdash; ${escapeHTML(b.status)}</span>
              <span class="breakdown-points">${b.earned} / ${b.weight} pts</span>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${b.earned}" aria-valuemin="0" aria-valuemax="${b.weight}" aria-label="${escapeHTML(b.label)} score">
              <div class="progress-fill" style="width: ${pct}%;"></div>
            </div>
            <p class="breakdown-detail">${escapeHTML(b.detail)}</p>
          </div>
        `;
      })
      .join("");

    const sideRowsHTML = [
      {
        factor: "Category",
        lostVal: `${lostReport.category} · ${lostReport.subcategory || "General"}`,
        foundVal: `${foundReport.category} · ${foundReport.subcategory || "General"}`,
        scoreInfo: breakdown.find((b) => b.key === "category")
      },
      {
        factor: "Description",
        lostVal: lostReport.title,
        foundVal: foundReport.title,
        scoreInfo: breakdown.find((b) => b.key === "description")
      },
      {
        factor: "Location",
        lostVal: lostReport.location || "Not specified",
        foundVal: foundReport.location || "Not specified",
        scoreInfo: breakdown.find((b) => b.key === "location")
      },
      {
        factor: "Colour",
        lostVal: lostReport.color || "Not specified",
        foundVal: foundReport.color || "Not specified",
        scoreInfo: breakdown.find((b) => b.key === "colour")
      },
      {
        factor: "Date",
        lostVal: formatDate(lostReport.date),
        foundVal: formatDate(foundReport.date),
        scoreInfo: breakdown.find((b) => b.key === "date")
      }
    ]
      .map((row) => {
        const pts = row.scoreInfo ? `${row.scoreInfo.earned}/${row.scoreInfo.weight} pts (${row.scoreInfo.status})` : "";
        return `
          <tr>
            <td><strong>${escapeHTML(row.factor)}</strong></td>
            <td>${escapeHTML(row.lostVal)}</td>
            <td>${escapeHTML(row.foundVal)}</td>
            <td>${escapeHTML(pts)}</td>
          </tr>
        `;
      })
      .join("");

    const privacyHTML = isSensitive
      ? `<div class="privacy-notice"><strong>Privacy Safeguard (${escapeHTML(lostReport.category)}):</strong> Direct phone numbers, personal addresses, and sensitive identifying details are withheld in this public preview.</div>`
      : "";

    modalBody.innerHTML = `
      <div class="match-score-group" style="margin-top: 0.75rem;">
        <span class="match-score-value">${score}% Similarity</span>
        <span class="match-confidence match-confidence--high">${escapeHTML(confidence)} Match</span>
      </div>

      <div class="breakdown-section">
        <h3 class="breakdown-title">Explainable Score Breakdown (100% Total)</h3>
        <div class="breakdown-list">${breakdownHTML}</div>
      </div>

      <div class="breakdown-section">
        <h3 class="breakdown-title">Side-by-Side Match Explanation</h3>
        <div class="side-compare-wrap">
          <table class="side-compare-table">
            <thead>
              <tr>
                <th>Attribute</th>
                <th>Lost Report</th>
                <th>Found Report</th>
                <th>Match Reason</th>
              </tr>
            </thead>
            <tbody>${sideRowsHTML}</tbody>
          </table>
        </div>
      </div>

      ${privacyHTML}

      <div class="safety-callout">
        <strong>Safety &amp; Verification Guidance:</strong> Meet only in well-lit public places or hand over found items to an official station/venue lost-and-found desk. Never share Aadhaar, PAN, passport, or bank details in public listings.
      </div>

      <div class="compare-grid">
        <div class="compare-box">
          <img src="${escapeHTML(lostReport.image)}" alt="${escapeHTML(lostReport.imageAlt || lostReport.title)}">
          <span class="match-side-tag match-side-tag--lost">Lost Report</span>
          <h4>${escapeHTML(lostReport.title)}</h4>
          <p>${escapeHTML(redactSensitiveText(lostReport.shortDescription, lostReport.category))}</p>
          <p><strong>Location:</strong> ${escapeHTML(lostReport.location || "Not specified")}</p>
          <p><strong>Date:</strong> ${escapeHTML(formatDate(lostReport.date))}</p>
          <p><strong>Colour:</strong> ${escapeHTML(lostReport.color || "Not specified")}</p>
        </div>

        <div class="compare-box">
          <img src="${escapeHTML(foundReport.image)}" alt="${escapeHTML(foundReport.imageAlt || foundReport.title)}">
          <span class="match-side-tag match-side-tag--found">Found Report</span>
          <h4>${escapeHTML(foundReport.title)}</h4>
          <p>${escapeHTML(redactSensitiveText(foundReport.shortDescription, foundReport.category))}</p>
          <p><strong>Location:</strong> ${escapeHTML(foundReport.location || "Not specified")}</p>
          <p><strong>Date:</strong> ${escapeHTML(formatDate(foundReport.date))}</p>
          <p><strong>Colour:</strong> ${escapeHTML(foundReport.color || "Not specified")}</p>
        </div>
      </div>

      <div class="recovery-demo-box">
        <h3 class="breakdown-title">Recovery Request Demonstration</h3>
        <p class="storage-note">
          Frontend-only demonstration: submitting this form previews how a recovery inquiry works. No real message is delivered, and neither report is marked as recovered.
        </p>
        <form id="recovery-demo-form" class="demo-form">
          <div class="demo-form-row">
            <div class="form-field">
              <label for="rec-name">Your Name</label>
              <input type="text" id="rec-name" required placeholder="e.g. Jordan Patel">
            </div>
            <div class="form-field">
              <label for="rec-contact">Preferred Contact Note</label>
              <input type="text" id="rec-contact" required placeholder="e.g. Community desk / email note">
            </div>
          </div>
          <div class="form-field">
            <label for="rec-note">Verification Detail</label>
            <textarea id="rec-note" required placeholder="Describe a unique detail (e.g. transit card inside, collar tag, initials) to verify ownership..."></textarea>
          </div>
          <div>
            <button type="submit" id="submit-recovery-demo" class="btn btn-primary">
              Preview Recovery Request
            </button>
          </div>
        </form>
        <div id="recovery-demo-confirmation" class="demo-confirmation" hidden></div>
      </div>
    `;

    const form = modalBody.querySelector("#recovery-demo-form");
    const confirmation = modalBody.querySelector("#recovery-demo-confirmation");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = modalBody.querySelector("#rec-name").value.trim();
      const contact = modalBody.querySelector("#rec-contact").value.trim();
      const note = modalBody.querySelector("#rec-note").value.trim();

      const res = global.LFStorage.saveRecoveryRequest({
        matchId: matchObj.id,
        lostId: lostReport.id,
        foundId: foundReport.id,
        requesterName: name,
        contactInfo: contact,
        note
      });

      confirmation.hidden = false;
      confirmation.innerHTML = `
        <strong>Demo Request Recorded Locally (${escapeHTML(res.record.id)})</strong><br>
        Thank you, ${escapeHTML(name)}. This frontend-only demonstration saved your inquiry preview in your browser&rsquo;s LocalStorage. <strong>No real message was delivered</strong>, and both reports remain active.
      `;
      form.reset();
    });
  }

  global.FindBackRenderer = {
    renderMatchList,
    renderMatchModalContent
  };
})(window);
