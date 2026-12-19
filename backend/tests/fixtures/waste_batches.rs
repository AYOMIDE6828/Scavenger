//! Deterministic builder for waste-batch test data (#1906).
//!
//! Use `WasteBatchBuilder` and `WasteItemBuilder` instead of repeating inline
//! structs across tests.  Every field has a stable default so tests only need
//! to override the fields that matter for the case under test.
//!
//! # Example
//!
//! ```rust
//! use crate::fixtures::waste_batches::{WasteItemBuilder, WasteBatchBuilder};
//!
//! let item = WasteItemBuilder::default().id("w-99").waste_type("glass").build();
//! let batch = WasteBatchBuilder::default().add(item).build();
//! assert_eq!(batch.items[0].id, "w-99");
//! ```

use serde::{Deserialize, Serialize};

// ─── Mirrored response types ──────────────────────────────────────────────────
// Mirror the production `WasteResponse` shape so fixture tests are
// self-contained and do not depend on private production crate internals.

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct WasteItem {
    pub id: String,
    pub waste_type: String,
    pub weight: u128,
    pub status: String,
    pub location: Option<String>,
    pub participant_id: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct WasteBatch {
    pub items: Vec<WasteItem>,
}

// ─── WasteItemBuilder ─────────────────────────────────────────────────────────

pub struct WasteItemBuilder {
    id: String,
    waste_type: String,
    weight: u128,
    status: String,
    location: Option<String>,
    participant_id: String,
    created_at: String,
    updated_at: String,
}

impl Default for WasteItemBuilder {
    fn default() -> Self {
        Self {
            id: "waste-001".to_string(),
            waste_type: "plastic".to_string(),
            weight: 100,
            status: "pending".to_string(),
            location: Some("40.7128,-74.0060".to_string()),
            participant_id: "participant-001".to_string(),
            created_at: "2024-01-15T12:00:00Z".to_string(),
            updated_at: "2024-01-15T12:00:00Z".to_string(),
        }
    }
}

impl WasteItemBuilder {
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

    pub fn weight(mut self, weight: u128) -> Self {
        self.weight = weight;
        self
    }

    pub fn status(mut self, status: impl Into<String>) -> Self {
        self.status = status.into();
        self
    }

    pub fn location(mut self, location: Option<impl Into<String>>) -> Self {
        self.location = location.map(|l| l.into());
        self
    }

    pub fn participant_id(mut self, participant_id: impl Into<String>) -> Self {
        self.participant_id = participant_id.into();
        self
    }

    pub fn created_at(mut self, created_at: impl Into<String>) -> Self {
        self.created_at = created_at.into();
        self
    }

    pub fn build(self) -> WasteItem {
        WasteItem {
            id: self.id,
            waste_type: self.waste_type,
            weight: self.weight,
            status: self.status,
            location: self.location,
            participant_id: self.participant_id,
            created_at: self.created_at.clone(),
            updated_at: self.created_at,
        }
    }
}

// ─── WasteBatchBuilder ────────────────────────────────────────────────────────

pub struct WasteBatchBuilder {
    items: Vec<WasteItem>,
}

impl Default for WasteBatchBuilder {
    fn default() -> Self {
        Self {
            items: vec![
                WasteItemBuilder::default().build(),
                WasteItemBuilder::default()
                    .id("waste-002")
                    .waste_type("metal")
                    .weight(250)
                    .status("approved")
                    .location(Some("34.0522,-118.2437"))
                    .participant_id("participant-002")
                    .build(),
            ],
        }
    }
}

impl WasteBatchBuilder {
    pub fn new() -> Self {
        Self { items: Vec::new() }
    }

    pub fn add(mut self, item: WasteItem) -> Self {
        self.items.push(item);
        self
    }

    pub fn items(mut self, items: Vec<WasteItem>) -> Self {
        self.items = items;
        self
    }

    pub fn build(self) -> WasteBatch {
        WasteBatch { items: self.items }
    }
}

// ─── Convenience factories ────────────────────────────────────────────────────

/// A single pending plastic waste item with stable field values.
pub fn pending_plastic() -> WasteItem {
    WasteItemBuilder::default().build()
}

/// A single approved metal waste item.
pub fn approved_metal() -> WasteItem {
    WasteItemBuilder::default()
        .id("waste-002")
        .waste_type("metal")
        .weight(250)
        .status("approved")
        .location(Some("34.0522,-118.2437"))
        .participant_id("participant-002")
        .build()
}

/// A two-item default batch (one plastic pending, one metal approved).
pub fn default_batch() -> WasteBatch {
    WasteBatchBuilder::default().build()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn waste_item_builder_defaults_are_stable() {
        let w = WasteItemBuilder::default().build();
        assert_eq!(w.id, "waste-001");
        assert_eq!(w.waste_type, "plastic");
        assert_eq!(w.weight, 100);
        assert_eq!(w.status, "pending");
        assert!(w.location.is_some());
    }

    #[test]
    fn waste_item_builder_overrides_fields() {
        let w = WasteItemBuilder::default()
            .id("custom-waste")
            .waste_type("glass")
            .weight(500)
            .status("verified")
            .build();

        assert_eq!(w.id, "custom-waste");
        assert_eq!(w.waste_type, "glass");
        assert_eq!(w.weight, 500);
        assert_eq!(w.status, "verified");
    }

    #[test]
    fn waste_batch_builder_new_starts_empty() {
        let batch = WasteBatchBuilder::new().build();
        assert!(batch.items.is_empty());
    }

    #[test]
    fn waste_batch_builder_add_accumulates_items() {
        let batch = WasteBatchBuilder::new()
            .add(WasteItemBuilder::default().id("w-1").build())
            .add(WasteItemBuilder::default().id("w-2").build())
            .build();
        assert_eq!(batch.items.len(), 2);
        assert_eq!(batch.items[0].id, "w-1");
        assert_eq!(batch.items[1].id, "w-2");
    }

    #[test]
    fn default_batch_has_two_items() {
        let batch = default_batch();
        assert_eq!(batch.items.len(), 2);
        let types: Vec<_> = batch.items.iter().map(|w| w.waste_type.as_str()).collect();
        assert!(types.contains(&"plastic"));
        assert!(types.contains(&"metal"));
    }

    #[test]
    fn convenience_factories_are_deterministic() {
        let p1 = pending_plastic();
        let p2 = pending_plastic();
        assert_eq!(
            serde_json::to_string(&p1).unwrap(),
            serde_json::to_string(&p2).unwrap()
        );
    }

    #[test]
    fn waste_item_allows_no_location() {
        let w = WasteItemBuilder::default().location(Option::<String>::None).build();
        assert!(w.location.is_none());
    }
}
