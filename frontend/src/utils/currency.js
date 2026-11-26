/**
 * Currency Formatting Utility for LUXE
 * Formats all financial amounts using Indian Rupee (₹) with Indian number formatting (en-IN).
 */

export const CURRENCY_SYMBOL = '₹';

export function formatPrice(amount, decimals = 2) {
  const num = Number(amount || 0);
  if (isNaN(num)) return `${CURRENCY_SYMBOL}0.00`;
  return `${CURRENCY_SYMBOL}${num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatPriceCompact(amount) {
  const num = Number(amount || 0);
  if (isNaN(num)) return `${CURRENCY_SYMBOL}0`;
  return `${CURRENCY_SYMBOL}${num.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

export default formatPrice;
