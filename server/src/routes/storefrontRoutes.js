const router = require('express').Router();
const { sharedAuthLimit } = require('../services/authThrottle');
const storefrontController = require('../controllers/storefrontController');
const { recordVisit } = require('../services/storefrontVisits');
const purchaseTracking = require('../config/purchaseTracking');

const visitIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

router.post('/views', sharedAuthLimit('storefront-views', 120, 60_000), async (req, res) => {
  const { visitId } = req.body || {};
  if (typeof visitId !== 'string' || visitId.length !== 36 || !visitIdPattern.test(visitId)) {
    return res.status(400).json({ success: false, message: 'Invalid visit identifier.' });
  }

  const result = await recordVisit(visitId.toLowerCase());
  if (!result) return res.status(503).json({ success: false, message: 'Visit counter is temporarily unavailable.' });
  return res.json(result);
});

router.post('/callback', sharedAuthLimit('storefront-callback', 15, 60_000), storefrontController.requestTeamCallback);
router.post('/chat', sharedAuthLimit('storefront-chat', 30, 60_000), storefrontController.chatWithAssistant);
router.get('/purchase-tracking', (_req, res) => res.json(purchaseTracking));

module.exports = router;
