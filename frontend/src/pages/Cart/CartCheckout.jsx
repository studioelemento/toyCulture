import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  UserCircle, 
  MapPin, 
  CreditCard, 
  Lock, 
  ShieldCheck, 
  Truck, 
  RefreshCw,
  Plus,
  CheckCircle2,
  PackageCheck,
  ArrowRight,
  ShoppingBag
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/apiClient';
import { requireLoginForPurchase } from '../../lib/requireLoginAction';
import { accountIdentity, extractList, formatAddress } from '../../lib/accountHelpers';
import { openRazorpayCheckout } from '../../lib/razorpayCheckout';
import { trackBeginCheckout, trackPurchase } from '../../lib/analytics';
import { fetchPincodeDelivery, shippingFeeTooltip } from '../../lib/shipping';

const CartCheckout = () => {
  const navigate = useNavigate();
  const {
    cart,
    subtotal,
    shippingFee,
    grandTotal,
    clearCart,
    showToast,
    totalWeightKg,
    shippingMeta,
  } = useCart();
  const { currentUser, isLoggedIn, isBootstrapping, openAuthDrawer } = useAuth();
  const { displayName, displayEmail } = accountIdentity(currentUser);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState('upi');
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [placeError, setPlaceError] = useState('');
  const [isPlacing, setIsPlacing] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [pinDelivery, setPinDelivery] = useState(null);
  const [pinCheckError, setPinCheckError] = useState('');

  const checkoutShippingFee =
    pinDelivery?.serviceable && pinDelivery.delivery_fee != null
      ? pinDelivery.delivery_fee
      : shippingFee;
  const payableTotal = Math.max(0, subtotal - couponDiscount + checkoutShippingFee);
  const freeShipHintMeta = pinDelivery ?? shippingMeta;

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const json = await api.get('/api/account/address');
        const mapped = extractList(json).map((addr) => {
          const formatted = formatAddress(addr);
          if (!formatted) return null;
          return {
            id: formatted.id,
            type: formatted.type,
            isDefault: formatted.isDefault,
            name: formatted.name,
            addressLine1: formatted.line1,
            addressLine2: formatted.line2,
            city: [formatted.city, formatted.state].filter(Boolean).join(', '),
            pin: formatted.pincode,
            phone: formatted.phone,
          };
        }).filter(Boolean);
        if (!alive) return;
        setAddresses(mapped);
        const primary = mapped.find((a) => a.isDefault) || mapped[0];
        setSelectedAddress(primary?.id || null);
      } catch {
        if (alive) setAddresses([]);
      }
    };
    if (isLoggedIn) load();
    return () => { alive = false; };
  }, [isLoggedIn, currentUser]);

  useEffect(() => {
    if (isBootstrapping) return;
    if (!isLoggedIn) {
      const message = 'Please log in to complete your purchase.';
      showToast?.(message);
      openAuthDrawer('login', message);
      navigate('/cart', { replace: true });
    }
  }, [isBootstrapping, isLoggedIn, navigate, openAuthDrawer, showToast]);

  useEffect(() => {
    const active =
      addresses.find((a) => a.id === selectedAddress) || addresses[0];
    const pin = active?.pin;
  if (!pin) {
      setPinDelivery(null);
      setPinCheckError('');
      return;
    }
    let alive = true;
    (async () => {
      try {
        const info = await fetchPincodeDelivery(pin, subtotal, totalWeightKg || 0);
        if (!alive) return;
        setPinDelivery(info);
        setPinCheckError(info.serviceable ? '' : info.message || 'Not serviceable');
        if (info.serviceable && info.cod_allowed === false && selectedPayment === 'cod') {
          setSelectedPayment('upi');
          showToast?.('COD is not available for this pincode — switched to online payment.');
        }
      } catch (err) {
        if (alive) {
          setPinDelivery(null);
          setPinCheckError(err.message || 'Could not verify pincode');
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [selectedAddress, addresses, subtotal, totalWeightKg, selectedPayment, showToast]);

  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || cart.length === 0) return;
    checkoutTracked.current = true;
    trackBeginCheckout({
      value: payableTotal,
      items: cart.map((item) => ({
        item_id: item.product?.id || item.id,
        item_name: item.product?.name,
        quantity: item.quantity || 1,
      })),
    });
  }, [cart, payableTotal]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      setCouponMessage('');
      const data = await api.post('/api/order/validate-coupon', {
        code: couponCode.trim(),
        subtotal,
      });
      setCouponDiscount(Number(data.data?.discount) || 0);
      setAppliedCoupon(data.data?.code || couponCode.trim().toUpperCase());
      setCouponMessage('Coupon applied successfully.');
      showToast?.('Coupon applied.');
    } catch (err) {
      setCouponDiscount(0);
      setAppliedCoupon('');
      setCouponMessage(err.message || 'Invalid coupon');
    }
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    if (pinDelivery && !pinDelivery.serviceable) {
      setPlaceError(pinCheckError || 'Delivery is not available for the selected address.');
      return;
    }
    if (
      !requireLoginForPurchase({
        isLoggedIn,
        isBootstrapping,
        openAuthDrawer,
        showToast,
      })
    ) {
      return;
    }

    try {
      const activeAddress = addresses.find((a) => a.id === selectedAddress) || addresses[0];
      if (!activeAddress) {
        setPlaceError('Please add a delivery address before placing the order.');
        return;
      }
      setPlaceError('');
      setIsPlacing(true);
      const payload = {
        payment_method: selectedPayment === 'cod' ? 'COD' : (selectedPayment === 'wallet' ? 'WALLET' : 'RAZORPAY'),
        coupon_code: appliedCoupon || undefined,
        order_items: cart.map((item) => ({
          product_id: item.product?.id || item.id,
          quantity: item.quantity || 1,
        })),
        shipping_address_id: activeAddress.id,
        shipping_address: {
          name: activeAddress.name || displayName,
          phone: activeAddress.phone || currentUser?.phone || '',
          addressLine1: activeAddress.addressLine1,
          city: activeAddress.city,
          pin: activeAddress.pin,
          type: activeAddress.type || 'Home',
        },
      };

      const data = await api.post('/api/order', payload);
      const order = data.data;

      if (data.payment) {
        try {
          const rzResponse = await openRazorpayCheckout(data.payment);
          await api.post('/api/order/verify-payment', {
            order_id: order.id,
            razorpay_order_id: rzResponse.razorpay_order_id,
            razorpay_payment_id: rzResponse.razorpay_payment_id,
            razorpay_signature: rzResponse.razorpay_signature,
          });
        } catch (payErr) {
          setPlaceError(
            payErr.message || 'Payment was not completed. Your order is saved — retry payment from My Orders.'
          );
          return;
        }
      }

      if (order?.order_number || order?.id) {
        setOrderId(order.order_number || order.id);
        setOrderPlaced(true);
        clearCart();
        trackPurchase({
          transactionId: order.order_number || order.id,
          value: order.total_amount ?? payableTotal,
          items: cart.map((item) => ({
            item_id: item.product?.id || item.id,
            item_name: item.product?.name,
            quantity: item.quantity,
          })),
        });
      } else {
        setPlaceError(data.message || 'Could not place order.');
      }
    } catch (err) {
      setPlaceError(err.message || 'Could not place order.');
    } finally {
      setIsPlacing(false);
    }
  };

  if (orderPlaced) {
    return (
      <div className="bg-[#f8fafc] min-h-screen py-16 font-sans">
        <div className="max-w-xl mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl p-8 sm:p-12 shadow-sm border border-gray-100">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-12 h-12" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0F243E] mb-2">Order Placed Successfully!</h1>
            <p className="text-gray-500 mb-6 text-sm sm:text-base">
              Thank you for shopping at ToyCulture. Your order has been placed and is being prepared for dispatch.
            </p>
            <div className="bg-gray-50 rounded-2xl p-4 sm:p-6 mb-8 text-left border border-gray-100">
              <div className="flex justify-between items-center pb-3 border-b border-gray-200/60 mb-3 text-sm">
                <span className="text-gray-500 font-medium">Order Number:</span>
                <span className="font-bold text-[#0F243E]">{orderId}</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-gray-200/60 mb-3 text-sm">
                <span className="text-gray-500 font-medium">Estimated Delivery:</span>
                <span className="font-bold text-[#0F243E]">2-4 Business Days</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500 font-medium">Payment Mode:</span>
                <span className="font-bold text-[#0F243E] uppercase">{selectedPayment}</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/shop" className="inline-flex items-center justify-center gap-2 bg-[#ff5a00] hover:bg-[#e65200] text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-lg shadow-orange-500/20">
                <ShoppingBag className="w-4 h-4" />
                <span>Continue Shopping</span>
              </Link>
              <Link to="/" className="inline-flex items-center justify-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-[#0F243E] font-bold py-3.5 px-6 rounded-xl transition-all">
                <span>Back to Home</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f8fafc] min-h-screen py-8 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#0F243E] tracking-tight mb-1">Checkout</h1>
          <p className="text-gray-500">Review your details and complete your order</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Left Column: Checkout Steps */}
          <div className="lg:w-2/3 space-y-6">
            
            {/* 1. Customer Details */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 relative">
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-600 sm:bg-blue-500 text-white flex items-center justify-center font-bold text-sm">
                    1
                  </div>
                  <h2 className="text-lg font-bold text-[#0F243E]">Customer Details</h2>
                </div>
                <button className="hidden sm:flex items-center gap-1.5 text-sm font-semibold text-gray-600 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                  <UserCircle className="w-4 h-4" />
                  Edit Profile
                </button>
                <button className="sm:hidden text-blue-600 font-bold text-[14px]">Edit</button>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-6 pt-1 sm:pt-2">
                <div className="flex sm:block items-center">
                  <div className="text-[14px] sm:text-xs text-gray-500 sm:text-gray-400 font-medium sm:mb-1 w-[80px] sm:w-auto">Name</div>
                  <div className="font-semibold text-gray-800 sm:text-gray-900 text-[15px] sm:text-base">{displayName}</div>
                </div>
                <div className="flex sm:block items-center">
                  <div className="text-[14px] sm:text-xs text-gray-500 sm:text-gray-400 font-medium sm:mb-1 w-[80px] sm:w-auto">Mobile</div>
                  <div className="font-semibold text-gray-800 sm:text-gray-900 text-[15px] sm:text-base">{currentUser?.phone || '—'}</div>
                </div>
                <div className="flex sm:block items-center">
                  <div className="text-[14px] sm:text-xs text-gray-500 sm:text-gray-400 font-medium sm:mb-1 w-[80px] sm:w-auto">Email</div>
                  <div className="font-semibold text-gray-800 sm:text-gray-900 text-[15px] sm:text-base">{displayEmail || '—'}</div>
                </div>
              </div>
            </div>

            {/* 2. Billing & Shipping Address */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 relative">
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-600 sm:bg-blue-500 text-white flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <h2 className="text-lg font-bold text-[#0F243E]">Delivery Address</h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/account/addresses')}
                  className="hidden sm:flex items-center gap-1 text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add New Address
                </button>
                <button className="sm:hidden text-blue-600 font-bold text-[14px]">Change</button>
              </div>

              <div className="hidden sm:block mb-4">
                <span className="font-semibold text-gray-800 text-sm">Select a delivery address</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 sm:mb-6">
                {addresses.length === 0 && (
                  <p className="col-span-full text-sm text-gray-500">No saved addresses. Add one from My Addresses before placing an order.</p>
                )}
                {addresses.map(addr => (
                  <div 
                    key={addr.id} 
                    onClick={() => setSelectedAddress(addr.id)}
                    className={`relative border rounded-xl p-4 cursor-pointer transition-all ${selectedAddress === addr.id ? 'border-blue-500 bg-blue-50/50 sm:bg-blue-50/30' : 'border-gray-200 hover:border-gray-300'} ${selectedAddress !== addr.id ? 'hidden sm:block' : ''}`}
                  >
                    <div className="flex items-start gap-3 mb-2">
                      <div className={`mt-1 w-5 h-5 sm:w-4 sm:h-4 rounded-full border-2 sm:border flex items-center justify-center flex-shrink-0 ${selectedAddress === addr.id ? 'border-blue-600 sm:border-blue-500' : 'border-gray-300'}`}>
                        {selectedAddress === addr.id && <div className="w-2.5 h-2.5 sm:w-2 sm:h-2 rounded-full bg-blue-600 sm:bg-blue-500" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1.5 sm:mb-1">
                          <span className="font-bold text-[#0F243E] sm:text-gray-900 text-[15px] sm:text-base">{addr.type}</span>
                          {addr.isDefault && <span className="text-[11px] sm:text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md font-bold">Default</span>}
                        </div>
                        <div className="text-[14px] sm:text-sm text-[#334155] sm:text-gray-600 space-y-0.5 leading-snug">
                          <div className="font-medium sm:font-medium text-[#0F243E] sm:text-gray-800">{addr.name}</div>
                          <div>{addr.addressLine1}</div>
                          <div>{addr.addressLine2}</div>
                          <div>{addr.city}</div>
                          <div>{addr.pin}</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="hidden sm:flex items-center gap-3 mt-4 ml-7 text-xs font-semibold text-blue-600">
                      <button className="hover:underline">Edit</button>
                      <span className="text-gray-300">|</span>
                      <button className="hover:underline">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
              
              <button className="sm:hidden w-full flex items-center justify-center gap-1.5 border border-blue-100 bg-white text-blue-600 font-bold py-3 rounded-xl mb-4 text-[14px]">
                <Plus className="w-4 h-4" />
                Add New Address
              </button>

              {pinDelivery?.serviceable ? (
                <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2 mb-3">
                  Delivery to {pinDelivery.pincode}
                  {pinDelivery.city ? ` (${pinDelivery.city})` : ''} in{' '}
                  {pinDelivery.delivery_days_min}–{pinDelivery.delivery_days_max} business days.
                  {pinDelivery.cod_allowed === false ? ' Online payment only for this pincode.' : ''}
                </p>
              ) : null}
              {pinCheckError ? (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2 mb-3">
                  {pinCheckError}
                </p>
              ) : null}

              <label className="flex items-center gap-3 cursor-pointer mt-2 sm:mt-0">
                <div className="relative flex items-center justify-center">
                  <input type="checkbox" defaultChecked className="w-5 h-5 sm:w-4 sm:h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer peer appearance-none checked:bg-blue-600 checked:border-blue-600 bg-white border-2 sm:border" />
                  <svg className="absolute w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
                <span className="text-[14px] sm:text-sm font-medium sm:font-semibold text-[#334155] sm:text-gray-800">Billing address is the same as shipping address</span>
              </label>
            </div>

            {/* 3. Payment Method */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 relative">
              <div className="flex items-center gap-3 mb-2 sm:mb-2">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-600 sm:bg-blue-500 text-white flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <h2 className="text-lg font-bold text-[#0F243E]">Payment Method</h2>
              </div>
              <p className="hidden sm:block text-sm text-gray-500 ml-11 mb-6">Choose your preferred payment method</p>
              <div className="sm:hidden mb-4"></div>

              <div className="space-y-3 sm:space-y-4">

                {/* Cash on Delivery */}
                <div
                  onClick={() => {
                    if (pinDelivery?.cod_allowed === false) {
                      showToast?.('Cash on delivery is not available for this pincode.');
                      return;
                    }
                    setSelectedPayment('cod');
                  }}
                  className={`border rounded-xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4 transition-all ${
                    pinDelivery?.cod_allowed === false
                      ? 'opacity-50 cursor-not-allowed border-gray-200'
                      : `cursor-pointer ${selectedPayment === 'cod' ? 'border-blue-500 bg-blue-50/10 sm:bg-blue-50/30' : 'border-gray-200 hover:border-gray-300'}`
                  }`}
                >
                  <div className={`w-5 h-5 sm:w-4 sm:h-4 rounded-full border-2 sm:border flex items-center justify-center flex-shrink-0 ${selectedPayment === 'cod' ? 'border-blue-600 sm:border-blue-500' : 'border-gray-300'}`}>
                    {selectedPayment === 'cod' && <div className="w-2.5 h-2.5 sm:w-2 sm:h-2 rounded-full bg-blue-600 sm:bg-blue-500" />}
                  </div>
                  <div className="w-8 h-8 sm:bg-gray-50 rounded flex items-center justify-center flex-shrink-0 sm:border sm:border-gray-100">
                    <PackageCheck className="w-5 h-5 text-[#0F243E]" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-[#0F243E] sm:text-gray-900 text-[15px] sm:text-sm mb-0.5">Cash on Delivery</div>
                    <div className="text-[13px] sm:text-xs text-[#64748b] sm:text-gray-500 leading-tight">Pay when your toys arrive</div>
                  </div>
                </div>
                
                {/* UPI */}
                <div 
                  onClick={() => setSelectedPayment('upi')}
                  className={`border rounded-xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4 cursor-pointer transition-all ${selectedPayment === 'upi' ? 'border-blue-500 bg-blue-50/10 sm:bg-blue-50/30' : 'border-gray-200 hover:border-gray-300'}`}
                >
                   <div className={`w-5 h-5 sm:w-4 sm:h-4 rounded-full border-2 sm:border flex items-center justify-center flex-shrink-0 ${selectedPayment === 'upi' ? 'border-blue-600 sm:border-blue-500' : 'border-gray-300'}`}>
                      {selectedPayment === 'upi' && <div className="w-2.5 h-2.5 sm:w-2 sm:h-2 rounded-full bg-blue-600 sm:bg-blue-500" />}
                   </div>
                   <div className="w-8 h-8 sm:bg-gray-50 rounded flex items-center justify-center flex-shrink-0 sm:border sm:border-gray-100">
                     <svg className="w-5 h-5 sm:w-5 sm:h-5 text-gray-600 hidden sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                     <img src="https://cdn.iconscout.com/icon/free/png-256/upi-2085056-1747946.png" className="w-6 h-6 sm:hidden object-contain" alt="upi" />
                   </div>
                   <div className="flex-1">
                     <div className="font-bold text-[#0F243E] sm:text-gray-900 text-[15px] sm:text-sm mb-0.5">UPI</div>
                     <div className="text-[13px] sm:text-xs text-[#64748b] sm:text-gray-500 leading-tight">Google Pay, PhonePe, Paytm, etc.</div>
                   </div>
                   <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-gray-400">
                     <span className="text-gray-800">G Pay</span>
                     <span className="text-purple-600">Pe</span>
                     <span className="text-blue-500">Paytm</span>
                     <span className="text-gray-900">UPI</span>
                   </div>
                   <div className="sm:hidden text-gray-400">
                     <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                   </div>
                </div>

                {/* Card */}
                <div 
                  onClick={() => setSelectedPayment('card')}
                  className={`border rounded-xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4 cursor-pointer transition-all ${selectedPayment === 'card' ? 'border-blue-500 bg-blue-50/10 sm:bg-blue-50/30' : 'border-gray-200 hover:border-gray-300'}`}
                >
                   <div className={`w-5 h-5 sm:w-4 sm:h-4 rounded-full border-2 sm:border flex items-center justify-center flex-shrink-0 ${selectedPayment === 'card' ? 'border-blue-600 sm:border-blue-500' : 'border-gray-300'}`}>
                      {selectedPayment === 'card' && <div className="w-2.5 h-2.5 sm:w-2 sm:h-2 rounded-full bg-blue-600 sm:bg-blue-500" />}
                   </div>
                   <div className="w-8 h-8 sm:bg-gray-50 rounded flex items-center justify-center flex-shrink-0 sm:border sm:border-gray-100">
                     <CreditCard className="w-6 h-6 sm:w-5 sm:h-5 text-[#0F243E]" />
                   </div>
                   <div className="flex-1">
                     <div className="font-bold text-[#0F243E] sm:text-gray-900 text-[15px] sm:text-sm mb-0.5">Credit / Debit Card</div>
                     <div className="text-[13px] sm:text-xs text-[#64748b] sm:text-gray-500 leading-tight">Visa, Mastercard, Rupay</div>
                   </div>
                   <div className="hidden sm:flex items-center gap-3">
                     <span className="text-blue-700 font-black italic text-sm">VISA</span>
                     <div className="flex"><div className="w-4 h-4 rounded-full bg-red-500"></div><div className="w-4 h-4 rounded-full bg-yellow-500 -ml-2"></div></div>
                     <span className="text-blue-800 font-bold italic text-sm">RuPay</span>
                   </div>
                   <div className="sm:hidden text-gray-400">
                     <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                   </div>
                </div>

                {/* Net Banking */}
                <div 
                  onClick={() => setSelectedPayment('netbanking')}
                  className={`border rounded-xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4 cursor-pointer transition-all ${selectedPayment === 'netbanking' ? 'border-blue-500 bg-blue-50/10 sm:bg-blue-50/30' : 'border-gray-200 hover:border-gray-300'}`}
                >
                   <div className={`w-5 h-5 sm:w-4 sm:h-4 rounded-full border-2 sm:border flex items-center justify-center flex-shrink-0 ${selectedPayment === 'netbanking' ? 'border-blue-600 sm:border-blue-500' : 'border-gray-300'}`}>
                      {selectedPayment === 'netbanking' && <div className="w-2.5 h-2.5 sm:w-2 sm:h-2 rounded-full bg-blue-600 sm:bg-blue-500" />}
                   </div>
                   <div className="w-8 h-8 sm:bg-gray-50 rounded flex items-center justify-center flex-shrink-0 sm:border sm:border-gray-100">
                     <svg className="w-6 h-6 sm:w-5 sm:h-5 text-[#0F243E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="10" width="20" height="10" rx="2" ry="2"/><path d="M2 14h20M7 10V7a5 5 0 0 1 10 0v3"/></svg>
                   </div>
                   <div className="flex-1">
                     <div className="font-bold text-[#0F243E] sm:text-gray-900 text-[15px] sm:text-sm mb-0.5">Net Banking</div>
                     <div className="text-[13px] sm:text-xs text-[#64748b] sm:text-gray-500 leading-tight">All major banks</div>
                   </div>
                   <div className="hidden sm:flex items-center gap-3">
                     <div className="w-5 h-5 bg-blue-600 rounded-full"></div>
                     <div className="w-5 h-5 bg-red-600 rounded"></div>
                     <div className="w-5 h-5 bg-orange-500"></div>
                   </div>
                   <div className="sm:hidden text-gray-400">
                     <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                   </div>
                </div>

                {/* Wallets */}
                <div 
                  onClick={() => setSelectedPayment('wallet')}
                  className={`border rounded-xl p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4 cursor-pointer transition-all ${selectedPayment === 'wallet' ? 'border-blue-500 bg-blue-50/10 sm:bg-blue-50/30' : 'border-gray-200 hover:border-gray-300'}`}
                >
                   <div className={`w-5 h-5 sm:w-4 sm:h-4 rounded-full border-2 sm:border flex items-center justify-center flex-shrink-0 ${selectedPayment === 'wallet' ? 'border-blue-600 sm:border-blue-500' : 'border-gray-300'}`}>
                      {selectedPayment === 'wallet' && <div className="w-2.5 h-2.5 sm:w-2 sm:h-2 rounded-full bg-blue-600 sm:bg-blue-500" />}
                   </div>
                   <div className="w-8 h-8 sm:bg-gray-50 rounded flex items-center justify-center flex-shrink-0 sm:border sm:border-gray-100">
                     <svg className="w-6 h-6 sm:w-5 sm:h-5 text-[#0F243E]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4H6a2 2 0 0 1-2-2z"/></svg>
                   </div>
                   <div className="flex-1">
                     <div className="font-bold text-[#0F243E] sm:text-gray-900 text-[15px] sm:text-sm mb-0.5">Wallets</div>
                     <div className="text-[13px] sm:text-xs text-[#64748b] sm:text-gray-500 leading-tight">Amazon Pay, PhonePe Wallet, etc.</div>
                   </div>
                   <div className="hidden sm:flex items-center gap-3 text-xs font-bold">
                     <span className="text-gray-900">amazon pay</span>
                     <span className="w-6 h-6 bg-purple-600 text-white rounded flex items-center justify-center font-serif text-[10px]">Pe</span>
                   </div>
                   <div className="sm:hidden text-gray-400">
                     <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                   </div>
                </div>
              </div>
            </div>

            {/* Place Order CTA (Desktop) */}
            <div className="hidden sm:block">
              {placeError ? <p className="text-sm text-rose-600 font-medium mb-2">{placeError}</p> : null}
              <button 
                onClick={handlePlaceOrder}
                disabled={cart.length === 0 || isPlacing}
                className="w-full bg-[#ff5a00] hover:bg-[#e65200] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-4 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_4px_14px_0_rgba(255,90,0,0.39)] hover:shadow-[0_6px_20px_rgba(255,90,0,0.23)] text-lg cursor-pointer"
              >
                <Lock className="w-5 h-5 mr-1" />
                {isPlacing ? 'Placing order…' : 'Place Order'} <span className="font-medium mx-1">•</span> ₹{payableTotal.toLocaleString('en-IN')}
              </button>
              <div className="text-center text-xs text-gray-500 mt-4">
                By placing your order, you agree to our <Link to="/terms" className="text-blue-600 hover:underline font-semibold">Terms & Conditions</Link> and <Link to="/privacy" className="text-blue-600 hover:underline font-semibold">Privacy Policy</Link>.
              </div>
            </div>

          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:w-1/3 mb-6 sm:mb-0">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 sticky top-[4.5rem] lg:top-6">
              
              <div className="flex items-center justify-between mb-4 sm:mb-6 pb-4 sm:border-b sm:border-gray-100 cursor-pointer sm:cursor-default">
                <h2 className="text-lg font-bold text-[#0F243E]">Order Summary <span className="text-sm font-medium text-gray-500 font-normal">({cart.length} {cart.length === 1 ? 'item' : 'items'})</span></h2>
                <Link to="/cart" className="hidden sm:block text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline">
                  Edit Cart
                </Link>
              </div>

              {/* Items List */}
              <div className="space-y-3 mb-4 max-h-[300px] overflow-y-auto pr-1">
                {cart.length === 0 ? (
                  <p className="text-sm text-gray-400 py-4 text-center">No items in your cart.</p>
                ) : (
                  cart.map((item) => {
                    const product = item.product || {};
                    const pPrice = product.sellingPrice || product.price || 0;
                    const pImage = (Array.isArray(product.images) && product.images[0]) || product.image || '/lamborghini.jpg';
                    const pSpecs = Array.isArray(product.attributes) && product.attributes.length > 0
                      ? product.attributes.slice(0, 2).map((a) => `${a.attributeName || a.name}: ${a.attributeValue || a.value}`).join(' | ')
                      : null;

                    return (
                      <div key={product.id} className="flex gap-3 pb-3 border-b border-gray-100 last:border-b-0">
                        <div className="w-16 h-16 bg-white sm:bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-center p-1.5 flex-shrink-0 shadow-sm">
                          <img src={pImage} alt={product.name} className="object-contain max-h-full" />
                        </div>
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{product.brand || 'ToyCulture'}</span>
                          <h4 className="text-[13px] font-bold text-[#0F243E] leading-snug truncate">{product.name}</h4>
                          {pSpecs && <div className="text-[11px] text-gray-500 truncate">{pSpecs}</div>}
                          <div className="flex items-center justify-between mt-auto pt-1">
                            <span className="text-xs text-gray-500 font-semibold">Qty: {item.quantity}</span>
                            <span className="font-bold text-[#0F243E] text-sm">₹{(pPrice * item.quantity).toLocaleString('en-IN')}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="mb-4 p-3 sm:p-4 border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                <label className="text-xs font-bold text-gray-600 uppercase tracking-wide">Coupon code</label>
                <div className="flex gap-2 mt-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="e.g. TOY10"
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm font-semibold uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="bg-[#0F243E] text-white text-sm font-bold px-4 rounded-lg hover:bg-[#1a3354]"
                  >
                    Apply
                  </button>
                </div>
                {couponMessage ? (
                  <p className={`text-xs mt-2 font-medium ${couponDiscount > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {couponMessage}
                  </p>
                ) : null}
              </div>

              <div className="hidden sm:block space-y-3 text-[14px] mb-6 border-y border-gray-100 py-4">
                <div className="flex justify-between text-gray-600">
                  <span className="font-medium">Subtotal</span>
                  <span className="font-bold text-gray-900">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {couponDiscount > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <span className="font-medium">Coupon ({appliedCoupon})</span>
                    <span className="font-bold">-₹{couponDiscount.toLocaleString('en-IN')}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-gray-600 items-center">
                  <span className="flex items-center gap-1.5 font-medium">
                    Shipping 
                    <span className="w-3.5 h-3.5 border border-gray-300 rounded-full text-[9px] flex items-center justify-center text-gray-400 cursor-help" title={shippingFeeTooltip(freeShipHintMeta ?? shippingMeta)}>i</span>
                  </span>
                  <span className={`font-bold ${checkoutShippingFee === 0 ? 'text-emerald-600' : 'text-gray-900'}`}>
                    {checkoutShippingFee === 0 ? 'FREE' : `₹${checkoutShippingFee.toLocaleString('en-IN')}`}
                  </span>
                </div>
                {checkoutShippingFee === 0 && (
                  <div className="text-[11px] text-emerald-600 -mt-1 font-semibold">Free shipping unlocked!</div>
                )}
                {Number(pinDelivery?.extra_delivery_fee) > 0 ? (
                  <div className="text-[11px] text-slate-500 -mt-1">
                    Includes ₹{Number(pinDelivery.extra_delivery_fee).toLocaleString('en-IN')} delivery surcharge for this pincode.
                  </div>
                ) : null}
              </div>

              <div className="hidden sm:flex justify-between items-center mb-6">
                <div className="flex flex-col">
                   <span className="text-lg font-bold text-gray-900">Total</span>
                   <span className="text-xs text-gray-500 font-medium">(incl. of all taxes)</span>
                </div>
                <span className="text-2xl font-black text-[#1e293b]">₹{payableTotal.toLocaleString('en-IN')}</span>
              </div>

              <div className="hidden sm:flex bg-green-50 border border-green-100 rounded-xl p-4 items-start gap-3 mb-8">
                <div className="mt-0.5 text-green-600">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-green-800">Fast Delivery</h4>
                  <p className="text-xs text-green-700 mt-0.5">Dispatched within 24 hours from local hub.</p>
                </div>
              </div>

              <div className="hidden sm:block space-y-5">
                <div className="flex gap-3.5 items-start">
                   <div className="w-9 h-9 rounded-full bg-blue-50/80 text-blue-700 flex items-center justify-center flex-shrink-0 border border-blue-100 shadow-sm">
                     <ShieldCheck className="w-4 h-4" />
                   </div>
                   <div className="pt-0.5">
                     <h4 className="font-bold text-[13px] text-[#0F243E]">100% Genuine Products</h4>
                     <p className="text-[12px] text-gray-500 mt-0.5 font-medium">Authentic and original toys</p>
                   </div>
                </div>
                <div className="flex gap-3.5 items-start">
                   <div className="w-9 h-9 rounded-full bg-blue-50/80 text-blue-700 flex items-center justify-center flex-shrink-0 border border-blue-100 shadow-sm">
                     <CreditCard className="w-4 h-4" />
                   </div>
                   <div className="pt-0.5">
                     <h4 className="font-bold text-[13px] text-[#0F243E]">Secure Payments</h4>
                     <p className="text-[12px] text-gray-500 mt-0.5 font-medium">Multiple payment options</p>
                   </div>
                </div>
                <div className="flex gap-3.5 items-start">
                   <div className="w-9 h-9 rounded-full bg-blue-50/80 text-blue-700 flex items-center justify-center flex-shrink-0 border border-blue-100 shadow-sm">
                     <Truck className="w-4 h-4" />
                   </div>
                   <div className="pt-0.5">
                     <h4 className="font-bold text-[13px] text-[#0F243E]">Pan-India Delivery</h4>
                     <p className="text-[12px] text-gray-500 mt-0.5 font-medium">Across 20,000+ pin codes</p>
                   </div>
                </div>
                <div className="flex gap-3.5 items-start">
                   <div className="w-9 h-9 rounded-full bg-blue-50/80 text-blue-700 flex items-center justify-center flex-shrink-0 border border-blue-100 shadow-sm">
                     <RefreshCw className="w-4 h-4" />
                   </div>
                   <div className="pt-0.5">
                     <h4 className="font-bold text-[13px] text-[#0F243E]">Easy Returns</h4>
                     <p className="text-[12px] text-gray-500 mt-0.5 font-medium">Hassle-free returns</p>
                   </div>
                </div>
              </div>

            </div>

            <div className="sm:hidden space-y-3 text-sm mb-4 border-y border-gray-100 py-4">
              <div className="flex justify-between text-gray-600">
                <span className="font-medium">Subtotal</span>
                <span className="font-bold text-gray-900">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {couponDiscount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span className="font-medium">Coupon ({appliedCoupon})</span>
                  <span className="font-bold">-₹{couponDiscount.toLocaleString('en-IN')}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-gray-600">
                <span className="font-medium">Shipping</span>
                <span className={`font-bold ${checkoutShippingFee === 0 ? 'text-emerald-600' : 'text-gray-900'}`}>
                  {checkoutShippingFee === 0 ? 'FREE' : `₹${checkoutShippingFee.toLocaleString('en-IN')}`}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <span className="font-bold text-gray-900">Total</span>
                <span className="text-xl font-black text-[#1e293b]">₹{payableTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
            
            {placeError ? <p className="sm:hidden text-sm text-rose-600 font-medium mb-2">{placeError}</p> : null}
            {/* Place Order CTA (Mobile) */}
            <div className="sm:hidden mt-6">
              <button 
                onClick={handlePlaceOrder}
                disabled={cart.length === 0 || isPlacing}
                className="w-full bg-[#ff5a00] hover:bg-[#e65200] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-4 px-4 rounded-xl flex items-center justify-center gap-2 shadow-[0_4px_14px_0_rgba(255,90,0,0.39)] text-[16px] cursor-pointer"
              >
                <Lock className="w-5 h-5 mr-1" />
                {isPlacing ? 'Placing order…' : 'Place Order'} <span className="font-medium mx-1">•</span> ₹{payableTotal.toLocaleString('en-IN')}
              </button>
              <div className="text-center text-xs text-gray-500 mt-4">
                By placing your order, you agree to our <br/><Link to="/terms" className="text-blue-600 hover:underline font-semibold">Terms & Conditions</Link> and <Link to="/privacy" className="text-blue-600 hover:underline font-semibold">Privacy Policy</Link>.
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default CartCheckout;
