/**
 * Pure client-side Magic Background Cutout for Roblox Studio / Blender screenshots.
 * Uses border-seeded BFS flood-fill against sampled corner background color(s)
 * plus soft alpha edge feathering so characters/props pop cleanly with rim-lighting.
 */

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11);
}

export function removeBackgroundFromImage(imgSrc, { tolerance = 36, feather = 18 } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = Math.min(1600, img.naturalWidth || img.width);
        const h = Math.min(1600, img.naturalHeight || img.height);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Sample 4 corners to detect the backdrop color automatically
        const samplePoints = [
          [2, 2],
          [w - 3, 2],
          [2, h - 3],
          [w - 3, h - 3],
          [Math.floor(w / 2), 2],
        ];
        const refs = samplePoints.map(([sx, sy]) => {
          const i = (Math.max(0, sy) * w + Math.max(0, sx)) * 4;
          return [data[i], data[i + 1], data[i + 2], data[i + 3]];
        });

        const tol = Math.max(8, Math.min(120, Number(tolerance) || 36));
        const softTol = tol + Math.max(4, Math.min(45, Number(feather) || 18));

        const minDistToRef = (idx4) => {
          if (data[idx4 + 3] < 16) return 0;
          const r = data[idx4];
          const g = data[idx4 + 1];
          const b = data[idx4 + 2];
          let best = 999;
          for (const [rr, rg, rb, ra] of refs) {
            if (ra < 16) continue;
            const d = colorDist(r, g, b, rr, rg, rb);
            if (d < best) best = d;
          }
          return best;
        };

        // Flood-fill from all 4 outer edges so interior colors on the avatar are preserved!
        const visited = new Uint8Array(w * h);
        const bgMask = new Uint8Array(w * h); // 2 = full remove, 1 = soft feather
        const queue = new Int32Array(w * h);
        let qHead = 0;
        let qTail = 0;

        const enqueue = (x, y) => {
          if (x < 0 || y < 0 || x >= w || y >= h) return;
          const p = y * w + x;
          if (visited[p]) return;
          const d = minDistToRef(p * 4);
          if (d <= softTol) {
            visited[p] = 1;
            bgMask[p] = d <= tol ? 2 : 1;
            if (d <= tol) {
              queue[qTail++] = p;
            }
          }
        };

        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        while (qHead < qTail) {
          const p = queue[qHead++];
          const x = p % w;
          const y = (p - x) / w;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        let removedPixels = 0;
        for (let p = 0; p < w * h; p++) {
          if (bgMask[p] === 2) {
            data[p * 4 + 3] = 0;
            removedPixels++;
          } else if (bgMask[p] === 1) {
            const d = minDistToRef(p * 4);
            const alphaRatio = Math.max(0, Math.min(1, (d - tol) / Math.max(1, softTol - tol)));
            data[p * 4 + 3] = Math.round(data[p * 4 + 3] * alphaRatio);
          }
        }

        ctx.putImageData(imageData, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          removedPct: Math.round((removedPixels / (w * h)) * 100),
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Impossibile elaborare immagine per rimozione sfondo'));
    img.src = imgSrc;
  });
}
