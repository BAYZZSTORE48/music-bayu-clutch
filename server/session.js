import crypto from 'node:crypto';

const sessions = new Map(); // token -> { userId, exp }
const TTL = 1000 * 60 * 60 * 8; // 8 jam

export function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(token, { userId, exp: Date.now() + TTL });
  res.cookie('sid', token, { httpOnly: true, sameSite: 'lax', maxAge: TTL });
}

export function getSession(req) {
  const s = sessions.get(req.cookies?.sid);
  if (!s) return null;
  if (s.exp < Date.now()) { sessions.delete(req.cookies.sid); return null; }
  return s;
}

export function destroySession(req, res) {
  sessions.delete(req.cookies?.sid);
  res.clearCookie('sid');
}
