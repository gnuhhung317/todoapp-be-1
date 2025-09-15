import { CustomError } from './errorHandler';

export function validateEnv(): void {
  const requiredVars = ['GEMINI_API_KEY'];
  const missingVars: string[] = [];

  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      missingVars.push(varName);
    }
  }

  if (missingVars.length > 0) {
    throw new CustomError(
      `Missing required environment variables: ${missingVars.join(', ')}`,
      500,
      'MISSING_ENV_VARS',
      { missingVars }
    );
  }

  // Validate numeric environment variables
  const numericVars = [
    { name: 'PORT', defaultValue: '3001' },
    { name: 'RATE_LIMIT_WINDOW_MS', defaultValue: '900000' },
    { name: 'RATE_LIMIT_MAX_REQUESTS', defaultValue: '100' }
  ];

  for (const { name, defaultValue } of numericVars) {
    const value = process.env[name] || defaultValue;
    const numValue = parseInt(value, 10);
    
    if (isNaN(numValue) || numValue <= 0) {
      throw new CustomError(
        `Invalid environment variable ${name}: must be a positive number`,
        500,
        'INVALID_ENV_VAR',
        { variable: name, value }
      );
    }
  }

  console.log('✓ Environment variables validated');
}