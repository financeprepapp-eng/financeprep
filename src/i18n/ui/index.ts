import { de } from './de';
import { en, type Dictionary, type MessageKey } from './en';
import { es } from './es';
import { fr } from './fr';
import { it } from './it';
import { pt } from './pt';
import { ru } from './ru';
import { zh } from './zh';

export type { Dictionary, MessageKey };

export const DICTIONARIES = { en: en as Dictionary, de, fr, it, es, pt, ru, zh };
