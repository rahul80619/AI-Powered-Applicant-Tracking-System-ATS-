'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Briefcase,
  Users,
  Calendar,
  TrendingUp,
  FileText,
  Plus,
  CheckCircle,
  Clock,
  AlertCircle,
  User as UserIcon,
  LogOut,
  Building,
  MapPin,
  DollarSign,
  X,
  Award,
  Mail,
  Phone,
  BookOpen,
  Search,
  Activity,
  FileCode,
  ArrowRight,
  ShieldAlert,
  Loader2,
  RefreshCw,
  Bell,
  Trash2,
  Edit3,
  Download,
  Sparkles,
  Link2,
  Copy,
  Video,
  Check
} from 'lucide-react';
import { api, getAuthToken, setAuthToken } from '../utils/api';

// Interfaces aligning with types
interface User {
  id: string;
  email: string;
  name: string;
  role: 'candidate' | 'hr' | 'admin';
  skills?: string[];
  phone?: string;
  bio?: string;
  avatar?: string;
  createdAt: string;
}

interface Notification {
  id: string;
  userId: string;
  type: 'application_update' | 'interview_scheduled' | 'interview_cancelled' | 'offer' | 'rejection' | 'info';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  type: 'Full-time' | 'Part-time' | 'Contract' | 'Remote';
  description: string;
  requirements: string[];
  salary: string;
  status: 'Open' | 'Closed';
  createdAt: string;
}

interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  resumeUrl: string;
  status: 'Applied' | 'Screening' | 'Interviewing' | 'Offered' | 'Rejected';
  score: number | null;
  matchAnalysis: {
    summary: string;
    matchingSkills: string[];
    missingSkills: string[];
    recommendation: 'Highly Recommend' | 'Recommend' | 'Maybe' | 'Reject';
  } | null;
  parsedInfo: {
    name?: string;
    email?: string;
    phone?: string;
    skills?: string[];
    education?: string[];
    experience?: string[];
  } | null;
  createdAt: string;
}

interface Interview {
  id: string;
  applicationId: string;
  candidateId: string;
  candidateName: string;
  jobTitle: string;
  meetingLink?: string;
  date: string;
  time: string;
  interviewer: string;
  type: 'Technical' | 'Behavioral' | 'System Design' | 'HR';
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  feedback?: string;
  createdAt: string;
}

interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  createdAt: string;
}

interface HRStats {
  totalApplicants: number;
  openJobs: number;
  scheduledInterviews: number;
  avgScore: number;
  pipeline: {
    Applied: number;
    Screening: number;
    Interviewing: number;
    Offered: number;
    Rejected: number;
  };
  scoreDistribution: {
    excellent: number;
    good: number;
    average: number;
    poor: number;
  };
  recentApplications: Array<{
    id: string;
    candidateName: string;
    candidateEmail: string;
    jobTitle: string;
    score: number | null;
    status: string;
    createdAt: string;
  }>;
}

