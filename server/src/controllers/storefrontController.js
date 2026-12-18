const crypto = require('crypto');
const prisma = require('../config/db');
const { parsePagination } = require('../utils/pagination');
const { generateAssistantReply } = require('../services/chatbotService');

const callbackRequestName = 'Team Callback Request';
const mobilePattern = '^[6-9][0-9]{9}$';
const isIndianMobile = new RegExp(mobilePattern);

const normalizeIndianMobile = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
};

exports.requestTeamCallback = async (req, res) => {
  const { mobileNumber, productTitle, productSlug, source } = req.body || {};
  const normalizedPhone = normalizeIndianMobile(mobileNumber);

  if (!isIndianMobile.test(normalizedPhone)) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid 10-digit Indian mobile number.',
    });
  }

  const safeTitle = typeof productTitle === 'string' ? productTitle.trim().slice(0, 120) : '';
  const safeSlug = typeof productSlug === 'string' ? productSlug.trim().slice(0, 100) : '';
  const safeSource = ['product', 'chat'].includes(source) ? source : 'home';
  const subject = safeTitle ? `Product Query: ${safeTitle}` : 'Product Selection Query';
  const message = safeSlug
    ? `Customer requested a team callback from ${safeSource} page (${safeSlug}) on +91 ${normalizedPhone}.`
    : `Customer requested a team callback from ${safeSource} page on +91 ${normalizedPhone}.`;
  const now = new Date();

  try {
    await prisma.$executeRaw`
      INSERT INTO "quote_requests" ("id", "name", "email", "phone", "subject", "message", "status", "createdAt", "updatedAt")
      VALUES (${crypto.randomUUID()}, ${callbackRequestName}, ${'callback@advaitteleservices.com'}, ${normalizedPhone}, ${subject}, ${message}, ${'NEW'}, ${now}, ${now})
    `;

    return res.status(201).json({
      success: true,
      message: `Thanks! Our team will contact you shortly on +91 ${normalizedPhone}.`,
    });
  } catch (error) {
    console.error('Team callback error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to submit callback request right now. Please try again shortly.',
    });
  }
};

exports.getTeamCallbacksAdmin = async (req, res, next) => {
  let pagination;
  try {
    pagination = parsePagination(req.query);
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }

  const { limit, skip } = pagination;
  try {
    const [requests, [{ totalCount }]] = await Promise.all([
      prisma.$queryRaw`
        SELECT "id", "phone", "subject", "createdAt"
        FROM "quote_requests"
        WHERE "name" = ${callbackRequestName} AND "phone" ~ ${mobilePattern}
        ORDER BY "createdAt" DESC, "id" DESC
        LIMIT ${limit} OFFSET ${skip}
      `,
      prisma.$queryRaw`
        SELECT COUNT(*)::integer AS "totalCount"
        FROM "quote_requests"
        WHERE "name" = ${callbackRequestName} AND "phone" ~ ${mobilePattern}
      `,
    ]);

    return res.json({ success: true, requests, totalPages: Math.max(1, Math.ceil(totalCount / limit)) });
  } catch (error) {
    return next(error);
  }
};

exports.chatWithAssistant = async (req, res) => {
  const { message, history, currentProductSlug } = req.body || {};
  if (typeof message !== 'string' || !message.trim() || message.trim().length > 500) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid question (up to 500 characters).',
    });
  }

  try {
    const result = await generateAssistantReply({ message, history, currentProductSlug });
    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('Chatbot assistant error:', error.message || error);
    return res.status(500).json({
      success: false,
      message: 'Assistant is busy right now. Please try again or call +91 82829 82829.',
    });
  }
};
