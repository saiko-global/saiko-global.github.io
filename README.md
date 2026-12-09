# SAIKO GLOBAL LLC

An English-language, multi-page website for the Brooklyn import and export company.

Live website: https://saiko-global.com/ (Hostinger, deployed from this repository). Mirror: https://saiko-global.github.io/

## Development

Run `npm start`, then open http://127.0.0.1:4174/. No install or build step is needed. `npm run check` checks JavaScript syntax.

## Hosting

GitHub Pages serves the root of the `main` branch. Relative asset paths support both project hosting and a future custom domain. The `.nojekyll` file keeps publication static. Push changes to `main` to update the site.

## Features

- Photographic WebGL globe with mouse, touch and keyboard controls.
- Connections to 92 confirmed markets, with region and individual-market filters.
- Fourteen independent static pages with shared navigation, active-page states and breadcrumbs.
- A concise home page, company profile, trade services, product directory, markets and contact pages.
- Eight illustrated product detail pages with enquiry guidance and links that preselect the product in the contact form.
- Self-hosted photographs of New York, warehousing, shipping and the product groups.
- Native FAQ disclosures and responsive navigation.
- Animated headline, continuous brand ribbon and ECG connection motif.
- Pause controls and reduced-motion support.
- Inquiry form prepares a WhatsApp draft. The visitor reviews and sends it; the website does not send or store form data.

## Contact

SAIKO GLOBAL LLC · 2514 West 1st Street, Brooklyn, NY 11223, USA · +1 929 554 1664.

See [CREDITS.md](CREDITS.md) for third-party asset sources and licences.

## Pages

`index.html` is the overview. `about.html`, `services.html`, `products.html`, `markets.html` and `contact.html` contain the main sections. Each product has a `product-<category>.html` page. Every page opens directly without a client-side router and supports project-subdirectory hosting.

`pages.css` contains shared page layouts and responsive rules. `pages.js` reads validated product and service query parameters into the contact form and redirects links to the former home-page sections. Navigation, page titles, canonical URLs, breadcrumbs and `sitemap.xml` are included in the static HTML.
