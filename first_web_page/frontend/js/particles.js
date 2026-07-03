// ===========================================================================
// particles.js
// ---------------------------------------------------------------------------
// Draws a network of small glowing dots that drift around and connect with
// lines when they're close together. Purely decorative - runs on its own,
// completely separate from app.js and your actual site logic.
// ===========================================================================

const canvas = document.getElementById('particle-bg');
const ctx = canvas.getContext('2d');
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Create 80 particles at random starting positions with a small random drift speed
for (let i = 0; i < 80; i++) {
  particles.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.6,
    vy: (Math.random() - 0.5) * 0.6
  });
}

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Move and draw each particle, bouncing off the edges of the screen
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
    if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

    ctx.beginPath();
    ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#E2933B';
    ctx.fill();
  });

  // Draw a faint line between any two particles that are close enough
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < 120) {
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = `rgba(226,147,59,${1 - distance / 120})`; // fades out with distance
        ctx.stroke();
      }
    }
  }

  requestAnimationFrame(animate); // schedules the next frame - this is what makes it "live"
}

animate();