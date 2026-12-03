import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import KitCanvas from './Kit.jsx';

const pad = (n) => String(n).padStart(2, '0');

function Panel({ parts, active, go }) {
    const part = parts[active];
    const heading = useRef(null);

    // Move focus to the new heading so keyboard and screen reader users follow along
    useEffect(() => {
        if (active >= 0) heading.current?.focus({ preventScroll: true });
    }, [active]);

    if (!part) {
        return (
            <section className="kit-panel panel" aria-label="Tour">
                <p className="kit-count">Sequential injection · {parts.length} parts</p>
                <h2 className="kit-name">Follow the gas</h2>
                <p className="kit-text">From the filling valve to the engine, one part at a time. Drag to turn the kit, or tap a number.</p>
                <button type="button" className="btn btn-solid kit-start" onClick={() => go(0)}>
                    Start at the {parts[0].name.toLowerCase()}
                    <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11v2h16v-2zm12 2v2h2v-2zm-2 2v2h2v-2zm-2 2v2h2v-2zm4-6V9h2v2z" /><path d="M14 15V7h2v8zm-2 2V5h2v12z" /></svg>
                </button>
                <Dots parts={parts} active={active} go={go} />
            </section>
        );
    }

    return (
        <section className="kit-panel panel" aria-label="Selected part">
            <p className="kit-count">
                <span>{pad(active + 1)}</span> / {pad(parts.length)}
            </p>
            <h2 className="kit-name" tabIndex={-1} ref={heading}>{part.name}</h2>
            <p className="kit-text">{part.what}</p>
            <div className="kit-mine-box">
                <p className="kit-role">My part · {part.role}</p>
                <p>{part.mine}</p>
            </div>
            <div className="kit-nav">
                <button type="button" className="btn btn-sm kit-ghost-btn" onClick={() => go(active - 1)}>
                    {active === 0 ? 'Overview' : 'Back'}
                </button>
                {active < parts.length - 1 ? (
                    <button type="button" className="btn btn-sm btn-solid" onClick={() => go(active + 1)}>
                        Next: {parts[active + 1].name}
                    </button>
                ) : (
                    <button type="button" className="btn btn-sm btn-solid" onClick={() => go(-1)}>
                        Back to the whole kit
                    </button>
                )}
            </div>
            <Dots parts={parts} active={active} go={go} />
        </section>
    );
}

function Dots({ parts, active, go }) {
    return (
        <ol className="kit-dots" aria-label="All parts">
            {parts.map((p, i) => (
                <li key={p.id}>
                    <button type="button" aria-current={i === active ? 'step' : undefined} aria-label={`${pad(i + 1)} ${p.name}`} onClick={() => go(i)}>
                        {pad(i + 1)}
                    </button>
                </li>
            ))}
        </ol>
    );
}

function Engine({ running, toggle, reduced }) {
    return (
        <div className="kit-engine panel">
            <button type="button" className={`kit-key${running ? ' is-on' : ''}`} aria-pressed={running} onClick={toggle}>
                <span className="kit-key-dot" aria-hidden="true" />
                {running ? 'Switch off' : 'Start on gas'}
            </button>
            <p className="kit-readout" aria-live="polite">
                {running
                    ? reduced
                        ? 'Running on CNG. Cylinder at about 200 bar, reduced to low pressure for the injectors.'
                        : 'Solenoid open. About 200 bar leaves the cylinder, the reducer drops it to low pressure, and the injectors fire 1-3-4-2.'
                    : 'Engine off. The solenoid is closed and no gas moves.'}
            </p>
        </div>
    );
}

function App({ parts, reduced, compact }) {
    const [active, setActive] = useState(-1);
    const [running, setRunning] = useState(false);
    const startedAt = useRef(null);
    const turn = useRef({ now: 0, target: 0 });

    const go = useCallback((i) => {
        const next = Math.max(-1, Math.min(parts.length - 1, i));
        turn.current.target = 0; // face the kit square-on again so the part isn't hidden
        setActive(next);
    }, [parts.length]);

    const select = useCallback((id) => go(parts.findIndex((p) => p.id === id)), [go, parts]);

    useEffect(() => {
        document.documentElement.classList.toggle('kit-touring', active >= 0);
    }, [active]);

    useEffect(() => {
        const key = (e) => {
            if (e.target.closest('input, textarea, select')) return;
            if (e.key === 'ArrowRight') go(active + 1);
            else if (e.key === 'ArrowLeft') go(active - 1);
            else if (e.key === 'Escape') go(-1);
        };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    }, [active, go]);

    return (
        <>
            <div className="kit-canvas" aria-hidden="true">
                <KitCanvas
                    parts={parts}
                    active={active}
                    onSelect={select}
                    running={running}
                    startedAt={startedAt}
                    turn={turn}
                    reduced={reduced}
                    compact={compact}
                />
            </div>
            <Panel parts={parts} active={active} go={go} />
            <Engine running={running} toggle={() => setRunning((r) => !r)} reduced={reduced} />
        </>
    );
}

export function mountKit(el, opts) {
    el.removeAttribute('aria-hidden');
    createRoot(el).render(<App {...opts} />);
}
