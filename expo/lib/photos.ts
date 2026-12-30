import { requireOptionalNativeModule } from "expo";
import type * as ManipulatorModule from "expo-image-manipulator";
import type * as PickerModule from "expo-image-picker";
import { Platform } from "react-native";

// Both modules arrive with a new build of the app: an older build has neither, and says so instead of closing.
const web = Platform.OS === "web";
const Picker: typeof PickerModule | null = web || requireOptionalNativeModule("ExponentImagePicker") ? require("expo-image-picker") : null;
const Manipulator: typeof ManipulatorModule | null =
  web || requireOptionalNativeModule("ExpoImageManipulator") ? require("expo-image-manipulator") : null;

/** False on a build of the app that cannot open the photo library yet. */
export const photosAvailable = Picker !== null && Manipulator !== null;

/** A photo chosen for an ad: `uri` shows it on this phone, `data` is what is sent (JPEG in base64). */
export type PickedPhoto = { uri: string; data: string };

const MAX_SIDE = 1600;

/** Opens the phone's photo library and returns the chosen photos, reduced as the site reduces them before sending. */
export async function pickPhotos(limit: number): Promise<PickedPhoto[]> {
  if (!Picker || !Manipulator || limit < 1) return [];
  const result = await Picker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: limit > 1, selectionLimit: limit, quality: 1 });
  if (result.canceled) return [];
  const photos: PickedPhoto[] = [];
  for (const asset of result.assets.slice(0, limit)) {
    const big = Math.max(asset.width, asset.height) > MAX_SIDE;
    const resize = big ? [{ resize: asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE } }] : [];
    const out = await Manipulator.manipulateAsync(asset.uri, resize, { compress: 0.75, format: Manipulator.SaveFormat.JPEG, base64: true });
    if (out.base64) photos.push({ uri: out.uri, data: out.base64.replace(/^data:[^,]*,/, "") });
  }
  return photos;
}
