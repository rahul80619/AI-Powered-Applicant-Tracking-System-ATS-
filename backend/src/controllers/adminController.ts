import { Response } from 'express';
import { DB } from '../db';
import { AuthenticatedRequest } from '../middleware/auth';

// GET /api/admin/users — Retrieve all system users (Manage Users & Companies)
export async function getAdminUsers(req: AuthenticatedRequest, res: Response) {
  try {
    const users = await DB.users.findAll();
    // Strip passwords before returning
    const safeUsers = users.map(u => {
      const { password, ...rest } = u as any;
      return rest;
    });
    res.json(safeUsers);
  } catch (error: any) {
    console.error('Get admin users error:', error);
    res.status(500).json({ error: 'Failed to retrieve users.' });
  }
}

// PUT /api/admin/users/:id — Update a user's details (admin control)
export async function updateAdminUser(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { name, email, role, phone, bio } = req.body;

    const user = await DB.users.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Check if updating email to another existing user's email
    if (email && email.toLowerCase() !== user.email.toLowerCase()) {
      const existing = await DB.users.findByEmail(email);
      if (existing) {
        return res.status(400).json({ error: 'A user with this email already exists.' });
      }
    }

    const updated = await DB.users.update(id, { name, email, role, phone, bio });
    if (updated) {
      const { password, ...safeUser } = updated as any;
      
      await DB.activities.create({
        userId: req.user!.id,
        userName: req.user!.name,
        action: 'USER_UPDATED_BY_ADMIN',
        details: `Updated details of user "${user.name}" (${user.email})`
      });

      return res.json(safeUser);
    }
    res.status(400).json({ error: 'Failed to update user.' });
  } catch (error: any) {
    console.error('Update admin user error:', error);
    res.status(500).json({ error: 'Failed to update user.' });
  }
}

// DELETE /api/admin/users/:id — Delete a user from the system
export async function deleteAdminUser(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;

    const user = await DB.users.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Prevent deleting self
    if (user.id === req.user!.id) {
      return res.status(400).json({ error: 'You cannot delete your own admin account.' });
    }

    const success = await DB.users.delete(id);
    if (success) {
      await DB.activities.create({
        userId: req.user!.id,
        userName: req.user!.name,
        action: 'USER_DELETED_BY_ADMIN',
        details: `Deleted user "${user.name}" (${user.email}, Role: ${user.role})`
      });

      return res.json({ message: 'User deleted successfully.' });
    }
    res.status(400).json({ error: 'Failed to delete user.' });
  } catch (error: any) {
    console.error('Delete admin user error:', error);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
}

// GET /api/admin/analytics — System-wide analytics dashboard statistics
export async function getAdminAnalytics(req: AuthenticatedRequest, res: Response) {
  try {
    const users = await DB.users.findAll();
    const jobs = await DB.jobs.findAll();
    const applications = await DB.applications.findAll();
    const interviews = await DB.interviews.findAll();

    const totalUsers = users.length;
    const totalCandidates = users.filter(u => u.role === 'candidate').length;
    const totalCompanies = users.filter(u => u.role === 'hr').length;
    const totalAdmins = users.filter(u => u.role === 'admin').length;

    const totalJobs = jobs.length;
    const openJobs = jobs.filter(j => j.status === 'Open').length;
    const closedJobs = jobs.filter(j => j.status === 'Closed').length;

    const totalApplications = applications.length;
    const pendingApps = applications.filter(a => a.status === 'Applied').length;
    const screeningApps = applications.filter(a => a.status === 'Screening').length;
    const interviewingApps = applications.filter(a => a.status === 'Interviewing').length;
    const offeredApps = applications.filter(a => a.status === 'Offered').length;
    const rejectedApps = applications.filter(a => a.status === 'Rejected').length;

    const totalInterviews = interviews.length;
    const scheduledInterviews = interviews.filter(i => i.status === 'Scheduled').length;
    const completedInterviews = interviews.filter(i => i.status === 'Completed').length;
    const cancelledInterviews = interviews.filter(i => i.status === 'Cancelled').length;

    const scores = applications.map(a => a.score).filter((s): s is number => s !== null);
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

    res.json({
      userStats: {
        totalUsers,
        candidates: totalCandidates,
        companies: totalCompanies,
        admins: totalAdmins
      },
      jobStats: {
        totalJobs,
        open: openJobs,
        closed: closedJobs
      },
      applicationStats: {
        totalApplications,
        pending: pendingApps,
        screening: screeningApps,
        interviewing: interviewingApps,
        offered: offeredApps,
        rejected: rejectedApps
      },
      interviewStats: {
        totalInterviews,
        scheduled: scheduledInterviews,
        completed: completedInterviews,
        cancelled: cancelledInterviews
      },
      avgScore
    });
  } catch (error: any) {
    console.error('Get admin analytics error:', error);
    res.status(500).json({ error: 'Failed to compute system analytics.' });
  }
}

