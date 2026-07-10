import { Request, Response } from 'express';
import { DB } from '../db';
import { generateResumeWithAI } from '../config/openai';

export async function generateResume(req: Request, res: Response) {
  try {
    const user = (req as any).user;
    if (!user || user.role !== 'candidate') {
      return res.status(403).json({ error: 'Access denied. Candidates only.' });
    }

    const { name, email, phone, targetJob, skills, experience, education, summary } = req.body;

    if (!name || !email || !phone || !targetJob || !skills || !experience || !education) {
      return res.status(400).json({ error: 'All fields except biography are required.' });
    }

    const resumeMarkdown = await generateResumeWithAI({
      name,
      email,
      phone,
      targetJob,
      skills,
      experience,
      education,
      summary
    });

    // Update user's skills parsed inventory automatically if they are added
    const skillList = skills
      .split(',')
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 0);

    const currentUser = await DB.users.findById(user.id);
    if (currentUser) {
      // Merge unique skills
      const existingSkills = currentUser.skills || [];
      const newSkills = Array.from(new Set([...existingSkills, ...skillList]));
      await DB.users.update(user.id, { skills: newSkills });
    }

    // Log this activity
    await DB.activities.create({
      userId: user.id,
      userName: user.name,
      action: 'RESUME_GENERATE',
      details: `Generated professional AI resume for target role: "${targetJob}"`
    });

    return res.json({ resumeMarkdown });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Internal server error during resume generation.' });
  }
}
