// ==UserScript==
// @name         NitroType LocalStorage Data Viewer
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  View all persist:nt data from localStorage
// @author       Malkai
// @match        https://www.nitrotype.com/*
// @grant        GM_addStyle
// @grant        GM_notification
// ==/UserScript==

(function() {
    'use strict';

    // Add custom styles
    GM_addStyle(`
        .nt-data-viewer {
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 99999;
            background: white;
            border: 2px solid #333;
            border-radius: 8px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            width: 500px;
            max-height: 80vh;
            overflow: hidden;
            font-family: monospace;
            font-size: 12px;
        }

        .nt-data-header {
            background: #333;
            color: white;
            padding: 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            cursor: move;
            user-select: none;
        }

        .nt-data-title {
            font-weight: bold;
            font-size: 14px;
        }

        .nt-data-close {
            background: #ff4444;
            color: white;
            border: none;
            border-radius: 4px;
            width: 24px;
            height: 24px;
            cursor: pointer;
            font-weight: bold;
        }

        .nt-data-content {
            padding: 10px;
            max-height: calc(80vh - 60px);
            overflow-y: auto;
            background: #f5f5f5;
        }

        .nt-data-section {
            margin-bottom: 15px;
            background: white;
            border: 1px solid #ddd;
            border-radius: 4px;
            overflow: hidden;
        }

        .nt-data-section-header {
            background: #e9e9e9;
            padding: 8px 10px;
            font-weight: bold;
            border-bottom: 1px solid #ddd;
            cursor: pointer;
            user-select: none;
        }

        .nt-data-section-content {
            padding: 10px;
            display: none;
        }

        .nt-data-section.expanded .nt-data-section-content {
            display: block;
        }

        .nt-data-item {
            margin-bottom: 5px;
            padding-left: 10px;
            border-left: 3px solid #4A90E2;
        }

        .nt-data-key {
            color: #333;
            font-weight: bold;
        }

        .nt-data-value {
            color: #666;
            word-break: break-all;
        }

        .nt-data-null {
            color: #999;
            font-style: italic;
        }

        .nt-data-bool {
            color: #00a854;
        }

        .nt-data-number {
            color: #1890ff;
        }

        .nt-data-string {
            color: #d4380d;
        }

        .nt-copy-btn {
            background: #4A90E2;
            color: white;
            border: none;
            border-radius: 4px;
            padding: 5px 10px;
            margin: 5px;
            cursor: pointer;
            font-size: 11px;
        }

        .nt-copy-btn:hover {
            background: #357ae8;
        }

        .nt-data-search {
            width: 100%;
            padding: 8px;
            margin-bottom: 10px;
            border: 1px solid #ddd;
            border-radius: 4px;
            box-sizing: border-box;
        }

            background-color: yellow;
        }
    `);

    function createViewer() {
        const viewer = document.createElement('div');
        viewer.className = 'nt-data-viewer';
        viewer.id = 'ntDataViewer';

        const header = document.createElement('div');
        header.className = 'nt-data-header';

        const title = document.createElement('div');
        title.className = 'nt-data-title';
        title.textContent = 'NitroType LocalStorage Data';

        const closeBtn = document.createElement('button');
        closeBtn.className = 'nt-data-close';
        closeBtn.textContent = '×';
        closeBtn.title = 'Close';
        closeBtn.onclick = () => viewer.remove();

        header.appendChild(title);
        header.appendChild(closeBtn);

        const content = document.createElement('div');
        content.className = 'nt-data-content';

        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'nt-data-search';
        searchInput.placeholder = 'Search keys and values...';

        const sections = [];

        const ntKeys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.includes('nt') || key.includes('nitro') || key.includes('NT')) {
                ntKeys.push(key);
            }
        }

        if (ntKeys.length > 0) {
            sections.push(createSection('All NitroType Keys', displayKeys(ntKeys)));
        }

        const persistData = localStorage.getItem('persist:nt');
        if (persistData) {
            sections.push(createSection('persist:nt Data', displayPersistData(persistData)));
        }

        sections.push(createSection('Other Data', displayOtherData()));

        content.appendChild(searchInput);
        sections.forEach(section => content.appendChild(section));

        viewer.appendChild(header);
        viewer.appendChild(content);

        makeDraggable(viewer, header);

        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            sections.forEach(section => {
                highlightSearch(section, searchTerm);
            });
        });

        const copyAllBtn = document.createElement('button');
        copyAllBtn.className = 'nt-copy-btn';
        copyAllBtn.textContent = '📋 Copy All JSON';
        copyAllBtn.onclick = copyAllData;
        content.insertBefore(copyAllBtn, content.firstChild);

        document.body.appendChild(viewer);
    }

    function createSection(title, content) {
        const section = document.createElement('div');
        section.className = 'nt-data-section';

        const header = document.createElement('div');
        header.className = 'nt-data-section-header';
        header.textContent = title;
        header.onclick = () => section.classList.toggle('expanded');

        section.appendChild(header);
        section.appendChild(content);

        if (title === 'persist:nt Data') {
            section.classList.add('expanded');
        }

        return section;
    }

    function displayKeys(keys) {
        const content = document.createElement('div');
        content.className = 'nt-data-section-content';

        keys.forEach(key => {
            const item = document.createElement('div');
            item.className = 'nt-data-item';

            const keySpan = document.createElement('span');
            keySpan.className = 'nt-data-key';
            keySpan.textContent = key + ': ';

            const value = localStorage.getItem(key);
            const valueSpan = document.createElement('span');

            if (value === null) {
                valueSpan.className = 'nt-data-value nt-data-null';
                valueSpan.textContent = 'null';
            } else {
                valueSpan.className = 'nt-data-value';
                valueSpan.textContent = typeof value + ` (${value.length} chars)`;

                const copyBtn = document.createElement('button');
                copyBtn.className = 'nt-copy-btn';
                copyBtn.textContent = '📋';
                copyBtn.title = 'Copy this value';
                copyBtn.style.marginLeft = '10px';
                copyBtn.onclick = () => copyToClipboard(value);

                item.appendChild(copyBtn);
            }

            item.appendChild(keySpan);
            item.appendChild(valueSpan);
            content.appendChild(item);
        });

        return content;
    }

    function displayPersistData(persistData) {
        const content = document.createElement('div');
        content.className = 'nt-data-section-content';

        try {
            const parsed = JSON.parse(persistData);

            Object.keys(parsed).forEach(key => {
                const item = document.createElement('div');
                item.className = 'nt-data-item';

                const keySpan = document.createElement('span');
                keySpan.className = 'nt-data-key';
                keySpan.textContent = key + ': ';

                const value = parsed[key];
                const valueSpan = document.createElement('span');

                if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
                    try {
                        const parsedValue = JSON.parse(value);
                        valueSpan.className = 'nt-data-value';
                        valueSpan.textContent = typeof parsedValue + ` (${JSON.stringify(parsedValue).length} chars)`;

                        // Add expandable sub-section
                        const subContent = createSubSection(key, parsedValue);
                        item.appendChild(subContent);
                    } catch {
                        valueSpan.className = 'nt-data-value nt-data-string';
                        valueSpan.textContent = typeof value + ` (${value.length} chars)`;
                    }
                } else {
                    valueSpan.className = getValueClass(value);
                    valueSpan.textContent = typeof value + ' = ' + String(value);
                }

                // Add copy button
                const copyBtn = document.createElement('button');
                copyBtn.className = 'nt-copy-btn';
                copyBtn.textContent = '📋';
                copyBtn.title = 'Copy this value';
                copyBtn.style.marginLeft = '10px';
                copyBtn.onclick = () => copyToClipboard(value);

                item.appendChild(keySpan);
                item.appendChild(valueSpan);
                item.appendChild(copyBtn);
                content.appendChild(item);
            });

        } catch (error) {
            const errorItem = document.createElement('div');
            errorItem.className = 'nt-data-item';
            errorItem.innerHTML = `<span class="nt-data-key">Error:</span> <span class="nt-data-value">${error.message}</span>`;
            content.appendChild(errorItem);
        }

        return content;
    }

    function createSubSection(key, data) {
        const subSection = document.createElement('div');
        subSection.className = 'nt-data-section';
        subSection.style.marginLeft = '20px';
        subSection.style.marginTop = '5px';

        const subHeader = document.createElement('div');
        subHeader.className = 'nt-data-section-header';
        subHeader.textContent = `Expand ${key} details`;
        subHeader.onclick = () => subSection.classList.toggle('expanded');

        const subContent = document.createElement('div');
        subContent.className = 'nt-data-section-content';

        if (typeof data === 'object' && data !== null) {
            displayObject(data, subContent);
        } else {
            const valueSpan = document.createElement('span');
            valueSpan.className = getValueClass(data);
            valueSpan.textContent = String(data);
            subContent.appendChild(valueSpan);
        }

        subSection.appendChild(subHeader);
        subSection.appendChild(subContent);

        return subSection;
    }

    function displayObject(obj, container, depth = 0) {
        if (depth > 3) return;

        Object.keys(obj).forEach(subKey => {
            const item = document.createElement('div');
            item.className = 'nt-data-item';
            item.style.marginLeft = (depth * 10) + 'px';

            const keySpan = document.createElement('span');
            keySpan.className = 'nt-data-key';
            keySpan.textContent = subKey + ': ';

            const value = obj[subKey];
            const valueSpan = document.createElement('span');

            if (typeof value === 'object' && value !== null) {
                valueSpan.className = 'nt-data-value';
                valueSpan.textContent = Array.isArray(value) ? `Array[${value.length}]` : 'Object';

                const expandBtn = document.createElement('button');
                expandBtn.className = 'nt-copy-btn';
                expandBtn.textContent = '🔽';
                expandBtn.title = 'Expand';
                expandBtn.style.marginLeft = '5px';

                const nestedContainer = document.createElement('div');
                nestedContainer.style.display = 'none';

                expandBtn.onclick = () => {
                    if (nestedContainer.style.display === 'none') {
                        nestedContainer.style.display = 'block';
                        expandBtn.textContent = '🔼';
                        if (nestedContainer.children.length === 0) {
                            displayObject(value, nestedContainer, depth + 1);
                        }
                    } else {
                        nestedContainer.style.display = 'none';
                        expandBtn.textContent = '🔽';
                    }
                };

                item.appendChild(keySpan);
                item.appendChild(valueSpan);
                item.appendChild(expandBtn);
                container.appendChild(item);
                container.appendChild(nestedContainer);
            } else {
                valueSpan.className = getValueClass(value);
                valueSpan.textContent = String(value);

                item.appendChild(keySpan);
                item.appendChild(valueSpan);
                container.appendChild(item);
            }
        });
    }

    function displayOtherData() {
        const content = document.createElement('div');
        content.className = 'nt-data-section-content';

        const stats = document.createElement('div');
        stats.className = 'nt-data-item';
        stats.innerHTML = `
            <span class="nt-data-key">Total localStorage items:</span> <span class="nt-data-number">${localStorage.length}</span><br>
            <span class="nt-data-key">Total size:</span> <span class="nt-data-number">${calculateTotalSize()} KB</span>
        `;
        content.appendChild(stats);

        const dumpBtn = document.createElement('button');
        dumpBtn.className = 'nt-copy-btn';
        dumpBtn.textContent = '🗑️ Clear All NT Data';
        dumpBtn.title = 'WARNING: This will remove all NitroType data from localStorage!';
        dumpBtn.onclick = clearNTData;
        dumpBtn.style.backgroundColor = '#ff4444';
        content.appendChild(dumpBtn);

        return content;
    }

    function getValueClass(value) {
        if (value === null || value === undefined) return 'nt-data-value nt-data-null';
        if (typeof value === 'boolean') return 'nt-data-value nt-data-bool';
        if (typeof value === 'number') return 'nt-data-value nt-data-number';
        if (typeof value === 'string') return 'nt-data-value nt-data-string';
        return 'nt-data-value';
    }

    function calculateTotalSize() {
        let total = 0;
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            const value = localStorage.getItem(key);
            total += (key.length + value.length) * 2; // UTF-16 characters
        }
        return (total / 1024).toFixed(2);
    }

    function highlightSearch(section, searchTerm) {
        if (!searchTerm) {
            section.querySelectorAll('.nt-data-highlight').forEach(el => {
                el.classList.remove('nt-data-highlight');
            });
            return;
        }

        const content = section.querySelector('.nt-data-section-content');
        if (!content) return;

        content.querySelectorAll('.nt-data-highlight').forEach(el => {
            el.classList.remove('nt-data-highlight');
        });

        const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
        let node;
        while (node = walker.nextNode()) {
            if (node.textContent.toLowerCase().includes(searchTerm)) {
                const span = document.createElement('span');
                span.className = 'nt-data-highlight';
                span.textContent = node.textContent;
                node.parentNode.replaceChild(span, node);
            }
        }
    }

    function copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            GM_notification({
                text: 'Copied to clipboard!',
                title: 'NitroType Data Viewer',
                timeout: 2000
            });
        });
    }

    function copyAllData() {
        const allData = {};

        // Get all localStorage data
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            try {
                const value = localStorage.getItem(key);
                allData[key] = value;
            } catch (e) {
                allData[key] = `Error reading: ${e.message}`;
            }
        }

        copyToClipboard(JSON.stringify(allData, null, 2));
    }

    function clearNTData() {
        if (confirm('WARNING: This will remove ALL NitroType data from localStorage!\n\nThis includes:\n- Login session\n- Settings\n- Progress\n- Everything!\n\nAre you sure?')) {
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key.includes('nt') || key.includes('nitro') || key.includes('NT')) {
                    keysToRemove.push(key);
                }
            }

            keysToRemove.forEach(key => localStorage.removeItem(key));

            GM_notification({
                text: `Removed ${keysToRemove.length} items from localStorage. Page will reload.`,
                title: 'NitroType Data Viewer',
                timeout: 3000
            });

            setTimeout(() => location.reload(), 1000);
        }
    }

    function makeDraggable(element, handle) {
        let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;

        handle.onmousedown = dragMouseDown;

        function dragMouseDown(e) {
            e.preventDefault();
            pos3 = e.clientX;
            pos4 = e.clientY;
            document.onmouseup = closeDragElement;
            document.onmousemove = elementDrag;
        }

        function elementDrag(e) {
            e.preventDefault();
            pos1 = pos3 - e.clientX;
            pos2 = pos4 - e.clientY;
            pos3 = e.clientX;
            pos4 = e.clientY;
            element.style.top = (element.offsetTop - pos2) + "px";
            element.style.left = (element.offsetLeft - pos1) + "px";
        }

        function closeDragElement() {
            document.onmouseup = null;
            document.onmousemove = null;
        }
    }

    // Add a button to open the viewer
    function addOpenButton() {
        const openBtn = document.createElement('button');
        openBtn.textContent = '📊 NT Data';
        openBtn.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 99998;
            background: #4A90E2;
            color: white;
            border: none;
            border-radius: 50%;
            width: 50px;
            height: 50px;
            font-size: 20px;
            cursor: pointer;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        `;
        openBtn.onclick = createViewer;
        openBtn.title = 'Open NitroType Data Viewer';

        document.body.appendChild(openBtn);
    }

    // Initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addOpenButton);
    } else {
        setTimeout(addOpenButton, 1000);
    }

})();
