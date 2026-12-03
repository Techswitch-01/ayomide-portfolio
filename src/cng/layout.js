// Where each part of the kit sits, in metres-ish scene units, inside the car body in Car.jsx. The car's rear (boot) is on the
// left (-x), the engine bay on the right (+x). `focus` is the point the camera looks at for that
// part and `view` is the camera offset from it.

import * as THREE from 'three';

export const PALETTE = {
    ink: '#06060b',
    straw: '#f2c27b',
    bronze: '#d9822f',
    violet: '#5b3df5',
    blue: '#2f6bff',
};

export const POS = {
    cylinder: [-3.1, 0.25, 0],
    cylValve: [-3.1, 0.25, 1.32],
    fill: [0.55, 0.55, 1.15],
    reducer: [1.35, 0.15, 0.45],
    filter: [2.05, 0.15, -0.05],
    rail: [2.85, 0.62, -0.55],
    sensor: [2.85, 0.92, -1.12],
    ecu: [1.55, 0.95, -1.45],
    switch: [0.1, 1.55, -1.75],
    manifold: [2.85, 0.05, -0.55],
};

// High-pressure line: cylinder valve, down under the floor, forward, up into the reducer
export const HP_CURVE = new THREE.CatmullRomCurve3(
    [
        [-3.1, 0.25, 1.42],
        [-2.95, -0.35, 1.45],
        [-2.4, -0.62, 1.3],
        [-0.6, -0.66, 1.18],
        [0.75, -0.5, 1.05],
        [1.15, -0.1, 0.8],
        [1.35, 0.15, 0.68],
    ].map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    0.4
);

// Filling valve tees into the high-pressure line just before the reducer
export const FILL_CURVE = new THREE.CatmullRomCurve3(
    [
        [0.55, 0.55, 1.05],
        [0.6, 0.2, 1.08],
        [0.78, -0.3, 1.04],
        [0.85, -0.47, 1.02],
    ].map((p) => new THREE.Vector3(...p))
);

// Low-pressure hose: reducer, filter, rail
export const LP_CURVE = new THREE.CatmullRomCurve3(
    [
        [1.35, 0.15, 0.25],
        [1.6, 0.18, 0.1],
        [1.85, 0.15, -0.05],
        [2.25, 0.15, -0.05],
        [2.55, 0.35, -0.2],
        [2.85, 0.62, -0.06],
    ].map((p) => new THREE.Vector3(...p))
);

export const STOPS = {
    overview: { focus: [0, 0.3, 0], view: [1.6, 6.6, 15.6] },
    fill: { focus: POS.fill, view: [1.3, 1.2, 3.3] },
    cylinder: { focus: POS.cylinder, view: [2.2, 1.9, 5.0] },
    line: { focus: [-1.0, -0.5, 1.1], view: [0.8, 1.4, 5.2] },
    reducer: { focus: POS.reducer, view: [1.4, 1.3, 3.2] },
    filter: { focus: POS.filter, view: [1.1, 1.1, 2.9] },
    rail: { focus: POS.rail, view: [2.3, 1.6, 3.1] },
    sensor: { focus: POS.sensor, view: [1.9, 1.1, 2.4] },
    ecu: { focus: POS.ecu, view: [0.8, 2.0, 3.6] },
    switch: { focus: POS.switch, view: [0.5, 1.0, 2.8] },
};

// Firing order for a four-cylinder engine: which injector (0-3) fires on each beat
export const FIRING_ORDER = [0, 2, 3, 1];
