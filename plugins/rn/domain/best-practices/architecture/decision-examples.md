# Decision examples

This file holds examples for [the architecture best practice](best-practice.json) of the decisions
that a product of a kind commonly settles for the whole of it, each a place where developers who
leave it open each go their own way. No standard lists these decisions for every kind of product,
so the examples show how far down such a decision goes and where to find it. For a product of any
kind, such as a batch job, a command-line tool, or a web app, research the decisions that its kind
settles in widely accepted guides and real examples, as these rows do. The rows aren't a list to
pick from: an architecture strategy holds only the decisions that its user stories need. The code
and its tests hold what one part decides for itself and what the product shows its users, such as
the form of an API's dates, so neither has a row here.

Each row gives the decision by its common name, a few common options to weigh, and the source that
shows the decision and its options.

## Web frontend

| Decision | Options | Source |
|---|---|---|
| Authentication and authorization | The token in a cookie with `HttpOnly`, in `localStorage` or `sessionStorage`, or in the app's state alone, which a refresh loses. Access by role (RBAC) or by permission (PBAC). | [Security](https://github.com/alan2207/bulletproof-react/blob/master/docs/security.md) in Bulletproof React |
| State management | Component state; app state in context, Redux, or Zustand; server cache state in React Query, SWR, or RTK Query; form state; URL state. | [State management](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md) in Bulletproof React |
| API layer | One preconfigured instance of the API client for the whole app. Each request declared with a fetcher and a hook built on it. | [API layer](https://github.com/alan2207/bulletproof-react/blob/master/docs/api-layer.md) in Bulletproof React |
| Error handling | An interceptor of the API client that shows a notification, logs out, or refreshes the token. Error boundaries in several areas, not one for the whole app. Error tracking in production, such as Sentry. | [Error handling](https://github.com/alan2207/bulletproof-react/blob/master/docs/error-handling.md) in Bulletproof React |
| Rendering strategy | Client-side rendering; server-side rendering, with or without hydration; static rendering at build time. | [Rendering on the web](https://web.dev/articles/rendering-on-the-web) in web.dev |
| Project structure | Feature folders, with imports one way, from shared code to features to the app, held by ESLint. Layers and slices of Feature-Sliced Design. | [Project structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) in Bulletproof React, [Feature-Sliced Design](https://feature-sliced.design/docs/get-started/overview) |
| Component architecture | Atomic design: atoms, molecules, organisms, templates, and pages. A library of the shared components, with each other component next to where it's used. | [Atomic design methodology](https://atomicdesign.bradfrost.com/chapter-2/) by Brad Frost, and [Components and styling](https://github.com/alan2207/bulletproof-react/blob/master/docs/components-and-styling.md) in Bulletproof React |
| Styling | Tailwind, CSS Modules, vanilla-extract, Panda CSS, styled-components, or Emotion. A component library fully styled, such as MUI or Mantine; headless, such as Radix UI; or copied into the code, such as shadcn/ui. | [Components and styling](https://github.com/alan2207/bulletproof-react/blob/master/docs/components-and-styling.md) in Bulletproof React |
| Internationalization (i18n) | Designed in from the start. Added later, which can take awkward and expensive re-engineering. | [Localization vs. internationalization](https://www.w3.org/International/questions/qa-i18n) by the W3C |

## Web API

| Decision | Options | Source |
|---|---|---|
| Authorization | Access by role (RBAC), by attribute (ABAC), or by relationship (ReBAC). One check in middleware or a filter, which every request passes. | [Authorization cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) in OWASP |
| Authentication | JSON Web Tokens, with a denylist for tokens revoked before they expire. API keys. | [REST security cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) in OWASP |
| Transaction management | Declarative, with `@Transactional`; programmatic. | [Declarative transaction management](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative.html) in Spring |
| Database migrations | Regular migrations, each in a transaction; post-deployment migrations; batched background migrations for large data. | [Migration style guide](https://docs.gitlab.com/development/migration_style_guide/) in GitLab |
| API versioning | No versions, as each change stays compatible; media type versioning; URL versioning. | [Zalando RESTful API guidelines](https://opensource.zalando.com/restful-api-guidelines/) |
| API contract | Design-first, with the OpenAPI description written before the code; code-first, with the description made from the code. Either way, one source of truth. | [Best practices](https://learn.openapis.org/best-practices.html) in OpenAPI |
| Layered architecture | Layers, such as the user interface, the business logic, and the data access; Clean architecture, also called hexagonal, ports and adapters, or onion. | [Microsoft's guide to common web app architectures](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures) |
| Data access | Active Record, an object that wraps a row and holds its database access. Data Mapper, a layer that keeps the objects and the database apart, such as an ORM session as the unit of work. Table Data Gateway, an object for each table that holds its SQL. | [Catalog of patterns](https://martinfowler.com/eaaCatalog/) by Martin Fowler, [Session basics](https://docs.sqlalchemy.org/en/20/orm/session_basics.html) in SQLAlchemy |
| Configuration and secrets | Environment variables; config files kept out of version control. | [Config](https://12factor.net/config) in The twelve-factor app |
| Logging and tracing | Logs as an event stream to stdout, routed by the environment, not files that the app manages. Structured logs, with a consistent schema, each record with its request's trace ID and span ID. The `traceparent` and `tracestate` headers of W3C Trace Context, carried across services. | [Logs](https://12factor.net/logs) in The twelve-factor app, [Logs](https://opentelemetry.io/docs/concepts/signals/logs/) in OpenTelemetry, [Trace Context](https://www.w3.org/TR/trace-context/) by the W3C |
| Long-running operations | An operation resource that the client polls. A status monitor whose URL the response gives in an `operation-location` header. The work done within the request, where it nearly always takes under a second. | [Long-running operations](https://google.aip.dev/151) in AIP-151, [Microsoft Azure REST API guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md) |
