Live site: https://shady-ateff.github.io/nilepantry-orders/web/

# NilePantry Orders Platform — Sprint 1

**Author:** Shady Atef  
**Role:** Junior FullStack Developer  
**Repository:** https://github.com/shady-ateff/nilepantry-orders

## Repository Structure

```text
.
├── .gitignore
├── README.md
├── docs/
│   └── NilePantry Sprint 1 - Landscape Report.pdf
├── network/
│   ├── landscape-diagram.png
│   ├── curl/
│   │   ├── 01-dns-lookup.txt
│   │   ├── 02-timing.txt
│   │   ├── 03-get-customer.txt
│   │   ├── 04-head.txt
│   │   ├── 05-post-task.txt
│   │   ├── 06-not-found.txt
│   │   └── 07-plain-http.txt
│   └── wireshark/
│       ├── 01-plain-http.png
│       ├── 02-https-tls.png
│       ├── https-to-api.pcapng
│       └── plain-http.pcapng
├── postman/
│   └── NilePantry API exploration.postman_collection.json
├── starter/
│   ├── architecture_notes.md
│   ├── brand_notes.md
│   ├── order_NP-MAA-29874.json
│   └── order_status_wireframe.txt
└── web/
    ├── index.html
    └── style.css
```

## Key Deliverables

- **Landscape report:** `docs/NilePantry Sprint 1 - Landscape Report.pdf`.
- **Network architecture:** `network/landscape-diagram.png`.
- **Network inspection:** `network/curl/` outputs and filtered Wireshark captures, `https-to-api.pcapng` and `plain-http.pcapng`.
- **Postman:** Collection with 9 requests, a `{{baseUrl}}` variable, and automated tests passing.
- **Order status page:** Responsive and accessible; tested at 360px, 768px, and 1280px.

## Verification & Quality Checks

- W3C Markup Validator: **0 errors**
- Chrome Lighthouse (Incognito): **Accessibility 100/100**, **Performance 97/100**, **Best Practices 100/100**, **SEO 90/100**
- WCAG 2.1 AA fixes: Pantry Orange (`#FF9800`) is placed on a dark brand-ink background for contrast above 4.5:1. Progress steps include explicit `done` / `not yet` text badges instead of color-only indicators.

## How to Run Locally

- Open `web/index.html` in a browser to view the order-status page.
- Import `postman/NilePantry API exploration.postman_collection.json` into Postman and run the collection.
- Open `network/wireshark/https-to-api.pcapng` or `network/wireshark/plain-http.pcapng` in Wireshark.
