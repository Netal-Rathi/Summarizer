// Kinetic Lens - Data Extractor helper

export function extractPageContent() {
    const hostname = window.location.hostname;

    // 1. YouTube Video
    if (hostname.includes('youtube.com') && window.location.pathname.startsWith('/watch')) {
        return extractYouTubeInfo();
    }

    // 2. PDF (Chrome PDF Viewer)
    if (document.querySelector('embed[type="application/pdf"]')) {
        return "PDF Content Extraction is limited in this version. Please select text manually.";
    }

    // 3. Generic Article / Page
    return extractArticleText();
}

function extractYouTubeInfo() {
    const title = document.querySelector('h1.ytd-video-primary-info-renderer')?.innerText || document.title;
    const description = document.querySelector('#description-inline-expander')?.innerText || "No description.";
    // Note: Full transcript extraction requires more complex DOM interaction or API. 
    // For now, we use metadata to seed the agent.
    return `[VIDEO CONTEXT]\nTitle: ${title}\nDescription: ${description}\n\n(Note: Full video transcript access requires additional permissions/API)`;
}

function extractArticleText() {
    // Simple Heuristic: text in p, h1, h2, h3, li
    const relevantTags = ['p', 'h1', 'h2', 'h3', 'h4', 'li', 'article', 'section'];
    let textContent = '';

    // Try to find the main article container first
    const article = document.querySelector('article') || document.querySelector('main') || document.body;

    const walkers = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while (node = walkers.nextNode()) {
        const parent = node.parentNode;
        if (relevantTags.includes(parent.tagName.toLowerCase()) && isVisible(parent)) {
            textContent += node.nodeValue.trim() + ' ';
        }
    }

    // Fallback if empty
    if (textContent.length < 100) return document.body.innerText;

    return textContent.substring(0, 15000); // Limit context window
}

function isVisible(elem) {
    return !!(elem.offsetWidth || elem.offsetHeight || elem.getClientRects().length);
}
