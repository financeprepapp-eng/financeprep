import type { ComponentType } from 'react';

// iOS draws these with SwiftUI (see NativeSettings.ios.tsx). Everywhere else they are null
// and the Profile screen shows its React Native cards instead.
export const NativeSettings: ComponentType | null = null;
export const NativeLegalRows: ComponentType | null = null;
