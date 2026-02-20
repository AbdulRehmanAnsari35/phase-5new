import { Router, Request, Response } from 'express';
import { logger } from '../utils/logger';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  logger.info('Getting all tasks');
  res.json({ tasks: [], message: 'Task list endpoint', timestamp: new Date().toISOString() });
});

router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  logger.info(`Getting task: ${id}`);
  res.json({ task: { id }, message: 'Get task endpoint', timestamp: new Date().toISOString() });
});

router.post('/', (req: Request, res: Response) => {
  const taskData = req.body;
  logger.info('Creating new task', taskData);
  res.status(201).json({ task: { id: 'new-task-id', ...taskData }, message: 'Create task endpoint', timestamp: new Date().toISOString() });
});

router.put('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  logger.info(`Updating task: ${id}`);
  res.json({ task: { id }, message: 'Update task endpoint', timestamp: new Date().toISOString() });
});

router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  logger.info(`Deleting task: ${id}`);
  res.status(204).send();
});

export { router as taskRoutes };
