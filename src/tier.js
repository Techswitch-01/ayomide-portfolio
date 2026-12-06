// Lite mode: decided once, before anything heavy loads.
//
// The full page runs a live WebGL world, a glass mark that renders that world a second time,
// two liquid-metal shaders and frosted glass that has to re-blur the moving world every frame.
// That's smooth on a decent GPU and a slideshow on a 4GB laptop with Intel graphics. Lite
// keeps the same layout and colours with a still, CSS-drawn backdrop and solid panels.
//
// Force either mode for testing with ?lite or ?full in the URL.

function gpuName() {
    try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return null;
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return name;
    } catch {
        return null;
    }
}

export function detect() {
    const q = new URLSearchParams(location.search);
    const n = navigator;
    const net = n.connection || {};
    const gpu = gpuName();

    if (gpu === null) return { lite: true, webgl: false };
    if (q.has('lite')) return { lite: true, webgl: true };
    if (q.has('full')) return { lite: false, webgl: true };

    const lite =
        !!net.saveData ||
        /2g$/.test(net.effectiveType || '') ||
        // Chromium only; rounded down, so a 4GB machine reports 4
        (n.deviceMemory !== undefined && n.deviceMemory <= 4) ||
        // Software rendering: the CPU is drawing every pixel
        /swiftshader|llvmpipe|software|basic render/i.test(gpu) ||
        // Older integrated graphics paired with a low-core CPU
        ((n.hardwareConcurrency || 8) <= 4 && /intel/i.test(gpu));
    return { lite, webgl: true };
}

// Switch a running page to lite: called when the frame rate says the device can't keep up
const downgraders = [];
export function onDowngrade(fn) {
    downgraders.push(fn);
}
export function goLite() {
    const root = document.documentElement;
    if (root.classList.contains('lite')) return;
    root.classList.add('lite');
    root.classList.remove('has-refraction');
    downgraders.splice(0).forEach((fn) => fn());
}