// GET /api/admin/reports — Detailed structured system reports
export async function getAdminReports(req: AuthenticatedRequest, res: Response) {
  try {
    const users = await DB.users.findAll();
    const jobs = await DB.jobs.findAll();
    const applications = await DB.applications.findAll();

    // 1. Companies with job posting counts
    // Map of user names (companies) who posted jobs. Note: Job schema doesn't link company id directly,
    // but in real ATS it does. Here we can group jobs by department, or count postings.
    // Let's group jobs by department:
    const deptDistribution: Record<string, number> = {};
    jobs.forEach(j => {
      deptDistribution[j.department] = (deptDistribution[j.department] || 0) + 1;
    });

    // 2. Aggregate average score by department
    const deptScores: Record<string, { total: number; count: number }> = {};
    applications.forEach(app => {
      // Find the job to get its department
      const job = jobs.find(j => j.id === app.jobId);
      const dept = job ? job.department : 'General';
      if (app.score !== null) {
        if (!deptScores[dept]) {
          deptScores[dept] = { total: 0, count: 0 };
        }
        deptScores[dept].total += app.score;
        deptScores[dept].count += 1;
      }
    });

    const averageScoreByDept = Object.keys(deptScores).map(dept => ({
      department: dept,
      avgScore: Math.round(deptScores[dept].total / deptScores[dept].count),
      applicationsCount: deptScores[dept].count
    }));

    // 3. User registration timeline (mock grouped by role)
    const candidatesCount = users.filter(u => u.role === 'candidate').length;
    const recruitersCount = users.filter(u => u.role === 'hr').length;

    res.json({
      departmentJobs: Object.keys(deptDistribution).map(dept => ({
        department: dept,
        count: deptDistribution[dept]
      })),
      departmentPerformance: averageScoreByDept,
      userMetrics: {
        totalCandidates: candidatesCount,
        totalRecruiters: recruitersCount
      }
    });
  } catch (error: any) {
    console.error('Get admin reports error:', error);
    res.status(500).json({ error: 'Failed to generate admin reports.' });
  }
}

// GET /api/admin/activities — Retrieve all system audit activity logs
export async function getAdminActivities(req: AuthenticatedRequest, res: Response) {
  try {
    const activities = await DB.activities.findAll();
    res.json(activities);
  } catch (error: any) {
    console.error('Get admin activities error:', error);
    res.status(500).json({ error: 'Failed to retrieve system activity logs.' });
  }
}

// GET /api/admin/jobs — Retrieve all platform-wide job listings
export async function getAdminJobs(req: AuthenticatedRequest, res: Response) {
  try {
    const jobs = await DB.jobs.findAll();
    res.json(jobs);
  } catch (error: any) {
    console.error('Get admin jobs error:', error);
    res.status(500).json({ error: 'Failed to retrieve platform jobs.' });
  }
}

// PUT /api/admin/jobs/:id — Update a job listing from admin console
export async function updateAdminJob(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { title, department, location, type, salary, status, description, requirements } = req.body;
    
    const job = await DB.jobs.findById(id);
    if (!job) {
      return res.status(404).json({ error: 'Job listing not found.' });
    }

    const updated = await DB.jobs.update(id, {
      title,
      department,
      location,
      type,
      salary,
      status,
      description,
      requirements
    });

    if (updated) {
      await DB.activities.create({
        userId: req.user!.id,
        userName: req.user!.name,
        action: 'JOB_UPDATED_BY_ADMIN',
        details: `Admin updated details for job: "${job.title}" (${id})`
      });
      return res.json(updated);
    }
    res.status(400).json({ error: 'Failed to update job listing.' });
  } catch (error: any) {
    console.error('Update admin job error:', error);
    res.status(500).json({ error: 'Failed to update job listing.' });
  }
}

