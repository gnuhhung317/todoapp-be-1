const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'src', 'database', 'tasks.db');

async function setupDatabase() {
  const db = new sqlite3.Database(dbPath);
  
  console.log('Creating tables...');

  // Helper function to run SQL with promise
  const runSQL = (sql) => {
    return new Promise((resolve, reject) => {
      db.run(sql, function(err) {
        if (err) reject(err);
        else resolve(this);
      });
    });
  };

  try {
    // Create tables sequentially
    await runSQL(`CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      emoji TEXT NOT NULL,
      color TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);
    console.log('✓ Projects table created');

    await runSQL(`CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);
    console.log('✓ Tags table created');

    await runSQL(`CREATE TABLE IF NOT EXISTS tasks (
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
    )`);
    console.log('✓ Tasks table created');

    // Insert default data
    await runSQL(`INSERT OR IGNORE INTO projects (id, name, emoji, color) VALUES (1, 'Inbox', '📥', '#78716c')`);
    console.log('✓ Default project inserted');

    await runSQL(`INSERT OR IGNORE INTO tags (id, name, color) VALUES 
      (1, 'work', '#ef4444'),
      (2, 'personal', '#3b82f6'),
      (3, 'design', '#a855f7'),
      (4, 'development', '#22c55e'),
      (5, 'marketing', '#f97316')`);
    console.log('✓ Default tags inserted');

    console.log('Database setup completed successfully!');
    
  } catch (error) {
    console.error('Database setup failed:', error);
  } finally {
    db.close();
  }
}

setupDatabase();