const keys = {};
window.onkeydown = function(e) { keys[e.key.toLowerCase()] = true; };
window.onkeyup = function(e) { keys[e.key.toLowerCase()] = false; };

function executeLunarScript(entity) {
    if (!entity.script || entity.script.trim() === "") return;
    if (!entity.variables) entity.variables = {};

    // --- API DE MOVIMENTAÇÃO ---
    const move = function(x, y) { 
        entity.x = entity.x + (parseFloat(x) || 0); 
        entity.y = entity.y + (parseFloat(y) || 0); 
    };
    const setPos = function(x, y) { 
        if (x !== null && x !== undefined) entity.x = parseFloat(x); 
        if (y !== null && y !== undefined) entity.y = parseFloat(y); 
    };
    const setScale = function(w, h) { 
        if (w !== null && w !== undefined) entity.width = parseFloat(w); 
        if (h !== null && h !== undefined) entity.height = parseFloat(h); 
    };
    const setColor = function(c) { 
        if(c) entity.color = c; 
    };
    const setLayer = function(z) { 
        entity.zIndex = parseInt(z) || 0; 
    };

    // --- API DE INTERFACE E ASSETS ---
    const setText = function(val) { 
        if(entity.renderMode === 'TEXT') entity.textContent = String(val); 
    };
    const setFontSize = function(n) { 
        if(entity.renderMode === 'TEXT') entity.fontSize = parseFloat(n); 
    };
    const setAsset = function(url) { 
        if(entity.assetUrl !== url) { 
            entity.assetUrl = url; 
            entity.img = null; 
        }
    };

    // --- API DE AMBIENTE (CHAMANDO GLOBAIS DA ENGINE) ---
    const setSceneBG = function(color) { window.setSceneBG(color); };
    const setSceneImg = function(url) { window.setSceneImg(url); };

    // --- API DE FÍSICA E CÁLCULOS ---
    const key = function(name) { return keys[name.toLowerCase()] || false; };
    const print = function(msg) { if(typeof addLog === 'function') addLog(entity.name + ": " + msg); };
    const getObj = function(name) { 
        for(let i=0; i < entities.length; i++) {
            if(entities[i].name === name) return entities[i];
        }
        return null;
    };
    
    const getDist = function(targetName) {
        let o = null;
        for(let i=0; i < entities.length; i++) {
            if(entities[i].name === targetName) { o = entities[i]; break; }
        }
        if (!o || o.destroyed) return 9999;
        let dx = (entity.x + entity.width/2) - (o.x + o.width/2);
        let dy = (entity.y + entity.height/2) - (o.y + o.width/2);
        return Math.sqrt(dx * dx + dy * dy);
    };

    const destroy = function(target) {
        if (!target || target === 'self') {
            entity.destroyed = true;
        } else {
            let o = null;
            for(let i=0; i < entities.length; i++) {
                if(entities[i].name === target) { entities[i].destroyed = true; break; }
            }
        }
    };

    const clampScreen = function() {
        if (entity.x < 0) entity.x = 0;
        if (entity.y < 0) entity.y = 0;
        if (entity.x + entity.width > 800) entity.x = 800 - entity.width;
        if (entity.y + entity.height > 450) entity.y = 450 - entity.height;
    };

    const colide = function(targetName) {
        let o = null;
        for(let i=0; i < entities.length; i++) {
            if(entities[i].name === targetName) { o = entities[i]; break; }
        }
        if (!o || o.destroyed || o === entity) return false;
        return (entity.x < o.x + o.width && 
                entity.x + entity.width > o.x && 
                entity.y < o.y + o.height && 
                entity.y + entity.height > o.y);
    };

    const colideGroup = function(groupName) {
        for(let i=0; i < entities.length; i++) {
            let o = entities[i];
            if (o === entity || o.group !== groupName || o.destroyed) continue;
            if (entity.x < o.x + o.width && 
                entity.x + entity.width > o.x && 
                entity.y < o.y + o.height && 
                entity.y + entity.height > o.y) {
                return true;
            }
        }
        return false;
    };

    const spawn = function(name, x, y, group) {
        if(typeof window.spawn === 'function') return window.spawn(name, x, y, group || "default");
    };

    try {
        const scriptFunc = new Function(
            'move','setPos','setScale','setColor','setText','setFontSize',
            'setAsset','setLayer','setSceneBG','setSceneImg','key','getObj',
            'print','colide','colideGroup','spawn','destroy','clampScreen',
            'getDist','Global','self', 
            entity.script
        );
        scriptFunc(
            move, setPos, setScale, setColor, setText, setFontSize, 
            setAsset, setLayer, setSceneBG, setSceneImg, key, getObj, 
            print, colide, colideGroup, spawn, destroy, clampScreen, 
            getDist, window.Global, entity
        );
    } catch (e) {
        if(typeof frameCount !== 'undefined' && frameCount % 120 === 0) {
            console.error("Erro no Script de " + entity.name + ": " + e.message);
        }
    }
}