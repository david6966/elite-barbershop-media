// First-person child arms attached to the camera.
import * as THREE from 'three';
import { toon, mesh, group, G } from '../lib/core.js';
import * as T from '../lib/textures.js';

export function povArms(scene, cam) {
  const skin = toon(0xf0c6a4);
  const sleeve = toon(0xffffff, { map: T.embroideredCloth({ seed: 36, bands: [0.2, 0.75], thread: ['#a61d1d', '#203a6a'] }) });
  const arms = {};
  for (const side of ['R', 'L']) {
    const s = side === 'R' ? 1 : -1;
    const root = group(cam, { name: 'pov' + side });
    const hand = group(root);
    // palm
    mesh(G.sph(0.045, 14, 10), skin, { scale: [1, 0.55, 1.15], parent: hand, cast: false });
    // fingers (curled forward)
    for (let i = 0; i < 4; i++) {
      const f = group(hand, { pos: [(i - 1.5) * 0.019 * s, 0.0, -0.045], rot: [0.5, 0, 0] });
      mesh(G.cap(0.0095, 0.028, 3, 6), skin, { pos: [0, 0, -0.015], rot: [Math.PI / 2, 0, 0], parent: f, cast: false });
    }
    const th = group(hand, { pos: [-0.04 * s, 0.0, -0.01], rot: [0, s * 0.7, 0] });
    mesh(G.cap(0.011, 0.03, 3, 6), skin, { pos: [0, 0, -0.02], rot: [Math.PI / 2, 0, 0], parent: th, cast: false });
    // forearm + sleeve going back toward the camera
    const arm = group(hand, { pos: [0, 0, 0.03] });
    mesh(G.cap(0.032, 0.16, 4, 10), skin, { pos: [0, 0, 0.09], rot: [Math.PI / 2, 0, 0], parent: arm, cast: false });
    mesh(G.cyl(0.05, 0.058, 0.4, 14), sleeve, { pos: [0, 0, 0.36], rot: [Math.PI / 2, 0, 0], parent: arm, cast: false });
    mesh(G.cyl(0.052, 0.052, 0.035, 14), toon(0xa61d1d), { pos: [0, 0, 0.17], rot: [Math.PI / 2, 0, 0], parent: arm, cast: false });
    root.visible = false;
    arms[side] = { root, hand };
  }
  return {
    arms,
    // pose: {pos:[x,y,z] camera space of the hand, rot:[x,y,z]}
    set(side, p) {
      const a = arms[side];
      if (!p) { a.root.visible = false; return; }
      a.root.visible = true;
      a.hand.position.set(...p.pos);
      a.hand.rotation.set(...(p.rot || [0, 0, 0]));
    },
    hide() { arms.R.root.visible = false; arms.L.root.visible = false; },
  };
}
