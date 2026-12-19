//! Table-driven error-path tests for the validation module (issue #1919).
//!
//! Every table lists invalid inputs together with the field each one must be
//! reported against, and places boundary values on both sides of each limit,
//! so an off-by-one in a validator fails here with the offending input named.

use super::*;
use crate::services::verification::MAX_DOC_TYPE_LEN;
use serde_json::json;

const VALID_STELLAR_ADDRESS: &str = "GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H";

/// Asserts that `result` is an error reported against `field`.
fn expect_rejected(label: &str, result: Option<ValidationError>, field: &str) {
    let err = result.unwrap_or_else(|| panic!("{}: expected a validation error", label));
    assert_eq!(err.field, field, "{}: wrong field in error", label);
    assert!(!err.message.is_empty(), "{}: error message must not be empty", label);
}

/// Asserts that `result` is `None`, i.e. the input was accepted.
fn expect_accepted(label: &str, result: Option<ValidationError>) {
    if let Some(err) = result {
        panic!("{}: unexpected error on `{}`: {}", label, err.field, err.message);
    }
}

/// Asserts that a multi-error validator reported exactly `fields`, in order.
fn expect_fields(label: &str, errors: &[ValidationError], fields: &[&str]) {
    let got: Vec<&str> = errors.iter().map(|e| e.field.as_str()).collect();
    assert_eq!(got, fields, "{}: reported fields differ", label);
}

// ---------------------------------------------------------------------------
// Single-field validators
// ---------------------------------------------------------------------------

#[test]
fn required_rejects_blank_and_whitespace_only_input() {
    for input in ["", " ", "\t", "\n  \t"] {
        expect_rejected(
            &format!("validate_required({:?})", input),
            validate_required(input, "name"),
            "name",
        );
    }
    expect_accepted("validate_required(\"x\")", validate_required("x", "name"));
}

#[test]
fn min_length_checks_both_sides_of_the_boundary() {
    let cases: &[(&str, usize, bool)] = &[
        ("", 1, false),
        ("a", 1, true),
        ("ab", 3, false),
        ("abc", 3, true),
        ("abcd", 3, true),
    ];
    for &(input, min, accepted) in cases {
        let label = format!("validate_min_length({:?}, {})", input, min);
        let result = validate_min_length(input, "name", min);
        if accepted {
            expect_accepted(&label, result);
        } else {
            expect_rejected(&label, result, "name");
        }
    }
}

#[test]
fn range_is_inclusive_at_both_ends() {
    let cases: &[(u64, u64, u64, bool)] = &[
        (9, 10, 100, false),
        (10, 10, 100, true),
        (100, 10, 100, true),
        (101, 10, 100, false),
        (0, 0, 0, true),
        (1, 0, 0, false),
    ];
    for &(value, min, max, accepted) in cases {
        let label = format!("validate_range({}, {}, {})", value, min, max);
        let result = validate_range(value, "value", min, max);
        if accepted {
            expect_accepted(&label, result);
        } else {
            expect_rejected(&label, result, "value");
        }
    }
}

#[test]
fn email_rejects_malformed_addresses() {
    for input in ["", "plain", "user@host", "user.host", "@"] {
        expect_rejected(&format!("validate_email({:?})", input), validate_email(input), "email");
    }
    expect_accepted("validate_email(user@host.tld)", validate_email("user@host.tld"));
}

#[test]
fn url_requires_a_non_empty_http_or_https_url() {
    let cases: &[(&str, Option<&str>)] = &[
        ("", Some("url is required")),
        ("   ", Some("url is required")),
        ("ftp://example.com", Some("url must be a valid http/https URL")),
        ("example.com", Some("url must be a valid http/https URL")),
        ("http://example.com", None),
        ("https://example.com/path?q=1", None),
    ];
    for &(input, expected_message) in cases {
        let label = format!("validate_url({:?})", input);
        match expected_message {
            Some(message) => {
                let err =
                    validate_url(input, "url").unwrap_or_else(|| panic!("{}: expected a validation error", label));
                assert_eq!(err.field, "url", "{}: wrong field", label);
                assert_eq!(err.message, message, "{}: wrong message", label);
            }
            None => expect_accepted(&label, validate_url(input, "url")),
        }
    }
}

