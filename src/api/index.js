import http from './request';

// 认证
export const authApi = {
  register: (data) => http.post('/auth/register', data),
  login: (data) => http.post('/auth/login', data),
  me: () => http.get('/auth/me'),
  updateProfile: (data) => http.put('/auth/profile', data),
  uploadAvatar: (file) => {
    const form = new FormData();
    form.append('avatar', file);
    return http.post('/upload/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// 文章
export const articleApi = {
  list: (params) => http.get('/articles', { params }),
  detail: (idOrSlug) => http.get(`/articles/${idOrSlug}`),
  archive: () => http.get('/articles/archive'),
  author: (idOrUsername, params) => http.get(`/articles/author/${idOrUsername}`, { params }),
  create: (data) => http.post('/articles', data),
  update: (id, data) => http.put(`/articles/${id}`, data),
  remove: (id) => http.delete(`/articles/${id}`),
  like: (id) => http.post(`/articles/${id}/like`),
  collect: (id) => http.post(`/articles/${id}/collect`),
  myCollections: (params) => http.get('/articles/my/collections', { params }),
  myLikes: (params) => http.get('/articles/my/likes', { params }),
  drafts: (params) => http.get('/articles/drafts', { params }),
  trash: (params) => http.get('/articles/trash', { params }),
  stats: () => http.get('/articles/stats'),
  creatorCenter: () => http.get('/articles/my/creator-center'),
  toggleTop: (id) => http.post(`/articles/${id}/top`),
  restore: (id) => http.post(`/articles/${id}/restore`),
  destroy: (id) => http.delete(`/articles/${id}/force`),
  verifyPassword: (idOrSlug, password) => http.post(`/articles/${idOrSlug}/verify-password`, { password }),
};

// 评论
export const commentApi = {
  listByArticle: (articleId) => http.get(`/articles/${articleId}/comments`),
  create: (data) => http.post('/comments', data),
  remove: (id) => http.delete(`/comments/${id}`),
  myList: () => http.get('/comments/my'),
};

// 分类
export const categoryApi = {
  list: () => http.get('/categories'),
  detail: (slug) => http.get(`/categories/${slug}`),
  create: (data) => http.post('/categories', data),
  update: (id, data) => http.put(`/categories/${id}`, data),
  remove: (id) => http.delete(`/categories/${id}`),
};

// 标签
export const tagApi = {
  list: () => http.get('/tags'),
  detail: (slug) => http.get(`/tags/${slug}`),
};

// 资源
export const resourceApi = {
  list: (params) => http.get('/resources', { params }),
  detail: (id) => http.get(`/resources/${id}`),
};

// 搜索
export const searchApi = {
  search: (params) => http.get('/search', { params }),
};

// 用户
export const userApi = {
  search: (keyword) => http.get('/users/search', { params: { keyword } }),
};

// 关注
export const followApi = {
  toggle: (userId) => http.post(`/follow/${userId}`),
  check: (userId) => http.get(`/follow/check/${userId}`),
  stats: () => http.get('/follow/stats'),
  following: () => http.get('/follow/following'),
  followers: () => http.get('/follow/followers'),
};

// 学习路线
export const roadmapApi = {
  list: () => http.get('/roadmaps'),
  detail: (id) => http.get(`/roadmaps/${id}`),
  toggleProgress: (id, data) => http.post(`/roadmaps/${id}/progress`, data),
  create: (data) => http.post('/roadmaps', data),
  update: (id, data) => http.put(`/roadmaps/${id}`, data),
  remove: (id) => http.delete(`/roadmaps/${id}`),
};

// 打卡
export const checkInApi = {
  checkIn: (data) => http.post('/checkins', data),
  stats: () => http.get('/checkins/stats'),
  calendar: (year, month) => http.get('/checkins/calendar', { params: { year, month } }),
};

// 通知
export const notificationApi = {
  list: (params) => http.get('/notifications', { params }),
  markRead: (id) => http.post(`/notifications/${id}/read`),
  markAllRead: () => http.post('/notifications/read-all'),
  remove: (id) => http.delete(`/notifications/${id}`),
};

// 站点设置
export const settingApi = {
  getAll: () => http.get('/settings'),
  getOne: (key) => http.get(`/settings/${key}`),
  update: (key, value) => http.put(`/settings/${key}`, { value }),
  batchUpdate: (data) => http.post('/settings/batch', data),
};

// 媒体管理
export const mediaApi = {
  upload: (formData) => http.post('/media/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  list: (params) => http.get('/media', { params }),
  remove: (id) => http.delete(`/media/${id}`),
};

// 专栏
export const seriesApi = {
  list: (params) => http.get('/series', { params }),
  detail: (idOrSlug) => http.get(`/series/${idOrSlug}`),
  create: (data) => http.post('/series', data),
  update: (id, data) => http.put(`/series/${id}`, data),
  remove: (id) => http.delete(`/series/${id}`),
};

// 多媒体
export const galleryApi = {
  list: (params) => http.get('/galleries', { params }),
  detail: (id) => http.get(`/galleries/${id}`),
  create: (data) => http.post('/galleries', data),
  update: (id, data) => http.put(`/galleries/${id}`, data),
  remove: (id) => http.delete(`/galleries/${id}`),
};