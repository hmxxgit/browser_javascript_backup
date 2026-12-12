const {test} = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {launchBrowser} = require('./browser.cjs');

const script = path.join(__dirname, '..', 'chatgpt-custom-ui.user.js');
const demo = `<!doctype html><html class="light"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    body { margin: 0; font: 16px/1.5 system-ui; }
    #header { position: fixed; top: 6px; right: 16px; z-index: 5; }
    .thread-scroll-container { height: 65vh; overflow: auto; overflow-anchor: none; padding: 0 18px; }
    article p { margin: 0 0 12px; }
    #dock { position: fixed; inset: auto 0 0; height: 84px; }
    #arrow { position: fixed; right: 16px; bottom: 140px; width: 34px; height: 34px; }
</style></head><body>
<div id="header"><button type="button">Share</button></div>
<main>
    <button type="button" id="open-settings">打开测试设置</button>
    <div class="thread-scroll-container">
        <article data-turn-key="test" data-message-author-role="assistant">
            <h2>内存管理</h2>
            ${Array.from({ length: 70 }, (_, index) => `<p id="line-${index}">内存管理示例 ${index}，这是一段用于测量字号变化和滚动位置的正文。</p>`).join('')}
        </article>
    </div>
    <button id="arrow" type="button" aria-label="Scroll to bottom"><svg width="16" height="16"></svg></button>
    <div id="dock" data-thread-composer-backdrop="true">
        <form data-composer-placement="thread"><textarea id="prompt-textarea"></textarea></form>
    </div>
</main>
</body></html>`;

async function setup(browser, viewport = { width: 1200, height: 850 }) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://chatgpt.com/**', route => route.fulfill({ contentType: 'text/html', body: demo }));
    await page.addInitScript(() => {
        window.GM_getValue = (key, fallback) => localStorage.getItem(key) ?? fallback;
        window.GM_setValue = (key, value) => {
            if (window.failSave) throw new Error('test storage unavailable');
            localStorage.setItem(key, value);
        };
        window.GM_registerMenuCommand = (label, action) => {
            if (label !== '自定义配置') return;
            window.testOpenConfig = action;
        };
    });
    await page.goto('https://chatgpt.com/c/config-panel-test');
    await page.addScriptTag({ path: script });
    await page.locator('form[data-tm-chatgpt-composer="true"]').waitFor({ state: 'attached' });
    await page.locator('#open-settings').evaluate(button => button.addEventListener('click', window.testOpenConfig));
    return { page, errors };
}

const css = (locator, prop) => locator.evaluate((el, key) => getComputedStyle(el)[key], prop);

test('applies valid edits immediately, holds the reading position, and retries saving', async () => {
    const browser = await launchBrowser();
    try {
        const { page, errors } = await setup(browser);
        const anchor = page.locator('#line-20');
        await anchor.evaluate(el => {
            const scroller = el.closest('.thread-scroll-container');
            scroller.scrollTop = el.offsetTop - scroller.offsetTop - 70;
        });
        const initial = await anchor.boundingBox();
        await page.locator('#open-settings').click();
        const panel = page.getByRole('dialog', { name: 'ChatGPT 显示设置' });
        await panel.getByRole('spinbutton', { name: '回复正文字号' }).fill('29');
        assert.equal(await css(anchor, 'fontSize'), '29px');
        assert.ok(Math.abs((await anchor.boundingBox()).y - initial.y) <= 2);
        const input = panel.getByRole('spinbutton', { name: '回复正文字号' });
        await input.fill('200');
        assert.equal(await css(anchor, 'fontSize'), '29px');
        assert.equal(await input.getAttribute('aria-invalid'), 'true');
        await page.evaluate(() => { window.failSave = true; });
        await input.fill('30');
        await panel.getByText('已应用，保存失败。').waitFor();
        assert.equal(await css(anchor, 'fontSize'), '30px');
        await page.evaluate(() => { window.failSave = false; });
        await panel.getByRole('button', { name: '重试保存' }).click();
        await panel.getByText('已自动保存').waitFor();
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.chatgptCustomUiConfig).messageFontSize), 30);
        await page.keyboard.press('Escape');
        await panel.waitFor({ state: 'hidden' });
        assert.equal(await page.evaluate(() => document.activeElement.id), 'open-settings');
        assert.equal(await css(anchor, 'fontSize'), '30px');
        assert.deepEqual(errors, []);
    } finally { await browser.close(); }
});

test('updates colors, runs interaction switches without reloading, and restores defaults', async () => {
    const browser = await launchBrowser();
    try {
        const { page, errors } = await setup(browser, { width: 390, height: 760 });
        const form = page.locator('form[data-tm-chatgpt-composer="true"]');
        const heading = page.getByRole('heading', { name: '内存管理' });
        await heading.click();
        assert.equal(await form.getAttribute('inert'), '');
        await page.locator('#open-settings').click();
        const panel = page.getByRole('dialog', { name: 'ChatGPT 显示设置' });
        const bounds = await panel.boundingBox();
        assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390);

        await panel.getByRole('button', { name: '颜色', exact: true }).click();
        await panel.getByRole('switch', { name: '自定义回复正文颜色', exact: true }).check();
        await panel.getByRole('textbox', { name: '回复正文颜色', exact: true }).fill('#5d21a8');
        assert.equal(await css(page.locator('#line-0'), 'color'), 'rgb(93, 33, 168)');
        await panel.getByRole('switch', { name: '自定义回复正文颜色', exact: true }).uncheck();
        assert.notEqual(await css(page.locator('#line-0'), 'color'), 'rgb(93, 33, 168)');

        await panel.getByRole('button', { name: '交互' }).click();
        await panel.getByRole('switch', { name: '点击正文时隐藏输入框' }).uncheck();
        assert.equal(await form.getAttribute('inert'), null);
        assert.equal(await panel.getByRole('spinbutton', { name: '底部触发距离' }).isEnabled(), false);
        await panel.getByRole('switch', { name: '显示上下滚动箭头' }).uncheck();
        assert.equal(await page.locator('#arrow').getAttribute('data-tm-scroll-bottom-disabled'), 'true');
        await panel.getByRole('switch', { name: '显示上下滚动箭头' }).check();
        assert.equal(await page.locator('#arrow').getAttribute('data-tm-scroll-bottom-disabled'), null);
        await panel.getByRole('switch', { name: '分享和更多按钮仅在悬停或聚焦时显示' }).uncheck();
        assert.equal(await page.locator('style[data-tm-chatgpt-top-action-hover-css]').count(), 0);
        await panel.getByRole('switch', { name: '分享和更多按钮仅在悬停或聚焦时显示' }).check();
        assert.equal(await page.locator('style[data-tm-chatgpt-top-action-hover-css]').count(), 1);

        await panel.getByRole('button', { name: '备份' }).click();
        await panel.getByRole('textbox', { name: 'JSON 配置' }).fill('{"h2Size":34,"cursorAutoHideEnabled":false}');
        await panel.getByRole('button', { name: '导入并应用' }).click();
        assert.equal(await css(heading, 'fontSize'), '34px');
        await panel.getByRole('button', { name: '恢复默认', exact: true }).click();
        assert.equal(await css(heading, 'fontSize'), '34px');
        await panel.getByRole('button', { name: '确认恢复默认' }).click();
        assert.equal(await css(heading, 'fontSize'), '28px');
        await panel.getByRole('button', { name: '完成' }).click();
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.chatgptCustomUiConfig).composerAutoHideEnabled), true);
        assert.deepEqual(errors, []);
    } finally { await browser.close(); }
});
