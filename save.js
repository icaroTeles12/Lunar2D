// save.js - Sistema de Dados sem Simplificações

const SaveSystem = {
    generateJSON: function() {
        let projectData = {
            PROJECT_SETTINGS: {
                backgroundColor: window.sceneConfig.backgroundColor,
                backgroundImage: window.sceneConfig.bgImgUrl
            },
            ENTITIES: {}
        };

        for(let i=0; i < entities.length; i++) {
            let ent = entities[i];
            let entityKey = ent.renderMode + "_DYNAMIC: " + ent.name + ", ID_" + i;
            
            projectData.ENTITIES[entityKey] = {
                transform: {
                    x: ent.x,
                    y: ent.y,
                    width: ent.width,
                    height: ent.height,
                    zIndex: ent.zIndex
                },
                appearance: {
                    color: ent.color,
                    group: ent.group,
                    textContent: ent.textContent,
                    fontSize: ent.fontSize,
                    assetUrl: ent.assetUrl
                },
                logic: {
                    script: ent.script
                }
            };
        }
        return JSON.stringify(projectData, null, 2);
    },

    saveToFile: function() {
        let data = this.generateJSON();
        let blob = new Blob([data], { type: 'application/json' });
        let url = URL.createObjectURL(blob);
        let link = document.createElement('a');
        link.href = url;
        link.download = "nebula_project_" + Date.now() + ".json";
        link.click();
        addLog("SYSTEM: Projeto serializado e baixado com sucesso.");
    },

    loadFromFile: function(jsonString) {
        try {
            let data = JSON.parse(jsonString);
            
            // Reset Total
            entities = [];
            
            // Restaurar Ambiente
            if(data.PROJECT_SETTINGS) {
                window.setSceneBG(data.PROJECT_SETTINGS.backgroundColor || "#0a0a12");
                window.setSceneImg(data.PROJECT_SETTINGS.backgroundImage || "");
            }

            // Reconstrução de Entidades por Loop Manual
            let entityData = data.ENTITIES;
            for (let key in entityData) {
                let item = entityData[key];
                let type = key.split('_')[0]; 
                let name = key.split(': ')[1].split(',')[0];

                let newObj = new GameObject(name, type);
                
                // Transform
                newObj.x = item.transform.x;
                newObj.y = item.transform.y;
                newObj.width = item.transform.width;
                newObj.height = item.transform.height;
                newObj.zIndex = item.transform.zIndex;

                // Appearance
                newObj.color = item.appearance.color;
                newObj.group = item.appearance.group;
                newObj.textContent = item.appearance.textContent;
                newObj.fontSize = item.appearance.fontSize;
                newObj.assetUrl = item.appearance.assetUrl;

                // Logic
                newObj.script = item.logic.script;
                
                entities.push(newObj);
            }

            updateHierarchy();
            if(selectedEntity) updateInspector();
            addLog("SYSTEM: Dados JSON restaurados com sucesso.");
        } catch (e) {
            console.error(e);
            addLog("ERROR: Falha ao ler JSON: " + e.message);
        }
    }
};