# BigQuery Release Pulse

**BigQuery Release Pulse** is a modern, premium web application built with a **Python Flask** backend and a **Vanilla HTML, JavaScript, and CSS** frontend. It fetches the official Google Cloud BigQuery Release Notes RSS/Atom feed, parses and splits the daily release updates into individual cards, and enables you to share them directly or in a compiled format on Twitter.

---

## 🌟 Key Features

*   **Server-Side XML proxy:** Fetches Google's XML Atom feed dynamically via the backend to prevent CORS (Cross-Origin Resource Sharing) browser blocks.
*   **Sub-Update DOM Splitting:** Parses day-grouped entries and separates them into discrete cards (e.g. dividing features and issues) using a client-side `DOMParser`.
*   **Filtering & Text Search:** Instantly filter updates by type (Features, Issues, Deprecations, or Others) and search keywords in real-time.
*   **Single & Multi-Select Tweeting:**
    *   **Single Share:** Quick share button on individual cards with smart text truncation.
    *   **Multi-Select:** Checkboxes to select multiple updates, sliding up a bottom drawer to compile a formatted tweet thread.
*   **Interactive Modal Composer:** Preview your tweet, edit the text, and validate character limits (with accurate 23-character URL counting) before opening the Twitter Web Intent window.
*   **Sleek Glassmorphic UI:** Features custom moving background gradients (aurora blobs), CSS glass panels, glowing tags, responsive grid layout, and dynamic refresh spinner animations.

---

## 📂 Project Structure

```
agy-cli-projects/
├── app.py                 # Flask server, Atom feed proxy & XML parser
├── templates/
│   └── index.html         # Frontend layout, modals, and drawers
├── static/
│   ├── app.js             # Client controller, feed splitting, state, tweet intent
│   └── style.css          # Design system, glassmorphism, floating aurora animation
├── .gitignore             # Git exclusion rules
└── README.md              # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites
Make sure you have **Python 3** installed on your system.

### 1. Clone & Setup
If you haven't initialized or downloaded the repository:
```bash
git clone https://github.com/fouaouri/fouaouri-event-talks-app.git
cd fouaouri-event-talks-app
```

### 2. Install Flask
Make sure Flask is installed in your python environment:
```bash
pip install Flask
```

### 3. Run the Development Server
Run the Flask server script:
```bash
python app.py
```

*Note: The application is configured to run on port **`5001`** by default (e.g. `http://localhost:5001/`) to avoid conflict with macOS's AirPlay Receiver which binds to port `5000`.*

---

## 🔄 How the Flow Works
1. **Request:** The browser requests `GET /api/release-notes` from the Flask backend.
2. **Fetch:** Flask proxies the request to retrieve the Atom XML feed from Google Cloud.
3. **Parse & Serialize:** Flask parses the XML tree using the standard library `xml.etree.ElementTree` and sends JSON back to the client.
4. **Splitting:** The client's `app.js` runs a `DOMParser` to split the day's notes by `<h3>` headings.
5. **Render:** The UI builds card items with responsive checkboxes, category tags, and click-to-tweet functions.
