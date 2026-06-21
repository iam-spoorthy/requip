# Project Learnings, Pain Points, and Best Practices

This document outlines the architectural best practices, core learnings, and development challenges resolved during the implementation of this User Management System.

---

## 1. Implemented Best Practices

### Backend (Functional & Non-Functional)
1. **Layered Software Architecture**: Separation of concerns into Config, Models, Controllers, Middlewares, Routes, and Services. This prevents code tangling and ensures clear responsibility layers.
2. **Schema & Input Validation (Zod + Mongoose)**:
   - **Fail-Fast**: Zod validates all incoming requests at the middleware layer before touching database queries.
   - **Double-Safe**: Mongoose schemas enforce unique database constraints (`email`, `Aadhaar`, `PAN`) and types.
3. **Database Performance**:
   - Unique indices on unique fields for fast search lookup.
   - Compound index / individual index on `name`, `status`, and `isDeleted` to optimize paginated queries.
4. **Soft Delete vs Hard Delete**:
   - Soft delete (`isDeleted: true`) prevents accidental loss of historical records and facilitates tracking or auditing.
   - Separate API endpoints like `restoreUser` to easily undo deletions.
5. **Centralized Error Handling**:
   - Express error-handling middleware intercepts errors (e.g. duplicate key code `11000`, CastError, ValidationError) and converts them into standardized JSON formats with appropriate HTTP status codes (e.g. `400 Bad Request`, `409 Conflict`, `404 Not Found`).
6. **Security Hardening**:
   - **Helmet**: Secures the application by setting various HTTP headers.
   - **CORS**: Handles cross-origin requests securely.
   - **Express-Rate-Limit**: Prevents brute-force or denial-of-service (DDoS) requests by rate-limiting calls (max 100 requests per 15 minutes per IP).

### Frontend (User Experience & Usability)
1. **Responsive Glassmorphism Styling**: Uses clean HSL color systems, backdrop filters, smooth hover animations, and subtle gradients for a premium visual aesthetic.
2. **Interactive Form States**:
   - High tap-targets (minimum 48px) matching accessibility standards.
   - CSS `:user-invalid` pseudo-class for real-time validation styling after user focus shifts.
   - One-click copy helper ("Same as Current Address") to improve user speed.
3. **State Management & Toast Alerts**:
   - Clear state routing for page counts, query limits, search terms, and deletion filters.
   - Temporary toast banners for instant success/error feedback.
4. **Accessible Semantics**:
   - Use of native form inputs with correct `type` properties (`email`, `tel`, `date`).
   - Visually hidden labels for screen readers.

---

## 2. Technical Learnings

1. **Zod Validation Integration**:
   - How to parse dates (`DateOfBirth`) and clean alphanumeric inputs (like automatically converting `PAN` to uppercase) inside the Zod schema before it reaches the controller.
2. **Mongoose Soft-Delete Pattern**:
   - Realized that query-level middleware (`pre('find')`) can sometimes cause magic behaviors that interfere with specific administrative queries (e.g., retrieving "only deleted" records). Doing explicit manual filtering (`isDeleted: false` by default in the controller query object) is more transparent and easier to test.
3. **Vitest / Jest in Monorepos**:
   - How to set up an isolated test runner using `supertest` along with `mongodb-memory-server`. This guarantees tests run with zero external dependencies and do not modify the local developer database.

---

## 3. Pain Points Encountered & Resolved

### Pain Point 1: Mongoose Duplicate Error Details
- **Issue**: By default, Mongoose returns code `11000` when a unique constraint is violated, but the error message is raw and exposes internal database fields.
- **Resolution**: Implemented parsing logic inside the global error handler middleware (`errorHandler.js`). We extract the key that caused the violation (e.g., `PAN`) and transform it into a user-friendly error response (`"User with this PAN already exists"`).

### Pain Point 2: Date Formatting on Frontend Edit
- **Issue**: Standard HTML date inputs (`<input type="date" />`) require date formats in exactly `YYYY-MM-DD`. However, MongoDB saves dates in ISO format (`1990-08-15T00:00:00.000Z`).
- **Resolution**: Added formatting conversion when loading the editing user (`DateOfBirth.split('T')[0]`) to ensure the form loads the pre-existing date correctly.

### Pain Point 3: Development Port Clashes
- **Issue**: When starting frontend Vite and backend servers simultaneously on standard ports, Vite occasionally ran into port conflicts if other services were active.
- **Resolution**: Configured Vite's dev server to automatically fall back to the next available port and proxy requests dynamically, preventing CORS blocks.
