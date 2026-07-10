import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

import { authenticateJWT, requireRole } from './middleware/auth';

// Controller imports
import { signup, login, getCurrentUser, updateProfile, forgotPassword, resetPassword, refresh, verifyEmail, uploadAvatar, generateAIAvatar } from './controllers/authController';
import { createJob, getAllJobs, getJobById, updateJob, deleteJob } from './controllers/jobController';
import { applyForJob, getApplications, getApplicationById, updateApplicationStatus, sendCustomEmail } from './controllers/screeningController';
import { scheduleInterview, getInterviews, updateInterview } from './controllers/interviewController';
import { getHRDashboardStats, getActivityLogs, getAnalyticsCharts } from './controllers/analyticsController';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from './controllers/notificationController';
import { getAdminUsers, updateAdminUser, deleteAdminUser, getAdminAnalytics, getAdminReports, getAdminActivities, getAdminJobs, updateAdminJob, deleteAdminJob, getAdminRevenue, getCandidatesRegistry } from './controllers/adminController';
import { generateResume } from './controllers/resumeController';

const app = express();

const storage = multer.memoryStorage();
const imageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid image file type. Only PNG, JPEG, JPG, and WEBP images are allowed.'));
    }
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'text/plain'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF and Text files are allowed.'));
    }
  }
});

// Allow origins from env var (comma-separated) or fall back to wildcard for local dev
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['*'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: Origin ${origin} not allowed`));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 1. Authentication Routes
app.post('/api/auth/signup', signup);
app.post('/api/auth/login', login);
app.get('/api/auth/me', authenticateJWT as any, getCurrentUser as any);
app.put('/api/auth/profile', authenticateJWT as any, updateProfile as any);
app.post('/api/auth/profile/avatar', authenticateJWT as any, imageUpload.single('avatar'), uploadAvatar as any);
app.post('/api/auth/profile/avatar/ai', authenticateJWT as any, generateAIAvatar as any);
app.post('/api/auth/forgot-password', forgotPassword as any);
app.post('/api/auth/reset-password', resetPassword as any);
app.post('/api/auth/refresh-token', refresh as any);
app.post('/api/auth/verify-email', verifyEmail as any);

// 2. Job Board Routes
app.post('/api/jobs', authenticateJWT as any, requireRole('hr') as any, createJob as any);
app.get('/api/jobs', authenticateJWT as any, getAllJobs as any);
app.get('/api/jobs/:id', authenticateJWT as any, getJobById as any);
app.put('/api/jobs/:id', authenticateJWT as any, requireRole('hr') as any, updateJob as any);
app.delete('/api/jobs/:id', authenticateJWT as any, requireRole('hr') as any, deleteJob as any);

// 3. Candidate Application & Resume Screening Routes
app.post('/api/applications/apply', authenticateJWT as any, requireRole('candidate') as any, upload.single('resume'), applyForJob as any);
app.post('/api/resume/generate', authenticateJWT as any, requireRole('candidate') as any, generateResume as any);
app.get('/api/applications', authenticateJWT as any, getApplications as any);
app.get('/api/applications/:id', authenticateJWT as any, getApplicationById as any);
app.put('/api/applications/:id/status', authenticateJWT as any, requireRole('hr') as any, updateApplicationStatus as any);
app.post('/api/applications/:id/email', authenticateJWT as any, requireRole('hr') as any, sendCustomEmail as any);

// 4. Interview Scheduling Routes
app.post('/api/interviews', authenticateJWT as any, requireRole('hr') as any, scheduleInterview as any);
app.get('/api/interviews', authenticateJWT as any, getInterviews as any);
app.put('/api/interviews/:id', authenticateJWT as any, updateInterview as any);

// 5. Analytics & Audit Logs Routes
app.get('/api/analytics/hr', authenticateJWT as any, requireRole('hr') as any, getHRDashboardStats as any);
app.get('/api/analytics/activities', authenticateJWT as any, requireRole('hr') as any, getActivityLogs as any);
app.get('/api/analytics/charts', authenticateJWT as any, requireRole(['hr', 'admin']) as any, getAnalyticsCharts as any);

// 6. Notifications Routes (Candidate)
app.get('/api/notifications', authenticateJWT as any, getNotifications as any);
app.put('/api/notifications/read-all', authenticateJWT as any, markAllNotificationsRead as any);
app.put('/api/notifications/:id/read', authenticateJWT as any, markNotificationRead as any);

// 7. Admin Console Routes
app.get('/api/admin/users', authenticateJWT as any, requireRole('admin') as any, getAdminUsers as any);
app.put('/api/admin/users/:id', authenticateJWT as any, requireRole('admin') as any, updateAdminUser as any);
app.delete('/api/admin/users/:id', authenticateJWT as any, requireRole('admin') as any, deleteAdminUser as any);
app.get('/api/admin/analytics', authenticateJWT as any, requireRole('admin') as any, getAdminAnalytics as any);
app.get('/api/admin/reports', authenticateJWT as any, requireRole('admin') as any, getAdminReports as any);
app.get('/api/admin/activities', authenticateJWT as any, requireRole('admin') as any, getAdminActivities as any);
app.get('/api/admin/revenue', authenticateJWT as any, requireRole('admin') as any, getAdminRevenue as any);
app.get('/api/admin/jobs', authenticateJWT as any, requireRole('admin') as any, getAdminJobs as any);
app.put('/api/admin/jobs/:id', authenticateJWT as any, requireRole('admin') as any, updateAdminJob as any);
app.delete('/api/admin/jobs/:id', authenticateJWT as any, requireRole('admin') as any, deleteAdminJob as any);
app.get('/api/admin/candidates', authenticateJWT as any, requireRole(['hr', 'admin']) as any, getCandidatesRegistry as any);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: err.message || 'An unexpected server error occurred.' });
});

export default app;
