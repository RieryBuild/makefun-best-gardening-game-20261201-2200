// VERDANT VALE — plant portraits. One job: draw any crop at any growth
// stage (0 seeds … 4 ready) with one parametric drawing per crop. The
// renderer and the inventory icons both use these.
export function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPlant(ctx, crop, stage, x, y, s, t) {
  const sway = Math.sin(t * 1.4 + x * 0.05) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.scale(s, s);
  const leaf = crop.leaf;
  if (stage === 0) {
    // seeds: three dots pressed into the soil
    ctx.fillStyle = '#e8d9b0';
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.arc(dx, -2, 2.6, 0, Math.PI * 2); ctx.fill(); }
  } else if (stage === 1) {
    // sprout: two small leaves
    drawLeaf(ctx, -3, 0, 10, -0.7, leaf);
    drawLeaf(ctx, 3, 0, 10, 0.7, leaf);
    ctx.strokeStyle = '#4c8a3f';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6); ctx.stroke();
  } else if (stage === 2) {
    // growing: young leaves, no fruit yet
    drawLeaf(ctx, -6, 0, 16, -0.8, leaf);
    drawLeaf(ctx, 6, 0, 16, 0.8, leaf);
    drawLeaf(ctx, 0, -2, 18, 0, leaf);
    ctx.strokeStyle = '#3e7d33';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.stroke();
  } else if (crop.id === 'radish') {
    drawLeaf(ctx, -7, -4, 18, -0.9, leaf);
    drawLeaf(ctx, 7, -4, 18, 0.9, leaf);
    drawLeaf(ctx, 0, -6, 20, 0, leaf);
    ctx.fillStyle = stage === 4 ? '#d94f5c' : '#c96a72';
    ctx.beginPath(); ctx.arc(0, 2, stage === 4 ? 11 : 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(-3, -1, 3, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'lettuce') {
    for (let i = 0; i < 5; i += 1) {
      const a = -1.1 + i * 0.55;
      drawLeaf(ctx, Math.sin(a) * 6, -2, stage === 4 ? 22 : 16, a, i % 2 ? leaf : '#8fd45e');
    }
    ctx.fillStyle = stage === 4 ? '#a5e06b' : '#7cc24a';
    ctx.beginPath(); ctx.arc(0, -4, stage === 4 ? 10 : 7, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'carrot') {
    for (let i = 0; i < 4; i += 1) drawLeaf(ctx, -6 + i * 4, -2, 18, -0.7 + i * 0.45, leaf);
    ctx.fillStyle = '#ef7d2e';
    ctx.beginPath();
    ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(0, stage === 4 ? 14 : 8);
    ctx.closePath(); ctx.fill();
  } else if (crop.id === 'tomato') {
    drawLeaf(ctx, -9, -2, 16, -0.9, leaf);
    drawLeaf(ctx, 9, -2, 16, 0.9, leaf);
    drawLeaf(ctx, 0, -6, 18, 0, '#5aa843');
    ctx.fillStyle = stage === 4 ? '#e23b2e' : '#7fae4e';
    for (const [dx, dy, r] of [[-7, 2, 6], [7, 2, 6], [0, -6, 7]]) {
      ctx.beginPath(); ctx.arc(dx, dy, stage === 4 ? r : r * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 4) {
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.arc(-9, 0, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = '#4c8a3f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, stage === 4 ? -34 : -22); ctx.stroke();
    drawLeaf(ctx, -5, -12, 14, -0.9, leaf);
    drawLeaf(ctx, 5, -12, 14, 0.9, leaf);
    const hy = stage === 4 ? -40 : -26;
    const hr = stage === 4 ? 13 : 7;
    ctx.fillStyle = '#f2b705';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * hr, hy + Math.sin(a) * hr, 5, 3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a1f';
    ctx.beginPath(); ctx.arc(0, hy, hr * 0.62, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'pumpkin') {
    drawLeaf(ctx, -8, -2, 16, -0.8, leaf);
    drawLeaf(ctx, 8, -2, 16, 0.8, leaf);
    ctx.fillStyle = stage === 4 ? '#e8862e' : '#9ab85a';
    ctx.beginPath();
    ctx.ellipse(0, 2, stage === 4 ? 14 : 8, stage === 4 ? 10 : 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,10,0.5)';
    ctx.lineWidth = 1.5;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(dx, -6); ctx.quadraticCurveTo(dx, 2, dx, 10); ctx.stroke();
    }
  }
  ctx.restore();
}
