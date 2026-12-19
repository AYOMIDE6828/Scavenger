//! Property-based tests for backend parsers, validators and DTOs (issue #1921).
//!
//! Each property states an invariant that must hold for *any* input the
//! generator produces, complementing the example-based unit tests in the
//! source modules. The properties found real defects that are fixed alongside
//! this file:
//!
//! * `middleware::validation::parse_query` panicked on a `%` followed by a
//!   multi-byte UTF-8 character (byte-index slicing split the character).
//! * `%+1` was decoded as an escape because `u8::from_str_radix` accepts a sign.
//! * Length rules documented as "characters" counted UTF-8 bytes, rejecting
//!   valid names such as sixty `é` characters.
//! * `sanitize_string` trimmed before removing control characters, so its
//!   output could keep leading whitespace and was not idempotent.
//! * `validate_email` accepted `@.` and other structurally invalid addresses.

// `expect`/`unwrap` are idiomatic in test code; the workspace lints flag them
// everywhere, so allow them here explicitly (see [workspace.lints.clippy]).
#![allow(clippy::expect_used, clippy::unwrap_used)]

use std::collections::BTreeMap;

use proptest::prelude::*;
use scavenger_backend::api::search::SearchParams;
use scavenger_backend::api::verification::{ApprovalRequest, ChecklistSubmitRequest, DocumentUploadRequest};
use scavenger_backend::middleware::validation::parse_query;
use scavenger_backend::search::request::{build_search_query, parse_filter};
use scavenger_backend::validation::{
    max_length, min_length, sanitize_string, validate_coordinates, validate_date_range, validate_email,
    validate_export_format, validate_min_length, validate_name, validate_pagination, validate_range,
    validate_stellar_address, validate_url, validate_waste_weight, Schema,
};
use serde_json::{json, Value};

const BASE32_ALPHABET: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/// Characters that exercise the percent-decoder: escapes, sign, multi-byte.
fn decoder_chars() -> impl Strategy<Value = String> {
    "[%+=&a-fA-F0-9gG é€😀]{0,40}"
}

fn key_strategy() -> impl Strategy<Value = String> {
    "[a-z][a-z_]{0,7}"
}

fn stellar_address_strategy() -> impl Strategy<Value = String> {
    prop::collection::vec(prop::sample::select(BASE32_ALPHABET.to_vec()), 55).prop_map(|rest| {
        let mut addr = String::from("G");
        addr.extend(rest.into_iter().map(char::from));
        addr
    })
}

/// Mix of control characters, spaces and letters. Plain `.*` rarely places a
/// control character next to whitespace, which is the case `sanitize_string`
/// used to get wrong.
fn sanitize_input() -> impl Strategy<Value = String> {
    "[\\x00-\\x20a-c]{0,12}"
}

/// Characters a display name may contain, including multi-byte letters.
fn name_char() -> impl Strategy<Value = char> {
    prop::sample::select(vec!['a', 'Z', '7', 'é', 'ß', 'ñ', '漢', ' ', '-'])
}

// ---------------------------------------------------------------------------
// Parsers: query string and filter strings
// ---------------------------------------------------------------------------

proptest! {
    #[test]
    fn parse_query_never_panics(s in decoder_chars()) {
        let _ = parse_query(&s);
    }

    #[test]
    fn parse_query_never_panics_on_arbitrary_text(s in "\\PC*") {
        let _ = parse_query(&s);
    }

    #[test]
    fn parse_query_round_trips_percent_encoded_pairs(
        pairs in prop::collection::btree_map(key_strategy(), "\\PC{0,30}", 0..6)
    ) {
        let query = pairs
            .iter()
            .map(|(k, v)| format!("{}={}", urlencoding::encode(k), urlencoding::encode(v)))
            .collect::<Vec<_>>()
            .join("&");

        let parsed = parse_query(&query);
        let expected: BTreeMap<String, Value> = pairs
            .into_iter()
            .map(|(k, v)| (k, Value::String(v)))
            .collect();
        let actual: BTreeMap<String, Value> = parsed
            .as_object()
            .expect("parse_query always returns an object")
            .iter()
            .map(|(k, v)| (k.clone(), v.clone()))
            .collect();
        prop_assert_eq!(actual, expected);
    }

    #[test]
    fn invalid_hex_escape_is_kept_literally(a in "[G-Zg-z]", b in "[G-Zg-z]") {
        let query = format!("k=%{a}{b}");
        let expected = format!("%{a}{b}");
        prop_assert_eq!(parse_query(&query)["k"].clone(), json!(expected));
    }

    #[test]
    fn filter_parts_are_trimmed_and_non_empty(s in "\\PC*") {
        if let Some((field, value)) = parse_filter(&s) {
            prop_assert!(!field.is_empty());
            prop_assert!(!value.is_empty());
            prop_assert_eq!(field.trim(), field.as_str());
            prop_assert_eq!(value.trim(), value.as_str());
        }
    }

    #[test]
    fn filter_round_trips_well_formed_pairs(
        field in "[a-z_]{1,12}",
        value in "[a-z0-9]{1,12}",
        pad in "[ ]{0,3}",
    ) {
        let raw = format!("{pad}{field}{pad}:{pad}{value}{pad}");
        prop_assert_eq!(parse_filter(&raw), Some((field, value)));
    }

    #[test]
    fn filter_without_separator_is_rejected(s in "[a-z0-9 ]{0,20}") {
        prop_assert_eq!(parse_filter(&s), None);
    }

    #[test]
    fn search_body_echoes_pagination_for_any_filters(
        q in "\\PC{0,30}",
        from in 0usize..10_000,
        size in 0usize..10_000,
        filters in prop::collection::vec("\\PC{0,20}", 0..4),
    ) {
        let fields = vec!["title".to_string()];
        let body = build_search_query(&q, from, size, &fields, &filters);
        prop_assert_eq!(body["from"].clone(), json!(from));
        prop_assert_eq!(body["size"].clone(), json!(size));
    }
}

