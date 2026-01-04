# System Architecture & Feature Flow Diagrams

## 🏗️ Overall System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        EVENT MANAGEMENT SYSTEM                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  Frontend (React)                     Backend (Express + MySQL)     │
│  ┌─────────────────┐                 ┌──────────────────────┐      │
│  │                 │   HTTPS/REST    │                      │      │
│  │  React App      │◄───────────────►│  Express Server      │      │
│  │  + Components   │                 │  + Middleware        │      │
│  │  + Services     │                 │  + Routes            │      │
│  └────────┬────────┘                 └──────────┬───────────┘      │
│           │                                     │                   │
│           │                                     │                   │
│  ┌────────▼────────┐                 ┌──────────▼───────────┐      │
│  │  New Features   │                 │   New Features       │      │
│  ├─────────────────┤                 ├──────────────────────┤      │
│  │ • RatingModal   │                 │ • Certificate        │      │
│  │ • RatingDisplay │                 │ • Notification       │      │
│  │ • Certificate   │                 │   Scheduler          │      │
│  │ • Notification  │                 │ • Event Permission   │      │
│  │   Center        │                 │   Middleware         │      │
│  │ • Collaborator  │                 │ • Ratings API        │      │
│  │   Management    │                 │ • Collaborators API  │      │
│  │ • VenueCalendar │                 │ • Venues API         │      │
│  └─────────────────┘                 └──────────────────────┘      │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 🎫 Certificate Generation Flow

```
User Action: Click "Download Certificate"
                    │
                    ▼
        ┌───────────────────────┐
        │  Check Prerequisites  │
        └───────────┬───────────┘
                    │
         ┌──────────┴──────────┐
         │                     │
         ▼                     ▼
    ✅ Attended?         ✅ Event Completed?
         │                     │
         │                     │
         └──────────┬──────────┘
                    ▼
            ┌───────────────┐
            │ Check Rating  │
            └───────┬───────┘
                    │
         ┌──────────┴──────────┐
         │                     │
         ▼                     ▼
    ❌ Not Rated          ✅ Already Rated
         │                     │
         ▼                     ▼
  ┌─────────────┐      ┌─────────────────┐
  │ Show Rating │      │ Generate & Send │
  │   Modal     │      │   Certificate   │
  └──────┬──────┘      └─────────────────┘
         │                     ▲
         ▼                     │
  ┌─────────────┐             │
  │ User Rates  │             │
  │  (1-5 ⭐)   │             │
  └──────┬──────┘             │
         │                    │
         ▼                    │
  ┌─────────────┐             │
  │ Save Rating │             │
  │ to Database │             │
  └──────┬──────┘             │
         │                    │
         └────────────────────┘

Certificate PDF Contains:
┌────────────────────────────┐
│      [Organization Logo]    │
│                            │
│  Certificate of            │
│    Participation           │
│  ─────────────────         │
│                            │
│    [Participant Name]      │
│                            │
│  Successfully participated │
│         in                 │
│    [Event Name]            │
│                            │
│  Date: [Event Date]        │
│                            │
│  Certificate ID: CERT-XXX  │
│                            │
│  _______________           │
│  [Organizer Name]          │
│  Event Organizer           │
│  [Club Name]              │
│                            │
│  Issued: [Current Date]    │
└────────────────────────────┘
```

---

## 🔔 Notification System Flow

```
Server Startup
      │
      ▼
┌─────────────────────┐
│ Initialize          │
│ Notification        │
│ Scheduler           │
└──────────┬──────────┘
           │
           ▼
     ┌─────────────┐
     │  Cron Job   │
     │ (Every 5min)│
     └──────┬──────┘
            │
            ▼
┌───────────────────────┐
│ Check Events Starting │
│   in 1-2 Hours       │
└──────────┬────────────┘
           │
           ▼
    ┌──────────────┐
    │ Events Found?│
    └───┬──────┬───┘
        │      │
     NO │      │ YES
        │      │
        ▼      ▼
     [END] ┌──────────────────┐
           │ Get All          │
           │ Registered Users │
           └────────┬─────────┘
                    │
                    ▼
           ┌────────────────────┐
           │ Create Notification│
           │ for Each User      │
           └────────┬───────────┘
                    │
                    ▼
           ┌────────────────────┐
           │ Save to Database   │
           └────────┬───────────┘
                    │
                    ▼
           ┌────────────────────┐
           │ User Notification  │
           │ Bell Badge Updates │
           └────────────────────┘

Frontend Auto-Refresh:
┌─────────────────────┐
│  Every 30 Seconds   │
│  Poll for New       │
│  Notifications      │
└──────────┬──────────┘
           │
           ▼
    ┌──────────────┐
    │ Update Badge │
    │   Counter    │
    └──────────────┘
```

