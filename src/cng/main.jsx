import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '../styles.css';
import './cng.css';

// The parts list in cng.html is the content. Without WebGL it stays as a plain page;
// with WebGL it becomes the panel beside the 3D kit.
const parts = [...document.querySelectorAll('#parts > li')].map((li) => {
    const mine = li.querySelector('.kit-mine');
    return {
        id: li.dataset.part,
        name: li.querySelector('h2').textContent,
        what: li.querySelector('.kit-what').textContent,
        mine: mine.textContent,
        role: mine.dataset.role,
    };
});

const hasWebGL = (() => {
    try {
        return !!document.createElement('canvas').getContext('webgl2');
    } catch {
        return false;
    }
})();

if (hasWebGL) {
    document.documentElement.classList.add('kit-3d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const compact = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
    import('./App.jsx').then(({ mountKit }) => {
        mountKit(document.getElementById('kit-root'), { parts, reduced, compact });
    });
}
