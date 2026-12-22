const axios = require('axios');
const prisma = require('../config/db');
const { readCatalog } = require('./catalogCache');
const { isGpsProduct } = require('../utils/productOptions');

const DEFAULT_GEMINI_MODELS = ['gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'];
const MAX_HISTORY_TURNS = 8;

const STORE_FACTS = {
  brand: 'Advait Teleservices Pvt. Ltd.',
  phone: '+91 82829 82829',
  email: 'sales@advaitteleservices.com',
  headOffice: 'Office No.522, 5th Floor, Amanora Chambers, Amanora Town Centre East Block, Pune 411028',
  warranty: '1-Year Full Doorstep Replacement Warranty across India',
  shipping: 'Pan-India express dispatch across major Indian cities & towns.',
  returns: 'Covered under our 1-Year Warranty & return policy (visit /returns for claim steps).',
  simOptions: 'Pre-installed Vodafone Vi 4G M2M IoT SIM, Airtel 4G IoT SIM, or Without SIM (bring your own active 4G M2M SIM) for SIM-enabled GPS & 4G Dashcam units.',
};

const formatRupees = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

async function loadCatalogSnapshot() {
  return readCatalog('storefront-chatbot-catalog', async () => {
    const products = await prisma.product.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        slug: true,
        title: true,
        category: true,
        subtitle: true,
        description: true,
        originalPrice: true,
        sellingPrice: true,
        discountPercent: true,
        primaryImage: true,
        planOptions: true,
        specs: true,
        features: true,
        inStock: true,
        availableStock: true,
      },
    });
    return products.map((product) => ({
      ...product,
      inStock: product.inStock && product.availableStock !== 0,
      hasSimOptions: isGpsProduct(product),
    }));
  });
}

const toCardSuggestion = (product) => ({
  slug: product.slug,
  title: product.title,
  sellingPrice: product.sellingPrice,
  originalPrice: product.originalPrice,
  discountPercent: product.discountPercent,
  primaryImage: product.primaryImage,
  subtitle: product.subtitle,
});

function buildSystemInstruction(products, activeProduct) {
  const catalogLines = products.map((p) => {
    const specsSummary = p.specs && typeof p.specs === 'object'
      ? Object.entries(p.specs).slice(0, 6).map(([k, v]) => `${k}: ${v}`).join('; ')
      : '';
    const plans = Array.isArray(p.planOptions) && p.planOptions.length ? p.planOptions.join(', ') : 'Standard';
    return `- ${p.title} (slug: /product/${p.slug}, category: ${p.category}, price: ${formatRupees(p.sellingPrice)}, MRP: ${formatRupees(p.originalPrice)}, discount: ${p.discountPercent}%, inStock: ${p.inStock ? 'Yes' : 'Out of Stock'}, plans: [${plans}], simSelector: ${p.hasSimOptions ? 'Yes (Without SIM / Vi / Airtel)' : 'No'}): ${p.subtitle}. ${specsSummary}`;
  }).join('\n');

  const activeLine = activeProduct
    ? `\nCURRENTLY VIEWED PAGE PRODUCT: ${activeProduct.title} (/product/${activeProduct.slug}, ${formatRupees(activeProduct.sellingPrice)}). If the customer says "this product" or "this device", they mean ${activeProduct.title}.`
    : '';

  return `You are **Advait AI**, the official customer support & product advisor for **${STORE_FACTS.brand}**.

STRICT RULES (GUARDRAILS):
1. Answer ONLY questions about Advait Teleservices products, vehicle GPS trackers, magnetic trackers, fuel sensors, dashcams, CCTV / solar CCTV setups, prices, SIM plans, warranty, shipping, returns, order support, or contacting our team.
2. If the user asks ANYTHING unrelated to Advait Teleservices (such as current time, weather, news, general knowledge, math, coding, jokes, or other companies), politely refuse in 1-2 short sentences: explain that you can only help with Advait Teleservices products and support.
3. Reply naturally in the same language the customer uses (English, Hindi, Hinglish, Marathi, Tamil, Telugu, Bengali, etc.).
4. Use ONLY the verified live catalog and company facts below — NEVER invent prices, models, discounts, or policies.
5. Keep replies friendly, crisp, and mobile-readable (2-4 short sentences or up to 3 compact bullet points).
6. For greetings ("hi", "hello", "hey") or general conversation, reply warmly in 1-2 short sentences and ask how you can help — do NOT list products, prices, or ask for phone numbers unless the customer specifically asks for them.
7. When recommending a product, mention its exact name and price clearly. Only suggest calling ${STORE_FACTS.phone} or requesting a callback when the customer asks for a callback, phone contact, human support, or bulk pricing.${activeLine}

COMPANY FACTS:
- Support Helpline: ${STORE_FACTS.phone}
- Email: ${STORE_FACTS.email}
- Office: ${STORE_FACTS.headOffice}
- Warranty: ${STORE_FACTS.warranty}
- Shipping & Dispatch: ${STORE_FACTS.shipping} (Details: /shipping, Returns: /returns)
- SIM Options: ${STORE_FACTS.simOptions}

LIVE PRODUCT CATALOG:
${catalogLines}`;
}

