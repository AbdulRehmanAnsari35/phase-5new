import express, { Application, Request, Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import { logger } from './utils/logger';

const app: Application = express();
app.use(express.json());

const PORT = process.env.PORT || 3005;
const server = createServer(app);

// WebSocket Server
const wss = new WebSocketServer({ server, path: '/ws' });

// Connected clients map
const clients = new Map<string, WebSocket>();

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    service: 'websocket-service',
    connectedClients: clients.size,
    timestamp: new Date().toISOString()
  });
});

// Broadcast endpoint
app.post('/api/v1/broadcast', (req: Request, res: Response) => {
  const { message, type } = req.body;
  
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type, message, timestamp: new Date().toISOString() }));
    }
  });
  
  logger.info(`Broadcasted message to ${clients.size} clients`);
  res.json({ success: true, sentTo: clients.size });
});

wss.on('connection', (ws: WebSocket, req: Request) => {
  const clientId = Date.now().toString();
  clients.set(clientId, ws);
  
  logger.info(`Client connected: ${clientId} (Total: ${clients.size})`);
  
  // Send welcome message
  ws.send(JSON.stringify({
    type: 'welcome',
    clientId,
    message: 'Connected to Phase V WebSocket',
    timestamp: new Date().toISOString()
  }));
  
  ws.on('message', (data: Buffer) => {
    try {
      const message = JSON.parse(data.toString());
      logger.info(`Message from ${clientId}:`, message);
      
      // Echo back with acknowledgment
      ws.send(JSON.stringify({
        type: 'ack',
        originalMessage: message,
        processedAt: new Date().toISOString()
      }));
      
      // Broadcast to other clients
      broadcast(clientId, message);
    } catch (error) {
      logger.error('Error processing message:', error);
    }
  });
  
  ws.on('close', () => {
    clients.delete(clientId);
    logger.info(`Client disconnected: ${clientId} (Total: ${clients.size})`);
  });
  
  ws.on('error', (error) => {
    logger.error(`WebSocket error for ${clientId}:`, error);
  });
});

function broadcast(excludeId: string, message: any) {
  const data = JSON.stringify({
    type: 'broadcast',
    from: excludeId,
    message,
    timestamp: new Date().toISOString()
  });
  
  clients.forEach((client, id) => {
    if (id !== excludeId && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

server.listen(PORT, () => {
  logger.info(`WebSocket Service started on port ${PORT}`);
  logger.info(`WebSocket endpoint: ws://localhost:${PORT}/ws`);
});

export default app;
