import mongoose, { Schema } from 'mongoose';
import fs from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';
import { User, Job, Application, Interview, ActivityLog, Notification, Company, Resume } from '../types';

let useMongo = false;
const DATA_DIR = path.join(__dirname, '../../data');

// Initialize local data directory if it doesn't exist
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

// ----------------------------------------------------
// MongoDB Schema Definitions
// ----------------------------------------------------
const UserSchema = new Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['candidate', 'hr', 'admin'], required: true },
  avatar: { type: String },
  phone: { type: String },
  skills: [String],
  experience: [String],
  education: [String],
  resume: { type: String },
  bio: { type: String },
  isVerified: { type: Boolean, default: false },
  verificationToken: { type: String },
  refreshToken: { type: String },
  resetToken: { type: String },
  resetTokenExpiry: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const JobSchema = new Schema({
  title: { type: String, required: true },
  department: { type: String, required: true },
  location: { type: String, required: true },
  type: { type: String, enum: ['Full-time', 'Part-time', 'Contract', 'Remote'], required: true },
  description: { type: String, required: true },
  requirements: [String],
  skills: [String],
  salary: { type: String, required: true },
  experience: { type: String },
  companyId: { type: String },
  createdBy: { type: String },
  deadline: { type: String },
  status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
  createdAt: { type: Date, default: Date.now }
});

