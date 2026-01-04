-- Add Ratings Table for Certificate Prerequisites
CREATE TABLE IF NOT EXISTS ratings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  event_id INT NOT NULL,
  rating_stars INT CHECK (rating_stars >= 1 AND rating_stars <= 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_event_rating (user_id, event_id),
  INDEX idx_event (event_id),
  INDEX idx_user (user_id),
  INDEX idx_rating (rating_stars)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add Certificates Table for storing generated certificates
CREATE TABLE IF NOT EXISTS certificates (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  event_id INT NOT NULL,
  certificate_url VARCHAR(500),
  file_path VARCHAR(500),
  issued_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_date DATETIME,
  certificate_number VARCHAR(100) UNIQUE,
  is_valid BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_event_cert (user_id, event_id),
  INDEX idx_user (user_id),
  INDEX idx_event (event_id),
  INDEX idx_issued_date (issued_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add Notifications Table for real-time event notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  event_id INT,
  type ENUM('event_reminder', 'registration_confirmation', 'event_cancelled', 'new_event', 'general') DEFAULT 'general',
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  related_data JSON,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP NULL,
  action_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL,
  INDEX idx_user_read (user_id, is_read),
  INDEX idx_created (created_at),
  INDEX idx_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add Collaborators Table for event management access control
CREATE TABLE IF NOT EXISTS collaborators (
  id INT PRIMARY KEY AUTO_INCREMENT,
  event_id INT NOT NULL,
  collaborator_user_id INT NOT NULL,
  organizer_user_id INT NOT NULL,
  access_level ENUM('view_only', 'manage_registrations', 'full_access') DEFAULT 'view_only',
  invitation_status ENUM('pending', 'accepted', 'declined', 'revoked') DEFAULT 'pending',
  invitation_sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  accepted_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (collaborator_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (organizer_user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_collaborator (event_id, collaborator_user_id),
  INDEX idx_event (event_id),
  INDEX idx_collaborator (collaborator_user_id),
  INDEX idx_status (invitation_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add Collaborator Audit Log for tracking actions
CREATE TABLE IF NOT EXISTS collaborator_audit_log (
  id INT PRIMARY KEY AUTO_INCREMENT,
  collaborator_id INT NOT NULL,
  event_id INT NOT NULL,
  action VARCHAR(100) NOT NULL,
  description TEXT,
  actor_id INT NOT NULL,
  performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (collaborator_id) REFERENCES collaborators(id) ON DELETE CASCADE,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_event (event_id),
  INDEX idx_performed (performed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
