// The kit, built from primitives rather than a downloaded model, so every part is exactly the
// shape and place the page describes. Lit like the homepage world: straw and violet light
// formers around a dark room.

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Html, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { PALETTE, POS, HP_CURVE, FILL_CURVE, LP_CURVE, STOPS, FIRING_ORDER } from './layout.js';

const Y = new THREE.Vector3(0, 1, 0);
const RAIL_Z = [-0.88, -0.66, -0.44, -0.22];
const START_GAS = 0.6; // seconds after "start" when the reducer solenoid opens
const START_INJECTORS = 2.9; // when gas reaches the rail

function useMaterials() {
    return useMemo(() => ({
        steel: new THREE.MeshStandardMaterial({ color: '#c9ccd4', metalness: 1, roughness: 0.26 }),
        darkSteel: new THREE.MeshStandardMaterial({ color: '#4d4e57', metalness: 0.9, roughness: 0.42 }),
        paint: new THREE.MeshPhysicalMaterial({ color: PALETTE.bronze, metalness: 0.25, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12 }),
        brass: new THREE.MeshStandardMaterial({ color: PALETTE.straw, metalness: 1, roughness: 0.2 }),
        plastic: new THREE.MeshStandardMaterial({ color: '#1c1a24', metalness: 0.1, roughness: 0.5 }),
        rubber: new THREE.MeshStandardMaterial({ color: '#101014', roughness: 0.85 }),
        alu: new THREE.MeshStandardMaterial({ color: '#b4b7c0', metalness: 0.8, roughness: 0.34 }),
        coolant: new THREE.MeshStandardMaterial({ color: '#2a2260', roughness: 0.7 }),
        solenoid: new THREE.MeshStandardMaterial({ color: '#25232c', metalness: 0.4, roughness: 0.4, emissive: PALETTE.straw, emissiveIntensity: 0 }),
        ledOff: new THREE.MeshStandardMaterial({ color: '#2a2830', emissive: PALETTE.straw, emissiveIntensity: 0 }),
        injectors: RAIL_Z.map(() => new THREE.MeshStandardMaterial({ color: '#2a2833', metalness: 0.5, roughness: 0.35, emissive: PALETTE.blue, emissiveIntensity: 0 })),
        ghost: new THREE.LineBasicMaterial({ color: PALETTE.straw, transparent: true, opacity: 0.22 }),
        hpGas: new THREE.MeshBasicMaterial({ color: PALETTE.straw, toneMapped: false }),
        lpGas: new THREE.MeshBasicMaterial({ color: '#6f9bff', toneMapped: false }),
    }), []);
}

function Tube({ curve, radius, material, segments = 160 }) {
    const geometry = useMemo(() => new THREE.TubeGeometry(curve, segments, radius, 14, false), [curve, radius, segments]);
    return <mesh geometry={geometry} material={material} />;
}

function Wire({ points, material, radius = 0.012 }) {
    const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), [points]);
    return <Tube curve={curve} radius={radius} material={material} segments={60} />;
}

// A clickable part with its numbered pin
function Part({ id, num, label, active, onSelect, children }) {
    return (
        <group
            onClick={(e) => {
                e.stopPropagation();
                if (e.delta > 6) return; // that was a drag, not a tap
                onSelect(id);
            }}
            onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
                document.body.style.cursor = '';
            }}
        >
            {children}
            <Html position={label} center zIndexRange={[20, 0]}>
                <button type="button" tabIndex={-1} className={`kit-pin${active ? ' is-active' : ''}`} onClick={() => onSelect(id)}>
                    {String(num).padStart(2, '0')}
                </button>
            </Html>
        </group>
    );
}

