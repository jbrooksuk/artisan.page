use std::{collections::HashMap, sync::LazyLock};

use serde::Deserialize;
use serde_json::Value;

#[derive(Deserialize)]
pub struct Catalog {
    pub laravel: Vec<String>,
    pub packages: Vec<String>,
    pub configuration: HashMap<String, Vec<String>>,
    #[serde(skip)]
    pub commands: HashMap<String, Vec<Value>>,
}

pub static CATALOG: LazyLock<Catalog> = LazyLock::new(|| {
    let mut catalog: Catalog = serde_json::from_str(include_str!("../manifest.json")).unwrap();
    for version in &catalog.laravel {
        let data =
            std::fs::read_to_string(format!("assets/{version}.json")).unwrap_or_else(|error| {
                panic!("could not read the Laravel {version} catalog: {error}")
            });
        catalog
            .commands
            .insert(version.clone(), serde_json::from_str(&data).unwrap());
    }
    catalog
});

pub fn name(command: &Value) -> &str {
    command["name"].as_str().expect("command name")
}
