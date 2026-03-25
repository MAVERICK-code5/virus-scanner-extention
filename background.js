const API_KEY = "5c5311a0044f10fa4a88e60b3546ea3851f73f1ecefc452d617ae329b7a81c77";

// 🔔 Test notification when extension loads
showNotification("init", "Tommy Scanner", "Extension Loaded ✅");

// 🎯 Listen for downloads
chrome.downloads.onCreated.addListener((downloadItem) => {
    handleDownload(downloadItem);
});


// 🚀 Main handler
async function handleDownload(downloadItem) {

    const downloadId = downloadItem.id;

    try {
        console.log("Handling download:", downloadItem.url);

        // 🔍 Get latest state
        const items = await chrome.downloads.search({ id: downloadId });

        if (!items || items.length === 0) {
            console.log("Download not found");
            return;
        }

        const state = items[0].state;
        console.log("Current state:", state);

        // ❗ ONLY pause if valid
        if (state === "in_progress") {
            await chrome.downloads.pause(downloadId);
        } else {
            console.log("Cannot pause, state:", state);
            return;
        }

        // 🟡 Set scanning state
        chrome.storage.local.set({ scanResult: "scanning" });
        setBadge("...", "#facc15");

        showNotification("scan", "Tommy Scanner", "🔍 Scanning file...");

        // 🔍 Scan
        const result = await scanURL(downloadItem.url);

        if (result.safe) {

            chrome.storage.local.set({ scanResult: "safe" });
            setBadge("OK", "#22c55e");

            showNotification("safe", "Tommy Scanner", "✅ File is SAFE");

            // ✅ Resume only if still paused
            const updated = await chrome.downloads.search({ id: downloadId });
            if (updated[0].state === "interrupted" || updated[0].paused) {
                await chrome.downloads.resume(downloadId);
            }

        } else {

            chrome.storage.local.set({ scanResult: "danger" });
            setBadge("X", "#ef4444");

            showNotification("danger", "Tommy Scanner", "❌ Malicious file detected!");

            // ❌ Cancel safely
            const updated = await chrome.downloads.search({ id: downloadId });
            if (updated[0].state === "in_progress") {
                await chrome.downloads.cancel(downloadId);
            }
        }

    } catch (err) {
        console.error("Error:", err);

        chrome.storage.local.set({ scanResult: "danger" });
        setBadge("!", "#f97316");

        showNotification("error", "Tommy Scanner", "⚠️ Scan failed");
    }
}


// 🔍 VirusTotal scan (polling)
async function scanURL(url) {

    const submit = await fetch("https://www.virustotal.com/api/v3/urls", {
        method: "POST",
        headers: {
            "x-apikey": API_KEY,
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: "url=" + encodeURIComponent(url)
    });

    const submitData = await submit.json();

    if (!submitData.data || !submitData.data.id) {
        throw new Error("Invalid API response");
    }

    const analysisId = submitData.data.id;

    let status = "queued";
    let reportData;

    while (status === "queued" || status === "running") {

        await new Promise(r => setTimeout(r, 3000));

        const report = await fetch(
            `https://www.virustotal.com/api/v3/analyses/${analysisId}`,
            {
                headers: { "x-apikey": API_KEY }
            }
        );

        reportData = await report.json();

        if (!reportData.data) {
            throw new Error("Report fetch failed");
        }

        status = reportData.data.attributes.status;
    }

    const stats = reportData.data.attributes.stats;

    console.log("VirusTotal stats:", stats);

    return {
        safe: !(stats.malicious > 0 || stats.suspicious > 0)
    };
}


// 🔔 Notification (fixed)
function showNotification(id, title, message) {

    chrome.notifications.create(id, {
        type: "basic",
        iconUrl: chrome.runtime.getURL("icon.png"),
        title: title,
        message: message
    }, () => {
        if (chrome.runtime.lastError) {
            console.error("Notification error:", chrome.runtime.lastError.message);
        } else {
            console.log("Notification shown:", id);
        }
    });
}


// 🎯 Badge (VERY IMPORTANT VISUAL FEEDBACK)
function setBadge(text, color) {
    chrome.action.setBadgeText({ text: text });
    chrome.action.setBadgeBackgroundColor({ color: color });
}