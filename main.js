var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  SUPABASE_FUNCTIONS_URL: () => SUPABASE_FUNCTIONS_URL,
  default: () => RedsmitePlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian4 = require("obsidian");

// settings.ts
var DEFAULT_SETTINGS = {
  apiToken: "",
  targetFolder: "Redsmite",
  pollInterval: 5,
  clientMappings: []
};

// settings-tab.ts
var import_obsidian = require("obsidian");
var RedsmiteSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Redsmite Sync" });
    new import_obsidian.Setting(containerEl).setName("Token API Redsmite").setDesc(
      "G\xE9n\xE9rez un token depuis Settings > Int\xE9grations > Obsidian dans l'app Redsmite"
    ).addText((text) => {
      const inputEl = text.inputEl;
      inputEl.type = "password";
      inputEl.placeholder = "Collez votre token ici";
      inputEl.value = this.plugin.settings.apiToken;
      inputEl.addEventListener("input", async (e) => {
        this.plugin.settings.apiToken = e.target.value.trim();
        this.plugin.tokenValid = true;
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian.Setting(containerEl).setName("Dossier cible").setDesc(
      "Chemin dans votre vault o\xF9 les CRs seront plac\xE9s (ex: Redsmite ou Clients/CRs)"
    ).addText(
      (text) => text.setPlaceholder("Redsmite").setValue(this.plugin.settings.targetFolder).onChange(async (value) => {
        this.plugin.settings.targetFolder = value.trim();
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Intervalle de polling (minutes)").setDesc("Fr\xE9quence de v\xE9rification des nouveaux CRs (1\u201360 min, d\xE9faut : 5 min)").addSlider(
      (slider) => slider.setLimits(1, 60, 1).setValue(this.plugin.settings.pollInterval).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.pollInterval = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Tester la connexion").setDesc("V\xE9rifie que le token est valide").addButton(
      (btn) => btn.setButtonText("Tester").onClick(async () => {
        btn.setDisabled(true);
        btn.setButtonText("Test en cours...");
        try {
          const response = await (0, import_obsidian.requestUrl)({
            url: `${SUPABASE_FUNCTIONS_URL}/obsidian-pending`,
            method: "GET",
            headers: {
              Authorization: `Bearer ${this.plugin.settings.apiToken}`
            },
            throw: false
          });
          if (response.status === 200) {
            btn.setButtonText("Connexion r\xE9ussie \u2713");
            this.plugin.tokenValid = true;
            this.plugin.startPolling();
          } else {
            btn.setButtonText("Token invalide \u2717");
          }
        } catch (e) {
          btn.setButtonText("Erreur r\xE9seau \u2717");
        } finally {
          btn.setDisabled(false);
        }
      })
    );
    containerEl.createEl("h3", { text: "Mappings clients" });
    containerEl.createEl("p", {
      text: "Le plugin apprend automatiquement le dossier \xE0 utiliser pour chaque client. Apr\xE8s 2 validations identiques, le classement devient automatique.",
      cls: "setting-item-description"
    });
    if (this.plugin.settings.clientMappings.length === 0) {
      containerEl.createEl("p", {
        text: "Aucun mapping m\xE9moris\xE9 pour l'instant.",
        cls: "setting-item-description"
      });
    } else {
      for (const mapping of [...this.plugin.settings.clientMappings]) {
        new import_obsidian.Setting(containerEl).setName(mapping.clientName).setDesc(
          `${mapping.confirmCount >= 2 ? "Auto \u2014 " : ""}${mapping.confirmCount} confirmation(s)`
        ).addText(
          (text) => text.setValue(mapping.folder).setPlaceholder("Chemin dans le vault").onChange(async (value) => {
            mapping.folder = value.trim();
            mapping.confirmCount = 0;
            await this.plugin.saveSettings();
          })
        ).addButton(
          (btn) => btn.setButtonText("Supprimer").setWarning().onClick(async () => {
            const idx = this.plugin.settings.clientMappings.indexOf(mapping);
            if (idx !== -1) {
              this.plugin.settings.clientMappings.splice(idx, 1);
              await this.plugin.saveSettings();
              this.display();
            }
          })
        );
      }
    }
  }
};

// smart-placement-modal.ts
var import_obsidian3 = require("obsidian");

// folder-suggest-modal.ts
var import_obsidian2 = require("obsidian");
var FolderSuggestModal = class extends import_obsidian2.FuzzySuggestModal {
  constructor(app, resolve) {
    super(app);
    this.chosen = false;
    this.resolve = resolve;
    this.setPlaceholder("Rechercher un dossier dans le vault...");
  }
  getItems() {
    return this.app.vault.getAllLoadedFiles().filter((f) => f instanceof import_obsidian2.TFolder).sort((a, b) => a.path.localeCompare(b.path));
  }
  getItemText(folder) {
    return folder.path;
  }
  onChooseItem(folder, _evt) {
    this.chosen = true;
    this.resolve(folder);
  }
  onClose() {
    super.onClose();
    setTimeout(() => {
      if (!this.chosen) {
        this.resolve(null);
      }
    }, 0);
  }
};

// smart-placement-modal.ts
var SmartPlacementModal = class extends import_obsidian3.Modal {
  // Prévient onClose() de résoudre quand [Changer] a été cliqué
  constructor(app, crTitle, clientName, proposedFolder, resolve) {
    super(app);
    this.resolved = false;
    this.handedToFuzzy = false;
    this.crTitle = crTitle;
    this.clientName = clientName;
    this.proposedFolder = proposedFolder;
    this.resolve = resolve;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: "Classement du CR" });
    const infoEl = contentEl.createEl("div", { cls: "redsmite-modal-info" });
    infoEl.createEl("p", { text: `CR : ${this.crTitle}` });
    infoEl.createEl("p", { text: `Client : ${this.clientName}` });
    new import_obsidian3.Setting(contentEl).setName("Dossier propos\xE9").setDesc(this.proposedFolder || "(dossier racine)").addButton(
      (btn) => btn.setButtonText("Valider").setCta().onClick(() => {
        this.resolveWith({ folder: this.proposedFolder, cancelled: false });
        this.close();
      })
    ).addButton(
      (btn) => btn.setButtonText("Changer").onClick(() => {
        btn.setDisabled(true);
        this.handedToFuzzy = true;
        new FolderSuggestModal(this.app, (folder) => {
          if (folder) {
            this.resolveWith({ folder: folder.path, cancelled: false });
          } else {
            this.resolveWith({ folder: this.proposedFolder, cancelled: true });
          }
          this.close();
        }).open();
      })
    );
  }
  onClose() {
    if (!this.handedToFuzzy) {
      this.resolveWith({ folder: this.proposedFolder, cancelled: true });
    }
    this.contentEl.empty();
  }
  resolveWith(result) {
    if (!this.resolved) {
      this.resolved = true;
      this.resolve(result);
    }
  }
};

// main.ts
var SUPABASE_FUNCTIONS_URL = "https://wozneekmwfczjaywiuse.supabase.co/functions/v1";
var RedsmitePlugin = class extends import_obsidian4.Plugin {
  constructor() {
    super(...arguments);
    this.syncIntervalRef = null;
    this.isSyncing = false;
    this.tokenValid = true;
  }
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new RedsmiteSettingTab(this.app, this));
    this.startPolling();
  }
  onunload() {
    this.stopPolling();
  }
  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }
  async saveSettings() {
    await this.saveData(this.settings);
    this.startPolling();
  }
  startPolling() {
    this.stopPolling();
    if (!this.settings.apiToken)
      return;
    const ms = this.settings.pollInterval * 60 * 1e3;
    this.syncIntervalRef = window.setInterval(() => {
      this.pollAndSync();
    }, ms);
    this.pollAndSync();
  }
  stopPolling() {
    if (this.syncIntervalRef !== null) {
      window.clearInterval(this.syncIntervalRef);
      this.syncIntervalRef = null;
    }
  }
  async pollAndSync() {
    if (!this.settings.apiToken || !this.tokenValid || this.isSyncing)
      return;
    this.isSyncing = true;
    try {
      const response = await (0, import_obsidian4.requestUrl)({
        url: `${SUPABASE_FUNCTIONS_URL}/obsidian-pending`,
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.settings.apiToken}`
        },
        throw: false
      });
      if (response.status === 401) {
        this.tokenValid = false;
        this.stopPolling();
        new import_obsidian4.Notice("Token Redsmite invalide \u2014 v\xE9rifiez vos Settings");
        return;
      }
      if (response.status !== 200) {
        console.error(`Redsmite Sync: unexpected status ${response.status}`);
        return;
      }
      const pendingCRs = response.json;
      for (const cr of pendingCRs) {
        await this.syncCr(cr);
      }
    } catch (e) {
      console.error("Redsmite Sync: poll error", e);
    } finally {
      this.isSyncing = false;
    }
  }
  async syncCr(cr) {
    try {
      const { folder: targetFolder, wasAuto } = await this.getTargetFolder(cr);
      const fileName = `CR-${cr.client_name}-${cr.date}.md`;
      const filePath = targetFolder ? `${targetFolder}/${fileName}` : fileName;
      const existing = this.app.vault.getAbstractFileByPath(filePath);
      if (existing) {
        await this.ackCr(cr.id);
        return;
      }
      const mdResponse = await (0, import_obsidian4.requestUrl)({
        url: `${SUPABASE_FUNCTIONS_URL}/obsidian-cr-md/${cr.id}`,
        method: "GET",
        headers: { Authorization: `Bearer ${this.settings.apiToken}` },
        throw: false
      });
      if (mdResponse.status !== 200) {
        console.error(`Redsmite Sync: failed to fetch CR ${cr.id}: ${mdResponse.status}`);
        return;
      }
      const mdContent = mdResponse.text;
      await this.ensureFolder(targetFolder);
      await this.app.vault.create(filePath, mdContent);
      await this.ackCr(cr.id);
      if (wasAuto) {
        new import_obsidian4.Notice(`CR class\xE9 dans ${targetFolder} (automatique)`);
      } else {
        new import_obsidian4.Notice(`CR synced : ${cr.title}`);
      }
    } catch (e) {
      console.error(`Redsmite Sync: error syncing CR ${cr.id}`, e);
    }
  }
  async getTargetFolder(cr) {
    const { client_name: clientName, title: crTitle } = cr;
    const mapping = this.settings.clientMappings.find((m) => m.clientName === clientName);
    if (mapping && mapping.confirmCount >= 2) {
      return { folder: mapping.folder, wasAuto: true };
    }
    const matchedFolder = this.findBestMatchingFolder(clientName);
    const proposedFolder = matchedFolder ? matchedFolder.path : this.settings.targetFolder;
    const result = await new Promise((resolve) => {
      new SmartPlacementModal(this.app, crTitle, clientName, proposedFolder, resolve).open();
    });
    const chosenFolder = result.folder;
    if (!result.cancelled) {
      await this.updateClientMapping(clientName, chosenFolder);
    }
    return { folder: chosenFolder, wasAuto: false };
  }
  findBestMatchingFolder(clientName) {
    const needle = clientName.trim().toLowerCase();
    if (!needle)
      return null;
    const allFolders = this.app.vault.getAllLoadedFiles().filter((f) => f instanceof import_obsidian4.TFolder);
    const matches = allFolders.filter(
      (f) => f.name.toLowerCase().includes(needle)
    );
    if (matches.length === 0)
      return null;
    matches.sort((a, b) => b.path.length - a.path.length);
    return matches[0];
  }
  async updateClientMapping(clientName, folder) {
    const existing = this.settings.clientMappings.find((m) => m.clientName === clientName);
    if (existing) {
      if (existing.folder === folder) {
        existing.confirmCount++;
      } else {
        existing.folder = folder;
        existing.confirmCount = 1;
      }
    } else {
      this.settings.clientMappings.push({ clientName, folder, confirmCount: 1 });
    }
    await this.saveData(this.settings);
  }
  async ackCr(crId) {
    const response = await (0, import_obsidian4.requestUrl)({
      url: `${SUPABASE_FUNCTIONS_URL}/obsidian-ack/${crId}`,
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.settings.apiToken}`,
        "Content-Type": "application/json"
      },
      body: "{}",
      throw: false
    });
    if (response.status !== 200) {
      console.error(`Redsmite Sync: ack failed for CR ${crId}: ${response.status}`);
    }
  }
  async ensureFolder(folderPath) {
    if (!folderPath)
      return;
    const parts = folderPath.split("/").filter(Boolean);
    let current = "";
    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      const existing = this.app.vault.getAbstractFileByPath(current);
      if (!existing) {
        await this.app.vault.createFolder(current);
      }
    }
  }
};
