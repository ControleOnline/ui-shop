// Stock rules of the storefront (api-platform-products#75): the catalog sends product.stock.purchasable.
export const isShopProductOutOfStock = product =>
  product?.stock?.purchasable === false;

export const shopOutOfStockCardStyle = isOutOfStock =>
  isOutOfStock ? {opacity: 0.5} : null;

// Contact typed by the customer: e-mail when it has "@", otherwise a phone/WhatsApp number.
export const buildStockAlertPayload = (contact, showcaseId = null) => {
  const value = String(contact || '').trim();
  const payload = value.includes('@') ? {email: value} : {phone: value};
  if (showcaseId) payload.showcase = showcaseId;
  return payload;
};