function Cylinder({ m }) {
    const [x, y, z] = POS.cylinder;
    return (
        <group position={[x, y, z]}>
            <mesh rotation-x={Math.PI / 2} material={m.paint}>
                <capsuleGeometry args={[0.42, 1.7, 12, 40]} />
            </mesh>
            {[-0.5, 0.5].map((dz) => (
                <mesh key={dz} position-z={dz} material={m.darkSteel}>
                    <torusGeometry args={[0.43, 0.028, 10, 48]} />
                </mesh>
            ))}
            {/* cradle under the straps */}
            {[-0.5, 0.5].map((dz) => (
                <mesh key={`c${dz}`} position={[0, -0.47, dz]} material={m.darkSteel}>
                    <boxGeometry args={[0.95, 0.05, 0.08]} />
                </mesh>
            ))}
            {/* cylinder valve with its shut-off handle */}
            <mesh position-z={1.32} rotation-x={Math.PI / 2} material={m.brass}>
                <cylinderGeometry args={[0.09, 0.11, 0.16, 6]} />
            </mesh>
            <mesh position={[0, 0.13, 1.33]} material={m.plastic}>
                <cylinderGeometry args={[0.025, 0.025, 0.14, 12]} />
            </mesh>
            <mesh position={[0, 0.21, 1.33]} rotation-z={Math.PI / 2} material={m.plastic}>
                <cylinderGeometry args={[0.03, 0.03, 0.2, 12]} />
            </mesh>
        </group>
    );
}

function Line({ m }) {
    const clips = useMemo(() => [0.25, 0.45, 0.65].map((u) => HP_CURVE.getPointAt(u)), []);
    return (
        <group>
            <Tube curve={HP_CURVE} radius={0.022} material={m.steel} />
            {clips.map((p, i) => (
                <mesh key={i} position={p} material={m.plastic}>
                    <boxGeometry args={[0.08, 0.07, 0.08]} />
                </mesh>
            ))}
        </group>
    );
}

function FillValve({ m }) {
    const [x, y, z] = POS.fill;
    return (
        <group>
            <Tube curve={FILL_CURVE} radius={0.02} material={m.steel} segments={60} />
            <group position={[x, y, z]}>
                <mesh material={m.brass}>
                    <cylinderGeometry args={[0.07, 0.07, 0.22, 24]} />
                </mesh>
                <mesh position-y={-0.08} material={m.brass}>
                    <cylinderGeometry args={[0.1, 0.1, 0.06, 6]} />
                </mesh>
                <mesh position-y={0.14} material={m.rubber}>
                    <cylinderGeometry args={[0.08, 0.08, 0.06, 24]} />
                </mesh>
            </group>
        </group>
    );
}

function Reducer({ m }) {
    const [x, y, z] = POS.reducer;
    return (
        <group>
            <group position={[x, y, z]}>
                <mesh rotation-x={Math.PI / 2} material={m.alu}>
                    <cylinderGeometry args={[0.3, 0.3, 0.22, 40]} />
                </mesh>
                {[-0.06, 0, 0.06].map((dz) => (
                    <mesh key={dz} position-z={dz} rotation-x={Math.PI / 2} material={m.darkSteel}>
                        <cylinderGeometry args={[0.32, 0.32, 0.015, 40]} />
                    </mesh>
                ))}
                {/* inlet fitting and the solenoid that shuts the gas off */}
                <mesh position-z={0.17} rotation-x={Math.PI / 2} material={m.brass}>
                    <cylinderGeometry args={[0.05, 0.05, 0.12, 6]} />
                </mesh>
                <mesh position={[0, 0.16, 0.17]} material={m.solenoid}>
                    <cylinderGeometry args={[0.065, 0.065, 0.2, 24]} />
                </mesh>
                {/* outlet */}
                <mesh position-z={-0.16} rotation-x={Math.PI / 2} material={m.brass}>
                    <cylinderGeometry args={[0.04, 0.04, 0.1, 6]} />
                </mesh>
            </group>
            {/* coolant in and out */}
            <Wire points={[[1.62, 0.24, 0.45], [1.9, 0.1, 0.62], [2.3, -0.2, 0.5], [2.5, -0.3, 0.25]]} material={m.coolant} radius={0.03} />
            <Wire points={[[1.62, 0.05, 0.45], [1.85, -0.15, 0.55], [2.25, -0.38, 0.35], [2.45, -0.42, 0.1]]} material={m.coolant} radius={0.03} />
        </group>
    );
}

