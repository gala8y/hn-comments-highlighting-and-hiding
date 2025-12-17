const urlParams = new URLSearchParams(window.location.search);
const threadId = urlParams.get('id');
const storageKey = `hn_thread_${threadId}`;

// Listen for mode changes from Background
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === 'setMode') {
        applyBodyClass(msg.mode);
    }
});

function applyBodyClass(mode) {
    document.body.classList.remove('mode-0', 'mode-1', 'mode-2');
    document.body.classList.add(`mode-${mode}`);
    // Optional: Show a tiny toast confirming mode switch
}

// Main Logic
if (threadId) {
    chrome.storage.local.get([storageKey, 'hn_mode'], (result) => {
        const seenIds = new Set(result[storageKey] || []);
        const currentIds = [];
        const currentMode = result.hn_mode || 0;
        
        // 1. Set Initial Mode
        applyBodyClass(currentMode);

        // 2. Parse & Mark Rows (ALWAYS do this, regardless of mode)
        const comments = [];
        const rows = document.querySelectorAll('tr.athing.comtr');

        rows.forEach((row, index) => {
            const id = row.id;
            currentIds.push(id);
            
            const isNew = seenIds.size > 0 && !seenIds.has(id);
            
            // Just add the class. CSS determines if it looks different.
            if (isNew) {
                row.classList.add('hn-new-comment');
            }

            // Build data for "Old Thread" detection
            comments.push({
                element: row,
                depth: row.querySelector('.ind img') ? row.querySelector('.ind img').width : 0,
                isNew: isNew,
                hasNewDescendants: false
            });
        });

        // 3. Identify "Old Threads" (Old items with NO new children)
        // We mark them. CSS determines if they are hidden.
        if (seenIds.size > 0) {
            markOldThreads(comments);
        }

        // 4. Update Storage
        chrome.storage.local.set({ [storageKey]: currentIds });
    });
}

function markOldThreads(comments) {
    // Backwards pass to find parents of new comments
    for (let i = comments.length - 1; i >= 0; i--) {
        const current = comments[i];
        if (current.isNew || current.hasNewDescendants) {
             for (let j = i - 1; j >= 0; j--) {
                 if (comments[j].depth < current.depth) {
                     comments[j].hasNewDescendants = true;
                     break;
                 }
             }
        }
    }

    // Mark safe-to-hide threads
    comments.forEach(comment => {
        if (!comment.isNew && !comment.hasNewDescendants) {
            comment.element.classList.add('hn-old-thread');
        }
    });
}
