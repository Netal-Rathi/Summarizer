import { AGENT_A_PROMPT, AGENT_B_PROMPT, AGENT_C_PROMPT, TRANSLATE_PROMPT } from './prompts.js';

// TODO: User must provide this
const GEMINI_API_KEY = 'AIzaSyBpu3U23Qmv4cVFMQJ0Kt-_ei42TF34fUU';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${GEMINI_API_KEY}`;

console.log('Kinetic Lens Background Service Worker (Module) Loaded');

async function callGemini(contents) {
    try {
        const response = await fetch(GEMINI_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: contents
            })
        });
        const data = await response.json();

        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            console.error('Gemini API Missing Content:', data);
            throw new Error('Invalid API Response');
        }

        // Return the FULL parts array to preserve thought_signature
        return data.candidates[0].content.parts;
    } catch (error) {
        console.error('Gemini API Error:', error);
        throw error;
    }
}

chrome.action.onClicked.addListener((tab) => {
    if (tab.id) {
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content/content.js']
        });
    }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'ANALYZE_CONTENT') {
        // Default to Technical lens for now, or could pass in payload
        runMultiAgentLoop(message.payload, sender.tab.id, 'Technical');
        sendResponse({ status: 'processing_started' });
    } else if (message.type === 'TRANSLATE_REQUEST') {
        // Find existing blueprint context? 
        // For simplicity, we just assume we might need to rely on what the UI might not send full context.
        // BUT the UI doesn't send the full blueprint back. It sends {type, language}.
        // Wait, 'runMultiAgentLoop' doesn't store state.
        // To translate properly we need the JSON.
        // Let's assume the UI sends the JSON? 
        // Actually, in overlay.js I wrote: window.parent.postMessage({ type: 'TRANSLATE_REQUEST', language: lang }, '*');
        // AND overlay.js has 'currentBlueprint'. I should send it!
        // CORRECTION: I need to update overlay.js to send 'blueprint: currentBlueprint' in the payload.
        // Assuming I fix overlay.js, here is the handler:

        if (message.blueprint) {
            runTranslation(message.blueprint, message.language, sender.tab.id);
        } else {
            // If we don't have it, we sadly can't translate without re-running everything or storing history.
            // Let's add specific handling.
            console.warn("Translation requested but no blueprint provided.");
        }
    }
    return true;
});

async function runMultiAgentLoop(content, tabId, lens = 'Technical') {
    let history = [];

    try {
        console.log('Phase 1: Agent A (Generator)...');
        chrome.tabs.sendMessage(tabId, { type: 'STATUS_UPDATE', step: `Generating (${lens})...` });

        // Push User Turn 1 with Lens
        history.push({ role: 'user', parts: [{ text: AGENT_A_PROMPT(content, lens) }] });

        const partsA = await callGemini(history);
        history.push({ role: 'model', parts: partsA });

        console.log('Phase 2: Agent B (Verifier)...');
        chrome.tabs.sendMessage(tabId, { type: 'STATUS_UPDATE', step: 'Verifying...' });
        history.push({ role: 'user', parts: [{ text: AGENT_B_PROMPT }] });

        const partsB = await callGemini(history);
        history.push({ role: 'model', parts: partsB });

        console.log('Phase 3: Agent C (Refiner)...');
        chrome.tabs.sendMessage(tabId, { type: 'STATUS_UPDATE', step: 'Refining...' });
        history.push({ role: 'user', parts: [{ text: AGENT_C_PROMPT }] });

        const partsC = await callGemini(history);
        const textPart = partsC.find(p => p.text).text;

        const jsonStr = textPart.replace(/```json|```/g, '').trim();
        const blueprintData = JSON.parse(jsonStr);

        console.log('Blueprint Ready:', blueprintData);
        chrome.tabs.sendMessage(tabId, { type: 'UPDATE_BLUEPRINT', data: blueprintData });

    } catch (e) {
        console.error('Loop Failed:', e);
        chrome.tabs.sendMessage(tabId, { type: 'ERROR', message: e.message });
    }
}

async function runTranslation(blueprint, targetLang, tabId) {
    try {
        chrome.tabs.sendMessage(tabId, { type: 'STATUS_UPDATE', step: `Translating to ${targetLang}...` });

        const prompt = TRANSLATE_PROMPT(JSON.stringify(blueprint), targetLang);
        const parts = await callGemini([{ role: 'user', parts: [{ text: prompt }] }]);
        const textPart = parts.find(p => p.text).text;

        const jsonStr = textPart.replace(/```json|```/g, '').trim();
        const translatedData = JSON.parse(jsonStr);

        chrome.tabs.sendMessage(tabId, { type: 'UPDATE_BLUEPRINT', data: translatedData });

    } catch (e) {
        console.error('Translation Failed:', e);
        chrome.tabs.sendMessage(tabId, { type: 'ERROR', message: "Translation Failed" });
    }
}
