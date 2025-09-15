const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'src', 'database', 'tasks.db');
const db = new sqlite3.Database(dbPath);

console.log('Creating remaining tables...');

const sqlStatements = [
  // Create reminders table
  `CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK(type IN ('relative', 'absolute')),
    offset_minutes INTEGER,
    absolute_date_time DATETIME,
    triggered BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- Ensure proper type-specific data
    CHECK(
      (type = 'relative' AND offset_minutes IS NOT NULL AND absolute_date_time IS NULL) OR
      (type = 'absolute' AND absolute_date_time IS NOT NULL AND offset_minutes IS NULL)
    )
  )`,
  
  // Create user_preferences table
  `CREATE TABLE IF NOT EXISTS user_preferences (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    theme TEXT NOT NULL DEFAULT 'auto' CHECK(theme IN ('light', 'dark', 'auto')),
    default_project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
    notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ai_parsing_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    auto_complete_subtasks BOOLEAN NOT NULL DEFAULT FALSE,
    date_format TEXT NOT NULL DEFAULT 'YYYY-MM-DD',
    time_format TEXT NOT NULL DEFAULT '24h' CHECK(time_format IN ('12h', '24h')),
    language TEXT NOT NULL DEFAULT 'en',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  
  // Create indexes
  'CREATE INDEX IF NOT EXISTS idx_projects_name ON projects(name)',
  'CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name)',
  'CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id)',
  'CREATE INDEX IF NOT EXISTS idx_tasks_parent ON tasks(parent_task_id)',
  'CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date)',
  'CREATE INDEX IF NOT EXISTS idx_tasks_completed ON tasks(completed)',
  'CREATE INDEX IF NOT EXISTS idx_reminders_task ON reminders(task_id)',
  'CREATE INDEX IF NOT EXISTS idx_reminders_triggered ON reminders(triggered)',
  'CREATE INDEX IF NOT EXISTS idx_reminders_absolute ON reminders(absolute_date_time)'
];

let completed = 0;
const total = sqlStatements.length;

sqlStatements.forEach((sql, index) => {
  db.run(sql, (err) => {
    if (err) {
      console.error(`Error executing statement ${index}:`, err.message);
    } else {
      console.log(`✓ Statement ${index} executed successfully`);
    }
    
    completed++;
    if (completed === total) {
      // Show final table list
      db.all("SELECT name FROM sqlite_master WHERE type='table'", [], (err, rows) => {
        if (err) {
          console.error('Error getting tables:', err);
        } else {
          console.log('All tables:', rows.map(r => r.name));
        }
        db.close();
        console.log('Database setup completed!');
      });
    }
  });
});