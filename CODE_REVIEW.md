# Code Review Summary

I have reviewed the backend code for the Campus Events Management System. Below are my findings and the actions I have taken to improve the code quality and reliability.

## Improvements Implemented

### 1. Fix: Race Condition in Event Registration
**Issue:** The original registration logic checked for event capacity and existing registrations *before* inserting the new registration record. In a high-concurrency environment (e.g., many students trying to register for a popular event at the same time), this could lead to "overselling" the event (more registrations than the maximum allowed participants).

**Fix:**
- Implemented a **database transaction** in `backend/routes/registrations.js`.
- Used `FOR UPDATE` in the event selection query to lock the event row during the transaction. This ensures that no other process can modify the event or read stale data while the current registration is being processed.
- If any check fails (deadline, capacity, etc.), the transaction is rolled back.

### 2. Refactor: Introduction of Constants
**Issue:** The code contained many "magic strings" like `'published'`, `'cancelled'`, `'registered'`, etc. This makes the code harder to maintain and prone to typos.

**Fix:**
- Created `backend/config/constants.js` to define centralized constants for:
  - `EVENT_STATUS`: `PUBLISHED`, `DRAFT`, `CANCELLED`, `COMPLETED`
  - `REGISTRATION_STATUS`: `REGISTERED`, `ATTENDED`, `CANCELLED`
  - `USER_ROLES`: `USER`, `ORGANIZER`, `ADMIN`
- Updated `backend/routes/registrations.js` and `backend/routes/events.js` to use these constants.

### 3. Improvement: Input Validation
**Issue:** Pagination parameters (`page`, `limit`) in `backend/routes/events.js` were used without strict validation. If non-numeric values were passed, it could lead to SQL errors or unexpected behavior.

**Fix:**
- Added explicit parsing and fallback values for `page` (default 1) and `limit` (default 12).
- Ensure that `OFFSET` calculation always uses valid integers.

## Recommendations for Future Improvements

1.  **Unified Error Handling:** Create a centralized error handling middleware to avoid repetitive try-catch blocks and provide consistent error responses.
2.  **Input Validation Middleware:** Use a library like `express-validator` or `zod` to validate request bodies and query parameters systematically across all routes.
3.  **Environment Configuration:** Ensure all configuration (like database limits, JWT expiration) is strictly managed via environment variables.
4.  **Logging:** Replace `console.log` and `console.error` with a proper logging library (like Winston or Pino) for better log management in production.
5.  **Automated Testing:** The current project lacks automated tests. Adding unit and integration tests (using Jest or Mocha) is highly recommended to prevent regressions.
