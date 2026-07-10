import { Response } from 'express';
import { DB } from '../db';
import { cache } from '../config/redis';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getHRDashboardStats(req: AuthenticatedRequest, res: Response) {
  try {
    const cacheKey = 'hr_dashboard_analytics_stats';
    
    // Try to get from Redis cache
    const cachedStats = await cache.get(cacheKey);
    if (cachedStats) {
      console.log('⚡ Serving HR analytics from Redis cache.');
      return res.json(JSON.parse(cachedStats));
    }

    console.log('📊 Computing HR analytics from database...');
    // 1. Fetch all data
    const jobs = await DB.jobs.findAll();
    const applications = await DB.applications.findAll();
    const interviews = await DB.interviews.findAll();

    // 2. Aggregate stats
    const totalApplicants = applications.length;
    const openJobs = jobs.filter(j => j.status === 'Open').length;
    const scheduledInterviews = interviews.filter(i => i.status === 'Scheduled').length;

    // Calculate average AI match score
    const scores = applications.map(a => a.score).filter((s): s is number => s !== null);
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

    // Pipeline breakdown
    const pipeline = {
      Applied: 0,
      Screening: 0,
      Interviewing: 0,
      Offered: 0,
      Rejected: 0
    };

    applications.forEach(a => {
      if (a.status in pipeline) {
        pipeline[a.status as keyof typeof pipeline]++;
      }
    });

    // Score distribution (e.g., 90+, 70-90, 50-70, <50)
    const scoreDistribution = {
      excellent: scores.filter(s => s >= 85).length, // Highly Recommend
      good: scores.filter(s => s >= 70 && s < 85).length,      // Recommend
      average: scores.filter(s => s >= 50 && s < 70).length,   // Maybe
      poor: scores.filter(s => s < 50).length                 // Reject
    };

    // Recent applications with details
    const recentApplications = applications.slice(0, 5).map(a => ({
      id: a.id,
      candidateName: a.candidateName,
      candidateEmail: a.candidateEmail,
      jobTitle: a.jobTitle,
      score: a.score,
      status: a.status,
      createdAt: a.createdAt
    }));

    const stats = {
      totalApplicants,
      openJobs,
      scheduledInterviews,
      avgScore,
      pipeline,
      scoreDistribution,
      recentApplications
    };

    // Cache in Redis for 60 seconds
    await cache.set(cacheKey, JSON.stringify(stats), 60);

    res.json(stats);
  } catch (error: any) {
    console.error('Get HR stats error:', error);
    res.status(500).json({ error: 'Failed to compute dashboard statistics.' });
  }
}

export async function getActivityLogs(req: AuthenticatedRequest, res: Response) {
  try {
    const logs = await DB.activities.findAll();
    res.json(logs);
  } catch (error: any) {
    console.error('Get activity logs error:', error);
    res.status(500).json({ error: 'Failed to retrieve activity logs.' });
  }
}

