//! Integration tests for API endpoints — issue #1898.
//!
//! Spins up a test `actix-web` app backed by in-memory fake repositories
//! (no Docker, no real database). Tests cover:
//!   - Auth and input-validation paths for the verification endpoints.
//!   - 200/400 status codes and response-shape assertions.
//!
//! # Running
//! ```bash
//! cargo test --test api_integration_tests
//! ```

use actix_web::{test, web, App};
use serde_json::Value;
use std::collections::HashMap;
use std::sync::Arc;

use scavenger_backend::{
    api::verification::{
        approve_participant, get_pending_reviews, get_verification_status, reject_participant,
        retry_verification, start_verification, submit_document, ApprovalRequest,
        DocumentUploadRequest, RejectionRequest, StartVerificationRequest,
    },
    services::{
        verification::{
            DefaultVerificationService, Document, ParticipantVerification, VerificationChecklist,
            VerificationService, VerificationStatus,
        },
    },
};

// ── Fake repository helpers ───────────────────────────────────────────────────

/// Build an actix-web `App` pre-wired with a fresh `DefaultVerificationService`
/// and all verification routes mounted. Each call gets a clean, isolated service.
macro_rules! make_app {
    () => {{
        let svc: Arc<dyn VerificationService> = Arc::new(DefaultVerificationService::new());
        let data = web::Data::new(svc);
        test::init_service(
            App::new()
                .app_data(data.clone())
                .route(
                    "/verification/start",
                    web::post().to(start_verification),
                )
                .route(
                    "/verification/document",
                    web::post().to(submit_document),
                )
                .route(
                    "/verification/{id}/status",
                    web::get().to(get_verification_status),
                )
                .route(
                    "/verification/pending",
                    web::get().to(get_pending_reviews),
                )
                .route(
                    "/verification/approve",
                    web::post().to(approve_participant),
                )
                .route(
                    "/verification/reject",
                    web::post().to(reject_participant),
                )
                .route(
                    "/verification/{id}/retry",
                    web::post().to(retry_verification),
                ),
        )
        .await
    }};
}

async fn read_json(resp: actix_web::dev::ServiceResponse) -> Value {
    let body = test::read_body(resp).await;
    serde_json::from_slice(&body).expect("response body must be valid JSON")
}

// ── start_verification ────────────────────────────────────────────────────────

#[actix_web::test]
async fn start_verification_valid_participant_returns_200() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/start")
        .set_json(&StartVerificationRequest {
            participant_id: "participant-valid".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::OK);
}

