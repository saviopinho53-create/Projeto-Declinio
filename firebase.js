// =============================================================================
// FIREBASE MODULE (AUTH + CLOUD FIRESTORE: PROJETO: DECLÍNIO)
// =============================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyByDbb84xMY1EoHzWimbXpOoHxLRxHdIOU",
  authDomain: "declinio-rpg.firebaseapp.com",
  projectId: "declinio-rpg",
  storageBucket: "declinio-rpg.firebasestorage.app",
  messagingSenderId: "227715429031",
  appId: "1:227715429031:web:25d8d1edc8a40a50ec2182"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

const SYSTEM_TAG = "projeto_declinio";

const pendingSaves = new Map();
const pendingCampaignSaves = new Map();
const pendingSettlementSaves = new Map();
let activeUnsubscribe = null;
let activeCampaignUnsubscribe = null;
let activeSettlementUnsubscribe = null;

getRedirectResult(auth).catch((err) => {
  console.error("Redirect auth error:", err);
});

export function initFirebaseAuth({ onUserChange, onStatusChange, onCloudSnapshot, onToast }) {
  const setStatus = (msg) => {
    if (typeof onStatusChange === "function") onStatusChange(msg);
  };

  const notify = (msg) => {
    if (typeof onToast === "function") onToast(msg);
  };

  async function saveSurvivorImmediate(uid, survivorObj) {
    if (!uid || !survivorObj || !survivorObj.id) return;
    try {
      setStatus("↻ Salvando na nuvem...");
      const payload = { ...JSON.parse(JSON.stringify(survivorObj)), systemVersion: SYSTEM_TAG };
      const ref = doc(db, "users", uid, "survivors", survivorObj.id);
      await setDoc(ref, payload);
      setStatus("☁ Sincronizado com a nuvem");
    } catch (err) {
      console.error("Firestore save error:", err);
      setStatus("⚠ Erro ao sincronizar");
    }
  }

  function scheduleCloudSave(uid, survivorObj, delayMs = 950) {
    if (!uid || !survivorObj || !survivorObj.id) return;
    const id = survivorObj.id;
    const snapshotCopy = { ...JSON.parse(JSON.stringify(survivorObj)), systemVersion: SYSTEM_TAG };

    if (pendingSaves.has(id)) {
      clearTimeout(pendingSaves.get(id));
    }

    setStatus("⋯ Alterações pendentes...");
    const timer = setTimeout(() => {
      pendingSaves.delete(id);
      saveSurvivorImmediate(uid, snapshotCopy);
    }, delayMs);

    pendingSaves.set(id, timer);
  }

  async function deleteSurvivorFromCloud(uid, survivorId) {
    if (!uid || !survivorId) return;
    if (pendingSaves.has(survivorId)) {
      clearTimeout(pendingSaves.get(survivorId));
      pendingSaves.delete(survivorId);
    }
    try {
      setStatus("↻ Removendo da nuvem...");
      const ref = doc(db, "users", uid, "survivors", survivorId);
      await setDoc(ref, { id: survivorId, systemVersion: SYSTEM_TAG, _deleted: true, deletedAt: Date.now() });
      setStatus("☁ Sincronizado com a nuvem");
    } catch (err) {
      console.error("Firestore delete error:", err);
      setStatus("⚠ Erro ao remover");
    }
  }

  async function pullAndMergeSurvivors(uid, localLibrary, deletedIds = [], notifyUser = false) {
    if (!uid) return localLibrary;
    try {
      setStatus("↻ Sincronizando...");
      const colRef = collection(db, "users", uid, "survivors");
      const snap = await getDocs(colRef);
      const deletedSet = new Set(deletedIds || []);

      const cloudMap = new Map();
      const tombstonesToWrite = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data || !data.id || data.systemVersion !== SYSTEM_TAG) return;
        if (data._deleted) {
          deletedSet.add(data.id);
        } else if (deletedSet.has(data.id)) {
          tombstonesToWrite.push(data.id);
        } else {
          cloudMap.set(data.id, data);
        }
      });

      (deletedIds || []).forEach((id) => {
        if (id && !tombstonesToWrite.includes(id) && cloudMap.has(id)) {
          cloudMap.delete(id);
          tombstonesToWrite.push(id);
        }
      });
      for (const delId of tombstonesToWrite) {
        await setDoc(doc(db, "users", uid, "survivors", delId), {
          id: delId,
          systemVersion: SYSTEM_TAG,
          _deleted: true,
          deletedAt: Date.now()
        }).catch(() => {});
      }

      const localToUpload = [];
      (localLibrary || []).forEach((localChar) => {
        if (!localChar || !localChar.id || deletedSet.has(localChar.id)) return;
        const tagged = { ...localChar, systemVersion: SYSTEM_TAG };
        const cloudChar = cloudMap.get(localChar.id);
        if (!cloudChar) {
          cloudMap.set(localChar.id, tagged);
          localToUpload.push(tagged);
        } else {
          const localTs = localChar.updatedTimestamp || 0;
          const cloudTs = cloudChar.updatedTimestamp || 0;
          if (localTs > cloudTs) {
            cloudMap.set(localChar.id, tagged);
            localToUpload.push(tagged);
          }
        }
      });

      if (Array.isArray(deletedIds)) {
        deletedIds.length = 0;
        deletedSet.forEach((id) => deletedIds.push(id));
      }

      for (const item of localToUpload) {
        await setDoc(doc(db, "users", uid, "survivors", item.id), JSON.parse(JSON.stringify(item)));
      }

      const merged = Array.from(cloudMap.values()).sort(
        (a, b) => (b.updatedTimestamp || 0) - (a.updatedTimestamp || 0)
      );

      setStatus("☁ Sincronizado com a nuvem");
      if (notifyUser) {
        notify(`Biblioteca sincronizada (${merged.length} sobrevivente(s))!`);
      }
      return merged;
    } catch (err) {
      console.error("Firestore pull error:", err);
      setStatus("⚠ Erro de permissão/rede");
      notify("Erro ao carregar dados do Firestore. Verifique as Regras publicadas.");
      return localLibrary;
    }
  }

  function startRealtimeSync(uid) {
    stopRealtimeSync();
    if (!uid) return;
    const colRef = collection(db, "users", uid, "survivors");
    activeUnsubscribe = onSnapshot(
      colRef,
      (snap) => {
        const docs = [];
        snap.forEach((d) => {
          const data = d.data();
          if (data && data.id && data.systemVersion === SYSTEM_TAG) docs.push(data);
        });
        if (typeof onCloudSnapshot === "function") {
          onCloudSnapshot(docs, snap.metadata.hasPendingWrites);
        }
      },
      (err) => {
        console.error("Firestore realtime listener error:", err);
      }
    );
  }

  function stopRealtimeSync() {
    if (typeof activeUnsubscribe === "function") {
      activeUnsubscribe();
      activeUnsubscribe = null;
    }
  }

  async function saveCampaignImmediate(campaignObj) {
    if (!campaignObj || !campaignObj.code) return false;
    try {
      setStatus("↻ Salvando campanha...");
      const ref = doc(db, "campaigns", campaignObj.code);
      await setDoc(ref, { ...JSON.parse(JSON.stringify(campaignObj)), systemVersion: SYSTEM_TAG });
      setStatus("☁ Campanha sincronizada");
      return true;
    } catch (err) {
      console.error("Campaign save error:", err);
      setStatus("⚠ Erro ao salvar campanha");
      return false;
    }
  }

  function scheduleCampaignSave(campaignObj, delayMs = 600) {
    if (!campaignObj || !campaignObj.code) return;
    const code = campaignObj.code;
    const copy = { ...JSON.parse(JSON.stringify(campaignObj)), systemVersion: SYSTEM_TAG };
    if (pendingCampaignSaves.has(code)) {
      clearTimeout(pendingCampaignSaves.get(code));
    }
    setStatus("⋯ Salvando campanha...");
    const timer = setTimeout(() => {
      pendingCampaignSaves.delete(code);
      saveCampaignImmediate(copy);
    }, delayMs);
    pendingCampaignSaves.set(code, timer);
  }

  async function patchCampaignFields(code, partialObj) {
    if (!code || !partialObj) return false;
    try {
      const ref = doc(db, "campaigns", code);
      await setDoc(ref, { ...JSON.parse(JSON.stringify(partialObj)), systemVersion: SYSTEM_TAG }, { merge: true });
      return true;
    } catch (err) {
      console.error("Campaign patch error:", err);
      return false;
    }
  }

  async function getCampaignByCode(code) {
    if (!code) return null;
    try {
      const cleanCode = String(code).trim().toUpperCase();
      const snap = await getDoc(doc(db, "campaigns", cleanCode));
      if (!snap.exists()) return null;
      const data = snap.data();
      return data;
    } catch (err) {
      console.error("Get campaign error:", err);
      throw err;
    }
  }

  async function registerUserCampaign(uid, campaignMeta) {
    if (!uid || !campaignMeta || !campaignMeta.code) return;
    try {
      await setDoc(doc(db, "users", uid, "campaigns", campaignMeta.code), {
        code: campaignMeta.code,
        name: campaignMeta.name || "Campanha",
        role: campaignMeta.role || "player",
        systemVersion: SYSTEM_TAG,
        joinedAt: Date.now()
      });
    } catch (err) {
      console.error("Register user campaign error:", err);
    }
  }

  async function unregisterUserCampaign(uid, code) {
    if (!uid || !code) return;
    try {
      await deleteDoc(doc(db, "users", uid, "campaigns", code));
    } catch (err) {
      console.error("Unregister user campaign error:", err);
    }
  }

  async function listUserCampaigns(uid) {
    if (!uid) return [];
    try {
      const snap = await getDocs(collection(db, "users", uid, "campaigns"));
      const list = [];
      snap.forEach((d) => {
        const data = d.data();
        if (data && data.code && data.systemVersion === SYSTEM_TAG) list.push(data);
      });
      return list.sort((a, b) => (b.joinedAt || 0) - (a.joinedAt || 0));
    } catch (err) {
      console.error("List user campaigns error:", err);
      return [];
    }
  }

  function subscribeCampaign(code, onUpdate, onError) {
    unsubscribeCampaign();
    if (!code) return;
    const cleanCode = String(code).trim().toUpperCase();
    activeCampaignUnsubscribe = onSnapshot(
      doc(db, "campaigns", cleanCode),
      (snap) => {
        if (snap.exists()) {
          if (typeof onUpdate === "function") onUpdate(snap.data(), snap.metadata.hasPendingWrites);
        } else if (typeof onUpdate === "function") {
          onUpdate(null, false);
        }
      },
      (err) => {
        console.error("Campaign realtime listener error:", err);
        if (typeof onError === "function") onError(err);
      }
    );
  }

  function unsubscribeCampaign() {
    if (typeof activeCampaignUnsubscribe === "function") {
      activeCampaignUnsubscribe();
      activeCampaignUnsubscribe = null;
    }
  }


  // ================= ASSENTAMENTO COMPARTILHADO POR CÓDIGO =================
  function settlementDocId(code) {
    const clean = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!clean) return "";
    return clean.startsWith("BASE_") ? clean : `BASE_${clean}`;
  }

  async function saveSettlementImmediate(settlementObj) {
    if (!settlementObj || !settlementObj.code) return false;
    try {
      setStatus("↻ Salvando assentamento...");
      const docId = settlementDocId(settlementObj.code);
      const ref = doc(db, "campaigns", docId);
      const payload = {
        ...JSON.parse(JSON.stringify(settlementObj)),
        docType: "settlement",
        systemVersion: SYSTEM_TAG,
        updatedAt: Date.now()
      };
      await setDoc(ref, payload);
      setStatus("☁ Assentamento sincronizado");
      return true;
    } catch (err) {
      console.error("Settlement save error:", err);
      setStatus("⚠ Erro ao salvar assentamento");
      return false;
    }
  }

  function scheduleSettlementSave(settlementObj, delayMs = 450) {
    if (!settlementObj || !settlementObj.code) return;
    const docId = settlementDocId(settlementObj.code);
    const copy = {
      ...JSON.parse(JSON.stringify(settlementObj)),
      docType: "settlement",
      systemVersion: SYSTEM_TAG,
      updatedAt: Date.now()
    };
    if (pendingSettlementSaves.has(docId)) {
      clearTimeout(pendingSettlementSaves.get(docId));
    }
    setStatus("⋯ Salvando assentamento...");
    const timer = setTimeout(() => {
      pendingSettlementSaves.delete(docId);
      saveSettlementImmediate(copy);
    }, delayMs);
    pendingSettlementSaves.set(docId, timer);
  }

  async function getSettlementByCode(code) {
    if (!code) return null;
    try {
      const docId = settlementDocId(code);
      const snap = await getDoc(doc(db, "campaigns", docId));
      if (!snap.exists()) return null;
      return snap.data();
    } catch (err) {
      console.error("Get settlement error:", err);
      throw err;
    }
  }

  function subscribeSettlement(code, onUpdate, onError) {
    unsubscribeSettlement();
    if (!code) return;
    const docId = settlementDocId(code);
    activeSettlementUnsubscribe = onSnapshot(
      doc(db, "campaigns", docId),
      (snap) => {
        if (snap.exists()) {
          if (typeof onUpdate === "function") onUpdate(snap.data(), snap.metadata.hasPendingWrites);
        } else if (typeof onUpdate === "function") {
          onUpdate(null, false);
        }
      },
      (err) => {
        console.error("Settlement realtime listener error:", err);
        if (typeof onError === "function") onError(err);
      }
    );
  }

  async function deleteSettlementFromCloud(code) {
    if (!code) return false;
    const docId = settlementDocId(code);
    if (!docId) return false;
    if (pendingSettlementSaves.has(docId)) {
      clearTimeout(pendingSettlementSaves.get(docId));
      pendingSettlementSaves.delete(docId);
    }
    try {
      setStatus("↻ Excluindo assentamento...");
      await deleteDoc(doc(db, "campaigns", docId));
      setStatus("☁ Assentamento excluído");
      return true;
    } catch (err) {
      console.error("Settlement delete error:", err);
      setStatus("⚠ Erro ao excluir assentamento");
      return false;
    }
  }

  function unsubscribeSettlement() {
    if (typeof activeSettlementUnsubscribe === "function") {
      activeSettlementUnsubscribe();
      activeSettlementUnsubscribe = null;
    }
  }

  const cloudAPI = {
    login: async () => {
      try {
        await signInWithPopup(auth, provider);
      } catch (err) {
        if (err.code === "auth/popup-blocked" || err.code === "auth/cancelled-popup-request") {
          await signInWithRedirect(auth, provider);
        } else {
          console.error("Google login error:", err);
          notify("Não foi possível entrar com Google. Verifique se o domínio está autorizado no Firebase.");
        }
      }
    },
    logout: async () => {
      try {
        stopRealtimeSync();
        unsubscribeCampaign();
        unsubscribeSettlement();
        await signOut(auth);
        notify("Você saiu da conta Google. Modo local ativo.");
      } catch (err) {
        console.error("Logout error:", err);
      }
    },
    saveSurvivor: scheduleCloudSave,
    saveSurvivorImmediate,
    deleteSurvivor: deleteSurvivorFromCloud,
    pullAll: pullAndMergeSurvivors,
    startRealtimeSync,
    stopRealtimeSync,
    saveCampaign: scheduleCampaignSave,
    saveCampaignImmediate,
    patchCampaignFields,
    getCampaignByCode,
    registerUserCampaign,
    unregisterUserCampaign,
    listUserCampaigns,
    subscribeCampaign,
    unsubscribeCampaign,
    saveSettlement: scheduleSettlementSave,
    saveSettlementImmediate,
    getSettlementByCode,
    subscribeSettlement,
    unsubscribeSettlement,
    deleteSettlement: deleteSettlementFromCloud
  };

  onAuthStateChanged(auth, async (user) => {
    if (typeof onUserChange === "function") {
      await onUserChange(user, cloudAPI);
    }
  });

  return cloudAPI;
}
