"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const connection_1 = __importDefault(require("./connection"));
async function runMigrations() {
    try {
        const db = await connection_1.default.connect();
        const migrationsDir = path_1.default.join(__dirname, 'migrations');
        // Create migrations table if it doesn't exist
        await connection_1.default.run(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT NOT NULL UNIQUE,
        executed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
        // Get all migration files
        const migrationFiles = fs_1.default.readdirSync(migrationsDir)
            .filter(file => file.endsWith('.sql'))
            .sort();
        // Get executed migrations
        const executedMigrations = await connection_1.default.all('SELECT filename FROM migrations ORDER BY id');
        const executedFilenames = new Set(executedMigrations.map(m => m.filename));
        // Run pending migrations
        for (const filename of migrationFiles) {
            if (!executedFilenames.has(filename)) {
                console.log(`Running migration: ${filename}`);
                const migrationPath = path_1.default.join(migrationsDir, filename);
                const migrationSQL = fs_1.default.readFileSync(migrationPath, 'utf8');
                // Split SQL file into individual statements
                const statements = migrationSQL
                    .split(';')
                    .map(stmt => stmt.trim())
                    .filter(stmt => stmt.length > 0);
                await connection_1.default.transaction(async () => {
                    for (const statement of statements) {
                        await connection_1.default.run(statement);
                    }
                    // Record migration as executed
                    await connection_1.default.run('INSERT INTO migrations (filename) VALUES (?)', [filename]);
                });
                console.log(`✓ Migration ${filename} completed`);
            }
        }
        console.log('All migrations completed successfully');
    }
    catch (error) {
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
exports.default = runMigrations;
//# sourceMappingURL=migrate.js.map