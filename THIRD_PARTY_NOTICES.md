# Third-Party Notices & Open-Source Attribution

`OpenAssets-3D` is released under the MIT License. Certain procedural 3D assets in the registry adapt algorithms or geometric concepts from MIT-licensed open-source Three.js projects. We gratefully acknowledge and preserve every upstream copyright notice, license, and source URL below.

---

## Adapted Procedural 3D Asset References

### 1. `vasturiano/three-globe` (MIT License)
- **Used in**: `registry/assets/data-viz/diagrams/globe-network-arcs/`
- **Upstream Repository**: https://github.com/vasturiano/three-globe
- **Adaptation Scope**: Spherical latitude/longitude Cartesian conversion and elevated great-circle quadratic Bezier arc concepts, rebuilt as a standalone deterministic `OpenAssets-3D` asset with CNC brass meridian cradle and instanced hub dot clusters.
- **License Notice**:
```text
MIT License

Copyright (c) 2019 Vasco Asturiano

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 2. `dgreenheck/threejs-procedural-planets` (MIT License)
- **Used in**: `registry/assets/props/optics/procedural-exoplanet/`
- **Upstream Repository**: https://github.com/dgreenheck/threejs-procedural-planets
- **Adaptation Scope**: Multi-octave fBM spherical elevation displacement and ocean-to-snow elevation biome shading concepts, rebuilt with `openassets-3d/core`'s deterministic `fbm2D` engine, planetary rings, orbiting moonlet, and observatory stand.
- **License Notice**:
```text
MIT License

Copyright (c) 2023 Daniel Greenheck

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 3. `Aljullu/threejs-procedural-building-generator` (MIT License)
- **Used in**: `registry/assets/architecture/exhibition/procedural-glass-tower/`
- **Upstream Repository**: https://github.com/Aljullu/threejs-procedural-building-generator
- **Adaptation Scope**: Modular parametric floor-stacking architectural building grammar, adapted and upgraded into a three-tier setback architectural glass tower with honed travertine plaza, brushed bronze mullions, and physical glazing.
- **License Notice**:
```text
MIT License

Copyright (c) 2013-2019 Albert Juhé Lluveras

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## Core Runtime Dependencies

- **Three.js** (`mrdoob/three.js`) — MIT License
- **three-gpu-pathtracer** (`gkjohnson/three-gpu-pathtracer`) — MIT License
- **three-mesh-bvh** (`gkjohnson/three-mesh-bvh`) — MIT License
- **@modelcontextprotocol/sdk** (`modelcontextprotocol/typescript-sdk`) — MIT License
- **zod** (`colinhacks/zod`) — MIT License
