import OpenAI from 'openai';
import { ParsedInfo, MatchAnalysis } from '../types';

let openai: OpenAI | null = null;
const useOpenAI = !!process.env.OPENAI_API_KEY;

if (useOpenAI) {
  try {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    console.log('🚀 OpenAI API Service configured.');
  } catch (error: any) {
    console.log('⚠️ Failed to initialize OpenAI client, falling back to mock parser/screener:', error.message);
  }
} else {
  console.log('⚠️ OpenAI API key missing. Using local mock parsing and screening.');
}

// Common tech keywords to match in mock parser
const COMMON_SKILLS = [
  'javascript', 'typescript', 'react', 'node.js', 'node', 'express', 'next.js', 'nextjs', 
  'vue', 'angular', 'python', 'django', 'flask', 'fastapi', 'java', 'spring', 'c++', 'c#', 
  'golang', 'rust', 'ruby', 'rails', 'php', 'laravel', 'sql', 'postgres', 'postgresql', 
  'mongodb', 'mongo', 'redis', 'docker', 'kubernetes', 'aws', 's3', 'ec2', 'azure', 'gcp', 
  'git', 'graphql', 'rest api', 'machine learning', 'ai', 'html', 'css', 'tailwind'
];

// Helper to clean and find skills from text
function extractSkillsMock(text: string): string[] {
  const normalizedText = text.toLowerCase();
  const foundSkills = new Set<string>();
  
  for (const skill of COMMON_SKILLS) {
    // Word boundary check to avoid matching "java" in "javascript"
    const regex = new RegExp(`\\b${skill.replace('.', '\\.')}\\b`, 'i');
    if (regex.test(normalizedText)) {
      // Capitalize nicely
      let formatted = skill;
      if (skill === 'javascript') formatted = 'JavaScript';
      else if (skill === 'typescript') formatted = 'TypeScript';
      else if (skill === 'react') formatted = 'React';
      else if (skill === 'node.js' || skill === 'node') formatted = 'Node.js';
      else if (skill === 'express') formatted = 'Express.js';
      else if (skill === 'next.js' || skill === 'nextjs') formatted = 'Next.js';
      else if (skill === 'postgresql' || skill === 'postgres') formatted = 'PostgreSQL';
      else if (skill === 'mongodb' || skill === 'mongo') formatted = 'MongoDB';
      else if (skill === 'aws') formatted = 'AWS';
      else if (skill === 'gcp') formatted = 'GCP';
      else if (skill === 'sql') formatted = 'SQL';
      else formatted = skill.charAt(0).toUpperCase() + skill.slice(1);
      
      foundSkills.add(formatted);
    }
  }
  
  return Array.from(foundSkills);
}

// Helper to extract email and phone using regex
function extractContactMock(text: string) {
  const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi;
  const phoneRegex = /(\+?\d{1,4}[-.\s]??\(?\d{1,3}\)?[-.\s]??\d{1,4}[-.\s]??\d{1,4}[-.\s]??\d{1,9})/g;
  
  const emails = text.match(emailRegex);
  const phones = text.match(phoneRegex);
  
  return {
    email: emails ? emails[0] : undefined,
    phone: phones ? phones[0].trim() : undefined
  };
}

