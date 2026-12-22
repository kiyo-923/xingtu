import { Sequelize, DataTypes } from 'sequelize';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 生产用 PostgreSQL（DATABASE_URL），本地开发用 SQLite
const isPostgres = !!process.env.DATABASE_URL;

let sequelize;

if (isPostgres) {
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    logging: false,
    define: { timestamps: true, underscored: true },
    dialectOptions:
      process.env.NODE_ENV === 'production'
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : {},
  });
} else {
  const storage = process.env.DB_PATH || path.join(__dirname, '../../database.sqlite');
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage,
    logging: false,
    define: { timestamps: true, underscored: true },
  });
}

export { sequelize };

// 跨数据库：为已有表添加缺失列（queryInterface，避免 SQLite/Postgres 语法差异）
async function addColumnIfNotExists(table, column, attribute) {
  const qi = sequelize.getQueryInterface();
  try {
    const tableDesc = await qi.describeTable(table);
    if (!tableDesc[column]) {
      await qi.addColumn(table, column, attribute);
      console.log(`  + ${table}.${column} 已添加`);
    }
  } catch (e) {
    console.warn(`  ! ${table}.${column}: ${e.message}`);
  }
}

// 清理 Sequelize alter 留下的备份表（仅 SQLite）
async function cleanupBackupTables() {
  if (isPostgres) return;
  try {
    const [tables] = await sequelize.query(
      "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE '%_backup';"
    );
    for (const t of tables) {
      await sequelize.query(`DROP TABLE IF EXISTS "${t.name}";`);
    }
  } catch (e) { /* 忽略 */ }
}

// 数据库迁移：为已有表添加新字段
async function migrate() {
  await cleanupBackupTables();
  // User 表新增字段
  await addColumnIfNotExists('users', 'phone', { type: DataTypes.STRING(20) });
  // Article 表新增字段（全新部署时 sync 已建好，此处仅给旧表补列）
  await addColumnIfNotExists('articles', 'scheduled_at', { type: DataTypes.DATE });
  await addColumnIfNotExists('articles', 'password', { type: DataTypes.STRING(100) });
  await addColumnIfNotExists('articles', 'series_id', { type: DataTypes.INTEGER });
  await addColumnIfNotExists('articles', 'series_order', { type: DataTypes.INTEGER, defaultValue: 0 });
  await addColumnIfNotExists('articles', 'deleted_at', { type: DataTypes.DATE });
  await addColumnIfNotExists('articles', 'extra_content', { type: DataTypes.TEXT('long') });
  await addColumnIfNotExists('comments', 'is_pinned', { type: DataTypes.BOOLEAN, defaultValue: false });
  await addColumnIfNotExists('comments', 'is_malicious', { type: DataTypes.BOOLEAN, defaultValue: false });
  await addColumnIfNotExists('comments', 'malicious_reason', { type: DataTypes.STRING(200) });
  await addColumnIfNotExists('comments', 'flagged_by', { type: DataTypes.INTEGER });
  await addColumnIfNotExists('comments', 'flagged_at', { type: DataTypes.DATE });
  await addColumnIfNotExists('users', 'auto_approve_comments', { type: DataTypes.BOOLEAN, defaultValue: false });
  // Announcement 表新增字段
  await addColumnIfNotExists('announcements', 'force_read', { type: DataTypes.BOOLEAN, defaultValue: false });
}

export async function connectDB() {
  try {
    await sequelize.authenticate();
    console.log(`✅ ${isPostgres ? 'PostgreSQL' : 'SQLite'} 连接成功`);
    await migrate();
    await sequelize.sync();
    console.log('✅ 数据库同步完成');
    if (!isPostgres) {
      const storage = process.env.DB_PATH || path.join(__dirname, '../../database.sqlite');
      console.log('   数据库文件:', storage);
    }
  } catch (err) {
    console.error('❌ 数据库连接失败:', err);
    process.exit(1);
  }
}
