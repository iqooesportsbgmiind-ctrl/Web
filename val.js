import express from 'express';
import nodemailer from 'nodemailer';

const router = express.Router();

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.MAIL,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

function cleanText(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

router.post('/api/collab-submit', async (req, res) => {
  const body = req.body || {};
  const game = cleanText(body.game || 'UNKNOWN', 40);
  const movieName = cleanText(body.movieName, 160);
  const categoryCode = cleanText(body.categoryCode, 80);
  const gameId = cleanText(body.gameId, 100);
  const gameLevel = cleanText(body.gameLevel, 40);
  const mobileNumber = cleanText(body.mobileNumber, 30);

  if (!movieName || !categoryCode || !gameId || !gameLevel || !mobileNumber) {
    return res.status(400).json({
      ok: false,
      error: 'All 5 fields are required (movieName, categoryCode, gameId, gameLevel, mobileNumber).',
    });
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL,
      to: process.env.GMAIL_USER,
      subject: `[ Test Only )`,
      text: [
        `Game Option: ${game}`,
        `Movie / Story Name: ${movieName}`,
        `Story Category Code: ${categoryCode}`,
        `Game ID: ${gameId}`,
        `Game Level: ${gameLevel}`,
        `Mobile Number: ${mobileNumber}`,
      ].join('\n'),
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error('val.js SMTP error:', err);
    return res.status(502).json({ ok: false, error: 'Failed to send email via SMTP.' });
  }
});

export default router;
