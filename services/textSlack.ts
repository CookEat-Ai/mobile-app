import { Platform } from 'react-native';

/**
 * Sur Android, un texte dont la boîte épouse la largeur peut perdre son dernier
 * mot : arrondie au pixel, la boîte est parfois trop étroite d'une fraction et
 * le mot passe sur une seconde ligne jamais affichée (« 58 % RABATT » devenait
 * « 58 % »). Les espaces insécables ajoutées élargissent la boîte : si l'arrondi
 * coupe encore, il ne coupe que du vide.
 *
 * - `keepOnOneLine` : texte d'une seule ligne, centré (pastille, bouton).
 * - sinon : le texte peut encore passer à la ligne normalement.
 */
export function withTextSlack(text: string, { keepOnOneLine = false } = {}): string {
  if (Platform.OS !== 'android' || !text) return text;
  return keepOnOneLine ? `\u00A0${text.replace(/ /g, '\u00A0')}\u00A0` : `${text} \u00A0`;
}
