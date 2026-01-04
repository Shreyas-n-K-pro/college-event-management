# 📜 Certificate Generation System - Complete Guide

## Overview

Professional certificate generation system with:
- ✅ **Beautiful PDF Template** - Custom-designed with gold borders and signatures
- ✅ **Rating Prerequisite** - Must rate event before downloading certificate
- ✅ **Digital Signatures** - Dual signature system (Organizer + Director)
- ✅ **Attendance Verification** - Only attended participants get certificates
- ✅ **Event Completion Check** - Certificates only for completed events
- ✅ **Unique Certificate IDs** - Each certificate has unique tracking ID

---

## 🎨 Certificate Template Features

### Design Elements

```
┌─────────────────────────────────────────────────┐
│  ⭐ Gold Double Border                          │
│  🏛️ Institution Logo/Name                       │
│  📜 Elegant Title ("CERTIFICATE")               │
│  ✨ Decorative Corner Ornaments                 │
│  👤 Participant Name (Large, Bold, Underlined)  │
│  🎯 Event Name (Highlighted)                    │
│  📅 Event Date                                  │
│  ✍️ Dual Signature Section                      │
│  🔢 Certificate ID                              │
│  📆 Issue Date                                  │
│  🔐 Watermark ("VERIFIED")                      │
└─────────────────────────────────────────────────┘
```

### Colors

- **Primary:** #1E3A8A (Dark Blue) - Titles and names
- **Accent:** #FFD700 (Gold) - Borders and decorations
- **Secondary:** #B91C1C (Red) - Event name
- **Text:** #374151 (Gray) - Body text

---

## 🔄 Certificate Generation Workflow

```
User completes event
    ↓
Marks attendance ✓
    ↓
Event completion verified ✓
    ↓
User clicks "Download Certificate"
    ↓
System checks: Has user rated event?
    ├─ NO → Show rating modal (REQUIRED)
    │       ↓
    │   User submits rating (1-5 stars)
    │       ↓
    └─ YES → Generate PDF certificate
            ↓
        Download begins
```

---

## 📋 System Requirements

### Database Tables

**ratings table** (must exist):
```sql
CREATE TABLE IF NOT EXISTS ratings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  event_id INT NOT NULL,
  user_id INT NOT NULL,
  rating_stars INT NOT NULL CHECK (rating_stars BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_event_user (event_id, user_id),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### Backend Dependencies

```json
{
  "pdfkit": "^0.14.0",
  "axios": "^1.6.0"
}
```

---

## 🚀 Testing Guide

### Test Setup Created:

**Event ID:** 10  
**Registration ID:** 6  
**User ID:** 1  
**Event:** "Certificate Test Workshop"  
**Status:** Completed, Attendance Marked ✓

### Option 1: Using Test Page (Easiest)

1. Open `test-certificate.html` in browser
2. Fill in the details:
   - Event ID: **10**
   - User ID: **1**
   - Select 5 stars
   - Add comment (optional)
3. Click **"Submit Rating"**
4. Enter Registration ID: **6**
5. Click **"Download Certificate"**
6. PDF downloads automatically! 🎉

### Option 2: Using API Directly

**Step 1: Submit Rating**
```bash
curl -X POST http://localhost:5000/api/ratings \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": 10,
    "ratingStars": 5,
    "comment": "Excellent workshop!"
  }'
```

**Step 2: Download Certificate**
```bash
curl -O -J http://localhost:5000/api/certificates/6
```

### Option 3: Using SQL + Direct API Call

**Submit rating via SQL:**
```sql
INSERT INTO ratings (event_id, user_id, rating_stars, comment)
VALUES (10, 1, 5, 'Great event!');
```

**Then visit in browser:**
```
http://localhost:5000/api/certificates/6
```

---

## 🔍 Verification Queries

### Check if rating exists:
```sql
SELECT * FROM ratings WHERE event_id = 10 AND user_id = 1;
```

### Check certificate generation status:
```sql
SELECT 
  id, event_id, user_id, attended,
  certificate_generated, certificate_url
FROM registrations WHERE id = 6;
```

### View generated certificates:
```sql
SELECT 
  r.id,
  r.certificate_url,
  r.certificate_generated,
  u.name as participant_name,
  e.title as event_name
FROM registrations r
JOIN users u ON r.user_id = u.id
JOIN events e ON r.event_id = e.id
WHERE r.certificate_generated = 1;
```

---

## 📂 File Locations

### Backend Files:
- **Service:** `backend/services/certificateService.js` (Complete template)
- **Route:** `backend/routes/certificates.js` (Rating prerequisite check)
- **Ratings Route:** `backend/routes/ratings.js` (Rating submission)
- **Output:** `backend/uploads/certificates/` (Generated PDFs)

### Database Files:
- **Test Script:** `backend/database/test-certificate-system.sql`
- **Schema:** Tables in `college_events` database

### Test Files:
- **Test Page:** `test-certificate.html` (Browser-based testing)

---

## 🎯 API Endpoints

### Certificate Endpoints

**Download Certificate:**
```
GET /api/certificates/:registrationId
Headers: Authorization: Bearer <token>

Success Response:
- Status: 200
- Content-Type: application/pdf
- Body: PDF file download

