import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { colors } from "@/shared/theme";

type PhotoPickerProps = {
  photos: string[];
  onChange: (photos: string[]) => void;
  max: number;
};

/** Thumbnails (tap to remove) plus "Take a photo" and "Choose photos". */
export function PhotoPicker({ photos, onChange, max }: PhotoPickerProps) {
  const { t } = useTranslation();
  const [cameraDenied, setCameraDenied] = useState(false);

  const add = (uris: string[]) => onChange([...photos, ...uris].slice(0, max));

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setCameraDenied(true);
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.7 });
    if (!result.canceled) {
      add(result.assets.map((a) => a.uri));
    }
  };

  const choosePhotos = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: max - photos.length,
      quality: 0.7,
    });
    if (!result.canceled) {
      add(result.assets.map((a) => a.uri));
    }
  };

  return (
    <View style={styles.container}>
      {photos.length > 0 ? (
        <View style={styles.photos}>
          {photos.map((uri, index) => (
            <Pressable
              key={uri}
              accessibilityRole="button"
              accessibilityLabel={t("photos.remove", { number: index + 1 })}
              onPress={() => onChange(photos.filter((p) => p !== uri))}
            >
              <Image source={{ uri }} style={styles.photo} contentFit="cover" />
              <Text style={styles.remove} importantForAccessibility="no">
                ✕
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {photos.length < max ? (
        <View style={styles.buttons}>
          <View style={styles.flex}>
            <AppButton label={t("photos.take")} variant="secondary" onPress={() => void takePhoto()} />
          </View>
          <View style={styles.flex}>
            <AppButton label={t("photos.choose")} variant="secondary" onPress={() => void choosePhotos()} />
          </View>
        </View>
      ) : null}
      {cameraDenied ? <InfoBox tone="warning">{t("photos.cameraDenied")}</InfoBox> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  photos: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  photo: {
    width: 92,
    height: 92,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  remove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    overflow: "hidden",
    textAlign: "center",
    lineHeight: 24,
    fontSize: 13,
    color: colors.white,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  buttons: {
    flexDirection: "row",
    gap: 10,
  },
  flex: {
    flex: 1,
  },
});