function Filter({ m }) {
    const [x, y, z] = POS.filter;
    return (
        <group>
            <Tube curve={LP_CURVE} radius={0.03} material={m.rubber} segments={90} />
            <mesh position={[x, y, z]} rotation-z={Math.PI / 2} material={m.alu}>
                <cylinderGeometry args={[0.09, 0.09, 0.34, 28]} />
            </mesh>
            {[-0.19, 0.19].map((dx) => (
                <mesh key={dx} position={[x + dx, y, z]} rotation-z={Math.PI / 2} material={m.brass}>
                    <cylinderGeometry args={[0.04, 0.04, 0.05, 6]} />
                </mesh>
            ))}
        </group>
    );
}

function Rail({ m }) {
    const [x, y, z] = POS.rail;
    return (
        <group>
            <RoundedBox args={[0.16, 0.14, 0.9]} radius={0.035} smoothness={4} position={[x, y, z]} material={m.alu} />
            {[-0.42, 0.42].map((dz) => (
                <mesh key={dz} position={[x, y, z + dz]} rotation-x={Math.PI / 2} material={m.brass}>
                    <cylinderGeometry args={[0.035, 0.035, 0.08, 6]} />
                </mesh>
            ))}
            {RAIL_Z.map((iz, i) => (
                <group key={iz} position={[x, 0, iz]}>
                    <mesh position-y={0.47} material={m.injectors[i]}>
                        <cylinderGeometry args={[0.045, 0.045, 0.16, 20]} />
                    </mesh>
                    <mesh position-y={0.27} material={m.rubber}>
                        <cylinderGeometry args={[0.018, 0.018, 0.26, 10]} />
                    </mesh>
                    {/* nozzle in the intake runner */}
                    <mesh position-y={0.11} material={m.brass}>
                        <cylinderGeometry args={[0.025, 0.025, 0.08, 6]} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

function Sensor({ m }) {
    const [x, y, z] = POS.sensor;
    return (
        <group>
            <mesh position={[x, y, z]} material={m.plastic}>
                <boxGeometry args={[0.16, 0.12, 0.14]} />
            </mesh>
            <mesh position={[x, y + 0.09, z]} material={m.darkSteel}>
                <boxGeometry args={[0.08, 0.06, 0.06]} />
            </mesh>
            <Wire points={[[x, y - 0.06, z], [x, 0.78, -1.05], [x, 0.66, -1.0]]} material={m.rubber} radius={0.014} />
        </group>
    );
}

function Ecu({ m }) {
    const [x, y, z] = POS.ecu;
    return (
        <group>
            <RoundedBox args={[0.7, 0.1, 0.5]} radius={0.03} smoothness={4} position={[x, y, z]} material={m.alu} />
            {[-0.24, -0.12, 0, 0.12, 0.24].map((dx) => (
                <mesh key={dx} position={[x + dx, y + 0.08, z]} material={m.darkSteel}>
                    <boxGeometry args={[0.03, 0.06, 0.44]} />
                </mesh>
            ))}
            <mesh position={[x + 0.38, y, z]} material={m.plastic}>
                <boxGeometry args={[0.07, 0.08, 0.3]} />
            </mesh>
            {/* loom to the injectors, the sensor, the reducer solenoid and the switch */}
            <Wire points={[[x + 0.42, y, z + 0.1], [2.3, 1.1, -1.0], [2.85, 0.78, -0.75]]} material={m.rubber} />
            <Wire points={[[x + 0.42, y, z - 0.1], [2.4, 1.25, -1.2], [2.85, 1.0, -1.12]]} material={m.rubber} />
            <Wire points={[[x + 0.42, y - 0.03, z], [1.9, 0.9, -0.4], [1.5, 0.6, 0.3], [1.35, 0.42, 0.62]]} material={m.rubber} />
            <Wire points={[[x - 0.35, y, z - 0.1], [0.8, 1.5, -1.7], [0.27, 1.55, -1.75]]} material={m.rubber} />
        </group>
    );
}

function Switch({ m, leds }) {
    const [x, y, z] = POS.switch;
    return (
        <group position={[x, y, z]} rotation-x={-0.35}>
            <RoundedBox args={[0.34, 0.2, 0.08]} radius={0.03} smoothness={4} material={m.plastic} />
            {[0, 1, 2, 3].map((i) => (
                <mesh key={i} position={[-0.1 + i * 0.05, 0.04, 0.045]} material={leds}>
                    <sphereGeometry args={[0.014, 12, 12]} />
                </mesh>
            ))}
            <mesh position={[0.1, -0.03, 0.05]} material={m.darkSteel}>
                <cylinderGeometry args={[0.035, 0.035, 0.03, 20]} />
            </mesh>
        </group>
    );
}

// Faint outline of the car and engine, for scale and orientation
function Ghost({ m }) {
    const footprint = useMemo(() => new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(
            [[-3.9, -2.1], [3.7, -2.1], [3.7, 2.1], [-3.9, 2.1], [-3.9, -2.1]].map(([px, pz]) => new THREE.Vector3(px, -0.95, pz))
        ),
        m.ghost
    ), [m]);
    // the firewall between cabin and engine bay
    const bulkhead = useMemo(() => new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.9, -0.95, -2.1), new THREE.Vector3(0.9, -0.95, 2.1)]),
        m.ghost
    ), [m]);
    const block = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1.0, 0.8, 1.4)), []);
    const plenum = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(0.28, 0.32, 1.15)), []);
    return (
        <group>
            <primitive object={footprint} />
            <primitive object={bulkhead} />
            <lineSegments geometry={block} material={m.ghost} position={[2.9, -0.5, -0.55]} />
            <lineSegments geometry={plenum} material={m.ghost} position={[3.38, 0.04, -0.55]} />
            {RAIL_Z.map((iz) => (
                <mesh key={iz} position={[3.08, 0.04, iz]} rotation-z={Math.PI / 2} material={m.alu}>
                    <cylinderGeometry args={[0.055, 0.055, 0.5, 18]} />
                </mesh>
            ))}
            <Html position={[-3.1, -0.95, 2.35]} center zIndexRange={[5, 0]}>
                <span className="kit-zone">Boot</span>
            </Html>
            <Html position={[2.6, -0.95, 2.35]} center zIndexRange={[5, 0]}>
                <span className="kit-zone">Engine bay</span>
            </Html>
        </group>
    );
}

