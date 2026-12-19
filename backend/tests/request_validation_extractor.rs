//! Request validation contract for issue #1865.

use actix_web::{body::to_bytes, http::StatusCode, ResponseError};
use scavenger_backend::validation::{error_response, required_string, Schema, ValidationError};
use serde_json::{json, Value};

#[actix_web::test]
async fn invalid_fields_return_422_with_each_field_name() {
    let errors = vec![
        ValidationError {
            field: "name".into(),
            message: "name is required".into(),
        },
        ValidationError {
            field: "email".into(),
            message: "invalid email format".into(),
        },
    ];
    let response = error_response(&errors);
    assert_eq!(response.status(), StatusCode::UNPROCESSABLE_ENTITY);

    let body = to_bytes(response.into_body()).await.expect("validation body");
    let payload: Value = serde_json::from_slice(&body).expect("JSON validation body");
    let fields = payload["error"]["fields"].as_array().expect("field errors");
    assert_eq!(fields.len(), 2);
    assert!(fields
        .iter()
        .any(|item| item["field"] == "name" && item["message"] == "name is required"));
    assert!(fields
        .iter()
        .any(|item| item["field"] == "email" && item["message"] == "invalid email format"));
}

#[test]
fn typed_validation_collects_multiple_errors_before_rejecting() {
    let schema = Schema::new()
        .field("name", required_string("name"))
        .field("email", required_string("email"));
    let error = schema
        .validate_typed(&json!({ "name": "  " }))
        .expect_err("invalid request");
    assert_eq!(error.status_code(), StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(
        schema
            .validate(&json!({ "name": "Ada", "email": "ada@example.org" }))
            .len(),
        0
    );
}
