const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { launchBrowser } = require('./browser.cjs');

test('DIL diagrams fit viewport height without clipping or changing other media', async () => {
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage({ viewport: { width: 2560, height: 1080 } });
        // Actual DIL structure: a data-URL img with width:100%, not an inline SVG.
        await page.setContent(`<!doctype html><style>
            body { margin:0; background:#000; color:#fff; }
            main { padding:24px; }
            #card { border:1px solid #444; padding:12px; }
            #heading, #legend, #status, #controls { height:40px; margin:8px 0; }
        </style><main><div data-dil-message-id="test">
            <div id="card"><div id="heading">Kruskal 算法执行过程</div>
            <img id="graph" data-d-component="svg" alt="算法图" style="aspect-ratio:auto 340 / 240; width:100%">
            <div id="legend">图例</div><div id="status">步骤说明</div>
            <div id="controls"><button id="next">下一步</button><span id="step">1/6</span></div></div>
            <img id="mini" data-d-component="svg" alt="小型示意图" style="width:84px">
            <img id="photo" alt="普通照片" width="300" height="900">
            <svg id="math" width="40" height="25"><text y="15">x</text></svg>
            <button><svg id="icon" width="20" height="20"></svg></button>
        </div></main><img id="outside" data-d-component="svg" width="300" height="900">`);
        await page.evaluate(async () => {
            window.diagramSource = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 240"><rect width="340" height="240" fill="blue"/><text x="20" y="30">A — B</text></svg>');
            const graph = document.querySelector('#graph');
            graph.src = window.diagramSource;
            await graph.decode();
            const mini = document.querySelector('#mini');
            mini.src = window.diagramSource;
            await mini.decode();
            for (const id of ['photo', 'outside']) {
                const image = document.getElementById(id);
                image.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="900"></svg>');
                await image.decode();
            }
            document.querySelector('#next').onclick = () => {
                graph.src = window.diagramSource.replace('blue', 'green');
                document.querySelector('#step').textContent = '2/6';
            };
        });
        assert.ok((await page.locator('#graph').boundingBox()).height > 1080);
        await page.addScriptTag({ path: path.join(__dirname, '..', 'chatgpt-custom-ui.user.js') });
        for (const viewport of [
            { width:2560, height:1080 }, { width:1600, height:900 },
            { width:1122, height:573 }, { width:375, height:800 }
        ]) {
            await page.setViewportSize(viewport);
            const graph = await page.locator('#graph').boundingBox();
            const card = await page.locator('#card').boundingBox();
            assert.ok(graph.height <= Math.min(560, Math.max(340, viewport.height * 0.75)) + 1);
            assert.ok(graph.width <= card.width);
            if (viewport.height >= 800) {
                assert.ok(card.height < viewport.height - 80, JSON.stringify({ viewport, card }));
            }
            if (viewport.height === 573) {
                assert.ok(graph.height >= 400, `Short-window diagram height: ${graph.height}`);
            }
            if (viewport.width === 375) {
                assert.ok(Math.abs(graph.height - graph.width * 240 / 340) < 1);
            }
            assert.equal(await page.locator('#graph').evaluate(e => getComputedStyle(e).objectFit), 'contain');
            assert.equal(await page.locator('#graph').getAttribute('src'), await page.evaluate(() => window.diagramSource));
        }
        assert.equal((await page.locator('#mini').boundingBox()).width, 84);
        assert.equal((await page.locator('#photo').boundingBox()).height, 900);
        assert.equal((await page.locator('#outside').boundingBox()).height, 900);
        assert.equal((await page.locator('#math').boundingBox()).height, 25);
        assert.equal((await page.locator('#icon').boundingBox()).height, 20);
        await page.locator('#next').click();
        assert.equal(await page.locator('#step').textContent(), '2/6');
        assert.match(await page.locator('#graph').getAttribute('src'), /green/);
        assert.ok((await page.locator('#graph').boundingBox()).height <= 400);
        // Streamed/SPA diagrams inserted after startup receive the same limit.
        await page.locator('[data-dil-message-id]').evaluate(el => {
            const image = document.querySelector('#graph').cloneNode();
            image.id = 'dynamic'; el.append(image);
        });
        assert.ok((await page.locator('#dynamic').boundingBox()).height <= 400);
    } finally {
        await browser.close();
    }
});

