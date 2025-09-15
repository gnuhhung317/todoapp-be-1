import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(__dirname, 'database', 'tasks.db');
const db = new Database(dbPath);

console.log('Database tables:');
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
tables.forEach(table => {
    console.log(`- ${table.name}`);
});

console.log('\nTable schemas:');
tables.forEach(table => {
    console.log(`\n${table.name}:`);
    const schema = db.prepare(`PRAGMA table_info(${table.name})`).all();
    schema.forEach(col => {
        console.log(`  ${col.name}: ${col.type}`);
    });
});

db.close();