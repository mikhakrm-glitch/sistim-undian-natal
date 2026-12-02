/*
 * bridge.js — jalur komunikasi antara Dashboard dan Layar Proyektor.
 *  - Di aplikasi Electron: lewat IPC (window.electronBus dari preload).
 *  - Di browser (demo web): lewat BroadcastChannel antar-tab.
 * Juga menyediakan penyimpanan data (file JSON di Electron, localStorage di web).
 */
(function () {
  'use strict';
  var listeners = [];
  function emit(msg) { listeners.forEach(function (f) { try { f(msg); } catch (e) { console.error(e); } }); }

  var send;
  if (window.electronBus) {
    send = function (msg) { window.electronBus.send(msg); };
    window.electronBus.on(emit);
  } else if ('BroadcastChannel' in window) {
    var ch = new BroadcastChannel('pengundian-natal');
    send = function (msg) { ch.postMessage(msg); };
    ch.onmessage = function (e) { emit(e.data); };
  } else {
    send = function () {};
  }

  var KEY = 'pengundian-natal-data';
  var Store = window.electronStore
    ? {
        load: function () { return window.electronStore.load(); },
        save: function (data) { return window.electronStore.save(data); }
      }
    : {
        load: function () {
          try { return Promise.resolve(JSON.parse(localStorage.getItem(KEY) || 'null')); }
          catch (e) { return Promise.resolve(null); }
        },
        save: function (data) {
          try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* abaikan */ }
          return Promise.resolve(true);
        }
      };

  window.Bus = {
    send: send,
    on: function (f) { listeners.push(f); },
    isElectron: !!window.electronBus
  };
  window.Store = Store;
})();
