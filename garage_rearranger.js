// ==UserScript==
// @name         Nitro Type Garage Rearranger
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Rearrange garage using drag-and-drop simulation 
// @author       Malakai 
// @match        https://www.nitrotype.com/garage
// @grant        GM_notification
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    const CONFIG = {
        enableNotifications: true,
        rearrangeDelay: 500
    };

    let isProcessing = false;
    const domCache = new Map();

    // ================= CORE =================

    async function rearrangeGarage() {
        if (isProcessing) {
            notify('Already processing...');
            return;
        }

        isProcessing = true;

        try {
            const rearrangeBtn = await findRearrangeButton();
            if (!rearrangeBtn) throw new Error('Could not find Rearrange button');

            rearrangeBtn.click();
            await wait(CONFIG.rearrangeDelay);

            const carElements = getCarElements();
            if (carElements.length < 2) throw new Error('Need at least 2 cars');

            const cars = extractCarData(carElements);
            const newOrder = shuffle(cars);

            await reorderCarsOptimized(cars, newOrder);

            const saveBtn = await findSaveButton();
            if (!saveBtn) throw new Error('Could not find Save button');

            saveBtn.click();
            notify('Garage rearranged successfully!');

            await wait(500);
            location.reload();

        } catch (err) {
            notify(err.message);
        } finally {
            isProcessing = false;
        }
    }

    // ================= EXTRACTION =================

    function getCarElements() {
        const spots = document.querySelectorAll('.garage-spot');
        const carElements = [];

        spots.forEach((spot, i) => {
            const vehicle = spot.querySelector('.garage-vehicle');
            const imageDiv = spot.querySelector('.garage-vehichleImage');

            if (vehicle && imageDiv && imageDiv.style.backgroundImage) {
                carElements.push({
                    element: vehicle,
                    spot: spot,
                    index: i,
                    imageDiv: imageDiv
                });
            }
        });

        return carElements;
    }

    function extractCarData(carElements) {
        return carElements.map((car, i) => ({
            element: car.element,
            spot: car.spot,
            index: i,
            id: i
        }));
    }

    function shuffle(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    // ================= REORDER =================

    async function reorderCarsOptimized(currentOrder, newOrder) {
        const positionMap = new Map();
        currentOrder.forEach((c, i) => positionMap.set(c.element, i));

        for (let i = 0; i < newOrder.length; i++) {
            const targetCar = newOrder[i];
            const currentIndex = positionMap.get(targetCar.element);

            if (currentIndex !== i) {
                await dragAndDropFast(
                    targetCar.element,
                    targetCar.spot,
                    currentOrder[i].spot
                );

                const displaced = currentOrder[i];

                positionMap.set(targetCar.element, i);
                positionMap.set(displaced.element, currentIndex);

                [currentOrder[currentIndex], currentOrder[i]] =
                [currentOrder[i], currentOrder[currentIndex]];
            }
        }
    }

    function dragAndDropFast(element, sourceSpot, targetSpot) {
        return new Promise(resolve => {
            const dataTransfer = new DataTransfer();

            ['dragstart','dragover','drop','dragend'].forEach((type, i) => {
                setTimeout(() => {
                    const event = new DragEvent(type, {
                        bubbles: true,
                        cancelable: true,
                        dataTransfer
                    });
                    (type === 'dragover' || type === 'drop'
                        ? targetSpot
                        : element
                    ).dispatchEvent(event);
                }, i * 20);
            });

            setTimeout(resolve, 120);
        });
    }

    // ================= BUTTON INSERTION =================

    async function addInlineButton() {
        const rearrangeBtn = await findRearrangeButton();
        if (!rearrangeBtn) return;

        if (document.getElementById('nt-inline-btn')) return;

        const newBtn = document.createElement('a');
        newBtn.id = 'nt-inline-btn';
        newBtn.className = rearrangeBtn.className;
        newBtn.href = 'javascript:void(0)';
        newBtn.textContent = 'Quick Shuffle';

        newBtn.addEventListener('click', rearrangeGarage);

        const parent = rearrangeBtn.parentElement;
        parent.style.display = 'flex';
        parent.style.gap = '10px';
        parent.style.alignItems = 'center';

        rearrangeBtn.insertAdjacentElement('afterend', newBtn);
    }

    // ================= HELPERS =================

    async function findRearrangeButton() {
        if (domCache.has('rearrange')) return domCache.get('rearrange');

        const btn = [...document.querySelectorAll('a, button')]
            .find(el => el.textContent.toLowerCase().includes('rearrange'));

        if (btn) domCache.set('rearrange', btn);
        return btn;
    }

    async function findSaveButton() {
        return [...document.querySelectorAll('a, button')]
            .find(el => el.textContent.toLowerCase().includes('save'));
    }

    function notify(message) {
        if (!CONFIG.enableNotifications) return;
        GM_notification({
            text: message,
            title: 'Garage Tools',
            timeout: 2000
        });
    }

    function wait(ms) {
        return new Promise(r => setTimeout(r, ms));
    }

    function init() {
        const observer = new MutationObserver(addInlineButton);
        observer.observe(document.body, { childList: true, subtree: true });
        addInlineButton();
    }

    init();

})();
