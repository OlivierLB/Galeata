//! Temporary, bounded scroll-event diagnostics. Records only event metadata.
use std::sync::atomic::{AtomicU8, Ordering};

#[derive(Default)]
struct ProbeBudget {
    counts: [AtomicU8; 8],
}
impl ProbeBudget {
    fn take(&self, kind: &str) -> bool {
        let (index, limit) = match kind {
            "startup" | "dom-ready" => (0, 8),
            "gtk-scroll" => (1, 24),
            "gtk-window-scroll" => (2, 24),
            "dom-wheel" => (3, 24),
            "gtk-click" => (4, 4),
            "gtk-window-click" => (5, 4),
            "dom-click" => (6, 4),
            "dom-scroll" => (7, 8),
            _ => return false,
        };
        self.counts[index]
            .try_update(Ordering::Relaxed, Ordering::Relaxed, |count| {
                (count < limit).then_some(count + 1)
            })
            .is_ok()
    }
}
// Independent quotas reserve delayed DOM samples even during a native event burst.
// Their sum caps the process at 100 local records.
static BUDGET: ProbeBudget = ProbeBudget {
    counts: [const { AtomicU8::new(0) }; 8],
};
pub fn record(kind: &str, detail: &str) {
    if BUDGET.take(kind) {
        crate::diagnostics::record_detail("scroll.probe", kind, detail);
    }
}

#[allow(clippy::too_many_arguments)]
pub fn from_frontend(
    kind: &str,
    target: &str,
    hit: &str,
    prevented: bool,
    dx: f64,
    dy: f64,
    before: f64,
    after: f64,
) {
    if !valid_frontend(kind, target, hit, dx, dy, before, after) {
        return;
    }
    let detail = format!(
        "target={target},hit={hit},prevented={prevented},dx={},dy={},before={},after={}",
        clamp(dx),
        clamp(dy),
        clamp(before),
        clamp(after)
    );
    record(kind, &detail);
}

fn valid_frontend(
    kind: &str,
    target: &str,
    hit: &str,
    dx: f64,
    dy: f64,
    before: f64,
    after: f64,
) -> bool {
    let kind = match kind {
        "dom-ready" | "dom-wheel" | "dom-click" | "dom-scroll" | "dom-ready-error" => kind,
        _ => return false,
    };
    let target = match target {
        "chat-scroll" | "plan-scroll" | "workspace-layout" | "app-shell" | "splitter" | "other" => {
            target
        }
        _ => return false,
    };
    let hit = match hit {
        "chat-scroll" | "plan-scroll" | "workspace-layout" | "app-shell" | "splitter" | "other" => {
            hit
        }
        _ => return false,
    };
    let _ = (kind, target, hit);
    [dx, dy, before, after]
        .iter()
        .all(|number| number.is_finite())
}

fn clamp(value: f64) -> i32 {
    value.clamp(-100_000.0, 100_000.0).round() as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn native_bursts_preserve_delayed_dom_samples() {
        let budget = ProbeBudget::default();
        for _ in 0..100 {
            budget.take("gtk-scroll");
            budget.take("gtk-window-scroll");
        }
        assert_eq!((0..100).filter(|_| budget.take("dom-wheel")).count(), 24);
        assert!(budget.take("dom-click"));
        assert!(!budget.take("unknown"));
    }

    #[test]
    fn frontend_probe_accepts_only_known_targets_and_finite_values() {
        assert!(valid_frontend(
            "dom-wheel",
            "chat-scroll",
            "other",
            0.0,
            1.0,
            10.0,
            11.0
        ));
        assert!(!valid_frontend(
            "dom-wheel",
            "private-user-text",
            "other",
            0.0,
            1.0,
            10.0,
            11.0
        ));
        assert!(!valid_frontend(
            "dom-wheel",
            "chat-scroll",
            "other",
            f64::NAN,
            1.0,
            10.0,
            11.0
        ));
    }
}
