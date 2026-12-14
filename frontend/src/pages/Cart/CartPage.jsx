import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiUrl } from '../../lib/apiBase';
import { productPath } from '../../lib/productSlug';
import { 
  ArrowLeft, 
  Trash2, 
  Minus, 
  Plus, 
  ShoppingCart, 
  ShieldCheck, 
  CreditCard, 
  Truck, 
  RefreshCw,
  ArrowRight,
  PackageOpen
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { requireLoginForPurchase } from '../../lib/requireLoginAction';
import { mapApiProductCard } from '../../lib/storefrontProducts';
import { shippingFeeTooltip } from '../../lib/shipping';

const CartPage = () => {
  const navigate = useNavigate();
  const {
    cart,
    removeFromCart,
    updateQuantity,
    subtotal,
    shippingFee,
    grandTotal,
    showToast,
    freeShippingThreshold,
    shippingMeta,
  } = useCart();
  const { isLoggedIn, isBootstrapping, openAuthDrawer } = useAuth();

  const handleProceedCheckout = (e) => {
    e.preventDefault();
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
    navigate('/checkout');
  };

  const [suggestedProducts, setSuggestedProducts] = useState([]);

  useEffect(() => {
    const cartIds = new Set(cart.map((item) => item.id || item.product?.id));
    fetch(apiUrl('/api/v1/products?limit=12&sort=createdAt&order=desc'))
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !Array.isArray(data.data)) return;
        const picks = data.data
          .filter((p) => !cartIds.has(p.id))
          .slice(0, 4)
          .map(mapApiProductCard)
          .filter(Boolean);
        setSuggestedProducts(picks);
      })
      .catch(() => setSuggestedProducts([]));
  }, [cart]);

  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb */}
        <nav className="text-sm text-gray-500 mb-6 flex items-center space-x-2">
          <Link to="/" className="hover:text-gray-900 transition-colors">Home</Link>
          <span>&gt;</span>
          <span className="text-gray-900 font-medium">Your Cart</span>
        </nav>

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8">
          <h1 className="text-[22px] sm:text-3xl font-black text-[#0F243E] tracking-tight">Your Cart ({cart.length})</h1>
          <Link to="/" className="text-blue-700 hover:text-blue-800 font-semibold flex items-center mt-4 sm:mt-0 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Continue Shopping
          </Link>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Left Column: Cart Items */}
          <div className="lg:w-2/3">
            {cart.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] p-12 text-center border border-gray-100">
                <div className="w-20 h-20 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
                  <PackageOpen className="w-10 h-10" />
                </div>
                <h2 className="text-xl font-bold text-[#0F243E] mb-2">Your Cart is Empty</h2>
                <p className="text-gray-500 text-sm mb-6 max-w-sm mx-auto">
                  Looks like you haven't added any toys to your cart yet. Explore our collection of premium toys!
                </p>
                <Link to="/shop" className="inline-flex items-center gap-2 bg-[#ff5a00] hover:bg-[#e65200] text-white font-bold px-6 py-3.5 rounded-xl shadow-lg shadow-orange-500/20 transition-all">
                  <span>Explore Toys</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] overflow-hidden border border-gray-100">
                
                {/* Table Header */}
                <div className="hidden sm:grid grid-cols-12 gap-4 p-5 border-b border-gray-100 text-sm font-semibold text-gray-500 bg-gray-50/50">
                  <div className="col-span-6">Product</div>
                  <div className="col-span-2 text-center">Price</div>
                  <div className="col-span-2 text-center">Quantity</div>
                  <div className="col-span-2 text-right">Total</div>
                </div>

                {/* Items */}
                <div className="divide-y divide-gray-100">
                  {cart.map((item) => {
                    const product = item.product || {};
                    const pId = product.id;
                    const pName = product.name || 'Toy Product';
                    const pBrand = product.brand || 'ToyCulture';
                    const pPrice = product.sellingPrice || product.price || 0;
                    const pOriginalPrice = product.mrp && product.mrp > pPrice ? product.mrp : null;
                    const pDiscount = product.discount || (pOriginalPrice ? `${Math.round(((pOriginalPrice - pPrice) / pOriginalPrice) * 100)}% OFF` : null);
                    const pImage = (Array.isArray(product.images) && product.images[0]) || product.image || '/lamborghini.jpg';
                    const pSpecs = Array.isArray(product.attributes) && product.attributes.length > 0
                      ? product.attributes.slice(0, 2).map((a) => `${a.attributeName || a.name}: ${a.attributeValue || a.value}`)
                      : null;

                    return (
                      <div key={pId} className="p-4 sm:p-6 flex flex-col sm:grid sm:grid-cols-12 gap-4 sm:items-center hover:bg-gray-50/30 transition-colors">
                        {/* Product Info */}
                        <div className="col-span-1 sm:col-span-6 flex gap-4 sm:gap-5 w-full">
                          <div className="w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 bg-white rounded-xl overflow-hidden flex items-center justify-center p-2 border border-gray-100 shadow-sm">
                            <img src={pImage} alt={pName} className="object-contain w-full h-full" />
                          </div>
                          <div className="flex flex-col flex-1 w-full relative">
                            {/* Mobile Top Row */}
                            <div className="flex justify-between items-start mb-1">
                              <span className="text-[13px] sm:text-xs text-[#64748b] sm:text-blue-600 font-medium sm:font-semibold tracking-wide sm:tracking-wider sm:uppercase">{pBrand}</span>
                              <button 
                                onClick={() => removeFromCart(pId)}
                                className="sm:hidden text-[#64748b] hover:text-red-500 transition-colors p-1 -mr-1 -mt-1"
                                title="Remove item"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                            
                            <Link to={productPath({ id: pId, name: pName })}>
                              <h3 className="text-[#0F243E] sm:text-gray-900 font-bold text-[14px] sm:text-[15px] leading-tight mb-2 sm:mb-2.5 pr-4 sm:pr-0 hover:text-blue-600 transition-colors">{pName}</h3>
                            </Link>
                            
                            {pSpecs && (
                              <div className="hidden sm:block text-xs text-gray-500 space-y-1.5">
                                {pSpecs.map((spec, i) => (
                                  <div key={i} className="flex items-center gap-2">
                                    <span className="w-4 h-4 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center shadow-sm border border-blue-100">
                                      <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L15 10L23 12L15 14L12 22L9 14L1 12L9 10L12 2Z"/></svg>
                                    </span> 
                                    <span className="font-medium">{spec}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Mobile Price Row */}
                            <div className="flex items-center gap-2 sm:hidden mb-3">
                              <span className="font-bold text-[#0F243E] text-[16px]">₹{pPrice.toLocaleString('en-IN')}</span>
                              {pOriginalPrice && (
                                <span className="text-[12px] text-[#94a3b8] line-through font-medium">₹{pOriginalPrice.toLocaleString('en-IN')}</span>
                              )}
                              {pDiscount && (
                                <span className="text-[10px] text-[#ef4444] bg-red-50 px-1.5 py-0.5 rounded font-bold">{pDiscount}</span>
                              )}
                            </div>

                            {/* Mobile Quantity & Total Row */}
                            <div className="flex items-center justify-between sm:hidden mt-auto pt-1">
                              <div className="flex items-center border border-blue-100 rounded-lg bg-white overflow-hidden h-9">
                                <button 
                                  onClick={() => updateQuantity(pId, item.quantity - 1)}
                                  className="w-9 h-full flex items-center justify-center text-[#0F243E] hover:bg-gray-50 transition-colors"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="w-8 text-center font-bold text-[#0F243E] text-[14px]">{item.quantity}</span>
                                <button 
                                  onClick={() => updateQuantity(pId, item.quantity + 1)}
                                  className="w-9 h-full flex items-center justify-center text-[#0F243E] hover:bg-gray-50 transition-colors"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                              <div className="font-bold text-[#0F243E] text-[16px]">
                                ₹{(pPrice * item.quantity).toLocaleString('en-IN')}
                              </div>
                            </div>

                          </div>
                        </div>

                        {/* Price (Desktop) */}
                        <div className="hidden sm:flex col-span-2 flex-col items-center justify-center">
                          <div className="font-bold text-gray-900 text-base">₹{pPrice.toLocaleString('en-IN')}</div>
                          {pOriginalPrice && (
                            <div className="text-sm text-gray-400 line-through mt-0.5 font-medium">₹{pOriginalPrice.toLocaleString('en-IN')}</div>
                          )}
                          {pDiscount && (
                            <div className="text-[10px] text-red-600 bg-red-50 px-2 py-0.5 rounded-full mt-1.5 font-bold tracking-wide border border-red-100">{pDiscount}</div>
                          )}
                        </div>

                        {/* Quantity (Desktop) */}
                        <div className="hidden sm:flex col-span-2 items-center justify-center">
                          <div className="flex items-center border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
                            <button 
                              onClick={() => updateQuantity(pId, item.quantity - 1)}
                              className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-10 text-center font-bold text-gray-800 text-sm">{item.quantity}</span>
                            <button 
                              onClick={() => updateQuantity(pId, item.quantity + 1)}
                              className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Total & Delete (Desktop) */}
                        <div className="hidden sm:flex col-span-2 items-center justify-end gap-5">
                          <div className="font-bold text-gray-900 text-lg">
                            ₹{(pPrice * item.quantity).toLocaleString('en-IN')}
                          </div>
                          <button 
                            onClick={() => removeFromCart(pId)}
                            className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-all" 
                            title="Remove item"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-6 mb-12 flex justify-start">
               <Link to="/" className="text-blue-700 hover:text-blue-800 font-semibold flex items-center transition-colors">
                 <ArrowLeft className="w-4 h-4 mr-1.5" />
                 Continue Shopping
               </Link>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:w-1/3">
            <div className="bg-[#f8fafc] sm:bg-white rounded-2xl sm:shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] sm:border border-gray-100 p-5 sm:p-6 lg:p-7 sticky top-[4.5rem] lg:top-6 mt-2 sm:mt-0">
              <h2 className="text-xl font-bold text-[#0F243E] mb-6">Order Summary</h2>
              
              <div className="space-y-4 text-[15px] mb-6 border-b border-gray-200/60 pb-6">
                <div className="flex justify-between text-gray-600">
                  <span className="font-medium">Subtotal ({cart.length} items)</span>
                  <span className="font-bold text-gray-900">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-gray-600 items-center">
                  <span className="flex items-center gap-1.5 font-medium">
                    Shipping 
                    <span className="w-3.5 h-3.5 border border-gray-300 rounded-full text-[9px] flex items-center justify-center text-gray-400 cursor-help" title={shippingFeeTooltip(shippingMeta)}>i</span>
                  </span>
                  <span className={`text-sm font-bold ${shippingFee === 0 ? 'text-emerald-600' : 'text-gray-900'}`}>
                    {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center mb-7">
                <div className="flex flex-col">
                   <span className="text-lg font-bold text-gray-900">Total</span>
                   <span className="text-xs text-gray-500 font-medium">(incl. of all taxes)</span>
                </div>
                <span className="text-3xl font-black text-[#1e293b]">₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>

              {cart.length > 0 ? (
                <button
                  type="button"
                  onClick={handleProceedCheckout}
                  className="w-full bg-[#ff5a00] hover:bg-[#e65200] text-white font-bold py-4 px-4 rounded-xl flex items-center justify-center gap-2 transition-all mb-8 shadow-[0_4px_14px_0_rgba(255,90,0,0.39)] hover:shadow-[0_6px_20px_rgba(255,90,0,0.23)] hover:-translate-y-0.5"
                >
                  <ShoppingCart className="w-5 h-5" />
                  Proceed to Checkout
                  <ArrowRight className="w-5 h-5 ml-1" />
                </button>
              ) : (
                <button disabled className="w-full bg-gray-200 text-gray-400 font-bold py-4 px-4 rounded-xl flex items-center justify-center gap-2 mb-8 cursor-not-allowed">
                  <ShoppingCart className="w-5 h-5" />
                  Cart is Empty
                </button>
              )}

              <div className="space-y-5">
                <div className="flex gap-3.5 items-start">
                   <div className="w-10 h-10 rounded-full bg-blue-50/80 text-blue-700 flex items-center justify-center flex-shrink-0 border border-blue-100 shadow-sm">
                     <ShieldCheck className="w-5 h-5" />
                   </div>
                   <div className="pt-0.5">
                     <h4 className="font-bold text-[14px] text-gray-900">100% Genuine Products</h4>
                     <p className="text-[13px] text-gray-500 mt-0.5 font-medium">Authentic and original toys</p>
                   </div>
                </div>
                <div className="flex gap-3.5 items-start">
                   <div className="w-10 h-10 rounded-full bg-blue-50/80 text-blue-700 flex items-center justify-center flex-shrink-0 border border-blue-100 shadow-sm">
                     <CreditCard className="w-5 h-5" />
                   </div>
                   <div className="pt-0.5">
                     <h4 className="font-bold text-[14px] text-gray-900">Secure Payments</h4>
                     <p className="text-[13px] text-gray-500 mt-0.5 font-medium">Multiple payment options</p>
                   </div>
                </div>
                <div className="flex gap-3.5 items-start">
                   <div className="w-10 h-10 rounded-full bg-blue-50/80 text-blue-700 flex items-center justify-center flex-shrink-0 border border-blue-100 shadow-sm">
                     <Truck className="w-5 h-5" />
                   </div>
                   <div className="pt-0.5">
                     <h4 className="font-bold text-[14px] text-gray-900">Pan-India Delivery</h4>
                     <p className="text-[13px] text-gray-500 mt-0.5 font-medium">Across 20,000+ pin codes</p>
                   </div>
                </div>
                <div className="flex gap-3.5 items-start">
                   <div className="w-10 h-10 rounded-full bg-blue-50/80 text-blue-700 flex items-center justify-center flex-shrink-0 border border-blue-100 shadow-sm">
                     <RefreshCw className="w-5 h-5" />
                   </div>
                   <div className="pt-0.5">
                     <h4 className="font-bold text-[14px] text-gray-900">Easy Returns</h4>
                     <p className="text-[13px] text-gray-500 mt-0.5 font-medium">Hassle-free returns</p>
                   </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* You may also like */}
        <div className="mt-20">
          <div className="flex justify-between items-end mb-6">
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">You may also like</h2>
            <Link to="/" className="text-blue-700 hover:text-blue-800 font-bold text-sm flex items-center transition-colors mb-1">
              View All <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {suggestedProducts.map((product) => (
              <div key={product.id} className="bg-white rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-gray-100 p-4 flex flex-col group hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all duration-300">
                <div className="h-44 bg-white rounded-xl mb-4 flex items-center justify-center overflow-hidden p-4 border border-gray-50 group-hover:bg-gray-50/50 transition-colors">
                  <img src={product.image} alt={product.name} className="object-contain w-full h-full group-hover:scale-110 transition-transform duration-500 ease-out" />
                </div>
                <div className="flex-1 flex flex-col px-1">
                   <span className="text-xs text-blue-600 font-bold tracking-wider uppercase mb-1.5">{product.brand}</span>
                   <h3 className="text-gray-900 font-bold text-[15px] leading-snug mb-3 line-clamp-2 group-hover:text-blue-700 transition-colors">{product.name}</h3>
                   <div className="mt-auto flex justify-between items-end pb-1">
                      <div>
                        <div className="font-black text-gray-900 text-lg">₹{product.price.toLocaleString('en-IN')}</div>
                        {product.originalPrice && (
                          <div className="text-xs text-gray-400 line-through mt-0.5 font-medium">₹{product.originalPrice.toLocaleString('en-IN')}</div>
                        )}
                        {product.discount && (
                          <div className="text-[10px] text-red-600 bg-red-50 px-1.5 py-0.5 rounded-md mt-1 font-bold inline-block border border-red-100">{product.discount}</div>
                        )}
                      </div>
                      <button className="w-10 h-10 rounded-full bg-white border-2 border-gray-100 flex items-center justify-center text-gray-400 hover:text-white hover:bg-blue-600 hover:border-blue-600 transition-all duration-300 shadow-sm" title="Add to cart">
                        <ShoppingCart className="w-4 h-4" />
                      </button>
                   </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

export default CartPage;
