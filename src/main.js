import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import 'lenis/dist/lenis.css';
import './styles.css';

import Lenis from 'lenis';
import { initGlass } from './glass.js';
import { trackChapters } from './chapters.js';
import { initPage } from './page.js';
import { detect, goLite, onDowngrade } from './tier.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const compact = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
const { lite, webgl } = detect();

if (lite) document.documentElement.classList.add('lite');
if (!webgl) document.documentElement.classList.add('no-webgl');

// Native scrolling runs off the main thread; Lenis is a nicety for machines with headroom
let lenis = null;
if (!reduced && !lite) {
    lenis = new Lenis({ autoRaf: true, anchors: { offset: -96 } });
    onDowngrade(() => {
        lenis.destroy();
        lenis = null;
    });
}

initPage({ lenis: () => lenis, reduced, stillClips: (lite && compact) || !!navigator.connection?.saveData });
initGlass({ compact: compact || lite });
trackChapters();

// WebGL loads after the page is usable, in its own chunk, and only where it will run smoothly
if (!lite) {
    import('./islands.jsx').then(({ mountWorld, mountLiquidLogos }) => {
        const world = mountWorld(document.getElementById('world'), { reduced, compact, onGiveUp: goLite });
        const logos = mountLiquidLogos(document.querySelectorAll('[data-liquid-logo]'), { reduced });
        onDowngrade(() => {
            world.unmount();
            logos.unmount();
        });
    });
}