// The engine's start time, taken from the render clock the first frame after "start"
function sinceStart(startedAt, running, t) {
    if (!running) {
        startedAt.current = null;
        return -1;
    }
    if (startedAt.current === null) startedAt.current = t;
    return t - startedAt.current;
}

// Gas moving through the lines while the engine runs on CNG
function Flow({ m, running, startedAt, reduced }) {
    const N = 28;
    const refs = useRef([]);
    const split = useMemo(() => {
        const a = HP_CURVE.getLength();
        return a / (a + LP_CURVE.getLength());
    }, []);
    const tmp = useMemo(() => new THREE.Vector3(), []);

    useFrame((state) => {
        const t = state.clock.elapsedTime;
        const since = sinceStart(startedAt, running, t);
        const front = reduced ? 1 : THREE.MathUtils.clamp((since - START_GAS) / (START_INJECTORS - START_GAS), 0, 1);
        refs.current.forEach((mesh, i) => {
            if (!mesh) return;
            const u = (i / N + (reduced ? 0 : t * 0.16)) % 1;
            const show = running && u <= front;
            mesh.visible = show;
            if (!show) return;
            if (u < split) HP_CURVE.getPointAt(u / split, tmp);
            else LP_CURVE.getPointAt((u - split) / (1 - split), tmp);
            mesh.position.copy(tmp);
            mesh.material = u < split ? m.hpGas : m.lpGas;
        });
    });

    return Array.from({ length: N }, (_, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)} visible={false} material={m.hpGas}>
            <sphereGeometry args={[0.034, 12, 12]} />
        </mesh>
    ));
}

