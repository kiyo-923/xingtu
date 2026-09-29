import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

export const formatDate = (d) => dayjs(d).format('YYYY-MM-DD');
export const fromNow = (d) => dayjs(d).fromNow();