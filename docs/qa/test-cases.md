# PixelBloom QA Test Cases

| Test ID | Feature | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| TC-01 | Homepage Load | Dev server running at `http://localhost:3000` | Open `/` in desktop and mobile viewports | Page returns HTTP 200 and renders PixelBloom studio without console errors | Pass |
| TC-02 | Florist API (Happy Path) | Dev server running | Send `POST /api/florist` with `{"prompt":"warm romantic bouquet with tulips under 500 pesos"}` | Returns HTTP 200 with `bouquet.stems` containing `"tulip"` and total <= 500 PHP | Pass |
| TC-03 | Florist API (Empty Prompt) | Dev server running | Send `POST /api/florist` with `{}` | Returns HTTP 200 with `bouquet: null` and `source: "local"` fallback guidance | Pass |
| TC-04 | Studio Customization | On `/` | Change art style, presentation (`bouquet`/`vase`), stems, and wrap/vase options | Arrangement preview and total price update immediately | Pending |
| TC-05 | Preview Watermark | Unpaid bouquet in Studio | Inspect bouquet preview stage before checkout | Diagonal `PIXELBLOOM PREVIEW` watermark and `Unpaid Preview` badge remain visible | Pending |
| TC-06 | Checkout Sheet Validation | Open Checkout sheet | Submit payment form with invalid GCash mobile number or card fields | Inline validation blocks submission and displays clear error feedback | Pending |
| TC-07 | Checkout & Gift Link | Valid payment details in Checkout sheet | Complete simulated checkout and open generated `/bouquet/[id]` link | Gift viewer opens without unpaid watermark and plays unwrap/windowsill view | Pending |
| TC-08 | Responsive Sheet Accessibility | Mobile (`375px`) and Desktop (`1280px`) | Open Checkout sheet, tab through controls, press `Escape` | Bottom sheet on mobile, centered dialog on desktop; focus trapped and `Escape` closes sheet | Pending |
