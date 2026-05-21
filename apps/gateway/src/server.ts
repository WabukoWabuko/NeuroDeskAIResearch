import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { z } from 'zod';
import { DocumentSchema, ProjectSchema } from '@neurodesk/shared-types';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'tauri://localhost'],
  credentials: true,
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'neurodesk-gateway',
    version: '0.1.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API Info
app.get('/api/v1', (req, res) => {
  res.json({
    name: "NeuroDesk API Gateway",
    version: "v1",
    description: "Central gateway for NeuroDesk AI Research Assistant",
    documentation: "/api/v1/docs",
    services: {
      ingestion: "http://localhost:8001",
      vector: "http://localhost:8002",
      ai: "http://localhost:8003"
    }
  });
});

// ========================
// PROJECTS ROUTES
// ========================
app.get('/api/v1/projects', async (req, res) => {
  // TODO: Connect to auth + database later
  res.json({
    projects: [
      {
        id: "default-project",
        name: "Default Workspace",
        description: "My primary research workspace",
        documentCount: 0,
        createdAt: new Date().toISOString()
      }
    ]
  });
});

app.post('/api/v1/projects', async (req, res) => {
  try {
    const projectData = ProjectSchema.partial().parse(req.body);
    // TODO: Save to database
    res.status(201).json({
      success: true,
      project: { id: crypto.randomUUID(), ...projectData }
    });
  } catch (error) {
    res.status(400).json({ error: 'Invalid project data' });
  }
});

// ========================
// DOCUMENTS ROUTES
// ========================
app.post('/api/v1/documents/ingest', async (req, res) => {
  try {
    const { projectId, fileName } = req.body;
    
    // Forward to Ingestion Service
    const response = await fetch('http://ingestion-service:8001/ingest/pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    res.status(500).json({ 
      error: 'Ingestion failed', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

app.get('/api/v1/documents', async (req, res) => {
  const { projectId } = req.query;
  res.json({
    documents: [],
    projectId: projectId || 'default'
  });
});

// ========================
// CHAT / RAG ROUTES
// ========================
const ChatRequestSchema = z.object({
  message: z.string().min(1),
  projectId: z.string().optional(),
  model: z.string().default('llama3.1'),
  temperature: z.number().min(0).max(2).optional(),
});

app.post('/api/v1/chat', async (req, res) => {
  try {
    const validated = ChatRequestSchema.parse(req.body);

    const aiResponse = await fetch('http://ai-service:8003/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validated)
    });

    const data = await aiResponse.json();
    res.status(aiResponse.status).json(data);
  } catch (error) {
    res.status(400).json({ 
      error: 'Invalid chat request',
      details: error instanceof Error ? error.message : 'Validation failed'
    });
  }
});

// ========================
// SEARCH ROUTES
// ========================
app.post('/api/v1/search', async (req, res) => {
  try {
    const response = await fetch('http://vector-service:8002/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    res.status(500).json({ error: 'Search failed' });
  }
});

// ========================
// SERVICE HEALTH
// ========================
app.get('/api/v1/services/health', async (req, res) => {
  const services = ['ingestion-service', 'vector-service', 'ai-service'];
  const healthChecks = await Promise.all(
    services.map(async (service) => {
      try {
        const response = await fetch(`http://${service}:8001/health`);
        return { service, status: response.ok ? 'healthy' : 'unhealthy' };
      } catch {
        return { service, status: 'unreachable' };
      }
    })
  );

  res.json({ services: healthChecks });
});

// Error Handling Middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message || 'Something went wrong'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 NeuroDesk Gateway running on http://localhost:${PORT}`);
  console.log(`📡 Health Check → http://localhost:${PORT}/health`);
  console.log(`💬 Chat API    → http://localhost:${PORT}/api/v1/chat`);
});

export default app;