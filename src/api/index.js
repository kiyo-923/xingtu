import http from './request';

// AI 助手（知途）—— 大模型响应较慢，单独放宽超时
export const aiApi = {
  chat: (data) => http.post('/ai/chat', data, { timeout: 60000 }),
};

// 认证
export const authApi = {
  register: (data) => http.post('/auth/register', data),
  login: (data) => http.post('/auth/login', data),
  me: () => http.get('/auth/me'),
  updateProfile: (data) => http.put('/auth/profile', data),
  updatePrivacy: (data) => http.put('/auth/privacy', data),
  sendCode: (email) => http.post('/auth/send-code', { email }),
  sendEmailCode: (email) => http.post('/auth/email/send-code', { email }),
  updateEmail: (email, code) => http.put('/auth/email', { email, code }),
  changePassword: (data) => http.put('/auth/password', data),
  sendPhoneCode: (phone) => http.post('/auth/phone/send-code', { phone }),
  bindPhone: (phone, code) => http.put('/auth/phone', { phone, code }),
  unbindPhone: () => http.delete('/auth/phone'),
  loginLogs: (params) => http.get('/auth/login-logs', { params }),
  deactivate: (confirm) => http.delete('/auth/account', { data: { confirm } }),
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
  myList: (params) => http.get('/articles/my', { params }),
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
  pin: (id) => http.post(`/comments/${id}/pin`),
  myList: () => http.get('/comments/my'),
  // 我名下文章的评论（文章作者视角）
  onMyArticles: (params) => http.get('/my/comments', { params }),
  // 待审核（作者看自己作品 / 管理员看全站）
  pending: (params) => http.get('/comments/pending', { params }),
  // 审核（仅作品作者）
  moderate: (id, action) => http.post(`/comments/${id}/moderate`, { action }),
  // 恶意评论标记（仅管理员）
  flag: (id, reason) => http.post(`/admin/comments/${id}/flag`, { reason }),
  detectMalicious: () => http.post('/admin/comments/detect'),
  // 作者自动通过开关
  getSettings: () => http.get('/my/comment-settings'),
  updateSettings: (data) => http.put('/my/comment-settings', data),
};

// 阅读笔记
export const noteApi = {
  listByArticle: (articleId) => http.get(`/articles/${articleId}/notes`),
  myList: () => http.get('/notes/my'),
  create: (articleId, content) => http.post(`/articles/${articleId}/notes`, { content }),
  update: (id, content) => http.put(`/notes/${id}`, { content }),
  remove: (id) => http.delete(`/notes/${id}`),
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
  suggest: (q) => http.get('/search/suggest', { params: { q } }),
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
  clearAll: () => http.delete('/notifications'),
};

// 后台管理（管理员）
export const adminApi = {
  stats: () => http.get('/admin/stats'),
  users: (params) => http.get('/admin/users', { params }),
  updateUserRole: (id, role) => http.put(`/admin/users/${id}/role`, { role }),
  updateUserStatus: (id, status) => http.put(`/admin/users/${id}/status`, { status }),
  pendingArticles: (params) => http.get('/admin/articles/pending', { params }),
  moderateArticle: (id, data) => http.post(`/admin/articles/${id}/moderate`, data),
  pendingComments: (params) => http.get('/comments/pending', { params }),
  moderateComment: (id, action) => http.post(`/comments/${id}/moderate`, { action }),
  comments: (params) => http.get('/admin/comments', { params }),
  createTag: (data) => http.post('/admin/tags', data),
  updateTag: (id, data) => http.put(`/admin/tags/${id}`, data),
  removeTag: (id) => http.delete(`/admin/tags/${id}`),
  resources: (params) => http.get('/admin/resources', { params }),
  createResource: (data) => http.post('/admin/resources', data),
  updateResource: (id, data) => http.put(`/admin/resources/${id}`, data),
  removeResource: (id) => http.delete(`/admin/resources/${id}`),
  moderateResource: (id, action) => http.post(`/admin/resources/${id}/moderate`, { action }),
};

// 生活动态
export const momentApi = {
  list: (params) => http.get('/moments', { params }),
  detail: (id) => http.get(`/moments/${id}`),
  create: (data) => http.post('/moments', data),
  update: (id, data) => http.put(`/moments/${id}`, data),
  remove: (id) => http.delete(`/moments/${id}`),
  toggleLike: (id) => http.post(`/moments/${id}/like`),
};

// 站点设置
export const settingApi = {
  getAll: () => http.get('/settings'),
  getOne: (key) => http.get(`/settings/${key}`),
  update: (key, value) => http.put(`/settings/${key}`, { value }),
  batchUpdate: (data) => http.post('/settings/batch', data),
};

// 停服 / 功能开关
export const featureApi = {
  list: () => http.get('/features'),
  update: (disabled) => http.put('/admin/features', { disabled }),
};

// 站点公告
export const announcementApi = {
  active: () => http.get('/announcements/active'),
  getById: (id) => http.get(`/announcements/${id}`),
  read: (id) => http.post(`/announcements/${id}/read`),
  list: (params) => http.get('/admin/announcements', { params }),
  create: (data) => http.post('/admin/announcements', data),
  update: (id, data) => http.put(`/admin/announcements/${id}`, data),
  toggle: (id) => http.patch(`/admin/announcements/${id}/toggle`),
  remove: (id) => http.delete(`/admin/announcements/${id}`),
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