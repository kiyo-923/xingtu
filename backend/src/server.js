// 必须放在最前：保证后续模块读取 process.env 时 .env 已加载
import 'dotenv/config';
import { Op } from 'sequelize';
import app from './app.js';
import { connectDB } from './config/database.js';
import { Article } from './models/index.js';
//import './config/redis.js';

const PORT = process.env.PORT || 3000;
const SCHEDULE_INTERVAL = 60 * 1000;

// 定时发布：把到达 scheduledAt 的待发布文章转为已发布
async function publishScheduledArticles() {
  try {
    const due = await Article.findAll({
      where: { status: 'scheduled', scheduledAt: { [Op.lte]: new Date() } },
      attributes: ['id', 'scheduledAt'],
    });
    for (const article of due) {
      await article.update({
        status: 'published',
        publishedAt: article.scheduledAt || new Date(),
      });
    }
    if (due.length) console.log(`⏰ 定时发布 ${due.length} 篇文章`);
  } catch (err) {
    console.error('定时发布任务执行失败:', err.message);
  }
}

(async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 服务启动: http://localhost:${PORT}`);
  });
  setInterval(publishScheduledArticles, SCHEDULE_INTERVAL);
  publishScheduledArticles();
})();
