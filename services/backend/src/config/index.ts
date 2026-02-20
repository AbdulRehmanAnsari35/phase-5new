export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  logLevel: process.env.LOG_LEVEL || 'info',
  
  database: {
    url: process.env.DATABASE_URL || 'postgresql://admin:password@localhost:5432/phase5'
  },
  
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379'
  },
  
  dapr: {
    httpHost: process.env.DAPR_HTTP_HOST || '127.0.0.1',
    httpPort: parseInt(process.env.DAPR_HTTP_PORT || '3500', 10),
    grpcPort: parseInt(process.env.DAPR_GRPC_PORT || '50001', 10),
    appId: process.env.DAPR_APP_ID || 'backend'
  },
  
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-key'
  },
  
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Authorization', 'Content-Type']
  }
};
