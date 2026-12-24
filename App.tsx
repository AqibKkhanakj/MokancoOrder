/**
 * Mokanco Order
 * Opens https://order.mokanco.com in a full-screen WebView on iOS and Android.
 *
 * @format
 */

import {useCallback, useEffect, useRef, useState} from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Linking,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';
import type {
  WebViewErrorEvent,
  WebViewNavigation,
  WebViewOpenWindowEvent,
} from 'react-native-webview/lib/WebViewTypes';

const ORDER_URL = 'https://order.mokanco.com';
const SPLASH_DURATION_MS = 2000;

function isWebUrl(url: string) {
  return url.startsWith('https://') || url.startsWith('http://');
}

function BrandSplash() {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(spin, {
      toValue: 1,
      duration: SPLASH_DURATION_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.splash}>
      <Animated.Image
        source={require('./assets/branding/splash-logo.png')}
        style={[styles.splashLogo, {transform: [{rotate}]}]}
        resizeMode="contain"
      />
    </View>
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <OrderWebView />
    </SafeAreaProvider>
  );
}

function OrderWebView() {
  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [sourceUrl, setSourceUrl] = useState(ORDER_URL);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pageReady, setPageReady] = useState(false);
  const [splashMinDone, setSplashMinDone] = useState(false);
  const [splashCycle, setSplashCycle] = useState(0);

  const showSplash = !loadError && (!pageReady || !splashMinDone);

  const reload = useCallback(() => {
    setLoadError(null);
    setPageReady(false);
    setSplashMinDone(false);
    setSplashCycle(cycle => cycle + 1);
    webViewRef.current?.reload();
  }, []);

  useEffect(() => {
    setSplashMinDone(false);
    const timer = setTimeout(() => setSplashMinDone(true), SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [splashCycle]);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (canGoBack) {
          webViewRef.current?.goBack();
          return true;
        }
        return false;
      },
    );

    return () => subscription.remove();
  }, [canGoBack]);

  const onNavigationStateChange = (navState: WebViewNavigation) => {
    setCanGoBack(navState.canGoBack);
  };

  const onOpenWindow = (event: WebViewOpenWindowEvent) => {
    const targetUrl = event.nativeEvent.targetUrl;
    if (targetUrl && isWebUrl(targetUrl)) {
      setSourceUrl(targetUrl);
    }
  };

  const onError = (event: WebViewErrorEvent) => {
    setLoadError(event.nativeEvent.description || 'Unable to load the order page.');
  };

  return (
    <View style={styles.screen}>
      {loadError ? (
        <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
          <View style={styles.center}>
            <Text style={styles.errorTitle}>Could not open Mokanco Order</Text>
            <Text style={styles.errorText}>{loadError}</Text>
            <Pressable style={styles.retryButton} onPress={reload}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      ) : (
        <>
          <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
            <WebView
              ref={webViewRef}
              source={{uri: sourceUrl}}
              style={styles.webview}
              originWhitelist={['https://*', 'http://*']}
              javaScriptEnabled
              domStorageEnabled
              sharedCookiesEnabled
              thirdPartyCookiesEnabled
              cacheEnabled
              allowsBackForwardNavigationGestures
              setSupportMultipleWindows
              mediaPlaybackRequiresUserAction={false}
              allowsInlineMediaPlayback
              mixedContentMode="compatibility"
              onNavigationStateChange={onNavigationStateChange}
              onOpenWindow={onOpenWindow}
              onError={onError}
              onLoadEnd={() => setPageReady(true)}
              onHttpError={event => {
                if (event.nativeEvent.statusCode >= 500) {
                  setLoadError(
                    `The order page returned an error (${event.nativeEvent.statusCode}).`,
                  );
                }
              }}
              onShouldStartLoadWithRequest={request => {
                if (isWebUrl(request.url) || request.url === 'about:blank') {
                  return true;
                }
                Linking.openURL(request.url).catch(() => undefined);
                return false;
              }}
            />
          </SafeAreaView>
          {showSplash ? <BrandSplash key={splashCycle} /> : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  webview: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  splash: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F6F1E8',
  },
  splashLogo: {
    width: 140,
    height: 123,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#ffffff',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111111',
    textAlign: 'center',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#555555',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#111111',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
});

export default App;
