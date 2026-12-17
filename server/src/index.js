import { app } from './app.js';
import { config } from './config.js';
import './database/seed.js';
import { initializeAdmin } from './services/authService.js';
await initializeAdmin();
app.listen(config.port,'0.0.0.0',()=>console.log(`ServiceFlow API listening on port ${config.port}`));
