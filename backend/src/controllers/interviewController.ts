import { Response } from 'express';
import { DB } from '../db';
import { AuthenticatedRequest } from '../middleware/auth';

// Generate a realistic-looking Google Meet link (e.g. https://meet.google.com/abc-defg-hij)
function generateMeetingLink(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  const seg = (len: number) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `https://meet.google.com/${seg(3)}-${seg(4)}-${seg(3)}`;
}

// Helper to simulate sending emails
function sendMockEmail(to: string, subject: string, body: string) {
  console.log('----------------------------------------------------');
  console.log(`✉️ MOCK EMAIL SENT TO: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body: \n${body}`);
  console.log('----------------------------------------------------');
}

export async function scheduleInterview(req: AuthenticatedRequest, res: Response) {
  try {
    const { applicationId, date, time, interviewer, type, meetingLink } = req.body;

    if (!applicationId || !date || !time || !interviewer || !type) {
      return res.status(400).json({ error: 'Please provide all interview details.' });
    }

    const app = await DB.applications.findById(applicationId);
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    // Create interview
    const generatedLink = meetingLink || generateMeetingLink();
    const interview = await DB.interviews.create({
      applicationId,
      candidateId: app.candidateId,
      candidateName: app.candidateName,
      jobTitle: app.jobTitle,
      candidate: app.candidateId,
      recruiter: req.user!.id,
      meetingLink: generatedLink,
      date,
      time,
      interviewer,
      type,
      status: 'Scheduled'
    });

    // Automatically transition application status to "Interviewing"
    await DB.applications.update(applicationId, { status: 'Interviewing' });

    // Send mock email notifications
    sendMockEmail(
      app.candidateEmail,
      `Interview Scheduled: ${app.jobTitle} - AI-Powered ATS`,
      `Hi ${app.candidateName},\n\nWe are excited to invite you for an interview for the ${app.jobTitle} position.\n\nDetails:\n- Date: ${date}\n- Time: ${time}\n- Type: ${type}\n- Interviewer: ${interviewer}\n- Meeting Link: ${generatedLink}\n\nPlease join the video call link at the scheduled time.\n\nBest regards,\nHR Team`
    );

    // Log Activity
    await DB.activities.create({
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'INTERVIEW_SCHEDULE',
      details: `Scheduled ${type} interview for ${app.candidateName} on ${date} at ${time}`
    });

    // Notify candidate
    await DB.notifications.create({
      userId: app.candidateId,
      type: 'interview_scheduled',
      title: `Interview Scheduled: ${app.jobTitle}`,
      message: `Your ${type} interview has been scheduled for ${date} at ${time}. Interviewer: ${interviewer}. Check your Interview calendar for details.`,
      read: false
    });

    res.status(201).json(interview);
  } catch (error: any) {
    console.error('Schedule interview error:', error);
    res.status(500).json({ error: 'Failed to schedule interview.' });
  }
}

export async function getInterviews(req: AuthenticatedRequest, res: Response) {
  try {
    if (req.user!.role === 'hr') {
      const ints = await DB.interviews.findAll();
      res.json(ints);
    } else {
      const ints = await DB.interviews.findByCandidateId(req.user!.id);
      res.json(ints);
    }
  } catch (error: any) {
    console.error('Get interviews error:', error);
    res.status(500).json({ error: 'Failed to fetch interviews.' });
  }
}

export async function updateInterview(req: AuthenticatedRequest, res: Response) {
  try {
    const { status, feedback, meetingLink, recruiter } = req.body;
    const { id } = req.params;

    const interview = await DB.interviews.findById(id);
    if (!interview) {
      return res.status(404).json({ error: 'Interview not found.' });
    }

    const updates: any = {};
    if (status) updates.status = status;
    if (feedback !== undefined) updates.feedback = feedback;
    if (meetingLink !== undefined) updates.meetingLink = meetingLink;
    if (recruiter !== undefined) updates.recruiter = recruiter;

    const updated = await DB.interviews.update(id, updates);

    // If completed or cancelled, trigger email
    if (status && status !== interview.status) {
      const app = await DB.applications.findById(interview.applicationId);
      if (app) {
        sendMockEmail(
          app.candidateEmail,
          `Interview Update: ${interview.jobTitle} - AI-Powered ATS`,
          `Hi ${interview.candidateName},\n\nYour interview scheduled on ${interview.date} at ${interview.time} has been updated to: "${status}".\n\nBest regards,\nHR Team`
        );
      }

      // Log Activity
      await DB.activities.create({
        userId: req.user!.id,
        userName: req.user!.name,
        action: 'INTERVIEW_UPDATE',
        details: `Updated interview status for ${interview.candidateName} to "${status}"`
      });

      // Notify candidate if cancelled
      if (status === 'Cancelled') {
        await DB.notifications.create({
          userId: interview.candidateId,
          type: 'interview_cancelled',
          title: `Interview Cancelled: ${interview.jobTitle}`,
          message: `Your ${interview.type} interview scheduled for ${interview.date} at ${interview.time} has been cancelled. HR will reach out to reschedule.`,
          read: false
        });
      }
    }

    res.json(updated);
  } catch (error: any) {
    console.error('Update interview error:', error);
    res.status(500).json({ error: 'Failed to update interview details.' });
  }
}
