
# FindBack — Static Community Lost & Found + FindBack Match

**Helping lost things find their way back.**

A lightweight, accessible, community-driven Lost & Found platform designed to help people reconnect with lost belongings, missing pets, and people through structured listings and explainable matching.

## Problem Statement

Lost and found information is often scattered across WhatsApp groups, social media platforms, physical notice boards, and institutional portals.

This creates several challenges:

- Fragmented and unorganized reporting.
- Difficulty discovering relevant lost or found listings.
- No systematic way to compare lost and found reports.
- Time-consuming manual searches.
- Privacy and safety risks when sharing personal information.
- Limited accessibility due to complicated platforms and registration requirements.

There is a need for a simple, accessible platform that centralizes reporting and helps communities identify potential matches efficiently.

## Proposed Solution

FindBack provides a centralized digital directory where users can browse, create, and compare Lost and Found reports.

Its explainable matching engine compares reports using multiple attributes, including category, description, location, colour, and date proximity.

The current implementation is entirely frontend-based and requires no backend, database, authentication, or external APIs.

## Screenshots

### FindBack Match — Desktop
![FindBack Match Desktop](./assets/screenshots/findback-match-desktop.png)

### Mobile Directory View
![FindBack Mobile View](./assets/screenshots/browse-mobile.png)

### Why FindBack Matters
![Why FindBack Matters](./assets/screenshots/landing-comparison.png)

## Key Features

### 1. Editorial Landing Page
- Platform introduction.
- People, Pets, and Items categories.
- How It Works section.
- Comparison highlighting the benefits of a lightweight directory.

### 2. Lost & Found Dashboard
- Switch between Lost, Found, and FindBack Match.
- Category and subcategory filtering.
- Keyword search.
- Date range filtering.
- Newest and oldest sorting.
- Support for 10 Indian cities:
  Bengaluru, Pune, Mumbai, Delhi, Bhopal, Indore, Nashik, Vijayapura, Hubballi, and Latur.

### 3. Direct Report Management
- Add Lost and Found reports.
- Live report preview.
- Local photo preview.
- Remove user-created reports.
- Browser-based persistence using LocalStorage.

Storage key: `lf_demo_reports_v1`

### 4. Listing Details
- Deep-linked listing modals using `?listing=<id>`.
- Full-size photograph viewing.
- Potential matching report shortcuts.

## FindBack Match — Explainable Scoring

Implemented in `js/match-engine.js`.

The matching engine compares active Lost reports against Found reports using five weighted attributes.

| Attribute | Weight | Scoring Method |
|---|---:|---|
| Category | 25% | Exact category and subcategory or partial category match |
| Description Similarity | 30% | Normalized keyword and prefix overlap |
| Location Similarity | 20% | Exact location, shared landmarks, or city overlap |
| Colour | 10% | Matching colour information |
| Date Proximity | 15% | Date-based scoring with gradual decay |

**Maximum matching score: 100 points.**

Each potential match includes:
- Overall matching score.
- Attribute-wise score breakdown.
- Visual progress bars.
- Side-by-side comparison.
- Transparent matching explanations.

### Recovery Request Demonstration

A frontend-only demonstration illustrates how users could request recovery of a potentially matching item.

No actual message is delivered in the current implementation.

## System Architecture

```text
             USER
               |
               v
        FindBack Interface
               |
       +-------+-------+
       |               |
       v               v
   Landing Page    Browse Dashboard
                       |
               +-------+-------+
               |       |       |
               v       v       v
              Lost   Found   Filters
               |       |
               +---+---+
                   |
                   v
             Match Engine
                   |
          +--------+--------+
          |                 |
          v                 v
       Scoring          Explanation
          |                 |
          +--------+--------+
                   |
                   v
              Match Results

             LocalStorage
                   |
              Demo Reports
```

## Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Semantic structure |
| CSS3 | Styling and responsive design |
| JavaScript | Application logic |
| LocalStorage | Browser-local persistence |
| GitHub Pages | Static hosting |
| Node.js | Running matching tests |

## Privacy & Safety

- Never publish Aadhaar, PAN, passport, or banking details.
- Avoid sharing private home addresses and personal contact information.
- Public previews automatically mask phone and email patterns.
- Prefer safe, public locations for handovers.
- Use official Lost & Found desks whenever possible.

**Important:** LocalStorage reports remain within the individual browser and are not automatically shared with other users.

## Testing

Run the matching engine test suite:

```bash
node tests/match-engine.test.js
```

The project includes 10 edge-case tests for `FindBackMatch`.

## Current Limitations

| Feature | Current Status |
|---|---|
| Report management | Browser LocalStorage |
| Cross-device synchronization | Not available |
| Authentication | Not available |
| Real-time notifications | Not available |
| Centralized database | Not available |
| Recovery communication | Demonstration only |
| AI image recognition | Not implemented |
| Centralized moderation | Not available |

## Future Scope & Integrations

### Phase 1 — Frontend Improvements
- Enhanced mobile responsiveness.
- Improved accessibility.
- Advanced filtering.
- Report status management.
- Better matching explanations.

### Phase 2 — Backend Integration
Potential technologies:
- Supabase with PostgreSQL.
- Firebase.
- Node.js and Express.
- MongoDB.

Expected capabilities:
- Centralized report storage.
- Shared reports across devices.
- Secure report management.
- Persistent user data.

### Phase 3 — Authentication & Communication
- Email or verified mobile authentication.
- User profiles.
- Secure recovery requests.
- In-app notifications.
- Recovery status tracking.

### Phase 4 — Intelligent Matching
- Natural language processing.
- Semantic description similarity.
- Image similarity detection.
- Geographical distance calculations.
- Duplicate report detection.
- Machine-learning-assisted recommendations.

### Phase 5 — Community Integration
- College and university Lost & Found portals.
- Railway and bus station integration.
- Shopping malls and public venues.
- Animal shelters and rescue organizations.
- QR-code-based item identification.
- Verified institutional reporting.

## GitHub Pages Deployment

1. Push all project files to the `main` branch.
2. Open repository Settings.
3. Navigate to Pages.
4. Select Deploy from a branch.
5. Select `main`.
6. Select `/ (root)`.
7. Click Save.

Your website will be available at:

```text
https://<username>.github.io/<repository-name>/
```

## Project Structure

```text
FindBack/
├── index.html
├── browse.html
├── 404.html
├── README.md
├── .nojekyll
├── css/
│   └── styles.css
├── js/
│   ├── match-engine.js
│   └── ...
├── assets/
│   └── screenshots/
│       ├── findback-match-desktop.png
│       ├── browse-mobile.png
│       └── landing-comparison.png
└── tests/
    └── match-engine.test.js
```

## Contribution Guidelines

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test the application.
5. Commit and push your changes.
6. Open a Pull Request.

```bash
git clone https://github.com/<username>/FindBack.git
cd FindBack
git switch -c feature/your-feature
git add .
git commit -m "Add: your feature"
git push origin feature/your-feature
```

## License

This project is licensed under the MIT License.

See the `LICENSE` file for details.

---

**FindBack — Helping lost things find their way back.**
