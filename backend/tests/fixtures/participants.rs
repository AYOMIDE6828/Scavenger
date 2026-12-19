//! Deterministic builder for `ParticipantResponse` test data (#1906).
//!
//! Use `ParticipantBuilder` instead of repeating inline structs across tests.
//! Every field has a stable default; override only what matters for a given
//! test case.
//!
//! # Example
//!
//! ```rust
//! use crate::fixtures::participants::ParticipantBuilder;
//!
//! let p = ParticipantBuilder::default().id("p-42").role("processor").build();
//! assert_eq!(p.id, "p-42");
//! assert_eq!(p.role, "processor");
//! ```

use serde::{Deserialize, Serialize};

// ─── Mirrored response type ───────────────────────────────────────────────────
// Mirrors `ParticipantResponse` from `api/contracts/mod.rs`.  Defined here so
// test code has no compile-time dependency on the production crate's internal
// layout when writing pure fixture tests.

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ParticipantResponse {
    pub id: String,
    pub name: String,
    pub role: String,
    pub location: Option<String>,
    pub reputation: u32,
    pub joined_at: String,
}

// ─── Builder ─────────────────────────────────────────────────────────────────

pub struct ParticipantBuilder {
    id: String,
    name: String,
    role: String,
    location: Option<String>,
    reputation: u32,
    joined_at: String,
}

impl Default for ParticipantBuilder {
    fn default() -> Self {
        Self {
            id: "participant-001".to_string(),
            name: "Green Recycling Co".to_string(),
            role: "collector".to_string(),
            location: Some("New York, NY".to_string()),
            reputation: 85,
            joined_at: "2024-01-15T12:00:00Z".to_string(),
        }
    }
}

impl ParticipantBuilder {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn id(mut self, id: impl Into<String>) -> Self {
        self.id = id.into();
        self
    }

    pub fn name(mut self, name: impl Into<String>) -> Self {
        self.name = name.into();
        self
    }

    pub fn role(mut self, role: impl Into<String>) -> Self {
        self.role = role.into();
        self
    }

    pub fn location(mut self, location: Option<impl Into<String>>) -> Self {
        self.location = location.map(|l| l.into());
        self
    }

    pub fn reputation(mut self, reputation: u32) -> Self {
        self.reputation = reputation;
        self
    }

    pub fn joined_at(mut self, joined_at: impl Into<String>) -> Self {
        self.joined_at = joined_at.into();
        self
    }

    pub fn build(self) -> ParticipantResponse {
        ParticipantResponse {
            id: self.id,
            name: self.name,
            role: self.role,
            location: self.location,
            reputation: self.reputation,
            joined_at: self.joined_at,
        }
    }
}

// ─── Convenience factories ────────────────────────────────────────────────────

/// A collector participant with known-stable field values.
pub fn collector() -> ParticipantResponse {
    ParticipantBuilder::default().build()
}

/// A processor participant.
pub fn processor() -> ParticipantResponse {
    ParticipantBuilder::default()
        .id("participant-002")
        .name("Eco Waste Management")
        .role("processor")
        .location(Some("Los Angeles, CA"))
        .reputation(92)
        .build()
}

/// A manufacturer participant.
pub fn manufacturer() -> ParticipantResponse {
    ParticipantBuilder::default()
        .id("participant-003")
        .name("Sustainable Materials Inc")
        .role("manufacturer")
        .location(Some("London, UK"))
        .reputation(78)
        .build()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builder_defaults_are_stable() {
        let p = ParticipantBuilder::default().build();
        assert_eq!(p.id, "participant-001");
        assert_eq!(p.role, "collector");
        assert_eq!(p.reputation, 85);
        assert!(p.location.is_some());
    }

    #[test]
    fn builder_overrides_individual_fields() {
        let p = ParticipantBuilder::default()
            .id("custom-id")
            .role("verifier")
            .reputation(50)
            .build();

        assert_eq!(p.id, "custom-id");
        assert_eq!(p.role, "verifier");
        assert_eq!(p.reputation, 50);
        // Unchanged fields keep their defaults.
        assert_eq!(p.name, "Green Recycling Co");
    }

    #[test]
    fn builder_allows_no_location() {
        let p = ParticipantBuilder::default().location(Option::<String>::None).build();
        assert!(p.location.is_none());
    }

    #[test]
    fn convenience_factories_return_distinct_participants() {
        let c = collector();
        let p = processor();
        let m = manufacturer();

        assert_ne!(c.id, p.id);
        assert_ne!(p.id, m.id);
        assert_eq!(c.role, "collector");
        assert_eq!(p.role, "processor");
        assert_eq!(m.role, "manufacturer");
    }

    #[test]
    fn builder_serialises_deterministically() {
        let p1 = ParticipantBuilder::default().build();
        let p2 = ParticipantBuilder::default().build();
        // Same builder input → same JSON.
        assert_eq!(
            serde_json::to_string(&p1).unwrap(),
            serde_json::to_string(&p2).unwrap()
        );
    }
}
