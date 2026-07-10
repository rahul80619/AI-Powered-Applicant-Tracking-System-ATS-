import { Response } from 'express';
import { DB } from '../db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function createJob(req: AuthenticatedRequest, res: Response) {
  try {
    const { title, department, location, type, description, requirements, skills, salary, experience, companyId, deadline } = req.body;

    if (!title || !department || !location || !type || !description || !requirements || !salary) {
      return res.status(400).json({ error: 'Please fill all required fields.' });
    }

    const job = await DB.jobs.create({
      title,
      department,
      location,
      type,
      description,
      requirements: Array.isArray(requirements) ? requirements : requirements.split(',').map((s: string) => s.trim()),
      skills: skills ? (Array.isArray(skills) ? skills : skills.split(',').map((s: string) => s.trim())) : [],
      salary,
      experience: experience || '',
      companyId: companyId || '',
      createdBy: req.user!.id,
      deadline: deadline || '',
      status: 'Open'
    });

    // Log Activity
    await DB.activities.create({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'JOB_CREATE',
      details: `Created job posting: "${title}"`
    });

    res.status(201).json(job);
  } catch (error: any) {
    console.error('Create job error:', error);
    res.status(500).json({ error: 'Failed to create job posting.' });
  }
}

export async function getAllJobs(req: AuthenticatedRequest, res: Response) {
  try {
    const jobs = await DB.jobs.findAll();
    // Candidates should only see open jobs
    if (req.user?.role === 'candidate') {
      return res.json(jobs.filter(j => j.status === 'Open'));
    }
    res.json(jobs);
  } catch (error: any) {
    console.error('Get jobs error:', error);
    res.status(500).json({ error: 'Failed to fetch job postings.' });
  }
}

export async function getJobById(req: AuthenticatedRequest, res: Response) {
  try {
    const job = await DB.jobs.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job posting not found.' });
    }
    res.json(job);
  } catch (error: any) {
    console.error('Get job error:', error);
    res.status(500).json({ error: 'Failed to fetch job posting.' });
  }
}

export async function updateJob(req: AuthenticatedRequest, res: Response) {
  try {
    const job = await DB.jobs.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job posting not found.' });
    }

    const updates = req.body;
    if (updates.requirements && !Array.isArray(updates.requirements)) {
      updates.requirements = updates.requirements.split(',').map((s: string) => s.trim());
    }
    if (updates.skills && !Array.isArray(updates.skills)) {
      updates.skills = updates.skills.split(',').map((s: string) => s.trim());
    }

    const updatedJob = await DB.jobs.update(req.params.id, updates);

    // Log Activity
    await DB.activities.create({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'JOB_UPDATE',
      details: `Updated job posting: "${updatedJob?.title}"`
    });

    res.json(updatedJob);
  } catch (error: any) {
    console.error('Update job error:', error);
    res.status(500).json({ error: 'Failed to update job posting.' });
  }
}

export async function deleteJob(req: AuthenticatedRequest, res: Response) {
  try {
    const job = await DB.jobs.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job posting not found.' });
    }

    await DB.jobs.delete(req.params.id);

    // Log Activity
    await DB.activities.create({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'JOB_DELETE',
      details: `Deleted job posting: "${job.title}"`
    });

    res.json({ message: 'Job posting deleted successfully.' });
  } catch (error: any) {
    console.error('Delete job error:', error);
    res.status(500).json({ error: 'Failed to delete job posting.' });
  }
}
