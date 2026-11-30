import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health Check
app.get('/healthz', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'Akure HandiConnect Backend API',
    timestamp: new Date().toISOString()
  });
});

// Root API Welcome
app.get('/api/v1', (req, res) => {
  res.json({
    message: 'Welcome to Akure HandiConnect Backend API',
    version: '1.0.0',
    documentation: '/BACKEND_PRD.md'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Akure HandiConnect Backend running on http://localhost:${PORT}`);
});
