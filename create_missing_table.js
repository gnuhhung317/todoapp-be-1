const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'src', 'database', 'tasks.db');
const db = new sqlite3.Database(dbPath);

console.log('Connected to database at:', dbPath);

// Check what tables exist
db.all("SELECT name FROM sqlite_master WHERE type='table'", [], (err, rows) => {
  if (err) {
    console.error('Error getting tables:', err);
    return;
  }
  
  console.log('Existing tables:', rows.map(r => r.name));
  
  // Create the task_tags table if it doesn't exist
  const createTaskTagsSQL = `
    CREATE TABLE IF NOT EXISTS task_tags (
      task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
      PRIMARY KEY (task_id, tag_id)
    )
  `;
  
  db.run(createTaskTagsSQL, (err) => {
    if (err) {
      console.error('Error creating task_tags table:', err);
    } else {
      console.log('✓ task_tags table created successfully');
    }
    
    // Create indexes for task_tags
    const createIndexes = [
      'CREATE INDEX IF NOT EXISTS idx_task_tags_task ON task_tags(task_id)',
      'CREATE INDEX IF NOT EXISTS idx_task_tags_tag ON task_tags(tag_id)'
    ];
    
    let completed = 0;
    createIndexes.forEach((sql, index) => {
      db.run(sql, (err) => {
        if (err) {
          console.error(`Error creating index ${index}:`, err);
        } else {
          console.log(`✓ Index ${index} created successfully`);
        }
        
        completed++;
        if (completed === createIndexes.length) {
          // Verify tables again
          db.all("SELECT name FROM sqlite_master WHERE type='table'", [], (err, rows) => {
            if (err) {
              console.error('Error getting tables:', err);
            } else {
              console.log('Final tables:', rows.map(r => r.name));
            }
            db.close();
          });
        }
      });
    });
  });
});