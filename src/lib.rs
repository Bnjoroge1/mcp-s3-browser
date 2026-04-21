use serde_json::Value;
use zed_extension_api::{
    self as zed, settings::ContextServerSettings, ContextServerConfiguration, ContextServerId,
    Project,
};

struct S3BrowserExtension;

impl S3BrowserExtension {
    fn settings_for_project(
        project: &Project,
        context_server_id: &ContextServerId,
    ) -> Result<Value, String> {
        let settings = ContextServerSettings::for_project(context_server_id.as_ref(), project)
            .map_err(|err| format!("failed to load context server settings: {err}"))?;
        Ok(settings.settings.unwrap_or(Value::Null))
    }
}

impl zed::Extension for S3BrowserExtension {
    fn new() -> Self {
        Self
    }

    fn context_server_command(
        &mut self,
        context_server_id: &ContextServerId,
        project: &Project,
    ) -> Result<zed::Command, String> {
        let settings = Self::settings_for_project(project, context_server_id)?;
        let node = zed::node_binary_path()?;
        let env = vec![("ZED_S3_BROWSER_SETTINGS".to_string(), settings.to_string())];

        Ok(zed::Command {
            command: node,
            args: vec!["server/dist/index.mjs".to_string()],
            env,
        })
    }

    fn context_server_configuration(
        &mut self,
        _context_server_id: &ContextServerId,
        _project: &Project,
    ) -> Result<Option<ContextServerConfiguration>, String> {
        Ok(None)
    }
}

zed::register_extension!(S3BrowserExtension);
