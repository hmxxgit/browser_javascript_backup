const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { launchBrowser } = require('./browser.cjs');

const script = path.join(__dirname, '..', 'chatgpt-custom-ui.user.js');

async function createPage(browser, url = 'https://chatgpt.com/c/regression', answerHeight = 2400, includeHiddenScroller = false, wrapFooter = false) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const hiddenScrollerMarkup = includeHiddenScroller
        ? '<div class="thread-scroll-container" id="hidden-thread-scroller" style="height:0;width:0;overflow:hidden"><div data-thread-scroll-footer="true"><div aria-hidden="true"></div></div></div>'
        : '';
    const footerMarkup = '<div id="thread-footer" data-thread-scroll-footer="true"><div aria-hidden="true"></div></div>';
    await page.route('https://chatgpt.com/**', route => route.fulfill({
        contentType: 'text/html',
        body: `
            <style>
                body { margin: 0; }
                aside { position: fixed; left: 0; top: 0; width: 220px; height: 800px; overflow: auto; }
                main { margin-left: 220px; min-height: 800px; }
                .thread-scroll-container { height: 600px; overflow-y: auto; }
                #content { height: ${answerHeight}px; }
                #thread-footer { position: sticky; bottom: 0; height: 80px; background: linear-gradient(transparent, black); box-shadow: 0 -20px 30px black; }
                #thread-footer > [aria-hidden="true"] { position: absolute; inset: 0; background: #000; box-shadow: 0 -20px 30px #000; }
                #sticky-gradient { position: sticky; bottom: 0; height: 80px; }
                #thread-gradient { position: absolute; inset: 0; background: linear-gradient(transparent, #000); box-shadow: 0 -20px 30px #000; }
                #dock { position: fixed; left: 220px; right: 0; bottom: 0; height: 100px; background: linear-gradient(transparent, black); box-shadow: 0 -20px 30px black; }
                form { width: 700px; height: 80px; }
                #scroll-button { position: fixed; right: 40px; bottom: 120px; width: 40px; height: 40px; }
                #portal { position: fixed; left: 300px; top: 120px; z-index: 20; }
            </style>
            <aside id="sidebar"><div style="height:1600px">Sidebar</div></aside>
            <main>
                ${hiddenScrollerMarkup}
                <div class="thread-scroll-container" id="active-thread-scroller">
                    <div id="content" data-message-author-role="assistant">Answer</div>
                    ${wrapFooter ? `<div id="footer-wrapper">${footerMarkup}</div>` : footerMarkup}
                    <div id="sticky-gradient" class="sticky bottom-0" aria-hidden="true"><div id="thread-gradient" class="bg-gradient-to-t from-surface" aria-hidden="true"></div></div>
                </div>
                <div id="dock">
                    <form data-composer-placement="thread" data-chatgpt-composer>
                        <textarea id="prompt-textarea"></textarea><button>Send</button>
                    </form>
                </div>
                <button id="scroll-button" aria-label="Scroll to bottom"><svg></svg></button>
            </main>
            <div id="portal" role="menu"><button id="menu-item">Model option</button></div>
        `
    }));
    await page.goto(url);
    await page.addScriptTag({ path: script });
    await page.waitForFunction(() => document.querySelector('form').dataset.tmChatgptComposer === 'true');
    return page;
}

