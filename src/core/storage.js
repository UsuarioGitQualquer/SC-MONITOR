function sendStorageRequest(type, payload, onSuccess, onError) {
  let attempt = 0;
  const maxAttempts = 3;

  const send = () => {
    try {
      let completed = false;
      const timeoutId = setTimeout(() => {
        if (completed) return;
        completed = true;
        if (attempt < maxAttempts - 1) {
          attempt += 1;
          setTimeout(send, attempt * 100);
        } else {
          onError(new Error("O canal de comunicação com o armazenamento não respondeu."));
        }
      }, 5000);
      chrome.runtime.sendMessage({ type, ...payload }, (response) => {
        if (completed) return;
        completed = true;
        clearTimeout(timeoutId);
        const runtimeError = chrome.runtime.lastError;
        if (runtimeError) {
          const message = String(runtimeError.message || "");
          const transient = /message channel closed|asynchronous response|listener indicated/i.test(message);
          if (transient && attempt < maxAttempts - 1) {
            attempt += 1;
            setTimeout(send, attempt * 100);
            return;
          }
          onError(new Error(message));
          return;
        }
        if (!response?.ok) {
          onError(new Error(response?.error || "Falha ao acessar o armazenamento."));
          return;
        }
        onSuccess(response);
      });
    } catch (error) {
      onError(error);
    }
  };

  send();
}

function getFromLocalStorage(keys) {
  const result = {};
  const requestedKeys =
    keys === null
      ? Object.keys(localStorage)
      : Array.isArray(keys)
        ? keys
        : [keys];

  requestedKeys.forEach((key) => {
    if (!key) return;
    const value = localStorage.getItem(key);
    if (value === null) return;
    try {
      result[key] = JSON.parse(value);
    } catch {
      result[key] = value;
    }
  });
  return result;
}

export const safeStorage = {
  get(keys, cb) {
    const done = (value, error = null) => {
      if (error) console.error("[SC Monitor] Falha ao ler armazenamento:", error);
      cb?.(value || {}, { ok: !error, error });
    };
    try {
      if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
        sendStorageRequest(
          "SCM_STORAGE_GET",
          { keys: keys ?? null },
          (response) => done(response.data),
          (error) => done({}, error),
        );
      } else if (typeof chrome !== "undefined" && chrome.storage?.local) {
        chrome.storage.local.get(keys, (result) => {
          const error = chrome.runtime?.lastError;
          done(result, error ? new Error(error.message) : null);
        });
      } else {
        done(getFromLocalStorage(keys));
      }
    } catch (error) {
      done({}, error);
    }
  },

  set(values, cb) {
    const done = (error = null) => {
      if (error) console.error("[SC Monitor] Falha ao gravar armazenamento:", error);
      cb?.({ ok: !error, error });
    };
    try {
      if (!values || typeof values !== "object" || Array.isArray(values)) {
        done(new TypeError("Os dados para gravação devem ser um objeto."));
        return;
      }
      if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
        sendStorageRequest(
          "SCM_STORAGE_SET",
          { values },
          () => done(),
          done,
        );
      } else if (typeof chrome !== "undefined" && chrome.storage?.local) {
        chrome.storage.local.set(values, () => {
          const error = chrome.runtime?.lastError;
          done(error ? new Error(error.message) : null);
        });
      } else {
        Object.entries(values).forEach(([key, value]) => {
          if (key) localStorage.setItem(key, JSON.stringify(value));
        });
        done();
      }
    } catch (error) {
      done(error);
    }
  },

  remove(keys, cb) {
    const done = (error = null) => {
      if (error) console.error("[SC Monitor] Falha ao remover armazenamento:", error);
      cb?.({ ok: !error, error });
    };
    try {
      if (!keys) {
        done();
        return;
      }
      if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
        sendStorageRequest(
          "SCM_STORAGE_REMOVE",
          { keys },
          () => done(),
          done,
        );
      } else if (typeof chrome !== "undefined" && chrome.storage?.local) {
        chrome.storage.local.remove(keys, () => {
          const error = chrome.runtime?.lastError;
          done(error ? new Error(error.message) : null);
        });
      } else {
        (Array.isArray(keys) ? keys : [keys]).forEach((key) => {
          if (key) localStorage.removeItem(key);
        });
        done();
      }
    } catch (error) {
      done(error);
    }
  },
};
