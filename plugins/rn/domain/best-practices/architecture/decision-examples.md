# Decision examples

This file holds examples for [the architecture best practice](best-practice.json) of the decisions
that a product of a kind commonly settles, each a place where developers who leave it open each go
their own way. No standard lists these decisions for every kind of product, so the examples show
how far down such a decision goes and where to find it. For a product of any kind, such as a batch
job, a command-line tool, or a web app, research the decisions that its kind settles in widely
accepted guides and real examples, as these rows do. The rows aren't a list to pick from: an
architecture holds only the decisions that its product's purpose needs.

Each row gives the decision by its common name, a few common options, and the source that shows the
decision and its options.

## Web frontend

| Decision | Options | Source |
|---|---|---|
| Authentication and authorization | The token in a cookie with `HttpOnly`, in `localStorage` or `sessionStorage`, or in the app's state alone, which a refresh loses. Access by role (RBAC) or by permission (PBAC). | [Security](https://github.com/alan2207/bulletproof-react/blob/master/docs/security.md) in Bulletproof React |
| State management | Component state; app state in context, Redux, or Zustand; server cache state in React Query, SWR, or RTK Query; form state; URL state. | [State management](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md) in Bulletproof React |
| API layer | One preconfigured instance of the API client for the whole app. Each request declared with a fetcher and a hook built on it. | [API layer](https://github.com/alan2207/bulletproof-react/blob/master/docs/api-layer.md) in Bulletproof React |
| Error handling | An interceptor of the API client that shows a notification, logs out, or refreshes the token. Error boundaries in several areas, not one for the whole app. Error tracking in production, such as Sentry. | [Error handling](https://github.com/alan2207/bulletproof-react/blob/master/docs/error-handling.md) in Bulletproof React |
| Accessibility | The WAI-ARIA Authoring Practices pattern for each widget, with the key bindings of similar widgets. Focus inside a composite widget by a roving `tabindex` or by `aria-activedescendant`. | [Keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) in ARIA Authoring Practices Guide |
| Rendering strategy | Client-side rendering; server-side rendering, with or without hydration; static rendering at build time. | [Rendering on the web](https://web.dev/articles/rendering-on-the-web) in web.dev |
| Project structure | Feature folders, with imports one way, from shared code to features to the app, held by ESLint. Layers and slices of Feature-Sliced Design. | [Project structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) in Bulletproof React, [Feature-Sliced Design](https://feature-sliced.design/docs/get-started/overview) |
| Component architecture | Atomic design: atoms, molecules, organisms, templates, and pages. A library of the shared components, with each other component next to where it's used. | [Atomic design methodology](https://atomicdesign.bradfrost.com/chapter-2/) by Brad Frost, and [Components and styling](https://github.com/alan2207/bulletproof-react/blob/master/docs/components-and-styling.md) in Bulletproof React |
| Styling | Tailwind, CSS Modules, vanilla-extract, Panda CSS, styled-components, or Emotion. A component library fully styled, such as MUI or Mantine; headless, such as Radix UI; or copied into the code, such as shadcn/ui. | [Components and styling](https://github.com/alan2207/bulletproof-react/blob/master/docs/components-and-styling.md) in Bulletproof React |
| Form handling | A form library, such as React Hook Form or Formik, with a validation library, such as Zod. React's own controlled or uncontrolled inputs. | [State management](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md) in Bulletproof React |
| Internationalization (i18n) | Designed in from the start. Added later, which can take awkward and expensive re-engineering. | [Localization vs. internationalization](https://www.w3.org/International/questions/qa-i18n) by the W3C |
| Routing | What the URL holds: a resource in a URL parameter, such as `/app/${dynamicParam}`, or a view's state in a query parameter, such as `/app?dynamicParam=1`. | [State management](https://github.com/alan2207/bulletproof-react/blob/master/docs/state-management.md) in Bulletproof React |
| Testing strategy | Mostly integration tests; unit tests for shared components and functions; end-to-end tests with Playwright; the API mocked with MSW. | [Testing](https://github.com/alan2207/bulletproof-react/blob/master/docs/testing.md) in Bulletproof React |
| Performance budget | Quantity-based metrics, such as the size of each asset; milestone timings; rule-based scores, such as Lighthouse's. | [Performance budgets 101](https://web.dev/articles/performance-budgets-101) in web.dev |
| Browser support | The `defaults` query; a query on the product's own usage statistics; one config, such as `.browserslistrc`, that every tool reads. | [Browserslist](https://github.com/browserslist/browserslist) |
| Linting and formatting | ESLint and Prettier; TypeScript; checks before each commit, with Husky. | [Project standards](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-standards.md) in Bulletproof React |
| Naming conventions | Named exports alone, never default exports. File and folder names in kebab-case, held by ESLint. Absolute imports. | [Google TypeScript style guide](https://google.github.io/styleguide/tsguide.html), [Project standards](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-standards.md) in Bulletproof React |

## Web API

| Decision | Options | Source |
|---|---|---|
| Authorization | A check in each endpoint that the caller may act on the object that it names. Random and unpredictable IDs, such as GUIDs, for records. | [Broken object level authorization](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/) in OWASP API Security |
| Authentication | JSON Web Tokens, with a denylist for tokens revoked before they expire. API keys. | [REST security cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) in OWASP |
| Transaction management | Declarative, with `@Transactional`; programmatic. | [Declarative transaction management](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative.html) in Spring |
| Database migrations | Regular migrations, each in a transaction; post-deployment migrations; batched background migrations for large data. | [Migration style guide](https://docs.gitlab.com/development/migration_style_guide/) in GitLab |
| Idempotency | An idempotency key that the client sends with each request. A secondary key that makes a POST idempotent. | [Zalando RESTful API guidelines](https://opensource.zalando.com/restful-api-guidelines/) |
| Concurrency control | An `etag` that the client sends back on an update, which fails where the resource changed since; a strong or a weak etag. | [Resource freshness validation](https://google.aip.dev/154) in AIP-154 |
| Input validation | An allowlist rather than a denylist. Syntax and semantics both validated. Input parsed safely, then validated. | [Input validation cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) in OWASP |
| API versioning | No versions, as each change stays compatible; media type versioning; URL versioning. | [Zalando RESTful API guidelines](https://opensource.zalando.com/restful-api-guidelines/) |
| Error responses | Problem Details, in JSON; a format of the API's own. | [Problem details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457.html) in RFC 9457 |
| Date, time, and money formats | Dates and times in the formats of RFC 3339. Money as an amount with its currency. | [Zalando RESTful API guidelines](https://opensource.zalando.com/restful-api-guidelines/) |
| Resource identifiers | A resource name as a path. A system-assigned UUID4 in a `uid` field. | [Standard fields](https://google.aip.dev/148) in AIP-148 |
| Naming conventions | Fields and query parameters in snake_case or camelCase; path segments in kebab-case; resource names plural. | [Zalando RESTful API guidelines](https://opensource.zalando.com/restful-api-guidelines/) |
| Pagination | Cursor-based; offset-based. | [Zalando RESTful API guidelines](https://opensource.zalando.com/restful-api-guidelines/) |
| Partial updates | PATCH with a field mask; PUT, which replaces the whole resource. | [AIP-134](https://google.aip.dev/134), on the standard update method |
| Deletion | Soft delete, with undelete, expunge, and a purge time; hard delete. | [Soft delete](https://google.aip.dev/164) in AIP-164 |
| Response format | JSON:API's documents, with `data`, `errors`, and `meta` at the top level; a format of the API's own. | [The JSON:API format](https://jsonapi.org/format/) |
| Filtering and sorting | A `filter` string in a small expression language. A family of `filter` query parameters, such as `filter[x]`, with a `sort` parameter of fields, such as `sort=age`. `filter` and `orderby` query parameters, with sorting seldom offered, as it sorts the whole collection. | [Filtering](https://google.aip.dev/160) in AIP-160, [The JSON:API format](https://jsonapi.org/format/), [Microsoft Azure REST API guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md) |
| API contract | Design-first, with the OpenAPI description written before the code; code-first, with the description made from the code. Either way, one source of truth. | [Best practices](https://learn.openapis.org/best-practices.html) in OpenAPI |
| Layered architecture | Layers, such as the user interface, the business logic, and the data access; Clean architecture, also called hexagonal, ports and adapters, or onion. | [Microsoft's guide to common web app architectures](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures) |
| Data access | Active Record, an object that wraps a row and holds its database access. Data Mapper, a layer that keeps the objects and the database apart, such as an ORM session as the unit of work. Table Data Gateway, an object for each table that holds its SQL. | [Catalog of patterns](https://martinfowler.com/eaaCatalog/) by Martin Fowler, [Session basics](https://docs.sqlalchemy.org/en/20/orm/session_basics.html) in SQLAlchemy |
| Configuration and secrets | Environment variables; config files kept out of version control. | [Config](https://12factor.net/config) in The twelve-factor app |
| Logging and tracing | Logs as an event stream to stdout, routed by the environment, not files that the app manages. Structured logs, with a consistent schema, each record with its request's trace ID and span ID. The `traceparent` and `tracestate` headers of W3C Trace Context, carried across services. | [Logs](https://12factor.net/logs) in The twelve-factor app, [Logs](https://opentelemetry.io/docs/concepts/signals/logs/) in OpenTelemetry, [Trace Context](https://www.w3.org/TR/trace-context/) by the W3C |
| Long-running operations | An operation resource that the client polls. A status monitor whose URL the response gives in an `operation-location` header. The work done within the request, where it nearly always takes under a second. | [Long-running operations](https://google.aip.dev/151) in AIP-151, [Microsoft Azure REST API guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md) |
| Testing strategy | Integration tests against the same database as production, or against an in-memory database; contract tests between a consumer and its provider. | [The practical test pyramid](https://martinfowler.com/articles/practical-test-pyramid.html) by Martin Fowler |
