import { app } from './app.js';
import { config } from './config.js';
import './database/seed.js';
app.listen(config.port,'127.0.0.1',()=>console.log(`ServiceFlow API listening on http://localhost:${config.port}`));
