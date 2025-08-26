const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const logger = require('../utils/logger');
const { generateUUID } = require('../utils/validation');

// Database file path
const dbPath = path.join(__dirname, '../data/user_management.db');

// Create database directory if it doesn't exist
const fs = require('fs');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let db;

/**
 * Initialize the database with tables and sample data
 */
async function initializeDatabase() {
  return new Promise((resolve, reject) => {
    // Create database connection
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        logger.error('Error opening database:', err.message);
        reject(err);
        return;
      }
      logger.info('Connected to SQLite database');
    });

    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Create tables
    createTables()
      .then(() => insertSampleData())
      .then(() => {
        logger.info('Database initialized successfully');
        resolve();
      })
      .catch((error) => {
        logger.error('Error initializing database:', error);
        reject(error);
      });
  });
}

/**
 * Create database tables
 */
function createTables() {
  return new Promise((resolve, reject) => {
    const tables = [
      // Managers table
      `CREATE TABLE IF NOT EXISTS managers (
        manager_id TEXT PRIMARY KEY,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        user_id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        mob_num TEXT NOT NULL UNIQUE,
        pan_num TEXT NOT NULL UNIQUE,
        manager_id TEXT NOT NULL,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (manager_id) REFERENCES managers (manager_id)
      )`
    ];

    let completed = 0;
    const total = tables.length;

    tables.forEach((sql, index) => {
      db.run(sql, (err) => {
        if (err) {
          logger.error(`Error creating table ${index + 1}:`, err.message);
          reject(err);
          return;
        }
        
        completed++;
        logger.info(`Table ${index + 1} created successfully`);
        
        if (completed === total) {
          resolve();
        }
      });
    });
  });
}

/**
 * Insert sample data into the database
 */
function insertSampleData() {
  return new Promise((resolve, reject) => {
    // Sample manager IDs
    const managerIds = [
      generateUUID(),
      generateUUID(),
      generateUUID()
    ];

    // Insert sample managers
    const managerInsertPromises = managerIds.map(managerId => {
      return new Promise((resolve, reject) => {
        db.run(
          'INSERT OR IGNORE INTO managers (manager_id, is_active) VALUES (?, ?)',
          [managerId, 1],
          function(err) {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          }
        );
      });
    });

    Promise.all(managerInsertPromises)
      .then(() => {
        logger.info('Sample managers inserted successfully');
        resolve();
      })
      .catch((error) => {
        logger.error('Error inserting sample managers:', error);
        reject(error);
      });
  });
}

/**
 * Get database instance
 */
function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

/**
 * Close database connection
 */
function closeDatabase() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) {
          logger.error('Error closing database:', err.message);
          reject(err);
        } else {
          logger.info('Database connection closed');
          resolve();
        }
      });
    } else {
      resolve();
    }
  });
}

/**
 * Execute a query with parameters
 */
function executeQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    const database = getDatabase();
    database.all(sql, params, (err, rows) => {
      if (err) {
        logger.error('Database query error:', err.message);
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
}

/**
 * Execute a single row query
 */
function executeQuerySingle(sql, params = []) {
  return new Promise((resolve, reject) => {
    const database = getDatabase();
    database.get(sql, params, (err, row) => {
      if (err) {
        logger.error('Database query error:', err.message);
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
}

/**
 * Execute an insert/update/delete query
 */
function executeUpdate(sql, params = []) {
  return new Promise((resolve, reject) => {
    const database = getDatabase();
    database.run(sql, params, function(err) {
      if (err) {
        logger.error('Database update error:', err.message);
        reject(err);
      } else {
        resolve({
          lastID: this.lastID,
          changes: this.changes
        });
      }
    });
  });
}

module.exports = {
  initializeDatabase,
  getDatabase,
  closeDatabase,
  executeQuery,
  executeQuerySingle,
  executeUpdate
};
