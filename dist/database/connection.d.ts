import sqlite3 from 'sqlite3';
import { Database } from 'sqlite3';
export declare class DatabaseConnection {
    private static instance;
    private db;
    private constructor();
    static getInstance(): DatabaseConnection;
    connect(dbPath?: string): Promise<Database>;
    getDb(): Database;
    close(): Promise<void>;
    run(sql: string, params?: any[]): Promise<sqlite3.RunResult>;
    get<T>(sql: string, params?: any[]): Promise<T | undefined>;
    all<T>(sql: string, params?: any[]): Promise<T[]>;
    prepare(sql: string): sqlite3.Statement;
    transaction<T>(callback: (db: Database) => Promise<T>): Promise<T>;
}
declare const _default: DatabaseConnection;
export default _default;
//# sourceMappingURL=connection.d.ts.map