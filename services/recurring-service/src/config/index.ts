export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3003', 10),
  logLevel: process.env.LOG_LEVEL || 'info',
  
  database: {
    url: process.env.DATABASE_URL || 'postgresql://admin:password@localhost:5432/phase5',
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
    user: process.env.POSTGRES_USER || 'admin',
    password: process.env.POSTGRES_PASSWORD || 'password',
    database: process.env.POSTGRES_DB || 'phase5',
    poolMax: parseInt(process.env.DATABASE_POOL_MAX || '20', 10),
    poolMin: parseInt(process.env.DATABASE_POOL_MIN || '5', 10),
    connectionTimeout: parseInt(process.env.DATABASE_CONNECTION_TIMEOUT || '5000', 10)
  },
  
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379'
  },
  
  dapr: {
    httpHost: process.env.DAPR_HTTP_HOST || '127.0.0.1',
    httpPort: parseInt(process.env.DAPR_HTTP_PORT || '3500', 10),
    grpcPort: parseInt(process.env.DAPR_GRPC_PORT || '50001', 10),
    appId: process.env.DAPR_APP_ID || 'recurring-service',
    appPort: parseInt(process.env.DAPR_APP_PORT || '3003', 10)
  },
  
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-key-change-in-production'
  },
  
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Authorization', 'Content-Type']
  },
  
  features: {
    tracing: process.env.ENABLE_TRACING === 'true',
    metrics: process.env.ENABLE_METRICS !== 'false'
  }
};
