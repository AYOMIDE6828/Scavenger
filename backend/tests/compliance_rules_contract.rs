//! Regression cases for the compliance rules split (#1869).

use scavenger_backend::compliance::service::CheckRequest;
use scavenger_backend::compliance::{ComplianceService, ComplianceStatus};

#[tokio::test]
async fn amount_rules_keep_their_existing_boundaries() {
    let service = ComplianceService::new();
    let cases = [
        (0, None),
        (-1, None),
        (1, Some(ComplianceStatus::Approved)),
        (10_000, Some(ComplianceStatus::Approved)),
        (10_001, Some(ComplianceStatus::Pending)),
    ];

    for (amount, expected_status) in cases {
        let result = service
            .check_compliance(CheckRequest {
                amount,
                user_id: "rule-user".to_string(),
                metadata: None,
            })
            .await;

        match expected_status {
            Some(status) => assert_eq!(result.unwrap().status, status, "amount={amount}"),
            None => assert!(result.is_err(), "amount={amount} must be rejected"),
        }
    }
}

#[tokio::test]
async fn empty_user_is_rejected_for_every_amount_band() {
    let service = ComplianceService::new();
    for amount in [1, 10_000, 10_001] {
        let result = service
            .check_compliance(CheckRequest {
                amount,
                user_id: String::new(),
                metadata: None,
            })
            .await;
        assert!(result.is_err(), "amount={amount}");
    }
}
