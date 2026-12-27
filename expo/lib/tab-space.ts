import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Height of the bottom menu above the safe-area inset: Quick view's bar, and the iPhone's tab bar. */
const BAR = Platform.select({ web: 64, ios: 49, default: 0 });

/**
 * Bottom space a page opened inside a tab keeps free so its last content and its fixed buttons clear the bottom menu.
 * Android lays tab content out above its navigation bar already.
 */
export function useTabSpace(): number {
  const bottom = useSafeAreaInsets().bottom;
  return Platform.OS === "android" ? 0 : bottom + BAR;
}
