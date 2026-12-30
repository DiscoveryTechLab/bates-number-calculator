# Licensing Considerations for `bates-number-calculator`

Before adding a root `LICENSE` file on GitHub, choose the option that best matches how you want others to use the DiscoveryTechLab Bates Number Calculator source code.

## Bundled Third-Party Dependency

- **`assets/js/vendor/pdf-lib.min.js` (`pdf-lib` v1.17.1):** Licensed under the **MIT License** (see [`assets/js/vendor/pdf-lib.LICENSE.txt`](assets/js/vendor/pdf-lib.LICENSE.txt)). Any license you choose for your own code must preserve the `pdf-lib` copyright and MIT permission notice.

## Recommended License Options

### 1. MIT License *(Recommended for Public Open-Source Utility)*
- **Why it fits:** Simple, widely trusted on GitHub, fully compatible with `pdf-lib`, and encourages legal tech teams to audit or self-host the calculator inside internal environments.
- **Note on Brand Assets:** Granting an MIT copyright license on the code does **not** grant trademark rights to the `DiscoveryTechLab` name or logo (`assets/images/logo-header.svg`, `assets/images/favicon.svg`). You can add a short trademark notice in `README.md` or use an `EXCLUDED` note for brand logos if desired.

### 2. Apache License 2.0
- **Why it fits:** Offers permissive open-source reuse similar to MIT while adding an explicit patent-grant clause and clear preservation of attribution notices.

### 3. Source-Available / All Rights Reserved *(No Open-Source Reuse)*
- **Why it fits:** If you want visitors to inspect the client-side implementation for transparency on GitHub without granting rights to redistribute, rebrand, or republish copies on third-party sites, omit an OSI license or state explicitly that rights to redistribute/rebrand the tool and DiscoveryTechLab assets are reserved.

## How to Apply Your Chosen License on GitHub
1. Decide between **MIT License** (open code), **Apache-2.0**, or **All Rights Reserved**.
2. Create a root `LICENSE` file (GitHub's **Add file -> Create new file -> type `LICENSE`** also offers pre-filled official MIT and Apache-2.0 templates).
3. Update the License reference at the bottom of `README.md` if you choose a specific license.
