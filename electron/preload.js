/* الجسر الآمن بين الصفحة والتطبيق: الصفحة تقدر تبعت إشعار وتغيّر "التشغيل مع ويندوز" وبس */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hasanaDesktop', {
  notify: (title, body) => ipcRenderer.send('hasana:notify', String(title), String(body)),
  getAutoStart: () => ipcRenderer.invoke('hasana:getAutoStart'),
  setAutoStart: (v) => ipcRenderer.invoke('hasana:setAutoStart', !!v),
});
