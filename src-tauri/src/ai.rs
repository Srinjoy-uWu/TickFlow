use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AIChatMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TimeBlock {
    pub title: String,
    pub start_time: String,
    pub end_time: String,
    pub category: String,
    pub priority: String,
    pub notes: Option<String>,
    pub list_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeneratedSchedule {
    pub date: String,
    pub summary: String,
    pub time_blocks: Vec<TimeBlock>,
    pub tips: Vec<String>,
}

pub async fn call_llm(
    provider: &str,
    api_key: &str,
    system_prompt: &str,
    messages: &[AIChatMessage],
) -> Result<String, String> {
    let client = reqwest::Client::new();

    match provider {
        "openai" => {
            let mut msgs = vec![json!({ "role": "system", "content": system_prompt })];
            for m in messages {
                msgs.push(json!({ "role": m.role, "content": m.content }));
            }
            let res = client
                .post("https://api.openai.com/v1/chat/completions")
                .bearer_auth(api_key)
                .json(&json!({
                    "model": "gpt-4o-mini",
                    "messages": msgs,
                    "temperature": 0.4
                }))
                .send()
                .await
                .map_err(|e| format!("OpenAI request failed: {e}"))?;

            if !res.status().is_success() {
                let status = res.status();
                let txt = res.text().await.unwrap_or_default();
                return Err(format!("OpenAI error {status}: {txt}"));
            }
            let body: Value = res.json().await.map_err(|e| e.to_string())?;
            body["choices"][0]["message"]["content"]
                .as_str()
                .map(|s| s.to_string())
                .ok_or_else(|| "Empty OpenAI response".to_string())
        }
        "claude" => {
            let msgs: Vec<Value> = messages
                .iter()
                .map(|m| json!({ "role": m.role, "content": m.content }))
                .collect();
            let res = client
                .post("https://api.anthropic.com/v1/messages")
                .header("x-api-key", api_key)
                .header("anthropic-version", "2023-06-01")
                .json(&json!({
                    "model": "claude-3-5-sonnet-latest",
                    "max_tokens": 2048,
                    "system": system_prompt,
                    "messages": msgs
                }))
                .send()
                .await
                .map_err(|e| format!("Claude request failed: {e}"))?;

            if !res.status().is_success() {
                let status = res.status();
                let txt = res.text().await.unwrap_or_default();
                return Err(format!("Claude error {status}: {txt}"));
            }
            let body: Value = res.json().await.map_err(|e| e.to_string())?;
            body["content"][0]["text"]
                .as_str()
                .map(|s| s.to_string())
                .ok_or_else(|| "Empty Claude response".to_string())
        }
        "gemini" => {
            let combined = messages
                .iter()
                .map(|m| format!("{}: {}", m.role, m.content))
                .collect::<Vec<_>>()
                .join("\n");
            let url = format!(
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
            );
            let res = client
                .post(url)
                .json(&json!({
                    "systemInstruction": { "parts": [{ "text": system_prompt }] },
                    "contents": [{ "role": "user", "parts": [{ "text": combined }] }]
                }))
                .send()
                .await
                .map_err(|e| format!("Gemini request failed: {e}"))?;

            if !res.status().is_success() {
                let status = res.status();
                let txt = res.text().await.unwrap_or_default();
                return Err(format!("Gemini error {status}: {txt}"));
            }
            let body: Value = res.json().await.map_err(|e| e.to_string())?;
            body["candidates"][0]["content"]["parts"][0]["text"]
                .as_str()
                .map(|s| s.to_string())
                .ok_or_else(|| "Empty Gemini response".to_string())
        }
        other => Err(format!("Unsupported LLM provider: {other}")),
    }
}

pub fn extract_json_block(raw: &str) -> String {
    let trimmed = raw.trim();
    if let Some(start) = trimmed.find('{') {
        if let Some(end) = trimmed.rfind('}') {
            if end >= start {
                return trimmed[start..=end].to_string();
            }
        }
    }
    trimmed.to_string()
}