---

## 👥 Collaborator Permission Hierarchy

```
┌────────────────────────────────────────────────────────┐
│                    Permission Levels                    │
├────────────────────────────────────────────────────────┤
│                                                         │
│  Level 1: VIEW ONLY                                    │
│  ┌──────────────────────────────────────────┐         │
│  │ ✓ View event details                      │         │
│  │ ✓ View registrations list                 │         │
│  │ ✓ View reports and analytics              │         │
│  │ ✗ Cannot edit anything                    │         │
│  │ ✗ Cannot delete anything                  │         │
│  └──────────────────────────────────────────┘         │
│                     │                                   │
│                     ▼                                   │
│  Level 2: MANAGE REGISTRATIONS                         │
│  ┌──────────────────────────────────────────┐         │
│  │ ✓ All View Only permissions               │         │
│  │ ✓ Approve/Reject registrations            │         │
│  │ ✓ Mark attendance (check-ins)             │         │
│  │ ✓ View attendee details                   │         │
│  │ ✓ Export registration lists               │         │
│  │ ✗ Cannot edit event details               │         │
│  │ ✗ Cannot delete events                    │         │
│  └──────────────────────────────────────────┘         │
│                     │                                   │
│                     ▼                                   │
│  Level 3: FULL ACCESS                                  │
│  ┌──────────────────────────────────────────┐         │
│  │ ✓ All Manage Registration permissions     │         │
│  │ ✓ Create new events                       │         │
│  │ ✓ Edit all event details                  │         │
│  │ ✓ Delete events                            │         │
│  │ ✓ Add/Remove other collaborators          │         │
│  │ ✓ Upload media                             │         │
│  │ ✓ Complete control                        │         │
│  └──────────────────────────────────────────┘         │
│                                                         │
│  ORGANIZER (Owner)                                     │
│  ┌──────────────────────────────────────────┐         │
│  │ ✓ All Full Access permissions             │         │
│  │ ✓ Cannot be removed                       │         │
│  │ ✓ Transfer ownership (future)             │         │
│  └──────────────────────────────────────────┘         │
└────────────────────────────────────────────────────────┘

Permission Check Flow:
┌────────────────┐
│  User Action   │
└───────┬────────┘
        │
        ▼
┌──────────────────┐
│ Is User Owner?   │
└───┬──────────┬───┘
    │          │
 YES│          │NO
    │          │
    ▼          ▼
 [ALLOW]  ┌─────────────────┐
          │ Is Collaborator? │
          └────┬────────┬────┘
               │        │
            YES│        │NO
               │        │
               ▼        ▼
          ┌────────┐ [DENY]
          │ Check  │
          │ Level  │
          └───┬────┘
              │
      ┌───────┴───────┐
      │               │
      ▼               ▼
 Sufficient?    Insufficient?
      │               │
   [ALLOW]         [DENY]
```

---

## ⭐ Rating System Flow

```
Event Lifecycle:
┌──────────────┐
│ Event Active │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│Event Complete│
└──────┬───────┘
       │
       ▼
┌──────────────────┐
│ Attendance Marked│
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ User Can Rate    │
└──────┬───────────┘
       │
       ▼
┌──────────────────────┐
│  Rating Submitted    │
│  ┌────────────────┐  │
│  │ ⭐⭐⭐⭐⭐     │  │
│  │ (1-5 Stars)   │  │
│  │ + Comment     │  │
│  └────────────────┘  │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Stored in Database   │
│ UNIQUE per user/event│
└──────┬───────────────┘
       │
       ├──────────────────┐
       │                  │
       ▼                  ▼
┌─────────────┐  ┌────────────────┐
│ Certificate │  │ Rating Display │
│ Unlocked    │  │ on Event Page  │
└─────────────┘  └────────────────┘

Rating Statistics:
┌────────────────────────┐
│  Rating Summary        │
├────────────────────────┤
│  ★★★★★ (25) ███████   │
│  ★★★★☆ (10) ███       │
│  ★★★☆☆ (5)  █         │
│  ★★☆☆☆ (2)  ▌         │
│  ★☆☆☆☆ (0)            │
├────────────────────────┤
│  Average: 4.5 ⭐       │
│  Total: 42 ratings     │
└────────────────────────┘
```

---

## 📅 Venue Calendar System

