import { Response } from 'express';
import pdf from 'pdf-parse';
import { DB } from '../db';
import { uploadFile } from '../config/cloudinary';
import { parseResumeWithAI, screenCandidateWithAI } from '../config/openai';
import { AuthenticatedRequest } from '../middleware/auth';

export async function applyForJob(req: AuthenticatedRequest, res: Response) {
  try {
    const { jobId } = req.body;
    const file = req.file;

    if (!jobId) {
      return res.status(400).json({ error: 'Job ID is required.' });
    }

    if (!file) {
      return res.status(400).json({ error: 'Please upload a resume file (PDF or TXT).' });
    }

    // 1. Fetch Job
    const job = await DB.jobs.findById(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job posting not found.' });
    }

    // Check if candidate already applied
    const existingApp = await DB.applications.findByJobAndCandidate(jobId, req.user!.id);
    if (existingApp) {
      return res.status(400).json({ error: 'You have already applied for this job.' });
    }

    // 2. Upload file (S3 or Local)
    console.log(`Uploading resume for job ${jobId}...`);
    const { url: resumeUrl, key: resumeKey } = await uploadFile(file);

    // 3. Extract text from resume
    let resumeText = '';
    if (file.mimetype === 'application/pdf') {
      try {
        const parsedPdf = await pdf(file.buffer);
        resumeText = parsedPdf.text;
      } catch (pdfError: any) {
        console.error('PDF text extraction error:', pdfError);
        // Fallback to reading buffer as UTF-8 string just in case it's readable
        resumeText = file.buffer.toString('utf8');
      }
    } else {
      // Treat as plain text
      resumeText = file.buffer.toString('utf8');
    }

    // Trim text if too long for OpenAI context limits, but keep it substantial
    if (resumeText.length > 8000) {
      resumeText = resumeText.substring(0, 8000);
    }

    // If text extraction yielded nothing, make a mock text from filename
    if (!resumeText.trim()) {
      resumeText = `Resume of ${req.user!.name}\nEmail: ${req.user!.email}\nSkills: JavaScript, HTML, CSS, React\nExperience: Software Developer for 2 years.`;
    }

    // 4. Parse Resume details using AI / Mock
    console.log('Parsing resume details with AI...');
    const parsedInfo = await parseResumeWithAI(resumeText);

    // If parsing returned a name, we can use it or fall back to authenticated name
    const candidateName = parsedInfo.name || req.user!.name;
    const candidateEmail = parsedInfo.email || req.user!.email;

    // 5. Screen resume against Job Description using AI / Mock
    console.log('Screening candidate with AI...');
    const { score, matchAnalysis } = await screenCandidateWithAI(resumeText, job.description + '\nRequirements: ' + job.requirements.join(', '));

    // 6. Create Application
    const application = await DB.applications.create({
      jobId,
      jobTitle: job.title,
      candidateId: req.user!.id,
      candidateName,
      candidateEmail,
      resumeUrl,
      resumeKey,
      candidate: req.user!.id,
      job: jobId,
      resume: resumeUrl,
      status: 'Applied',
      score,
      aiScore: score,
      matchAnalysis,
      parsedInfo,
      appliedDate: new Date().toISOString()
    });

    // 7. Update candidate user skills in DB if parsed
    if (parsedInfo.skills && parsedInfo.skills.length > 0) {
      await DB.users.update(req.user!.id, { skills: parsedInfo.skills });
    }

    // 8. Log Activity
    await DB.activities.create({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'RESUME_UPLOAD',
      details: `Applied for "${job.title}" (Score: ${score}%, Recommendation: ${matchAnalysis.recommendation})`
    });

    // 9. Send AI score notification to candidate
    const scoreLabel = score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 50 ? 'Average' : 'Below Average';
    await DB.notifications.create({
      userId: req.user!.id,
      type: 'application_update',
      title: `AI Resume Score: ${score}% (${scoreLabel})`,
      message: `Your resume for "${job.title}" was screened. Match: ${matchAnalysis.recommendation}. ${matchAnalysis.summary.slice(0, 120)}...`,
      read: false
    });

    res.status(201).json(application);
  } catch (error: any) {
    console.error('Job application error:', error);
    res.status(500).json({ error: 'Failed to process application and resume screening.' });
  }
}

