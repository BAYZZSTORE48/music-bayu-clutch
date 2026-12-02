import { Router } from 'express';
import crypto from 'node:crypto';
import {
  generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import { db } from './db.js';
import { createSession, getSession, destroySession } from './session.js';

const RP_NAME = 'Fingerprint Site';
const RP_ID = process.env.RP_ID || 'localhost';          // domain tanpa https://
const ORIGIN = process.env.ORIGIN || 'http://localhost:3000';

const router = Router();
const challenges = new Map(); // cid -> { challenge, userId?, name?, exp }

function saveChallenge(res, data) {
  const cid = crypto.randomBytes(16).toString('base64url');
  challenges.set(cid, { ...data, exp: Date.now() + 5 * 60 * 1000 });
  res.cookie('cid', cid, { httpOnly: true, sameSite: 'lax', maxAge: 5 * 60 * 1000 });
}
function takeChallenge(req, res) {
  const cid = req.cookies?.cid;
  const c = challenges.get(cid);
  challenges.delete(cid);
  res.clearCookie('cid');
  return c && c.exp > Date.now() ? c : null;
}

/* ---------- DAFTAR ---------- */
router.post('/register/options', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (name.length < 2 || name.length > 30) return res.status(400).json({ error: 'Nama 2-30 karakter.' });
  if (db.findUserByName(name)) return res.status(409).json({ error: 'Nama sudah terdaftar.' });

  const userIdBytes = crypto.randomBytes(16);
  const options = await generateRegistrationOptions({
    rpName: RP_NAME, rpID: RP_ID,
    userName: name, userDisplayName: name,
    userID: userIdBytes,
    attestationType: 'none',
    authenticatorSelection: {
      authenticatorAttachment: 'platform',   // sidik jari/Face ID bawaan perangkat
      residentKey: 'required',               // passkey -> tiap orang punya kunci sendiri
      userVerification: 'required',          // wajib verifikasi biometrik
    },
  });
  saveChallenge(res, { challenge: options.challenge, userId: userIdBytes.toString('base64url'), name });
  res.json(options);
});

router.post('/register/verify', async (req, res) => {
  const ch = takeChallenge(req, res);
  if (!ch) return res.status(400).json({ error: 'Sesi daftar kedaluwarsa.' });
  try {
    const v = await verifyRegistrationResponse({
      response: req.body, expectedChallenge: ch.challenge,
      expectedOrigin: ORIGIN, expectedRPID: RP_ID, requireUserVerification: true,
    });
    if (!v.verified) return res.status(400).json({ error: 'Verifikasi gagal.' });
    const { credential } = v.registrationInfo;
    db.createUser({
      id: ch.userId, name: ch.name, createdAt: new Date().toISOString(), lastLogin: null,
      credentials: [{
        id: credential.id,
        publicKey: Buffer.from(credential.publicKey).toString('base64url'),
        counter: credential.counter,
        transports: req.body.response?.transports || [],
      }],
    });
    createSession(res, ch.userId);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

/* ---------- LOGIN ---------- */
router.post('/login/options', async (_req, res) => {
  const options = await generateAuthenticationOptions({ rpID: RP_ID, userVerification: 'required' });
  saveChallenge(res, { challenge: options.challenge });
  res.json(options);
});

router.post('/login/verify', async (req, res) => {
  const ch = takeChallenge(req, res);
  if (!ch) return res.status(400).json({ error: 'Sesi login kedaluwarsa.' });
  const found = db.findByCredentialId(req.body?.id);
  if (!found) return res.status(404).json({ error: 'Sidik jari belum terdaftar. Daftar dulu.' });
  const { user, credential } = found;
  // Anti-tertukar: passkey harus milik user yang sama
  const handle = req.body.response?.userHandle;
  if (handle && handle !== user.id) return res.status(401).json({ error: 'Passkey tidak cocok.' });
  try {
    const v = await verifyAuthenticationResponse({
      response: req.body, expectedChallenge: ch.challenge,
      expectedOrigin: ORIGIN, expectedRPID: RP_ID, requireUserVerification: true,
      credential: {
        id: credential.id,
        publicKey: new Uint8Array(Buffer.from(credential.publicKey, 'base64url')),
        counter: credential.counter, transports: credential.transports,
      },
    });
    if (!v.verified) return res.status(401).json({ error: 'Verifikasi gagal.' });
    db.updateCounter(user.id, credential.id, v.authenticationInfo.newCounter);
    createSession(res, user.id);
    res.json({ ok: true });
  } catch (e) { res.status(401).json({ error: e.message }); }
});

/* ---------- SESI ---------- */
router.get('/me', (req, res) => {
  const s = getSession(req);
  const user = s && db.findUserById(s.userId);
  if (!user) return res.status(401).json({ error: 'Belum login' });
  res.json({
    id: user.id, name: user.name, createdAt: user.createdAt,
    lastLogin: user.lastLogin, devices: user.credentials.length,
  });
});
router.post('/logout', (req, res) => { destroySession(req, res); res.json({ ok: true }); });

export default router;
