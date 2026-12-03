const googleId = process.env.GOOGLE_ADS_ID;
const googleLabel = process.env.GOOGLE_ADS_PURCHASE_LABEL;
const metaId = process.env.META_PIXEL_ID;

module.exports = {
  google: /^AW-\d{1,20}$/.test(googleId) && /^[A-Za-z0-9_-]{1,100}$/.test(googleLabel || '')
    ? { id: googleId, purchaseLabel: googleLabel }
    : null,
  meta: /^\d{5,25}$/.test(metaId) ? { id: metaId } : null,
};
