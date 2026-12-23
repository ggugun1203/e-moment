import { SubscriptionPlanDoc, SubscriptionTier, UserProfile } from '../types';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../data/defaultData';

export interface EffectiveSubscriptionInfo {
  rawTier: SubscriptionTier;
  effectiveTier: SubscriptionTier;
  isAdmin: boolean;
  isExpired: boolean;
  isSuspended: boolean;
  plan: SubscriptionPlanDoc;
  limits: {
    maxInvitations: number;
    maxGuestsPerInvitation: number;
    allowPremiumTemplates: boolean;
    allowAiStudio: boolean;
    allowCsvTools: boolean;
    allowResellerMode: boolean;
    allowCustomSeo: boolean;
  };
}

export function isDateExpired(isoDate?: string): boolean {
  if (!isoDate || !isoDate.trim()) return false;
  const trimmed = isoDate.trim();
  const target = new Date(trimmed.length === 10 ? `${trimmed}T23:59:59` : trimmed);
  if (Number.isNaN(target.getTime())) return false;
  return target.getTime() < Date.now();
}

export function findPlanByTier(
  plans: SubscriptionPlanDoc[] | undefined,
  tier: SubscriptionTier
): SubscriptionPlanDoc {
  const source = plans && plans.length > 0 ? plans : DEFAULT_SUBSCRIPTION_PLANS;
  return (
    source.find((p) => p.tier === tier) ||
    DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.tier === tier) ||
    DEFAULT_SUBSCRIPTION_PLANS[0]
  );
}

/**
 * Resolves a user's effective subscription tier and feature flags from
 * Firestore `subscriptionPlans` while accounting for admin override,
 * expiration dates, and suspended accounts.
 */
export function resolveEffectiveSubscription(
  user: UserProfile,
  plans?: SubscriptionPlanDoc[]
): EffectiveSubscriptionInfo {
  const isAdmin = user.role === 'admin' || user.role === 'super_admin';
  const rawTier: SubscriptionTier =
    user.subscriptionTier === 'enterprise' || user.subscriptionTier === 'premium'
      ? user.subscriptionTier
      : 'free';

  const isSuspended = !isAdmin && user.subscriptionStatus === 'suspended';
  const isExpired =
    !isAdmin &&
    rawTier !== 'free' &&
    (user.subscriptionStatus === 'expired' || isDateExpired(user.subscriptionExpiresAt));

  const effectiveTier: SubscriptionTier = isAdmin
    ? 'enterprise'
    : isSuspended || isExpired
      ? 'free'
      : rawTier;

  const plan = findPlanByTier(plans, effectiveTier);
  const allowReseller = isAdmin || Boolean(plan.allowResellerMode);
  const allowPremium = isAdmin || Boolean(plan.allowPremiumTemplates);
  const allowAi = isAdmin || plan.allowAiStudio !== false;

  return {
    rawTier,
    effectiveTier,
    isAdmin,
    isExpired,
    isSuspended,
    plan,
    limits: {
      maxInvitations: isAdmin ? Math.max(50, plan.maxInvitations) : Math.max(1, plan.maxInvitations),
      maxGuestsPerInvitation: isAdmin
        ? Math.max(5000, plan.maxGuestsPerInvitation)
        : Math.max(10, plan.maxGuestsPerInvitation),
      allowPremiumTemplates: allowPremium,
      allowAiStudio: allowAi,
      allowCsvTools: isAdmin || effectiveTier === 'premium' || effectiveTier === 'enterprise',
      allowResellerMode: allowReseller,
      allowCustomSeo: allowReseller,
    },
  };
}
