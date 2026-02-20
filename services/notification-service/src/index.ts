import express, { Application, Request, Response } from 'express';
import { DaprClient, CommunicationProtocol } from '@dapr/dapr';
import { logger } from './utils/logger';

const app: Application = express();
app.use(express.json());

const daprHost = process.env.DAPR_HTTP_HOST || '127.0.0.1';
const daprPort = process.env.DAPR_HTTP_PORT || '3500';
const daprClient = new DaprClient(daprHost, daprPort, CommunicationProtocol.HTTP);

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    service: 'notification-service',
    timestamp: new Date().toISOString()
  });
});

// Subscribe to notification events (Dapr subscription)
app.post('/notifications', async (req: Request, res: Response) => {
  const event = req.body;
  logger.info('Received notification event:', event);
  
  // Process notification (email, push, SMS)
  const notification = {
    id: event.id || Date.now().toString(),
    type: event.type || 'info',
    message: event.message || 'No message',
    recipient: event.recipient,
    sentAt: new Date().toISOString()
  };
  
  logger.info('Notification sent:', notification);
  res.status(200).json({ success: true, notification });
});

// Publish notification event via Dapr Pub/Sub
app.post('/api/v1/notifications/publish', async (req: Request, res: Response) => {
  try {
    const { topic, data } = req.body;
    
    await daprClient.pubsub.publish('pubsub', topic, data);
    logger.info(`Published event to topic: ${topic}`);
    
    res.json({ success: true, message: 'Event published' });
  } catch (error: any) {
    logger.error('Error publishing event:', error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => {
  logger.info(`Notification Service started on port ${PORT}`);
});

export default app;
