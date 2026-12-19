//! Query workload and index regression fixtures for issue #1863.
//! The benchmark is ignored by default because it starts database containers.

mod common;

use common::TestEnv;
use std::time::Instant;

#[test]
fn query_optimization_migration_covers_join_and_order_columns() {
    let migration = include_str!("../../indexer/src/db/migrations/003_audit_query_optimization_up.sql");
    for index in [
        "idx_wastes_recycler_active_registered",
        "idx_waste_transfers_waste_id_time",
        "idx_rewards_recipient_time",
    ] {
        assert!(migration.contains(index), "missing index {index}");
    }
}

#[tokio::test]
#[ignore = "requires Docker; prints before/after timings for a local benchmark"]
async fn benchmark_n_plus_one_against_batched_lookup() {
    let env = TestEnv::start().await;
    let client = env.pg_client().await;
    client.batch_execute(
        "INSERT INTO participants (address, role, name, latitude, longitude, registered_at_ledger, registered_at) \
         SELECT 'benchmark-' || n, 'Recycler', 'Recycler', 0, 0, 1, NOW() \
         FROM generate_series(1, 100) AS n; \
         INSERT INTO wastes (id, recycler_address, waste_type, weight, latitude, longitude, registered_at_ledger, registered_at) \
         SELECT n, 'benchmark-' || n, 'Plastic', 1, 0, 0, 1, NOW() \
         FROM generate_series(1, 100) AS n; \
         CREATE INDEX idx_benchmark_wastes_recycler ON wastes (recycler_address);"
    ).await.expect("benchmark fixture");

    let addresses: Vec<String> = (1..=100).map(|n| format!("benchmark-{n}")).collect();
    let before = Instant::now();
    let mut individual_count = 0_i64;
    for address in &addresses {
        let row = client
            .query_one("SELECT COUNT(*) FROM wastes WHERE recycler_address = $1", &[address])
            .await
            .expect("individual lookup");
        individual_count += row.get::<_, i64>(0);
    }
    let individual_elapsed = before.elapsed();

    let after = Instant::now();
    let rows = client
        .query(
            "SELECT recycler_address, COUNT(*) FROM wastes WHERE recycler_address = ANY($1) GROUP BY recycler_address",
            &[&addresses],
        )
        .await
        .expect("batched lookup");
    let batched_elapsed = after.elapsed();
    let batched_count: i64 = rows.iter().map(|row| row.get::<_, i64>(1)).sum();

    assert_eq!(individual_count, 100);
    assert_eq!(batched_count, individual_count);
    eprintln!("100 individual queries: {individual_elapsed:?}; one batched query: {batched_elapsed:?}");
}
