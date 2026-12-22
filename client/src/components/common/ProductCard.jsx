import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, LoaderCircle, Check, Star } from 'lucide-react';
import { useCart } from '../../context/CartContext';

const BOX_IMAGE_BY_SLUG = {
  'a5-device': '/products/a5-device-box.jpg',
  'v5-device': '/products/v5-device-box.jpg',
  'obd-device': '/products/obd-device-box.jpg',
  'fuel-sensor-ble': '/products/fuel-sensor-ble-box.jpg',
  'magnetic-tracker': '/products/magnetic-tracker-box.jpg',
  'magnetic-tracker-voice': '/products/magnetic-tracker-voice-box.jpg',
  '4g-ai-gps-dashcam': '/products/simple-dashcam-box.jpg',
  'simple-dashcam': '/products/simple-dashcam-box.jpg',
};

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const defaultPlan = Array.isArray(product?.planOptions) && product.planOptions.length > 0
    ? product.planOptions[0]
    : '1 Year';
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [boxFailed, setBoxFailed] = useState(false);

  if (!product) return null;

  const preferredBoxImage = BOX_IMAGE_BY_SLUG[product.slug];
  const cardImage = (!boxFailed && preferredBoxImage) ? preferredBoxImage : product.primaryImage;

  const handleAddToCart = async () => {
    if (isAdding || product.inStock === false) return;
    setIsAdding(true);
    const added = await addToCart(product, defaultPlan, 1);
    setIsAdding(false);
    if (added) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1600);
    }
  };

  const savings = product.originalPrice > product.sellingPrice
    ? product.originalPrice - product.sellingPrice
    : 0;
  const ratingValue = Number(product.rating || 0);
  const reviewTotal = Number(product.reviewCount || 0);

  return (
    <article className="product-editorial group flex h-full flex-col">
      <div className="product-editorial__image-panel">
        {product.discountPercent > 0 && (
          <div className="product-editorial__topline">
            <span className="product-editorial__discount">{product.discountPercent}% OFF</span>
          </div>
        )}

        <Link to={`/product/${product.slug}`} className="product-editorial__image-link" aria-label={`View ${product.title}`}>
          <img
            src={cardImage}
            alt={product.title}
            loading="lazy"
            onError={() => {
              if (!boxFailed && preferredBoxImage) setBoxFailed(true);
            }}
          />
        </Link>
      </div>

      <div className="product-editorial__details">
        <div className="product-editorial__meta flex items-center justify-between gap-2">
          {ratingValue > 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#172536]">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span>{ratingValue.toFixed(1)}</span>
              {reviewTotal > 0 && <span className="font-medium text-gray-500">({reviewTotal})</span>}
            </span>
          ) : (
            <span />
          )}
          <span className={`product-editorial__stock ${product.inStock === false ? 'product-editorial__stock--empty' : ''}`}>
            {product.inStock === false ? 'Out of stock' : 'In stock'}
          </span>
        </div>

        <Link to={`/product/${product.slug}`} className="product-editorial__name" title={product.title}>
          {product.title}
        </Link>

        <p className="product-editorial__subtitle">{product.subtitle || product.description}</p>
        
        <div className="product-editorial__price-wrap">
          <div className="product-editorial__price">
            <span className="product-editorial__price-main">₹{product.sellingPrice.toLocaleString('en-IN')}</span>
            {product.originalPrice > product.sellingPrice && (
              <del>₹{product.originalPrice.toLocaleString('en-IN')}</del>
            )}
          </div>
          {savings > 0 && (
            <span className="product-editorial__savings">
              Save ₹{savings.toLocaleString('en-IN')}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isAdding || product.inStock === false}
          aria-label={product.inStock === false ? `${product.title} is out of stock` : `Add ${product.title} to cart`}
          className="product-editorial__cart"
        >
          {isAdding ? (
            <>
              <LoaderCircle size={14} strokeWidth={2} className="animate-spin text-brand-200" />
              <span>Adding to Cart...</span>
            </>
          ) : justAdded ? (
            <>
              <Check size={14} strokeWidth={2.4} className="text-brand-200" />
              <span>Added to Cart!</span>
            </>
          ) : product.inStock === false ? (
            <span>Out of Stock</span>
          ) : (
            <>
              <ShoppingBag size={14} strokeWidth={1.8} />
              <span>Add to Cart</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
};

export default ProductCard;
