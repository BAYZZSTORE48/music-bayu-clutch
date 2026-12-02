// Efek 3D: kartu miring mengikuti pointer
const card = document.querySelector('.card');
if (card) {
  addEventListener('pointermove', (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    card.style.setProperty('--ry', `${x * 10}deg`);
    card.style.setProperty('--rx', `${-y * 8}deg`);
  });
}
