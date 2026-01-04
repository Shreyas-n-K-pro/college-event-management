# 🔧 Troubleshooting Guide

## Common Issues and Solutions

---

## 🔔 Notification Issues

### Issue: Notifications not being sent

**Symptoms:**
- No notifications appearing in bell icon
- Event reminders not working
- Badge count stays at 0

**Solutions:**

1. **Check if scheduler is running:**
```bash
# Look for this in server logs:
✅ Starting notification scheduler...
✅ Notification scheduler started successfully
```

2. **Verify database has future events:**
```sql
SELECT id, title, date, status 
FROM events 
WHERE date BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 2 HOUR)
AND status = 'published';
```

3. **Check notification table:**
```sql
SELECT * FROM notifications 
WHERE created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)
ORDER BY created_at DESC;
```

4. **Manually trigger scheduler:**
```javascript
// In node REPL or test script:
const scheduler = require('./backend/services/notificationScheduler');
scheduler.checkUpcomingEvents(); // Test immediately
```

5. **Check cron job:**
```javascript
// In notificationScheduler.js
// Change interval for testing:
cron.schedule('*/1 * * * *', ...) // Every 1 minute instead of 5
```

---

### Issue: Notification bell not updating

**Symptoms:**
- Notifications exist in database but not showing
- Badge count not updating

**Solutions:**

1. **Check API response:**
```javascript
// In browser console:
fetch('http://localhost:5000/api/notifications', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('token')
  }
})
.then(r => r.json())
.then(console.log);
```

2. **Check token expiration:**
```javascript
// Verify JWT token is valid
const token = localStorage.getItem('token');
const payload = JSON.parse(atob(token.split('.')[1]));
console.log('Token expires:', new Date(payload.exp * 1000));
```

3. **Check CORS:**
```javascript
// In backend server.js
// Ensure your frontend URL is allowed:
origin: 'http://localhost:3000' // Or your frontend URL
```

---

## 📄 Certificate Issues

### Issue: Certificate download fails with "Please rate the event"

**Expected Behavior:** This is correct - rating is prerequisite

**Solutions:**

1. **Submit rating first:**
```javascript
// POST /api/ratings
{
  "eventId": 123,
  "ratingStars": 5,
  "comment": "Great event!"
}
```

2. **Check if rating exists:**
```sql
SELECT * FROM ratings 
WHERE user_id = YOUR_USER_ID 
AND event_id = YOUR_EVENT_ID;
```

3. **Verify event is completed:**
```sql
SELECT id, title, date, status 
FROM events 
WHERE id = YOUR_EVENT_ID;
-- date should be in the past
```

---

### Issue: Certificate download fails with 404

**Symptoms:**
- Rating submitted but certificate not downloading
- Error: "Registration not found"

**Solutions:**

1. **Check registration exists:**
```sql
SELECT * FROM registrations 
WHERE user_id = YOUR_USER_ID 
AND event_id = YOUR_EVENT_ID 
AND attended = 1;
```

2. **Verify attendance marked:**
```sql
UPDATE registrations 
SET attended = 1 
WHERE id = REGISTRATION_ID;
```

3. **Check file permissions:**
```bash
# Backend directory permissions
chmod 755 uploads/
mkdir -p uploads/certificates
chmod 755 uploads/certificates
```

---

### Issue: Certificate PDF is blank or malformed

**Symptoms:**
- PDF downloads but is empty
- PDF won't open

**Solutions:**

1. **Check PDFKit installation:**
```bash
cd backend
npm install pdfkit --save
```

2. **Verify organizer details:**
```sql
SELECT id, name, club_name 
FROM users 
WHERE id = ORGANIZER_ID;
```

3. **Check server logs:**
```bash
# Look for errors in certificate generation:
tail -f backend/logs/server.log | grep certificate
```

4. **Test PDF generation:**
```javascript
// Test script
const { generateCertificate } = require('./backend/services/certificateService');
generateCertificate(
  { id: 1, organizer_id: 1 },
  { title: 'Test Event', date: new Date() },
  { name: 'Test User' }
).then(console.log).catch(console.error);
```

---

## ⭐ Rating Issues

### Issue: Can't submit rating - "Rating already exists"

**Expected Behavior:** One rating per user per event (by design)

**Solutions:**

1. **Update existing rating instead:**
```javascript
// Check if rating exists first:
GET /api/ratings/event/:eventId/my-rating

// If exists, inform user they can only rate once
// Or implement update functionality
```

2. **Allow rating updates (optional enhancement):**
```javascript
// In ratings route, use INSERT ... ON DUPLICATE KEY UPDATE
INSERT INTO ratings (user_id, event_id, rating_stars, comment)
VALUES (?, ?, ?, ?)
ON DUPLICATE KEY UPDATE 
  rating_stars = VALUES(rating_stars),
  comment = VALUES(comment);
```

