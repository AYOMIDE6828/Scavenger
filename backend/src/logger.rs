//! Lightweight structured logger used by the DI container.
//!
//! Emits `tracing` events with a stable `(event, message)` shape so call
//! sites stay uniform across the container lifecycle.

/// Named logger handle shared through the DI container.
#[derive(Clone, Debug)]
pub struct Logger {
    name: String,
}

impl Logger {
    /// Create a logger under the given component name.
    pub fn new(name: &str) -> Self {
        Self { name: name.to_string() }
    }

    /// Create a logger for the given component name (level resolution is
    /// delegated to the `tracing` subscriber's env filter).
    pub fn from_env(name: &str) -> Self {
        Self::new(name)
    }

    /// Record an informational event.
    pub fn info(&self, event: &str, message: &str) {
        tracing::info!(logger = %self.name, event, message);
    }

    /// Record an error event.
    pub fn error(&self, event: &str, message: &str) {
        tracing::error!(logger = %self.name, event, message);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::{Arc, Mutex};
    use tracing::{
        field::{Field, Visit},
        Event, Level, Subscriber,
    };
    use tracing_subscriber::{
        layer::{Context, SubscriberExt},
        Layer,
    };

    #[derive(Default)]
    struct Fields(Vec<(String, String)>);

    impl Visit for Fields {
        fn record_str(&mut self, field: &Field, value: &str) {
            self.0.push((field.name().into(), value.into()));
        }

        fn record_debug(&mut self, field: &Field, value: &dyn std::fmt::Debug) {
            self.0.push((field.name().into(), format!("{value:?}")));
        }
    }

    struct Capture(Arc<Mutex<Vec<(Level, Fields)>>>);

    impl<S: Subscriber> Layer<S> for Capture {
        fn on_event(&self, event: &Event<'_>, _context: Context<'_, S>) {
            let mut fields = Fields::default();
            event.record(&mut fields);
            self.0.lock().unwrap().push((*event.metadata().level(), fields));
        }
    }

    #[test]
    fn logger_emits_consistent_named_fields_at_the_requested_levels() {
        let events = Arc::new(Mutex::new(Vec::new()));
        let subscriber = tracing_subscriber::registry().with(Capture(events.clone()));
        tracing::subscriber::with_default(subscriber, || {
            let logger = Logger::from_env("api");
            logger.info("request_started", "accepted");
            logger.error("request_failed", "rejected");
        });

        let events = events.lock().unwrap();
        assert_eq!(events.len(), 2);
        for (recorded, level, event, message) in [
            (&events[0], Level::INFO, "request_started", "accepted"),
            (&events[1], Level::ERROR, "request_failed", "rejected"),
        ] {
            assert_eq!(recorded.0, level);
            assert_eq!(recorded.1 .0.len(), 3);
            for (name, value) in [("logger", "api"), ("event", event), ("message", message)] {
                assert!(recorded.1 .0.iter().any(|field| field == &(name.into(), value.into())));
            }
        }
    }
}
