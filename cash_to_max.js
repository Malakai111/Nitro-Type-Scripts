// ==UserScript==
// @name        Nitrotype Cash To Max
// @match       https://www.nitrotype.com/garage*
// @grant       none
// @author      daymare + Malakai
// ==/UserScript==

(function() {

    function addDisplay() {
        const cashEl = document.querySelector(".profile-invCount.as-nitro-cash--prefix");
        if (!cashEl) return;

        const maxCash = 4294967295;
        const currentCash = parseInt(cashEl.textContent.replace(/[^0-9]/g, ""));
        const diff = maxCash - currentCash;

        if (document.getElementById("nt-cash-left")) return;

        const newDiv = document.createElement("div");
        newDiv.id = "nt-cash-left";
        newDiv.style.fontSize = "14px";
        newDiv.style.color = "#00ff8a";
        newDiv.textContent = "Left to max: $" + diff.toLocaleString();

        cashEl.parentNode.insertBefore(newDiv, cashEl.nextSibling);
    }

    const observer = new MutationObserver(addDisplay);
    observer.observe(document.body, { childList: true, subtree: true });

    addDisplay();
})();
