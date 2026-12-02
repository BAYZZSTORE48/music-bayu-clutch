import { FingerprintPad } from './fingerprint-pad.js';
import { loginPasskey, supported } from './webauthn.js';

fetch('/api/me').then((r) => r.ok && (location.href = '/dashboard'));

const pad = new FingerprintPad(document.getElementById('pad'), {
  onComplete: async () => {
    await loginPasskey();
    location.href = '/dashboard';
  },
});
if (!supported()) { pad.setEnabled(false); pad.setHint('Browser tidak mendukung passkey.', true); }
