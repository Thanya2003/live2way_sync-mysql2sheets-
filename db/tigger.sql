CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100),
  email VARCHAR(100),

  _row_id VARCHAR(36) NOT NULL UNIQUE,
  _version INT DEFAULT 1,

  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
               ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS change_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  table_name VARCHAR(100),
  row_id VARCHAR(36),
  operation ENUM('INSERT','UPDATE','DELETE'),
  payload JSON,
  version INT,
  processed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

DELIMITER $$

CREATE TRIGGER users_after_insert
AFTER INSERT ON users
FOR EACH ROW
BEGIN
  INSERT INTO change_log (
    table_name,
    row_id,
    operation,
    payload,
    version
  )
  VALUES (
    'users',
    NEW._row_id,
    'INSERT',
    JSON_OBJECT(
      'name', NEW.name,
      'email', NEW.email
    ),
    NEW._version
  );
END$$

CREATE TRIGGER users_after_update
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
  INSERT INTO change_log (
    table_name,
    row_id,
    operation,
    payload,
    version
  )
  VALUES (
    'users',
    NEW._row_id,
    'UPDATE',
    JSON_OBJECT(
      'name', NEW.name,
      'email', NEW.email
    ),
    NEW._version
  );
END$$

CREATE TRIGGER users_after_delete
AFTER DELETE ON users
FOR EACH ROW
BEGIN
  INSERT INTO change_log (
    table_name,
    row_id,
    operation,
    payload,
    version
  )
  VALUES (
    'users',
    OLD._row_id,
    'DELETE',
    NULL,
    OLD._version
  );
END$$

DELIMITER ;
