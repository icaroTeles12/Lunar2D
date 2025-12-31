const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const logContent = document.getElementById('log-content');

let entities = [];
let selectedEntity = null;
let isPlaying = false;
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;
window.Global = {}; 

window.sceneConfig = {
    backgroundColor: "#0a0a12",
    backgroundImage: null,
    bgImgUrl: ""
};

// --- CONTROLES GLOBAIS DE AMBIENTE ---
window.setSceneBG = function(color) {
    window.sceneConfig.backgroundColor = color;
    let input = document.getElementById('bg-color-input');
    if(input) input.value = color;
};

window.setSceneImg = function(url) {
    window.sceneConfig.bgImgUrl = url;
    let input = document.getElementById('bg-image-input');
    if(input) input.value = url;
    if(url && url.trim() !== "") {
        let novaImg = new Image();
        novaImg.src = url;
        window.sceneConfig.backgroundImage = novaImg;
    } else {
        window.sceneConfig.backgroundImage = null;
    }
};

// --- CONFIGURAÇÃO MONACO ---
let editor;
require.config({ paths: { 'vs': 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.36.1/min/vs' }});
require(['vs/editor/editor.main'], function() {
    editor = monaco.editor.create(document.getElementById('monaco-editor-container'), {
        value: "// Nebula System Ready.",
        language: 'javascript',
        theme: 'vs-dark',
        automaticLayout: true,
        fontSize: 14
    });
    editor.onDidChangeModelContent(function() {
        if(selectedEntity) {
            selectedEntity.script = editor.getValue();
        }
    });
});

class GameObject {
    constructor(name, renderMode) {
        this.name = name;
        this.renderMode = renderMode || 'RECT';
        this.x = 375;
        this.y = 200;
        this.width = 50;
        this.height = 50;
        this.color = '#7b1fa2';
        this.group = "default";
        this.script = "move(0, 0);";
        this.zIndex = 0;
        this.destroyed = false;
        
        // Propriedades Específicas
        this.textContent = "TEXT_DATA";
        this.fontSize = 24;
        this.assetUrl = "";
        this.img = null;
    }

    update() {
        if (isPlaying && this.destroyed === false) {
            executeLunarScript(this);
        }
    }

    draw() {
        if (this.destroyed === true) return;
        ctx.save();

        if (this.renderMode === 'RECT') {
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.width, this.height);
        } 
        else if (this.renderMode === 'TEXT') {
            ctx.fillStyle = this.color;
            ctx.font = this.fontSize + "px 'JetBrains Mono', monospace";
            ctx.fillText(this.textContent, this.x, this.y);
            this.height = this.fontSize;
            this.width = ctx.measureText(this.textContent).width;
        } 
        else if (this.renderMode === 'IMAGE' || this.renderMode === 'TILE') {
            if (this.assetUrl !== "" && this.img === null) {
                this.img = new Image();
                this.img.src = this.assetUrl;
            }
            if (this.img !== null && this.img.complete) {
                ctx.drawImage(this.img, this.x, this.y, this.width, this.height);
            } else {
                ctx.strokeStyle = this.color;
                ctx.strokeRect(this.x, this.y, this.width, this.height);
            }
        }

        if (selectedEntity === this) {
            ctx.strokeStyle = '#bb86fc';
            ctx.lineWidth = 2;
            let offsetVisual = 0;
            if(this.renderMode === 'TEXT') offsetVisual = this.height;
            ctx.strokeRect(this.x - 5, this.y - offsetVisual - 5, this.width + 10, this.height + 10);
        }
        ctx.restore();
    }
}

function gameLoop() {
    // Fundo
    ctx.fillStyle = window.sceneConfig.backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (window.sceneConfig.backgroundImage !== null && window.sceneConfig.backgroundImage.complete) {
        ctx.drawImage(window.sceneConfig.backgroundImage, 0, 0, canvas.width, canvas.height);
    }

    // Ordenação de Camadas
    entities.sort(function(a, b) {
        return (a.zIndex || 0) - (b.zIndex || 0);
    });

    // Filtro e Render
    let activeEntities = [];
    for(let i=0; i < entities.length; i++) {
        if(entities[i].destroyed === false) {
            entities[i].update();
            entities[i].draw();
            activeEntities.push(entities[i]);
        }
    }
    entities = activeEntities;
    
    requestAnimationFrame(gameLoop);
}

// --- INTERFACE ---
function updateInspector() {
    const container = document.getElementById('inspector-content');
    if(selectedEntity === null) { container.innerHTML = ""; return; }

    let fields = "";
    if(selectedEntity.renderMode === 'TEXT') {
        fields = '<label>TEXTO</label><input type="text" id="inp-txt" value="'+selectedEntity.textContent+'">' +
                 '<label>FONTE</label><input type="number" id="inp-fnt" value="'+selectedEntity.fontSize+'">';
    } else if(selectedEntity.renderMode === 'IMAGE' || selectedEntity.renderMode === 'TILE') {
        fields = '<label>URL ASSET</label><input type="text" id="inp-ast" value="'+selectedEntity.assetUrl+'">';
    }

    container.innerHTML = `
        <div class="panel-header">PROPERTIES: ${selectedEntity.renderMode}</div>
        <div class="scroll-v" style="padding:10px">
            <label>NOME</label><input type="text" id="inp-name" value="${selectedEntity.name}">
            <label>GRUPO</label><input type="text" id="inp-group" value="${selectedEntity.group}">
            <label>POSIÇÃO X</label><input type="number" id="inp-x" value="${Math.round(selectedEntity.x)}">
            <label>POSIÇÃO Y</label><input type="number" id="inp-y" value="${Math.round(selectedEntity.y)}">
            <label>LARGURA (W)</label><input type="number" id="inp-w" value="${selectedEntity.width}">
            <label>ALTURA (H)</label><input type="number" id="inp-h" value="${selectedEntity.height}">
            <label>Z-INDEX</label><input type="number" id="inp-z" value="${selectedEntity.zIndex}">
            ${fields}
            <label>COR</label><input type="color" id="inp-color" value="${selectedEntity.color}">
            <button class="danger-btn" onclick="deleteEntity(selectedEntity)" style="margin-top:15px">DELETE_ENTITY</button>
        </div>`;

    // Listeners Manuais para evitar simplificação via Object.assign
    document.getElementById('inp-name').oninput = function() { selectedEntity.name = this.value; updateHierarchy(); };
    document.getElementById('inp-group').oninput = function() { selectedEntity.group = this.value; };
    document.getElementById('inp-x').oninput = function() { selectedEntity.x = Number(this.value); };
    document.getElementById('inp-y').oninput = function() { selectedEntity.y = Number(this.value); };
    document.getElementById('inp-w').oninput = function() { selectedEntity.width = Number(this.value); };
    document.getElementById('inp-h').oninput = function() { selectedEntity.height = Number(this.value); };
    document.getElementById('inp-z').oninput = function() { selectedEntity.zIndex = Number(this.value); };
    document.getElementById('inp-color').oninput = function() { selectedEntity.color = this.value; };
    if(document.getElementById('inp-txt')) document.getElementById('inp-txt').oninput = function() { selectedEntity.textContent = this.value; };
    if(document.getElementById('inp-fnt')) document.getElementById('inp-fnt').oninput = function() { selectedEntity.fontSize = Number(this.value); };
    if(document.getElementById('inp-ast')) document.getElementById('inp-ast').oninput = function() { selectedEntity.assetUrl = this.value; selectedEntity.img = null; };
}

window.spawn = function(name, x, y, group) {
    let obj = new GameObject(name + "_" + entities.length, 'RECT');
    obj.x = x; 
    obj.y = y; 
    obj.group = group || "default";
    entities.push(obj); 
    updateHierarchy(); 
    return obj;
};

function createEntity(mode) {
    let novo = new GameObject("UNIT_" + entities.length, mode);
    entities.push(novo);
    updateHierarchy();
    selectEntity(entities.length - 1);
    closeModal();
}

function selectEntity(index) {
    selectedEntity = entities[index];
    if(editor) editor.setValue(selectedEntity.script);
    updateInspector(); 
    updateHierarchy();
}

function updateHierarchy() {
    let html = "";
    for(let i=0; i < entities.length; i++) {
        let activeClass = (selectedEntity === entities[i]) ? "active" : "";
        html += '<div class="obj-item '+activeClass+'" onclick="selectEntity('+i+')">'+entities[i].name+'</div>';
    }
    document.getElementById('object-list').innerHTML = html;
}

function deleteEntity(e) { e.destroyed = true; selectedEntity = null; updateHierarchy(); updateInspector(); }
function togglePlay() { isPlaying = !isPlaying; document.getElementById('play-btn').innerText = isPlaying ? "HALT" : "RUN"; }
function updateEnv() { window.setSceneBG(document.getElementById('bg-color-input').value); window.setSceneImg(document.getElementById('bg-image-input').value); }
function clearScene() { if(confirm("Apagar tudo?")) { entities = []; updateHierarchy(); updateInspector(); } }
function openModal() { document.getElementById('creation-modal').style.display = 'flex'; }
function closeModal() { document.getElementById('creation-modal').style.display = 'none'; }
function clearLog() { logContent.innerHTML = ""; }
function addLog(m) { 
    let d = document.createElement('div'); 
    d.innerText = ">> " + m; 
    logContent.appendChild(d); 
    logContent.scrollTop = logContent.scrollHeight; 
}
function switchTab(t) {
    let tabs = document.querySelectorAll('.tab-content');
    let btns = document.querySelectorAll('.tab-btn');
    for(let i=0; i<tabs.length; i++) tabs[i].classList.remove('active');
    for(let i=0; i<btns.length; i++) btns[i].classList.remove('active');
    document.getElementById('tab-'+t).classList.add('active');
    document.getElementById('btn-tab-'+t).classList.add('active');
}

// MOUSE
canvas.onmousedown = function(e) {
    let rect = canvas.getBoundingClientRect();
    let mx = (e.clientX - rect.left) * (800 / rect.width);
    let my = (e.clientY - rect.top) * (450 / rect.height);
    for(let i=entities.length-1; i>=0; i--) {
        let en = entities[i];
        let offset = (en.renderMode === 'TEXT') ? en.height : 0;
        if(mx >= en.x && mx <= en.x + en.width && my >= en.y - offset && my <= en.y + (en.renderMode==='TEXT'?0:en.height)) {
            selectEntity(i);
            isDragging = true;
            dragOffsetX = mx - en.x;
            dragOffsetY = my - en.y;
            return;
        }
    }
};
window.onmousemove = function(e) {
    if(isDragging && selectedEntity) {
        let rect = canvas.getBoundingClientRect();
        selectedEntity.x = ((e.clientX - rect.left) * (800 / rect.width)) - dragOffsetX;
        selectedEntity.y = ((e.clientY - rect.top) * (450 / rect.height)) - dragOffsetY;
        updateInspector();
    }
};
window.onmouseup = function() { isDragging = false; };

gameLoop();