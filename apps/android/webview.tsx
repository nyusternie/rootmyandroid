// apps/android/webview.tsx — the native in-app browser WebView bridge
// (WebViewManager.kt, JS name `RMAWebView`; the DISCOVER tab's browser
// modal). Non-Android/jest: the component is never rendered there.
import { requireNativeComponent, type ViewProps } from 'react-native';

type RMAWebViewProps = ViewProps & { url: string };

export const RMAWebView = requireNativeComponent<RMAWebViewProps>('RMAWebView');
