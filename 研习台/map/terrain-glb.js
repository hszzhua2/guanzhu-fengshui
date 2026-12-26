/* Guanzhu — original-scale DEM surface. No display exaggeration, imagery or overlays. */
(function () {
  'use strict';

  // Convert the sRGB palette into linear RGB for glTF COLOR_0.
  const palette = [
    [37, 101, 96], [76, 140, 116], [144, 176, 127], [201, 197, 143],
    [211, 174, 119], [208, 190, 161], [249, 239, 214]
  ].map(rgb => rgb.map(c => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }));

  function terrainGLB(d, name) {
    const { w, h, z, size, north, south, west, east } = d;
    const count = w * h;
    if (!Number.isInteger(w) || !Number.isInteger(h) || w < 2 || h < 2 ||
        !Number.isSafeInteger(count) || z?.length !== count || !(size > 0) ||
        ![north, south, west, east, size].every(Number.isFinite) ||
        north <= south || east <= west || !z.every(Number.isFinite)) {
      throw new Error('高程网格或范围无效，无法导出地形。');
    }

    const label = String(name || '区域地形');
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const colors = new Uint8Array(count * 4);
    const Index = count <= 65535 ? Uint16Array : Uint32Array;
    const indices = new Index((h - 1) * (w - 1) * 6);
    const {width,depth}=siteFrame(d);
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < count; ++i) {
      const offset = i * 3;
      positions[offset]     = width * ((i % w) / (w - 1) - .5);
      positions[offset + 1] = z[i];
      positions[offset + 2] = depth * (Math.floor(i / w) / (h - 1) - .5);
      low = Math.min(low, positions[offset + 1]);
      high = Math.max(high, positions[offset + 1]);
    }
    for (let i = 0; i < count; ++i) {
      const level = (positions[3 * i + 1] - low) / (high - low || 1) * (palette.length - 1);
      const j = Math.min(palette.length - 2, Math.floor(level));
      const t = level - j;
      for (let channel = 0; channel < 3; ++channel) {
        colors[4 * i + channel] = Math.round(255 * (
          (1 - t) * palette[j][channel] + t * palette[j + 1][channel]
        ));
      }
      colors[4 * i + 3] = 255;
    }

    // South × East points up. Accumulate area-weighted face normals.
    let cursor = 0;
    function triangle(a, b, c) {
      indices[cursor++] = a;
      indices[cursor++] = b;
      indices[cursor++] = c;
      const pa = 3 * a, pb = 3 * b, pc = 3 * c;
      const bx = positions[pb] - positions[pa];
      const by = positions[pb + 1] - positions[pa + 1];
      const bz = positions[pb + 2] - positions[pa + 2];
      const cx = positions[pc] - positions[pa];
      const cy = positions[pc + 1] - positions[pa + 1];
      const cz = positions[pc + 2] - positions[pa + 2];
      const nx = by * cz - bz * cy;
      const ny = bz * cx - bx * cz;
      const nz = bx * cy - by * cx;
      for (const p of [pa, pb, pc]) {
        normals[p] += nx;
        normals[p + 1] += ny;
        normals[p + 2] += nz;
      }
    }
    for (let row = 0; row < h - 1; ++row) {
      for (let col = 0; col < w - 1; ++col) {
        const p = row * w + col;
        triangle(p, p + w, p + 1);
        triangle(p + 1, p + w, p + w + 1);
      }
    }
    for (let i = 0; i < normals.length; i += 3) {
      const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
      normals[i] /= length;
      normals[i + 1] /= length;
      normals[i + 2] /= length;
    }

    const attribution = d.attribution || 'Mapzen Terrain Tiles · SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey.';
    const extras = {
      crs: 'WGS84 (EPSG:4326) horizontal bounds in degrees',
      bounds: { west, south, east, north },
      origin: { longitude: (west + east) / 2, latitude: (south + north) / 2, elevation: 0 },
      axes: { x: 'east', y: 'source elevation', z: 'south' },
      units: 'metres', verticalExaggeration: 1,
      surface: 'Open DEM grid, local WGS84 tangent plane, rows ordered north to south',
      widthMetres: width, depthMetres: depth,
      columns: w, rows: h, minElevationMetres: low, maxElevationMetres: high,
      sourcePixelSpacingMetres: d.resolution,
      sourceTiles: d.tiles, attribution,
      verticalDatum: d.datum, license: d.license, archive: d.archive, archiveLicense: d.archiveLicense, documentation: d.url || 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
      note: '用于区域地貌研习。色阶按本区域高程范围归一化。建筑、植被及岸线附近的数值可能存在偏差。'
    };
    const arrays = [positions, normals, colors, indices];
    let byteLength = 0;
    const bufferViews = arrays.map((a, i) => {
      const view = { buffer: 0, byteOffset: byteLength, byteLength: a.byteLength, target: i === 3 ? 34963 : 34962 };
      byteLength += a.byteLength;
      return view;
    });
    const gltf = {
      asset: { version: '2.0', generator: '观筑 · 地形建模', copyright: attribution },
      scene: 0, scenes: [{ name: label, nodes: [0] }],
      nodes: [{ name: label, mesh: 0 }],
      meshes: [{
        name: label, extras,
        primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0, mode: 4 }]
      }],
      materials: [{
        name: '相对高程色带', doubleSided: true,
        pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 1 }
      }],
      buffers: [{ byteLength }], bufferViews,
      accessors: [
        { bufferView: 0, componentType: 5126, count, type: 'VEC3',
          min: [positions[0], low, positions[2]], max: [positions[positions.length - 3], high, positions[positions.length - 1]] },
        { bufferView: 1, componentType: 5126, count, type: 'VEC3' },
        { bufferView: 2, componentType: 5121, normalized: true, count, type: 'VEC4' },
        { bufferView: 3, componentType: Index === Uint16Array ? 5123 : 5125, count: indices.length, type: 'SCALAR' }
      ]
    };
    const raw = new TextEncoder().encode(JSON.stringify(gltf));
    const jsonSize = Math.ceil(raw.byteLength / 4) * 4;
    const bytes = new Uint8Array(28 + jsonSize + byteLength);
    const view = new DataView(bytes.buffer);
    const uint32 = (at, value) => view.setUint32(at, value, true);
    uint32(0, 0x46546c67);
    uint32(4, 2);
    uint32(8, bytes.length);
    uint32(12, jsonSize);
    uint32(16, 0x4e4f534a);
    bytes.set(raw, 20);
    bytes.fill(32, 20 + raw.byteLength, 20 + jsonSize);
    uint32(20 + jsonSize, byteLength);
    uint32(24 + jsonSize, 0x004e4942);
    const littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
    arrays.forEach((array, i) => {
      const start = 28 + jsonSize + bufferViews[i].byteOffset;
      if (littleEndian || array.BYTES_PER_ELEMENT === 1) {
        bytes.set(new Uint8Array(array.buffer), start);
      } else {
        const setter = array instanceof Float32Array ? 'setFloat32' :
          array instanceof Uint16Array ? 'setUint16' : 'setUint32';
        array.forEach((n, j) => view[setter](start + j * array.BYTES_PER_ELEMENT, n, true));
      }
    });
    return new Blob([bytes], { type: 'model/gltf-binary' });
  }
  window.terrainGLB = terrainGLB;
})();