Error Responses:
- 400: Attendance not marked
- 400: Event not completed
- 400: Rating required (requires_rating: true)
- 403: Not authorized
- 404: Registration not found
```

**Regenerate Certificate (Admin/Organizer):**
```
POST /api/certificates/:registrationId/regenerate
Headers: Authorization: Bearer <token>

Response:
{
  "success": true,
  "message": "Certificate regenerated successfully",
  "data": {
    "certificate_url": "/uploads/certificates/CERT-XXX.pdf"
  }
}
```

### Rating Endpoints

**Submit Rating:**
```
POST /api/ratings
Headers: 
  Content-Type: application/json
  Authorization: Bearer <token>

Body:
{
  "eventId": 10,
  "ratingStars": 5,
  "comment": "Optional comment"
}

Response:
{
  "success": true,
  "message": "Rating submitted successfully",
  "data": {
    "rating_id": 1
  }
}
```

**Get Event Ratings:**
```
GET /api/ratings/event/:eventId

Response:
{
  "ratings": [...],
  "summary": {
    "total_ratings": 10,
    "average_rating": 4.5,
    "five_star_count": 6,
    "four_star_count": 3,
    ...
  }
}
```

**Check User's Rating:**
```
GET /api/ratings/event/:eventId/my-rating
Headers: Authorization: Bearer <token>

Response:
{
  "has_rating": true,
  "rating": {
    "id": 1,
    "rating_stars": 5,
    "comment": "Great!",
    "created_at": "2026-01-04..."
  }
}
```

---

## ⚙️ Configuration

### Environment Variables

```env
# File Upload Directory
UPLOAD_DIR=./uploads

# Organization Logo URL (optional)
LOGO_URL=https://your-logo-url.com/logo.png
```

If logo URL is not set or fails to load, the system automatically falls back to text-based header.

---

## 🎨 Customization

### Change Certificate Colors

Edit `backend/services/certificateService.js`:

```javascript
// Gold border color
.strokeColor('#FFD700')

// Dark blue title color
.fillColor('#1E3A8A')

// Red event name color
.fillColor('#B91C1C')
```

### Modify Template Text

```javascript
// Change certificate title
.text('CERTIFICATE', ...)

// Change subtitle
.text('of Achievement', ...)

// Change participation text
.text('for successfully participating...', ...)
```

### Adjust Layout

```javascript
// Certificate size and orientation
new PDFDocument({
  size: 'A4',
  layout: 'landscape', // or 'portrait'
  margins: { top: 40, bottom: 40, left: 40, right: 40 }
})
```

---

## 🐛 Troubleshooting

### Issue: "Rating table doesn't exist"

**Solution:**
```sql
CREATE TABLE IF NOT EXISTS ratings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  event_id INT NOT NULL,
  user_id INT NOT NULL,
  rating_stars INT NOT NULL CHECK (rating_stars BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_event_user (event_id, user_id)
);
```

### Issue: Certificate generation fails

**Check:**
1. UPLOAD_DIR exists: `backend/uploads/certificates/`
2. Directory permissions are writable
3. PDFKit is installed: `npm install pdfkit`

**Create directory manually:**
```bash
mkdir -p backend/uploads/certificates
```

### Issue: "Attendance not marked"

**Fix registration:**
```sql
UPDATE registrations 
SET attended = 1, attendance_marked_at = NOW()
WHERE id = <registration_id>;
```

### Issue: "Event not completed"

**Update event date:**
```sql
UPDATE events 
SET date = DATE_SUB(NOW(), INTERVAL 1 DAY),
    end_date = DATE_SUB(NOW(), INTERVAL 1 DAY),
    status = 'completed'
WHERE id = <event_id>;
```

---

## 📊 Certificate Statistics

### View certificate generation stats:

```sql
SELECT 
  COUNT(*) as total_certificates,
  COUNT(DISTINCT event_id) as events_with_certificates,
  COUNT(DISTINCT user_id) as unique_participants
FROM registrations
WHERE certificate_generated = 1;
```

### Find events needing certificates:

```sql
SELECT 
  e.id,
  e.title,
  e.date,
  COUNT(r.id) as attended_count,
  SUM(r.certificate_generated) as certificates_issued
FROM events e
JOIN registrations r ON e.id = r.event_id
WHERE r.attended = 1 
  AND e.date < NOW()
GROUP BY e.id
HAVING certificates_issued < attended_count;
```

---

## ✅ Success Checklist

- [x] Rating table created
- [x] Certificate service with custom template
- [x] Rating prerequisite implemented
- [x] Attendance verification
- [x] Event completion check
- [x] Dual signature system
- [x] Unique certificate IDs
- [x] Test data created
- [x] Test page created
- [x] API endpoints working
- [x] PDF downloads successfully

---

## 🎉 Next Steps

1. **Customize Design:** Modify colors and layout in `certificateService.js`
2. **Add Logo:** Set `LOGO_URL` in `.env` file
3. **Integrate Frontend:** Add certificate download button to event pages
4. **Add Email:** Send certificate via email after generation
5. **QR Verification:** Add QR code for certificate verification
6. **Templates:** Create multiple certificate templates for different event types

---

## 📞 Support

For issues or questions:
1. Check this documentation
2. Review `test-certificate.html` for working examples
3. Run test SQL script to verify database setup
4. Check backend logs for detailed error messages

---

**Created:** January 4, 2026  
**Version:** 2.0  
**Status:** ✅ Fully Functional