#[test]
fn doc_type_checks_length_after_trimming() {
    let at_limit = "x".repeat(MAX_DOC_TYPE_LEN);
    let over_limit = "x".repeat(MAX_DOC_TYPE_LEN + 1);
    expect_rejected("doc_type empty", validate_doc_type(""), "doc_type");
    expect_rejected("doc_type whitespace", validate_doc_type("   "), "doc_type");
    expect_accepted("doc_type at limit", validate_doc_type(&at_limit));
    expect_rejected("doc_type over limit", validate_doc_type(&over_limit), "doc_type");
    // Surrounding whitespace is trimmed before the length check, so padding
    // the value does not push a short name over the limit.
    expect_accepted(
        "doc_type padded within limit",
        validate_doc_type(&format!("  {}  ", "x".repeat(MAX_DOC_TYPE_LEN))),
    );
}

#[test]
fn export_format_accepts_only_known_formats_in_any_case() {
    for input in ["csv", "JSON", "Pdf", "PDF"] {
        expect_accepted(
            &format!("validate_export_format({:?})", input),
            validate_export_format(input),
        );
    }
    for input in ["", "xls", " csv", "csv,json", "txt"] {
        expect_rejected(
            &format!("validate_export_format({:?})", input),
            validate_export_format(input),
            "format",
        );
    }
}

#[test]
fn stellar_address_rejects_wrong_length_prefix_and_alphabet() {
    let too_short = &VALID_STELLAR_ADDRESS[..55];
    let too_long = format!("{}A", VALID_STELLAR_ADDRESS);
    let wrong_prefix = format!("A{}", &VALID_STELLAR_ADDRESS[1..]);
    let digit_one = format!("G{}", "1".repeat(55));
    let lowercase = format!("G{}", "a".repeat(55));
    let cases: Vec<(&str, String)> = vec![
        ("empty", String::new()),
        ("55 chars", too_short.to_string()),
        ("57 chars", too_long),
        ("wrong prefix", wrong_prefix),
        ("digit 1 outside base32", digit_one),
        ("lowercase body", lowercase),
    ];
    for (label, input) in cases {
        expect_rejected(
            &format!("validate_stellar_address({})", label),
            validate_stellar_address(&input),
            "address",
        );
    }
    expect_accepted(
        "validate_stellar_address(canonical)",
        validate_stellar_address(VALID_STELLAR_ADDRESS),
    );
}

#[test]
fn waste_weight_boundaries() {
    let cases: &[(u64, bool)] = &[
        (0, false),
        (1, true),
        (1_000_000_000, true),
        (1_000_000_001, false),
        (u64::MAX, false),
    ];
    for &(weight, accepted) in cases {
        let label = format!("validate_waste_weight({})", weight);
        let result = validate_waste_weight(weight);
        if accepted {
            expect_accepted(&label, result);
        } else {
            expect_rejected(&label, result, "weight");
        }
    }
}

#[test]
fn name_length_and_character_rules() {
    let max_len = "a".repeat(100);
    let over_len = "a".repeat(101);
    let cases: &[(&str, bool)] = &[
        ("", false),
        ("   ", false),
        ("a", true),
        (max_len.as_str(), true),
        (over_len.as_str(), false),
        ("bad!", false),
        ("<script>", false),
        ("Bob-Smith 2", true),
    ];
    for &(input, accepted) in cases {
        let label = format!("validate_name({:?})", input.chars().take(20).collect::<String>());
        let result = validate_name(input);
        if accepted {
            expect_accepted(&label, result);
        } else {
            expect_rejected(&label, result, "name");
        }
    }
}

#[test]
fn coordinates_reject_out_of_range_and_non_finite_values() {
    // (lat, lon, expected fields)
    let cases: &[(f64, f64, &[&str])] = &[
        (90.0, 180.0, &[]),
        (-90.0, -180.0, &[]),
        (90.000001, 0.0, &["latitude"]),
        (0.0, -180.000001, &["longitude"]),
        (f64::NAN, 0.0, &["latitude"]),
        (0.0, f64::INFINITY, &["longitude"]),
        (91.0, 181.0, &["latitude", "longitude"]),
    ];
    for &(lat, lon, fields) in cases {
        let errors = validate_coordinates(lat, lon);
        expect_fields(&format!("validate_coordinates({}, {})", lat, lon), &errors, fields);
    }
}

