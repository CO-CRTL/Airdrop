/**
 * TradingViewChart - Embeddable TradingView chart with 1-second interval support
 * Supports OAuth-based chart selection and customization
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity, Modal } from 'react-native';
import { WebView } from 'react-native-webview';

interface TradingViewChartProps {
  symbol: string;
  interval?: '1S' | '1' | '3' | '5' | '15' | '30' | '60' | '240' | '1D' | '1W' | '1M';
  theme?: 'light' | 'dark';
  height?: number;
  width?: number;
  hideToolbar?: boolean;
  allowFullscreen?: boolean;
  oauthEnabled?: boolean;
  onChartReady?: () => void;
}

const TradingViewChart: React.FC<TradingViewChartProps> = ({
  symbol,
  interval = '1',
  theme = 'light',
  height = 450,
  width,
  hideToolbar = false,
  allowFullscreen = true,
  oauthEnabled = false,
  onChartReady
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const webViewRef = useRef<WebView>(null);

  // Convert symbol to TradingView format
  const getTradingViewSymbol = (sym: string): string => {
    const mapping: { [key: string]: string } = {
      'BTC': 'BINANCE:BTCUSDT',
      'ETH': 'BINANCE:ETHUSDT',
      'ADA': 'BINANCE:ADAUSDT',
      'SOL': 'BINANCE:SOLUSDT',
      'BNB': 'BINANCE:BNBUSDT',
      'XRP': 'BINANCE:XRPUSDT',
      'DOGE': 'BINANCE:DOGEUSDT',
      'MATIC': 'BINANCE:MATICUSDT',
      'AVAX': 'BINANCE:AVAXUSDT',
      'LINK': 'BINANCE:LINKUSDT',
      'UNI': 'BINANCE:UNIUSDT',
      'SNEK': 'BINANCE:SNEKUSDT', // May need adjustment
    };

    // Check if it's a Cardano token (might need custom exchange)
    if (['CO', 'PY'].includes(sym.toUpperCase())) {
      // Cardano tokens might need special handling or custom exchange
      return `COINBASE:${sym.toUpperCase()}USD`; // Fallback
    }

    return mapping[sym.toUpperCase()] || `BINANCE:${sym.toUpperCase()}USDT`;
  };

  const tradingViewSymbol = getTradingViewSymbol(symbol);

  // Build TradingView widget HTML
  const getChartHTML = (): string => {
    const containerId = `tradingview_${symbol}_${Date.now()}`;
    
    return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script type="text/javascript" src="https://s3.tradingview.com/tv.js"></script>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: ${theme === 'dark' ? '#1e1e1e' : '#ffffff'};
    }
    #${containerId} {
      width: 100%;
      height: ${height}px;
    }
  </style>
</head>
<body>
  <div id="${containerId}"></div>
  <script type="text/javascript">
    new TradingView.widget({
      "autosize": true,
      "symbol": "${tradingViewSymbol}",
      "interval": "${interval}",
      "timezone": "Etc/UTC",
      "theme": "${theme}",
      "style": "1",
      "locale": "en",
      "toolbar_bg": "${theme === 'dark' ? '#1e1e1e' : '#ffffff'}",
      "enable_publishing": false,
      "allow_symbol_change": ${oauthEnabled ? 'true' : 'false'},
      "hideideas": ${hideToolbar ? 'true' : 'false'},
      "studies": [],
      "container_id": "${containerId}",
      "width": "100%",
      "height": ${height},
      "hide_top_toolbar": ${hideToolbar},
      "save_image": false,
      "details": true,
      "hotlist": true,
      "calendar": false,
      "news": [],
      "studies_overrides": {},
      "overrides": {
        "mainSeriesProperties.candleStyle.upColor": "#16A34A",
        "mainSeriesProperties.candleStyle.downColor": "#DC2626",
        "paneProperties.background": "${theme === 'dark' ? '#1e1e1e' : '#ffffff'}",
        "paneProperties.backgroundType": "solid"
      },
      "onChartReady": function() {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'chartReady' }));
        }
      }
    });
  </script>
</body>
</html>`;
  };

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'chartReady') {
        setLoading(false);
        onChartReady?.();
      }
    } catch (error) {
      // Ignore parse errors
    }
  };

  const handleLoadError = () => {
    setError('Failed to load TradingView chart');
    setLoading(false);
  };

  if (error) {
    return (
      <View style={[styles.container, { height }]}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={() => {
            setError(null);
            setLoading(true);
            webViewRef.current?.reload();
          }}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const chartContent = (
    <View style={[styles.container, { height, width: width || '100%' }]}>
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={styles.loadingText}>Loading chart...</Text>
        </View>
      )}
      
      <WebView
        ref={webViewRef}
        source={{ html: getChartHTML() }}
        style={styles.webView}
        onMessage={handleMessage}
        onError={handleLoadError}
        onLoadEnd={() => {
          // Timeout fallback if chartReady message doesn't arrive
          setTimeout(() => {
            if (loading) {
              setLoading(false);
              onChartReady?.();
            }
          }, 3000);
        }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        scalesPageToFit={true}
      />

      {!hideToolbar && allowFullscreen && (
        <TouchableOpacity
          style={styles.fullscreenButton}
          onPress={() => setFullscreen(true)}
        >
          <Text style={styles.fullscreenButtonText}>⛶</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  if (fullscreen) {
    return (
      <Modal
        visible={fullscreen}
        animationType="slide"
        onRequestClose={() => setFullscreen(false)}
      >
        <View style={styles.fullscreenContainer}>
          <View style={styles.fullscreenHeader}>
            <Text style={styles.fullscreenTitle}>{symbol} Chart</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setFullscreen(false)}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
          <TradingViewChart
            symbol={symbol}
            interval={interval}
            theme={theme}
            height={800}
            hideToolbar={false}
            allowFullscreen={false}
            oauthEnabled={oauthEnabled}
          />
        </View>
      </Modal>
    );
  }

  return chartContent;
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  webView: {
    backgroundColor: 'transparent',
    flex: 1
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    zIndex: 1
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280'
  },
  fullscreenButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 4,
    padding: 8,
    zIndex: 10
  },
  fullscreenButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold'
  },
  fullscreenContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF'
  },
  fullscreenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB'
  },
  fullscreenTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827'
  },
  closeButton: {
    padding: 8,
    borderRadius: 4,
    backgroundColor: '#F3F4F6'
  },
  closeButtonText: {
    fontSize: 18,
    color: '#111827',
    fontWeight: 'bold'
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12
  },
  retryButton: {
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    alignSelf: 'center'
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600'
  }
});

export default TradingViewChart;