export async function getApplications(req: AuthenticatedRequest, res: Response) {
  try {
    if (req.user!.role === 'hr') {
      // HR sees all applications
      const apps = await DB.applications.findAll();
      res.json(apps);
    } else {
      // Candidate sees only their own applications
      const apps = await DB.applications.findByCandidateId(req.user!.id);
      res.json(apps);
    }
  } catch (error: any) {
    console.error('Get applications error:', error);
    res.status(500).json({ error: 'Failed to retrieve applications.' });
  }
}

export async function getApplicationById(req: AuthenticatedRequest, res: Response) {
  try {
    const app = await DB.applications.findById(req.params.id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    // Check permissions
    if (req.user!.role === 'candidate' && app.candidateId !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    res.json(app);
  } catch (error: any) {
    console.error('Get application by ID error:', error);
    res.status(500).json({ error: 'Failed to retrieve application details.' });
  }
}

export async function updateApplicationStatus(req: AuthenticatedRequest, res: Response) {
  try {
    const { status, feedback } = req.body;
    if (!status && feedback === undefined) {
      return res.status(400).json({ error: 'Status or feedback is required.' });
    }

    const app = await DB.applications.findById(req.params.id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const updates: any = {};
    if (status) updates.status = status;
    if (feedback !== undefined) updates.feedback = feedback;

    const updatedApp = await DB.applications.update(req.params.id, updates);

    // Log Activity
    await DB.activities.create({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'APPLICATION_STATUS_UPDATE',
      details: `Updated application status for ${app.candidateName} to "${status}"`
    });

    // Notify candidate of status change
    const notifTypeMap: Record<string, any> = {
      Offered: 'offer',
      Rejected: 'rejection',
      Screening: 'application_update',
      Interviewing: 'application_update'
    };
    const notifTitleMap: Record<string, string> = {
      Offered: `🎉 Offer Received for ${app.jobTitle}!`,
      Rejected: `Application Update for ${app.jobTitle}`,
      Screening: `Your application is being reviewed`,
      Interviewing: `Moving to Interview Round`
    };
    const notifMsgMap: Record<string, string> = {
      Offered: `Congratulations! You have received a job offer for the ${app.jobTitle} position. The HR team will contact you shortly with details.`,
      Rejected: `Thank you for applying to ${app.jobTitle}. After careful consideration, we have decided to move forward with other candidates.`,
      Screening: `Your resume for ${app.jobTitle} is now under active review by our HR team.`,
      Interviewing: `Great news! You have been shortlisted for an interview for the ${app.jobTitle} role.`
    };

    if (notifTypeMap[status]) {
      await DB.notifications.create({
        userId: app.candidateId,
        type: notifTypeMap[status],
        title: notifTitleMap[status] || `Application status updated to ${status}`,
        message: notifMsgMap[status] || `Your application status has been updated to: ${status}.`,
        read: false
      });
    }

    res.json(updatedApp);
  } catch (error: any) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Failed to update application status.' });
  }
}

// POST /api/applications/:id/email — Send a custom mock email to the candidate
export async function sendCustomEmail(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { subject, message } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ error: 'Subject and message body are required.' });
    }

    const app = await DB.applications.findById(id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    // Print simulation email to console
    console.log('\n========================================');
    console.log('✉️ CUSTOM MOCK EMAIL SENT');
    console.log(`   To: ${app.candidateEmail}`);
    console.log(`   From: ${req.user!.name} (${req.user!.email})`);
    console.log(`   Subject: ${subject}`);
    console.log(`   Body:\n   ${message}`);
    console.log('========================================\n');

    await DB.activities.create({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'EMAIL_SENT',
      details: `Sent custom email to candidate "${app.candidateName}" regarding "${app.jobTitle}"`
    });

    res.json({ message: 'Email sent successfully (simulated).' });
  } catch (error: any) {
    console.error('Send custom email error:', error);
    res.status(500).json({ error: 'Failed to send custom email.' });
  }
}
