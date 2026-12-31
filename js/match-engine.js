/* ==========================================================================
   FindBack Match — Explainable Vanilla JS Matching Engine
   Weights:
     Category:               25%
     Description similarity: 30%
     Location similarity:    20%
     Colour:                 10%
     Date proximity:         15%
   Total:                   100%
   ========================================================================== */

(function (global) {
  "use strict";

  const WEIGHTS = {
    category: 25,
    description: 30,
    location: 20,
    colour: 10,
    date: 15
  };

  const STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from",
    "has", "have", "in", "is", "it", "its", "near", "of", "on", "or",
    "that", "the", "this", "to", "was", "were", "with", "found", "lost",
    "report", "reported", "missing", "item", "around", "about"
  ]);

  const KNOWN_COLOURS = [
    "black", "white", "brown", "tan", "beige", "cognac", "grey", "gray",
    "silver", "gold", "golden", "blue", "navy", "red", "green", "yellow",
    "orange", "pink", "purple", "maroon", "cream", "ivory", "charcoal"
  ];

  function normalizeText(value) {
    if (typeof value !== "string") return "";
    return value
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenize(value) {
    const clean = normalizeText(value);
    if (!clean) return [];
    return clean
      .split(" ")
      .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
  }

  function extractColour(report) {
    if (report && typeof report.color === "string" && report.color.trim()) {
      return normalizeText(report.color);
    }
    const combined = normalizeText(
      `${report?.title || ""} ${report?.shortDescription || ""}`
    );
    for (const c of KNOWN_COLOURS) {
      if (combined.split(" ").includes(c)) {
        return c === "gray" ? "grey" : c;
      }
    }
    return "";
  }

  function scoreCategory(a, b) {
    const catA = normalizeText(a.category);
    const catB = normalizeText(b.category);
    const subA = normalizeText(a.subcategory);
    const subB = normalizeText(b.subcategory);

    if (!catA || !catB || catA !== catB) {
      return {
        earned: 0,
        status: "No match",
        detail: "Different primary categories"
      };
    }

    if (subA && subB && subA === subB) {
      return {
        earned: WEIGHTS.category,
        status: "Strong match",
        detail: `Both in ${a.category} · ${a.subcategory}`
      };
    }

    if (!subA || !subB) {
      return {
        earned: 18,
        status: "Category match",
        detail: `Same primary category (${a.category}); subcategory missing on one report`
      };
    }

    return {
      earned: 15,
      status: "Partial match",
      detail: `Same category (${a.category}), different subcategories (${a.subcategory} vs ${b.subcategory})`
    };
  }

  function scoreDescription(a, b) {
    const tokensA = new Set(tokenize(`${a.title || ""} ${a.shortDescription || ""}`));
    const tokensB = new Set(tokenize(`${b.title || ""} ${b.shortDescription || ""}`));

    if (tokensA.size === 0 || tokensB.size === 0) {
      return {
        earned: 0,
        status: "Insufficient data",
        detail: "Description missing on one or both reports"
      };
    }

    let exactMatches = 0;
    let partialMatches = 0;

    tokensA.forEach((ta) => {
      if (tokensB.has(ta)) {
        exactMatches += 1;
      } else {
        for (const tb of tokensB) {
          if (ta.length >= 4 && tb.length >= 4 && (ta.startsWith(tb) || tb.startsWith(ta))) {
            partialMatches += 0.6;
            break;
          }
        }
      }
    });

    const effectiveMatches = exactMatches + partialMatches;
    const minSize = Math.min(tokensA.size, tokensB.size);
    const unionSize = new Set([...tokensA, ...tokensB]).size;

    const overlapRatio = minSize > 0 ? Math.min(1, effectiveMatches / minSize) : 0;
    const jaccardRatio = unionSize > 0 ? Math.min(1, effectiveMatches / unionSize) : 0;
    const blended = overlapRatio * 0.65 + jaccardRatio * 0.35;
    const earned = Math.round(blended * WEIGHTS.description);

    let status = "Low similarity";
    if (earned >= 22) status = "High keyword similarity";
    else if (earned >= 12) status = "Moderate keyword similarity";
    else if (earned === 0) status = "No shared keywords";

    const detail =
      exactMatches > 0
        ? `${exactMatches} shared keyword${exactMatches === 1 ? "" : "s"} across title & description`
        : partialMatches > 0
          ? "Partial keyword stem overlap"
          : "No overlapping descriptive terms";

    return { earned, status, detail };
  }

  function scoreLocation(a, b) {
    const normA = normalizeText(a.location || "");
    const normB = normalizeText(b.location || "");
    const locA = tokenize(a.location || "");
    const locB = tokenize(b.location || "");

    if (locA.length === 0 || locB.length === 0) {
      return {
        earned: 0,
        status: "Location missing",
        detail: "Location not provided on one or both reports"
      };
    }

    if (normA === normB) {
      return {
        earned: WEIGHTS.location,
        status: "Exact location",
        detail: `Both reported at ${a.location}`
      };
    }

    const setA = new Set(locA);
    const setB = new Set(locB);
    let shared = 0;
    setA.forEach((t) => {
      if (setB.has(t)) shared += 1;
    });

    if (shared === 0) {
      return {
        earned: 0,
        status: "Different locations",
        detail: `No shared location terms (${a.location} vs ${b.location})`
      };
    }

    const minSize = Math.min(setA.size, setB.size);
    const unionSize = new Set([...setA, ...setB]).size;
    const overlapRatio = shared / minSize;
    const jaccardRatio = shared / unionSize;

    // Blend overlap and Jaccard so a broad city name ("Pune") vs specific street ("Koregaon Park, Pune")
    // scores as same city/area rather than an exact location match.
    const blended = overlapRatio * 0.35 + jaccardRatio * 0.65;
    let earned = Math.round(Math.min(1, blended) * WEIGHTS.location);

    // Reserve full 20/20 for exact normalized match
    if (earned >= WEIGHTS.location) {
      earned = WEIGHTS.location - 1;
    }

    let status = "Weak location overlap";
    if (earned >= 12) status = "Nearby location";
    else if (earned >= 7) status = "Same city or general area";

    const detail = `${shared} shared location term${shared === 1 ? "" : "s"} (${a.location} vs ${b.location})`;

    return { earned, status, detail };
  }

  function scoreColour(a, b) {
    const colA = extractColour(a);
    const colB = extractColour(b);

    if (!colA || !colB) {
      return {
        earned: 0,
        status: "Not specified",
        detail: "Colour not specified on one or both reports"
      };
    }

    if (colA === colB || colA.includes(colB) || colB.includes(colA)) {
      return {
        earned: WEIGHTS.colour,
        status: "Exact match",
        detail: `Both described as ${colA}`
      };
    }

    return {
      earned: 0,
      status: "Different colours",
      detail: `Reported as ${colA} vs ${colB}`
    };
  }

  function scoreDate(a, b) {
    if (!a.date || !b.date) {
      return {
        earned: 0,
        status: "Date missing",
        detail: "Date missing on one or both reports"
      };
    }

    const dA = new Date(a.date + "T00:00:00");
    const dB = new Date(b.date + "T00:00:00");
    if (Number.isNaN(dA.getTime()) || Number.isNaN(dB.getTime())) {
      return {
        earned: 0,
        status: "Invalid date",
        detail: "Unable to compare dates"
      };
    }

    const diffDays = Math.abs(Math.round((dA - dB) / (1000 * 60 * 60 * 24)));

    if (diffDays <= 1) {
      return {
        earned: WEIGHTS.date,
        status: "Reported on a nearby date",
        detail: diffDays === 0 ? "Same day" : "1 day apart"
      };
    }
    if (diffDays <= 3) {
      return {
        earned: 12,
        status: "Within 3 days",
        detail: `${diffDays} days apart`
      };
    }
    if (diffDays <= 7) {
      return {
        earned: 8,
        status: "Within a week",
        detail: `${diffDays} days apart`
      };
    }
    if (diffDays <= 14) {
      return {
        earned: 4,
        status: "Within 2 weeks",
        detail: `${diffDays} days apart`
      };
    }

    return {
      earned: 1,
      status: "Distant dates",
      detail: `${diffDays} days apart`
    };
  }

  function getConfidence(score) {
    if (score >= 75) return "High";
    if (score >= 50) return "Moderate";
    return "Low";
  }

  /**
   * Calculate explainable similarity between one Lost report and one Found report.
   * Returns null if reports cannot/should not be compared.
   */
  function evaluatePair(reportA, reportB) {
    if (!reportA || !reportB) return null;
    if (reportA.id && reportB.id && reportA.id === reportB.id) return null;
    if (reportA.recovered === true || reportB.recovered === true) return null;

    const statusA = normalizeText(reportA.status);
    const statusB = normalizeText(reportB.status);
    if (statusA === statusB) return null;
    if (
      !(
        (statusA === "lost" && statusB === "found") ||
        (statusA === "found" && statusB === "lost")
      )
    ) {
      return null;
    }

    const lostReport = statusA === "lost" ? reportA : reportB;
    const foundReport = statusA === "found" ? reportA : reportB;

    const catResult = scoreCategory(lostReport, foundReport);
    // Avoid matching unrelated categories
    if (catResult.earned === 0) {
      return null;
    }

    const descResult = scoreDescription(lostReport, foundReport);
    const locResult = scoreLocation(lostReport, foundReport);
    const colResult = scoreColour(lostReport, foundReport);
    const dateResult = scoreDate(lostReport, foundReport);

    const totalScore = Math.max(
      0,
      Math.min(
        100,
        catResult.earned +
          descResult.earned +
          locResult.earned +
          colResult.earned +
          dateResult.earned
      )
    );

    return {
      id: `${lostReport.id}__${foundReport.id}`,
      lostReport,
      foundReport,
      score: totalScore,
      confidence: getConfidence(totalScore),
      breakdown: [
        {
          key: "category",
          label: "Category",
          weight: WEIGHTS.category,
          earned: catResult.earned,
          status: catResult.status,
          detail: catResult.detail
        },
        {
          key: "description",
          label: "Description",
          weight: WEIGHTS.description,
          earned: descResult.earned,
          status: descResult.status,
          detail: descResult.detail
        },
        {
          key: "location",
          label: "Location",
          weight: WEIGHTS.location,
          earned: locResult.earned,
          status: locResult.status,
          detail: locResult.detail
        },
        {
          key: "colour",
          label: "Colour",
          weight: WEIGHTS.colour,
          earned: colResult.earned,
          status: colResult.status,
          detail: colResult.detail
        },
        {
          key: "date",
          label: "Date",
          weight: WEIGHTS.date,
          earned: dateResult.earned,
          status: dateResult.status,
          detail: dateResult.detail
        }
      ]
    };
  }

  /**
   * Find all potential Lost <-> Found matches above minScore, sorted highest to lowest.
   */
  function findMatches(allListings, options = {}) {
    if (!Array.isArray(allListings) || allListings.length === 0) return [];

    const minScore = typeof options.minScore === "number" ? options.minScore : 35;
    const categoryFilter = options.category && options.category !== "all"
      ? normalizeText(options.category)
      : null;

    const lostList = allListings.filter(
      (r) =>
        r &&
        normalizeText(r.status) === "lost" &&
        r.recovered !== true &&
        (!categoryFilter || normalizeText(r.category) === categoryFilter)
    );

    const foundList = allListings.filter(
      (r) =>
        r &&
        normalizeText(r.status) === "found" &&
        r.recovered !== true &&
        (!categoryFilter || normalizeText(r.category) === categoryFilter)
    );

    const seenPairs = new Set();
    const matches = [];

    for (const lost of lostList) {
      for (const found of foundList) {
        const pairKey = `${lost.id}::${found.id}`;
        if (seenPairs.has(pairKey)) continue;
        seenPairs.add(pairKey);

        const result = evaluatePair(lost, found);
        if (result && result.score >= minScore) {
          matches.push(result);
        }
      }
    }

    matches.sort((a, b) => b.score - a.score);
    return matches;
  }

  global.FindBackMatch = {
    WEIGHTS,
    evaluatePair,
    findMatches,
    extractColour
  };
})(typeof window !== "undefined" ? window : globalThis);
