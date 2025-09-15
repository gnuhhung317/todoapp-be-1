import fs from 'fs';
import path from 'path';
import DatabaseConnection from './connection';

async function runMigrations(): Promise<void> {
  try {
    const db = await DatabaseConnection.connect();
    const migrationsDir = path.join(__dirname, 'migrations');
    
    // Create migrations table if it doesn't exist
    await DatabaseConnection.run(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT NOT NULL UNIQUE,
        executed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Get all migration files
    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith('.sql'))
      .sort();

    // Get executed migrations
    const executedMigrations = await DatabaseConnection.all<{filename: string}>(
      'SELECT filename FROM migrations ORDER BY id'
    );
    const executedFilenames = new Set(executedMigrations.map(m => m.filename));

    // Run pending migrations
    for (const filename of migrationFiles) {
      if (!executedFilenames.has(filename)) {
        console.log(`Running migration: ${filename}`);
        
        const migrationPath = path.join(migrationsDir, filename);
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
        
        // Split SQL file into individual statements
        const statements = migrationSQL
          .split(';')
          .map(stmt => stmt.trim())
          .filter(stmt => stmt.length > 0);

        await DatabaseConnection.transaction(async () => {
          for (const statement of statements) {
            await DatabaseConnection.run(statement);
          }
          
          // Record migration as executed
          await DatabaseConnection.run(
            'INSERT INTO migrations (filename) VALUES (?)',
            [filename]
          );
        });

        console.log(`✓ Migration ${filename} completed`);
      }
    }

    console.log('All migrations completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('Database migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database migration failed:', error);
      process.exit(1);
    });
}

export default runMigrations;