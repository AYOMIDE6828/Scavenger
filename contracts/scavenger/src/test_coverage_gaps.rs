//! Coverage-gap tests for the scavenger contract — issue #1899.
//!
//! Targets untested branches across admin management, participant queries,
//! min-weight config, and certification helpers. Measured with
//! `cargo-llvm-cov`; each test is chosen to cover a previously uncovered line
//! or branch.
//!
//! All tests are `#[cfg(test)]` and use the standard Soroban test harness.
#![cfg(test)]

use soroban_sdk::{symbol_short, testutils::Address as _, Address, Env};

use crate::{CertificationLevel, ParticipantRole, ScavengerContract, ScavengerContractClient};

// ── Shared setup ──────────────────────────────────────────────────────────────

fn setup(env: &Env) -> (ScavengerContractClient<'_>, Address) {
    let contract_id = env.register_contract(None, ScavengerContract);
    let client = ScavengerContractClient::new(env, &contract_id);
    let admin = Address::generate(env);
    env.mock_all_auths();
    client.initialize_admin(&admin);
    (client, admin)
}

fn setup_with_recycler(env: &Env) -> (ScavengerContractClient<'_>, Address, Address) {
    let (client, admin) = setup(env);
    let recycler = Address::generate(env);
    client.register_participant(
        &recycler,
        &ParticipantRole::Recycler,
        &symbol_short!("R"),
        &0i128,
        &0i128,
    );
    (client, admin, recycler)
}

// ── initialize_admin: double-init is rejected ─────────────────────────────────

#[test]
#[should_panic(expected = "Admin already initialized")]
fn initialize_admin_second_call_panics() {
    let env = Env::default();
    let (client, _) = setup(&env);
    let second = Address::generate(&env);
    client.initialize_admin(&second);
}

// ── add_admin / remove_admin ──────────────────────────────────────────────────

#[test]
fn add_admin_allows_new_admin_to_act() {
    let env = Env::default();
    let (client, admin) = setup(&env);
    let second_admin = Address::generate(&env);

    client.add_admin(&admin, &second_admin);

    // second_admin can now set percentages
    client.set_percentages(&second_admin, &30, &20);
    assert_eq!(client.get_collector_percentage(), Some(30));
}

#[test]
#[should_panic(expected = "Caller is not the contract admin")]
fn add_admin_non_admin_caller_is_rejected() {
    let env = Env::default();
    let (client, _admin) = setup(&env);
    let non_admin = Address::generate(&env);
    let new_admin = Address::generate(&env);

    client.add_admin(&non_admin, &new_admin);
}

#[test]
fn remove_admin_revokes_privileges() {
    let env = Env::default();
    let (client, admin) = setup(&env);
    let second_admin = Address::generate(&env);

    client.add_admin(&admin, &second_admin);
    client.remove_admin(&admin, &second_admin);

    // Confirm second_admin is no longer in the admins list
    let admins = client.get_admins();
    assert!(!admins.contains(&second_admin));
}

// ── is_participant_registered ─────────────────────────────────────────────────

#[test]
fn is_participant_registered_returns_false_for_unknown_address() {
    let env = Env::default();
    let (client, _admin) = setup(&env);
    let stranger = Address::generate(&env);
    assert!(!client.is_participant_registered(&stranger));
}

#[test]
fn is_participant_registered_returns_true_after_registration() {
    let env = Env::default();
    let (client, _admin, recycler) = setup_with_recycler(&env);
    assert!(client.is_participant_registered(&recycler));
}

// ── get_all_participants: pagination ─────────────────────────────────────────

#[test]
fn get_all_participants_offset_zero_returns_first_page() {
    let env = Env::default();
    let (client, _admin) = setup(&env);

    let p1 = Address::generate(&env);
    let p2 = Address::generate(&env);
    let p3 = Address::generate(&env);

    for p in [&p1, &p2, &p3] {
        client.register_participant(p, &ParticipantRole::Recycler, &symbol_short!("R"), &0i128, &0i128);
    }

    let page = client.get_all_participants(&0, &2);
    assert_eq!(page.len(), 2);
}

