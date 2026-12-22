import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Text, TouchableOpacity, View, useWindowDimensions} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useNavigation} from '@react-navigation/native';
import {useStore} from '@store';
import {normalizeId} from '@controleonline/ui-shop/src/react/utils/shop';
import useShopSalesCompany from '@controleonline/ui-shop/src/react/hooks/useShopSalesCompany';
import useShopSettings from '@controleonline/ui-shop/src/react/hooks/useShopSettings';
import {openShopCustomize} from '@controleonline/ui-shop/src/react/utils/shopCustomizeNavigation';
import {
  fetchShopCatalogProduct,
  hasShopProductCustomizationGroups,
} from '@controleonline/ui-shop/src/react/utils/shopCatalog';

const productGroupRequirementCache = new Map();
const silentStoreMeta = {__storeMeta: {skipSystemError: true}};

const extractItems = response => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.member)) return response.member;
  if (Array.isArray(response?.['hydra:member']))
    return response['hydra:member'];
  return [];
};

const findOrderProduct = (cart, product, orderProductId = null) => {
  if (orderProductId) {
    const targetId = normalizeId(orderProductId);
    return (cart?.orderProducts || []).find(
      item => normalizeId(item?.id || item?.['@id']) === targetId,
    );
  }

  const productId = normalizeId(product?.id || product?.['@id']);
  return (cart?.orderProducts || []).find(
    item =>
      normalizeId(item?.product?.id || item?.product?.['@id']) === productId,
  );
};

