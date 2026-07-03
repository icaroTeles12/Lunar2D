/**
 * LUNAR 2D API // NEBULA SYSTEM v1.5
 */

const keys = {};
window.onkeydown = function(e) { keys[e.key.toLowerCase()] = true; };
window.onkeyup = function(e) { keys[e.key.toLowerCase()] = false; };

function executeLunarScript(entity) {
    if (!entity.script || entity.script.trim() === "") return;
    if (!entity.variables) entity.variables = {};

    // --- API DE MOVIMENTAÇÃO ---
    const move = (x, y) => { entity.x += (parseFloat(x) || 0); entity.y += (parseFloat(y) || 0); };
    const setPos = (x, y) => { if (x !== null) entity.x = parseFloat(x); if (y !== null) entity.y = parseFloat(y); };
    const setScale = (w, h) => { if (w !== null) entity.width = parseFloat(w); if (h !== null) entity.height = parseFloat(h); };
    const setColor = (c) => { if(c) entity.color = c; };
    const setLayer = (z) => { entity.zIndex = parseInt(z) || 0; };

    // --- API DE INTERFACE E ASSETS ---
    const setText = (val) => { if(entity.renderMode === 'TEXT') entity.textContent = String(val); };
    const setFontSize = (n) => { if(entity.renderMode === 'TEXT') entity.fontSize = parseFloat(n); };
    const setAsset = (url) => { if(entity.assetUrl !== url) { entity.assetUrl = url; entity.img = null; }};

    // --- API DE AMBIENTE ---
    const setSceneBG = (color) => { window.setSceneBG(color); };
    const setSceneImg = (url) => { window.setSceneImg(url); };

    // --- API DE FÍSICA E CÁLCULOS ---
    const key = (name) => keys[name.toLowerCase()] || false;
    const print = (msg) => { if(typeof addLog === 'function') addLog(entity.name + ": " + msg); };
    const getObj = (name) => entities.find(e => e.name === name) || null;
    const destroy = (target) => { 
        if (!target || target === 'self') entity.destroyed = true; 
        else { let o = entities.find(e => e.name === target); if (o) o.destroyed = true; }
    };
    const clampScreen = () => {
        if (entity.x < 0) entity.x = 0; if (entity.y < 0) entity.y = 0;
        if (entity.x + entity.width > 800) entity.x = 800 - entity.width;
        if (entity.y + entity.height > 450) entity.y = 450 - entity.height;
    };
    const colide = (t) => { let o = entities.find(e=>e.name===t); return (o && !o.destroyed && o!==entity && entity.x < o.x + o.width && entity.x + entity.width > o.x && entity.y < o.y + o.height && entity.y + entity.height > o.y); };
    const colideGroup = (g) => entities.some(o => o!==entity && o.group===g && !o.destroyed && entity.x < o.x + o.width && entity.x + entity.width > o.x && entity.y < o.y + o.height && entity.y + entity.height > o.y);
    const spawn = (n, x, y, g) => (typeof window.spawn === 'function') ? window.spawn(n, x, y, g || "default") : null;
    const getDist = (t) => { let o = entities.find(e=>e.name===t); if(!o||o.destroyed) return 9999; return Math.hypot((entity.x+entity.width/2)-(o.x+o.width/2), (entity.y+entity.height/2)-(o.y+o.height/2)); };

    // --- 10 NOVAS FUNÇÕES ---
    const setAngle = (deg) => { entity.angle = deg * (Math.PI / 180); }; // Rotação
    const setGlobal = (k, v) => { window.Global[k] = v; }; // Salvar global
    const getGlobal = (k) => window.Global[k]; // Ler global
    const follow = (t, s) => { let o = entities.find(e=>e.name===t); if(o && !o.destroyed) { let dx=(o.x-entity.x), dy=(o.y-entity.y), d=Math.hypot(dx,dy); if(d>5){ entity.x+=(dx/d)*s; entity.y+=(dy/d)*s; } } };
    const wait = (s, cb) => setTimeout(cb, s * 1000); // Timer
    const rand = (min, max) => Math.floor(Math.random() * (max - min + 1) + min); // Random
    const setAlpha = (a) => { entity.alpha = Math.max(0, Math.min(1, a)); }; // Transparência
    const getMouseX = () => window.mouseX || 0; // Mouse Pos X
    const getMouseY = () => window.mouseY || 0; // Mouse Pos Y
    const shake = (force) => { entity.x += (Math.random()-0.5)*force; entity.y += (Math.random()-0.5)*force; }; // Efeito de tremor

    try {
        const scriptFunc = new Function(
            'move','setPos','setScale','setColor','setText','setFontSize','setAsset','setLayer','setSceneBG','setSceneImg','key','getObj','print','colide','colideGroup','spawn','destroy','clampScreen','getDist',
            'setAngle','setGlobal','getGlobal','follow','wait','rand','setAlpha','getMouseX','getMouseY','shake',
            'Global','self', 
            entity.script
        );
        scriptFunc(
            move, setPos, setScale, setColor, setText, setFontSize, setAsset, setLayer, setSceneBG, setSceneImg, key, getObj, print, colide, colideGroup, spawn, destroy, clampScreen, getDist,
            setAngle, setGlobal, getGlobal, follow, wait, rand, setAlpha, getMouseX, getMouseY, shake,
            window.Global, entity
        );
    } catch (e) {
        console.warn("Script Error [" + entity.name + "]: " + e.message);
    }
}
