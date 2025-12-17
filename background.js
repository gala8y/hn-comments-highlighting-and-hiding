// State Definitions
// 1: Focus (Hide Old), 2: Highlight Only (Show Old)
const ICONS = {
  1: "icon_1.png", // Orange 
  2: "icon_2.png"  // Blue
};

const TITLES = {
  1: "HN Comments Tracker: Show New Only",
  2: "HN Comments Tracker: Show All"
};

async function updateTab(tab) {
  if (!tab.url.includes("news.ycombinator.com")) return;

  // Get current state
  const data = await chrome.storage.local.get(['hn_mode']);
  let currentMode = data.hn_mode;

  // If current is 1, go to 2. If 2 (or 0/undefined), go to 1.
  const nextMode = currentMode === 1 ? 2 : 1;

  // Save and Update
  await chrome.storage.local.set({ hn_mode: nextMode });
  
  // Update UI
  chrome.action.setIcon({ path: ICONS[nextMode] });
  chrome.action.setTitle({ title: TITLES[nextMode] });

  // Send to Content Script
  try {
      await chrome.tabs.sendMessage(tab.id, { action: 'setMode', mode: nextMode });
  } catch (e) {
      // Tab might not be loaded yet
  }
}

// Listen for Icon Click
chrome.action.onClicked.addListener((tab) => {
  updateTab(tab);
});

// Listen for Keyboard Shortcut
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'cycle-mode') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) updateTab(tab);
  }
});

// Initialize on Load (Default to Mode 1)
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ hn_mode: 1 });
});