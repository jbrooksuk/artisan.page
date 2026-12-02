use laravel::axum::{
    Json,
    extract::OriginalUri,
    http::{HeaderMap, HeaderValue, StatusCode},
    response::{IntoResponse, Response},
};
use laravel::{
    inertia::{self, props},
    prelude::*,
};
use serde_json::{Value, json};

use crate::catalog::{CATALOG, name};

pub fn web(route: &mut Router) {
    route.get("/", page);
    for version in &CATALOG.laravel {
        route.get(&format!("/{version}"), page);
        route.get(&format!("/{version}.md"), page);
        route.get(&format!("/{version}/{{command}}"), page);
    }
    route.fallback(async || laravel::abort(404));
}

pub fn assets(route: &mut Router) {
    route.get("/sitemap.xml", generated);
    route.get("/robots.txt", generated);
    route.get("/.well-known/api-catalog", discovery);
    route.get("/og/{*image}", generated);
}

pub fn api(route: &mut Router) {
    route.get("/__sitemap__/urls", async || {
        generated_file("sitemap-urls.json", "application/json").await
    });
    route.get("/versions", async || Json(&CATALOG.laravel));
    route.get("/packages", async || Json(package_names(&CATALOG.packages)));
    route.get("/{version}", api_version);
    route.get("/{version}/packages", api_packages);
    route.get("/{version}/{vendor}/{package}", api_package);
}

async fn page(OriginalUri(uri): OriginalUri, headers: HeaderMap) -> Response {
    let path = uri.path().trim_end_matches('/');
    let explicit_markdown = path.ends_with(".md");
    let path = path.strip_suffix(".md").unwrap_or(path);
    let (version, command_slug) = path
        .trim_start_matches('/')
        .split_once('/')
        .unwrap_or((path.trim_start_matches('/'), ""));
    let is_home = path.is_empty();
    let version: &str = if is_home {
        &CATALOG.laravel[0]
    } else {
        version
    };
    let Some(commands) = CATALOG.commands.get(version) else {
        return laravel::abort(404).into_response();
    };
    let command = commands
        .iter()
        .find(|command| name(command).replacen(':', "", 1) == command_slug);
    if !command_slug.is_empty() && command.is_none() {
        return laravel::abort(404).into_response();
    }

    let inertia_request = headers.contains_key("x-inertia");
    let relative = if is_home {
        "index"
    } else {
        path.trim_start_matches('/')
    };
    let mut response = if explicit_markdown || (!inertia_request && prefers_markdown(&headers)) {
        let mode = if explicit_markdown {
            "markdown"
        } else {
            "negotiated"
        };
        generated_file(
            &format!("{mode}/{relative}.md"),
            "text/markdown; charset=utf-8",
        )
        .await
    } else if !inertia_request
        && uri.query().is_none()
        && let Ok(body) = tokio::fs::read(generated_path(&format!("html/{relative}.html"))).await
    {
        ([("content-type", "text/html; charset=utf-8")], body).into_response()
    } else {
        let rendered = if let Some(command) = command {
            laravel::head::merge(
                laravel::head::Head::new()
                    .exact_title(format!("php artisan {} — Laravel {version}", name(command))),
            );
            let links: Vec<_> = commands
                .iter()
                .map(|item| json!({ "name": item["name"], "description": item["description"] }))
                .collect();
            inertia::render("Command", props! { version, commands => links, command })
        } else {
            laravel::head::merge(laravel::head::Head::new().exact_title(format!(
                "Laravel v{version} - The Laravel Artisan Cheatsheet"
            )));
            inertia::render("Browse", props! { version, commands, home => is_home })
        };
        laravel::http::IntoResponse::into_response(rendered).into_http()
    };
    if is_home {
        response.headers_mut().insert("link", HeaderValue::from_static("</.well-known/api-catalog>; rel=\"api-catalog\"; type=\"application/linkset+json\", </llms.txt>; rel=\"service-doc\"; type=\"text/plain\""));
    }
    response
}

async fn generated(OriginalUri(uri): OriginalUri) -> Response {
    let path = uri.path().trim_start_matches('/');
    let (file, content_type) = match path {
        "sitemap.xml" => (path, "application/xml; charset=utf-8"),
        "robots.txt" => (path, "text/plain; charset=utf-8"),
        _ if path.starts_with("og/")
            && path.ends_with(".png")
            && path
                .bytes()
                .all(|c| c.is_ascii_alphanumeric() || b"/.-_".contains(&c))
            && !path.split('/').any(|part| part == "..") =>
        {
            (path, "image/png")
        }
        _ => return laravel::abort(404).into_response(),
    };
    generated_file(file, content_type).await
}

