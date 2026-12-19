//! Shared list pagination behavior for issue #1864.

use actix_web::{body::to_bytes, http::StatusCode, test, web};
use scavenger_backend::{
    api::{
        contracts::{list_wastes, WasteQueryParams},
        pagination::PaginationParams,
    },
    cache::Cache,
};
use serde_json::Value;

fn waste_query(page: Option<u32>, limit: Option<u32>) -> web::Query<WasteQueryParams> {
    web::Query(WasteQueryParams {
        page,
        limit,
        status: None,
        waste_type: None,
        participant_id: None,
        sort_by: None,
        sort_order: None,
    })
}

#[test]
fn shared_pagination_enforces_both_boundaries() {
    assert_eq!(
        PaginationParams::resolve(None, None).unwrap(),
        PaginationParams { page: 1, limit: 20 }
    );
    assert_eq!(
        PaginationParams::resolve(Some(2), Some(100)).unwrap(),
        PaginationParams { page: 2, limit: 100 }
    );
    assert!(PaginationParams::resolve(Some(0), Some(20)).is_err());
    assert!(PaginationParams::resolve(Some(1), Some(0)).is_err());
    assert!(PaginationParams::resolve(Some(1), Some(101)).is_err());
}

#[actix_web::test]
async fn list_wastes_uses_resolved_page_and_limit_in_response() {
    let request = test::TestRequest::default().to_http_request();
    let response = list_wastes(request, web::Data::new(Cache::new(60)), waste_query(Some(2), Some(1))).await;
    assert_eq!(response.status(), StatusCode::OK);
    let body = to_bytes(response.into_body()).await.expect("response body");
    let payload: Value = serde_json::from_slice(&body).expect("JSON response");
    assert_eq!(payload["data"]["page"], 2);
    assert_eq!(payload["data"]["limit"], 1);
    assert_eq!(payload["data"]["items"].as_array().expect("items").len(), 1);
}

#[actix_web::test]
async fn list_wastes_rejects_oversize_page_size() {
    let request = test::TestRequest::default().to_http_request();
    let response = list_wastes(request, web::Data::new(Cache::new(60)), waste_query(Some(1), Some(101))).await;
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
}
