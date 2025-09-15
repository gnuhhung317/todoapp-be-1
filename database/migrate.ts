import fs from 'fs';
import path from 'path';
import DatabaseConnection from './connection';

async function runMigrations(): Promise<void> {
  try {
    const db = await DatabaseConnection.connect();
    
    // Determine migrations directory path - try both dist and src locations
    let migrationsDir: string;
    const distMigrationsDir = path.join(__dirname, 'migrations');
    const srcMigrationsDir = path.join(__dirname, '..', 'database', 'migrations');
    
    if (fs.existsSync(distMigrationsDir)) {
      migrationsDir = distMigrationsDir;
    } else if (fs.existsSync(srcMigrationsDir)) {
      migrationsDir = srcMigrationsDir;
    } else {
      console.log('No migrations directory found, skipping migrations');
      return;
    }
    
    console.log(`Using migrations directory: ${migrationsDir}`);
    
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

    console.log(`Found ${migrationFiles.length} migration files`);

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
        
        await DatabaseConnection.transaction(async () => {
          // Use exec for multiple statements
          const db = DatabaseConnection.getDb();
          await new Promise<void>((resolve, reject) => {
            db.exec(migrationSQL, (err) => {
              if (err) reject(err);
              else resolve();
            });
          });
          
          // Record migration as executed
          await DatabaseConnection.run(
            'INSERT INTO migrations (filename) VALUES (?)',
            [filename]
          );
        });

        console.log(`✓ Migration ${filename} completed`);
      } else {
        console.log(`Migration ${filename} already executed, skipping`);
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