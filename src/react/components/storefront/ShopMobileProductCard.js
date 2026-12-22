import React from 'react';
import {Image, Text, TouchableOpacity, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useNavigation} from '@react-navigation/native';

import ShopOutOfStockNotice from '@controleonline/ui-shop/src/react/components/storefront/ShopOutOfStockNotice';
import {isShopProductOutOfStock, shopOutOfStockCardStyle} from '@controleonline/ui-shop/src/react/utils/shopStock';
import ShopQuantityControl from '@controleonline/ui-shop/src/react/components/storefront/ShopQuantityControl';
import {openShopCustomize} from '@controleonline/ui-shop/src/react/utils/shopCustomizeNavigation';
import {rememberShopCatalogProduct} from '@controleonline/ui-shop/src/react/utils/shopCatalog';
import {
  formatMoney,
  getImageFromRelations,
  normalizeId,
  pickTheme,
} from '@controleonline/ui-shop/src/react/utils/shop';
import {
  mobileProductActionButtonStyle,
  mobileProductActionTextStyle,
  mobileProductBodyStyle,
  mobileProductCardStyle,
  mobileProductDescriptionStyle,
  mobileProductImageFallbackStyle,
  mobileProductImageFallbackTextStyle,
  mobileProductImageStyle,
  mobileProductInfoStyle,
  mobileProductMetaRowStyle,
  mobileProductNameStyle,
  mobileProductPriceStyle,
  mobileProductQuantityStyle,
  mobileProductQuantityTextStyle,
} from '@controleonline/ui-shop/src/react/components/storefront/ShopMobileProductCard.styles';

export default function ShopMobileProductCard({
  cart = null,
  company = null,
  mainCompany = null,
  product = null,
  refreshCart = null,
}) {
  const navigation = useNavigation();
  const outOfStock = isShopProductOutOfStock(product);
  const theme = pickTheme(company || mainCompany);
  const imageUrl = getImageFromRelations(product?.productFiles);
  const productId = normalizeId(product?.id || product?.['@id']);
  const companyId = normalizeId(
    company?.id ||
      company?.['@id'] ||
      mainCompany?.id ||
      mainCompany?.['@id'],
  );
  const hasInlineGroups =
    Array.isArray(product?.productGroups) && product.productGroups.length > 0;
  const requiresCustomization =
    product?.type === 'custom' ||
    hasInlineGroups ||
    product?.hasCustomizationGroups === true;

  const openDetails = () => {
    if (!productId) {
      return;
    }

    rememberShopCatalogProduct(product);
    navigation.navigate('ShopProductPage', {id: productId, companyId});
  };

  const openCustomize = () =>
    openShopCustomize({
      cart,
      navigation,
      presentation: 'bottomSheet',
      productId,
      redirectToCart: true,
      refreshCart,
    });

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={openDetails}
      style={[mobileProductCardStyle({theme}), shopOutOfStockCardStyle(outOfStock)]}>
      <View style={mobileProductBodyStyle}>
        <View style={mobileProductInfoStyle}>
          <Text numberOfLines={2} style={mobileProductNameStyle({theme})}>
            {product?.product || 'Produto'}
          </Text>

          {product?.description ? (
            <Text
              numberOfLines={2}
              style={mobileProductDescriptionStyle({theme})}>
              {product.description}
            </Text>
          ) : null}

          <View style={mobileProductMetaRowStyle}>
            <Text style={mobileProductPriceStyle({theme})}>
              {formatMoney(product?.price)}
            </Text>
          </View>
        </View>

        {imageUrl ? (
          <Image
            resizeMode="cover"
            source={{uri: imageUrl}}
            style={mobileProductImageStyle}
          />
        ) : (
          <View style={mobileProductImageFallbackStyle({theme})}>
            <Text style={mobileProductImageFallbackTextStyle({theme})}>
              Sem imagem
            </Text>
          </View>
        )}
      </View>

      {outOfStock ? (
        <ShopOutOfStockNotice product={product} theme={theme} />
      ) : requiresCustomization ? (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={openCustomize}
          style={mobileProductActionButtonStyle({theme})}>
          <Text style={mobileProductActionTextStyle({theme})}>
            Personalizar
          </Text>
          <Icon name="tune" size={17} color={theme.primary} />
        </TouchableOpacity>
      ) : (
        <ShopQuantityControl
          cart={cart}
          iconColor={theme.primary}
          product={product}
          refreshCart={refreshCart}
          style={mobileProductQuantityStyle({theme})}
          textStyle={mobileProductQuantityTextStyle({theme})}
        />
      )}
    </TouchableOpacity>
  );
}