function matchRelevantProducts(queryText, products, limit = 3) {
  const q = String(queryText || '').toLowerCase();
  if (!q) return [];

  const tokens = q.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
  const scored = products
    .filter((p) => p.inStock)
    .map((p) => {
      const haystack = `${p.title} ${p.slug} ${p.category} ${p.subtitle} ${p.description || ''}`.toLowerCase();
      let score = 0;
      if (haystack.includes(q)) score += 6;
      for (const token of tokens) {
        if (p.title.toLowerCase().includes(token)) score += 4;
        else if (p.category.toLowerCase().includes(token) || p.slug.toLowerCase().includes(token)) score += 3;
        else if (haystack.includes(token)) score += 1;
      }
      if ((q.includes('car') || q.includes('bike') || q.includes('vehicle') || q.includes('gps')) && p.category === 'vehicle-gps') score += 2;
      if ((q.includes('dash') || q.includes('cam')) && p.category === 'dash-cameras') score += 3;
      if ((q.includes('solar') || q.includes('camera') || q.includes('cctv')) && p.category.includes('cctv')) score += 2;
      if ((q.includes('diesel') || q.includes('fuel') || q.includes('tank')) && p.category === 'fuel-sensors') score += 4;
      if ((q.includes('magnetic') || q.includes('wireless') || q.includes('portable') || q.includes('hidden')) && p.category === 'magnetic-trackers') score += 4;
      return { product: p, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.product.sellingPrice - b.product.sellingPrice);

  return scored.slice(0, limit).map(({ product }) => toCardSuggestion(product));
}

function userAskedForProducts(message) {
  const q = String(message || '').toLowerCase();
  if (!q) return false;
  return /\b(gps|tracker|trackers|tracking|dashcam|dashcams|dash\s*cam|cctv|solar|camera|cameras|fuel\s*sensor|diesel|sensor|obd|magnetic|wireless|wired|a5|v5|cat\s*[12]|device|devices|product|products|catalog|catalogue|model|models|kit|kits|compare|difference|recommend|recommendation|suggest|suggestion|best|price|prices|pricing|cost|rate|kitna|kitne|kimat|keemat|daam|buy|purchase|car|bike|truck|bus|fleet|taxi|cab)\b/i.test(
    q
  );
}

function userAskedForCallback(message) {
  const q = String(message || '').toLowerCase();
  if (!q) return false;
  return /\b(call\s*back|callback|call\s+me|call\s+kar|call\s+karo|phone\s+call|request\s+(?:a\s+)?call|contact|human|agent|representative|executive|manager|expert|specialist|speak\s+(?:to|with)|talk\s+(?:to|with)|phone\s+number|helpline|support\s+number|bulk\s+(?:order|pricing|quote)|dealer)\b/i.test(
    q
  );
}

function isOffTopicQuery(text) {
  const q = text.toLowerCase();
  const domainKeywords = [
    'advait', 'gps', 'track', 'dashcam', 'dash', 'cam', 'cctv', 'solar', 'camera',
    'fuel', 'diesel', 'sensor', 'obd', 'magnetic', 'sim', 'airtel', 'vodafone', 'vi',
    'price', 'cost', 'rate', 'rupee', 'kitna', 'kitne', 'daam', 'kimat', 'keemat',
    'warranty', 'guarantee', 'ship', 'delivery', 'return', 'refund', 'order', 'cart',
    'buy', 'install', 'car', 'bike', 'truck', 'bus', 'fleet', 'taxi', 'cab',
    'support', 'contact', 'call', 'callback', 'phone', 'mail', 'email', 'pune', 'help',
    'hi', 'hello', 'hey', 'namaste', 'good morning', 'good evening', 'thanks', 'thank',
    'a5', 'v5', 'compare', 'difference', 'plan', 'year', 'product', 'shop', 'door', 'security',
  ];
  if (domainKeywords.some((kw) => q.includes(kw))) return false;

  const offTopicSignals = [
    'time now', 'what time', 'current time', 'whats the time', "what's the time", 'date today',
    'weather', 'temperature', 'forecast', 'joke', 'poem', 'story', 'song', 'movie',
    'cricket', 'score', 'news', 'president', 'prime minister', 'capital of',
    'python', 'javascript', 'html', 'code', 'solve ', 'calculate ', 'recipe', 'bitcoin',
  ];
  return offTopicSignals.some((sig) => q.includes(sig));
}

function generateFallbackReply(message, products, activeProduct) {
  const text = String(message || '').trim();
  const q = text.toLowerCase();

  const wantsCallback = userAskedForCallback(text);
  const wantsProducts = userAskedForProducts(text);

  if (isOffTopicQuery(q)) {
    return {
      reply: `Sorry, I can only help with questions about Advait Teleservices products, pricing, GPS/Dashcam/CCTV setup, warranty, and support. Feel free to ask about our devices whenever you need!`,
      suggestions: [],
      suggestCallback: false,
    };
  }

  if (/^(hi|hello|hey|namaste|hii+|good\s*(morning|afternoon|evening))[\s!.]*$/i.test(text)) {
    return {
      reply: activeProduct
        ? `Hi! Welcome to Advait Teleservices. Looking at ${activeProduct.title}? Ask me anything about specs, warranty, or pricing.`
        : `Hi! Welcome to Advait Teleservices. How can I help you today with GPS trackers, dashcams, CCTV kits, SIM plans, or warranty?`,
      suggestions: [],
      suggestCallback: false,
    };
  }

  const hasWord = (pattern) => pattern.test(q);

  if (wantsCallback) {
    return {
      reply: `You can reach our Pune team directly on ${STORE_FACTS.phone} or ${STORE_FACTS.email} — or leave your 10-digit +91 mobile number below and our specialist will call you right back!`,
      suggestions: [],
      suggestCallback: true,
    };
  }

  if (q.includes('compare') && (q.includes('dash') || q.includes('cam'))) {
    const simple = products.find((p) => p.slug === 'simple-dashcam');
    const ai = products.find((p) => p.slug === '4g-ai-gps-dashcam');
    return {
      reply: `• ${ai?.title || '4G AI GPS DASHCAM'} (${formatRupees(ai?.sellingPrice || 11999)}): Cloud 4G live video streaming, GPS + BeiDou location, and tamper-lock SIM/SD bay.\n• ${simple?.title || 'SIMPLE DASHCAM (WITHOUT AI)'} (${formatRupees(simple?.sellingPrice || 12000)}): Full HD 1080p local Wi-Fi app playback & up to 128GB loop storage with zero SIM or cloud fees.`,
      suggestions: [ai, simple].filter(Boolean).map(toCardSuggestion),
      suggestCallback: false,
    };
  }

  if (q.includes('warranty') || q.includes('guarantee') || q.includes('replace')) {
    return {
      reply: `Every Advait product includes our ${STORE_FACTS.warranty}. Need replacement or installation help? Just ask!`,
      suggestions: wantsProducts && activeProduct ? [toCardSuggestion(activeProduct)] : [],
      suggestCallback: false,
    };
  }

  if (q.includes('ship') || q.includes('deliver') || q.includes('dispatch') || q.includes('return') || q.includes('refund')) {
    return {
      reply: `We offer ${STORE_FACTS.shipping} Check /shipping or /returns for full details.`,
      suggestions: [],
      suggestCallback: false,
    };
  }

  if (hasWord(/\b(sim|sims|airtel|vodafone|vi|recharge|plan|plans)\b/)) {
    return {
      reply: `${STORE_FACTS.simOptions} You can select 1-Year, 2-Year, or 3-Year plans right on compatible product pages before adding to cart.`,
      suggestions: wantsProducts
        ? (activeProduct?.hasSimOptions ? [toCardSuggestion(activeProduct)] : matchRelevantProducts('a5 4g dashcam', products, 2))
        : [],
      suggestCallback: false,
    };
  }

  if (activeProduct && hasWord(/\b(this|current|price|spec|specs|stock|detail|details|install|installation)\b/)) {
    return {
      reply: `${activeProduct.title} is currently ${activeProduct.inStock ? 'in stock' : 'temporarily out of stock'} at ${formatRupees(activeProduct.sellingPrice)}. ${activeProduct.subtitle}.`,
      suggestions: [toCardSuggestion(activeProduct)],
      suggestCallback: false,
    };
  }

  if (wantsProducts) {
    const directMatches = matchRelevantProducts(q, products, 3);
    const matched = directMatches.length > 0
      ? directMatches
      : products.filter((p) => p.inStock).slice(0, 3).map(toCardSuggestion);
    if (matched.length > 0) {
      const listText = matched.map((m) => `• ${m.title} — ${formatRupees(m.sellingPrice)}`).join('\n');
      return {
        reply: `Here are the best matching products from our catalog:\n${listText}\nClick any card below to view full specifications, SIM plans, and warranty details.`,
        suggestions: matched,
        suggestCallback: false,
      };
    }
  }

  return {
    reply: `I can help with Advait Teleservices GPS trackers (A5, V5, OBD, magnetic), fuel sensors, dashcams, and CCTV kits — plus SIM options, warranty, and delivery. What would you like to know?`,
    suggestions: [],
    suggestCallback: false,
  };
}

async function callGemini({ message, history, products, activeProduct }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const configuredModel = (process.env.GEMINI_MODEL || '').trim();
  const modelQueue = configuredModel
    ? [configuredModel, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== configuredModel)]
    : DEFAULT_GEMINI_MODELS;

  const contents = [];
  if (Array.isArray(history)) {
    for (const turn of history.slice(-MAX_HISTORY_TURNS)) {
      if (!turn || typeof turn.text !== 'string' || !turn.text.trim()) continue;
      contents.push({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text.trim().slice(0, 500) }],
      });
    }
  }
  contents.push({ role: 'user', parts: [{ text: message }] });

  const payload = {
    system_instruction: { parts: [{ text: buildSystemInstruction(products, activeProduct) }] },
    contents,
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 320,
    },
  };

  for (const model of modelQueue) {
    try {
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        payload,
        {
          timeout: 10_000,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
        }
      );
      const replyText = response.data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || '')
        .join('')
        .trim();
      if (replyText) {
        return { reply: replyText, model };
      }
    } catch (error) {
      const status = error.response?.status;
      if (status === 404) continue;
      break;
    }
  }
  return null;
}

exports.generateAssistantReply = async ({ message, history, currentProductSlug }) => {
  const products = await loadCatalogSnapshot();
  const cleanMessage = String(message || '').trim().slice(0, 500);
  const activeProduct = typeof currentProductSlug === 'string' && currentProductSlug.trim()
    ? products.find((p) => p.slug === currentProductSlug.trim()) || null
    : null;

  const aiResult = await callGemini({ message: cleanMessage, history, products, activeProduct });
  if (aiResult?.reply) {
    const offTopic = isOffTopicQuery(cleanMessage);
    const wantsProducts = !offTopic && userAskedForProducts(cleanMessage);
    const wantsCallback = !offTopic && userAskedForCallback(cleanMessage);

    let matched = [];
    if (wantsProducts) {
      const directMatches = matchRelevantProducts(cleanMessage, products, 3);
      matched = directMatches.length > 0
        ? directMatches
        : matchRelevantProducts(aiResult.reply, products, 3);
    }

    return {
      reply: aiResult.reply,
      mode: 'ai',
      suggestions: matched,
      suggestCallback: wantsCallback,
    };
  }

  const fallback = generateFallbackReply(cleanMessage, products, activeProduct);
  return {
    ...fallback,
    mode: 'fallback',
  };
};