test('widens the thread and composer while preserving native attachment and media limits', async () => {
    const browser = await launchBrowser();
    try {
        const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
        await page.setContent(`<!doctype html><style>
            * { box-sizing: border-box; }
            body { margin: 0; }
            .mx-auto { margin-inline: auto; }
            [class~="max-w-(--thread-body-max-width)"] {
                --thread-content-max-width: 768px;
                --thread-body-max-width: calc(var(--thread-content-max-width) + 32px);
                max-width: var(--thread-body-max-width);
                padding-inline: 16px;
            }
            .attachment { max-width: 320px; }
            .media { max-width: 100%; }
        </style><main>
            <section id="thread" class="mx-auto max-w-(--thread-body-max-width)">
                <div id="attachment" class="attachment max-w-[320px]">附件</div>
                <div id="media" class="media mx-auto max-w-full" style="width:1600px">媒体</div>
            </section>
            <div id="composer" class="mx-auto max-w-(--thread-body-max-width)" data-thread-composer-backdrop="true">
                <form><textarea id="prompt-textarea"></textarea></form>
            </div>
        </main>`);
        await page.evaluate(() => {
            window.GM_getValue = () => JSON.stringify({ contentWidth: 1100, composerWidth: 900 });
        });
        await page.addScriptTag({ path: script });

        assert.equal((await page.locator('#thread').boundingBox()).width, 1132);
        assert.equal((await page.locator('#composer').boundingBox()).width, 932);
        assert.equal((await page.locator('#attachment').boundingBox()).width, 320);
        assert.equal((await page.locator('#media').boundingBox()).width, 1100);

        await page.setViewportSize({ width: 375, height: 720 });
        assert.equal((await page.locator('#thread').boundingBox()).width, 375);
        assert.equal((await page.locator('#composer').boundingBox()).width, 375);
        assert.equal((await page.locator('#media').boundingBox()).width, 343);
    } finally { await browser.close(); }
});

test('marks the latest top actions when ChatGPT replaces buttons before a scheduled scan', async () => {
    const browser = await launchBrowser();
    try {
        const page = await createPage(browser);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.evaluate(async () => {
            const frame = document.createElement('div');
            frame.style.cssText = 'position:fixed;top:8px;right:20px';
            frame.innerHTML = '<button id="initial-share">Share</button>';
            document.body.append(frame);
            await new Promise(resolve => requestAnimationFrame(resolve));
            frame.innerHTML = '<button id="new-share">Share</button><button id="new-more" aria-label="More options">•••</button>';
        });
        await page.locator('#new-share[data-tm-chatgpt-top-action="share"]').waitFor({ state: 'attached', timeout: 5000 });
        await page.locator('#new-more[data-tm-chatgpt-top-action="more"]').waitFor({ state: 'attached', timeout: 5000 });
        assert.equal(await page.locator('#menu-item').getAttribute('data-tm-chatgpt-top-action'), null);
        assert.deepEqual(errors, []);
    } finally { await browser.close(); }
});

test('clears the native thread footer shadow before the first answer overflows', async () => {
    const browser = await launchBrowser();
    try {
        const page = await createPage(browser, 'https://chatgpt.com/c/short-first-answer', 120);
        await page.waitForFunction(() => document.querySelector('form')?.dataset.tmChatgptComposer === 'true');

        const state = await page.evaluate(() => {
            const scroller = document.querySelector('.thread-scroll-container');
            const footer = document.querySelector('[data-thread-scroll-footer="true"]');
            const footerStyle = getComputedStyle(footer);
            return {
                contentFits: scroller.scrollHeight <= scroller.clientHeight + 20,
                nativeScrollerMarked: scroller.dataset.tmChatgptScroller === 'true',
                footerIsNativeScrollerChild: footer.parentElement === scroller,
                footerBackgroundImage: footerStyle.backgroundImage,
                footerBoxShadow: footerStyle.boxShadow
            };
        });

        assert.deepEqual(state, {
            contentFits: true,
            nativeScrollerMarked: true,
            footerIsNativeScrollerChild: true,
            footerBackgroundImage: 'none',
            footerBoxShadow: 'none'
        });
    } finally {
        await browser.close();
    }
});

