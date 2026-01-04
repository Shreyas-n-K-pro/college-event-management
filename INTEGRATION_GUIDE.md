# Quick Integration Guide

## How to Add New Features to Your Existing Pages

### 1. Add Notification Bell to Navbar

**File:** `frontend/src/components/layout/Navbar.jsx` (or wherever your navbar is)

```jsx
import NotificationCenter from '../notifications/NotificationCenter';

// Inside your Navbar component's JSX:
<div className="flex items-center gap-4">
  <NotificationCenter />
  {/* Your existing profile menu, etc. */}
</div>
```

---

### 2. Add Collaborator Management to Event Details/Management Page

**File:** `frontend/src/pages/EventDetails.jsx` or `OrganizerDashboard.jsx`

```jsx
import CollaboratorManagement from '../components/collaborators/CollaboratorManagement';
import { useAuth } from '../contexts/AuthContext';

// Inside your component:
const { user } = useAuth();
const isOrganizer = event.organizer_id === user?.id;

// In your JSX (in a tab or section):
<CollaboratorManagement 
  eventId={event.id} 
  isOrganizer={isOrganizer} 
/>
```

---

### 3. Add Certificate Download to User's Event Registration Page

**File:** `frontend/src/pages/EventDetails.jsx` or `MyRegistrations.jsx`

```jsx
import CertificateDownload from '../components/certificates/CertificateDownload';

// Show only if event is completed and user attended:
{event.status === 'completed' && registration.attended && (
  <CertificateDownload
    registrationId={registration.id}
    eventId={event.id}
    eventName={event.title}
    onSuccess={() => {
      alert('Certificate downloaded successfully!');
    }}
  />
)}
```

---

### 4. Add Rating Display to Event Details Page

**File:** `frontend/src/pages/EventDetails.jsx`

```jsx
import RatingDisplay from '../components/ratings/RatingDisplay';

// Add in a section below event description:
<section className="mt-8">
  <RatingDisplay 
    eventId={event.id} 
    showComments={true} 
  />
</section>
```

---

### 5. Add Rating Option to Event Registration (Manual)

**File:** `frontend/src/pages/EventDetails.jsx` or user event card

```jsx
import { useState } from 'react';
import RatingModal from '../components/ratings/RatingModal';

const [showRatingModal, setShowRatingModal] = useState(false);

// Button to trigger rating:
<button 
  onClick={() => setShowRatingModal(true)}
  className="btn btn-primary"
>
  Rate This Event
</button>

// Modal:
<RatingModal
  isOpen={showRatingModal}
  onClose={() => setShowRatingModal(false)}
  eventName={event.title}
  onSubmit={async ({ rating, comment }) => {
    await api.post('/ratings', {
      eventId: event.id,
      ratingStars: rating,
      comment
    });
    alert('Thank you for your rating!');
  }}
/>
```

---

### 6. Add Venue Calendar to Venue Booking Page

**File:** `frontend/src/pages/VenueBooking.jsx`

```jsx
import VenueCalendar from '../components/venues/VenueCalendar';

// Already implemented in your VenueBooking.jsx file
<VenueCalendar
  venueId={selectedVenue.id}
  onSelectSlot={(slotInfo) => {
    console.log('Selected slot:', slotInfo);
    // Handle slot selection
  }}
/>
```

---

## Complete Example: Enhanced Event Details Page

```jsx
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

// Import new components
import RatingDisplay from '../components/ratings/RatingDisplay';
import RatingModal from '../components/ratings/RatingModal';
import CertificateDownload from '../components/certificates/CertificateDownload';
import CollaboratorManagement from '../components/collaborators/CollaboratorManagement';

const EventDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [registration, setRegistration] = useState(null);
  const [showRatingModal, setShowRatingModal] = useState(false);

  useEffect(() => {
    fetchEventDetails();
    fetchRegistration();
  }, [id]);

  const fetchEventDetails = async () => {
    const response = await api.get(`/events/${id}`);
    setEvent(response.data.data);
  };

  const fetchRegistration = async () => {
    try {
      const response = await api.get(`/registrations/my-registration/${id}`);
      setRegistration(response.data.data);
    } catch (error) {
      // Not registered
    }
  };

  if (!event) return <div>Loading...</div>;

  const isOrganizer = event.organizer_id === user?.id;
  const isCompleted = event.status === 'completed';
  const hasAttended = registration?.attended;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Event Header */}
      <h1 className="text-3xl font-bold">{event.title}</h1>
      
      {/* Event Details */}
      <div className="mt-6">
        <p>{event.description}</p>
        {/* ... other event details ... */}
      </div>

      {/* Certificate Download (for attended users) */}
      {isCompleted && hasAttended && (
        <div className="mt-6">
          <CertificateDownload
            registrationId={registration.id}
            eventId={event.id}
            eventName={event.title}
          />
        </div>
      )}

      {/* Collaborator Management (for organizers) */}
      {isOrganizer && (
        <div className="mt-8">
          <CollaboratorManagement
            eventId={event.id}
            isOrganizer={true}
          />
        </div>
      )}

      {/* Ratings Section */}
      <div className="mt-8">
        <RatingDisplay
          eventId={event.id}
          showComments={true}
        />
      </div>

      {/* Rating Modal */}
      <RatingModal
        isOpen={showRatingModal}
        onClose={() => setShowRatingModal(false)}
        eventName={event.title}
        onSubmit={async ({ rating, comment }) => {
          await api.post('/ratings', {
            eventId: event.id,
            ratingStars: rating,
            comment
          });
          setShowRatingModal(false);
          alert('Thank you for your rating!');
        }}
      />
    </div>
  );
};

export default EventDetails;
```

---

## API Service Setup

Make sure your `frontend/src/services/api.js` has the axios instance configured:

```jsx
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

---

## Testing Your Integration

1. **Notifications:**
   - Create an event starting in 1 hour
   - Wait for scheduler to run (every 5 minutes)
   - Check notification bell

2. **Certificates:**
   - Complete an event
   - Mark attendance for a user
   - Try to download certificate (should prompt for rating)
   - Submit rating
   - Certificate should download

3. **Collaborators:**
   - As organizer, add a collaborator
   - Verify email notification sent
   - Test permission enforcement

4. **Ratings:**
   - Submit rating for a completed event
   - View rating in event details
   - Check rating statistics

5. **Venues:**
   - Navigate venue calendar
   - Book a venue
   - Check booking shows in calendar

---

## Troubleshooting

### Issue: Notifications not appearing
- Check backend console for scheduler startup message
- Verify notification scheduler is running: Should see "✅ Starting notification scheduler..."
- Check database: `SELECT * FROM notifications WHERE user_id = YOUR_USER_ID`

### Issue: Certificate download failing
- Check if user has attended the event
- Verify event is marked as completed
- Check if user has submitted rating
- Look at backend logs for specific error

### Issue: Collaborators not working
- Verify email exists in users table
- Check permission enum values in database match code
- Ensure middleware is properly attached to routes

### Issue: Ratings not saving
- Check unique constraint: One rating per user per event
- Verify rating_stars is between 1-5
- Check foreign key constraints

---

## Performance Tips

1. **Notifications**: Adjust polling interval in NotificationCenter (currently 30 seconds)
2. **Calendar**: Cache venue booking data to reduce API calls
3. **Ratings**: Paginate large rating lists
4. **Certificates**: Cache generated PDFs to avoid regeneration

---

That's it! All features are ready to integrate. 🎉
