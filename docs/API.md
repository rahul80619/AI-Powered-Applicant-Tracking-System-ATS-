# ResuMatch AI — API Reference

**Base URL (Dev)**: `http://localhost:5001`  
**Base URL (Prod)**: `https://ats-backend.onrender.com`  
**Content-Type**: `application/json` (except file uploads)  
**Auth**: All protected routes require:
```
Authorization: Bearer <jwt_token>
```

---

## Table of Contents

1. [Authentication](#1-authentication)
2. [Jobs](#2-jobs)
3. [Applications & Screening](#3-applications--screening)
4. [Resume Builder](#4-resume-builder)
5. [Interviews](#5-interviews)
6. [Analytics](#6-analytics)
7. [Notifications](#7-notifications)
8. [Admin — Users](#8-admin--users)
9. [Admin — Jobs](#9-admin--jobs)
10. [Admin — Analytics & Revenue](#10-admin--analytics--revenue)
11. [Health Check](#11-health-check)
12. [Error Responses](#12-error-responses)

---

## 1. Authentication

### POST `/api/auth/signup`
Register a new user account.

**Auth**: None  
**Body**:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "securepassword",
  "role": "candidate"
}
```
`role` must be one of: `candidate` | `hr` | `admin`

**Response `201`**:
```json
{
  "token": "eyJhbGci...",
  "user": {
    "id": "abc123",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "candidate"
  }
}
```

---

### POST `/api/auth/login`
Authenticate an existing user.

**Auth**: None  
**Body**:
```json
{
  "email": "jane@example.com",
  "password": "securepassword"
}
```

**Response `200`**:
```json
{
  "token": "eyJhbGci...",
  "refreshToken": "def456...",
  "user": { "id": "...", "name": "...", "email": "...", "role": "..." }
}
```

---

### GET `/api/auth/me`
Get the current authenticated user's profile.

**Auth**: Required  
**Response `200`**: Full user object (password excluded)

---

### PUT `/api/auth/profile`
Update the current user's profile.

**Auth**: Required  
**Body** (all optional):
```json
{
  "name": "Jane Updated",
  "phone": "+1-555-0100",
  "bio": "Full-stack engineer...",
  "skills": ["React", "Node.js", "TypeScript"],
  "experience": ["3 years at Acme Corp"],
  "education": ["B.Sc Computer Science, MIT"]
}
```

**Response `200`**: Updated user object

---

### POST `/api/auth/forgot-password`
Request a password reset email.

**Auth**: None  
**Body**: `{ "email": "jane@example.com" }`  
**Response `200`**: `{ "message": "Password reset email sent." }`

---

### POST `/api/auth/reset-password`
Reset password using a reset token.

**Auth**: None  
**Body**: `{ "token": "reset_token", "newPassword": "newpass123" }`  
**Response `200`**: `{ "message": "Password has been reset successfully." }`

---

### POST `/api/auth/refresh-token`
Exchange a refresh token for a new JWT.

**Auth**: None  
**Body**: `{ "refreshToken": "def456..." }`  
**Response `200`**: `{ "token": "new_jwt..." }`

---

### POST `/api/auth/verify-email`
Verify email with a verification token.

**Auth**: None  
**Body**: `{ "token": "verify_token" }`  
**Response `200`**: `{ "message": "Email verified successfully." }`

---

## 2. Jobs

### GET `/api/jobs`
List all open job postings.

**Auth**: Required (any role)  
**Response `200`**: Array of job objects
```json
[
  {
    "id": "job_xyz",
    "title": "Senior React Engineer",
    "department": "Engineering",
    "location": "Remote",
    "type": "Full-time",
    "salary": "$120,000 – $160,000",
    "description": "...",
    "requirements": ["5+ years React", "TypeScript"],
    "skills": ["React", "Node.js"],
    "status": "Open",
    "createdAt": "2024-01-15T10:00:00Z"
  }
]
```

---

### GET `/api/jobs/:id`
Get a single job posting by ID.

**Auth**: Required  
**Response `200`**: Single job object  
**Response `404`**: `{ "error": "Job not found." }`

---

### POST `/api/jobs`
Create a new job posting.

**Auth**: Required — **HR only**  
**Body**:
```json
{
  "title": "Senior React Engineer",
  "department": "Engineering",
  "location": "Remote",
  "type": "Full-time",
  "salary": "$120k–$160k",
  "description": "We are looking for...",
  "requirements": ["5+ years React", "TypeScript proficiency"],
  "skills": ["React", "TypeScript", "Node.js"],
  "deadline": "2024-06-30"
}
```
`type` must be: `Full-time` | `Part-time` | `Contract` | `Remote`

**Response `201`**: Created job object

---

### PUT `/api/jobs/:id`
Update a job posting.

**Auth**: Required — **HR only**  
**Body**: Same fields as POST (all optional)  
**Response `200`**: Updated job object

---

### DELETE `/api/jobs/:id`
Delete a job posting.

**Auth**: Required — **HR only**  
**Response `200`**: `{ "message": "Job deleted successfully." }`

---

## 3. Applications & Screening

### POST `/api/applications/apply`
Submit a job application with resume file.

**Auth**: Required — **Candidate only**  
**Content-Type**: `multipart/form-data`  
**Body** (form fields):

| Field | Type | Required | Description |
|---|---|---|---|
| `jobId` | string | ✅ | ID of the target job |
| `resume` | file | ✅ | PDF or TXT file (max 10 MB) |

**Response `201`**:
```json
{
  "id": "app_abc",
  "jobId": "job_xyz",
  "jobTitle": "Senior React Engineer",
  "status": "Applied",
  "score": 84,
  "matchAnalysis": {
    "summary": "Strong candidate with 6 years React experience...",
    "matchingSkills": ["React", "TypeScript", "Node.js"],
    "missingSkills": ["GraphQL"],
    "recommendation": "Highly Recommend"
  },
  "resumeUrl": "https://res.cloudinary.com/...",
  "appliedDate": "2024-01-16T09:30:00Z"
}
```

---

### GET `/api/applications`
List applications — returns own applications for candidates, all applications for HR.

**Auth**: Required  
**Response `200`**: Array of application objects

---

### GET `/api/applications/:id`
Get a single application by ID.

**Auth**: Required  
**Response `200`**: Full application object with `matchAnalysis` and `parsedInfo`

---

### PUT `/api/applications/:id/status`
Update an application's pipeline status.

**Auth**: Required — **HR only**  
**Body**:
```json
{
  "status": "Interviewing",
  "feedback": "Strong technical background. Moving to next round."
}
```
`status` must be: `Applied` | `Screening` | `Interviewing` | `Offered` | `Rejected`

**Response `200`**: Updated application object

---

### POST `/api/applications/:id/email`
Send a custom email notification to the candidate.

**Auth**: Required — **HR only**  
**Body**:
```json
{
  "subject": "Interview Invitation — Senior React Engineer",
  "body": "Dear Jane, we are pleased to invite you for an interview..."
}
```
**Response `200`**: `{ "message": "Email sent to candidate." }`

---

## 4. Resume Builder

### POST `/api/resume/generate`
Generate an AI-tailored resume using GPT-4o-mini.

**Auth**: Required — **Candidate only**  
**Body**:
```json
{
  "jobTitle": "Senior React Engineer",
  "jobDescription": "We are looking for a senior engineer...",
  "targetRole": "Full-Stack Developer"
}
```

**Response `200`**:
```json
{
  "resume": "# Jane Doe\n\n## Summary\n...",
  "suggestions": ["Add GraphQL experience", "Highlight leadership roles"]
}
```

---

## 5. Interviews

### POST `/api/interviews`
Schedule an interview for an application.

**Auth**: Required — **HR only**  
**Body**:
```json
{
  "applicationId": "app_abc",
  "candidateId": "user_xyz",
  "candidateName": "Jane Doe",
  "jobTitle": "Senior React Engineer",
  "date": "2024-02-15",
  "time": "14:00",
  "interviewer": "John Smith",
  "type": "Technical",
  "meetingLink": "https://meet.google.com/abc-def-ghi"
}
```
`type` must be: `Technical` | `Behavioral` | `System Design` | `HR`

**Response `201`**: Created interview object

---

### GET `/api/interviews`
List all interviews — filters by role automatically.

**Auth**: Required  
**Response `200`**: Array of interview objects

---

### PUT `/api/interviews/:id`
Update an interview (reschedule, status change).

**Auth**: Required  
**Body** (all optional): `{ "date", "time", "status", "meetingLink", "notes" }`  
`status` must be: `Scheduled` | `Completed` | `Cancelled`

**Response `200`**: Updated interview object

---

## 6. Analytics

### GET `/api/analytics/hr`
Get HR dashboard statistics.

**Auth**: Required — **HR only**  
**Response `200`**:
```json
{
  "totalApplicants": 142,
  "openJobs": 8,
  "scheduledInterviews": 12,
  "avgScore": 74,
  "pipeline": {
    "Applied": 45, "Screening": 32, "Interviewing": 28,
    "Offered": 18, "Rejected": 19
  },
  "scoreDistribution": {
    "excellent": 38, "good": 52, "average": 29, "poor": 23
  },
  "recentApplications": [ ... ]
}
```

---

### GET `/api/analytics/activities`
Get the full audit activity log.

**Auth**: Required — **HR only**  
**Response `200`**: Array of activity log entries
```json
[
  {
    "id": "act_xyz",
    "userId": "user_abc",
    "userName": "John Smith",
    "action": "APPLICATION_SUBMITTED",
    "details": "Jane Doe applied for Senior React Engineer",
    "createdAt": "2024-01-16T09:30:00Z"
  }
]
```

---

### GET `/api/analytics/charts`
Get all 6 chart datasets for the Analytics dashboard.

**Auth**: Required — **HR or Admin**  
**Response `200`**:
```json
{
  "applicationsPerMonth": [
    { "month": "Feb '25", "count": 24 }, ...
  ],
  "hiringRate": [
    { "month": "Feb '25", "rate": 12, "applications": 24, "offers": 3 }, ...
  ],
  "topSkills": [
    { "skill": "React", "count": 48 }, ...
  ],
  "topCompanies": [
    { "company": "Acme Corp", "count": 15 }, ...
  ],
  "mostAppliedJobs": [
    { "title": "Senior React Engineer", "count": 34 }, ...
  ],
  "interviewRatio": {
    "totalApplications": 142,
    "totalInterviews": 52,
    "interviewRate": 37,
    "offerRate": 13,
    "rejectionRate": 18,
    "breakdown": [ ... ]
  }
}
```

---

## 7. Notifications

### GET `/api/notifications`
Get all notifications for the authenticated user.

**Auth**: Required  
**Response `200`**: Array of notification objects
```json
[
  {
    "id": "notif_xyz",
    "userId": "user_abc",
    "type": "APPLICATION_UPDATE",
    "title": "Application Status Updated",
    "message": "Your application for Senior React Engineer has moved to Interviewing.",
    "isRead": false,
    "createdAt": "2024-01-16T12:00:00Z"
  }
]
```

---

### PUT `/api/notifications/read-all`
Mark all notifications as read.

**Auth**: Required  
**Response `200`**: `{ "message": "All notifications marked as read." }`

---

### PUT `/api/notifications/:id/read`
Mark a single notification as read.

**Auth**: Required  
**Response `200`**: Updated notification object

---

## 8. Admin — Users

### GET `/api/admin/users`
Get all system users (passwords excluded).

**Auth**: Required — **Admin only**  
**Response `200`**: Array of user objects

---

### PUT `/api/admin/users/:id`
Update any user's profile or role.

**Auth**: Required — **Admin only**  
**Body**: `{ "name", "email", "role", "phone", "bio" }`  
**Response `200`**: Updated user object

---

### DELETE `/api/admin/users/:id`
Delete a user from the system. Cannot delete own account.

**Auth**: Required — **Admin only**  
**Response `200`**: `{ "message": "User deleted successfully." }`

---

## 9. Admin — Jobs

### GET `/api/admin/jobs`
Get all platform-wide job listings.

**Auth**: Required — **Admin only**  
**Response `200`**: Array of all jobs

---

### PUT `/api/admin/jobs/:id`
Admin override to update any job listing.

**Auth**: Required — **Admin only**  
**Body**: Job fields (all optional)  
**Response `200`**: Updated job object

---

### DELETE `/api/admin/jobs/:id`
Delete any job listing system-wide.

**Auth**: Required — **Admin only**  
**Response `200`**: `{ "message": "Job listing deleted successfully." }`

---

### GET `/api/admin/candidates`
Get the full candidate registry with application histories.

**Auth**: Required — **HR or Admin**  
**Response `200`**:
```json
[
  {
    "id": "user_xyz",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "skills": ["React", "Node.js"],
    "applicationsCount": 4,
    "applications": [
      { "jobTitle": "Senior React Engineer", "status": "Offered", "score": 88, "appliedDate": "..." }
    ]
  }
]
```

---

## 10. Admin — Analytics & Revenue

### GET `/api/admin/analytics`
Get system-wide aggregate statistics.

**Auth**: Required — **Admin only**  
**Response `200`**:
```json
{
  "userStats": { "totalUsers": 256, "candidates": 210, "companies": 44, "admins": 2 },
  "jobStats": { "totalJobs": 38, "open": 26, "closed": 12 },
  "applicationStats": { "totalApplications": 864, "offered": 112, "rejected": 203, ... },
  "interviewStats": { "totalInterviews": 318, "completed": 189, "scheduled": 94, "cancelled": 35 },
  "avgScore": 71
}
```

---

### GET `/api/admin/reports`
Get detailed department-level reports and performance metrics.

**Auth**: Required — **Admin only**  
**Response `200`**: Department job distribution, average scores by department, user metrics

---

### GET `/api/admin/activities`
Get all system audit activity logs.

**Auth**: Required — **Admin only**  
**Response `200`**: Array of all activity log entries

---

### GET `/api/admin/revenue`
Get simulated platform billing and subscription metrics.

**Auth**: Required — **Admin only**  
**Response `200`**:
```json
{
  "billingStats": {
    "totalRevenue": 142450,
    "monthlyRecurringRevenue": 18400,
    "activeSubscriptions": 48,
    "growthRate": 14.8
  },
  "revenueByMonth": [ { "month": "Jan", "revenue": 12500, "subscriptions": 38 }, ... ],
  "revenueByTier": [ { "name": "Professional ATS Tier", "price": 299, "count": 14 }, ... ],
  "recentTransactions": [ ... ]
}
```

---

## 11. Health Check

### GET `/api/health`
Check if the API server is running.

**Auth**: None  
**Response `200`**:
```json
{
  "status": "ok",
  "time": "2024-01-16T09:00:00.000Z"
}
```

---

## 12. Error Responses

All error responses follow this format:

```json
{
  "error": "Human-readable error message."
}
```

| Status Code | Meaning |
|---|---|
| `400` | Bad Request — missing or invalid fields |
| `401` | Unauthorized — missing or invalid JWT |
| `403` | Forbidden — insufficient role permissions |
| `404` | Not Found — resource does not exist |
| `409` | Conflict — e.g. email already registered |
| `500` | Internal Server Error — unexpected failure |

---

## Rate Limiting

No rate limiting is enforced in the default configuration. For production deployments, consider adding `express-rate-limit` middleware.

---

## Authentication Flow

```
1. POST /api/auth/signup  →  receive { token, refreshToken }
2. Store token in localStorage (key: "ats_token")
3. Include "Authorization: Bearer <token>" in every protected request
4. When token expires → POST /api/auth/refresh-token with refreshToken
5. Logout → remove "ats_token" from localStorage
```
