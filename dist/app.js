"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const errorHandler_1 = require("./middleware/errorHandler");
const notFoundHandler_1 = require("./middleware/notFoundHandler");
const validateEnv_1 = require("./middleware/validateEnv");
// Import routes
const tasks_1 = __importDefault(require("./routes/tasks"));
const projects_1 = __importDefault(require("./routes/projects"));
const tags_1 = __importDefault(require("./routes/tags"));
const ai_1 = __importDefault(require("./routes/ai"));
const reminders_1 = __importDefault(require("./routes/reminders"));
const preferences_1 = __importDefault(require("./routes/preferences"));
// Import database
const connection_1 = __importDefault(require("./database/connection"));
class App {
    app;
    port;
    constructor() {
        this.app = (0, express_1.default)();
        this.port = parseInt(process.env.PORT || '3001', 10);
        this.validateEnvironment();
        this.initializeMiddlewares();
        this.initializeRoutes();
        this.initializeErrorHandling();
    }
    validateEnvironment() {
        (0, validateEnv_1.validateEnv)();
    }
    initializeMiddlewares() {
        // Security middleware
        this.app.use((0, helmet_1.default)({
            contentSecurityPolicy: {
                directives: {
                    defaultSrc: ["'self'"],
                    styleSrc: ["'self'", "'unsafe-inline'"],
                    scriptSrc: ["'self'"],
                    imgSrc: ["'self'", "data:", "https:"]
                }
            }
        }));
        // CORS configuration
        this.app.use((0, cors_1.default)({
            origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
            allowedHeaders: ['Content-Type', 'Authorization']
        }));
        // Rate limiting
        const limiter = (0, express_rate_limit_1.default)({
            windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
            max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
            message: {
                error: 'Too many requests from this IP, please try again later.',
                code: 'RATE_LIMIT_EXCEEDED'
            },
            standardHeaders: true,
            legacyHeaders: false,
        });
        this.app.use('/api/', limiter);
        // Logging
        this.app.use((0, morgan_1.default)('combined'));
        // Body parsing
        this.app.use(express_1.default.json({ limit: '10mb' }));
        this.app.use(express_1.default.urlencoded({ extended: true }));
    }
    initializeRoutes() {
        // Health check endpoint
        this.app.get('/health', (req, res) => {
            res.json({
                status: 'ok',
                version: '1.0.0',
                timestamp: new Date().toISOString(),
                environment: process.env.NODE_ENV || 'development'
            });
        });
        // API routes
        this.app.use('/api/v1/tasks', tasks_1.default);
        this.app.use('/api/v1/projects', projects_1.default);
        this.app.use('/api/v1/tags', tags_1.default);
        this.app.use('/api/v1/ai', ai_1.default);
        this.app.use('/api/v1/reminders', reminders_1.default);
        this.app.use('/api/v1/preferences', preferences_1.default);
        // API documentation endpoint
        this.app.get('/api/v1', (req, res) => {
            res.json({
                name: 'HungxNaver Task API',
                version: '1.0.0',
                description: 'AI-powered task management API',
                endpoints: {
                    tasks: '/api/v1/tasks',
                    projects: '/api/v1/projects',
                    tags: '/api/v1/tags',
                    ai: '/api/v1/ai',
                    reminders: '/api/v1/reminders',
                    preferences: '/api/v1/preferences'
                },
                documentation: '/api/v1/docs'
            });
        });
    }
    initializeErrorHandling() {
        // 404 handler
        this.app.use(notFoundHandler_1.notFoundHandler);
        // Global error handler
        this.app.use(errorHandler_1.errorHandler);
    }
    async initialize() {
        try {
            // Initialize database connection
            await connection_1.default.connect();
            console.log('✓ Database connected');
            // Create basic schema directly
            console.log('Setting up database schema...');
            const db = connection_1.default.getDb();
            await new Promise((resolve, reject) => {
                db.serialize(() => {
                    db.run(`CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            emoji TEXT NOT NULL,
            color TEXT NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
          )`, (err) => {
                        if (err) {
                            console.error('Error creating projects table:', err);
                            reject(err);
                            return;
                        }
                    });
                    db.run(`CREATE TABLE IF NOT EXISTS tags (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            color TEXT NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
          )`, (err) => {
                        if (err) {
                            console.error('Error creating tags table:', err);
                            reject(err);
                            return;
                        }
                    });
                    db.run(`CREATE TABLE IF NOT EXISTS tasks (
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
          )`, (err) => {
                        if (err) {
                            console.error('Error creating tasks table:', err);
                            reject(err);
                            return;
                        }
                    });
                    db.run(`CREATE TABLE IF NOT EXISTS task_tags (
            task_id INTEGER NOT NULL,
            tag_id INTEGER NOT NULL,
            PRIMARY KEY (task_id, tag_id)
          )`, (err) => {
                        if (err) {
                            console.error('Error creating task_tags table:', err);
                            reject(err);
                        }
                        else {
                            console.log('✓ Database schema ready');
                            resolve();
                        }
                    });
                });
            });
            // Initialize default data
            await this.initializeDefaultData();
            console.log('✓ Application initialized successfully');
        }
        catch (error) {
            console.error('Failed to initialize application:', error);
            throw error;
        }
    }
    async initializeDefaultData() {
        try {
            const { TagService } = await Promise.resolve().then(() => __importStar(require('./services/TagService')));
            const tagService = new TagService();
            await tagService.initializeDefaultTags();
            console.log('✓ Default data initialized');
        }
        catch (error) {
            console.warn('Failed to initialize default data:', error);
        }
    }
    listen() {
        this.app.listen(this.port, () => {
            console.log(`🚀 Server running on port ${this.port}`);
            console.log(`📖 API documentation: http://localhost:${this.port}/api/v1`);
            console.log(`🏥 Health check: http://localhost:${this.port}/health`);
        });
    }
    getApp() {
        return this.app;
    }
}
exports.default = App;
//# sourceMappingURL=app.js.map