#[test]
fn get_all_participants_offset_beyond_end_returns_empty() {
    let env = Env::default();
    let (client, _admin) = setup(&env);

    let p = Address::generate(&env);
    client.register_participant(&p, &ParticipantRole::Recycler, &symbol_short!("R"), &0i128, &0i128);

    let page = client.get_all_participants(&100, &10);
    assert_eq!(page.len(), 0);
}

#[test]
fn get_all_participants_limit_larger_than_remaining_is_clamped() {
    let env = Env::default();
    let (client, _admin) = setup(&env);

    let p1 = Address::generate(&env);
    let p2 = Address::generate(&env);
    for p in [&p1, &p2] {
        client.register_participant(p, &ParticipantRole::Recycler, &symbol_short!("R"), &0i128, &0i128);
    }

    // ask for 100 starting at offset 1; only 1 participant remains
    let page = client.get_all_participants(&1, &100);
    assert_eq!(page.len(), 1);
}

// ── set_min_weight / get_min_weight ──────────────────────────────────────────

#[test]
fn set_and_get_min_weight_round_trips() {
    let env = Env::default();
    let (client, admin) = setup(&env);

    client.set_min_weight(&admin, &500u128);
    assert_eq!(client.get_min_weight(), 500u128);
}

#[test]
#[should_panic(expected = "Caller is not the contract admin")]
fn set_min_weight_non_admin_is_rejected() {
    let env = Env::default();
    let (client, _admin) = setup(&env);
    let non_admin = Address::generate(&env);

    client.set_min_weight(&non_admin, &100u128);
}

// ── get_participant / get_participant_info ────────────────────────────────────

#[test]
fn get_participant_returns_none_for_unknown_address() {
    let env = Env::default();
    let (client, _admin) = setup(&env);
    let stranger = Address::generate(&env);
    assert!(client.get_participant(&stranger).is_none());
}

#[test]
fn get_participant_returns_some_after_registration() {
    let env = Env::default();
    let (client, _admin, recycler) = setup_with_recycler(&env);
    let p = client.get_participant(&recycler);
    assert!(p.is_some());
    assert!(matches!(p.unwrap().role, ParticipantRole::Recycler));
}

#[test]
fn get_participant_info_returns_none_for_unknown_address() {
    let env = Env::default();
    let (client, _admin) = setup(&env);
    let stranger = Address::generate(&env);
    assert!(client.get_participant_info(&stranger).is_none());
}

// ── grant_certification ───────────────────────────────────────────────────────

#[test]
fn grant_certification_updates_level() {
    let env = Env::default();
    let (client, admin, recycler) = setup_with_recycler(&env);

    client.grant_certification(&admin, &recycler, &CertificationLevel::Advanced);

    let p = client.get_participant(&recycler).expect("participant should exist");
    assert!(matches!(p.certification, CertificationLevel::Advanced));
}

#[test]
#[should_panic(expected = "Caller is not the contract admin")]
fn grant_certification_non_admin_is_rejected() {
    let env = Env::default();
    let (client, _admin, recycler) = setup_with_recycler(&env);
    let non_admin = Address::generate(&env);

    client.grant_certification(&non_admin, &recycler, &CertificationLevel::Advanced);
}

// ── get_contract_version ──────────────────────────────────────────────────────

#[test]
fn get_contract_version_returns_non_zero() {
    let env = Env::default();
    let (client, _admin) = setup(&env);
    assert!(client.get_contract_version() > 0);
}

// ── get_participant_earnings: unregistered returns zero ───────────────────────

#[test]
fn get_participant_earnings_unregistered_returns_zero() {
    let env = Env::default();
    let (client, _admin) = setup(&env);
    let stranger = Address::generate(&env);
    assert_eq!(client.get_participant_earnings(&stranger), 0i128);
}

// ── incentive_exists ──────────────────────────────────────────────────────────

#[test]
fn incentive_exists_returns_false_for_nonexistent_id() {
    let env = Env::default();
    let (client, _admin) = setup(&env);
    assert!(!client.incentive_exists(&9999u64));
}

// ── waste_exists ──────────────────────────────────────────────────────────────

#[test]
fn waste_exists_returns_false_for_nonexistent_id() {
    let env = Env::default();
    let (client, _admin) = setup(&env);
    assert!(!client.waste_exists(&9999u64));
}
