import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'db.json');

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch { return { users: {} }; }
}
function save(db) { fs.writeFileSync(FILE, JSON.stringify(db, null, 2)); }

export const db = {
  findUserById: (id) => load().users[id] || null,
  findUserByName: (name) =>
    Object.values(load().users).find((u) => u.name.toLowerCase() === name.toLowerCase()) || null,
  findByCredentialId(credId) {
    for (const u of Object.values(load().users)) {
      const c = u.credentials.find((c) => c.id === credId);
      if (c) return { user: u, credential: c };
    }
    return null;
  },
  createUser(user) { const d = load(); d.users[user.id] = user; save(d); },
  updateCounter(userId, credId, counter) {
    const d = load();
    const c = d.users[userId].credentials.find((c) => c.id === credId);
    c.counter = counter;
    d.users[userId].lastLogin = new Date().toISOString();
    save(d);
  },
};
