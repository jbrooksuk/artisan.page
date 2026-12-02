use laravel::axum::http::HeaderValue;
use laravel::http::{Middleware, Next, Request, Response};
use laravel::{Application, inertia};

mod catalog;
mod routes;

struct Inertia;

impl inertia::Middleware for Inertia {
    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}

struct PageVariants;

impl Middleware for PageVariants {
    async fn handle(&self, request: Request, next: Next) -> laravel::Result<Response> {
        let mut response = next.run(request).await;
        response.headers_mut().insert(
            "cache-control",
            HeaderValue::from_static("private, no-store"),
        );
        response
            .headers_mut()
            .insert("vary", HeaderValue::from_static("Accept, X-Inertia"));
        Ok(response)
    }
}

fn main() -> std::process::ExitCode {
    Application::configure()
        .with_head(|head, _| {
            head.error(
                404,
                laravel::head::Head::new().exact_title("Command not found | artisan.page"),
            );
        })
        .with_routing(|routing, _| {
            routing
                .web(routes::web)
                .api(routes::api)
                .routes(routes::assets);
        })
        .with_middleware(|middleware, _| {
            middleware.web(|web| {
                web.append(PageVariants)
                    .append(inertia::middleware(Inertia));
            });
        })
        .run()
}
