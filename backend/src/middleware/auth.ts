import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_ats_jwt_key_123456';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: 'hr' | 'candidate' | 'admin';
    name: string;
  };
}

export function authenticateJWT(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1]; // Bearer <token>

    jwt.verify(token, JWT_SECRET, (err, decoded: any) => {
      if (err) {
        return res.status(403).json({ error: 'Token is invalid or expired.' });
      }

      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        name: decoded.name
      };
      next();
    });
  } else {
    res.status(401).json({ error: 'Authorization header is missing.' });
  }
}

export function requireRole(role: 'hr' | 'candidate' | 'admin' | Array<'hr' | 'candidate' | 'admin'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }

    const roles = Array.isArray(role) ? role : [role];
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Forbidden: Requires one of: ${roles.map(r => r.toUpperCase()).join(', ')}.` });
    }

    next();
  };
}
