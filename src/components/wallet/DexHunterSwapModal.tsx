import React, { useEffect, useState } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import DexHunterService from '../../services/DexHunterService';

interface Props {
  visible: boolean;
  onClose: () => void;
  buyerAddress: string;
}

const DexHunterSwapModal: React.FC<Props> = ({ visible, onClose, buyerAddress }) => {
  const dh = DexHunterService.getInstance();
  const [amountAda, setAmountAda] = useState<string>('0');
  const [loading, setLoading] = useState(false);
  const [quote, setQuote] = useState<{ out: number } | null>(null);

  useEffect(() => { setQuote(null); }, [visible]);

  const estimate = async () => {
    try {
      setLoading(true);
      const ADA = dh.getTokenIdForSymbol('ADA')!;
      const SNEK = dh.getTokenIdForSymbol('SNEK')!;
      const q = await dh.estimateSwap({ amount_in: Number(amountAda), token_in: ADA, token_out: SNEK, slippage: 0.05 });
      setQuote({ out: q.total_output_without_slippage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Swap ADA to SNEK</Text>
            <TouchableOpacity onPress={onClose}><Text style={styles.close}>Close</Text></TouchableOpacity>
          </View>
          <Text style={styles.label}>Amount (ADA)</Text>
          <TextInput style={styles.input} value={amountAda} onChangeText={setAmountAda} keyboardType="decimal-pad" />
          <TouchableOpacity style={styles.btn} onPress={estimate} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Estimate</Text>}
          </TouchableOpacity>
          {quote && (
            <View style={styles.quoteBox}>
              <Text style={styles.quoteText}>You receive ~ {quote.out.toLocaleString()} SNEK</Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', padding: 16, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontWeight: '700', fontSize: 16 },
  close: { color: '#3154A5' },
  label: { fontSize: 12, color: '#6B7280' },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 6, padding: 8, marginTop: 6, marginBottom: 12 },
  btn: { backgroundColor: '#3154A5', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600' },
  quoteBox: { marginTop: 12, padding: 12, backgroundColor: '#F3F4F6', borderRadius: 8 },
  quoteText: { color: '#111827' },
});

export default DexHunterSwapModal;


