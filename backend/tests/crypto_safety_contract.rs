//! Public crypto behavior that must survive primitive cleanup (#1868).

use scavenger_backend::crypto::{decrypt, encrypt, generate_key, verify_hmac, CryptoError};

#[test]
fn ciphertext_round_trip_and_tampering_are_consistent() {
    let key = generate_key();
    let plaintext = b"private compliance record";
    let encrypted = encrypt(plaintext, &key).unwrap();
    assert_eq!(decrypt(&encrypted, &key).unwrap(), plaintext);

    let mut changed = encrypted.clone();
    changed.ciphertext[0] ^= 1;
    assert!(matches!(
        decrypt(&changed, &key),
        Err(CryptoError::IntegrityCheckFailed)
    ));

    let mut changed = encrypted.clone();
    changed.hmac[0] ^= 1;
    assert!(matches!(
        decrypt(&changed, &key),
        Err(CryptoError::IntegrityCheckFailed)
    ));

    let mut changed = encrypted;
    changed.iv[0] ^= 1;
    assert!(decrypt(&changed, &key).is_err());
}

#[test]
fn malformed_nonce_lengths_fail_without_panicking() {
    let key = generate_key();
    let encrypted = encrypt(b"secret", &key).unwrap();
    for invalid_iv in [Vec::new(), vec![0; 11], vec![0; 13]] {
        let mut changed = encrypted.clone();
        changed.iv = invalid_iv;
        assert!(decrypt(&changed, &key).is_err());
    }
}

#[test]
fn wrong_key_and_wrong_hmac_never_validate() {
    let key = generate_key();
    let wrong_key = generate_key();
    let encrypted = encrypt(b"secret", &key).unwrap();
    assert!(decrypt(&encrypted, &wrong_key).is_err());
    assert!(verify_hmac(&encrypted.ciphertext, &encrypted.hmac, &wrong_key).is_err());
}
