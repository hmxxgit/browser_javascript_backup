// ==UserScript==
// @name         ChatGPT Custom UI
// @namespace    https://gist.github.com/hmxxgit
// @version      1.4.72
// @description  ChatGPT 自定义界面：输入框自动隐藏、底部箭头智能显示、鼠标自动隐藏等
// @author       hmxxgit
// @homepageURL  https://github.com/hmxxgit/browser_javascript_backup
// @supportURL   https://github.com/hmxxgit/browser_javascript_backup/issues
// @match        https://chatgpt.com/*
// @match        https://chat.openai.com/*
// @updateURL    https://raw.githubusercontent.com/hmxxgit/browser_javascript_backup/main/chatgpt-custom-ui.user.js
// @downloadURL  https://raw.githubusercontent.com/hmxxgit/browser_javascript_backup/main/chatgpt-custom-ui.user.js
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==
(function () {
    "use strict";

    /* =========================================================
       用户配置区

       只需要改这里的值。
       不想调整就保持默认，效果和原脚本一致。
       ========================================================= */

    const CONFIG_STORAGE_KEY = "chatgptCustomUiConfig";

    const DEFAULT_CONFIG = {

        /* 页面宽度 */
        contentWidth: 2400,
        composerWidth: 2400,
        userBubbleMaxWidth: 75,

        /* 字体大小 */
        messageFontSize: 19,
        messageLineHeight: 1.5,
        quizOptionFontSize: 19,
        mathFontSize: 24,
        inputFontSize: 19,
        codeFontSize: 15,
        h1Size: 33,
        h2Size: 28,
        h3Size: 24,
        userMessageFontSize: 18,
        userMessageLineHeight: 1.5,

        /* 颜色设置，留空表示不覆盖 ChatGPT 原本颜色 */
        assistantTextColor: "",
        assistantBoldColor: "#ffc107",
        assistantH1Color: "#ef4444",
        assistantH2Color: "#3b82f6",
        assistantH3Color: "#22c55e",
        userTextColor: "",

        /* 右上角按钮 */
        topRightActionsHoverReveal: true,

        /* 输入框自动隐藏 */
        composerAutoHideEnabled: true,
        composerTriggerHeight: 100,
        composerTransitionTime: 150,
        composerHideTranslateY: 35,
        composerInitialHideDelay: 800,
        composerMaxParentLevels: 24,
        composerScrollLockFrames: 4,

        /* 底部箭头 */
        bottomArrowEnabled: true,
        bottomArrowHideDelay: 1100,
        bottomArrowFadeDuration: 160,
        bottomArrowBottomThreshold: 8,
        bottomArrowInitialDelay: 800,
        bottomArrowMouseMoveThreshold: 2,

        /* 鼠标静止自动隐藏 */
        cursorAutoHideEnabled: true,
        cursorHideDelay: 4000,
        cursorMoveThreshold: 1
    };

    /*
     * 数值配置的合理范围。
     *
     * 配置面板输入和 normalizeConfig 载入都会经过 clampConfigNumber，
     * 避免负数或极端值被写进 CSS 变量，产生无效样式。
     */
    const CONFIG_NUMBER_LIMITS = {
        contentWidth: { min: 320, max: 10000 },
        composerWidth: { min: 320, max: 10000 },
        userBubbleMaxWidth: { min: 20, max: 100 },
        messageFontSize: { min: 8, max: 96 },
        messageLineHeight: { min: 0.8, max: 4, step: 0.1 },
        quizOptionFontSize: { min: 8, max: 96 },
        mathFontSize: { min: 8, max: 96 },
        inputFontSize: { min: 8, max: 96 },
        codeFontSize: { min: 8, max: 96 },
        h1Size: { min: 8, max: 160 },
        h2Size: { min: 8, max: 160 },
        h3Size: { min: 8, max: 160 },
        userMessageFontSize: { min: 8, max: 96 },
        userMessageLineHeight: { min: 0.8, max: 4, step: 0.1 },
        composerTriggerHeight: { min: 1, max: 2000 },
        composerTransitionTime: { min: 0, max: 5000 },
        composerHideTranslateY: { min: 0, max: 1000 },
        composerInitialHideDelay: { min: 0, max: 60000 },
        composerMaxParentLevels: { min: 24, max: 100 },
        composerScrollLockFrames: { min: 0, max: 120 },
        bottomArrowHideDelay: { min: 0, max: 60000 },
        bottomArrowFadeDuration: { min: 0, max: 5000 },
        bottomArrowBottomThreshold: { min: 0, max: 200 },
        bottomArrowInitialDelay: { min: 0, max: 60000 },
        bottomArrowMouseMoveThreshold: { min: 0, max: 200 },
        cursorHideDelay: { min: 200, max: 600000 },
        cursorMoveThreshold: { min: 0, max: 200 }
    };

    function clampConfigNumber(key, value) {
        const limits =
            CONFIG_NUMBER_LIMITS[key];

        if (!limits) {
            return Math.max(0, value);
        }

        return Math.min(
            limits.max,
            Math.max(limits.min, value)
        );
    }

    const USER_CONFIG = loadUserConfig();

    /*
     * 版本横幅：方便在控制台确认当前运行的是哪个版本。
     * 修改脚本后如果内容没有变化，说明浏览器里跑的还不是新版。
     */
    console.log(
        "[ChatGPT Custom UI] v" +
        (typeof GM_info !== "undefined" && GM_info.script
            ? GM_info.script.version
            : "dev") +
        " 已加载"
    );



    function loadUserConfig() {
        try {
            const savedConfigText =
                typeof GM_getValue === "function"
                    ? GM_getValue(CONFIG_STORAGE_KEY, "{}")
                    : "{}";

            const savedConfig = typeof savedConfigText === "string"
                ? JSON.parse(savedConfigText)
                : savedConfigText;

            return normalizeConfig(savedConfig);
        }

        catch (error) {
            return normalizeConfig({});
        }
    }

    function normalizeConfig(savedConfig) {
        const source = savedConfig && typeof savedConfig === "object" && !Array.isArray(savedConfig)
            ? savedConfig
            : {};
        const normalizedConfig = {
            ...DEFAULT_CONFIG
        };

        for (const [key, defaultValue] of Object.entries(DEFAULT_CONFIG)) {
            if (!Object.hasOwn(source, key)) continue;

            const savedValue = source[key];

            if (isColorConfigKey(key)) {
                normalizedConfig[key] =
                    normalizeColorValue(savedValue);

                continue;
            }

            if (typeof defaultValue === "number") {
                normalizedConfig[key] =
                    clampConfigNumber(
                        key,
                        parseConfigNumber(savedValue, defaultValue)
                    );

                continue;
            }

            if (typeof defaultValue === "boolean") {
                normalizedConfig[key] =
                    parseConfigBoolean(savedValue, defaultValue);

                continue;
            }

            normalizedConfig[key] =
                String(savedValue);
        }

        return normalizedConfig;
    }

    function parseConfigNumber(value, fallbackValue) {
        if (typeof value === "number" && Number.isFinite(value)) {
            return value;
        }

        const parsedValue =
            Number.parseFloat(String(value).trim());

        return Number.isFinite(parsedValue)
            ? parsedValue
            : fallbackValue;
    }

    function parseConfigBoolean(value, fallbackValue) {
        if (typeof value === "boolean") return value;
        if (value === "true" || value === "1" || value === 1) return true;
        if (value === "false" || value === "0" || value === 0) return false;
        return fallbackValue;
    }

    function saveUserConfig(nextConfig) {
        if (typeof GM_setValue !== "function") return false;

        try {
            GM_setValue(CONFIG_STORAGE_KEY, JSON.stringify(nextConfig));
            return true;
        }

        catch (error) {
            console.error("[ChatGPT Custom UI] 保存配置失败", error);
            return false;
        }
    }

    const CONFIG_PANEL_CSS = `
        :host { all: initial; }
        *, *::before, *::after { box-sizing: border-box; }
        [hidden] { display: none !important; }
        dialog {
            --surface: #fff;
            --wash: #f5f7fa;
            --field: #f8fafc;
            --text: #151b28;
            --muted: #526077;
            --border: #dce3ec;
            --accent: #334cba;
            --accent-soft: #e9edff;
            --accent-text: #fff;
            --error: #a6283f;
            color-scheme: light;
            width: min(850px, calc(100vw - 36px));
            height: min(742px, calc(100dvh - 36px));
            max-width: none;
            max-height: none;
            margin: auto;
            padding: 0;
            border: 1px solid var(--border);
            border-radius: 22px;
            background: var(--surface);
            color: var(--text);
            box-shadow: 0 28px 100px #10182842;
            font: 14px/1.45 system-ui, -apple-system, sans-serif;
            overflow: hidden;
        }
        :host([data-theme="dark"]) dialog {
            --surface: #171b25;
            --wash: #1e2533;
            --field: #202737;
            --text: #edf1fb;
            --muted: #a8b4ca;
            --border: #354057;
            --accent: #a5b7ff;
            --accent-soft: #29365c;
            --accent-text: #132050;
            --error: #ffadba;
            color-scheme: dark;
            box-shadow: 0 28px 100px #0008;
        }
        dialog[open] { display: grid; grid-template-rows: auto auto minmax(0, 1fr); }
        dialog::backdrop { background: #10152280; backdrop-filter: blur(3px); }
        h1, h2, h3, p { margin: 0; }
        .header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 16px;
            padding: 22px 26px 16px;
        }
        .header h1 { font-size: 24px; line-height: 1.2; font-weight: 680; letter-spacing: -.015em; }
        .header p { margin-top: 5px; }
        .hint, small { color: var(--muted); }
        button, input, textarea { font: inherit; }
        button {
            border: 1px solid transparent;
            border-radius: 10px;
            padding: 7px 12px;
            background: transparent;
            color: inherit;
            cursor: pointer;
        }
        button:hover { background: var(--wash); }
        :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
        .close { width: 36px; height: 36px; flex: 0 0 auto; padding: 0; color: var(--muted); font-size: 24px; }
        nav {
            display: flex;
            gap: 4px;
            padding: 0 26px 11px;
            border-bottom: 1px solid var(--border);
            overflow-x: auto;
        }
        nav button { flex-shrink: 0; color: var(--muted); font-weight: 580; }
        nav [aria-pressed="true"] { background: var(--accent-soft); color: var(--accent); }
        form { min-height: 0; display: grid; grid-template-rows: minmax(0, 1fr) auto; }
        .workspace {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 245px;
            align-items: start;
            gap: 18px;
            padding: 18px 26px;
            overflow: auto;
            overscroll-behavior: contain;
        }
        .workspace[data-view="behavior"], .workspace[data-view="backup"] { grid-template-columns: minmax(0, 1fr); }
        .section { display: grid; gap: 12px; min-width: 0; }
        .group, .preview {
            border: 1px solid var(--border);
            border-radius: 15px;
            padding: 13px 15px;
        }
        .group h2, .preview h2, summary { font-size: 14px; font-weight: 650; }
        .group h2 + .hint { margin-top: 3px; }
        .row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
            margin: 0;
            min-height: 45px;
            padding: 6px 0;
        }
        .row + .row { border-top: 1px solid var(--border); }
        .row span:first-child { min-width: 0; overflow-wrap: anywhere; }
        .row small { display: block; font-size: 12px; margin-top: 2px; }
        fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
        fieldset:disabled { opacity: .57; }
        :where(input[type="number"], input[type="text"], textarea) {
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 6px 8px;
            background: var(--field);
            color: var(--text);
        }
        .number, .color-controls { display: flex; align-items: center; gap: 7px; flex-shrink: 0; }
        .number input, .hex { width: 86px; min-width: 0; font-variant-numeric: tabular-nums; }
        .unit { flex: 0 0 24px; color: var(--muted); font-size: 12px; text-align: end; }
        .switch {
            appearance: none;
            flex: 0 0 auto;
            width: 36px;
            height: 21px;
            margin: 0;
            border: 1px solid var(--muted);
            border-radius: 20px;
            padding: 2px;
            background: var(--field);
            cursor: pointer;
        }
        .switch::after { content: ""; display: block; width: 15px; height: 15px; border-radius: 50%; background: var(--muted); }
        .switch:checked { background: var(--accent); border-color: var(--accent); }
        .switch:checked::after { transform: translateX(15px); background: var(--accent-text); }
        input[type="color"] { width: 29px; height: 29px; padding: 2px; border: 1px solid var(--border); border-radius: 7px; background: var(--field); cursor: pointer; }
        input[type="color"]::-webkit-color-swatch-wrapper { padding: 1px; }
        input[type="color"]::-webkit-color-swatch { border: 0; border-radius: 4px; }
        summary { cursor: pointer; }
        .preview {
            position: sticky;
            top: 0;
            display: grid;
            gap: 12px;
            min-width: 0;
            background: var(--wash);
        }
        .preview-reply { min-width: 0; color: var(--sample-text); font-size: var(--sample-size); line-height: var(--sample-line); overflow-wrap: anywhere; }
        .preview-reply h3 { color: var(--sample-heading-color); font-size: var(--sample-heading); line-height: 1.2; margin-bottom: 6px; }
        .preview-reply strong { color: var(--sample-bold); }
        .preview-math { text-align: center; font: var(--sample-math)/1.3 KaTeX_Main, "Cambria Math", serif; }
        .preview code { display: block; padding: 7px 9px; border-radius: 8px; background: var(--surface); font-size: var(--sample-code); overflow-wrap: anywhere; }
        .preview-user { justify-self: end; max-width: var(--sample-bubble); padding: 6px 10px; border-radius: 12px; background: var(--accent-soft); color: var(--sample-user); font-size: var(--sample-user-size); line-height: var(--sample-user-line); overflow-wrap: anywhere; }
        .backup textarea { width: 100%; min-height: 160px; margin: 10px 0; resize: vertical; font: 13px/1.5 ui-monospace, monospace; }
        .tools, footer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .tools button, .reset { border-color: var(--border); }
        footer { justify-content: space-between; padding: 11px 26px; border-top: 1px solid var(--border); }
        .status { flex: 1 1 155px; color: var(--muted); font-size: 13px; }
        .status[data-error="true"] { color: var(--error); }
        .apply-action { background: var(--accent); color: var(--accent-text); font-weight: 640; }
        .apply-action:hover { background: var(--accent); opacity: .87; }
        @media (max-width: 680px) {
            dialog { width: calc(100vw - 16px); height: calc(100dvh - 16px); border-radius: 16px; }
            .header, .workspace, footer { padding-inline: 13px; }
            nav { padding-inline: 13px; }
            .workspace { grid-template-columns: minmax(0, 1fr); }
            .preview { position: static; }
            .color-controls { gap: 5px; }
            .hex { width: 76px; }
        }
    `;

    const CONFIG_LAYOUT_GROUPS = [
        ["页面宽度", [
            ["contentWidth", "对话正文最大宽度", "px"],
            ["composerWidth", "输入框最大宽度", "px"],
            ["userBubbleMaxWidth", "提问气泡最大宽度", "%"]
        ], "窗口较窄时自动收缩。"],
        ["阅读字号", [
            ["messageFontSize", "回复正文字号", "px"],
            ["messageLineHeight", "回复正文行距", "倍"],
            ["quizOptionFontSize", "交互题选项字号", "px"],
            ["mathFontSize", "LaTeX 数学公式字号", "px"],
            ["codeFontSize", "代码字号", "px"],
            ["userMessageFontSize", "提问字号", "px"],
            ["userMessageLineHeight", "提问行距", "倍"],
            ["inputFontSize", "输入框字号", "px"]
        ]],
        ["标题字号", [
            ["h1Size", "一级标题", "px"],
            ["h2Size", "二级标题", "px"],
            ["h3Size", "三级标题", "px"]
        ]]
    ];
    const CONFIG_COLOR_FIELDS = [
        ["assistantTextColor", "回复正文颜色"],
        ["assistantBoldColor", "回复加粗颜色"],
        ["assistantH1Color", "一级标题颜色"],
        ["assistantH2Color", "二级标题颜色"],
        ["assistantH3Color", "三级标题颜色"],
        ["userTextColor", "提问颜色"]
    ];
    const CONFIG_BEHAVIOR_GROUPS = [
        ["输入框", ["composerAutoHideEnabled", "点击正文时隐藏输入框", "", "只在具体对话里生效，鼠标移到底部可恢复。"], [
            ["composerTriggerHeight", "底部触发距离", "px", "触发区域最多占窗口高度的一半。"],
            ["composerTransitionTime", "显示和隐藏动画", "ms"]
        ]],
        ["滚动箭头", ["bottomArrowEnabled", "显示上下滚动箭头"], [
            ["bottomArrowHideDelay", "停止操作后隐藏", "秒"],
            ["bottomArrowFadeDuration", "淡入淡出动画", "ms"]
        ]],
        ["鼠标指针", ["cursorAutoHideEnabled", "鼠标闲置时隐藏指针"], [
            ["cursorHideDelay", "闲置多久后隐藏", "秒"]
        ]],
        ["顶栏", ["topRightActionsHoverReveal", "分享和更多按钮仅在悬停或聚焦时显示"], []]
    ];
    const CONFIG_VIEWS = [
        ["layout", "排版"], ["colors", "颜色"], ["behavior", "交互"], ["backup", "备份"]
    ];

    let hasUnsavedConfig = false;
    let configPanelOpen = false;
    let resumeCursorAutoHide;
    const configChangeHandlers = [];
    const CONFIG_PANEL_SELECTOR = '[data-chatgpt-custom-ui-config-panel="true"]';

    function registerConfigMenu() {
        if (typeof GM_registerMenuCommand !== "function") return;

        GM_registerMenuCommand("自定义配置", openConfigPanel);
        GM_registerMenuCommand("恢复默认配置", () => {
            openConfigPanel();
            document.querySelector(CONFIG_PANEL_SELECTOR)?.shadowRoot
                ?.querySelector('[data-action="reset"]')?.focus();
        });
    }

    function openConfigPanel() {
        const existing = document.querySelector(CONFIG_PANEL_SELECTOR);
        if (existing) {
            existing.shadowRoot.querySelector('nav [aria-pressed="true"]').focus();
            return;
        }

        const host = document.createElement("div");
        host.setAttribute("data-chatgpt-custom-ui-config-panel", "true");
        const html = document.documentElement;
        host.dataset.theme = html.classList.contains("dark")
            || (!html.classList.contains("light") && matchMedia("(prefers-color-scheme: dark)").matches)
            ? "dark" : "light";

        const shadow = host.attachShadow({ mode: "open" });
        shadow.innerHTML = `
            <style>${CONFIG_PANEL_CSS}</style>
            <dialog aria-labelledby="config-title">
                <header class="header">
                    <div>
                        <h1 id="config-title">ChatGPT 显示设置</h1>
                        <p class="hint">修改即时生效，并自动保存。</p>
                    </div>
                    <button type="button" class="close" data-action="close" aria-label="关闭设置">×</button>
                </header>
                <nav aria-label="设置分类">
                    ${CONFIG_VIEWS.map(([key, title]) => `
                        <button type="button" data-view="${key}" aria-pressed="${key === "layout"}" ${key === "layout" ? "autofocus" : ""}>${title}</button>
                    `).join("")}
                </nav>
                <form novalidate>
                    <div class="workspace" data-view="layout">
                        <div>
                            <section class="section" data-section="layout" aria-label="排版">
                                ${CONFIG_LAYOUT_GROUPS.map(([title, fields, hint]) => `
                                    <div class="group">
                                        <h2>${title}</h2>
                                        ${hint ? `<p class="hint">${hint}</p>` : ""}
                                        ${fields.map(renderConfigField).join("")}
                                    </div>
                                `).join("")}
                            </section>
                            <section class="section" data-section="colors" aria-label="颜色" hidden>
                                <div class="group">
                                    <h2>消息颜色</h2>
                                    <p class="hint">关闭某项的自定义开关，即可使用网页配色。</p>
                                    ${CONFIG_COLOR_FIELDS.map(renderColorField).join("")}
                                </div>
                            </section>
                            <section class="section" data-section="behavior" aria-label="交互" hidden>
                                ${CONFIG_BEHAVIOR_GROUPS.map(([title, toggle, fields]) => `
                                    <div class="group">
                                        <h2>${title}</h2>
                                        ${renderConfigField(toggle)}
                                        ${fields.length ? `<fieldset data-depends="${toggle[0]}" aria-label="${title}设置">
                                            ${fields.map(renderConfigField).join("")}
                                        </fieldset>` : ""}
                                    </div>
                                `).join("")}
                                <details class="group">
                                    <summary>高级微调</summary>
                                    ${[
                                        ["composerHideTranslateY", "隐藏输入框时下移", "px"],
                                        ["bottomArrowBottomThreshold", "滚动到边缘的判定容差", "px"],
                                        ["bottomArrowMouseMoveThreshold", "滚动箭头的鼠标移动阈值", "px"],
                                        ["cursorMoveThreshold", "重置闲置计时的移动阈值", "px"]
                                    ].map(renderConfigField).join("")}
                                </details>
                            </section>
                            <section class="section backup" data-section="backup" aria-label="备份" hidden>
                                <div class="group">
                                    <h2>配置备份</h2>
                                    <p class="hint">复制或下载当前设置，也可以粘贴已有的 JSON 并恢复。</p>
                                    <textarea aria-label="JSON 配置" spellcheck="false" placeholder="将 JSON 配置粘贴到这里"></textarea>
                                    <div class="tools">
                                        <button type="button" data-action="import">导入并应用</button>
                                        <button type="button" data-action="copy">复制配置</button>
                                        <button type="button" data-action="download">下载配置</button>
                                    </div>
                                </div>
                            </section>
                        </div>
                        <aside class="preview" aria-label="排版预览">
                            <h2>预览</h2>
                            <p class="preview-user">用一个例子解释。</p>
                            <div class="preview-reply">
                                <h3>从一个例子开始</h3>
                                <p>正文会按设定的字号和行距显示，<strong>重点内容</strong>可以使用单独的颜色。</p>
                            </div>
                            <p class="preview-math">2<sup><i>k</i></sup> ≥ 5</p>
                            <code>const answer = 42;</code>
                        </aside>
                    </div>
                    <footer>
                        <span class="status" role="status"></span>
                        <button type="button" data-action="retry" hidden>重试保存</button>
                        <button type="button" class="reset" data-action="reset">恢复默认</button>
                        <button type="button" class="apply-action" data-action="done">完成</button>
                    </footer>
                </form>
            </dialog>
        `;

        const dialog = shadow.querySelector("dialog");
        const form = shadow.querySelector("form");
        const workspace = shadow.querySelector(".workspace");
        const preview = shadow.querySelector(".preview");
        const status = shadow.querySelector('[role="status"]');
        const textarea = shadow.querySelector("textarea");
        const retry = shadow.querySelector('[data-action="retry"]');
        const reset = shadow.querySelector('[data-action="reset"]');
        const previousFocus = document.activeElement;
        let saveTimer = null;

        function notify(message, error = false) {
            status.textContent = message;
            status.dataset.error = String(error);
        }

        function flushSave() {
            clearTimeout(saveTimer);
            saveTimer = null;
            if (!hasUnsavedConfig) return;
            hasUnsavedConfig = !saveUserConfig(USER_CONFIG);
            retry.hidden = !hasUnsavedConfig;
            if (hasUnsavedConfig) notify("已应用，保存失败。", true);
            else if (!form.querySelector('[aria-invalid="true"]')) notify("已自动保存");
        }

        function updateSettings(settings) {
            if (!applyConfigChanges(settings)) {
                if (!hasUnsavedConfig && !form.querySelector('[aria-invalid="true"]')) notify("设置已同步");
                return;
            }
            refreshConfigPreview(preview);
            syncConfigAvailability(form);
            hasUnsavedConfig = true;
            notify("正在保存…");
            clearTimeout(saveTimer);
            saveTimer = setTimeout(flushSave, 220);
        }

        function cancelResetConfirmation() {
            reset.textContent = "恢复默认";
            delete reset.dataset.confirm;
        }

        shadow.querySelector("nav").addEventListener("click", event => {
            const tab = event.target.closest("[data-view]");
            if (!tab) return;
            const view = tab.dataset.view;
            workspace.dataset.view = view;
            shadow.querySelectorAll("nav button").forEach(button => {
                button.setAttribute("aria-pressed", String(button === tab));
            });
            shadow.querySelectorAll("[data-section]").forEach(section => {
                section.hidden = section.dataset.section !== view;
            });
            preview.hidden = view !== "layout" && view !== "colors";
            workspace.scrollTop = 0;
            cancelResetConfirmation();
        });

        form.addEventListener("submit", event => event.preventDefault());
        form.addEventListener("input", event => {
            const input = event.target;
            if (!(input instanceof HTMLInputElement)) return;
            cancelResetConfirmation();
            const key = input.dataset.color ?? input.name;
            if (!Object.hasOwn(DEFAULT_CONFIG, key)) return;

            if (isColorConfigKey(key)) {
                const hex = form.elements.namedItem(key);
                const enabled = form.elements.namedItem(`${key}Enabled`);
                const picker = form.querySelector(`[data-color="${key}"][type="color"]`);
                if (input === picker) {
                    hex.value = picker.value;
                    enabled.checked = true;
                }
                hex.disabled = !enabled.checked;
                if (enabled.checked && !isValidColorValue(hex.value)) {
                    hex.setAttribute("aria-invalid", "true");
                    notify("请输入六位十六进制色值，例如 #334cba。", true);
                    return;
                }
                hex.removeAttribute("aria-invalid");
                if (enabled.checked) picker.value = hex.value;
                updateSettings({ ...USER_CONFIG, [key]: enabled.checked ? hex.value : "" });
                return;
            }

            // 步进按钮按固定间隔调整，仍允许键入范围内的其他小数。
            if (input.type === "number" && (
                !Number.isFinite(input.valueAsNumber) || input.validity.rangeUnderflow || input.validity.rangeOverflow
            )) {
                input.setAttribute("aria-invalid", "true");
                const range = input.min && input.max ? `（${input.min}–${input.max}）` : "";
                notify(`请输入有效数值${range}。`, true);
                return;
            }
            input.removeAttribute("aria-invalid");
            const value = input.type === "checkbox" ? input.checked
                : input.dataset.seconds !== undefined ? Math.round(input.valueAsNumber * 1000)
                : input.valueAsNumber;
            updateSettings({ ...USER_CONFIG, [key]: value });
        });

        shadow.querySelectorAll('[data-action="close"], [data-action="done"]').forEach(button => {
            button.addEventListener("click", () => {
                if (saveTimer !== null) flushSave();
                if (!hasUnsavedConfig || button.dataset.action === "close") dialog.close();
            });
        });
        retry.addEventListener("click", flushSave);
        reset.addEventListener("click", () => {
            if (!reset.dataset.confirm) {
                reset.dataset.confirm = "true";
                reset.textContent = "确认恢复默认";
                notify("确认后将应用并保存默认设置。");
                return;
            }
            cancelResetConfirmation();
            updateSettings(DEFAULT_CONFIG);
            fillConfigControls(form, host.dataset.theme);
            notify(hasUnsavedConfig ? "正在保存默认设置…" : "已使用默认设置");
        });

        shadow.querySelector('[data-action="import"]').addEventListener("click", () => {
            let parsed;
            try {
                parsed = JSON.parse(textarea.value);
                if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
            } catch (_) {
                notify("无法导入，请粘贴有效的 JSON 对象。", true);
                textarea.focus();
                return;
            }
            if (!Object.keys(parsed).some(key => Object.hasOwn(DEFAULT_CONFIG, key))) {
                notify("JSON 中没有可识别的配置项。", true);
                return;
            }
            updateSettings({ ...USER_CONFIG, ...parsed });
            fillConfigControls(form, host.dataset.theme);
            notify(hasUnsavedConfig ? "已导入，正在保存…" : "已导入配置");
        });
        shadow.querySelector('[data-action="copy"]').addEventListener("click", async () => {
            textarea.value = JSON.stringify(USER_CONFIG, null, 2);
            try {
                await navigator.clipboard.writeText(textarea.value);
                notify("配置已复制");
            } catch (_) {
                textarea.select();
                notify("请复制已选中的 JSON。");
            }
        });
        shadow.querySelector('[data-action="download"]').addEventListener("click", () => {
            downloadConfig();
            notify("已下载配置");
        });

        dialog.addEventListener("close", () => {
            if (saveTimer !== null) flushSave();
            window.removeEventListener("pagehide", flushSave);
            host.remove();
            configPanelOpen = false;
            resumeCursorAutoHide?.();
            if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
        }, { once: true });
        window.addEventListener("pagehide", flushSave);

        fillConfigControls(form, host.dataset.theme);
        refreshConfigPreview(preview);
        if (hasUnsavedConfig) {
            notify("已应用，保存失败。", true);
            retry.hidden = false;
        } else {
            notify("设置已同步");
        }
        document.documentElement.classList.remove("tm-chatgpt-cursor-hidden");
        configPanelOpen = true;
        document.body.appendChild(host);
        dialog.showModal();
    }

    function renderConfigField([key, label, unit, description]) {
        const caption = `<span>${label}${description ? `<small id="${key}-description">${description}</small>` : ""}</span>`;
        if (typeof DEFAULT_CONFIG[key] === "boolean") {
            return `<label class="row">${caption}<input class="switch" name="${key}" type="checkbox"
                role="switch" aria-label="${label}" ${description ? `aria-describedby="${key}-description"` : ""}></label>`;
        }
        const {min, max, step = "any"} = CONFIG_NUMBER_LIMITS[key];
        const scale = unit === "秒" ? 1000 : 1;
        return `<label class="row">${caption}<span class="number">
            <input name="${key}" type="number" step="${step}" min="${min / scale}" max="${max / scale}"
                ${scale === 1000 ? "data-seconds" : ""} required aria-label="${label}">
            <span class="unit" aria-hidden="true">${unit}</span>
        </span></label>`;
    }

    function renderColorField([key, label]) {
        return `<div class="row">
            <label for="${key}">${label}</label>
            <span class="color-controls">
                <input class="switch" name="${key}Enabled" type="checkbox" role="switch" data-color="${key}" aria-label="自定义${label}">
                <input type="color" data-color="${key}" aria-label="选取${label}">
                <input class="hex" id="${key}" name="${key}" type="text" autocomplete="off" spellcheck="false" maxlength="7">
            </span>
        </div>`;
    }

    function fillConfigControls(form, theme) {
        for (const [key, value] of Object.entries(USER_CONFIG)) {
            const input = form.elements.namedItem(key);
            if (!input) continue;
            input.removeAttribute("aria-invalid");
            if (isColorConfigKey(key)) {
                const enabled = Boolean(value);
                input.disabled = !enabled;
                input.value = value || (theme === "dark" ? "#edf1fb" : "#151b28");
                form.elements.namedItem(`${key}Enabled`).checked = enabled;
                form.querySelector(`[data-color="${key}"][type="color"]`).value = input.value;
            } else if (input.type === "checkbox") {
                input.checked = value;
            } else {
                input.value = input.dataset.seconds !== undefined ? value / 1000 : value;
            }
        }
        syncConfigAvailability(form);
    }

    function syncConfigAvailability(form) {
        form.querySelectorAll("[data-depends]").forEach(group => {
            group.disabled = !form.elements.namedItem(group.dataset.depends).checked;
        });
    }

    function refreshConfigPreview(preview) {
        for (const [key, value] of Object.entries({
            size: `${USER_CONFIG.messageFontSize}px`,
            line: USER_CONFIG.messageLineHeight,
            heading: `${USER_CONFIG.h2Size}px`,
            code: `${USER_CONFIG.codeFontSize}px`,
            math: `${USER_CONFIG.mathFontSize}px`,
            bubble: `${USER_CONFIG.userBubbleMaxWidth}%`,
            "user-size": `${USER_CONFIG.userMessageFontSize}px`,
            "user-line": USER_CONFIG.userMessageLineHeight,
            text: USER_CONFIG.assistantTextColor || "var(--text)",
            bold: USER_CONFIG.assistantBoldColor || "currentColor",
            "heading-color": USER_CONFIG.assistantH2Color || "currentColor",
            user: USER_CONFIG.userTextColor || "var(--text)"
        })) {
            preview.style.setProperty(`--sample-${key}`, value);
        }
    }

    function downloadConfig() {
        const blob = new Blob([JSON.stringify(USER_CONFIG, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "chatgpt-custom-ui-config.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    registerConfigMenu();

    function isColorConfigKey(key) {
        return key.endsWith("Color");
    }

    function normalizeColorValue(value) {
        const colorValue =
            String(value).trim();

        return isValidColorValue(colorValue)
            ? colorValue
            : "";
    }

    function isValidColorValue(value) {
        return /^#[0-9a-fA-F]{6}$/.test(
            String(value).trim()
        );
    }

    const layoutVariables = {
        contentWidth: ["--chatgpt-content-width", "px"],
        composerWidth: ["--chatgpt-composer-width", "px"],
        userBubbleMaxWidth: ["--chatgpt-user-bubble-max-width", "%"],
        messageFontSize: ["--chatgpt-message-font-size", "px"],
        messageLineHeight: ["--chatgpt-message-line-height", ""],
        quizOptionFontSize: ["--chatgpt-quiz-option-font-size", "px"],
        mathFontSize: ["--chatgpt-math-font-size", "px"],
        inputFontSize: ["--chatgpt-input-font-size", "px"],
        codeFontSize: ["--chatgpt-code-font-size", "px"],
        h1Size: ["--chatgpt-h1-size", "px"],
        h2Size: ["--chatgpt-h2-size", "px"],
        h3Size: ["--chatgpt-h3-size", "px"],
        userMessageFontSize: ["--chatgpt-user-message-font-size", "px"],
        userMessageLineHeight: ["--chatgpt-user-message-line-height", ""]
    };
    const motionVariables = {
        composerTransitionTime: ["--chatgpt-composer-transition", "ms"],
        composerHideTranslateY: ["--chatgpt-composer-hide-translate", "px"],
        bottomArrowFadeDuration: ["--chatgpt-arrow-fade", "ms"]
    };
    const configuredColorStyle = document.createElement("style");
    configuredColorStyle.setAttribute("data-tm-chatgpt-configured-colors", "true");
    applyUserConfigCssVariables();
    injectConfiguredColorCss();

    function applyUserConfigCssVariables() {
        const rootStyle = document.documentElement.style;
        for (const [key, [variable, unit]] of Object.entries({ ...layoutVariables, ...motionVariables })) {
            rootStyle.setProperty(variable, `${USER_CONFIG[key]}${unit}`);
        }
    }

    function getReadingAnchor() {
        const scroller = document.querySelector('[data-tm-chatgpt-scroller="true"]') || document.scrollingElement;
        if (!scroller) return null;
        const top = Math.max(0, scroller.getBoundingClientRect().top);
        const readingLine = top + 75;
        const containsLine = element => {
            const rect = element.getBoundingClientRect();
            return rect.height > 0 && rect.top <= readingLine && rect.bottom > readingLine;
        };
        const turn = Array.from(scroller.querySelectorAll("[data-turn-key], main article")).find(containsLine);
        if (!turn) return null;
        const anchor = Array.from(turn.querySelectorAll("p, h1, h2, h3, pre, table, .katex-display")).find(containsLine) || turn;
        return { scroller, anchor, top: anchor.getBoundingClientRect().top };
    }

    function applyConfigChanges(settings) {
        const next = normalizeConfig(settings);
        const changes = Object.keys(next).filter(key => next[key] !== USER_CONFIG[key]);
        if (!changes.length) return false;

        const affectsLayout = changes.some(key => Object.hasOwn(layoutVariables, key));
        const reading = affectsLayout ? getReadingAnchor() : null;
        Object.assign(USER_CONFIG, next);
        if (affectsLayout || changes.some(key => Object.hasOwn(motionVariables, key))) applyUserConfigCssVariables();
        if (changes.some(isColorConfigKey)) injectConfiguredColorCss();
        if (affectsLayout) {
            scheduleHistoryHeightGuard();
            if (reading?.anchor.isConnected) {
                const offset = reading.anchor.getBoundingClientRect().top - reading.top;
                if (Math.abs(offset) > 1) reading.scroller.scrollTop += offset;
            }
        }
        const changedKeys = new Set(changes);
        for (const handler of configChangeHandlers) handler(changedKeys);
        return true;
    }

    function getComposerTriggerHeight() {
        return USER_CONFIG.composerAutoHideEnabled
            ? Math.min(window.innerHeight / 2, Math.max(1, USER_CONFIG.composerTriggerHeight))
            : 0;
    }

    function injectConfiguredColorCss() {
        const rules = [];

        // 同时支持旧 Markdown 和新版 DIL 渲染器；限定消息范围，
        // 不把输入框、工具按钮或用户消息中的加粗误当成回复。
        const assistantScopes = [
            'main [data-message-author-role="assistant"]',
            'main [data-markdown-text-style="assistant-message"]'
        ];
        const userScopes = [
            'main [data-message-author-role="user"]',
            'main [data-user-message-bubble="true"]'
        ];
        const scopedSelectors = (scopes, targets) => scopes.flatMap(
            scope => targets.map(target => target ? `${scope} ${target}` : scope)
        ).join(",\n");

        addColorRule(
            rules,
            USER_CONFIG.assistantTextColor,
            scopedSelectors(assistantScopes, [
                "", "p", "li", "ol", "ul", "blockquote", "table", "th", "td",
                ".markdown", ".prose",
                // DIL 的普通文字可能自带颜色，不能仅依赖根节点继承。
                ':where([data-d-component="text"]:not([data-d-inline]))'
            ])
        );

        addColorRule(
            rules,
            USER_CONFIG.assistantBoldColor,
            scopedSelectors(assistantScopes, [
                "strong", "b", '[data-d-default-strong]', '[data-d-weight="bold"]'
            ])
        );

        for (const [tag, color] of [
            ["h1", USER_CONFIG.assistantH1Color],
            ["h2", USER_CONFIG.assistantH2Color],
            ["h3", USER_CONFIG.assistantH3Color]
        ]) {
            addColorRule(rules, color, scopedSelectors(assistantScopes, [tag]));

            // 标题中的加粗仍使用标题颜色；流式文字和内联文字继承标题。
            if (isValidColorValue(color)) {
                rules.push(`${scopedSelectors(assistantScopes, [
                    `${tag} strong`, `${tag} b`, `${tag} [data-d-text-flow]`
                ])} { color: inherit !important; }`);
            }
        }

        addColorRule(
            rules,
            USER_CONFIG.userTextColor,
            scopedSelectors(userScopes, ["", "p", "a", "span"])
        );

        if (!rules.length) {
            configuredColorStyle.remove();
            return;
        }
        configuredColorStyle.textContent = rules.join("\n\n");
        if (!configuredColorStyle.isConnected) document.documentElement.appendChild(configuredColorStyle);
    }

    function addColorRule(rules, color, selector) {
        const colorValue =
            normalizeColorValue(color);

        if (!colorValue) return;

        rules.push(`
            ${selector} {
                color: ${colorValue} !important;
            }
        `);
    }



    /* ==================== 整合 CSS：页面排版与字体 ==================== */

    injectIntegratedLayoutCss();

    function injectIntegratedLayoutCss() {
        const style = document.createElement("style");
        style.setAttribute("data-tm-chatgpt-integrated-layout-css", "true");
        style.textContent = "/* =========================================================\n   ChatGPT 网页版自定义样式\n   =========================================================\n\n   本 CSS 只负责：\n\n   1. 聊天正文宽度\n   2. 底部输入框宽度\n   3. 聊天正文字体\n   4. 输入框字体\n   5. 标题字体\n   6. 代码字体\n   7. 表格、长链接等排版\n\n   注意：\n\n   输入框自动隐藏、\n   阅读状态底部透明、\n   ChatGPT can make mistakes 提示隐藏\n\n   全部交给 Tampermonkey 脚本处理。\n\n   Stylus 不再控制：\n   opacity\n   transform\n   display\n   background\n   box-shadow\n\n   这样可以避免两个脚本互相冲突。\n   ========================================================= */\n\n\n\n/* =========================================================\n   一、参数区\n   =========================================================\n\n   所有默认值都在脚本顶部的 DEFAULT_CONFIG 里，\n   实际生效值由 applyUserConfigCssVariables() 以内联变量写入。\n   修改请改 DEFAULT_CONFIG，或使用“自定义配置”面板。\n   ========================================================= */\n\n/* 参数区 CSS 变量由 applyUserConfigCssVariables() 内联注入，此处不再重复声明。 */\n\n\n\n/* =========================================================\n   二、聊天正文区域加宽\n   ========================================================= */\n\n\n/*\n * 新版 ChatGPT 每条消息通常都有：\n *\n * data-message-author-role=\"assistant\"\n * data-message-author-role=\"user\"\n *\n * 直接调整消息区域宽度。\n */\nmain [data-message-author-role] {\n\n    max-width: var(--chatgpt-content-width) !important;\n}\n\n\n\n/*\n * 兼容部分旧版 / 特殊页面结构。\n */\nmain article {\n\n    max-width: var(--chatgpt-content-width) !important;\n}\n\n\n\n/* =========================================================\n   三、底部输入框宽度\n   =========================================================\n\n   注意：\n\n   这里只改宽度。\n\n   不修改：\n   opacity\n   transform\n   display\n   background\n   box-shadow\n\n   因为这些状态现在由 Tampermonkey 负责。\n   ========================================================= */\n\n\n/*\n * Tampermonkey 已经识别出来的真正输入框。\n *\n * 这个选择器优先级最高、最准确。\n */\nform[data-tm-chatgpt-composer=\"true\"] {\n\n    max-width: var(--chatgpt-composer-width) !important;\n}\n\n\n\n/*\n * ChatGPT 新版可能使用 composer 标记。\n *\n * 作为 Tampermonkey 标记尚未建立时的兜底。\n */\nmain [data-testid=\"composer\"],\nmain [class*=\"composer\"] {\n\n    max-width: var(--chatgpt-composer-width) !important;\n}\n\n\n\n/*\n * 普通 form 作为最后兜底。\n *\n * 不设置任何显示/隐藏效果。\n */\nmain form {\n\n    max-width: var(--chatgpt-composer-width) !important;\n}\n\n\n\n/* =========================================================\n   四、聊天正文普通字体\n   ========================================================= */\n\n\n/*\n * 普通段落和列表。\n *\n * p\n * = 普通段落\n *\n * li\n * = 列表项目\n *\n * ol\n * = 有序列表\n *\n * ul\n * = 无序列表\n *\n * blockquote\n * = 引用\n *\n * table / th / td\n * = 表格\n */\n\nmain [data-message-author-role] p,\nmain [data-message-author-role] li,\nmain [data-message-author-role] ol,\nmain [data-message-author-role] ul,\nmain [data-message-author-role] blockquote,\nmain [data-message-author-role] table,\nmain [data-message-author-role] th,\nmain [data-message-author-role] td,\n\nmain article p,\nmain article li,\nmain article ol,\nmain article ul,\nmain article blockquote,\nmain article table,\nmain article th,\nmain article td {\n\n    font-size:\n        var(--chatgpt-message-font-size)\n        !important;\n\n    line-height:\n        var(--chatgpt-message-line-height)\n        !important;\n}\n\n\n\n/* =========================================================\n   五、Markdown / Prose 容器字体\n   =========================================================\n\n   ChatGPT 回答正文通常会被包在 Markdown / Prose 容器中。\n\n   这里作为字体设置的第二层保障。\n   ========================================================= */\n\nmain [data-message-author-role] .markdown,\nmain [data-message-author-role] .prose,\n\nmain article .markdown,\nmain article .prose {\n\n    font-size:\n        var(--chatgpt-message-font-size)\n        !important;\n\n    line-height:\n        var(--chatgpt-message-line-height)\n        !important;\n}\n\n\n\n/* =========================================================\n   六、一级标题 H1\n   ========================================================= */\n\nmain [data-message-author-role] h1,\nmain article h1 {\n\n    font-size:\n        var(--chatgpt-h1-size)\n        !important;\n\n    line-height:\n        1.35\n        !important;\n}\n\n\n\n/* =========================================================\n   七、二级标题 H2\n   ========================================================= */\n\nmain [data-message-author-role] h2,\nmain article h2 {\n\n    font-size:\n        var(--chatgpt-h2-size)\n        !important;\n\n    line-height:\n        1.4\n        !important;\n}\n\n\n\n/* =========================================================\n   八、三级标题 H3\n   ========================================================= */\n\nmain [data-message-author-role] h3,\nmain article h3 {\n\n    font-size:\n        var(--chatgpt-h3-size)\n        !important;\n\n    line-height:\n        1.45\n        !important;\n}\n\n\n\n/* =========================================================\n   九、代码块\n   ========================================================= */\n\n\n/*\n * pre\n *\n * 整个代码块外层。\n *\n * width: 100%\n * → 尽量占满正文区域。\n *\n * overflow-x: auto\n * → 一行代码太长时出现横向滚动，\n *   不会把整个网页撑宽。\n */\n\nmain pre {\n\n    width:\n        100%\n        !important;\n\n    max-width:\n        100%\n        !important;\n\n    font-size:\n        var(--chatgpt-code-font-size)\n        !important;\n\n    line-height:\n        1.55\n        !important;\n\n    overflow-x:\n        auto\n        !important;\n}\n\n\n\n/*\n * code\n *\n * 控制真正的代码文字。\n *\n * 包括：\n *\n * `行内代码`\n *\n * 和整块代码里的文字。\n */\n\nmain code,\nmain pre code {\n\n    font-size:\n        var(--chatgpt-code-font-size)\n        !important;\n}\n\n\n\n/* =========================================================\n   十、输入框字体\n   ========================================================= */\n\n\n/*\n * textarea\n *\n * 兼容旧版输入框。\n *\n *\n * [contenteditable=\"true\"]\n *\n * 兼容新版富文本输入框。\n */\n\nmain textarea,\n\nmain [contenteditable=\"true\"],\n\nmain [data-testid=\"composer\"] textarea,\n\nmain [class*=\"composer\"] textarea,\n\nform[data-tm-chatgpt-composer=\"true\"] textarea,\n\nform[data-tm-chatgpt-composer=\"true\"]\n[contenteditable=\"true\"] {\n\n    font-size:\n        var(--chatgpt-input-font-size)\n        !important;\n\n    line-height:\n        1.5\n        !important;\n}\n\n\n\n/* =========================================================\n   十一、表格\n   ========================================================= */\n\n\n/*\n * 表格内容很宽时允许横向滚动，\n * 防止整个页面被撑开。\n */\n\nmain table {\n\n    max-width:\n        100%\n        !important;\n}\n\n\n\n/* =========================================================\n   十二、防止长文字撑坏布局\n   ========================================================= */\n\n\n/*\n * 很长的网址、\n * 很长的英文字符串、\n * 随机字符串，\n *\n * 如果一行放不下，\n * 允许浏览器自动换行。\n */\n\nmain p,\nmain li,\nmain blockquote {\n\n    overflow-wrap:\n        anywhere\n        !important;\n}\n\n\n\n/* =========================================================\n   十三、图片和媒体防止超出正文\n   ========================================================= */\n\nmain [data-message-author-role] img,\nmain article img,\n\nmain [data-message-author-role] video,\nmain article video {\n\n    max-width:\n        100%\n        !important;\n\n    height:\n        auto\n        !important;\n}\n\n\n\n/* =========================================================\n   十四、与 Tampermonkey 自动隐藏脚本的兼容说明\n   =========================================================\n\n   下面这些样式，本 Stylus CSS 故意不设置：\n\n   opacity\n   transform\n   pointer-events\n   display\n   visibility\n\n   background\n   background-image\n   box-shadow\n   filter\n   backdrop-filter\n\n\n   原因：\n\n   Tampermonkey 脚本目前负责：\n\n   1. 输入框隐藏\n   2. 输入框弹出\n   3. 鼠标点击输入框上方的非交互区域时隐藏\n   4. 阅读状态底部透明\n   5. 隐藏：\n      ChatGPT can make mistakes.\n      Check important info.\n\n   因此：\n\n   Stylus = 页面排版\n\n   Tampermonkey = 输入框动态行为\n\n   两者职责分离，避免互相冲突。\n   ========================================================= */\n\n\n/* =========================================================\n   用户提问字体大小\n   ========================================================= */\n\n/* 只调整你自己发送的消息 */\nmain [data-message-author-role=\"user\"],\nmain [data-message-author-role=\"user\"] * {\n    font-size: var(--chatgpt-user-message-font-size) !important;\n    line-height: var(--chatgpt-user-message-line-height) !important;\n}\n\n\n/* =========================================================\n   用户提问气泡宽度\n   ========================================================= */\n\n/* 整个用户消息容器靠右 */\nmain [data-message-author-role=\"user\"] {\n    display: flex !important;\n    justify-content: flex-end !important;\n    min-width: 0 !important;\n}\n\n\n/* 用户提问气泡本身限制宽度 */\nmain [data-message-author-role=\"user\"] > div {\n    max-width: var(--chatgpt-user-bubble-max-width) !important;\n    width: fit-content !important;\n    min-width: 0 !important;\n    box-sizing: border-box !important;\n    overflow-wrap: anywhere !important;\n    word-break: break-word !important;\n}\n\n\n/* 用户提问中的长链接 / 长字符串正常换行 */\nmain [data-message-author-role=\"user\"] p,\nmain [data-message-author-role=\"user\"] a,\nmain [data-message-author-role=\"user\"] span {\n    max-width: 100% !important;\n    min-width: 0 !important;\n    overflow-wrap: anywhere !important;\n    word-break: break-word !important;\n}\n";
        style.textContent += `
            /* 沿用新版对话容器的宽度与内边距计算。 */
            main [class~="max-w-(--thread-body-max-width)"] {
                --thread-content-max-width: var(--chatgpt-content-width) !important;
            }

            main [class~="max-w-(--thread-body-max-width)"][data-thread-composer-backdrop="true"] {
                --thread-content-max-width: var(--chatgpt-composer-width) !important;
            }

            /* 兼容旧版正文宽度类。 */
            main :is(
                [class~="max-w-2xl"],
                [class~="max-w-3xl"],
                [class~="max-w-4xl"],
                [class~="max-w-5xl"],
                [class~="max-w-6xl"],
                [class~="max-w-7xl"]
            ) {
                max-width: var(--chatgpt-content-width) !important;
            }
        `;

        document.documentElement.appendChild(style);
    }


    // ChatGPT 新版消息没有 data-message-author-role / article。
    // 只补齐对应排版选择器，沿用上面的用户配置变量。
    const dilDiagramNotes = '[data-d-component="box"][data-d-direction="col"]:not([data-d-has-width])';
    const dilDiagramBlock = '[data-d-component="box"][data-d-has-height][data-d-align="center"][data-d-justify="center"]';
    const dilDiagramLabel = '[data-d-component="text"]';
    const dilDiagramColumn = `main [data-dil-response] [data-d-component="row"] >
        [data-d-component="box"][data-d-direction="col"][data-d-has-width]:has(> ${dilDiagramBlock} > ${dilDiagramLabel}):has(+ ${dilDiagramNotes})`;
    const mathScopes = 'main :is([data-d-component="math"], [data-message-author-role="assistant"], [data-markdown-text-style="assistant-message"])';
    const modernMessageStyle = document.createElement("style");
    modernMessageStyle.setAttribute("data-tm-chatgpt-modern-message-css", "true");
    modernMessageStyle.textContent = `
        /* 自动列宽表格使用正文的可用宽度，而不是原生的 768px 限制。
         * 还原 DIL 视口两侧的外扩留白，保留其横向滚动能力。 */
        main [data-dil-response] [data-d-component="table"]:has(> [data-d-table-viewport] > table[data-d-column-sizing="auto"]) {
            margin-inline: 0 !important;
            min-width: 0 !important;
        }
        main [data-dil-response] [data-d-component="table"] > [data-d-table-viewport]:has(> table[data-d-column-sizing="auto"]) {
            padding-inline: 0 !important;
        }
        main [data-dil-response] [data-d-table-viewport] > table[data-d-column-sizing="auto"] {
            width: 100% !important;
        }
        /* 使用内容盒保证两个汉字的宽度不被单元格内边距占掉。 */
        main [data-dil-response] [data-d-table-viewport] > table[data-d-column-sizing="auto"] :is(th, td) {
            box-sizing: content-box !important;
            min-width: 2em !important;
            overflow-wrap: anywhere !important;
        }

        /* DIL 单选和多选的 label 有独立字号，不能只靠正文继承。 */
        main [data-dil-response] [data-d-component="radio"] > label,
        main [data-dil-response] [data-d-component="checkbox"] + label {
            font-size: var(--chatgpt-quiz-option-font-size) !important;
            line-height: var(--chatgpt-message-line-height) !important;
        }

        /* 只缩放 KaTeX 根节点，保留上下标、分数等元素的相对大小。 */
        ${mathScopes} .katex {
            font-size: var(--chatgpt-math-font-size) !important;
        }
        /* 短公式仍居中，长公式从左侧开始进入横向滚动区。 */
        ${mathScopes} .katex-display > .katex {
            inline-size: max-content;
            min-inline-size: 100%;
        }
        ${mathScopes} .katex-display:not([data-d-component="math"] .katex-display) {
            overflow-x: auto;
        }

        /* 固定宽度的色块图按正文调节列宽，窄屏给说明文字保留空间。 */
        ${dilDiagramColumn} {
            min-inline-size: min(45%, calc(7 * var(--chatgpt-message-font-size)));
            max-inline-size: 45%;
        }
        ${dilDiagramColumn} > ${dilDiagramBlock} {
            min-block-size: min-content;
        }
        ${dilDiagramColumn} > ${dilDiagramBlock} > ${dilDiagramLabel} {
            text-align: center;
        }
        ${dilDiagramColumn} > [data-d-component="caption"] {
            font-size: calc(0.85 * var(--chatgpt-message-font-size)) !important;
        }
        /* 并排图的说明和色块图、SVG 图下方的图注跟随正文设置。 */
        ${dilDiagramColumn} + ${dilDiagramNotes} > [data-d-component="caption"],
        main [data-dil-response] [data-d-component="box"] >
            :is([data-d-component="row"], img[data-d-component="svg"]) + [data-d-component="caption"] {
            font-size: var(--chatgpt-message-font-size) !important;
            line-height: var(--chatgpt-message-line-height) !important;
        }

        main [data-markdown-text-style="assistant-message"],
        main [data-markdown-text-style="assistant-message"] p,
        main [data-markdown-text-style="assistant-message"] li,
        main [data-markdown-text-style="assistant-message"] ol,
        main [data-markdown-text-style="assistant-message"] ul,
        main [data-markdown-text-style="assistant-message"] blockquote,
        main [data-markdown-text-style="assistant-message"] table,
        main [data-markdown-text-style="assistant-message"] th,
        main [data-markdown-text-style="assistant-message"] td {
            font-size: var(--chatgpt-message-font-size) !important;
            line-height: var(--chatgpt-message-line-height) !important;
        }

        main [data-markdown-text-style="assistant-message"] h1 {
            font-size: var(--chatgpt-h1-size) !important;
            line-height: 1.35 !important;
        }
        main [data-markdown-text-style="assistant-message"] h2 {
            font-size: var(--chatgpt-h2-size) !important;
            line-height: 1.4 !important;
        }
        main [data-markdown-text-style="assistant-message"] h3 {
            font-size: var(--chatgpt-h3-size) !important;
            line-height: 1.45 !important;
        }

        main [data-user-message-bubble="true"],
        main [data-user-message-bubble="true"] * {
            font-size: var(--chatgpt-user-message-font-size) !important;
            line-height: var(--chatgpt-user-message-line-height) !important;
        }
        main [data-user-message-bubble="true"] {
            max-width: var(--chatgpt-user-bubble-max-width) !important;
            width: fit-content !important;
        }

        main [data-markdown-text-style="assistant-message"] img,
        main [data-markdown-text-style="assistant-message"] video {
            max-width: 100% !important;
            height: auto !important;
        }
    `;
    // 保留源码换行。新版 ChatGPT 用 whitespace-pre-wrap 类表示用户开启
    // 换行，不能用固定的 white-space 覆盖原生按钮；内部高亮继承 pre。
    // 旧版没有该标记时默认不折行，超长行由 pre 横向滚动。
    modernMessageStyle.textContent += `
        main pre {
            box-sizing: border-box !important;
            min-width: 0 !important;
            white-space: pre !important;
            overflow-wrap: normal !important;
            word-break: normal !important;
        }

        main pre.whitespace-pre-wrap {
            white-space: pre-wrap !important;
            overflow-wrap: anywhere !important;
        }

        main pre code,
        main pre code * {
            white-space: inherit !important;
            overflow-wrap: inherit !important;
            word-break: inherit !important;
        }

        main pre code {
            max-width: none !important;
        }

        /* 保留 DIL 为图表和小型示意图指定的宽度。
         * 按视口比例限制全宽图表的高度，避免矮窗口把图中文字压得太小；
         * 窄栏仍可按原比例缩小，过高的图则用 contain 完整显示。
         */
        [data-dil-message-id] img[data-d-component="svg"],
        main [data-message-author-role] img[data-d-component="svg"] {
            max-width: 100% !important;
            height: auto !important;
            max-height: clamp(340px, 75dvh, 560px) !important;
            object-fit: contain !important;
        }
    `;
    document.documentElement.appendChild(modernMessageStyle);

    /*
     * 新版 ChatGPT 会给每轮消息和整个虚拟列表写入缓存高度。自定义字体、
     * 行距或正文宽度改变实际排版后，提交下一问的瞬间，上一轮的缓存高度
     * 偶尔仍是旧值，后续问题便会覆盖旧回复；刷新页面会因重新测量而恢复。
     *
     * 永久用 CSS 覆盖这些高度会破坏原生虚拟列表和滚动定位。这里只在“已有
     * 下一轮且上一轮内容确实高于缓存”时加临时 min-height；原生缓存追上后
     * 立即撤销，让 ChatGPT 继续拥有正常的虚拟化与滚动行为。
     */
    const HISTORY_GUARD_ATTRIBUTE = "data-tm-chatgpt-history-height-guard";
    const HISTORY_GUARD_HEIGHT = "--tm-chatgpt-history-min-height";
    const HISTORY_GUARD_TOLERANCE = 2;
    let historyGuardScheduled = false;
    let historyGuardTimers = [];
    const historyGuardObservers = new WeakMap();

    const historyGuardStyle = document.createElement("style");
    historyGuardStyle.setAttribute("data-tm-chatgpt-history-guard-css", "true");
    historyGuardStyle.textContent = `
        [${HISTORY_GUARD_ATTRIBUTE}="true"] {
            min-height: var(${HISTORY_GUARD_HEIGHT}) !important;
        }
    `;
    document.documentElement.appendChild(historyGuardStyle);

    function getInlinePixelHeight(element) {
        const match = element?.style?.height?.match(/^([0-9]+(?:\.[0-9]+)?)px$/);
        return match ? Number(match[1]) : null;
    }

    function clearHistoryHeightGuard(element) {
        if (!element) return;
        historyGuardObservers.get(element)?.disconnect();
        historyGuardObservers.delete(element);
        element.removeAttribute(HISTORY_GUARD_ATTRIBUTE);
        element.style.removeProperty(HISTORY_GUARD_HEIGHT);
    }

    function setHistoryHeightGuard(element, height) {
        const guardedHeight = `${Math.ceil(height)}px`;
        if (element.style.getPropertyValue(HISTORY_GUARD_HEIGHT) !== guardedHeight) {
            element.style.setProperty(HISTORY_GUARD_HEIGHT, guardedHeight);
        }
        if (element.getAttribute(HISTORY_GUARD_ATTRIBUTE) !== "true") {
            element.setAttribute(HISTORY_GUARD_ATTRIBUTE, "true");
        }

        if (!historyGuardObservers.has(element)) {
            const observer = new MutationObserver(scheduleHistoryHeightGuard);
            observer.observe(element, { attributes: true, attributeFilter: ["style"] });
            historyGuardObservers.set(element, observer);
        }
    }

    function reconcileHistoryHeightGuards() {
        const conversation = document.querySelector(
            'main [data-chatgpt-conversation-selection-target="true"]'
        );
        const turns = conversation
            ? Array.from(conversation.querySelectorAll("[data-turn-key]"))
            : [];

        const activeGuards = document.querySelectorAll(
            `[${HISTORY_GUARD_ATTRIBUTE}="true"]`
        );
        activeGuards.forEach(element => {
            if (!conversation?.contains(element)) clearHistoryHeightGuard(element);
        });

        if (turns.length < 2) {
            activeGuards.forEach(clearHistoryHeightGuard);
            return;
        }

        let guardedTurn = false;
        for (const turn of turns.slice(0, -1)) {
            const cache = turn.parentElement;
            if (!cache || cache.children.length !== 1 || cache.firstElementChild !== turn) {
                if (cache?.hasAttribute(HISTORY_GUARD_ATTRIBUTE)) {
                    clearHistoryHeightGuard(cache);
                }
                continue;
            }

            const cachedHeight = getInlinePixelHeight(cache);
            const contentHeight = turn.getBoundingClientRect().height;
            if (cachedHeight === null || contentHeight <= 0) {
                clearHistoryHeightGuard(cache);
                continue;
            }

            if (cachedHeight + HISTORY_GUARD_TOLERANCE < contentHeight) {
                setHistoryHeightGuard(cache, contentHeight);
                guardedTurn = true;
            }
            else {
                clearHistoryHeightGuard(cache);
            }
        }

        const turnColumn = turns[0].parentElement?.parentElement;
        const totalCache = turnColumn?.parentElement;
        if (!guardedTurn) {
            if (totalCache?.hasAttribute(HISTORY_GUARD_ATTRIBUTE)) {
                clearHistoryHeightGuard(totalCache);
            }
            return;
        }

        const totalCachedHeight = getInlinePixelHeight(totalCache);
        if (!turnColumn || totalCachedHeight === null) return;

        const contentHeight = Math.max(
            turnColumn.getBoundingClientRect().height,
            turnColumn.scrollHeight
        );
        if (totalCachedHeight + HISTORY_GUARD_TOLERANCE < contentHeight) {
            setHistoryHeightGuard(totalCache, contentHeight);
        }
        else {
            clearHistoryHeightGuard(totalCache);
        }
    }

    function scheduleHistoryHeightGuard() {
        if (historyGuardScheduled) return;
        historyGuardScheduled = true;
        requestAnimationFrame(() => requestAnimationFrame(() => {
            historyGuardScheduled = false;
            reconcileHistoryHeightGuards();
        }));

        historyGuardTimers.forEach(clearTimeout);
        historyGuardTimers = [250, 1000, 2500].map(delay =>
            setTimeout(reconcileHistoryHeightGuards, delay)
        );
    }


    /*
     * =========================================================
     * ChatGPT Custom UI
     *
     * 模块 1：输入框自动隐藏 + 首页常显 + 控件保护 + 删除免责声明
     * 模块 2：跳到底部箭头智能显示
     * 模块 3：右上角按钮透明悬停显示
     * 模块 4：鼠标静止 4 秒自动隐藏
     *
     * 这一版优先保持三个原脚本的行为不变。
     * 各模块仍使用自己的局部作用域，因此同名变量/函数不会冲突。
     * =========================================================
     */

    function normalizeText(text) {
        return text?.replace(/\s+/g, " ").trim().toLowerCase() ?? "";
    }

    const sharedMouseMoveHandlers = [];

    document.addEventListener(
        "mousemove",
        event => {
            for (const handler of sharedMouseMoveHandlers) {
                try {
                    handler(event);
                }

                catch (error) {
                    console.error(
                        "[ChatGPT Custom UI] mousemove handler failed",
                        error
                    );
                }
            }
        },
        { passive: true }
    );

    function onSharedMouseMove(handler) {
        sharedMouseMoveHandlers.push(handler);
    }

    const sharedMutationHandlers = [];

    const sharedMutationObserver =
        new MutationObserver(
            mutationRecords => {
                for (const handler of sharedMutationHandlers) {
                    try {
                        handler(mutationRecords);
                    }

                    catch (error) {
                        console.error(
                            "[ChatGPT Custom UI] mutation handler failed",
                            error
                        );
                    }
                }
            }
        );

    if (document.body || document.documentElement) {
        sharedMutationObserver.observe(
            document.body ||
                document.documentElement,
            {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: [
                    "aria-label",
                    "title",
                    "data-testid",
                    "role"
                ]
            }
        );
    }

    function onSharedMutation(handler) {
        sharedMutationHandlers.push(handler);
    }

    onSharedMutation(mutationRecords => {
        const turnAdded = mutationRecords.some(record =>
            Array.from(record.addedNodes || []).some(node =>
                node.nodeType === Node.ELEMENT_NODE && (
                    node.matches?.("[data-turn-key]") ||
                    node.querySelector?.("[data-turn-key]")
                )
            )
        );

        if (turnAdded) scheduleHistoryHeightGuard();
    });

    document.addEventListener("submit", scheduleHistoryHeightGuard, true);

    const sharedRouteChangeHandlers = [];

    function getSharedRouteKey() {
        return location.pathname + location.search + location.hash;
    }

    let sharedLastRoute = getSharedRouteKey();

    setInterval(
        () => {
            if (document.hidden) {
                return;
            }

            const nextRoute = getSharedRouteKey();

            if (nextRoute === sharedLastRoute) {
                return;
            }

            sharedLastRoute = nextRoute;

            for (const handler of sharedRouteChangeHandlers) {
                try {
                    handler(sharedLastRoute);
                }

                catch (error) {
                    console.error(
                        "[ChatGPT Custom UI] route handler failed",
                        error
                    );
                }
            }
        },
        300
    );

    function onSharedRouteChange(handler) {
        sharedRouteChangeHandlers.push(handler);

        try {
            handler(sharedLastRoute);
        }

        catch (error) {
            console.error(
                "[ChatGPT Custom UI] initial route handler failed",
                error
            );
        }
    }



    /* ==================== 模块 1：输入框 ==================== */

(function () {
    "use strict";


    /* =========================================================
       一、参数区
       ========================================================= */


    /*
     * 要永久删除的免责声明。
     */
    const DISCLAIMER_TEXT =
        "chatgpt can make mistakes. check important info.";

    // 新版文案加入了 “is AI and”；仍只匹配完整提示，避免误删普通正文。
    function isDisclaimerText(text) {
        const normalized = normalizeText(text);
        return normalized === DISCLAIMER_TEXT
            || normalized === "chatgpt is ai and can make mistakes. check important info.";
    }



    /* =========================================================
       二、状态变量
       ========================================================= */

    let currentComposer = null;

    let currentDock = null;

    let currentScroller = null;

    /*
     * 新版会话页可能先挂载 composer，随后才挂载内部的
     * .thread-scroll-container。初次选择的 document 或普通祖先
     * 都只是回退节点，不能阻止后续升级到语义滚动根。
     */
    let currentScrollerIsFallback = false;

    let observerScheduled = false;

    let pendingMutationRecords = [];

    /*
     * 后台标签页里 requestAnimationFrame 会被暂停，
     * pendingMutationRecords 可能一直累积。
     * 设一个上限，超出时丢弃最旧的记录，避免内存无限增长。
     */
    const MAX_PENDING_MUTATION_RECORDS = 4000;

    let lastMouseY = null;

    let scrollLockGeneration = 0;


    document.addEventListener(
        "tm:cancel-composer-scroll-lock",
        () => {

            scrollLockGeneration += 1;
        }
    );

    let composerVisible = false;

    let lastMarkedComposer = null;

    let lastRoute = getSharedRouteKey();


    let composerRevealSuppressed = false;

    /* =========================================================
       三、页面类型判断
       ========================================================= */


    /*
     * ChatGPT 具体会话有两种 URL：
     *
     * /c/{conversationId}
     * /g/{gptOrProjectId}/c/{conversationId}
     *
     * 首页 /、GPT / Project 页面本身（/g/{id}）
     * 不是具体会话。
     */
    function isConversationPage() {

        const pathname =
            location.pathname;

        return (
            /^\/c\/[^/]+\/?$/.test(
                pathname
            ) ||
            /^\/g\/[^/]+\/c\/[^/]+\/?$/.test(
                pathname
            )
        );
    }


    /*
     * 只有具体会话页面启用自动隐藏。
     *
     * 首页 / 新建聊天页面：
     * 输入框始终显示。
     */
    function shouldAutoHideComposer() {

        return USER_CONFIG.composerAutoHideEnabled && isConversationPage();
    }


    // 路由切换不能代替用户点击来隐藏输入框。
    function handleComposerRouteChange(route) {
        lastRoute = route;
        updatePageState();
    }


    /* =========================================================
       四、注入 CSS
       ========================================================= */

    const style =
        document.createElement("style");


    style.textContent = `

        /* =====================================================
           B. 对话阅读模式：
           隐藏整个 composer form
           =====================================================

           显示与隐藏只改变 opacity / transform / pointer-events。
           Footer、sticky spacer 和滚动间距始终保留原生尺寸。
           flex-col-reverse 滚动容器中改变占位高度，即使恢复相同
           scrollTop 也会移动正文；保持布局不变才能避免文字起伏。
           隐藏态底板由 E 区透明化，正文不会被黑色背景遮住。
           ===================================================== */

        body:not(.tm-chatgpt-composer-visible)
        form[data-tm-chatgpt-composer="true"] {

            opacity:
                0
                !important;

            transform:
                translateY(var(--chatgpt-composer-hide-translate))
                !important;

            pointer-events:
                none
                !important;

            visibility:
                hidden
                !important;

            transition:
                opacity var(--chatgpt-composer-transition) ease,
                transform var(--chatgpt-composer-transition) ease,
                visibility 0s linear var(--chatgpt-composer-transition)
                !important;
        }



        /* =====================================================
           C. composer 显示
           ===================================================== */

        body.tm-chatgpt-composer-visible
        form[data-tm-chatgpt-composer="true"] {

            opacity:
                1
                !important;

            visibility:
                visible
                !important;

            transform:
                translateY(0)
                !important;

            pointer-events:
                auto
                !important;

            transition:
                opacity var(--chatgpt-composer-transition) ease,
                transform var(--chatgpt-composer-transition) ease,
                visibility 0s linear 0s
                !important;
        }



        /* =====================================================
           D. 明确保护 ChatGPT 原生交互控件
           =====================================================

           当 composer 显示时：

           button
           input
           textarea
           contenteditable

           都必须恢复正常显示和交互。

           这包括：

           + 附件按钮
           麦克风
           语音按钮
           模型按钮
           发送按钮
           其他原生工具按钮
           ===================================================== */

        body.tm-chatgpt-composer-visible
        form[data-tm-chatgpt-composer="true"] button,

        body.tm-chatgpt-composer-visible
        form[data-tm-chatgpt-composer="true"] input,

        body.tm-chatgpt-composer-visible
        form[data-tm-chatgpt-composer="true"] textarea,

        body.tm-chatgpt-composer-visible
        form[data-tm-chatgpt-composer="true"] [contenteditable="true"] {

            opacity:
                1
                !important;

            visibility:
                visible
                !important;

            pointer-events:
                auto
                !important;
        }



        /* =====================================================
           E. 阅读模式：
           清除底部背景 / 渐变 / 阴影
           ===================================================== */

        body:not(.tm-chatgpt-composer-visible)
        [data-tm-chatgpt-clear-layer="true"] {

            background-color:
                transparent
                !important;

            background-image:
                none
                !important;

            box-shadow:
                none
                !important;

            filter:
                none
                !important;

            backdrop-filter:
                none
                !important;

            -webkit-backdrop-filter:
                none
                !important;

            mask-image:
                none
                !important;

            -webkit-mask-image:
                none
                !important;
        }



        body:not(.tm-chatgpt-composer-visible)
        [data-tm-chatgpt-clear-layer="true"]::before,

        body:not(.tm-chatgpt-composer-visible)
        [data-tm-chatgpt-clear-layer="true"]::after {

            background-color:
                transparent
                !important;

            background-image:
                none
                !important;

            box-shadow:
                none
                !important;

            filter:
                none
                !important;

            backdrop-filter:
                none
                !important;

            -webkit-backdrop-filter:
                none
                !important;

            mask-image:
                none
                !important;

            -webkit-mask-image:
                none
                !important;
        }



        /*
         * 只清理 Dock 本身及其伪元素。
         * 不能使用 [data-tm-chatgpt-dock] *：共享对话的 DIL 图表、
         * 进度条和状态条也可能位于该容器后代中，清空所有后代背景
         * 会让这些彩色可视化全部变成页面底色。
         */
        body:not(.tm-chatgpt-composer-visible)
        [data-tm-chatgpt-dock="true"],

        body:not(.tm-chatgpt-composer-visible)
        [data-tm-chatgpt-dock="true"]::before,

        body:not(.tm-chatgpt-composer-visible)
        [data-tm-chatgpt-dock="true"]::after {

            background-color:
                transparent
                !important;

            background-image:
                none
                !important;

            box-shadow:
                none
                !important;

            filter:
                none
                !important;

            backdrop-filter:
                none
                !important;

            -webkit-backdrop-filter:
                none
                !important;

            mask-image:
                none
                !important;

            -webkit-mask-image:
                none
                !important;
        }



        /*
         * 新版 ChatGPT 把覆盖正文的底部淡出遮罩放在稳定的
         * #thread-bottom-container 上，并用哈希类名的
         * *_threadFooterContentFade 生成背景或伪元素。
         *
         * 这里只清理该 Footer 本身及其伪元素，绝不选择其后代，
         * 因而不会再次清空 DIL 图表、进度条或区间条的颜色。
         */
        body:not(.tm-chatgpt-composer-visible)
        #thread-bottom-container,

        body:not(.tm-chatgpt-composer-visible)
        #thread-bottom-container::before,

        body:not(.tm-chatgpt-composer-visible)
        #thread-bottom-container::after,

        body:not(.tm-chatgpt-composer-visible)
        [class*="_threadFooterContentFade"],

        body:not(.tm-chatgpt-composer-visible)
        [class*="_threadFooterContentFade"]::before,

        body:not(.tm-chatgpt-composer-visible)
        [class*="_threadFooterContentFade"]::after {

            background-color:
                transparent
                !important;

            background-image:
                none
                !important;

            box-shadow:
                none
                !important;

            filter:
                none
                !important;

            backdrop-filter:
                none
                !important;

            -webkit-backdrop-filter:
                none
                !important;

            mask-image:
                none
                !important;

            -webkit-mask-image:
                none
                !important;
        }



        /*
         * Footer 的黑色淡出层也可能由内部 wrapper 的背景或伪元素
         * 绘制。消息正文与 DIL 图表并不在 #thread-bottom-container
         * 内，因此可以在 composer 隐藏时清理这里的 div / form，
         * 同时避免再次影响正文中的彩色条形组件。
         */
        body:not(.tm-chatgpt-composer-visible)
        #thread-bottom-container div,

        body:not(.tm-chatgpt-composer-visible)
        #thread-bottom-container form,

        body:not(.tm-chatgpt-composer-visible)
        #thread-bottom-container div::before,

        body:not(.tm-chatgpt-composer-visible)
        #thread-bottom-container div::after,

        body:not(.tm-chatgpt-composer-visible)
        #thread-bottom-container form::before,

        body:not(.tm-chatgpt-composer-visible)
        #thread-bottom-container form::after {

            background-color:
                transparent
                !important;

            background-image:
                none
                !important;

            box-shadow:
                none
                !important;

            filter:
                none
                !important;

            backdrop-filter:
                none
                !important;

            -webkit-backdrop-filter:
                none
                !important;

            mask-image:
                none
                !important;

            -webkit-mask-image:
                none
                !important;
        }



        /*
         * 新版 Footer 的 aria-hidden 底板是 composer 的兄弟节点，
         * 不在 composer 的祖先清理链中。ChatGPT 在 composer 显示时
         * 会恢复这块不透明的 surface；它覆盖回复末尾。Footer 可能
         * 经过包装节点嵌套在滚动容器内，因此使用后代关系定位 Footer，
         * 仍只清理其直接装饰子节点，不动输入框本身。
         */
        [data-tm-chatgpt-scroller="true"] [data-thread-scroll-footer="true"],

        [data-tm-chatgpt-scroller="true"] [data-thread-scroll-footer="true"]::before,

        [data-tm-chatgpt-scroller="true"] [data-thread-scroll-footer="true"]::after,

        [data-tm-chatgpt-scroller="true"] [data-thread-scroll-footer="true"] > [aria-hidden="true"],

        [data-tm-chatgpt-scroller="true"] [data-thread-scroll-footer="true"] > [aria-hidden="true"]::before,

        [data-tm-chatgpt-scroller="true"] [data-thread-scroll-footer="true"] > [aria-hidden="true"]::after {

            background: transparent !important;
            box-shadow: none !important;
            filter: none !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            mask-image: none !important;
            -webkit-mask-image: none !important;
        }



        /*
         * 2026-10 新版把底部渐变移到了 thread content 内：
         *
         * thread-scroll-container
         *   -> thread content
         *      -> sticky bottom spacer
         *         -> bg-gradient-to-t
         *
         * 这层是 composer dock 的兄弟分支，不在 dock 后代中，
         * 因而上面的通用清理规则覆盖不到。它也是覆盖回复末尾的
         * 装饰层，因此无论 composer 状态如何都清除背景渐变。
         */
        [data-tm-chatgpt-scroller="true"]
        [aria-hidden="true"].sticky.bottom-0
        >
        [aria-hidden="true"].bg-gradient-to-t.from-surface {

            background-color:
                transparent
                !important;

            background-image:
                none
                !important;

            box-shadow:
                none
                !important;

            filter:
                none
                !important;

            backdrop-filter:
                none
                !important;

            -webkit-backdrop-filter:
                none
                !important;
        }

    `;


    document.documentElement.appendChild(
        style
    );


    /* =========================================================
       六、判断元素里面有没有重要交互控件
       =========================================================

       这是 v13 的关键保护机制。

       一个容器只要包含这些东西，
       就绝对不能因为删除免责声明而 remove()。
       ========================================================= */

    function containsProtectedControls(
        element
    ) {

        if (!element) {
            return false;
        }


        const selector =
            [
                "button",
                "input",
                "textarea",
                "select",
                '[contenteditable="true"]',
                '[role="button"]',
                '[role="textbox"]',
                "svg",
                "img",
                "picture",
                "canvas"
            ].join(",");


        /*
         * 注意：
         *
         * querySelector 只会匹配 descendants，
         * 匹配不到 element 自己。
         *
         * 所以必须同时用 matches 判断 element 自身
         * 是否就是交互控件 / 图标。
         */
        return (
            !!element.matches?.(selector)
            ||
            !!element.querySelector?.(selector)
        );
    }



    /* =========================================================
       八、永久删除免责声明
       =========================================================

       旧版问题：

       旧脚本会：

       免责声明元素
             ↓
       向上寻找最多 4 层
             ↓
       只要 parent.textContent 仍然是免责声明
             ↓
       整个 parent.remove()

       但 "+"、麦克风等图标按钮通常没有文字。

       因此：

       一个容器可能包含：

       [+] + 免责声明

       但它的 textContent 仍然只有免责声明。

       旧代码就可能把 "+" 所在的父容器一起删掉。

       ---------------------------------------------------------

       新逻辑：

       1. 找到最小的免责声明文字元素，兼容新旧完整文案。
       2. 用 display:none 隐藏，保留 React 管理的节点。
       3. 绝不隐藏包含 button / input / editor 的容器。
       4. 继续扫描其他匹配项，兼容同时挂载多个底部提示。
       ========================================================= */

    function removeDisclaimerFromRoot(
        root
    ) {

        if (!root) return false;

        const candidates = [];
        let hidden = false;

        if (
            root.nodeType === Node.TEXT_NODE
        ) {

            if (
                !isDisclaimerText(root.nodeValue)
            ) {

                return false;
            }

            return removeDisclaimerFromRoot(root.parentElement);
        }

        if (
            root.nodeType !== Node.ELEMENT_NODE
        ) {

            return false;
        }

        if (
            root.matches?.(
                "small, p, span, div, a"
            )
        ) {

            candidates.push(
                root
            );
        }

        root
            .querySelectorAll?.(
                "small, p, span, div, a"
            )
            .forEach(
                element => {

                    candidates.push(
                        element
                    );
                }
            );


        for (
            const element
            of candidates
        ) {

            // 消息正文可能恰好复述免责声明；只清理页脚/非消息区域。
            if (
                element.closest?.(
                    '[data-message-author-role], article, [data-turn-key]'
                )
            ) {
                continue;
            }

            /*
             * 免责声明清理绝不进入 composer / dock 结构：
             *
             * 无论 candidate 是 composer 自己、
             * composer 的祖先 wrapper，
             * 还是 composer 内部的元素，
             * 都直接跳过。
             *
             * 保护 + 附件按钮、麦克风、Instant、
             * 发送按钮等原生控件。
             */
            if (
                element === currentComposer
                ||
                element === currentDock
                ||
                (
                    currentComposer
                    &&
                    currentComposer.isConnected
                    &&
                    (
                        element.contains?.(
                            currentComposer
                        )
                        ||
                        currentComposer.contains?.(
                            element
                        )
                    )
                )
                ||
                (
                    currentDock
                    &&
                    currentDock.isConnected
                    &&
                    (
                        element.contains?.(
                            currentDock
                        )
                        ||
                        currentDock.contains?.(
                            element
                        )
                    )
                )
            ) {

                continue;
            }


            const text =
                normalizeText(
                    element.textContent
                );


            if (
                !isDisclaimerText(text)
            ) {
                continue;
            }


            /*
             * -------------------------------------------------
             * 第一步：
             * 找最小匹配节点。
             * -------------------------------------------------
             *
             * 如果它有某个子元素本身也正好等于免责声明，
             * 则继续往下找，
             * 避免删除过大的外层容器。
             */

            let target =
                element;


            let foundSmaller =
                true;


            while (foundSmaller) {

                foundSmaller =
                    false;


                for (
                    const child
                    of target.children
                ) {

                    if (
                        isDisclaimerText(child.textContent)
                    ) {

                        target =
                            child;


                        foundSmaller =
                            true;


                        break;
                    }
                }
            }


            /*
             * -------------------------------------------------
             * 第二步：
             * 如果 target 自己包含交互控件，
             * 绝对不能删除整个 target。
             * -------------------------------------------------
             */

            if (
                containsProtectedControls(
                    target
                )
            ) {

                /*
                 * 尝试只隐藏纯提示文本所在的无控件元素。
                 */
                const walker =
                    document.createTreeWalker(
                        target,
                        NodeFilter.SHOW_TEXT
                    );


                const textNodes =
                    [];


                let node;


                while (
                    (
                        node =
                            walker.nextNode()
                    )
                ) {

                    if (
                        isDisclaimerText(node.nodeValue)
                    ) {

                        textNodes.push(
                            node
                        );
                    }
                }


                textNodes.forEach(
                    textNode => {

                        const parent = textNode.parentElement;
                        if (parent && !containsProtectedControls(parent)) {
                            parent.style.setProperty("display", "none", "important");
                        }
                    }
                );


                hidden = true;
                continue;
            }



            /*
             * -------------------------------------------------
             * 第三步：
             * target 没有交互控件，
             * 可以安全隐藏最小免责声明元素。
             * -------------------------------------------------
             */

            // 保留 React 管理的节点，避免 hydration / 后续更新因节点被删除而崩溃。
            target.style.setProperty("display", "none", "important");

            hidden = true;
        }


        return hidden;
    }


    function removeDisclaimer() {

        const mainEl = document.querySelector('main');

        removeModernDisclaimerFromRoot(mainEl);

        return removeDisclaimerFromRoot(
            mainEl
        );
    }

    function removeModernDisclaimerFromRoot(root) {
        if (!root || root.nodeType !== Node.ELEMENT_NODE) return;

        const selector = 'div[data-markdown-copy="exclude"]';
        const candidates = root.matches(selector)
            ? [root]
            : root.querySelectorAll(selector);

        for (const element of candidates) {
            if (
                element.isConnected &&
                element.closest("main") &&
                isDisclaimerText(element.textContent) &&
                !containsProtectedControls(element)
            ) {
                element.style.setProperty("display", "none", "important");
            }
        }
    }

    function removeCookiePreferencesFromRoot(root) {
        if (!root || root.nodeType !== Node.ELEMENT_NODE) return;

        const buttons = root.matches("button")
            ? [root]
            : root.querySelectorAll("button");

        for (const button of buttons) {
            if (
                button.isConnected &&
                button.closest("main") &&
                normalizeText(button.textContent) === "cookie preferences"
            ) {
                // 保留 React 管理的节点，避免后续 patch/unmount 抛错。
                button.style.setProperty("display", "none", "important");
            }
        }
    }

    function removeCookiePreferences() {
        removeCookiePreferencesFromRoot(document.querySelector("main"));
    }

    function removeDisclaimerFromMutations(
        mutationRecords
    ) {

        let removed =
            false;


        for (
            const record
            of mutationRecords
        ) {

            for (
                const node
                of record.addedNodes
            ) {

                /*
                 * streaming 期间这个函数每一帧都会执行。
                 *
                 * 免责声明只存在于聊天正文里。
                 *
                 * 新增节点在 composer 内部时跳过；
                 * 新增节点是 composer / dock 的祖先 wrapper 时
                 * （React 整块重建的情况）同样跳过，
                 * 绝不扫描 composer 周边结构。
                 */
                if (
                    node.nodeType ===
                        Node.ELEMENT_NODE
                    &&
                    (
                        (
                            currentComposer
                            &&
                            currentComposer.isConnected
                            &&
                            (
                                currentComposer.contains(
                                    node
                                )
                                ||
                                node.contains?.(
                                    currentComposer
                                )
                            )
                        )
                        ||
                        (
                            currentDock
                            &&
                            currentDock.isConnected
                            &&
                            (
                                currentDock.contains(
                                    node
                                )
                                ||
                                node.contains?.(
                                    currentDock
                                )
                            )
                        )
                    )
                ) {

                    continue;
                }


                /*
                 * 纯文本节点直接比对，零成本。
                 */
                if (
                    node.nodeType ===
                    Node.TEXT_NODE
                ) {

                    if (
                        isDisclaimerText(node.nodeValue)
                    ) {

                        removed = removeDisclaimerFromRoot(node.parentElement) || removed;
                    }


                    continue;
                }


                if (
                    node.nodeType !==
                    Node.ELEMENT_NODE
                ) {

                    continue;
                }


                /*
                 * 粗过滤：
                 *
                 * 只对整个新增子树做一次 textContent 读取。
                 * 不含相关关键词的子树（streaming 时的绝大多数
                 * mutation）直接跳过，不进入细粒度全量扫描。
                 */
                const subtreeText =
                    node.textContent
                    ||
                    "";

                const lowerSubtreeText =
                    subtreeText.toLowerCase();


                /*
                 * 旧版免责声明。
                 */
                if (
                    subtreeText.length >=
                        DISCLAIMER_TEXT.length
                    &&
                    lowerSubtreeText.includes(
                        "mistakes"
                    )
                ) {

                    if (
                        removeDisclaimerFromRoot(
                            node
                        )
                    ) {

                        removed =
                            true;
                    }


                    /*
                     * 新版免责声明文本同样包含 "mistakes"。
                     */
                    removeModernDisclaimerFromRoot(
                        node
                    );
                }


                /*
                 * Cookie preferences 按钮。
                 */
                if (
                    lowerSubtreeText.includes(
                        "cookie preferences"
                    )
                ) {

                    removeCookiePreferencesFromRoot(
                        node
                    );
                }
            }
        }


        return removed;
    }



    /* =========================================================
       九、寻找真正的正文滚动容器
       ========================================================= */

    function findScrollContainer() {

        const docScroller =
            document.scrollingElement;

        /*
         * 2026-10 新版 ChatGPT 的稳定滚动根。
         * 即使第一条回复还没有撑出滚动范围，也必须选中它：
         * 原生 Footer 的渐变和阴影位于该节点内，等待内容溢出
         * 才标记会让短首轮回复漏过清理规则。
         */
        const nativeThreadScroller =
            Array
                .from(
                    document.querySelectorAll(
                        ".thread-scroll-container"
                    )
                )
                .filter(element => {
                    const rect =
                        element.getBoundingClientRect();

                    const computed =
                        getComputedStyle(element);

                    return (
                        element.isConnected
                        &&
                        rect.width > 0
                        &&
                        rect.height > 0
                        &&
                        computed.display !== "none"
                        &&
                        computed.visibility !== "hidden"
                    );
                })
                .sort((left, right) => {
                    const getPriority = element => {
                        let priority = 0;

                        if (
                            Array.from(
                                element.querySelectorAll(
                                    '[data-thread-scroll-footer="true"]'
                                )
                            ).some(footer =>
                                footer.closest('.thread-scroll-container') === element
                            )
                        ) {
                            priority += 100;
                        }

                        if (
                            element.querySelector(
                                [
                                    '[data-message-author-role]',
                                    '[data-markdown-text-style="assistant-message"]',
                                    '[data-user-message-bubble="true"]'
                                ].join(",")
                            )
                        ) {
                            priority += 20;
                        }

                        if (
                            element.scrollHeight >
                            element.clientHeight + 20
                        ) {
                            priority += 10;
                        }

                        const rect =
                            element.getBoundingClientRect();

                        return priority + Math.min(
                            rect.width * rect.height / 1000000,
                            9
                        );
                    };

                    return getPriority(right) - getPriority(left);
                })[0]
            || null;


        if (nativeThreadScroller) {

            document
                .querySelectorAll(
                    '[data-tm-chatgpt-scroller="true"]'
                )
                .forEach(element => {
                    if (element !== nativeThreadScroller) {
                        element.removeAttribute(
                            "data-tm-chatgpt-scroller"
                        );
                    }
                });


            nativeThreadScroller.setAttribute(
                "data-tm-chatgpt-scroller",
                "true"
            );


            currentScroller =
                nativeThreadScroller;


            currentScrollerIsFallback =
                false;


            return nativeThreadScroller;
        }

        const message =
            document.querySelector(
                [
                    '[data-message-author-role]',
                    '[data-markdown-text-style="assistant-message"]',
                    '[data-user-message-bubble="true"]'
                ].join(",")
            );


        if (message) {

            let parent =
                message.parentElement;


            while (
                parent &&
                parent !== document.body
            ) {

                const computed =
                    getComputedStyle(
                        parent
                    );


                const overflowY =
                    computed.overflowY;


                const scrollable =
                    (
                        overflowY === "auto"
                        ||
                        overflowY === "scroll"
                        ||
                        overflowY === "overlay"
                    )
                    &&
                    parent.scrollHeight >
                    parent.clientHeight + 20;


                if (scrollable) {

                    parent.setAttribute?.(
                        "data-tm-chatgpt-scroller",
                        "true"
                    );


                    currentScroller =
                        parent;


                    currentScrollerIsFallback =
                        false;


                    return parent;
                }


                parent =
                    parent.parentElement;
            }
        }


        const candidates =
            document.querySelectorAll(
                "main div"
            );


        let bestCandidate =
            null;


        let bestScrollableHeight =
            0;


        for (
            const element
            of candidates
        ) {

            const computed =
                getComputedStyle(
                    element
                );


            const overflowY =
                computed.overflowY;


            const scrollable =
                (
                    overflowY === "auto"
                    ||
                    overflowY === "scroll"
                )
                &&
                element.scrollHeight >
                element.clientHeight + 20;


            if (!scrollable) {
                continue;
            }


            /*
             * 只接受真正包含消息的滚动容器。
             * 否则短会话时可能选中侧边栏等
             * 与正文无关的可滚动区域。
             */
            if (
                !element.querySelector(
                    [
                        '[data-message-author-role]',
                        '[data-markdown-text-style="assistant-message"]',
                        '[data-user-message-bubble="true"]'
                    ].join(",")
                )
            ) {
                continue;
            }


            const scrollableHeight =
                element.scrollHeight -
                element.clientHeight;


            if (
                scrollableHeight >
                bestScrollableHeight
            ) {

                bestScrollableHeight =
                    scrollableHeight;


                bestCandidate =
                    element;
            }
        }


        const scroller =
            bestCandidate
            ||
            docScroller;


        if (scroller) {

            scroller.setAttribute?.(
                "data-tm-chatgpt-scroller",
                "true"
            );
        }


        currentScroller =
            scroller;


        currentScrollerIsFallback =
            scroller !== nativeThreadScroller;


        return scroller;
    }


    function getScrollContainer(
        forceRefresh = false
    ) {

        if (
            !forceRefresh
            &&
            currentScrollerIsFallback
            &&
            document.querySelector(
                ".thread-scroll-container"
            )
        ) {

            forceRefresh = true;
        }

        if (
            !forceRefresh
            &&
            currentScroller
            &&
            (
                currentScroller ===
                    document.scrollingElement
                ||
                currentScroller.isConnected
            )
        ) {

            return currentScroller;
        }


        return findScrollContainer();
    }



    /* =========================================================
       十、记录当前滚动状态
       ========================================================= */

    function captureScrollState() {

        const scroller =
            getScrollContainer();


        if (!scroller) {
            return null;
        }

        // 新版会话由原生虚拟列表维护滚动和高度。输入框只改透明度与
        // transform，不影响文档流；回写旧 scrollTop 会与流式输出、
        // 原生定位和用户滚轮竞争。仅旧版页面保留显隐时的短暂补偿。
        if (scroller.matches?.('.thread-scroll-container') ||
            scroller.querySelector?.('[data-turn-key]')) {
            return null;
        }

        return {

            scroller,

            scrollTop:
                scroller.scrollTop,

            scrollLeft:
                scroller.scrollLeft,
            scrollHeight: scroller.scrollHeight,
            pathname: location.pathname
        };
    }



    /* =========================================================
       十一、恢复滚动状态
       ========================================================= */

    function restoreScrollState(
        state
    ) {

        if (
            !state
            ||
            !state.scroller
            || !state.scroller.isConnected
            || state.pathname !== location.pathname
            || state.scrollHeight !== state.scroller.scrollHeight
        ) {
            return;
        }


        try {

            state.scroller.scrollTop =
                state.scrollTop;


            state.scroller.scrollLeft =
                state.scrollLeft;
        }

        catch (error) {

            /*
             * React 动态替换 DOM 时忽略。
             */
        }
    }



    /* =========================================================
       十二、多帧锁定滚动位置
       ========================================================= */

    function lockScrollPosition(
        state,
        remainingFrames =
            USER_CONFIG.composerScrollLockFrames,
        generation =
            null
    ) {

        if (generation === null) {

            scrollLockGeneration += 1;


            generation =
                scrollLockGeneration;
        }

        if (
            !state
            ||
            remainingFrames <= 0
        ) {
            return;
        }


        requestAnimationFrame(
            () => {

                if (
                    generation !==
                    scrollLockGeneration
                ) {

                    return;
                }

                restoreScrollState(
                    state
                );


                lockScrollPosition(
                    state,
                    remainingFrames - 1,
                    generation
                );
            }
        );
    }



    /* =========================================================
       十三、显示输入框
       ========================================================= */

    // 用户开始滚动、拖动滚动条、输入或发送时，旧版补偿也必须立即让位。
    for (const eventName of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'submit']) {
        document.addEventListener(eventName, () => { scrollLockGeneration += 1; },
            { capture: true, passive: true });
    }

    function showComposer() {

        if (currentComposer?.isConnected) {
            currentComposer.inert = false;
            currentComposer.removeAttribute("inert");
            currentComposer.removeAttribute("aria-hidden");
        }

        /*
         * 已经显示时不做任何事：
         *
         * 不重复 add class，
         * 也不重复触发 scroll lock。
         */
        if (composerVisible && document.body.classList.contains(
            "tm-chatgpt-composer-visible"
        )) {
            return;
        }


        const scrollState =
            captureScrollState();


        document.body.classList.add(
            "tm-chatgpt-composer-visible"
        );


        composerVisible =
            true;


        lockScrollPosition(
            scrollState
        );
    }



    /* =========================================================
       十四、隐藏输入框
       ========================================================= */

    function hideComposer(preserveScroll = true, suppressReveal = false) {

        // 点击隐藏后，DOM 更新不能复用发送时的底部鼠标位置来重新显示。
        // 只有下一次真实鼠标移动到触发区才允许 reveal。
        lastMouseY = null;

        if (suppressReveal) {
            composerRevealSuppressed = true;
        }

        /*
         * 首页永远不能隐藏。
         */
        if (
            !shouldAutoHideComposer()
        ) {

            showComposer();

            return;
        }


        if (!composerVisible) {
            if (currentComposer?.isConnected) {
                if (currentComposer.contains(document.activeElement)) {
                    document.activeElement?.blur?.();
                }

                currentComposer.inert = true;
                currentComposer.setAttribute("inert", "");
                currentComposer.setAttribute("aria-hidden", "true");
            }

            if (
                document.body.classList.contains(
                    "tm-chatgpt-composer-visible"
                )
            ) {

                document.body.classList.remove(
                    "tm-chatgpt-composer-visible"
                );
            }


            return;
        }


        const scrollState = preserveScroll ? captureScrollState() : null;


        composerVisible =
            false;

        if (currentComposer?.isConnected) {
            if (currentComposer.contains(document.activeElement)) {
                document.activeElement?.blur?.();
            }

            currentComposer.inert = true;
            currentComposer.setAttribute("inert", "");
            currentComposer.setAttribute("aria-hidden", "true");
        }


        document.body.classList.remove(
            "tm-chatgpt-composer-visible"
        );


        lockScrollPosition(
            scrollState
        );
    }



    /* =========================================================
       十五、根据鼠标位置控制输入框
       ========================================================= */

    function updateComposerByMousePosition(
        clientY
    ) {

        /*
         * 首页：
         * 永久显示。
         */
        if (
            !shouldAutoHideComposer()
        ) {

            showComposer();

            return;
        }


        /*
         * 进入具体会话后，
         * 如果暂时不知道鼠标位置：
         * 保持当前状态，不强制隐藏。
         *
         * 隐藏只允许由「点击 composer 上方的非交互区域」触发。
         */
        if (
            clientY === null
            ||
            clientY === undefined
        ) {

            return;
        }


        const distanceToBottom =
            window.innerHeight -
            clientY;

        if (distanceToBottom > getComposerTriggerHeight()) {
            composerRevealSuppressed = false;
            return;
        }

        if (!composerRevealSuppressed) showComposer();
    }



    /* =========================================================
       十六、寻找真正的 composer form
       ========================================================= */

    function findComposer() {

        /*
         * 2026-10 新版提供了稳定的原生 composer 标记。
         * 先用它锁定会话输入框，避免未来页面出现其它带编辑器的 form
         * 时误选搜索框或弹窗表单。
         */
        const nativeComposer = findNativeThreadComposer();
        if (nativeComposer) return nativeComposer;

        const forms =
            document.querySelectorAll(
                "form"
            );


        for (
            const form
            of forms
        ) {

            const textarea =
                form.querySelector(
                    "textarea"
                );


            const editable =
                form.querySelector(
                    '[contenteditable="true"]'
                );


            if ((textarea || editable) && isRenderedComposer(form)) {

                return form;
            }
        }


        return null;
    }


    function isRenderedComposer(form) {
        if (!form?.isConnected || form.closest('[hidden]')) return false;

        // 脚本会给隐藏的 composer 自身加 inert；只有祖先 inert 才表示旧页面树。
        const inertRoot = form.closest('[inert]');
        if (inertRoot && inertRoot !== form) return false;

        const rect = form.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
    }

    function findNativeThreadComposer() {
        return Array.from(document.querySelectorAll(
            'form[data-composer-placement="thread"][data-chatgpt-composer]'
        )).find(isRenderedComposer) || null;
    }

    function getComposer(
        forceRefresh = false
    ) {

        if (
            !forceRefresh
            &&
            currentComposer
            &&
            isRenderedComposer(currentComposer)
        ) {

            return currentComposer;
        }

        // 仅在缓存失效、路由变化或 mutation 明确带来新 form 时做布局探测。
        const nativeComposer = findNativeThreadComposer();
        if (nativeComposer && nativeComposer !== currentComposer) {
            currentComposer = nativeComposer;
            return nativeComposer;
        }


        const composer =
            findComposer();


        currentComposer =
            composer;


        return composer;
    }



    /* =========================================================
       十七、清除旧标记
       ========================================================= */

    function clearOldMarks(
        nextComposer = null,
        nextDock = null
    ) {

        document.querySelectorAll('[data-tm-chatgpt-composer="true"]')
            .forEach(element => {
                if (element !== nextComposer) {
                    element.removeAttribute("data-tm-chatgpt-composer");
                }
            });

        document
            .querySelectorAll(
                '[data-tm-chatgpt-clear-layer="true"]'
            )
            .forEach(
                element => {

                    if (
                        element === nextComposer
                        ||
                        element === nextDock
                    ) {

                        return;
                    }

                    element.removeAttribute(
                        "data-tm-chatgpt-clear-layer"
                    );
                }
            );


        document
            .querySelectorAll(
                '[data-tm-chatgpt-dock="true"]'
            )
            .forEach(
                element => {

                    if (
                        element === nextDock
                    ) {

                        return;
                    }

                    element.removeAttribute(
                        "data-tm-chatgpt-dock"
                    );
                }
            );
    }



    /* =========================================================
       十八、寻找 composer Dock
       ========================================================= */

    function findComposerDock(
        composer
    ) {

        let element =
            composer.parentElement;


        let bestCandidate =
            composer;


        let level =
            0;


        while (
            element
            &&
            level <
            USER_CONFIG.composerMaxParentLevels
        ) {

            if (
                element === document.body
                ||
                element ===
                document.documentElement
            ) {
                break;
            }


            const computed =
                getComputedStyle(
                    element
                );


            const rect =
                element
                    .getBoundingClientRect();


            const nearBottom =
                Math.abs(
                    window.innerHeight -
                    rect.bottom
                ) < 150;


            const dockSized =
                rect.height > 0
                &&
                rect.height <= Math.max(
                    360,
                    window.innerHeight * 0.65
                );


            /*
             * 全页 main / 会话正文也常与视口底部对齐，
             * 只有尺寸符合底部输入区的候选才能作为 Dock。
             */


            if (
                dockSized
                &&
                (
                    computed.position === "fixed"
                    ||
                    computed.position === "sticky"
                )
            ) {

                bestCandidate =
                    element;


                break;
            }


            if (
                nearBottom
                &&
                dockSized
            ) {

                bestCandidate =
                    element;
            }


            element =
                element.parentElement;


            level++;
        }


        if (
            !bestCandidate
            ||
            !canMarkClearLayer(bestCandidate)
        ) {
            return null;
        }


        return bestCandidate;
    }



    /* =========================================================
       十九、判断一个层是否可以进行视觉清理
       =========================================================

       这里不删除任何元素。

       只是决定是否加：

       data-tm-chatgpt-clear-layer

       即使里面有按钮也没关系，因为这里只在
       composer 隐藏状态清除背景和阴影。

       但是不会：
       display:none
       remove()
       visibility:hidden
       ========================================================= */

    function canMarkClearLayer(
        element
    ) {

        if (!element) {
            return false;
        }


        if (
            element === document.body
            ||
            element ===
            document.documentElement
        ) {
            return false;
        }


        const rect =
            element.getBoundingClientRect();


        if (
            rect.height > Math.max(
                360,
                window.innerHeight * 0.65
            )
        ) {

            return false;
        }


        return true;
    }


    /* =========================================================
       二十、标记 composer 结构
       ========================================================= */

    function markComposerStructure(
        composer,
        forceRefresh = false
    ) {

        if (
            !forceRefresh
            &&
            composer === lastMarkedComposer
            &&
            composer.isConnected
            &&
            currentDock
            &&
            currentDock.isConnected
            &&
            composer.getAttribute(
                "data-tm-chatgpt-composer"
            )
            ===
            "true"
        ) {

            return;
        }


        /*
         * 真正 composer form。
         */
        if (
            composer.getAttribute(
                "data-tm-chatgpt-composer"
            )
            !==
            "true"
        ) {

            composer.setAttribute(
                "data-tm-chatgpt-composer",
                "true"
            );
        }


        const dock =
            (
                !forceRefresh
                &&
                composer === lastMarkedComposer
                &&
                currentDock
                &&
                currentDock.isConnected
            )
                ? currentDock
                : findComposerDock(
                    composer
                );


        clearOldMarks(
            composer,
            canMarkClearLayer(dock)
                ? dock
                : null
        );


        if (dock && canMarkClearLayer(dock)) {

            if (
                dock.getAttribute(
                    "data-tm-chatgpt-dock"
                )
                !==
                "true"
            ) {

                dock.setAttribute(
                    "data-tm-chatgpt-dock",
                    "true"
                );
            }


            currentDock =
                dock;
        }

        else {

            /*
             * dock 为空或落在 body / documentElement 上时，
             * 不标记并清空缓存，
             * 否则会清空整页后代的背景和滤镜。
             */
            currentDock =
                null;
        }


        let element =
            composer;


        let level =
            0;


        while (
            element
            &&
            level <
            USER_CONFIG.composerMaxParentLevels
        ) {

            if (
                !canMarkClearLayer(
                    element
                )
            ) {

                break;
            }


            if (
                element.getAttribute(
                    "data-tm-chatgpt-clear-layer"
                )
                !==
                "true"
            ) {

                element.setAttribute(
                    "data-tm-chatgpt-clear-layer",
                    "true"
                );
            }


            if (
                dock
                &&
                element === dock
            ) {

                break;
            }


            element =
                element.parentElement;


            level++;
        }


        lastMarkedComposer =
            composer;
    }



    /* =========================================================
       二十一、统一更新当前页面状态
       ========================================================= */

    function updatePageState() {

        /*
         * 首页 / 新建聊天：
         * 永远显示 composer。
         */
        if (
            !shouldAutoHideComposer()
        ) {

            showComposer();

            return;
        }


        /*
         * 具体会话：
         * 按鼠标高度控制。
         */
        updateComposerByMousePosition(
            lastMouseY
        );
    }



    /* =========================================================
       二十二、初始化 / 更新 composer
       ========================================================= */

    function setupComposer() {

        return refreshComposer(
            {
                forceComposer: true,
                forceScroller: true,
                forceStructure: true,
                scanDisclaimer: true
            }
        );
    }


    function refreshComposer(
        {
            forceComposer = false,
            forceScroller = false,
            forceStructure = false,
            scanDisclaimer = false
        } = {}
    ) {

        if (scanDisclaimer) {

            removeDisclaimer();
            removeCookiePreferences();
        }


        const composer =
            getComposer(
                forceComposer
            );


        if (!composer) {
            return;
        }


        getScrollContainer(
            forceScroller
        );


        markComposerStructure(
            composer,
            forceStructure
        );

        if (document.body.classList.contains("tm-chatgpt-composer-visible")) {
            composer.inert = false;
            composer.removeAttribute("inert");
            composer.removeAttribute("aria-hidden");
        }

        else {
            composer.inert = true;
            composer.setAttribute("inert", "");
            composer.setAttribute("aria-hidden", "true");
        }


        updatePageState();
    }



    /* =========================================================
       二十三、监听鼠标移动
       ========================================================= */

    onSharedMouseMove(
        event => {

            // 箭头及其 SVG 属于独立滚动控件，悬停时不触发输入框。
            if (event.target?.closest?.(
                '[data-tm-scroll-bottom-button="true"].tm-scroll-bottom-visible'
            )) {
                lastMouseY = null;
                return;
            }

            lastMouseY =
                event.clientY;


            updatePageState();
        }
    );



    /* =========================================================
       二十四、鼠标离开网页
       ========================================================= */

    document.addEventListener(
        "mouseleave",

        () => {

            lastMouseY =
                null;


            /*
             * 首页：
             * 保持 composer 显示。
             */
            if (
                !shouldAutoHideComposer()
            ) {

                showComposer();
            }


            /*
             * 对话页：
             * 鼠标离开网页本身不触发隐藏。
             *
             * 隐藏只允许由「点击 composer 上方的非交互区域」触发。
             */
        }
    );



    /* 只有真实的鼠标左键点击输入框上方的非交互区域才能隐藏。 */
    document.addEventListener("click", event => {
        if (!shouldAutoHideComposer() || !composerVisible ||
            !event.isTrusted || event.pointerType !== "mouse" ||
            event.button !== 0 || event.detail === 0) return;

        const target = event.target instanceof Element
            ? event.target : event.target?.parentElement;
        if (!target || target.closest(CONFIG_PANEL_SELECTOR)) return;

        const composer = getComposer();
        if (!composer || !composer.isConnected) return;
        markComposerStructure(composer);
        if (composer.contains(target) || currentDock?.contains(target)) return;
        if (event.clientY >= composer.getBoundingClientRect().top) return;

        // 原生控件和 portal 弹层的操作不应改变输入框状态。
        if (target.closest(
            'a, button, input, textarea, select, [contenteditable="true"], ' +
            '[role="button"], [role="dialog"], [role="menu"], [role="listbox"], ' +
            '[aria-modal="true"], [data-radix-popper-content-wrapper]'
        )) return;

        hideComposer(true, true);
    }, { capture: true, passive: true });



    /* =========================================================
       二十五、监听页面动态更新
       ========================================================= */

    onSharedMutation(
        mutationRecords => {

            for (
                const record
                of mutationRecords
            ) {

                pendingMutationRecords.push(
                    record
                );
            }


            if (
                pendingMutationRecords.length >
                MAX_PENDING_MUTATION_RECORDS
            ) {

                pendingMutationRecords.splice(
                    0,
                    pendingMutationRecords.length -
                        MAX_PENDING_MUTATION_RECORDS
                );
            }


            if (
                observerScheduled
            ) {
                return;
            }


            observerScheduled =
                true;


            requestAnimationFrame(
                () => {

                    observerScheduled =
                        false;


                    const recordsToProcess =
                        pendingMutationRecords;


                    pendingMutationRecords =
                        [];


                    removeDisclaimerFromMutations(
                        recordsToProcess
                    );


                    /*
                     * SPA 路由变化。
                     */
                    let routeChanged =
                        false;


                    const nextRoute = getSharedRouteKey();

                    if (nextRoute !== lastRoute) {
                        routeChanged =
                            true;


                        handleComposerRouteChange(
                            nextRoute
                        );
                    }


                    /*
                     * 缓存仍然有效时，
                     * 绝不重新执行：
                     *
                     * findComposer()
                     * findScrollContainer()
                     * findComposerDock()
                     * markComposerStructure()
                     *
                     * streaming 期间普通正文更新
                     * 只走下面的轻量 fast path。
                     */
                    // 即使旧节点仍连接，也要检测晚挂载的新会话表单。
                    const composerCandidateAdded = recordsToProcess.some(record =>
                        Array.from(record.addedNodes || []).some(node =>
                            node.nodeType === Node.ELEMENT_NODE
                            && (
                                node.matches?.('form[data-composer-placement="thread"][data-chatgpt-composer]')
                                || node.querySelector?.('form[data-composer-placement="thread"][data-chatgpt-composer]')
                            )
                        )
                    );

                    const composerBeforeRefresh = currentComposer;
                    const liveComposer = getComposer(composerCandidateAdded);
                    const composerAlive =
                        !!liveComposer && liveComposer === composerBeforeRefresh;


                    const scrollerAlive =
                        currentScroller &&
                        (
                            currentScroller ===
                                document.scrollingElement
                            ||
                            currentScroller.isConnected
                        );


                    const nativeScroller = currentScrollerIsFallback
                        ? document.querySelector(".thread-scroll-container")
                        : null;
                    const scrollerNeedsUpgrade =
                        currentScrollerIsFallback
                        && nativeScroller
                        && nativeScroller !== currentScroller;


                    const structureAlive =
                        composerAlive &&
                        lastMarkedComposer ===
                            currentComposer &&
                        currentComposer.getAttribute(
                            "data-tm-chatgpt-composer"
                        ) ===
                            "true" &&
                        currentDock &&
                        currentDock.isConnected;


                    if (routeChanged) {

                        refreshComposer(
                            {
                                forceComposer: true,
                                forceScroller: true,
                                forceStructure: true,
                                scanDisclaimer: true
                            }
                        );


                        return;
                    }


                    if (
                        !composerAlive
                        ||
                        !scrollerAlive
                        ||
                        scrollerNeedsUpgrade
                        ||
                        !structureAlive
                    ) {

                        /*
                         * composer 被 React 替换 / 删除，
                         * 或首次还没找到时，
                         * 只重新执行真正失效的部分。
                         */
                        refreshComposer(
                            {
                                forceComposer:
                                    !composerAlive,
                                forceScroller:
                                    !scrollerAlive
                                    ||
                                    scrollerNeedsUpgrade,
                                forceStructure:
                                    !structureAlive,
                                scanDisclaimer:
                                    false
                            }
                        );


                        return;
                    }


                    /*
                     * 普通 streaming 更新：
                     * 只同步页面状态。
                     */
                    updatePageState();
                }
            );
        }
    );



    /* =========================================================
       二十六、轻量 URL 变化检测
       ========================================================= */

    onSharedRouteChange(
        route => {
            handleComposerRouteChange(route);


            requestAnimationFrame(
                () => {

                    refreshComposer(
                        {
                            forceComposer: true,
                            forceScroller: true,
                            forceStructure: true,
                            scanDisclaimer: true
                        }
                    );
                }
            );
        }
    );

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) return;

        pendingMutationRecords = [];
        requestAnimationFrame(() => {
            refreshComposer({
                forceComposer: true,
                forceScroller: true,
                forceStructure: true,
                scanDisclaimer: true
            });
        });
    });



    /* =========================================================
       二十七、窗口大小变化
       ========================================================= */

    window.addEventListener(
        "resize",

            () => {

            getScrollContainer(
                true
            );


            if (
                currentComposer &&
                currentComposer.isConnected
            ) {

                markComposerStructure(
                    currentComposer,
                    true
                );
            }


            updatePageState();
        },

        {
            passive: true
        }
    );



    /* =========================================================
       二十八、首次初始化
       ========================================================= */

    removeDisclaimer();
    removeCookiePreferences();


    configChangeHandlers.push(changes => {
        if (changes.has("composerAutoHideEnabled")) updatePageState();
        if (changes.has("composerMaxParentLevels")) setupComposer();
    });

    showComposer();
    setupComposer();



    /* =========================================================
       二十九、延迟再次初始化
       ========================================================= */

    setTimeout(
        () => {

            removeDisclaimer();
            removeCookiePreferences();


            setupComposer();


            updatePageState();

        },
        USER_CONFIG.composerInitialHideDelay
    );

})();

    /* ==================== 模块 2：底部箭头 ==================== */

(function () {
    "use strict";


    /* =========================================================
       一、参数区
       ========================================================= */


    /*
     * 鼠标移动事件可能非常密集。
     * 这里限制由 mousemove 触发的箭头状态更新频率，
     * 避免每个像素移动都读滚动位置、切 class、重置定时器。
     */
    const MOUSE_ACTIVITY_INTERVAL = 80;


    const UPWARD_SCROLL_KEYS =
        new Set([
            "ArrowUp",
            "PageUp",
            "Home"
        ]);


    const DOWNWARD_SCROLL_KEYS =
        new Set([
            "ArrowDown",
            "PageDown",
            "End",
            " "
        ]);



    /* =========================================================
       二、状态变量
       ========================================================= */


    /*
     * 自动隐藏定时器。
     */
    let hideTimer = null;


    /*
     * 当前识别到的 ChatGPT “跳到底部”按钮。
     */
    let currentButton = null;


    /*
     * ChatGPT 正文真正的滚动容器。
     */
    let currentScroller = null;


    /*
     * 页面尚未渲染出消息时会暂时回退到 document.scrollingElement。
     * 这个回退不能永久缓存，否则 SPA 页面稍后挂载内部滚动容器后，
     * isAtBottom() 会一直读取错误的滚动根。
     */
    let currentScrollerIsFallback = false;
    let lastFallbackScrollerScanAt = 0;
    let currentScrollerUsesReverseFlow = false;


    /*
     * 用“距离页底”而不是直接用 scrollTop 判断方向。
     * 这样普通滚动容器和 column-reverse 容器都能统一处理：
     * 距离变小 = 向下翻；距离变大 = 向上翻。
     */
    let lastDistanceToBottom = null;


    /* -1 = 最近向上翻；0 = 无显示意图；1 = 最近向下翻。 */
    let lastScrollDirection = 0;


    const FALLBACK_SCROLLER_RESCAN_INTERVAL = 1000;


    /*
     * MutationObserver 节流。
     */
    let observerScheduled = false;


    /*
     * 记录上一次鼠标坐标。
     *
     * 用于判断鼠标是否真正移动。
     */
    let lastMouseX = null;
    let lastMouseY = null;

    let lastMouseActivityAt = 0;
    let mouseActivityTimer = null;



    /* =========================================================
       三、注入 CSS
       ========================================================= */


    const style =
        document.createElement("style");


    style.textContent = `

        /* =====================================================
           被脚本识别出来的“跳到底部”按钮
           ===================================================== */

        [data-tm-scroll-bottom-button="true"] {

            /* 仅移动按钮，不改变 Footer 布局；保留原生 translate 的水平居中。 */
            translate: 0 calc(-1 * var(--tm-scroll-arrow-lift, 48px)) !important;

            transition:
                opacity var(--chatgpt-arrow-fade) ease,
                visibility var(--chatgpt-arrow-fade) ease
                !important;
        }



        /* =====================================================
           向上滚动时把原生向下箭头旋转为向上箭头
           ===================================================== */

        [data-tm-scroll-bottom-button="true"] svg {

            transition:
                transform var(--chatgpt-arrow-fade) ease
                !important;
        }


        [data-tm-scroll-bottom-button="true"]
        [data-tm-scroll-direction-icon="true"] {

            display:
                inline-block;

            transition:
                transform var(--chatgpt-arrow-fade) ease
                !important;
        }


        [data-tm-scroll-bottom-button="true"][data-tm-scroll-direction="up"] svg,
        [data-tm-scroll-bottom-button="true"][data-tm-scroll-direction="up"]
        [data-tm-scroll-direction-icon="true"] {

            transform:
                rotate(180deg)
                !important;
        }



        /* =====================================================
           隐藏状态
           ===================================================== */

        [data-tm-scroll-bottom-button="true"]:not(.tm-scroll-bottom-visible),
        [data-tm-scroll-bottom-button="true"].tm-scroll-bottom-hidden {

            opacity:
                0
                !important;

            visibility:
                hidden
                !important;

            pointer-events:
                none
                !important;
        }



        /* =====================================================
           用户关闭底部箭头时，始终不显示
           ===================================================== */

        [data-tm-scroll-bottom-button="true"].tm-scroll-bottom-disabled,
        [data-tm-scroll-bottom-disabled="true"] {

            display:
                none
                !important;

            opacity:
                0
                !important;

            visibility:
                hidden
                !important;

            pointer-events:
                none
                !important;
        }



        /* =====================================================
           React 重建后残留的重复箭头
           ===================================================== */

        [data-tm-scroll-bottom-duplicate="true"],
        .tm-scroll-bottom-duplicate {

            display:
                none
                !important;

            opacity:
                0
                !important;

            visibility:
                hidden
                !important;

            pointer-events:
                none
                !important;
        }



        /* =====================================================
           显示状态
           ===================================================== */

        [data-tm-scroll-bottom-button="true"].tm-scroll-bottom-visible {

            opacity:
                1
                !important;

            visibility:
                visible
                !important;

            pointer-events:
                auto
                !important;
        }

    `;


    document.documentElement.appendChild(
        style
    );


    /*
     * 在文档捕获阶段优先接管“向上”按钮。
     * 这比按钮自身或 React 委托的 click 处理更早执行，
     * 可确保原生“跳到底部”动作不会覆盖“跳到顶部”。
     */
    document.addEventListener(
        "click",
        event => {

            const target =
                event.target;


            const button =
                target?.closest?.(
                    '[data-tm-scroll-bottom-button="true"]'
                );


            if (!button) {

                return;
            }


            document.dispatchEvent(
                new CustomEvent(
                    "tm:cancel-composer-scroll-lock"
                )
            );


            if (
                button.getAttribute(
                    "data-tm-scroll-direction"
                ) !== "up"
            ) {

                return;
            }


            event.preventDefault();


            event.stopImmediatePropagation();


            button.blur();


            scrollToTop();
        },
        true
    );



    /* =========================================================
       四、寻找真正的 ChatGPT 聊天滚动容器
       ========================================================= */


    function findScrollContainer() {

        /*
         * 优先从一条聊天消息开始，
         * 向上找真正能够纵向滚动的祖先。
         *
         * 比遍历整个页面猜哪个 div 是正文要稳定一些。
         */

        const message =
            document.querySelector(
                [
                    '[data-message-author-role]',
                    '[data-markdown-text-style="assistant-message"]',
                    '[data-user-message-bubble="true"]'
                ].join(",")
            );


        if (message) {

            let parent =
                message.parentElement;


            while (
                parent &&
                parent !== document.body
            ) {

                const computed =
                    getComputedStyle(
                        parent
                    );


                const overflowY =
                    computed.overflowY;


                const scrollable =
                    (
                        overflowY === "auto" ||
                        overflowY === "scroll" ||
                        overflowY === "overlay"
                    )
                    &&
                    parent.scrollHeight >
                    parent.clientHeight + 20;


                if (scrollable) {

                    currentScroller =
                        parent;


                    currentScrollerIsFallback =
                        false;


                    currentScrollerUsesReverseFlow =
                        computed.flexDirection ===
                        "column-reverse";


                    return parent;
                }


                parent =
                    parent.parentElement;
            }
        }



        /*
         * 有些 ChatGPT 版本直接使用 document 滚动。
         */
        currentScroller =
            document.scrollingElement;


        currentScrollerIsFallback =
            true;


        currentScrollerUsesReverseFlow =
            false;


        lastFallbackScrollerScanAt =
            Date.now();


        return currentScroller;
    }


    /*
     * 带缓存的滚动容器获取：
     *
     * streaming 期间 MutationObserver / scroll 高频触发，
     * 只要当前容器节点还连着 DOM（没有被 React 替换），
     * 就绝不重新执行 findScrollContainer() 的遍历。
     */
    function getScrollContainer() {

        if (
            currentScrollerIsFallback
            &&
            Date.now() - lastFallbackScrollerScanAt >=
                FALLBACK_SCROLLER_RESCAN_INTERVAL
        ) {

            return findScrollContainer();
        }

        if (
            currentScroller
            &&
            (
                currentScroller ===
                    document.scrollingElement
                ||
                currentScroller.isConnected
            )
        ) {

            return currentScroller;
        }


        return findScrollContainer();
    }



    /* =========================================================
       五、判断当前是不是已经到最底部
       ========================================================= */


    function getDistanceToBottom() {

        const scroller =
            getScrollContainer();


        if (!scroller) {

            return null;
        }


        const distanceToBottom =
            currentScrollerUsesReverseFlow
                ? Math.max(
                    0,
                    -scroller.scrollTop
                )
                : scroller.scrollHeight
                    -
                    scroller.clientHeight
                    -
                    scroller.scrollTop;


        return Math.max(
            0,
            distanceToBottom
        );
    }


    function isAtBottom() {

        const distanceToBottom =
            getDistanceToBottom();


        return (
            distanceToBottom !== null
            &&
            distanceToBottom <=
                USER_CONFIG.bottomArrowBottomThreshold
        );
    }


    function getDistanceToTop() {

        const scroller =
            getScrollContainer();


        if (!scroller) {

            return null;
        }


        const maxScrollDistance =
            Math.max(
                0,
                scroller.scrollHeight -
                    scroller.clientHeight
            );


        return currentScrollerUsesReverseFlow
            ? Math.max(
                0,
                maxScrollDistance +
                    scroller.scrollTop
            )
            : Math.max(
                0,
                scroller.scrollTop
            );
    }


    function isAtTop() {

        const distanceToTop =
            getDistanceToTop();


        return (
            distanceToTop !== null
            &&
            distanceToTop <=
                USER_CONFIG.bottomArrowBottomThreshold
        );
    }


    function scrollToTop() {

        const scroller =
            getScrollContainer();


        if (!scroller) {

            return;
        }


        const top =
            currentScrollerUsesReverseFlow
                ? -Math.max(
                    0,
                    scroller.scrollHeight -
                        scroller.clientHeight
                )
                : 0;


        /*
         * 直接赋值比 scrollTo() 更适合这里：
         * 某些经过框架包装的滚动容器会忽略 scrollTo({ top })，
         * 而 scrollTop 能可靠地完成即时跳转。
         */
        document.dispatchEvent(
            new CustomEvent(
                "tm:cancel-composer-scroll-lock"
            )
        );


        scroller.scrollTop =
            top;


        lastDistanceToBottom =
            getDistanceToBottom();


        lastScrollDirection =
            0;


        cancelHideTimer();


        hideButton();
    }


    function syncScrollDirectionBaseline() {

        lastDistanceToBottom =
            getDistanceToBottom();
    }



    /* =========================================================
       六、寻找 ChatGPT 原生“跳到底部”箭头
       ========================================================= */


    function findScrollBottomButton() {

        const buttons =
            Array.from(
                document.querySelectorAll(
                    "button, [role='button']"
                )
            );


        /*
         * 第一层：明确属性匹配。
         *
         * aria-label / title / data-testid /
     * aria-describedby 中匹配“scroll to bottom”的按钮，
         * 直接认定为 ChatGPT 原生“跳到底部”按钮，
         * 不再依赖尺寸 / 位置 / border-radius
         * 等几何猜测。
         *
         * 只需要保证：
         *
         * - 按钮还在 DOM 中
         * - 不是 composer 内部控件
         * - 实际有可见尺寸（排除被隐藏的旧副本）
         */
        let explicitCandidate =
            null;


        let explicitCandidateDistance =
            Infinity;


        for (
            const button
            of buttons
        ) {

            if (
                !button.isConnected
            ) {

                continue;
            }


            if (
                isComposerControl(
                    button
                )
            ) {

                continue;
            }


            const rect =
                button.getBoundingClientRect();


            if (
                rect.width <= 0 ||
                rect.height <= 0
            ) {

                continue;
            }


            if (
                hasExplicitScrollLabel(
                    button
                )
            ) {

                /*
                 * React 偶尔会同时保留新旧两个带明确标签的箭头。
                 * 真正当前使用的按钮通常最靠近视口底部；不要按 DOM
                 * 顺序直接返回第一个，否则可能选中上方的残留副本。
                 */
                const distanceToViewportBottom =
                    Math.abs(
                        window.innerHeight -
                        rect.bottom
                    );


                if (
                    distanceToViewportBottom <
                    explicitCandidateDistance
                ) {

                    explicitCandidate =
                        button;


                    explicitCandidateDistance =
                        distanceToViewportBottom;
                }
            }
        }


        if (explicitCandidate) {

            return explicitCandidate;
        }


        /*
         * composer form 只查找一次，
         * 供后续每个候选按钮做位置排除。
         */
        const composerForm =
            document.querySelector(
                'form[data-tm-chatgpt-composer="true"]'
            );


        let bestCandidate =
            null;


        let bestScore =
            -Infinity;


        /*
         * 第二层：没有任何明确标签时的
         * 几何启发式兜底。
         *
         * 仍然按照：
         *
         * - 尺寸接近小圆按钮
         * - 位于页面下半部分
         * - 包含 SVG
         * - 水平靠近正文中心
         * - 靠近浏览器底部
         * - 圆角较大
         *
         * 综合评分，选出最像的一个。
         */
        for (
            const button
            of buttons
        ) {

            if (
                !button.isConnected
            ) {
                continue;
            }


            /*
             * composer 里的原生控件
             * （+ 附件按钮 / 麦克风 / Instant / 发送按钮等）
             * 一律位于 form 内部，
             * 绝不能当成“跳到底部”按钮。
             */
            if (
                button.closest?.(
                    "form"
                )
            ) {

                continue;
            }


            /*
             * 带明确非滚动标签、或位于消息/代码块内部的按钮，
             * 不允许进入几何评分。否则窄窗口下代码块的
             * “自动换行 / 复制”按钮会被误当成底部箭头。
             */
            if (
                isProtectedNonScrollControl(
                    button
                )
            ) {

                continue;
            }


            const rect =
                button.getBoundingClientRect();


            /*
             * 排除没有尺寸的元素。
             */
            if (
                rect.width <= 0 ||
                rect.height <= 0
            ) {
                continue;
            }


            /*
             * ChatGPT 的按钮大致是圆形小按钮。
             */
            if (
                rect.width < 24 ||
                rect.width > 80 ||
                rect.height < 24 ||
                rect.height > 80
            ) {
                continue;
            }


            /*
             * 宽高应该比较接近。
             */
            if (
                Math.abs(
                    rect.width -
                    rect.height
                ) > 18
            ) {
                continue;
            }


            /*
             * 一般位于页面下半部分。
             */
            if (
                rect.top <
                window.innerHeight * 0.42
            ) {
                continue;
            }


            /*
             * 原生按钮通常包含 SVG。
             */
            const hasSvg =
                !!button.querySelector(
                    "svg"
                );


            /*
             * 水平上通常靠近 ChatGPT 正文的中心。
             */
            const centerX =
                rect.left +
                rect.width / 2;


            const horizontalDistance =
                Math.abs(
                    centerX -
                    window.innerWidth / 2
                );


            /*
             * 距离浏览器底部的距离。
             */
            const verticalDistance =
                Math.abs(
                    window.innerHeight -
                    rect.bottom
                );


            let score =
                0;


            if (hasSvg) {

                score += 30;
            }


            /*
             * 越接近水平中间越加分。
             */
            score -=
                horizontalDistance * 0.03;


            /*
             * 越靠近下方越加分。
             */
            score -=
                verticalDistance * 0.02;


            /*
             * 圆角很大的按钮更像目标。
             */
            const computed =
                getComputedStyle(
                    button
                );


            const radius =
                parseFloat(
                    computed.borderRadius
                ) || 0;


            if (
                radius >=
                Math.min(
                    rect.width,
                    rect.height
                ) * 0.35
            ) {

                score += 10;
            }


            /*
             * 有些版本 + 按钮位于 form 外的工具层里。
             *
             * 用与 composer form 的纵向位置重叠来排除：
             * 真正的“跳到底部”按钮悬在 composer 上方，
             * 它的中心不会落入 composer 的纵向范围内。
             *
             * 带 scroll / bottom 标签的按钮
             * 已经在第一层被直接返回，
             * 不会走到这里。
             */
            if (
                buttonOverlapsComposer(
                    button,
                    composerForm
                )
            ) {

                continue;
            }



            if (
                score >
                bestScore
            ) {

                bestScore =
                    score;


                bestCandidate =
                    button;
            }
        }


        return bestCandidate;
    }


    /*
     * 判断按钮的纵向中心是否落在 composer form 的纵向范围内。
     *
     * 用于排除 form 外工具层里的 + 附件按钮等控件。
     *
     * 只在真正的全量扫描时调用（低频），
     * 不在每帧热路径上调用。
     */
    function buttonOverlapsComposer(
        button,
        composerForm
    ) {

        if (
            !composerForm
            ||
            !document.documentElement.contains(
                composerForm
            )
        ) {

            return false;
        }


        const rect =
            button.getBoundingClientRect();


        const composerRect =
            composerForm.getBoundingClientRect();


        const centerY =
            (
                rect.top
                +
                rect.bottom
            )
            /
            2;


        return (
            centerY >=
                composerRect.top
            &&
            centerY <=
                composerRect.bottom
        );
    }


    /*
     * 判断一个按钮是不是 composer 里的原生控件。
     *
     * + 附件按钮 / 麦克风 / Instant / 发送按钮等
     * 都位于 ChatGPT 的 composer form 内部，
     * 绝不能把它们当成“跳到底部”按钮来隐藏。
     *
     * 这里只做零布局的 DOM 结构判断，
     * 在每帧热路径上不会触发 reflow。
     */
    function isComposerControl(
        button
    ) {

        if (
            !button
            ||
            !button.isConnected
        ) {

            return false;
        }


        return !!button.closest?.(
            "form"
        );
    }



    /* ---------------------------------------------------------
       disabled 模式辅助函数

       用户关闭底部箭头（USER_CONFIG.bottomArrowEnabled === false）时，
       这些函数负责：

       1. 用稳定的原生属性优先识别按钮
       2. 只检查 MutationObserver 新增的子树
       3. 找到后立即永久隐藏，不允许闪现
       --------------------------------------------------------- */

    /*
     * 收集按钮的可访问性文本：
     *
     * - aria-label
     * - title
     * - data-testid
     * - aria-describedby 指向的元素文本
     */
    function getButtonAccessibilityText(
        button
    ) {

        const parts =
            [];


        for (
            const attribute
            of [
                "aria-label",
                "title",
                "data-testid"
            ]
        ) {

            const value =
                button.getAttribute(
                    attribute
                );


            if (value) {

                parts.push(
                    value
                );
            }
        }


        const describedBy =
            button.getAttribute(
                "aria-describedby"
            );


        if (describedBy) {

            for (
                const id
                of describedBy.split(
                    /\s+/
                )
            ) {

                if (!id) {
                    continue;
                }


                const target =
                    document.getElementById(
                        id
                    );


                if (
                    target
                    &&
                    target.textContent
                ) {

                    parts.push(
                        target.textContent
                    );
                }
            }
        }


        return parts
            .join(" ")
            .toLowerCase();
    }


    /*
     * 是否带明确的“scroll to bottom”标签。
     *
     * 这是识别 ChatGPT 原生“跳到底部”按钮
     * 最可靠的特征，优先于一切几何猜测。
     */
    const SCROLL_LABEL_PATTERNS = [

        /* 英文 */
        /(^|[\s_-])scroll(?:[\s_-]+to)?[\s_-]+bottom([\s_-]|$)/,
        /(^|[\s_-])scroll(?:[\s_-]+to)?[\s_-]+top([\s_-]|$)/,

        /* 中文 */
        /滚动?到?(最)?底部/,
        /滚动?到?(最)?顶部/,

        /* 日文 */
        /一番下/,
        /最下部/,

        /* 韩文 */
        /맨\s*아래/,

        /* 法文 */
        /aller\s+(en|au)\s+bas/,
        /défiler.*(bas|fin)/,

        /* 德文 */
        /nach\s+unten/,
        /zum\s+(ende|schluss)/,

        /* 西班牙文 */
        /ir\s+al\s+(final|fondo)/,

        /* 葡萄牙文 */
        /(ir\s+para\s+o\s+fim|rolar\s+para\s+baixo)/,

        /* 俄文 */
        /(прокрутить\s+вниз|в\s+конец)/
    ];


    function hasExplicitScrollLabel(
        button
    ) {

        const text =
            getButtonAccessibilityText(
                button
            );


        return SCROLL_LABEL_PATTERNS.some(
            pattern => pattern.test(text)
        );
    }


    /*
     * 新版代码块的“自动换行 / 复制”按钮同样是：
     * - 小尺寸
     * - 接近圆形
     * - 内含 SVG
     * - 可能出现在页面下半部分
     *
     * 在窄窗口下，仅靠几何特征会误判。明确带有其它
     * 可访问性标签的按钮，以及消息正文 / 代码块内部的按钮，
     * 都不能进入几何兜底。
     *
     * 真正带有 Scroll to bottom 标签的按钮会在调用本函数前
     * 被 hasExplicitScrollLabel() 命中，因此不会被这里排除。
     */
    function isProtectedNonScrollControl(
        button
    ) {

        if (
            getButtonAccessibilityText(
                button
            )
        ) {

            return true;
        }


        return !!button.closest?.(
            [
                "[data-message-author-role]",
                '[data-markdown-text-style="assistant-message"]',
                '[data-user-message-bubble="true"]',
                "article",
                "pre",
                "code"
            ].join(",")
        );
    }


    /*
     * 没有任何明确标签时，
     * 用几何特征兜底判断一个按钮
     * 是否像 ChatGPT 原生“跳到底部”按钮。
     *
     * 注意：
     *
     * 这里的条件比 enabled 模式的评分更严格，
     * 因为 disabled 模式会永久隐藏按钮。
     *
     * 宁可漏掉一次（有 10 秒兜底自愈补上），
     * 也不能误杀其它 UI 控件。
     */
    function matchesScrollButtonGeometry(
        button,
        composerForm
    ) {

        const rect =
            button.getBoundingClientRect();


        /*
         * 必须有实际可见尺寸。
         */
        if (
            rect.width <= 0 ||
            rect.height <= 0
        ) {

            return false;
        }


        /*
         * 小尺寸接近方形的按钮。
         */
        if (
            rect.width < 24 ||
            rect.width > 80 ||
            rect.height < 24 ||
            rect.height > 80
        ) {

            return false;
        }


        if (
            Math.abs(
                rect.width -
                rect.height
            ) > 18
        ) {

            return false;
        }


        /*
         * 位于页面下半部分。
         */
        if (
            rect.top <
            window.innerHeight * 0.42
        ) {

            return false;
        }


        /*
         * 原生按钮内部包含 SVG 箭头。
         */
        if (
            !button.querySelector(
                "svg"
            )
        ) {

            return false;
        }


        /*
         * 圆角接近圆形。
         */
        const computed =
            getComputedStyle(
                button
            );


        const radius =
            parseFloat(
                computed.borderRadius
            ) || 0;


        if (
            radius <
            Math.min(
                rect.width,
                rect.height
            ) * 0.35
        ) {

            return false;
        }


        /*
         * 不能落在 composer 的纵向范围内
         * （保护 form 外工具层里的 + 按钮等）。
         */
        if (
            buttonOverlapsComposer(
                button,
                composerForm
            )
        ) {

            return false;
        }


        return true;
    }


    /*
     * disabled 模式下判断一个按钮
     * 是不是 ChatGPT 原生“跳到底部”按钮：
     *
     * 1. composer 内部控件永远排除
     * 2. 明确标签优先
     * 3. 几何特征兜底
     */
    function isScrollBottomButton(
        button,
        composerForm
    ) {

        if (
            !button
            ||
            !button.isConnected
        ) {

            return false;
        }


        /*
         * + 附件按钮 / 麦克风 / Instant / 发送按钮
         * 等 composer 内部控件绝不处理。
         */
        if (
            isComposerControl(
                button
            )
        ) {

            return false;
        }


        if (
            hasExplicitScrollLabel(
                button
            )
        ) {

            return true;
        }


        if (
            isProtectedNonScrollControl(
                button
            )
        ) {

            return false;
        }


        return matchesScrollButtonGeometry(
            button,
            composerForm
        );
    }


    function hideDuplicateScrollBottomButton(
        button
    ) {

        if (!button) {

            return;
        }


        button.setAttribute(
            "data-tm-scroll-bottom-button",
            "true"
        );


        button.setAttribute(
            "data-tm-scroll-bottom-duplicate",
            "true"
        );


        button.classList.remove(
            "tm-scroll-bottom-visible"
        );


        button.classList.add(
            "tm-scroll-bottom-hidden",
            "tm-scroll-bottom-duplicate"
        );
    }


    function reconcileScrollBottomButtons(
        activeButton
    ) {

        if (!activeButton) {

            return;
        }


        activeButton.removeAttribute(
            "data-tm-scroll-bottom-duplicate"
        );


        activeButton.classList.remove(
            "tm-scroll-bottom-duplicate"
        );


        const composerForm =
            document.querySelector(
                'form[data-tm-chatgpt-composer="true"]'
            );


        const buttons =
            document.querySelectorAll(
                "button"
            );


        for (
            const button
            of buttons
        ) {

            if (button === activeButton) {

                continue;
            }


            if (
                isScrollBottomButton(
                    button,
                    composerForm
                )
            ) {

                hideDuplicateScrollBottomButton(
                    button
                );
            }
        }
    }


    /*
     * 永久隐藏一个“跳到底部”按钮。
     *
     * CSS 里已有：
     *
     * .tm-scroll-bottom-disabled
     *
     * display: none !important
     *
     * 只要标记上就永远不显示。
     */
    function disableScrollBottomButton(
        button
    ) {

        if (!button) {

            return;
        }


        button.setAttribute(
            "data-tm-scroll-bottom-button",
            "true"
        );


        button.setAttribute(
            "data-tm-scroll-bottom-disabled",
            "true"
        );


        button.classList.add(
            "tm-scroll-bottom-disabled",
            "tm-scroll-bottom-hidden"
        );


        button.classList.remove(
            "tm-scroll-bottom-visible"
        );
    }


    /*
     * disabled 模式下扫描全页，
     * 把当前所有符合特征的按钮全部永久隐藏。
     *
     * 只在低频场景调用：
     *
     * - 脚本启动
     * - 初始化延迟结束
     * - 10 秒兜底自愈
     * - resize
     *
     * 不在 streaming 高频路径上调用。
     */
    function disableAllScrollBottomButtons() {

        if (USER_CONFIG.bottomArrowEnabled) {

            return;
        }


        const composerForm =
            document.querySelector(
                'form[data-tm-chatgpt-composer="true"]'
            );


        const buttons =
            document.querySelectorAll(
                "button"
            );


        for (
            const button
            of buttons
        ) {

            if (
                isScrollBottomButton(
                    button,
                    composerForm
                )
            ) {

                disableScrollBottomButton(
                    button
                );
            }
        }
    }


    /*
     * disabled 模式下处理 MutationObserver
     * 的 addedNodes：
     *
     * - 普通正文 streaming 只新增文本节点 → 零成本
     * - 真正新增 button → 只检查新增子树里的按钮
     * - 找到“跳到底部”按钮 → 同一批微任务内立即隐藏
     *
     * 不重新扫描整个 document。
     */
    function processAddedNodes(
        mutationRecords
    ) {

        for (
            const record
            of mutationRecords
        ) {

            const addedNodes =
                record.addedNodes;


            if (
                !addedNodes
                ||
                addedNodes.length === 0
            ) {

                continue;
            }


            for (
                const node
                of addedNodes
            ) {

                /*
                 * 只处理元素节点。
                 *
                 * 用 nodeType 而不是 instanceof Element：
                 * Tampermonkey 沙箱里跨 realm 的
                 * instanceof 判断可能失效，
                 * nodeType 对任意 Node 都可靠。
                 */
                if (
                    node.nodeType !== 1
                ) {

                    continue;
                }


                /*
                 * 新增节点本身是 button，
                 * 或者新增子树里包含 button，
                 * 才继续检查。
                 */
                const candidateButtons =
                    node.tagName === "BUTTON"
                        ? [node]
                        : node.querySelectorAll(
                            "button"
                        );


                if (
                    candidateButtons.length === 0
                ) {

                    continue;
                }


                /*
                 * composer form 只查找一次。
                 */
                const composerForm =
                    document.querySelector(
                        'form[data-tm-chatgpt-composer="true"]'
                    );


                for (
                    const button
                    of candidateButtons
                ) {

                    if (
                        isScrollBottomButton(
                            button,
                            composerForm
                        )
                    ) {

                        disableScrollBottomButton(
                            button
                        );
                    }
                }
            }
        }
    }


    /*
     * 清理被误标的按钮：
     *
     * 移除 data-tm-scroll-bottom-button 属性
     * 和 hidden / visible / disabled 类，
     * 让被误隐藏的原生按钮恢复原样。
     */
    function cleanupCurrentButton() {

        if (!currentButton) {
            return;
        }


        currentButton.style.removeProperty("--tm-scroll-arrow-lift");

        currentButton.removeAttribute(
            "data-tm-scroll-bottom-button"
        );


        currentButton.removeAttribute(
            "data-tm-scroll-bottom-disabled"
        );


        currentButton.removeAttribute(
            "data-tm-scroll-bottom-duplicate"
        );


        const originalScrollLabel =
            currentButton.getAttribute(
                "data-tm-original-scroll-label"
            );


        if (originalScrollLabel) {

            currentButton.setAttribute(
                "aria-label",
                originalScrollLabel
            );
        }


        currentButton.removeAttribute(
            "data-tm-original-scroll-label"
        );


        currentButton.removeAttribute(
            "data-tm-scroll-direction"
        );


        currentButton.classList.remove(
            "tm-scroll-bottom-hidden",
            "tm-scroll-bottom-visible",
            "tm-scroll-bottom-disabled",
            "tm-scroll-bottom-duplicate"
        );
    }



    /* =========================================================
       七、给箭头绑定悬停事件
       ========================================================= */


    function setButtonDirection(
        button,
        direction
    ) {

        if (!button) {

            return;
        }


        button.setAttribute(
            "data-tm-scroll-direction",
            direction
        );


        if (
            !button.hasAttribute(
                "data-tm-original-scroll-label"
            )
        ) {

            button.setAttribute(
                "data-tm-original-scroll-label",
                button.getAttribute(
                    "aria-label"
                ) || "Scroll to bottom"
            );
        }


        button.setAttribute(
            "aria-label",
            direction === "up"
                ? "Scroll to top"
                : button.getAttribute(
                    "data-tm-original-scroll-label"
                ) || "Scroll to bottom"
        );
    }


    function isAtDirectionalBoundary() {

        return lastScrollDirection < 0
            ? isAtTop()
            : isAtBottom();
    }


    /*
     * 箭头底边始终高于输入框触发区 32px，且与 Footer 顶部间隔 48px。
     * 加回上次位移以测量原生位置，避免多次刷新造成累计上移。
     */
    function positionScrollArrow(button) {
        if (!button || !USER_CONFIG.bottomArrowEnabled) return;

        const rect = button.getBoundingClientRect();
        if (rect.height <= 0) return;

        const previousLift = parseFloat(
            getComputedStyle(button).getPropertyValue("--tm-scroll-arrow-lift") || "48"
        );
        const nativeBottom = rect.bottom + previousLift;
        const footer = button.closest('[data-thread-scroll-footer="true"], #thread-bottom-container, #thread-bottom');
        const footerTop = footer
            ? footer.getBoundingClientRect().top
            : window.innerHeight;
        const safeBottom = Math.min(
            window.innerHeight - getComposerTriggerHeight() - 32,
            footerTop - 48
        );
        const lift = Math.max(0, nativeBottom - safeBottom);
        if (Math.abs(lift - previousLift) > 0.5) {
            button.style.setProperty("--tm-scroll-arrow-lift", `${lift}px`);
        }
    }


    function bindButtonHoverEvents(
        button
    ) {

        /*
         * 防止重复绑定。
         */
        if (
            button.dataset
                .tmScrollBottomHoverBound
            ===
            "true"
        ) {

            return;
        }


        button.dataset
            .tmScrollBottomHoverBound =
            "true";



        /* -----------------------------------------------------
           鼠标进入箭头
           -----------------------------------------------------

           重新给用户一个完整的点击时间窗口，
           但鼠标静止后仍然自动隐藏。
           ----------------------------------------------------- */

        button.addEventListener(
            "mouseenter",
            () => {

                /*
                 * 只要没到底部就显示，并重新开始一次倒计时。
                 */
                if (
                    lastScrollDirection !== 0
                    &&
                    !isAtDirectionalBoundary()
                ) {

                    showButton();


                    scheduleHide();
                }
            }
        );



        /* -----------------------------------------------------
           鼠标离开箭头
           -----------------------------------------------------

           从此时重新开始自动隐藏倒计时。
           ----------------------------------------------------- */

        button.addEventListener(
            "mouseleave",
            () => {

                /*
                 * 已经到底就马上隐藏。
                 */
                if (isAtBottom()) {

                    hideButton();

                    return;
                }


                /*
                 * 否则重新开始计时。
                 */
                scheduleHide();
            }
        );


    }



    /* =========================================================
       八、识别并标记按钮
       ========================================================= */


    function setupButton(
        forceRescan = false
    ) {

        /*
         * streaming / 滚动期间 setupButton 会被高频调用
         * （observer 每帧、scroll 事件、showButton / hideButton）。
         *
         * 当前按钮节点仍然连着 DOM（React 没有替换它），
         * 并且不是 composer 内部控件时，
         * 直接复用，绝不重新执行 findScrollBottomButton()
         * 的全页按钮扫描。
         *
         * resize / 兜底自愈等明确需要重新核对时，
         * 传入 forceRescan = true。
         */
        if (
            !forceRescan
            &&
            currentButton
            &&
            currentButton.isConnected
            &&
            !isComposerControl(
                currentButton
            )
        ) {

            return currentButton;
        }


        /*
         * 缓存命中的却是 composer 内部控件
         * （例如 + 附件按钮被误当成“跳到底部”按钮）：
         *
         * 立即清理标记和隐藏类，恢复按钮原样，
         * 然后重新扫描。
         */
        if (
            currentButton
            &&
            isComposerControl(
                currentButton
            )
        ) {

            cleanupCurrentButton();


            currentButton =
                null;
        }


        const button =
            findScrollBottomButton();


        /*
         * 没有找到真正的“跳到底部”按钮：
         * 误标的按钮已经清理完毕，直接返回 null。
         */
        if (!button) {

            if (currentButton) {

                cleanupCurrentButton();


                currentButton =
                    null;
            }


            return null;
        }



        /*
         * ChatGPT 可能因为 React 更新重新创建按钮。
         */
        if (
            button !==
            currentButton
        ) {

            if (currentButton) {
                cleanupCurrentButton();
            }

            currentButton =
                button;


            currentButton.setAttribute(
                "data-tm-scroll-bottom-button",
                "true"
            );


            if (!USER_CONFIG.bottomArrowEnabled) {

                disableScrollBottomButton(
                    currentButton
                );


                return currentButton;
            }


            /*
             * 新按钮重新绑定悬停事件。
             */
            bindButtonHoverEvents(
                currentButton
            );


            /*
             * React 可能在滚动过程中才创建按钮。
             * 新按钮只继承最近一次滚动方向的显示意图，
             * 其他情况一律先隐藏，避免原生默认样式闪现。
             */
            if (
                lastScrollDirection !== 0
                &&
                !isAtDirectionalBoundary()
            ) {

                setButtonDirection(
                    currentButton,
                    lastScrollDirection < 0
                        ? "up"
                        : "down"
                );

                currentButton.classList.remove(
                    "tm-scroll-bottom-hidden"
                );


                currentButton.classList.add(
                    "tm-scroll-bottom-visible"
                );
            }

            else {

                currentButton.classList.remove(
                    "tm-scroll-bottom-visible"
                );


                currentButton.classList.add(
                    "tm-scroll-bottom-hidden"
                );
            }
        }


        positionScrollArrow(currentButton);

        reconcileScrollBottomButtons(
            currentButton
        );


        if (!USER_CONFIG.bottomArrowEnabled) {

            disableScrollBottomButton(
                button
            );
        }


        return currentButton;
    }


    /*
     * 按钮还没出现（或刚被 React 替换）时的
     * 兜底重试间隔。
     *
     * 单位：毫秒。
     */
    const BUTTON_RESCAN_INTERVAL = 250;


    let lastButtonScanAt = null;


    /*
     * 带缓存 + 节流的按钮获取：
     *
     * observer 每一帧都会触发。
     *
     * 按钮节点还在时直接复用；
     * 按钮还没找到时，
     * 兜底重试最多每 250ms 扫描一次，
     * 避免输入 / streaming 期间
     * 高频执行全页按钮扫描。
     */
    function getCurrentButton() {

        if (
            currentButton
            &&
            currentButton.isConnected
            &&
            !isComposerControl(
                currentButton
            )
        ) {

            return currentButton;
        }


        /*
         * 缓存的是 composer 内部控件（+ 被误选）：
         * 立即清理，让被误隐藏的按钮恢复原样。
         */
        if (
            currentButton
            &&
            isComposerControl(
                currentButton
            )
        ) {

            cleanupCurrentButton();


            currentButton =
                null;
        }


        const now =
            Date.now();


        if (
            lastButtonScanAt !== null
            &&
            now - lastButtonScanAt <
                BUTTON_RESCAN_INTERVAL
        ) {

            return currentButton;
        }


        lastButtonScanAt =
            now;


        return setupButton();
    }



    /* =========================================================
       九、取消自动隐藏计时
       ========================================================= */


    function cancelHideTimer() {

        if (hideTimer) {

            clearTimeout(
                hideTimer
            );


            hideTimer =
                null;
        }
    }



    /* =========================================================
       十、显示箭头
       ========================================================= */


    function showButton() {

        /*
         * 用户关闭底部箭头：
         *
         * 无论谁调用 showButton 都绝不显示。
         *
         * disabled 模式下的隐藏由
         * processAddedNodes /
         * disableAllScrollBottomButtons 负责，
         * 这里不做任何事。
         */
        if (!USER_CONFIG.bottomArrowEnabled) {

            return;
        }


        if (
            lastScrollDirection === 0
            ||
            isAtDirectionalBoundary()
        ) {

            hideButton();

            return;
        }


        /*
         * 通过 getCurrentButton() 获取，
         * 复用它的缓存与 250ms 节流，
         * 避免滚轮/触控板高频触发全页按钮扫描。
         */
        const button =
            getCurrentButton();


        if (!button) {

            return;
        }


        positionScrollArrow(button);

        setButtonDirection(
            button,
            lastScrollDirection < 0
                ? "up"
                : "down"
        );


        button.classList.remove(
            "tm-scroll-bottom-hidden"
        );


        button.classList.add(
            "tm-scroll-bottom-visible"
        );
    }



    /* =========================================================
       十一、隐藏箭头
       ========================================================= */


    function hideButton() {


        const button =
            getCurrentButton();


        if (!button) {

            return;
        }


        button.classList.remove(
            "tm-scroll-bottom-visible"
        );


        button.classList.add(
            "tm-scroll-bottom-hidden"
        );
    }



    /* =========================================================
       十二、安排自动隐藏
       ========================================================= */


    function scheduleHide() {

        /*
         * 用户关闭底部箭头：
         * 不需要任何自动隐藏计时。
         */
        if (!USER_CONFIG.bottomArrowEnabled) {

            return;
        }


        cancelHideTimer();


        hideTimer =
            setTimeout(
                () => {

                    hideTimer =
                        null;


                    lastScrollDirection =
                        0;


                    hideButton();

                },
                USER_CONFIG.bottomArrowHideDelay
            );
    }



    /* =========================================================
       十三、处理向下滚动
       ========================================================= */


    function handleDownwardScroll() {

        /*
         * 用户关闭底部箭头：
         * 任何滚动都不应该触发 show 行为。
         */
        if (!USER_CONFIG.bottomArrowEnabled) {

            return;
        }


        lastScrollDirection =
            1;


        /*
         * 到底部：
         *
         * 箭头始终隐藏。
         */
        if (isAtBottom()) {

            lastScrollDirection =
                0;


            cancelHideTimer();


            hideButton();


            return;
        }


        /*
         * 只有向下滚动时，箭头才出现。
         */
        showButton();


        /*
         * 每次向下滚动都重新开始隐藏倒计时。
         */
        scheduleHide();
    }


    function handleUpwardScroll() {

        if (!USER_CONFIG.bottomArrowEnabled) {

            return;
        }


        lastScrollDirection =
            -1;


        if (isAtTop()) {

            lastScrollDirection =
                0;


            cancelHideTimer();


            hideButton();


            return;
        }


        showButton();


        scheduleHide();
    }


    function handleMouseActivity() {
        if (!USER_CONFIG.bottomArrowEnabled) {
            return;
        }

        /*
         * 鼠标移动只能延长一个已经显示的箭头，
         * 不能自行把箭头唤出。这样向上滚动隐藏后，
         * 移动鼠标也不会让它重新出现。
         */
        if (
            !currentButton
            ||
            !currentButton.classList.contains(
                "tm-scroll-bottom-visible"
            )
        ) {

            return;
        }

        const now = Date.now();
        const elapsed = now - lastMouseActivityAt;

        if (elapsed >= MOUSE_ACTIVITY_INTERVAL) {
            lastMouseActivityAt = now;
            scheduleHide();
            return;
        }

        if (mouseActivityTimer !== null) {
            return;
        }

        mouseActivityTimer = setTimeout(
            () => {
                mouseActivityTimer = null;
                lastMouseActivityAt = Date.now();
                scheduleHide();
            },
            MOUSE_ACTIVITY_INTERVAL - elapsed
        );
    }



    /* =========================================================
       十四、滚动事件
       ========================================================= */


    function handleScroll() {

        /*
         * 用户关闭底部箭头：
         * 不需要处理任何滚动显示逻辑。
         */
        if (!USER_CONFIG.bottomArrowEnabled) {

            return;
        }


        const distanceToBottom =
            getDistanceToBottom();


        if (distanceToBottom === null) {

            return;
        }


        const previousDistance =
            lastDistanceToBottom;


        lastDistanceToBottom =
            distanceToBottom;


        /* 滚到底部：立刻隐藏。 */
        if (
            distanceToBottom <=
                USER_CONFIG.bottomArrowBottomThreshold
        ) {

            lastScrollDirection =
                0;


            cancelHideTimer();


            hideButton();


            return;
        }


        /* 向上远离页底：显示向上箭头。 */
        if (
            previousDistance !== null
            &&
            distanceToBottom >
                previousDistance + 0.5
        ) {

            handleUpwardScroll();


            return;
        }


        /*
         * 距离页底变小，说明用户正在向下翻。
         */
        if (
            previousDistance !== null
            &&
            distanceToBottom <
                previousDistance - 0.5
        ) {

            handleDownwardScroll();
        }
    }

    function isEventInChatScroller(target) {
        if (!(target instanceof Element)) return true;

        const scroller = getScrollContainer();
        if (!scroller) return false;

        if (scroller === document.scrollingElement) {
            const main = document.querySelector("main");
            return !main || main.contains(target);
        }

        return scroller === target || scroller.contains(target);
    }



    /* =========================================================
       十五、监听 ChatGPT 正文滚动
       ========================================================= */


    document.addEventListener(
        "scroll",
        event => {

            /*
             * 用户关闭底部箭头：
             * 连滚动容器都不用找，
             * 直接跳过所有显示逻辑。
             */
            if (!USER_CONFIG.bottomArrowEnabled) {

                return;
            }


            const scroller =
                getScrollContainer();


            if (!scroller) {

                return;
            }


            /*
             * 如果真正正文滚动的是内部 div，
             * 只处理那个 div 的 scroll。
             */
            if (
                scroller !==
                    document.scrollingElement
                &&
                event.target !==
                    scroller
            ) {

                return;
            }


            handleScroll();
        },
        {
            passive: true,
            capture: true
        }
    );



    /* =========================================================
       十六、监听触控板 / 鼠标滚轮
       ========================================================= */


    document.addEventListener(
        "wheel",
        event => {

            if (!USER_CONFIG.bottomArrowEnabled) {

                return;
            }

            if (event.deltaY === 0) {

                return;
            }

            if (!isEventInChatScroller(event.target)) return;


            /*
             * 向上滚动显示向上箭头，向下滚动显示向下箭头。
             * scroll 事件随后还会用实际“距页底”变化复核方向。
             */
            if (event.deltaY < 0) {

                handleUpwardScroll();


                return;
            }


            handleDownwardScroll();
        },
        {
            passive: true
        }
    );



    /* =========================================================
       十七、监听鼠标移动
       =========================================================

       鼠标移动只延长已经显示的箭头倒计时，
       不会在没有滚动时自行唤出箭头。
       ========================================================= */


    onSharedMouseMove(
        event => {

            /*
             * 禁用态不读取坐标，也不创建鼠标活动定时器。
             */
            if (!USER_CONFIG.bottomArrowEnabled) {

                return;
            }

            /*
             * 第一次获取坐标。
             */
            if (
                lastMouseX === null ||
                lastMouseY === null
            ) {

                lastMouseX =
                    event.clientX;


                lastMouseY =
                    event.clientY;


                handleMouseActivity();


                return;
            }


            const deltaX =
                Math.abs(
                    event.clientX -
                    lastMouseX
                );


            const deltaY =
                Math.abs(
                    event.clientY -
                    lastMouseY
                );


            lastMouseX =
                event.clientX;


            lastMouseY =
                event.clientY;


            /*
             * 很小的鼠标抖动不算真正活动。
             */
            if (
                deltaX <
                    USER_CONFIG.bottomArrowMouseMoveThreshold
                &&
                deltaY <
                    USER_CONFIG.bottomArrowMouseMoveThreshold
            ) {

                return;
            }


            handleMouseActivity();
        }
    );



    /* =========================================================
       十八、鼠标离开浏览器
       ========================================================= */


    document.addEventListener(
        "mouseleave",
        () => {

            if (!USER_CONFIG.bottomArrowEnabled) {

                return;
            }

            lastMouseX =
                null;


            lastMouseY =
                null;


            /*
             * 鼠标离开网页以后，
             * 正常开始隐藏倒计时。
             */
            scheduleHide();
        }
    );



    /* =========================================================
       十九、监听键盘滚动
       =========================================================

       顺便兼容：

       PageUp
       PageDown
       Home
       End
       ↑
       ↓
       Space
       ========================================================= */


    document.addEventListener(
        "keydown",
        event => {

            if (!USER_CONFIG.bottomArrowEnabled) {

                return;
            }

            /*
             * 用户正在输入文字时不要处理。
             */
            const target =
                event.target;


            if (
                target?.tagName ===
                    "INPUT"
                ||
                target?.tagName ===
                    "TEXTAREA"
                ||
                target?.isContentEditable
            ) {

                return;
            }

            if (
                target instanceof Element
                && target !== document.body
                && target !== document.documentElement
                && !isEventInChatScroller(target)
            ) {
                return;
            }


            const scrollsUp =
                UPWARD_SCROLL_KEYS.has(
                    event.key
                )
                ||
                (
                    event.key === " "
                    &&
                    event.shiftKey
                );


            if (scrollsUp) {

                handleUpwardScroll();


                return;
            }


            if (
                DOWNWARD_SCROLL_KEYS.has(
                    event.key
                )
            ) {

                handleDownwardScroll();
            }
        },
        {
            passive: true
        }
    );



    /* =========================================================
       二十、监听 ChatGPT DOM 动态变化
       ========================================================= */


    onSharedMutation(
        mutationRecords => {

            /*
             * 用户关闭底部箭头：
             *
             * 不走 rAF 节流，
             * 直接在同一批微任务里
             * 处理新增子树中的按钮并立即隐藏，
             * 避免出现
             * “先显示 0.5～2.5 秒再消失”的闪现。
             */
            if (!USER_CONFIG.bottomArrowEnabled) {

                processAddedNodes(
                    mutationRecords
                );


                return;
            }


            if (
                observerScheduled
            ) {

                return;
            }


            observerScheduled =
                true;


            requestAnimationFrame(
                () => {

                    observerScheduled =
                        false;


                    /*
                     * ChatGPT 可能重新创建滚动容器 /
                     * 跳到底部按钮。
                     *
                     * 只有缓存节点断开（被 React 替换）
                     * 时才真正重新查找，
                     * streaming 期间不重复全页扫描。
                     */
                    getScrollContainer();


                    const addedButton =
                        mutationRecords.some(
                            record =>
                                Array.from(
                                    record.addedNodes || []
                                ).some(
                                    node =>
                                        node.nodeType === 1
                                        &&
                                        (
                                            node.matches?.(
                                                "button, [role='button']"
                                            )
                                            ||
                                            node.querySelector?.(
                                                "button, [role='button']"
                                            )
                                        )
                                )
                        );


                    if (addedButton) {

                        setupButton(
                            true
                        );
                    }


                    else {

                        getCurrentButton();
                    }


                    /*
                     * 到底就确保隐藏。
                     */
                    if (isAtBottom()) {

                        lastScrollDirection =
                            0;


                        cancelHideTimer();


                        hideButton();
                    }
                }
            );
        }
    );


    /*
     * SPA 切换后即使旧滚动节点仍连接在 DOM 中，也重新确认当前会话的
     * 滚动容器和箭头，避免继续使用上一条对话留下的缓存。
     */
    onSharedRouteChange(
        () => {

            currentScroller =
                null;


            currentScrollerIsFallback =
                false;


            currentScrollerUsesReverseFlow =
                false;


            lastDistanceToBottom =
                null;


            lastScrollDirection =
                0;


            requestAnimationFrame(
                () => {

                    findScrollContainer();


                    setupButton(
                        true
                    );


                    syncScrollDirectionBaseline();


                    hideButton();
                }
            );
        }
    );


    /*
     * 用户关闭底部箭头：
     *
     * 脚本启动时立即扫描一次页面中
     * 已经存在的“跳到底部”按钮并全部隐藏，
     * 覆盖“直接打开已有长对话”的场景。
     *
     * 之后新增的按钮交给 MutationObserver
     * 的 addedNodes 即时处理。
     */
    if (!USER_CONFIG.bottomArrowEnabled) {

        disableAllScrollBottomButtons();
    }



    /* =========================================================
       二十-B、兜底自愈
       =========================================================

       isConnected 缓存能覆盖 React 替换按钮的绝大多数情况，
       但极端情况下旧节点仍连着 DOM，而真正的按钮已经变化
       （例如按钮重新挂载、候选评分随布局变化）。

       这里每 10 秒重新核对一次标记，保证最终一致，
       同时避免 streaming 期间逐帧执行全页按钮扫描。
       ========================================================= */

    const BUTTON_SELF_HEAL_INTERVAL = 10000;


    setInterval(
        () => {

            /*
             * 用户关闭底部箭头：
             *
             * 兜底自愈改为全页核对一遍，
             * 把所有漏网的“跳到底部”按钮全部隐藏，
             * 覆盖：
             *
             * - 属性更新但没有新增节点的按钮
             * - SPA 切换 conversation 后重新挂载的按钮
             */
            if (!USER_CONFIG.bottomArrowEnabled) {
                if (document.hidden) {
                    return;
                }

                disableAllScrollBottomButtons();


                return;
            }


            if (!document.hidden) {
                setupButton(
                    true
                );
            }
        },
        BUTTON_SELF_HEAL_INTERVAL
    );



    /* =========================================================
       二十一、窗口大小变化
       ========================================================= */


    window.addEventListener(
        "resize",
        () => {

            /*
             * 用户关闭底部箭头：
             *
             * resize / SPA 布局变化后
             * 重新核对一遍所有按钮并隐藏。
             */
            if (!USER_CONFIG.bottomArrowEnabled) {

                disableAllScrollBottomButtons();


                return;
            }


            findScrollContainer();


            setupButton(
                true
            );


            syncScrollDirectionBaseline();


            if (isAtBottom()) {

                lastScrollDirection =
                    0;


                cancelHideTimer();


                hideButton();
            }

        },
        {
            passive: true
        }
    );



    /* =========================================================
       二十二、首次初始化
       ========================================================= */


    configChangeHandlers.push(changes => {
        if (changes.has("bottomArrowEnabled")) {
            cancelHideTimer();
            lastScrollDirection = 0;
            if (USER_CONFIG.bottomArrowEnabled) {
                document.querySelectorAll('[data-tm-scroll-bottom-disabled="true"]').forEach(button => {
                    button.removeAttribute("data-tm-scroll-bottom-disabled");
                    button.classList.remove("tm-scroll-bottom-disabled");
                });
                setupButton(true);
                syncScrollDirectionBaseline();
                hideButton();
            } else {
                disableAllScrollBottomButtons();
            }
        }
        if (changes.has("bottomArrowHideDelay") && hideTimer !== null) scheduleHide();
        if (changes.has("composerAutoHideEnabled") || changes.has("composerTriggerHeight")) {
            positionScrollArrow(currentButton);
        }
    });

    setTimeout(
        () => {

            /*
             * 用户关闭底部箭头：
             *
             * 初始化延迟结束后再扫描一遍，
             * 覆盖延迟期间出现的按钮。
             *
             * 其余 enabled 模式的初始化逻辑
             * （滚动容器 / 悬停事件 / 自动隐藏计时）
             * 完全不需要运行。
             */
            if (!USER_CONFIG.bottomArrowEnabled) {

                disableAllScrollBottomButtons();


                return;
            }


            findScrollContainer();


            setupButton();


            syncScrollDirectionBaseline();


            /*
             * 页面刚打开时，
             * 如果用户没有进行操作，
             * 箭头默认隐藏。
             */
            cancelHideTimer();


            hideButton();

        },
        USER_CONFIG.bottomArrowInitialDelay
    );

})();

    /* ==================== 模块 3：右上角按钮透明悬停显示 ==================== */

(function () {
    "use strict";

    const OLD_MIRROR_ID = "tm-chatgpt-left-top-action-mirrors";
    const ACTION_ATTR = "data-tm-chatgpt-top-action";
    const HIDDEN_ATTR = "data-tm-chatgpt-hidden-top-action";
    const FRAME_ATTR = "data-tm-chatgpt-hidden-top-action-frame";
    const TOP_ACTION_MUTATION_SELECTOR = [
        `[${HIDDEN_ATTR}='true']`,
        `[${FRAME_ATTR}='true']`
    ].join(",");
    const TOP_ACTION_BUTTON_SELECTOR = "button, [role='button']";

    const SCAN_DELAY = 700;
    const SELF_HEAL_INTERVAL = 10000;
    let scanTimer = null;
    let currentShareButton = null;
    let currentMoreButton = null;
    let currentTopActionFrame = null;

    removeOldMirrorButtons();

    updateTopActionSetting();
    configChangeHandlers.push(changes => {
        if (changes.has("topRightActionsHoverReveal")) updateTopActionSetting();
    });

    onSharedMutation(mutationRecords => {
        // 已排定的扫描会读取届时的 DOM，不必遍历等待期间的变化。
        if (USER_CONFIG.topRightActionsHoverReveal && scanTimer === null && shouldScanTopActions(mutationRecords)) {
            scheduleScan();
        }
    });

    window.addEventListener("resize", scheduleScan, { passive: true });
    window.addEventListener("popstate", scheduleScan, { passive: true });

    scheduleScan();
    setTimeout(markOriginalButtons, SCAN_DELAY * 2);

    /*
     * 新对话开启是 SPA 内部跳转，不刷新页面。
     *
     * React 重渲染后，之前标记过的按钮/容器会被替换成新节点，
     * 这里跟随路径变化立即补扫几次，
     * 让新对话刚出来时右上角按钮就进入透明状态。
     */
    onSharedRouteChange(() => {
        markOriginalButtons();
        setTimeout(markOriginalButtons, SCAN_DELAY);
        setTimeout(markOriginalButtons, SCAN_DELAY * 2);
    });

    /*
     * 兜底自愈：
     *
     * MutationObserver 存在漏网的情况（例如旧标记节点还留在 DOM 里、
     * 新按钮没有被标记），这里定期重新核对一次标记，保证最终一致。
     */
    setInterval(() => {
        if (document.hidden) return;
        markOriginalButtons();
    }, SELF_HEAL_INTERVAL);

    function updateTopActionSetting() {
        if (USER_CONFIG.topRightActionsHoverReveal) {
            injectTopActionHoverRevealStyle();
            markOriginalButtons();
            return;
        }
        clearTimeout(scanTimer);
        scanTimer = null;
        currentShareButton = null;
        currentMoreButton = null;
        currentTopActionFrame = null;
        cleanupTopActionHoverReveal();
    }

    function removeOldMirrorButtons() {
        document.getElementById(OLD_MIRROR_ID)?.remove();
        document.querySelector("[data-tm-chatgpt-top-action-mirror-css]")?.remove();
    }

    function cleanupTopActionHoverReveal() {
        document.querySelector("[data-tm-chatgpt-top-action-hover-css]")?.remove();

        document
            .querySelectorAll("[data-tm-chatgpt-hidden-top-action='true']")
            .forEach(element => {
                element.removeAttribute("data-tm-chatgpt-top-action");
                element.removeAttribute("data-tm-chatgpt-hidden-top-action");
            });

        document
            .querySelectorAll("[data-tm-chatgpt-hidden-top-action-frame='true']")
            .forEach(element => {
                element.removeAttribute("data-tm-chatgpt-hidden-top-action-frame");
            });
    }

    function injectTopActionHoverRevealStyle() {
        if (document.querySelector("[data-tm-chatgpt-top-action-hover-css]")) return;

        const style = document.createElement("style");
        style.setAttribute("data-tm-chatgpt-top-action-hover-css", "true");
        style.textContent = `
            [data-tm-chatgpt-hidden-top-action="true"] {
                opacity: 0 !important;
                transition: opacity 120ms ease !important;
            }

            [data-tm-chatgpt-hidden-top-action-frame="true"] {
                opacity: 0 !important;
                visibility: visible !important;
                pointer-events: auto !important;
                background: var(--main-surface-primary, var(--surface-primary, rgba(32, 33, 35, 0.96))) !important;
                background-color: var(--main-surface-primary, var(--surface-primary, rgba(32, 33, 35, 0.96))) !important;
                box-shadow: 0 10px 32px rgba(0, 0, 0, 0.45) !important;
                border-color: transparent !important;
                transition: opacity 120ms ease !important;
            }

            [data-tm-chatgpt-hidden-top-action-frame="true"]:hover,
            [data-tm-chatgpt-hidden-top-action-frame="true"]:focus-within {
                opacity: 1 !important;
                background: var(--main-surface-primary, var(--surface-primary, rgba(32, 33, 35, 0.96))) !important;
                background-color: var(--main-surface-primary, var(--surface-primary, rgba(32, 33, 35, 0.96))) !important;
            }

            [data-tm-chatgpt-hidden-top-action-frame="true"]:hover [data-tm-chatgpt-hidden-top-action="true"],
            [data-tm-chatgpt-hidden-top-action-frame="true"]:focus-within [data-tm-chatgpt-hidden-top-action="true"] {
                opacity: 1 !important;
            }

            /*
             * frame 探测失败时的兜底：
             * 即使没有找到公共父容器，
             * 鼠标移到按钮上也能重新显示，
             * 避免按钮变成“看不见却仍可点击”的幽灵控件。
             */
            [data-tm-chatgpt-hidden-top-action="true"]:hover,
            [data-tm-chatgpt-hidden-top-action="true"]:focus-visible {
                opacity: 1 !important;
            }
        `;
        document.documentElement.appendChild(style);
    }

    function scheduleScan() {
        if (!USER_CONFIG.topRightActionsHoverReveal || scanTimer !== null) return;
        scanTimer = setTimeout(() => {
            scanTimer = null;
            markOriginalButtons();
        }, SCAN_DELAY);
    }

    function shouldScanTopActions(mutationRecords) {
        for (const record of mutationRecords) {
            if (
                record.type === "attributes"
                && record.target?.matches?.(TOP_ACTION_BUTTON_SELECTOR)
                && isInConversationTopRight(record.target)
            ) {
                return true;
            }

            if (
                record.target?.nodeType === Node.ELEMENT_NODE &&
                record.target.closest?.(TOP_ACTION_MUTATION_SELECTOR)
            ) {
                return true;
            }

            if (
                nodesContainTopAction(record.addedNodes) ||
                nodesContainTopAction(record.removedNodes)
            ) {
                return true;
            }
        }

        return false;
    }

    function nodesContainTopAction(nodes) {
        for (const node of nodes) {
            if (node.nodeType !== Node.ELEMENT_NODE) continue;

            if (node.matches?.(TOP_ACTION_MUTATION_SELECTOR)) return true;

            const buttons = node.matches?.(TOP_ACTION_BUTTON_SELECTOR)
                ? [node]
                : Array.from(node.querySelectorAll?.(TOP_ACTION_BUTTON_SELECTOR) || []);

            if (buttons.some(isInConversationTopRight)) return true;
        }

        return false;
    }

    function markOriginalButtons() {
        if (!USER_CONFIG.topRightActionsHoverReveal) return;
        clearStaleMarks();

        let shareButton = getLiveMarkedButton("share");
        let moreButton = getLiveMarkedButton("more");

        if (!shareButton || !moreButton) {
            const candidates = Array.from(document.querySelectorAll(TOP_ACTION_BUTTON_SELECTOR))
                .filter(isInConversationTopRight)
                .filter(isVisibleButton);
            shareButton ||= candidates.find(isShareButton);
            moreButton ||= candidates.find(isMoreButton);
        }

        markButton(shareButton, "share");
        markButton(moreButton, "more");
        markTopActionFrame(shareButton, moreButton);
    }

    function markButton(button, type) {
        if (!button) return;
        const newlyMarked = !button.hasAttribute(HIDDEN_ATTR);
        button.setAttribute(ACTION_ATTR, type);
        button.setAttribute(HIDDEN_ATTR, "true");

        if (type === "share") {
            currentShareButton = button;
        }

        else if (type === "more") {
            currentMoreButton = button;
        }

        if (newlyMarked) {
            console.log(`[ChatGPT Custom UI] 右上角按钮已透明化：${type}`);
        }
    }

    /*
     * 只在“仍然可见、仍在右上角”的情况下才复用之前的标记，
     * 否则返回 null，由 markOriginalButtons 重新查找。
     */
    function getLiveMarkedButton(type) {
        const cachedButton =
            type === "share"
                ? currentShareButton
                : currentMoreButton;

        if (
            cachedButton &&
            document.documentElement.contains(cachedButton) &&
            isLiveButtonMark(cachedButton)
        ) {
            return cachedButton;
        }

        const button = document.querySelector(`[${ACTION_ATTR}="${type}"]`);
        if (!button || !document.documentElement.contains(button)) return null;
        if (!isLiveButtonMark(button)) return null;

        if (type === "share") {
            currentShareButton = button;
        }

        else if (type === "more") {
            currentMoreButton = button;
        }

        return button;
    }

    /*
     * 清理失效的旧标记。
     *
     * 之前标记过的按钮被 React 替换后，
     * 旧节点（通常已隐藏或已不属于当前对话）可能还留在 DOM 里，
     * 会挡住对当前真正按钮的搜索。
     */
    function clearStaleMarks() {
        document
            .querySelectorAll(`[${HIDDEN_ATTR}="true"]`)
            .forEach(element => {
                if (isLiveButtonMark(element)) return;
                if (element === currentShareButton) currentShareButton = null;
                if (element === currentMoreButton) currentMoreButton = null;
                element.removeAttribute(ACTION_ATTR);
                element.removeAttribute(HIDDEN_ATTR);
            });

        document
            .querySelectorAll(`[${FRAME_ATTR}="true"]`)
            .forEach(element => {
                if (isLiveFrameMark(element)) return;
                if (element === currentTopActionFrame) currentTopActionFrame = null;
                element.removeAttribute(FRAME_ATTR);
            });
    }

    function isLiveButtonMark(element) {
        return (
            isVisibleButton(element) &&
            isInConversationTopRight(element)
        );
    }

    function isLiveFrameMark(element) {
        const rect = element.getBoundingClientRect();
        const topThreshold = Math.min(160, Math.max(70, window.innerHeight * 0.15));
        const rightThreshold = Math.min(540, Math.max(220, window.innerWidth * 0.16));

        return (
            rect.top >= 0 &&
            rect.top < topThreshold &&
            rect.right > window.innerWidth - rightThreshold &&
            element.querySelector(`[${HIDDEN_ATTR}="true"]`) !== null
        );
    }

    function isVisibleButton(button) {
        const rect = button.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;

        const style = window.getComputedStyle(button);
        return style.display !== "none" && style.visibility !== "hidden";
    }

    function markTopActionFrame(...buttons) {
        const validButtons = buttons.filter(Boolean);
        if (validButtons.length === 0) return;

        if (
            currentTopActionFrame &&
            isLiveFrameMark(currentTopActionFrame) &&
            validButtons.every(button => currentTopActionFrame.contains(button))
        ) {
            return;
        }

        const frame = findSharedTopRightFrame(validButtons);
        if (!frame) return;

        /*
         * 迁移到新 frame 之前，先摘掉旧 frame 的标记，
         * 避免旧节点残留黑色悬停块。
         */
        if (
            currentTopActionFrame &&
            currentTopActionFrame !== frame
        ) {
            currentTopActionFrame.removeAttribute(FRAME_ATTR);
        }

        frame.setAttribute(FRAME_ATTR, "true");
        currentTopActionFrame = frame;
    }

    function findSharedTopRightFrame(buttons) {
        const ancestors = [];
        let current = buttons[0].parentElement;
        const topThreshold = Math.min(160, Math.max(70, window.innerHeight * 0.15));
        const rightThreshold = Math.min(540, Math.max(220, window.innerWidth * 0.16));

        while (current && current !== document.body) {
            const rect = current.getBoundingClientRect();
            if (rect.top >= 0 && rect.top < topThreshold && rect.right > window.innerWidth - rightThreshold) {
                ancestors.push(current);
            }
            current = current.parentElement;
        }

        return ancestors.find(element => {
            const rect = element.getBoundingClientRect();
            const hasEveryButton = buttons.every(button => element.contains(button));
            return hasEveryButton && rect.width <= 360 && rect.height <= 90;
        }) || null;
    }

    function isInConversationTopRight(button) {
        const rect = button.getBoundingClientRect();
        const topThreshold = Math.min(150, Math.max(60, window.innerHeight * 0.13));
        const rightThreshold = Math.min(500, Math.max(200, window.innerWidth * 0.15));

        return (
            rect.top >= 0 &&
            rect.top < topThreshold &&
            rect.right > window.innerWidth - rightThreshold &&
            rect.left < window.innerWidth
        );
    }

    function getButtonLabels(button) {
        return [
            button.innerText,
            button.getAttribute("aria-label"),
            button.getAttribute("title"),
            button.getAttribute("data-testid")
        ]
            .filter(Boolean)
            .map(value => normalizeText(value));
    }

    function isShareButton(button) {
        const labels = getButtonLabels(button);
        return labels.some(label => [
            "share",
            "share conversation",
            "分享",
            "分享对话",
            "share-button"
        ].includes(label));
    }

    function isMoreButton(button) {
        const labels = getButtonLabels(button);
        return labels.some(label => [
            "more",
            "more options",
            "conversation options",
            "更多",
            "更多选项",
            "菜单",
            "conversation-options"
        ].includes(label));
    }
})();

    /* ==================== 模块 4：鼠标自动隐藏 ==================== */

(function () {
    "use strict";

    /* =========================================================
       鼠标静止自动隐藏
       原脚本 v2.0
       ========================================================= */

    const HIDE_TIMER_RESTART_INTERVAL = 250;

    let hideTimer = null;
    let lastMouseX = null;
    let lastMouseY = null;
    let lastHideTimerRestartAt = 0;

    if (!document.querySelector("[data-tm-chatgpt-cursor-css]")) {
        const style = document.createElement("style");
        style.setAttribute("data-tm-chatgpt-cursor-css", "true");
        style.textContent = `
            html.tm-chatgpt-cursor-hidden,
            html.tm-chatgpt-cursor-hidden * {
                cursor: none !important;
            }
        `;
        document.documentElement.appendChild(style);
    }

    /*
     * 以 documentElement 上的 class 作为唯一状态来源，
     * 避免布尔值与真实 DOM 状态脱钩后永久失效。
     */
    function isCursorHidden() {
        return document.documentElement.classList.contains("tm-chatgpt-cursor-hidden");
    }

    function showCursor() {
        if (!isCursorHidden()) return;
        document.documentElement.classList.remove("tm-chatgpt-cursor-hidden");
    }

    function hideCursor() {
        if (configPanelOpen || !USER_CONFIG.cursorAutoHideEnabled || isCursorHidden()) return;
        document.documentElement.classList.add("tm-chatgpt-cursor-hidden");
    }

    function clearHideTimer() {
        if (hideTimer === null) return;
        clearTimeout(hideTimer);
        hideTimer = null;
    }

    function restartHideTimer(force = false) {
        if (configPanelOpen || !USER_CONFIG.cursorAutoHideEnabled) {
            clearHideTimer();
            return;
        }
        const now = Date.now();
        const restartInterval = Math.min(HIDE_TIMER_RESTART_INTERVAL, USER_CONFIG.cursorHideDelay / 4);

        if (
            !force &&
            hideTimer !== null &&
            now - lastHideTimerRestartAt < restartInterval
        ) {
            return;
        }

        lastHideTimerRestartAt = now;
        clearHideTimer();
        hideTimer = setTimeout(() => {
            hideTimer = null;
            hideCursor();
        }, USER_CONFIG.cursorHideDelay);
    }

    function handlePointerMovement() {
        showCursor();
        restartHideTimer();
    }

    onSharedMouseMove(event => {
        if (configPanelOpen || !USER_CONFIG.cursorAutoHideEnabled) return;
        if (lastMouseX === null || lastMouseY === null) {
            lastMouseX = event.clientX;
            lastMouseY = event.clientY;
            handlePointerMovement();
            return;
        }

        const deltaX = Math.abs(event.clientX - lastMouseX);
        const deltaY = Math.abs(event.clientY - lastMouseY);
        const threshold = USER_CONFIG.cursorMoveThreshold;
        if (!isCursorHidden() && deltaX < threshold && deltaY < threshold) return;

        lastMouseX = event.clientX;
        lastMouseY = event.clientY;
        handlePointerMovement();
    });

    document.addEventListener("mouseleave", () => {
        clearHideTimer();
        showCursor();
        lastMouseX = null;
        lastMouseY = null;
    });

    document.addEventListener("mouseenter", event => {
        lastMouseX = event.clientX;
        lastMouseY = event.clientY;
        showCursor();
        restartHideTimer(true);
    });

    window.addEventListener("focus", () => {
        lastMouseX = null;
        lastMouseY = null;
        showCursor();
        restartHideTimer(true);
    });

    window.addEventListener("blur", () => {
        clearHideTimer();
        showCursor();
        lastMouseX = null;
        lastMouseY = null;
    });

    resumeCursorAutoHide = () => restartHideTimer(true);
    configChangeHandlers.push(changes => {
        if (changes.has("cursorAutoHideEnabled") || changes.has("cursorHideDelay")) {
            showCursor();
            restartHideTimer(true);
        }
    });
    showCursor();
    restartHideTimer(true);
})();
})();
