// Kinetic Lens - Blueprint Engine
// Importing Mermaid if available, or expecting global if UMD
// Since we might use UMD for v9, we check window.mermaid

const svgLayer = document.getElementById('svg-layer'); // Kept for legacy or overlays
const nodesLayer = document.getElementById('nodes-layer');
const mermaidLayer = document.getElementById('mermaid-layer');
const statusText = document.getElementById('status-text');
const mascotOrb = document.getElementById('mascot-orb');
const languageSelect = document.getElementById('language-select');

// State
let currentBlueprint = null;

// Initialize Mermaid
if (window.mermaid) {
    mermaid.initialize({
        startOnLoad: false,
        theme: 'dark',
        securityLevel: 'loose',
        flowchart: { curve: 'basis', htmlLabels: true }
    });
}

// Close Button
document.getElementById('close-btn').addEventListener('click', () => {
    window.parent.postMessage({ type: 'CLOSE_OVERLAY' }, '*');
    try { if (window.frameElement) window.frameElement.remove(); } catch (e) { }
});

// Language Selector
languageSelect.addEventListener('change', (e) => {
    const lang = e.target.value;
    updateStatus(`TRANSLATING TO ${lang.toUpperCase()}...`);
    // Notify Background to Translate
    // We send the *current* blueprint to be translated to avoid re-fetching context if possible, 
    // OR just ask background to re-run Agent C with new Lang.
    // Let's ask background to re-run Agent C.
    window.parent.postMessage({ type: 'TRANSLATE_REQUEST', language: lang }, '*');
});

// Message Listener
window.addEventListener('message', async (event) => {
    const message = event.data;
    if (!message || !message.type) return;

    if (message.type === 'STATUS_UPDATE') {
        updateStatus(message.step);
    } else if (message.type === 'UPDATE_BLUEPRINT') {
        currentBlueprint = message.data;
        await renderBlueprint(message.data);
    } else if (message.type === 'ERROR') {
        updateStatus(`ERROR: ${message.message}`);
        setMascotState('error');
    }
});

function updateStatus(text) {
    statusText.innerText = `>> ${text.toUpperCase()}`;
    setMascotState('active');
}

function setMascotState(state) {
    mascotOrb.style.animation = 'none';
    void mascotOrb.offsetWidth; // trigger reflow

    if (state === 'error') {
        mascotOrb.style.background = 'radial-gradient(circle, #fff, red)';
        mascotOrb.style.boxShadow = '0 0 20px red';
    } else if (state === 'active') {
        mascotOrb.style.background = 'radial-gradient(circle, #fff, var(--primary-cyan))';
        mascotOrb.style.boxShadow = '0 0 20px var(--primary-cyan)';
        mascotOrb.style.animation = 'pulse-idle 0.5s ease-in-out';
    } else {
        mascotOrb.style.background = 'radial-gradient(circle, #fff, var(--primary-cyan))';
        mascotOrb.style.animation = 'pulse-idle 3s infinite ease-in-out';
    }
}

