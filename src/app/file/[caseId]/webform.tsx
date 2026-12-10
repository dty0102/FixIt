import { Stack, useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView, type WebViewNavigation } from "react-native-webview";

import { CopyPanel } from "@/features/handoff/components/CopyPanel";
import { complaintFields } from "@/features/handoff/content";
import { useFilingCase } from "@/features/handoff/useFilingCase";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { colors } from "@/shared/theme";

// The typings default the extra-props parameter to `undefined`, which makes every prop `never`.
type AgencyWebView = WebView<object>;

/**
 * The agency's own web form inside the app, with the renter's details to copy beside it.
 * Nothing is injected or submitted for them; incognito keeps no cookies or logins.
 */
export default function WebFormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { caseId, item, channel, bundle, loaded } = useFilingCase();
  const webView = useRef<AgencyWebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [failed, setFailed] = useState(false);
  const fields = useMemo(() => (item ? complaintFields(bundle, item) : []), [bundle, item]);

  if (!item || !channel?.url) {
    return <Screen withHeader>{loaded ? <InfoBox tone="warning">{t("caseDetail.notFound")}</InfoBox> : null}</Screen>;
  }
  const url = channel.url;

  const filed = () => router.replace({ pathname: "/file/[caseId]/done", params: { caseId, channel: channel.id } });

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: channel.agency,
          headerRight: () => (
            <Pressable accessibilityRole="button" onPress={filed} hitSlop={8}>
              <Text style={styles.headerAction}>{t("webform.filed")}</Text>
            </Pressable>
          ),
        }}
      />
      {failed ? (
        <View style={styles.error}>
          <InfoBox tone="warning">{t("webform.loadError")}</InfoBox>
          <AppButton label={t("webform.openInBrowser")} variant="secondary" onPress={() => void Linking.openURL(url)} />
        </View>
      ) : (
        <WebView<object>
          ref={webView}
          source={{ uri: url }}
          style={styles.web}
          incognito
          startInLoadingState
          setSupportMultipleWindows={false}
          onNavigationStateChange={(state: WebViewNavigation) => setCanGoBack(state.canGoBack)}
          onError={() => setFailed(true)}
        />
      )}

      <View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.panelBar}>
          {canGoBack ? (
            <Pressable accessibilityRole="button" onPress={() => webView.current?.goBack()} hitSlop={8}>
              <Text style={styles.barAction}>‹ {t("webform.back")}</Text>
            </Pressable>
          ) : (
            <View />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: panelOpen }}
            onPress={() => setPanelOpen(!panelOpen)}
            hitSlop={8}
          >
            <Text style={styles.barAction}>{panelOpen ? t("webform.hideDetails") : t("webform.copyTitle")}</Text>
          </Pressable>
        </View>
        {panelOpen ? (
          <ScrollView style={styles.panelScroll} contentContainerStyle={styles.panelContent}>
            <CopyPanel fields={fields} />
            <Text style={styles.privacy}>{t("webform.privacy")}</Text>
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  web: {
    flex: 1,
  },
  error: {
    flex: 1,
    gap: 14,
    padding: 22,
  },
  headerAction: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.blue,
  },
  panel: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    backgroundColor: colors.background,
  },
  panelBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  barAction: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.blue,
  },
  panelScroll: {
    maxHeight: 280,
  },
  panelContent: {
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  privacy: {
    marginTop: 10,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
});
