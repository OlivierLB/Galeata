//! Language-independent application failures. Translation happens at the UI boundary.
use serde::Serialize;
use serde_json::{json, Value};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::{collections::HashMap, fmt, sync::OnceLock};
const LOCALES: [&str; 5] = ["en", "fr", "es", "pt-BR", "de"];
static NATIVE_LOCALE: AtomicUsize = AtomicUsize::new(0);
pub fn set_native_locale(locale: &str) {
    NATIVE_LOCALE.store(
        LOCALES
            .iter()
            .position(|value| *value == locale)
            .unwrap_or(0),
        Ordering::Relaxed,
    );
}
fn catalogue() -> &'static HashMap<String, Value> {
    static MESSAGES: OnceLock<HashMap<String, Value>> = OnceLock::new();
    MESSAGES.get_or_init(|| {
        serde_json::from_str(include_str!("../../src/i18n/errors.json"))
            .expect("application message catalogue must be valid")
    })
}
pub fn native_text(code: &str) -> String {
    native_text_for(code, LOCALES[NATIVE_LOCALE.load(Ordering::Relaxed)])
}
fn native_text_for(code: &str, locale: &str) -> String {
    catalogue()
        .get(code)
        .and_then(|item| item[locale].as_str().or_else(|| item["en"].as_str()))
        .unwrap_or("The operation failed.")
        .into()
}

#[derive(Clone, Debug, Serialize)]
pub struct AppError {
    pub code: String,
    pub domain: String,
    pub key: String,
    pub params: Value,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub details: Option<String>,
}

impl AppError {
    pub fn message(code: &str, params: Value) -> Box<Self> {
        let messages = catalogue();
        let item = messages.get(code);
        let key = item
            .and_then(|v| v["key"].as_str())
            .unwrap_or("operationFailed");
        let domain = item.and_then(|v| v["domain"].as_str()).unwrap_or("general");
        let mut message = item
            .and_then(|v| v["en"].as_str())
            .unwrap_or("The operation failed.")
            .to_owned();
        if let Some(values) = params.as_object() {
            for (name, value) in values {
                let value = value
                    .as_str()
                    .map(str::to_owned)
                    .unwrap_or_else(|| value.to_string());
                message = message.replace(&format!("{{{name}}}"), &value);
            }
        }
        Box::new(Self {
            code: item.and_then(|v| v["code"].as_str()).unwrap_or(code).into(),
            domain: domain.into(),
            key: key.into(),
            params,
            message,
            details: None,
        })
    }
    /// The MCP contract remains a plain English string, including existing machine codes.
    pub fn as_str(&self) -> &str {
        &self.message
    }
    pub fn contains(&self, pattern: &str) -> bool {
        self.message.contains(pattern)
            || self.code.contains(pattern)
            || self.details.as_ref().is_some_and(|s| s.contains(pattern))
    }
    pub fn starts_with(&self, pattern: &str) -> bool {
        self.code.starts_with(pattern) || self.message.starts_with(pattern)
    }
}
impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        if let Some(details) = &self.details {
            write!(f, "{}: {details}", self.message)
        } else if self.message.starts_with(&format!("{}:", self.code)) {
            f.write_str(&self.message)
        } else {
            write!(f, "{}: {}", self.code, self.message)
        }
    }
}
impl std::error::Error for AppError {}
impl std::ops::Deref for AppError {
    type Target = str;
    fn deref(&self) -> &str {
        &self.message
    }
}
impl From<String> for AppError {
    fn from(details: String) -> Self {
        Self {
            code: "EXTERNAL_ERROR".into(),
            domain: "general".into(),
            key: "operationFailed".into(),
            params: json!({}),
            message: "The operation failed.".into(),
            details: Some(details),
        }
    }
}
impl From<&str> for AppError {
    fn from(value: &str) -> Self {
        value.to_owned().into()
    }
}
impl From<String> for Box<AppError> {
    fn from(value: String) -> Self {
        Box::new(AppError::from(value))
    }
}
impl From<&str> for Box<AppError> {
    fn from(value: &str) -> Self {
        Box::new(AppError::from(value))
    }
}

/// Plain agent/user content stays plain; application events keep their translation reference.
pub struct StoredMessage {
    pub text: String,
    pub reference: Option<Value>,
}
impl StoredMessage {
    pub fn localized(code: &str, params: Value) -> Self {
        let message = *AppError::message(code, params);
        let reference = json!({"domain":message.domain,"key":message.key,"params":message.params,"fallback":message.message});
        Self {
            text: message.message,
            reference: Some(reference),
        }
    }
}
impl From<&str> for StoredMessage {
    fn from(text: &str) -> Self {
        Self {
            text: text.into(),
            reference: None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn native_messages_cover_all_locales_and_fall_back_to_english() {
        for (code, item) in catalogue() {
            for locale in LOCALES {
                assert!(
                    item[locale].as_str().is_some_and(|text| !text.is_empty()),
                    "{code}.{locale}"
                );
                assert_eq!(
                    native_text_for(code, locale),
                    item[locale].as_str().unwrap()
                );
            }
            assert_eq!(
                native_text_for(code, "unknown"),
                item["en"].as_str().unwrap()
            );
        }
    }
    #[test]
    fn structured_errors_keep_codes_parameters_and_english_mcp_text() {
        let error = AppError::message("REVISION_CONFLICT", json!({"current":7}));
        assert_eq!(error.code, "REVISION_CONFLICT");
        assert_eq!(error.params["current"], 7);
        assert!(error.to_string().starts_with("REVISION_CONFLICT:"));
        assert!(error.message.contains("revision 7"));
        assert!(serde_json::to_value(&error).unwrap()["key"].is_string());
        let workspace = AppError::message("WORKSPACE_CHANGED_132", json!({}));
        assert_eq!(workspace.code, "WORKSPACE_CHANGED");
    }
}
