<div align="center">

# SaveLinks

### Your personal hub for saving, organizing, and checking important web links.

A MERN-stack link management application that keeps useful URLs organized, searchable, and easy to revisit.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel)](https://savelinks-3trcg0pe4-krishnapanjawani785-gmailcoms-projects.vercel.app/)
[![Repository](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github)](https://github.com/krishna808041/SaveLinks)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)

</div>

---

## Overview

SaveLinks is a web application designed to provide one place to store and manage frequently used links such as job portals, documentation, spreadsheets, learning resources, tools, and research pages.

Instead of leaving useful URLs scattered across browser tabs and bookmarks, users can save them with titles, categories, descriptions, notes, and tags. The application also provides duplicate-link warnings, on-demand URL health checks, search and filtering, and usage tracking.

The frontend is deployed on **Vercel**, the backend is deployed on **Render**, and link records are stored in **MongoDB**.

## Live Application

**Frontend:** [Open SaveLinks](https://savelinks-3trcg0pe4-krishnapanjawani785-gmailcoms-projects.vercel.app/)

**Source Code:** [GitHub – SaveLinks](https://github.com/krishna808041/SaveLinks)

---

## Screenshots

### Dashboard with saved links

![SaveLinks dashboard showing saved links, link health, categories, and actions](assets/savelinks-dashboard-populated.png)

### Dashboard empty state

![SaveLinks dashboard empty state with search and filtering controls](assets/savelinks-dashboard-empty.png)

---

## Features

| Feature | Description |
|---|---|
| Link management | Add, edit, and delete saved links. |
| Search | Search saved links by title, URL, and tags. |
| Categories | Organize links into categories such as social, tools, travel, office, finance, education, and more. |
| Duplicate detection | Identify exact and partial matches before saving a link. |
| URL health checks | Check supported web URLs and classify them as `LIVE`, `DEAD`, or `BLOCKED`. |
| Bulk health check | Check the health of the links currently visible in the application. |
| Pin links | Mark important links as pinned and filter to pinned links. |
| Usage tracking | Track how many times a saved link has been opened and when it was last opened. |
| Sorting | Sort links by newest, pinned, most used, recently opened, or health status. |
| Link metadata | Retrieve page title, description, and favicon information when available. |
| Copy links | Copy a saved URL to the clipboard. |
| Theme switch | Switch between the available light and dark interface themes. |
| Dashboard summary | View total, live, dead/blocked, and pinned link counts. |

---

## Technology Stack

### Frontend
- **React.js** – UI development.
- **Vite** – Frontend development server and production build.
- **JavaScript** – Application logic.
- **CSS** – Styling and responsive interface.
- **Fetch API** – Communication with the backend.

### Backend
- **Node.js** – JavaScript runtime.
- **Express.js** – REST API and request handling.
- **Mongoose** – MongoDB object modelling.
- **Axios** – HTTP requests for URL health checks and metadata retrieval.
- **Cheerio** – Parsing page metadata such as title, description, and favicon.
- **Morgan** – HTTP request logging.
- **CORS** – Cross-origin request configuration.
- **dotenv** – Environment variable management.

### Database and Deployment
- **MongoDB** – Persistent storage for saved link records.
- **Vercel** – Frontend deployment.
- **Render** – Backend deployment.

---

## Application Architecture

SaveLinks follows a simple client-server architecture:

```text
                 ┌───────────────────────────┐
                 │       React Frontend      │
                 │       (Vite / Vercel)     │
                 └─────────────┬─────────────┘
                               │
                         HTTP / REST API
                               │
                 ┌─────────────▼─────────────┐
                 │      Express Backend      │
                 │       (Node.js/Render)    │
                 │                           │
                 │  Routes · Validation      │
                 │  Duplicate Detection      │
                 │  URL Health Checks        │
                 │  Metadata Extraction      │
                 └─────────────┬─────────────┘
                               │
                           Mongoose
                               │
                 ┌─────────────▼─────────────┐
                 │          MongoDB          │
                 │       Link Records       │
                 └───────────────────────────┘
```

### Request flow

1. The user interacts with the React frontend.
2. The frontend sends HTTP requests to the Express REST API.
3. The backend processes the request and performs the required operation.
4. Mongoose reads or updates the link records in MongoDB when database access is required.
5. The backend returns a JSON response to the frontend.
6. The frontend updates the displayed data based on the response.

### Project structure

```text
savelinks-mern/
├── client/
│   ├── src/
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── models/
│   │   │   └── Link.js
│   │   ├── routes/
│   │   │   └── links.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── assets/
│   ├── savelinks-dashboard-empty.png
│   └── savelinks-dashboard-populated.png
│
└── README.md
```

---

## Data Model

The application uses a Mongoose `Link` model. A saved link record can contain:

- `title` – Display title of the saved link.
- `rawLink` – Original URL or link value.
- `normalizedKey` – Normalized value used for duplicate matching.
- `category` – Selected link category.
- `description` – Link description.
- `note` – Personal note associated with the link.
- `tags` – Array of tags.
- `favicon` – Website favicon URL, when available.
- `isPinned` – Whether the link is pinned.
- `clickCount` – Number of times the link has been opened through the application.
- `lastOpenedAt` – Most recent open timestamp.
- `healthStatus` – `LIVE`, `DEAD`, `BLOCKED`, or `UNCHECKED`.
- `statusCode` – HTTP status code when available.
- `lastCheckedAt` – Most recent health-check timestamp.

Mongoose timestamps are also enabled for created and updated records.

---

## REST API Overview

The backend exposes the following endpoints under `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Check backend service health. |
| `GET` | `/links` | Retrieve links, with optional search, category, pinned, health, and sort filters. |
| `POST` | `/links` | Create a saved link. |
| `PATCH` | `/links/:id` | Update a saved link. |
| `DELETE` | `/links/:id` | Delete a saved link. |
| `GET` | `/links/duplicates` | Find exact and partial duplicate matches. |
| `POST` | `/links/preview` | Check a URL and retrieve available page metadata. |
| `PATCH` | `/links/:id/open` | Update link usage count and last-opened time. |
| `POST` | `/links/:id/check` | Check the health of one saved link. |
| `POST` | `/links/check-visible` | Check the health of the supplied visible link IDs. |

### Query parameters for `GET /links`

| Parameter | Purpose |
|---|---|
| `search` | Searches title, URL, and tags. |
| `category` | Filters by category. |
| `pinned=true` | Returns pinned links. |
| `healthStatus` | Filters by health status. |
| `sort` | Supports `pinned`, `mostUsed`, `recentlyOpened`, and `health`; newest is the default. |

---

## Installation and Local Setup

### Prerequisites

Make sure the following are installed:

- Node.js and npm
- MongoDB connection string (MongoDB Atlas or a reachable MongoDB instance)
- Git

### 1. Clone the repository

```bash
git clone https://github.com/krishna808041/SaveLinks.git
cd SaveLinks
```

If the application files are inside the `savelinks-mern` directory, move into it:

```bash
cd savelinks-mern
```

### 2. Configure the backend

Open a terminal in the project directory:

```bash
cd server
npm install
```

Create a `.env` file in the `server` directory using `.env.example` as a reference:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
CLIENT_ORIGIN=http://localhost:5173
REQUEST_TIMEOUT_MS=5000
```

Replace `your_mongodb_connection_string` with your own MongoDB connection string. Do not commit real credentials or `.env` files to GitHub.

Start the backend:

```bash
npm run dev
```

The backend starts on port `5000` by default.

### 3. Configure the frontend

Open another terminal from the project directory:

```bash
cd client
npm install
```

Create a `.env` file in the `client` directory:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Open the local URL displayed by Vite in your terminal (usually `http://localhost:5173`).

### 4. Create a production frontend build

From the `client` directory, run:

```bash
npm run build
```

The production build is generated in the `client/dist` directory.

---

## Environment Variables

### Backend (`server/.env`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Port used by the Express server. | `5000` |
| `MONGODB_URI` | MongoDB connection string. | `mongodb+srv://...` |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS. | `http://localhost:5173` |
| `REQUEST_TIMEOUT_MS` | Timeout used for external URL checks and metadata requests. | `5000` |

### Frontend (`client/.env`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL of the backend API, including `/api`. | `http://localhost:5000/api` |

Use your own values for local development. Keep secrets private and never add actual credentials to the repository.

---

## Testing and Verification

The following application workflows were manually tested during development:

- Adding, editing, and deleting saved links.
- Searching and filtering saved links.
- Checking whether a URL is live.
- Verifying that link records are saved and persisted in MongoDB.
- Checking frontend availability and rendering through the deployed application.
- Reviewing browser console output and backend server logs while verifying application behaviour.
- Checking API request activity through backend logs.
- Verifying database operations using MongoDB Compass.

**Testing approach:** Manual functional testing. No automated test suite is documented in this repository.

---

## Code0 AI Development Tool Usage

The **Code0 VS Code extension** was used during development, as required by the technical assessment.

Extension: [Code0 – Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=frigga.code0)

The following activities describe how Code0 assisted during development and how the resulting changes were independently checked.

| Development activity | How Code0 was used | Independent verification |
|---|---|---|
| React UI error fixing | Assisted in identifying and resolving issues in the React user interface. | Opened the deployed frontend, checked that the application rendered correctly, and reviewed the browser console. |
| React component development and improvement | Assisted in creating and improving React components and their implementation. | Checked the relevant UI interactions and confirmed that existing features continued to work. |
| REST API and backend error fixing | Assisted in investigating and fixing REST API and backend-related errors. | Reviewed backend server logs and checked API request behaviour through the application. |
| MongoDB model-related implementation | Used Code0 to help understand and work with information related to the MongoDB/Mongoose model. | Verified saved records and database operations using MongoDB Compass. |
| Code modularity and performance improvements | Used Code0 while making code more modular and improving implementation performance. | Rechecked application features, frontend rendering, browser console output, backend logs, API requests, and database operations. |

Code0 was used as a development aid. Its suggestions and changes were checked against the running application, server logs, browser console, and MongoDB Compass.

---

## Known Limitations

- URL health checks are based on HTTP requests. Some websites may restrict automated requests, so a `BLOCKED` result does not necessarily mean the website is unavailable to a user in a browser.
- Only `http://` and `https://` links are checked. Other link formats are retained with the `UNCHECKED` status.
- Metadata extraction depends on the target website making the relevant page metadata accessible.
- The repository does not include an automated test suite; the listed verification was performed manually.
- The current implementation does not include user authentication or separate per-user link collections.

---

## Future Improvements

Potential enhancements for future versions include:

- Automated unit and API integration tests.
- User authentication and individual link collections.
- More advanced duplicate matching.
- Additional link organization and export options.

---

## Author

**Krishna Panjawani**

- GitHub: [@krishna808041](https://github.com/krishna808041)
- Project Repository: [SaveLinks](https://github.com/krishna808041/SaveLinks)
- Live Application: [SaveLinks – Vercel](https://savelinks-3trcg0pe4-krishnapanjawani785-gmailcoms-projects.vercel.app/)

---

<div align="center">

**SaveLinks — Keep your important links organized and accessible.**

</div>
