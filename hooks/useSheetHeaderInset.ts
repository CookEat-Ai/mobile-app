import { useCallback, useState } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const SHEET_MAX_WIDTH = 560;
/** Bottom of the camera, clock and network column on the closed iPhone Duo, with a margin. */
const CAMERA_ZONE_HEIGHT = 160;

/**
 * Keeps the header of a centered bottom sheet clear of the iPhone Duo camera (top right corner).
 * Pass onLayout to the sheet: shorter sheets start below the camera and keep the usual header.
 */
export function useSheetHeaderInset() {
  const { width } = useWindowDimensions();
  const { right } = useSafeAreaInsets();
  const [reachesCamera, setReachesCamera] = useState(false);
  const onLayout = useCallback((event: LayoutChangeEvent) => setReachesCamera(event.nativeEvent.layout.y < CAMERA_ZONE_HEIGHT), []);
  return { onLayout, headerInset: reachesCamera ? Math.max(0, right - Math.max(0, width - SHEET_MAX_WIDTH) / 2) : 0 };
}
