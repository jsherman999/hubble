# Hubble

[Run the simulator on GitHub Pages](https://jsherman999.github.io/hubble/)

A browser-based Hubble Space Telescope simulator with a Three.js orbit view, an equatorial sky map and a viewer for real archived Hubble imagery. It runs entirely on static hosting. No credentials are required.

## Explore

- **Orbit** lets you drag around the telescope, zoom and reset the camera. Selecting a new target slews the model with a tracking camera. The position, lighting, orbital values and timing are illustrative. The app has no connection to flight controls or live telemetry.
- **Sky map** shows stars, constellation lines and featured targets. Turn on **Hubble fields** to see sampled observations in cyan. Drag to pan, zoom to separate neighboring fields and select a marker or any position.
- **Find target** accepts names, catalog IDs and decimal right ascension and declination in degrees (J2000/ICRS). Try `M33` or `23.4621, 30.6602`. The local index contains 13,372 objects. Additional names are sent to CDS Sesame for resolution.
- **Telescope** lets you zoom from 1× to 10× with the buttons, scroll wheel or pinch. Drag to pan when enlarged. Select the eye to hide controls or Escape to restore them. The info button opens credits and coordinates.
- Keyboard shortcuts include `/` for search, `+` and `-` for zoom and `0` to reset the view.

## How the archive works

The 24 featured subjects have local NASA release images. The catalog records a position for the subject or detail, not an astrometric solution for every pixel of a release photograph. A position within 0.001° of a featured target also opens that release.

Other sky positions request a 4.8 arcminute square, tangent-plane cutout of the [CDS HST color survey](https://alasky.cds.unistra.fr/HST-hips/color/properties) from [HiPS2FITS](https://alasky.cds.unistra.fr/hips-image-services/hips2fits) with the chosen coordinates at its center. A 512-pixel preview is followed by a 1536-pixel image. When all pixels are transparent, the app checks a wider 13.2 arcminute field. The service combines available HST filters, so colors vary, exposures can have visible seams, and some fields are monochrome or only partly covered. Digital zoom does not increase resolution.

The published survey footprint covers about 0.18% of the sky. A missing cutout only means the survey lacks coverage there. The suggested nearby field is a separate pointing that the user can choose. The app searches the local coverage index first and can query the [Hubble Legacy Archive](https://hla.stsci.edu/) if the index is unavailable. Network errors are reported separately. The gallery, orbital model and charts are served locally. Remote lookups require internet access.

## Development and publishing

Use Node.js 24 and npm.

```sh
npm ci
npm test
npm run dev
```

`npm run build` type-checks and builds relative URLs into `dist/`. Use `npm run preview` to serve a production build locally. On browsers without WebGL 2, the orbit view falls back to a static render with zoom. The sky map and archive still work.

Source lives on `main`. Run `npm run deploy` with write access to the origin repository to build and publish the site to the root of the `gh-pages` branch. Pages uses **Deploy from a branch** with that branch and `/ (root)`.

## Data and credits

- [NASA Hubble Messier catalog](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/) and [Caldwell catalog](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-caldwell-catalog/). Full individual release links and credits are in [the catalog](src/catalog.ts) and the image info panel. Files were resized and encoded as WebP for delivery. [NASA imagery guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/).
- Based on observations made with the NASA/ESA Hubble Space Telescope, obtained from the data archive at the Space Telescope Institute. STScI is operated by the association of Universities for Research in Astronomy, Inc. under the NASA contract NAS 5-26555.
- [CDS, CNRS/Université de Strasbourg HST HiPS](https://alasky.cds.unistra.fr/HST-hips/color/) and its [coverage map](https://alasky.cds.unistra.fr/HST-hips/color/Moc.fits) are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived [field index](public/fields.bin) is distributed under that license. It contains 41,738 sampled coordinates in little-endian Float32 RA/Dec degree pairs. The NUNIQ cells were decoded with Astropy HEALPix. For each occupied order-9 parent, one covered child cell center was retained, preferring larger cells. Coarser cells retain their own centers. Dots indicate samples, not exact exposure boundaries.
- [OpenNGC by Mattia Verga](https://github.com/mattiaverga/OpenNGC), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The [derived index](public/openngc.json) shares that license. The NGC and addendum tables were filtered for coordinate entries excluding duplicate and nonexistent objects, simplified to names and IDs and converted to decimal degrees.
- [D3-Celestial](https://github.com/ofrohn/d3-celestial) star and constellation data by Olaf Frohn, compacted into `skymap.json`. [License](public/d3-celestial-LICENSE.txt).
- [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Hubble%20Space%20Telescope%20(A)) Hubble Space Telescope (A), decompressed for browser loading. Aperture, solar arrays, antennas, materials and other details were adapted in the renderer. [Solar System Scope](https://www.solarsystemscope.com/textures/) Earth day, cloud and Milky Way maps, resized and rendered with custom lighting under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Three.js](public/three-license.txt), [Lucide](public/lucide-license.txt), [Inter](public/inter-license.txt) and [IBM Plex Mono](public/plex-license.txt).

An independent simulator. No endorsement by the data providers or space agencies is implied.