// GET /api/analytics/charts — Compute all 6 chart datasets for the Analytics dashboard
export async function getAnalyticsCharts(req: AuthenticatedRequest, res: Response) {
  try {
    const applications = await DB.applications.findAll();
    const jobs = await DB.jobs.findAll();
    const interviews = await DB.interviews.findAll();
    const users = await DB.users.findAll();

    // ── 1. Applications per Month (last 6 months) ──────────────────────────────
    const now = new Date();
    const monthLabels: string[] = [];
    const appsByMonth: Record<string, number> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      monthLabels.push(key);
      appsByMonth[key] = 0;
    }
    applications.forEach(app => {
      const d = new Date(app.createdAt || app.appliedDate || '');
      if (isNaN(d.getTime())) return;
      const key = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      if (key in appsByMonth) appsByMonth[key]++;
    });
    const applicationsPerMonth = monthLabels.map(m => ({ month: m, count: appsByMonth[m] }));

    // ── 2. Hiring Rate (Offered / Total apps per month) ────────────────────────
    const offeredByMonth: Record<string, number> = {};
    monthLabels.forEach(m => { offeredByMonth[m] = 0; });
    applications.filter(a => a.status === 'Offered').forEach(app => {
      const d = new Date(app.createdAt || app.appliedDate || '');
      if (isNaN(d.getTime())) return;
      const key = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      if (key in offeredByMonth) offeredByMonth[key]++;
    });
    const hiringRate = monthLabels.map(m => ({
      month: m,
      rate: appsByMonth[m] > 0 ? Math.round((offeredByMonth[m] / appsByMonth[m]) * 100) : 0,
      applications: appsByMonth[m],
      offers: offeredByMonth[m]
    }));

    // ── 3. Top Skills (from candidate skills arrays) ───────────────────────────
    const skillCount: Record<string, number> = {};
    users.filter(u => u.role === 'candidate').forEach(u => {
      ((u as any).skills || []).forEach((sk: string) => {
        const key = sk.trim();
        if (key) skillCount[key] = (skillCount[key] || 0) + 1;
      });
    });
    // Also scan application extracted skills if available
    applications.forEach(app => {
      ((app as any).skills || []).forEach((sk: string) => {
        const key = sk.trim();
        if (key) skillCount[key] = (skillCount[key] || 0) + 1;
      });
    });
    const topSkills = Object.entries(skillCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([skill, count]) => ({ skill, count }));

    // ── 4. Top Companies (most applications by company/job) ────────────────────
    const companyCount: Record<string, number> = {};
    applications.forEach(app => {
      const job = jobs.find(j => j.id === (app as any).jobId);
      const company = (job as any)?.company || (app as any)?.company || 'Unknown';
      companyCount[company] = (companyCount[company] || 0) + 1;
    });
    const topCompanies = Object.entries(companyCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([company, count]) => ({ company, count }));

    // ── 5. Most Applied Jobs (top job postings by application volume) ──────────
    const jobAppCount: Record<string, { title: string; count: number }> = {};
    applications.forEach(app => {
      const jid = (app as any).jobId || 'unknown';
      const title = (app as any).jobTitle || 'Unknown Job';
      if (!jobAppCount[jid]) jobAppCount[jid] = { title, count: 0 };
      jobAppCount[jid].count++;
    });
    const mostAppliedJobs = Object.values(jobAppCount)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map(({ title, count }) => ({ title, count }));

    // ── 6. Interview Ratio (breakdown of interview outcomes) ───────────────────
    const totalApps = applications.length || 1;
    const totalInterviews = interviews.length;
    const scheduledInterviews = interviews.filter(i => i.status === 'Scheduled').length;
    const completedInterviews = interviews.filter(i => i.status === 'Completed').length;
    const cancelledInterviews = interviews.filter(i => i.status === 'Cancelled').length;
    const offeredApps = applications.filter(a => a.status === 'Offered').length;
    const rejectedApps = applications.filter(a => a.status === 'Rejected').length;
    const screeningApps = applications.filter(a => a.status === 'Screening').length;

    const interviewRatio = {
      totalApplications: applications.length,
      totalInterviews,
      interviewRate: Math.round((totalInterviews / totalApps) * 100),
      offerRate: Math.round((offeredApps / totalApps) * 100),
      rejectionRate: Math.round((rejectedApps / totalApps) * 100),
      breakdown: [
        { label: 'Reached Interview', value: totalInterviews, color: 'indigo' },
        { label: 'Completed', value: completedInterviews, color: 'emerald' },
        { label: 'Scheduled', value: scheduledInterviews, color: 'cyan' },
        { label: 'Cancelled', value: cancelledInterviews, color: 'rose' },
        { label: 'Offered', value: offeredApps, color: 'purple' },
        { label: 'Screening', value: screeningApps, color: 'amber' },
      ]
    };

    res.json({
      applicationsPerMonth,
      hiringRate,
      topSkills,
      topCompanies,
      mostAppliedJobs,
      interviewRatio
    });
  } catch (error: any) {
    console.error('Get analytics charts error:', error);
    res.status(500).json({ error: 'Failed to compute analytics charts.' });
  }
}
