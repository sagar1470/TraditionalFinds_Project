/* Cart quantity rules, kept in one place so the add, update and checkout paths
 * cannot drift apart.
 *
 * The frontend enforces the same ceiling for immediate feedback, but that check is
 * cosmetic: anything can post directly to the API, so the limit has to be applied
 * on the server as well. Before this, `quantity` was written through untouched,
 * which accepted 0, negative numbers ("-5" produced a negative line total and
 * dragged the order total down) and arbitrarily large values.
 */

export const MIN_PER_ITEM = 1;
export const MAX_PER_ITEM = 5;

/**
 * @returns {number|null} A quantity within bounds, or null when the input is not
 * a usable number so the caller can reject the request instead of guessing.
 */
export const clampQuantity = (value) => {
  const quantity = Number(value);

  if (!Number.isFinite(quantity)) return null;

  // Fractional quantities are not meaningful for physical goods
  const whole = Math.trunc(quantity);

  if (whole < MIN_PER_ITEM) return MIN_PER_ITEM;
  if (whole > MAX_PER_ITEM) return MAX_PER_ITEM;

  return whole;
};