async fn discovery() -> Response {
    (
        [("content-type", "application/linkset+json")],
        include_str!("../public/.well-known/api-catalog"),
    )
        .into_response()
}

async fn generated_file(file: &str, content_type: &'static str) -> Response {
    match tokio::fs::read(generated_path(file)).await {
        Ok(body) => {
            let tokens = content_type.starts_with("text/markdown").then(|| {
                String::from_utf8_lossy(&body)
                    .encode_utf16()
                    .count()
                    .div_ceil(4)
            });
            let mut response = ([("content-type", content_type)], body).into_response();
            if let Some(tokens) = tokens {
                response
                    .headers_mut()
                    .insert("x-markdown-tokens", tokens.into());
            } else if content_type == "image/png" {
                response.headers_mut().insert(
                    "cache-control",
                    HeaderValue::from_static("public, max-age=86400, s-maxage=86400, immutable"),
                );
            }
            response
        }
        Err(_) => laravel::abort(404).into_response(),
    }
}

fn generated_path(file: &str) -> std::path::PathBuf {
    let directory =
        std::env::var_os("ARTISAN_GENERATED_DIR").unwrap_or_else(|| "storage/generated".into());
    std::path::PathBuf::from(directory).join(file)
}

fn prefers_markdown(headers: &HeaderMap) -> bool {
    let mut markdown: f32 = -1.0;
    let mut html: f32 = -1.0;
    for entry in headers
        .get_all("accept")
        .iter()
        .filter_map(|value| value.to_str().ok())
        .flat_map(|value| value.split(','))
    {
        let mut parts = entry.split(';').map(str::trim);
        let kind = parts.next().unwrap_or_default().to_ascii_lowercase();
        let q = parts
            .find_map(|part| part.strip_prefix("q="))
            .and_then(|q| q.parse::<f32>().ok())
            .filter(|q| q.is_finite())
            .unwrap_or(1.0);
        match kind.as_str() {
            "text/markdown" => markdown = markdown.max(q),
            "text/html" | "application/xhtml+xml" => html = html.max(q),
            _ => (),
        }
    }
    markdown > 0.0 && markdown >= html
}

async fn api_version(Params(version): Params<String>) -> Response {
    match version_data(&version) {
        Ok((_, commands)) => Json(commands).into_response(),
        Err(message) => api_not_found(message),
    }
}

async fn api_packages(Params(version): Params<String>) -> Response {
    match version_data(&version) {
        Ok((version, _)) => match CATALOG.configuration.get(version) {
            Some(packages) => Json(package_names(packages)).into_response(),
            None => api_not_found(format!("No package configuration for {version}")),
        },
        Err(message) => api_not_found(message),
    }
}

async fn api_package(
    Params((version, vendor, package)): Params<(String, String, String)>,
) -> Response {
    let (version, commands) = match version_data(&version) {
        Ok(result) => result,
        Err(message) => return api_not_found(message),
    };
    let full_name = format!("{vendor}/{package}");
    if !CATALOG
        .configuration
        .get(version)
        .is_some_and(|packages| packages.contains(&full_name))
    {
        return api_not_found(format!(
            "Package {full_name} is not available for {version}"
        ));
    }
    let prefix = format!("{package}:");
    Json(
        commands
            .iter()
            .filter(|command| name(command).starts_with(&prefix))
            .collect::<Vec<_>>(),
    )
    .into_response()
}

fn version_data(version: &str) -> Result<(&str, &[Value]), String> {
    let version = if version == "latest" {
        &CATALOG.laravel[0]
    } else {
        version
    };
    CATALOG
        .commands
        .get(version)
        .map(|commands| (version, commands.as_slice()))
        .ok_or_else(|| {
            format!(
                "Version does not exist. Versions available: {}",
                CATALOG.laravel.join(", ")
            )
        })
}

fn package_names(packages: &[String]) -> Vec<&str> {
    packages
        .iter()
        .map(|package| package.split(':').next().unwrap())
        .collect()
}

fn api_not_found(message: String) -> Response {
    (
        StatusCode::NOT_FOUND,
        Json(json!({ "statusCode": 404, "statusMessage": message, "message": message })),
    )
        .into_response()
}