const ApplicationSchema = new Schema({
  jobId: { type: String, required: true },
  jobTitle: { type: String, required: true },
  candidateId: { type: String, required: true },
  candidateName: { type: String, required: true },
  candidateEmail: { type: String, required: true },
  resumeUrl: { type: String, required: true },
  resumeKey: { type: String, required: true },
  candidate: { type: String },
  job: { type: String },
  resume: { type: String },
  status: { type: String, enum: ['Applied', 'Screening', 'Interviewing', 'Offered', 'Rejected'], default: 'Applied' },
  score: { type: Number, default: null },
  aiScore: { type: Number, default: null },
  feedback: { type: String },
  matchAnalysis: {
    summary: String,
    matchingSkills: [String],
    missingSkills: [String],
    recommendation: { type: String, enum: ['Highly Recommend', 'Recommend', 'Maybe', 'Reject'] }
  },
  parsedInfo: {
    name: String,
    email: String,
    phone: String,
    skills: [String],
    education: [String],
    experience: [String],
    projects: [String]
  },
  appliedDate: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

const InterviewSchema = new Schema({
  applicationId: { type: String, required: true },
  candidateId: { type: String, required: true },
  candidateName: { type: String, required: true },
  jobTitle: { type: String, required: true },
  candidate: { type: String },
  recruiter: { type: String },
  meetingLink: { type: String },
  date: { type: String, required: true },
  time: { type: String, required: true },
  interviewer: { type: String, required: true },
  type: { type: String, enum: ['Technical', 'Behavioral', 'System Design', 'HR'], required: true },
  status: { type: String, enum: ['Scheduled', 'Completed', 'Cancelled'], default: 'Scheduled' },
  feedback: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const ActivitySchema = new Schema({
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  action: { type: String, required: true },
  details: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const NotificationSchema = new Schema({
  userId: { type: String, required: true },
  type: { type: String, enum: ['application_update', 'interview_scheduled', 'interview_cancelled', 'offer', 'rejection', 'info'], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const CompanySchema = new Schema({
  companyName: { type: String, required: true },
  logo: { type: String },
  website: { type: String },
  description: { type: String },
  location: { type: String },
  ownerId: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const ResumeSchema = new Schema({
  userId: { type: String, required: true },
  fileName: { type: String, required: true },
  fileUrl: { type: String, required: true },
  fileKey: { type: String, required: true },
  parsedText: { type: String },
  createdAt: { type: Date, default: Date.now }
});

// Mongoose Models
let MongoUser: mongoose.Model<any>;
let MongoJob: mongoose.Model<any>;
let MongoApplication: mongoose.Model<any>;
let MongoInterview: mongoose.Model<any>;
let MongoActivity: mongoose.Model<any>;
let MongoNotification: mongoose.Model<any>;
let MongoCompany: mongoose.Model<any>;
let MongoResume: mongoose.Model<any>;

// Helper to initialize mongoose models safely
function initMongooseModels() {
  MongoUser = mongoose.models.User || mongoose.model('User', UserSchema);
  MongoJob = mongoose.models.Job || mongoose.model('Job', JobSchema);
  MongoApplication = mongoose.models.Application || mongoose.model('Application', ApplicationSchema);
  MongoInterview = mongoose.models.Interview || mongoose.model('Interview', InterviewSchema);
  MongoActivity = mongoose.models.Activity || mongoose.model('Activity', ActivitySchema);
  MongoNotification = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
  MongoCompany = mongoose.models.Company || mongoose.model('Company', CompanySchema);
  MongoResume = mongoose.models.Resume || mongoose.model('Resume', ResumeSchema);
}

// ----------------------------------------------------
// Database Initialization & Connection
// ----------------------------------------------------
export async function initDB() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.log('⚠️ MONGO_URI not found in env. Falling back to local JSON database.');
    useMongo = false;
    return;
  }

  try {
    mongoose.set('strictQuery', false);
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log('🚀 Connected to MongoDB successfully.');
    useMongo = true;
    initMongooseModels();
  } catch (error: any) {
    console.log(`⚠️ Failed to connect to MongoDB: ${error.message}. Falling back to local JSON database.`);
    useMongo = false;
  }
}

// ----------------------------------------------------
// JSON File-Based Fallback Database Utility
// ----------------------------------------------------
async function readJsonFile<T>(fileName: string): Promise<T[]> {
  const filePath = path.join(DATA_DIR, fileName);
  try {
    if (!existsSync(filePath)) {
      await fs.writeFile(filePath, JSON.stringify([]));
      return [];
    }
    const content = await fs.readFile(filePath, 'utf8');
    return JSON.parse(content || '[]');
  } catch (error) {
    console.error(`Error reading ${fileName}:`, error);
    return [];
  }
}

async function writeJsonFile<T>(fileName: string, data: T[]): Promise<void> {
  const filePath = path.join(DATA_DIR, fileName);
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error(`Error writing ${fileName}:`, error);
  }
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}

// ----------------------------------------------------
// Unified DB Wrapper Export
// ----------------------------------------------------
export const DB = {
  users: {
    async findAll(): Promise<User[]> {
      if (useMongo) {
        const users = (await MongoUser.find().lean()) as any[];
        return users.map((u: any) => ({ ...u, id: u._id.toString() }));
      }
      return readJsonFile<User>('users.json');
    },

    async findById(id: string): Promise<User | null> {
      if (useMongo) {
        try {
          const user = (await MongoUser.findById(id).lean()) as any;
          return user ? { ...user, id: user._id.toString() } : null;
        } catch {
          return null;
        }
      }
      const users = await readJsonFile<User>('users.json');
      return users.find(u => u.id === id) || null;
    },

    async findByEmail(email: string): Promise<User | null> {
      if (useMongo) {
        const user = (await MongoUser.findOne({ email }).lean()) as any;
        return user ? { ...user, id: user._id.toString() } : null;
      }
      const users = await readJsonFile<User>('users.json');
      return users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
    },

    async create(user: Omit<User, 'id' | 'createdAt'> & { password?: string }): Promise<User> {
      const createdAt = new Date().toISOString();
      if (useMongo) {
        const doc = new MongoUser({ ...user, createdAt });
        await doc.save();
        const saved = doc.toObject() as any;
        return { ...saved, id: saved._id.toString() };
      }
      const users = await readJsonFile<User>('users.json');
      const newUser: User = { ...user, id: generateId(), createdAt };
      users.push(newUser);
      await writeJsonFile('users.json', users);
      return newUser;
    },

    async update(id: string, updates: Partial<User>): Promise<User | null> {
      if (useMongo) {
        const doc = (await MongoUser.findByIdAndUpdate(id, updates, { new: true }).lean()) as any;
        return doc ? { ...doc, id: doc._id.toString() } : null;
      }
      const users = await readJsonFile<User>('users.json');
      const idx = users.findIndex(u => u.id === id);
      if (idx === -1) return null;
      users[idx] = { ...users[idx], ...updates } as User;
      await writeJsonFile('users.json', users);
      return users[idx];
    },

    async delete(id: string): Promise<boolean> {
      if (useMongo) {
        const res = await MongoUser.findByIdAndDelete(id);
        return !!res;
      }
      const users = await readJsonFile<User>('users.json');
      const filtered = users.filter(u => u.id !== id);
      if (filtered.length === users.length) return false;
      await writeJsonFile('users.json', filtered);
      return true;
    }
  },

  jobs: {
    async findAll(): Promise<Job[]> {
      if (useMongo) {
        const jobs = (await MongoJob.find().sort({ createdAt: -1 }).lean()) as any[];
        return jobs.map((j: any) => ({ ...j, id: j._id.toString() }));
      }
      const jobs = await readJsonFile<Job>('jobs.json');
      return jobs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async findById(id: string): Promise<Job | null> {
      if (useMongo) {
        try {
          const job = (await MongoJob.findById(id).lean()) as any;
          return job ? { ...job, id: job._id.toString() } : null;
        } catch {
          return null;
        }
      }
      const jobs = await readJsonFile<Job>('jobs.json');
      return jobs.find(j => j.id === id) || null;
    },

    async create(job: Omit<Job, 'id' | 'createdAt'>): Promise<Job> {
      const createdAt = new Date().toISOString();
      if (useMongo) {
        const doc = new MongoJob({ ...job, createdAt });
        await doc.save();
        const saved = doc.toObject() as any;
        return { ...saved, id: saved._id.toString() };
      }
      const jobs = await readJsonFile<Job>('jobs.json');
      const newJob: Job = { ...job, id: generateId(), createdAt };
      jobs.push(newJob);
      await writeJsonFile('jobs.json', jobs);
      return newJob;
    },

    async update(id: string, updates: Partial<Job>): Promise<Job | null> {
      if (useMongo) {
        const doc = (await MongoJob.findByIdAndUpdate(id, updates, { new: true }).lean()) as any;
        return doc ? { ...doc, id: doc._id.toString() } : null;
      }
      const jobs = await readJsonFile<Job>('jobs.json');
      const idx = jobs.findIndex(j => j.id === id);
      if (idx === -1) return null;
      jobs[idx] = { ...jobs[idx], ...updates } as Job;
      await writeJsonFile('jobs.json', jobs);
      return jobs[idx];
    },

    async delete(id: string): Promise<boolean> {
      if (useMongo) {
        const res = await MongoJob.findByIdAndDelete(id);
        return !!res;
      }
      const jobs = await readJsonFile<Job>('jobs.json');
      const filtered = jobs.filter(j => j.id !== id);
      if (filtered.length === jobs.length) return false;
      await writeJsonFile('jobs.json', filtered);
      return true;
    }
  },

  applications: {
    async findAll(): Promise<Application[]> {
      if (useMongo) {
        const apps = (await MongoApplication.find().sort({ createdAt: -1 }).lean()) as any[];
        return apps.map((a: any) => ({ ...a, id: a._id.toString() }));
      }
      const apps = await readJsonFile<Application>('applications.json');
      return apps.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async findById(id: string): Promise<Application | null> {
      if (useMongo) {
        try {
          const app = (await MongoApplication.findById(id).lean()) as any;
          return app ? { ...app, id: app._id.toString() } : null;
        } catch {
          return null;
        }
      }
      const apps = await readJsonFile<Application>('applications.json');
      return apps.find(a => a.id === id) || null;
    },

    async findByCandidateId(candidateId: string): Promise<Application[]> {
      if (useMongo) {
        const apps = (await MongoApplication.find({ candidateId }).sort({ createdAt: -1 }).lean()) as any[];
        return apps.map((a: any) => ({ ...a, id: a._id.toString() }));
      }
      const apps = await readJsonFile<Application>('applications.json');
      return apps.filter(a => a.candidateId === candidateId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async findByJobId(jobId: string): Promise<Application[]> {
      if (useMongo) {
        const apps = (await MongoApplication.find({ jobId }).sort({ createdAt: -1 }).lean()) as any[];
        return apps.map((a: any) => ({ ...a, id: a._id.toString() }));
      }
      const apps = await readJsonFile<Application>('applications.json');
      return apps.filter(a => a.jobId === jobId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async findByJobAndCandidate(jobId: string, candidateId: string): Promise<Application | null> {
      if (useMongo) {
        const app = (await MongoApplication.findOne({ jobId, candidateId }).lean()) as any;
        return app ? { ...app, id: app._id.toString() } : null;
      }
      const apps = await readJsonFile<Application>('applications.json');
      return apps.find(a => a.jobId === jobId && a.candidateId === candidateId) || null;
    },

    async create(app: Omit<Application, 'id' | 'createdAt'>): Promise<Application> {
      const createdAt = new Date().toISOString();
      if (useMongo) {
        const doc = new MongoApplication({ ...app, createdAt });
        await doc.save();
        const saved = doc.toObject() as any;
        return { ...saved, id: saved._id.toString() };
      }
      const apps = await readJsonFile<Application>('applications.json');
      const newApp: Application = { ...app, id: generateId(), createdAt };
      apps.push(newApp);
      await writeJsonFile('applications.json', apps);
      return newApp;
    },

    async update(id: string, updates: Partial<Application>): Promise<Application | null> {
      if (useMongo) {
        const doc = (await MongoApplication.findByIdAndUpdate(id, updates, { new: true }).lean()) as any;
        return doc ? { ...doc, id: doc._id.toString() } : null;
      }
      const apps = await readJsonFile<Application>('applications.json');
      const idx = apps.findIndex(a => a.id === id);
      if (idx === -1) return null;
      apps[idx] = { ...apps[idx], ...updates } as Application;
      await writeJsonFile('applications.json', apps);
      return apps[idx];
    }
  },

  interviews: {
    async findAll(): Promise<Interview[]> {
      if (useMongo) {
        const ints = (await MongoInterview.find().sort({ createdAt: -1 }).lean()) as any[];
        return ints.map((i: any) => ({ ...i, id: i._id.toString() }));
      }
      const ints = await readJsonFile<Interview>('interviews.json');
      return ints.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async findById(id: string): Promise<Interview | null> {
      if (useMongo) {
        try {
          const int = (await MongoInterview.findById(id).lean()) as any;
          return int ? { ...int, id: int._id.toString() } : null;
        } catch {
          return null;
        }
      }
      const ints = await readJsonFile<Interview>('interviews.json');
      return ints.find(i => i.id === id) || null;
    },

    async findByCandidateId(candidateId: string): Promise<Interview[]> {
      if (useMongo) {
        const ints = (await MongoInterview.find({ candidateId }).sort({ createdAt: -1 }).lean()) as any[];
        return ints.map((i: any) => ({ ...i, id: i._id.toString() }));
      }
      const ints = await readJsonFile<Interview>('interviews.json');
      return ints.filter(i => i.candidateId === candidateId);
    },

    async findByApplicationId(applicationId: string): Promise<Interview[]> {
      if (useMongo) {
        const ints = (await MongoInterview.find({ applicationId }).sort({ createdAt: -1 }).lean()) as any[];
        return ints.map((i: any) => ({ ...i, id: i._id.toString() }));
      }
      const ints = await readJsonFile<Interview>('interviews.json');
      return ints.filter(i => i.applicationId === applicationId);
    },

    async create(interview: Omit<Interview, 'id' | 'createdAt'>): Promise<Interview> {
      const createdAt = new Date().toISOString();
      if (useMongo) {
        const doc = new MongoInterview({ ...interview, createdAt });
        await doc.save();
        const saved = doc.toObject() as any;
        return { ...saved, id: saved._id.toString() };
      }
      const ints = await readJsonFile<Interview>('interviews.json');
      const newInt: Interview = { ...interview, id: generateId(), createdAt };
      ints.push(newInt);
      await writeJsonFile('interviews.json', ints);
      return newInt;
    },

    async update(id: string, updates: Partial<Interview>): Promise<Interview | null> {
      if (useMongo) {
        const doc = (await MongoInterview.findByIdAndUpdate(id, updates, { new: true }).lean()) as any;
        return doc ? { ...doc, id: doc._id.toString() } : null;
      }
      const ints = await readJsonFile<Interview>('interviews.json');
      const idx = ints.findIndex(i => i.id === id);
      if (idx === -1) return null;
      ints[idx] = { ...ints[idx], ...updates } as Interview;
      await writeJsonFile('interviews.json', ints);
      return ints[idx];
    }
  },

  activities: {
    async findAll(): Promise<ActivityLog[]> {
      if (useMongo) {
        const logs = (await MongoActivity.find().sort({ createdAt: -1 }).limit(100).lean()) as any[];
        return logs.map((l: any) => ({ ...l, id: l._id.toString() }));
      }
      const logs = await readJsonFile<ActivityLog>('activities.json');
      return logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 100);
    },

    async create(log: Omit<ActivityLog, 'id' | 'createdAt'>): Promise<ActivityLog> {
      const createdAt = new Date().toISOString();
      if (useMongo) {
        const doc = new MongoActivity({ ...log, createdAt });
        await doc.save();
        const saved = doc.toObject() as any;
        return { ...saved, id: saved._id.toString() };
      }
      const logs = await readJsonFile<ActivityLog>('activities.json');
      const newLog: ActivityLog = { ...log, id: generateId(), createdAt };
      logs.push(newLog);
      await writeJsonFile('activities.json', logs);
      return newLog;
    }
  },

  notifications: {
    async findByUserId(userId: string): Promise<Notification[]> {
      if (useMongo) {
        const notifs = (await MongoNotification.find({ userId }).sort({ createdAt: -1 }).lean()) as any[];
        return notifs.map((n: any) => ({ ...n, id: n._id.toString() }));
      }
      const notifs = await readJsonFile<Notification>('notifications.json');
      return notifs
        .filter(n => n.userId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async countUnread(userId: string): Promise<number> {
      if (useMongo) {
        return MongoNotification.countDocuments({ userId, read: false });
      }
      const notifs = await readJsonFile<Notification>('notifications.json');
      return notifs.filter(n => n.userId === userId && !n.read).length;
    },

    async create(notif: Omit<Notification, 'id' | 'createdAt'>): Promise<Notification> {
      const createdAt = new Date().toISOString();
      if (useMongo) {
        const doc = new MongoNotification({ ...notif, createdAt });
        await doc.save();
        const saved = doc.toObject() as any;
        return { ...saved, id: saved._id.toString() };
      }
      const notifs = await readJsonFile<Notification>('notifications.json');
      const newNotif: Notification = { ...notif, id: generateId(), createdAt };
      notifs.push(newNotif);
      await writeJsonFile('notifications.json', notifs);
      return newNotif;
    },

    async markAllRead(userId: string): Promise<void> {
      if (useMongo) {
        await MongoNotification.updateMany({ userId, read: false }, { read: true });
        return;
      }
      const notifs = await readJsonFile<Notification>('notifications.json');
      const updated = notifs.map(n => n.userId === userId ? { ...n, read: true } : n);
      await writeJsonFile('notifications.json', updated);
    },

    async markRead(id: string): Promise<void> {
      if (useMongo) {
        await MongoNotification.findByIdAndUpdate(id, { read: true });
        return;
      }
      const notifs = await readJsonFile<Notification>('notifications.json');
      const updated = notifs.map(n => n.id === id ? { ...n, read: true } : n);
      await writeJsonFile('notifications.json', updated);
    }
  },

  companies: {
    async findAll(): Promise<Company[]> {
      if (useMongo) {
        const docs = (await MongoCompany.find().lean()) as any[];
        return docs.map((c: any) => ({ ...c, id: c._id.toString() }));
      }
      return readJsonFile<Company>('companies.json');
    },

    async findById(id: string): Promise<Company | null> {
      if (useMongo) {
        try {
          const doc = (await MongoCompany.findById(id).lean()) as any;
          return doc ? { ...doc, id: doc._id.toString() } : null;
        } catch {
          return null;
        }
      }
      const companies = await readJsonFile<Company>('companies.json');
      return companies.find(c => c.id === id) || null;
    },

    async create(company: Omit<Company, 'id' | 'createdAt'>): Promise<Company> {
      const createdAt = new Date().toISOString();
      if (useMongo) {
        const doc = new MongoCompany({ ...company, createdAt });
        await doc.save();
        const saved = doc.toObject() as any;
        return { ...saved, id: saved._id.toString() };
      }
      const companies = await readJsonFile<Company>('companies.json');
      const newCompany: Company = { ...company, id: generateId(), createdAt };
      companies.push(newCompany);
      await writeJsonFile('companies.json', companies);
      return newCompany;
    },

    async update(id: string, updates: Partial<Company>): Promise<Company | null> {
      if (useMongo) {
        const doc = (await MongoCompany.findByIdAndUpdate(id, updates, { new: true }).lean()) as any;
        return doc ? { ...doc, id: doc._id.toString() } : null;
      }
      const companies = await readJsonFile<Company>('companies.json');
      const idx = companies.findIndex(c => c.id === id);
      if (idx === -1) return null;
      companies[idx] = { ...companies[idx], ...updates } as Company;
      await writeJsonFile('companies.json', companies);
      return companies[idx];
    },

    async delete(id: string): Promise<boolean> {
      if (useMongo) {
        const res = await MongoCompany.findByIdAndDelete(id);
        return !!res;
      }
      const companies = await readJsonFile<Company>('companies.json');
      const filtered = companies.filter(c => c.id !== id);
      if (filtered.length === companies.length) return false;
      await writeJsonFile('companies.json', filtered);
      return true;
    }
  },

  resumes: {
    async findAll(): Promise<Resume[]> {
      if (useMongo) {
        const docs = (await MongoResume.find().lean()) as any[];
        return docs.map((r: any) => ({ ...r, id: r._id.toString() }));
      }
      return readJsonFile<Resume>('resumes.json');
    },

    async findById(id: string): Promise<Resume | null> {
      if (useMongo) {
        try {
          const doc = (await MongoResume.findById(id).lean()) as any;
          return doc ? { ...doc, id: doc._id.toString() } : null;
        } catch {
          return null;
        }
      }
      const resumes = await readJsonFile<Resume>('resumes.json');
      return resumes.find(r => r.id === id) || null;
    },

    async findByUserId(userId: string): Promise<Resume[]> {
      if (useMongo) {
        const docs = (await MongoResume.find({ userId }).sort({ createdAt: -1 }).lean()) as any[];
        return docs.map((r: any) => ({ ...r, id: r._id.toString() }));
      }
      const resumes = await readJsonFile<Resume>('resumes.json');
      return resumes.filter(r => r.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async create(resume: Omit<Resume, 'id' | 'createdAt'>): Promise<Resume> {
      const createdAt = new Date().toISOString();
      if (useMongo) {
        const doc = new MongoResume({ ...resume, createdAt });
        await doc.save();
        const saved = doc.toObject() as any;
        return { ...saved, id: saved._id.toString() };
      }
      const resumes = await readJsonFile<Resume>('resumes.json');
      const newResume: Resume = { ...resume, id: generateId(), createdAt };
      resumes.push(newResume);
      await writeJsonFile('resumes.json', resumes);
      return newResume;
    },

    async delete(id: string): Promise<boolean> {
      if (useMongo) {
        const res = await MongoResume.findByIdAndDelete(id);
        return !!res;
      }
      const resumes = await readJsonFile<Resume>('resumes.json');
      const filtered = resumes.filter(r => r.id !== id);
      if (filtered.length === resumes.length) return false;
      await writeJsonFile('resumes.json', filtered);
      return true;
    }
  }
};