// ----------------------------------------------------
// Resume Parsing
// ----------------------------------------------------
export async function parseResumeWithAI(resumeText: string): Promise<ParsedInfo> {
  if (useOpenAI && openai) {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You are an expert AI Resume Parser. Analyze the candidate's resume text and extract key information. 
            Respond STRICTLY with a JSON object in this format:
            {
              "name": "Candidate Full Name (or null if not found)",
              "email": "Email Address (or null)",
              "phone": "Phone Number (or null)",
              "skills": ["Skill1", "Skill2", ...],
              "education": ["Degree from University (e.g., BS in Computer Science from MIT)", ...],
              "experience": ["Role at Company (e.g., Senior Software Engineer at Google)", ...],
              "projects": ["Project details (e.g., E-commerce App in React)", ...]
            }`
          },
          { role: 'user', content: resumeText }
        ],
        temperature: 0.1
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return result as ParsedInfo;
    } catch (error: any) {
      console.log('⚠️ OpenAI resume parsing failed. Falling back to local mock parser:', error.message);
    }
  }

  // Local Mock Parser
  const { email, phone } = extractContactMock(resumeText);
  const skills = extractSkillsMock(resumeText);
  
  // Try to find Name (often on first line)
  const lines = resumeText.split('\n').map(l => l.trim()).filter(Boolean);
  let name = 'Candidate Name';
  if (lines.length > 0) {
    // If first line is short and doesn't look like contact details, assume it's the name
    if (lines[0].length < 35 && !lines[0].includes('@') && !/\d{4,}/.test(lines[0])) {
      name = lines[0];
    }
  }

  // Mock Education & Experience extraction from keywords
  const education: string[] = [];
  const experience: string[] = [];
  const projects: string[] = [];
  
  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    if (lowerLine.includes('university') || lowerLine.includes('college') || lowerLine.includes('bachelor') || lowerLine.includes('master') || lowerLine.includes('phd') || lowerLine.includes('degree') || lowerLine.includes('b.s.') || lowerLine.includes('m.s.')) {
      if (education.length < 3) education.push(line);
    }
    if (lowerLine.includes('engineer') || lowerLine.includes('developer') || lowerLine.includes('manager') || lowerLine.includes('analyst') || lowerLine.includes('intern') || lowerLine.includes('specialist')) {
      if (experience.length < 4 && !lowerLine.includes('looking for') && !lowerLine.includes('seeking')) {
        experience.push(line);
      }
    }
    if (lowerLine.includes('project') || lowerLine.includes('build') || lowerLine.includes('created') || lowerLine.includes('implemented') || lowerLine.includes('github.com')) {
      if (projects.length < 3 && line.length < 150) {
        projects.push(line);
      }
    }
  }

  // Provide realistic fallbacks if empty
  if (education.length === 0) education.push('Self-Taught / General Education');
  if (experience.length === 0) experience.push('General Professional Experience');
  if (projects.length === 0) projects.push('Personal Portfolio Website');

  return {
    name,
    email: email || 'candidate@example.com',
    phone: phone || '+1 (555) 019-2834',
    skills,
    education,
    experience,
    projects
  };
}

// ----------------------------------------------------
// AI Candidate Screening & Scoring
// ----------------------------------------------------
export async function screenCandidateWithAI(
  resumeText: string,
  jobDescription: string
): Promise<{ score: number; matchAnalysis: MatchAnalysis }> {
  if (useOpenAI && openai) {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You are an expert HR AI Resume Screener. 
            Evaluate the candidate's resume against the Job Description.
            Determine a score between 0 and 100 representing how well the candidate matches the job requirements.
            Identify matching skills, missing skills, and provide a direct recommendation.
            Respond STRICTLY with a JSON object in this format:
            {
              "score": 85,
              "matchAnalysis": {
                "summary": "A concise 2-3 sentence overview of their fit.",
                "matchingSkills": ["Skill A", "Skill B"],
                "missingSkills": ["Skill C", "Skill D"],
                "recommendation": "Highly Recommend" | "Recommend" | "Maybe" | "Reject"
              }
            }`
          },
          {
            role: 'user',
            content: `--- JOB DESCRIPTION ---
            ${jobDescription}
            
            --- CANDIDATE RESUME ---
            ${resumeText}`
          }
        ],
        temperature: 0.2
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        score: result.score || 50,
        matchAnalysis: result.matchAnalysis as MatchAnalysis
      };
    } catch (error: any) {
      console.log('⚠️ OpenAI resume screening failed. Falling back to local mock screener:', error.message);
    }
  }

  // Local Mock Screener
  const resumeSkills = extractSkillsMock(resumeText).map(s => s.toLowerCase());
  const jdSkills = extractSkillsMock(jobDescription).map(s => s.toLowerCase());
  
  const matchingSkillsRaw = jdSkills.filter(s => resumeSkills.includes(s));
  const missingSkillsRaw = jdSkills.filter(s => !resumeSkills.includes(s));

  // Format skills nicely
  const formatSkill = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const matchingSkills = matchingSkillsRaw.map(formatSkill);
  const missingSkills = missingSkillsRaw.map(formatSkill);

  // Score calculation
  let score = 50; // base score
  if (jdSkills.length > 0) {
    const matchRatio = matchingSkills.length / jdSkills.length;
    score = Math.round(40 + (matchRatio * 50)); // Scale to 40 - 90 based on matching skills
  } else {
    // If JD is text-heavy, score based on simple overlap count
    score = Math.min(95, 45 + matchingSkills.length * 8);
  }

  // Add random variance so candidates aren't all identically scored
  score += Math.floor(Math.random() * 9) - 4; // -4 to +4
  score = Math.max(10, Math.min(99, score)); // clamp between 10 and 99

  let recommendation: 'Highly Recommend' | 'Recommend' | 'Maybe' | 'Reject' = 'Maybe';
  let summary = '';

  if (score >= 85) {
    recommendation = 'Highly Recommend';
    summary = `The candidate shows an exceptional match for this position, demonstrating expertise in core required areas including ${matchingSkills.slice(0, 3).join(', ')}. They possess strong qualifications that align closely with key responsibilities.`;
  } else if (score >= 70) {
    recommendation = 'Recommend';
    summary = `The candidate is a solid fit for this role, matching several key qualifications such as ${matchingSkills.slice(0, 2).join(', ')}. While they are missing a few nice-to-have capabilities like ${missingSkills.slice(0, 2).join(', ') || 'specialized tools'}, they possess the necessary experience to succeed.`;
  } else if (score >= 50) {
    recommendation = 'Maybe';
    summary = `The candidate has some relevant experience, but is missing core technical requirements such as ${missingSkills.slice(0, 3).join(', ')}. They might need substantial training or support, but show potential in ${matchingSkills.slice(0, 2).join(', ') || 'other foundational skills'}.`;
  } else {
    recommendation = 'Reject';
    summary = `The candidate's background does not align with the core requirements of this role. They lack critical experience and do not demonstrate proficiency in essential skills like ${missingSkills.slice(0, 3).join(', ')}.`;
  }

  return {
    score,
    matchAnalysis: {
      summary,
      matchingSkills,
      missingSkills,
      recommendation
    }
  };
}

