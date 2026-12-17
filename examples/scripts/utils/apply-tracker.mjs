/**
 * Apply Tracker
 *
 * Records which change-plan items the bootstrap has applied, so a failure part
 * way through can say what changed on the tenant and what did not.
 */

/**
 * Label for a change-plan item, matching what the plan display prints.
 * @param {{resource: string, name?: string}} item - A change-plan item
 * @returns {string} e.g. "Dashboard Client (My App)"
 */
export function stepLabel(item) {
  return `${item.resource}${item.name ? ` (${item.name})` : ""}`
}

/**
 * @param {unknown} error - Anything thrown
 * @returns {string} The error's message
 */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Create a tracker for the apply phase.
 * @param {Array<object|null|undefined>} items - Change-plan items in apply order.
 *   Items that are missing or have `action: "skip"` are not tracked.
 * @returns {{
 *   run: (item: object, fn: () => Promise<any>) => Promise<any>,
 *   softFail: (item: object, message: string) => void,
 *   hasFailures: () => boolean,
 *   summaryLines: () => string[],
 * }} The tracker
 */
export function createApplyTracker(items) {
  const entries = new Map()
  for (const item of items) {
    if (item && item.action !== "skip") {
      entries.set(item, { label: stepLabel(item), status: "pending" })
    }
  }

  return {
    /**
     * Run an apply step and record its outcome. The step always runs, even for
     * untracked items, because later steps need the object it returns.
     * @param {object} item - The change-plan item this step applies
     * @param {() => Promise<any>} fn - The apply call
     * @returns {Promise<any>} Whatever `fn` returns
     */
    async run(item, fn) {
      const entry = entries.get(item)
      try {
        const result = await fn()
        if (entry) entry.status = "applied"
        return result
      } catch (error) {
        // A step can run even when the plan skipped it (it may return an existing
        // object), so a failure there still has to be reported.
        const failed =
          entry ?? (item ? { label: stepLabel(item), status: "failed" } : null)
        if (failed) {
          failed.status = "failed"
          failed.message = messageOf(error)
          entries.set(item, failed)
        }
        throw error
      }
    },

    /**
     * Record a step that reported a failure without throwing, so the run can continue.
     * @param {object} item - The change-plan item
     * @param {string} message - Why it was not applied
     */
    softFail(item, message) {
      if (!item) return
      const entry = entries.get(item) ?? { label: stepLabel(item) }
      entry.status = "failed"
      entry.message = message
      entries.set(item, entry)
    },

    /** @returns {boolean} True if any step failed */
    hasFailures() {
      return [...entries.values()].some((entry) => entry.status === "failed")
    },

    /**
     * @returns {string[]} Summary lines, or none when nothing failed
     */
    summaryLines() {
      if (!this.hasFailures()) return []

      const all = [...entries.values()]
      const applied = all.filter((entry) => entry.status === "applied")
      const failed = all.filter((entry) => entry.status === "failed")
      const pending = all.filter((entry) => entry.status === "pending")

      const lines = ["Completed without error:"]
      lines.push(
        ...(applied.length
          ? applied.map((entry) => `  ✓ ${entry.label}`)
          : ["  (none)"])
      )
      lines.push("Failed:")
      lines.push(...failed.map((entry) => `  ✗ ${entry.label}: ${entry.message}`))
      if (pending.length) {
        lines.push("Not applied:")
        lines.push(...pending.map((entry) => `  • ${entry.label}`))
      }
      return lines
    },
  }
}
