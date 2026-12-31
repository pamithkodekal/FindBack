/* ==========================================================================
   FindBack Match — Comprehensive Edge-Case Test Suite
   Run with: node tests/match-engine.test.js
   ========================================================================== */

const assert = require("assert");
global.window = global;
require("../js/match-engine.js");
require("../js/data.js");

const { evaluatePair, findMatches, WEIGHTS } = global.window.FindBackMatch;

function sumBreakdown(match) {
  return match.breakdown.reduce((acc, item) => acc + item.earned, 0);
}

// 1. Exact matching item
{
  const m = evaluatePair(
    { id: "a", status: "lost", category: "items", subcategory: "Wallet", title: "Black Leather Wallet", color: "Black", location: "Pune Railway Station", date: "2026-12-30", shortDescription: "Black leather bifold wallet with metro pass" },
    { id: "b", status: "found", category: "items", subcategory: "Wallet", title: "Black Leather Wallet", color: "Black", location: "Pune Railway Station", date: "2026-12-30", shortDescription: "Black leather bifold wallet with metro pass" }
  );
  assert.strictEqual(m.score, 100);
  assert.strictEqual(sumBreakdown(m), m.score);
  assert.strictEqual(m.confidence, "High");
}

// 2. Broad city vs specific street should NOT be "Exact location" (20/20)
{
  const m = evaluatePair(
    { id: "a", status: "lost", category: "items", subcategory: "Wallet", title: "Black Wallet", color: "Black", location: "Pune", date: "2026-12-30", shortDescription: "Black wallet" },
    { id: "b", status: "found", category: "items", subcategory: "Wallet", title: "Black Wallet", color: "Black", location: "Koregaon Park, Lane 5, Pune", date: "2026-12-30", shortDescription: "Black wallet" }
  );
  const loc = m.breakdown.find((x) => x.key === "location");
  assert(loc.earned < WEIGHTS.location, `Expected < 20 for broad city vs street, got ${loc.earned}`);
  assert.strictEqual(loc.status, "Same city or general area");
}

// 3. Nearby location (shared landmark + city)
{
  const m = evaluatePair(
    { id: "a", status: "lost", category: "items", subcategory: "Wallet", title: "Black Leather Wallet", color: "Black", location: "Pune Railway Station, Concourse", date: "2026-12-30", shortDescription: "Black leather wallet" },
    { id: "b", status: "found", category: "items", subcategory: "Wallet", title: "Black Wallet", color: "Black", location: "Pune Railway Station, North Exit", date: "2026-12-31", shortDescription: "Black leather wallet" }
  );
  const loc = m.breakdown.find((x) => x.key === "location");
  assert(loc.earned >= 12 && loc.earned < 20, `Expected 12..19, got ${loc.earned}`);
  assert.strictEqual(loc.status, "Nearby location");
}

// 4. Different locations
{
  const m = evaluatePair(
    { id: "a", status: "lost", category: "items", subcategory: "Wallet", title: "Black Wallet", location: "Pune", shortDescription: "Wallet" },
    { id: "b", status: "found", category: "items", subcategory: "Wallet", title: "Black Wallet", location: "Bengaluru", shortDescription: "Wallet" }
  );
  const loc = m.breakdown.find((x) => x.key === "location");
  assert.strictEqual(loc.earned, 0);
  assert.strictEqual(loc.status, "Different locations");
}

// 5. Missing optional fields (no color, no date, no location)
{
  const m = evaluatePair(
    { id: "a", status: "lost", category: "items", subcategory: "Keys", title: "House Keys", shortDescription: "Three keys" },
    { id: "b", status: "found", category: "items", subcategory: "Keys", title: "House Keys", shortDescription: "Three keys" }
  );
  assert.strictEqual(m.breakdown.find((x) => x.key === "location").earned, 0);
  assert.strictEqual(m.breakdown.find((x) => x.key === "colour").earned, 0);
  assert.strictEqual(m.breakdown.find((x) => x.key === "date").earned, 0);
  assert.strictEqual(sumBreakdown(m), m.score);
}

// 6. Stop-word-only description & invalid date
{
  const m = evaluatePair(
    { id: "a", status: "lost", category: "items", subcategory: "Other", title: "Lost", date: "not-a-date", shortDescription: "the a an in on" },
    { id: "b", status: "found", category: "items", subcategory: "Other", title: "Found", date: "2026-12-30", shortDescription: "the a an" }
  );
  assert.strictEqual(m.breakdown.find((x) => x.key === "description").earned, 0);
  assert.strictEqual(m.breakdown.find((x) => x.key === "date").earned, 0);
}

// 7. Conflicting colours
{
  const m = evaluatePair(
    { id: "a", status: "lost", category: "items", subcategory: "Wallet", title: "Wallet", color: "Black", shortDescription: "Leather wallet" },
    { id: "b", status: "found", category: "items", subcategory: "Wallet", title: "Wallet", color: "Brown", shortDescription: "Leather wallet" }
  );
  const col = m.breakdown.find((x) => x.key === "colour");
  assert.strictEqual(col.earned, 0);
  assert.strictEqual(col.status, "Different colours");
}

// 8. Unrelated categories never match
{
  const m = evaluatePair(
    { id: "a", status: "lost", category: "pets", subcategory: "Dogs", title: "Golden Dog", location: "Pune", shortDescription: "Dog" },
    { id: "b", status: "found", category: "items", subcategory: "Wallet", title: "Golden Wallet", location: "Pune", shortDescription: "Wallet" }
  );
  assert.strictEqual(m, null);
}

// 9. Recovered, same-ID, same-status, and null inputs excluded
{
  assert.strictEqual(evaluatePair(null, {}), null);
  assert.strictEqual(evaluatePair({ id: "1", status: "lost", category: "items" }, { id: "1", status: "found", category: "items" }), null);
  assert.strictEqual(evaluatePair({ id: "1", status: "lost", category: "items" }, { id: "2", status: "lost", category: "items" }), null);
  assert.strictEqual(evaluatePair({ id: "1", status: "lost", category: "items", recovered: true }, { id: "2", status: "found", category: "items" }), null);
}

// 10. Ranking order & empty input
{
  assert.deepStrictEqual(findMatches([]), []);
  assert.deepStrictEqual(findMatches(null), []);
  const matches = findMatches(global.window.LF_LISTINGS, { minScore: 35 });
  assert(matches.length >= 3, "Expected >= 3 matches in Pune sample data");
  for (let i = 1; i < matches.length; i++) {
    assert(matches[i - 1].score >= matches[i].score, "Matches must be sorted descending");
  }
}

console.log("ALL 10 EDGE-CASE FINDBACK MATCH TESTS PASSED");
