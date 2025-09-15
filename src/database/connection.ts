import sqlite3 from 'sqlite3';
import { Database } from 'sqlite3';
import path from 'path';

// Enable verbose mode for debugging
sqlite3.verbose();

export class DatabaseConnection {
  private static instance: DatabaseConnection;
  private db: Database | null = null;

  private constructor() {}

  public static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  public async connect(dbPath?: string): Promise<Database> {
    if (this.db) {
      return this.db;
    }

    const databasePath = dbPath || process.env.DATABASE_URL || path.join(__dirname, '..', 'database', 'tasks.db');
    
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(databasePath, (err) => {
        if (err) {
          console.error('Error opening database:', err.message);
          reject(err);
        } else {
          console.log('Connected to SQLite database at:', databasePath);
          // Enable foreign keys
          this.db!.run('PRAGMA foreign_keys = ON');
          resolve(this.db!);
        }
      });
    });
  }

  public getDb(): Database {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  public async close(): Promise<void> {
    if (!this.db) {
      return;
    }

    return new Promise((resolve, reject) => {
      this.db!.close((err) => {
        if (err) {
          reject(err);
        } else {
          this.db = null;
          resolve();
        }
      });
    });
  }

  // Utility method to run queries with promises
  public async run(sql: string, params: any[] = []): Promise<sqlite3.RunResult> {
    const db = this.getDb();
    return new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this);
        }
      });
    });
  }

  // Utility method to get single row
  public async get<T>(sql: string, params: any[] = []): Promise<T | undefined> {
    const db = this.getDb();
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row as T);
        }
      });
    });
  }

  // Utility method to get all rows
  public async all<T>(sql: string, params: any[] = []): Promise<T[]> {
    const db = this.getDb();
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows as T[]);
        }
      });
    });
  }

  // Utility method for prepared statements
  public prepare(sql: string): sqlite3.Statement {
    const db = this.getDb();
    return db.prepare(sql);
  }

  // Transaction wrapper
  public async transaction<T>(callback: (db: Database) => Promise<T>): Promise<T> {
    const db = this.getDb();
    
    await this.run('BEGIN TRANSACTION');
    
    try {
      const result = await callback(db);
      await this.run('COMMIT');
      return result;
    } catch (error) {
      await this.run('ROLLBACK');
      throw error;
    }
  }
}

export default DatabaseConnection.getInstance();