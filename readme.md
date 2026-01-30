# Live 2-Way Sync Between Google Sheets and MySQL

This project implements a **production-style, real-time, bidirectional data synchronization system** between **Google Sheets** and **MySQL**.

Edits made in Google Sheets are immediately reflected in MySQL, and changes in MySQL are propagated back to Google Sheets, with **conflict-safe versioning** and **loop prevention**.

---

## Features

-  **Live 2-Way Sync**
  - Google Sheet → MySQL (event-driven)
  - MySQL → Google Sheet (poll-based)

- **Version-Based Conflict Resolution**
  - Each row maintains a `_version` field
  - Only newer updates overwrite older data

-  **Stable Row Identity**
  - Uses UUID-based `_row_id` instead of row numbers
  - Safe against row reordering, inserts, and deletes

-  **Loop Prevention**
  - System columns are ignored in edit triggers
  - Prevents infinite update cycles

-  **Multi-user Safe**
  - Handles concurrent edits deterministically

- **Secure by Design**
  - Secrets managed via environment variables
  - Credentials excluded from version control

---

## Architecture Overview

Google Sheet
│
│ (Installable Apps Script Trigger)
▼
Node.js Backend (Express)
│
│ (MySQL Queries)
▼
MySQL Database
▲
│ (Background Poller)

### Key Components
- **Google Apps Script**: Captures real-time edits
- **Node.js (Express)**: Sync API & orchestration
- **MySQL**: Persistent data storage
- **ngrok**: HTTPS tunneling for local development


---

## 🔁 Data Flow

### Google Sheet → MySQL
1. User edits a business column (`name`, `email`)
2. Installable Apps Script trigger fires
3. Script increments `_version` and timestamp
4. Data is sent to backend over HTTPS
5. Backend updates MySQL if version is newer

### MySQL → Google Sheet
1. Background poller runs periodically
2. Detects new/updated DB rows
3. Syncs changes back to Google Sheet

---

## Edge Cases & Nuances Handled

1. **Infinite Loop Prevention**
   - System columns (`_row_id`, `_version`, `_last_modified_at`) are ignored in triggers

2. **Concurrent Edits**
   - Version-based conflict resolution ensures deterministic updates

3. **Schema Drift**
   - Headers are read dynamically from the sheet
   - Column order changes do not break sync

4. **Row Reordering**
   - Stable `_row_id` ensures correct mapping

5. **Partial / Invalid Edits**
   - Rows without `_row_id` are safely ignored

6. **Network Boundary Handling**
   - Uses HTTPS (ngrok) since Apps Script cannot access localhost

7. **Trigger Reliability**
   - Uses installable triggers instead of simple triggers

8. **Security**
   - Secrets excluded from Git
   - Service account credentials not committed

---

##  Setup Instructions (High Level)

> Detailed setup steps are omitted for brevity in this submission.
> The project is intended to be run locally using:
>
> - Node.js
> - MySQL
> - Google Apps Script
> - ngrok (for development/demo)

---

## Demo

The demo video shows:
- Live edit in Google Sheet updating MySQL
- Insert/update in MySQL reflecting in Google Sheet
- Version increments and conflict handling
- Multi-user safe behavior

---

## Scalability Considerations

- Replace polling with CDC (Change Data Capture)
- Use message queues (Kafka / PubSub) for large-scale sync
- Deploy backend to cloud with a stable domain
- Introduce soft deletes for full delete propagation

---

## Notes

- `node_modules/`, `.env`, and Google credentials are intentionally excluded from version control
- ngrok is used only for development/demo purposes

---

## Author

**Thanya Shettigar**

---

## Status

✔ Functional  
✔ Production-oriented  
✔ Ready for evaluation
