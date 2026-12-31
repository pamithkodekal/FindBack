# Lost & Found — Static Community Directory & FindBack Match

A lightweight, accessible, frontend-only Lost & Found website designed for **GitHub Pages** hosting. No backend, no database, no login, and no external APIs.

## Features
- **Editorial Landing Page (`index.html`):** Clear introduction, category previews (People, Pets, Items), and direct **Get Started** navigation.
- **Lost & Found Dashboard (`browse.html`):** Switch between Lost, Found, and **FindBack Match** modes; filter by People, Pets, Items, subcategories, location, date range, and keywords; sort by newest or oldest.
- **FindBack Match (`js/match-engine.js`):** Explainable weighted matching across Category (25%), Description (30%), Location (20%), Colour (10%), and Date Proximity (15%).
- **Listing Details & Lightbox:** Deep-linked detail modals (`?listing=<id>`), full-size photograph lightbox, and frontend-only Report Lost / Found live preview with local photo upload.
- **Browser-Local Demo Storage (`js/match-storage.js`):** Versioned `localStorage` (`lf_demo_reports_v1`, `lf_demo_requests_v1`) that never overwrites sample listings.

## GitHub Pages Deployment
1. Commit all project files (`index.html`, `browse.html`, `404.html`, `.nojekyll`, `css/`, `js/`, `assets/`) to your GitHub repository's `main` branch.
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Your site will be live at `https://<your-username>.github.io/<your-repo-name>/`.