#[actix_web::test]
async fn start_verification_success_response_has_data() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/start")
        .set_json(&StartVerificationRequest {
            participant_id: "participant-data-check".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    let json = read_json(resp).await;
    assert_eq!(json["success"], true);
    assert!(json["data"]["participant_id"].is_string());
}

#[actix_web::test]
async fn start_verification_empty_id_returns_400() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/start")
        .set_json(&StartVerificationRequest {
            participant_id: "".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::BAD_REQUEST);
}

#[actix_web::test]
async fn start_verification_whitespace_only_id_returns_400() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/start")
        .set_json(&StartVerificationRequest {
            participant_id: "   ".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::BAD_REQUEST);
}

// ── submit_document ───────────────────────────────────────────────────────────

#[actix_web::test]
async fn submit_document_valid_request_returns_200() {
    let app = make_app!();

    // first start the verification so a participant record exists
    let start_req = test::TestRequest::post()
        .uri("/verification/start")
        .set_json(&StartVerificationRequest {
            participant_id: "p-doc-test".to_string(),
        })
        .to_request();
    test::call_service(&app, start_req).await;

    let req = test::TestRequest::post()
        .uri("/verification/document")
        .set_json(&DocumentUploadRequest {
            participant_id: "p-doc-test".to_string(),
            doc_type: "passport".to_string(),
            url: "https://example.com/doc.pdf".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::OK);
}

#[actix_web::test]
async fn submit_document_invalid_url_scheme_returns_400() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/document")
        .set_json(&DocumentUploadRequest {
            participant_id: "p-bad-url".to_string(),
            doc_type: "passport".to_string(),
            url: "ftp://example.com/doc.pdf".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::BAD_REQUEST);
}

#[actix_web::test]
async fn submit_document_empty_doc_type_returns_400() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/document")
        .set_json(&DocumentUploadRequest {
            participant_id: "p-empty-dtype".to_string(),
            doc_type: "".to_string(),
            url: "https://example.com/doc.pdf".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::BAD_REQUEST);
}

#[actix_web::test]
async fn submit_document_doc_type_over_max_length_returns_400() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/document")
        .set_json(&DocumentUploadRequest {
            participant_id: "p-long-dtype".to_string(),
            doc_type: "a".repeat(65),
            url: "https://example.com/doc.pdf".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::BAD_REQUEST);
}

// ── approve_participant ───────────────────────────────────────────────────────

#[actix_web::test]
async fn approve_participant_requires_participant_id() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/approve")
        .set_json(&ApprovalRequest {
            participant_id: "".to_string(),
            reviewer_id: "reviewer-001".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::BAD_REQUEST);
}

#[actix_web::test]
async fn approve_participant_requires_reviewer_id() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/approve")
        .set_json(&ApprovalRequest {
            participant_id: "p-approve-test".to_string(),
            reviewer_id: "".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::BAD_REQUEST);
}

// ── reject_participant ────────────────────────────────────────────────────────

#[actix_web::test]
async fn reject_participant_requires_all_fields() {
    let app = make_app!();
    let req = test::TestRequest::post()
        .uri("/verification/reject")
        .set_json(&RejectionRequest {
            participant_id: "".to_string(),
            reason: "".to_string(),
            reviewer_id: "reviewer-001".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::BAD_REQUEST);
}

#[actix_web::test]
async fn reject_participant_valid_request_returns_200() {
    let app = make_app!();

    // start verification first so the participant exists
    let start_req = test::TestRequest::post()
        .uri("/verification/start")
        .set_json(&StartVerificationRequest {
            participant_id: "p-reject-test".to_string(),
        })
        .to_request();
    test::call_service(&app, start_req).await;

    let req = test::TestRequest::post()
        .uri("/verification/reject")
        .set_json(&RejectionRequest {
            participant_id: "p-reject-test".to_string(),
            reason: "Documents expired".to_string(),
            reviewer_id: "reviewer-001".to_string(),
        })
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::OK);
}

// ── get_pending_reviews ───────────────────────────────────────────────────────

#[actix_web::test]
async fn get_pending_reviews_returns_200() {
    let app = make_app!();
    let req = test::TestRequest::get()
        .uri("/verification/pending")
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::OK);
}

#[actix_web::test]
async fn get_pending_reviews_body_has_success_flag() {
    let app = make_app!();
    let req = test::TestRequest::get()
        .uri("/verification/pending")
        .to_request();
    let resp = test::call_service(&app, req).await;
    let json = read_json(resp).await;
    assert_eq!(json["success"], true);
}

// ── retry_verification ────────────────────────────────────────────────────────

#[actix_web::test]
async fn retry_verification_for_started_participant_returns_200() {
    let app = make_app!();

    // start verification so the participant exists
    let start_req = test::TestRequest::post()
        .uri("/verification/start")
        .set_json(&StartVerificationRequest {
            participant_id: "p-retry-test".to_string(),
        })
        .to_request();
    test::call_service(&app, start_req).await;

    let req = test::TestRequest::post()
        .uri("/verification/p-retry-test/retry")
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), actix_web::http::StatusCode::OK);
}

#[actix_web::test]
async fn retry_verification_increments_retry_count() {
    let app = make_app!();

    let start_req = test::TestRequest::post()
        .uri("/verification/start")
        .set_json(&StartVerificationRequest {
            participant_id: "p-retry-count".to_string(),
        })
        .to_request();
    test::call_service(&app, start_req).await;

    let req = test::TestRequest::post()
        .uri("/verification/p-retry-count/retry")
        .to_request();
    let resp = test::call_service(&app, req).await;
    let json = read_json(resp).await;
    assert!(json["data"]["retry_count"].as_u64().unwrap_or(0) > 0);
}
