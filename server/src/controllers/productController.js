const { Prisma } = require('@prisma/client');
const prisma = require('../config/db');
const { parsePagination } = require('../utils/pagination');
const { isGpsProduct, SIM_OPTION_CARDS, summarizeReviews } = require('../utils/productOptions');
const { readCatalog, invalidateCatalog } = require('../services/catalogCache');

const productCardSelect = {
  id: true, slug: true, title: true, subtitle: true, description: true,
  category: true, originalPrice: true, sellingPrice: true, discountPercent: true,
  planOptions: true, primaryImage: true, inStock: true, availableStock: true, rating: true, reviewCount: true,
};
const productCardColumns = Prisma.join(Object.keys(productCardSelect).map((field) => Prisma.raw(`"${field}"`)));
const withPublicStock = ({ availableStock, ...product }) => availableStock === 0 ? { ...product, inStock: false } : product;

const GPS_GROUP_CATEGORIES = ['vehicle-gps', 'magnetic-trackers', 'fuel-sensors', 'personal-gps'];

exports.getAllProducts = async (req, res) => {
  try {
    const { sort, search, category } = req.query;
    const isVirtualGpsGroup = category === 'gps';
    if (category && typeof category !== 'string') {
      return res.status(400).json({ success: false, message: 'Unknown product category.' });
    }
    if (search && typeof search !== 'string') return res.status(400).json({ success: false, message: 'Invalid product search.' });
    let pagination;
    try { pagination = parsePagination(req.query, { defaultLimit: 24 }); }
    catch (error) { return res.status(400).json({ success: false, message: error.message }); }
    const { page, limit, skip } = pagination;

    let orderBy = [{ createdAt: 'desc' }, { id: 'desc' }];
    if (sort === 'price-asc') orderBy = [{ sellingPrice: 'asc' }, { id: 'asc' }];
    if (sort === 'price-desc') orderBy = [{ sellingPrice: 'desc' }, { id: 'desc' }];
    if (sort === 'name-asc') orderBy = [{ title: 'asc' }, { id: 'asc' }];

    const where = { inStock: true };
    if (category) where.category = isVirtualGpsGroup ? { in: GPS_GROUP_CATEGORIES } : category;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { subtitle: { contains: search, mode: 'insensitive' } },
      ];
    }

    const storefrontOrder = sort === 'storefront' && !category && !search;
    const cacheKey = JSON.stringify(['products', category, search, orderBy, storefrontOrder, page, limit]);
    const payload = await readCatalog(cacheKey, async () => {
      if (category && !isVirtualGpsGroup && !(await prisma.productCategory.findUnique({ where: { id: category }, select: { id: true } }))) {
        return null;
      }
      const productList = storefrontOrder
        ? prisma.$queryRaw`
        SELECT ${productCardColumns}
        FROM "products"
        WHERE "inStock" = true
        ORDER BY CASE
          WHEN "category" ILIKE '%cctv%' OR "slug" ILIKE '%cctv%' OR "title" ILIKE '%cctv%' THEN 3
          WHEN "category" = 'dash-cameras' OR "slug" ~* 'dash[-_ ]?cam' OR "title" ~* 'dash[-_ ]?cam' THEN 2
          WHEN "category" IN ('vehicle-gps', 'magnetic-trackers', 'personal-gps', 'fuel-sensors') THEN 0
          ELSE 1
        END, "createdAt" ASC, "id" ASC
        LIMIT ${limit} OFFSET ${skip}
      `
        : prisma.product.findMany({ where, orderBy, take: limit, skip, select: productCardSelect });

      const [products, totalCount] = await Promise.all([productList, prisma.product.count({ where })]);

      return {
        success: true,
        count: totalCount,
        totalCount,
        page,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
        hasNextPage: page * limit < totalCount,
        products: products.map(withPublicStock),
      };
    });
    if (!payload) return res.status(400).json({ success: false, message: 'Unknown product category.' });
    return res.status(200).json(payload);
  } catch (error) {
    console.error('Get products error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve products.' });
  }
};

