package com.rootmyandroid.rootz

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * RelayIdentity switch-account helpers (owner order 2026-12-20): the
 * archive-name convention must stay byte-compatible with rootzd's
 * account op (account.rs archive_name) — `relay.pre-<compact-iso-stamp>`,
 * separators stripped, sortable.
 */
class RelayIdentityTest {

    @Test
    fun `archiveName keeps the relay-pre convention`() {
        // 'T' is a LETTER (kept, like rootzd's is_ascii_alphanumeric filter
        // — byte-compatible with account.rs archive_name); '-' and ':' strip.
        assertEquals("relay.pre-20261220T015500Z", RelayIdentity.archiveName("2026-12-20T01:55:00Z"))
    }

    @Test
    fun `archiveName strips every separator and keeps the compact stamp`() {
        val name = RelayIdentity.archiveName("2026-12-20T01:55:00.123Z")
        assertTrue(name.startsWith("relay.pre-"))
        assertEquals("20261220T015500123Z", name.removePrefix("relay.pre-"))
    }
}
