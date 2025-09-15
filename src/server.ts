import dotenv from 'dotenv';
import App from './app';

// Load environment variables
dotenv.config();

const app = new App();

async function startServer() {
  try {
    // Initialize the application (database, migrations, etc.)
    await app.initialize();
    
    // Start listening for requests
    app.listen();
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start the server
startServer();