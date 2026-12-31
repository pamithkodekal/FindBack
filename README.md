# FindBack — Static Community Lost & Found + FindBack Match

A lightweight, accessible, frontend-only Lost & Found platform designed for **GitHub Pages** hosting. No backend, no database, no login, and no external APIs.

---

## Screenshots

### FindBack Match (Desktop)
![FindBack Match Desktop](./assets/screenshots/findback-match-desktop.png)

### Mobile Directory View (375px)
![FindBack Mobile View](./assets/screenshots/browse-mobile.png)

### Why FindBack Matters
![Why FindBack Matters](./assets/screenshots/landing-comparison.png)

---

## Key Features

- **Editorial Landing Page (`index.html`):** Clear introduction, category previews (**People**, **Pets**, **Items**), **How It Works**, and a comparison showing why a static, instant-loading directory is faster and easier than slow, login-gated legacy portals.
- **Lost & Found Dashboard (`browse.html`):** Switch between **Lost**, **Found**, and **FindBack Match**; filter by category, subcategory, **10 major Indian cities** (`Bengaluru`, `Pune`, `Mumbai`, `Delhi`, `Bhopal`, `Indore`, `Nashik`, `Vijayapura`, `Hubballi`, `Latur`), date range, and keywords; sort by newest or oldest.
- **Direct Add & Remove Items:** Users can add Lost or Found items (with live report preview and local photo preview) directly to their browser's `localStorage` (`lf_demo_reports_v1`) and remove them anytime without modifying sample data.
- **Listing Details & Photo Lightbox:** Deep-linked detail modals (`?listing=<id>`) with full-size photograph zoom and a direct shortcut to potential matches.

---

## FindBack Match — Explainable Scoring

`js/match-engine.js` compares active **Lost** reports against **Found** reports using five transparent weights:

| Attribute | Weight | How It Scores |
|---|---:|---|
| Category | 25% | Exact category + subcategory = 25/25; same category only = 15–18/25; unrelated categories excluded |
| Description similarity | 30% | Normalized keyword & prefix overlap across title and description |
| Location similarity | 20% | Exact match = 20/20; nearby shared landmarks = 12–19/20; broad city overlap = 7–11/20 |
| Colour | 10% | Exact/matched colour = 10/10; missing or conflicting = 0/10 |
| Date proximity | 15% | 0–1 days = 15/15; decays gracefully over 3, 7, 14+ days |

Every match includes a **Side-by-Side Match Explanation** table, progress bars, and a frontend-only **Recovery Request Demonstration** (never pretends a real message was delivered).

---

## Privacy & Safety Guidance

- **No sensitive IDs:** Never post Aadhaar, PAN, passport, bank details, home addresses, or private phone numbers in public descriptions.
- **People & Pets safeguards:** Public previews automatically mask phone/email patterns.
- **Safe handovers:** Meet only in well-lit public places or hand over found items to official station/venue lost-and-found desks.
- **Browser-local storage:** User-added demo reports are stored only in your browser's `localStorage` and are not broadcast to other users.

---

## Testing

Run the 10-case edge-case test suite for `FindBackMatch`:

```bash
node tests/match-engine.test.js
```

---

## GitHub Pages Deployment

1. Commit all project files (`index.html`, `browse.html`, `404.html`, `.nojekyll`, `README.md`, `css/`, `js/`, `assets/`, `tests/`) to your `main` branch.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Your site will be live at `https://<your-username>.github.io/<your-repo-name>/`.
