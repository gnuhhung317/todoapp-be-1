"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseConnection = void 0;
const sqlite3_1 = __importDefault(require("sqlite3"));
const path_1 = __importDefault(require("path"));
// Enable verbose mode for debugging
sqlite3_1.default.verbose();
class DatabaseConnection {
    static instance;
    db = null;
    constructor() { }
    static getInstance() {
        if (!DatabaseConnection.instance) {
            DatabaseConnection.instance = new DatabaseConnection();
        }
        return DatabaseConnection.instance;
    }
    async connect(dbPath) {
        if (this.db) {
            return this.db;
        }
        const databasePath = dbPath || process.env.DATABASE_URL || path_1.default.join(__dirname, '..', 'database', 'tasks.db');
        return new Promise((resolve, reject) => {
            this.db = new sqlite3_1.default.Database(databasePath, (err) => {
                if (err) {
                    console.error('Error opening database:', err.message);
                    reject(err);
                }
                else {
                    console.log('Connected to SQLite database at:', databasePath);
                    // Enable foreign keys
                    this.db.run('PRAGMA foreign_keys = ON');
                    resolve(this.db);
                }
            });
        });
    }
    getDb() {
        if (!this.db) {
            throw new Error('Database not connected. Call connect() first.');
        }
        return this.db;
    }
    async close() {
        if (!this.db) {
            return;
        }
        return new Promise((resolve, reject) => {
            this.db.close((err) => {
                if (err) {
                    reject(err);
                }
                else {
                    this.db = null;
                    resolve();
                }
            });
        });
    }
    // Utility method to run queries with promises
    async run(sql, params = []) {
        const db = this.getDb();
        return new Promise((resolve, reject) => {
            db.run(sql, params, function (err) {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(this);
                }
            });
        });
    }
    // Utility method to get single row
    async get(sql, params = []) {
        const db = this.getDb();
        return new Promise((resolve, reject) => {
            db.get(sql, params, (err, row) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(row);
                }
            });
        });
    }
    // Utility method to get all rows
    async all(sql, params = []) {
        const db = this.getDb();
        return new Promise((resolve, reject) => {
            db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                }
                else {
                    resolve(rows);
                }
            });
        });
    }
    // Utility method for prepared statements
    prepare(sql) {
        const db = this.getDb();
        return db.prepare(sql);
    }
    // Transaction wrapper
    async transaction(callback) {
        const db = this.getDb();
        await this.run('BEGIN TRANSACTION');
        try {
            const result = await callback(db);
            await this.run('COMMIT');
            return result;
        }
        catch (error) {
            await this.run('ROLLBACK');
            throw error;
        }
    }
}
exports.DatabaseConnection = DatabaseConnection;
exports.default = DatabaseConnection.getInstance();
//# sourceMappingURL=connection.js.map