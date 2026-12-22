import { createRouter, createWebHistory } from 'vue-router';
import { useUserStore } from '@/stores/user';

const routes = [
  { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
  { path: '/articles', name: 'articles', component: () => import('@/views/ArticlesView.vue') },
  { path: '/article/:idOrSlug', name: 'article-detail', component: () => import('@/views/ArticleDetailView.vue') },
  { path: '/series/:idOrSlug', name: 'series-detail', component: () => import('@/views/SeriesDetailView.vue') },
  { path: '/categories', name: 'categories', component: () => import('@/views/CategoriesView.vue') },
  { path: '/category/:slug', name: 'category-detail', component: () => import('@/views/CategoryDetailView.vue') },
  { path: '/tags/:slug', name: 'tag-detail', component: () => import('@/views/TagDetailView.vue') },
  { path: '/resources', name: 'resources', component: () => import('@/views/ResourcesView.vue') },
  { path: '/gallery', name: 'gallery', component: () => import('@/views/GalleryView.vue') },
  { path: '/archive', name: 'archive', component: () => import('@/views/ArchiveView.vue') },
  { path: '/about', name: 'about', component: () => import('@/views/AboutView.vue') },
  { path: '/author/:idOrUsername', name: 'author', component: () => import('@/views/AuthorView.vue') },
  { path: '/users', name: 'users', component: () => import('@/views/UsersView.vue') },
  { path: '/search', name: 'search', component: () => import('@/views/SearchView.vue') },
  { path: '/roadmaps', name: 'roadmaps', component: () => import('@/views/RoadmapsView.vue') },
  { path: '/roadmap/:id', name: 'roadmap-detail', component: () => import('@/views/RoadmapDetailView.vue') },
  { path: '/checkin', name: 'checkin', component: () => import('@/views/CheckInView.vue'), meta: { auth: true } },
  { path: '/plan/history', name: 'plan-history', component: () => import('@/views/PlanHistoryView.vue') },
  { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue') },
  { path: '/register', name: 'register', component: () => import('@/views/RegisterView.vue') },
  { path: '/profile', name: 'profile', component: () => import('@/views/ProfileView.vue'), meta: { auth: true } },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { auth: true },
    children: [
      { path: '', redirect: '/admin/dashboard' },
      { path: 'dashboard', component: () => import('@/views/admin/DashboardView.vue') },
      { path: 'articles', component: () => import('@/views/admin/ArticlesAdminView.vue') },
      { path: 'article-comments', component: () => import('@/views/admin/MyCommentsView.vue') },
      { path: 'article/new', component: () => import('@/views/admin/ArticleEditView.vue') },
      { path: 'article/:id/edit', component: () => import('@/views/admin/ArticleEditView.vue') },
      { path: 'categories', component: () => import('@/views/admin/CategoriesAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'roadmaps', component: () => import('@/views/admin/RoadmapsAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'users', component: () => import('@/views/admin/UsersAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'review', component: () => import('@/views/admin/ReviewAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'tags', component: () => import('@/views/admin/TagsAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'comments', component: () => import('@/views/admin/CommentsAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'media', component: () => import('@/views/admin/MediaAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'series', component: () => import('@/views/admin/SeriesAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'galleries', component: () => import('@/views/admin/GalleriesAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'resources', component: () => import('@/views/admin/ResourcesAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'settings', component: () => import('@/views/admin/SettingsAdminView.vue'), meta: { role: ['admin'] } },
      { path: 'announcements', component: () => import('@/views/admin/AnnouncementsAdminView.vue'), meta: { role: ['admin'] } },
    ],
  },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) {
      return { el: to.hash, top: 90, behavior: 'smooth' };
    }
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
  const store = useUserStore();
  if (store.isLoggedIn && !store.user) await store.fetchMe();

  if (to.meta.auth && !store.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.role && !to.meta.role.includes(store.user?.role)) {
    return { name: 'home' };
  }
});

export default router;