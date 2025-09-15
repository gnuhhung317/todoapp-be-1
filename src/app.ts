import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { validateEnv } from './middleware/validateEnv';

// Import routes
import taskRoutes from './routes/tasks';
import projectRoutes from './routes/projects';
import tagRoutes from './routes/tags';
import aiRoutes from './routes/ai';
import reminderRoutes from './routes/reminders';
import preferencesRoutes from './routes/preferences';

// Import database
import DatabaseConnection from './database/connection';

class App {
  public app: express.Application;
  private port: number;

  constructor() {
    this.app = express();
    this.port = parseInt(process.env.PORT || '3001', 10);
    
    this.validateEnvironment();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private validateEnvironment(): void {
    validateEnv();
  }

  private initializeMiddlewares(): void {
    // Security middleware
    this.app.use(helmet({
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
    this.app.use(cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization']
    }));

    // Rate limiting
    const limiter = rateLimit({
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
    this.app.use(morgan('combined'));

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));
  }

  private initializeRoutes(): void {
    // Health check endpoint
    this.app.get('/health', (req: any, res: any) => {
      res.json({
        status: 'ok',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
      });
    });

    // API routes
    this.app.use('/api/v1/tasks', taskRoutes);
    this.app.use('/api/v1/projects', projectRoutes);
    this.app.use('/api/v1/tags', tagRoutes);
    this.app.use('/api/v1/ai', aiRoutes);
    this.app.use('/api/v1/reminders', reminderRoutes);
    this.app.use('/api/v1/preferences', preferencesRoutes);

    // API documentation endpoint
    this.app.get('/api/v1', (req: any, res: any) => {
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

  private initializeErrorHandling(): void {
    // 404 handler
    this.app.use(notFoundHandler);
    
    // Global error handler
    this.app.use(errorHandler);
  }

  public async initialize(): Promise<void> {
    try {
      // Initialize database connection
      await DatabaseConnection.connect();
      console.log('✓ Database connected');

      // Create basic schema directly
      console.log('Setting up database schema...');
      const db = DatabaseConnection.getDb();
      
      await new Promise<void>((resolve, reject) => {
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
            } else {
              console.log('✓ Database schema ready');
              resolve();
            }
          });
        });
      });

      // Initialize default data
      await this.initializeDefaultData();

      console.log('✓ Application initialized successfully');
    } catch (error) {
      console.error('Failed to initialize application:', error);
      throw error;
    }
  }

  private async initializeDefaultData(): Promise<void> {
    try {
      const { TagService } = await import('./services/TagService');
      const tagService = new TagService();
      await tagService.initializeDefaultTags();
      console.log('✓ Default data initialized');
    } catch (error) {
      console.warn('Failed to initialize default data:', error);
    }
  }

  public listen(): void {
    this.app.listen(this.port, () => {
      console.log(`🚀 Server running on port ${this.port}`);
      console.log(`📖 API documentation: http://localhost:${this.port}/api/v1`);
      console.log(`🏥 Health check: http://localhost:${this.port}/health`);
    });
  }

  public getApp(): express.Application {
    return this.app;
  }
}

export default App;