// React islands: the page itself is static HTML; only the WebGL pieces are React.

import { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { LiquidMetal } from '@paper-design/shaders-react';
import World from './world/World.jsx';

const MARK = '/assets/logo-mark.svg';

// Returns a handle so lite mode can switch the world off
export function mountWorld(el, opts) {
    const root = createRoot(el);
    root.render(<World {...opts} />);
    return { unmount: () => root.unmount() };
}

// The mark in liquid metal (paper-design/shaders), a warm chrome. The flat mark stays
// on screen while the shader prepares the image.
export function mountLiquidLogos(els, { reduced }) {
    const roots = [...els].map((el) => {
        const root = createRoot(el);
        root.render(
            <Suspense fallback={<img src={MARK} alt="" />}>
                <LiquidMetal
                    image={MARK}
                    suspendWhenProcessingImage
                    colorBack="#00000000"
                    colorTint="#ffe9c9"
                    repetition={2.2}
                    softness={0.12}
                    shiftRed={0.32}
                    shiftBlue={0.38}
                    distortion={0.08}
                    contour={0.45}
                    angle={70}
                    speed={reduced ? 0 : 0.9}
                    scale={0.92}
                    fit="contain"
                    minPixelRatio={2}
                    style={{ width: '100%', height: '100%' }}
                />
            </Suspense>
        );
        el.classList.add('is-live');
        return { el, root };
    });
    // Back to the flat mark: stops the shaders but keeps the logo on screen
    return {
        unmount: () => roots.forEach(({ el, root }) => {
            root.render(<img src={MARK} alt="" />);
            el.classList.remove('is-live');
        }),
    };
}
