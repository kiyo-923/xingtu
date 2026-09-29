import app from './app.js';
import { connectDB } from './config/database.js';
//import './config/redis.js';
import dotenv from 'dotenv';
dotenv.config();

const PORT = process.env.PORT || 3000;

(async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 服务启动: http://localhost:${PORT}`);
  });
})();