// ---------------------------------------------------------------------------
// Validators
// ---------------------------------------------------------------------------

proptest! {
    #[test]
    fn stellar_address_accepts_canonical_form(addr in stellar_address_strategy()) {
        prop_assert!(validate_stellar_address(&addr).is_none());
    }

    #[test]
    fn stellar_address_rejects_wrong_length(s in "G[A-Z2-7]{0,80}") {
        prop_assume!(s.len() != 56);
        prop_assert!(validate_stellar_address(&s).is_some());
    }

    #[test]
    fn stellar_address_never_panics(s in "\\PC*") {
        let _ = validate_stellar_address(&s);
    }

    #[test]
    fn name_within_100_characters_is_accepted(chars in prop::collection::vec(name_char(), 1..=100)) {
        let name: String = chars.into_iter().collect();
        prop_assume!(!name.trim().is_empty());
        prop_assert!(validate_name(&name).is_none(), "rejected {:?}", name);
    }

    #[test]
    fn name_over_100_characters_is_rejected(extra in 1usize..40) {
        let name = "é".repeat(100 + extra);
        prop_assert!(validate_name(&name).is_some());
    }

    #[test]
    fn name_with_markup_characters_is_rejected(prefix in "[a-z]{0,5}", bad in prop::sample::select(vec!['<', '>', '&', ';', '"'])) {
        let name = format!("{prefix}{bad}");
        prop_assert!(validate_name(&name).is_some());
    }

    #[test]
    fn min_length_counts_characters_not_bytes(s in "\\PC{0,20}", min in 0usize..25) {
        let is_ok = validate_min_length(&s, "field", min).is_none();
        prop_assert_eq!(is_ok, s.chars().count() >= min);
    }

    #[test]
    fn schema_length_rules_count_characters(s in "\\PC{0,20}", limit in 0usize..25) {
        // Both rules pin the length to exactly `limit`, so the payload is valid
        // iff its character count equals `limit`.
        let schema = Schema::new()
            .field("v", min_length("v", limit))
            .field("v", max_length("v", limit));
        let errors = schema.validate(&json!({ "v": s.clone() }));
        prop_assert_eq!(errors.is_empty(), s.chars().count() == limit);
    }

    #[test]
    fn range_accepts_exactly_closed_interval(value in 0u64..1000, min in 0u64..500, span in 0u64..500) {
        let max = min + span;
        prop_assert_eq!(validate_range(value, "v", min, max).is_none(), value >= min && value <= max);
    }

    #[test]
    fn pagination_valid_iff_page_and_limit_in_bounds(page in 0u32..5, limit in 0u32..200) {
        let ok = page >= 1 && (1..=100).contains(&limit);
        prop_assert_eq!(validate_pagination(page, limit).is_empty(), ok);
    }

    #[test]
    fn waste_weight_valid_iff_in_range(weight in 0u64..2_000_000_000) {
        prop_assert_eq!(validate_waste_weight(weight).is_none(), (1..=1_000_000_000).contains(&weight));
    }

    #[test]
    fn coordinates_valid_iff_in_range(lat in -120.0f64..120.0, lon in -200.0f64..200.0) {
        let ok = (-90.0..=90.0).contains(&lat) && (-180.0..=180.0).contains(&lon);
        prop_assert_eq!(validate_coordinates(lat, lon).is_empty(), ok);
    }

    #[test]
    fn well_formed_date_ranges_are_accepted(
        y in 1970i32..2100, mo in 1u32..=12, d in 1u32..=28, h in 0u32..24, mi in 0u32..60, s in 0u32..60,
    ) {
        let text = format!("{y:04}-{mo:02}-{d:02}T{h:02}:{mi:02}:{s:02}");
        prop_assert!(validate_date_range(&text, &text).is_empty());
    }

    #[test]
    fn date_range_never_panics(a in "\\PC{0,30}", b in "\\PC{0,30}") {
        let _ = validate_date_range(&a, &b);
    }

    #[test]
    fn export_format_is_case_insensitive(
        base in prop::sample::select(vec!["csv", "json", "pdf"]),
        mask in prop::collection::vec(any::<bool>(), 4),
    ) {
        let cased: String = base
            .chars()
            .zip(mask.iter().cycle())
            .map(|(c, up)| if *up { c.to_ascii_uppercase() } else { c })
            .collect();
        prop_assert!(validate_export_format(&cased).is_none());
    }

    #[test]
    fn email_with_structure_is_accepted(
        local in "[a-z0-9._]{1,12}",
        domain in "[a-z0-9]{1,12}",
        tld in "[a-z]{2,6}",
    ) {
        let email = format!("{local}@{domain}.{tld}");
        prop_assert!(validate_email(&email).is_none());
    }

    #[test]
    fn email_without_at_or_with_empty_local_is_rejected(s in "[a-z.]{0,15}") {
        prop_assert!(validate_email(&s).is_some());
        let missing_local = format!("@{s}");
        prop_assert!(validate_email(&missing_local).is_some());
    }

    #[test]
    fn url_accepts_only_http_and_https(path in "[a-z/]{0,20}") {
        let https = format!("https://{path}");
        let http = format!("http://{path}");
        let ftp = format!("ftp://{path}");
        prop_assert!(validate_url(&https, "u").is_none());
        prop_assert!(validate_url(&http, "u").is_none());
        prop_assert!(validate_url(&ftp, "u").is_some());
    }

    #[test]
    fn sanitize_is_idempotent(s in sanitize_input()) {
        let once = sanitize_string(&s);
        prop_assert_eq!(sanitize_string(&once), once);
    }

    #[test]
    fn sanitize_output_has_no_control_or_edge_whitespace(s in sanitize_input()) {
        let out = sanitize_string(&s);
        prop_assert!(!out.chars().any(char::is_control));
        prop_assert_eq!(out.trim(), out.as_str());
    }
}

