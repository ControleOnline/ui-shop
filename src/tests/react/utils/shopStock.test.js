import {
  buildStockAlertPayload,
  isShopProductOutOfStock,
  shopOutOfStockCardStyle,
} from '../../../react/utils/shopStock';

const {describe, expect, it} = global;

describe('shopStock (api-platform-products#75)', () => {
  it('marks only products the API says are not purchasable', () => {
    expect(isShopProductOutOfStock({stock: {purchasable: false}})).toBe(true);
    expect(isShopProductOutOfStock({stock: {purchasable: true}})).toBe(false);
    expect(isShopProductOutOfStock({stock: {available: 0}})).toBe(false);
    expect(isShopProductOutOfStock({})).toBe(false);
    expect(isShopProductOutOfStock(null)).toBe(false);
  });

  it('greys the card of a product without stock', () => {
    expect(shopOutOfStockCardStyle(true)).toEqual({opacity: 0.5});
    expect(shopOutOfStockCardStyle(false)).toBeNull();
  });

  it('builds the "Avise-me quando chegar" payload from e-mail or phone', () => {
    expect(buildStockAlertPayload(' a@b.com ')).toEqual({email: 'a@b.com'});
    expect(buildStockAlertPayload('(11) 99999-0000', 3)).toEqual({phone: '(11) 99999-0000', showcase: 3});
  });
});
