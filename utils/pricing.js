const COUPONS = {
  NOVA10: { type: 'percent', value: 10, minSubtotal: 0, label: '10% off your order' },
  SAVE20: { type: 'flat', value: 20, minSubtotal: 100, label: '$20 off orders over $100' },
  WELCOME15: { type: 'percent', value: 15, minSubtotal: 50, label: '15% off orders over $50' },
};

const FREE_SHIPPING_THRESHOLD = 75;
const STANDARD_SHIPPING_FEE = 7.99;
const TAX_RATE = 0.08;

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function evaluateCoupon(code, subtotal) {
  if (!code || typeof code !== 'string') {
    return { appliedCode: '', discountAmount: 0, message: '' };
  }
  const normalized = code.trim().toUpperCase();
  const rule = COUPONS[normalized];
  if (!rule) {
    return { appliedCode: '', discountAmount: 0, invalid: true, message: `Coupon "${normalized}" is not valid.` };
  }
  if (subtotal < rule.minSubtotal) {
    return {
      appliedCode: '',
      discountAmount: 0,
      invalid: true,
      message: `Coupon "${normalized}" requires a minimum subtotal of $${rule.minSubtotal.toFixed(2)}.`,
    };
  }
  const discount = rule.type === 'percent' ? subtotal * (rule.value / 100) : rule.value;
  return {
    appliedCode: normalized,
    discountAmount: round2(Math.min(discount, subtotal)),
    message: `Applied ${normalized}: ${rule.label}`,
  };
}

function calculateTotals(subtotal, couponCode = '') {
  const safeSubtotal = round2(Math.max(0, subtotal));
  const couponResult = evaluateCoupon(couponCode, safeSubtotal);
  const discountedSubtotal = round2(Math.max(0, safeSubtotal - couponResult.discountAmount));
  const shippingFee =
    discountedSubtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const tax = round2(discountedSubtotal * TAX_RATE);
  const totalAmount = round2(discountedSubtotal + shippingFee + tax);

  return {
    subtotal: safeSubtotal,
    couponCode: couponResult.appliedCode,
    discountAmount: couponResult.discountAmount,
    couponMessage: couponResult.message,
    couponInvalid: Boolean(couponResult.invalid),
    shippingFee: round2(shippingFee),
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    tax,
    totalAmount,
  };
}

module.exports = {
  COUPONS,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  TAX_RATE,
  round2,
  calculateTotals,
};