// Solenoid, dashboard LEDs and injectors respond to the engine state
function Signals({ m, running, startedAt, reduced }) {
    useFrame((state, dt) => {
        const t = state.clock.elapsedTime;
        const since = sinceStart(startedAt, running, t);
        const k = 1 - Math.exp(-dt * 18);

        const solenoid = running && (reduced || since > START_GAS) ? 1.6 : 0;
        m.solenoid.emissiveIntensity += (solenoid - m.solenoid.emissiveIntensity) * k;

        const led = running ? 2.2 : 0;
        m.ledOff.emissiveIntensity += (led - m.ledOff.emissiveIntensity) * k;

        const firing = running && (reduced || since > START_INJECTORS);
        const beat = reduced ? -1 : FIRING_ORDER[Math.floor(t * 6) % 4];
        m.injectors.forEach((mat, i) => {
            const target = !firing ? 0 : reduced ? 0.9 : i === beat ? 3.2 : 0.15;
            mat.emissiveIntensity += (target - mat.emissiveIntensity) * (reduced ? 1 : k);
        });
    });
    return null;
}

// Camera: glides to whichever part is selected. Dragging turns the kit, not the camera.
function Rig({ stop, turn, kit, reduced }) {
    const camera = useThree((s) => s.camera);
    const size = useThree((s) => s.size);
    const look = useRef(new THREE.Vector3(...STOPS.overview.focus));
    const first = useRef(true);
    const v = useMemo(() => ({ focus: new THREE.Vector3(), pos: new THREE.Vector3(), view: new THREE.Vector3() }), []);

    // Keep the kit clear of the panel: on wide screens the panel sits right. On phones the panel
    // is a bottom sheet that grows when a part is open, so the part is lifted above it.
    const touring = stop !== 'overview';
    useEffect(() => {
        const { width: w, height: h } = size;
        if (w >= 900) camera.setViewOffset(w, h, Math.min(230, w * 0.15), -h * 0.06, w, h);
        else camera.setViewOffset(w, h, 0, touring ? h * 0.17 : -h * 0.02, w, h);
        camera.updateProjectionMatrix();
    }, [size, camera, touring]);

    useFrame((_, dt) => {
        const s = STOPS[stop] || STOPS.overview;
        const turnK = reduced ? 1 : 1 - Math.exp(-dt * 6);
        turn.current.now += (turn.current.target - turn.current.now) * turnK;
        if (kit.current) kit.current.rotation.y = turn.current.now;

        // Narrow screens need the camera further back to fit the same subject
        const aspect = size.width / Math.max(size.height * (size.width >= 900 ? 1 : 0.6), 1);
        const zoom = stop === 'overview' ? THREE.MathUtils.clamp(1.75 / aspect, 1, 2.6) : THREE.MathUtils.clamp(1.1 / aspect, 1, 1.8);

        v.focus.set(...s.focus).applyAxisAngle(Y, turn.current.now);
        v.view.set(...s.view).multiplyScalar(zoom);
        v.pos.copy(v.focus).add(v.view);

        const a = reduced || first.current ? 1 : 1 - Math.exp(-dt * 2.4);
        camera.position.lerp(v.pos, a);
        look.current.lerp(v.focus, a);
        camera.lookAt(look.current);
        first.current = false;
    });
    return null;
}

// Drag anywhere on the canvas to turn the kit
function DragToTurn({ turn }) {
    const gl = useThree((s) => s.gl);
    useEffect(() => {
        const el = gl.domElement;
        let x = null;
        const down = (e) => { x = e.clientX; };
        const move = (e) => {
            if (x === null) return;
            turn.current.target = THREE.MathUtils.clamp(turn.current.target + (e.clientX - x) * 0.006, -1.3, 1.3);
            x = e.clientX;
        };
        const up = () => { x = null; };
        el.addEventListener('pointerdown', down);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        return () => {
            el.removeEventListener('pointerdown', down);
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
        };
    }, [gl, turn]);
    return null;
}

