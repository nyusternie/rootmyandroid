package com.rootmyandroid

import java.security.KeyPairGenerator
import javax.crypto.Cipher
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * The math proof for the native ADB auth signature (2026-12-29, the
 * Hermes 10s-stall fix). The signature is the RAW RSA private operation
 * over the PKCS#1 v1.5 type-1 padded token block — so running the
 * signature back through the PUBLIC key must recover the padded block
 * byte-for-byte. That round-trip is the full proof: the padding is
 * right AND the RSA op is the correct raw private-key exponentiation.
 */
class AdbCryptoTest {

    @Test
    fun paddedBlockMatchesPkcs1Type1Shape() {
        val token = ByteArray(20) { (it + 1).toByte() }
        val block = AdbCrypto.pkcs1Type1Block(token)

        assertEquals(256, block.size)
        // 00 01 header
        assertEquals(0, block[0].toInt())
        assertEquals(1, block[1].toInt())
        // The FF run: indices 2..219 (fillLength = 256 - 15 - 20 - 1)
        for (i in 2 until 220) {
            assertEquals(0xff, block[i].toInt() and 0xff)
        }
        // The 00 separator
        assertEquals(0, block[220].toInt())
        // The 15-byte SHA-1 DigestInfo at 221..235
        val digestInfo = byteArrayOf(
            0x30, 0x21, 0x30, 0x09, 0x06, 0x05, 0x2b, 0x0e, 0x03, 0x02,
            0x1a, 0x05, 0x00, 0x04, 0x14,
        )
        assertArrayEquals(digestInfo, block.copyOfRange(221, 236))
        // The 20-byte token tail at 236..255
        assertArrayEquals(token, block.copyOfRange(236, 256))
    }

    @Test
    fun signatureRecoversThroughThePublicKey() {
        val gen = KeyPairGenerator.getInstance("RSA")
        gen.initialize(2048)
        val pair = gen.generateKeyPair()
        val token = ByteArray(20) { (it * 7 + 3).toByte() }

        val signature = AdbCrypto.signToken(pair.private.encoded, token)
        assertEquals(256, signature.size)

        // The public-key operation undoes the raw private op: the padded
        // block must come back exactly. If the padding or the op were
        // wrong in any byte, this round-trip diverges.
        val pub = Cipher.getInstance("RSA/ECB/NoPadding")
        pub.init(Cipher.ENCRYPT_MODE, pair.public)
        val recovered = pub.doFinal(signature)
        assertArrayEquals(AdbCrypto.pkcs1Type1Block(token), recovered)
    }
}
