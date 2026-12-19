//! Unit tests for the backend services layer using `mockall` — issue #1897.
//!
//! Scope: `backend/src/services`.
//!
//! Strategy: each service that owns a repository trait is exercised with an
//! `#[automock]`-generated mock so that individual code paths (success, error
//! propagation, pagination, filtering) can be exercised in isolation.
//!
//! # Running
//! ```bash
//! cargo test --test services_mockall_tests
//! ```

use mockall::predicate::*;
use mockall::*;

use scavenger_backend::services::audit::{
    AuditAction, AuditBusinessService, AuditEntry, AuditEventType, AuditQuery, AuditRepository,
};
use chrono::Utc;

// ── Mock ──────────────────────────────────────────────────────────────────────

mock! {
    /// Auto-generated mock for `AuditRepository`.
    pub AuditRepo {}

    impl AuditRepository for AuditRepo {
        fn append(&self, entry: AuditEntry);
        fn all_entries(&self) -> Vec<AuditEntry>;
        fn find_entry(&self, id: &str) -> Option<AuditEntry>;
        fn replace_entries(&self, entries: Vec<AuditEntry>);
    }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

fn sample_entry(id: &str) -> AuditEntry {
    AuditEntry {
        id: id.to_string(),
        event_type: AuditEventType::Contract.to_string(),
        action: AuditAction::Create.to_string(),
        user_id: "user-001".to_string(),
        resource_type: "waste".to_string(),
        resource_id: Some("res-001".to_string()),
        details: "test entry".to_string(),
        timestamp: Utc::now(),
        ip_address: "127.0.0.1".to_string(),
        user_agent: None,
        severity: "info".to_string(),
        changes: None,
    }
}

// ── record_event ──────────────────────────────────────────────────────────────

#[test]
fn record_event_calls_repository_append() {
    let mut mock = MockAuditRepo::new();
    mock.expect_append().times(1).return_const(());

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    svc.record_event(
        AuditEventType::Contract,
        AuditAction::Create,
        "user-001",
        "waste",
        "created a waste record",
        "10.0.0.1",
        "info",
    );
}

#[test]
fn record_event_returns_entry_with_expected_fields() {
    let mut mock = MockAuditRepo::new();
    mock.expect_append().times(1).return_const(());

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let entry = svc.record_event(
        AuditEventType::Admin,
        AuditAction::Update,
        "admin-001",
        "config",
        "changed percentages",
        "192.168.0.1",
        "warning",
    );

    assert_eq!(entry.event_type, AuditEventType::Admin.to_string());
    assert_eq!(entry.action, AuditAction::Update.to_string());
    assert_eq!(entry.user_id, "admin-001");
    assert_eq!(entry.resource_type, "config");
    assert_eq!(entry.severity, "warning");
    assert!(!entry.id.is_empty());
}

// ── query_entries ─────────────────────────────────────────────────────────────

#[test]
fn query_entries_returns_all_entries_when_no_filter() {
    let mut mock = MockAuditRepo::new();
    let entries = vec![sample_entry("e-1"), sample_entry("e-2")];
    mock.expect_all_entries().times(1).return_const(entries);

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let query = AuditQuery {
        event_type: None,
        user_id: None,
        action: None,
        resource_type: None,
        start_date: None,
        end_date: None,
        severity: None,
        limit: None,
        offset: None,
    };
    let result = svc.query_entries(query);
    assert_eq!(result.len(), 2);
}

#[test]
fn query_entries_filters_by_severity() {
    let mut mock = MockAuditRepo::new();
    let mut critical = sample_entry("e-crit");
    critical.severity = "critical".to_string();
    let entries = vec![sample_entry("e-info"), critical];
    mock.expect_all_entries().times(1).return_const(entries);

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let query = AuditQuery {
        severity: Some("critical".to_string()),
        event_type: None,
        user_id: None,
        action: None,
        resource_type: None,
        start_date: None,
        end_date: None,
        limit: None,
        offset: None,
    };
    let result = svc.query_entries(query);
    assert_eq!(result.len(), 1);
    assert_eq!(result[0].severity, "critical");
}

#[test]
fn query_entries_respects_limit_and_offset() {
    let mut mock = MockAuditRepo::new();
    let entries: Vec<AuditEntry> = (0..5).map(|i| sample_entry(&format!("e-{i}"))).collect();
    mock.expect_all_entries().times(1).return_const(entries);

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let query = AuditQuery {
        limit: Some(2),
        offset: Some(1),
        event_type: None,
        user_id: None,
        action: None,
        resource_type: None,
        start_date: None,
        end_date: None,
        severity: None,
    };
    let result = svc.query_entries(query);
    assert_eq!(result.len(), 2);
}

#[test]
fn query_entries_offset_beyond_length_returns_empty() {
    let mut mock = MockAuditRepo::new();
    let entries = vec![sample_entry("e-1")];
    mock.expect_all_entries().times(1).return_const(entries);

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let query = AuditQuery {
        offset: Some(10),
        event_type: None,
        user_id: None,
        action: None,
        resource_type: None,
        start_date: None,
        end_date: None,
        severity: None,
        limit: None,
    };
    let result = svc.query_entries(query);
    assert!(result.is_empty());
}

// ── get_entry ─────────────────────────────────────────────────────────────────

#[test]
fn get_entry_returns_some_when_found() {
    let mut mock = MockAuditRepo::new();
    mock.expect_find_entry()
        .with(eq("e-1"))
        .times(1)
        .return_const(Some(sample_entry("e-1")));

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let result = svc.get_entry("e-1");
    assert!(result.is_some());
    assert_eq!(result.unwrap().id, "e-1");
}

#[test]
fn get_entry_returns_none_when_not_found() {
    let mut mock = MockAuditRepo::new();
    mock.expect_find_entry()
        .with(eq("missing"))
        .times(1)
        .return_const(None);

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let result = svc.get_entry("missing");
    assert!(result.is_none());
}

// ── summarize ─────────────────────────────────────────────────────────────────

#[test]
fn summarize_returns_correct_counts() {
    let mut mock = MockAuditRepo::new();
    let entries = vec![
        sample_entry("e-1"),
        sample_entry("e-2"),
        {
            let mut e = sample_entry("e-3");
            e.event_type = AuditEventType::Admin.to_string();
            e
        },
    ];
    mock.expect_all_entries().times(1).return_const(entries);

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let summary = svc.summarize();

    assert_eq!(summary.total_entries, 3);
    assert_eq!(*summary.by_event_type.get("contract").unwrap_or(&0), 2);
    assert_eq!(*summary.by_event_type.get("admin").unwrap_or(&0), 1);
}

#[test]
fn summarize_empty_repository_returns_zero_counts() {
    let mut mock = MockAuditRepo::new();
    mock.expect_all_entries().times(1).return_const(vec![]);

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let summary = svc.summarize();

    assert_eq!(summary.total_entries, 0);
    assert!(summary.by_event_type.is_empty());
}

// ── build_report ──────────────────────────────────────────────────────────────

#[test]
fn build_report_filters_by_date_range() {
    let mut mock = MockAuditRepo::new();
    let now = Utc::now();
    let old_entry = {
        let mut e = sample_entry("old");
        e.timestamp = now - chrono::Duration::days(10);
        e
    };
    let recent_entry = sample_entry("recent"); // timestamp is Utc::now()
    mock.expect_all_entries()
        .times(1)
        .return_const(vec![old_entry, recent_entry]);

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let start = now - chrono::Duration::hours(1);
    let end = now + chrono::Duration::hours(1);
    let report = svc.build_report(start, end, None);

    assert_eq!(report.total_entries, 1);
}

#[test]
fn build_report_filters_by_event_type() {
    let mut mock = MockAuditRepo::new();
    let now = Utc::now();
    let contract_entry = sample_entry("contract");
    let admin_entry = {
        let mut e = sample_entry("admin");
        e.event_type = AuditEventType::Admin.to_string();
        e
    };
    mock.expect_all_entries()
        .times(1)
        .return_const(vec![contract_entry, admin_entry]);

    let svc = AuditBusinessService::new(std::sync::Arc::new(mock));
    let start = now - chrono::Duration::hours(1);
    let end = now + chrono::Duration::hours(1);
    let report = svc.build_report(start, end, Some(vec![AuditEventType::Admin]));

    assert_eq!(report.total_entries, 1);
}
