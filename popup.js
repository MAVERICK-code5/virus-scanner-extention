const statusBox = document.getElementById("statusBox");
const refreshBtn = document.getElementById("refreshBtn");

// Load scan result
function loadStatus() {
    chrome.storage.local.get(["scanResult"], (data) => {

        if (!data.scanResult) {
            statusBox.innerHTML = '<p class="scanning">No recent scans</p>';
            return;
        }

        if (data.scanResult === "safe") {
            statusBox.innerHTML = '<p class="safe">✅ File is SAFE</p>';
        } 
        else if (data.scanResult === "danger") {
            statusBox.innerHTML = '<p class="danger">❌ Malicious file detected</p>';
        } 
        else {
            statusBox.innerHTML = '<p class="scanning">🔍 Scanning...</p>';
        }
    });
}

// Button click
refreshBtn.addEventListener("click", loadStatus);

// Auto load
loadStatus();