// Rendert klein, zieht 1-Pixel-Konturen, dunkelt Ecken ab und lässt Helles leuchten.
import * as THREE from 'three/webgpu';
import { dot, max, mix, mrt, normalView, output, pass, screenUV, smoothstep, step, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { GRID, GROUND_ID, SPRITE_ID } from './look.js';

const CORNER = { radius: 1.3, samples: 16, strength: .85 }, GLOW = { strength: .5, radius: .5, threshold: .92 };

export async function createPipeline(canvas) {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false });
  renderer.setPixelRatio(1);
  renderer.setSize(GRID.w, GRID.h, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  await renderer.init();
  renderer.info.autoReset = false; // zählt über alle Durchgänge eines Bildes, zurückgesetzt wird in start.js

  const outline = uniform(1), corners = uniform(0), glow = uniform(0), graded = uniform(1), texel = uniform(new THREE.Vector2(1 / GRID.w, 1 / GRID.h)), views = new Map();
  let fine = 1;

  // Farbstimmung: kühle Tiefen, warme Lichter und dunklere Ränder lenken den Blick in die Mitte.
  function grade(picture) {
    const bright = smoothstep(.02, .55, dot(picture, vec3(.3, .55, .15))), toned = picture.mul(mix(vec3(.8, .9, 1.14), vec3(1.1, 1.02, .9), bright));
    const edge = smoothstep(.34, .8, screenUV.sub(.5).mul(vec2(1, .92)).length());
    return mix(picture, toned.mul(edge.mul(-.55).add(1)), graded);
  }

  // Jede Kamera bekommt ihre eigene Kette, weil die Eckenabdunklung fest an einer Kamera hängt.
  function createView(camera) {
    const scenePass = pass(new THREE.Scene(), camera);
    // Regen und Lichtschein mischen sich auch bei Kennung und Richtung nach ihrem Material. three.js liest diese Regel nur hier, nicht am Material.
    const targets = mrt({ output, objectId: vec4(0, 0, 0, 1), normal: vec4(normalView, 1) });
    for (const name of ['objectId', 'normal']) targets.setBlendMode(name, new THREE.BlendMode(THREE.MaterialBlending));
    scenePass.setMRT(targets);
    const color = scenePass.getTextureNode('output'), ids = scenePass.getTextureNode('objectId'), corner = ao(scenePass.getTextureNode('depth'), scenePass.getTextureNode('normal'), camera);
    corner.radius.value = CORNER.radius;
    corner.samples.value = CORNER.samples;
    // Bei doppelter Auflösung liegt die Bildmitte zwischen vier Punkten: Kennungen brauchen einen echten Punkt.
    const at = (x, y) => ids.sample(screenUV.add(texel.mul(vec2(x + .25, y + .25)))).r, own = at(0, 0), visible = ids.sample(screenUV.add(texel.mul(.25))).g.oneMinus();
    const edges = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => step(.5, own.sub(at(x, y)))).reduce((a, b) => a.max(b));
    const edge = edges.mul(step(GROUND_ID + .5, own)).mul(step(own, SPRITE_ID - 1)).mul(outline).mul(visible);
    // Die Abdunklung rauscht. Gemittelt wird nur über Nachbarn derselben Fläche.
    let dark = vec2(0);
    for (let y = -2; y < 2; y++) for (let x = -2; x < 2; x++) {
      const same = step(own.sub(at(x, y)).abs(), .5);
      dark = dark.add(vec2(corner.getTextureNode().sample(screenUV.add(texel.mul(vec2(x + .5, y + .5)))).r, 1).mul(same));
    }
    // Weit weg reicht die Tiefengenauigkeit nicht, dort entstünden Streifen. Die Bauansicht hat keine Ferne.
    const close = camera.isPerspectiveCamera ? smoothstep(42, 24, scenePass.getViewZNode().negate()) : 1;
    const isScene = step(.5, own).mul(step(own, SPRITE_ID - 1)), shade = mix(1, dark.x.div(max(dark.y, 1)), corners.mul(isScene).mul(close).mul(visible));
    const base = color.sample(screenUV).rgb.mul(shade), ink = base.mul(.16).add(vec4(.018, .007, .004, 0).rgb);
    const light = bloom(color, GLOW.strength, GLOW.radius, GLOW.threshold);
    return { scenePass, pipeline: new THREE.RenderPipeline(renderer, vec4(grade(mix(base, ink, edge).add(light.rgb.mul(glow))), 1)) };
  }

  return {
    renderer,
    isWebGPU: Boolean(renderer.backend.isWebGPUBackend),
    setOutline: (on) => { outline.value = on ? 1 : 0; },
    setEffects({ ecken, leuchten, glatt, stimmung }) {
      graded.value = stimmung ? 1 : 0;
      corners.value = ecken ? CORNER.strength : 0;
      glow.value = leuchten ? 1 : 0;
      fine = glatt ? 2 : 1;
    },
    setGrid({ w, h }) {
      renderer.setSize(w, h, false);
      texel.value.set(1 / w, 1 / h);
    },
    render(scene, camera) {
      if (!views.has(camera)) views.set(camera, createView(camera));
      const { scenePass, pipeline } = views.get(camera);
      scenePass.scene = scene;
      if (scenePass.getResolutionScale() !== fine) scenePass.setResolutionScale(fine);
      pipeline.render();
    },
  };
}
