//! Deterministic builder for reward/incentive test data (#1906).
//!
//! Use `RewardBuilder` and `IncentiveBuilder` instead of repeating inline
//! structs across tests.  Every field has a stable default; override only
//! the fields that matter for a given test case.
//!
//! # Example
//!
//! ```rust
//! use crate::fixtures::contracts::{RewardBuilder, IncentiveBuilder};
//!
//! let reward = RewardBuilder::default().amount(500).recipient("G123").build();
//! let incentive = IncentiveBuilder::default().waste_type("metal").reward_points(200).build();
//! ```

use serde::{Deserialize, Serialize};

// ─── Mirrored response types ──────────────────────────────────────────────────
// Mirror the production incentive/reward shapes so fixture tests are
// self-contained.

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RewardRecord {
    pub id: String,
    pub recipient: String,
    pub amount: u64,
    pub waste_id: String,
    pub rewarded_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct IncentiveProgramme {
    pub id: String,
    pub waste_type: String,
    pub reward_points: u64,
    pub budget: u64,
    pub is_active: bool,
    pub created_at: String,
}

// ─── RewardBuilder ────────────────────────────────────────────────────────────

pub struct RewardBuilder {
    id: String,
    recipient: String,
    amount: u64,
    waste_id: String,
    rewarded_at: String,
}

impl Default for RewardBuilder {
    fn default() -> Self {
        Self {
            id: "reward-001".to_string(),
            recipient: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF".to_string(),
            amount: 100,
            waste_id: "waste-001".to_string(),
            rewarded_at: "2024-01-15T12:00:00Z".to_string(),
        }
    }
}

impl RewardBuilder {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn id(mut self, id: impl Into<String>) -> Self {
        self.id = id.into();
        self
    }

    pub fn recipient(mut self, recipient: impl Into<String>) -> Self {
        self.recipient = recipient.into();
        self
    }

    pub fn amount(mut self, amount: u64) -> Self {
        self.amount = amount;
        self
    }

    pub fn waste_id(mut self, waste_id: impl Into<String>) -> Self {
        self.waste_id = waste_id.into();
        self
    }

    pub fn rewarded_at(mut self, rewarded_at: impl Into<String>) -> Self {
        self.rewarded_at = rewarded_at.into();
        self
    }

    pub fn build(self) -> RewardRecord {
        RewardRecord {
            id: self.id,
            recipient: self.recipient,
            amount: self.amount,
            waste_id: self.waste_id,
            rewarded_at: self.rewarded_at,
        }
    }
}

// ─── IncentiveBuilder ─────────────────────────────────────────────────────────

pub struct IncentiveBuilder {
    id: String,
    waste_type: String,
    reward_points: u64,
    budget: u64,
    is_active: bool,
    created_at: String,
}

impl Default for IncentiveBuilder {
    fn default() -> Self {
        Self {
            id: "incentive-001".to_string(),
            waste_type: "plastic".to_string(),
            reward_points: 100,
            budget: 10_000,
            is_active: true,
            created_at: "2024-01-15T12:00:00Z".to_string(),
        }
    }
}

impl IncentiveBuilder {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn id(mut self, id: impl Into<String>) -> Self {
        self.id = id.into();
        self
    }

    pub fn waste_type(mut self, waste_type: impl Into<String>) -> Self {
        self.waste_type = waste_type.into();
        self
    }

    pub fn reward_points(mut self, reward_points: u64) -> Self {
        self.reward_points = reward_points;
        self
    }

    pub fn budget(mut self, budget: u64) -> Self {
        self.budget = budget;
        self
    }

    pub fn active(mut self, is_active: bool) -> Self {
        self.is_active = is_active;
        self
    }

    pub fn created_at(mut self, created_at: impl Into<String>) -> Self {
        self.created_at = created_at.into();
        self
    }

    pub fn build(self) -> IncentiveProgramme {
        IncentiveProgramme {
            id: self.id,
            waste_type: self.waste_type,
            reward_points: self.reward_points,
            budget: self.budget,
            is_active: self.is_active,
            created_at: self.created_at,
        }
    }
}

// ─── Convenience factories ────────────────────────────────────────────────────

/// A default reward record with stable field values.
pub fn default_reward() -> RewardRecord {
    RewardBuilder::default().build()
}

/// A plastic incentive programme with known-stable values.
pub fn plastic_incentive() -> IncentiveProgramme {
    IncentiveBuilder::default().build()
}

/// An inactive metal incentive programme.
pub fn inactive_metal_incentive() -> IncentiveProgramme {
    IncentiveBuilder::default()
        .id("incentive-002")
        .waste_type("metal")
        .reward_points(200)
        .budget(5_000)
        .active(false)
        .build()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reward_builder_defaults_are_stable() {
        let r = RewardBuilder::default().build();
        assert_eq!(r.id, "reward-001");
        assert_eq!(r.amount, 100);
        assert_eq!(r.waste_id, "waste-001");
    }

    #[test]
    fn reward_builder_overrides_fields() {
        let r = RewardBuilder::default()
            .id("r-99")
            .amount(500)
            .recipient("GNEWADDRESS")
            .build();

        assert_eq!(r.id, "r-99");
        assert_eq!(r.amount, 500);
        assert_eq!(r.recipient, "GNEWADDRESS");
        // Unchanged fields keep defaults.
        assert_eq!(r.waste_id, "waste-001");
    }

    #[test]
    fn incentive_builder_defaults_are_stable() {
        let i = IncentiveBuilder::default().build();
        assert_eq!(i.id, "incentive-001");
        assert_eq!(i.waste_type, "plastic");
        assert_eq!(i.reward_points, 100);
        assert!(i.is_active);
    }

    #[test]
    fn incentive_builder_overrides_fields() {
        let i = IncentiveBuilder::default()
            .waste_type("glass")
            .reward_points(50)
            .active(false)
            .build();

        assert_eq!(i.waste_type, "glass");
        assert_eq!(i.reward_points, 50);
        assert!(!i.is_active);
    }

    #[test]
    fn convenience_factories_are_deterministic() {
        let r1 = default_reward();
        let r2 = default_reward();
        assert_eq!(
            serde_json::to_string(&r1).unwrap(),
            serde_json::to_string(&r2).unwrap()
        );

        let i1 = plastic_incentive();
        let i2 = plastic_incentive();
        assert_eq!(
            serde_json::to_string(&i1).unwrap(),
            serde_json::to_string(&i2).unwrap()
        );
    }

    #[test]
    fn inactive_incentive_factory_is_not_active() {
        let i = inactive_metal_incentive();
        assert!(!i.is_active);
        assert_eq!(i.waste_type, "metal");
    }
}
