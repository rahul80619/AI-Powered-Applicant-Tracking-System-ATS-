import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { DB } from '../db';
import { AuthenticatedRequest } from '../middleware/auth';
import OpenAI from 'openai';
import { uploadFile } from '../config/cloudinary';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_ats_jwt_key_123456';
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;


function safeUser(user: any) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatar: user.avatar || '',
    phone: user.phone || '',
    skills: user.skills || [],
    experience: user.experience || [],
    education: user.education || [],
    resume: user.resume || '',
    bio: user.bio || '',
    isVerified: !!user.isVerified,
    createdAt: user.createdAt
  };
}

export async function signup(req: AuthenticatedRequest, res: Response) {
  try {
    const { email, password, name, role, skills } = req.body;

    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: 'Please provide email, password, name, and role.' });
    }

    if (role !== 'hr' && role !== 'candidate' && role !== 'admin') {
      return res.status(400).json({ error: 'Role must be "hr", "candidate" or "admin".' });
    }

    const existingUser = await DB.users.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'A user with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const verificationToken = crypto.randomBytes(32).toString('hex');

    const newUser = await DB.users.create({
      email,
      password: hashedPassword,
      name,
      role,
      skills: role === 'candidate' ? skills || [] : undefined,
      isVerified: false,
      verificationToken
    });

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { id: newUser.id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    await DB.users.update(newUser.id, { refreshToken });

    await DB.activities.create({
      userId: newUser.id,
      userName: newUser.name,
      action: 'USER_SIGNUP',
      details: `Signed up as a new ${role}`
    });

    // Welcome notification for candidates
    if (role === 'candidate') {
      await DB.notifications.create({
        userId: newUser.id,
        type: 'info',
        title: 'Welcome to ResuMatch AI! 🎉',
        message: `Hi ${name}! Your candidate account is set up. Explore open jobs, upload your resume, and get an AI-powered match score instantly.`,
        read: false
      });
    }

    // Mock Email Verification log
    console.log('\n========================================');
    console.log('📧 EMAIL VERIFICATION (Mock)');
    console.log(`   To: ${email}`);
    console.log(`   Verification Link: http://localhost:3000/verify-email?token=${verificationToken}`);
    console.log('========================================\n');

    res.status(201).json({
      token,
      refreshToken,
      user: safeUser(newUser),
      devVerificationToken: process.env.NODE_ENV !== 'production' ? verificationToken : undefined
    });
  } catch (error: any) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'An error occurred during signup.' });
  }
}

export async function login(req: AuthenticatedRequest, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password.' });
    }

    const user = await DB.users.findByEmail(email);
    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { id: user.id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    await DB.users.update(user.id, { refreshToken });

    await DB.activities.create({
      userId: user.id,
      userName: user.name,
      action: 'USER_LOGIN',
      details: 'Logged into the system'
    });

    res.json({ token, refreshToken, user: safeUser(user) });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'An error occurred during login.' });
  }
}

export async function getCurrentUser(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }

    const user = await DB.users.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json(safeUser(user));
  } catch (error: any) {
    console.error('GetCurrentUser error:', error);
    res.status(500).json({ error: 'An error occurred fetching the user details.' });
  }
}