// ---------------------------------------------------------------------------
// DTOs: serialisation round-trips and request deserialisation
// ---------------------------------------------------------------------------

proptest! {
    #[test]
    fn document_upload_request_preserves_fields(
        participant_id in "\\PC{0,30}",
        doc_type in "\\PC{0,30}",
        url in "\\PC{0,30}",
    ) {
        let req: DocumentUploadRequest = serde_json::from_value(json!({
            "participant_id": participant_id.clone(),
            "doc_type": doc_type.clone(),
            "url": url.clone(),
        })).expect("valid payload");
        prop_assert_eq!(req.participant_id, participant_id);
        prop_assert_eq!(req.doc_type, doc_type);
        prop_assert_eq!(req.url, url);
    }

    #[test]
    fn request_missing_a_required_field_is_rejected(participant_id in "[a-z]{1,10}", reviewer_id in "[a-z]{1,10}") {
        // ApprovalRequest needs both fields; dropping either must fail.
        let without_reviewer = serde_json::from_value::<ApprovalRequest>(json!({ "participant_id": participant_id }));
        prop_assert!(without_reviewer.is_err());
        let without_participant = serde_json::from_value::<ApprovalRequest>(json!({ "reviewer_id": reviewer_id }));
        prop_assert!(without_participant.is_err());
    }

    #[test]
    fn checklist_submit_preserves_check_map(
        participant_id in "[a-z0-9]{1,10}",
        checks in prop::collection::hash_map("[a-z_]{1,8}", any::<bool>(), 0..8),
    ) {
        let req: ChecklistSubmitRequest = serde_json::from_value(json!({
            "participant_id": participant_id.clone(),
            "checks": checks.clone(),
        })).expect("valid payload");
        prop_assert_eq!(req.participant_id, participant_id);
        prop_assert_eq!(req.checks, checks);
    }

    #[test]
    fn search_params_apply_defaults(q in "\\PC{0,20}") {
        let params: SearchParams = serde_json::from_value(json!({ "q": q.clone() })).expect("valid payload");
        prop_assert_eq!(params.q, q);
        prop_assert_eq!(params.from, 0);
        prop_assert_eq!(params.size, 20);
        prop_assert!(params.filters.is_empty());
    }
}
