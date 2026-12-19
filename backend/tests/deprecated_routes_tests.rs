//! Regression guard for the route cleanup tracked by issue #1858.
//! The production router is built in the binary, so inspect its route table
//! rather than constructing a second router that could drift from it.

use std::{fs, path::Path};

fn production_router() -> String {
    fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("src/main.rs")).expect("main.rs is readable")
}

#[test]
fn deprecated_signing_and_analytics_routes_are_not_registered() {
    let router = production_router();
    for route in [
        "/api/v1/signing/sign",
        "/api/v1/signing/multisig",
        "/api/v1/signing/revoke",
        "/api/v1/signing/events",
        "/api/v1/signing/revocations",
        "/api/v1/analytics",
    ] {
        assert!(
            !router.contains(&format!("\"{route}\"")),
            "deprecated route {route} is still registered"
        );
    }
}

#[test]
fn supported_signing_routes_remain_registered_once() {
    let router = production_router();
    for route in ["/api/v1/signing/verify", "/api/v1/signing/documentation"] {
        assert_eq!(
            router.matches(&format!("\"{route}\"")).count(),
            1,
            "expected exactly one registration for {route}"
        );
    }
}
