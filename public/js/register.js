import { FingerprintPad } from './fingerprint-pad.js';
import { registerPasskey, supported } from './webauthn.js';

const nameInput = document.getElementById('name');
const pad = new FingerprintPad(document.getElementById('pad'), {
  onComplete: async () => {
    await registerPasskey(nameInput.value.trim());
    location.href = '/dashboard';
  },
});

const sync = () => pad.setEnabled(supported() && nameInput.value.trim().length >= 2);
nameInput.addEventListener('input', sync);
sync();
if (!supported()) pad.setHint('Browser tidak mendukung passkey.', true);
