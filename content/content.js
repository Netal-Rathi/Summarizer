// Kinetic Lens - Content Script
// To use ES modules in content scripts, we need dynamic import or script injection.
// For Simplicity in Manifest V3 without a bundler, we will use dynamic import in the injected script.

(async () => {
    const src = chrome.runtime.getURL('content/extractor.js');
    const { extractPageContent } = await import(src);

    console.log('Kinetic Lens Content Script Injected');

    // Check if overlay already exists
    if (!document.getElementById('kinetic-lens-overlay')) {
        // Notify background to start processing
        const content = extractPageContent();
        console.log('Content extracted length:', content.length);

        chrome.runtime.sendMessage({ type: 'ANALYZE_CONTENT', payload: content });

        // Create Overlay (Iframe or Shadow DOM)
        const iframe = document.createElement('iframe');
        iframe.id = 'kinetic-lens-overlay';
        iframe.style.position = 'fixed';
        iframe.style.top = '0';
        iframe.style.left = '0';
        iframe.style.width = '100vw';
        iframe.style.height = '100vh';
        iframe.style.zIndex = '2147483647'; // Max Z-index
        iframe.style.border = 'none';
        iframe.style.background = 'transparent';
        iframe.allow = "microphone"; // For potential audio features
        iframe.src = chrome.runtime.getURL('ui/overlay.html');

        document.body.appendChild(iframe);
    }
})();

// Listen for messages from Background and forward to Overlay Iframe
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const iframe = document.getElementById('kinetic-lens-overlay');
    if (iframe && iframe.contentWindow) {
        // Forward to iframe
        iframe.contentWindow.postMessage(message, '*');
    }
});

// Listen for messages from Overlay Iframe (Lens change, Translation request, Close)
window.addEventListener('message', (event) => {
    if (!event.data) return;

    if (event.data.type === 'CLOSE_OVERLAY') {
        const iframe = document.getElementById('kinetic-lens-overlay');
        if (iframe) iframe.remove();
    }
    else if (event.data.type === 'CHANGE_LENS') {
        const lens = event.data.lens;
        // Re-extract content (it might have changed, or just use same)
        // Ideally we cache it, but extraction is cheap.
        // We need to re-import extractor? It was dynamic. 
        // Let's re-run the extraction logic if we can access 'extractPageContent'.
        // But 'extractPageContent' was imported in the scope of the async IIFE on load.
        // We can't access it here easily unless we put it in global or re-import.
        // Quick fix: Trigger the analysis again by sending message to background, 
        // BUT we need content.

        // We will reload the extraction module or just assume we can't context switch without reloading page?
        // No, that's bad UX.
        // Let's Import again (it returns the same module instance usually).
        (async () => {
            const src = chrome.runtime.getURL('content/extractor.js');
            const { extractPageContent } = await import(src);
            const content = extractPageContent();
            // Send with Lens
            chrome.runtime.sendMessage({ type: 'ANALYZE_CONTENT', payload: content, lens: lens });
        })();
    }
    else if (event.data.type === 'TRANSLATE_REQUEST') {
        // Forward to background
        chrome.runtime.sendMessage(event.data);
    }
});
