// The car around the kit, x-rayed: a saloon body built from its side profile, drawn with a
// fresnel glass shader so flat panels almost vanish and the edges catch the light. The kit
// stays readable inside it. Rear (boot) is -x, front (engine bay) is +x, as in layout.js.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { PALETTE } from './layout.js';

export const WHEELS = { rear: -2.2, front: 2.9, y: -0.62 };
const GROUND = -1.25;
const HALF_WIDTH = 1.95; // body extrusion is +-1.95, plus the bevel

// Side profile of the body, with the wheel arches cut out of the sill line
function bodyShape() {
    const s = new THREE.Shape();
    s.moveTo(4.55, -0.5);
    s.lineTo(4.66, 0.3); // front bumper
    s.bezierCurveTo(4.68, 0.7, 4.5, 0.92, 4.2, 0.96); // nose into the bonnet
    s.lineTo(1.25, 1.24); // bonnet up to the base of the windscreen
    s.bezierCurveTo(0.7, 1.7, 0.3, 2.02, -0.15, 2.1); // windscreen
    s.lineTo(-2.35, 2.08); // roof
    s.bezierCurveTo(-2.9, 2.0, -3.25, 1.4, -3.5, 1.06); // rear window
    s.lineTo(-4.45, 0.98); // boot lid
    s.bezierCurveTo(-4.7, 0.9, -4.76, 0.6, -4.72, 0.2); // tail
    s.lineTo(-4.62, -0.5); // rear bumper
    s.lineTo(4.55, -0.5); // sill: straight, so the arches don't tunnel through the whole car
    return s;
}

// Wheel arches drawn on each side panel instead of cut through the body
function archLine(x, z) {
    const r = 0.8;
    const pts = [];
    for (let i = 0; i <= 32; i++) {
        const a = Math.PI - (i / 32) * Math.PI;
        pts.push(new THREE.Vector3(x + Math.cos(a) * r, -0.5 + Math.sin(a) * r, z));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
}

// The side windows, as one outline per side
function windowLine(z) {
    const pts = [
        [1.02, 1.34],
        [0.6, 1.72],
        [0.25, 1.92],
        [-0.15, 1.98],
        [-2.3, 1.96],
        [-2.75, 1.84],
        [-3.18, 1.3],
        [-3.18, 1.22],
        [1.02, 1.34],
    ];
    return new THREE.BufferGeometry().setFromPoints(pts.map(([x, y]) => new THREE.Vector3(x, y, z)));
}

function xrayMaterial() {
    return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
            uBase: { value: new THREE.Color('#2b2452') },
            uRim: { value: new THREE.Color(PALETTE.straw) },
            uFade: { value: 1 },
        },
        vertexShader: /* glsl */ `
            varying vec3 vNormal;
            varying vec3 vView;
            void main() {
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vNormal = normalize(normalMatrix * normal);
                vView = normalize(-mv.xyz);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: /* glsl */ `
            uniform vec3 uBase;
            uniform vec3 uRim;
            uniform float uFade;
            varying vec3 vNormal;
            varying vec3 vView;
            void main() {
                float facing = abs(dot(normalize(vNormal), normalize(vView)));
                float rim = pow(1.0 - facing, 2.4);
                vec3 col = mix(uBase, uRim, rim);
                gl_FragColor = vec4(col, (0.05 + rim * 0.6) * uFade);
            }
        `,
    });
}

function Wheel({ x, z, m }) {
    const spokes = [0, 1, 2, 3, 4];
    return (
        <group position={[x, WHEELS.y, z]}>
            <mesh material={m.tyre}>
                <torusGeometry args={[0.47, 0.16, 20, 48]} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} material={m.rim}>
                <cylinderGeometry args={[0.36, 0.36, 0.14, 40]} />
            </mesh>
            <mesh position-z={Math.sign(z) * 0.08} rotation-x={Math.PI / 2} material={m.hub}>
                <cylinderGeometry args={[0.09, 0.09, 0.06, 20]} />
            </mesh>
            {spokes.map((i) => (
                <mesh key={i} position-z={Math.sign(z) * 0.075} rotation-z={(i / spokes.length) * Math.PI * 2} material={m.hub}>
                    <boxGeometry args={[0.07, 0.6, 0.03]} />
                </mesh>
            ))}
        </group>
    );
}

export default function Car({ touring }) {
    const body = useMemo(() => {
        const g = new THREE.ExtrudeGeometry(bodyShape(), {
            depth: HALF_WIDTH * 2,
            bevelEnabled: true,
            bevelThickness: 0.22,
            bevelSize: 0.18,
            bevelSegments: 8,
            curveSegments: 48,
        });
        g.translate(0, 0, -HALF_WIDTH);
        g.computeVertexNormals();
        return g;
    }, []);
    const edges = useMemo(() => new THREE.EdgesGeometry(body, 35), [body]);
    const shell = useMemo(xrayMaterial, []);
    const m = useMemo(() => ({
        edge: new THREE.LineBasicMaterial({ color: PALETTE.straw, transparent: true, opacity: 0.28 }),
        glass: new THREE.LineBasicMaterial({ color: '#c9c2ff', transparent: true, opacity: 0.35 }),
        tyre: new THREE.MeshStandardMaterial({ color: '#141317', roughness: 0.9 }),
        rim: new THREE.MeshStandardMaterial({ color: '#9a9ca5', metalness: 1, roughness: 0.3 }),
        hub: new THREE.MeshStandardMaterial({ color: '#c9ccd4', metalness: 1, roughness: 0.22 }),
    }), []);
    const sides = [HALF_WIDTH + 0.23, -HALF_WIDTH - 0.23];
    const windows = useMemo(() => sides.map((z) => new THREE.Line(windowLine(z), m.glass)), [m]);
    const arches = useMemo(() => sides.flatMap((z) => [WHEELS.rear, WHEELS.front].map((x) => new THREE.Line(archLine(x, z), m.edge))), [m]);

    // Fade the shell back a little while a part is open, so the part reads first
    const fade = useRef(1);
    useFrame((_, dt) => {
        const target = touring ? 0.55 : 1;
        fade.current += (target - fade.current) * (1 - Math.exp(-dt * 4));
        shell.uniforms.uFade.value = fade.current;
        m.edge.opacity = 0.28 * fade.current;
        m.glass.opacity = 0.35 * fade.current;
    });

    const wz = HALF_WIDTH + 0.02; // tyres sit flush with the body sides
    return (
        <group>
            <mesh geometry={body} material={shell} renderOrder={10} raycast={() => null} />
            <lineSegments geometry={edges} material={m.edge} renderOrder={11} raycast={() => null} />
            {[...windows, ...arches].map((line, i) => (
                <primitive key={i} object={line} />
            ))}
            {[WHEELS.rear, WHEELS.front].map((x) => [wz, -wz].map((z) => <Wheel key={`${x}${z}`} x={x} z={z} m={m} />))}
            <ContactShadows position={[0, GROUND, 0]} scale={[12, 6]} far={3} blur={2.4} opacity={0.55} resolution={512} frames={1} color="#000000" />
        </group>
    );
}
