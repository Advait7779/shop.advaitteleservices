import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import { rememberCheckoutOrder } from '../services/purchaseTracking';
import { formatMoney } from '../utils/money';
import { getPlanOptionHeading } from '../utils/productOptions';
import { getOnSiteSetupMessage, getProductDelivery } from '../utils/productDelivery';
import { companyName } from '../utils/branding';
import { 
  ShoppingCart, 
  Trash2, 
  Plus, 
  Minus, 
  MapPin, 
  CreditCard, 
  ArrowRight, 
  Smartphone,
  Edit3, 
  Check, 
  Truck,
  Wrench,
  RotateCcw
} from 'lucide-react';

let razorpayScriptPromise;
const loadRazorpay = () => {
  if (typeof window.Razorpay === 'function') return Promise.resolve();
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => typeof window.Razorpay === 'function'
        ? resolve()
        : reject(new Error('Razorpay is unavailable. Please try again later.'));
      script.onerror = () => reject(new Error('Razorpay is unavailable. Please try again later.'));
      document.head.appendChild(script);
    }).catch((error) => {
      document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')?.remove();
      razorpayScriptPromise = undefined;
      throw error;
    });
  }
  return razorpayScriptPromise;
};

const checkoutStorageKey = (userId) => `advait-checkout:${userId}`;

