# Flagship Titanium Smartphone — Creative Brief & Provenance

## Design Intent
Create a studio-grade flagship smartphone hero prop tailored for Code-to-Video product launches, app demos, and keynote explainers.

## Proportions & Silhouette
- Aspect ratio derived from modern 6.7" titanium flagships (`0.48 × 1.00 × 0.054` normalized units).
- Continuous R-corner fillets (`cornerRadius: 0.072`) with 5-segment chamfers along the titanium frame perimeter so studio softboxes produce crisp specular edge ribbons.
- Raised frosted rear glass camera island housing three CNC-machined titanium rings, dark recessed barrels, convex coated optics, LiDAR disc, and warm LED flash.

## Reproducibility & Animation
- `update(time, progress)` drives a deterministic 360° keynote showcase orbit (`easeInOutCubic`) combined with gentle sinusoidal levitation.
- OLED screen graphics are synthesized deterministically via Canvas2D with zero external image assets.