export default function ShopQuantityControl({
  product,
  cart,
  orderProduct = null,
  orderProductId = null,
  refreshCart,
  style,
  textStyle,
  iconColor = '#1f95c6',
  defaultQuantity = 0,
  shouldCheckCustomization = true,
}) {
  const navigation = useNavigation();
  const orderProductsStore = useStore('order_products');
  const {actions: orderProductActions} = orderProductsStore;
  const productGroupStore = useStore('product_group');
  const {salesCompany} = useShopSalesCompany();
  const {catalogProductTypes} = useShopSettings();
  const {width} = useWindowDimensions();
  const [quantity, setQuantity] = useState(defaultQuantity);
  const timeoutRef = useRef(null);

  const currentOrderProduct = useMemo(() => {
    if (orderProduct?.id || orderProduct?.['@id']) {
      return orderProduct;
    }
    return findOrderProduct(cart, product, orderProductId);
  }, [cart, orderProduct, orderProductId, product]);

  useEffect(() => {
    setQuantity(Number(currentOrderProduct?.quantity || defaultQuantity || 0));
  }, [currentOrderProduct?.id, currentOrderProduct?.quantity, defaultQuantity]);

  const persist = useCallback(
    nextQuantity => {
      const productIri =
        product?.['@id'] ||
        (normalizeId(product?.id) ? `/products/${normalizeId(product.id)}` : null);
      if (!productIri) return;

      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      timeoutRef.current = setTimeout(async () => {
        try {
          let activeCart = cart;
          if (!activeCart?.id && refreshCart) {
            activeCart = await refreshCart();
          }
          if (!activeCart?.id) return;

          const targetId =
            currentOrderProduct?.id || normalizeId(orderProductId);
          const orderIri = activeCart?.['@id'] || `/orders/${activeCart.id}`;
          const providerId = normalizeId(
            activeCart?.provider?.id ||
              activeCart?.provider?.['@id'] ||
              activeCart?.provider ||
              salesCompany?.id,
          );

          await orderProductActions.saveQuantityQueued({
            anonymous: activeCart?.anonymous === true,
            externalCode: activeCart?.externalCode,
            id: targetId || null,
            parentProduct:
              currentOrderProduct?.parentProduct?.['@id'] || null,
            product: productIri,
            product_group_id: currentOrderProduct?.productGroup?.id || null,
            provider: providerId,
            quantity: nextQuantity,
            order: orderIri,
          });
        } finally {
          await refreshCart?.();
        }
      }, 350);
    },
    [
      cart?.id,
      cart?.['@id'],
      currentOrderProduct?.id,
      currentOrderProduct?.parentProduct?.['@id'],
      currentOrderProduct?.productGroup?.id,
      orderProductId,
      orderProductActions,
      product,
      refreshCart,
      salesCompany?.id,
    ],
  );

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    [],
  );

  const ensureCustomizationRequired = useCallback(async () => {
    if (orderProductId || orderProduct?.id || orderProduct?.['@id']) {
      return false;
    }

    if (!shouldCheckCustomization) {
      return false;
    }

    const providerId = salesCompany?.id || '';
    if (
      hasShopProductCustomizationGroups(product)
    ) {
      return true;
    }

    if (product?.customizationGroupsLoaded === true) {
      return false;
    }

    const productId = normalizeId(product?.id || product?.['@id']);
    if (!productId) {
      return false;
    }

    const cacheKey = `${providerId}:${productId}`;
    if (productGroupRequirementCache.has(cacheKey)) {
      return productGroupRequirementCache.get(cacheKey);
    }

    const baseFilter = {
      product: productId,
      itemsPerPage: 1,
    };

    const groupFilters = providerId
      ? {...baseFilter, company: providerId, ...silentStoreMeta}
      : {...baseFilter, ...silentStoreMeta};

    let groups = [];

    try {
      const response = await productGroupStore.actions.getItems(groupFilters);
      groups = extractItems(response);
    } catch {
      const catalogProduct = await fetchShopCatalogProduct({
        companyId: providerId,
        productId,
        productTypes: catalogProductTypes,
      }).catch(() => null);

      const hasCatalogGroups = hasShopProductCustomizationGroups(catalogProduct);
      productGroupRequirementCache.set(cacheKey, hasCatalogGroups);
      return hasCatalogGroups;
    }

    const hasGroups = groups.length > 0;
    productGroupRequirementCache.set(cacheKey, hasGroups);
    return hasGroups;
  }, [
    orderProduct,
    orderProductId,
    product,
    catalogProductTypes,
    productGroupStore.actions,
    salesCompany?.id,
    shouldCheckCustomization,
  ]);

  const increase = useCallback(async () => {
    // Stock rules (api-platform-products#75): no purchase for a product without stock.
    if (product?.stock?.purchasable === false) {
      return;
    }

    let requiresCustomization = false;
    try {
      requiresCustomization = await ensureCustomizationRequired();
    } catch {
      requiresCustomization = false;
    }

    if (requiresCustomization) {
      await openShopCustomize({
        cart,
        navigation,
        presentation: width < 900 ? 'bottomSheet' : null,
        productId: product?.id || product?.['@id'],
        refreshCart,
      });
      return;
    }

    const next = quantity + 1;
    setQuantity(next);
    persist(next);
  }, [
    ensureCustomizationRequired,
    cart,
    navigation,
    persist,
    product,
    quantity,
    refreshCart,
    width,
  ]);

  const productName = String(product?.product || product?.name || 'produto').trim();

  const decrease = useCallback(() => {
    const next = quantity > 0 ? quantity - 1 : 0;
    setQuantity(next);
    persist(next);
  }, [persist, quantity]);
  const isDesktopActiveState = width >= 900 && quantity > 0;
  const activeControlColor = isDesktopActiveState ? '#FFFFFF' : iconColor;

  return (
    <View
      style={[
        {
          minHeight: 54,
          borderWidth: 1,
          borderColor: iconColor,
          borderRadius: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: isDesktopActiveState ? iconColor : '#fff',
          paddingHorizontal: 14,
        },
        style,
      ]}>
      <TouchableOpacity
        accessibilityLabel={`Diminuir quantidade de ${productName}`}
        onPress={decrease}
        disabled={quantity <= 0}>
        <Icon
          name={quantity <= 1 ? 'delete' : 'remove'}
          size={22}
          color={quantity > 0 ? activeControlColor : 'transparent'}
        />
      </TouchableOpacity>

      <Text
        style={[
          {
            color: activeControlColor,
            fontSize: 22,
            fontWeight: '700',
          },
          textStyle,
        ]}>
        {quantity}
      </Text>

      <TouchableOpacity
        accessibilityLabel={`Aumentar quantidade de ${productName}`}
        onPress={increase}>
        <Icon name="add" size={24} color={activeControlColor} />
      </TouchableOpacity>
    </View>
  );
}
// TODO(store-first): quando este arquivo for mexido, mover a leitura para stores, remover api.fetch e evitar repassar dados em objetos quando o store ja resolver isso.