const Cart = () => {
  const { user, isAuthenticated, openAuthModal, updateProfile } = useAuth();
  const { cartItems, itemCount, subtotal, loading: cartLoading, syncError, syncGuestCart, updateQuantity, removeItem, clearCart, refreshCart, showToast } = useCart();
  const deliveryTypes = new Set(cartItems.map(({ product }) => getProductDelivery(product)));
  const setupMessages = [...new Set(cartItems.map(({ product }) => getOnSiteSetupMessage(product)).filter(Boolean))];
  const totalSavings = cartItems.reduce((sum, item) => {
    const selling = Number(item.product?.sellingPrice || 0);
    const original = Number(item.product?.originalPrice || 0);
    return original > selling ? sum + (original - selling) * item.quantity : sum;
  }, 0);
  const CheckoutIcon = isAuthenticated ? CreditCard : Smartphone;
  const navigate = useNavigate();

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const checkoutRef = useRef(null);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const hasSavedAddress = Boolean(user?.addressLine1 && user?.city && /^[0-9]{6}$/.test(user?.pincode || ''));
  const [addressForm, setAddressForm] = useState({
    fullName: user?.fullName || '',
    addressLine1: user?.addressLine1 || '',
    addressLine2: user?.addressLine2 || '',
    city: user?.city || '',
    pincode: user?.pincode || '',
  });

  useEffect(() => {
    if (user && !isEditingAddress) {
      setAddressForm({ fullName: user.fullName || '', addressLine1: user.addressLine1 || '',
        addressLine2: user.addressLine2 || '', city: user.city || '', pincode: user.pincode || '' });
    }
  }, [user, isEditingAddress]);

  const handleAddressSave = async (e) => {
    e.preventDefault();
    const result = await updateProfile(addressForm);
    if (result.success) {
      setIsEditingAddress(false);
      showToast('Delivery address updated successfully');
    } else {
      showToast(result.message || 'Failed to update address', 'error');
    }
  };

  const handleProceedToRazorpay = async () => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }

    if (cartItems.length === 0) {
      showToast('Your cart is empty', 'error');
      return;
    }
    if (syncError) {
      const synced = await syncGuestCart();
      if (!synced) return;
    }
    if (!addressForm.fullName.trim() || !addressForm.addressLine1.trim() ||
        !addressForm.city.trim() || !/^[0-9]{6}$/.test(addressForm.pincode.trim())) {
      setIsEditingAddress(true);
      showToast('Enter your delivery address and 6-digit PIN first.', 'error');
      return;
    }
    if (isEditingAddress || !hasSavedAddress) {
      setIsEditingAddress(true);
      showToast('Save your delivery address before payment.', 'error');
      return;
    }
    try {
      setIsProcessingPayment(true);
      const storageKey = checkoutStorageKey(user.id);
      let checkout = checkoutRef.current?.userId === user.id ? checkoutRef.current : null;
      try {
        checkout ||= JSON.parse(sessionStorage.getItem(storageKey));
      } catch {
        // The in-memory key still protects retries when storage is unavailable.
      }
      const saveCheckout = (value) => {
        checkoutRef.current = value ? { ...value, userId: user.id } : null;
        try {
          if (value) sessionStorage.setItem(storageKey, JSON.stringify(checkoutRef.current));
          else sessionStorage.removeItem(storageKey);
        } catch {
          // Browser storage is optional.
        }
      };
      if (checkout?.confirmationOrderId) {
        const { data } = await api.get(`/orders/${checkout.confirmationOrderId}`, { timeout: 12_000 });
        if (!['FAILED', 'CANCELLED'].includes(data.order?.status)) {
          if (data.order?.status !== 'PENDING') saveCheckout(null);
          navigate(`/order-success/${checkout.confirmationOrderId}`);
          setIsProcessingPayment(false);
          return;
        }
        checkout = null;
      }
      checkout ||= { key: crypto.randomUUID() };
      saveCheckout(checkout);

      // Step 1: Create Order on backend
      const res = await api.post('/orders/create', {
        customAddress: addressForm,
        checkoutKey: checkout.key,
      }, { timeout: 12_000 });
      rememberCheckoutOrder(res.data.orderId);
      if (res.data.checkoutKey) {
        checkout = { key: res.data.checkoutKey };
        saveCheckout(checkout);
      }

      if (!res.data.success) {
        showToast(res.data.message || 'Failed to initialize payment', res.data.pending ? undefined : 'error');
        setIsProcessingPayment(false);
        return;
      }
      if (res.data.showOrderStatus) {
        saveCheckout(res.data.paymentPending ? { ...checkout, confirmationOrderId: res.data.orderId } : null);
        navigate(`/order-success/${res.data.orderId}`);
        setIsProcessingPayment(false);
        return;
      }

      await loadRazorpay();
      const { orderId, orderNumber, amount, currency, razorpayOrderId, keyId, stockHoldUntil } = res.data;
      const secondsRemaining = stockHoldUntil ? Math.floor((Date.parse(stockHoldUntil) - Date.now()) / 1000) : null;
      if (secondsRemaining !== null && secondsRemaining <= 0) {
        showToast('This checkout is expiring. Please try again shortly.');
        setIsProcessingPayment(false);
        return;
      }

      // Step 2: Open Razorpay Modal
      {
        const options = {
          key: keyId,
          amount: Math.round(amount * 100),
          currency: currency || 'INR',
          name: companyName,
          description: `Order #${orderNumber}`,
          image: '/logo.png',
          order_id: razorpayOrderId,
          ...(secondsRemaining === null ? {} : { timeout: secondsRemaining }),
          prefill: {
            name: user.fullName,
            contact: user.mobileNumber,
          },
          theme: {
            color: '#385775', // Forest Green theme color in Razorpay
          },
          handler: async function (paymentResponse) {
            saveCheckout({ ...checkout, confirmationOrderId: orderId });
            try {
              // Step 3: Verify payment on backend
              const verifyRes = await api.post('/orders/verify', {
                orderId,
                razorpayOrderId: paymentResponse.razorpay_order_id || razorpayOrderId,
                razorpayPaymentId: paymentResponse.razorpay_payment_id,
                razorpaySignature: paymentResponse.razorpay_signature,
              }, { timeout: 12_000 });

              if (verifyRes.data.success) {
                showToast('Payment successful! Your order has been placed.');
                saveCheckout(null);
                await refreshCart();
                navigate(`/order-success/${orderId}`);
              } else if (verifyRes.data.pending) {
                showToast('Payment is awaiting confirmation. Check your order status.');
                navigate(`/order-success/${orderId}`);
              }
            } catch (err) {
              showToast('Payment confirmation is pending. Check your order status shortly.', 'error');
              navigate(`/order-success/${orderId}`);
            } finally {
              setIsProcessingPayment(false);
            }
          },
          modal: {
            ondismiss: function () {
              setIsProcessingPayment(false);
              showToast('Checkout closed. You can resume it from your cart.');
            },
          },
        };

        const razorpayInstance = new window.Razorpay(options);
        razorpayInstance.on('payment.failed', function (failRes) {
          showToast(`Payment failed: ${failRes.error.description}`, 'error');
        });

        razorpayInstance.open();
      }
    } catch (err) {
      console.error('Razorpay Checkout error:', err);
      showToast(err.response?.data?.message || err.message || 'Checkout error', 'error');
      if (err.response?.data?.code === 'CHECKOUT_ENDED') {
        checkoutRef.current = null;
        try { sessionStorage.removeItem(checkoutStorageKey(user.id)); } catch { /* Optional browser storage. */ }
      }
      setIsProcessingPayment(false);
    }
  };

  return (
    <div className="space-y-10 pb-20">
      
      {/* Page Header */}
      <section className="bg-[#293d54] pb-12 pt-20 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center reveal">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Shopping Cart</h1>
          <p className="text-xs text-brand-300 mt-2">
            <Link to="/" className="hover:underline text-brand-200">Home</Link> &gt; My Cart
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {cartItems.length === 0 ? (
          /* Empty Cart Screen */
          <div className="max-w-md mx-auto text-center bg-white p-10 rounded-3xl border border-gray-200/80 shadow-sm space-y-4 reveal-scale">
            <div className="w-16 h-16 rounded-full bg-brand-100 text-[#385775] flex items-center justify-center mx-auto">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Your Cart is Empty</h2>
            <p className="text-xs text-gray-600">
              Browse our GPS devices and fuel monitoring sensors to add items to your cart.
            </p>
            <Link
              to="/shop"
              className="inline-block px-6 py-3 bg-[#385775] hover:bg-[#293d54] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md transition-all duration-200 btn-press"
            >
              Explore GPS Trackers
            </Link>
          </div>
        ) : (
          /* Cart with Items & Delivery Address */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Items Table + Customer Delivery Address */}
            <div className="min-w-0 lg:col-span-8 space-y-6">
              
              {/* Delivery Address Box */}
              {isAuthenticated && (
                <div className="bg-white p-4 sm:p-6 rounded-2xl border border-gray-200/80 shadow-xs reveal">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-brand-700" />
                    <h3 className="text-sm font-bold text-gray-900">Delivery & Shipping Address</h3>
                  </div>
                  <button
                    onClick={() => {
                      setAddressForm({
                        fullName: user?.fullName || '',
                        addressLine1: user?.addressLine1 || '',
                        addressLine2: user?.addressLine2 || '',
                        city: user?.city || '',
                        pincode: user?.pincode || '',
                      });
                      setIsEditingAddress(!isEditingAddress);
                    }}
                    className="text-xs font-bold text-[#385775] hover:underline flex items-center gap-1 transition-colors duration-150"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isEditingAddress ? 'Cancel' : hasSavedAddress ? 'Change Address' : 'Add Address'}</span>
                  </button>
                </div>

                {hasSavedAddress && !isEditingAddress ? (
                  <div className="pt-3 text-xs text-gray-700 space-y-1">
                    <p className="font-bold text-sm text-gray-900">{user.fullName}</p>
                    <p className="text-gray-600">{user.addressLine1}</p>
                    {user.addressLine2 && <p className="text-gray-600">{user.addressLine2}</p>}
                    <p className="text-gray-800 font-semibold">{user.city} - {user.pincode}</p>
                    <p className="text-brand-700 font-medium">Contact: +91 {user.mobileNumber}</p>
                  </div>
                ) : (
                  <form onSubmit={handleAddressSave} className="pt-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Full Name</label>
                        <input
                          type="text"
                          value={addressForm.fullName}
                          onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                          required
                          className="w-full text-xs p-2 bg-brand-50/50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">City</label>
                        <input
                          type="text"
                          value={addressForm.city}
                          onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                          required
                          className="w-full text-xs p-2 bg-brand-50/50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">Address Line 1</label>
                      <input
                        type="text"
                        value={addressForm.addressLine1}
                        onChange={(e) => setAddressForm({ ...addressForm, addressLine1: e.target.value })}
                        required
                        className="w-full text-xs p-2 bg-brand-50/50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Address Line 2 (Optional)</label>
                        <input
                          type="text"
                          value={addressForm.addressLine2}
                          onChange={(e) => setAddressForm({ ...addressForm, addressLine2: e.target.value })}
                          className="w-full text-xs p-2 bg-brand-50/50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Pincode</label>
                        <input
                          type="text"
                          maxLength="6"
                          value={addressForm.pincode}
                          onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                          required
                          className="w-full text-xs p-2 bg-brand-50/50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                        />
                      </div>
                    </div>
                    <div className="pt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingAddress(false)}
                        className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-lg transition-colors duration-150"
                      >
                        {hasSavedAddress ? 'Cancel' : 'Later'}
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 bg-[#385775] text-white text-xs font-bold rounded-lg shadow-xs btn-press"
                      >
                        Save Address
                      </button>
                    </div>
                  </form>
                )}
                </div>
              )}

              {/* Items List */}
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden reveal">
                <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-gray-900">
                    Order Items ({itemCount})
                  </h3>
                  <button
                    onClick={clearCart}
                    disabled={cartLoading}
                    className="text-xs font-semibold text-red-600 hover:underline flex items-center gap-1 transition-colors duration-150"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Cart</span>
                  </button>
                </div>

                <div className="flex gap-2.5 overflow-x-auto overscroll-x-contain p-3 snap-x snap-mandatory sm:block sm:divide-y sm:divide-gray-100 sm:overflow-visible sm:p-0">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="w-[calc(50%-5px)] min-w-[152px] shrink-0 snap-start rounded-xl border border-gray-200/80 bg-white p-3 flex flex-col items-center gap-2.5 sm:w-auto sm:min-w-0 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-5 sm:flex-row sm:items-center sm:gap-4"
                    >
                      {/* Product Image */}
                      <img
                        src={item.product?.primaryImage}
                        alt={item.product?.title}
                        className="w-14 h-14 sm:w-20 sm:h-20 object-contain p-1 rounded-xl bg-brand-50/50 border border-brand-100 shrink-0"
                      />

                      {/* Product Info */}
                      <div className="w-full flex-1 text-center sm:text-left space-y-0.5 sm:space-y-1 min-w-0">
                        <Link
                          to={`/product/${item.product?.slug}`}
                          className="block text-xs sm:text-sm font-bold text-gray-900 hover:text-brand-700 transition-colors duration-150 line-clamp-2 sm:line-clamp-none leading-snug"
                        >
                          {item.product?.title}
                        </Link>
                        <div className="text-[10.5px] sm:text-xs text-gray-500 leading-tight">
                          {getPlanOptionHeading(item.planDuration)}:{' '}
                          <span className="font-semibold text-brand-800">{item.planDuration}</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                          <span className="text-[11px] sm:text-xs font-bold text-gray-900 tabular-nums">
                            ₹{formatMoney(item.product?.sellingPrice)}
                          </span>
                          {Number(item.product?.originalPrice) > Number(item.product?.sellingPrice) && (
                            <>
                              <del className="text-[10px] sm:text-[11px] text-gray-400 tabular-nums">
                                ₹{formatMoney(item.product?.originalPrice)}
                              </del>
                              {Number(item.product?.discountPercent) > 0 && (
                                <span className="rounded-sm bg-[#cc0c39] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                                  {item.product.discountPercent}% OFF
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {/* Quantity Controller */}
                      <div className="mt-auto sm:mt-0 flex items-center border border-gray-300 rounded-lg bg-brand-50/60 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          disabled={cartLoading}
                          aria-label={`Decrease quantity for ${item.product?.title}`}
                          className="px-2 py-1 sm:px-2.5 sm:py-1.5 text-gray-700 hover:bg-brand-200 transition-colors duration-150"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 sm:w-9 text-center text-xs font-bold text-gray-800">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={cartLoading || item.quantity >= 100}
                          aria-label={`Increase quantity for ${item.product?.title}`}
                          className="px-2 py-1 sm:px-2.5 sm:py-1.5 text-gray-700 hover:bg-brand-200 transition-colors duration-150"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Subtotal & Delete */}
                      <div className="pt-2 border-t border-gray-100 w-full sm:w-auto sm:border-0 sm:pt-0 sm:min-w-[100px] flex sm:flex-col items-center sm:items-end justify-between text-right">
                        <span className="text-xs sm:text-sm font-extrabold text-[#293d54] tabular-nums">
                          ₹{formatMoney(item.product?.sellingPrice * item.quantity)}
                        </span>
                        <button
                          onClick={() => removeItem(item.id)}
                          disabled={cartLoading}
                          className="text-red-500 hover:text-red-700 p-1 rounded transition-colors duration-150 sm:mt-1"
                          title="Remove item"
                          aria-label={`Remove ${item.product?.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Column: Order Summary & Razorpay Trigger */}
            <section aria-labelledby="cart-payment-summary" className="min-w-0 overflow-hidden rounded-2xl border border-brand-200 bg-white shadow-sm lg:col-span-4 lg:self-start">
              <div className="bg-[#293d54] px-5 py-5 text-white sm:px-6">
                <h3 id="cart-payment-summary" className="text-base font-bold">Payment summary</h3>
                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-white/20 pt-4">
                  <span className="text-sm font-medium text-slate-200">Product total</span>
                  <span className="text-[clamp(1.5rem,5vw,1.875rem)] leading-tight font-extrabold tracking-tight tabular-nums">
                    ₹{formatMoney(subtotal)}
                  </span>
                </div>
              </div>

              <div className="space-y-4 p-5 sm:px-6">
                <dl className="space-y-2.5 text-sm text-gray-600">
                  <div className="flex justify-between gap-3">
                    <dt>Items subtotal</dt>
                    <dd className="font-semibold text-gray-900 tabular-nums">₹{formatMoney(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>GST (18%)</dt>
                    <dd className="font-semibold text-emerald-700">Included</dd>
                  </div>
                  {totalSavings > 0 && (
                    <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-2.5">
                      <dt className="font-semibold text-[#172536]">Your savings</dt>
                      <dd className="rounded-sm border border-[#facc15] bg-[#fef08a] px-2 py-0.5 text-xs font-extrabold text-[#172536] tabular-nums">
                        Save ₹{formatMoney(totalSavings)}
                      </dd>
                    </div>
                  )}
                </dl>

                {(deliveryTypes.has('free-shipping') || setupMessages.length > 0 || deliveryTypes.has('confirm-shipping')) && (
                  <ul className="space-y-2.5 rounded-xl border border-brand-100 bg-brand-50 px-3.5 py-3 text-sm leading-relaxed text-brand-800">
                    {deliveryTypes.has('free-shipping') && (
                      <li className="flex items-start gap-2.5">
                        <Truck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                        <span className="font-semibold">Free shipping for GPS devices</span>
                      </li>
                    )}
                    {setupMessages.map((message) => (
                      <li key={message} className="flex items-start gap-2.5">
                        <Wrench aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{message}</span>
                      </li>
                    ))}
                    {deliveryTypes.has('confirm-shipping') && (
                      <li className="flex items-start gap-2.5">
                        <Truck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                        <Link to="/shipping" className="underline underline-offset-2">
                          {deliveryTypes.size > 1 ? 'Confirm shipping charges for the other items before payment.' : 'Confirm shipping charges with our team before payment.'}
                        </Link>
                      </li>
                    )}
                  </ul>
                )}

                {syncError && <div role="alert" className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{syncError} <button type="button" onClick={syncGuestCart} className="font-bold underline">Retry</button></div>}
                <button
                  type="button"
                  onClick={handleProceedToRazorpay}
                  disabled={isProcessingPayment || cartLoading}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl bg-[#293d54] px-4 py-3 text-left text-sm font-bold text-white transition-colors hover:bg-[#355571] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50 btn-press"
                >
                  <CheckoutIcon aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-200" />
                  <span className="flex-1">{isProcessingPayment ? 'Connecting Razorpay...' : cartLoading ? 'Updating cart...' : !isAuthenticated ? 'Continue with mobile' : !hasSavedAddress ? 'Add delivery address' : 'Pay with Razorpay'}</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </section>

          </div>
        )}
      </section>

    </div>
  );
};

export default Cart;
