import QRCode from 'qrcode';

export const getPublicFormUrl = (slug) => {
  const configuredBase = import.meta.env.VITE_PUBLIC_APP_URL;
  const base = (configuredBase || window.location.origin).replace(/\/+$/, '');
  return `${base}/apply/${slug}`;
};

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const wrapLines = (ctx, text, maxWidth, maxLines = 2) => {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
};

export const generatePGQrCardDataUrl = async (pg) => {
  const formUrl = getPublicFormUrl(pg.slug || pg.id);
  const width = 900;
  const height = 1180;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Background (Slate 50)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 36);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  // Top Indigo Header
  ctx.save();
  drawRoundedRect(ctx, 36, 36, width - 72, 230, 36);
  ctx.clip();
  ctx.fillStyle = '#4f46e5';
  ctx.fillRect(36, 36, width - 72, 230);
  ctx.fillStyle = '#818cf8';
  ctx.fillRect(36, 256, width - 72, 10);
  ctx.restore();

  // Brand Title
  ctx.fillStyle = '#e0e7ff';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STAYEASE • PG APPLICATION', width / 2, 104);

  // PG Name
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  const nameLines = wrapLines(ctx, pg.name, width - 160, 1);
  ctx.fillText(nameLines[0] || pg.name, width / 2, 166);

  // PG Address
  ctx.fillStyle = '#e0e7ff';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  const addrLines = wrapLines(ctx, pg.address, width - 160, 2);
  addrLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, 208 + idx * 28);
  });

  // QR Container Box
  const qrBoxSize = 500;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = 320;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 28);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c7d2fe';
  ctx.stroke();

  // Render scannable QR code onto offscreen canvas
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, formUrl, {
    width: 440,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#312e81',
      light: '#ffffff',
    },
  });
  ctx.drawImage(qrCanvas, qrBoxX + 30, qrBoxY + 30, 440, 440);

  // Scan label
  drawRoundedRect(ctx, 240, 858, 420, 52, 26);
  ctx.fillStyle = '#4f46e5';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('Scan to Apply for Room / Bed', width / 2, 892);

  // Owner Contact Box
  drawRoundedRect(ctx, 86, 946, width - 172, 148, 22);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('OWNER CONTACT DETAILS', width / 2, 984);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(pg.owner?.name || 'PG Owner', width / 2, 1028);

  ctx.fillStyle = '#4f46e5';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(pg.owner?.phone || '', width / 2, 1068);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    formUrl,
  };
};

export const downloadQrDataUrl = (dataUrl, slug) => {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${slug || 'pg'}-qr.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
