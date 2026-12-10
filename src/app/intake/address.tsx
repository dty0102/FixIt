import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  GeocoderError,
  locateCurrentAddress,
  searchAddress,
  type AddressCandidate,
} from "@/features/address";
import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { useIntake } from "@/features/intake/IntakeProvider";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { OptionGroup } from "@/shared/components/OptionGroup";
import { Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { colors } from "@/shared/theme";

type Status = "idle" | "searching" | "locating" | "noMatch" | "networkError" | "locationDenied" | "locationUnavailable" | "confirmLocation";

/** Screen 1: street address via Census search or the phone's location, confirmed by the renter. */
export default function AddressScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { draft, update } = useIntake();

  const [query, setQuery] = useState(draft.address?.line ?? "");
  const [unit, setUnit] = useState(draft.address?.unit ?? "");
  const [candidates, setCandidates] = useState<AddressCandidate[]>(draft.address ? [draft.address] : []);
  const [selected, setSelected] = useState<string | undefined>(draft.address?.line);
  const [locationFallback, setLocationFallback] = useState<AddressCandidate | null>(null);
  const [status, setStatus] = useState<Status>("idle");

  const busy = status === "searching" || status === "locating";

  const find = async (text = query) => {
    if (!text.trim()) {
      return;
    }
    setStatus("searching");
    setCandidates([]);
    setSelected(undefined);
    try {
      const results = await searchAddress(text.trim());
      // A location lookup still has codes from coordinates if the Census street search misses.
      const list = results.length > 0 ? results : locationFallback ? [locationFallback] : [];
      setCandidates(list);
      setSelected(list.length === 1 ? list[0].line : undefined);
      setStatus(list.length > 0 ? "idle" : "noMatch");
    } catch (error) {
      setStatus(error instanceof GeocoderError && error.kind === "bad_response" ? "noMatch" : "networkError");
    }
  };

  const fillFromLocation = async () => {
    setStatus("locating");
    const result = await locateCurrentAddress();
    if (result.kind === "ok") {
      setQuery(result.searchText);
      setLocationFallback(result.candidate);
      setStatus("confirmLocation");
    } else {
      setStatus(result.kind === "denied" ? "locationDenied" : "locationUnavailable");
    }
  };

  const chosen = candidates.find((c) => c.line === selected);
  const canUseUnchecked = (status === "noMatch" || status === "networkError") && query.trim().length > 0;

  const next = (candidate: AddressCandidate) => {
    update({ address: { ...candidate, unit: unit.trim() || undefined } });
    router.push("/intake/building");
  };

  const message: Partial<Record<Status, { tone: "info" | "warning"; text: string }>> = {
    noMatch: { tone: "warning", text: t("address.noMatch") },
    networkError: { tone: "warning", text: t("address.networkError") },
    locationDenied: { tone: "warning", text: t("address.locationDenied") },
    locationUnavailable: { tone: "warning", text: t("address.locationUnavailable") },
    confirmLocation: { tone: "info", text: t("address.confirmLocation") },
  };
  const notice = message[status];

  return (
    <Screen
      scroll
      withHeader
      footer={
        <AppButton
          label={t("common.continue")}
          disabled={!chosen}
          onPress={() => chosen && next(chosen)}
        />
      }
    >
      <ScreenTitle title={t("address.title")} subtitle={t("address.subtitle")} />

      <View style={styles.section}>
        <TextField
          label={t("address.searchLabel")}
          placeholder={t("address.searchPlaceholder")}
          value={query}
          onChangeText={setQuery}
          autoComplete="street-address"
          textContentType="fullStreetAddress"
          returnKeyType="search"
          onSubmitEditing={() => void find()}
        />
        <AppButton label={busy && status === "searching" ? t("address.searching") : t("address.find")} onPress={() => void find()} disabled={busy || !query.trim()} />
        <AppButton
          label={status === "locating" ? t("address.locating") : t("address.useLocation")}
          variant="secondary"
          onPress={() => void fillFromLocation()}
          disabled={busy}
        />
        {busy ? <ActivityIndicator color={colors.blue} /> : null}
      </View>

      {notice ? (
        <View style={styles.section}>
          <InfoBox tone={notice.tone}>{notice.text}</InfoBox>
          {canUseUnchecked ? (
            <>
              <AppButton
                label={t("address.useAnyway")}
                variant="secondary"
                onPress={() =>
                  next({ line: query.trim(), street: query.trim(), city: "", state: "", zip: "", geo: null })
                }
              />
              <Text style={styles.note}>{t("address.unchecked")}</Text>
            </>
          ) : null}
        </View>
      ) : null}

      {candidates.length > 0 ? (
        <View style={styles.section}>
          <OptionGroup
            label={t("address.pickTitle")}
            options={candidates.map((c) => ({ value: c.line, label: c.line }))}
            value={selected}
            onChange={setSelected}
          />
          <TextField
            label={t("address.unitLabel")}
            placeholder={t("address.unitPlaceholder")}
            value={unit}
            onChangeText={setUnit}
          />
        </View>
      ) : null}

      <Text style={styles.privacy}>{t("address.privacy")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
    marginBottom: 20,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  privacy: {
    marginTop: "auto",
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
});
