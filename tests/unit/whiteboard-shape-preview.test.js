/**
 * Drags a rectangle / circle with the real js/whiteboard.js on a real 2D canvas
 * (node-canvas via jsdom, so pixels are real). Mouse events are dispatched on the canvas.
 * Run with: NODE_PATH=<dir with canvas installed> npx jest tests/unit/whiteboard-shape-preview.test.js
 */
const fs = require('fs');
const path = require('path');

let canvasAvailable = true;
try { require('canvas'); } catch (e) { canvasAvailable = false; }
const maybe = canvasAvailable ? describe : describe.skip;

function load() {
    document.body.innerHTML = '<div id="canvas-wrapper"><canvas id="whiteboard"></canvas></div>';
    const code = fs.readFileSync(path.join(__dirname, '../../js/whiteboard.js'), 'utf8');
    const Whiteboard = new Function(code + '\n; return Whiteboard;')();
    const wb = new Whiteboard('whiteboard');
    wb.offsetX = 0; wb.offsetY = 0; wb.scale = 1;
    return wb;
}

function fire(wb, type, x, y) {
    wb.canvas.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }));
}

const alpha = (wb, x, y) => wb.ctx.getImageData(x, y, 1, 1).data[3];

maybe('shape tools while dragging', () => {
    test('rect: only the final rectangle remains (control: final edge is drawn)', () => {
        const wb = load();
        wb.setTool('rect');
        fire(wb, 'mousedown', 100, 100);
        fire(wb, 'mousemove', 150, 150);
        fire(wb, 'mousemove', 200, 200);
        fire(wb, 'mousemove', 300, 300);
        fire(wb, 'mouseup', 300, 300);
        expect(alpha(wb, 200, 300)).toBeGreaterThan(0);   // bottom edge of the final rect
        expect(alpha(wb, 125, 150)).toBe(0);              // bottom edge of the 150 preview
        expect(alpha(wb, 150, 200)).toBe(0);              // bottom edge of the 200 preview
    });

    test('circle: only the final circle remains', () => {
        const wb = load();
        wb.setTool('circle');
        fire(wb, 'mousedown', 500, 500);
        fire(wb, 'mousemove', 530, 500);
        fire(wb, 'mousemove', 600, 500);
        fire(wb, 'mouseup', 600, 500);
        expect(alpha(wb, 600, 500)).toBeGreaterThan(0);   // final radius 100
        expect(alpha(wb, 530, 500)).toBe(0);              // radius-30 preview
    });

    test('shapes already on the canvas survive a later drag', () => {
        const wb = load();
        wb.setTool('draw');
        fire(wb, 'mousedown', 1000, 1000);
        fire(wb, 'mousemove', 1100, 1000);
        fire(wb, 'mouseup', 1100, 1000);
        wb.setTool('rect');
        fire(wb, 'mousedown', 50, 50);
        fire(wb, 'mousemove', 80, 80);
        fire(wb, 'mouseup', 90, 90);
        expect(alpha(wb, 1050, 1000)).toBeGreaterThan(0);
    });
});
