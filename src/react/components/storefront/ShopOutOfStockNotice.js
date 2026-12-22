import React, {useState} from 'react';
import {Text, TextInput, TouchableOpacity, View} from 'react-native';
import {api} from '@controleonline/ui-common/src/api';
import {normalizeId} from '@controleonline/ui-shop/src/react/utils/shop';
import {buildStockAlertPayload} from '@controleonline/ui-shop/src/react/utils/shopStock';

/**
 * Replaces the buy actions of a product without stock (api-platform-products#75): no cart, only the
 * "Avise-me quando chegar" request, kept by the API and answered when the stock is back.
 */
export default function ShopOutOfStockNotice({product, theme, style}) {
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const notify = product?.stock?.notifyWhenAvailable !== false;

  const submit = async () => {
    if (!String(contact).trim()) {
      setMessage('Informe seu e-mail ou WhatsApp.');
      return;
    }
    setStatus('sending');
    setMessage('');
    try {
      await api.fetch(`products/${normalizeId(product?.id || product?.['@id'])}/stock-alert`, {
        method: 'POST',
        body: buildStockAlertPayload(contact, product?.showcaseItem?.showcase?.id),
      });
      setStatus('done');
    } catch (error) {
      setStatus('idle');
      setMessage('Não foi possível registrar o aviso. Tente novamente.');
    }
  };

  return (
    <View style={style}>
      <Text accessibilityLabel="Produto sem estoque" style={{color: '#6b7280', fontWeight: '700', textAlign: 'center'}}>
        Sem estoque
      </Text>
      {notify && status === 'done' ? (
        <Text style={{color: theme?.primary, marginTop: 8, textAlign: 'center'}}>
          Combinado! Avisamos quando chegar.
        </Text>
      ) : null}
      {notify && status !== 'done' ? (
        open ? (
          <View style={{marginTop: 8}}>
            <TextInput
              accessibilityLabel="E-mail ou WhatsApp para o aviso"
              autoCapitalize="none"
              onChangeText={setContact}
              placeholder="Seu e-mail ou WhatsApp"
              style={{borderColor: '#d1d5db', borderRadius: 10, borderWidth: 1, padding: 10}}
              value={contact}
            />
            {message ? <Text style={{color: '#b91c1c', marginTop: 4}}>{message}</Text> : null}
            <TouchableOpacity
              disabled={status === 'sending'}
              onPress={submit}
              style={{alignItems: 'center', backgroundColor: theme?.primary, borderRadius: 10, marginTop: 8, padding: 12}}>
              <Text style={{color: '#fff', fontWeight: '700'}}>
                {status === 'sending' ? 'Enviando...' : 'Avise-me quando chegar'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            accessibilityLabel="Avise-me quando chegar"
            onPress={() => setOpen(true)}
            style={{alignItems: 'center', borderColor: theme?.primary, borderRadius: 10, borderWidth: 1, marginTop: 8, padding: 12}}>
            <Text style={{color: theme?.primary, fontWeight: '700'}}>Avise-me quando chegar</Text>
          </TouchableOpacity>
        )
      ) : null}
    </View>
  );
}