export default function Home() {
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot' | 'reset'>('login');

  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'hr' | 'candidate' | 'admin'>('candidate');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState<string>('');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [hrStats, setHRStats] = useState<HRStats | null>(null);

  // Notifications
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Profile editing
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [aiAvatarPrompt, setAiAvatarPrompt] = useState('');
  const [aiAvatarStyle, setAiAvatarStyle] = useState('adventurer');
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);

  // Loading states
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);

  // Keep a stable ref to user role to avoid useEffect re-trigger loops
  const userRoleRef = useRef<string | null>(null);

  // Modals state
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [showApplyModal, setShowApplyModal] = useState<Job | null>(null);
  const [showJobModal, setShowJobModal] = useState<boolean>(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState<Application | null>(null);

  // New Job Form State
  const [jobTitle, setJobTitle] = useState('');
  const [jobDept, setJobDept] = useState('');
  const [jobLoc, setJobLoc] = useState('');
  const [jobType, setJobType] = useState<'Full-time' | 'Part-time' | 'Contract' | 'Remote'>('Full-time');
  const [jobSalary, setJobSalary] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [jobReqs, setJobReqs] = useState('');

  // Apply Resume Upload State
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Schedule Interview Form State
  const [intDate, setIntDate] = useState('');
  const [intTime, setIntTime] = useState('');
  const [intInterviewer, setIntInterviewer] = useState('');
  const [intType, setIntType] = useState<'Technical' | 'Behavioral' | 'System Design' | 'HR'>('Technical');

  // Interview Scheduling Wizard State
  const [scheduleStep, setScheduleStep] = useState(1);
  const [scheduledInterviewResult, setScheduledInterviewResult] = useState<Interview | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);

  // Custom Email Form State
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  // Admin Console States
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminAnalytics, setAdminAnalytics] = useState<any | null>(null);
  const [adminReports, setAdminReports] = useState<any | null>(null);
  const [adminActivities, setAdminActivities] = useState<any[]>([]);
  const [adminJobs, setAdminJobs] = useState<Job[]>([]);
  const [adminRevenue, setAdminRevenue] = useState<any | null>(null);
  const [recruiterCandidates, setRecruiterCandidates] = useState<any[]>([]);
  const [candidateSubTab, setCandidateSubTab] = useState<'applied' | 'explore'>('applied');
  const [showAIBuilder, setShowAIBuilder] = useState(false);
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [chartsData, setChartsData] = useState<any | null>(null);
  const [editingAdminUser, setEditingAdminUser] = useState<any | null>(null);
  const [editAdminName, setEditAdminName] = useState('');
  const [editAdminEmail, setEditAdminEmail] = useState('');
  const [editAdminRole, setEditAdminRole] = useState<'candidate' | 'hr' | 'admin'>('candidate');
  const [editAdminPhone, setEditAdminPhone] = useState('');
  const [editAdminBio, setEditAdminBio] = useState('');

  // Search / Filter states
  const [jobSearchQuery, setJobSearchQuery] = useState('');
  const [candidateSearchQuery, setCandidateSearchQuery] = useState('');
  const [candidateFilterStatus, setCandidateFilterStatus] = useState('All');

  // Toast message
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // AI Resume Generator Form State
  const [resumeName, setResumeName] = useState('');
  const [resumeEmail, setResumeEmail] = useState('');
  const [resumePhone, setResumePhone] = useState('');
  const [resumeTargetJob, setResumeTargetJob] = useState('');
  const [resumeSkills, setResumeSkills] = useState('');
  const [resumeExperience, setResumeExperience] = useState('');
  const [resumeEducation, setResumeEducation] = useState('');
  const [resumeSummary, setResumeSummary] = useState('');
  const [generatedResumeMarkdown, setGeneratedResumeMarkdown] = useState('');

  // Check auth on mount
  useEffect(() => {
    async function checkAuth() {
      const token = getAuthToken();
      if (!token) {
        setIsAuthLoading(false);
        return;
      }
      try {
        const userData = await api.get('/api/auth/me');
        setUser(userData);
        // Default tab based on role
        if (userData.role === 'admin') {
          setActiveTab('admin-dashboard');
        } else {
          setActiveTab(userData.role === 'hr' ? 'overview' : 'my-applications');
        }
      } catch (err) {
        setAuthToken(null);
      } finally {
        setIsAuthLoading(false);
      }
    }
    checkAuth();
  }, []);

  // Core data fetching — extracted so it can be called manually (sync button)
  const loadDashboardData = async (role: string, tab: string) => {
    setIsDataLoading(true);
    try {
      if (role === 'admin') {
        if (tab === 'admin-dashboard' || tab === 'admin-analytics') {
          const stats = await api.get('/api/admin/analytics');
          setAdminAnalytics(stats);
        } else if (tab === 'admin-users' || tab === 'admin-companies') {
          const usersList = await api.get('/api/admin/users');
          setAdminUsers(usersList);
        } else if (tab === 'admin-reports') {
          const reportsData = await api.get('/api/admin/reports');
          setAdminReports(reportsData);
        } else if (tab === 'admin-logs') {
          const logs = await api.get('/api/admin/activities');
          setAdminActivities(logs);
        } else if (tab === 'admin-jobs') {
          const jobsList = await api.get('/api/admin/jobs');
          setAdminJobs(jobsList);
        } else if (tab === 'admin-revenue') {
          const revenueData = await api.get('/api/admin/revenue');
          setAdminRevenue(revenueData);
        }
      } else if (role === 'hr') {
        if (tab === 'overview') {
          const stats = await api.get('/api/analytics/hr');
          setHRStats(stats);
        } else if (tab === 'candidates') {
          const apps = await api.get('/api/applications');
          setApplications(apps);
        } else if (tab === 'jobs') {
          const jobsData = await api.get('/api/jobs');
          setJobs(jobsData);
        } else if (tab === 'interviews') {
          const ints = await api.get('/api/interviews');
          setInterviews(ints);
        } else if (tab === 'logs') {
          const logs = await api.get('/api/analytics/activities');
          setActivityLogs(logs);
        } else if (tab === 'recruiter-candidates') {
          const candidatesList = await api.get('/api/admin/candidates');
          setRecruiterCandidates(candidatesList);
        } else if (tab === 'recruiter-analytics') {
          const stats = await api.get('/api/analytics/hr');
          setHRStats(stats);
          const logs = await api.get('/api/analytics/activities');
          setActivityLogs(logs);
          const charts = await api.get('/api/analytics/charts');
          setChartsData(charts);
        }
      } else {
        if (tab === 'explore') {
          const jobsData = await api.get('/api/jobs');
          setJobs(jobsData);
        } else if (tab === 'my-applications') {
          const apps = await api.get('/api/applications');
          setApplications(apps);
        } else if (tab === 'interviews') {
          const ints = await api.get('/api/interviews');
          setInterviews(ints);
        } else if (tab === 'profile') {
          const profile = await api.get('/api/auth/me');
          setUser(prev => prev ? { ...prev, ...profile } : prev);
        } else if (tab === 'notifications') {
          const data = await api.get('/api/notifications');
          setNotifications(data.notifications);
          setUnreadCount(data.unreadCount);
        } else if (tab === 'resume-score' || tab === 'recent-applications') {
          const apps = await api.get('/api/applications');
          setApplications(apps);
        }
      }
      setLastSynced(new Date());
    } catch (err: any) {
      showToast(err.message || 'Error loading dashboard data.', 'error');
    } finally {
      setIsDataLoading(false);
    }
  };

  // Trigger data fetch when the active tab changes.
  // NOTE: user.role stored in a ref to avoid re-triggers when setUser is called.
  useEffect(() => {
    if (!user) return;
    userRoleRef.current = user.role;
    loadDashboardData(user.role, activeTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, user?.id]); // user.id only changes on login/logout, not on profile updates

  // Poll for notifications for logged-in users
  useEffect(() => {
    if (!user) return;
    const checkNotifications = async () => {
      try {
        const data = await api.get('/api/notifications');
        setUnreadCount(data.unreadCount);
      } catch (err) {
        // Ignore background polling errors
      }
    };
    checkNotifications();
    const interval = setInterval(checkNotifications, 12000);
    return () => clearInterval(interval);
  }, [user?.id]);

  // Reset custom email composer state when selectedApp changes
  useEffect(() => {
    setShowEmailForm(false);
    setEmailSubject('');
    setEmailBody('');
  }, [selectedApp?.id]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  // Auth Operations
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsActionLoading(true);

    try {
      if (authMode === 'login') {
        const res = await api.post('/api/auth/login', { email, password });
        setAuthToken(res.token);
        setUser(res.user);
        if (res.user.role === 'admin') {
          setActiveTab('admin-dashboard');
        } else {
          setActiveTab(res.user.role === 'hr' ? 'overview' : 'my-applications');
        }
        showToast(`Welcome back, ${res.user.name}!`, 'success');
      } else {
        const res = await api.post('/api/auth/signup', { email, password, name, role });
        setAuthToken(res.token);
        setUser(res.user);
        if (res.user.role === 'admin') {
          setActiveTab('admin-dashboard');
        } else {
          setActiveTab(res.user.role === 'hr' ? 'overview' : 'my-applications');
        }
        showToast(`Account created successfully! Welcome, ${res.user.name}.`, 'success');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setEmail('');
    setPassword('');
    setName('');
    setAuthError('');
    setAuthSuccess('');
    setNotifications([]);
    setUnreadCount(0);
    showToast('Logged out successfully.', 'success');
  };

  // Forgot password
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setIsActionLoading(true);
    try {
      const res = await api.post('/api/auth/forgot-password', { email });
      setAuthSuccess(res.message || 'Reset link sent!');
      // Dev: show reset token for testing
      if (res.devResetToken) {
        setResetToken(res.devResetToken);
        setAuthMode('reset');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Failed to send reset email.');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Reset password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsActionLoading(true);
    try {
      const res = await api.post('/api/auth/reset-password', { token: resetToken, newPassword });
      setAuthSuccess(res.message);
      setAuthMode('login');
      setResetToken('');
      setNewPassword('');
    } catch (err: any) {
      setAuthError(err.message || 'Failed to reset password.');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Save profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsActionLoading(true);
    try {
      const updated = await api.put('/api/auth/profile', {
        name: profileName,
        phone: profilePhone,
        bio: profileBio
      });
      setUser(prev => prev ? { ...prev, ...updated } : prev);
      setIsEditingProfile(false);
      showToast('Profile updated successfully!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Upload custom profile picture
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please upload a valid image file (PNG, JPEG, etc).', 'error');
      return;
    }

    setIsActionLoading(true);
    const formData = new FormData();
    formData.append('avatar', file);

    try {
      showToast('Uploading profile picture...', 'success');
      const updated = await api.postMultipart('/api/auth/profile/avatar', formData);
      setUser(prev => prev ? { ...prev, ...updated } : prev);
      showToast('Profile photo updated successfully!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to upload avatar.', 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Generate AI Avatar
  const handleGenerateAIAvatar = async (promptText: string, styleChoice: string) => {
    if (!promptText.trim()) {
      showToast('Please enter an avatar description or name seed.', 'error');
      return;
    }

    setIsGeneratingAvatar(true);
    try {
      showToast('AI is crafting your avatar...', 'success');
      const updated = await api.post('/api/auth/profile/avatar/ai', {
        prompt: promptText,
        style: styleChoice
      });
      setUser(prev => prev ? { ...prev, ...updated } : prev);
      showToast('AI Avatar generated and applied!', 'success');
      setAiAvatarPrompt('');
    } catch (err: any) {
      showToast(err.message || 'Failed to generate AI avatar.', 'error');
    } finally {
      setIsGeneratingAvatar(false);
    }
  };

  // Generate resume using AI
  const handleGenerateResumeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeName || !resumeEmail || !resumePhone || !resumeTargetJob || !resumeSkills || !resumeExperience || !resumeEducation) {
      showToast('All fields except Biography/Summary are required.', 'error');
      return;
    }
    setIsActionLoading(true);
    try {
      showToast('AI is crafting your tailored resume... Please wait.', 'success');
      const response = await api.post('/api/resume/generate', {
        name: resumeName,
        email: resumeEmail,
        phone: resumePhone,
        targetJob: resumeTargetJob,
        skills: resumeSkills,
        experience: resumeExperience,
        education: resumeEducation,
        summary: resumeSummary
      });
      setGeneratedResumeMarkdown(response.resumeMarkdown);
      showToast('AI Resume generated successfully!', 'success');
      // Fetch latest profile to sync the parsed skills inventory
      const profile = await api.get('/api/auth/me');
      setUser(prev => prev ? { ...prev, ...profile } : prev);
    } catch (err: any) {
      showToast(err.message || 'Failed to generate resume.', 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Markdown renderer helper
  const renderMarkdownToHtml = (markdown: string) => {
    if (!markdown) return '';
    return markdown
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/^#\s+(.+)$/gm, '<h1 style="border-bottom: 2px solid var(--border-color); padding-bottom: 8px; margin-bottom: 16px;">$1</h1>')
      .replace(/^##\s+(.+)$/gm, '<h2 style="border-bottom: 1px solid var(--border-color); padding-bottom: 6px; margin-top: 24px; margin-bottom: 12px; color: var(--color-indigo);">$1</h2>')
      .replace(/^###\s+(.+)$/gm, '<h3 style="margin-top: 16px; margin-bottom: 8px; font-size: 16px; color: var(--text-primary); font-weight: 600;">$1</h3>')
      .replace(/^\*\s+(.+)$/gm, '<li style="margin-left: 20px; margin-bottom: 6px; color: var(--text-secondary);">$1</li>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/---/g, '<hr style="border: 0; border-top: 1px solid var(--border-color); margin: 20px 0;" />')
      .split('\n').map(line => {
        if (line.trim().startsWith('<h') || line.trim().startsWith('<li') || line.trim().startsWith('<hr') || line.trim() === '') {
          return line;
        }
        return `<p style="margin-bottom: 12px; color: var(--text-secondary); line-height: 1.6;">${line}</p>`;
      }).join('\n');
  };

  // Print/Save as PDF helper
  const handlePrintResume = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      showToast('Pop-up blocked. Please allow pop-ups to print/save as PDF.', 'error');
      return;
    }
    const htmlContent = renderMarkdownToHtml(generatedResumeMarkdown);
    printWindow.document.write(`
      <html>
        <head>
          <title>${resumeName} - Resume</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
            body {
              font-family: 'Inter', sans-serif;
              color: #1f2937;
              background-color: #ffffff;
              line-height: 1.5;
              padding: 40px;
              max-width: 800px;
              margin: 0 auto;
            }
            h1 {
              font-size: 28px;
              font-weight: 700;
              margin-top: 0;
              margin-bottom: 6px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            h2 {
              font-size: 16px;
              font-weight: 700;
              color: #1f2937;
              border-bottom: 2px solid #e5e7eb;
              padding-bottom: 4px;
              margin-top: 24px;
              margin-bottom: 10px;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            h3 {
              font-size: 14px;
              font-weight: 600;
              margin-top: 12px;
              margin-bottom: 4px;
              color: #111827;
            }
            p {
              font-size: 13px;
              color: #4b5563;
              margin-bottom: 8px;
              margin-top: 0;
            }
            ul, li {
              margin: 0;
              padding: 0;
            }
            li {
              font-size: 13px;
              color: #4b5563;
              margin-left: 18px;
              margin-bottom: 4px;
              list-style-type: square;
            }
            hr {
              border: 0;
              border-top: 1px solid #e5e7eb;
              margin: 15px 0;
            }
            strong {
              font-weight: 600;
              color: #111827;
            }
            @media print {
              body {
                padding: 0;
              }
              .no-print {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="no-print" style="text-align: center; margin-bottom: 20px;">
            <button onclick="window.print()" style="padding: 10px 20px; background-color: #4f46e5; color: white; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 14px; margin-bottom: 20px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
              Print / Save as PDF
            </button>
          </div>
          ${htmlContent}
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Mark all notifications read
  const handleMarkAllRead = async () => {
    try {
      await api.put('/api/notifications/read-all', {});
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err: any) {
      showToast('Failed to mark notifications as read.', 'error');
    }
  };

  // HR Job CRUD
  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsActionLoading(true);
    try {
      const requirementsArr = jobReqs.split('\n').filter(r => r.trim() !== '');
      const jobData = {
        title: jobTitle,
        department: jobDept,
        location: jobLoc,
        type: jobType,
        salary: jobSalary,
        description: jobDesc,
        requirements: requirementsArr
      };

      if (editingJob) {
        const updated = await api.put(`/api/jobs/${editingJob.id}`, jobData);
        setJobs(jobs.map(j => j.id === editingJob.id ? updated : j));
        showToast('Job listing updated successfully!', 'success');
      } else {
        const newJob = await api.post('/api/jobs', jobData);
        setJobs([newJob, ...jobs]);
        showToast('Job listing posted successfully!', 'success');
      }

      setShowJobModal(false);
      setEditingJob(null);

      // Reset form
      setJobTitle('');
      setJobDept('');
      setJobLoc('');
      setJobType('Full-time');
      setJobSalary('');
      setJobDesc('');
      setJobReqs('');

      setActiveTab('jobs'); // Redirect to jobs tab to see it
    } catch (err: any) {
      showToast(err.message || 'Failed to save job opening.', 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleToggleJobStatus = async (job: Job) => {
    const nextStatus = job.status === 'Open' ? 'Closed' : 'Open';
    try {
      const updated = await api.put(`/api/jobs/${job.id}`, { status: nextStatus });
      setJobs(jobs.map(j => j.id === job.id ? updated : j));
      showToast(`Job status updated to ${nextStatus}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update job status.', 'error');
    }
  };

  const handleDeleteJob = async (id: string) => {
    if (!confirm('Are you sure you want to delete this job posting? This cannot be undone.')) return;
    try {
      await api.delete(`/api/jobs/${id}`);
      setJobs(jobs.filter(j => j.id !== id));
      showToast('Job posting removed.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete job posting.', 'error');
    }
  };

  // Candidate Apply (Upload Resume & Screen)
  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showApplyModal || !resumeFile) return;

    setIsActionLoading(true);
    const formData = new FormData();
    formData.append('jobId', showApplyModal.id);
    formData.append('resume', resumeFile);

    try {
      showToast('AI is screening your resume against requirements... Please wait.', 'success');
      const response = await api.postMultipart('/api/applications/apply', formData);
      setApplications([response, ...applications]);
      setShowApplyModal(null);
      setResumeFile(null);
      showToast(`Successfully applied to "${showApplyModal.title}"! AI Score: ${response.score}%`, 'success');
      setActiveTab('my-applications');
    } catch (err: any) {
      showToast(err.message || 'Failed to apply.', 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Send Custom Email
  const handleSendCustomEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !emailSubject || !emailBody) return;
    setIsActionLoading(true);
    try {
      await api.post(`/api/applications/${selectedApp.id}/email`, {
        subject: emailSubject,
        message: emailBody
      });
      showToast('Custom email sent successfully (simulated)!', 'success');
      setShowEmailForm(false);
      setEmailSubject('');
      setEmailBody('');
    } catch (err: any) {
      showToast(err.message || 'Failed to send custom email.', 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  // HR Schedule Interview — Wizard Step 3 triggers the API call
  const handleScheduleSubmit = async () => {
    if (!showScheduleModal) return;

    setIsGeneratingLink(true);
    setIsActionLoading(true);
    try {
      const interview = await api.post('/api/interviews', {
        applicationId: showScheduleModal.id,
        date: intDate,
        time: intTime,
        interviewer: intInterviewer,
        type: intType
      });

      setInterviews([interview, ...interviews]);
      setScheduledInterviewResult(interview);

      // Update local application status
      if (selectedApp && selectedApp.id === showScheduleModal.id) {
        setSelectedApp({ ...selectedApp, status: 'Interviewing' });
      }
      setApplications(applications.map(a => a.id === showScheduleModal.id ? { ...a, status: 'Interviewing' } : a));

      // Brief delay for the "generating" animation feel
      await new Promise(resolve => setTimeout(resolve, 1500));
      setIsGeneratingLink(false);

    } catch (err: any) {
      showToast(err.message || 'Failed to schedule interview.', 'error');
      setScheduleStep(2); // go back to date step on error
      setIsGeneratingLink(false);
    } finally {
      setIsActionLoading(false);
    }
  };

  // Close the wizard and reset all state
  const closeScheduleWizard = () => {
    setShowScheduleModal(null);
    setScheduleStep(1);
    setScheduledInterviewResult(null);
    setLinkCopied(false);
    setIsGeneratingLink(false);
    setIntDate('');
    setIntTime('');
    setIntInterviewer('');
    setIntType('Technical');
  };

  // Copy meeting link to clipboard
  const handleCopyLink = (link: string) => {
    navigator.clipboard.writeText(link).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  };

  // Wizard navigation
  const handleWizardNext = () => {
    if (scheduleStep === 1) {
      setScheduleStep(2);
    } else if (scheduleStep === 2) {
      // Validate date/time/interviewer before proceeding
      if (!intDate || !intTime || !intInterviewer) {
        showToast('Please fill in all interview details.', 'error');
        return;
      }
      setScheduleStep(3);
      // Trigger the actual API call
      handleScheduleSubmit();
    } else if (scheduleStep === 3 && !isGeneratingLink) {
      setScheduleStep(4);
    } else if (scheduleStep === 4) {
      setScheduleStep(5);
    } else if (scheduleStep === 5) {
      closeScheduleWizard();
      showToast('Interview scheduled and candidate notified!', 'success');
    }
  };

  const handleWizardBack = () => {
    if (scheduleStep > 1 && scheduleStep <= 2) {
      setScheduleStep(scheduleStep - 1);
    }
  };

  // HR Update Candidate Application Status
  const handleUpdateStatus = async (appId: string, status: Application['status']) => {
    try {
      const updated = await api.put(`/api/applications/${appId}/status`, { status });
      setApplications(applications.map(a => a.id === appId ? updated : a));
      if (selectedApp && selectedApp.id === appId) {
        setSelectedApp(updated);
      }
      showToast(`Applicant status updated to: ${status}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update candidate status.', 'error');
    }
  };

  // HR Update Interview Feedback / Status
  const handleUpdateInterview = async (id: string, status: Interview['status'], feedback?: string) => {
    try {
      const updated = await api.put(`/api/interviews/${id}`, { status, feedback });
      setInterviews(interviews.map(i => i.id === id ? updated : i));
      showToast(`Interview status updated to: ${status}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update interview details.', 'error');
    }
  };

  // Admin Update User Handler
  const handleAdminUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdminUser) return;
    setIsActionLoading(true);
    try {
      const updatedUser = await api.put(`/api/admin/users/${editingAdminUser.id}`, {
        name: editAdminName,
        email: editAdminEmail,
        role: editAdminRole,
        phone: editAdminPhone,
        bio: editAdminBio
      });

      // Update state
      setAdminUsers(adminUsers.map(u => u.id === editingAdminUser.id ? updatedUser : u));

      // If we updated our own admin name or role, update the current user state
      if (user && user.id === editingAdminUser.id) {
        setUser({ ...user, ...updatedUser });
      }

      setEditingAdminUser(null);
      showToast('User profile updated successfully!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update user profile.', 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Admin Delete User Handler
  const handleAdminDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user? This action is permanent.')) return;
    try {
      await api.delete(`/api/admin/users/${userId}`);
      setAdminUsers(adminUsers.filter(u => u.id !== userId));
      showToast('User account successfully deleted.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete user.', 'error');
    }
  };

  // CSV Report Exporter
  const downloadCSVReport = (reportType: string) => {
    let csvContent = "data:text/csv;charset=utf-8,";

    if (reportType === 'departments') {
      csvContent += "Department,Job Postings Count,Average AI Score,Applications Count\n";
      if (adminReports && adminReports.departmentPerformance) {
        adminReports.departmentPerformance.forEach((item: any) => {
          const jobCount = adminReports.departmentJobs?.find((d: any) => d.department === item.department)?.count || 0;
          csvContent += `"${item.department}",${jobCount},${item.avgScore},${item.applicationsCount}\n`;
        });
      }
    } else if (reportType === 'users') {
      csvContent += "Name,Email,Role,Phone,Bio\n";
      adminUsers.forEach((u: any) => {
        csvContent += `"${u.name}","${u.email}","${u.role}","${u.phone || ''}","${(u.bio || '').replace(/"/g, '""')}"\n`;
      });
    } else {
      csvContent += "Timestamp,User,Action,Details\n";
      adminActivities.forEach((l: any) => {
        csvContent += `"${l.createdAt}","${l.userName}","${l.action}","${l.details.replace(/"/g, '""')}"\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `resumatch_admin_${reportType}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Successfully exported ${reportType} report as CSV!`, 'success');
  };

  // Render score class
  const getScoreClass = (score: number | null) => {
    if (score === null) return 'score-medium';
    if (score >= 85) return 'score-high';
    if (score >= 70) return 'score-medium';
    return 'score-low';
  };

  if (isAuthLoading) {
    return (
      <div className="auth-wrapper" style={{ flexDirection: 'column', gap: 20 }}>
        <Loader2 className="animate-spin" size={40} color="#6366f1" />
        <p style={{ color: 'var(--text-secondary)' }}>Loading AI-Powered ATS Environment...</p>
      </div>
    );
  }

  // ----------------------------------------------------
  // RENDER AUTHENTICATION PAGE
  // ----------------------------------------------------
  if (!user) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card glass-panel animate-fade-in">
          <div className="auth-logo">
            <Briefcase size={32} color="#6366f1" />
            <span>ResuMatch AI</span>
          </div>
          <h2 style={{ marginBottom: 8 }}>
            {authMode === 'login' && 'AI-Powered Talent Suite'}
            {authMode === 'signup' && 'Create Candidate Account'}
            {authMode === 'forgot' && 'Reset Your Password'}
            {authMode === 'reset' && 'Set New Password'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 30 }}>
            {authMode === 'login' && 'Sign in to access your recruitment dashboard or candidate portal.'}
            {authMode === 'signup' && 'Create a new profile and unlock resume AI parsing tools.'}
            {authMode === 'forgot' && 'Provide your email address to receive password reset instructions.'}
            {authMode === 'reset' && 'Enter the verification token sent to your email to set a new password.'}
          </p>

          {authError && (
            <div style={{
              background: 'rgba(244, 63, 94, 0.1)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: 'var(--color-rose)',
              padding: '12px 16px',
              borderRadius: '8px',
              marginBottom: 20,
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              textAlign: 'left'
            }}>
              <AlertCircle size={20} style={{ flexShrink: 0 }} />
              <span>{authError}</span>
            </div>
          )}

          {authSuccess && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: 'var(--color-emerald)',
              padding: '12px 16px',
              borderRadius: '8px',
              marginBottom: 20,
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              textAlign: 'left'
            }}>
              <CheckCircle size={20} style={{ flexShrink: 0 }} />
              <span>{authSuccess}</span>
            </div>
          )}

          {authMode === 'login' && (
            <form onSubmit={handleAuthSubmit}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>Password</label>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: 'var(--color-indigo)', fontSize: '13px', cursor: 'pointer' }}
                    onClick={() => { setAuthMode('forgot'); setAuthError(''); setAuthSuccess(''); }}
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 10, padding: 14 }}
                disabled={isActionLoading}
              >
                {isActionLoading ? (
                  <><Loader2 className="animate-spin" size={18} /> Processing...</>
                ) : (
                  'Access Dashboard'
                )}
              </button>
            </form>
          )}

          {authMode === 'signup' && (
            <form onSubmit={handleAuthSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Sarah Jenkins"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label font-bold">Select Portal Type</label>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button
                    type="button"
                    className={`btn ${role === 'candidate' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1 }}
                    onClick={() => setRole('candidate')}
                  >
                    <Users size={16} /> Candidate
                  </button>
                  <button
                    type="button"
                    className={`btn ${role === 'hr' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1 }}
                    onClick={() => setRole('hr')}
                  >
                    <Briefcase size={16} /> HR Team
                  </button>
                  <button
                    type="button"
                    className={`btn ${role === 'admin' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1 }}
                    onClick={() => setRole('admin')}
                  >
                    <ShieldAlert size={16} /> Admin Portal
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 10, padding: 14 }}
                disabled={isActionLoading}
              >
                {isActionLoading ? (
                  <><Loader2 className="animate-spin" size={18} /> Processing...</>
                ) : (
                  'Register Account'
                )}
              </button>
            </form>
          )}

          {authMode === 'forgot' && (
            <form onSubmit={handleForgotPassword}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 10, padding: 14 }}
                disabled={isActionLoading}
              >
                {isActionLoading ? (
                  <><Loader2 className="animate-spin" size={18} /> Sending...</>
                ) : (
                  'Send Reset Link'
                )}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%', marginTop: 10, padding: 12 }}
                onClick={() => { setAuthMode('login'); setAuthError(''); setAuthSuccess(''); }}
              >
                Back to Login
              </button>
            </form>
          )}

          {authMode === 'reset' && (
            <form onSubmit={handleResetPassword}>
              <div className="form-group">
                <label className="form-label">Reset Token</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Paste your reset token here"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="At least 6 characters"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 10, padding: 14 }}
                disabled={isActionLoading}
              >
                {isActionLoading ? (
                  <><Loader2 className="animate-spin" size={18} /> Resetting...</>
                ) : (
                  'Update Password'
                )}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%', marginTop: 10, padding: 12 }}
                onClick={() => { setAuthMode('login'); setAuthError(''); setAuthSuccess(''); }}
              >
                Cancel
              </button>
            </form>
          )}

          {authMode !== 'forgot' && authMode !== 'reset' && (
            <p style={{ marginTop: 24, fontSize: '14px', color: 'var(--text-secondary)' }}>
              {authMode === 'login' ? "Don't have an account?" : 'Already registered?'}
              <button
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-indigo)',
                  fontWeight: 600,
                  marginLeft: 6,
                  cursor: 'pointer'
                }}
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'signup' : 'login');
                  setAuthError('');
                  setAuthSuccess('');
                }}
              >
                {authMode === 'login' ? 'Create profile' : 'Sign in'}
              </button>
            </p>
          )}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // MAIN SYSTEM INTERFACE (DASHBOARD)
  // ----------------------------------------------------
  return (
    <div className="dashboard-container">
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          background: toast.type === 'success' ? 'rgba(16, 185, 129, 0.95)' : 'rgba(244, 63, 94, 0.95)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          color: '#ffffff',
          padding: '14px 20px',
          borderRadius: '12px',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          zIndex: 200,
          maxWidth: '380px',
          animation: 'fadeIn 0.3s ease-out'
        }}>
          {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          <span style={{ fontSize: '14px', fontWeight: 500 }}>{toast.message}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div>
          <div className="auth-logo" style={{ marginBottom: 0, paddingLeft: 12 }}>
            <Briefcase size={28} color="#6366f1" />
            <span style={{ fontSize: '20px' }}>ResuMatch AI</span>
          </div>
        </div>

        <nav className="sidebar-menu">
          {user.role === 'admin' ? (
            <>
              <div
                className={`sidebar-item ${activeTab === 'admin-dashboard' ? 'active' : ''}`}
                onClick={() => setActiveTab('admin-dashboard')}
              >
                <TrendingUp size={18} />
                <span>Admin Dashboard</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'admin-users' ? 'active' : ''}`}
                onClick={() => setActiveTab('admin-users')}
              >
                <Users size={18} />
                <span>Users</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'admin-companies' ? 'active' : ''}`}
                onClick={() => setActiveTab('admin-companies')}
              >
                <Building size={18} />
                <span>Companies</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'admin-jobs' ? 'active' : ''}`}
                onClick={() => setActiveTab('admin-jobs')}
              >
                <Briefcase size={18} />
                <span>Jobs</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'admin-revenue' ? 'active' : ''}`}
                onClick={() => setActiveTab('admin-revenue')}
              >
                <DollarSign size={18} />
                <span>Revenue</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'admin-reports' ? 'active' : ''}`}
                onClick={() => setActiveTab('admin-reports')}
              >
                <FileText size={18} />
                <span>Reports</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'admin-logs' ? 'active' : ''}`}
                onClick={() => setActiveTab('admin-logs')}
              >
                <BookOpen size={18} />
                <span>Logs</span>
              </div>
            </>
          ) : user.role === 'hr' ? (
            <>
              <div
                className={`sidebar-item ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <TrendingUp size={18} />
                <span>Recruiter Dashboard</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'jobs' ? 'active' : ''}`}
                onClick={() => setActiveTab('jobs')}
              >
                <Briefcase size={18} />
                <span>Total Jobs</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'candidates' ? 'active' : ''}`}
                onClick={() => setActiveTab('candidates')}
              >
                <FileText size={18} />
                <span>Applications</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'interviews' ? 'active' : ''}`}
                onClick={() => setActiveTab('interviews')}
              >
                <Calendar size={18} />
                <span>Interviews</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'recruiter-candidates' ? 'active' : ''}`}
                onClick={() => setActiveTab('recruiter-candidates')}
              >
                <Users size={18} />
                <span>Candidates</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'recruiter-analytics' ? 'active' : ''}`}
                onClick={() => setActiveTab('recruiter-analytics')}
              >
                <Activity size={18} />
                <span>Analytics</span>
              </div>
            </>
          ) : (
            <>
              <div
                className={`sidebar-item ${activeTab === 'my-applications' ? 'active' : ''}`}
                onClick={() => setActiveTab('my-applications')}
              >
                <FileText size={18} />
                <span>Applied Jobs</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'interviews' ? 'active' : ''}`}
                onClick={() => setActiveTab('interviews')}
              >
                <Calendar size={18} />
                <span>Interview</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'resume-score' ? 'active' : ''}`}
                onClick={() => setActiveTab('resume-score')}
              >
                <Award size={18} />
                <span>Resume Score</span>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'notifications' ? 'active' : ''}`}
                onClick={() => setActiveTab('notifications')}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Bell size={18} />
                    <span>Notifications</span>
                  </div>
                  {unreadCount > 0 && (
                    <span style={{
                      background: 'var(--color-rose)',
                      color: 'white',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      borderRadius: '10px',
                      padding: '2px 6px',
                      lineHeight: 1
                    }}>
                      {unreadCount}
                    </span>
                  )}
                </div>
              </div>
              <div
                className={`sidebar-item ${activeTab === 'recent-applications' ? 'active' : ''}`}
                onClick={() => setActiveTab('recent-applications')}
              >
                <Clock size={18} />
                <span>Recent Applications</span>
              </div>
            </>
          )}
        </nav>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
          <div
            onClick={() => setActiveTab('profile')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 12px',
              marginBottom: 16,
              borderRadius: '12px',
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
            className="sidebar-profile-shortcut"
            title="View Profile Details"
          >
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }}
              />
            ) : (
              <div style={{
                background: 'linear-gradient(135deg, var(--color-indigo) 0%, var(--color-purple) 100%)',
                width: 36,
                height: 36,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                fontWeight: 700,
                color: 'white'
              }}>
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontWeight: 600, fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                {user.role === 'admin' ? 'Administrator' : user.role === 'hr' ? 'HR Recruiter' : 'Candidate'}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="sidebar-item"
            style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        {/* ---- Sticky top-bar: Sync button + last synced timestamp ---- */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 12,
          marginBottom: 28,
          paddingBottom: 16,
          borderBottom: '1px solid var(--border-color)'
        }}>
          {lastSynced && !isDataLoading && (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Last synced: {lastSynced.toLocaleTimeString()}
            </span>
          )}
          <button
            className="btn btn-secondary"
            style={{ padding: '7px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: 6 }}
            disabled={isDataLoading}
            onClick={() => {
              if (user) loadDashboardData(user.role, activeTab);
            }}
          >
            {isDataLoading ? (
              <><Loader2 className="animate-spin" size={14} /> Syncing...</>
            ) : (
              <><RefreshCw size={14} /> Sync Data</>
            )}
          </button>
        </div>

        {/* ----------------------------------------------------
           HR TAB: COMPANY PROFILE
           ---------------------------------------------------- */}
        {user.role === 'hr' && activeTab === 'company' && (
          <div className="animate-fade-in" style={{ maxWidth: '800px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div>
                <h1>Company Profile</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Manage your organization's brand and recruitment contact information.</p>
              </div>
              {!isEditingProfile && (
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setProfileName(user.name);
                    setProfilePhone(user.phone || '');
                    setProfileBio(user.bio || '');
                    setIsEditingProfile(true);
                  }}
                >
                  Edit Profile
                </button>
              )}
            </div>

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="glass-panel animate-fade-in" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 20 }}>
                <h3 style={{ marginBottom: 8 }}>Edit Brand Details</h3>

                <div className="form-group">
                  <label className="form-label">Company / Brand Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profileName}
                    required
                    onChange={(e) => setProfileName(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profilePhone}
                    placeholder="e.g. +1 (555) 123-4567"
                    onChange={(e) => setProfilePhone(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Company Bio / Description</label>
                  <textarea
                    className="form-input"
                    rows={6}
                    value={profileBio}
                    placeholder="Describe your organization, benefits, culture, or main mission..."
                    onChange={(e) => setProfileBio(e.target.value)}
                    style={{ resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                  <button type="submit" className="btn btn-primary" disabled={isActionLoading}>
                    Save Changes
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setIsEditingProfile(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="glass-panel animate-fade-in" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                  <div style={{
                    background: 'linear-gradient(135deg, var(--color-indigo) 0%, var(--color-purple) 100%)',
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    fontWeight: 700
                  }}>
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2>{user.name}</h2>
                    <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Recruiter Organization Brand</p>
                  </div>
                </div>

                {user.bio ? (
                  <div style={{ padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: 10, borderLeft: '3px solid var(--color-indigo)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>About Our Company</span>
                    <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>{user.bio}</p>
                  </div>
                ) : (
                  <div style={{ padding: '24px', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: 12 }}>
                    <p style={{ color: 'var(--text-secondary)' }}>No description provided. Add one by clicking "Edit Profile".</p>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
                  <div>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Recruiter Email</span>
                    <span style={{ fontWeight: 500 }}>{user.email}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Primary Phone Contact</span>
                    <span style={{ fontWeight: 500 }}>{user.phone || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Not provided</span>}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------
           ADMIN TAB: DASHBOARD
           ---------------------------------------------------- */}
        {user.role === 'admin' && activeTab === 'admin-dashboard' && adminAnalytics && (
          <div className="animate-fade-in">
            <h1 style={{ marginBottom: 12 }}>Admin Operations Dashboard</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>System-wide performance monitoring, metrics aggregation, and database controls.</p>

            <div className="metrics-grid">
              <div className="metric-card glass-panel">
                <div className="metric-header">
                  <span>Total Platform Users</span>
                  <Users size={20} color="var(--color-indigo)" />
                </div>
                <div className="metric-value">{adminAnalytics.userStats?.totalUsers || 0}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: 8, marginTop: 4 }}>
                  <span>Candidates: {adminAnalytics.userStats?.candidates || 0}</span>
                  <span>HR: {adminAnalytics.userStats?.companies || 0}</span>
                </div>
              </div>

              <div className="metric-card glass-panel">
                <div className="metric-header">
                  <span>Platform Job Postings</span>
                  <Briefcase size={20} color="var(--color-cyan)" />
                </div>
                <div className="metric-value">{adminAnalytics.jobStats?.totalJobs || 0}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: 8, marginTop: 4 }}>
                  <span>Open: {adminAnalytics.jobStats?.open || 0}</span>
                  <span>Closed: {adminAnalytics.jobStats?.closed || 0}</span>
                </div>
              </div>

              <div className="metric-card glass-panel">
                <div className="metric-header">
                  <span>Total System Applications</span>
                  <FileText size={20} color="var(--color-purple)" />
                </div>
                <div className="metric-value">{adminAnalytics.applicationStats?.totalApplications || 0}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: 8, marginTop: 4 }}>
                  <span>Offers: {adminAnalytics.applicationStats?.offered || 0}</span>
                  <span>Rejections: {adminAnalytics.applicationStats?.rejected || 0}</span>
                </div>
              </div>

              <div className="metric-card glass-panel">
                <div className="metric-header">
                  <span>AI Score Fit Average</span>
                  <Award size={20} color="var(--color-emerald)" />
                </div>
                <div className="metric-value">{adminAnalytics.avgScore || 0}%</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 4 }}>Avg parser match confidence</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, marginTop: 32 }}>
              <div className="glass-panel" style={{ padding: 24 }}>
                <h3 style={{ marginBottom: 20 }}>Application Pipeline Breakdown</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {Object.entries(adminAnalytics.applicationStats || {}).filter(([k]) => k !== 'totalApplications').map(([key, val]: any) => (
                    <div key={key}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: 6 }}>
                        <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{key} Stage</span>
                        <span style={{ fontWeight: 'bold' }}>{val}</span>
                      </div>
                      <div style={{ height: 6, background: 'rgba(255,255,255,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          background: key === 'offered' ? 'var(--color-emerald)' : key === 'rejected' ? 'var(--color-rose)' : 'var(--color-indigo)',
                          width: `${adminAnalytics.applicationStats?.totalApplications > 0 ? (val / adminAnalytics.applicationStats.totalApplications) * 100 : 0}%`
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-panel" style={{ padding: 24 }}>
                <h3 style={{ marginBottom: 20 }}>Interview Pipeline Breakdown</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {Object.entries(adminAnalytics.interviewStats || {}).filter(([k]) => k !== 'totalInterviews').map(([key, val]: any) => (
                    <div key={key}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: 6 }}>
                        <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{key} Interviews</span>
                        <span style={{ fontWeight: 'bold' }}>{val}</span>
                      </div>
                      <div style={{ height: 6, background: 'rgba(255,255,255,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          background: key === 'completed' ? 'var(--color-emerald)' : key === 'cancelled' ? 'var(--color-rose)' : 'var(--color-cyan)',
                          width: `${adminAnalytics.interviewStats?.totalInterviews > 0 ? (val / adminAnalytics.interviewStats.totalInterviews) * 100 : 0}%`
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           ADMIN TAB: MANAGE USERS
           ---------------------------------------------------- */}
        {user.role === 'admin' && activeTab === 'admin-users' && (
          <div className="animate-fade-in">
            <h1 style={{ marginBottom: 12 }}>Manage System Users</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Search, filter, update details, or delete candidate and admin accounts.</p>

            <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
              <div className="search-bar" style={{ flex: 1, minWidth: '250px', marginBottom: 0 }}>
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search user by name or email..."
                  value={adminSearchQuery}
                  onChange={(e) => setAdminSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="glass-panel" style={{ overflowX: 'auto', padding: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.02)' }}>
                    <th style={{ padding: '16px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)' }}>Name</th>
                    <th style={{ padding: '16px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)' }}>Email</th>
                    <th style={{ padding: '16px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)' }}>Role</th>
                    <th style={{ padding: '16px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)' }}>Phone</th>
                    <th style={{ padding: '16px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminUsers.filter(u =>
                    u.name.toLowerCase().includes(adminSearchQuery.toLowerCase()) ||
                    u.email.toLowerCase().includes(adminSearchQuery.toLowerCase())
                  ).map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.2s' }} className="hover-row">
                      <td style={{ padding: '16px 20px', fontSize: '14px', fontWeight: 500 }}>{u.name}</td>
                      <td style={{ padding: '16px 20px', fontSize: '14px' }}>{u.email}</td>
                      <td style={{ padding: '16px 20px', fontSize: '14px' }}>
                        <span className={`status-badge status-${u.role === 'admin' ? 'applied' : u.role === 'hr' ? 'interviewing' : 'offered'}`} style={{ fontSize: '11px', padding: '2px 8px' }}>
                          {u.role.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '16px 20px', fontSize: '14px', color: 'var(--text-secondary)' }}>{u.phone || 'N/A'}</td>
                      <td style={{ padding: '16px 20px', fontSize: '14px' }}>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => {
                              setEditingAdminUser(u);
                              setEditAdminName(u.name);
                              setEditAdminEmail(u.email);
                              setEditAdminRole(u.role);
                              setEditAdminPhone(u.phone || '');
                              setEditAdminBio(u.bio || '');
                            }}
                          >
                            <Edit3 size={12} /> Edit
                          </button>
                          <button
                            className="btn btn-danger"
                            style={{ padding: '6px 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => handleAdminDeleteUser(u.id)}
                            disabled={user.id === u.id}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {adminUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>No system users registered.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           ADMIN TAB: MANAGE COMPANIES
           ---------------------------------------------------- */}
        {user.role === 'admin' && activeTab === 'admin-companies' && (
          <div className="animate-fade-in">
            <h1 style={{ marginBottom: 12 }}>Manage Companies & Organizations</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Configure registered companies, edit brand profiles, and oversee recruiting accounts.</p>

            <div className="company-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
              {adminUsers.filter(u => u.role === 'hr').map((company) => (
                <div key={company.id} className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '18px' }}>{company.name}</h3>
                      <span style={{ fontSize: '12px', color: 'var(--color-indigo)', fontWeight: 500 }}>ID: {company.id}</span>
                    </div>
                    <span className="status-badge status-interviewing" style={{ fontSize: '10px' }}>RECRUITER</span>
                  </div>

                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0', minHeight: '60px' }}>
                    {company.bio || 'No brand profile information or company bio provided by organization.'}
                  </p>

                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '13px' }}>
                    <div style={{ display: 'flex', justifySelf: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', width: '70px' }}>Email:</span>
                      <span style={{ fontWeight: 500 }}>{company.email}</span>
                    </div>
                    <div style={{ display: 'flex', justifySelf: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', width: '70px' }}>Phone:</span>
                      <span style={{ fontWeight: 500 }}>{company.phone || 'Not provided'}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 10 }}>
                    <button
                      className="btn btn-secondary"
                      style={{ flex: 1, padding: '8px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                      onClick={() => {
                        setEditingAdminUser(company);
                        setEditAdminName(company.name);
                        setEditAdminEmail(company.email);
                        setEditAdminRole(company.role);
                        setEditAdminPhone(company.phone || '');
                        setEditAdminBio(company.bio || '');
                      }}
                    >
                      <Edit3 size={14} /> Edit Profile
                    </button>
                    <button
                      className="btn btn-danger"
                      style={{ padding: '8px 12px', fontSize: '13px' }}
                      onClick={() => handleAdminDeleteUser(company.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              {adminUsers.filter(u => u.role === 'hr').length === 0 && (
                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }} className="glass-panel">
                  No company or recruiter accounts registered in the database.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           ADMIN TAB: SYSTEM ANALYTICS
           ---------------------------------------------------- */}
        {user.role === 'admin' && activeTab === 'admin-analytics' && adminAnalytics && (
          <div className="animate-fade-in">
            <h1 style={{ marginBottom: 12 }}>System Analytics Suite</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Global candidate quality evaluation, platform activity rates, and interview metrics.</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
              <div className="glass-panel" style={{ padding: 24 }}>
                <h3 style={{ marginBottom: 20 }}>AI Screening Score Match Levels</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: 20 }}>Categorized fit levels based on NLP similarity matches.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: 6 }}>
                      <span>Excellent Fit (85%+)</span>
                      <span style={{ fontWeight: 600 }}>{adminAnalytics.avgScore >= 85 ? 'High Concentration' : 'Standard Distribution'}</span>
                    </div>
                    <div style={{ height: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: 'var(--color-emerald)', width: `${adminAnalytics.avgScore}%` }} />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: 6 }}>
                      <span>Average System Score Fit</span>
                      <span style={{ fontWeight: 600 }}>{adminAnalytics.avgScore}%</span>
                    </div>
                    <div style={{ height: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: 'var(--color-indigo)', width: `${adminAnalytics.avgScore}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: 24 }}>
                <h3 style={{ marginBottom: 20 }}>Platform Load Ratios</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: 20 }}>Active metrics indicating hiring velocity rates.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifySelf: 'space-between', fontSize: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: 10 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Candidates to Job Openings:</span>
                    <span style={{ fontWeight: 'bold' }}>
                      {adminAnalytics.jobStats?.totalJobs > 0 ? (adminAnalytics.userStats?.candidates / adminAnalytics.jobStats.totalJobs).toFixed(1) : 0} candidate / role
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifySelf: 'space-between', fontSize: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: 10 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Applications per Job:</span>
                    <span style={{ fontWeight: 'bold' }}>
                      {adminAnalytics.jobStats?.totalJobs > 0 ? (adminAnalytics.applicationStats?.totalApplications / adminAnalytics.jobStats.totalJobs).toFixed(1) : 0} applications / role
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifySelf: 'space-between', fontSize: '14px', paddingBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Interview Scheduling Rate:</span>
                    <span style={{ fontWeight: 'bold' }}>
                      {adminAnalytics.applicationStats?.totalApplications > 0 ? ((adminAnalytics.interviewStats?.totalInterviews / adminAnalytics.applicationStats.totalApplications) * 100).toFixed(0) : 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           ADMIN TAB: REPORTS
           ---------------------------------------------------- */}
        {user.role === 'admin' && activeTab === 'admin-reports' && adminReports && (
          <div className="animate-fade-in">
            <h1 style={{ marginBottom: 12 }}>System Performance Reports</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Export data analytics reports directly in CSV format for offline processing.</p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, marginBottom: 32 }}>
              <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ margin: 0 }}>Hiring Volume by Department</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', flex: 1 }}>
                  Contains stats for all job openings categorized by department, including candidate volumes and average screening score performance.
                </p>
                <button
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 }}
                  onClick={() => downloadCSVReport('departments')}
                >
                  <Download size={16} /> Export Department Performance
                </button>
              </div>

              <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ margin: 0 }}>User Database Records</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', flex: 1 }}>
                  Export registration information, email addresses, phone contacts, user roles, and profile bios for registered candidates and recruiters.
                </p>
                <button
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 }}
                  onClick={() => downloadCSVReport('users')}
                >
                  <Download size={16} /> Export User Records List
                </button>
              </div>

              <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ margin: 0 }}>System Action Audit Trail</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', flex: 1 }}>
                  Full record of system interactions, recruiter hiring decisions, applicant uploads, and user registration history audit trails.
                </p>
                <button
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 }}
                  onClick={() => downloadCSVReport('activities')}
                >
                  <Download size={16} /> Export System Audit Logs
                </button>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: 24 }}>
              <h3 style={{ marginBottom: 20 }}>Departmental Hiring Metrics</h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.02)' }}>
                      <th style={{ padding: '12px 16px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)' }}>Department</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)' }}>Active Job Postings</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)' }}>Total Applications</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)' }}>Avg AI Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminReports.departmentPerformance?.map((item: any, i: number) => {
                      const jobCount = adminReports.departmentJobs?.find((d: any) => d.department === item.department)?.count || 0;
                      return (
                        <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td style={{ padding: '12px 16px', fontSize: '14px', fontWeight: 500 }}>{item.department}</td>
                          <td style={{ padding: '12px 16px', fontSize: '14px' }}>{jobCount}</td>
                          <td style={{ padding: '12px 16px', fontSize: '14px' }}>{item.applicationsCount}</td>
                          <td style={{ padding: '12px 16px', fontSize: '14px' }}>
                            <span className={`status-badge ${item.avgScore >= 75 ? 'status-applied' : 'status-screening'}`} style={{ fontSize: '12px' }}>
                              {item.avgScore}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {(!adminReports.departmentPerformance || adminReports.departmentPerformance.length === 0) && (
                      <tr>
                        <td colSpan={4} style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>No performance report data compiled.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           ADMIN TAB: ACTIVITY LOGS
           ---------------------------------------------------- */}
        {user.role === 'admin' && activeTab === 'admin-logs' && (
          <div className="animate-fade-in">
            <h1 style={{ marginBottom: 12 }}>System Audit Logs</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Real-time tamper-evident log containing all user and recruiter workspace updates.</p>

            <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ maxHeight: '550px', overflowY: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.02)', position: 'sticky', top: 0, zIndex: 10 }}>
                      <th style={{ padding: '14px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)', background: 'var(--bg-card)' }}>Timestamp</th>
                      <th style={{ padding: '14px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)', background: 'var(--bg-card)' }}>User</th>
                      <th style={{ padding: '14px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)', background: 'var(--bg-card)' }}>Action</th>
                      <th style={{ padding: '14px 20px', fontWeight: 600, fontSize: '13px', color: 'var(--text-muted)', background: 'var(--bg-card)' }}>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminActivities.map((l) => (
                      <tr key={l.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {new Date(l.createdAt).toLocaleString()}
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: 500 }}>
                          {l.userName}
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '12px' }}>
                          <span className="status-badge status-screening" style={{ textTransform: 'uppercase', fontSize: '10px', padding: '2px 6px' }}>
                            {l.action}
                          </span>
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                          {l.details}
                        </td>
                      </tr>
                    ))}
                    {adminActivities.length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>No audit activities logged in database.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           HR TAB: OVERVIEW (ANALYTICS)
           ---------------------------------------------------- */}
        {user.role === 'hr' && activeTab === 'overview' && hrStats && (
          <div className="animate-fade-in">
            <h1 style={{ marginBottom: 12 }}>Recruitment Hub</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Real-time analytics and resume parser screening results.</p>

            <div className="metrics-grid">
              <div className="metric-card glass-panel">
                <div className="metric-header">
                  <span>Total Applicants</span>
                  <Users size={20} color="var(--color-indigo)" />
                </div>
                <div className="metric-value">{hrStats.totalApplicants}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Registered applications</div>
              </div>

              <div className="metric-card glass-panel">
                <div className="metric-header">
                  <span>Open Roles</span>
                  <Briefcase size={20} color="var(--color-cyan)" />
                </div>
                <div className="metric-value">{hrStats.openJobs}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Actively hiring positions</div>
              </div>

              <div className="metric-card glass-panel">
                <div className="metric-header">
                  <span>Active Interviews</span>
                  <Calendar size={20} color="var(--color-purple)" />
                </div>
                <div className="metric-value">{hrStats.scheduledInterviews}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Scheduled this month</div>
              </div>

              <div className="metric-card glass-panel">
                <div className="metric-header">
                  <span>Avg Match Score</span>
                  <TrendingUp size={20} color="var(--color-emerald)" />
                </div>
                <div className="metric-value">{hrStats.avgScore}%</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>AI-screened quality average</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 32, marginBottom: 40 }}>
              {/* Pipeline chart */}
              <div className="glass-panel" style={{ padding: 24 }}>
                <h3 style={{ marginBottom: 20 }}>Applicant Pipeline Status</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {Object.entries(hrStats.pipeline).map(([stage, count]) => {
                    const max = Math.max(...Object.values(hrStats.pipeline)) || 1;
                    const percent = Math.round((count / max) * 100);
                    return (
                      <div key={stage}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '14px' }}>
                          <span style={{ fontWeight: 500 }}>{stage}</span>
                          <span style={{ color: 'var(--text-secondary)' }}>{count} candidate{count !== 1 ? 's' : ''}</span>
                        </div>
                        <div style={{ width: '100%', height: 10, background: 'rgba(255,255,255,0.05)', borderRadius: 5, overflow: 'hidden' }}>
                          <div style={{
                            width: `${percent}%`,
                            height: '100%',
                            background: `linear-gradient(90deg, var(--color-indigo) 0%, var(--color-purple) 100%)`,
                            borderRadius: 5
                          }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Score Distribution */}
              <div className="glass-panel" style={{ padding: 24 }}>
                <h3 style={{ marginBottom: 20 }}>Score Class Distribution</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: 4 }}>
                      <span>Excellent (85-100)</span>
                      <span className="status-badge status-offered" style={{ padding: '2px 8px' }}>{hrStats.scoreDistribution.excellent}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Highly Recommended candidates</div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: 4 }}>
                      <span>Good (70-84)</span>
                      <span className="status-badge status-interviewing" style={{ padding: '2px 8px' }}>{hrStats.scoreDistribution.good}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Recommended candidates</div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: 4 }}>
                      <span>Average (50-69)</span>
                      <span className="status-badge status-applied" style={{ padding: '2px 8px' }}>{hrStats.scoreDistribution.average}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Moderate potential match</div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: 4 }}>
                      <span>Unmatched (&lt;50)</span>
                      <span className="status-badge status-rejected" style={{ padding: '2px 8px' }}>{hrStats.scoreDistribution.poor}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Rejected by screening filter</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Applicants */}
            <div className="glass-panel" style={{ padding: 24 }}>
              <h3 style={{ marginBottom: 20 }}>Recent Submissions</h3>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Applied Role</th>
                      <th>Match Score</th>
                      <th>Pipeline Stage</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hrStats.recentApplications.map((app) => (
                      <tr key={app.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{app.candidateName}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{app.candidateEmail}</div>
                        </td>
                        <td>{app.jobTitle}</td>
                        <td>
                          <span className={`score-badge ${getScoreClass(app.score)}`}>
                            {app.score !== null ? `${app.score}%` : 'N/A'}
                          </span>
                        </td>
                        <td>
                          <span className={`status-badge status-${app.status.toLowerCase()}`}>
                            {app.status}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '13px' }}
                            onClick={async () => {
                              setIsDataLoading(true);
                              try {
                                const details = await api.get(`/api/applications/${app.id}`);
                                setSelectedApp(details);
                              } catch (err: any) {
                                showToast('Error loading profile.', 'error');
                              } finally {
                                setIsDataLoading(false);
                              }
                            }}
                          >
                            Analyze
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           HR TAB: CANDIDATES / APPLICANTS LIST
           ---------------------------------------------------- */}
        {user.role === 'hr' && activeTab === 'candidates' && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
              <div>
                <h1>Job Applicants</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Screen and rank candidate resumes using semantic matching models.</p>
              </div>
            </div>

            {/* Filter controls */}
            <div className="glass-panel animate-fade-in" style={{ padding: 20, marginBottom: 24, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                <Search style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} size={18} />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search by name, email, or role..."
                  style={{ paddingLeft: 40 }}
                  value={candidateSearchQuery}
                  onChange={(e) => setCandidateSearchQuery(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Filter Stage:</span>
                <select
                  className="form-input"
                  style={{ width: '160px', padding: '10px' }}
                  value={candidateFilterStatus}
                  onChange={(e) => setCandidateFilterStatus(e.target.value)}
                >
                  <option value="All">All Stages</option>
                  <option value="Applied">Applied</option>
                  <option value="Screening">Screening</option>
                  <option value="Interviewing">Interviewing</option>
                  <option value="Offered">Offered</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>

            {/* AI Match Summary Bar */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
              {[
                { label: 'Highly Recommended', color: '#10b981', filter: (a: Application) => (a.matchAnalysis?.recommendation === 'Highly Recommend') },
                { label: 'Recommended', color: '#6366f1', filter: (a: Application) => (a.matchAnalysis?.recommendation === 'Recommend') },
                { label: 'Maybe', color: '#f59e0b', filter: (a: Application) => (a.matchAnalysis?.recommendation === 'Maybe') },
                { label: 'Reject', color: '#f43f5e', filter: (a: Application) => (a.matchAnalysis?.recommendation === 'Reject') },
              ].map(({ label, color, filter }) => (
                <div key={label} style={{
                  background: `${color}18`, border: `1px solid ${color}40`,
                  borderRadius: 10, padding: '8px 18px', display: 'flex', gap: 10, alignItems: 'center'
                }}>
                  <span style={{ fontSize: 20, fontWeight: 800, color }}>{applications.filter(filter).length}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{label}</span>
                </div>
              ))}
              <div style={{
                background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)',
                borderRadius: 10, padding: '8px 18px', display: 'flex', gap: 10, alignItems: 'center', marginLeft: 'auto'
              }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>{applications.length}</span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Total Applicants</span>
              </div>
            </div>

            {/* Candidate Cards Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 24 }}>
              {(() => {
                const filtered = applications.filter(app => {
                  const ms = app.candidateName.toLowerCase().includes(candidateSearchQuery.toLowerCase()) ||
                    app.candidateEmail.toLowerCase().includes(candidateSearchQuery.toLowerCase()) ||
                    app.jobTitle.toLowerCase().includes(candidateSearchQuery.toLowerCase());
                  return ms && (candidateFilterStatus === 'All' || app.status === candidateFilterStatus);
                });
                if (!filtered.length) return (
                  <div className="glass-panel" style={{ gridColumn: '1/-1', padding: 48, textAlign: 'center', color: 'var(--text-secondary)' }}>
                    <Users size={40} style={{ opacity: 0.3, marginBottom: 12, display: 'block', margin: '0 auto 12px' }} />
                    <p>No applications match your filters.</p>
                  </div>
                );
                return filtered.map((app) => {
                  const score = app.score ?? 0;
                  const scoreColor = score >= 85 ? '#10b981' : score >= 70 ? '#6366f1' : score >= 50 ? '#f59e0b' : '#f43f5e';
                  const r = 30, circ = 2 * Math.PI * r;
                  const dash = circ - (score / 100) * circ;
                  const recColorMap: Record<string, string> = { 'Highly Recommend': '#10b981', 'Recommend': '#6366f1', 'Maybe': '#f59e0b', 'Reject': '#f43f5e' };
                  const recColor = recColorMap[app.matchAnalysis?.recommendation ?? ''] ?? '#888';
                  return (
                    <div key={app.id} className="glass-panel" style={{ padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
                      {/* Score accent bar */}
                      <div style={{ height: 3, background: `linear-gradient(90deg,${scoreColor},${scoreColor}30)` }} />
                      <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
                        {/* Header row */}
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                          <div style={{
                            background: 'linear-gradient(135deg,var(--color-indigo),var(--color-purple))',
                            width: 44, height: 44, borderRadius: '50%',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 18, fontWeight: 700, flexShrink: 0
                          }}>
                            {app.candidateName.charAt(0).toUpperCase()}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, fontSize: 15 }}>{app.candidateName}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{app.candidateEmail}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>📋 {app.jobTitle}</div>
                          </div>
                          {/* SVG Score Ring */}
                          <div style={{ position: 'relative', width: 76, height: 76, flexShrink: 0 }}>
                            <svg width="76" height="76" style={{ transform: 'rotate(-90deg)' }}>
                              <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" />
                              <circle cx="38" cy="38" r={r} fill="none" stroke={scoreColor} strokeWidth="7"
                                strokeDasharray={circ} strokeDashoffset={dash} strokeLinecap="round" />
                            </svg>
                            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                              <span style={{ fontSize: 16, fontWeight: 800, color: scoreColor, lineHeight: 1 }}>
                                {app.score !== null ? `${app.score}%` : 'N/A'}
                              </span>
                              <span style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>AI Score</span>
                            </div>
                          </div>
                        </div>

                        {/* Recommendation + Status */}
                        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
                          {app.matchAnalysis?.recommendation && (
                            <span style={{ background: `${recColor}1a`, color: recColor, border: `1px solid ${recColor}40`, padding: '3px 11px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                              {app.matchAnalysis.recommendation === 'Highly Recommend' ? '⭐ ' : ''}{app.matchAnalysis.recommendation}
                            </span>
                          )}
                          <span className={`status-badge status-${app.status.toLowerCase()}`}>{app.status}</span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>{new Date(app.createdAt).toLocaleDateString()}</span>
                        </div>

                        {/* AI Summary */}
                        {app.matchAnalysis?.summary && (
                          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {app.matchAnalysis.summary}
                          </p>
                        )}

                        {/* Matched Skills */}
                        {(app.matchAnalysis?.matchingSkills?.length ?? 0) > 0 && (
                          <div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: '#10b981', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>✓ Matched Skills</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                              {app.matchAnalysis!.matchingSkills.slice(0, 5).map((s, i) => (
                                <span key={i} style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>{s}</span>
                              ))}
                              {app.matchAnalysis!.matchingSkills.length > 5 && <span style={{ fontSize: 11, color: 'var(--text-muted)', alignSelf: 'center' }}>+{app.matchAnalysis!.matchingSkills.length - 5}</span>}
                            </div>
                          </div>
                        )}

                        {/* Missing Skills */}
                        {(app.matchAnalysis?.missingSkills?.length ?? 0) > 0 && (
                          <div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: '#f43f5e', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>✗ Missing Skills</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                              {app.matchAnalysis!.missingSkills.slice(0, 4).map((s, i) => (
                                <span key={i} style={{ background: 'rgba(244,63,94,0.1)', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.25)', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>{s}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Action Row */}
                        <div style={{ display: 'flex', gap: 8, paddingTop: 14, borderTop: '1px solid var(--border-color)', marginTop: 'auto' }}>
                          <button className="btn btn-primary" style={{ flex: 1, padding: '8px 10px', fontSize: 13 }} onClick={() => setSelectedApp(app)}>
                            Full Profile
                          </button>
                          <button className="btn btn-secondary" style={{ padding: '8px 10px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }} onClick={() => setShowScheduleModal(app)}>
                            <Calendar size={13} /> Interview
                          </button>
                          <a href={app.resumeUrl} target="_blank" rel="noreferrer" className="btn btn-secondary"
                            style={{ padding: '8px 10px', fontSize: 13, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Download size={13} /> CV
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           HR TAB: JOB OPENINGS (CRUD)
           ---------------------------------------------------- */}
        {user.role === 'hr' && activeTab === 'jobs' && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
              <div>
                <h1>Job Openings</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Create, manage, and toggle status on job opportunities.</p>
              </div>
              <button
                className="btn btn-primary"
                onClick={() => setShowJobModal(true)}
              >
                <Plus size={18} />
                <span>Post New Job</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
              {jobs.map((job) => (
                <div key={job.id} className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span className={`status-badge ${job.status === 'Open' ? 'status-offered' : 'status-rejected'}`} style={{ marginBottom: 8 }}>
                        {job.status}
                      </span>
                      <h3>{job.title}</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: 4 }}>{job.department}</p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 16, fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={14} /> {job.location}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <DollarSign size={14} /> {job.salary}
                    </span>
                  </div>

                  <p style={{
                    fontSize: '14px',
                    color: 'var(--text-secondary)',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    lineHeight: '1.5'
                  }}>
                    {job.description}
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {job.requirements.slice(0, 3).map((req, i) => (
                      <span key={i} className="chip">{req}</span>
                    ))}
                    {job.requirements.length > 3 && (
                      <span className="chip">+{job.requirements.length - 3} more</span>
                    )}
                  </div>

                  <div style={{ marginTop: 'auto', display: 'flex', gap: 10, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
                    <button
                      className="btn btn-secondary"
                      style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
                      onClick={() => handleToggleJobStatus(job)}
                    >
                      {job.status === 'Open' ? 'Close Job' : 'Open Job'}
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: '8px 12px', fontSize: '13px' }}
                      onClick={() => {
                        setJobTitle(job.title);
                        setJobDept(job.department);
                        setJobLoc(job.location);
                        setJobType(job.type);
                        setJobSalary(job.salary);
                        setJobDesc(job.description);
                        setJobReqs(job.requirements.join('\n'));
                        setEditingJob(job);
                        setShowJobModal(true);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-danger"
                      style={{ padding: '8px 12px' }}
                      onClick={() => handleDeleteJob(job.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {jobs.length === 0 && (
                <div className="glass-panel" style={{ gridColumn: '1/-1', padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No jobs currently posted. Click "Post New Job" to get started.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           HR / CANDIDATE TAB: INTERVIEWS SCHEDULE
           ---------------------------------------------------- */}
        {activeTab === 'interviews' && (
          <div className="animate-fade-in">
            <h1 style={{ marginBottom: 12 }}>Interview Calendars</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>
              {user.role === 'hr'
                ? 'Review and manage scheduled evaluation sessions.'
                : 'Your upcoming assessment panel interviews.'}
            </p>

            <div className="glass-panel">
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Job Opportunity</th>
                      {user.role === 'hr' ? <th>Candidate</th> : <th>Interviewer</th>}
                      <th>Interview Type</th>
                      <th>Date / Time</th>
                      <th>Status</th>
                      <th>Meeting Link</th>
                      {user.role === 'hr' && <th>Feedback / Notes</th>}
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {interviews.map((int) => (
                      <tr key={int.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{int.jobTitle}</div>
                        </td>
                        {user.role === 'hr' ? (
                          <td>{int.candidateName}</td>
                        ) : (
                          <td>
                            <div style={{ fontWeight: 600 }}>{int.interviewer}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Panel Coordinator</div>
                          </td>
                        )}
                        <td>
                          <span className="chip" style={{ background: 'rgba(99,102,241,0.1)', color: 'var(--color-indigo)' }}>
                            {int.type}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{int.date}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{int.time}</div>
                        </td>
                        <td>
                          <span className={`status-badge status-${int.status.toLowerCase()}`}>
                            {int.status}
                          </span>
                        </td>
                        <td>
                          {int.meetingLink ? (
                            <a href={int.meetingLink} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--color-indigo)', textDecoration: 'none' }}>
                              <Video size={12} /> Join
                            </a>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>
                          )}
                        </td>
                        {user.role === 'hr' && (
                          <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {int.feedback || <span style={{ color: 'var(--text-muted)' }}>No feedback added yet</span>}
                          </td>
                        )}
                        <td>
                          {user.role === 'hr' ? (
                            <div style={{ display: 'flex', gap: 8 }}>
                              {int.status === 'Scheduled' && (
                                <>
                                  <button
                                    className="btn btn-primary"
                                    style={{ padding: '6px 10px', fontSize: '12px' }}
                                    onClick={() => {
                                      const feedback = prompt('Add interview feedback:', int.feedback || '');
                                      if (feedback !== null) {
                                        handleUpdateInterview(int.id, 'Completed', feedback);
                                      }
                                    }}
                                  >
                                    Complete
                                  </button>
                                  <button
                                    className="btn btn-secondary"
                                    style={{ padding: '6px 10px', fontSize: '12px', border: '1px solid var(--color-rose)', color: 'var(--color-rose)' }}
                                    onClick={() => handleUpdateInterview(int.id, 'Cancelled')}
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                              {int.status === 'Completed' && (
                                <button
                                  className="btn btn-secondary"
                                  style={{ padding: '6px 10px', fontSize: '12px' }}
                                  onClick={() => {
                                    const feedback = prompt('Edit interview feedback:', int.feedback || '');
                                    if (feedback !== null) {
                                      handleUpdateInterview(int.id, 'Completed', feedback);
                                    }
                                  }}
                                >
                                  Edit Note
                                </button>
                              )}
                            </div>
                          ) : (
                            <div style={{ fontSize: '13px' }}>
                              {int.status === 'Scheduled' && int.meetingLink ? (
                                <a href={int.meetingLink} target="_blank" rel="noreferrer" className="btn btn-primary" style={{ padding: '6px 10px', fontSize: '12px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <Video size={12} /> Join Meeting
                                </a>
                              ) : (
                                <span style={{ color: 'var(--text-secondary)' }}>No action required</span>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {interviews.length === 0 && (
                      <tr>
                        <td colSpan={user.role === 'hr' ? 8 : 7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                          No interviews scheduled on the calendar.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           HR TAB: ACTIVITY LOGS
           ---------------------------------------------------- */}
        {user.role === 'hr' && activeTab === 'logs' && (
          <div className="animate-fade-in">
            <h1 style={{ marginBottom: 12 }}>System Activity Log</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Security logs and automated screening actions.</p>

            <div className="glass-panel">
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Operator</th>
                      <th>Action Category</th>
                      <th>Activity Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activityLogs.map((log) => (
                      <tr key={log.id}>
                        <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{log.userName}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ID: {log.userId}</div>
                        </td>
                        <td>
                          <span className="chip" style={{
                            background: log.action.includes('ERROR') ? 'rgba(244,63,94,0.1)' : 'rgba(255,255,255,0.06)',
                            color: log.action.includes('ERROR') ? 'var(--color-rose)' : 'var(--text-primary)'
                          }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{log.details}</td>
                      </tr>
                    ))}
                    {activityLogs.length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                          No logs found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           CANDIDATE TAB: MY APPLICATIONS
           ---------------------------------------------------- */}
        {user.role === 'candidate' && activeTab === 'my-applications' && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
              <div>
                <h1 style={{ marginBottom: 4 }}>Applied Jobs</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Track status updates, review AI screening feedback, and explore new job openings.</p>
              </div>
              <div style={{ display: 'flex', gap: 4, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', padding: 4, borderRadius: 8 }}>
                <button
                  className="btn"
                  style={{
                    padding: '6px 16px',
                    fontSize: '13px',
                    borderRadius: 6,
                    background: candidateSubTab === 'applied' ? 'var(--color-indigo)' : 'transparent',
                    color: candidateSubTab === 'applied' ? 'white' : 'var(--text-secondary)',
                    border: 'none',
                    fontWeight: 600
                  }}
                  onClick={() => setCandidateSubTab('applied')}
                >
                  My Applications
                </button>
                <button
                  className="btn"
                  style={{
                    padding: '6px 16px',
                    fontSize: '13px',
                    borderRadius: 6,
                    background: candidateSubTab === 'explore' ? 'var(--color-indigo)' : 'transparent',
                    color: candidateSubTab === 'explore' ? 'white' : 'var(--text-secondary)',
                    border: 'none',
                    fontWeight: 600
                  }}
                  onClick={() => setCandidateSubTab('explore')}
                >
                  Browse Openings
                </button>
              </div>
            </div>

            {candidateSubTab === 'applied' ? (
              <div className="glass-panel">
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Applied Position</th>
                        <th>AI Match Score</th>
                        <th>Matching Level</th>
                        <th>Application Stage</th>
                        <th>Submitted Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {applications.map((app) => (
                        <tr key={app.id}>
                          <td style={{ fontWeight: 600 }}>{app.jobTitle}</td>
                          <td>
                            <span className={`score-badge ${getScoreClass(app.score)}`}>
                              {app.score !== null ? `${app.score}%` : 'Pending'}
                            </span>
                          </td>
                          <td>
                            <span style={{
                              fontWeight: 600,
                              color: app.matchAnalysis?.recommendation === 'Highly Recommend' ? 'var(--color-emerald)' :
                                app.matchAnalysis?.recommendation === 'Recommend' ? 'var(--color-indigo)' :
                                  app.matchAnalysis?.recommendation === 'Maybe' ? 'var(--color-amber)' : 'var(--color-rose)'
                            }}>
                              {app.matchAnalysis?.recommendation || 'Processing'}
                            </span>
                          </td>
                          <td>
                            <span className={`status-badge status-${app.status.toLowerCase()}`}>
                              {app.status}
                            </span>
                          </td>
                          <td>{new Date(app.createdAt).toLocaleDateString()}</td>
                          <td>
                            <button
                              className="btn btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '13px' }}
                              onClick={() => setSelectedApp(app)}
                            >
                              View AI Report
                            </button>
                          </td>
                        </tr>
                      ))}
                      {applications.length === 0 && (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                            You haven't submitted any job applications yet. Click "Browse Openings" above to get started!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="animate-fade-in">
                {/* Search filter */}
                <div className="glass-panel" style={{ padding: 20, marginBottom: 32, display: 'flex', gap: 16 }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <Search style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} size={18} />
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Filter by title, keywords, or department..."
                      style={{ paddingLeft: 40 }}
                      value={jobSearchQuery}
                      onChange={(e) => setJobSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 24 }}>
                  {jobs
                    .filter(job =>
                      job.title.toLowerCase().includes(jobSearchQuery.toLowerCase()) ||
                      job.description.toLowerCase().includes(jobSearchQuery.toLowerCase()) ||
                      job.department.toLowerCase().includes(jobSearchQuery.toLowerCase())
                    )
                    .map((job) => (
                      <div key={job.id} className="glass-panel animate-fade-in" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div>
                          <span className="status-badge status-applied" style={{ marginBottom: 8 }}>
                            {job.department}
                          </span>
                          <h3>{job.title}</h3>
                        </div>

                        <div style={{ display: 'flex', gap: 16, fontSize: '13px', color: 'var(--text-secondary)' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <MapPin size={14} /> {job.location}
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <DollarSign size={14} /> {job.salary}
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={14} /> {job.type}
                          </span>
                        </div>

                        <p style={{
                          fontSize: '14px',
                          color: 'var(--text-secondary)',
                          lineHeight: '1.5',
                          display: '-webkit-box',
                          WebkitLineClamp: 4,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}>
                          {job.description}
                        </p>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {job.requirements.slice(0, 4).map((req, i) => (
                            <span key={i} className="chip">{req}</span>
                          ))}
                        </div>

                        <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
                          <button
                            className="btn btn-primary"
                            style={{ width: '100%' }}
                            onClick={() => setShowApplyModal(job)}
                          >
                            Apply Now <ArrowRight size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  {jobs.length === 0 && (
                    <div className="glass-panel" style={{ gridColumn: '1/-1', padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
                      No open job positions available matching your filters.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------
           CANDIDATE TAB: RESUME SCORE
           ---------------------------------------------------- */}
        {user.role === 'candidate' && activeTab === 'resume-score' && (
          <div className="animate-fade-in" style={{ maxWidth: '1200px' }}>
            {!showAIBuilder ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                  <div>
                    <h1 style={{ marginBottom: 4 }}>Resume Score & Analysis</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Understand your resume strength, parsed skills registry, and optimization insights.</p>
                  </div>
                  <button
                    className="btn btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                    onClick={() => {
                      setResumeName(user?.name || '');
                      setResumeEmail(user?.email || '');
                      setResumePhone(user?.phone || '');
                      setResumeSkills(user?.skills ? user.skills.join(', ') : '');
                      setResumeSummary(user?.bio || '');
                      setShowAIBuilder(true);
                    }}
                  >
                    <Sparkles size={16} /> Optimize with AI Builder
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
                  {/* Score Circle Card */}
                  <div className="glass-panel" style={{ padding: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                    <h3 style={{ marginBottom: 20 }}>Overall Match Rating</h3>
                    <div style={{
                      width: 140,
                      height: 140,
                      borderRadius: '50%',
                      border: '8px solid rgba(72,106,138,0.1)',
                      borderTopColor: 'var(--color-indigo)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '32px',
                      fontWeight: 700,
                      color: 'var(--color-indigo)',
                      marginBottom: 20,
                      boxShadow: 'inset 0 0 10px rgba(0,0,0,0.02)'
                    }}>
                      {applications.map(a => a.score).filter(s => s !== null).length > 0
                        ? `${Math.round(applications.map(a => a.score).filter((s): s is number => s !== null).reduce((a, b) => a + b, 0) / applications.map(a => a.score).filter(s => s !== null).length)}%`
                        : '85%'
                      }
                    </div>
                    <span className="status-badge status-offered" style={{ fontSize: '13px', padding: '4px 12px', background: 'rgba(46,111,64,0.08)', color: 'var(--color-emerald)', border: 'none' }}>
                      Highly Competitive
                    </span>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: 16, lineHeight: 1.6 }}>
                      Based on AI analysis of your skills, history, and active job requirements.
                    </p>
                  </div>

                  {/* Profile Summary Card */}
                  <div className="glass-panel" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>Candidate Profile</h3>
                    <div>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Full Name</span>
                      <span style={{ fontWeight: 600 }}>{user.name}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Email Address</span>
                      <span>{user.email}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Contact Phone</span>
                      <span>{user.phone || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Not provided</span>}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Professional Bio</span>
                      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                        {user.bio || 'Add a bio using the AI Rebuilder to populate your public summary.'}
                      </p>
                    </div>
                  </div>

                  {/* ATS Tips Card */}
                  <div className="glass-panel" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Activity size={18} color="var(--color-cyan)" />
                      <span>Optimization Checklist</span>
                    </h3>
                    <ul style={{ paddingLeft: 20, fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 12, margin: 0 }}>
                      <li style={{ listStyleType: 'checkmark' }}>
                        <strong>Skills Registry:</strong> Ensure technical tags match specific requirements.
                      </li>
                      <li>
                        <strong>Quantifiable Impact:</strong> Try to express experience with metrics, percentages, and metrics.
                      </li>
                      <li>
                        <strong>Clean Structure:</strong> Simple layouts parse better in automated screeners.
                      </li>
                      <li>
                        <strong>Target Keywords:</strong> Modify summaries based on roles.
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Skills Inventory Section */}
                <div className="glass-panel" style={{ padding: 32 }}>
                  <h3 style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Award size={20} color="var(--color-indigo)" />
                    <span>AI-Parsed Skills Inventory</span>
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: 24 }}>
                    These tags represent competencies parsed from your applications or populated via your profile.
                  </p>

                  {user.skills && user.skills.length > 0 ? (
                    <div className="chip-group" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {user.skills.map((skill, i) => (
                        <span key={i} className="chip" style={{ padding: '8px 14px', fontSize: '13px', borderColor: 'rgba(72,106,138,0.2)', background: 'rgba(72,106,138,0.03)' }}>
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '32px', background: 'rgba(255,255,255,0.01)', borderRadius: 12, border: '1px dashed var(--border-color)' }}>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No skills cataloged yet. Rebuild your resume or apply to a job with your resume to see your parsed skills!</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="animate-fade-in">
                <button
                  className="btn btn-secondary"
                  style={{ marginBottom: 24, fontSize: '13px', padding: '8px 14px' }}
                  onClick={() => setShowAIBuilder(false)}
                >
                  &larr; Back to Score Dashboard
                </button>

                <div style={{ display: 'grid', gridTemplateColumns: generatedResumeMarkdown ? '1fr 1fr' : '1fr', gap: 32, maxWidth: '1400px' }}>
                  {/* Form Column */}
                  <div className="glass-panel" style={{ padding: 32 }}>
                    <div style={{ marginBottom: 24 }}>
                      <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Sparkles color="var(--color-indigo)" />
                        <span>AI Resume Builder</span>
                      </h2>
                      <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: '14px' }}>
                        Generate a highly professional, ATS-optimized resume tailored for top companies.
                      </p>
                    </div>

                    <form onSubmit={handleGenerateResumeSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <div className="form-group">
                          <label className="form-label">Full Name</label>
                          <input
                            type="text"
                            className="form-input"
                            required
                            value={resumeName}
                            onChange={(e) => setResumeName(e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Target Job Title</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g. Senior Frontend Engineer"
                            required
                            value={resumeTargetJob}
                            onChange={(e) => setResumeTargetJob(e.target.value)}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <div className="form-group">
                          <label className="form-label">Email Address</label>
                          <input
                            type="email"
                            className="form-input"
                            required
                            value={resumeEmail}
                            onChange={(e) => setResumeEmail(e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Phone Number</label>
                          <input
                            type="text"
                            className="form-input"
                            required
                            value={resumePhone}
                            onChange={(e) => setResumePhone(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Technical & Core Skills (Comma-separated)</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="JavaScript, React, Node.js, AWS, Kubernetes, Python..."
                          required
                          value={resumeSkills}
                          onChange={(e) => setResumeSkills(e.target.value)}
                        />
                        <small style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: 4, display: 'block' }}>
                          These skills will be automatically added to your parsed skills inventory.
                        </small>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Professional Summary & Biography (Optional)</label>
                        <textarea
                          className="form-input"
                          rows={3}
                          placeholder="Briefly describe your career objectives, philosophy, or focus areas..."
                          value={resumeSummary}
                          onChange={(e) => setResumeSummary(e.target.value)}
                          style={{ resize: 'vertical' }}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Work Experience Details</label>
                        <textarea
                          className="form-input"
                          rows={4}
                          placeholder="List your previous roles, company names, key projects, and achievements. AI will rewrite this professionally."
                          required
                          value={resumeExperience}
                          onChange={(e) => setResumeExperience(e.target.value)}
                          style={{ resize: 'vertical' }}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Education & Qualifications</label>
                        <textarea
                          className="form-input"
                          rows={3}
                          placeholder="Degree, major, university, graduation year, or certification details..."
                          required
                          value={resumeEducation}
                          onChange={(e) => setResumeEducation(e.target.value)}
                          style={{ resize: 'vertical' }}
                        />
                      </div>

                      <button type="submit" className="btn btn-primary" style={{ marginTop: 8 }} disabled={isActionLoading}>
                        {isActionLoading ? (
                          <>
                            <Loader2 className="animate-spin" size={18} style={{ marginRight: 8 }} />
                            Generating Resume...
                          </>
                        ) : (
                          <>
                            <Sparkles size={18} style={{ marginRight: 8 }} />
                            Generate Professional AI Resume
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  {/* Preview Column */}
                  {generatedResumeMarkdown && (
                    <div className="glass-panel animate-fade-in" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 24 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3>Live Resume Preview</h3>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '8px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: 6 }}
                            onClick={() => {
                              navigator.clipboard.writeText(generatedResumeMarkdown);
                              showToast('Markdown content copied to clipboard!', 'success');
                            }}
                          >
                            Copy MD
                          </button>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '8px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: 6 }}
                            onClick={() => {
                              const blob = new Blob([generatedResumeMarkdown], { type: 'text/markdown' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `${resumeName.replace(/\s+/g, '_')}_Resume.md`;
                              a.click();
                              URL.revokeObjectURL(url);
                              showToast('Markdown resume downloaded!', 'success');
                            }}
                          >
                            <Download size={14} /> Download MD
                          </button>
                        </div>
                      </div>
                      <div style={{
                        padding: 24,
                        background: 'rgba(255,255,255,0.01)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 12,
                        maxHeight: '600px',
                        overflowY: 'auto',
                        whiteSpace: 'pre-wrap',
                        fontFamily: 'monospace',
                        fontSize: '13px',
                        lineHeight: 1.6,
                        color: 'var(--text-secondary)'
                      }}>
                        {generatedResumeMarkdown}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------
           CANDIDATE TAB: RECENT APPLICATIONS
           ---------------------------------------------------- */}
        {user.role === 'candidate' && activeTab === 'recent-applications' && (
          <div className="animate-fade-in" style={{ maxWidth: '900px' }}>
            <h1 style={{ marginBottom: 4 }}>Recent Applications</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 28 }}>Track chronological checkpoint progress for your active submissions.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {applications.slice(0, 5).map((app) => {
                const steps = ['Applied', 'Screening', 'Interviewing', 'Outcome'];
                let currentStepIndex = 0;
                if (app.status === 'Applied') currentStepIndex = 0;
                else if (app.status === 'Screening') currentStepIndex = 1;
                else if (app.status === 'Interviewing') currentStepIndex = 2;
                else if (app.status === 'Offered' || app.status === 'Rejected') currentStepIndex = 3;

                return (
                  <div key={app.id} className="glass-panel animate-fade-in" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Applied Position</span>
                        <h3 style={{ margin: 0 }}>{app.jobTitle}</h3>
                      </div>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <span className={`score-badge ${getScoreClass(app.score)}`}>
                          {app.score !== null ? `${app.score}% Match` : 'Pending'}
                        </span>
                        <span className={`status-badge status-${app.status.toLowerCase()}`}>
                          {app.status}
                        </span>
                      </div>
                    </div>

                    {/* Horizontal Stepper */}
                    <div style={{ display: 'flex', width: '100%', alignItems: 'center', position: 'relative', padding: '10px 0', margin: '10px 0' }}>
                      {steps.map((step, idx) => {
                        const isActive = idx <= currentStepIndex;
                        const isCurrent = idx === currentStepIndex;
                        let colorTheme = 'var(--text-muted)';
                        if (isActive) {
                          if (step === 'Outcome' && app.status === 'Rejected') colorTheme = 'var(--color-rose)';
                          else if (step === 'Outcome' && app.status === 'Offered') colorTheme = 'var(--color-emerald)';
                          else colorTheme = 'var(--color-indigo)';
                        }

                        return (
                          <div key={step} style={{ display: 'flex', flex: idx < steps.length - 1 ? 1 : 'none', alignItems: 'center', position: 'relative' }}>
                            {/* Circle */}
                            <div style={{
                              width: 32,
                              height: 32,
                              borderRadius: '50%',
                              background: isCurrent ? 'var(--bg-primary)' : isActive ? colorTheme : 'var(--bg-secondary)',
                              border: `2.5px solid ${isActive ? colorTheme : 'var(--border-color)'}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 'bold',
                              fontSize: '12px',
                              color: isCurrent ? colorTheme : isActive ? 'white' : 'var(--text-muted)',
                              zIndex: 2,
                              boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                            }}>
                              {idx + 1}
                            </div>

                            {/* Step Text Label */}
                            <span style={{
                              position: 'absolute',
                              top: 36,
                              left: '50%',
                              transform: 'translateX(-50%)',
                              fontSize: '11px',
                              fontWeight: isCurrent ? 700 : 500,
                              color: colorTheme,
                              whiteSpace: 'nowrap'
                            }}>
                              {step === 'Outcome' && app.status === 'Offered' ? 'Offered' :
                                step === 'Outcome' && app.status === 'Rejected' ? 'Rejected' : step}
                            </span>

                            {/* Connecting Line */}
                            {idx < steps.length - 1 && (
                              <div style={{
                                height: 3,
                                background: idx < currentStepIndex ? colorTheme : 'var(--border-color)',
                                flex: 1,
                                margin: '0 -4px',
                                zIndex: 1
                              }} />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Applied on: {new Date(app.createdAt).toLocaleDateString()}
                      </span>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '6px 14px', fontSize: '13px' }}
                        onClick={() => setSelectedApp(app)}
                      >
                        View Full AI Report
                      </button>
                    </div>
                  </div>
                );
              })}

              {applications.length === 0 && (
                <div style={{ textAlign: 'center', padding: '64px 32px', background: 'rgba(255,255,255,0.01)', borderRadius: 12, border: '1px dashed var(--border-color)' }}>
                  <p style={{ color: 'var(--text-secondary)' }}>You haven't submitted any job applications yet.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           CANDIDATE TAB: NOTIFICATIONS
           ---------------------------------------------------- */}
        {user.role === 'candidate' && activeTab === 'notifications' && (
          <div className="animate-fade-in" style={{ maxWidth: '800px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div>
                <h1>Inbox & Notifications</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Updates about your applications, scheduling, and portal events.</p>
              </div>
              {notifications.length > 0 && (
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: '13px', padding: '8px 14px' }}
                  onClick={handleMarkAllRead}
                >
                  Mark all as read
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {notifications.map((notif) => {
                let borderTheme = '1px solid var(--border-color)';
                let iconColor = 'var(--text-secondary)';
                if (notif.type === 'offer') {
                  borderTheme = '1px solid rgba(16, 185, 129, 0.4)';
                  iconColor = 'var(--color-emerald)';
                } else if (notif.type === 'rejection') {
                  borderTheme = '1px solid rgba(244, 63, 94, 0.4)';
                  iconColor = 'var(--color-rose)';
                } else if (notif.type.startsWith('interview')) {
                  borderTheme = '1px solid rgba(99, 102, 241, 0.4)';
                  iconColor = 'var(--color-indigo)';
                }

                return (
                  <div
                    key={notif.id}
                    className="glass-panel"
                    style={{
                      padding: 20,
                      border: borderTheme,
                      background: notif.read ? 'rgba(255, 255, 255, 0.01)' : 'rgba(99, 102, 241, 0.03)',
                      transition: 'all 0.2s ease',
                      position: 'relative'
                    }}
                  >
                    {!notif.read && (
                      <span style={{
                        position: 'absolute',
                        top: 20,
                        right: 20,
                        width: 8,
                        height: 8,
                        background: 'var(--color-rose)',
                        borderRadius: '50%'
                      }} />
                    )}
                    <div style={{ display: 'flex', gap: 14 }}>
                      <div style={{
                        marginTop: 2,
                        color: iconColor,
                        background: 'rgba(255, 255, 255, 0.04)',
                        padding: 8,
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: 36,
                        width: 36
                      }}>
                        <Bell size={18} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <h4 style={{ margin: 0, fontWeight: 600, fontSize: '15px' }}>{notif.title}</h4>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {new Date(notif.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: 6, lineHeight: 1.5 }}>
                          {notif.message}
                        </p>
                        {!notif.read && (
                          <button
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--color-indigo)',
                              fontSize: '12px',
                              fontWeight: 600,
                              padding: 0,
                              marginTop: 10,
                              cursor: 'pointer'
                            }}
                            onClick={async () => {
                              try {
                                await api.put(`/api/notifications/${notif.id}/read`, {});
                                setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
                                setUnreadCount(prev => Math.max(0, prev - 1));
                              } catch (e) {
                                // Silent fallback
                              }
                            }}
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {notifications.length === 0 && (
                <div className="glass-panel" style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <Bell size={32} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                  <p>All clean! You don't have any notifications at the moment.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           UNIFIED PROFILE & AVATAR TAB
           ---------------------------------------------------- */}
        {activeTab === 'profile' && (
          <div className="animate-fade-in" style={{ maxWidth: '800px', display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1>My Profile Details</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Manage your personal details, profile credentials, and customise your avatar.</p>
              </div>
              {!isEditingProfile && (
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setProfileName(user.name);
                    setProfilePhone(user.phone || '');
                    setProfileBio(user.bio || '');
                    setIsEditingProfile(true);
                  }}
                >
                  Edit Details
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>
              {/* Profile Details section */}
              {isEditingProfile ? (
                <form onSubmit={handleSaveProfile} className="glass-panel animate-fade-in" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <h3 style={{ marginBottom: 8 }}>Edit Profile Details</h3>

                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={profileName}
                      required
                      onChange={(e) => setProfileName(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Contact Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={profilePhone}
                      placeholder="e.g. +1 (555) 019-2834"
                      onChange={(e) => setProfilePhone(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Professional Biography</label>
                    <textarea
                      className="form-input"
                      rows={4}
                      value={profileBio}
                      placeholder="Write a brief professional description about yourself..."
                      onChange={(e) => setProfileBio(e.target.value)}
                      style={{ resize: 'vertical' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                    <button type="submit" className="btn btn-primary" disabled={isActionLoading}>
                      Save Changes
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setIsEditingProfile(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="glass-panel animate-fade-in" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)' }}
                      />
                    ) : (
                      <div style={{
                        background: 'linear-gradient(135deg, var(--color-indigo) 0%, var(--color-purple) 100%)',
                        width: 64,
                        height: 64,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '24px',
                        fontWeight: 700,
                        color: 'white'
                      }}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h2>{user.name}</h2>
                      <p style={{ color: 'var(--text-secondary)', marginTop: 4, textTransform: 'uppercase', fontSize: '12px', fontWeight: 600, letterSpacing: '0.05em' }}>
                        {user.role === 'admin' ? 'System Administrator' : user.role === 'hr' ? 'HR Recruiter' : 'Candidate Account'}
                      </p>
                    </div>
                  </div>

                  {user.bio && (
                    <div style={{ padding: '16px 20px', background: 'rgba(0,0,0,0.01)', borderRadius: 10, borderLeft: '3px solid var(--color-emerald)' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase' }}>Biography</span>
                      <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'var(--text-secondary)' }}>{user.bio}</p>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 24, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
                    <div>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Email Address</span>
                      <span style={{ fontWeight: 500 }}>{user.email}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Phone Number</span>
                      <span style={{ fontWeight: 500 }}>{user.phone || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Not provided</span>}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Account Registered</span>
                      <span style={{ fontWeight: 500 }}>{new Date(user.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Avatar management panel */}
              <div className="glass-panel" style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div>
                  <h3>Change Profile Avatar</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: 4 }}>Customise your representation on the platform by uploading a photo, choosing a seed, or generating one with AI.</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 32 }}>
                  {/* Option 1: Upload custom image */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, borderRight: '1px solid var(--border-color)', paddingRight: 32 }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Option 1: Upload Photo</span>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <label className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex', gap: 8 }}>
                        <span>📁</span> Upload Image File
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={handleAvatarUpload}
                          disabled={isActionLoading}
                        />
                      </label>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Max size: 5MB. Supports PNG, JPG, WEBP.</span>
                    </div>
                  </div>

                  {/* Option 2: AI Avatar Creator */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Option 2: Create AI Avatar</span>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. happy cat with coding glasses"
                        value={aiAvatarPrompt}
                        onChange={(e) => setAiAvatarPrompt(e.target.value)}
                        disabled={isGeneratingAvatar}
                      />

                      <div style={{ display: 'flex', gap: 8 }}>
                        <select
                          className="form-input"
                          style={{ flex: 1, padding: '10px' }}
                          value={aiAvatarStyle}
                          onChange={(e) => setAiAvatarStyle(e.target.value)}
                          disabled={isGeneratingAvatar}
                        >
                          <option value="adventurer">Adventurers (Vector)</option>
                          <option value="robo">Robots (Tech)</option>
                          <option value="pixel-art">Pixel Art (Retro)</option>
                          <option value="initials">Text Initials (Clean)</option>
                        </select>

                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleGenerateAIAvatar(aiAvatarPrompt, aiAvatarStyle)}
                          disabled={isGeneratingAvatar || !aiAvatarPrompt.trim()}
                          style={{ whiteSpace: 'nowrap' }}
                        >
                          {isGeneratingAvatar ? 'Generating...' : 'AI Generate'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Option 3: Quick Presets */}
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 20 }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 12 }}>
                    Option 3: Quick Illustrated Presets
                  </span>

                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    {[
                      { name: 'Spunky Bot', seed: 'spunky', style: 'robo' },
                      { name: 'Hacker Bot', seed: 'cyber', style: 'robo' },
                      { name: 'Developer', seed: 'webdev', style: 'adventurer' },
                      { name: 'Creative', seed: 'creative', style: 'adventurer' },
                      { name: 'Manager', seed: 'agile', style: 'adventurer' },
                      { name: 'Gamer', seed: 'gamer', style: 'pixel-art' },
                      { name: 'Nature', seed: 'nature', style: 'adventurer' },
                      { name: 'Space Explorer', seed: 'space', style: 'pixel-art' },
                    ].map((preset, idx) => {
                      const diceUrl = `https://api.dicebear.com/7.x/${preset.style === 'robo' ? 'bottts' : preset.style === 'pixel-art' ? 'pixel-art' : 'adventurer'}/svg?seed=${preset.seed}`;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleGenerateAIAvatar(preset.seed, preset.style)}
                          style={{
                            background: 'var(--bg-secondary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '12px',
                            padding: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 4,
                            width: '84px',
                            transition: 'all 0.2s',
                          }}
                          className="preset-avatar-btn"
                          title={`Select ${preset.name}`}
                        >
                          <img src={diceUrl} alt={preset.name} style={{ width: 36, height: 36, borderRadius: '6px' }} />
                          <span style={{ fontSize: '9px', fontWeight: 600, color: 'var(--text-muted)', textAlign: 'center', display: 'block', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', width: '100%' }}>
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Candidate-specific Skills inventory */}
            {user.role === 'candidate' && (
              <div className="glass-panel" style={{ padding: 32 }}>
                <h3 style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Award size={20} color="var(--color-indigo)" />
                  <span>AI-Parsed Skills Inventory</span>
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: 20 }}>
                  These skills are automatically parsed and cataloged from uploaded resume documents.
                </p>

                {user.skills && user.skills.length > 0 ? (
                  <div className="chip-group">
                    {user.skills.map((skill, i) => (
                      <span key={i} className="chip" style={{ padding: '8px 14px', fontSize: '13px', borderColor: 'rgba(47,92,67,0.18)' }}>
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '24px', background: 'rgba(0,0,0,0.01)', borderRadius: 12, border: '1px dashed var(--border-color)' }}>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No skills cataloged yet. Apply to a job and upload your resume to compile your inventory!</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------
           RECRUITER TAB: CANDIDATE DIRECTORY
           ---------------------------------------------------- */}
        {user.role === 'hr' && activeTab === 'recruiter-candidates' && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
              <div>
                <h1 style={{ marginBottom: 8 }}>Candidate Directory</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Browse all registered candidates, their skills, and application histories.</p>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search candidates…"
                  value={candidateSearchQuery}
                  onChange={(e) => setCandidateSearchQuery(e.target.value)}
                  style={{ width: 240, padding: '10px 16px' }}
                />
              </div>
            </div>

            {/* Summary bar */}
            <div className="metrics-grid" style={{ marginBottom: 32 }}>
              {[
                { label: 'Total Candidates', value: recruiterCandidates.length, color: 'var(--color-indigo)' },
                { label: 'With Applications', value: recruiterCandidates.filter((c: any) => c.applicationCount > 0).length, color: 'var(--color-emerald)' },
                { label: 'Avg Skills Listed', value: Math.round(recruiterCandidates.reduce((s: number, c: any) => s + (c.skills?.length || 0), 0) / (recruiterCandidates.length || 1)), color: 'var(--color-cyan)' },
                { label: 'Recently Active', value: recruiterCandidates.filter((c: any) => c.applicationCount > 0).length, color: 'var(--color-purple)' },
              ].map((m) => (
                <div key={m.label} className="metric-card glass-panel">
                  <div className="metric-header"><span>{m.label}</span></div>
                  <div className="metric-value" style={{ color: m.color }}>{m.value}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gap: 16 }}>
              {recruiterCandidates
                .filter((c: any) =>
                  !candidateSearchQuery ||
                  c.name?.toLowerCase().includes(candidateSearchQuery.toLowerCase()) ||
                  c.email?.toLowerCase().includes(candidateSearchQuery.toLowerCase()) ||
                  (c.skills || []).some((sk: string) => sk.toLowerCase().includes(candidateSearchQuery.toLowerCase()))
                )
                .map((candidate: any) => (
                  <div key={candidate.id} className="glass-panel" style={{ padding: '20px 24px', display: 'grid', gridTemplateColumns: '48px 1fr auto', gap: 20, alignItems: 'center' }}>
                    {/* Avatar */}
                    <div style={{
                      width: 48, height: 48, borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--color-indigo) 0%, var(--color-purple) 100%)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 18, fontWeight: 700, color: '#fff', flexShrink: 0
                    }}>
                      {candidate.name?.charAt(0) || '?'}
                    </div>

                    {/* Info */}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 6 }}>
                        <span style={{ fontWeight: 700, fontSize: '15px' }}>{candidate.name}</span>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{candidate.email}</span>
                        {candidate.applicationCount > 0 && (
                          <span className="status-badge status-interviewing" style={{ fontSize: '11px' }}>
                            {candidate.applicationCount} application{candidate.applicationCount !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <div className="chip-group" style={{ marginTop: 4 }}>
                        {(candidate.skills || []).slice(0, 8).map((sk: string, i: number) => (
                          <span key={i} className="chip" style={{ fontSize: '11px', padding: '3px 10px' }}>{sk}</span>
                        ))}
                        {(candidate.skills || []).length > 8 && (
                          <span className="chip" style={{ fontSize: '11px', padding: '3px 10px', color: 'var(--text-muted)' }}>
                            +{(candidate.skills || []).length - 8} more
                          </span>
                        )}
                        {(candidate.skills || []).length === 0 && (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No skills listed</span>
                        )}
                      </div>

                      {/* Application history chips */}
                      {candidate.recentApplications && candidate.recentApplications.length > 0 && (
                        <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {candidate.recentApplications.slice(0, 3).map((app: any, i: number) => (
                            <span key={i} style={{
                              fontSize: '11px', padding: '2px 8px', borderRadius: 6,
                              background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)',
                              border: '1px solid var(--border-color)'
                            }}>
                              {app.jobTitle} · <span className={`status-badge status-${(app.status || 'applied').toLowerCase()}`} style={{ fontSize: '10px', padding: '1px 6px' }}>{app.status}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right meta */}
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: 6 }}>Joined</div>
                      <div style={{ fontSize: '13px', fontWeight: 500 }}>
                        {candidate.createdAt ? new Date(candidate.createdAt).toLocaleDateString() : '—'}
                      </div>
                    </div>
                  </div>
                ))}
              {recruiterCandidates.length === 0 && (
                <div className="glass-panel" style={{ padding: 48, textAlign: 'center' }}>
                  <p style={{ color: 'var(--text-secondary)' }}>No candidates found. Data will appear once candidates register.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           RECRUITER TAB: ANALYTICS (Charts Dashboard)
           ---------------------------------------------------- */}
        {user.role === 'hr' && activeTab === 'recruiter-analytics' && (
          <div className="animate-fade-in">
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 36 }}>
              <div>
                <h1 style={{ marginBottom: 8 }}>Analytics</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Visual insights across your hiring pipeline, skills market, and interview performance.</p>
              </div>
              {hrStats && (
                <div style={{ display: 'flex', gap: 10 }}>
                  {[
                    { label: 'Total Apps', value: hrStats.totalApplicants, color: 'var(--color-indigo)' },
                    { label: 'Interviews', value: hrStats.scheduledInterviews, color: 'var(--color-purple)' },
                    { label: 'Avg Score', value: `${hrStats.avgScore}%`, color: 'var(--color-emerald)' },
                  ].map(m => (
                    <div key={m.label} style={{
                      padding: '10px 18px', borderRadius: 12,
                      background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)',
                      textAlign: 'center', minWidth: 80
                    }}>
                      <div style={{ fontSize: '18px', fontWeight: 700, color: m.color }}>{m.value}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 2 }}>{m.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!chartsData ? (
              /* Loading skeleton */
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="glass-panel" style={{ padding: 28, height: 280 }}>
                    <div style={{ width: 140, height: 18, background: 'rgba(255,255,255,0.06)', borderRadius: 6, marginBottom: 24 }} />
                    <div style={{ width: '100%', height: 200, background: 'rgba(255,255,255,0.03)', borderRadius: 8 }} />
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

                {/* Row 1: Applications per Month + Hiring Rate */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

                  {/* Chart 1: Applications per Month — Vertical Bar Chart */}
                  <div className="glass-panel" style={{ padding: 28 }}>
                    <h3 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 18 }}>📊</span> Applications per Month
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: 24 }}>Total submissions across last 6 months</p>
                    {(() => {
                      const data: { month: string; count: number }[] = chartsData.applicationsPerMonth || [];
                      const maxVal = Math.max(...data.map((d: any) => d.count), 1);
                      const chartH = 180;
                      const barW = 32;
                      const gap = 16;
                      const totalW = data.length * (barW + gap) - gap;
                      return (
                        <div style={{ overflowX: 'auto' }}>
                          <svg width="100%" viewBox={`0 0 ${totalW + 40} ${chartH + 48}`} style={{ display: 'block' }}>
                            {/* Y-axis gridlines */}
                            {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => (
                              <g key={i}>
                                <line x1="32" y1={chartH - pct * chartH} x2={totalW + 40} y2={chartH - pct * chartH}
                                  stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                                <text x="0" y={chartH - pct * chartH + 4} fill="rgba(255,255,255,0.3)" fontSize="9" textAnchor="start">
                                  {Math.round(pct * maxVal)}
                                </text>
                              </g>
                            ))}
                            {/* Bars */}
                            {data.map((d: any, i: number) => {
                              const barH = maxVal > 0 ? (d.count / maxVal) * chartH : 0;
                              const x = 32 + i * (barW + gap);
                              return (
                                <g key={i}>
                                  {/* Bar background */}
                                  <rect x={x} y={0} width={barW} height={chartH} rx="4"
                                    fill="rgba(255,255,255,0.03)" />
                                  {/* Bar fill with gradient */}
                                  <defs>
                                    <linearGradient id={`bar-grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor="#6366f1" stopOpacity="0.9" />
                                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.6" />
                                    </linearGradient>
                                  </defs>
                                  <rect x={x} y={chartH - barH} width={barW} height={barH} rx="4"
                                    fill={`url(#bar-grad-${i})`} />
                                  {/* Value on top */}
                                  {d.count > 0 && (
                                    <text x={x + barW / 2} y={chartH - barH - 6} fill="rgba(255,255,255,0.8)"
                                      fontSize="10" textAnchor="middle" fontWeight="600">{d.count}</text>
                                  )}
                                  {/* Month label */}
                                  <text x={x + barW / 2} y={chartH + 18} fill="rgba(255,255,255,0.4)"
                                    fontSize="10" textAnchor="middle">{d.month}</text>
                                </g>
                              );
                            })}
                          </svg>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Chart 2: Hiring Rate — Area / Line Chart */}
                  <div className="glass-panel" style={{ padding: 28 }}>
                    <h3 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 18 }}>📈</span> Hiring Rate
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: 24 }}>Offer-to-application ratio % per month</p>
                    {(() => {
                      const data: { month: string; rate: number; applications: number; offers: number }[] = chartsData.hiringRate || [];
                      const maxRate = Math.max(...data.map((d: any) => d.rate), 10);
                      const W = 400; const H = 180; const padX = 36; const padY = 0;
                      const pts = data.map((d: any, i: number) => ({
                        x: padX + (i / Math.max(data.length - 1, 1)) * (W - padX),
                        y: H - padY - (d.rate / maxRate) * (H - padY),
                        d
                      }));
                      const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
                      const areaPath = pts.length > 0
                        ? `M${pts[0].x},${H} ` + pts.map(p => `L${p.x},${p.y}`).join(' ') + ` L${pts[pts.length - 1].x},${H} Z`
                        : '';
                      return (
                        <svg width="100%" viewBox={`0 0 ${W} ${H + 36}`} style={{ display: 'block' }}>
                          <defs>
                            <linearGradient id="area-grad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                              <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                            </linearGradient>
                          </defs>
                          {/* Grid */}
                          {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => (
                            <g key={i}>
                              <line x1={padX} y1={H - pct * (H - padY)} x2={W} y2={H - pct * (H - padY)}
                                stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                              <text x="0" y={H - pct * (H - padY) + 4} fill="rgba(255,255,255,0.3)" fontSize="9">
                                {Math.round(pct * maxRate)}%
                              </text>
                            </g>
                          ))}
                          {/* Area fill */}
                          {areaPath && <path d={areaPath} fill="url(#area-grad)" />}
                          {/* Line */}
                          {polyline && <polyline points={polyline} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
                          {/* Dots + labels */}
                          {pts.map((p, i) => (
                            <g key={i}>
                              <circle cx={p.x} cy={p.y} r="4" fill="#10b981" stroke="rgba(0,0,0,0.5)" strokeWidth="2" />
                              <text x={p.x} y={p.y - 8} fill="rgba(255,255,255,0.7)" fontSize="9" textAnchor="middle" fontWeight="600">
                                {p.d.rate}%
                              </text>
                              <text x={p.x} y={H + 18} fill="rgba(255,255,255,0.4)" fontSize="9" textAnchor="middle">{p.d.month}</text>
                            </g>
                          ))}
                        </svg>
                      );
                    })()}
                  </div>
                </div>

                {/* Row 2: Top Skills + Top Companies */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

                  {/* Chart 3: Top Skills — Horizontal Bar Chart */}
                  <div className="glass-panel" style={{ padding: 28 }}>
                    <h3 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 18 }}>🧠</span> Top Skills
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: 20 }}>Most common skills across all candidate profiles</p>
                    {(() => {
                      const data: { skill: string; count: number }[] = chartsData.topSkills || [];
                      const maxVal = Math.max(...data.map((d: any) => d.count), 1);
                      const colors = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#14b8a6', '#f97316', '#a78bfa', '#34d399'];
                      if (data.length === 0) return <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)', fontSize: '13px' }}>No skill data yet. Candidates need to submit applications.</div>;
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {data.map((d: any, i: number) => {
                            const pct = (d.count / maxVal) * 100;
                            return (
                              <div key={i}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '13px' }}>
                                  <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{d.skill}</span>
                                  <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{d.count}</span>
                                </div>
                                <div style={{ height: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 4, overflow: 'hidden' }}>
                                  <div style={{
                                    width: `${pct}%`, height: '100%', borderRadius: 4,
                                    background: colors[i % colors.length],
                                    transition: 'width 0.8s ease', opacity: 0.85
                                  }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Chart 4: Top Companies — Horizontal Bar Chart */}
                  <div className="glass-panel" style={{ padding: 28 }}>
                    <h3 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 18 }}>🏢</span> Top Companies
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: 20 }}>Companies receiving the most applications</p>
                    {(() => {
                      const data: { company: string; count: number }[] = chartsData.topCompanies || [];
                      const maxVal = Math.max(...data.map((d: any) => d.count), 1);
                      const colors = ['#06b6d4', '#10b981', '#6366f1', '#f59e0b', '#8b5cf6', '#ec4899', '#f97316', '#14b8a6'];
                      if (data.length === 0) return <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)', fontSize: '13px' }}>No company data yet.</div>;
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {data.map((d: any, i: number) => {
                            const pct = (d.count / maxVal) * 100;
                            return (
                              <div key={i}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '13px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{
                                      width: 20, height: 20, borderRadius: 4,
                                      background: colors[i % colors.length], opacity: 0.8,
                                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                                      fontSize: '10px', fontWeight: 700, color: '#fff', flexShrink: 0
                                    }}>{(d.company || 'U').charAt(0)}</div>
                                    <span style={{ fontWeight: 500 }}>{d.company}</span>
                                  </div>
                                  <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{d.count}</span>
                                </div>
                                <div style={{ height: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 4, overflow: 'hidden' }}>
                                  <div style={{
                                    width: `${pct}%`, height: '100%', borderRadius: 4,
                                    background: colors[i % colors.length],
                                    transition: 'width 0.8s ease', opacity: 0.85
                                  }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Row 3: Most Applied Jobs + Interview Ratio */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 24 }}>

                  {/* Chart 5: Most Applied Jobs — Horizontal Bar + rank */}
                  <div className="glass-panel" style={{ padding: 28 }}>
                    <h3 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 18 }}>💼</span> Most Applied Jobs
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: 20 }}>Top job postings by application volume</p>
                    {(() => {
                      const data: { title: string; count: number }[] = chartsData.mostAppliedJobs || [];
                      const maxVal = Math.max(...data.map((d: any) => d.count), 1);
                      const medals = ['🥇', '🥈', '🥉'];
                      if (data.length === 0) return <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)', fontSize: '13px' }}>No application data yet.</div>;
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {data.map((d: any, i: number) => {
                            const pct = (d.count / maxVal) * 100;
                            return (
                              <div key={i}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: '13px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                    <span style={{ fontSize: i < 3 ? 16 : 12, flexShrink: 0 }}>{i < 3 ? medals[i] : `#${i + 1}`}</span>
                                    <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.title}</span>
                                  </div>
                                  <span style={{
                                    flexShrink: 0, marginLeft: 8, fontSize: '12px', fontWeight: 700,
                                    color: i === 0 ? 'var(--color-emerald)' : 'var(--text-secondary)'
                                  }}>{d.count}</span>
                                </div>
                                <div style={{ height: 6, background: 'rgba(255,255,255,0.05)', borderRadius: 3, overflow: 'hidden' }}>
                                  <div style={{
                                    width: `${pct}%`, height: '100%', borderRadius: 3,
                                    background: i === 0 ? 'var(--color-emerald)' : i === 1 ? 'var(--color-indigo)' : i === 2 ? 'var(--color-purple)' : 'rgba(255,255,255,0.15)',
                                    transition: 'width 0.8s ease'
                                  }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Chart 6: Interview Ratio — Donut + Breakdown */}
                  <div className="glass-panel" style={{ padding: 28 }}>
                    <h3 style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 18 }}>🎯</span> Interview Ratio
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: 20 }}>Applications to interview conversion funnel</p>
                    {(() => {
                      const ir = chartsData.interviewRatio;
                      if (!ir) return null;
                      // Donut chart
                      const size = 120; const cx = size / 2; const cy = size / 2; const r = 46; const stroke = 14;
                      const segments = ir.breakdown.filter((s: any) => s.value > 0);
                      const totalVal = segments.reduce((sum: number, s: any) => sum + s.value, 0) || 1;
                      const colorMap: Record<string, string> = {
                        indigo: '#6366f1', emerald: '#10b981', cyan: '#06b6d4',
                        rose: '#f43f5e', purple: '#8b5cf6', amber: '#f59e0b'
                      };
                      const circumference = 2 * Math.PI * r;
                      let offset = 0;
                      const donutSegments = segments.map((s: any) => {
                        const dashLen = (s.value / totalVal) * circumference;
                        const seg = { s, dashLen, offset };
                        offset += dashLen;
                        return seg;
                      });
                      return (
                        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                          {/* Donut */}
                          <div style={{ flexShrink: 0 }}>
                            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                              <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={stroke} />
                              {donutSegments.map(({ s, dashLen, offset: off }: { s: any; dashLen: number; offset: number }, i: number) => (
                                <circle key={i} cx={cx} cy={cy} r={r} fill="none"
                                  stroke={colorMap[s.color] || '#6366f1'} strokeWidth={stroke}
                                  strokeDasharray={`${dashLen} ${circumference - dashLen}`}
                                  strokeDashoffset={-off + circumference * 0.25}
                                  strokeLinecap="butt"
                                />
                              ))}
                              <text x={cx} y={cy - 4} fill="white" fontSize="16" fontWeight="700" textAnchor="middle">
                                {ir.interviewRate}%
                              </text>
                              <text x={cx} y={cy + 14} fill="rgba(255,255,255,0.4)" fontSize="8" textAnchor="middle">
                                Interview Rate
                              </text>
                            </svg>
                          </div>
                          {/* Legend */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                            {ir.breakdown.map((s: any, i: number) => (
                              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: colorMap[s.color] || '#6366f1', flexShrink: 0 }} />
                                  <span style={{ color: 'var(--text-secondary)' }}>{s.label}</span>
                                </div>
                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.value}</span>
                              </div>
                            ))}
                            <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border-color)', fontSize: '11px', color: 'var(--text-muted)' }}>
                              {ir.totalApplications} total · {ir.offerRate}% offer rate
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

              </div>
            )}
          </div>
        )}

        {/* ----------------------------------------------------
           ADMIN TAB: JOBS MANAGEMENT

           ---------------------------------------------------- */}
        {user.role === 'admin' && activeTab === 'admin-jobs' && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
              <div>
                <h1 style={{ marginBottom: 8 }}>Jobs Management</h1>
                <p style={{ color: 'var(--text-secondary)' }}>System-wide job listing oversight — edit status, filter roles, or remove stale postings.</p>
              </div>
              <input
                type="text"
                className="form-input"
                placeholder="Search jobs…"
                value={jobSearchQuery}
                onChange={(e) => setJobSearchQuery(e.target.value)}
                style={{ width: 240, padding: '10px 16px' }}
              />
            </div>

            {/* Summary cards */}
            <div className="metrics-grid" style={{ marginBottom: 32 }}>
              {[
                { label: 'Total Listings', value: adminJobs.length, color: 'var(--color-indigo)' },
                { label: 'Open Positions', value: adminJobs.filter((j: any) => j.status === 'open' || !j.status).length, color: 'var(--color-emerald)' },
                { label: 'Closed / Archived', value: adminJobs.filter((j: any) => j.status === 'closed').length, color: 'var(--color-rose)' },
                { label: 'Companies', value: [...new Set(adminJobs.map((j: any) => j.company))].length, color: 'var(--color-cyan)' },
              ].map((m) => (
                <div key={m.label} className="metric-card glass-panel">
                  <div className="metric-header"><span>{m.label}</span></div>
                  <div className="metric-value" style={{ color: m.color }}>{m.value}</div>
                </div>
              ))}
            </div>

            <div className="glass-panel">
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Job Title</th>
                      <th>Company</th>
                      <th>Location</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Posted</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminJobs
                      .filter((j: any) =>
                        !jobSearchQuery ||
                        j.title?.toLowerCase().includes(jobSearchQuery.toLowerCase()) ||
                        j.company?.toLowerCase().includes(jobSearchQuery.toLowerCase()) ||
                        j.location?.toLowerCase().includes(jobSearchQuery.toLowerCase())
                      )
                      .map((job: any) => (
                        <tr key={job.id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{job.title}</div>
                            {job.salary && <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 2 }}>{job.salary}</div>}
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div style={{
                                width: 28, height: 28, borderRadius: 6,
                                background: 'linear-gradient(135deg, var(--color-indigo) 0%, var(--color-purple) 100%)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0
                              }}>
                                {(job.company || 'U').charAt(0)}
                              </div>
                              {job.company || 'Unknown'}
                            </div>
                          </td>
                          <td style={{ color: 'var(--text-secondary)' }}>{job.location || '—'}</td>
                          <td>
                            <span className="chip" style={{ fontSize: '11px', padding: '3px 10px' }}>
                              {job.type || 'Full-time'}
                            </span>
                          </td>
                          <td>
                            <span className={`status-badge ${job.status === 'closed' ? 'status-rejected' : 'status-offered'}`}>
                              {job.status === 'closed' ? 'Closed' : 'Open'}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                            {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : '—'}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                              <button
                                className="btn btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '12px' }}
                                onClick={async () => {
                                  try {
                                    const newStatus = job.status === 'closed' ? 'open' : 'closed';
                                    await api.put(`/api/admin/jobs/${job.id}`, { status: newStatus });
                                    setAdminJobs(prev => prev.map((j: any) => j.id === job.id ? { ...j, status: newStatus } : j));
                                    showToast(`Job marked as ${newStatus}.`, 'success');
                                  } catch {
                                    showToast('Failed to update job status.', 'error');
                                  }
                                }}
                              >
                                {job.status === 'closed' ? 'Reopen' : 'Close'}
                              </button>
                              <button
                                className="btn"
                                style={{ padding: '6px 12px', fontSize: '12px', background: 'rgba(244,63,94,0.08)', color: 'var(--color-rose)', border: '1px solid rgba(244,63,94,0.2)' }}
                                onClick={async () => {
                                  if (!confirm(`Delete "${job.title}"? This cannot be undone.`)) return;
                                  try {
                                    await api.delete(`/api/admin/jobs/${job.id}`);
                                    setAdminJobs(prev => prev.filter((j: any) => j.id !== job.id));
                                    showToast('Job deleted.', 'success');
                                  } catch {
                                    showToast('Failed to delete job.', 'error');
                                  }
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    {adminJobs.length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                          No job listings found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ----------------------------------------------------
           ADMIN TAB: REVENUE & BILLING
           ---------------------------------------------------- */}
        {user.role === 'admin' && activeTab === 'admin-revenue' && adminRevenue && (
          <div className="animate-fade-in">
            <div style={{ marginBottom: 32 }}>
              <h1 style={{ marginBottom: 8 }}>Revenue & Billing</h1>
              <p style={{ color: 'var(--text-secondary)' }}>Platform financial KPIs, subscription tiers, and recent transactions.</p>
            </div>

            {/* Top KPI cards */}
            <div className="metrics-grid" style={{ marginBottom: 36 }}>
              {[
                { label: 'Monthly Recurring Revenue', value: `$${(adminRevenue.mrr || 0).toLocaleString()}`, color: 'var(--color-emerald)', icon: '💰', sub: `+${adminRevenue.mrrGrowth || 0}% vs last month` },
                { label: 'Annual Run Rate', value: `$${(adminRevenue.arr || 0).toLocaleString()}`, color: 'var(--color-indigo)', icon: '📈', sub: 'Projected ARR' },
                { label: 'Active Subscriptions', value: adminRevenue.activeSubscriptions || 0, color: 'var(--color-cyan)', icon: '🔄', sub: 'Paying companies' },
                { label: 'Avg Revenue / Company', value: `$${(adminRevenue.avgRevenuePerCompany || 0).toLocaleString()}`, color: 'var(--color-purple)', icon: '🏢', sub: 'Per account' },
              ].map((m) => (
                <div key={m.label} className="metric-card glass-panel">
                  <div className="metric-header">
                    <span>{m.label}</span>
                    <span style={{ fontSize: 22 }}>{m.icon}</span>
                  </div>
                  <div className="metric-value" style={{ color: m.color }}>{m.value}</div>
                  <div style={{ fontSize: '12px', color: 'var(--color-emerald)', marginTop: 4 }}>{m.sub}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, marginBottom: 28 }}>
              {/* Plan breakdown */}
              <div className="glass-panel" style={{ padding: 28 }}>
                <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>🗂️</span> Subscription Plan Breakdown
                </h3>
                {adminRevenue.planBreakdown ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {Object.entries(adminRevenue.planBreakdown).map(([plan, data]: [string, any]) => {
                      const total = Object.values(adminRevenue.planBreakdown as Record<string, any>).reduce((s: number, d: any) => s + (d.count || 0), 0) || 1;
                      const pct = Math.round(((data.count || 0) / total) * 100);
                      const planColors: Record<string, string> = { Starter: 'var(--color-cyan)', Growth: 'var(--color-indigo)', Enterprise: 'var(--color-purple)' };
                      const color = planColors[plan] || 'var(--color-indigo)';
                      return (
                        <div key={plan}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '14px' }}>
                            <div>
                              <span style={{ fontWeight: 600 }}>{plan}</span>
                              <span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>· {data.count || 0} companies</span>
                            </div>
                            <span style={{ color: 'var(--color-emerald)', fontWeight: 600 }}>${(data.revenue || 0).toLocaleString()}/mo</span>
                          </div>
                          <div style={{ width: '100%', height: 10, background: 'rgba(255,255,255,0.05)', borderRadius: 5, overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 5, transition: 'width 0.6s ease' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-secondary)' }}>No plan data available.</p>
                )}
              </div>

              {/* Monthly trend */}
              <div className="glass-panel" style={{ padding: 28 }}>
                <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>📉</span> Monthly Revenue Trend
                </h3>
                {adminRevenue.monthlyTrend ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                    {(adminRevenue.monthlyTrend as any[]).slice(-6).map((entry: any, idx: number, arr: any[]) => {
                      const maxRev = Math.max(...arr.map((e: any) => e.revenue || 0)) || 1;
                      const barPct = Math.round(((entry.revenue || 0) / maxRev) * 100);
                      const prev = idx > 0 ? arr[idx - 1].revenue : entry.revenue;
                      const change = prev > 0 ? ((entry.revenue - prev) / prev * 100).toFixed(1) : '0.0';
                      const isUp = parseFloat(change) >= 0;
                      return (
                        <div key={entry.month} style={{
                          display: 'grid', gridTemplateColumns: '80px 1fr 80px 60px',
                          alignItems: 'center', gap: 12, padding: '10px 0',
                          borderBottom: idx < arr.length - 1 ? '1px solid var(--border-color)' : 'none'
                        }}>
                          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{entry.month}</span>
                          <div style={{ height: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{ width: `${barPct}%`, height: '100%', background: 'var(--color-indigo)', borderRadius: 4, transition: 'width 0.6s ease' }} />
                          </div>
                          <span style={{ fontSize: '13px', fontWeight: 600, textAlign: 'right' }}>${(entry.revenue || 0).toLocaleString()}</span>
                          <span style={{ fontSize: '12px', color: isUp ? 'var(--color-emerald)' : 'var(--color-rose)', textAlign: 'right' }}>
                            {isUp ? '↑' : '↓'}{Math.abs(parseFloat(change))}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-secondary)' }}>No monthly trend data available.</p>
                )}
              </div>
            </div>

            {/* Recent transactions */}
            <div className="glass-panel" style={{ padding: 28 }}>
              <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🧾</span> Recent Transactions
              </h3>
              {adminRevenue.recentTransactions && adminRevenue.recentTransactions.length > 0 ? (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Company</th>
                        <th>Plan</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(adminRevenue.recentTransactions as any[]).map((tx: any) => (
                        <tr key={tx.id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{tx.company}</div>
                            {tx.email && <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 2 }}>{tx.email}</div>}
                          </td>
                          <td>
                            <span className="chip" style={{ fontSize: '11px', padding: '3px 10px' }}>{tx.plan}</span>
                          </td>
                          <td style={{ fontWeight: 700, color: 'var(--color-emerald)' }}>${(tx.amount || 0).toLocaleString()}</td>
                          <td>
                            <span className={`status-badge ${tx.status === 'paid' ? 'status-offered' : tx.status === 'pending' ? 'status-applied' : 'status-rejected'}`}>
                              {tx.status}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                            {tx.date ? new Date(tx.date).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-secondary)' }}>No transactions recorded yet.</div>
              )}
            </div>
          </div>
        )}

      </main>


      {/* ----------------------------------------------------
         MODAL: CANDIDATE DETAILED REPORT (HR / CANDIDATE)
         ---------------------------------------------------- */}
      {selectedApp && (
        <div className="modal-overlay" onClick={() => setSelectedApp(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px' }}>
            <div className="modal-header">
              <div>
                <span className={`status-badge status-${selectedApp.status.toLowerCase()}`} style={{ marginBottom: 6 }}>
                  {selectedApp.status}
                </span>
                <h2>{selectedApp.candidateName}'s Application Report</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: 4 }}>Applied for: {selectedApp.jobTitle}</p>
              </div>
              <button className="btn btn-secondary" style={{ padding: 8 }} onClick={() => setSelectedApp(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              {/* Top Score Summary */}
              <div className="glass-panel" style={{
                padding: '24px',
                marginBottom: '24px',
                background: 'rgba(17, 24, 39, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 20
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Recommendation Model</span>
                    <span className="chip" style={{ fontSize: '10px' }}>GPT-4o Evaluation</span>
                  </div>
                  <h3 style={{
                    color: selectedApp.matchAnalysis?.recommendation === 'Highly Recommend' ? 'var(--color-emerald)' :
                      selectedApp.matchAnalysis?.recommendation === 'Recommend' ? 'var(--color-indigo)' :
                        selectedApp.matchAnalysis?.recommendation === 'Maybe' ? 'var(--color-amber)' : 'var(--color-rose)'
                  }}>
                    {selectedApp.matchAnalysis?.recommendation || 'Under Review'}
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: 6, lineHeight: '1.5' }}>
                    {selectedApp.matchAnalysis?.summary || 'The resume is undergoing background processing. Revisit shortly.'}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <div className={`score-badge ${getScoreClass(selectedApp.score)}`} style={{ width: 80, height: 80, fontSize: '24px' }}>
                    {selectedApp.score}%
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600 }}>AI Match Rating</span>
                </div>
              </div>

              {/* Skills Analysis */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
                <div className="glass-panel" style={{ padding: 20 }}>
                  <h4 style={{ marginBottom: 12, color: 'var(--color-emerald)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle size={16} /> Matching Skills
                  </h4>
                  <div className="chip-group">
                    {selectedApp.matchAnalysis?.matchingSkills.map((s, i) => (
                      <span key={i} className="chip chip-success">{s}</span>
                    )) || <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>None identified</span>}
                  </div>
                </div>

                <div className="glass-panel" style={{ padding: 20 }}>
                  <h4 style={{ marginBottom: 12, color: 'var(--color-rose)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ShieldAlert size={16} /> Missing Requirements
                  </h4>
                  <div className="chip-group">
                    {selectedApp.matchAnalysis?.missingSkills.map((s, i) => (
                      <span key={i} className="chip chip-error">{s}</span>
                    )) || <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>None identified</span>}
                  </div>
                </div>
              </div>

              {/* Parsed Profile Info details */}
              <div className="glass-panel" style={{ padding: 24, marginBottom: 24 }}>
                <h4 style={{ marginBottom: 16 }}>Parsed Resume Profile</h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: 'var(--text-muted)', marginBottom: 4 }}>
                        <Mail size={14} /> Email Address
                      </span>
                      <a href={`mailto:${selectedApp.parsedInfo?.email || selectedApp.candidateEmail}`} style={{ fontSize: '14px', fontWeight: 500 }}>
                        {selectedApp.parsedInfo?.email || selectedApp.candidateEmail}
                      </a>
                    </div>
                    <div>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: 'var(--text-muted)', marginBottom: 4 }}>
                        <Phone size={14} /> Phone Number
                      </span>
                      <span style={{ fontSize: '14px', fontWeight: 500 }}>
                        {selectedApp.parsedInfo?.phone || '+1 (555) 000-0000'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: 'var(--text-muted)', marginBottom: 8 }}>
                      <BookOpen size={14} /> Education History
                    </span>
                    <ul style={{ paddingLeft: 20, fontSize: '14px', color: 'var(--text-secondary)' }}>
                      {selectedApp.parsedInfo?.education?.map((edu, i) => (
                        <li key={i} style={{ marginBottom: 4 }}>{edu}</li>
                      )) || <li>No education parsed</li>}
                    </ul>
                  </div>

                  <div>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: 'var(--text-muted)', marginBottom: 8 }}>
                      <Briefcase size={14} /> Employment History
                    </span>
                    <ul style={{ paddingLeft: 20, fontSize: '14px', color: 'var(--text-secondary)' }}>
                      {selectedApp.parsedInfo?.experience?.map((exp, i) => (
                        <li key={i} style={{ marginBottom: 4 }}>{exp}</li>
                      )) || <li>No experience parsed</li>}
                    </ul>
                  </div>

                  <div>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: 'var(--text-muted)', marginBottom: 4 }}>
                      <FileCode size={14} /> Resume File Attachment
                    </span>
                    <a
                      href={selectedApp.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{ padding: '8px 14px', fontSize: '13px', display: 'inline-flex', marginTop: 6 }}
                    >
                      <FileText size={14} /> Download Original Document
                    </a>
                  </div>
                </div>
              </div>

              {/* Action Operations for HR */}
              {user.role === 'hr' && (
                <div className="glass-panel" style={{ padding: 24, border: '1px solid rgba(99,102,241,0.2)' }}>
                  <h4 style={{ marginBottom: 16 }}>Recruiter Workflow Actions</h4>

                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '200px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>Advance Pipeline Stage</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '8px 12px', fontSize: '13px', flex: 1 }}
                          onClick={() => handleUpdateStatus(selectedApp.id, 'Screening')}
                        >
                          Screening
                        </button>
                        <button
                          className={`btn ${selectedApp.status === 'Offered' ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ padding: '8px 12px', fontSize: '13px', flex: 1 }}
                          onClick={() => handleUpdateStatus(selectedApp.id, 'Offered')}
                        >
                          Offer
                        </button>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '8px 12px', fontSize: '13px' }}
                          onClick={() => handleUpdateStatus(selectedApp.id, 'Rejected')}
                        >
                          Reject
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '8px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: 6 }}
                        onClick={() => {
                          setShowEmailForm(!showEmailForm);
                          setEmailSubject(`Regarding your application for ${selectedApp.jobTitle}`);
                          setEmailBody(`Hi ${selectedApp.candidateName},\n\nThank you for applying to the ${selectedApp.jobTitle} position. We have reviewed your resume and wanted to reach out regarding the next steps...\n\nBest regards,\n${user.name}`);
                        }}
                      >
                        <Mail size={16} /> Contact Candidate
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '8px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: 6 }}
                        onClick={() => setShowScheduleModal(selectedApp)}
                      >
                        <Calendar size={16} /> Schedule Assessment
                      </button>
                    </div>
                  </div>

                  {showEmailForm && (
                    <form onSubmit={handleSendCustomEmail} className="animate-fade-in" style={{ marginTop: 20, paddingTop: 20, borderTop: '1px dashed var(--border-color)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <h4 style={{ margin: 0 }}>Send Custom Email</h4>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '12px' }}>Subject</label>
                        <input
                          type="text"
                          className="form-input"
                          style={{ padding: '8px 12px', fontSize: '13px' }}
                          value={emailSubject}
                          required
                          onChange={(e) => setEmailSubject(e.target.value)}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '12px' }}>Message Body</label>
                        <textarea
                          className="form-input"
                          rows={4}
                          style={{ padding: '8px 12px', fontSize: '13px', resize: 'vertical' }}
                          value={emailBody}
                          required
                          onChange={(e) => setEmailBody(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: 10 }}>
                        <button type="submit" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: '13px' }} disabled={isActionLoading}>
                          Send Email
                        </button>
                        <button type="button" className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '13px' }} onClick={() => setShowEmailForm(false)}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedApp(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
         MODAL: EDIT USER PROFILE (ADMIN ONLY)
         ---------------------------------------------------- */}
      {editingAdminUser && (
        <div className="modal-overlay" onClick={() => setEditingAdminUser(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2>Edit User Profile</h2>
              <button className="btn btn-secondary" style={{ padding: 8 }} onClick={() => setEditingAdminUser(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAdminUpdateUser}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editAdminName}
                    onChange={(e) => setEditAdminName(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={editAdminEmail}
                    onChange={(e) => setEditAdminEmail(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">User Role</label>
                  <select
                    className="form-input"
                    value={editAdminRole}
                    onChange={(e: any) => setEditAdminRole(e.target.value)}
                  >
                    <option value="candidate">Candidate</option>
                    <option value="hr">HR / Recruiter</option>
                    <option value="admin">System Admin</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editAdminPhone}
                    onChange={(e) => setEditAdminPhone(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Bio / Profile Info</label>
                  <textarea
                    className="form-input"
                    rows={4}
                    value={editAdminBio}
                    onChange={(e) => setEditAdminBio(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="submit" className="btn btn-primary" disabled={isActionLoading}>
                  {isActionLoading ? 'Saving...' : 'Save Changes'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingAdminUser(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
         MODAL: POST NEW JOB (HR ONLY)
         ---------------------------------------------------- */}
      {showJobModal && (
        <div className="modal-overlay" onClick={() => {
          setShowJobModal(false);
          setEditingJob(null);
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingJob ? 'Edit Job Opening' : 'Create New Job Opening'}</h2>
              <button className="btn btn-secondary" style={{ padding: 8 }} onClick={() => {
                setShowJobModal(false);
                setEditingJob(null);
              }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateJob}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Job Title</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Senior Frontend Engineer"
                      required
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Engineering"
                      required
                      value={jobDept}
                      onChange={(e) => setJobDept(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Work Location</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. San Francisco, CA"
                      required
                      value={jobLoc}
                      onChange={(e) => setJobLoc(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select
                      className="form-input"
                      value={jobType}
                      onChange={(e: any) => setJobType(e.target.value)}
                    >
                      <option value="Full-time">Full-time</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Contract">Contract</option>
                      <option value="Remote">Remote</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Salary Range</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. $130,000 - $160,000"
                    required
                    value={jobSalary}
                    onChange={(e) => setJobSalary(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Job Description</label>
                  <textarea
                    className="form-input"
                    rows={4}
                    placeholder="Describe the role, responsibilities, and team culture..."
                    required
                    value={jobDesc}
                    onChange={(e) => setJobDesc(e.target.value)}
                    style={{ resize: 'vertical' }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Candidate Requirements (One per line)</label>
                  <textarea
                    className="form-input"
                    rows={4}
                    placeholder="e.g. 5+ years React experience&#10;BS in Computer Science or equivalent&#10;Strong communication skills"
                    required
                    value={jobReqs}
                    onChange={(e) => setJobReqs(e.target.value)}
                    style={{ resize: 'vertical' }}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowJobModal(false);
                  setEditingJob(null);
                }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isActionLoading}>
                  {isActionLoading ? <Loader2 className="animate-spin" size={16} /> : (editingJob ? 'Save Changes' : 'Publish Role')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
         MODAL: CANDIDATE UPLOAD RESUME (APPLY NOW)
         ---------------------------------------------------- */}
      {showApplyModal && (
        <div className="modal-overlay" onClick={() => setShowApplyModal(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Apply for Job</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: 4 }}>Position: {showApplyModal.title} ({showApplyModal.department})</p>
              </div>
              <button className="btn btn-secondary" style={{ padding: 8 }} onClick={() => setShowApplyModal(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleApplySubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

                <div className="jd-detail-card">
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Salary Range</span>
                  <span style={{ fontWeight: 600, fontSize: '15px' }}>{showApplyModal.salary} ({showApplyModal.type})</span>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginTop: 12, marginBottom: 4 }}>Work Requirements</span>
                  <div className="chip-group" style={{ marginTop: 4 }}>
                    {showApplyModal.requirements.map((req, i) => (
                      <span key={i} className="chip">{req}</span>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label font-bold">Upload Your Resume (.PDF or .TXT)</label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      border: '2px dashed var(--border-color)',
                      borderRadius: '12px',
                      padding: '40px 20px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      background: 'rgba(255,255,255,0.02)',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--color-indigo)'}
                    onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      style={{ display: 'none' }}
                      accept=".pdf,.txt"
                      required
                      onChange={(e) => {
                        const files = e.target.files;
                        if (files && files.length > 0) {
                          setResumeFile(files[0]);
                        }
                      }}
                    />
                    <FileText size={40} color="var(--text-secondary)" style={{ margin: '0 auto 12px' }} />
                    {resumeFile ? (
                      <div>
                        <p style={{ fontWeight: 600, color: 'var(--color-indigo)' }}>{resumeFile.name}</p>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 4 }}>
                          {(resumeFile.size / (1024 * 1024)).toFixed(2)} MB • Click to change file
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p style={{ fontWeight: 500 }}>Select file or drag and drop here</p>
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 4 }}>Supported formats: PDF, TXT (Max 10MB)</p>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{
                  background: 'rgba(99,102,241,0.1)',
                  border: '1px solid rgba(99,102,241,0.2)',
                  borderRadius: '10px',
                  padding: '16px',
                  display: 'flex',
                  gap: 12,
                  fontSize: '13px',
                  lineHeight: '1.5',
                  color: 'var(--text-secondary)'
                }}>
                  <Award size={20} color="var(--color-indigo)" style={{ flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: 600, color: '#ffffff', display: 'block', marginBottom: 4 }}>Real-Time AI Resume Screening Enabled</span>
                    Our parser extracts your skills, work experience, and educational background instantly. A match score will be calculated comparing your profile with requirements.
                  </div>
                </div>

              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApplyModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isActionLoading || !resumeFile}>
                  {isActionLoading ? (
                    <>
                      <Loader2 className="animate-spin" size={16} /> Running AI Screener...
                    </>
                  ) : (
                    'Submit Application'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
         WIZARD: INTERVIEW SCHEDULING (HR ONLY) — 5-Step Flow
         ---------------------------------------------------- */}
      {showScheduleModal && (
        <div className="modal-overlay" onClick={closeScheduleWizard}>
          <div className="modal-content" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="modal-header">
              <h2 style={{ fontSize: '17px' }}>
                {scheduleStep === 5 ? 'Interview Confirmed' : 'Schedule Interview'}
              </h2>
              <button className="btn btn-secondary" style={{ padding: 8 }} onClick={closeScheduleWizard}>
                <X size={20} />
              </button>
            </div>

            {/* Wizard Stepper */}
            <div className="wizard-stepper">
              {[
                { icon: <UserIcon size={16} />, label: 'Candidate' },
                { icon: <Calendar size={16} />, label: 'Schedule' },
                { icon: <Link2 size={16} />, label: 'Meeting' },
                { icon: <Mail size={16} />, label: 'Email' },
                { icon: <CheckCircle size={16} />, label: 'Done' },
              ].map((step, idx) => {
                const stepNum = idx + 1;
                const isActive = scheduleStep === stepNum;
                const isCompleted = scheduleStep > stepNum;
                return (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', flex: idx < 4 ? 1 : 'unset' }}>
                    <div className={`wizard-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}>
                      <div className="wizard-step-circle">
                        {isCompleted ? <Check size={16} /> : step.icon}
                      </div>
                      <span className="wizard-step-label">{step.label}</span>
                    </div>
                    {idx < 4 && (
                      <div className={`wizard-step-connector ${isCompleted ? 'filled' : ''}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Step 1: Select Candidate */}
            {scheduleStep === 1 && (
              <div className="wizard-body" key="step1">
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: 20 }}>
                  Confirm the candidate you are scheduling an interview for.
                </p>

                <div className="wizard-candidate-card">
                  <div className="wizard-candidate-avatar">
                    {showScheduleModal.candidateName.charAt(0).toUpperCase()}
                  </div>
                  <div className="wizard-candidate-info">
                    <h3>{showScheduleModal.candidateName}</h3>
                    <div className="email">
                      <Mail size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                      {showScheduleModal.candidateEmail}
                    </div>
                    <div className="role-chip">
                      <Briefcase size={12} />
                      {showScheduleModal.jobTitle}
                    </div>
                  </div>
                </div>

                {/* Application info */}
                <div style={{ marginTop: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="glass-panel" style={{ padding: 16, textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Current Status</div>
                    <span className={`status-badge status-${showScheduleModal.status.toLowerCase()}`}>
                      {showScheduleModal.status}
                    </span>
                  </div>
                  <div className="glass-panel" style={{ padding: 16, textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>AI Score</div>
                    <span style={{ fontSize: 20, fontWeight: 700, color: showScheduleModal.score && showScheduleModal.score >= 70 ? 'var(--color-emerald)' : 'var(--text-primary)' }}>
                      {showScheduleModal.score !== null ? `${showScheduleModal.score}%` : '—'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Choose Date & Time */}
            {scheduleStep === 2 && (
              <div className="wizard-body" key="step2">
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: 20 }}>
                  Set the date, time, and assessment details for <strong>{showScheduleModal.candidateName}</strong>.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Interview Date</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={intDate}
                      onChange={(e) => setIntDate(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interview Time</label>
                    <input
                      type="time"
                      className="form-input"
                      required
                      value={intTime}
                      onChange={(e) => setIntTime(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div className="form-group">
                    <label className="form-label">Assign Interviewer</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. John Miller (Lead Engineer)"
                      required
                      value={intInterviewer}
                      onChange={(e) => setIntInterviewer(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assessment Type</label>
                    <select
                      className="form-input"
                      value={intType}
                      onChange={(e: any) => setIntType(e.target.value)}
                    >
                      <option value="Technical">Technical Interview</option>
                      <option value="Behavioral">Behavioral Evaluation</option>
                      <option value="System Design">System Design Review</option>
                      <option value="HR">HR Screen</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Generate Meeting Link */}
            {scheduleStep === 3 && (
              <div className="wizard-body" key="step3">
                {isGeneratingLink ? (
                  <div className="generating-animation">
                    <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(46,111,64,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Video size={24} color="var(--color-emerald)" />
                    </div>
                    <div className="generating-dots">
                      <span></span><span></span><span></span>
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)', marginBottom: 4 }}>Generating Meeting Link</div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Creating a secure video conference room...</div>
                    </div>
                  </div>
                ) : (
                  <>
                    <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: 16 }}>
                      A Google Meet link has been generated for this interview session.
                    </p>

                    <div className="meeting-link-card">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 4 }}>
                        <Video size={20} color="var(--color-emerald)" />
                        <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>Video Conference Ready</span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
                        This link will be included in the candidate's invitation email.
                      </div>

                      <div className="meeting-link-url">
                        <Link2 size={16} color="var(--color-indigo)" style={{ flexShrink: 0 }} />
                        <span>{scheduledInterviewResult?.meetingLink || 'https://meet.google.com/...'}</span>
                        <button
                          className={`copy-button ${linkCopied ? 'copied' : ''}`}
                          onClick={() => handleCopyLink(scheduledInterviewResult?.meetingLink || '')}
                        >
                          {linkCopied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
                        </button>
                      </div>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 12,
                      marginTop: 16
                    }}>
                      <div className="glass-panel" style={{ padding: 14, textAlign: 'center' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Date</div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{intDate}</div>
                      </div>
                      <div className="glass-panel" style={{ padding: 14, textAlign: 'center' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Time</div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{intTime}</div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Step 4: Email Preview */}
            {scheduleStep === 4 && (
              <div className="wizard-body" key="step4">
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: 16 }}>
                  The following email has been sent to the candidate.
                </p>

                <div className="email-preview-card">
                  <div className="email-preview-header">
                    <div className="email-preview-header-row">
                      <span className="label">To:</span>
                      <span className="value">{showScheduleModal.candidateEmail}</span>
                    </div>
                    <div className="email-preview-header-row">
                      <span className="label">Subject:</span>
                      <span className="value">Interview Scheduled: {showScheduleModal.jobTitle} — AI-Powered ATS</span>
                    </div>
                  </div>

                  <div className="email-preview-body">
                    <div className="greeting">Hi {showScheduleModal.candidateName},</div>
                    <p>We are excited to invite you for an interview for the <strong>{showScheduleModal.jobTitle}</strong> position.</p>

                    <div className="email-preview-detail-grid">
                      <span className="detail-label">📅 Date</span>
                      <span className="detail-value">{intDate}</span>
                      <span className="detail-label">🕐 Time</span>
                      <span className="detail-value">{intTime}</span>
                      <span className="detail-label">📋 Type</span>
                      <span className="detail-value">{intType} Interview</span>
                      <span className="detail-label">👤 Interviewer</span>
                      <span className="detail-value">{intInterviewer}</span>
                    </div>

                    <div className="email-preview-link">
                      <Video size={14} />
                      Join Meeting: {scheduledInterviewResult?.meetingLink || ''}
                    </div>

                    <p style={{ marginTop: 12 }}>Please join the video call link at the scheduled time.</p>
                    <p style={{ marginTop: 16, fontStyle: 'italic', color: 'var(--text-muted)' }}>
                      Best regards,<br />HR Team
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Step 5: Success Confirmation */}
            {scheduleStep === 5 && (
              <div className="wizard-body" key="step5">
                <div className="success-container">
                  <div className="success-icon">
                    <CheckCircle size={36} />
                  </div>
                  <div className="success-title">Interview Scheduled!</div>
                  <div className="success-subtitle">
                    The interview has been booked and {showScheduleModal.candidateName} has been notified via email and in-app notification.
                  </div>

                  <div className="success-summary">
                    <div className="success-summary-item">
                      <span className="item-label">Candidate</span>
                      <span className="item-value">{showScheduleModal.candidateName}</span>
                    </div>
                    <div className="success-summary-item">
                      <span className="item-label">Role</span>
                      <span className="item-value">{showScheduleModal.jobTitle}</span>
                    </div>
                    <div className="success-summary-item">
                      <span className="item-label">Date & Time</span>
                      <span className="item-value">{intDate} at {intTime}</span>
                    </div>
                    <div className="success-summary-item">
                      <span className="item-label">Type</span>
                      <span className="item-value">{intType}</span>
                    </div>
                    <div className="success-summary-item">
                      <span className="item-label">Interviewer</span>
                      <span className="item-value">{intInterviewer}</span>
                    </div>
                    <div className="success-summary-item">
                      <span className="item-label">Meeting Link</span>
                      <span className="item-value" style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--color-indigo)' }}>
                        {scheduledInterviewResult?.meetingLink || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Wizard Footer Navigation */}
            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                {scheduleStep === 1 && (
                  <button type="button" className="btn btn-secondary" onClick={closeScheduleWizard}>Cancel</button>
                )}
                {scheduleStep === 2 && (
                  <button type="button" className="btn btn-secondary" onClick={handleWizardBack}>
                    Back
                  </button>
                )}
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleWizardNext}
                disabled={isGeneratingLink}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {isGeneratingLink ? (
                  <><Loader2 className="animate-spin" size={16} /> Generating...</>
                ) : scheduleStep === 1 ? (
                  <>Continue <ArrowRight size={14} /></>
                ) : scheduleStep === 2 ? (
                  <>Generate Link <Link2 size={14} /></>
                ) : scheduleStep === 3 ? (
                  <>View Email <Mail size={14} /></>
                ) : scheduleStep === 4 ? (
                  <>Confirm <CheckCircle size={14} /></>
                ) : (
                  <>Done <Check size={14} /></>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