test('marks the visible thread scroller when ChatGPT leaves a zero-sized duplicate first', async () => {
    const browser = await launchBrowser();
    try {
        const page = await createPage(
            browser,
            'https://chatgpt.com/c/duplicate-hidden-scroller',
            120,
            true
        );

        const state = await page.evaluate(() => {
            const hiddenScroller = document.querySelector('#hidden-thread-scroller');
            const activeScroller = document.querySelector('#active-thread-scroller');
            const footer = activeScroller.querySelector('[data-thread-scroll-footer="true"]');
            const decoration = footer.querySelector('[aria-hidden="true"]');
            const decorationStyle = getComputedStyle(decoration);

            return {
                hiddenScrollerSize: [
                    hiddenScroller.getBoundingClientRect().width,
                    hiddenScroller.getBoundingClientRect().height
                ],
                hiddenScrollerMarked: hiddenScroller.dataset.tmChatgptScroller === 'true',
                activeScrollerMarked: activeScroller.dataset.tmChatgptScroller === 'true',
                footerIsActiveScrollerChild: footer.parentElement === activeScroller,
                decorationBackground: decorationStyle.backgroundColor,
                decorationBackgroundImage: decorationStyle.backgroundImage,
                decorationBoxShadow: decorationStyle.boxShadow
            };
        });

        assert.deepEqual(state, {
            hiddenScrollerSize: [0, 0],
            hiddenScrollerMarked: false,
            activeScrollerMarked: true,
            footerIsActiveScrollerChild: true,
            decorationBackground: 'rgba(0, 0, 0, 0)',
            decorationBackgroundImage: 'none',
            decorationBoxShadow: 'none'
        });
    } finally {
        await browser.close();
    }
});

test('clears a wrapped thread footer without changing message graphics', async () => {
    const browser = await launchBrowser();
    try {
        const page = await createPage(browser, 'https://chatgpt.com/c/wrapped-footer', 120, true, true);

        const state = await page.evaluate(() => {
            const scroller = document.querySelector('#active-thread-scroller');
            const footer = scroller.querySelector('[data-thread-scroll-footer="true"]');
            const decoration = footer.querySelector('[aria-hidden="true"]');
            const graphic = document.createElement('div');
            graphic.setAttribute('aria-hidden', 'true');
            graphic.style.backgroundColor = 'rgb(30, 140, 220)';
            document.querySelector('#content').appendChild(graphic);

            const hiddenBackground = getComputedStyle(decoration).backgroundColor;
            document.body.classList.add('tm-chatgpt-composer-visible');

            return {
                scrollerMarked: scroller.dataset.tmChatgptScroller === 'true',
                footerWrapped: footer.parentElement.id === 'footer-wrapper',
                hiddenBackground,
                visibleBackground: getComputedStyle(decoration).backgroundColor,
                decorationShadow: getComputedStyle(decoration).boxShadow,
                graphicBackground: getComputedStyle(graphic).backgroundColor
            };
        });

        assert.deepEqual(state, {
            scrollerMarked: true,
            footerWrapped: true,
            hiddenBackground: 'rgba(0, 0, 0, 0)',
            visibleBackground: 'rgba(0, 0, 0, 0)',
            decorationShadow: 'none',
            graphicBackground: 'rgb(30, 140, 220)'
        });
    } finally {
        await browser.close();
    }
});

test('keeps native footer and sticky gradient layers clear while the composer is visible', async () => {
    const browser = await launchBrowser();
    try {
        const page = await createPage(browser, 'https://chatgpt.com/c/short-first-answer', 120);

        await page.evaluate(() => {
            const form = document.querySelector('form');
            document.body.classList.add('tm-chatgpt-composer-visible');
            form.inert = false;
            form.removeAttribute('inert');
            form.removeAttribute('aria-hidden');
        });

        const state = await page.evaluate(() => {
            const form = document.querySelector('form');
            const footerDecoration = document.querySelector('#thread-footer > [aria-hidden="true"]');
            const gradient = document.querySelector('#thread-gradient');
            const footerStyle = getComputedStyle(footerDecoration);
            const gradientStyle = getComputedStyle(gradient);
            return {
                composerVisibility: getComputedStyle(form).visibility,
                footerDecorationBackground: footerStyle.backgroundColor,
                footerDecorationBackgroundImage: footerStyle.backgroundImage,
                footerDecorationBoxShadow: footerStyle.boxShadow,
                stickyGradientBackgroundImage: gradientStyle.backgroundImage,
                stickyGradientBoxShadow: gradientStyle.boxShadow
            };
        });

        assert.deepEqual(state, {
            composerVisibility: 'visible',
            footerDecorationBackground: 'rgba(0, 0, 0, 0)',
            footerDecorationBackgroundImage: 'none',
            footerDecorationBoxShadow: 'none',
            stickyGradientBackgroundImage: 'none',
            stickyGradientBoxShadow: 'none'
        });
    } finally {
        await browser.close();
    }
});