---

### Issue: Rating not appearing in display

**Symptoms:**
- Rating submitted successfully
- But not showing in RatingDisplay component

**Solutions:**

1. **Check data in database:**
```sql
SELECT r.*, u.name, u.avatar_url 
FROM ratings r 
JOIN users u ON r.user_id = u.id 
WHERE r.event_id = YOUR_EVENT_ID;
```

2. **Verify API response:**
```javascript
// In browser console:
fetch('http://localhost:5000/api/ratings/event/123')
  .then(r => r.json())
  .then(console.log);
```

3. **Check frontend component:**
```javascript
// In RatingDisplay.jsx
console.log('Ratings:', ratings);
console.log('Summary:', summary);
```

---

## 👥 Collaborator Issues

### Issue: Can't add collaborator - "User not found"

**Symptoms:**
- Email exists but still getting error

**Solutions:**

1. **Verify email in database:**
```sql
SELECT id, email, name FROM users WHERE email = 'user@example.com';
```

2. **Check case sensitivity:**
```sql
SELECT email FROM users WHERE LOWER(email) = LOWER('USER@EXAMPLE.COM');
```

3. **Add user if missing:**
```sql
INSERT INTO users (email, name, role) 
VALUES ('user@example.com', 'User Name', 'user');
```

---

### Issue: Permission changes not taking effect

**Symptoms:**
- Updated permission but user still can't access

**Solutions:**

1. **Clear frontend cache:**
```javascript
// In browser console:
localStorage.clear();
// Then refresh and login again
```

2. **Verify permission in database:**
```sql
SELECT * FROM event_collaborators 
WHERE user_id = USER_ID 
AND event_id = EVENT_ID;
```

3. **Check middleware:**
```javascript
// In eventPermissions.js
// Add debug logs:
console.log('Checking permission:', requiredPermission);
console.log('User permission:', userPermission);
```

4. **Verify enum values:**
```sql
SHOW COLUMNS FROM event_collaborators LIKE 'permission';
-- Should show: view_only, manage_registrations, full_access
```

---

### Issue: Collaborator can't be removed

**Symptoms:**
- Delete fails or returns 404

**Solutions:**

1. **Check if record exists:**
```sql
SELECT * FROM event_collaborators WHERE id = COLLABORATOR_ID;
```

2. **Verify authorization:**
```sql
-- Check if current user is organizer:
SELECT organizer_id FROM events WHERE id = EVENT_ID;
```

3. **Check foreign key constraints:**
```sql
-- Ensure ON DELETE CASCADE is set:
SHOW CREATE TABLE event_collaborators;
```

---

## 📅 Venue Calendar Issues

### Issue: Calendar not showing bookings

**Symptoms:**
- Calendar loads but shows all dates as available
- Bookings exist in database

**Solutions:**

1. **Check booking dates:**
```sql
SELECT id, venue_id, booking_date, start_time, end_time, status 
FROM venue_bookings 
WHERE venue_id = YOUR_VENUE_ID 
AND booking_date >= CURDATE();
```

2. **Verify API response:**
```javascript
fetch('http://localhost:5000/api/venues/1/calendar?month=1&year=2026')
  .then(r => r.json())
  .then(data => console.log(data));
```

3. **Check date format:**
```sql
-- Ensure dates are stored correctly:
SELECT booking_date, DATE_FORMAT(booking_date, '%Y-%m-%d') 
FROM venue_bookings;
```

---

### Issue: Can't book venue - "Conflict detected"

**Expected Behavior:** If time slots overlap

**Solutions:**

1. **Check existing bookings:**
```sql
SELECT * FROM venue_bookings 
WHERE venue_id = YOUR_VENUE_ID 
AND booking_date = 'YYYY-MM-DD' 
AND status != 'cancelled';
```

2. **View conflict details:**
```javascript
// Use conflict check endpoint:
POST /api/venues/check-conflicts
{
  "venue_id": 1,
  "booking_date": "2026-01-15",
  "start_time": "10:00",
  "end_time": "12:00"
}
```

3. **Cancel conflicting booking:**
```sql
UPDATE venue_bookings 
SET status = 'cancelled' 
WHERE id = BOOKING_ID;
```

---

## 🔐 Authentication Issues

### Issue: "Not authorized" errors

**Symptoms:**
- Getting 401 or 403 errors
- Features not accessible

**Solutions:**

1. **Check token validity:**
```javascript
const token = localStorage.getItem('token');
if (!token) {
  console.log('No token found - please login');
}
```

