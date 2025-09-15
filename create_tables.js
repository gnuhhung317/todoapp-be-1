const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'src', 'database', 'tasks.db');
const db = new sqlite3.Database(dbPath);

console.log('Creating tables...');

// Create tables one by one
const tables = [
  `CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    emoji TEXT NOT NULL,
    color TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  
  `CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  
  `CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    due_date DATETIME,
    priority INTEGER NOT NULL DEFAULT 1,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    project_id INTEGER,
    parent_task_id INTEGER,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`
];

// Insert default data
const insertData = [
  `INSERT OR IGNORE INTO projects (id, name, emoji, color) VALUES 
    (1, 'Inbox', '📥', '#78716c')`,
    
  `INSERT OR IGNORE INTO tags (id, name, color) VALUES 
    (1, 'work', '#ef4444'),
    (2, 'personal', '#3b82f6'),
    (3, 'design', '#a855f7'),
    (4, 'development', '#22c55e'),
    (5, 'marketing', '#f97316')`
];

let completed = 0;
const total = tables.length + insertData.length;

tables.forEach((sql, index) => {
  db.run(sql, (err) => {
    if (err) {
      console.error(`Error creating table ${index + 1}:`, err);
    } else {
      console.log(`✓ Table ${index + 1} created`);
    }
    completed++;
    if (completed === total) finish();
  });
});

insertData.forEach((sql, index) => {
  db.run(sql, (err) => {
    if (err) {
      console.error(`Error inserting data ${index + 1}:`, err);
    } else {
      console.log(`✓ Data ${index + 1} inserted`);
    }
    completed++;
    if (completed === total) finish();
  });
});

function finish() {
  console.log('Database setup completed!');
  db.close();
}