async function renderBlueprint(data) {
    updateStatus('RENDERING DIAGRAM');

    // Clear Layers
    nodesLayer.innerHTML = '';
    svgLayer.innerHTML = '';
    mermaidLayer.innerHTML = '';

    if (!data.nodes) return;

    // Convert Nodes to Mermaid Graph
    // Graph direction: Top-Down (TD) or Left-Right (LR)
    let graphDefinition = 'graph TD\n';

    // Theme details (custom classes)
    graphDefinition += `    classDef core fill:#003,stroke:#00f0ff,stroke-width:2px,color:#fff;\n`;
    graphDefinition += `    classDef normal fill:#0a0f1e,stroke:#0077ff,stroke-width:1px,color:#e0f0ff;\n`;

    data.nodes.forEach(node => {
        // ID sanitization (mermaid is picky)
        const safeId = node.id.replace(/[^a-zA-Z0-9]/g, '_');
        const safeLabel = node.label.replace(/"/g, "'");
        const styleClass = node.type === 'core' ? ':::core' : ':::normal';

        graphDefinition += `    ${safeId}("${safeLabel}")${styleClass}\n`;

        // click interaction
        // Mermaid supports click: click nodeId functionName "tooltip"
        graphDefinition += `    click ${safeId} callNodeClick\n`;

        if (node.parent) {
            const safeParent = node.parent.replace(/[^a-zA-Z0-9]/g, '_');
            graphDefinition += `    ${safeParent} --> ${safeId}\n`;
        }
    });

    // Render logic
    try {
        const { svg } = await mermaid.render('mermaid-svg', graphDefinition);
        mermaidLayer.innerHTML = svg;

        // Post-process SVG for mascot interaction
        setupInteractions();
        updateStatus('BLUEPRINT SECURE');
    } catch (e) {
        console.error('Mermaid Error:', e);
        mermaidLayer.innerHTML = `<div style="color:red">DIAGRAM ERROR: ${e.message}</div>`;
    }
}

// Global function for Mermaid callbacks (must be on window)
window.callNodeClick = (nodeId) => {
    // Find node data
    // nodeId might be sanitized, we need to map back or store map.
    // Simple approach: find via label or just store map
    // Better: We made safeId. let's assume we can't easily map back without a map.
    // BUT we can use the DOM element click listener which is easier with Mermaid's post-render.
};

function setupInteractions() {
    // Attach click listeners to the SVG nodes generated by Mermaid
    const svgNodes = mermaidLayer.querySelectorAll('.node');

    svgNodes.forEach(el => {
        el.style.cursor = 'pointer';
        el.addEventListener('click', (e) => {
            // Get the text content associated
            // Or look up via data-id if we could set it. 
            // Parsing ID from ID attribute of group?
            // Mermaid group id is usually "flowchart-{id}-{index}"

            // Interaction: Mascot points to it
            // Get coordinates
            const rect = el.getBoundingClientRect();
            pointMascotAt(rect.left + rect.width / 2, rect.top + rect.height / 2);

            // Show "Help me understand" or details
            // For now, let's just show details in a toast/popover? 
            // Or expand the node? Expanding SVG is hard. 
            // Let's create a temporary overlay popup near the node.

            // Find data matching this node? Hard without ID map. 
            // fallback: use the text content
            const text = el.textContent.trim();
            const nodeData = currentBlueprint.nodes.find(n => n.label === text);
            if (nodeData && nodeData.details) {
                showTooltip(rect, nodeData.details);
            }
        });
    });
}

function pointMascotAt(x, y) {
    // Move mascot container near the point?
    // Or rotate an arm? 
    // Requirement: "Mascot points to each node".
    // Let's Move the mascot to hover near it.
    const core = document.getElementById('core-container');
    core.style.transition = 'all 0.5s ease';
    // Position safely away (e.g. top right of node)
    core.style.top = (y - 80) + 'px';
    core.style.left = (x + 20) + 'px';
    // Remove 'right' auto
    core.style.right = 'auto';
}

function showTooltip(rect, text) {
    let tooltip = document.getElementById('details-tooltip');
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.id = 'details-tooltip';
        tooltip.style.position = 'absolute';
        tooltip.style.background = 'rgba(0,0,0,0.9)';
        tooltip.style.border = '1px solid var(--primary-cyan)';
        tooltip.style.padding = '10px';
        tooltip.style.maxWidth = '250px';
        tooltip.style.zIndex = '1000';
        tooltip.style.pointerEvents = 'none'; // prevent blocking clicks
        document.body.appendChild(tooltip);
    }

    tooltip.innerHTML = text;
    tooltip.style.top = (rect.bottom + 10) + 'px';
    tooltip.style.left = (rect.left) + 'px';
    tooltip.style.display = 'block';

    // Hide after 5 sec
    setTimeout(() => { tooltip.style.display = 'none'; }, 5000);
}
