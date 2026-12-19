//! Regression contract for issue #1853: one application error controls HTTP responses.

use actix_web::{http::StatusCode, ResponseError};
use scavenger_backend::errors::{AppError, AuthError, ContractError, FieldError, ValidationError};

#[test]
fn app_error_maps_domain_and_infrastructure_failures_to_http_statuses() {
    let cases = [
        (
            AppError::Auth(AuthError::Unauthorized("missing token".into())),
            StatusCode::UNAUTHORIZED,
        ),
        (
            AppError::Auth(AuthError::Forbidden("denied".into())),
            StatusCode::FORBIDDEN,
        ),
        (
            AppError::Validation(ValidationError::Field {
                field: "email".into(),
                message: "required".into(),
            }),
            StatusCode::UNPROCESSABLE_ENTITY,
        ),
        (
            AppError::NotFound {
                resource: "waste",
                id: "w1".into(),
            },
            StatusCode::NOT_FOUND,
        ),
        (
            AppError::Contract(ContractError::InsufficientBalance {
                required: 10,
                available: 2,
            }),
            StatusCode::PAYMENT_REQUIRED,
        ),
        (
            AppError::Internal("database offline".into()),
            StatusCode::INTERNAL_SERVER_ERROR,
        ),
    ];

    for (error, expected) in cases {
        assert_eq!(ResponseError::status_code(&error), expected);
        assert_eq!(error.error_response().status(), expected);
    }
}

#[test]
fn validation_details_survive_conversion_to_the_http_envelope() {
    let error = AppError::Validation(ValidationError::Multiple(vec![
        FieldError {
            field: "email".into(),
            message: "required".into(),
        },
        FieldError {
            field: "name".into(),
            message: "too short".into(),
        },
    ]));

    let body = serde_json::to_value(error.to_response_body()).expect("error envelope serializes");
    assert_eq!(body["error"]["status"], 422);
    assert_eq!(body["error"]["fields"][0]["field"], "email");
    assert_eq!(body["error"]["fields"][1]["message"], "too short");
}

#[test]
fn wrapped_app_errors_keep_their_typed_status() {
    let original = AppError::NotFound {
        resource: "waste",
        id: "w1".into(),
    };
    let recovered: AppError = anyhow::Error::new(original).into();
    assert_eq!(ResponseError::status_code(&recovered), StatusCode::NOT_FOUND);
}
