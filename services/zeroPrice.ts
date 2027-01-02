/**
 * « 0 € » écrit comme le prix du store (« 49,99 € » → « 0 € », « $49.99 » → « $0 »),
 * pour que les deux montants se comparent d'un coup d'œil. `null` sans chiffre reconnu.
 */
export function zeroPriceLike(priceString: string): string | null {
  const amount = /\d(?:[\d\s.,'’]*\d)?/;
  return amount.test(priceString) ? priceString.replace(amount, '0') : null;
}
