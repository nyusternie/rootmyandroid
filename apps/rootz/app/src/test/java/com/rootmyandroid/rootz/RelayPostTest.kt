package com.rootmyandroid.rootz

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * classifyRelayPost fixtures — the API's real refusal shapes
 * (rootmyandroid-api handleRelayPair: 402 plan_required with
 * {error:'plan_required', feature:'relay', tier:'rootz'}, 403, 404
 * account_not_found, 409, and 429 rate_limited with retry_after in the
 * body). The pair-loop incident of 2026-12-21
 * (HANDOFF-2026-12-21-app-relay-pairing-loop.md): PERMANENT refusals
 * must land in their park-class outcomes, never Retry — and the pair
 * call's 404 means account_not_found, not device-dropped.
 */
class RelayPostTest {
    private val pairNotFound = PostOutcome.AccountNotFound
    private val challengeNotFound = PostOutcome.DeviceDropped

    @Test
    fun planRequiredClassifiesFrom402() {
        // r.102 gate body — the api's stable plan_required shape.
        val body = """{"ok":false,"error":"plan_required","feature":"relay","tier":"rootz"}"""
        assertEquals(PostOutcome.PlanRequired, classifyRelayPost(402, body, pairNotFound))
    }

    @Test
    fun revokedIs403() {
        assertEquals(PostOutcome.Revoked, classifyRelayPost(403, null, pairNotFound))
    }

    @Test
    fun pairNotFoundIsAccountNotFound() {
        val body = """{"ok":false,"error":"account_not_found"}"""
        assertEquals(PostOutcome.AccountNotFound, classifyRelayPost(404, body, pairNotFound))
    }

    @Test
    fun challengeNotFoundStaysDeviceDropped() {
        assertEquals(PostOutcome.DeviceDropped, classifyRelayPost(404, null, challengeNotFound))
    }

    @Test
    fun defaultNotFoundIsRetry() {
        assertEquals(PostOutcome.Retry, classifyRelayPost(404, null, PostOutcome.Retry))
    }

    @Test
    fun marriedKeyIs409() {
        assertEquals(PostOutcome.FatalConfig, classifyRelayPost(409, null, pairNotFound))
    }

    @Test
    fun rateLimitedParsesRetryAfter() {
        val body = """{"ok":false,"error":"rate_limited","retry_after":120}"""
        val out = classifyRelayPost(429, body, pairNotFound)
        assertTrue(out is PostOutcome.RateLimited)
        assertEquals(120L, (out as PostOutcome.RateLimited).retryAfterS)
    }

    @Test
    fun rateLimitedWithoutRetryAfterIsNull() {
        val body = """{"ok":false,"error":"rate_limited"}"""
        val out = classifyRelayPost(429, body, pairNotFound)
        assertTrue(out is PostOutcome.RateLimited)
        assertNull((out as PostOutcome.RateLimited).retryAfterS)
    }

    @Test
    fun rateLimitedWithGarbageBodyIsNull() {
        val out = classifyRelayPost(429, "<html>gateway timeout</html>", pairNotFound)
        assertTrue(out is PostOutcome.RateLimited)
        assertNull((out as PostOutcome.RateLimited).retryAfterS)
    }

    @Test
    fun rateLimitedWithNullBodyIsNull() {
        val out = classifyRelayPost(429, null, pairNotFound)
        assertTrue(out is PostOutcome.RateLimited)
        assertNull((out as PostOutcome.RateLimited).retryAfterS)
    }

    @Test
    fun serverErrorStaysRetry() {
        assertEquals(PostOutcome.Retry, classifyRelayPost(500, null, pairNotFound))
    }

    @Test
    fun badRequestStaysRetry() {
        // 400 is not a ruled park cause (the app pre-validates 16-digit
        // numbers, so a 400 invalid_account_number is an edge case) —
        // the 2026-12-21 handoff scoped the fix to 402/404/429.
        val body = """{"ok":false,"error":"invalid_account_number"}"""
        assertEquals(PostOutcome.Retry, classifyRelayPost(400, body, pairNotFound))
    }

    @Test
    fun parseRetryAfterAbsentOrGarbage() {
        assertNull(parseRetryAfterS("""{"ok":false}"""))
        assertNull(parseRetryAfterS(null))
        assertNull(parseRetryAfterS("not json"))
        assertEquals(37L, parseRetryAfterS("""{"retry_after":37}"""))
    }
}