export default function KitCanvas({ parts, active, onSelect, running, startedAt, turn, reduced, compact }) {
    const m = useMaterials();
    const kit = useRef();
    const stop = active >= 0 ? parts[active].id : 'overview';
    const num = (id) => parts.findIndex((p) => p.id === id) + 1;
    const pin = (id) => ({ id, num: num(id), active: stop === id, onSelect });

    return (
        <Canvas
            dpr={compact ? [1, 1.5] : [1, 2]}
            camera={{ fov: 34, near: 0.1, far: 80, position: [0.4, 3.2, 7.4] }}
            gl={{ antialias: true, alpha: true }}
            onPointerMissed={() => (document.body.style.cursor = '')}
        >
            <ambientLight intensity={0.5} />
            <directionalLight position={[3, 6, 4]} intensity={2.2} color="#fff3df" />
            <directionalLight position={[-4, 2, 6]} intensity={0.8} color="#c9c2ff" />
            <Environment resolution={256} frames={1}>
                <Lightformer form="rect" intensity={3} color="#fff4e2" position={[0, 5, -2]} scale={[10, 1.5, 1]} />
                <Lightformer form="rect" intensity={2.2} color={PALETTE.violet} position={[-6, 1, 1]} rotation-y={Math.PI / 2} scale={[8, 2.5, 1]} />
                <Lightformer form="rect" intensity={2.6} color={PALETTE.straw} position={[6, 0, 1]} rotation-y={-Math.PI / 2} scale={[8, 2.5, 1]} />
                <Lightformer form="ring" intensity={1.4} color="#ffffff" position={[0, 1, 7]} scale={3} />
                <Lightformer form="rect" intensity={1.6} color="#fff4e2" position={[0, 0, 8]} scale={[10, 3, 1]} />
            </Environment>

            <group ref={kit}>
                <Ghost m={m} />
                <Part {...pin('fill')} label={[POS.fill[0], POS.fill[1] + 0.32, POS.fill[2]]}><FillValve m={m} /></Part>
                <Part {...pin('cylinder')} label={[POS.cylinder[0], POS.cylinder[1] + 0.68, POS.cylinder[2]]}><Cylinder m={m} /></Part>
                <Part {...pin('line')} label={[-1.0, -0.42, 1.2]}><Line m={m} /></Part>
                <Part {...pin('reducer')} label={[POS.reducer[0], POS.reducer[1] + 0.52, POS.reducer[2]]}><Reducer m={m} /></Part>
                <Part {...pin('filter')} label={[POS.filter[0], POS.filter[1] + 0.26, POS.filter[2]]}><Filter m={m} /></Part>
                <Part {...pin('rail')} label={[POS.rail[0], POS.rail[1] + 0.24, -0.3]}><Rail m={m} /></Part>
                <Part {...pin('sensor')} label={[POS.sensor[0], POS.sensor[1] + 0.26, POS.sensor[2]]}><Sensor m={m} /></Part>
                <Part {...pin('ecu')} label={[POS.ecu[0], POS.ecu[1] + 0.26, POS.ecu[2]]}><Ecu m={m} /></Part>
                <Part {...pin('switch')} label={[POS.switch[0], POS.switch[1] + 0.24, POS.switch[2]]}><Switch m={m} leds={m.ledOff} /></Part>
                <Flow m={m} running={running} startedAt={startedAt} reduced={reduced} />
            </group>

            <Signals m={m} running={running} startedAt={startedAt} reduced={reduced} />
            <Rig stop={stop} turn={turn} kit={kit} reduced={reduced} />
            <DragToTurn turn={turn} />
        </Canvas>
    );
}
