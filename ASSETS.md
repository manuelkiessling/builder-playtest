# Herkunft der Werft-Assets

[Poly Haven](https://polyhaven.com/) stellt die hier verwendeten Aufnahmen, Modelle und Materialien unter [CC0](https://polyhaven.com/license) bereit. Die Links führen zum jeweiligen Original und den Urhebern. Die Anwendung liefert alle Laufzeitdaten aus [public/yard](public/yard) über den eigenen Pages-Build aus.

Die GLBs basieren auf den 1K-glTF-Dateien. Die Aufbereitung mit glTF Transform, Meshoptimizer und Sharp umfasste je nach Modell die Auswahl einzelner Varianten, Vereinfachung der Geometrie, Zusammenfassung statischer Teile und WebP-Texturen. Die HDR-Fotos in tools/reference gehören ausschließlich zum visuellen Test. Die Himmelsaufnahme im Spiel heißt sky.hdr.

| Verwendung | Quelle | Mitwirkende |
| --- | --- | --- |
| Modell | [Barrel 03](https://polyhaven.com/a/barrel_03) | Serhii Khromov |
| Modell | [Concrete Road Barrier](https://polyhaven.com/a/concrete_road_barrier) | Amal Kumar |
| Modell | [Covered Car](https://polyhaven.com/a/covered_car) | MP |
| Modell | [Fir Sapling Medium](https://polyhaven.com/a/fir_sapling_medium) | Rob Tuytel, Rico Cilliers |
| Vegetationsatlas | [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers |
| Vegetationsatlas | [Grass Medium 01](https://polyhaven.com/a/grass_medium_01) | Rob Tuytel, Rico Cilliers |
| Vegetationsatlas | [Weed Plant 02](https://polyhaven.com/a/weed_plant_02) | Rob Tuytel, Rico Cilliers |
| Modell | [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) | Rico Cilliers |
| Modell | [Industrial Storage Cart](https://polyhaven.com/a/industrial_storage_cart) | Jule Bielitz |
| Modell | [Metal Jerrycan Green](https://polyhaven.com/a/metal_jerrycan_green) | Ulan Cabanilla |
| Modell | [Metal Tool Chest](https://polyhaven.com/a/metal_tool_chest) | Yann Kervran, John Hutcheson |
| Modell | [Modular Chainlink Fence](https://polyhaven.com/a/modular_chainlink_fence) | James Ray Cock, Amal Kumar |
| Modell | [Modular Factory Facade](https://polyhaven.com/a/modular_factory_facade) | James Ray Cock |
| Modell | [Old Tyre](https://polyhaven.com/a/old_tyre) | MP |
| Modell | [Overhead Crane](https://polyhaven.com/a/overhead_crane) | Timothy3D |
| Modell | [Portable Generator](https://polyhaven.com/a/portable_generator) | James Ray Cock |
| Modell | [Portable Searchlight](https://polyhaven.com/a/portable_searchlight) | Elijah Cragg |
| Modell | [Portable Welding Cart](https://polyhaven.com/a/portable_welding_cart) | Georgii Gorbunov |
| Modell | [Power Box 01](https://polyhaven.com/a/power_box_01) | Rico Cilliers, Yann Kervran |
| Modell | [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01) | Kless Gyzen |
| Modell | [Rusted Wheel Rim 01](https://polyhaven.com/a/rusted_wheel_rim_01) | John Hutcheson |
| Modell | [Shrub 02](https://polyhaven.com/a/shrub_02) | Rico Cilliers |
| Modell | [Shrub 03](https://polyhaven.com/a/shrub_03) | Rico Cilliers |
| Modell | [Street Lamp 01](https://polyhaven.com/a/street_lamp_01) | Josh Dean |
| Modell | [Tool Cart](https://polyhaven.com/a/tool_cart) | Savva Zakharov |
| Modell | [Wooden Crate 01](https://polyhaven.com/a/wooden_crate_01) | James Ray Cock |
| Material | [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) | Rob Tuytel |
| Material | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| Material | [Brown Leather](https://polyhaven.com/a/brown_leather) | Rob Tuytel |
| Material | [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) | Rob Tuytel |
| Material | [Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04) | Amal Kumar |
| Material | [Rusty Painted Metal](https://polyhaven.com/a/rusty_painted_metal) | Amal Kumar |
| Material | [Worn Corrugated Iron](https://polyhaven.com/a/worn_corrugated_iron) | Jenelle van Heerden, Dimitrios Savva |
| Licht | [Industrial Sunset 02](https://polyhaven.com/a/industrial_sunset_02) | Sergej Majboroda |
| Licht | [Industrial Sunset 02 (Pure Sky)](https://polyhaven.com/a/industrial_sunset_02_puresky) | Jarod Guest, Sergej Majboroda |
| Fotoreferenz | [Factory Yard](https://polyhaven.com/a/factory_yard) | Sergej Majboroda |
| Fotoreferenz | [Rural Asphalt Road](https://polyhaven.com/a/rural_asphalt_road) | Alexander Scholten |

## Rendering

[Three.js](https://github.com/mrdoob/three.js) und die Add-ons für glTF, HDR, SMAA und Farbausgabe stehen unter MIT. [N8AO](https://github.com/N8python/n8ao) liefert die Umgebungsverdeckung. Die exakten Paketversionen stehen in package-lock.json. Die projektspezifischen Shader, die Montagegeometrie und die Anordnung der Werft befinden sich in [src/three/yard](src/three/yard).

## Vegetation und Texturstufen

[Die Atlas-Erzeugung](tools/bake-foliage.mjs) rendert Fir Sapling Medium und die drei weiteren Pflanzen in je 16 Schichten. Sie erwartet pro Modell ein Verzeichnis mit dessen Asset-ID und dem entpackten 1K-glTF einschließlich Texturen. Aufruf über `node tools/bake-foliage.mjs /pfad/zu/den/modellen` mit Playwright Chromium oder gesetztem `CHROMIUM`.

[Die Aufbereitung](tools/compact/build.mjs) erzeugt aus denselben Quelldateien die [kleinere Texturstufe](public/yard/compact). Sie skaliert auch eingebettete Bilder und beide HDR-Panoramen. Netzgeometrien und Modellvarianten bleiben erhalten.