// DELETE /api/admin/jobs/:id — Delete a job listing platform-wide
export async function deleteAdminJob(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    
    const job = await DB.jobs.findById(id);
    if (!job) {
      return res.status(404).json({ error: 'Job listing not found.' });
    }

    const success = await DB.jobs.delete(id);
    if (success) {
      await DB.activities.create({
        userId: req.user!.id,
        userName: req.user!.name,
        action: 'JOB_DELETED_BY_ADMIN',
        details: `Admin deleted job listing: "${job.title}" (${id})`
      });
      return res.json({ message: 'Job listing deleted successfully.' });
    }
    res.status(400).json({ error: 'Failed to delete job listing.' });
  } catch (error: any) {
    console.error('Delete admin job error:', error);
    res.status(500).json({ error: 'Failed to delete job listing.' });
  }
}

// GET /api/admin/revenue — Retrieve simulated platform billing, subscriptions & MRR
export async function getAdminRevenue(req: AuthenticatedRequest, res: Response) {
  try {
    // Generate simulated billing metrics
    const billingStats = {
      totalRevenue: 142450,
      monthlyRecurringRevenue: 18400,
      activeSubscriptions: 48,
      avgInvoiceValue: 350,
      growthRate: 14.8 // percentage month over month
    };

    const revenueByMonth = [
      { month: 'Jan', revenue: 12500, subscriptions: 38 },
      { month: 'Feb', revenue: 14200, subscriptions: 40 },
      { month: 'Mar', revenue: 13800, subscriptions: 41 },
      { month: 'Apr', revenue: 16400, subscriptions: 44 },
      { month: 'May', revenue: 17900, subscriptions: 46 },
      { month: 'Jun', revenue: 18400, subscriptions: 48 }
    ];

    const revenueByTier = [
      { name: 'Standard Recruiter Plan', price: 99, count: 28, share: 20 },
      { name: 'Professional ATS Tier', price: 299, count: 14, share: 45 },
      { name: 'Enterprise Custom Tier', price: 999, count: 6, share: 35 }
    ];

    const recentTransactions = [
      { id: 'TXN-9082', companyName: 'Acme Corp', plan: 'Professional ATS Tier', amount: 299, status: 'Paid', date: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() },
      { id: 'TXN-9081', companyName: 'Starlight Tech', plan: 'Enterprise Custom Tier', amount: 999, status: 'Paid', date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() },
      { id: 'TXN-9080', companyName: 'Globex Foods', plan: 'Standard Recruiter Plan', amount: 99, status: 'Paid', date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
      { id: 'TXN-9079', companyName: 'Initech Systems', plan: 'Professional ATS Tier', amount: 299, status: 'Failed', date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
      { id: 'TXN-9078', companyName: 'Cyberdyne LLC', plan: 'Enterprise Custom Tier', amount: 999, status: 'Paid', date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
      { id: 'TXN-9077', companyName: 'Hooli Inc', plan: 'Professional ATS Tier', amount: 299, status: 'Paid', date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() }
    ];

    res.json({
      billingStats,
      revenueByMonth,
      revenueByTier,
      recentTransactions
    });
  } catch (error: any) {
    console.error('Get admin revenue error:', error);
    res.status(500).json({ error: 'Failed to retrieve revenue metrics.' });
  }
}

// GET /api/admin/candidates — Retrieve all candidates registry for recruiters & admins
export async function getCandidatesRegistry(req: AuthenticatedRequest, res: Response) {
  try {
    const users = await DB.users.findAll();
    const candidates = users.filter(u => u.role === 'candidate');
    
    // For each candidate, aggregate application histories
    const applications = await DB.applications.findAll();
    
    const registry = candidates.map(c => {
      const { password, ...safeCandidate } = c as any;
      const candidateApps = applications.filter(a => a.candidateId === c.id);
      return {
        ...safeCandidate,
        applicationsCount: candidateApps.length,
        applications: candidateApps.map(a => ({
          jobId: a.jobId,
          jobTitle: a.jobTitle,
          status: a.status,
          score: a.score,
          appliedDate: a.appliedDate
        }))
      };
    });

    res.json(registry);
  } catch (error: any) {
    console.error('Get candidates registry error:', error);
    res.status(500).json({ error: 'Failed to retrieve candidate registry.' });
  }
}