test('starting a conversation keeps the composer visible', async () => {
    const browser = await launchBrowser();
    try {
        const page = await createPage(browser, 'https://chatgpt.com/');
        await page.evaluate(() => history.pushState({}, '', '/c/first-turn'));
        await page.waitForTimeout(400);
        assert.equal(await page.locator('form').evaluate(el => getComputedStyle(el).visibility), 'visible');
        assert.equal(await page.locator('form').evaluate(el => el.inert), false);
    } finally { await browser.close(); }
});

test('only a real mouse click above the composer hides it', async () => {
    const browser = await launchBrowser();
    try {
        const page = await createPage(browser);
        const visible = () => page.evaluate(() => document.body.classList.contains('tm-chatgpt-composer-visible'));
        assert.equal(await visible(), true);
        await page.mouse.move(640, 350);
        await page.mouse.wheel(0, -200);
        await page.locator('#menu-item').click();
        await page.evaluate(() => document.querySelector('#content').click());
        await page.waitForTimeout(200);
        assert.equal(await visible(), true);
        await page.mouse.click(1000, 790); // dock area, below the composer top
        assert.equal(await visible(), true);
        await page.mouse.click(640, 300);
        await page.waitForFunction(() => !document.body.classList.contains('tm-chatgpt-composer-visible'));
        await page.waitForTimeout(200);
        assert.deepEqual(await page.locator('form').evaluate(el => ({ inert: el.inert, visibility: getComputedStyle(el).visibility })), { inert: true, visibility: 'hidden' });
        await page.evaluate(() => document.querySelector('#content').append(' updated'));
        await page.waitForTimeout(100);
        assert.equal(await visible(), false);
        await page.mouse.move(640, 500);
        await page.mouse.move(640, 795);
        await page.waitForFunction(() => document.body.classList.contains('tm-chatgpt-composer-visible'));
        await page.locator('#prompt-textarea').click();
        assert.equal(await visible(), true);
    } finally { await browser.close(); }
});

test('sidebar wheel does not activate the conversation scroll arrow', async () => {
    const browser = await launchBrowser();
    try {
        const page = await createPage(browser);
        await page.waitForFunction(() => document.querySelector('#scroll-button').dataset.tmScrollBottomButton === 'true');
        await page.evaluate(() => {
            const scroller = document.querySelector('.thread-scroll-container');
            scroller.scrollTop = 900;
        });
        await page.waitForTimeout(100);
        await page.evaluate(() => {
            const button = document.querySelector('#scroll-button');
            button.removeAttribute('data-tm-scroll-direction');
            button.classList.remove('tm-scroll-bottom-visible');
            document.querySelector('#sidebar').dispatchEvent(new WheelEvent('wheel', {
                bubbles: true,
                deltaY: -300
            }));
        });
        await page.waitForTimeout(50);
        assert.equal(await page.locator('#scroll-button').getAttribute('data-tm-scroll-direction'), null);
        assert.equal(await page.locator('#scroll-button').evaluate(el => el.classList.contains('tm-scroll-bottom-visible')), false);

        await page.evaluate(() => {
            document.querySelector('.thread-scroll-container').dispatchEvent(new WheelEvent('wheel', {
                bubbles: true,
                deltaY: -300
            }));
        });
        await page.waitForFunction(() => document.querySelector('#scroll-button').dataset.tmScrollDirection === 'up');
    } finally {
        await browser.close();
    }
});
