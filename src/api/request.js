import axios from 'axios';

const instance = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

instance.interceptors.response.use(
  (res) => {
    const { code, data, message } = res.data;
    if (code === 503) {
      const err = new Error(message || '系统维护中，部分功能暂不可用，请稍后再试。');
      err.__maintenance = true;
      return Promise.reject(err);
    }
    if (code !== 0) return Promise.reject(new Error(message || '请求失败'));
    return data;
  },
  (err) => {
    if (err.response?.status === 503) {
      const serverMsg = err.response.data?.message || '系统维护中，部分功能暂不可用，请稍后再试。';
      const wrapped = new Error(serverMsg);
      wrapped.__maintenance = true;
      return Promise.reject(wrapped);
    }
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!location.pathname.startsWith('/login')) {
        location.href = '/login';
      }
    }
    return Promise.reject(err.response?.data || err);
  }
);

export default instance;
