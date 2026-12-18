import type { PosProfileCombined } from './pos-profile-api';

/** "On account" needs Allow Partial Payment and a real customer: not a POS Profile default, not a merged bill. */
export function canUseOnAccount(
  profile: PosProfileCombined | null | undefined,
  customer: string,
  mergedInto?: string | null
): boolean {
  if (!profile || Number(profile.allow_partial_payment) !== 1 || !customer || mergedInto) return false;
  const defaults = new Set<string>(
    [
      profile.customer,
      profile.default_customer?.customer,
      ...Object.values(profile.order_type_customer_map ?? {}).map((entry) => entry?.customer),
    ].filter((name): name is string => Boolean(name))
  );
  return !defaults.has(customer);
}