test('DIL block diagrams give labels room and use the configured font for explanations', async () => {
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
        await page.setContent(`<!doctype html><style>
            * { box-sizing: border-box; }
            [data-d-direction] { display: flex; min-width: 0; }
            [data-d-direction=col] { flex-direction: column; }
            [data-d-align=center] { align-items: center; }
            [data-d-justify=center] { justify-content: center; }
            [data-d-component=row] { gap: 8px; }
            [data-d-component=caption] { font-size: 14px; line-height: 1.3; }
            p { margin: 0; }
        </style><main><div data-markdown-text-style="assistant-message"><div data-dil-response>
            <div data-d-component="row" data-d-direction="row" data-d-align="center">
                <div id="diagram" data-d-component="box" data-d-direction="col" data-d-has-width style="width:105px; flex:none">
                    <span id="address" data-d-component="caption">低地址</span>
                    <div data-d-component="box" data-d-direction="col" data-d-has-height data-d-align="center" data-d-justify="center" style="height:58px; border:1px solid">
                        <p id="block-label" data-d-component="text">未利用空间</p>
                    </div>
                </div>
                <div id="notes" data-d-component="box" data-d-direction="col" style="flex:1">
                    <p data-d-component="text">用户区</p>
                    <span id="description" data-d-component="caption"><span>整个用户区由一道用户程序独占，剩余空间无法分配给其他程序。</span></span>
                </div>
            </div>
            <div data-d-component="box" data-d-direction="col" data-d-has-border>
                <div data-d-component="row" data-d-direction="row" data-d-has-height style="height:65px">
                    <div data-d-component="box" style="width:75%">3MB</div>
                    <div data-d-component="box" style="flex:1">1MB</div>
                </div>
                <span data-d-component="caption" data-d-size="lg"><span id="row-caption" data-d-stream-run>整个分区已经分配给进程，剩余空间不能分配给其他进程。</span></span>
            </div>
            <div data-d-component="box">
                <img data-d-component="svg" alt="示意图">
                <span id="svg-caption" data-d-component="caption">示意图说明</span>
            </div>
            <div data-d-component="box"><span id="ordinary-caption" data-d-component="caption">组件标签</span></div>
        </div></div></main>`);
        await page.evaluate(() => {
            window.GM_getValue = () => '{"messageFontSize":22}';
        });
        await page.addScriptTag({ path: path.join(__dirname, '..', 'chatgpt-custom-ui.user.js') });

        const label = page.locator('#block-label');
        const description = page.locator('#description span');
        assert.ok((await label.boundingBox()).height < 34);
        assert.equal(await description.evaluate(el => getComputedStyle(el).fontSize), '22px');
        assert.equal(await page.locator('#address').evaluate(el => getComputedStyle(el).fontSize), '18.7px');
        assert.equal(await page.locator('#ordinary-caption').evaluate(el => getComputedStyle(el).fontSize), '14px');
        const captionStyle = id => page.locator(id).evaluate(el => {
            const { fontSize, lineHeight } = getComputedStyle(el);
            return { fontSize, lineHeight };
        });
        assert.deepEqual(await captionStyle('#row-caption'), { fontSize: '22px', lineHeight: '33px' });
        assert.deepEqual(await captionStyle('#svg-caption'), { fontSize: '22px', lineHeight: '33px' });

        await page.setViewportSize({ width: 375, height: 720 });
        const diagram = await page.locator('#diagram').boundingBox();
        const notes = await page.locator('#notes').boundingBox();
        assert.ok(diagram.x + diagram.width <= notes.x);
        assert.ok(notes.x + notes.width <= 375);
        assert.ok((await label.boundingBox()).height < 34);
        assert.ok((await description.boundingBox()).height > 33);
        await page.evaluate(() => {
            document.documentElement.style.setProperty('--chatgpt-message-font-size', '28px');
            document.documentElement.style.setProperty('--chatgpt-message-line-height', '1.75');
        });
        assert.deepEqual(await captionStyle('#row-caption'), { fontSize: '28px', lineHeight: '49px' });
        assert.deepEqual(await captionStyle('#svg-caption'), { fontSize: '28px', lineHeight: '49px' });
        assert.equal(await page.locator('#ordinary-caption').evaluate(el => getComputedStyle(el).fontSize), '14px');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
    } finally {
        await browser.close();
    }
});
