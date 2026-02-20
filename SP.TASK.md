# SP.TASK — Phase V Task Management Specification

**Document Version:** 1.0.0  
**Status:** Approved  
**Date:** February 19, 2026  
**Related:** SP.CONSTITUTION.md, SP.SPECIFY.md, SP.PLAN.md  

---

## Table of Contents

1. [Task Domain Overview](#1-task-domain-overview)
2. [Task Data Model](#2-task-data-model)
3. [Task Lifecycle](#3-task-lifecycle)
4. [Priority System](#4-priority-system)
5. [Tagging System](#5-tagging-system)
6. [Search Specification](#6-search-specification)
7. [Filter Specification](#7-filter-specification)
8. [Sort Specification](#8-sort-specification)
9. [Task Operations API](#9-task-operations-api)
10. [Task Events](#10-task-events)
11. [Task Validation Rules](#11-task-validation-rules)
12. [Task Performance Requirements](#12-task-performance-requirements)

---

## 1. Task Domain Overview

### 1.1 Purpose

The Task domain is the core foundation of the Phase V platform. It provides a comprehensive task management system that supports:

- Complete CRUD operations for tasks
- Advanced priority management (P0-P3)
- Flexible tagging and categorization
- Full-text search across task content
- Multi-parameter filtering
- Customizable sorting
- Due date tracking and management
- Metadata extensibility
- Parent-child task relationships
- Task templates and recurrence

### 1.2 Task Intelligence Features

```
┌─────────────────────────────────────────────────────────────────┐
│                    Task Intelligence System                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Priority   │  │     Tags     │  │    Search    │          │
│  │  Management  │  │   System     │  │    Engine    │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Filtering  │  │    Sorting   │  │  Due Date    │          │
│  │   Engine     │  │   Engine     │  │   Tracking   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Templates  │  │  Parent-Child│  │   Metadata   │          │
│  │   System     │  │  Relations   │  │  Extensibility│         │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 1.3 Task Service Boundaries

**Responsibilities:**
- Task CRUD operations
- Priority assignment and updates
- Tag management
- Search indexing and querying
- Filter and sort processing
- Task status transitions
- Event publishing for task changes

**Not Responsibilities:**
- Reminder scheduling (Reminder Service)
- Recurring pattern management (Recurring Service)
- User authentication (Auth Service)
- Notification delivery (Notification Service)

---

## 2. Task Data Model

### 2.1 Core Task Entity

```typescript
interface Task {
  // Identity
  id: string;                    // UUID v4, primary key
  userId: string;                // UUID v4, owner reference
  
  // Core Properties
  title: string;                 // 1-255 characters, required
  description: string | null;    // 0-5000 characters, optional
  status: TaskStatus;            // Current lifecycle state
  priority: TaskPriority;        // Priority level (0-3)
  
  // Time Tracking
  dueDate: string | null;        // ISO 8601 timestamp, optional
  createdAt: string;             // ISO 8601 timestamp, auto-generated
  updatedAt: string;             // ISO 8601 timestamp, auto-updated
  completedAt: string | null;    // ISO 8601 timestamp, when completed
  deletedAt: string | null;      // ISO 8601 timestamp, soft delete
  
  // Organization
  tags: string[];                // Array of tag names, max 10
  parentTaskId: string | null;   // UUID v4, for sub-tasks
  childTaskIds: string[];        // UUID v4[], derived field
  
  // Extensibility
  metadata: TaskMetadata;        // Arbitrary JSON data
  
  // Computed Fields (not stored, calculated on read)
  isOverdue: boolean;            // True if dueDate < now and not completed
  timeToDue: number | null;      // Milliseconds until due
  timeToComplete: number | null; // Milliseconds from create to complete
  subTaskCount: number;          // Number of child tasks
  completedSubTaskCount: number; // Number of completed child tasks
}
```

### 2.2 Task Status Enum

```typescript
enum TaskStatus {
  PENDING = 'pending',           // Default state, task not started
  IN_PROGRESS = 'in_progress',   // Actively being worked on
  COMPLETED = 'completed',       // Task finished successfully
  CANCELLED = 'cancelled'        // Task abandoned/won't do
}
```

**Status Transition Rules:**

```
┌─────────────────────────────────────────────────────────────┐
│                   Task Status Transitions                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│                    ┌─────────────┐                          │
│              ┌────>│   PENDING   │<────┐                    │
│              │     └─────────────┘     │                    │
│              │            │            │                    │
│              │            ▼            │                    │
│              │     ┌─────────────┐     │                    │
│              │     │ IN_PROGRESS │     │                    │
│              │     └─────────────┘     │                    │
│              │            │            │                    │
│              │      ┌─────┴─────┐      │                    │
│              │      │           │      │                    │
│              ▼      ▼           │      │                    │
│     ┌─────────────┐    ┌─────────────┐                     │
│     │  COMPLETED  │    │  CANCELLED  │                     │
│     └─────────────┘    └─────────────┘                     │
│          │                  │                               │
│          └────────┬─────────┘                               │
│                   │                                         │
│                   ▼                                         │
│            (Terminal States)                                │
│                                                              │
│  Valid Transitions:                                         │
│  - pending → in_progress, completed, cancelled              │
│  - in_progress → pending, completed, cancelled              │
│  - completed → pending (reopen)                             │
│  - cancelled → pending (reopen)                             │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 2.3 Task Priority Enum

```typescript
enum TaskPriority {
  P0 = 0,  // Critical - Do immediately (red)
  P1 = 1,  // High - Do today (orange)
  P2 = 2,  // Normal - Do this week (yellow/blue)
  P3 = 3   // Low - Do when possible (gray)
}
```

**Priority Guidelines:**

| Priority | Name | Color | SLA | Example |
|----------|------|-------|-----|---------|
| P0 | Critical | Red | < 4 hours | Production outage, urgent client issue |
| P1 | High | Orange | < 24 hours | Important deadline, blocker for others |
| P2 | Normal | Blue | < 1 week | Regular work items, planned tasks |
| P3 | Low | Gray | No rush | Nice to have, future improvements |

### 2.4 Task Metadata Schema

```typescript
interface TaskMetadata {
  // Source tracking
  source?: 'manual' | 'import' | 'api' | 'recurring' | 'template';
  sourceId?: string;             // External system reference
  
  // Recurring task info
  recurringPatternId?: string;   // If generated from recurring pattern
  instanceNumber?: number;       // Which instance in recurring series
  parentTaskId?: string;         // Original recurring task
  
  // Custom fields
  customFields?: Record<string, any>;
  
  // Integration data
  externalUrl?: string;          // Link to external system
  externalId?: string;           // ID in external system
  
  // Estimation
  estimatedHours?: number;       // Time estimate
  actualHours?: number;          // Actual time spent
  
  // Any other extensible data
  [key: string]: any;
}
```

### 2.5 Database Schema

```sql
-- Main tasks table
CREATE TABLE tasks (
    -- Identity
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    
    -- Core Properties
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    priority INTEGER NOT NULL DEFAULT 2,
    
    -- Time Tracking
    due_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    deleted_at TIMESTAMP WITH TIME ZONE,
    
    -- Organization
    tags TEXT[] DEFAULT '{}',
    parent_task_id UUID REFERENCES tasks(id),
    
    -- Extensibility
    metadata JSONB DEFAULT '{}',
    
    -- Constraints
    CONSTRAINT valid_title_length CHECK (LENGTH(title) >= 1 AND LENGTH(title) <= 255),
    CONSTRAINT valid_description_length CHECK (description IS NULL OR LENGTH(description) <= 5000),
    CONSTRAINT valid_tags_count CHECK (array_length(tags, 1) IS NULL OR array_length(tags, 1) <= 10),
    CONSTRAINT valid_priority CHECK (priority >= 0 AND priority <= 3),
    CONSTRAINT valid_status CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    CONSTRAINT valid_dates CHECK (
        completed_at IS NULL OR completed_at >= created_at
    )
);

-- Indexes for common queries
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority, due_date ASC);
CREATE INDEX idx_tasks_due_date ON tasks(due_date) WHERE status NOT IN ('completed', 'cancelled');
CREATE INDEX idx_tasks_created_at ON tasks(created_at DESC);
CREATE INDEX idx_tasks_updated_at ON tasks(updated_at DESC);
CREATE INDEX idx_tasks_completed_at ON tasks(completed_at) WHERE completed_at IS NOT NULL;
CREATE INDEX idx_tasks_tags ON tasks USING GIN(tags);
CREATE INDEX idx_tasks_metadata ON tasks USING GIN(metadata);
CREATE INDEX idx_tasks_parent ON tasks(parent_task_id) WHERE parent_task_id IS NOT NULL;

-- Full-text search index
CREATE INDEX idx_tasks_search ON tasks USING GIN(
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(array_to_string(tags, ' '), '')), 'C')
);

-- Trigger for updated_at
CREATE TRIGGER tasks_updated_at_trigger
    BEFORE UPDATE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

---

## 3. Task Lifecycle

### 3.1 Task Creation Flow

```typescript
interface TaskCreationFlow {
  /**
   * Step-by-step task creation process
   */
  async createTask(dto: CreateTaskDTO, user: User): Promise<Task> {
    // Step 1: Validate input
    const validation = validateCreateTask(dto);
    if (!validation.valid) {
      throw new ValidationError(validation.errors);
    }
    
    // Step 2: Check for duplicates (optional)
    const duplicate = await this.checkDuplicate(dto.title, user.id);
    if (duplicate) {
      logger.warn({ duplicateId: duplicate.id }, 'Potential duplicate task');
    }
    
    // Step 3: Generate task ID
    const taskId = generateUUID();
    
    // Step 4: Build task entity
    const task: Task = {
      id: taskId,
      userId: user.id,
      title: dto.title.trim(),
      description: dto.description?.trim() || null,
      status: 'pending',
      priority: dto.priority ?? 2,
      dueDate: dto.dueDate || null,
      tags: (dto.tags || []).map(t => t.trim().toLowerCase()),
      parentTaskId: dto.parentTaskId || null,
      metadata: {
        source: dto.metadata?.source || 'manual',
        ...dto.metadata
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null,
      deletedAt: null
    };
    
    // Step 5: Persist to database
    await this.taskRepository.create(task);
    
    // Step 6: Update search index
    await this.searchIndex.index(task);
    
    // Step 7: Publish event
    await this.eventPublisher.publishTaskCreated(task);
    
    // Step 8: Create reminder if due date exists
    if (task.dueDate) {
      await this.reminderService.createReminder({
        taskId: task.id,
        userId: user.id,
        dueDate: task.dueDate
      });
    }
    
    return task;
  }
}
```

### 3.2 Task Update Flow

```typescript
interface TaskUpdateFlow {
  /**
   * Update task with change tracking
   */
  async updateTask(
    taskId: string,
    updates: UpdateTaskDTO,
    user: User
  ): Promise<Task> {
    // Step 1: Get existing task
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError('Task not found');
    }
    
    // Step 2: Verify ownership
    if (task.userId !== user.id) {
      throw new ForbiddenError('Cannot update another user\'s task');
    }
    
    // Step 3: Validate updates
    const validation = validateUpdateTask(updates);
    if (!validation.valid) {
      throw new ValidationError(validation.errors);
    }
    
    // Step 4: Track changes for events
    const changes: TaskChange[] = [];
    
    if (updates.title !== undefined && updates.title !== task.title) {
      changes.push({
        field: 'title',
        oldValue: task.title,
        newValue: updates.title
      });
    }
    
    if (updates.priority !== undefined && updates.priority !== task.priority) {
      changes.push({
        field: 'priority',
        oldValue: task.priority,
        newValue: updates.priority
      });
    }
    
    // ... track other changes
    
    // Step 5: Apply updates
    const updatedTask = await this.taskRepository.update(taskId, {
      ...updates,
      updatedAt: new Date().toISOString()
    });
    
    // Step 6: Update search index
    await this.searchIndex.update(updatedTask);
    
    // Step 7: Publish event if changes made
    if (changes.length > 0) {
      await this.eventPublisher.publishTaskUpdated(updatedTask, changes);
    }
    
    return updatedTask;
  }
}
```

### 3.3 Task Completion Flow

```typescript
interface TaskCompletionFlow {
  /**
   * Mark task as completed
   */
  async completeTask(taskId: string, user: User): Promise<Task> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError('Task not found');
    }
    
    if (task.userId !== user.id) {
      throw new ForbiddenError('Cannot complete another user\'s task');
    }
    
    // Complete all sub-tasks
    const subTasks = await this.taskRepository.findByParent(taskId);
    for (const subTask of subTasks) {
      if (subTask.status !== 'completed') {
        await this.taskRepository.update(subTask.id, {
          status: 'completed',
          completedAt: new Date().toISOString()
        });
      }
    }
    
    // Update main task
    const completedTask = await this.taskRepository.update(taskId, {
      status: 'completed',
      completedAt: new Date().toISOString()
    });
    
    // Cancel pending reminders
    await this.reminderService.cancelReminders(taskId);
    
    // Publish event
    await this.eventPublisher.publishTaskCompleted(completedTask);
    
    return completedTask;
  }
}
```

### 3.4 Task Deletion Flow (Soft Delete)

```typescript
interface TaskDeletionFlow {
  /**
   * Soft delete task (preserves data for recovery)
   */
  async deleteTask(taskId: string, user: User): Promise<void> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError('Task not found');
    }
    
    if (task.userId !== user.id) {
      throw new ForbiddenError('Cannot delete another user\'s task');
    }
    
    // Soft delete - set deleted_at timestamp
    await this.taskRepository.update(taskId, {
      deletedAt: new Date().toISOString()
    });
    
    // Remove from search index
    await this.searchIndex.remove(taskId);
    
    // Delete all sub-tasks
    const subTasks = await this.taskRepository.findByParent(taskId);
    for (const subTask of subTasks) {
      await this.deleteTask(subTask.id, user);
    }
    
    // Cancel reminders
    await this.reminderService.cancelReminders(taskId);
    
    // Publish event
    await this.eventPublisher.publishTaskDeleted(task);
  }
  
  /**
   * Hard delete (permanent, for data retention compliance)
   */
  async hardDeleteTask(taskId: string): Promise<void> {
    // Only allow hard delete after 30 days soft delete
    const task = await this.taskRepository.findByIdIncludingDeleted(taskId);
    if (!task) {
      throw new NotFoundError('Task not found');
    }
    
    const deletedAt = new Date(task.deletedAt);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    if (deletedAt > thirtyDaysAgo) {
      throw new ForbiddenError('Task must be soft-deleted for 30 days before hard delete');
    }
    
    await this.taskRepository.hardDelete(taskId);
  }
}
```

---

## 4. Priority System

### 4.1 Priority Assignment Rules

```typescript
interface PrioritySystem {
  /**
   * Default priority assignment based on task properties
   */
  suggestPriority(dto: CreateTaskDTO): TaskPriority {
    let priority = TaskPriority.P2; // Default normal
    
    // Due date urgency
    if (dto.dueDate) {
      const hoursUntilDue = this.getHoursUntilDue(dto.dueDate);
      if (hoursUntilDue < 4) {
        priority = TaskPriority.P0;
      } else if (hoursUntilDue < 24) {
        priority = Math.min(priority, TaskPriority.P1);
      }
    }
    
    // Title keywords (simple NLP)
    const urgentKeywords = ['urgent', 'asap', 'emergency', 'critical', 'immediately'];
    const titleLower = dto.title.toLowerCase();
    if (urgentKeywords.some(k => titleLower.includes(k))) {
      priority = Math.min(priority, TaskPriority.P1);
    }
    
    // Parent task priority inheritance
    if (dto.parentTaskId) {
      const parent = await this.taskRepository.findById(dto.parentTaskId);
      if (parent) {
        priority = Math.min(priority, parent.priority);
      }
    }
    
    return priority;
  }
  
  /**
   * Auto-escalate priority based on approaching deadline
   */
  async autoEscalatePriorities(): Promise<void> {
    const tasks = await this.taskRepository.findOverdueTasks();
    
    for (const task of tasks) {
      const hoursOverdue = this.getHoursOverdue(task.dueDate);
      
      if (hoursOverdue > 72 && task.priority > TaskPriority.P0) {
        await this.taskRepository.update(task.id, {
          priority: TaskPriority.P0
        });
        
        await this.eventPublisher.publishTaskPriorityChanged(
          task,
          task.priority,
          TaskPriority.P0
        );
      } else if (hoursOverdue > 24 && task.priority > TaskPriority.P1) {
        await this.taskRepository.update(task.id, {
          priority: TaskPriority.P1
        });
        
        await this.eventPublisher.publishTaskPriorityChanged(
          task,
          task.priority,
          TaskPriority.P1
        );
      }
    }
  }
}
```

### 4.2 Priority Distribution Analytics

```typescript
interface PriorityAnalytics {
  /**
   * Calculate priority distribution for user
   */
  async getPriorityDistribution(userId: string): Promise<PriorityDistribution> {
    const tasks = await this.taskRepository.findByUserId(userId, {
      status: ['pending', 'in_progress']
    });
    
    const distribution = {
      p0: tasks.filter(t => t.priority === 0).length,
      p1: tasks.filter(t => t.priority === 1).length,
      p2: tasks.filter(t => t.priority === 2).length,
      p3: tasks.filter(t => t.priority === 3).length,
      total: tasks.length
    };
    
    // Calculate percentages
    distribution.p0Percent = (distribution.p0 / distribution.total) * 100;
    distribution.p1Percent = (distribution.p1 / distribution.total) * 100;
    distribution.p2Percent = (distribution.p2 / distribution.total) * 100;
    distribution.p3Percent = (distribution.p3 / distribution.total) * 100;
    
    // Health check - too many P0/P1 is unhealthy
    distribution.healthScore = this.calculateHealthScore(distribution);
    
    return distribution;
  }
  
  /**
   * Ideal priority distribution
   * P0: 0-5%, P1: 10-20%, P2: 50-60%, P3: 20-30%
   */
  calculateHealthScore(dist: PriorityDistribution): number {
    const p0Ideal = 0.05;
    const p1Ideal = 0.15;
    
    const p0Ratio = dist.p0 / dist.total;
    const p1Ratio = dist.p1 / dist.total;
    
    // Penalize too many critical/high priority tasks
    if (p0Ratio > 0.15) return 20; // Unhealthy
    if (p0Ratio > 0.10) return 40;
    if (p0Ratio + p1Ratio > 0.40) return 60;
    if (p0Ratio > p0Ideal * 2) return 70;
    
    return 100; // Healthy distribution
  }
}
```

### 4.3 Priority Color Coding

```typescript
const PriorityConfig = {
  [TaskPriority.P0]: {
    name: 'Critical',
    color: '#EF4444',      // Red-500
    bgColor: '#FEE2E2',    // Red-100
    icon: '🔴',
    sla: '4 hours',
    description: 'Do immediately'
  },
  [TaskPriority.P1]: {
    name: 'High',
    color: '#F97316',      // Orange-500
    bgColor: '#FFEDD5',    // Orange-100
    icon: '🟠',
    sla: '24 hours',
    description: 'Do today'
  },
  [TaskPriority.P2]: {
    name: 'Normal',
    color: '#3B82F6',      // Blue-500
    bgColor: '#DBEAFE',    // Blue-100
    icon: '🔵',
    sla: '1 week',
    description: 'Do this week'
  },
  [TaskPriority.P3]: {
    name: 'Low',
    color: '#6B7280',      // Gray-500
    bgColor: '#F3F4F6',    // Gray-100
    icon: '⚪',
    sla: 'No rush',
    description: 'Do when possible'
  }
};
```

---

## 5. Tagging System

### 5.1 Tag Structure

```typescript
interface Tag {
  name: string;              // Tag identifier, lowercase
  color?: string;            // Hex color code
  description?: string;      // Optional description
  createdAt: string;         // ISO 8601
  usageCount: number;        // Number of tasks using this tag
}

interface TagConstraints {
  maxTagsPerTask: 10;
  maxTagNameLength: 50;
  allowedCharacters: /^[a-z0-9\-_]+$/;  // lowercase, numbers, hyphens, underscores
  reservedTags: ['system', 'deleted', 'archived'];  // Cannot be used
}
```

### 5.2 Tag Operations

```typescript
interface TagOperations {
  /**
   * Add tags to task
   */
  async addTags(taskId: string, tagNames: string[], user: User): Promise<Task> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError('Task not found');
    }
    
    // Validate tags
    const validatedTags = await this.validateTags(tagNames);
    
    // Check max tags constraint
    if (task.tags.length + validatedTags.length > 10) {
      throw new ValidationError('Cannot exceed 10 tags per task');
    }
    
    // Add new tags (no duplicates)
    const newTags = [...new Set([...task.tags, ...validatedTags])];
    
    const updatedTask = await this.taskRepository.update(taskId, {
      tags: newTags
    });
    
    // Update search index
    await this.searchIndex.update(updatedTask);
    
    return updatedTask;
  }
  
  /**
   * Remove tags from task
   */
  async removeTags(taskId: string, tagNames: string[], user: User): Promise<Task> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError('Task not found');
    }
    
    const newTags = task.tags.filter(t => !tagNames.includes(t));
    
    const updatedTask = await this.taskRepository.update(taskId, {
      tags: newTags
    });
    
    await this.searchIndex.update(updatedTask);
    
    return updatedTask;
  }
  
  /**
   * Get user's most used tags
   */
  async getTopTags(userId: string, limit: number = 20): Promise<Tag[]> {
    const tags = await this.taskRepository.getTopTags(userId, limit);
    return tags.map(t => ({
      name: t.tag,
      usageCount: t.count,
      createdAt: t.first_used,
      color: this.suggestColor(t.tag)
    }));
  }
  
  /**
   * Suggest tags based on task content
   */
  suggestTags(title: string, description: string): string[] {
    const suggestions: string[] = [];
    const text = `${title} ${description}`.toLowerCase();
    
    // Keyword-based suggestions
    if (text.includes('bug') || text.includes('fix')) {
      suggestions.push('bug');
    }
    if (text.includes('feature') || text.includes('enhancement')) {
      suggestions.push('feature');
    }
    if (text.includes('urgent') || text.includes('asap')) {
      suggestions.push('urgent');
    }
    if (text.includes('meeting') || text.includes('call')) {
      suggestions.push('meeting');
    }
    if (text.includes('email') || text.includes('reply')) {
      suggestions.push('email');
    }
    
    return suggestions.slice(0, 5);
  }
}
```

### 5.3 Tag Color Suggestions

```typescript
interface TagColorSystem {
  /**
   * Generate consistent color from tag name
   */
  generateColor(tagName: string): string {
    // Hash the tag name to get consistent color
    let hash = 0;
    for (let i = 0; i < tagName.length; i++) {
      hash = tagName.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    // Generate HSL color
    const hue = hash % 360;
    const saturation = 65;
    const lightness = 45;
    
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  }
  
  /**
   * Predefined tag colors for common tags
   */
  predefinedColors: Record<string, string> = {
    'bug': '#EF4444',        // Red
    'feature': '#3B82F6',    // Blue
    'documentation': '#10B981', // Green
    'urgent': '#F97316',     // Orange
    'meeting': '#8B5CF6',    // Purple
    'email': '#06B6D4',      // Cyan
    'review': '#EC4899',     // Pink
    'research': '#14B8A6',   // Teal
    'planning': '#F59E0B',   // Amber
    'personal': '#6366F1'    // Indigo
  };
}
```

---

## 6. Search Specification

### 6.1 Search Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Task Search Architecture                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐     ┌─────────────┐     ┌─────────────┐       │
│  │   Query     │────>│   Search    │────>│  PostgreSQL │       │
│  │   Parser    │     │   Builder   │     │   GIN Index │       │
│  └─────────────┘     └─────────────┘     └─────────────┘       │
│         │                   │                   │               │
│         ▼                   ▼                   ▼               │
│  ┌─────────────┐     ┌─────────────┐     ┌─────────────┐       │
│  │  Natural    │     │   Filter    │     │   Result    │       │
│  │  Language   │     │   Merger    │     │   Ranking   │       │
│  │  Processing │     │             │     │             │       │
│  └─────────────┘     └─────────────┘     └─────────────┘       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 Search Query Syntax

```typescript
interface SearchSyntax {
  /**
   * Supported search operators
   */
  operators: {
    // Exact match
    '"exact phrase"': 'Search for exact phrase',
    
    // Exclude terms
    '-term': 'Exclude tasks containing term',
    
    // Required terms
    '+term': 'Must include term',
    
    // Field-specific search
    'title:keyword': 'Search only in title',
    'description:keyword': 'Search only in description',
    'tag:work': 'Search tasks with tag "work"',
    'status:pending': 'Search by status',
    'priority:high': 'Search by priority',
    
    // Date ranges
    'due:before:2024-01-01': 'Due before date',
    'due:after:2024-01-01': 'Due after date',
    'created:lastweek': 'Created last week',
    
    // Special filters
    'is:overdue': 'Overdue tasks',
    'is:completed': 'Completed tasks',
    'has:attachment': 'Tasks with attachments',
    'has:subtasks': 'Tasks with sub-tasks'
  };
  
  /**
   * Parse search query
   */
  parseQuery(query: string): SearchCriteria {
    const criteria: SearchCriteria = {
      keywords: [],
      excludeKeywords: [],
      fields: {},
      filters: {}
    };
    
    // Parse exact phrases
    const phraseRegex = /"([^"]+)"/g;
    let match;
    while ((match = phraseRegex.exec(query)) !== null) {
      criteria.keywords.push(match[1]);
    }
    
    // Parse field-specific searches
    const fieldRegex = /(\w+):(\S+)/g;
    while ((match = fieldRegex.exec(query)) !== null) {
      const [, field, value] = match;
      if (['title', 'description', 'tag', 'status', 'priority'].includes(field)) {
        criteria.fields[field] = value;
      }
    }
    
    // Parse exclude terms
    const excludeRegex = /-(\S+)/g;
    while ((match = excludeRegex.exec(query)) !== null) {
      criteria.excludeKeywords.push(match[1]);
    }
    
    // Parse special filters
    if (query.includes('is:overdue')) {
      criteria.filters.isOverdue = true;
    }
    if (query.includes('is:completed')) {
      criteria.filters.status = 'completed';
    }
    
    // Remaining keywords
    const remaining = query
      .replace(phraseRegex, '')
      .replace(fieldRegex, '')
      .replace(excludeRegex, '')
      .trim()
      .split(/\s+/)
      .filter(k => k.length > 0);
    
    criteria.keywords.push(...remaining);
    
    return criteria;
  }
}
```

### 6.3 Full-Text Search Implementation

```typescript
interface FullTextSearch {
  /**
   * Search tasks with full-text search
   */
  async search(
    userId: string,
    query: string,
    options: SearchOptions
  ): Promise<SearchResult> {
    const parsedCriteria = this.parseQuery(query);
    
    // Build search vector query
    const searchVector = this.buildSearchVector(parsedCriteria);
    
    // Execute search
    const sql = `
      SELECT 
        id,
        title,
        description,
        priority,
        status,
        due_date,
        tags,
        metadata,
        created_at,
        ts_rank(search_vector, websearch_to_tsquery('english', $1)) AS rank
      FROM tasks
      WHERE user_id = $2
        AND deleted_at IS NULL
        AND search_vector @@ websearch_to_tsquery('english', $1)
        ${this.buildFilterClause(parsedCriteria)}
      ORDER BY rank DESC, created_at DESC
      LIMIT $3 OFFSET $4
    `;
    
    const result = await this.pool.query(sql, [
      query,
      userId,
      options.limit || 20,
      options.offset || 0
    ]);
    
    // Get total count
    const countSql = `
      SELECT COUNT(*) FROM tasks
      WHERE user_id = $1
        AND deleted_at IS NULL
        AND search_vector @@ websearch_to_tsquery('english', $2)
    `;
    const countResult = await this.pool.query(countSql, [userId, query]);
    
    return {
      results: result.rows,
      total: parseInt(countResult.rows[0].count),
      query,
      parsedCriteria
    };
  }
  
  /**
   * Build search vector for a task
   */
  buildSearchVector(task: Task): string {
    const vectors: string[] = [];
    
    // Title (weight A - highest)
    vectors.push(`setweight(to_tsvector('english', '${this.escape(task.title)}'), 'A')`);
    
    // Description (weight B - high)
    if (task.description) {
      vectors.push(`setweight(to_tsvector('english', '${this.escape(task.description)}'), 'B')`);
    }
    
    // Tags (weight C - medium)
    if (task.tags && task.tags.length > 0) {
      vectors.push(`setweight(to_tsvector('english', '${task.tags.join(' ')}'), 'C')`);
    }
    
    return vectors.join(' || ');
  }
}
```

### 6.4 Search Result Ranking

```typescript
interface SearchRanking {
  /**
   * Calculate relevance score for search result
   */
  calculateRelevance(task: Task, query: string): number {
    let score = 0;
    
    // Title match (highest weight)
    if (this.matchesTitle(task.title, query)) {
      score += 100;
    }
    
    // Exact title match
    if (task.title.toLowerCase() === query.toLowerCase()) {
      score += 200;
    }
    
    // Description match
    if (task.description && this.matchesDescription(task.description, query)) {
      score += 50;
    }
    
    // Tag match
    if (task.tags.some(t => t.includes(query.toLowerCase()))) {
      score += 30;
    }
    
    // Priority boost (higher priority = higher rank)
    score += (4 - task.priority) * 10;
    
    // Recency boost
    const daysSinceCreation = this.getDaysSince(task.createdAt);
    if (daysSinceCreation < 7) {
      score += 20;
    } else if (daysSinceCreation < 30) {
      score += 10;
    }
    
    // Due date urgency
    if (task.dueDate && this.isDueSoon(task.dueDate)) {
      score += 15;
    }
    
    return score;
  }
}
```

---

## 7. Filter Specification

### 7.1 Filter Parameters

```typescript
interface TaskFilters {
  // Status filters
  status?: TaskStatus | TaskStatus[];
  isCompleted?: boolean;
  isActive?: boolean;
  
  // Priority filters
  priority?: TaskPriority | TaskPriority[];
  minPriority?: TaskPriority;
  maxPriority?: TaskPriority;
  
  // Date filters
  dueBefore?: string;        // ISO 8601
  dueAfter?: string;
  createdBefore?: string;
  createdAfter?: string;
  completedBefore?: string;
  completedAfter?: string;
  
  // Tag filters
  tags?: string[];           // Must have ALL these tags
  anyTags?: string[];        // Must have ANY of these tags
  excludeTags?: string[];    // Must NOT have these tags
  
  // Relationship filters
  hasParent?: boolean;
  hasSubTasks?: boolean;
  parentTaskId?: string;
  
  // Special filters
  isOverdue?: boolean;
  isDueToday?: boolean;
  isDueThisWeek?: boolean;
  hasNoDueDate?: boolean;
  
  // Metadata filters
  hasMetadata?: boolean;
  metadataKey?: string;      // Filter by metadata key existence
  metadataValue?: any;       // Filter by metadata value
  
  // Pagination
  limit?: number;
  offset?: number;
}
```

### 7.2 Filter Implementation

```typescript
interface FilterEngine {
  /**
   * Apply filters to query
   */
  applyFilters(
    query: QueryBuilder,
    filters: TaskFilters,
    userId: string
  ): QueryBuilder {
    let paramIndex = 1;
    
    // Always filter by user and soft delete
    query.andWhere('user_id = $' + paramIndex++, userId);
    query.andWhere('deleted_at IS NULL');
    
    // Status filter
    if (filters.status) {
      const statuses = Array.isArray(filters.status) ? filters.status : [filters.status];
      query.andWhere('status = ANY($' + paramIndex + ')', [statuses]);
      paramIndex++;
    }
    
    // Priority filter
    if (filters.priority !== undefined) {
      const priorities = Array.isArray(filters.priority) ? filters.priority : [filters.priority];
      query.andWhere('priority = ANY($' + paramIndex + ')', [priorities]);
      paramIndex++;
    }
    
    // Due date filters
    if (filters.dueBefore) {
      query.andWhere('due_date < $' + paramIndex++, filters.dueBefore);
    }
    if (filters.dueAfter) {
      query.andWhere('due_date > $' + paramIndex++, filters.dueAfter);
    }
    
    // Tag filters
    if (filters.tags && filters.tags.length > 0) {
      // Must have ALL tags
      query.andWhere('tags @> $' + paramIndex++, [filters.tags]);
    }
    if (filters.anyTags && filters.anyTags.length > 0) {
      // Must have ANY tag
      query.andWhere('tags && $' + paramIndex++, [filters.anyTags]);
    }
    if (filters.excludeTags && filters.excludeTags.length > 0) {
      // Must NOT have these tags
      query.andWhere('NOT tags && $' + paramIndex++, [filters.excludeTags]);
    }
    
    // Overdue filter
    if (filters.isOverdue) {
      query.andWhere('due_date < NOW()');
      query.andWhere('status NOT IN ($' + paramIndex + ')', ['completed', 'cancelled']);
      paramIndex++;
    }
    
    // Due today filter
    if (filters.isDueToday) {
      query.andWhere('due_date::date = CURRENT_DATE');
    }
    
    // Due this week
    if (filters.isDueThisWeek) {
      query.andWhere('due_date::date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7');
    }
    
    // No due date
    if (filters.hasNoDueDate) {
      query.andWhere('due_date IS NULL');
    }
    
    // Has sub-tasks
    if (filters.hasSubTasks) {
      query.andWhere('id IN (SELECT parent_task_id FROM tasks WHERE parent_task_id IS NOT NULL)');
    }
    
    return query;
  }
}
```

### 7.3 Quick Filters (Presets)

```typescript
interface QuickFilters {
  /**
   * Predefined filter presets for common use cases
   */
  presets: Record<string, TaskFilters> = {
    'all': {},
    
    'active': {
      status: ['pending', 'in_progress'],
      isCompleted: false
    },
    
    'completed': {
      status: 'completed'
    },
    
    'overdue': {
      isOverdue: true
    },
    
    'due-today': {
      isDueToday: true,
      status: ['pending', 'in_progress']
    },
    
    'due-this-week': {
      isDueThisWeek: true,
      status: ['pending', 'in_progress']
    },
    
    'no-due-date': {
      hasNoDueDate: true,
      status: ['pending', 'in_progress']
    },
    
    'high-priority': {
      priority: [0, 1]  // P0 and P1
    },
    
    'critical': {
      priority: 0  // P0 only
    },
    
    'with-subtasks': {
      hasSubTasks: true
    }
  };
  
  /**
   * Get filter preset by name
   */
  getPreset(name: string): TaskFilters | null {
    return this.presets[name] || null;
  }
  
  /**
   * Combine multiple presets
   */
  combinePresets(...presetNames: string[]): TaskFilters {
    const combined: TaskFilters = {};
    
    for (const name of presetNames) {
      const preset = this.getPreset(name);
      if (preset) {
        Object.assign(combined, preset);
      }
    }
    
    return combined;
  }
}
```

---

## 8. Sort Specification

### 8.1 Sort Fields

```typescript
interface SortOptions {
  /**
   * Available sort fields
   */
  fields: {
    createdAt: {
      field: 'created_at',
      description: 'Sort by creation time',
      defaultOrder: 'DESC',
      allowedOrders: ['ASC', 'DESC']
    };
    updatedAt: {
      field: 'updated_at',
      description: 'Sort by last update time',
      defaultOrder: 'DESC',
      allowedOrders: ['ASC', 'DESC']
    };
    dueDate: {
      field: 'due_date',
      description: 'Sort by due date (nulls last)',
      defaultOrder: 'ASC',
      allowedOrders: ['ASC', 'DESC'],
      nullHandling: 'LAST'
    };
    priority: {
      field: 'priority',
      description: 'Sort by priority (P0 first)',
      defaultOrder: 'ASC',
      allowedOrders: ['ASC', 'DESC']
    };
    title: {
      field: 'title',
      description: 'Sort alphabetically by title',
      defaultOrder: 'ASC',
      allowedOrders: ['ASC', 'DESC']
    };
    completedAt: {
      field: 'completed_at',
      description: 'Sort by completion time',
      defaultOrder: 'DESC',
      allowedOrders: ['ASC', 'DESC'],
      nullHandling: 'LAST'
    };
    relevance: {
      field: 'rank',
      description: 'Sort by search relevance (search only)',
      defaultOrder: 'DESC',
      allowedOrders: ['DESC']
    }
  };
  
  /**
   * Multi-field sorting
   */
  multiField: {
    enabled: true,
    maxFields: 3,
    separator: ',',
    orderSeparator: ':'
  };
}
```

### 8.2 Sort Implementation

```typescript
interface SortEngine {
  /**
   * Build ORDER BY clause
   */
  buildOrderBy(sortParams: string | SortSpec[]): string {
    if (typeof sortParams === 'string') {
      // Parse string format: "priority:asc,due_date:desc"
      return this.parseSortString(sortParams);
    }
    
    // Build from SortSpec array
    const clauses = sortParams.map(spec => {
      const field = this.validateField(spec.field);
      const order = spec.order || 'ASC';
      const nulls = spec.nulls || 'LAST';
      
      return `${field} ${order} NULLS ${nulls}`;
    });
    
    return `ORDER BY ${clauses.join(', ')}`;
  }
  
  /**
   * Default sort for different views
   */
  getDefaultSort(view: string): SortSpec[] {
    switch (view) {
      case 'inbox':
        return [
          { field: 'priority', order: 'ASC' },
          { field: 'due_date', order: 'ASC', nulls: 'LAST' },
          { field: 'created_at', order: 'DESC' }
        ];
      
      case 'completed':
        return [
          { field: 'completed_at', order: 'DESC', nulls: 'LAST' }
        ];
      
      case 'upcoming':
        return [
          { field: 'due_date', order: 'ASC' }
        ];
      
      case 'priority':
        return [
          { field: 'priority', order: 'ASC' },
          { field: 'created_at', order: 'DESC' }
        ];
      
      default:
        return [
          { field: 'created_at', order: 'DESC' }
        ];
    }
  }
}
```

### 8.3 Smart Sorting

```typescript
interface SmartSort {
  /**
   * Automatically adjust sort based on context
   */
  getSmartSort(context: SortContext): SortSpec[] {
    // Morning: sort by due date
    if (context.timeOfDay === 'morning') {
      return [
        { field: 'due_date', order: 'ASC', nulls: 'LAST' },
        { field: 'priority', order: 'ASC' }
      ];
    }
    
    // End of day: sort by priority
    if (context.timeOfDay === 'evening') {
      return [
        { field: 'priority', order: 'ASC' },
        { field: 'due_date', order: 'ASC', nulls: 'LAST' }
      ];
    }
    
    // Monday: sort by priority
    if (context.dayOfWeek === 'monday') {
      return [
        { field: 'priority', order: 'ASC' },
        { field: 'created_at', order: 'DESC' }
      ];
    }
    
    // Friday: sort by due date (wrap up week)
    if (context.dayOfWeek === 'friday') {
      return [
        { field: 'due_date', order: 'ASC', nulls: 'LAST' }
      ];
    }
    
    // Default
    return this.getDefaultSort('inbox');
  }
}
```

---

## 9. Task Operations API

### 9.1 API Endpoints Summary

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/v1/tasks` | Create task | Yes |
| GET | `/api/v1/tasks` | List tasks | Yes |
| GET | `/api/v1/tasks/:id` | Get task | Yes |
| PUT | `/api/v1/tasks/:id` | Update task | Yes |
| PATCH | `/api/v1/tasks/:id` | Partial update | Yes |
| DELETE | `/api/v1/tasks/:id` | Delete task | Yes |
| POST | `/api/v1/tasks/:id/complete` | Mark complete | Yes |
| POST | `/api/v1/tasks/:id/reopen` | Reopen task | Yes |
| POST | `/api/v1/tasks/:id/duplicate` | Duplicate task | Yes |
| POST | `/api/v1/tasks/:id/subtasks` | Add sub-task | Yes |
| GET | `/api/v1/tasks/:id/subtasks` | List sub-tasks | Yes |
| POST | `/api/v1/tasks/bulk` | Bulk operations | Yes |
| GET | `/api/v1/tasks/search` | Search tasks | Yes |
| GET | `/api/v1/tasks/stats` | Get statistics | Yes |

### 9.2 Create Task Endpoint

```typescript
/**
 * POST /api/v1/tasks
 * 
 * Create a new task
 */
interface CreateTaskEndpoint {
  request: {
    headers: {
      Authorization: 'Bearer <jwt_token>';
    };
    body: {
      title: string;                    // Required, 1-255 chars
      description?: string;             // Optional, max 5000 chars
      priority?: number;                // 0-3, default 2
      dueDate?: string;                 // ISO 8601
      tags?: string[];                  // Max 10 tags
      parentTaskId?: string;            // UUID for sub-task
      metadata?: Record<string, any>;   // Arbitrary JSON
    };
  };
  
  response: {
    201: {
      id: string;
      title: string;
      description: string | null;
      priority: number;
      status: 'pending';
      dueDate: string | null;
      tags: string[];
      metadata: Record<string, any>;
      userId: string;
      createdAt: string;
      updatedAt: string;
    };
    400: ErrorResponse;  // Validation error
    401: ErrorResponse;  // Unauthorized
    429: ErrorResponse;  // Rate limit
  };
  
  example: {
    request: {
      title: 'Complete project proposal',
      description: 'Write and submit the Q2 project proposal',
      priority: 1,
      dueDate: '2026-02-25T17:00:00Z',
      tags: ['work', 'urgent', 'writing'],
      metadata: {
        project: 'alpha',
        estimatedHours: 8
      }
    };
    response: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      title: 'Complete project proposal',
      description: 'Write and submit the Q2 project proposal',
      priority: 1,
      status: 'pending',
      dueDate: '2026-02-25T17:00:00Z',
      tags: ['work', 'urgent', 'writing'],
      metadata: {
        source: 'manual',
        project: 'alpha',
        estimatedHours: 8
      },
      userId: 'user-uuid',
      createdAt: '2026-02-19T10:30:00Z',
      updatedAt: '2026-02-19T10:30:00Z'
    };
  };
}
```

### 9.3 List Tasks Endpoint

```typescript
/**
 * GET /api/v1/tasks
 * 
 * List tasks with filtering, sorting, and pagination
 */
interface ListTasksEndpoint {
  request: {
    headers: {
      Authorization: 'Bearer <jwt_token>';
    };
    query: {
      // Filters
      status?: string | string[];
      priority?: number | number[];
      tags?: string;              // Comma-separated
      dueBefore?: string;
      dueAfter?: string;
      isOverdue?: 'true' | 'false';
      
      // Sorting
      sort?: string;              // e.g., "priority:asc,due_date:desc"
      order?: 'asc' | 'desc';
      
      // Pagination
      limit?: number;             // 1-100, default 20
      offset?: number;            // default 0
      
      // View preset
      view?: 'inbox' | 'completed' | 'upcoming' | 'priority';
    };
  };
  
  response: {
    200: {
      tasks: Task[];
      total: number;
      limit: number;
      offset: number;
      hasMore: boolean;
    };
  };
  
  example: {
    request: {
      query: {
        status: 'pending',
        priority: '0,1',
        sort: 'due_date',
        order: 'asc',
        limit: 20
      }
    };
    response: {
      tasks: [...],
      total: 45,
      limit: 20,
      offset: 0,
      hasMore: true
    };
  };
}
```

### 9.4 Bulk Operations Endpoint

```typescript
/**
 * POST /api/v1/tasks/bulk
 * 
 * Perform bulk operations on multiple tasks
 */
interface BulkOperationsEndpoint {
  request: {
    headers: {
      Authorization: 'Bearer <jwt_token>';
    };
    body: {
      operation: 'update' | 'delete' | 'complete';
      taskIds: string[];          // Max 100 IDs
      updates?: {                 // Required for 'update' operation
        priority?: number;
        status?: string;
        dueDate?: string;
        tags?: string[];
      };
    };
  };
  
  response: {
    200: {
      success: number;            // Number of successful operations
      failed: number;             // Number of failed operations
      errors: Array<{
        taskId: string;
        error: string;
      }>;
    };
  };
  
  example: {
    request: {
      operation: 'update',
      taskIds: ['uuid-1', 'uuid-2', 'uuid-3'],
      updates: {
        priority: 1
      }
    };
    response: {
      success: 3,
      failed: 0,
      errors: []
    };
  };
}
```

---

## 10. Task Events

### 10.1 Event Types

```typescript
/**
 * All task-related events
 */
interface TaskEvents {
  /**
   * Published when a new task is created
   */
  'task.created': {
    specversion: '1.0';
    type: 'task.created';
    source: 'task-service';
    id: string;
    time: string;
    data: {
      task_id: string;
      title: string;
      priority: number;
      status: 'pending';
      due_date: string | null;
      tags: string[];
      user_id: string;
      metadata: Record<string, any>;
    };
  };
  
  /**
   * Published when task properties change
   */
  'task.updated': {
    specversion: '1.0';
    type: 'task.updated';
    source: 'task-service';
    id: string;
    time: string;
    data: {
      task_id: string;
      changes: Array<{
        field: string;
        old_value: any;
        new_value: any;
      }>;
      updated_at: string;
      user_id: string;
    };
  };
  
  /**
   * Published when task is deleted
   */
  'task.deleted': {
    specversion: '1.0';
    type: 'task.deleted';
    source: 'task-service';
    id: string;
    time: string;
    data: {
      task_id: string;
      deleted_at: string;
      user_id: string;
      was_completed: boolean;
    };
  };
  
  /**
   * Published when task is completed
   */
  'task.completed': {
    specversion: '1.0';
    type: 'task.completed';
    source: 'task-service';
    id: string;
    time: string;
    data: {
      task_id: string;
      completed_at: string;
      user_id: string;
      time_to_complete_ms: number;
    };
  };
  
  /**
   * Published when task priority changes
   */
  'task.priority_changed': {
    specversion: '1.0';
    type: 'task.priority_changed';
    source: 'task-service';
    id: string;
    time: string;
    data: {
      task_id: string;
      old_priority: number;
      new_priority: number;
      changed_at: string;
      user_id: string;
      reason?: 'manual' | 'auto_escalation' | 'deadline_approaching';
    };
  };
  
  /**
   * Published when task status changes
   */
  'task.status_changed': {
    specversion: '1.0';
    type: 'task.status_changed';
    source: 'task-service';
    id: string;
    time: string;
    data: {
      task_id: string;
      old_status: string;
      new_status: string;
      changed_at: string;
      user_id: string;
    };
  };
}
```

### 10.2 Event Publishing

```typescript
interface TaskEventPublisher {
  /**
   * Publish task created event
   */
  async publishTaskCreated(task: Task): Promise<void> {
    const event: TaskEvents['task.created'] = {
      specversion: '1.0',
      id: generateUUID(),
      type: 'task.created',
      source: 'task-service',
      time: new Date().toISOString(),
      datacontenttype: 'application/json',
      data: {
        task_id: task.id,
        title: task.title,
        priority: task.priority,
        status: task.status,
        due_date: task.dueDate,
        tags: task.tags,
        user_id: task.userId,
        metadata: task.metadata
      }
    };
    
    await this.daprClient.pubsub.publish('pubsub', 'task-events', event);
  }
  
  /**
   * Publish task updated event with change tracking
   */
  async publishTaskUpdated(task: Task, changes: TaskChange[]): Promise<void> {
    const event: TaskEvents['task.updated'] = {
      specversion: '1.0',
      id: generateUUID(),
      type: 'task.updated',
      source: 'task-service',
      time: new Date().toISOString(),
      datacontenttype: 'application/json',
      data: {
        task_id: task.id,
        changes: changes.map(c => ({
          field: c.field,
          old_value: c.oldValue,
          new_value: c.newValue
        })),
        updated_at: task.updatedAt,
        user_id: task.userId
      }
    };
    
    await this.daprClient.pubsub.publish('pubsub', 'task-events', event);
  }
  
  // ... other event publishers
}
```

---

## 11. Task Validation Rules

### 11.1 Validation Schema

```typescript
import { z } from 'zod';

/**
 * Task validation schemas
 */
const TaskValidationSchemas = {
  /**
   * Create task validation
   */
  createTask: z.object({
    title: z
      .string()
      .min(1, 'Title is required')
      .max(255, 'Title must be less than 255 characters')
      .trim(),
    
    description: z
      .string()
      .max(5000, 'Description must be less than 5000 characters')
      .optional()
      .nullable(),
    
    priority: z
      .number()
      .int()
      .min(0)
      .max(3)
      .default(2)
      .optional(),
    
    dueDate: z
      .string()
      .datetime()
      .optional()
      .nullable()
      .refine(
        (date) => !date || new Date(date) > new Date(),
        'Due date must be in the future'
      ),
    
    tags: z
      .array(z.string().regex(/^[a-z0-9\-_]+$/, 'Invalid tag format'))
      .max(10, 'Maximum 10 tags allowed')
      .optional()
      .default([]),
    
    parentTaskId: z
      .string()
      .uuid()
      .optional()
      .nullable(),
    
    metadata: z
      .record(z.any())
      .optional()
      .default({})
  }),
  
  /**
   * Update task validation
   */
  updateTask: z.object({
    title: z
      .string()
      .min(1)
      .max(255)
      .optional(),
    
    description: z
      .string()
      .max(5000)
      .optional()
      .nullable(),
    
    priority: z
      .number()
      .int()
      .min(0)
      .max(3)
      .optional(),
    
    status: z
      .enum(['pending', 'in_progress', 'completed', 'cancelled'])
      .optional(),
    
    dueDate: z
      .string()
      .datetime()
      .optional()
      .nullable(),
    
    tags: z
      .array(z.string())
      .max(10)
      .optional()
  })
};
```

### 11.2 Business Rule Validation

```typescript
interface BusinessRuleValidation {
  /**
   * Validate task creation business rules
   */
  async validateCreateTask(dto: CreateTaskDTO, user: User): Promise<ValidationResult> {
    const errors: ValidationError[] = [];
    
    // Check for duplicate title (same user, same day)
    const duplicate = await this.checkDuplicateTitle(dto.title, user.id);
    if (duplicate) {
      errors.push({
        field: 'title',
        code: 'DUPLICATE',
        message: 'A task with this title was created today'
      });
    }
    
    // Validate parent task exists and belongs to user
    if (dto.parentTaskId) {
      const parent = await this.taskRepository.findById(dto.parentTaskId);
      if (!parent) {
        errors.push({
          field: 'parentTaskId',
          code: 'NOT_FOUND',
          message: 'Parent task not found'
        });
      } else if (parent.userId !== user.id) {
        errors.push({
          field: 'parentTaskId',
          code: 'FORBIDDEN',
          message: 'Cannot create sub-task in another user\'s task'
        });
      }
    }
    
    // Validate due date is not too far in future (max 1 year)
    if (dto.dueDate) {
      const oneYearFromNow = new Date();
      oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
      
      if (new Date(dto.dueDate) > oneYearFromNow) {
        errors.push({
          field: 'dueDate',
          code: 'INVALID_DATE',
          message: 'Due date cannot be more than 1 year in the future'
        });
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}
```

---

## 12. Task Performance Requirements

### 12.1 Performance Targets

```typescript
interface PerformanceTargets {
  /**
   * API Response Time Targets (P95)
   */
  responseTime: {
    createTask: '< 200ms';
    getTask: '< 100ms';
    listTasks: '< 500ms';
    updateTask: '< 200ms';
    deleteTask: '< 100ms';
    searchTasks: '< 1000ms';
  };
  
  /**
   * Throughput Targets
   */
  throughput: {
    writes: '> 1000 tasks/second';
    reads: '> 5000 tasks/second';
    searches: '> 500 searches/second';
  };
  
  /**
   * Availability Targets
   */
  availability: {
    uptime: '99.9%';
    errorRate: '< 0.1%';
  };
  
  /**
   * Database Performance
   */
  database: {
    queryTime: '< 50ms (P95)';
    connectionPoolUsage: '< 80%';
    cacheHitRate: '> 90%';
  };
}
```

### 12.2 Caching Strategy

```typescript
interface TaskCaching {
  /**
   * Cache configuration
   */
  config: {
    // L1 Cache (in-memory)
    l1: {
      enabled: true;
      maxSize: 1000;        // entries per instance
      ttlMs: 60000;         // 1 minute
    };
    
    // L2 Cache (Redis)
    l2: {
      enabled: true;
      ttlMs: 300000;        // 5 minutes
      prefix: 'task:';
    };
  };
  
  /**
   * Cache keys
   */
  cacheKeys: {
    task: (taskId: string) => `task:${taskId}`;
    userTasks: (userId: string, filters: string) => `user:${userId}:tasks:${hash(filters)}`;
    search: (userId: string, query: string) => `user:${userId}:search:${hash(query)}`;
  };
  
  /**
   * Cache invalidation rules
   */
  invalidation: {
    onTaskUpdate: (taskId: string) => {
      // Invalidate task cache
      invalidate(`task:${taskId}`);
      // Invalidate user's task list cache
      invalidatePattern(`user:*:tasks:*`);
    };
    
    onTaskDelete: (taskId: string) => {
      invalidate(`task:${taskId}`);
      invalidatePattern(`user:*:tasks:*`);
    };
  };
}
```

### 12.3 Database Optimization

```typescript
interface DatabaseOptimization {
  /**
   * Query optimization strategies
   */
  strategies: {
    // Use covering indexes where possible
    coveringIndexes: true;
    
    // Avoid SELECT *
    selectOnlyNeeded: true;
    
    // Use prepared statements
    preparedStatements: true;
    
    // Batch operations
    batchSize: 100;
    
    // Connection pooling
    pool: {
      max: 20;
      min: 5;
      idleTimeoutMs: 30000;
      connectionTimeoutMs: 2000;
    };
  };
  
  /**
   * Index maintenance
   */
  maintenance: {
    // Rebuild indexes weekly
    rebuildIndexSchedule: '0 0 * * 0';  // Sunday midnight
    
    // Analyze tables daily
    analyzeSchedule: '0 3 * * *';  // 3 AM daily
    
    // Monitor slow queries
    slowQueryThreshold: '100ms';
  };
}
```

---

## Appendix A: Task Templates

```typescript
interface TaskTemplates {
  /**
   * Predefined task templates
   */
  templates: {
    meeting: {
      title: 'Meeting: {topic}';
      description: 'Attend meeting about {topic}';
      priority: 2;
      tags: ['meeting'];
      metadata: { type: 'meeting' };
    };
    
    followUp: {
      title: 'Follow up: {subject}';
      description: 'Follow up on {subject}';
      priority: 2;
      tags: ['follow-up'];
      metadata: { type: 'follow-up' };
    };
    
    review: {
      title: 'Review: {item}';
      description: 'Review {item}';
      priority: 2;
      tags: ['review'];
      metadata: { type: 'review' };
    };
  };
}
```

---

## Appendix B: Task Import/Export

```typescript
interface TaskImportExport {
  /**
   * Supported formats
   */
  formats: ['json', 'csv', 'markdown'];
  
  /**
   * Export structure
   */
  exportFormat: {
    version: '1.0';
    exportedAt: string;
    tasks: Task[];
  };
  
  /**
   * Import validation
   */
  importValidation: {
    maxTasksPerImport: 1000;
    validateDuplicates: true;
    skipInvalidTasks: true;
  };
}
```

---

**END OF TASK SPECIFICATION**

*Last Updated: February 19, 2026*


---

## Appendix C: Part C Cloud Deployment Tasks

### C.1 Cluster Setup Tasks

#### Task C.1.1: Select Cloud Provider and Create Account

**ID:** C.1.1  
**Title:** Cloud Provider Selection and Account Setup  
**Priority:** Critical  
**Assigned To:** DevOps Lead  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.1.1.1:** Evaluate cloud providers (DOKS, GKE, AKS) based on cost and requirements
  - Compare pricing for 3-node cluster
  - Review features and limitations
  - Document decision in team wiki
  
- [ ] **C.1.1.2:** Create cloud provider account
  - Sign up for selected cloud provider
  - Add payment method
  - Verify email and account
  
- [ ] **C.1.1.3:** Install and configure cloud CLI
  ```bash
  # Install CLI (choose one)
  # DigitalOcean: doctl
  # Google Cloud: gcloud
  # Azure: az
  
  # Authenticate
  cli auth login
  
  # Verify
  cli account get
  ```

**Deliverables:**
- Cloud account created and verified
- CLI installed and authenticated
- Documentation of chosen provider

**Acceptance Criteria:**
- [ ] CLI command returns account information
- [ ] Payment method added
- [ ] Team has access credentials

---

#### Task C.1.2: Create Kubernetes Cluster

**ID:** C.1.2  
**Title:** Kubernetes Cluster Provisioning  
**Priority:** Critical  
**Assigned To:** DevOps Engineer  
**Estimated Duration:** 45 minutes  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.1.2.1:** Create Kubernetes cluster with specified configuration
  ```bash
  # Create cluster (3 nodes, auto-scaling, HA)
  # DigitalOcean:
  doctl kubernetes cluster create phase5-production \
    --region nyc1 --count 3 --size s-2vcpu-4gb
  
  # Google Cloud:
  gcloud container clusters create phase5-production \
    --zone us-central1-a --num-nodes 3
  
  # Azure:
  az aks create --resource-group phase5-rg \
    --name phase5-production --node-count 3
  ```

- [ ] **C.1.2.2:** Configure kubectl access
  ```bash
  # Save kubeconfig
  cli kubernetes cluster kubeconfig save phase5-production
  
  # Set context
  kubectl config use-context <cluster-name>
  ```

- [ ] **C.1.2.3:** Verify cluster health
  ```bash
  kubectl get nodes
  kubectl cluster-info
  ```

**Deliverables:**
- Running Kubernetes cluster
- kubectl configured
- Cluster health verification report

**Acceptance Criteria:**
- [ ] All 3 nodes show "Ready" status
- [ ] kubectl commands execute successfully
- [ ] Cluster info displays correctly

---

#### Task C.1.3: Configure Namespaces and RBAC

**ID:** C.1.3  
**Title:** Namespace and RBAC Configuration  
**Priority:** High  
**Assigned To:** DevOps Engineer  
**Estimated Duration:** 30 minutes  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.1.3.1:** Create Kubernetes namespaces
  ```bash
  kubectl create namespace phase5-production
  kubectl create namespace observability
  kubectl create namespace dapr-system
  
  # Label namespaces
  kubectl label namespace phase5-production env=production
  kubectl label namespace observability monitoring=enabled
  ```

- [ ] **C.1.3.2:** Create ServiceAccounts
  ```bash
  kubectl apply -f infrastructure/rbac/serviceaccounts.yaml
  ```

- [ ] **C.1.3.3:** Create Roles with specific permissions
  ```bash
  kubectl apply -f infrastructure/rbac/roles.yaml
  ```

- [ ] **C.1.3.4:** Create RoleBindings
  ```bash
  kubectl apply -f infrastructure/rbac/rolebindings.yaml
  ```

- [ ] **C.1.3.5:** Verify RBAC configuration
  ```bash
  kubectl get serviceaccounts -n phase5-production
  kubectl get roles -n phase5-production
  kubectl get rolebindings -n phase5-production
  ```

**Deliverables:**
- 3 namespaces created and labeled
- ServiceAccounts created
- Roles and RoleBindings configured

**Acceptance Criteria:**
- [ ] All namespaces exist with correct labels
- [ ] ServiceAccounts visible in namespace
- [ ] Roles have correct permissions
- [ ] RoleBindings link accounts to roles

---

### C.2 Dapr Deployment Tasks

#### Task C.2.1: Install Dapr Control Plane

**ID:** C.2.1  
**Title:** Dapr Control Plane Installation  
**Priority:** Critical  
**Assigned To:** DevOps Engineer  
**Estimated Duration:** 30 minutes  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.2.1.1:** Add Dapr Helm repository
  ```bash
  helm repo add dapr https://dapr.github.io/helm-charts/
  helm repo update
  helm search repo dapr
  ```

- [ ] **C.2.1.2:** Install Dapr with high availability
  ```bash
  helm upgrade --install dapr dapr/dapr \
    --version 1.12.0 \
    --namespace dapr-system \
    --create-namespace \
    --set global.ha.enabled=true \
    --set global.mtls.enabled=true \
    --wait --timeout 10m
  ```

- [ ] **C.2.1.3:** Verify Dapr installation
  ```bash
  kubectl get pods -n dapr-system
  dapr status -k
  ```

- [ ] **C.2.1.4:** Install Dapr CLI
  ```bash
  curl -fsSL https://raw.githubusercontent.com/dapr/cli/master/install/install.sh | bash
  dapr --version
  ```

**Deliverables:**
- Dapr control plane running
- All 5 Dapr components healthy
- Dapr CLI installed

**Acceptance Criteria:**
- [ ] All pods in dapr-system show "Running"
- [ ] dapr status shows all components healthy
- [ ] Dapr CLI returns version

---

#### Task C.2.2: Configure Dapr Components

**ID:** C.2.2  
**Title:** Dapr Components Configuration  
**Priority:** Critical  
**Assigned To:** DevOps Engineer  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.2.2.1:** Deploy Kafka Pub/Sub component
  ```bash
  kubectl apply -f infrastructure/dapr/components/kafka-pubsub.yaml
  ```

- [ ] **C.2.2.2:** Deploy PostgreSQL State Store
  ```bash
  kubectl apply -f infrastructure/dapr/components/postgres-statestore.yaml
  ```

- [ ] **C.2.2.3:** Deploy Cron Binding
  ```bash
  kubectl apply -f infrastructure/dapr/components/cron-binding.yaml
  ```

- [ ] **C.2.2.4:** Deploy Kubernetes Secrets store
  ```bash
  kubectl apply -f infrastructure/dapr/components/kubernetes-secrets.yaml
  ```

- [ ] **C.2.2.5:** Deploy Dapr Configuration
  ```bash
  kubectl apply -f infrastructure/dapr/configurations/dapr-config.yaml
  ```

- [ ] **C.2.2.6:** Verify all components
  ```bash
  kubectl get components -n phase5-production
  kubectl get configurations -n phase5-production
  ```

**Deliverables:**
- 4 Dapr components deployed
- Dapr configuration applied
- Component verification report

**Acceptance Criteria:**
- [ ] All components show in kubectl get
- [ ] No error events in component status
- [ ] Configuration applied successfully

---

#### Task C.2.3: Test Dapr Services

**ID:** C.2.3  
**Title:** Dapr Services Testing  
**Priority:** High  
**Assigned To:** QA Engineer  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.2.3.1:** Deploy test application with Dapr sidecar
  ```bash
  kubectl apply -f tests/dapr-test-app.yaml
  ```

- [ ] **C.2.3.2:** Test Pub/Sub messaging
  ```bash
  kubectl exec -it <test-pod> -- \
    curl -X POST http://localhost:3500/v1.0/publish/kafka-pubsub/test-topic \
    -H "Content-Type: application/json" \
    -d '{"message":"test"}'
  ```

- [ ] **C.2.3.3:** Test State Store operations
  ```bash
  # Save state
  curl -X POST http://localhost:3500/v1.0/state/postgres-statestore \
    -H "Content-Type: application/json" \
    -d '[{"key":"test","value":"data"}]'
  
  # Get state
  curl http://localhost:3500/v1.0/state/postgres-statestore/test
  ```

- [ ] **C.2.3.4:** Test Service Invocation
  ```bash
  curl http://localhost:3500/v1.0/invoke/backend/method/api/v1/tasks
  ```

- [ ] **C.2.3.5:** Document test results
  - Record all test outputs
  - Note any failures
  - Create test report

**Deliverables:**
- Test application deployed
- Test results for all components
- Test report with pass/fail status

**Acceptance Criteria:**
- [ ] Pub/Sub messages published successfully
- [ ] State saved and retrieved
- [ ] Service invocation works
- [ ] Test report completed

---

### C.3 Kafka/Redpanda Tasks

#### Task C.3.1: Deploy Kafka Cluster

**ID:** C.3.1  
**Title:** Kafka Cluster Deployment  
**Priority:** Critical  
**Assigned To:** Messaging Engineer  
**Estimated Duration:** 45 minutes  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.3.1.1:** Install Strimzi Operator
  ```bash
  helm repo add strimzi https://strimzi.io/charts/
  helm install strimzi strimzi/strimzi-kafka-operator \
    --namespace phase5-production
  ```

- [ ] **C.3.1.2:** Deploy Kafka cluster
  ```bash
  kubectl apply -f infrastructure/kafka/kafka-cluster.yaml
  ```

- [ ] **C.3.1.3:** Wait for Kafka readiness
  ```bash
  kubectl wait kafka/phase5-kafka \
    --for=condition=Ready --timeout=300s
  ```

- [ ] **C.3.1.4:** Verify Kafka cluster
  ```bash
  kubectl get kafka -n phase5-production
  kubectl get pods -n phase5-production | grep kafka
  ```

**Deliverables:**
- Kafka cluster running (3 brokers)
- Strimzi operator deployed
- Cluster health verified

**Acceptance Criteria:**
- [ ] Kafka resource shows "Ready"
- [ ] All broker pods running
- [ ] Zookeeper pods running

---

#### Task C.3.2: Create Kafka Topics

**ID:** C.3.2  
**Title:** Kafka Topics Creation  
**Priority:** High  
**Assigned To:** Messaging Engineer  
**Estimated Duration:** 30 minutes  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.3.2.1:** Create task-events topic
  ```bash
  kubectl apply -f infrastructure/kafka/topics/task-events.yaml
  ```

- [ ] **C.3.2.2:** Create reminder-events topic
  ```bash
  kubectl apply -f infrastructure/kafka/topics/reminder-events.yaml
  ```

- [ ] **C.3.2.3:** Create notification-events topic
  ```bash
  kubectl apply -f infrastructure/kafka/topics/notification-events.yaml
  ```

- [ ] **C.3.2.4:** Create recurring-events topic
  ```bash
  kubectl apply -f infrastructure/kafka/topics/recurring-events.yaml
  ```

- [ ] **C.3.2.5:** Verify topics
  ```bash
  kubectl get kafkatopics -n phase5-production
  ```

**Deliverables:**
- 4 Kafka topics created
- Topic configuration verified

**Acceptance Criteria:**
- [ ] All 4 topics exist
- [ ] Correct partition count (6, 3, 3, 3)
- [ ] Replication factor = 3

---

#### Task C.3.3: Integrate Kafka with Dapr Pub/Sub

**ID:** C.3.3  
**Title:** Kafka-Dapr Pub/Sub Integration  
**Priority:** Critical  
**Assigned To:** Messaging Engineer  
**Estimated Duration:** 45 minutes  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.3.3.1:** Configure Dapr Kafka Pub/Sub component
  ```bash
  kubectl apply -f infrastructure/dapr/components/kafka-pubsub.yaml
  ```

- [ ] **C.3.3.2:** Create Dapr subscriptions
  ```bash
  kubectl apply -f infrastructure/dapr/subscriptions/
  ```

- [ ] **C.3.3.3:** Test message publishing
  ```bash
  curl -X POST http://<dapr-endpoint>/v1.0/publish/kafka-pubsub/task.events \
    -H "Content-Type: application/json" \
    -d '{"type":"task.created","data":{"id":"123"}}'
  ```

- [ ] **C.3.3.4:** Test message consumption
  ```bash
  # Check subscriber logs
  kubectl logs -l app=notification-service -n phase5-production | \
    grep "task.events"
  ```

**Deliverables:**
- Dapr Kafka component configured
- Subscriptions active
- Message flow tested

**Acceptance Criteria:**
- [ ] Pub/Sub component shows valid
- [ ] Subscriptions registered
- [ ] Messages published successfully
- [ ] Subscribers receive messages

---

### C.4 CI/CD Pipeline Tasks

#### Task C.4.1: Create GitHub Actions Workflow

**ID:** C.4.1  
**Title:** CI/CD Workflow Creation  
**Priority:** Critical  
**Assigned To:** DevOps Engineer  
**Estimated Duration:** 2 hours  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.4.1.1:** Create workflow directory structure
  ```bash
  mkdir -p .github/workflows
  ```

- [ ] **C.4.1.2:** Create build-and-test job
  - Checkout code step
  - Node.js setup step
  - Install dependencies step
  - Run tests step
  - Build step

- [ ] **C.4.1.3:** Create build-images job
  - Docker login step
  - Build and push for each service
  - Multi-platform support

- [ ] **C.4.1.4:** Create deploy-staging job
  - kubectl configuration
  - Deploy to staging namespace
  - Health check

- [ ] **C.4.1.5:** Create deploy-production job
  - Manual approval gate
  - Deploy to production
  - Slack notification

- [ ] **C.4.1.6:** Commit and push workflow
  ```bash
  git add .github/workflows/ci-cd.yml
  git commit -m "Add CI/CD pipeline"
  git push origin main
  ```

**Deliverables:**
- Complete CI/CD workflow YAML
- Workflow committed to repository
- Workflow visible in GitHub Actions

**Acceptance Criteria:**
- [ ] Workflow file valid YAML
- [ ] All 4 jobs defined
- [ ] Workflow appears in GitHub Actions
- [ ] No syntax errors

---

#### Task C.4.2: Configure Secrets and Environment Variables

**ID:** C.4.2  
**Title:** GitHub Secrets Configuration  
**Priority:** Critical  
**Assigned To:** DevOps Lead  
**Estimated Duration:** 45 minutes  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.4.2.1:** Generate kubeconfig files
  ```bash
  # Get kubeconfig
  cli kubernetes cluster kubeconfig show > kubeconfig
  
  # Base64 encode
  base64 -w0 kubeconfig > kubeconfig.b64
  ```

- [ ] **C.4.2.2:** Add Kubernetes secrets to GitHub
  - Navigate to Settings → Secrets → Actions
  - Add KUBE_CONFIG_PRODUCTION
  - Add KUBE_CONFIG_STAGING

- [ ] **C.4.2.3:** Add application secrets
  - Add DB_PASSWORD
  - Add REDIS_PASSWORD
  - Add JWT_SECRET
  - Add SLACK_WEBHOOK_URL

- [ ] **C.4.2.4:** Verify secrets access
  - Run test workflow
  - Check secret values accessible in workflow

**Deliverables:**
- All secrets added to GitHub
- Secrets documentation updated
- Access verified

**Acceptance Criteria:**
- [ ] All 6 secrets added
- [ ] Workflow can access secrets
- [ ] No secrets in code repository

---

#### Task C.4.3: Implement Rollback Mechanism

**ID:** C.4.3  
**Title:** Rollback Implementation  
**Priority:** High  
**Assigned To:** DevOps Engineer  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.4.3.1:** Add rollback step to workflow
  ```yaml
  - name: Auto-rollback on failure
    if: failure()
    run: |
      kubectl rollout undo deployment/backend -n phase5-production
  ```

- [ ] **C.4.3.2:** Configure deployment backup
  ```yaml
  - name: Backup current deployment
    run: |
      kubectl get deployments -o yaml > backup.yaml
  ```

- [ ] **C.4.3.3:** Test rollback manually
  ```bash
  kubectl rollout undo deployment/backend -n phase5-production
  kubectl rollout status deployment/backend
  ```

- [ ] **C.4.3.4:** Document rollback procedure
  - Create runbook
  - Define trigger conditions
  - List responsible team members

**Deliverables:**
- Rollback logic in workflow
- Rollback tested successfully
- Rollback runbook created

**Acceptance Criteria:**
- [ ] Rollback command in workflow
- [ ] Manual rollback tested
- [ ] Runbook documented

---

#### Task C.4.4: Test CI/CD Pipeline

**ID:** C.4.4  
**Title:** CI/CD Pipeline Testing  
**Priority:** High  
**Assigned To:** QA Engineer  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.4.4.1:** Trigger pipeline with test commit
  ```bash
  echo "# CI/CD Test" >> README.md
  git add README.md
  git commit -m "Test CI/CD pipeline"
  git push origin main
  ```

- [ ] **C.4.4.2:** Monitor workflow execution
  - Watch workflow in GitHub Actions
  - Check each job status
  - Review logs for errors

- [ ] **C.4.4.3:** Verify staging deployment
  - Check pods deployed
  - Test staging endpoint
  - Review logs

- [ ] **C.4.4.4:** Verify production deployment (if main branch)
  - Check production pods
  - Test production endpoint
  - Verify Slack notification received

- [ ] **C.4.4.5:** Document test results
  - Workflow execution time
  - Any failures encountered
  - Success/failure status

**Deliverables:**
- Pipeline test executed
- Test results documented
- Issues logged

**Acceptance Criteria:**
- [ ] Workflow completes successfully
- [ ] All jobs pass
- [ ] Deployment successful
- [ ] Notification received
- [ ] Test report completed

---

### C.5 Monitoring & Logging Tasks

#### Task C.5.1: Install Prometheus and Grafana

**ID:** C.5.1  
**Title:** Monitoring Stack Installation  
**Priority:** High  
**Assigned To:** SRE Engineer  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.5.1.1:** Add Prometheus Helm repo
  ```bash
  helm repo add prometheus-community \
    https://prometheus-community.github.io/helm-charts
  helm repo update
  ```

- [ ] **C.5.1.2:** Install Prometheus stack
  ```bash
  helm install prometheus \
    prometheus-community/kube-prometheus-stack \
    --namespace observability \
    --create-namespace
  ```

- [ ] **C.5.1.3:** Verify installation
  ```bash
  kubectl get pods -n observability | grep prometheus
  kubectl get pods -n observability | grep grafana
  ```

- [ ] **C.5.1.4:** Access Grafana dashboard
  ```bash
  kubectl port-forward svc/prometheus-grafana -n observability 3000:80
  ```

- [ ] **C.5.1.5:** Get Grafana credentials
  ```bash
  kubectl get secret prometheus-grafana -n observability \
    -o jsonpath="{.data.admin-password}" | base64 -d
  ```

**Deliverables:**
- Prometheus running
- Grafana accessible
- Credentials documented

**Acceptance Criteria:**
- [ ] Prometheus pods running
- [ ] Grafana pod running
- [ ] Can access Grafana UI
- [ ] Login successful

---

#### Task C.5.2: Configure Metrics Collection

**ID:** C.5.2  
**Title:** Metrics Collection Configuration  
**Priority:** High  
**Assigned To:** SRE Engineer  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.5.2.1:** Create ServiceMonitor for services
  ```bash
  kubectl apply -f monitoring/prometheus/servicemonitor.yaml
  ```

- [ ] **C.5.2.2:** Configure scrape targets
  - Backend service metrics endpoint
  - Notification service metrics
  - WebSocket service metrics
  - Recurring service metrics

- [ ] **C.5.2.3:** Verify metrics collection
  ```bash
  # Access Prometheus UI
  kubectl port-forward svc/prometheus-k8s -n observability 9090:9090
  
  # Query metrics
  curl http://localhost:9090/api/v1/query?query=up
  ```

- [ ] **C.5.2.4:** Create Grafana dashboards
  - Import Phase V dashboard
  - Configure data source
  - Create custom panels

**Deliverables:**
- ServiceMonitor deployed
- Metrics being collected
- Grafana dashboard created

**Acceptance Criteria:**
- [ ] ServiceMonitor exists
- [ ] Prometheus scraping targets
- [ ] Metrics visible in Prometheus
- [ ] Dashboard shows data

---

#### Task C.5.3: Configure Alerts

**ID:** C.5.3  
**Title:** Alert Configuration  
**Priority:** High  
**Assigned To:** SRE Engineer  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.5.3.1:** Create PrometheusRule for alerts
  ```bash
  kubectl apply -f monitoring/alerts/phase5-alerts.yaml
  ```

- [ ] **C.5.3.2:** Configure alert routes
  - Critical alerts → Slack
  - Warning alerts → Email
  - Info alerts → Dashboard only

- [ ] **C.5.3.3:** Configure Alertmanager
  ```bash
  kubectl apply -f monitoring/alertmanager/alertmanager-config.yaml
  ```

- [ ] **C.5.3.4:** Test alert notifications
  ```bash
  # Trigger test alert
  kubectl delete pod <test-pod> -n phase5-production
  
  # Check alert fired
  kubectl get alerts -n observability
  ```

- [ ] **C.5.3.5:** Verify Slack notification
  - Check Slack channel
  - Verify alert message format
  - Confirm alert details correct

**Deliverables:**
- Alert rules configured
- Alertmanager running
- Test alert sent successfully

**Acceptance Criteria:**
- [ ] PrometheusRule exists
- [ ] Alertmanager configured
- [ ] Test alert triggered
- [ ] Slack notification received

---

### C.6 Agent Interaction Tasks

#### Task C.6.1: Document Agent Communication Flow

**ID:** C.6.1  
**Title:** Agent Communication Documentation  
**Priority:** High  
**Assigned To:** System Architect  
**Estimated Duration:** 2 hours  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.6.1.1:** Create communication diagram
  - CI/CD Agent → Deployment Agent flow
  - Deployment Agent → Messaging Agent flow
  - Messaging Agent → Monitoring Agent flow

- [ ] **C.6.1.2:** Document message formats
  - Deployment events
  - Messaging events
  - Monitoring events

- [ ] **C.6.1.3:** Define interaction protocols
  - Request/response patterns
  - Event subscription patterns
  - Error handling patterns

- [ ] **C.6.1.4:** Review with team
  - Present diagram
  - Gather feedback
  - Update documentation

**Deliverables:**
- Communication diagram
- Message format specifications
- Protocol documentation

**Acceptance Criteria:**
- [ ] Diagram complete
- [ ] All agents covered
- [ ] Team reviewed
- [ ] Documentation approved

---

#### Task C.6.2: Implement Error Handling

**ID:** C.6.2  
**Title:** Error Handling Implementation  
**Priority:** High  
**Assigned To:** Backend Engineer  
**Estimated Duration:** 2 hours  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.6.2.1:** Implement retry logic in services
  ```typescript
  // Retry configuration
  const retryConfig = {
    maxRetries: 3,
    initialDelay: 1000,
    maxDelay: 10000,
    backoff: 'exponential'
  };
  ```

- [ ] **C.6.2.2:** Add circuit breaker pattern
  ```typescript
  // Circuit breaker for external calls
  const circuitBreaker = new CircuitBreaker({
    threshold: 5,
    timeout: 30000
  });
  ```

- [ ] **C.6.2.3:** Implement dead letter queue
  ```yaml
  # DLQ configuration
  deadLetterQueue:
    enabled: true
    maxRetries: 3
    retention: 7d
  ```

- [ ] **C.6.2.4:** Add error logging
  - Log all errors with context
  - Include trace IDs
  - Categorize by severity

- [ ] **C.6.2.5:** Test error scenarios
  - Simulate service failure
  - Verify retry works
  - Verify DLQ receives failed messages

**Deliverables:**
- Retry logic implemented
- Circuit breaker configured
- DLQ operational
- Error logging active

**Acceptance Criteria:**
- [ ] Retry works on failure
- [ ] Circuit breaker opens on threshold
- [ ] Failed messages go to DLQ
- [ ] Errors logged properly

---

### C.7 Security & Permissions Tasks

#### Task C.7.1: Implement Secrets Management

**ID:** C.7.1  
**Title:** Secrets Management Implementation  
**Priority:** Critical  
**Assigned To:** Security Engineer  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.7.1.1:** Create Kubernetes secrets
  ```bash
  kubectl apply -f infrastructure/secrets/secrets.yaml
  ```

- [ ] **C.7.1.2:** Configure Dapr to use secrets store
  ```bash
  kubectl apply -f infrastructure/dapr/components/kubernetes-secrets.yaml
  ```

- [ ] **C.7.1.3:** Update services to use Dapr secrets API
  ```typescript
  // Get secret via Dapr
  const secret = await daprClient.secret.get(
    'kubernetes-secrets',
    'postgres-secret'
  );
  ```

- [ ] **C.7.1.4:** Verify secret access
  ```bash
  # Test secret retrieval
  curl http://localhost:3500/v1.0/secrets/kubernetes-secrets/postgres-secret
  ```

**Deliverables:**
- Secrets created
- Dapr configured
- Services using secrets API

**Acceptance Criteria:**
- [ ] Secrets exist in namespace
- [ ] Dapr can access secrets
- [ ] Services retrieve secrets successfully

---

#### Task C.7.2: Configure RBAC Rules

**ID:** C.7.2  
**Title:** RBAC Configuration  
**Priority:** Critical  
**Assigned To:** Security Engineer  
**Estimated Duration:** 1 hour  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.7.2.1:** Review required permissions per agent
  - Deployment Agent: Full CRUD
  - Monitoring Agent: Read-only
  - Messaging Agent: Topic management

- [ ] **C.7.2.2:** Create/update Role definitions
  ```bash
  kubectl apply -f infrastructure/rbac/roles.yaml
  ```

- [ ] **C.7.2.3:** Create/update RoleBindings
  ```bash
  kubectl apply -f infrastructure/rbac/rolebindings.yaml
  ```

- [ ] **C.7.2.4:** Test RBAC permissions
  ```bash
  # Test as different service accounts
  kubectl auth can-i get pods \
    --as=system:serviceaccount:phase5-production:monitoring-agent-sa
  ```

- [ ] **C.7.2.5:** Document RBAC matrix
  - Create permission matrix
  - Document who has what access
  - Review with team

**Deliverables:**
- Roles defined
- RoleBindings created
- RBAC matrix documented

**Acceptance Criteria:**
- [ ] All roles created
- [ ] Bindings correct
- [ ] Permission tests pass
- [ ] Matrix documented

---

#### Task C.7.3: Configure Authentication & Authorization

**ID:** C.7.3  
**Title:** Authentication and Authorization Setup  
**Priority:** Critical  
**Assigned To:** Security Engineer  
**Estimated Duration:** 2 hours  
**Status:** ☐ Pending ☐ In Progress ☐ Completed

**Subtasks:**

- [ ] **C.7.3.1:** Configure mTLS for service-to-service
  ```yaml
  # Dapr configuration
  spec:
    mtls:
      enabled: true
  ```

- [ ] **C.7.3.2:** Set up JWT authentication
  ```yaml
  # JWT middleware configuration
  jwt:
    issuer: "https://auth.phase5.io"
    audience: "phase5-api"
    jwksUri: "https://auth.phase5.io/.well-known/jwks.json"
  ```

- [ ] **C.7.3.3:** Configure Dapr access control
  ```yaml
  accessControl:
    defaultAction: deny
    policy:
    - appId: backend
      defaultAction: allow
  ```

- [ ] **C.7.3.4:** Test authentication flows
  - Test service-to-service with mTLS
  - Test user authentication with JWT
  - Test unauthorized access denied

- [ ] **C.7.3.5:** Document authentication flow
  - Create flow diagram
  - Document token lifecycle
  - List all auth endpoints

**Deliverables:**
- mTLS configured
- JWT authentication working
- Access control policies applied
- Authentication documentation

**Acceptance Criteria:**
- [ ] mTLS enabled between services
- [ ] JWT tokens validated
- [ ] Unauthorized access blocked
- [ ] Documentation complete

---

## Appendix D: Task Status Tracking

### Task Status Legend

- ☐ **Pending**: Task not started
- 🔄 **In Progress**: Task actively being worked on
- ✅ **Completed**: Task finished and verified
- ⚠️ **Blocked**: Task cannot proceed due to dependencyehind dependencies
- ❌ **Cancelled**: Task cancelled

### Progress Tracking Template

```markdown
## Sprint [Date Range]

### Completed This Sprint
| Task ID | Task Name | Assigned To | Status |
|---------|-----------|-------------|--------|
| C.1.1   | Cloud Provider Setup | John Doe | ✅ |

### In Progress
| Task ID | Task Name | Assigned To | % Complete | Blockers |
|---------|-----------|-------------|------------|----------|
| C.1.2   | Kubernetes Cluster | Jane Smith | 75% | None |

### Blocked
| Task ID | Task Name | Blocked By | Action Required |
|---------|-----------|------------|-----------------|
| C.3.1   | Kafka Deploy | C.1.2 | Wait for cluster ready |

### Next Sprint
| Task ID | Task Name | Priority | Dependencies |
|---------|-----------|----------|--------------|
| C.4.1   | CI/CD Workflow | High | C.1.2 |
```

---

**END OF PART C TASKS**

*Part C tasks provide actionable, assignable, and measurable tasks for cloud deployment implementation. Track progress using the status tracking template.*

*Part C Tasks Added: February 20, 2026*


---

## Appendix C: Part B Local Deployment Task Breakdown

### C.1 Overview

This appendix breaks down the Part B Local Deployment Plan (SP.PLAN.md Section 18) into structured, executable tasks organized into logical phases. Each task includes objective, commands, expected output, dependencies, and verification steps.

**Total Tasks:** 45  
**Estimated Duration:** 3-4 hours (first deployment)  
**Team Size:** 1-2 engineers

---

### Phase 1: Environment Setup (Tasks 1-6)

#### Task 1.1: Install Docker Desktop

**Objective:** Install Docker Desktop for container runtime  
**Priority:** Critical  
**Duration:** 10 minutes

**Commands:**
```bash
# Windows (PowerShell as Administrator)
winget install Docker.DockerDesktop

# Verify installation
docker --version
docker-compose --version
```

**Expected Output:**
- Docker Desktop installed and running
- `docker --version` returns version 24.x.x
- Docker Desktop icon appears in system tray

**Dependencies:** None

**Verification:**
```bash
docker run hello-world
# Expected: "Hello from Docker!" message
```

**Fallback/Recovery:**
- If installation fails: Download installer from docker.com
- If Docker won't start: Check virtualization enabled in BIOS
- If port conflict: Change Docker port in settings

---

#### Task 1.2: Install Minikube

**Objective:** Install Minikube for local Kubernetes cluster  
**Priority:** Critical  
**Duration:** 10 minutes

**Commands:**
```bash
# Windows (PowerShell as Administrator)
winget install minikube

# Verify
minikube version
```

**Expected Output:**
- Minikube version: v1.32.0 or higher

**Dependencies:** Task 1.1 (Docker installed)

**Verification:**
```bash
minikube version --short
# Expected: v1.32.0
```

**Fallback/Recovery:**
- If winget fails: Download MSI from GitHub releases
- If PATH issue: Restart terminal after installation

---

#### Task 1.3: Install kubectl

**Objective:** Install Kubernetes CLI  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
# Windows (PowerShell as Administrator)
winget install kubectl

# Verify
kubectl version --client
```

**Expected Output:**
- Client Version: v1.28.0 or higher

**Dependencies:** None

**Verification:**
```bash
kubectl version --client --short
# Expected: v1.28.0
```

**Fallback/Recovery:**
- Alternative: Download from kubernetes.io/docs/tasks/tools/

---

#### Task 1.4: Install Dapr CLI

**Objective:** Install Dapr command-line interface  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
# Windows (PowerShell as Administrator)
winget install dapr.cli

# Verify
dapr --version
```

**Expected Output:**
- CLI version: 1.12.0 or higher

**Dependencies:** None

**Verification:**
```bash
dapr --version
# Expected: 1.12.0
```

**Fallback/Recovery:**
- Alternative: `powershell -Command "iwr -useb https://raw.githubusercontent.com/dapr/cli/master/install/install.ps1 | iex"`

---

#### Task 1.5: Install Helm (Optional)

**Objective:** Install Helm package manager  
**Priority:** Recommended  
**Duration:** 5 minutes

**Commands:**
```bash
# Windows (PowerShell as Administrator)
winget install Helm.Helm

# Verify
helm version
```

**Expected Output:**
- version.BuildInfo{Version:"v3.13.x"}

**Dependencies:** None

**Verification:**
```bash
helm version --short
# Expected: v3.13.x
```

**Fallback/Recovery:**
- Download from helm.sh/docs/intro/install/

---

#### Task 1.6: Verify All Prerequisites

**Objective:** Confirm all tools are installed and accessible  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
echo "=== Prerequisites Check ==="
docker --version
minikube version --short
kubectl version --client --short
dapr --version
helm version --short
echo "=== All prerequisites verified ==="
```

**Expected Output:**
- All commands return version information without errors

**Dependencies:** Tasks 1.1-1.5

**Verification Checkpoint 1:**
- [ ] Docker installed and running
- [ ] Minikube installed
- [ ] kubectl installed
- [ ] Dapr CLI installed
- [ ] Helm installed (optional)

**Fallback/Recovery:**
- If any tool missing: Re-run installation for that tool
- If PATH issues: Restart terminal/PowerShell

---

### Phase 2: Project Structure Preparation (Tasks 7-9)

#### Task 2.1: Navigate to Project Directory

**Objective:** Set working directory to project root  
**Priority:** Critical  
**Duration:** 1 minute

**Commands:**
```bash
cd F:\phase_5
pwd
```

**Expected Output:**
- Current directory: F:\phase_5

**Dependencies:** Task 1.6

**Verification:**
```bash
ls
# Should show: SP.CONSTITUTION.md, services/, infrastructure/, etc.
```

---

#### Task 2.2: Verify Service Directories

**Objective:** Confirm all service directories exist  
**Priority:** Critical  
**Duration:** 3 minutes

**Commands:**
```bash
echo "=== Checking Service Directories ==="
ls services/backend/package.json
ls services/notification-service/package.json
ls services/websocket-service/package.json
ls services/recurring-service/package.json
ls services/frontend/package.json
echo "=== All services verified ==="
```

**Expected Output:**
- All package.json files exist

**Dependencies:** Task 2.1

**Verification:**
```bash
test -f services/backend/Dockerfile && echo "✓ Backend Dockerfile exists"
test -f services/notification-service/Dockerfile && echo "✓ Notification Dockerfile exists"
test -f services/websocket-service/Dockerfile && echo "✓ WebSocket Dockerfile exists"
test -f services/recurring-service/Dockerfile && echo "✓ Recurring Dockerfile exists"
```

**Fallback/Recovery:**
- If service missing: Create directory with basic package.json and Dockerfile

---

#### Task 2.3: Verify Infrastructure Directories

**Objective:** Confirm infrastructure configuration directories exist  
**Priority:** Critical  
**Duration:** 3 minutes

**Commands:**
```bash
echo "=== Checking Infrastructure Directories ==="
ls infrastructure/k8s/deployments/
ls infrastructure/k8s/services/
ls infrastructure/k8s/ingress/
ls infrastructure/dapr/
ls infrastructure/kafka/
echo "=== Infrastructure verified ==="
```

**Expected Output:**
- All directories exist with YAML files

**Dependencies:** Task 2.2

**Verification Checkpoint 2:**
- [ ] All service directories exist
- [ ] All infrastructure directories exist
- [ ] Dockerfiles present for all services
- [ ] Dapr components directory exists

**Fallback/Recovery:**
- Create missing directories: `mkdir -p <directory>`

---

### Phase 3: Kubernetes Cluster Initialization (Tasks 10-14)

#### Task 3.1: Start Minikube Cluster

**Objective:** Initialize local Kubernetes cluster  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
minikube start \
  --cpus=4 \
  --memory=8192 \
  --disk-size=40gb \
  --driver=docker \
  --container-runtime=docker \
  --kubernetes-version=v1.28.0
```

**Expected Output:**
- ✅ Done! kubectl is now configured to use the "minikube" cluster

**Dependencies:** Tasks 1.2, 1.1

**Verification:**
```bash
minikube status
# Expected: host: Running, kubelet: Running, apiserver: Running
```

**Fallback/Recovery:**
- If insufficient resources: Reduce --cpus and --memory
- If driver error: Try `--driver=docker` explicitly
- If fails: `minikube delete` and restart

---

#### Task 3.2: Enable Minikube Addons

**Objective:** Enable required Minikube addons  
**Priority:** High  
**Duration:** 3 minutes

**Commands:**
```bash
minikube addons enable metrics-server
minikube addons enable ingress
minikube addons list
```

**Expected Output:**
- metrics-server: enabled
- ingress: enabled

**Dependencies:** Task 3.1

**Verification:**
```bash
minikube addons list | grep -E "metrics-server|ingress"
```

**Fallback/Recovery:**
- If addon fails: `minikube addons disable <addon>` then re-enable

---

#### Task 3.3: Configure kubectl Context

**Objective:** Set kubectl to use Minikube cluster  
**Priority:** Critical  
**Duration:** 2 minutes

**Commands:**
```bash
kubectl config use-context minikube
kubectl config current-context
kubectl cluster-info
```

**Expected Output:**
- Context switched to "minikube"
- Kubernetes control plane is running

**Dependencies:** Task 3.1

**Verification:**
```bash
kubectl get nodes
# Expected: minikube Ready
```

**Fallback/Recovery:**
- If context missing: `minikube update-context`

---

#### Task 3.4: Verify Cluster Readiness

**Objective:** Confirm cluster is ready for deployments  
**Priority:** Critical  
**Duration:** 2 minutes

**Commands:**
```bash
kubectl get nodes
kubectl get namespaces
```

**Expected Output:**
- Node status: Ready
- Default namespaces visible

**Dependencies:** Task 3.3

**Verification Checkpoint 3:**
- [ ] Minikube running
- [ ] kubectl configured
- [ ] Node ready
- [ ] Addons enabled

**Fallback/Recovery:**
- If node not ready: `minikube stop && minikube start`

---

### Phase 4: Dapr Installation (Tasks 15-18)

#### Task 4.1: Initialize Dapr on Kubernetes

**Objective:** Install Dapr control plane  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
dapr init -k
```

**Expected Output:**
- ✅ Success! Dapr has been initialized to kubernetes

**Dependencies:** Task 3.4

**Verification:**
```bash
dapr status -k
```

**Fallback/Recovery:**
- If fails: `dapr uninstall -k` then retry
- Check network connectivity

---

#### Task 4.2: Verify Dapr Control Plane

**Objective:** Confirm all Dapr components are running  
**Priority:** Critical  
**Duration:** 3 minutes

**Commands:**
```bash
dapr status -k
kubectl get pods -n default | grep dapr
```

**Expected Output:**
- All 5 components (placement, operator, sidecar-injector, sentry, dashboard) Running

**Dependencies:** Task 4.1

**Verification:**
```bash
kubectl get crds | grep dapr.io
# Should show: components, configurations, subscriptions
```

**Fallback/Recovery:**
- If pods not running: Check logs `kubectl logs -n default -l app=dapr-operator`

---

#### Task 4.3: Verify Dapr CRDs

**Objective:** Confirm Dapr Custom Resource Definitions installed  
**Priority:** High  
**Duration:** 2 minutes

**Commands:**
```bash
kubectl get crds | grep dapr.io
```

**Expected Output:**
- components.dapr.io
- configurations.dapr.io
- subscriptions.dapr.io

**Dependencies:** Task 4.2

**Verification Checkpoint 4:**
- [ ] Dapr initialized
- [ ] All control plane pods running
- [ ] CRDs installed

**Fallback/Recovery:**
- If CRDs missing: Re-run `dapr init -k`

---

### Phase 5: Namespace & Secrets (Tasks 19-22)

#### Task 5.1: Create Phase 5 Namespace

**Objective:** Create isolated namespace for Phase V  
**Priority:** Critical  
**Duration:** 2 minutes

**Commands:**
```bash
kubectl create namespace phase5
kubectl label namespace phase5 dapr.io/enabled=true
```

**Expected Output:**
- namespace/phase5 created
- namespace/phase5 labeled

**Dependencies:** Task 4.3

**Verification:**
```bash
kubectl get namespace phase5
```

---

#### Task 5.2: Set Default Namespace

**Objective:** Configure kubectl to use phase5 namespace by default  
**Priority:** High  
**Duration:** 1 minute

**Commands:**
```bash
kubectl config set-context --current --namespace=phase5
kubectl config view --minify | grep namespace
```

**Expected Output:**
- namespace: phase5

**Dependencies:** Task 5.1

---

#### Task 5.3: Deploy Kubernetes Secrets

**Objective:** Create secrets for sensitive configuration  
**Priority:** Critical  
**Duration:** 3 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/dapr/secrets.yaml
kubectl get secrets
```

**Expected Output:**
- phase5-secrets, postgres-secret, redis-secret created

**Dependencies:** Task 5.2

**Verification:**
```bash
kubectl get secret phase5-secrets -o jsonpath='{.data}' | jq
```

**Fallback/Recovery:**
- If secret exists: `kubectl delete secret <name>` then re-apply

---

#### Task 5.4: Verify Secrets

**Objective:** Confirm secrets are accessible  
**Priority:** High  
**Duration:** 2 minutes

**Commands:**
```bash
kubectl get secrets
```

**Expected Output:**
- 3 secrets visible

**Verification Checkpoint 5:**
- [ ] Namespace created
- [ ] Namespace labeled for Dapr
- [ ] Secrets deployed
- [ ] Default namespace set

**Fallback/Recovery:**
- Recreate secrets if missing

---

### Phase 6: Infrastructure Deployment (Tasks 23-27)

#### Task 6.1: Deploy Redis

**Objective:** Deploy Redis cache for Pub/Sub  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/k8s/infrastructure/redis-statefulset.yaml
kubectl apply -f infrastructure/k8s/infrastructure/redis-service.yaml
kubectl wait --for=condition=Ready pod/redis-0 --timeout=300s
```

**Expected Output:**
- statefulset.apps/redis created
- service/redis-master created

**Dependencies:** Task 5.4

**Verification:**
```bash
kubectl get pod redis-0
# Expected: Running
```

---

#### Task 6.2: Deploy PostgreSQL

**Objective:** Deploy PostgreSQL database  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/k8s/infrastructure/postgres-statefulset.yaml
kubectl apply -f infrastructure/k8s/infrastructure/postgres-service.yaml
kubectl wait --for=condition=Ready pod/postgres-0 --timeout=300s
```

**Expected Output:**
- statefulset.apps/postgres created

**Dependencies:** Task 6.1

**Verification:**
```bash
kubectl get pod postgres-0
# Expected: Running
```

---

#### Task 6.3: Deploy Redpanda

**Objective:** Deploy Redpanda for Kafka-compatible messaging  
**Priority:** High  
**Duration:** 5 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/k8s/infrastructure/redpanda-statefulset.yaml
kubectl apply -f infrastructure/k8s/infrastructure/redpanda-service.yaml
kubectl wait --for=condition=Ready pod/redpanda-0 --timeout=300s
```

**Expected Output:**
- statefulset.apps/redpanda created

**Dependencies:** Task 6.2

**Verification Checkpoint 6:**
- [ ] Redis running
- [ ] PostgreSQL running
- [ ] Redpanda running

**Fallback/Recovery:**
- Delete stuck pods: `kubectl delete pod <pod-name> --force --grace-period=0`

---

### Phase 7: Dapr Components Configuration (Tasks 28-32)

#### Task 7.1: Deploy Pub/Sub Component

**Objective:** Configure Dapr Pub/Sub for event messaging  
**Priority:** Critical  
**Duration:** 3 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/dapr/pubsub.yaml
kubectl get components pubsub
```

**Expected Output:**
- component.dapr.io/pubsub created

**Dependencies:** Task 6.3

**Verification:**
```bash
kubectl get components
```

---

#### Task 7.2: Deploy State Store Component

**Objective:** Configure Dapr State Store for persistence  
**Priority:** Critical  
**Duration:** 3 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/dapr/statestore.yaml
kubectl get components statestore
```

**Expected Output:**
- component.dapr.io/statestore created

**Dependencies:** Task 7.1

---

#### Task 7.3: Deploy Cron Binding

**Objective:** Configure Dapr Cron binding for scheduled tasks  
**Priority:** High  
**Duration:** 3 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/dapr/cron-binding.yaml
kubectl get components cron-trigger
```

**Expected Output:**
- component.dapr.io/cron-trigger created

**Dependencies:** Task 7.2

---

#### Task 7.4: Deploy Event Subscriptions

**Objective:** Configure event subscriptions for services  
**Priority:** High  
**Duration:** 3 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/dapr/subscriptions.yaml
kubectl get subscriptions
```

**Expected Output:**
- 3 subscriptions created (task-events, reminder-events, websocket-broadcast)

**Dependencies:** Task 7.3

**Verification Checkpoint 7:**
- [ ] Pub/Sub configured
- [ ] State Store configured
- [ ] Cron binding configured
- [ ] Subscriptions configured

**Fallback/Recovery:**
- Re-apply component YAML if missing

---

### Phase 8: Application Services Deployment (Tasks 33-38)

#### Task 8.1: Build Backend Image

**Objective:** Build and load Backend Docker image  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
cd services/backend
docker build -t phase5/backend:latest .
minikube image load phase5/backend:latest
cd ../..
```

**Expected Output:**
- Successfully built phase5/backend:latest

**Dependencies:** Task 7.4

**Verification:**
```bash
minikube image list | grep backend
```

---

#### Task 8.2: Build Notification Service Image

**Objective:** Build and load Notification Service image  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
cd services/notification-service
docker build -t phase5/notification-service:latest .
minikube image load phase5/notification-service:latest
cd ../..
```

**Dependencies:** Task 8.1

---

#### Task 8.3: Build WebSocket Service Image

**Objective:** Build and load WebSocket Service image  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
cd services/websocket-service
docker build -t phase5/websocket-service:latest .
minikube image load phase5/websocket-service:latest
cd ../..
```

**Dependencies:** Task 8.2

---

#### Task 8.4: Build Recurring Service Image

**Objective:** Build and load Recurring Service image  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
cd services/recurring-service
docker build -t phase5/recurring-service:latest .
minikube image load phase5/recurring-service:latest
cd ../..
```

**Dependencies:** Task 8.3

---

#### Task 8.5: Deploy All Services

**Objective:** Deploy all application services to Kubernetes  
**Priority:** Critical  
**Duration:** 10 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/k8s/deployments/
kubectl apply -f infrastructure/k8s/services/
kubectl wait --for=condition=available deployment --all --timeout=300s
```

**Expected Output:**
- All deployments created and available

**Dependencies:** Tasks 8.1-8.4

**Verification:**
```bash
kubectl get deployments
kubectl get pods
# Expected: All pods Running (2/2 containers)
```

**Fallback/Recovery:**
- Check pod logs: `kubectl logs <pod-name>`
- Describe pod: `kubectl describe pod <pod-name>`

---

### Phase 9: Ingress & Networking (Tasks 39-41)

#### Task 9.1: Apply Ingress Configuration

**Objective:** Configure NGINX Ingress for external access  
**Priority:** High  
**Duration:** 3 minutes

**Commands:**
```bash
kubectl apply -f infrastructure/k8s/ingress/ingress.yaml
kubectl get ingress
```

**Expected Output:**
- ingress.networking.k8s.io/phase5-ingress created

**Dependencies:** Task 8.5

---

#### Task 9.2: Configure Host File

**Objective:** Add phase5.local to hosts file  
**Priority:** High  
**Duration:** 2 minutes

**Commands:**
```bash
# Windows (PowerShell as Administrator)
$ip = minikube ip
Add-Content -Path "C:\Windows\System32\drivers\etc\hosts" -Value "$ip phase5.local"

# Verify
Get-Content C:\Windows\System32\drivers\etc\hosts | Select-String phase5.local
```

**Expected Output:**
- Entry added to hosts file

**Dependencies:** Task 9.1

---

#### Task 9.3: Test Ingress Access

**Objective:** Verify ingress routing works  
**Priority:** Critical  
**Duration:** 3 minutes

**Commands:**
```bash
curl -H "Host: phase5.local" http://$(minikube ip)/health
```

**Expected Output:**
- `{"status":"healthy",...}`

**Verification Checkpoint 9:**
- [ ] Ingress configured
- [ ] Host file updated
- [ ] Health endpoint accessible

**Fallback/Recovery:**
- Clear DNS cache: `ipconfig /flushdns`
- Check ingress logs: `kubectl logs -n phase5 -l app.kubernetes.io/name=ingress-nginx`

---

### Phase 10: Final Verification (Tasks 42-45)

#### Task 10.1: Comprehensive Status Check

**Objective:** Verify all components are running  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
echo "=== CLUSTER ==="
minikube status

echo "=== DAPR ==="
dapr status -k

echo "=== PODS ==="
kubectl get pods -n phase5

echo "=== DEPLOYMENTS ==="
kubectl get deployments -n phase5

echo "=== COMPONENTS ==="
kubectl get components -n phase5
```

**Expected Output:**
- All components healthy and running

**Dependencies:** Task 9.3

---

#### Task 10.2: Test API Endpoints

**Objective:** Verify all API endpoints are accessible  
**Priority:** Critical  
**Duration:** 5 minutes

**Commands:**
```bash
# Test Task API
curl http://phase5.local/api/v1/tasks

# Test creating task
curl -X POST http://phase5.local/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Task","priority":"high"}'
```

**Expected Output:**
- Tasks endpoint returns JSON
- Task creation succeeds

**Dependencies:** Task 10.1

---

#### Task 10.3: Test Event Flow

**Objective:** Verify event publishing works  
**Priority:** High  
**Duration:** 5 minutes

**Commands:**
```bash
# Publish event
curl -X POST http://localhost:3500/v1.0/publish/pubsub/task.events \
  -H "Content-Type: application/json" \
  -d '{"type":"task.created","data":{"task_id":"test-123"}}'

# Check logs
kubectl logs -n phase5 -l app=notification-service | grep "task.created"
```

**Expected Output:**
- Event published successfully
- Notification service received event

**Dependencies:** Task 10.2

---

#### Task 10.4: Final Deployment Summary

**Objective:** Document deployment completion  
**Priority:** High  
**Duration:** 3 minutes

**Commands:**
```bash
echo "============================================"
echo "Phase V Part B - Deployment Complete"
echo "============================================"
echo ""
echo "Access URLs:"
echo "  Frontend:    http://phase5.local"
echo "  Backend API: http://phase5.local/api/v1/tasks"
echo "  WebSocket:   ws://phase5.local/ws"
echo "  Health:      http://phase5.local/health"
echo "  Dapr Dashboard: http://localhost:8080"
echo ""
echo "Minikube IP: $(minikube ip)"
```

**Verification Checkpoint 10 (Final):**
- [ ] All pods running
- [ ] All deployments available
- [ ] All Dapr components configured
- [ ] Ingress working
- [ ] API endpoints accessible
- [ ] Event flow working
- [ ] Documentation updated

**Fallback/Recovery:**
- Full reset: `./scripts/reset.sh` then restart from Task 3.1

---

## Task Dependency Graph

```
Phase 1: Environment Setup (1.1-1.6)
    ↓
Phase 2: Project Structure (2.1-2.3)
    ↓
Phase 3: Kubernetes Cluster (3.1-3.4)
    ↓
Phase 4: Dapr Installation (4.1-4.3)
    ↓
Phase 5: Namespace & Secrets (5.1-5.4)
    ↓
Phase 6: Infrastructure (6.1-6.3)
    ↓
Phase 7: Dapr Components (7.1-7.4)
    ↓
Phase 8: Application Services (8.1-8.5)
    ↓
Phase 9: Ingress (9.1-9.3)
    ↓
Phase 10: Verification (10.1-10.4)
```

---

## Quick Reference: Task Commands

| Phase | Task | Command |
|-------|------|---------|
| 1 | Install Tools | `winget install Docker.DockerDesktop minikube kubectl dapr.cli Helm.Helm` |
| 3 | Start Cluster | `minikube start --cpus=4 --memory=8192` |
| 4 | Init Dapr | `dapr init -k` |
| 5 | Create Namespace | `kubectl create namespace phase5` |
| 6 | Deploy Redis | `kubectl apply -f infrastructure/k8s/infrastructure/redis-statefulset.yaml` |
| 7 | Deploy Pub/Sub | `kubectl apply -f infrastructure/dapr/pubsub.yaml` |
| 8 | Build Images | `docker build -t phase5/backend:latest . && minikube image load phase5/backend:latest` |
| 9 | Configure Ingress | `kubectl apply -f infrastructure/k8s/ingress/ingress.yaml` |
| 10 | Verify | `kubectl get pods -n phase5` |

---

**END OF PART B TASK BREAKDOWN**

*This task breakdown provides actionable, step-by-step instructions for deploying Phase V Part B. Execute tasks sequentially, completing verification checkpoints before proceeding.*

*Part B Tasks Added: February 20, 2026*
