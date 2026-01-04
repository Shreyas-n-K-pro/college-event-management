# 🚀 Quick Reference Card - Event Management System Features

## 1️⃣ Venue Availability Display

### Usage:
```jsx
import VenueCalendar from './components/venues/VenueCalendar';

<VenueCalendar
  venueId={venueId}
  onSelectSlot={(slot) => console.log(slot)}
/>
```

### API:
```javascript
GET /api/venues/:id/calendar?month=1&year=2026
```

---

## 2️⃣ Certificate with Rating

### Usage:
```jsx
import CertificateDownload from './components/certificates/CertificateDownload';

<CertificateDownload
  registrationId={regId}
  eventId={eventId}
  eventName="Event Name"
  onSuccess={() => alert('Downloaded!')}
/>
```

### API:
```javascript
GET  /api/certificates/:registrationId  // Downloads PDF
POST /api/ratings                        // Submit rating
GET  /api/ratings/event/:eventId/my-rating
```

### Flow:
1. User clicks download
2. Check if rated → If no, show rating modal
3. Submit rating (1-5 stars + optional comment)
4. Download certificate PDF

---

## 3️⃣ Rating System

### Rating Modal:
```jsx
import RatingModal from './components/ratings/RatingModal';

const [showModal, setShowModal] = useState(false);

<RatingModal
  isOpen={showModal}
  onClose={() => setShowModal(false)}
  eventName="Event Name"
  onSubmit={async ({ rating, comment }) => {
    await api.post('/ratings', {
      eventId: id,
      ratingStars: rating,
      comment
    });
  }}
/>
```

### Rating Display:
```jsx
import RatingDisplay from './components/ratings/RatingDisplay';

<RatingDisplay eventId={eventId} showComments={true} />
```

---

## 4️⃣ Notification Center

### Usage:
```jsx
import NotificationCenter from './components/notifications/NotificationCenter';

// Add to navbar/header:
<NotificationCenter />
```

### Features:
- Bell icon with badge counter
- Auto-refresh every 30s
- Mark as read/unread
- Delete notifications
- Filter all/unread

### API:
```javascript
GET    /api/notifications               // Get user's notifications
PUT    /api/notifications/:id/read      // Mark as read
PUT    /api/notifications/read-all      // Mark all read
DELETE /api/notifications/:id           // Delete
```

### Notification Types:
- `event_reminder` - 1 hour before event
- `registration_confirmation` - On registration
- `event_cancelled` - Event cancelled
- `new_event` - New event published
- `general` - Custom notifications

---

## 5️⃣ Collaborator Management

### Usage:
```jsx
import CollaboratorManagement from './components/collaborators/CollaboratorManagement';

<CollaboratorManagement
  eventId={eventId}
  isOrganizer={isOrganizer}
/>
```

### Permission Levels:
- **view_only**: Read-only access
- **manage_registrations**: Can manage registrations + view
- **full_access**: Complete control

### API:
```javascript
GET    /api/collaborators/event/:eventId    // Get collaborators
POST   /api/collaborators                   // Add collaborator
PUT    /api/collaborators/:id               // Update permission
DELETE /api/collaborators/:id               // Remove
GET    /api/collaborators/my-events         // My collaborative events
```

---

## 📦 Installation

```bash
# Backend
cd backend
npm install node-cron

# Database
mysql -u root -p database < backend/database/schema-v2.sql
mysql -u root -p database < backend/database/add-new-tables.sql

# Start
npm run dev
```

---

## 🔐 Permission Checking

```javascript
// Backend middleware
const { requireEventPermission } = require('../middleware/eventPermissions');

router.put('/events/:id',
  authenticate,
  requireEventPermission('full_access'),
  async (req, res) => {
    // Only full_access collaborators can edit
  }
);

// Permission levels (hierarchical):
// view_only → Can view
// manage_registrations → Can view + manage registrations
// full_access → Can do everything
```

---

## 🎨 Component Props

### VenueCalendar
```typescript
{
  venueId: number;
  onSelectSlot?: (slot: SlotInfo) => void;
}
```

### CertificateDownload
```typescript
{
  registrationId: number;
  eventId: number;
  eventName: string;
  onSuccess?: () => void;
}
```

