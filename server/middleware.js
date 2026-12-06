import jwt from 'jsonwebtoken';
import { config } from './config.js';

export function requireAdmin(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Authentication required.' });
  try { req.admin = jwt.verify(token, config.jwtSecret); next(); }
  catch { return res.status(401).json({ message: 'Your session has expired. Please sign in again.' }); }
}

export function validate(fields, body) {
  return fields.every((field) => typeof body[field] === 'string' && body[field].trim());
}
