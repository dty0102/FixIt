import { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, ViewStyle } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/shared/theme";

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
  /** Use withHeader on screens that show the stack header, so the top inset isn't applied twice. */
  withHeader?: boolean;
  /** Pinned below the content, e.g. the Continue button. */
  footer?: ReactNode;
};

const ALL_EDGES: Edge[] = ["top", "left", "right", "bottom"];
const BELOW_HEADER_EDGES: Edge[] = ["left", "right", "bottom"];

export function Screen({ children, scroll = false, style, withHeader = false, footer }: ScreenProps) {
  const content = scroll ? (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={[styles.content, style]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, styles.content, style]}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={withHeader ? BELOW_HEADER_EDGES : ALL_EDGES}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={withHeader && Platform.OS === "ios" ? 100 : 0}
      >
        {content}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  fill: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 16,
  },
  footer: {
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    backgroundColor: colors.background,
  },
});