### RatingModal
```typescript
{
  isOpen: boolean;
  onClose: () => void;
  eventName: string;
  onSubmit: (data: { rating: number; comment: string }) => Promise<void>;
  existingRating?: Rating;
}
```

### RatingDisplay
```typescript
{
  eventId: number;
  showComments?: boolean;
}
```

### CollaboratorManagement
```typescript
{
  eventId: number;
  isOrganizer: boolean;
}
```

---

## 🗄️ Database Tables

### ratings
```sql
(user_id, event_id, rating_stars, comment)
UNIQUE(user_id, event_id)
```

### notifications
```sql
(user_id, event_id, type, title, message, is_read, action_url)
```

### event_collaborators
```sql
(event_id, user_id, permission, added_by)
UNIQUE(event_id, user_id)
permission: 'view_only' | 'manage_registrations' | 'full_access'
```

---

## ⚡ Quick Commands

```bash
# View notification logs
tail -f backend/logs/notifications.log

# Test scheduler
node -e "require('./backend/services/notificationScheduler').start()"

# Check database
mysql -u root -p -e "USE database; 
  SELECT * FROM notifications WHERE is_read=0;
  SELECT * FROM ratings LIMIT 10;
  SELECT * FROM event_collaborators;"
```

---

## 🐛 Common Issues

### Notifications not sending?
```javascript
// Check scheduler is running (server.js)
const notificationScheduler = require('./services/notificationScheduler');
notificationScheduler.start();

// Check events exist with upcoming dates
SELECT * FROM events WHERE date BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 2 HOUR);
```

### Certificates not downloading?
```javascript
// Check requirements:
// 1. Event must be completed
// 2. User must have attended
// 3. User must have rated
SELECT * FROM registrations WHERE attended = 1;
SELECT * FROM ratings WHERE user_id = X AND event_id = Y;
```

### Permission denied?
```javascript
// Check collaborator exists
SELECT * FROM event_collaborators WHERE user_id = X AND event_id = Y;

// Check permission level
// Ensure frontend passes correct permission to backend
```

---

## 📱 API Response Examples

### Rating Summary:
```json
{
  "summary": {
    "total_ratings": 42,
    "average_rating": 4.5,
    "five_star_count": 25,
    "four_star_count": 10,
    "three_star_count": 5,
    "two_star_count": 2,
    "one_star_count": 0
  },
  "ratings": [...]
}
```

### Notification:
```json
{
  "id": 123,
  "type": "event_reminder",
  "title": "Event Reminder: Tech Workshop",
  "message": "Your event starts in 1 hour!",
  "is_read": false,
  "action_url": "/events/45",
  "created_at": "2026-01-04T14:00:00Z"
}
```

---

## ✅ Testing Checklist

```
□ Create event starting in 1 hour
□ Wait for notification (check every 5 min)
□ Add collaborator by email
□ Change collaborator permission
□ Complete event and mark attendance
□ Try download certificate (should ask for rating)
□ Submit 5-star rating
□ Download certificate successfully
□ Check PDF has signature
□ View ratings on event page
□ Test notification bell
□ Test mark as read
```

---

## 🎯 Production Deployment

1. Set environment variables:
```bash
DB_HOST=your-db-host
DB_USER=your-db-user
DB_PASSWORD=your-password
DB_NAME=your-database
UPLOAD_DIR=/path/to/uploads
LOGO_URL=https://your-logo-url.com/logo.png
```

2. Ensure uploads directory exists:
```bash
mkdir -p uploads/certificates
chmod 755 uploads/certificates
```

3. Configure cron properly for production:
```javascript
// For production, consider adjusting interval
cron.schedule('*/5 * * * *', ...) // Every 5 minutes
cron.schedule('*/1 * * * *', ...) // Every 1 minute (more frequent)
```

---

## 🔗 Useful Links

- **Rating Modal**: `frontend/src/components/ratings/RatingModal.jsx`
- **Certificate Service**: `backend/services/certificateService.js`
- **Notification Scheduler**: `backend/services/notificationScheduler.js`
- **Permission Middleware**: `backend/middleware/eventPermissions.js`
- **Collaborator Routes**: `backend/routes/collaborators.js`

---

**Save this file for quick reference! 📌**
