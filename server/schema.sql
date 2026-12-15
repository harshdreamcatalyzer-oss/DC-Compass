CREATE TABLE IF NOT EXISTS school_candidates (
  id CHAR(36) PRIMARY KEY,
  city VARCHAR(100) NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  url_hash BINARY(32) NOT NULL,
  snippet TEXT NOT NULL,
  status ENUM('discovered', 'extracted', 'reviewed', 'rejected') NOT NULL DEFAULT 'discovered',
  facts JSON NOT NULL,
  error TEXT,
  discovered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY school_candidates_city_url_hash_uq (city, url_hash),
  KEY school_candidates_city_status_idx (city, status, discovered_at)
);
