export interface User {
  id: string;
  email: string;
  password?: string;
  name: string;
  role: 'candidate' | 'hr' | 'admin';
  avatar?: string;
  phone?: string;
  skills?: string[];
  experience?: string[];
  education?: string[];
  resume?: string;
  bio?: string;
  isVerified?: boolean;
  verificationToken?: string;
  refreshToken?: string;
  resetToken?: string;
  resetTokenExpiry?: string;
  createdAt: string;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  type: 'Full-time' | 'Part-time' | 'Contract' | 'Remote';
  description: string;
  requirements: string[];
  skills?: string[];
  salary: string;
  experience?: string;
  companyId?: string;
  createdBy?: string;
  deadline?: string;
  status: 'Open' | 'Closed';
  createdAt: string;
}

export interface ParsedInfo {
  name?: string;
  email?: string;
  phone?: string;
  skills?: string[];
  education?: string[];
  experience?: string[];
  projects?: string[];
}

export interface MatchAnalysis {
  summary: string;
  matchingSkills: string[];
  missingSkills: string[];
  recommendation: 'Highly Recommend' | 'Recommend' | 'Maybe' | 'Reject';
}

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  resumeUrl: string;
  resumeKey: string;
  candidate?: string;
  job?: string;
  resume?: string;
  status: 'Applied' | 'Screening' | 'Interviewing' | 'Offered' | 'Rejected';
  score: number | null;
  aiScore?: number | null;
  feedback?: string;
  matchAnalysis: MatchAnalysis | null;
  parsedInfo: ParsedInfo | null;
  appliedDate?: string;
  createdAt: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  candidateId: string;
  candidateName: string;
  jobTitle: string;
  candidate?: string;
  recruiter?: string;
  meetingLink?: string;
  date: string;
  time: string;
  interviewer: string;
  type: 'Technical' | 'Behavioral' | 'System Design' | 'HR';
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  feedback?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'application_update' | 'interview_scheduled' | 'interview_cancelled' | 'offer' | 'rejection' | 'info';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface Company {
  id: string;
  companyName: string;
  logo?: string;
  website?: string;
  description?: string;
  location?: string;
  ownerId: string;
  createdAt: string;
}

export interface Resume {
  id: string;
  userId: string;
  fileName: string;
  fileUrl: string;
  fileKey: string;
  parsedText?: string;
  createdAt: string;
}
