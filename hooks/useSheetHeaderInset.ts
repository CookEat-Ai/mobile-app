import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const SHEET_MAX_WIDTH = 560;

/** The iPhone Duo camera sits in the top right corner, over the header of a tall centered sheet. */
export function useSheetHeaderInset(): number {
  const { width } = useWindowDimensions();
  const { right } = useSafeAreaInsets();
  return Math.max(0, right - Math.max(0, width - SHEET_MAX_WIDTH) / 2);
}
