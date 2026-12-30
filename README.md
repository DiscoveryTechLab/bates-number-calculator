# Bates Number Calculator

A standalone browser-based **Bates Number Calculator**, **Multi-Document Bates Index Planner**, **Excel Formula Generator**, and **Client-Side PDF Bates Stamper** by [DiscoveryTechLab](https://discoverytechlab.com/).

- **Repository:** `bates-number-calculator`
- **Live Demo:** [https://discoverytechlab.com/bates-number-calculator/](https://discoverytechlab.com/bates-number-calculator/)
- **Website:** [https://discoverytechlab.com/](https://discoverytechlab.com/)

---

## Project Overview

When legal teams manage productions containing hundreds or thousands of pages, keeping page references consistent across PDFs, emails, contracts, and exhibits requires structured sequential numbering. This repository packages the standalone HTML, CSS, JavaScript, SVG assets, and self-hosted `pdf-lib` dependency behind the DiscoveryTechLab Bates Number Calculator so anyone can inspect, audit, or self-host the tool in any static browser environment.

## About DiscoveryTechLab

DiscoveryTechLab is an independent legal technology publication offering legal technology research, digital forensics guidance, and browser-based eDiscovery utilities designed to process calculation and PDF inputs within your local browser session.

## Key Features

- **3-Tab Production Workspace:**
  1. **Bates Range & Volume Calculator** (`Range Mode` & `Page Count Mode`)
  2. **Multi-Document Bates Index & Excel Formula Generator** (`BEGBATES` / `ENDBATES` tracking + CSV export)
  3. **Browser PDF Bates Stamper** (client-side PDF stamping & merging via `pdf-lib`)
- **Non-Truncating Zero Padding:** Supports `4` to `10` leading-zero digits without silently truncating numbers that exceed the chosen padding width.
- **Custom Prefix, Separators & Optional Suffixes:** Supports `-`, `_`, `.`, or no separator plus optional suffixes such as `CONF` or `EXH`.
- **Visual 6-Corner Stamp Preview & Confidentiality Legend:** Interactive placement preview (`Top Left`, `Top Center`, `Top Right`, `Bottom Left`, `Bottom Center`, `Bottom Right`) with optional opposite-corner legend (`CONFIDENTIAL`, `ATTORNEYS' EYES ONLY`, `PRIVILEGED`).
- **One-Click Exports:** Copy summary text, download production CSVs, download document-level CSV indexes for Excel/Relativity, or print/save a clean single-page PDF summary report.

## Bates Numbering Explanation

Bates numbering assigns a unique sequential identifier to each page in a legal or regulatory document production (for example, `ACME-000001`, `ACME-000002`, `ACME-000003`). Unlike regular PDF page numbers that reset at page `1` for every new file, a Bates numbering sequence continues across multiple files in a production batch.

The practice is named after Edwin G. Bates, who was granted [U.S. Patent No. 484,391 – Consecutive-Numbering Machine](https://patents.google.com/patent/US484391A/en) on October 18, 1892 (assigned to the Bates Manufacturing Company) for mechanical consecutive stamping.

## Bates Range Calculator

Bates range calculation uses inclusive arithmetic because both the first stamped page and the last stamped page count toward the batch total:

```text
Total Stamped Pages         = (Ending Number - Starting Number) + 1
Ending Bates (Page Count)   = Starting Number + Page Count - 1
Next Volume Starting Number = Ending Number + 1
```

- Supports **Production Range Mode** (enter Start + End integers) and **Page Count Mode** (enter Start + Total Pages).
- Validates against decimals, empty inputs, negative or zero integers, inverted ranges (`End < Start`), invalid characters, and integer overflow beyond `Number.MAX_SAFE_INTEGER`.

## Multi-Document Bates Index

When a production spans multiple exhibits or PDFs, Tab 2 (`Multi-Document Bates Index & Excel`) tracks continuous `BEGBATES` and `ENDBATES` ranges per file:

- Add rows individually with page counts and optional slip-sheet flags (where permitted by the applicable production protocol).
- Bulk import document lists (`Document Name, PageCount` per line, separated by comma, tab, or pipe).
- Re-calculate all document start/end Bates identifiers automatically whenever Tab 1 prefix, separator, padding, suffix, or start number changes.
- Export a structured CSV index (`Doc_Order`, `Document_Name`, `Page_Count`, `Beg_Bates`, `End_Bates`, `Status`, `Confidentiality`).

## Excel Formula Generator

Tab 2 and the printable report dynamically build a ready-to-paste Excel `TEXT(ROW())` formula synchronized with your configured prefix, separator, zero padding, starting offset, and suffix—for example:

```excel
="ABC-"&TEXT(ROW(A1),"000000")
```

For supplemental volumes starting at `1501`:

```excel
="ABC-"&TEXT(1500+ROW(A1),"000000")
```

## Browser-Based PDF Bates Stamper

Tab 3 (`Browser PDF Bates Stamper`) applies Bates numbers directly onto selected PDF files inside your browser session:

- Queue one or multiple PDFs via drag-and-drop or file picker and inspect exact page counts and assigned ranges before stamping.
- Reorder (`Up` / `Down`) or remove files cleanly, and optionally skip Page `1` of the first PDF.
- Configure stamp font size (`8 pt` to `14 pt`), corner margin (`16 pt`, `22 pt`, `30 pt`), target corner position, and opposite-corner confidentiality legend.
- Download individual stamped PDFs (`bates_<filename>`) or merge the entire queued batch into a single continuously numbered PDF (`bates_production_<PREFIX>_<START>_to_<END>.pdf`), automatically syncing the stamped document ranges back to Tab 2.

## Privacy and Local Processing

- **Verified Client-Side Architecture:** In `assets/js/bates-number-calculator.js`, selected PDF files are read via `File.arrayBuffer()`, stamped in browser memory using self-hosted `pdf-lib` (`assets/js/vendor/pdf-lib.min.js`), and saved directly via `URL.createObjectURL(blob)`. The calculator script contains zero `fetch()`, `XMLHttpRequest`, `sendBeacon()`, or server-upload calls.
- **No Absolute Security Guarantees:** While this standalone codebase transmits no PDF contents or entered Bates parameters to any external server, processing capacity depends on your device memory and browser limitations, and users should always follow their organization's information-security policies and avoid untrusted devices when handling confidential materials.

## Technology Stack

- **Markup & Styles:** Semantic HTML5 & Scoped CSS3 (Responsive Grid/Flexbox + Single-Page `@media print` Report Styling)
- **Application Logic:** Vanilla JavaScript (`assets/js/bates-number-calculator.js`)
- **PDF Engine:** Self-hosted [`pdf-lib`](https://github.com/Hopding/pdf-lib) v1.17.1 (`assets/js/vendor/pdf-lib.min.js`, MIT License)
- **Graphics:** Inline Vector SVGs (`assets/images/logo-header.svg`, `assets/images/favicon.svg`, and educational diagrams)

## Installation Instructions

No build step, Node bundler, or backend runtime is required.

### Option 1: Open Directly in a Browser
1. Clone or download this repository:
   ```bash
   git clone https://github.com/DiscoveryTechLab/bates-number-calculator.git
   cd bates-number-calculator
   ```
2. Open `index.html` in a modern desktop or mobile browser.

### Option 2: Run with a Local Static Server (Recommended)
Running over `http://localhost` avoids browser `file://` origin restrictions on ES/script loading and downloads:

```bash
# Python 3
python -m http.server 8080
```

Then visit `http://localhost:8080/`.

### Option 3: Host on GitHub Pages
Push the repository to GitHub and enable **Settings -> Pages -> Deploy from branch (`main` / root)**. Because all paths are relative (`assets/...`), the tool works immediately as a static site.

## Usage Instructions

1. **Plan a Range (Tab 1):** Select **Production Range** or **Page Count Mode**, enter your prefix, separator, zero-padding digits, optional suffix, and range bounds, choose a corner position on the visual preview, and export **Copy Results**, **Download CSV**, or **Download PDF Report / Print**.
2. **Build a Document Index (Tab 2):** Switch to **Multi-Document Bates Index & Excel** to add individual exhibits or bulk-paste a file/page list, copy the matching Excel `TEXT(ROW())` formula, and download the document-level CSV index.
3. **Stamp PDF Files (Tab 3):** Switch to **Browser PDF Bates Stamper**, drop one or more PDF files, verify the assigned `BEGBATES`–`ENDBATES` ranges per file, adjust font size, margin, or opposite-corner legend, and click **Stamp & Download Individual PDFs** or **Stamp & Merge Into One PDF**.

## Project Structure

```text
bates-number-calculator/
├── .gitignore
├── LICENSING.md
├── README.md
├── index.html
└── assets/
    ├── css/
    │   └── bates-calculator.css
    ├── images/
    │   ├── favicon.svg
    │   └── logo-header.svg
    └── js/
        ├── bates-number-calculator.js
        └── vendor/
            ├── pdf-lib.LICENSE.txt
            └── pdf-lib.min.js
```

## Dependencies, Credits & Licensing

- **PDF Processing Library:** [`pdf-lib`](https://github.com/Hopding/pdf-lib) v1.17.1 by Andrew Dillon (MIT License — see [`assets/js/vendor/pdf-lib.LICENSE.txt`](assets/js/vendor/pdf-lib.LICENSE.txt)).
- **Licensing Considerations:** See [`LICENSING.md`](LICENSING.md) for recommendations on choosing a root `LICENSE` (`MIT`, `Apache-2.0`, or `All Rights Reserved`) before publishing.
- **Reference Standards & Documentation:**
  - [Cornell LII: FRCP Rule 34](https://www.law.cornell.edu/rules/frcp/rule_34)
  - [EDRM: Electronic Discovery Reference Model](https://edrm.net/resources/frameworks-and-standards/edrm-model/)
  - [The Sedona Conference](https://thesedonaconference.org/)
  - [Edwin G. Bates, U.S. Patent No. 484,391 (1892)](https://patents.google.com/patent/US484391A/en)
  - [Adobe Acrobat Pro Help – Add Bates Numbering](https://helpx.adobe.com/acrobat/desktop/edit-documents/apply-bates-numbering/add-bates.html)
  - [Foxit PDF Editor – Bates Numbering (Pro Only)](https://www.foxit.com/resource-hub/user-guide/foxit-pdf-editor-for-windows/bates-numbering-pro-only/)

## Limitations

- **Browser & Device Memory:** Very large multi-hundred-megabyte PDF batches depend on available client RAM and browser tab memory limits.
- **Encrypted / Corrupted PDFs:** Password-locked PDFs that restrict modification or malformed PDF streams cannot be stamped cleanly in the browser (`PDFDocument.load(..., { ignoreEncryption: true })` handles basic read-only flags but cannot decrypt owner-encrypted restricted streams without a password).
- **Font Selection:** Stamped text currently embeds `StandardFonts.HelveticaBold` via `pdf-lib` with selectable point sizes (`8 pt`–`14 pt`).

## Legal Disclaimer

This tool, code, and documentation are provided for **educational and production-planning purposes only** and do **not** constitute legal advice. Bates numbering itself does not establish legal compliance, evidence authentication, or admissibility. Always verify prefixes, padding widths, slip-sheet handling, confidentiality legends, and delivery formats against your governing ESI protocol, court orders, and qualified legal counsel.

## Website & Contact

- **Official Website:** [https://discoverytechlab.com/](https://discoverytechlab.com/)
- **Live Bates Number Calculator:** [https://discoverytechlab.com/bates-number-calculator/](https://discoverytechlab.com/bates-number-calculator/)
- **Contact:** [info@discoverytechlab.com](mailto:info@discoverytechlab.com)