2. **Verify token in requests:**
```javascript
// In browser Network tab:
// Check Authorization header:
Authorization: Bearer eyJhbGciOiJIUzI1...
```

3. **Check user role:**
```sql
SELECT id, email, role FROM users WHERE id = YOUR_USER_ID;
```

4. **Refresh token:**
```javascript
// Re-login to get new token
// Or implement token refresh logic
```

---

## 🗄️ Database Issues

### Issue: Foreign key constraint errors

**Symptoms:**
- "Cannot add or update a child row"
- "Cannot delete or update a parent row"

**Solutions:**

1. **Check foreign key relationships:**
```sql
SELECT 
  TABLE_NAME,
  COLUMN_NAME,
  CONSTRAINT_NAME,
  REFERENCED_TABLE_NAME,
  REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'your_database';
```

2. **Verify referenced records exist:**
```sql
-- Example: Adding rating for non-existent event
SELECT id FROM events WHERE id = YOUR_EVENT_ID;
SELECT id FROM users WHERE id = YOUR_USER_ID;
```

3. **Fix broken references:**
```sql
-- Delete orphaned records:
DELETE FROM ratings WHERE event_id NOT IN (SELECT id FROM events);
```

---

### Issue: Unique constraint violations

**Symptoms:**
- "Duplicate entry" errors
- Can't add collaborator/rating twice

**Solutions:**

1. **Check existing records:**
```sql
SELECT * FROM ratings 
WHERE user_id = USER_ID AND event_id = EVENT_ID;
```

2. **Use UPDATE instead of INSERT:**
```sql
-- Or use ON DUPLICATE KEY UPDATE
INSERT INTO ratings (user_id, event_id, rating_stars)
VALUES (1, 2, 5)
ON DUPLICATE KEY UPDATE rating_stars = 5;
```

---

## 🌐 Network Issues

### Issue: API requests failing

**Symptoms:**
- Network errors in browser console
- CORS errors

**Solutions:**

1. **Check backend is running:**
```bash
curl http://localhost:5000/health
```

2. **Verify frontend API URL:**
```javascript
// In frontend/src/services/api.js
const api = axios.create({
  baseURL: 'http://localhost:5000/api' // Check this matches backend port
});
```

3. **Check CORS configuration:**
```javascript
// In backend/server.js
app.use(cors({
  origin: 'http://localhost:3000', // Frontend URL
  credentials: true
}));
```

4. **Check firewall:**
```bash
# Windows
netsh advfirewall firewall add rule name="Node Backend" dir=in action=allow protocol=TCP localport=5000

# Or temporarily disable firewall for testing
```

---

## 🐛 General Debugging Tips

### Enable Debug Logging

**Backend:**
```javascript
// In server.js or routes
console.log('Debug:', {
  user: req.user,
  params: req.params,
  body: req.body
});
```

**Frontend:**
```javascript
// In components
useEffect(() => {
  console.log('Component state:', { loading, data, error });
}, [loading, data, error]);
```

### Check Browser Console

```javascript
// View all errors:
// 1. Open DevTools (F12)
// 2. Go to Console tab
// 3. Look for red error messages
// 4. Click to expand stack traces
```

### Check Network Requests

```javascript
// In Browser DevTools:
// 1. Network tab
// 2. Look for failed requests (red)
// 3. Click to see request/response details
// 4. Check status code and response body
```

### Database Query Debugging

```sql
-- Enable MySQL query logging:
SET GLOBAL general_log = 'ON';
SET GLOBAL log_output = 'TABLE';

-- View recent queries:
SELECT * FROM mysql.general_log 
ORDER BY event_time DESC 
LIMIT 50;
```

---

## 📞 Still Having Issues?

### Checklist Before Reporting:

- [ ] Checked all relevant console logs
- [ ] Verified database schema is up to date
- [ ] Confirmed all npm packages installed
- [ ] Checked network requests in DevTools
- [ ] Tested with clean browser cache
- [ ] Verified environment variables set
- [ ] Checked file permissions
- [ ] Tested with different browsers
- [ ] Reviewed error messages carefully
- [ ] Checked this troubleshooting guide

### Useful Commands:

```bash
# Check backend logs
cd backend && npm run dev | tee logs/debug.log

# Check database
mysql -u root -p -e "USE database; SHOW TABLES;"

# Test API endpoints
curl -X GET http://localhost:5000/health

# Check running processes
netstat -ano | findstr :5000
```

---

**Remember:** Most issues are due to:
1. Missing database migrations
2. Invalid authentication tokens
3. Incorrect API URLs
4. Missing npm packages

Always start with these four things! 🎯
