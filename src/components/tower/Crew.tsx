// Still pictures of the crew, cut to the figure. For moving crew use <Sprite>.
import { Image } from 'expo-image';
import type { ImageStyle, StyleProp } from 'react-native';

const STILLS = {
  'bix-happy': [require('../../../assets/crew/bix-happy.webp'), 0.602],
  'bix-party': [require('../../../assets/crew/bix-party.webp'), 0.856],
  'bix-think': [require('../../../assets/crew/bix-think.webp'), 0.515],
  'bix-sad': [require('../../../assets/crew/bix-sad.webp'), 0.469],
  'ava-happy': [require('../../../assets/crew/ava-happy.webp'), 0.331],
  'ava-party': [require('../../../assets/crew/ava-party.webp'), 0.331],
  'ava-think': [require('../../../assets/crew/ava-think.webp'), 0.3],
  'theo-happy': [require('../../../assets/crew/theo-happy.webp'), 0.627],
  'theo-party': [require('../../../assets/crew/theo-party.webp'), 0.708],
  'theo-think': [require('../../../assets/crew/theo-think.webp'), 0.296],
  'kai-happy': [require('../../../assets/crew/kai-happy.webp'), 0.402],
  'kai-party': [require('../../../assets/crew/kai-party.webp'), 0.75],
  'kai-think': [require('../../../assets/crew/kai-think.webp'), 0.402],
  'rio-happy': [require('../../../assets/crew/rio-happy.webp'), 0.4],
  'rio-party': [require('../../../assets/crew/rio-party.webp'), 0.662],
  'rio-think': [require('../../../assets/crew/rio-think.webp'), 0.327],
  'nova-happy': [require('../../../assets/crew/nova-happy.webp'), 0.825],
  'nova-party': [require('../../../assets/crew/nova-party.webp'), 0.958],
  'nova-think': [require('../../../assets/crew/nova-think.webp'), 0.715],
} as const;

export type CrewPose = keyof typeof STILLS;

/** A crew member, `height` points tall. Decorative, hidden from screen readers. */
export function Crew({ pose, height, style }: { pose: CrewPose; height: number; style?: StyleProp<ImageStyle> }) {
  const [source, ratio] = STILLS[pose];
  return (
    <Image
      source={source}
      style={[{ height, width: height * ratio }, style]}
      contentFit="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
