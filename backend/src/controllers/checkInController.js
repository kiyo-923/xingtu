import { Op } from 'sequelize';
import { CheckIn } from '../models/index.js';
import { success } from '../utils/helpers.js';

export async function checkIn(req, res, next) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const { content, duration, mood } = req.body;

    const [record, created] = await CheckIn.findOrCreate({
      where: { userId: req.user.id, date: today },
      defaults: { userId: req.user.id, date: today, content, duration, mood },
    });
    if (!created) {
      await record.update({ content, duration, mood });
    }
    success(res, record, created ? '打卡成功' : '今日打卡已更新');
  } catch (err) { next(err); }
}

export async function stats(req, res, next) {
  try {
    const userId = req.user.id;
    const records = await CheckIn.findAll({
      where: { userId },
      order: [['date', 'DESC']],
    });

    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      if (records.find((r) => r.date === dateStr)) streak++;
      else break;
    }

    const totalDuration = records.reduce((s, r) => s + (r.duration || 0), 0);

    success(res, {
      total: records.length,
      streak,
      totalDuration,
      records: records.slice(0, 30),
    });
  } catch (err) { next(err); }
}

export async function calendar(req, res, next) {
  try {
    const { year, month } = req.query;
    const start = `${year}-${String(month).padStart(2, '0')}-01`;
    const end = `${year}-${String(month).padStart(2, '0')}-31`;
    const records = await CheckIn.findAll({
      where: {
        userId: req.user.id,
        date: { [Op.between]: [start, end] },
      },
      order: [['date', 'ASC']],
    });
    success(res, records);
  } catch (err) { next(err); }
}