```
Venue Booking Timeline:
┌────────────────────────────────────────────────────┐
│              January 2026 Calendar                 │
├────────────────────────────────────────────────────┤
│  Sun  Mon  Tue  Wed  Thu  Fri  Sat                │
│                  1🟢  2🟡  3🔴  4🟢               │
│   5🟢  6🟢  7🔴  8🟡  9🟢 10🟢 11🟢              │
│  12🟢 13🟡 14🔴 15🟢 16🟢 17🟡 18🔴              │
│  ...                                               │
└────────────────────────────────────────────────────┘

Color Coding:
🟢 Green   = Fully Available (0 bookings)
🟡 Yellow  = Partially Booked (1-2 bookings)
🔴 Red     = Fully Booked (3+ bookings)

Click on Date → Shows:
┌────────────────────────────────┐
│  January 15, 2026              │
├────────────────────────────────┤
│  Bookings:                     │
│  ┌──────────────────────────┐ │
│  │ 09:00 - 12:00           │ │
│  │ "Tech Workshop"         │ │
│  │ Status: Confirmed       │ │
│  └──────────────────────────┘ │
│  ┌──────────────────────────┐ │
│  │ 14:00 - 17:00           │ │
│  │ "Team Meeting"          │ │
│  │ Status: Pending         │ │
│  └──────────────────────────┘ │
│                                │
│  Available Slots:              │
│  • Evening (17:00 - 20:00)    │
└────────────────────────────────┘
```

---

## 🔄 Complete User Journey: Attending Event → Certificate

```
Step 1: Discovery
   User browses events → Sees event details → Views ratings

Step 2: Registration
   User registers → Receives confirmation notification

Step 3: Event Reminder
   1 hour before → Notification bell badge increases

Step 4: Event Day
   User attends → Organizer marks attendance

Step 5: Event Completion
   Event completes → "Download Certificate" button appears

Step 6: Rating Request
   User clicks download → Rating modal appears (if not rated)

Step 7: Rating Submission
   User rates 1-5 ⭐ + optional comment → Submits

Step 8: Certificate Generation
   Backend generates PDF with signature → Downloads to user

Step 9: Certificate Storage
   PDF saved to uploads/certificates/ → URL stored in database

Complete Flow:
Browse → Register → Get Notified → Attend → Rate → Download Certificate
  ↓         ↓          ↓            ↓        ↓           ↓
[Home]  [Confirm]  [Bell🔔]   [Check-in] [⭐⭐⭐⭐⭐] [📄 PDF]
```

---

## 🗄️ Database Relationships

```
users
  │
  ├─── events (organizer_id)
  │      │
  │      ├─── registrations (event_id)
  │      │      │
  │      │      └─── ratings (event_id, user_id)
  │      │
  │      ├─── event_collaborators (event_id, user_id)
  │      │      └─── permission: view_only | manage_registrations | full_access
  │      │
  │      └─── notifications (event_id, user_id)
  │
  ├─── venue_bookings (booked_by, venue_id)
  │
  └─── activity_logs (user_id, entity_id)

Key Constraints:
• ratings: UNIQUE(user_id, event_id) - One rating per user per event
• event_collaborators: UNIQUE(event_id, user_id) - One role per user per event
• registrations: UNIQUE(user_id, event_id) - One registration per user per event
```

---

## 🚀 Deployment Architecture

```
┌────────────────────────────────────────────────────────┐
│                    Production Server                    │
├────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐         ┌─────────────────┐         │
│  │   Nginx      │────────►│  Express Server │         │
│  │  (Reverse    │         │  (Port 5000)    │         │
│  │   Proxy)     │         │                 │         │
│  └──────────────┘         └────────┬────────┘         │
│        ▲                           │                   │
│        │                           ▼                   │
│  ┌─────┴────────┐         ┌─────────────────┐         │
│  │   Clients    │         │  MySQL Database │         │
│  │  (Frontend)  │         │  (Port 3306)    │         │
│  └──────────────┘         └─────────────────┘         │
│                                   │                    │
│                          ┌────────┴────────┐           │
│                          │                 │           │
│                    ┌─────▼─────┐    ┌─────▼─────┐    │
│                    │  Backups  │    │ Cron Jobs │    │
│                    │  (Daily)  │    │ (Notif.)  │    │
│                    └───────────┘    └───────────┘    │
│                                                       │
│  File Storage:                                       │
│  /uploads/                                           │
│    ├── certificates/                                 │
│    ├── events/                                       │
│    └── avatars/                                      │
└────────────────────────────────────────────────────────┘
```

---

**End of System Architecture Documentation**