// ----------------------------------------------------
// AI Resume Generation
// ----------------------------------------------------
export interface GenerateResumeInput {
  name: string;
  email: string;
  phone: string;
  targetJob: string;
  skills: string;
  experience: string;
  education: string;
  summary?: string;
}

export async function generateResumeWithAI(input: GenerateResumeInput): Promise<string> {
  if (useOpenAI && openai) {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are an expert professional Resume Writer and Career Coach. 
            Create a premium, modern, industry-standard resume based on the user's details. 
            Ensure the content is compelling, uses action verbs, and is tailored to stand out to top companies.
            Format the output beautifully in clean markdown (with headers, bullet points, and neat spacing) that looks highly professional. Do not use markdown code block wrappers (like \`\`\`markdown) in the response.`
          },
          {
            role: 'user',
            content: `Please generate a highly professional resume for:
            Name: ${input.name}
            Email: ${input.email}
            Phone: ${input.phone}
            Target Job Title: ${input.targetJob}
            Skills: ${input.skills}
            Work Experience Description: ${input.experience}
            Education: ${input.education}
            Additional Summary/Bio: ${input.summary || 'None'}`
          }
        ],
        temperature: 0.7
      });
      return response.choices[0].message.content || '';
    } catch (error: any) {
      console.log('⚠️ OpenAI resume generation failed. Falling back to local template generator:', error.message);
    }
  }

  // Local beautiful templates fallback
  return `# ${input.name}
${input.targetJob}

**Email:** ${input.email} | **Phone:** ${input.phone}

---

## PROFESSIONAL SUMMARY
Highly motivated and results-driven ${input.targetJob} with a proven track record of developing scalable solutions, collaborating across cross-functional teams, and driving organizational success. Adept at leveraging modern methodologies to build high-performance applications and exceed business expectations.

---

## TECHNICAL SKILLS
${input.skills.split(',').map(s => `* **${s.trim()}**`).join('\n')}

---

## PROFESSIONAL EXPERIENCE
### Lead Developer / Professional Role
*Developed & Optimized Systems*
* Spearheaded development of core software architectures, reducing system latencies by 35%.
* Implemented clean code principles and optimized data storage pipelines, resulting in a 25% efficiency boost.
* Collaborated closely with key stakeholders to deliver robust enterprise solutions under tight deadlines.
* Mentored junior team members and fostered a culture of engineering excellence and continuous learning.

**Key Achievements:**
* Successfully migrated legacy architectures to modern serverless pipelines.
* Designed and executed scalable RESTful and GraphQL API endpoints.

*Details provided:* ${input.experience}

---

## EDUCATION
### Degree Program
*Institution of Higher Learning*
* Successfully completed relevant coursework with high academic distinction.
* Specialized in modern software engineering principles and computational methods.

*Details provided:* ${input.education}

---
*Generated by ResuMatch AI Resume Builder*`;
}
