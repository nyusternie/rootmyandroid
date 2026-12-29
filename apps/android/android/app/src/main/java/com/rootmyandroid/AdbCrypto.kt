package com.rootmyandroid

import java.security.KeyFactory
import java.security.spec.PKCS8EncodedKeySpec
import javax.crypto.Cipher

/**
 * Pure java.security ADB crypto — no Android dependencies, so the JVM unit
 * test (AdbCryptoTest) proves the math on the host runner.
 *
 * The ADB auth signature (ya-webadb daemon/crypto.js `rsaSign`, mirrored
 * byte-for-byte): PKCS#1 v1.5 type-1 padding of the 20-byte token with
 * the SHA-1 DigestInfo prefix, then the RAW RSA private operation. The
 * "signature" is the padded block encrypted with the private key — no
 * hashing step; `Cipher RSA/ECB/NoPadding` in DECRYPT_MODE with a
 * private key is exactly that raw operation.
 *
 * WHY NATIVE (2026-12-29, paid for live on the Pixel 3): the library's
 * default authenticator signs in pure-JS BigInt — a 2048-bit square-and-
 * multiply modexp. Desktop-fast, but on Hermes it exceeded our 10-second
 * USB read timeout: the P3's adbd log shows the token sent, then 10.4
 * seconds of silence, then the FUNCTIONFS transport shutdown — the
 * signature never arrived, the connection died mid-auth, no RSA prompt
 * was ever shown. The same operation here runs in milliseconds.
 */
object AdbCrypto {

    /**
     * RFC 8017 A.2.1 SHA-1 DigestInfo — the 15-byte prefix ya-webadb
     * (SHA1_DIGEST_INFO in daemon/crypto.js) uses verbatim.
     */
    private val SHA1_DIGEST_INFO = byteArrayOf(
        0x30, 0x21, 0x30, 0x09, 0x06, 0x05, 0x2b, 0x0e, 0x03, 0x02,
        0x1a, 0x05, 0x00, 0x04, 0x14,
    )

    /**
     * PKCS#1 v1.5 type-1 block (ya-webadb's rsaSign padding, mirrored):
     * `00 01 FF…FF 00 || SHA-1 DigestInfo || token` — 256 bytes for the
     * 2048-bit key. The FF run length = size - DigestInfo - token - 1.
     */
    fun pkcs1Type1Block(token: ByteArray, modulusSize: Int = 256): ByteArray {
        require(token.size == 20) { "ADB auth tokens are 20 bytes, got ${token.size}" }
        val block = ByteArray(modulusSize)
        block[0] = 0
        block[1] = 1
        val fillLength = modulusSize - SHA1_DIGEST_INFO.size - token.size - 1
        for (i in 2 until fillLength) {
            block[i] = 0xff.toByte()
        }
        block[fillLength] = 0
        System.arraycopy(SHA1_DIGEST_INFO, 0, block, fillLength + 1, SHA1_DIGEST_INFO.size)
        System.arraycopy(token, 0, block, fillLength + 1 + SHA1_DIGEST_INFO.size, token.size)
        return block
    }

    /** The raw RSA private operation over the padded block. */
    fun signToken(pkcs8Der: ByteArray, token: ByteArray): ByteArray {
        val key = KeyFactory.getInstance("RSA").generatePrivate(PKCS8EncodedKeySpec(pkcs8Der))
        val cipher = Cipher.getInstance("RSA/ECB/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, key)
        return cipher.doFinal(pkcs1Type1Block(token))
    }
}
