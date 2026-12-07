# NilePantry platform: architecture notes (planned design, November 2026)

From: Mariam Fathy - Head of Engineering, NilePantry

These notes describe how we plan to run the new order platform. Use them to draw your landscape diagram. Nothing here is live yet.

## Our 4 dark stores

| Store id | Area         | Governorate | Opening hours |
|----------|--------------|-------------|---------------|
| NSR      | Nasr City    | Cairo       | 08:00 - 24:00 |
| MAA      | Maadi        | Cairo       | 08:00 - 24:00 |
| DOK      | Dokki        | Giza        | 08:00 - 24:00 |
| OCT      | 6th of October City | Giza | 09:00 - 23:00 |

## Components and hostnames

The hostnames use the reserved `.example` domain, so they do not resolve. Use them in your diagram only. For real measurements, use the stand-ins at the end of this file.

| # | Component | Hostname or address | Talks to | Protocol and port | Notes |
|---|-----------|---------------------|----------|-------------------|-------|
| 1 | Customer device | Phone browser on mobile data or home Wi-Fi, or a laptop | DNS resolver, CDN, load balancer | - | Most customers use phones. |
| 2 | DNS resolver | The customer's ISP resolver, or a public one such as 1.1.1.1 or 8.8.8.8 | Authoritative DNS | DNS over UDP 53 | Caches answers for the record's TTL. |
| 3 | Authoritative DNS | ns1.dns-provider.example (for nilepantry.example) | - | DNS over UDP 53 | Our records `www` and `api` have a TTL of 300 seconds. |
| 4 | CDN edge | www.nilepantry.example | Origin storage | HTTPS over TCP 443 | Serves the static storefront and the order-status page (HTML, CSS, images). Holds its own TLS certificate. |
| 5 | Load balancer | api.nilepantry.example | Order service, catalogue service | HTTPS over TCP 443 from outside; HTTP over TCP 8080 inside | TLS ends here. Inside our private network it forwards plain HTTP to the services. |
| 6 | Order service | orders.internal:8080 | Database, payment provider | HTTP, REST with JSON | Creates orders and returns order status. |
| 7 | Catalogue service | catalogue.internal:8080 | Database | HTTP, REST with JSON | Products, prices in EGP, stock per dark store. |
| 8 | Database | db.internal:5432 | - | PostgreSQL over TCP 5432 | Only the services talk to it (a later sprint). |
| 9 | Payment provider | pay.provider.example | Order service, customer browser | HTTPS over TCP 443 | Card payments. The customer types card details on the provider's page, never on ours. |
| 10 | Rider app | Android app on each rider's phone | Load balancer | HTTPS over TCP 443 | Sends the rider's location every 15 seconds while an order is out for delivery. |
| 11 | Dark store tablet | Tablet in each store, on the store's fibre line | Load balancer | HTTPS over TCP 443 | Staff see new orders and mark them packed. |

## One order, step by step (what we believe happens)

1. The customer opens `https://www.nilepantry.example`. The phone asks a DNS resolver for the address of `www`, then opens a TCP connection and a TLS session to the CDN edge, then sends `GET /`.
2. The storefront page asks `api.nilepantry.example` for products: `GET /catalogue?store=DOK`.
3. The customer places the order: `POST /orders` with a JSON body. The order service saves it and answers `201 Created`.
4. For card payments, the browser is sent to the payment provider, then back to us.
5. The order-status page asks `GET /orders/{orderId}` every 30 seconds. (In Sprint 1 the page is static; this comes later.)

## The incident we want to avoid (14 October 2026)

Someone changed the `www` DNS record to the address of an old server. Customers whose resolver still had the correct answer in its cache could still order; others could not. It took us about 2 hours to understand why the problem looked different for different people. In your report, explain DNS caching and TTL in 3 to 5 sentences using this incident.

## Stand-ins for real measurements

- Our order API is not live. Use the public test REST API `https://jsonplaceholder.typicode.com` instead. Treat `/users` as our customers and `/todos` as delivery tasks (`completed: true` means delivered).
- Write requests (POST, PUT, PATCH, DELETE) on JSONPlaceholder are faked: the server answers as if the change worked, but it saves nothing.
- To see a plain, unencrypted HTTP message in Wireshark, use `http://example.com` (port 80).
- Please be polite to these free services: send requests by hand, or one Postman Collection Runner run at a time. No load tests, no scans.

## Questions we want your report to answer

1. Which steps happen before the first byte of the response arrives, and how long does each one take?
2. Where does TLS start and end in our design, and what can someone on the same cafe Wi-Fi see?
3. What do the status codes 200, 201, 204, 301, 304, 400, 404 and 500 mean for our order API?
4. What would a clean REST design for our orders look like?