async function loadProductDetails(slug) {
  const product = await prisma.product.findFirst({
    where: {
      inStock: true,
      OR: [{ slug }, { id: slug }],
    },
  });

  if (!product) return null;

  let reviews = [];
  if (prisma.productReview?.findMany) {
    reviews = await prisma.productReview.findMany({
      where: { productId: product.id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 50,
      select: {
        id: true,
        reviewerName: true,
        reviewerCity: true,
        vehicleOrUse: true,
        rating: true,
        title: true,
        comment: true,
        verifiedPurchase: true,
        createdAt: true,
      },
    });
  }

  const ratingSummary = reviews.length > 0
    ? summarizeReviews(reviews)
    : { average: product.rating || 5, total: product.reviewCount || 0, counts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };

  return {
    ...withPublicStock(product),
    supportsSimOptions: isGpsProduct(product),
    simOptions: isGpsProduct(product) ? SIM_OPTION_CARDS : [],
    rating: ratingSummary.average,
    reviewCount: ratingSummary.total,
    ratingBreakdown: ratingSummary.counts,
    reviews,
  };
}

exports.getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const product = await readCatalog(`product:${slug}`, () => loadProductDetails(slug));
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
    return res.status(200).json({ success: true, product });
  } catch (error) {
    console.error('Get product details error:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve product details.' });
  }
};

exports.createProductReview = async (req, res) => {
  try {
    const { slug } = req.params;
    const rawRating = Number(req.body?.rating);
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    const vehicleOrUse = typeof req.body?.vehicleOrUse === 'string' ? req.body.vehicleOrUse.trim().slice(0, 80) : '';
    const reviewerCity = typeof req.body?.reviewerCity === 'string' && req.body.reviewerCity.trim()
      ? req.body.reviewerCity.trim().slice(0, 80)
      : (req.user.city || '');

    if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
      return res.status(400).json({ success: false, message: 'Select a rating between 1 and 5 stars.' });
    }
    if (title.length < 3 || title.length > 100) {
      return res.status(400).json({ success: false, message: 'Enter a review title between 3 and 100 characters.' });
    }
    if (comment.length < 8 || comment.length > 800) {
      return res.status(400).json({ success: false, message: 'Write a review comment between 8 and 800 characters.' });
    }

    const product = await prisma.product.findFirst({
      where: { inStock: true, OR: [{ slug }, { id: slug }] },
      select: { id: true, title: true },
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const existingPurchase = await prisma.orderItem.findFirst({
      where: {
        productId: product.id,
        order: { userId: req.user.id, status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } },
      },
      select: { id: true },
    });

    const result = await prisma.$transaction(async (tx) => {
      const review = await tx.productReview.create({
        data: {
          productId: product.id,
          userId: req.user.id,
          reviewerName: req.user.fullName || 'Advait Customer',
          reviewerCity: reviewerCity || null,
          vehicleOrUse: vehicleOrUse || null,
          rating: rawRating,
          title,
          comment,
          verifiedPurchase: Boolean(existingPurchase),
        },
        select: {
          id: true,
          reviewerName: true,
          reviewerCity: true,
          vehicleOrUse: true,
          rating: true,
          title: true,
          comment: true,
          verifiedPurchase: true,
          createdAt: true,
        },
      });

      const allReviews = await tx.productReview.findMany({
        where: { productId: product.id },
        select: { rating: true },
      });
      const summary = summarizeReviews(allReviews);
      await tx.product.update({
        where: { id: product.id },
        data: { rating: summary.average, reviewCount: summary.total },
      });

      return { review, summary };
    });

    invalidateCatalog();
    return res.status(201).json({
      success: true,
      message: 'Thank you for sharing your feedback!',
      review: result.review,
      rating: result.summary.average,
      reviewCount: result.summary.total,
      ratingBreakdown: result.summary.counts,
    });
  } catch (error) {
    console.error('Create product review error:', error);
    return res.status(500).json({ success: false, message: 'Could not submit your review. Please try again.' });
  }
};
