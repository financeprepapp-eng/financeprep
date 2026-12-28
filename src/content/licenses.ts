// Open-source licenses and other credits shown under Profile > Licenses.
// The package list is generated: npm run build:licenses (scripts/build-licenses.ts).
import generated from './licenses.generated.json';

export type LicensePackage = { name: string; version: string; license: string; copyright?: string };

export const LICENSE_PACKAGES: LicensePackage[] = generated.packages;

/** Full text per license id, without the copyright lines (those are listed per package). */
export const LICENSE_TEXTS: Record<string, string> = generated.texts;

/** Fonts and icons inside the app that are not our own. */
export const LICENSE_ASSETS: LicensePackage[] = [
  {
    name: 'Josefin Sans (font)',
    version: 'Bold',
    license: 'OFL-1.1',
    copyright: 'Copyright 2010 The Josefin Sans Project Authors (https://github.com/ThomasJockin/JosefinSansFont-master)',
  },
  {
    name: 'Ionicons (icons)',
    version: 'via @expo/vector-icons',
    license: 'MIT',
    copyright: 'Copyright (c) 2015-present Ionic (http://ionic.io/)',
  },
];
