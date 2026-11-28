// apps/rootz/app/src/test/java/com/rootmyandroid/rootz/ApprovalOfferTest.kt
package com.rootmyandroid.rootz

import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * Pins the interactive-approval OFFER contract (owner order 2026-11-28):
 * which choices a gated line may be resolved with. This is the
 * notification layout AND the authority semantics — CommandGuard.kt
 * recordRunOnce covers CAUTION only, so ONCE must never be offered for
 * DANGEROUS, and DESTRUCTIVE never reaches approval at all (refused
 * outright, rootzd approvals.rs parity).
 */
class ApprovalOfferTest {
    @Test
    fun cautionOffersOnceAlwaysDeny() {
        assertEquals(
            listOf(ApprovalChoice.ONCE, ApprovalChoice.ALWAYS, ApprovalChoice.DENY),
            offeredApprovalChoices(Risk.CAUTION),
        )
    }

    @Test
    fun dangerousOffersAlwaysDenyOnly() {
        assertEquals(
            listOf(ApprovalChoice.ALWAYS, ApprovalChoice.DENY),
            offeredApprovalChoices(Risk.DANGEROUS),
        )
    }

    @Test
    fun safeAndDestructiveNeverReachApproval() {
        // The remaining classes never reach the approval flow; the
        // helper's fallback is DENY-only so a stray call can never
        // escalate a refusal into an execution path.
        assertEquals(listOf(ApprovalChoice.DENY), offeredApprovalChoices(Risk.SAFE))
        assertEquals(listOf(ApprovalChoice.DENY), offeredApprovalChoices(Risk.DESTRUCTIVE))
    }
}
