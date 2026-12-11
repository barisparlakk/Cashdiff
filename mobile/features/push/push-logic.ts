// Push on payout (docs/INTERFACES.md §15): the pure rules, tested without native modules.

/** The EAS project id the Expo push token is issued for. Null until `eas init` has set it. */
export function easProjectId(config: {
  expoConfig?: { extra?: { eas?: { projectId?: unknown } } } | null
  easConfig?: { projectId?: unknown } | null
}): string | null {
  const id = config.expoConfig?.extra?.eas?.projectId ?? config.easConfig?.projectId
  return typeof id === 'string' && id.length > 0 ? id : null
}

/** True for the agent's refund push (§15: `data: { type: 'refund', policy_id }`). */
export function isRefundPush(data: unknown): boolean {
  return !!data && typeof data === 'object' && (data as { type?: unknown }).type === 'refund'
}

/** The policy id carried by a refund push, or null when missing. */
export function refundPushPolicyId(data: unknown): string | null {
  if (!isRefundPush(data)) return null
  const id = (data as { policy_id?: unknown }).policy_id
  return typeof id === 'string' && id.length > 0 ? id : null
}