#[test]
fn pagination_reports_each_invalid_parameter() {
    // (page, limit, expected fields)
    let cases: &[(u32, u32, &[&str])] = &[
        (1, 1, &[]),
        (1, 100, &[]),
        (0, 10, &["page"]),
        (1, 0, &["limit"]),
        (1, 101, &["limit"]),
        (0, 0, &["page", "limit"]),
        (0, 101, &["page", "limit"]),
    ];
    for &(page, limit, fields) in cases {
        let errors = validate_pagination(page, limit);
        expect_fields(&format!("validate_pagination({}, {})", page, limit), &errors, fields);
    }
}

#[test]
fn date_range_reports_each_unparseable_bound() {
    // (start, end, expected fields)
    let cases: &[(&str, &str, &[&str])] = &[
        ("2026-01-01T00:00:00", "2026-12-31T23:59:59", &[]),
        ("2026-01-01", "2026-12-31T00:00:00", &["start_date"]),
        ("2026-01-01T00:00:00", "bad", &["end_date"]),
        ("x", "y", &["start_date", "end_date"]),
        ("2026-02-30T00:00:00", "2026-03-01T00:00:00", &["start_date"]),
        ("2026-01-01T00:00:00.000", "2026-12-31T00:00:00", &["start_date"]),
    ];
    for &(start, end, fields) in cases {
        let errors = validate_date_range(start, end);
        expect_fields(&format!("validate_date_range({:?}, {:?})", start, end), &errors, fields);
    }
}

// ---------------------------------------------------------------------------
// Schema rules applied to JSON payloads
// ---------------------------------------------------------------------------

#[test]
fn required_string_rule_rejects_missing_null_non_string_and_blank() {
    let schema = Schema::new().field("name", required_string("name"));
    for payload in [
        json!({}),
        json!({ "name": null }),
        json!({ "name": 42 }),
        json!({ "name": "   " }),
    ] {
        let errors = schema.validate(&payload);
        expect_fields(&format!("required_string on {}", payload), &errors, &["name"]);
    }
    assert!(schema.validate(&json!({ "name": "Ada" })).is_empty());
}

#[test]
fn min_and_max_length_rules_are_inclusive_and_skip_absent_fields() {
    let min_schema = Schema::new().field("code", min_length("code", 3));
    assert!(
        min_schema.validate(&json!({})).is_empty(),
        "absent field is not checked"
    );
    expect_fields(
        "min_length 2 of 3",
        &min_schema.validate(&json!({ "code": "ab" })),
        &["code"],
    );
    assert!(min_schema.validate(&json!({ "code": "abc" })).is_empty());

    let max_schema = Schema::new().field("code", max_length("code", 3));
    assert!(max_schema.validate(&json!({ "code": "abc" })).is_empty());
    expect_fields(
        "max_length 4 of 3",
        &max_schema.validate(&json!({ "code": "abcd" })),
        &["code"],
    );
}

#[test]
fn integer_range_rule_reports_type_and_bound_violations() {
    let schema = Schema::new().field("age", integer_range("age", 0, 150));
    let cases = [
        (json!({ "age": null }), None),
        (json!({ "age": 0 }), None),
        (json!({ "age": 150 }), None),
        (json!({ "age": -1 }), Some("age must be between 0 and 150")),
        (json!({ "age": 151 }), Some("age must be between 0 and 150")),
        (json!({ "age": "30" }), Some("age must be an integer")),
        (json!({ "age": 1.5 }), Some("age must be an integer")),
    ];
    for (payload, expected) in cases {
        let errors = schema.validate(&payload);
        match expected {
            None => assert!(errors.is_empty(), "{} should be accepted: {:?}", payload, errors),
            Some(message) => {
                assert_eq!(errors.len(), 1, "{} should produce one error", payload);
                assert_eq!(errors[0].message, message, "{}", payload);
            }
        }
    }
}

#[test]
fn schema_collects_every_failure_and_typed_result_wraps_them() {
    let schema = Schema::new()
        .field("name", required_string("name"))
        .field("address", stellar_address("address"))
        .field("email", email("email"));
    let payload = json!({ "name": "", "address": "GABC", "email": "nope" });
    expect_fields(
        "schema with three bad fields",
        &schema.validate(&payload),
        &["name", "address", "email"],
    );

    match schema.validate_typed(&payload) {
        Err(AppError::Validation(DomainValidationError::Multiple(fields))) => {
            let names: Vec<&str> = fields.iter().map(|f| f.field.as_str()).collect();
            assert_eq!(names, ["name", "address", "email"]);
        }
        other => panic!("expected multiple validation errors, got {:?}", other),
    }
}
