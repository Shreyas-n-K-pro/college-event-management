-- ============================================
-- CERTIFICATE SYSTEM TEST SCRIPT
-- ============================================
-- This script sets up test data to fully test the certificate generation system

USE college_events;

-- 1. Create a test event that has already completed
INSERT INTO events (
  title, 
  description, 
  date, 
  end_date,
  venue, 
  max_participants, 
  organizer_id, 
  status,
  club_name
) VALUES (
  'Certificate Test Workshop', 
  'A completed workshop for testing certificate generation', 
  DATE_SUB(NOW(), INTERVAL 2 DAY),
  DATE_SUB(NOW(), INTERVAL 2 DAY),
  'Main Auditorium', 
  100, 
  1, 
  'completed',
  'Tech Club'
);

-- Get the event ID
SET @event_id = LAST_INSERT_ID();

-- 2. Register a user for this event
INSERT INTO registrations (
  event_id, 
  user_id, 
  status, 
  attended,
  attendance_marked_at
) VALUES (
  @event_id, 
  1, 
  'confirmed',
  1,
  NOW()
);

-- Get the registration ID
SET @registration_id = LAST_INSERT_ID();

-- 3. Display test data
SELECT 
  'Test Event Created' as status,
  @event_id as event_id,
  @registration_id as registration_id;

-- 4. Display event details
SELECT 
  id,
  title,
  date,
  status,
  organizer_id,
  club_name
FROM events 
WHERE id = @event_id;

-- 5. Display registration details
SELECT 
  r.id as registration_id,
  r.event_id,
  r.user_id,
  r.status,
  r.attended,
  u.name as user_name,
  e.title as event_title
FROM registrations r
JOIN users u ON r.user_id = u.id
JOIN events e ON r.event_id = e.id
WHERE r.id = @registration_id;

-- ============================================
-- TEST INSTRUCTIONS:
-- ============================================

-- STEP 1: Try to download certificate WITHOUT rating (should fail)
-- Endpoint: GET /api/certificates/:registration_id
-- Expected: Error 400 - "Please rate the event before downloading your certificate"

-- STEP 2: Submit a rating for the event
-- Run this:
/*
INSERT INTO ratings (event_id, user_id, rating_stars, comment)
VALUES (@event_id, 1, 5, 'Excellent workshop! Very informative and well-organized.');
*/

-- STEP 3: Try to download certificate WITH rating (should succeed)
-- Endpoint: GET /api/certificates/:registration_id
-- Expected: PDF certificate downloads successfully

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Check if user has rated the event:
SELECT 
  r.id,
  r.event_id,
  r.user_id,
  r.rating_stars,
  r.comment,
  r.created_at,
  u.name as user_name,
  e.title as event_title
FROM ratings r
JOIN users u ON r.user_id = u.id
JOIN events e ON r.event_id = e.id
WHERE r.event_id = @event_id AND r.user_id = 1;

-- Check certificate generation status:
SELECT 
  id,
  event_id,
  user_id,
  attended,
  certificate_generated,
  certificate_url,
  created_at
FROM registrations
WHERE id = @registration_id;

-- ============================================
-- CLEANUP (Run this after testing)
-- ============================================
/*
DELETE FROM ratings WHERE event_id = @event_id;
DELETE FROM registrations WHERE event_id = @event_id;
DELETE FROM events WHERE id = @event_id;
*/