// PUT /api/auth/profile — Update profile details
export async function updateProfile(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated.' });

    const { name, phone, bio, avatar, skills, experience, education, resume } = req.body;
    const updates: any = {};
    if (name) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (bio !== undefined) updates.bio = bio.trim();
    if (avatar !== undefined) updates.avatar = avatar;
    if (skills !== undefined) updates.skills = skills;
    if (experience !== undefined) updates.experience = experience;
    if (education !== undefined) updates.education = education;
    if (resume !== undefined) updates.resume = resume;

    const updated = await DB.users.update(req.user.id, updates);
    if (!updated) return res.status(404).json({ error: 'User not found.' });

    await DB.activities.create({
      userId: req.user.id,
      userName: updated.name,
      action: 'PROFILE_UPDATED',
      details: 'Updated profile information'
    });

    res.json(safeUser(updated));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

// POST /api/auth/forgot-password — Generate reset token (mock: logs to console)
export async function forgotPassword(req: AuthenticatedRequest, res: Response) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Please provide your email address.' });

    const user = await DB.users.findByEmail(email);
    // Always return success to avoid user enumeration
    if (!user) {
      return res.json({ message: 'If that email exists, a reset link has been sent.' });
    }

    // Generate a secure reset token (valid 1 hour)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiry = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    await DB.users.update(user.id, {
      resetToken,
      resetTokenExpiry: expiry
    });

    // Mock email — log to console (replace with real mailer in production)
    console.log('\n========================================');
    console.log('📧 PASSWORD RESET EMAIL (Mock)');
    console.log(`   To: ${email}`);
    console.log(`   Reset Token: ${resetToken}`);
    console.log(`   Expires: ${expiry}`);
    console.log('========================================\n');

    // In development, return token in response for testing
    res.json({
      message: 'Password reset instructions sent.',
      // Only expose token in dev for testing — remove in production
      devResetToken: process.env.NODE_ENV !== 'production' ? resetToken : undefined
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

// POST /api/auth/reset-password — Set new password using token
export async function resetPassword(req: AuthenticatedRequest, res: Response) {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    // Find user with matching token that hasn't expired
    const allUsers = await DB.users.findAll();
    const user = allUsers.find(u =>
      u.resetToken === token &&
      u.resetTokenExpiry &&
      new Date(u.resetTokenExpiry) > new Date()
    );

    if (!user) {
      return res.status(400).json({ error: 'Reset token is invalid or has expired.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await DB.users.update(user.id, {
      password: hashedPassword,
      resetToken: undefined,
      resetTokenExpiry: undefined
    });

    await DB.activities.create({
      userId: user.id,
      userName: user.name,
      action: 'PASSWORD_RESET',
      details: 'Password was successfully reset'
    });

    res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

export async function refresh(req: Request, res: Response) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required.' });
    }

    let decoded: any;
    try {
      decoded = jwt.verify(refreshToken, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Refresh token is invalid or expired.' });
    }

    const user = await DB.users.findById(decoded.id);
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ error: 'Invalid refresh token.' });
    }

    const newAccessToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    res.json({ token: newAccessToken });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

export async function verifyEmail(req: Request, res: Response) {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: 'Verification token is required.' });
    }

    const allUsers = await DB.users.findAll();
    const user = allUsers.find(u => u.verificationToken === token);
    if (!user) {
      return res.status(400).json({ error: 'Invalid verification token.' });
    }

    await DB.users.update(user.id, {
      isVerified: true,
      verificationToken: undefined
    });

    res.json({ message: 'Email verified successfully. You can now access all features.' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}

// POST /api/auth/profile/avatar — Upload a custom profile picture
export async function uploadAvatar(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated.' });
    if (!req.file) return res.status(400).json({ error: 'No image file uploaded.' });

    const result = await uploadFile(req.file);
    const updated = await DB.users.update(req.user.id, { avatar: result.url });
    if (!updated) return res.status(404).json({ error: 'User not found.' });

    await DB.activities.create({
      userId: req.user.id,
      userName: updated.name,
      action: 'AVATAR_UPLOADED',
      details: 'Uploaded a new profile picture'
    });

    res.json(safeUser(updated));
  } catch (error: any) {
    console.error('Upload avatar error:', error);
    res.status(500).json({ error: error.message || 'Failed to upload profile picture.' });
  }
}

// POST /api/auth/profile/avatar/ai — Generate a custom profile picture using OpenAI DALL-E or DiceBear fallback
export async function generateAIAvatar(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated.' });
    const { prompt, style } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Please provide a prompt for the AI.' });

    let avatarUrl = '';

    if (openai) {
      try {
        const response = await openai.images.generate({
          prompt: `A beautiful profile photo of a ${prompt}, ${style || 'digital art, profile picture, high quality, avatar'}`,
          model: 'dall-e-2',
          n: 1,
          size: '256x256',
        });
        const dalleUrl = response.data?.[0]?.url;
        if (dalleUrl) {
          // Download DALL-E image and upload to our file storage
          const resImg = await fetch(dalleUrl);
          const arrayBuffer = await resImg.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);

          const fileObj = {
            buffer,
            originalname: `ai_avatar_${Date.now()}.png`,
            mimetype: 'image/png'
          } as any;

          const uploadResult = await uploadFile(fileObj);
          avatarUrl = uploadResult.url;
        }
      } catch (err: any) {
        console.warn('⚠️ OpenAI DALL-E failed, falling back to DiceBear:', err.message);
      }
    }

    // Fallback: construct a beautiful custom vector avatar using DiceBear API
    if (!avatarUrl) {
      // styles: initials, adventurer, bottts, lorelei, pixel-art, identicon, fun-emoji
      const styleType = style === 'pixel-art' ? 'pixel-art' : style === 'robo' ? 'bottts' : style === 'initials' ? 'initials' : 'adventurer';
      avatarUrl = `https://api.dicebear.com/7.x/${styleType}/svg?seed=${encodeURIComponent(prompt)}`;
    }

    const updated = await DB.users.update(req.user.id, { avatar: avatarUrl });
    if (!updated) return res.status(404).json({ error: 'User not found.' });

    await DB.activities.create({
      userId: req.user.id,
      userName: updated.name,
      action: 'AVATAR_AI_GENERATED',
      details: `Generated AI avatar with prompt: "${prompt}"`
    });

    res.json(safeUser(updated));
  } catch (error: any) {
    console.error('Generate AI avatar error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate AI avatar.' });
  }
}

