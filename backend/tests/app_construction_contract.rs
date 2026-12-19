//! Source-level regression checks for the startup extraction in issue #1852.
//!
//! These checks keep the construction boundary explicit without starting a server,
//! binding a port, or requiring external services.

const MAIN: &str = include_str!("../src/main.rs");
const LIB: &str = include_str!("../src/lib.rs");

#[test]
fn library_exposes_a_reusable_app_builder() {
    assert!(
        LIB.contains("build_app("),
        "lib.rs must expose build_app for in-process tests"
    );
    assert!(
        LIB.contains("pub fn build_app(") || LIB.contains("pub async fn build_app("),
        "build_app must be public to integration tests"
    );
    assert!(
        MAIN.contains("build_app("),
        "startup must use the same app builder as tests"
    );
}

#[test]
fn route_registration_lives_with_the_app_builder() {
    for route in ["/health", "/ready", "/api/v1/contracts/wastes", "/api/v1/openapi.json"] {
        assert!(
            LIB.contains(route),
            "{route} must be registered by the library app builder"
        );
    }
    assert!(
        !MAIN.contains(".route("),
        "main.rs should only bootstrap configuration, logging, and the HTTP server"
    );
}
