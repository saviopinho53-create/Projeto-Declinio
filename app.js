// =============================================================================
// PROJETO: DECLÍNIO — APLICAÇÃO PRINCIPAL (ES MODULE)
// =============================================================================
import {
  DICE_STEPS,
  ATTRIBUTES,
  ATTRIBUTE_ARRAY,
  SKILLS_DATA,
  ARQUETIPOS,
  POSITIVE_TRAITS,
  NEGATIVE_TRAITS,
  ALL_TRAITS,
  CONDITIONS_DATA,
  SEVERE_INJURIES_TABLE,
  LOCK_DURABILITIES,
  HACKING_LEVELS,
  CATALOG_ITEMS,
  NPC_RELATION_STAGES,
  SETTLEMENT_SIZES,
  SETTLEMENT_LOCATIONS,
  SETTLEMENT_IMPROVEMENTS,
  SETTLEMENT_EVENTS,
  ROAD_EVENTS,
  APOCALYPSE_STYLES,
  THREAT_CHASSIS,
  THREAT_PROFILES,
  THREAT_TRAITS,
  BESTIARY_PRESETS,
  WEAPON_RANGES,
  WEAPON_PROPERTIES,
  VEHICLES_DATA,
  GM_WEATHER_EVENTS,
  GM_DANGER_SIGNS,
  GM_LOCATIONS,
  GM_QUICK_NPCS,
  FACTIONS_PRESETS,
  PREGEN_SURVIVORS
} from './data.js';
import { initFirebaseAuth } from './firebase.js';

const STORAGE_KEYS = {
  LIBRARY: 'projeto_declinio_library_v1',
  DELETED: 'projeto_declinio_deleted_v1',
  ACTIVE_ID: 'projeto_declinio_active_id_v1',
  MASTER: 'projeto_declinio_master_v1'
};

// =============================================================================
// ESTADO GLOBAL
// =============================================================================
let library = [];
let deletedIds = [];
let activeId = null;
let currentUser = null;
let cloudAPI = null;

let activeCampaignCode = null;
let activeCampaignData = null;

let masterState = {
  apocalypseStyle: 'tlou',
  settlement: {
    name: 'Abrigo Esperança',
    size: 'abrigo',
    location: 'urbano',
    pop: 8,
    sec: 3,
    moral: 3,
    sup: 6,
    mat: 4,
    fuel: 2,
    improvements: []
  },
  npcs: [],
  threats: []
};

let creatorDraft = null;
let creatorStep = 1;
let rollHistory = [];
let invFilter = 'all';
let attrFocus = 'all';

// =============================================================================
// UTILITÁRIOS DE DADOS & REGRAS
// =============================================================================
function uid() {
  return 'pd_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

function rollDie(sides) {
  return Math.floor(Math.random() * sides) + 1;
}

function dieSides(dieStr) {
  return parseInt(String(dieStr).replace('d', ''), 10) || 4;
}

function shiftDie(dieStr, delta) {
  const idx = DICE_STEPS.indexOf(dieStr);
  const baseIdx = idx === -1 ? 0 : idx;
  const nextIdx = Math.max(0, Math.min(DICE_STEPS.length - 1, baseIdx + delta));
  return DICE_STEPS[nextIdx];
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  const color =
    type === 'error'
      ? 'pd-panel badge-danger'
      : type === 'warn'
      ? 'pd-panel badge-warn'
      : 'pd-panel badge-ok';
  el.className = `px-3.5 py-2.5 rounded border text-xs font-medium shadow-xl transition-opacity duration-300 ${color}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

function createDefaultSurvivor(overrides = {}) {
  const firstArch = Object.values(ARQUETIPOS)[0];
  const skills = {};
  SKILLS_DATA.forEach((s) => {
    skills[s.id] = 'd4';
  });
  Object.entries(firstArch.skills).forEach(([k, v]) => {
    skills[k] = v;
  });

  return {
    id: uid(),
    name: 'Novo Sobrevivente',
    player: '',
    archetype: firstArch.id,
    attributes: {
      fisico: 'd6',
      destreza: 'd8',
      acuidade: 'd10',
      intelecto: 'd6',
      espirito: 'd4'
    },
    skills,
    traits: [], // IDs de traços de criação (máx 4)
    traitChoices: { habilidoso: 'mecanica', especialista_marcial: 'laminas' },
    narrativeTraits: [], // { id, name, desc }
    condition: 0,
    panic: 0,
    dyingRounds: 0,
    activeConditions: [],
    severeInjuries: [],
    evoPoints: 0,
    turn: {
      actions: [true, true, true],
      reaction: true,
      attacks: 0
    },
    inventory: [
      {
        uid: uid(),
        catalogId: 'faca',
        name: 'Faca',
        category: 'Arma Branca',
        slots: 1,
        dmgBonus: 1,
        drawCost: 1,
        attackCost: 1,
        attr: 'fisico',
        skill: 'laminas',
        prop: 'Leve, Cortante/Perfurante, Arremesso (Curto)',
        equipped: true,
        calib: 0,
        qty: 1
      },
      {
        uid: uid(),
        catalogId: 'lanterna',
        name: 'Lanterna Tática',
        category: 'Equipamento',
        slots: 1,
        prop: 'Ilumina cone 15m por 12h com 1 pilha',
        equipped: false,
        qty: 1
      }
    ],
    subsystems: {
      balanceDice: 2,
      balanceLosses: 0,
      lockAttempts: 0,
      stealthCoords: 0,
      hackLevel: 1,
      hackKeys: []
    },
    notes: '',
    updatedTimestamp: Date.now(),
    ...overrides
  };
}

function getActiveSurvivor() {
  if (!Array.isArray(library) || library.length === 0) {
    activeId = null;
    return null;
  }
  let char = library.find((c) => c.id === activeId);
  if (!char) {
    char = library[0];
    activeId = char.id;
  }
  return char;
}

const TECHNICAL_SKILLS = ['mecanica', 'carpintaria', 'metalurgia', 'eletrica', 'armeiro', 'costura'];
const COMBAT_SKILLS = ['laminas', 'contundentes', 'lancas_hastes', 'briga', 'arremesso', 'armas_curtas', 'armas_longas', 'arquearia'];

function hasTrait(char, traitId) {
  return Array.isArray(char?.traits) && char.traits.includes(traitId);
}

function getTraitSkillStepBonus(char, skillId) {
  if (!char || !skillId) return 0;
  let bonus = 0;
  const choices = char.traitChoices || {};
  if (hasTrait(char, 'habilidoso') && choices.habilidoso === skillId) bonus += 1;
  if (hasTrait(char, 'especialista_marcial') && choices.especialista_marcial === skillId) bonus += 1;
  if (hasTrait(char, 'sombra_silenciosa') && skillId === 'furtividade') bonus += 1;
  if (hasTrait(char, 'dedos_ageis') && (skillId === 'gazuas' || skillId === 'prestidigitacao')) bonus += 1;
  if (hasTrait(char, 'olho_aguia') && skillId === 'percepcao') bonus += 1;
  if (hasTrait(char, 'desajeitado') && (skillId === 'furtividade' || skillId === 'acrobacia')) bonus -= 1;
  if (hasTrait(char, 'desastrado_maquinas') && (skillId === 'mecanica' || skillId === 'eletrica' || skillId === 'tecnologia')) bonus -= 1;
  if (hasTrait(char, 'assustado') && skillId === 'resiliencia') bonus -= 1;
  return bonus;
}

function getMaxCondition(char) {
  const base = hasTrait(char, 'corpo_debilitado') ? 8 : 10;
  const mod = Number(char.conditionMaxMod || 0);
  return Math.max(1, Math.min(12, base + mod));
}

function getMaxPanic(char) {
  const base = hasTrait(char, 'mente_atormentada') ? 6 : 8;
  const mod = Number(char.panicMaxMod || 0);
  return Math.max(1, Math.min(10, base + mod));
}

function getThresholds(char) {
  let menor = 1;
  let moderado = 4;
  let severo = 7;

  (char.inventory || []).forEach((item) => {
    if (item.equipped && item.category === 'Proteção') {
      const b = Number(item.thresholdBonus || 0);
      const sExtra = Number(item.severoExtra || 0);
      menor += b;
      moderado += b;
      severo += b + sExtra;
    }
  });

  if (hasTrait(char, 'pele_dura')) {
    menor += 1;
    moderado += 1;
    severo += 1;
  }
  if (hasTrait(char, 'pele_fina')) {
    menor = Math.max(0, menor - 1);
    moderado = Math.max(1, moderado - 1);
    severo = Math.max(2, severo - 1);
  }
  if ((char.severeInjuries || []).some((inj) => inj.roll === 4)) {
    menor = Math.max(0, menor - 1);
    moderado = Math.max(1, moderado - 1);
    severo = Math.max(2, severo - 1);
  }

  return [menor, moderado, severo];
}

function getGuard(char) {
  let guard = 7;
  if (hasTrait(char, 'reflexos_felinos')) guard += 1;
  if (hasTrait(char, 'alvo_facil')) guard -= 1;
  (char.inventory || []).forEach((item) => {
    if (item.equipped && item.category === 'Proteção') {
      guard += Number(item.guardBonus || 0);
    }
  });
  if ((char.activeConditions || []).includes('desprevenido')) guard -= 2;
  if ((char.activeConditions || []).includes('hipotermia')) guard -= 1;
  return Math.max(1, guard);
}

function getMovement(char) {
  let meters = 6;
  if (hasTrait(char, 'atletico')) meters += 1.5;
  if (hasTrait(char, 'lento')) meters = Math.max(1.5, meters - 1.5);

  const halved =
    (char.activeConditions || []).includes('exausto') ||
    (char.activeConditions || []).includes('hipotermia') ||
    (char.severeInjuries || []).some((inj) => inj.roll === 3);

  if (halved) meters = Math.max(1.5, Math.round((meters / 2) * 10) / 10);
  const squares = Math.round((meters / 1.5) * 10) / 10;
  return `${String(meters).replace('.', ',')}m (${squares}q)`;
}

function getSlotStats(char) {
  let maxSlots = 20;
  if (char.archetype === 'sobrevivencialista') maxSlots += 2;
  if (hasTrait(char, 'mochileiro_nato')) maxSlots += 4;
  if (hasTrait(char, 'desorganizado')) maxSlots -= 2;

  const inv = char.inventory || [];
  if (inv.some((i) => i.catalogId === 'mochila_tatica')) maxSlots += 2;

  let hasColdre = inv.some((i) => i.catalogId === 'coldre');
  let hasBandoleira = inv.some((i) => i.catalogId === 'bandoleira');

  let used = 0;
  inv.forEach((item) => {
    const qty = Number(item.qty ?? 1);
    let itemSlots = Number(item.slots ?? 1) * qty;
    if (hasColdre && item.equipped && (item.category === 'Arma Branca' || item.category === 'Arma à Distância') && (item.prop || '').includes('Leve') && item.slots <= 1) {
      itemSlots = 0;
      hasColdre = false;
    } else if (hasBandoleira && item.equipped && (item.prop || '').includes('Pesada') && itemSlots >= 1) {
      itemSlots = Math.max(0, itemSlots - 1);
      hasBandoleira = false;
    }
    used += itemSlots;
  });

  used = Math.round(used * 10) / 10;
  return { used, max: Math.max(1, maxSlots) };
}

// =============================================================================
// PERSISTÊNCIA LOCAL & NUVEM
// =============================================================================
function loadFromStorage() {
  let rawLib = null;
  try {
    rawLib = localStorage.getItem(STORAGE_KEYS.LIBRARY);
    library = rawLib ? JSON.parse(rawLib) : [];
    const rawDel = localStorage.getItem(STORAGE_KEYS.DELETED);
    deletedIds = rawDel ? JSON.parse(rawDel) : [];
    activeId = localStorage.getItem(STORAGE_KEYS.ACTIVE_ID) || null;
    const rawMaster = localStorage.getItem(STORAGE_KEYS.MASTER);
    if (rawMaster) {
      masterState = { ...masterState, ...JSON.parse(rawMaster) };
    }
  } catch (e) {
    console.error('Erro ao ler localStorage:', e);
    library = [];
  }
  if (!Array.isArray(library)) library = [];
  if (rawLib === null && library.length === 0) {
    const starter = createDefaultSurvivor();
    library = [starter];
    activeId = starter.id;
  }
}

function saveToStorage(syncCloud = true) {
  const char = getActiveSurvivor();
  if (char) char.updatedTimestamp = Date.now();
  try {
    localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(library));
    localStorage.setItem(STORAGE_KEYS.DELETED, JSON.stringify(deletedIds));
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, activeId || '');
    localStorage.setItem(STORAGE_KEYS.MASTER, JSON.stringify(masterState));
  } catch (e) {
    console.error('Erro ao salvar localStorage:', e);
  }
  if (syncCloud && currentUser && cloudAPI) {
    if (char) cloudAPI.saveSurvivor(currentUser.uid, char);
    if (activeCampaignCode && activeCampaignData) {
      saveCampaignState();
    }
  }
}

function saveCampaignState() {
  if (!activeCampaignCode || !cloudAPI) return;
  const payload = {
    ...(activeCampaignData || {}),
    code: activeCampaignCode,
    apocalypseStyle: masterState.apocalypseStyle,
    settlement: masterState.settlement,
    npcs: masterState.npcs,
    threats: masterState.threats,
    updatedAt: Date.now()
  };
  activeCampaignData = payload;
  cloudAPI.saveCampaign(payload);
}

// =============================================================================
// ROLAGEM DE DADOS (ATRIBUTO + PERÍCIA)
// =============================================================================
let lastRollArgs = null;
function performSkillRoll(label, attrId, skillId, extraSteps = 0, extraFlat = 0) {
  const char = getActiveSurvivor();
  if (!char) return { total: 0, ra: 0, rb: 0, r1: 0, r2: 0, isCrit: false, isFumble: false };
  lastRollArgs = { label, attrId, skillId, extraSteps, extraFlat };
  const traitStep = getTraitSkillStepBonus(char, skillId);
  const stepMod = Number(document.getElementById('roll-step-mod')?.value || 0) + extraSteps + traitStep;
  const flatMod = Number(document.getElementById('roll-flat-mod')?.value || 0) + extraFlat;

  const baseAttrDie = char.attributes[attrId] || 'd6';
  const baseSkillDie = skillId ? char.skills[skillId] || 'd4' : null;

  const finalAttrDie = shiftDie(baseAttrDie, stepMod);
  const finalSkillDie = baseSkillDie ? shiftDie(baseSkillDie, stepMod) : null;

  const s1 = dieSides(finalAttrDie);
  const r1 = rollDie(s1);
  let r2 = 0;
  let s2 = 0;
  if (finalSkillDie) {
    s2 = dieSides(finalSkillDie);
    r2 = rollDie(s2);
  }

  const total = r1 + r2 + flatMod;
  const ra = finalSkillDie ? Math.max(r1, r2) : r1;
  const rb = finalSkillDie ? Math.min(r1, r2) : r1;
  const isCrit = finalSkillDie ? (r1 === s1 && r2 === s2) : (r1 === s1);
  const isFumble = finalSkillDie ? (r1 === 1 && r2 === 1) : (r1 === 1);

  const polyDieSvg = (dieName, value) => {
    const sides = dieSides(dieName);
    const col = dieHexColor(dieName);
    let shape = '<rect x="10" y="10" width="48" height="48" rx="8" />';
    if (sides === 4) shape = '<polygon points="34,6 62,56 6,56" />';
    else if (sides === 8) shape = '<polygon points="34,5 62,34 34,63 6,34" />';
    else if (sides === 10) shape = '<polygon points="34,4 61,29 34,64 7,29" />';
    else if (sides >= 12) shape = '<polygon points="34,5 61,24 51,58 17,58 7,24" />';
    return `
      <div class="die-svg-wrap die-slam">
        <svg viewBox="0 0 68 68" class="w-full h-full" fill="${col}18" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" style="filter:drop-shadow(3px 3px 0 #000000)">
          ${shape}
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pt-1">
          <span class="font-display text-2xl font-extrabold leading-none" style="color:${col}">${value}</span>
          <span class="font-mono text-[9px] font-bold leading-none mt-0.5 opacity-80" style="color:${col}">${dieName}</span>
        </div>
      </div>`;
  };

  const out = document.getElementById('live-roll-output');
  const titleEl = document.getElementById('roll-popup-title');
  if (titleEl) titleEl.textContent = label;
  if (out) {
    const traitTag = traitStep !== 0 ? `Traço ${traitStep > 0 ? `+${traitStep}` : traitStep} passo` : '';
    const modDesc = flatMod !== 0 ? `Mod ${flatMod > 0 ? `+${flatMod}` : flatMod}` : '';
    const extraMeta = [modDesc, traitTag].filter(Boolean).join(' · ');

    const diceRow = finalSkillDie
      ? `<div class="flex items-center justify-center gap-2">
           ${polyDieSvg(finalAttrDie, r1)}
           <span class="font-display text-3xl ink-mute">+</span>
           ${polyDieSvg(finalSkillDie, r2)}
         </div>`
      : `<div class="flex items-center justify-center">${polyDieSvg(finalAttrDie, r1)}</div>`;

    out.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-4">
          ${diceRow}
          <div class="text-right">
            <div class="sec-tag">Resultado</div>
            <div class="font-display text-6xl font-bold ink leading-none tabular-nums die-slam">${total}</div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2.5 pt-3 border-t border-dashed hairline">
          <div class="pd-well px-3 py-2 flex items-baseline justify-between">
            <span class="sec-tag">RA</span>
            <span class="font-display text-3xl font-bold ink leading-none">${ra}</span>
          </div>
          <div class="pd-well px-3 py-2 flex items-baseline justify-between">
            <span class="sec-tag">RB</span>
            <span class="font-display text-3xl font-bold ink-dim leading-none">${rb}</span>
          </div>
        </div>
        ${extraMeta ? `<div class="font-mono text-[11px] ink-dim text-center">${escapeHtml(extraMeta)}</div>` : ''}
      </div>`;
  }
  document.getElementById('modal-roll-result')?.classList.remove('hidden');

  rollHistory.unshift({ label, total, ra, rb });
  if (rollHistory.length > 5) rollHistory.pop();

  const bar = document.getElementById('roll-history-bar');
  if (bar) {
    bar.innerHTML = rollHistory
      .map((h) => `<span class="px-2 py-0.5 badge-ok font-mono text-[10px]">${escapeHtml(h.label.split(':')[0])}: <strong>${h.total}</strong> <span class="ink-mute">(${h.ra}/${h.rb})</span></span>`)
      .join('');
  }

  return { total, ra, rb, r1, r2, isCrit, isFumble };
}

// =============================================================================
// RENDERIZAÇÃO — FICHA (PAGE 1)
// =============================================================================
function renderPage1() {
  const char = getActiveSurvivor();
  if (!char) return;

  document.getElementById('char-name').value = char.name || '';
  document.getElementById('char-player').value = char.player || '';
  document.getElementById('char-archetype').value = char.archetype || 'artista_marcial';
  document.getElementById('stat-guard').textContent = getGuard(char);
  document.getElementById('stat-move').textContent = getMovement(char);

  const atkCount = char.turn?.attacks || 0;
  document.getElementById('multi-attack-count').textContent = atkCount;
  const penalty = atkCount > 0 ? `-${atkCount} passo(s)` : '0 passo';
  document.getElementById('multi-attack-penalty').textContent = `(Próx: ${penalty})`;

  const archHint = document.getElementById('turn-archetype-hint');
  if (archHint) {
    if (char.archetype === 'soldado') {
      archHint.textContent = '★ Soldado: ignora -1 passo no 2º ataque com arma de fogo no turno.';
      archHint.classList.remove('hidden');
    } else if (char.archetype === 'paramedico') {
      archHint.textContent = '★ Paramédico: estabilizar Morrendo e usar Kit Médico custam apenas 1 ação.';
      archHint.classList.remove('hidden');
    } else if (char.archetype === 'bombeiro') {
      archHint.textContent = '★ Bombeiro: ignora dano na Condição ao Arrombar (+1 passo Atletismo).';
      archHint.classList.remove('hidden');
    } else {
      archHint.classList.add('hidden');
    }
  }

  // Limiares & Condição
  const [m, mod, sev] = getThresholds(char);
  document.getElementById('thresholds-display').textContent = `${m} / ${mod} / ${sev}`;

  const maxCond = getMaxCondition(char);
  char.condition = Math.max(0, Math.min(maxCond, char.condition || 0));
  document.getElementById('cond-label').textContent = `${char.condition} / ${maxCond}`;
  const dyingMarkEl = document.getElementById('cond-dying-mark');
  if (dyingMarkEl) dyingMarkEl.textContent = maxCond;

  const condContainer = document.getElementById('condition-pips');
  condContainer.innerHTML = Array.from({ length: maxCond }, (_, i) => {
    const filled = i < char.condition;
    return `<button class="pip-box ${filled ? 'cond-filled' : ''} cond-pip-btn" data-val="${i + 1}">${i + 1}</button>`;
  }).join('');

  // Morrendo Banner
  const dyingBanner = document.getElementById('dying-banner');
  if (char.condition >= maxCond) {
    dyingBanner.classList.remove('hidden');
    const physMax = dieSides(char.attributes.fisico || 'd6');
    const maxRounds = Math.floor(physMax / 2) + (hasTrait(char, 'duro_de_matar') ? 2 : 0);
    document.getElementById('dying-max-rounds').textContent = maxRounds;
    document.getElementById('dying-round-count').textContent = char.dyingRounds || 0;
  } else {
    dyingBanner.classList.add('hidden');
  }

  // Barra de Pânico
  const maxPanic = getMaxPanic(char);
  char.panic = Math.max(0, Math.min(maxPanic, char.panic || 0));
  const crisisMark = maxPanic === 6 ? 3 : 4;
  document.getElementById('panic-label').textContent = `${char.panic} / ${maxPanic}`;
  document.getElementById('panic-crisis-mark').textContent = crisisMark;
  document.getElementById('panic-collapse-mark').textContent = maxPanic;

  const panicCont = document.getElementById('panic-pips');
  panicCont.innerHTML = Array.from({ length: maxPanic }, (_, i) => {
    const filled = i < char.panic;
    return `<button class="pip-box ${filled ? 'panic-filled' : ''} panic-pip-btn" data-val="${i + 1}">${i + 1}</button>`;
  }).join('');

  const panicAlert = document.getElementById('panic-alert-box');
  if (char.panic >= maxPanic) {
    panicAlert.className = 'rounded p-2 text-xs font-mono bg-red-500/10 border border-red-500/35 accent';
    panicAlert.textContent = '⚠ COLAPSO MENTAL! Faça teste de Espírito + Resiliência!';
    panicAlert.classList.remove('hidden');
  } else if (char.panic >= crisisMark) {
    panicAlert.className = 'rounded p-2 text-xs font-mono bg-amber-500/10 border border-amber-500/35 ochre';
    panicAlert.textContent = '⚠ CRISE DE PÂNICO! Teste Espírito + Resiliência.';
    panicAlert.classList.remove('hidden');
  } else {
    panicAlert.classList.add('hidden');
  }

  // Armas Equipadas (Acesso Rápido)
  const quickWep = document.getElementById('quick-weapons-list');
  const weapons = (char.inventory || []).filter(
    (i) => i.equipped && (i.category === 'Arma Branca' || i.category === 'Arma à Distância' || i.category === 'Explosivo')
  );
  const unarmedBtn = `
    <div class="pd-card rounded px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs hairline">
      <div class="truncate">
        <span class="font-semibold ink">Ataque Desarmado</span>
        <span class="text-[10px] font-mono ink-dim ml-1">1 ação · Dano = RB</span>
      </div>
      <button class="pd-btn px-2 py-0.5 text-[11px] quick-atk-btn" data-uid="unarmed">Atacar</button>
    </div>`;

  quickWep.innerHTML =
    weapons
      .map((w) => {
        const calib = Number(w.calib || 0);
        const ammoBadge = w.cap ? `<span class="font-mono text-[10px] ochre">${w.ammo ?? w.cap}/${w.cap}</span>` : '';
        return `
          <div class="pd-card rounded px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs">
            <div class="truncate">
              <span class="font-semibold ink">${escapeHtml(w.name)}</span>
              ${calib > 0 ? `<span class="pine font-mono text-[10px]">+${calib}</span>` : ''}
              ${ammoBadge}
            </div>
            <div class="flex gap-1 shrink-0">
              <button class="pd-btn-primary px-2 py-0.5 rounded text-[11px] quick-atk-btn" data-uid="${w.uid}">Atacar</button>
              ${w.cap ? `<button class="pd-btn px-2 py-0.5 rounded text-[11px] quick-reload-btn" data-uid="${w.uid}">Rec.</button>` : ''}
            </div>
          </div>`;
      })
      .join('') + unarmedBtn;

  // Atributos & 47 Perícias
  renderAttributesAndSkills();
}


function dieColorClass(die) {
  const k = String(die || 'd4').toLowerCase();
  if (k === 'd12') return 'die-d12';
  if (k === 'd10') return 'die-d10';
  if (k === 'd8') return 'die-d8';
  if (k === 'd6') return 'die-d6';
  return 'die-d4';
}
function dieDotClass(die) {
  const k = String(die || 'd4').toLowerCase();
  if (k === 'd12') return 'die-dot-d12';
  if (k === 'd10') return 'die-dot-d10';
  if (k === 'd8') return 'die-dot-d8';
  if (k === 'd6') return 'die-dot-d6';
  return 'die-dot-d4';
}
function dieHexColor(die) {
  const k = String(die || 'd4').toLowerCase();
  if (k === 'd12') return '#c084fc';
  if (k === 'd10') return '#ef4444';
  if (k === 'd8') return '#fb923c';
  if (k === 'd6') return '#facc15';
  return '#f1f5f9';
}

function renderAttributesAndSkills() {
  const char = getActiveSurvivor();
  if (!char) return;
  const filter = (document.getElementById('skill-search')?.value || '').trim().toLowerCase();
  const trainedOnly = document.getElementById('toggle-trained-only')?.checked || false;
  const grid = document.getElementById('attributes-skills-grid');
  const visibleAttrs = attrFocus === 'all' ? ATTRIBUTES : ATTRIBUTES.filter((a) => a.id === attrFocus);
  grid.className = attrFocus === 'all'
    ? 'grid grid-cols-1 md:grid-cols-2 gap-3'
    : 'grid grid-cols-1 gap-3';

  grid.innerHTML = visibleAttrs.map((attr) => {
    const val = char.attributes[attr.id] || 'd6';
    const skills = SKILLS_DATA.filter((s) => {
      if (s.attr !== attr.id) return false;
      if (trainedOnly && (char.skills[s.id] || 'd4') === 'd4') return false;
      if (filter && !s.name.toLowerCase().includes(filter)) return false;
      return true;
    });

    const skillRows = skills
      .map((s) => {
        const sDie = char.skills[s.id] || 'd4';
        const isTrained = sDie !== 'd4';
        const tBonus = getTraitSkillStepBonus(char, s.id);
        const bonusTag = tBonus > 0
          ? `<span class="ml-1.5 px-1 badge-ok font-mono text-[10px]">+${tBonus}</span>`
          : tBonus < 0
          ? `<span class="ml-1.5 px-1 bg-red-500/20 accent font-mono text-[10px]">${tBonus}</span>`
          : '';
        return `
          <div class="flex items-center justify-between gap-2 py-1.5 border-b hairline last:border-0 text-xs">
            <button class="text-left flex-1 min-w-0 flex items-center gap-2 hover:underline transition roll-skill-btn ${isTrained ? 'ink font-semibold' : 'ink-dim'}" data-attr="${attr.id}" data-skill="${s.id}" data-name="${escapeHtml(s.name)}">
              <span class="w-1.5 h-1.5 rounded-full shrink-0 ${dieDotClass(sDie)}"></span>
              <span class="truncate">${escapeHtml(s.name)}</span>${bonusTag}
            </button>
            <select class="px-2 py-0.5 rounded-md border font-mono text-[11px] font-bold skill-die-select cursor-pointer ${dieColorClass(sDie)}" data-skill="${s.id}">
              ${DICE_STEPS.map((d) => `<option value="${d}" ${sDie === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>`;
      })
      .join('');

    return `
      <div class="pd-card p-3.5 flex flex-col gap-2.5">
        <div class="flex items-center justify-between border-b hairline pb-2">
          <button class="text-left roll-attr-btn group" data-attr="${attr.id}" data-name="${escapeHtml(attr.name)}">
            <div class="font-display text-base font-bold uppercase tracking-wider ink group-hover:underline transition">${attr.name}</div>
            <div class="text-[10px] font-mono ink-mute">${attr.short} · Clique p/ rolar</div>
          </button>
          <select class="px-2.5 py-1 rounded-md border font-mono text-xs font-bold attr-die-select cursor-pointer ${dieColorClass(val)}" data-attr="${attr.id}">
            ${DICE_STEPS.map((d) => `<option value="${d}" ${val === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div class="space-y-0.5">${skillRows || '<p class="text-[11px] ink-mute italic">Nenhuma perícia</p>'}</div>
      </div>`;
  }).join('');
}

// =============================================================================
// RENDERIZAÇÃO — TRAÇOS, ARSENAL & EVOLUÇÃO (PAGE 2)
// =============================================================================
function renderPage2() {
  const char = getActiveSurvivor();
  if (!char) return;
  const arch = ARQUETIPOS[char.archetype] || Object.values(ARQUETIPOS)[0];

  document.getElementById('archetype-ability-box').innerHTML = `
    <div class="font-bold ochre mb-1">${escapeHtml(arch.name)} — ${escapeHtml(arch.abilityName)}</div>
    <p>${escapeHtml(arch.abilityDesc)}</p>
  `;
  document.getElementById('evo-points-val').textContent = char.evoPoints || 0;

  // Condições
  const condCheck = document.getElementById('conditions-checklist');
  condCheck.innerHTML = CONDITIONS_DATA.map((c) => {
    const active = (char.activeConditions || []).includes(c.id);
    return `
      <label class="pd-card rounded p-2 flex items-start gap-2 cursor-pointer text-xs ${active ? 'border-red-500/40 bg-red-500/10' : ''}" title="${escapeHtml(c.desc)}">
        <input type="checkbox" class="mt-0.5 accent-red-500 cond-checkbox" data-cond="${c.id}" ${active ? 'checked' : ''} />
        <div>
          <div class="font-semibold ${active ? 'accent' : 'ink'}">${escapeHtml(c.name)}</div>
          <div class="text-[10px] ink-dim leading-tight">${escapeHtml(c.desc)}</div>
        </div>
      </label>`;
  }).join('');

  // Ferimentos Severos
  const sevList = document.getElementById('severe-injuries-list');
  const injuries = char.severeInjuries || [];
  if (injuries.length === 0) {
    sevList.innerHTML = `<div class="ink-mute italic">Nenhum ferimento severo ativo.</div>`;
  } else {
    sevList.innerHTML = injuries
      .map(
        (inj, i) => `
      <div class="pd-card rounded px-2.5 py-1.5 flex items-center justify-between gap-2 border-red-900/50">
        <div>
          <span class="font-semibold accent">${escapeHtml(inj.name)}</span>
          <span class="ink-dim ml-1">${escapeHtml(inj.desc)}</span>
        </div>
        <button class="pd-btn px-2 py-0.5 rounded text-[11px] remove-injury-btn" data-idx="${i}">Curar</button>
      </div>`
      )
      .join('');
  }

  // Traços de Criação
  let balance = 2;
  (char.traits || []).forEach((tid) => {
    const t = ALL_TRAITS.find((x) => x.id === tid);
    if (t) balance -= t.cost;
  });
  const badge = document.getElementById('traits-balance-badge');
  badge.textContent = `Saldo: ${balance >= 0 ? '+' : ''}${balance} (${(char.traits || []).length}/4)`;
  badge.className = `font-mono text-xs px-2 py-1 rounded badge-neutral border ${
    balance < 0 ? 'border-red-500 accent' : 'hairline ochre'
  }`;

  const unifiedList = document.getElementById('unified-traits-list');
  if (unifiedList) {
    const creationCards = (char.traits || []).map((tid) => {
      const t = ALL_TRAITS.find((x) => x.id === tid);
      if (!t) return '';
      const badgeColor = t.type === 'positive' ? 'pine' : 'accent';
      char.traitChoices = char.traitChoices || {};
      let choiceHtml = '';
      if (t.id === 'habilidoso') {
        const cur = char.traitChoices.habilidoso || 'mecanica';
        choiceHtml = `
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <span class="font-mono text-[10px] pine uppercase">Perícia Técnica (+1 passo):</span>
            <select class="pd-input px-2 py-1 text-[11px] font-mono trait-choice-select" data-trait="habilidoso">
              ${TECHNICAL_SKILLS.map((sid) => {
                const sk = SKILLS_DATA.find((x) => x.id === sid);
                return `<option value="${sid}" ${cur === sid ? 'selected' : ''}>${escapeHtml(sk?.name || sid)}</option>`;
              }).join('')}
            </select>
          </div>`;
      } else if (t.id === 'especialista_marcial') {
        const cur = char.traitChoices.especialista_marcial || 'laminas';
        choiceHtml = `
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <span class="font-mono text-[10px] pine uppercase">Perícia de Combate (+1 passo):</span>
            <select class="pd-input px-2 py-1 text-[11px] font-mono trait-choice-select" data-trait="especialista_marcial">
              ${COMBAT_SKILLS.map((sid) => {
                const sk = SKILLS_DATA.find((x) => x.id === sid);
                return `<option value="${sid}" ${cur === sid ? 'selected' : ''}>${escapeHtml(sk?.name || sid)}</option>`;
              }).join('')}
            </select>
          </div>`;
      }
      return `
        <div class="pd-card p-3 flex items-start justify-between gap-2 text-xs">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold ink">${escapeHtml(t.name)}</span>
              <span class="px-1.5 py-0.5 badge-neutral text-[10px] font-mono ink-dim">Criação</span>
              <span class="font-mono text-[10px] ${badgeColor}">${t.cost > 0 ? `+${t.cost}` : t.cost} pts</span>
            </div>
            <div class="text-[11px] ink-dim mt-1">${escapeHtml(t.desc)}</div>
            ${choiceHtml}
          </div>
          <button class="pd-btn px-2 py-0.5 text-[11px] shrink-0 remove-trait-btn" data-id="${t.id}">✕</button>
        </div>`;
    });

    const narrativeCards = (char.narrativeTraits || []).map(
      (nt, idx) => `
        <div class="pd-card p-3 flex items-start justify-between gap-2 text-xs border-emerald-500/25">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold pine">${escapeHtml(nt.name)}</span>
              <span class="px-1.5 py-0.5 rounded bg-emerald-500/15 text-[10px] font-mono pine">Narrativo</span>
            </div>
            <div class="text-[11px] ink-dim mt-1">${escapeHtml(nt.desc)}</div>
          </div>
          <button class="pd-btn px-2 py-0.5 text-[11px] shrink-0 remove-narr-trait-btn" data-idx="${idx}">✕</button>
        </div>`
    );

    const allCards = [...creationCards, ...narrativeCards].filter(Boolean);
    unifiedList.innerHTML =
      allCards.length === 0
        ? `<div class="col-span-full text-xs ink-mute italic py-2">Nenhum traço adicionado ainda.</div>`
        : allCards.join('');
  }

  // Inventário
  renderInventory();
  document.getElementById('char-notes').value = char.notes || '';
}

function renderInventory() {
  const char = getActiveSurvivor();
  if (!char) return;
  const slotStats = getSlotStats(char);
  const label = document.getElementById('slots-usage-label');
  label.textContent = `${slotStats.used} / ${slotStats.max} Slots`;
  const pct = Math.min(100, Math.round((slotStats.used / slotStats.max) * 100));
  const bar = document.getElementById('slots-progress-bar');
  if (slotStats.used > slotStats.max) {
    label.className = 'font-mono text-xs font-bold accent';
    if (bar) {
      bar.style.width = '100%';
      bar.className = 'h-full bg-red-500 transition-all duration-200';
    }
  } else if (pct >= 80) {
    label.className = 'font-mono text-xs font-bold ochre';
    if (bar) {
      bar.style.width = `${pct}%`;
      bar.className = 'h-full bg-amber-500 transition-all duration-200';
    }
  } else {
    label.className = 'font-mono text-xs font-bold pine';
    if (bar) {
      bar.style.width = `${pct}%`;
      bar.className = 'h-full bg-emerald-500 transition-all duration-200';
    }
  }

  const inv = char.inventory || [];

  // ZONA 1: LOADOUT ATIVO (EQUIPADO)
  const eqGrid = document.getElementById('equipped-arsenal-grid');
  const equippedItems = inv.filter((i) => i.equipped);
  if (eqGrid) {
    if (equippedItems.length === 0) {
      eqGrid.innerHTML = `<div class="col-span-full pd-card rounded p-3 text-xs ink-mute italic text-center">Nenhum item equipado. Equipe armas, explosivos ou proteções da mochila abaixo.</div>`;
    } else {
      eqGrid.innerHTML = equippedItems
        .map((item) => {
          const isArmor = item.category === 'Proteção';
          const isWeapon = item.category === 'Arma Branca' || item.category === 'Arma à Distância' || item.category === 'Explosivo';
          const calib = Number(item.calib || 0);
          const dmgTotal = Number(item.dmgBonus || 0) + calib;
          const ammoCur = item.ammo ?? item.cap ?? 0;
          const ammoPct = item.cap ? Math.min(100, Math.round((ammoCur / item.cap) * 100)) : 0;

          return `
            <div class="pd-card pd-card-hover rounded-lg p-3 space-y-2.5 border-amber-500/30 bg-white/[0.04] flex flex-col justify-between">
              <div class="space-y-1.5">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="font-display text-base font-bold ink leading-tight">${escapeHtml(item.name)}</div>
                    <div class="text-[10px] font-mono uppercase tracking-wide ${isArmor ? 'text-sky-400' : 'ochre'}">${escapeHtml(item.category)}</div>
                  </div>
                  <button class="pd-btn px-2 py-0.5 rounded text-[10px] ink-dim item-equip-btn" data-uid="${item.uid}" title="Guardar na Mochila">Desequipar</button>
                </div>

                ${
                  isArmor
                    ? `<div class="flex flex-wrap gap-1.5 text-[11px] font-mono">
                        ${item.thresholdBonus ? `<span class="px-1.5 py-0.5 rounded badge-neutral pine">+${item.thresholdBonus} Limiares</span>` : ''}
                        ${item.severoExtra ? `<span class="px-1.5 py-0.5 rounded badge-neutral ochre">+${item.severoExtra} Severo</span>` : ''}
                        ${item.guardBonus ? `<span class="px-1.5 py-0.5 rounded badge-neutral text-sky-400">+${item.guardBonus} Guarda</span>` : ''}
                      </div>`
                    : `<div class="flex flex-wrap gap-1.5 text-[11px] font-mono">
                        <span class="px-1.5 py-0.5 rounded badge-neutral accent">Dano: RB${dmgTotal > 0 ? `+${dmgTotal}` : ''}</span>
                        <span class="px-1.5 py-0.5 rounded badge-neutral ink-dim">Saque ${item.drawCost ?? 1} · Atq ${item.attackCost ?? 1}${item.reloadCost ? ` · Rec ${item.reloadCost}` : ''}</span>
                      </div>`
                }

                <div class="text-[11px] ink-dim leading-snug">${escapeHtml(item.prop || '')}</div>
              </div>

              ${
                isWeapon
                  ? `<div class="space-y-2 pt-2 border-t hairline">
                      ${
                        item.cap
                          ? `<div>
                              <div class="flex items-center justify-between text-[11px] font-mono mb-1">
                                <span class="ink-dim">Munição</span>
                                <span class="ochre font-bold">${ammoCur} / ${item.cap}</span>
                              </div>
                              <div class="mini-bar-track"><div class="mini-bar-fill-panic" style="width:${ammoPct}%"></div></div>
                            </div>`
                          : ''
                      }
                      <div class="flex flex-wrap items-center justify-between gap-1.5">
                        ${
                          item.category !== 'Explosivo'
                            ? `<label class="flex items-center gap-1 text-[11px] ink-dim font-mono">
                                Calib:
                                <select class="pd-input px-1.5 py-0.5 rounded text-[11px] item-calib-select" data-uid="${item.uid}">
                                  ${[0, 1, 2, 3, 4].map((v) => `<option value="${v}" ${calib === v ? 'selected' : ''}>+${v}</option>`).join('')}
                                </select>
                              </label>`
                            : '<span></span>'
                        }
                        <div class="flex gap-1">
                          <button class="pd-btn-primary px-2.5 py-1 rounded text-[11px] quick-atk-btn" data-uid="${item.uid}">Atacar</button>
                          ${item.cap ? `<button class="pd-btn px-2 py-1 rounded text-[11px] quick-reload-btn" data-uid="${item.uid}">↻ Rec.</button>` : ''}
                        </div>
                      </div>
                    </div>`
                  : ''
              }
            </div>`;
        })
        .join('');
    }
  }

  // ZONA 2: MOCHILA & ESTOQUE (FILTRADA EM CARDS)
  const list = document.getElementById('inventory-list');
  const filtered = inv.filter((item) => {
    if (invFilter === 'weapons') return ['Arma Branca', 'Arma à Distância', 'Explosivo'].includes(item.category);
    if (invFilter === 'armor') return item.category === 'Proteção';
    if (invFilter === 'supplies') return ['Suprimento', 'Consumível', 'Munição'].includes(item.category);
    if (invFilter === 'gear') return ['Equipamento', 'Acessório', 'Material'].includes(item.category);
    return true;
  });

  if (filtered.length === 0) {
    list.innerHTML = `<div class="col-span-full text-xs ink-mute italic text-center py-4">Nenhum item nesta categoria.</div>`;
    return;
  }

  list.innerHTML = filtered
    .map((item) => {
      const isEquippable = ['Proteção', 'Arma Branca', 'Arma à Distância', 'Explosivo'].includes(item.category);
      const qty = Number(item.qty ?? 1);
      const totalSlots = Math.round(Number(item.slots ?? 1) * qty * 10) / 10;

      return `
        <div class="pd-card pd-card-hover rounded-lg p-3 flex flex-col justify-between gap-2 text-xs ${item.equipped ? 'border-amber-500/60' : ''}">
          <div>
            <div class="flex items-start justify-between gap-2">
              <div class="font-semibold ink">${escapeHtml(item.name)}</div>
              <span class="font-mono text-[10px] px-1.5 py-0.5 rounded badge-neutral ochre shrink-0">${totalSlots} slot(s)</span>
            </div>
            <div class="flex items-center gap-1.5 mt-0.5">
              <span class="font-mono text-[10px] ink-dim">${escapeHtml(item.category)}</span>
              ${item.equipped ? '<span class="font-mono text-[10px] pine">· Equipado</span>' : ''}
            </div>
            <div class="text-[11px] ink-dim mt-1 leading-snug">${escapeHtml(item.prop || '')}</div>
          </div>

          <div class="flex items-center justify-between gap-2 pt-2 border-t hairline">
            <div class="flex items-center gap-1 badge-neutral rounded px-2 py-0.5">
              <button class="ink-dim  px-1 item-qty-btn" data-uid="${item.uid}" data-delta="-1">-</button>
              <span class="font-mono text-[11px] px-1 ink">${qty}</span>
              <button class="ink-dim  px-1 item-qty-btn" data-uid="${item.uid}" data-delta="1">+</button>
            </div>

            <div class="flex items-center gap-1.5">
              ${
                isEquippable
                  ? `<button class="pd-btn px-2.5 py-1 rounded text-[11px] ${item.equipped ? 'border-amber-500 ochre' : ''} item-equip-btn" data-uid="${item.uid}">
                      ${item.equipped ? '✔ Equipado' : 'Equipar'}
                    </button>`
                  : ''
              }
              <button class="pd-btn px-2 py-1 rounded text-[11px] accent item-remove-btn" data-uid="${item.uid}" title="Remover">✕</button>
            </div>
          </div>
        </div>`;
    })
    .join('');
}

// =============================================================================
// RENDERIZAÇÃO — CAMPANHA & MESTRE (PAGE 4)
// =============================================================================
let activeGmCompTab = 'tests';
let gmRollerHistory = [];
let lastGeneratedNpc = null;

function pushGmRollLog(tag, text) {
  const out = document.getElementById('gm-roller-output');
  if (out) {
    out.innerHTML = `<div><span class="font-mono text-[10px] uppercase tracking-wider ochre mr-1.5">[${escapeHtml(tag)}]</span><span>${text}</span></div>`;
  }
  gmRollerHistory.unshift({ tag, text });
  if (gmRollerHistory.length > 6) gmRollerHistory.pop();
  const log = document.getElementById('gm-roller-log');
  if (log) {
    log.innerHTML = gmRollerHistory
      .map((item) => `<div class="pd-card rounded px-2 py-1"><span class="font-mono text-[10px] ochre mr-1">[${escapeHtml(item.tag)}]</span>${item.text}</div>`)
      .join('');
  }
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function renderGmCompendium(tab = activeGmCompTab) {
  activeGmCompTab = tab;
  document.querySelectorAll('.gm-comp-tab').forEach((btn) => {
    const isAct = btn.dataset.gmTab === tab;
    btn.classList.toggle('pd-btn-primary', isAct);
    btn.classList.toggle('pd-btn', !isAct);
  });
  const body = document.getElementById('gm-compendium-body');
  if (!body) return;

  if (tab === 'tests') {
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div class="pd-card rounded p-3 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Regra Central</div>
          <p>Role <strong>Atributo + Perícia</strong> (2 dados, de <span class="font-mono">d4</span> a <span class="font-mono">d12</span>) e some os resultados contra a <strong>DT</strong>.</p>
          <p class="ink-dim"><strong>±1 Passo:</strong> sobe ou desce 1 degrau na escada (<span class="font-mono">d4 ↔ d6 ↔ d8 ↔ d10 ↔ d12</span>) em um dos dados.</p>
          <p class="ink-dim"><strong>Ajuda:</strong> aliado treinado concede +1 passo ou rola separado conforme a cena.</p>
        </div>
        <div class="pd-card rounded p-3 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Tabela de Dificuldades (DT)</div>
          <div class="space-y-1 font-mono text-[11px]">
            <div class="flex justify-between"><span>Rotineiro / Simples</span><strong class="ink">DT 6</strong></div>
            <div class="flex justify-between"><span>Padrão / Sob Pressão</span><strong class="ink">DT 8</strong></div>
            <div class="flex justify-between"><span>Difícil / Arriscado</span><strong class="ink">DT 10</strong></div>
            <div class="flex justify-between"><span>Extremo / Desesperador</span><strong class="ink">DT 13</strong></div>
            <div class="flex justify-between"><span>Heroico / Quase Impossível</span><strong class="ink">DT 16</strong></div>
          </div>
        </div>
        <div class="pd-card rounded p-3 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Graus de Sucesso</div>
          <ul class="space-y-1 text-[11px] ink-dim">
            <li><strong class="text-rose-400">Falha Crítica (1 + 1):</strong> consequência grave, arma trava/quebra ou atrai ameaças.</li>
            <li><strong class="ink">Falha (&lt; DT):</strong> não consegue ou paga um custo alto.</li>
            <li><strong class="pine">Sucesso (≥ DT):</strong> atinge o objetivo.</li>
            <li><strong class="text-amber-300">Sucesso Crítico (máx + máx ou +5 acima da DT):</strong> efeito ampliado; no combate usa <strong>RA</strong> no dano.</li>
          </ul>
        </div>
      </div>`;
  } else if (tab === 'combat') {
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div class="pd-card rounded p-3 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Economia de Ações (3/turno)</div>
          <ul class="space-y-1 text-[11px] ink-dim">
            <li><strong class="ink">1 Ação:</strong> Mover (6m / 4q), Atacar, Recarregar, Usar Item, Levantar, Interagir.</li>
            <li><strong class="ink">Ataques Múltiplos:</strong> cada ataque extra no mesmo turno sofre <strong>-1 passo</strong> cumulativo.</li>
            <li><strong class="ink">Mirar (3 Ações):</strong> +1 passo em Médio/Longo (+2 no acerto com Mira Telescópica).</li>
            <li><strong class="ink">Cobertura:</strong> Parcial concede <strong>+2 Guarda</strong>; Total bloqueia linha de visão.</li>
          </ul>
        </div>
        <div class="pd-card rounded p-3 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Dano, Armadura &amp; Limiares</div>
          <ul class="space-y-1 text-[11px] ink-dim">
            <li><strong class="ink">RB / RA:</strong> Acerto normal causa <strong>Resultado Baixo (RB)</strong> + bônus; Crítico ou Furtivo usa <strong>Resultado Alto (RA)</strong>.</li>
            <li><strong class="ink">Armadura (PP):</strong> cada ponto de PP reduz 1 de dano; ao atingir os Limiares do personagem, marca <strong>Condições</strong>.</li>
            <li><strong class="ink">0 PV / Queda:</strong> personagem entra em estado crítico e rola na tabela de Ferimentos Graves.</li>
          </ul>
        </div>
        <div class="pd-card rounded p-3 space-y-1.5 md:col-span-3">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Regras de Hordas (Grupos de 8–30+ Infectados)</div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] ink-dim">
            <div><strong class="ink">Unidade Única:</strong> Horda age como 1 ameaça com PV coletivo (Pequena 40 PV · Média 75 PV · Grande 110+ PV). Não sofre dano crítico extra de alvo único.</div>
            <div><strong class="ink">Área &amp; Veículos:</strong> Fogo, explosivos e atropelamentos causam <strong>dano dobrado</strong> contra Hordas e rompem cercos temporariamente.</div>
            <div><strong class="ink">Cerco &amp; Dispersão:</strong> Quem começa o turno cercado precisa vencer <em>Atletismo</em> ou <em>Acrobacia</em> (DT 10) para escapar; abaixo de 25% PV a Horda se dispersa em Menores isolados.</div>
          </div>
        </div>
        <div class="pd-card rounded p-3 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Ferimentos Graves (1d6)</div>
          <div class="space-y-1 text-[11px] ink-dim">
            ${SEVERE_INJURIES_TABLE.map((inj, i) => `<div><strong class="font-mono ink">${i + 1}.</strong> ${escapeHtml(typeof inj === 'string' ? inj : (inj.name ? inj.name + ' — ' + (inj.effect || inj.desc || '') : JSON.stringify(inj)))}</div>`).join('')}
          </div>
        </div>
      </div>`;
  } else if (tab === 'survival') {
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div class="pd-card rounded p-3 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Sobrevivência &amp; Descanso</div>
          <ul class="space-y-1 text-[11px] ink-dim">
            <li><strong class="ink">Diário:</strong> 1 Ração + 1 Água por dia; falta acumula <strong>Fome / Sede</strong> e penaliza testes físicos.</li>
            <li><strong class="ink">Descanso Curto (1h):</strong> estabiliza ferimentos, recupera fôlego e permite Primeiros Socorros.</li>
            <li><strong class="ink">Descanso Seguro (Abrigo):</strong> recupera PV, reduz Fadiga e alivia Pânico (com comida e segurança).</li>
            <li><strong class="text-rose-400">Barulho (1d6):</strong> <strong>1–2</strong> atrai 1d4 ameaças em 1d4 rodadas; <strong>3–6</strong> sem resposta imediata.</li>
          </ul>
        </div>
        <div class="pd-card rounded p-3 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Trancas &amp; Arrombamento</div>
          <div class="space-y-1 text-[11px] ink-dim">
            ${LOCK_DURABILITIES.map((lk) => `<div><strong class="ink">${escapeHtml(lk.name || lk.label || '')}</strong>${lk.dt ? ` (DT ${lk.dt})` : ''}${lk.hp ? ` · ${lk.hp} PV` : ''}${lk.desc ? ` — ${escapeHtml(lk.desc)}` : ''}</div>`).join('')}
          </div>
        </div>
        <div class="pd-card rounded p-3 space-y-1.5">
          <div class="font-mono text-[10px] uppercase tracking-widest ochre">Sistemas &amp; Hacking</div>
          <div class="space-y-1 text-[11px] ink-dim">
            ${Object.values(HACKING_LEVELS).map((hk) => `<div><strong class="ink">${escapeHtml(hk.name || '')}</strong>${hk.dt ? ` (DT ${hk.dt})` : ''}${hk.desc ? ` — ${escapeHtml(hk.desc)}` : ''}</div>`).join('')}
          </div>
        </div>
      </div>`;
  } else if (tab === 'weapons') {
    body.innerHTML = `
      <div class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          ${WEAPON_RANGES.map((r) => `
            <div class="pd-card rounded p-2.5">
              <div class="font-semibold ink">${escapeHtml(r.name)} <span class="font-mono text-[10px] ochre">(${escapeHtml(r.dist)})</span></div>
              <div class="text-[11px] ink-dim mt-0.5">${escapeHtml(r.desc)}</div>
            </div>`).join('')}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          ${WEAPON_PROPERTIES.map((p) => `
            <div class="pd-card rounded p-2">
              <span class="font-semibold ink">${escapeHtml(p.name)}:</span>
              <span class="text-[11px] ink-dim"> ${escapeHtml(p.desc)}</span>
            </div>`).join('')}
        </div>
      </div>`;
  } else if (tab === 'vehicles') {
    body.innerHTML = `
      <div class="space-y-3">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div class="pd-card rounded p-2.5"><strong class="ochre">1. Manobrar (1 Ação):</strong> Destreza + Condução/Náutica para cruzar bloqueios, curvas fechadas ou terreno difícil.</div>
          <div class="pd-card rounded p-2.5"><strong class="ochre">2. Acelerar / Fugir (2 Ações):</strong> dobra o deslocamento na rodada; consome +1 Combustível se mantido em perseguição.</div>
          <div class="pd-card rounded p-2.5"><strong class="ochre">3. Atropelar / Colidir (2 Ações):</strong> causa <strong>RB + Impacto</strong> no alvo; veículo sofre metade do dano (reduzido pela Blindagem/PP).</div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          ${VEHICLES_DATA.map((v) => `
            <div class="pd-card rounded p-2.5 space-y-1">
              <div class="flex items-center justify-between">
                <strong class="ink">${escapeHtml(v.name)}</strong>
                <span class="font-mono text-[10px] ochre">${v.maxPv} PV · ${v.pp} PP</span>
              </div>
              <div class="font-mono text-[10px] ink-mute">Passag: ${escapeHtml(v.passengers)} · Carga: ${v.slots} slots · Mov: ${escapeHtml(v.move)} · Imp: ${escapeHtml(v.impact)}</div>
              <div class="text-[11px] ink-dim">${escapeHtml(v.traits)}</div>
            </div>`).join('')}
        </div>
      </div>`;
  }
}

function renderPage4() {
  renderGmCompendium(activeGmCompTab);

  // Estilo de Apocalipse
  const styleSelect = document.getElementById('apocalypse-style-select');
  styleSelect.value = masterState.apocalypseStyle || 'tlou';
  const styleObj = APOCALYPSE_STYLES.find((s) => s.id === styleSelect.value) || APOCALYPSE_STYLES[0];
  document.getElementById('apocalypse-style-desc').textContent = styleObj.summary;

  // NPCs
  const npcList = document.getElementById('npc-relations-list');
  npcList.innerHTML =
    (masterState.npcs || []).length === 0
      ? `<div class="text-xs ink-mute italic">Nenhum NPC/Facção registrado.</div>`
      : (masterState.npcs || [])
          .map(
            (n, idx) => `
        <div class="pd-card rounded p-2 flex items-center justify-between gap-2 text-xs">
          <div class="font-semibold ink truncate">${escapeHtml(n.name)}</div>
          <div class="flex items-center gap-1.5">
            <select class="pd-input px-1.5 py-0.5 rounded text-[11px] npc-stage-update" data-idx="${idx}">
              ${NPC_RELATION_STAGES.map((st) => `<option value="${st.id}" ${n.stage === st.id ? 'selected' : ''}>${escapeHtml(st.name)}</option>`).join('')}
            </select>
            <button class="pd-btn px-2 py-0.5 rounded text-[11px] remove-npc-btn" data-idx="${idx}">✕</button>
          </div>
        </div>`
          )
          .join('');

  // Ameaças Ativas
  const threatsCont = document.getElementById('active-threats-list');
  threatsCont.innerHTML =
    (masterState.threats || []).length === 0
      ? `<div class="text-xs ink-mute italic col-span-full">Nenhuma ameaça ativa na cena.</div>`
      : (masterState.threats || [])
          .map((t, idx) => {
            const traitObjs = (t.traits || []).map((tid) => THREAT_TRAITS.find((x) => x.id === tid)).filter(Boolean);
            return `
            <div class="pd-card rounded-lg p-3 space-y-2 border-red-900/50">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <div class="font-display text-base font-bold ink uppercase">${escapeHtml(t.name)}</div>
                  <div class="text-[11px] font-mono ink-dim">Guarda ${t.guard} · Mov ${t.move || '6m (4q)'} · Atq ${escapeHtml(t.atk)}</div>
                </div>
                <button class="pd-btn px-2 py-0.5 rounded text-[11px] accent remove-threat-btn" data-idx="${idx}">✕</button>
              </div>
              <div class="flex items-center gap-3 text-xs">
                <div class="flex items-center gap-1.5 badge-neutral px-2 py-1 rounded">
                  <span class="font-mono accent font-bold">PV:</span>
                  <button class="pd-btn px-1.5 rounded threat-pv-btn" data-idx="${idx}" data-delta="-1">-</button>
                  <span class="font-mono font-bold ink">${t.pv} / ${t.maxPv}</span>
                  <button class="pd-btn px-1.5 rounded threat-pv-btn" data-idx="${idx}" data-delta="1">+</button>
                </div>
                <div class="flex items-center gap-1.5 badge-neutral px-2 py-1 rounded">
                  <span class="font-mono ochre font-bold">PP:</span>
                  <button class="pd-btn px-1.5 rounded threat-pp-btn" data-idx="${idx}" data-delta="-1">-</button>
                  <span class="font-mono font-bold ink">${t.pp}</span>
                  <button class="pd-btn px-1.5 rounded threat-pp-btn" data-idx="${idx}" data-delta="1">+</button>
                </div>
              </div>
              ${
                traitObjs.length > 0
                  ? `<div class="text-[11px] ink-dim space-y-0.5 pt-1 border-t hairline">
                      ${traitObjs.map((tr) => `<div><strong class="ochre">${escapeHtml(tr.name)}:</strong> ${escapeHtml(tr.desc)}</div>`).join('')}
                    </div>`
                  : ''
              }
            </div>`;
          })
          .join('');
}

// =============================================================================
// CRIADOR DE SOBREVIVENTE (4 ETAPAS)
// =============================================================================
function openCreator() {
  const firstArch = Object.values(ARQUETIPOS)[0];
  creatorDraft = {
    name: '',
    player: '',
    archetype: firstArch.id,
    attributes: { fisico: 'd10', destreza: 'd8', acuidade: 'd6', intelecto: 'd6', espirito: 'd4' },
    freeSkills: [],
    promoteSkill: '',
    traits: [],
    traitChoices: { habilidoso: 'mecanica', especialista_marcial: 'laminas' },
    convertUnspentToSkill: ''
  };
  creatorStep = 1;
  document.getElementById('modal-creator').classList.remove('hidden');
  renderCreatorStep();
}

function renderCreatorStep() {
  document.getElementById('creator-step-title').textContent = `Etapa ${creatorStep}/4`;
  const body = document.getElementById('creator-body');
  const prevBtn = document.getElementById('btn-creator-prev');
  const nextBtn = document.getElementById('btn-creator-next');
  const finBtn = document.getElementById('btn-creator-finish');

  prevBtn.disabled = creatorStep === 1;
  nextBtn.classList.toggle('hidden', creatorStep === 4);
  finBtn.classList.toggle('hidden', creatorStep !== 4);

  if (creatorStep === 1) {
    const arch = ARQUETIPOS[creatorDraft.archetype] || Object.values(ARQUETIPOS)[0];
    creatorDraft.archetype = arch.id;
    body.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label class="block ink-dim mb-1">Nome do Sobrevivente</label>
          <input id="cr-name" type="text" class="pd-input w-full px-3 py-2" value="${escapeHtml(creatorDraft.name)}" placeholder="Ex: Mariana Costa" />
        </div>
        <div>
          <label class="block ink-dim mb-1">Jogador</label>
          <input id="cr-player" type="text" class="pd-input w-full px-3 py-2" value="${escapeHtml(creatorDraft.player)}" placeholder="Seu nome" />
        </div>
      </div>
      <div class="space-y-2 text-xs">
        <div class="flex items-center justify-between gap-2">
          <label class="ink-dim">Escolha o Arquétipo</label>
          <input id="cr-arch-search" type="text" class="pd-input px-2.5 py-1 text-xs w-44" placeholder="Filtrar arquétipo..." />
        </div>
        <div id="cr-arch-grid" class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto scroll-thin pr-1">
          ${Object.values(ARQUETIPOS).map((a) => {
            const active = a.id === creatorDraft.archetype;
            return `<button type="button" class="text-left px-2.5 py-2 rounded-lg border text-xs transition cr-arch-card ${active ? 'pill-active font-semibold' : 'bg-white/[0.03] hairline ink-dim hover:bg-white/[0.07]'}" data-arch="${a.id}" data-name="${escapeHtml(a.name.toLowerCase())}">
              <div class="truncate">${escapeHtml(a.name)}</div>
              <div class="text-[10px] ink-mute truncate">${escapeHtml(a.abilityName)}</div>
            </button>`;
          }).join('')}
        </div>
      </div>
      <div class="pd-card p-3 text-xs space-y-1">
        <div class="font-semibold ochre">${escapeHtml(arch.name)} — ${escapeHtml(arch.abilityName)}</div>
        <p class="ink-dim">${escapeHtml(arch.abilityDesc)}</p>
        <div class="text-[11px] font-mono ink-dim pt-1">
          Perícias: ${Object.entries(arch.skills).map(([k, v]) => `${SKILLS_DATA.find((s) => s.id === k)?.name || k} (${v})`).join(' · ')}
        </div>
      </div>
    `;
    document.getElementById('cr-name').addEventListener('input', (e) => (creatorDraft.name = e.target.value));
    document.getElementById('cr-player').addEventListener('input', (e) => (creatorDraft.player = e.target.value));
    document.getElementById('cr-arch-search').addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('.cr-arch-card').forEach((card) => {
        card.classList.toggle('hidden', q && !card.dataset.name.includes(q));
      });
    });
    document.getElementById('cr-arch-grid').addEventListener('click', (e) => {
      const card = e.target.closest('.cr-arch-card');
      if (!card) return;
      creatorDraft.archetype = card.dataset.arch;
      creatorDraft.freeSkills = [];
      creatorDraft.promoteSkill = '';
      renderCreatorStep();
    });
  } else if (creatorStep === 2) {
    body.innerHTML = `
      <p class="text-xs ink-dim">Distribua o array padrão <strong class="font-mono ochre">d10, d8, d6, d6, d4</strong> entre os 5 Atributos:</p>
      <div class="grid grid-cols-1 sm:grid-cols-5 gap-2">
        ${ATTRIBUTES.map((a) => `
          <div class="pd-card rounded p-3 text-center space-y-2">
            <div class="font-display text-sm font-bold uppercase ink">${a.name}</div>
            <select class="pd-input w-full px-2 py-1.5 rounded font-mono text-xs text-center cr-attr-sel" data-attr="${a.id}">
              ${['d10', 'd8', 'd6', 'd4'].map((d) => `<option value="${d}" ${creatorDraft.attributes[a.id] === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>`).join('')}
      </div>
      <p class="text-[11px] ink-dim">Dica: verifique se tem exatamente 1× d10, 1× d8, 2× d6 e 1× d4.</p>
    `;
    body.querySelectorAll('.cr-attr-sel').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        creatorDraft.attributes[e.target.dataset.attr] = e.target.value;
      });
    });
  } else if (creatorStep === 3) {
    const arch = ARQUETIPOS[creatorDraft.archetype];
    const archSkillIds = Object.keys(arch.skills);
    const maxFree = creatorDraft.promoteSkill ? 4 : 6;
    const trainedD6 = [...archSkillIds.filter((k) => arch.skills[k] === 'd6'), ...creatorDraft.freeSkills];

    body.innerHTML = `
      <div class="text-xs ink-dim space-y-1">
        <p>Escolha até <strong class="ochre">${maxFree} Perícias Livres (d6)</strong>. Você pode trocar 2 escolhas livres para promover 1 perícia treinada de d6 para d8.</p>
        <div class="flex items-center gap-2 pt-1">
          <span class="ink-dim">Promover 1 perícia d6 → d8 (custa 2 escolhas):</span>
          <select id="cr-promote-sel" class="pd-input px-2 py-1 rounded text-xs">
            <option value="">Nenhuma (6 escolhas livres)</option>
            ${trainedD6.map((sid) => `<option value="${sid}" ${creatorDraft.promoteSkill === sid ? 'selected' : ''}>${SKILLS_DATA.find((s) => s.id === sid)?.name || sid}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-64 overflow-y-auto scroll-thin">
        ${SKILLS_DATA.filter((s) => !archSkillIds.includes(s.id))
          .map((s) => {
            const checked = creatorDraft.freeSkills.includes(s.id);
            return `
            <label class="pd-card rounded p-2 flex items-center gap-2 text-xs cursor-pointer ${checked ? 'border-amber-500/40 bg-amber-500/10' : ''}">
              <input type="checkbox" class="accent-amber-500 cr-free-skill" value="${s.id}" ${checked ? 'checked' : ''} />
              <span class="truncate">${escapeHtml(s.name)}</span>
            </label>`;
          })
          .join('')}
      </div>
    `;
    document.getElementById('cr-promote-sel').addEventListener('change', (e) => {
      creatorDraft.promoteSkill = e.target.value;
      if (creatorDraft.promoteSkill && creatorDraft.freeSkills.length > 4) {
        creatorDraft.freeSkills = creatorDraft.freeSkills.slice(0, 4);
      }
      renderCreatorStep();
    });
    body.querySelectorAll('.cr-free-skill').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const val = e.target.value;
        if (e.target.checked) {
          if (creatorDraft.freeSkills.length >= maxFree) {
            e.target.checked = false;
            return showToast(`Limite de ${maxFree} perícias livres atingido.`, 'warn');
          }
          creatorDraft.freeSkills.push(val);
        } else {
          creatorDraft.freeSkills = creatorDraft.freeSkills.filter((x) => x !== val);
        }
        renderCreatorStep();
      });
    });
  } else if (creatorStep === 4) {
    let bal = 2;
    creatorDraft.traits.forEach((tid) => {
      const t = ALL_TRAITS.find((x) => x.id === tid);
      if (t) bal -= t.cost;
    });

    body.innerHTML = `
      <div class="flex items-center justify-between text-xs">
        <span class="ink-dim">Saldo inicial: <strong>+2 pts</strong> · Máximo <strong>4 traços</strong> · Saldo final ≥ 0.</span>
        <span class="font-mono font-bold ${bal < 0 ? 'accent' : 'ochre'}">Saldo: ${bal >= 0 ? '+' : ''}${bal} (${creatorDraft.traits.length}/4)</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto scroll-thin">
        ${ALL_TRAITS.map((t) => {
          const checked = creatorDraft.traits.includes(t.id);
          let extraPicker = '';
          if (checked && t.id === 'habilidoso') {
            const cur = creatorDraft.traitChoices?.habilidoso || 'mecanica';
            extraPicker = `
              <div class="mt-1.5">
                <select class="pd-input w-full px-2 py-1 text-[11px] font-mono cr-trait-choice" data-trait="habilidoso">
                  ${TECHNICAL_SKILLS.map((sid) => {
                    const sk = SKILLS_DATA.find((x) => x.id === sid);
                    return `<option value="${sid}" ${cur === sid ? 'selected' : ''}>Técnica (+1): ${escapeHtml(sk?.name || sid)}</option>`;
                  }).join('')}
                </select>
              </div>`;
          } else if (checked && t.id === 'especialista_marcial') {
            const cur = creatorDraft.traitChoices?.especialista_marcial || 'laminas';
            extraPicker = `
              <div class="mt-1.5">
                <select class="pd-input w-full px-2 py-1 text-[11px] font-mono cr-trait-choice" data-trait="especialista_marcial">
                  ${COMBAT_SKILLS.map((sid) => {
                    const sk = SKILLS_DATA.find((x) => x.id === sid);
                    return `<option value="${sid}" ${cur === sid ? 'selected' : ''}>Combate (+1): ${escapeHtml(sk?.name || sid)}</option>`;
                  }).join('')}
                </select>
              </div>`;
          }
          return `
          <div class="pd-card p-2.5 flex items-start gap-2 text-xs ${checked ? 'badge-ok' : ''}">
            <input type="checkbox" class="mt-0.5 accent-current cr-trait-chk cursor-pointer" value="${t.id}" ${checked ? 'checked' : ''} />
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-semibold ink">${escapeHtml(t.name)}</span>
                <span class="font-mono text-[10px] ${t.type === 'positive' ? 'pine' : 'accent'}">(${t.cost > 0 ? `+${t.cost}` : t.cost})</span>
              </div>
              <div class="text-[10px] ink-dim mt-0.5">${escapeHtml(t.desc)}</div>
              ${extraPicker}
            </div>
          </div>`;
        }).join('')}
      </div>
      ${
        bal > 0
          ? `<div class="pd-card rounded p-2.5 text-xs ink-dim">
              Você tem <strong>${bal} ponto(s) sobrando</strong>: pode guardar até 2 pts para Evolução (3 pts = 1 Evolução) ou converter 1 pt para desbloquear 1 perícia em d6:
              <select id="cr-unspent-skill" class="pd-input w-full mt-1.5 px-2 py-1 rounded text-xs">
                <option value="">Guardar pontos para Evolução (máx. 2 pts)</option>
                ${SKILLS_DATA.map((s) => `<option value="${s.id}" ${creatorDraft.convertUnspentToSkill === s.id ? 'selected' : ''}>Desbloquear ${escapeHtml(s.name)} em d6 (-1 pt)</option>`).join('')}
              </select>
            </div>`
          : ''
      }
    `;
    body.querySelectorAll('.cr-trait-chk').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const val = e.target.value;
        if (e.target.checked) {
          if (creatorDraft.traits.length >= 4) {
            e.target.checked = false;
            return showToast('Máximo de 4 traços na criação.', 'warn');
          }
          creatorDraft.traits.push(val);
        } else {
          creatorDraft.traits = creatorDraft.traits.filter((x) => x !== val);
        }
        renderCreatorStep();
      });
    });
    body.querySelectorAll('.cr-trait-choice').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        creatorDraft.traitChoices = creatorDraft.traitChoices || {};
        creatorDraft.traitChoices[e.target.dataset.trait] = e.target.value;
      });
    });
    document.getElementById('cr-unspent-skill')?.addEventListener('change', (e) => {
      creatorDraft.convertUnspentToSkill = e.target.value;
    });
  }
}

function finishCreator() {
  let bal = 2;
  creatorDraft.traits.forEach((tid) => {
    const t = ALL_TRAITS.find((x) => x.id === tid);
    if (t) bal -= t.cost;
  });
  if (bal < 0) return showToast('Saldo de traços não pode ser negativo!', 'error');

  const arch = ARQUETIPOS[creatorDraft.archetype];
  const skills = {};
  SKILLS_DATA.forEach((s) => (skills[s.id] = 'd4'));
  Object.entries(arch.skills).forEach(([k, v]) => (skills[k] = v));
  creatorDraft.freeSkills.forEach((sid) => (skills[sid] = 'd6'));
  if (creatorDraft.promoteSkill && skills[creatorDraft.promoteSkill] === 'd6') {
    skills[creatorDraft.promoteSkill] = 'd8';
  }
  let evoPoints = Math.min(2, Math.max(0, bal));
  if (bal > 0 && creatorDraft.convertUnspentToSkill) {
    skills[creatorDraft.convertUnspentToSkill] = 'd6';
    evoPoints = Math.min(2, Math.max(0, bal - 1));
  }

  const newChar = createDefaultSurvivor({
    name: creatorDraft.name.trim() || 'Sobrevivente Sem Nome',
    player: creatorDraft.player.trim(),
    archetype: creatorDraft.archetype,
    attributes: { ...creatorDraft.attributes },
    skills,
    traits: [...creatorDraft.traits],
    traitChoices: { ...(creatorDraft.traitChoices || { habilidoso: 'mecanica', especialista_marcial: 'laminas' }) },
    evoPoints
  });

  library.unshift(newChar);
  activeId = newChar.id;
  saveToStorage();
  document.getElementById('modal-creator').classList.add('hidden');
  if (typeof window.__openSheetFn === 'function') window.__openSheetFn(newChar.id);
  else renderAll();
  showToast(`Sobrevivente "${newChar.name}" criado!`);
}

// =============================================================================
// INICIALIZAÇÃO DE SELETORES & EVENTOS
// =============================================================================
function populateStaticSelects() {
  const archOpts = Object.values(ARQUETIPOS)
    .map((a) => `<option value="${a.id}">${escapeHtml(a.name)}</option>`)
    .join('');
  document.getElementById('char-archetype').innerHTML = archOpts;
  const libArchFilter = document.getElementById('lib-filter-arch');
  if (libArchFilter) {
    libArchFilter.innerHTML = '<option value="all">Todos os Arquétipos</option>' + archOpts;
  }

  document.getElementById('select-creation-trait').innerHTML = ALL_TRAITS.map(
    (t) => `<option value="${t.id}">${escapeHtml(t.name)} (${t.cost > 0 ? `+${t.cost}` : t.cost} pts)</option>`
  ).join('');

  refreshCatalogSelect();



  document.getElementById('apocalypse-style-select').innerHTML = APOCALYPSE_STYLES.map(
    (s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`
  ).join('');

  document.getElementById('npc-stage-input').innerHTML = NPC_RELATION_STAGES.map(
    (st) => `<option value="${st.id}">${escapeHtml(st.name)}</option>`
  ).join('');

  document.getElementById('bestiary-preset-select').innerHTML = BESTIARY_PRESETS.map(
    (b, idx) => `<option value="${idx}">${escapeHtml(b.name)} (${b.pv} PV)</option>`
  ).join('');

  const sevSel = document.getElementById('severe-injury-manual-select');
  if (sevSel) {
    sevSel.innerHTML = SEVERE_INJURIES_TABLE.map(
      (inj) => `<option value="${inj.roll}">${inj.roll}. ${escapeHtml(inj.name)}</option>`
    ).join('');
  }

  const facSel = document.getElementById('faction-preset-select');
  if (facSel) {
    facSel.innerHTML = FACTIONS_PRESETS.map(
      (f, idx) => `<option value="${idx}">${escapeHtml(f.name)}</option>`
    ).join('');
  }

  document.getElementById('threat-chassis-select').innerHTML = Object.entries(THREAT_CHASSIS)
    .map(([k, v]) => `<option value="${k}">${escapeHtml(v.name)} (${v.pv} PV, até ${v.maxTraits} traços)</option>`)
    .join('');

  document.getElementById('threat-profile-select').innerHTML = Object.entries(THREAT_PROFILES)
    .map(([k, v]) => `<option value="${k}">${escapeHtml(v.name)}</option>`)
    .join('');

  document.getElementById('threat-traits-picker').innerHTML = THREAT_TRAITS.map(
    (tr) => `
    <label class="pd-card rounded px-2 py-1 flex items-center gap-1 text-[11px] cursor-pointer">
      <input type="checkbox" class="accent-red-500 threat-trait-chk" value="${tr.id}" />
      <span>${escapeHtml(tr.name)}</span>
    </label>`
  ).join('');
}

let catalogModalCategory = 'all';
function refreshCatalogSelect() {
  const listEl = document.getElementById('catalog-items-list');
  if (!listEl) return;
  const q = (document.getElementById('catalog-search-input')?.value || '').trim().toLowerCase();
  const items = CATALOG_ITEMS.filter((i) => {
    const matchCat = catalogModalCategory === 'all' || i.category === catalogModalCategory;
    const matchQ = !q || i.name.toLowerCase().includes(q) || (i.prop || '').toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  if (items.length === 0) {
    listEl.innerHTML = '<div class="text-center text-xs ink-mute py-8">Nenhum item encontrado.</div>';
    return;
  }

  listEl.innerHTML = items.map((i) => {
    const meta = i.dmgBonus !== undefined ? `Dano RB${i.dmgBonus > 0 ? `+${i.dmgBonus}` : ''}` : (i.guardBonus ? `+${i.guardBonus} Guarda` : '');
    const desc = [meta, i.prop].filter(Boolean).join(' · ');
    return `
      <div class="pd-card pd-card-hover px-3 py-2.5 flex items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="font-medium ink text-xs truncate">${escapeHtml(i.name)}</span>
            <span class="text-[10px] font-mono ink-dim shrink-0">${i.slots} slot${i.slots === 1 ? '' : 's'}</span>
          </div>
          <div class="text-[11px] ink-dim truncate mt-0.5">
            <span class="ochre/90">${escapeHtml(i.category)}</span>${desc ? ` · ${escapeHtml(desc)}` : ''}
          </div>
        </div>
        <button class="pd-btn-primary px-3 py-1.5 text-xs shrink-0 quick-add-catalog-btn" data-id="${i.id}">+</button>
      </div>`;
  }).join('');
}

function updateSidebarCard() {
  const char = getActiveSurvivor();
  if (!char) return;
  const maxCond = getMaxCondition(char);
  const maxPanic = getMaxPanic(char);
  const initials = (char.name || 'PD')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  const el = (id) => document.getElementById(id);
  if (el('sb-avatar')) el('sb-avatar').textContent = initials || 'PD';
  if (el('sb-name')) el('sb-name').textContent = char.name || 'Sem Nome';
  if (el('sb-arch')) el('sb-arch').textContent = ARQUETIPOS[char.archetype]?.name || 'Sobrevivente';
  if (el('sb-cond-txt')) el('sb-cond-txt').textContent = `${char.condition || 0}/${maxCond}`;
  if (el('sb-cond-bar')) el('sb-cond-bar').style.width = `${Math.min(100, Math.round(((char.condition || 0) / maxCond) * 100))}%`;
  if (el('sb-panic-txt')) el('sb-panic-txt').textContent = `${char.panic || 0}/${maxPanic}`;
  if (el('sb-panic-bar')) el('sb-panic-bar').style.width = `${Math.min(100, Math.round(((char.panic || 0) / maxPanic) * 100))}%`;
}

function renderAll() {
  document.getElementById('library-count').textContent = library.length;
  updateSidebarCard();
  renderPage1();
  renderPage2();
  renderPage4();
  if (typeof window.__renderLibFn === 'function') window.__renderLibFn();
}

function bindEvents() {
  function switchTab(tabId) {
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-page').forEach((p) => p.classList.add('hidden'));
    document.querySelectorAll(`.nav-item[data-tab="${tabId}"]`).forEach((el) => el.classList.add('active'));
    const targetPage = document.getElementById(tabId);
    if (targetPage) targetPage.classList.remove('hidden');
    if (tabId === 'page-library' && typeof window.__renderLibFn === 'function') {
      window.__renderLibFn();
    }
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('attr-focus-tabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.attr-tab-btn');
    if (!btn) return;
    attrFocus = btn.dataset.attr;
    document.querySelectorAll('.attr-tab-btn').forEach((b) => b.classList.remove('active', 'pill-active'));
    btn.classList.add('active', 'pill-active');
    renderAttributesAndSkills();
  });


  // Fechar modais
  document.querySelectorAll('.modal-close').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.closest('.fixed').classList.add('hidden');
    });
  });

  // Top buttons
  document.getElementById('btn-open-creator').addEventListener('click', openCreator);
  document.getElementById('btn-menu-new-char')?.addEventListener('click', openCreator);
  document.getElementById('btn-menu-library')?.addEventListener('click', () => {
    if (typeof window.__showLibraryFn === 'function') window.__showLibraryFn();
  });
  document.getElementById('btn-creator-prev').addEventListener('click', () => {
    if (creatorStep > 1) {
      creatorStep--;
      renderCreatorStep();
    }
  });
  document.getElementById('btn-creator-next').addEventListener('click', () => {
    if (creatorStep < 4) {
      creatorStep++;
      renderCreatorStep();
    }
  });
  document.getElementById('btn-creator-finish').addEventListener('click', finishCreator);

  function showLibraryView() {
    document.body.classList.remove('in-sheet');
    document.getElementById('global-menu-popover')?.classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('view-library')?.classList.remove('hidden');
    document.getElementById('view-sheet')?.classList.add('hidden');
    document.getElementById('page-4')?.classList.add('hidden');
    document.getElementById('view-settlement')?.classList.add('hidden');
    document.getElementById('btn-back-library')?.classList.add('hidden');
    document.getElementById('brand-logo')?.classList.remove('hidden');
    document.getElementById('sheet-nav')?.classList.add('hidden');
    document.getElementById('btn-open-master')?.classList.remove('hidden');
    document.getElementById('btn-export-json')?.classList.add('hidden');
    document.getElementById('btn-print')?.classList.add('hidden');
    renderLibraryGrid();
  }

  function openSheetView(charId) {
    document.body.classList.add('in-sheet');
    if (charId) {
      activeId = charId;
      saveToStorage(false);
    }
    document.getElementById('view-library')?.classList.add('hidden');
    document.getElementById('page-4')?.classList.add('hidden');
    document.getElementById('view-settlement')?.classList.add('hidden');
    document.getElementById('view-sheet')?.classList.remove('hidden');
    document.getElementById('btn-back-library')?.classList.remove('hidden');
    document.getElementById('brand-logo')?.classList.add('hidden');
    document.getElementById('sheet-nav')?.classList.remove('hidden');
    document.getElementById('btn-open-master')?.classList.add('hidden');
    document.getElementById('btn-export-json')?.classList.remove('hidden');
    document.getElementById('btn-print')?.classList.remove('hidden');
    switchTab('page-1');
    renderAll();
  }

  function openMasterView() {
    document.body.classList.remove('in-sheet');
    document.getElementById('view-library')?.classList.add('hidden');
    document.getElementById('view-sheet')?.classList.add('hidden');
    document.getElementById('page-4')?.classList.remove('hidden');
    document.getElementById('btn-back-library')?.classList.remove('hidden');
    document.getElementById('brand-logo')?.classList.add('hidden');
    document.getElementById('sheet-nav')?.classList.add('hidden');
    document.getElementById('btn-open-master')?.classList.add('hidden');
    renderPage4();
  }

  function renderLibraryGrid() {
    const grid = document.getElementById('library-grid');
    if (!grid) return;
    const query = (document.getElementById('lib-search')?.value || '').trim().toLowerCase();
    const archFilter = document.getElementById('lib-filter-arch')?.value || 'all';

    const items = [...library]
      .filter((c) => {
        const archName = (ARQUETIPOS[c.archetype]?.name || '').toLowerCase();
        const matchQ = !query || (c.name || '').toLowerCase().includes(query) || (c.player || '').toLowerCase().includes(query) || archName.includes(query);
        const matchA = archFilter === 'all' || c.archetype === archFilter;
        return matchQ && matchA;
      })
      .sort((a, b) => (b.updatedTimestamp || 0) - (a.updatedTimestamp || 0));

    if (items.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full pd-panel p-10 text-center space-y-3">
          <div class="text-sm ink-dim">Nenhum sobrevivente registrado.</div>
          <button id="empty-create-btn" class="pd-btn-primary px-4 py-2 text-xs">+ Novo Sobrevivente</button>
        </div>`;
      document.getElementById('empty-create-btn')?.addEventListener('click', openCreator);
      return;
    }

    grid.innerHTML = items.map((c) => {
      const maxCond = getMaxCondition(c);
      const maxPanic = getMaxPanic(c);
      const condPct = Math.min(100, Math.round(((c.condition || 0) / maxCond) * 100));
      const panicPct = Math.min(100, Math.round(((c.panic || 0) / maxPanic) * 100));
      const initials = (c.name || 'S').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
      const archName = ARQUETIPOS[c.archetype]?.name || 'Sobrevivente';
      const guard = getGuard(c);
      const move = getMovement(c);

      const isDying = (c.condition || 0) >= maxCond;
      const isCrisis = (c.panic || 0) >= (maxPanic === 6 ? 3 : 4);
      const statusCls = isDying ? 'status-dying' : isCrisis ? 'status-crisis' : '';
      const statusTxt = isDying
        ? '<span class="font-mono text-[10px] font-bold px-2 py-0.5 badge-danger">MORRENDO</span>'
        : isCrisis
        ? '<span class="font-mono text-[10px] font-bold px-2 py-0.5 badge-warn">CRISE</span>'
        : '<span class="font-mono text-[10px] font-bold px-2 py-0.5 badge-ok">OPERACIONAL</span>';

      const attrStrip = ATTRIBUTES.map((a) => {
        const d = c.attributes?.[a.id] || 'd6';
        return `<span class="px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold ${dieColorClass(d)}">${a.name.slice(0, 3).toUpperCase()} ${d}</span>`;
      }).join('');

      return `
        <div class="dossier-strip ${statusCls} flex flex-col justify-between">
          <div class="dossier-stamp-bar px-4 py-1.5 flex items-center justify-between">
            <span>SOBREVIVENTE</span>
            <span>GUARDA ${guard}</span>
          </div>
          <div class="p-4 sm:p-5 space-y-4">
            <div class="flex items-start justify-between gap-3">
              <button class="text-left flex-1 min-w-0 group open-char-btn" data-id="${c.id}">
                <div class="flex flex-wrap items-center gap-2 mb-1.5">
                  ${statusTxt}
                  <span class="font-mono text-[10px] ink-mute uppercase tracking-wider">${escapeHtml(archName)}</span>
                </div>
                <div class="font-display text-2xl font-bold uppercase tracking-tight ink group-hover:underline decoration-1 underline-offset-4 transition truncate">${escapeHtml(c.name || 'Sem Nome')}</div>
                ${c.player ? `<div class="text-xs ink-dim mt-0.5 truncate">${escapeHtml(c.player)}</div>` : ''}
              </button>
              <div class="shrink-0 w-10 h-10 rounded border border-white/10 bg-white/[0.03] flex items-center justify-center font-display text-sm font-bold ink-dim tracking-wider">${escapeHtml(initials)}</div>
            </div>

            <!-- 5 Atributos cromáticos d4–d12 -->
            <div class="flex flex-wrap gap-1.5">
              ${attrStrip}
            </div>

            <div class="grid grid-cols-2 gap-3 text-[11px] font-mono">
              <div>
                <div class="flex justify-between ink-dim mb-1"><span>COND</span><span class="accent">${c.condition || 0}/${maxCond}</span></div>
                <div class="mini-bar-track"><div class="mini-bar-fill-cond" style="width:${condPct}%"></div></div>
              </div>
              <div>
                <div class="flex justify-between ink-dim mb-1"><span>PÂNICO</span><span class="ochre">${c.panic || 0}/${maxPanic}</span></div>
                <div class="mini-bar-track"><div class="mini-bar-fill-panic" style="width:${panicPct}%"></div></div>
              </div>
            </div>
          </div>

          <div class="px-4 py-2.5 dossier-footer flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2.5 font-mono text-[11px] ink-dim">
              <button class="pd-btn-primary px-3 py-1 text-xs open-char-btn" data-id="${c.id}">Abrir Ficha</button>
              <span>Guarda <strong class="ink">${guard}</strong></span>
              <span class="pine font-bold">Evo ${c.evoPoints || 0}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button class="pd-btn px-2 py-0.5 text-[11px] duplicate-char-btn" data-id="${c.id}">Copiar</button>
              <button class="pd-btn px-2 py-0.5 text-[11px] export-char-btn" data-id="${c.id}">JSON</button>
              <button class="pd-btn-danger px-2 py-0.5 text-[11px] delete-char-btn" data-id="${c.id}">Excluir</button>
            </div>
          </div>
        </div>`;
    }).join('');
  }

  window.__renderLibFn = renderLibraryGrid;
  window.__openSheetFn = openSheetView;
  window.__showLibraryFn = showLibraryView;

  document.getElementById('btn-back-library')?.addEventListener('click', showLibraryView);
  document.getElementById('btn-mobile-back-lib')?.addEventListener('click', showLibraryView);
  document.getElementById('btn-open-master')?.addEventListener('click', openMasterView);
  document.getElementById('lib-search')?.addEventListener('input', renderLibraryGrid);
  document.getElementById('lib-filter-arch')?.addEventListener('change', renderLibraryGrid);
  document.getElementById('lib-btn-export-all')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(library, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ProjetoDeclinio_Backup_${library.length}_fichas.json`;
    a.click();
    showToast(`Backup de ${library.length} ficha(s) exportado!`);
  });

  document.getElementById('library-grid')?.addEventListener('click', (e) => {
    const openBtn = e.target.closest('.open-char-btn');
    const dup = e.target.closest('.duplicate-char-btn');
    const exp = e.target.closest('.export-char-btn');
    const del = e.target.closest('.delete-char-btn');
    if (openBtn) {
      openSheetView(openBtn.dataset.id);
    } else if (dup) {
      const orig = library.find((c) => c.id === dup.dataset.id);
      if (!orig) return;
      const copy = {
        ...JSON.parse(JSON.stringify(orig)),
        id: uid(),
        name: `${orig.name || 'Sobrevivente'} (Cópia)`,
        updatedTimestamp: Date.now()
      };
      library.unshift(copy);
      saveToStorage();
      renderLibraryGrid();
      showToast('Ficha duplicada!');
    } else if (exp) {
      const c = library.find((x) => x.id === exp.dataset.id);
      if (!c) return;
      const blob = new Blob([JSON.stringify(c, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${(c.name || 'sobrevivente').replace(/\s+/g, '_')}.json`;
      a.click();
    } else if (del) {
      const id = del.dataset.id;
      if (del.dataset.confirm !== '1') {
        del.dataset.confirm = '1';
        del.textContent = 'Confirmar?';
        del.classList.add('pd-btn-primary');
        setTimeout(() => {
          if (del.isConnected && del.dataset.confirm === '1') {
            del.dataset.confirm = '';
            del.textContent = 'Excluir';
            del.classList.remove('pd-btn-primary');
          }
        }, 3500);
        return;
      }
      library = library.filter((c) => c.id !== id);
      if (!deletedIds.includes(id)) deletedIds.push(id);
      if (activeId === id) activeId = library[0]?.id || null;
      saveToStorage(false);
      if (currentUser && cloudAPI) cloudAPI.deleteSurvivor(currentUser.uid, id);
      renderLibraryGrid();
      renderAll();
      showToast('Sobrevivente excluído.');
    }
  });

  // Fechar modais clicando fora do painel
  ['modal-roll-result', 'modal-roller', 'modal-catalog', 'modal-creator', 'modal-evo'].forEach((mid) => {
    const m = document.getElementById(mid);
    m?.addEventListener('click', (e) => {
      if (e.target === m) m.classList.add('hidden');
    });
  });

  // Pop-up Rolar Novamente & Rolador Livre
  document.getElementById('btn-reroll-last')?.addEventListener('click', () => {
    if (!lastRollArgs) return;
    performSkillRoll(lastRollArgs.label, lastRollArgs.attrId, lastRollArgs.skillId, lastRollArgs.extraSteps, lastRollArgs.extraFlat);
  });
  document.getElementById('btn-open-roller')?.addEventListener('click', () => {
    document.getElementById('modal-roller')?.classList.remove('hidden');
  });
  document.querySelectorAll('.quick-die').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sides = Number(btn.dataset.die);
      const r = rollDie(sides);
      const resEl = document.getElementById('quick-die-result');
      if (resEl) resEl.innerHTML = `<span class="text-xs ink-dim block font-mono">1d${sides}</span><span class="font-display text-4xl font-extrabold" style="color:${dieHexColor('d'+sides)}">${r}</span>`;
    });
  });

  // Exportar / Importar JSON / Imprimir
  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const blob = new Blob([JSON.stringify(char, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(char.name || 'sobrevivente').replace(/\s+/g, '_')}.json`;
    a.click();
    showToast('Ficha exportada em JSON.');
  });
  document.getElementById('input-import-json')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming = Array.isArray(parsed) ? parsed : [parsed];
        let added = 0;
        incoming.forEach((obj) => {
          if (obj && typeof obj === 'object' && obj.attributes) {
            const clean = createDefaultSurvivor({ ...obj, id: uid(), updatedTimestamp: Date.now() });
            library.unshift(clean);
            added++;
          }
        });
        if (added > 0) {
          activeId = library[0].id;
          saveToStorage();
          renderLibraryGrid();
          renderAll();
          showToast(`${added} ficha(s) importada(s)!`);
        } else {
          showToast('Arquivo JSON inválido.', 'error');
        }
      } catch {
        showToast('Erro ao ler arquivo JSON.', 'error');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });
  document.getElementById('btn-print')?.addEventListener('click', () => window.print());

  // Identidade da Ficha
  document.getElementById('char-name')?.addEventListener('input', (e) => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.name = e.target.value;
    saveToStorage();
  });
  document.getElementById('char-player')?.addEventListener('input', (e) => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.player = e.target.value;
    saveToStorage();
  });
  document.getElementById('char-archetype')?.addEventListener('change', (e) => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.archetype = e.target.value;
    saveToStorage();
    renderAll();
  });

  // Condição, Morrendo, Dano & Pânico
  document.getElementById('condition-pips')?.addEventListener('click', (e) => {
    const pip = e.target.closest('.cond-pip-btn');
    if (!pip) return;
    const char = getActiveSurvivor();
    if (!char) return;
    const val = Number(pip.dataset.val);
    char.condition = char.condition === val ? val - 1 : val;
    if (char.condition < getMaxCondition(char)) char.dyingRounds = 0;
    saveToStorage();
    renderPage1();
  });
  document.getElementById('btn-dying-next-round')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.dyingRounds = (char.dyingRounds || 0) + 1;
    saveToStorage();
    renderPage1();
  });
  document.getElementById('btn-stabilize-roll')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const res = performSkillRoll('Estabilizar (Vigor)', 'fisico', 'vigor');
    if (res.success) {
      char.dyingRounds = 0;
      char.condition = Math.max(0, getMaxCondition(char) - 1);
      saveToStorage();
      renderPage1();
    }
  });
  document.getElementById('btn-apply-dmg')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const dmg = Number(document.getElementById('dmg-incoming-input')?.value || 0);
    const [m, mod, sev] = getThresholds(char);
    let add = 0;
    let label = 'Sem efeito';
    if (dmg >= sev) { add = 3; label = `Severo (+3 Condição)`; }
    else if (dmg >= mod) { add = 2; label = `Moderado (+2 Condição)`; }
    else if (dmg >= m) { add = 1; label = `Menor (+1 Condição)`; }
    char.condition = Math.min(getMaxCondition(char), (char.condition || 0) + add);
    const fb = document.getElementById('dmg-feedback');
    if (fb) fb.textContent = label;
    saveToStorage();
    renderPage1();
  });

  document.getElementById('panic-pips')?.addEventListener('click', (e) => {
    const pip = e.target.closest('.panic-pip-btn');
    if (!pip) return;
    const char = getActiveSurvivor();
    if (!char) return;
    const val = Number(pip.dataset.val);
    char.panic = char.panic === val ? val - 1 : val;
    saveToStorage();
    renderPage1();
  });
  document.getElementById('btn-roll-resilience')?.addEventListener('click', () => {
    performSkillRoll('Resiliência (Pânico)', 'espirito', 'resiliencia');
  });

  // Contador de Ataques & Armas Prontas
  document.getElementById('btn-atk-plus')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.turn = char.turn || { attacks: 0 };
    char.turn.attacks = (char.turn.attacks || 0) + 1;
    saveToStorage();
    renderPage1();
  });
  document.getElementById('btn-atk-minus')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.turn = char.turn || { attacks: 0 };
    char.turn.attacks = Math.max(0, (char.turn.attacks || 0) - 1);
    saveToStorage();
    renderPage1();
  });
  document.getElementById('btn-atk-reset')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.turn = char.turn || { attacks: 0 };
    char.turn.attacks = 0;
    saveToStorage();
    renderPage1();
  });

  document.getElementById('quick-weapons-list')?.addEventListener('click', (e) => {
    const char = getActiveSurvivor();
    if (!char) return;
    const atkBtn = e.target.closest('.quick-atk-btn');
    const relBtn = e.target.closest('.quick-reload-btn');
    if (atkBtn) {
      const wId = atkBtn.dataset.uid;
      if (wId === 'unarmed') {
        const penaltySteps = -(char.turn?.attacks || 0);
        const res = performSkillRoll('Ataque Desarmado', 'fisico', 'briga', penaltySteps);
        char.turn = char.turn || { attacks: 0 };
        char.turn.attacks = (char.turn.attacks || 0) + 1;
        saveToStorage();
        renderPage1();
        showToast(`Dano Desarmado: ${res.rb}`);
        return;
      }
      const w = char.inventory.find((i) => i.uid === wId);
      if (!w) return;
      if (w.cap && (w.ammo ?? w.cap) <= 0) return showToast('Arma sem munição! Recarregue primeiro.', 'warn');
      const penaltySteps = -(char.turn?.attacks || 0);
      const res = performSkillRoll(`Ataque: ${w.name}`, w.attr || 'fisico', w.skill || 'briga', penaltySteps);
      const totalDmg = res.rb + Number(w.dmgBonus || 0) + Number(w.calib || 0);
      if (w.cap) w.ammo = Math.max(0, (w.ammo ?? w.cap) - 1);
      char.turn = char.turn || { attacks: 0 };
      char.turn.attacks = (char.turn.attacks || 0) + 1;
      saveToStorage();
      renderAll();
      if (res.isFumble && (w.prop || '').includes('Defeito')) {
        showToast(`FALHA CRÍTICA com ${w.name}! Arma travou/quebrou!`, 'error');
      } else {
        showToast(`Dano de ${w.name}: ${totalDmg} (RB ${res.rb} + ${w.dmgBonus || 0} + calib ${w.calib || 0})`);
      }
    } else if (relBtn) {
      const w = char.inventory.find((i) => i.uid === relBtn.dataset.uid);
      if (w && w.cap) {
        w.ammo = w.cap;
        saveToStorage();
        renderAll();
        showToast(`${w.name} recarregada (${w.cap}/${w.cap}).`);
      }
    }
  });

  // Atributos & Perícias (rolagem + edição de dados + filtros)
  document.getElementById('toggle-trained-only')?.addEventListener('change', renderAttributesAndSkills);
  document.getElementById('skill-search')?.addEventListener('input', renderAttributesAndSkills);
  document.getElementById('attributes-skills-grid')?.addEventListener('click', (e) => {
    const skillBtn = e.target.closest('.roll-skill-btn');
    const attrBtn = e.target.closest('.roll-attr-btn');
    if (skillBtn) {
      performSkillRoll(skillBtn.dataset.name, skillBtn.dataset.attr, skillBtn.dataset.skill);
    } else if (attrBtn) {
      performSkillRoll(`Atributo: ${attrBtn.dataset.name}`, attrBtn.dataset.attr, null);
    }
  });
  document.getElementById('attributes-skills-grid')?.addEventListener('change', (e) => {
    const char = getActiveSurvivor();
    if (!char) return;
    if (e.target.classList.contains('attr-die-select')) {
      char.attributes[e.target.dataset.attr] = e.target.value;
      saveToStorage();
      renderAll();
    } else if (e.target.classList.contains('skill-die-select')) {
      char.skills[e.target.dataset.skill] = e.target.value;
      saveToStorage();
      renderAttributesAndSkills();
    }
  });

  // Traços Unificados, Evolução & Descanso
  document.getElementById('btn-evo-plus')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.evoPoints = (char.evoPoints || 0) + 1;
    saveToStorage();
    renderPage2();
  });
  document.getElementById('btn-evo-minus')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.evoPoints = Math.max(0, (char.evoPoints || 0) - 1);
    saveToStorage();
    renderPage2();
  });
  document.getElementById('btn-open-evo')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    if ((char.evoPoints || 0) < 3) return showToast('Precisa de pelo menos 3 Pontos de Evolução!', 'warn');
    refreshEvoTargets();
    document.getElementById('modal-evo').classList.remove('hidden');
  });
  document.getElementById('evo-type-select')?.addEventListener('change', refreshEvoTargets);
  document.getElementById('btn-confirm-evo')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char || (char.evoPoints || 0) < 3) return;
    const type = document.getElementById('evo-type-select').value;
    const target = document.getElementById('evo-target-select').value;
    if (type === 'attr') {
      if (char.attributes[target] === 'd12') return showToast('Atributo já está em d12!', 'warn');
      char.attributes[target] = shiftDie(char.attributes[target], 1);
    } else if (type === 'skill') {
      const cur = char.skills[target] || 'd4';
      if (cur === 'd12') return showToast('Perícia já está em d12!', 'warn');
      char.skills[target] = cur === 'd4' ? 'd6' : shiftDie(cur, 1);
    } else if (type === 'trait') {
      if ((char.traits || []).length >= 4) return showToast('Limite de 4 traços de criação atingido.', 'warn');
      if (!char.traits.includes(target)) char.traits.push(target);
    }
    char.evoPoints -= 3;
    saveToStorage();
    document.getElementById('modal-evo').classList.add('hidden');
    renderAll();
    showToast('Evolução aplicada (-3 pts)!');
  });

  document.getElementById('btn-rest-alerta-cond')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const heal = Math.max(0, 1 + (hasTrait(char, 'cicatrizador_rapido') ? 1 : 0) - (hasTrait(char, 'cicatrizacao_lenta') ? 1 : 0));
    char.condition = Math.max(0, (char.condition || 0) - heal);
    saveToStorage();
    renderAll();
    showToast(`Descanso Alerta: -${heal} Condição.`);
  });
  document.getElementById('btn-rest-alerta-panic')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    char.panic = Math.max(0, (char.panic || 0) - 1);
    saveToStorage();
    renderAll();
    showToast('Descanso Alerta: -1 Pânico.');
  });
  document.getElementById('btn-rest-seguro')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const heal = Math.max(1, 3 + (hasTrait(char, 'cicatrizador_rapido') ? 1 : 0) - (hasTrait(char, 'cicatrizacao_lenta') ? 1 : 0));
    char.condition = Math.max(0, (char.condition || 0) - heal);
    char.panic = Math.max(0, (char.panic || 0) - 3);
    char.dyingRounds = 0;
    saveToStorage();
    renderAll();
    showToast(`Descanso Seguro: -${heal} Condição e -3 Pânico.`);
  });

  document.getElementById('conditions-checklist')?.addEventListener('change', (e) => {
    if (!e.target.classList.contains('cond-checkbox')) return;
    const char = getActiveSurvivor();
    if (!char) return;
    const id = e.target.dataset.cond;
    char.activeConditions = char.activeConditions || [];
    if (e.target.checked) {
      if (!char.activeConditions.includes(id)) char.activeConditions.push(id);
    } else {
      char.activeConditions = char.activeConditions.filter((x) => x !== id);
    }
    saveToStorage();
    renderPage2();
  });

  // Ajuste manual de quadrados máximos de Condição e Pânico
  const adjustMaxTrack = (field, delta, label) => {
    const char = getActiveSurvivor();
    if (!char) return;
    char[field] = Number(char[field] || 0) + delta;
    const maxCond = getMaxCondition(char);
    const maxPanic = getMaxPanic(char);
    if ((char.condition || 0) > maxCond) char.condition = maxCond;
    if ((char.panic || 0) > maxPanic) char.panic = maxPanic;
    saveToStorage();
    renderPage1();
    renderSidebar();
    showToast(`Máximo de ${label} ajustado (${field === 'conditionMaxMod' ? maxCond : maxPanic} quadrados).`);
  };
  document.getElementById('btn-cond-max-dec')?.addEventListener('click', () => adjustMaxTrack('conditionMaxMod', -1, 'Condição'));
  document.getElementById('btn-cond-max-inc')?.addEventListener('click', () => adjustMaxTrack('conditionMaxMod', 1, 'Condição'));
  document.getElementById('btn-panic-max-dec')?.addEventListener('click', () => adjustMaxTrack('panicMaxMod', -1, 'Pânico'));
  document.getElementById('btn-panic-max-inc')?.addEventListener('click', () => adjustMaxTrack('panicMaxMod', 1, 'Pânico'));

  // Escolher Ferimento Severo manualmente
  document.getElementById('btn-add-manual-injury')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const rollVal = Number(document.getElementById('severe-injury-manual-select')?.value || 1);
    const inj = SEVERE_INJURIES_TABLE.find((x) => x.roll === rollVal);
    if (!inj) return;
    char.severeInjuries = char.severeInjuries || [];
    char.severeInjuries.push({ ...inj });
    saveToStorage();
    renderPage2();
    showToast(`Ferimento Severo adicionado: ${inj.name}`, 'warn');
  });

  // Importar Facção pronta nas Relações
  document.getElementById('btn-import-faction')?.addEventListener('click', () => {
    const idx = Number(document.getElementById('faction-preset-select')?.value || 0);
    const f = FACTIONS_PRESETS[idx];
    if (!f) return;
    masterState.npcs = masterState.npcs || [];
    masterState.npcs.push({ name: `${f.name} — ${f.motto}`, stage: f.stage });
    saveToStorage();
    renderPage4();
    showToast(`Facção "${f.name}" adicionada às Relações!`);
  });

  // Modal de Sobreviventes Pré-Gerados
  const openPregenModal = () => {
    const list = document.getElementById('pregen-list');
    if (list) {
      list.innerHTML = PREGEN_SURVIVORS.map((p, idx) => {
        const archName = ARQUETIPOS[p.archetype]?.name || p.archetype;
        return `
          <div class="pd-card rounded p-3.5 space-y-2 flex flex-col justify-between">
            <div class="space-y-1">
              <div class="flex items-center justify-between gap-2">
                <strong class="font-display text-lg uppercase ink">${escapeHtml(p.name)}</strong>
                <span class="font-mono text-[10px] uppercase px-2 py-0.5 badge-neutral ochre">${escapeHtml(archName)}</span>
              </div>
              <p class="text-xs ink-dim">${escapeHtml(p.concept)}</p>
              <div class="font-mono text-[10px] ink-mute">FIS ${p.attributes.fisico} · DES ${p.attributes.destreza} · ACU ${p.attributes.acuidade} · INT ${p.attributes.intelecto} · ESP ${p.attributes.espirito}</div>
            </div>
            <button class="pd-btn-primary text-xs py-1.5 w-full btn-import-pregen" data-idx="${idx}">+ Importar para Biblioteca</button>
          </div>`;
      }).join('');
    }
    document.getElementById('modal-pregen')?.classList.remove('hidden');
  };
  document.getElementById('btn-open-pregen')?.addEventListener('click', openPregenModal);
  document.getElementById('btn-close-pregen')?.addEventListener('click', () => {
    document.getElementById('modal-pregen')?.classList.add('hidden');
  });
  document.getElementById('pregen-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-import-pregen');
    if (!btn) return;
    const p = PREGEN_SURVIVORS[Number(btn.dataset.idx)];
    if (!p) return;
    const baseChar = createEmptySurvivor();
    baseChar.name = p.name;
    baseChar.archetype = p.archetype;
    baseChar.attributes = { ...p.attributes };
    baseChar.skills = { ...baseChar.skills, ...p.skills };
    baseChar.traits = [...p.traits];
    baseChar.notes = `${p.concept}\n\n${p.notes}`;
    baseChar.inventory = [];
    (p.items || []).forEach((cid) => {
      const cat = CATALOG_ITEMS.find((x) => x.id === cid || x.name.toLowerCase().includes(cid.replace(/_/g, ' ')));
      if (cat) {
        baseChar.inventory.push({
          uid: 'it_' + Math.random().toString(36).slice(2, 9),
          catalogId: cat.id,
          name: cat.name,
          category: cat.category,
          slots: cat.slots ?? 1,
          qty: 1,
          equipped: cat.category === 'Arma Branca' || cat.category === 'Arma à Distância' || cat.category === 'Proteção',
          dmgBonus: cat.dmgBonus,
          guardBonus: cat.guardBonus,
          thresholdBonus: cat.thresholdBonus,
          prop: cat.prop || '',
          desc: cat.desc || ''
        });
      }
    });
    library.unshift(baseChar);
    activeSurvivorId = baseChar.id;
    saveToStorage();
    document.getElementById('modal-pregen')?.classList.add('hidden');
    openSurvivorSheet(baseChar.id);
    showToast(`${p.name} importado e pronto para jogar!`);
  });

  document.getElementById('btn-roll-severe-injury')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const r = rollDie(6);
    const inj = SEVERE_INJURIES_TABLE.find((x) => x.roll === r);
    if (!inj) return;
    char.severeInjuries = char.severeInjuries || [];
    char.severeInjuries.push({ ...inj });
    saveToStorage();
    renderPage2();
    showToast(`Ferimento Severo (1d6=${r}): ${inj.name}`, 'warn');
  });

  document.getElementById('severe-injuries-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.remove-injury-btn');
    if (!btn) return;
    const char = getActiveSurvivor();
    if (!char) return;
    char.severeInjuries.splice(Number(btn.dataset.idx), 1);
    saveToStorage();
    renderPage2();
  });

  document.getElementById('trait-mode-creation-btn')?.addEventListener('click', () => {
    document.getElementById('trait-mode-creation-btn').classList.add('pill-active');
    document.getElementById('trait-mode-narrative-btn').classList.remove('pill-active');
    document.getElementById('trait-add-creation-row').classList.remove('hidden');
    document.getElementById('trait-add-narrative-row').classList.add('hidden');
  });
  document.getElementById('trait-mode-narrative-btn')?.addEventListener('click', () => {
    document.getElementById('trait-mode-narrative-btn').classList.add('pill-active');
    document.getElementById('trait-mode-creation-btn').classList.remove('pill-active');
    document.getElementById('trait-add-narrative-row').classList.remove('hidden');
    document.getElementById('trait-add-creation-row').classList.add('hidden');
  });

  document.getElementById('btn-add-creation-trait')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const tid = document.getElementById('select-creation-trait').value;
    char.traits = char.traits || [];
    if (char.traits.includes(tid)) return showToast('Traço já adicionado!', 'warn');
    if (char.traits.length >= 4) return showToast('Máximo de 4 traços de criação.', 'warn');
    char.traits.push(tid);
    saveToStorage();
    renderAll();
  });

  document.getElementById('btn-add-narrative-trait')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const name = document.getElementById('narrative-trait-name').value.trim();
    const desc = document.getElementById('narrative-trait-desc').value.trim();
    if (!name) return;
    char.narrativeTraits = char.narrativeTraits || [];
    char.narrativeTraits.push({ name, desc });
    document.getElementById('narrative-trait-name').value = '';
    document.getElementById('narrative-trait-desc').value = '';
    saveToStorage();
    renderPage2();
  });

  document.getElementById('unified-traits-list')?.addEventListener('change', (e) => {
    const sel = e.target.closest('.trait-choice-select');
    if (!sel) return;
    const char = getActiveSurvivor();
    if (!char) return;
    char.traitChoices = char.traitChoices || {};
    char.traitChoices[sel.dataset.trait] = sel.value;
    saveToStorage();
    renderAttributesAndSkills();
    showToast('Perícia do traço atualizada (+1 passo automático).');
  });

  document.getElementById('unified-traits-list')?.addEventListener('click', (e) => {
    const char = getActiveSurvivor();
    if (!char) return;
    const rmCreate = e.target.closest('.remove-trait-btn');
    const rmNarr = e.target.closest('.remove-narr-trait-btn');
    if (rmCreate) {
      char.traits = char.traits.filter((id) => id !== rmCreate.dataset.id);
      saveToStorage();
      renderAll();
    } else if (rmNarr) {
      char.narrativeTraits.splice(Number(rmNarr.dataset.idx), 1);
      saveToStorage();
      renderPage2();
    }
  });

  // Catálogo & Arsenal
  document.getElementById('btn-open-catalog')?.addEventListener('click', () => {
    refreshCatalogSelect();
    document.getElementById('modal-catalog').classList.remove('hidden');
  });
  document.getElementById('cat-tab-catalog')?.addEventListener('click', () => {
    document.getElementById('cat-tab-catalog').classList.add('pill-active');
    document.getElementById('cat-tab-custom').classList.remove('pill-active');
    document.getElementById('cat-panel-catalog').classList.remove('hidden');
    document.getElementById('cat-panel-custom').classList.add('hidden');
  });
  document.getElementById('cat-tab-custom')?.addEventListener('click', () => {
    document.getElementById('cat-tab-custom').classList.add('pill-active');
    document.getElementById('cat-tab-catalog').classList.remove('pill-active');
    document.getElementById('cat-panel-custom').classList.remove('hidden');
    document.getElementById('cat-panel-catalog').classList.add('hidden');
  });
  document.getElementById('catalog-search-input')?.addEventListener('input', refreshCatalogSelect);
  document.getElementById('catalog-cat-pills')?.addEventListener('click', (e) => {
    const pill = e.target.closest('.cat-filter-pill');
    if (!pill) return;
    catalogModalCategory = pill.dataset.cat;
    document.querySelectorAll('.cat-filter-pill').forEach((p) => {
      p.classList.remove('active', 'pill-active');
    });
    pill.classList.add('active', 'pill-active');
    refreshCatalogSelect();
  });
  document.getElementById('catalog-items-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.quick-add-catalog-btn');
    if (!btn) return;
    const char = getActiveSurvivor();
    if (!char) return;
    const catItem = CATALOG_ITEMS.find((i) => i.id === btn.dataset.id);
    if (!catItem) return;
    char.inventory.push({
      ...catItem,
      uid: uid(),
      catalogId: catItem.id,
      equipped: false,
      calib: 0,
      qty: 1,
      ammo: catItem.cap || undefined
    });
    saveToStorage();
    renderAll();
    showToast(`${catItem.name} adicionado ao Arsenal.`);
  });
  document.getElementById('btn-add-custom-item')?.addEventListener('click', () => {
    const char = getActiveSurvivor();
    if (!char) return;
    const name = document.getElementById('custom-item-name').value.trim();
    const slots = Number(document.getElementById('custom-item-slots').value || 1);
    const prop = document.getElementById('custom-item-prop').value.trim();
    if (!name) return;
    char.inventory.push({
      uid: uid(),
      name,
      category: 'Equipamento',
      slots,
      prop,
      equipped: false,
      qty: 1
    });
    document.getElementById('custom-item-name').value = '';
    document.getElementById('custom-item-prop').value = '';
    saveToStorage();
    renderAll();
    document.getElementById('modal-catalog').classList.add('hidden');
    showToast(`${name} adicionado.`);
  });

  document.getElementById('inventory-list')?.addEventListener('click', (e) => {
    const char = getActiveSurvivor();
    if (!char) return;
    const eqBtn = e.target.closest('.item-equip-btn');
    const rmBtn = e.target.closest('.item-remove-btn');
    const qBtn = e.target.closest('.item-qty-btn');
    if (eqBtn) {
      const it = char.inventory.find((i) => i.uid === eqBtn.dataset.uid);
      if (it) it.equipped = !it.equipped;
      saveToStorage();
      renderAll();
    } else if (rmBtn) {
      char.inventory = char.inventory.filter((i) => i.uid !== rmBtn.dataset.uid);
      saveToStorage();
      renderAll();
    } else if (qBtn) {
      const it = char.inventory.find((i) => i.uid === qBtn.dataset.uid);
      if (it) {
        it.qty = Math.max(1, (it.qty || 1) + Number(qBtn.dataset.delta));
        saveToStorage();
        renderAll();
      }
    }
  });

  document.getElementById('inv-filter-pills')?.addEventListener('click', (e) => {
    const pill = e.target.closest('.inv-pill');
    if (!pill) return;
    invFilter = pill.dataset.filter;
    document.querySelectorAll('.inv-pill').forEach((p) => {
      p.classList.remove('active', 'pill-active');
    });
    pill.classList.add('active', 'pill-active');
    renderInventory();
  });

  document.getElementById('equipped-arsenal-grid')?.addEventListener('click', (e) => {
    const char = getActiveSurvivor();
    if (!char) return;
    const eqBtn = e.target.closest('.item-equip-btn');
    const atkBtn = e.target.closest('.quick-atk-btn');
    const relBtn = e.target.closest('.quick-reload-btn');
    if (eqBtn) {
      const it = char.inventory.find((i) => i.uid === eqBtn.dataset.uid);
      if (it) it.equipped = !it.equipped;
      saveToStorage();
      renderAll();
    } else if (atkBtn) {
      const w = char.inventory.find((i) => i.uid === atkBtn.dataset.uid);
      if (!w) return;
      if (w.cap && (w.ammo ?? w.cap) <= 0) return showToast('Arma sem munição! Recarregue primeiro.', 'warn');
      const penaltySteps = -(char.turn?.attacks || 0);
      const res = performSkillRoll(`Ataque: ${w.name}`, w.attr || 'fisico', w.skill || 'briga', penaltySteps);
      const totalDmg = res.rb + Number(w.dmgBonus || 0) + Number(w.calib || 0);
      if (w.cap) w.ammo = Math.max(0, (w.ammo ?? w.cap) - 1);
      char.turn.attacks = (char.turn.attacks || 0) + 1;
      saveToStorage();
      renderAll();
      if (res.isFumble && (w.prop || '').includes('Defeito')) {
        showToast(`FALHA CRÍTICA com ${w.name}! Arma travou/quebrou!`, 'error');
      } else {
        showToast(`Dano de ${w.name}: ${totalDmg} (RB ${res.rb} + ${w.dmgBonus || 0} + calib ${w.calib || 0})`);
      }
    } else if (relBtn) {
      const w = char.inventory.find((i) => i.uid === relBtn.dataset.uid);
      if (w && w.cap) {
        w.ammo = w.cap;
        saveToStorage();
        renderAll();
        showToast(`${w.name} recarregada (${w.cap}/${w.cap}).`);
      }
    }
  });

  document.getElementById('equipped-arsenal-grid')?.addEventListener('change', (e) => {
    const char = getActiveSurvivor();
    if (!char) return;
    if (e.target.classList.contains('item-calib-select')) {
      const it = char.inventory.find((i) => i.uid === e.target.dataset.uid);
      if (it) it.calib = Number(e.target.value);
      saveToStorage();
      renderPage1();
    } else if (e.target.classList.contains('item-ammo-input')) {
      const it = char.inventory.find((i) => i.uid === e.target.dataset.uid);
      if (it) it.ammo = Math.max(0, Math.min(it.cap, Number(e.target.value)));
      saveToStorage();
      renderPage1();
    }
  });

  document.getElementById('inventory-list').addEventListener('change', (e) => {
    const char = getActiveSurvivor();
    if (e.target.classList.contains('item-calib-select')) {
      const it = char.inventory.find((i) => i.uid === e.target.dataset.uid);
      if (it) it.calib = Number(e.target.value);
      saveToStorage();
      renderPage1();
    } else if (e.target.classList.contains('item-ammo-input')) {
      const it = char.inventory.find((i) => i.uid === e.target.dataset.uid);
      if (it) it.ammo = Math.max(0, Math.min(it.cap, Number(e.target.value)));
      saveToStorage();
      renderPage1();
    }
  });

  document.getElementById('char-notes').addEventListener('input', (e) => {
    getActiveSurvivor().notes = e.target.value;
    saveToStorage();
  });

  // Page 4 — Campanha & Mestre
  document.getElementById('apocalypse-style-select').addEventListener('change', (e) => {
    masterState.apocalypseStyle = e.target.value;
    saveToStorage();
    renderPage4();
  });

  document.getElementById('btn-roll-noise').addEventListener('click', () => {
    const r = rollDie(6);
    const msg =
      r <= 2
        ? `<strong class="text-rose-400">1d6 = ${r} — BARULHO ATRAI AMEAÇAS!</strong> 1d4 Menores (ou patrulha) chegam em 1d4 rodadas.`
        : `<strong>1d6 = ${r}</strong> — Sem resposta imediata no perímetro.`;
    pushGmRollLog('Barulho', msg);
  });

  document.getElementById('btn-roll-road-event').addEventListener('click', () => {
    const r = rollDie(12);
    pushGmRollLog('Estrada 1d12', escapeHtml(ROAD_EVENTS[r - 1]));
  });

  document.getElementById('btn-roll-weather').addEventListener('click', () => {
    const r = rollDie(8);
    pushGmRollLog('Clima 1d8', escapeHtml(GM_WEATHER_EVENTS[r - 1]));
  });

  document.getElementById('btn-roll-danger').addEventListener('click', () => {
    const r = rollDie(10);
    pushGmRollLog('Sinal 1d10', escapeHtml(GM_DANGER_SIGNS[r - 1]));
  });

  document.getElementById('btn-gm-clear-log').addEventListener('click', () => {
    gmRollerHistory = [];
    document.getElementById('gm-roller-output').textContent = 'Clique em um dos roladores acima para gerar o resultado na hora.';
    document.getElementById('gm-roller-log').innerHTML = '<div class="italic ink-mute">Nenhuma rolagem registrada ainda.</div>';
  });

  document.getElementById('btn-gen-location').addEventListener('click', () => {
    const type = pickRandom(GM_LOCATIONS.types);
    const state = pickRandom(GM_LOCATIONS.states);
    const comp = pickRandom(GM_LOCATIONS.complications);
    const hook = pickRandom(GM_LOCATIONS.hooks);
    document.getElementById('gm-location-output').innerHTML = `
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2 pb-1.5 border-b hairline">
          <span class="font-display text-lg uppercase ink">${escapeHtml(type)}</span>
          <span class="font-mono text-[10px] uppercase tracking-widest ochre">Local de Exploração</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-0.5">
          <div class="pd-card rounded p-2.5">
            <div class="font-mono text-[10px] uppercase tracking-wider ink-mute">Estado / Ambiente</div>
            <div class="mt-0.5 ink">${escapeHtml(state)}</div>
          </div>
          <div class="pd-card rounded p-2.5">
            <div class="font-mono text-[10px] uppercase tracking-wider text-rose-400">Ameaça / Complicação</div>
            <div class="mt-0.5 ink">${escapeHtml(comp)}</div>
          </div>
          <div class="pd-card rounded p-2.5">
            <div class="font-mono text-[10px] uppercase tracking-wider ochre">Gancho Narrativo</div>
            <div class="mt-0.5 ink">${escapeHtml(hook)}</div>
          </div>
        </div>
      </div>`;
  });

  document.getElementById('btn-gen-npc').addEventListener('click', () => {
    const name = pickRandom(GM_QUICK_NPCS.names);
    const role = pickRandom(GM_QUICK_NPCS.roles);
    const trait = pickRandom(GM_QUICK_NPCS.traits);
    const motive = pickRandom(GM_QUICK_NPCS.motives);
    const stage = pickRandom(NPC_RELATION_STAGES);
    lastGeneratedNpc = { name: `${name} (${role})`, stage: stage.id };
    document.getElementById('gm-location-output').innerHTML = `
      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b hairline">
          <div>
            <span class="font-display text-lg uppercase ink">${escapeHtml(name)}</span>
            <span class="text-xs ink-dim ml-1.5">· ${escapeHtml(role)}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="font-mono text-[10px] uppercase tracking-wider ochre">Postura: ${escapeHtml(stage.name)}</span>
            <button id="btn-send-npc-relations" class="pd-btn text-[10px] px-2.5 py-1">+ Salvar nas Relações</button>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
          <div class="pd-card rounded p-2.5">
            <div class="font-mono text-[10px] uppercase tracking-wider ink-mute">Traço Marcante</div>
            <div class="mt-0.5 ink">${escapeHtml(trait)}</div>
          </div>
          <div class="pd-card rounded p-2.5">
            <div class="font-mono text-[10px] uppercase tracking-wider ochre">Motivação Imediata</div>
            <div class="mt-0.5 ink">${escapeHtml(motive)}</div>
          </div>
        </div>
      </div>`;
    document.getElementById('btn-send-npc-relations')?.addEventListener('click', () => {
      if (!lastGeneratedNpc) return;
      masterState.npcs = masterState.npcs || [];
      masterState.npcs.push({ ...lastGeneratedNpc });
      saveToStorage();
      renderPage4();
      showToast(`${lastGeneratedNpc.name} adicionado às Relações!`);
    });
  });

  document.getElementById('gm-compendium-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.gm-comp-tab');
    if (!btn) return;
    renderGmCompendium(btn.dataset.gmTab);
  });

  document.getElementById('btn-add-npc').addEventListener('click', () => {
    const name = document.getElementById('npc-name-input').value.trim();
    const stage = document.getElementById('npc-stage-input').value;
    if (!name) return;
    masterState.npcs.push({ name, stage });
    document.getElementById('npc-name-input').value = '';
    saveToStorage();
    renderPage4();
  });
  document.getElementById('npc-relations-list').addEventListener('change', (e) => {
    if (e.target.classList.contains('npc-stage-update')) {
      masterState.npcs[Number(e.target.dataset.idx)].stage = e.target.value;
      saveToStorage();
    }
  });
  document.getElementById('npc-relations-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.remove-npc-btn');
    if (!btn) return;
    masterState.npcs.splice(Number(btn.dataset.idx), 1);
    saveToStorage();
    renderPage4();
  });

  document.getElementById('btn-spawn-preset').addEventListener('click', () => {
    const idx = Number(document.getElementById('bestiary-preset-select').value);
    const p = BESTIARY_PRESETS[idx];
    if (!p) return;
    masterState.threats.push({ ...p, maxPv: p.pv });
    saveToStorage();
    renderPage4();
  });

  document.getElementById('btn-spawn-custom-threat').addEventListener('click', () => {
    const name = document.getElementById('threat-custom-name').value.trim() || 'Ameaça Customizada';
    const chassisId = document.getElementById('threat-chassis-select').value;
    const ch = THREAT_CHASSIS[chassisId];
    const traits = Array.from(document.querySelectorAll('.threat-trait-chk:checked')).map((c) => c.value);
    if (traits.length > ch.maxTraits) {
      return showToast(`Chassi ${ch.name} suporta no máximo ${ch.maxTraits} traço(s).`, 'warn');
    }
    masterState.threats.push({
      name,
      tier: chassisId,
      pv: ch.pv,
      maxPv: ch.pv,
      pp: ch.pp,
      guard: ch.guard,
      move: '6m (4q)',
      atk: `${ch.atkDice} (${ch.dmgText})`,
      traits
    });
    document.getElementById('threat-custom-name').value = '';
    saveToStorage();
    renderPage4();
  });

  document.getElementById('active-threats-list').addEventListener('click', (e) => {
    const pvBtn = e.target.closest('.threat-pv-btn');
    const ppBtn = e.target.closest('.threat-pp-btn');
    const rmBtn = e.target.closest('.remove-threat-btn');
    if (pvBtn) {
      const t = masterState.threats[Number(pvBtn.dataset.idx)];
      t.pv = Math.max(0, t.pv + Number(pvBtn.dataset.delta));
      saveToStorage();
      renderPage4();
    } else if (ppBtn) {
      const t = masterState.threats[Number(ppBtn.dataset.idx)];
      t.pp = Math.max(0, t.pp + Number(ppBtn.dataset.delta));
      saveToStorage();
      renderPage4();
    } else if (rmBtn) {
      masterState.threats.splice(Number(rmBtn.dataset.idx), 1);
      saveToStorage();
      renderPage4();
    }
  });


}

function refreshEvoTargets() {
  const type = document.getElementById('evo-type-select').value;
  const targetSel = document.getElementById('evo-target-select');
  const char = getActiveSurvivor();
  if (type === 'attr') {
    targetSel.innerHTML = ATTRIBUTES.map(
      (a) => `<option value="${a.id}">${a.name} (Atual: ${char.attributes[a.id]})</option>`
    ).join('');
  } else if (type === 'skill') {
    targetSel.innerHTML = SKILLS_DATA.map(
      (s) => `<option value="${s.id}">${s.name} (Atual: ${char.skills[s.id] || 'd4'})</option>`
    ).join('');
  } else {
    targetSel.innerHTML = POSITIVE_TRAITS.map(
      (t) => `<option value="${t.id}">${t.name}</option>`
    ).join('');
  }
}

function connectToCampaign(code) {
  activeCampaignCode = code;
  cloudAPI.subscribeCampaign(code, (data) => {
    if (!data) return;
    activeCampaignData = data;
    if (data.apocalypseStyle) masterState.apocalypseStyle = data.apocalypseStyle;
    if (data.settlement) masterState.settlement = data.settlement;
    if (Array.isArray(data.npcs)) masterState.npcs = data.npcs;
    if (Array.isArray(data.threats)) masterState.threats = data.threats;
    renderPage4();
  });
}

// =============================================================================
// INICIALIZAÇÃO
// =============================================================================
window.addEventListener('DOMContentLoaded', () => {
  loadFromStorage();
  populateStaticSelects();
  bindEvents();
  renderAll();
  if (typeof window.__showLibraryFn === 'function') window.__showLibraryFn();

  // Menu Popover na Borda da Mesa
  const menuBtn = document.getElementById('btn-toggle-menu');
  const menuPop = document.getElementById('global-menu-popover');
  if (menuBtn && menuPop) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menuPop.classList.contains('hidden');
      menuPop.classList.toggle('hidden', !willOpen);
      menuBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
    menuPop.addEventListener('click', (e) => {
      if (e.target.closest('button') && !e.target.closest('#btn-toggle-theme')) {
        menuPop.classList.add('hidden');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('click', (e) => {
      if (!menuPop.classList.contains('hidden') && !menuPop.contains(e.target) && !menuBtn.contains(e.target)) {
        menuPop.classList.add('hidden');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  cloudAPI = initFirebaseAuth({
    onUserChange: async (user, api) => {
      currentUser = user;
      const loginBtn = document.getElementById('btn-google-login');
      const logoutBtn = document.getElementById('btn-google-logout');
      const badge = document.getElementById('user-badge');
      if (user) {
        loginBtn.classList.add('hidden');
        logoutBtn.classList.remove('hidden');
        badge.textContent = user.displayName || user.email;
        badge.classList.remove('hidden');
        library = await api.pullAll(user.uid, library, deletedIds, true);
        if (!library.some((c) => c.id === activeId)) activeId = library[0]?.id || null;
        saveToStorage(false);
        renderAll();
        api.startRealtimeSync(user.uid);
      } else {
        loginBtn.classList.remove('hidden');
        logoutBtn.classList.add('hidden');
        badge.classList.add('hidden');
        document.getElementById('cloud-status').textContent = 'Modo Local';
      }
    },
    onStatusChange: (msg) => {
      document.getElementById('cloud-status').textContent = msg;
    },
    onCloudSnapshot: (docs, hasPending) => {
      if (hasPending || !Array.isArray(docs)) return;
      const delSet = new Set(deletedIds);
      const filtered = docs.filter((d) => !d._deleted && !delSet.has(d.id));
      if (filtered.length > 0) {
        library = filtered.sort((a, b) => (b.updatedTimestamp || 0) - (a.updatedTimestamp || 0));
        if (!library.some((c) => c.id === activeId)) activeId = library[0]?.id || null;
        saveToStorage(false);
        renderAll();
      }
    },
    onToast: (msg) => showToast(msg)
  });

  document.getElementById('btn-google-login').addEventListener('click', () => cloudAPI?.login());
  document.getElementById('btn-google-logout').addEventListener('click', () => cloudAPI?.logout());
});


// =============================================================================
// V24.0 — ASSENTAMENTO COMPARTILHADO POR CÓDIGO + VEÍCULOS + REFERÊNCIA ARSENAL
// =============================================================================
const SHARED_SETTLEMENT_KEY = 'declinio_shared_settlement_v24';
const RECENT_SETTLEMENTS_KEY = 'declinio_recent_settlements_v24';

let sharedSettlement = null;
let sharedSettlementCloudMode = false;

function createDefaultSharedSettlement(code, name) {
  return {
    code: String(code || '').trim().toUpperCase(),
    name: (name || 'Novo Assentamento').trim(),
    size: 'abrigo',
    location: 'rural',
    pop: 6,
    sec: 2,
    moral: 5,
    sup: 6,
    mat: 4,
    fuel: 2,
    improvements: [],
    vehicles: [],
    stash: [],
    lastEvent: '',
    notes: '',
    updatedAt: Date.now()
  };
}

function generateSettlementCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function loadRecentSettlements() {
  try {
    const raw = localStorage.getItem(RECENT_SETTLEMENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function rememberRecentSettlement(code, name) {
  if (!code) return;
  const clean = String(code).trim().toUpperCase();
  const list = loadRecentSettlements().filter((x) => x.code !== clean);
  list.unshift({ code: clean, name: name || 'Assentamento', ts: Date.now() });
  try {
    localStorage.setItem(RECENT_SETTLEMENTS_KEY, JSON.stringify(list.slice(0, 6)));
  } catch {}
}

function persistSharedSettlement(pushCloud = true) {
  if (!sharedSettlement) return;
  sharedSettlement.updatedAt = Date.now();
  try {
    localStorage.setItem(SHARED_SETTLEMENT_KEY, JSON.stringify(sharedSettlement));
  } catch {}
  rememberRecentSettlement(sharedSettlement.code, sharedSettlement.name);
  if (pushCloud && cloudAPI && currentUser && sharedSettlement.code) {
    sharedSettlementCloudMode = true;
    cloudAPI.saveSettlement(sharedSettlement);
  }
}

function connectSettlementRealtime(code) {
  if (!cloudAPI || !currentUser || !code) {
    sharedSettlementCloudMode = false;
    return;
  }
  sharedSettlementCloudMode = true;
  cloudAPI.subscribeSettlement(
    code,
    (remoteData, hasPending) => {
      if (hasPending) return;
      if (!remoteData) {
        if (sharedSettlement && sharedSettlement.code === code) {
          cloudAPI.unsubscribeSettlement?.();
          try { localStorage.removeItem(SHARED_SETTLEMENT_KEY); } catch {}
          sharedSettlement = null;
          sharedSettlementCloudMode = false;
          renderSharedSettlement();
          showToast('Este assentamento foi excluído.');
        }
        return;
      }
      if (!sharedSettlement || remoteData.code === sharedSettlement.code) {
        if (!sharedSettlement || (remoteData.updatedAt || 0) >= (sharedSettlement.updatedAt || 0)) {
          sharedSettlement = {
            ...createDefaultSharedSettlement(remoteData.code, remoteData.name),
            ...remoteData
          };
          try {
            localStorage.setItem(SHARED_SETTLEMENT_KEY, JSON.stringify(sharedSettlement));
          } catch {}
          renderSharedSettlement();
        }
      }
    },
    (err) => {
      console.warn('Settlement realtime fallback:', err);
      sharedSettlementCloudMode = false;
      renderSharedSettlement();
    }
  );
}

function openSettlementView() {
  document.body.classList.remove('in-sheet');
  document.getElementById('view-library')?.classList.add('hidden');
  document.getElementById('view-sheet')?.classList.add('hidden');
  document.getElementById('page-4')?.classList.add('hidden');
  document.getElementById('view-settlement')?.classList.remove('hidden');
  document.getElementById('btn-back-library')?.classList.remove('hidden');
  document.getElementById('brand-logo')?.classList.add('hidden');
  document.getElementById('sheet-nav')?.classList.add('hidden');
  document.getElementById('btn-export-json')?.classList.add('hidden');
  document.getElementById('btn-print')?.classList.add('hidden');
  document.getElementById('global-menu-popover')?.classList.add('hidden');

  if (!sharedSettlement) {
    try {
      const saved = localStorage.getItem(SHARED_SETTLEMENT_KEY);
      if (saved) {
        sharedSettlement = JSON.parse(saved);
        if (sharedSettlement?.code && currentUser && cloudAPI) {
          connectSettlementRealtime(sharedSettlement.code);
        }
      }
    } catch {}
  }
  renderSharedSettlement();
}

function renderSharedSettlement() {
  const connectPanel = document.getElementById('sh-connect-panel');
  const workspace = document.getElementById('sh-workspace');
  const titleEl = document.getElementById('sh-title-display');
  const codeBadge = document.getElementById('sh-code-badge');
  const syncPill = document.getElementById('sh-sync-pill');
  const btnCopy = document.getElementById('btn-sh-copy-code');
  const btnLeave = document.getElementById('btn-sh-leave');
  const btnDel = document.getElementById('btn-sh-delete');

  // Recent list
  const recents = loadRecentSettlements();
  const recentWrap = document.getElementById('sh-recent-wrap');
  const recentList = document.getElementById('sh-recent-list');
  if (recentWrap && recentList) {
    if (recents.length > 0) {
      recentWrap.classList.remove('hidden');
      recentList.innerHTML = recents
        .map(
          (r) =>
            `<span class="inline-flex items-center gap-1"><button class="pd-btn px-2.5 py-1 text-xs sh-recent-btn" data-code="${escapeHtml(r.code)}"><span class="font-mono font-bold">${escapeHtml(r.code)}</span> · ${escapeHtml(r.name)}</button><button class="pd-btn-danger px-1.5 py-1 text-[10px] sh-recent-del" data-code="${escapeHtml(r.code)}" title="Remover dos recentes">×</button></span>`
        )
        .join('');
    } else {
      recentWrap.classList.add('hidden');
    }
  }

  if (!sharedSettlement) {
    if (titleEl) titleEl.textContent = 'Assentamento';
    connectPanel?.classList.remove('hidden');
    workspace?.classList.add('hidden');
    codeBadge?.classList.add('hidden');
    btnCopy?.classList.add('hidden');
    btnLeave?.classList.add('hidden');
    btnDel?.classList.add('hidden');
    if (syncPill) syncPill.textContent = currentUser ? '☁ Pronto para sincronizar' : 'Modo Local (entre no Google para sincronizar)';
    return;
  }

  connectPanel?.classList.add('hidden');
  workspace?.classList.remove('hidden');
  codeBadge?.classList.remove('hidden');
  btnCopy?.classList.remove('hidden');
  btnLeave?.classList.remove('hidden');
  btnDel?.classList.remove('hidden');

  const s = sharedSettlement;
  if (titleEl) titleEl.textContent = s.name || 'Assentamento';
  if (codeBadge) codeBadge.textContent = `CÓD: ${s.code}`;
  if (syncPill) {
    syncPill.textContent =
      currentUser && sharedSettlementCloudMode
        ? '☁ Ao vivo (Compartilhado)'
        : 'Modo Local (entre no Google para sincronizar)';
  }

  const nameInput = document.getElementById('sh-name');
  if (nameInput && document.activeElement !== nameInput) nameInput.value = s.name || '';
  const sizeSel = document.getElementById('sh-size');
  if (sizeSel) sizeSel.value = s.size || 'abrigo';
  const locSel = document.getElementById('sh-location');
  if (locSel) locSel.value = s.location || 'rural';

  const sizeInfo = SETTLEMENT_SIZES[s.size] || SETTLEMENT_SIZES.abrigo;
  const maxImpr = s.location === 'movel' ? 2 : sizeInfo.maxImpr;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };
  setTxt('sh-val-pop', s.pop ?? 0);
  setTxt('sh-max-pop', `máx. ${sizeInfo.maxPop}`);
  setTxt('sh-val-sec', s.sec ?? 0);
  setTxt('sh-val-moral', s.moral ?? 0);
  setTxt('sh-val-sup', s.sup ?? 0);
  setTxt('sh-val-mat', s.mat ?? 0);
  setTxt('sh-val-fuel', s.fuel ?? 0);

  // Cycle math
  const imprs = Array.isArray(s.improvements) ? s.improvements : [];
  let prod = s.location === 'rural' ? 2 : 0;
  if (imprs.includes('horta')) prod += 2;
  if (imprs.includes('purificador')) prod += 2;
  const cons = Math.max(1, Math.ceil((Number(s.pop) || 0) / 5));
  const net = prod - cons;
  setTxt('sh-cycle-summary', `Consumo: -${cons}/ciclo`);
  setTxt(
    'sh-cycle-math',
    `Ciclo: Produção +${prod} Supr. | Consumo -${cons} Supr. | Saldo ${net >= 0 ? '+' : ''}${net}/ciclo`
  );
  setTxt('sh-impr-count', `${imprs.length} / ${maxImpr}`);

  // Last event
  const evEl = document.getElementById('sh-last-event');
  if (evEl) {
    if (s.lastEvent) {
      evEl.classList.remove('hidden');
      evEl.textContent = s.lastEvent;
    } else {
      evEl.classList.add('hidden');
    }
  }

  // Improvements grid
  const imprGrid = document.getElementById('sh-improvements-grid');
  if (imprGrid) {
    imprGrid.innerHTML = SETTLEMENT_IMPROVEMENTS.map((imp) => {
      const owned = imprs.includes(imp.id);
      return `
        <div class="pd-well p-2.5 flex flex-col justify-between gap-1.5 ${owned ? 'border-l-4 border-l-[#3d6b4c]' : ''}">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-xs font-bold ink">${escapeHtml(imp.name)}</div>
              <div class="text-[10px] font-mono ink-mute">${imp.cost} Mat · ${escapeHtml(imp.skill)}</div>
            </div>
            <span class="font-mono text-[10px] px-1.5 py-0.5 rounded ${owned ? 'badge-ok' : 'badge-neutral'}">${owned ? 'ATIVA' : 'DISP.'}</span>
          </div>
          <div class="text-[11px] ink-dim leading-snug">${escapeHtml(imp.effect)}</div>
          <div class="flex gap-1.5 pt-1">
            ${
              owned
                ? `<button class="pd-btn text-[10px] px-2 py-1 sh-impr-toggle" data-id="${imp.id}" data-mode="remove">Remover</button>`
                : `<button class="pd-btn-primary text-[10px] px-2 py-1 sh-impr-toggle" data-id="${imp.id}" data-mode="buy">Construir (-${imp.cost})</button>
                   <button class="pd-btn text-[10px] px-2 py-1 sh-impr-toggle" data-id="${imp.id}" data-mode="buy50" title="Engenheiro ou Político (-50%)">50% (-${Math.ceil(imp.cost / 2)})</button>
                   <button class="pd-btn text-[10px] px-2 py-1 sh-impr-toggle" data-id="${imp.id}" data-mode="free" title="Marcar sem gastar materiais">Grátis</button>`
            }
          </div>
        </div>
      `;
    }).join('');
  }

  // Vehicles list
  const vehList = document.getElementById('sh-vehicles-list');
  const vehicles = Array.isArray(s.vehicles) ? s.vehicles : [];
  if (vehList) {
    if (vehicles.length === 0) {
      vehList.innerHTML = `<div class="pd-well p-3 text-xs ink-mute text-center">Nenhum veículo na garagem. Adicione acima (Motocicleta, Carro, SUV, Van, Caminhão ou Barco).</div>`;
    } else {
      vehList.innerHTML = vehicles
        .map((v, idx) => {
          const broken = (v.pv ?? 0) <= 0;
          return `
            <div class="pd-well p-3 space-y-1.5 ${broken ? 'border-l-4 border-l-[#8f1d1d]' : ''}">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold ink">${escapeHtml(v.name)}</span>
                  <span class="font-mono text-[10px] px-1.5 py-0.5 rounded ${broken ? 'badge-danger' : 'badge-neutral'}">${broken ? 'QUEBRADO' : `${v.skill} · ${v.move}`}</span>
                </div>
                <div class="flex items-center gap-1">
                  <button class="pd-btn px-1.5 py-0.5 text-[10px] sh-veh-pv" data-idx="${idx}" data-delta="-5">-5</button>
                  <button class="pd-btn px-1.5 py-0.5 text-[10px] sh-veh-pv" data-idx="${idx}" data-delta="-1">-1</button>
                  <span class="font-mono text-xs font-bold ink px-1.5">${v.pv}/${v.maxPv} PV</span>
                  <button class="pd-btn px-1.5 py-0.5 text-[10px] sh-veh-pv" data-idx="${idx}" data-delta="1">+1</button>
                  ${broken ? `<button class="pd-btn-primary px-2 py-0.5 text-[10px] sh-veh-repair" data-idx="${idx}" title="Gasta 2 Materiais">Reparar (-2M)</button>` : ''}
                  <button class="pd-btn-danger px-1.5 py-0.5 text-[10px] sh-veh-del" data-idx="${idx}" title="Remover veículo">×</button>
                </div>
              </div>
              <div class="text-[10px] font-mono ink-mute">PP ${v.pp} · Ocup. ${escapeHtml(v.passengers)} · Porta-malas ${v.slots} Slots · Impacto ${escapeHtml(v.impact)}</div>
              <div class="text-[11px] ink-dim">${escapeHtml(v.traits)}</div>
            </div>
          `;
        })
        .join('');
    }
  }

  // Shared Stash
  const stashList = document.getElementById('sh-stash-list');
  const stash = Array.isArray(s.stash) ? s.stash : [];
  if (stashList) {
    if (stash.length === 0) {
      stashList.innerHTML = `<div class="col-span-full pd-well p-3 text-xs ink-mute text-center">Armazém vazio. Adicione itens compartilhados do grupo acima.</div>`;
    } else {
      stashList.innerHTML = stash
        .map(
          (item, idx) => `
          <div class="pd-well p-2.5 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-semibold ink truncate">${escapeHtml(item.name)}</div>
              ${item.note ? `<div class="text-[10px] ink-mute truncate">${escapeHtml(item.note)}</div>` : ''}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button class="pd-btn w-6 h-6 text-xs sh-stash-qty" data-idx="${idx}" data-delta="-1">−</button>
              <span class="font-mono text-xs font-bold ink min-w-[2ch] text-center">${item.qty || 1}</span>
              <button class="pd-btn w-6 h-6 text-xs sh-stash-qty" data-idx="${idx}" data-delta="1">+</button>
              <button class="pd-btn-danger w-6 h-6 text-xs sh-stash-del" data-idx="${idx}">×</button>
            </div>
          </div>
        `
        )
        .join('');
    }
  }

  const notesEl = document.getElementById('sh-notes');
  if (notesEl && document.activeElement !== notesEl) notesEl.value = s.notes || '';
}

function initV24Features() {
  // 1. Render Arsenal Ranges & Properties reference
  const rangesEl = document.getElementById('arsenal-ranges-table');
  if (rangesEl) {
    rangesEl.innerHTML = WEAPON_RANGES.map(
      (r) => `<div class="p-2 rounded border hairline"><span class="font-bold ink">${escapeHtml(r.name)}</span> <span class="font-mono text-[11px] ochre">(${escapeHtml(r.dist)})</span><div class="text-[11px] ink-dim mt-0.5">${escapeHtml(r.desc)}</div></div>`
    ).join('');
  }
  const propsEl = document.getElementById('arsenal-properties-table');
  if (propsEl) {
    propsEl.innerHTML = WEAPON_PROPERTIES.map(
      (pr) => `<div class="p-2 rounded border hairline"><strong class="ink">${escapeHtml(pr.name)}:</strong> <span class="ink-dim">${escapeHtml(pr.desc)}</span></div>`
    ).join('');
  }

  // 2. Etapa 5 Starter Kit quick button
  document.getElementById('btn-apply-starter-kit')?.addEventListener('click', () => {
    const c = getActiveSurvivor();
    if (!c) return;
    const starterIds = [
      { id: 'racao_comida', qty: 2 },
      { id: 'agua_potavel', qty: 2 },
      { id: 'lanterna', qty: 1 }
    ];
    if (!Array.isArray(c.inventory)) c.inventory = [];
    starterIds.forEach(({ id, qty }) => {
      const tmpl = CATALOG_ITEMS.find((x) => x.id === id);
      if (!tmpl) return;
      const existing = c.inventory.find((i) => i.catalogId === id || i.name === tmpl.name);
      if (existing) {
        existing.qty = (Number(existing.qty) || 1) + qty;
      } else {
        c.inventory.push({
          id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          catalogId: tmpl.id,
          name: tmpl.name,
          category: tmpl.category,
          slots: tmpl.slots,
          qty,
          equipped: false,
          prop: tmpl.prop || ''
        });
      }
    });
    saveToStorage();
    renderAll();
    showToast('Kit Inicial (Etapa 5) adicionado: 2 Rações, 2 Águas e 1 Lanterna Tática!');
  });

  // 3. Populate Settlement selects
  const shSize = document.getElementById('sh-size');
  if (shSize) {
    shSize.innerHTML = Object.entries(SETTLEMENT_SIZES)
      .map(([k, v]) => `<option value="${k}">${escapeHtml(v.name)} (máx. ${v.maxPop} / ${v.maxImpr} melh.)</option>`)
      .join('');
  }
  const shLoc = document.getElementById('sh-location');
  if (shLoc) {
    shLoc.innerHTML = Object.entries(SETTLEMENT_LOCATIONS)
      .map(([k, v]) => `<option value="${k}">${escapeHtml(v.name)} — ${escapeHtml(v.bonus)}</option>`)
      .join('');
  }
  const shVehSel = document.getElementById('sh-vehicle-select');
  if (shVehSel) {
    shVehSel.innerHTML = VEHICLES_DATA.map(
      (v) => `<option value="${v.id}">${escapeHtml(v.name)} (${v.maxPv} PV / ${v.slots} Slots)</option>`
    ).join('');
  }
  const shStashCat = document.getElementById('sh-stash-catalog');
  if (shStashCat) {
    shStashCat.innerHTML = CATALOG_ITEMS.map(
      (it) => `<option value="${it.id}">[${escapeHtml(it.category)}] ${escapeHtml(it.name)}</option>`
    ).join('');
  }

  // 4. Navigation triggers to Shared Settlement
  ['btn-menu-settlement', 'btn-lib-settlement', 'btn-mobile-settlement', 'btn-desk-settlement'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', openSettlementView);
  });

  // 5. Create / Join / Leave / Copy code
  document.getElementById('btn-sh-create')?.addEventListener('click', async () => {
    const name = document.getElementById('sh-create-name')?.value?.trim() || 'Novo Assentamento';
    const code = generateSettlementCode();
    sharedSettlement = createDefaultSharedSettlement(code, name);
    persistSharedSettlement(false);
    if (cloudAPI && currentUser) {
      const ok = await cloudAPI.saveSettlementImmediate(sharedSettlement);
      if (ok) {
        connectSettlementRealtime(code);
        showToast(`Assentamento criado na nuvem! Código: ${code}`);
      } else {
        showToast(`Assentamento criado localmente (código ${code}).`);
      }
    } else {
      showToast(`Assentamento local criado (código ${code}). Entre no Google para compartilhar ao vivo!`);
    }
    renderSharedSettlement();
  });

  async function joinSettlementByCode(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      showToast('Digite um código de assentamento válido.');
      return;
    }
    if (cloudAPI && currentUser) {
      try {
        const remote = await cloudAPI.getSettlementByCode(code);
        if (!remote) {
          showToast(`Nenhum assentamento encontrado com o código ${code}.`);
          return;
        }
        sharedSettlement = { ...createDefaultSharedSettlement(code, remote.name), ...remote, code };
        persistSharedSettlement(false);
        connectSettlementRealtime(code);
        renderSharedSettlement();
        showToast(`Conectado ao assentamento "${sharedSettlement.name}" (${code})!`);
      } catch {
        showToast('Erro ao buscar assentamento na nuvem. Verifique sua conexão.');
      }
    } else {
      showToast('Faça login com Google no Menu para entrar em um assentamento compartilhado por código.');
    }
  }

  document.getElementById('btn-sh-join')?.addEventListener('click', () => {
    joinSettlementByCode(document.getElementById('sh-join-code')?.value);
  });

  document.getElementById('sh-recent-list')?.addEventListener('click', (e) => {
    const delRec = e.target.closest('.sh-recent-del');
    if (delRec) {
      const code = delRec.dataset.code;
      try {
        const next = loadRecentSettlements().filter((x) => x.code !== code);
        localStorage.setItem(RECENT_SETTLEMENTS_KEY, JSON.stringify(next));
      } catch {}
      renderSharedSettlement();
      return;
    }
    const btn = e.target.closest('.sh-recent-btn');
    if (!btn) return;
    const code = btn.dataset.code;
    if (currentUser && cloudAPI) {
      joinSettlementByCode(code);
    } else {
      try {
        const saved = localStorage.getItem(SHARED_SETTLEMENT_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.code === code) {
            sharedSettlement = parsed;
            renderSharedSettlement();
            return;
          }
        }
      } catch {}
      showToast('Entre com Google para carregar assentamentos da nuvem.');
    }
  });

  document.getElementById('btn-sh-copy-code')?.addEventListener('click', () => {
    if (!sharedSettlement?.code) return;
    navigator.clipboard?.writeText(sharedSettlement.code).then(
      () => showToast(`Código ${sharedSettlement.code} copiado! Envie para o grupo.`),
      () => showToast(`Código do Assentamento: ${sharedSettlement.code}`)
    );
  });

  document.getElementById('btn-sh-leave')?.addEventListener('click', () => {
    cloudAPI?.unsubscribeSettlement?.();
    sharedSettlement = null;
    sharedSettlementCloudMode = false;
    renderSharedSettlement();
  });

  document.getElementById('btn-sh-delete')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (!sharedSettlement) return;
    if (btn.dataset.confirm !== '1') {
      btn.dataset.confirm = '1';
      btn.textContent = 'Confirmar Exclusão?';
      setTimeout(() => {
        if (btn.isConnected && btn.dataset.confirm === '1') {
          btn.dataset.confirm = '';
          btn.textContent = 'Excluir Base';
        }
      }, 3500);
      return;
    }
    btn.dataset.confirm = '';
    btn.textContent = 'Excluir Base';
    const delCode = sharedSettlement.code;
    cloudAPI?.unsubscribeSettlement?.();
    if (cloudAPI && currentUser && delCode) {
      await cloudAPI.deleteSettlement(delCode);
    }
    try {
      localStorage.removeItem(SHARED_SETTLEMENT_KEY);
      const nextRecents = loadRecentSettlements().filter((x) => x.code !== delCode);
      localStorage.setItem(RECENT_SETTLEMENTS_KEY, JSON.stringify(nextRecents));
    } catch {}
    sharedSettlement = null;
    sharedSettlementCloudMode = false;
    renderSharedSettlement();
    showToast(`Assentamento ${delCode} excluído.`);
  });

  // 6. Field edits
  document.getElementById('sh-name')?.addEventListener('input', (e) => {
    if (!sharedSettlement) return;
    sharedSettlement.name = e.target.value;
    const t = document.getElementById('sh-title-display');
    if (t) t.textContent = sharedSettlement.name || 'Assentamento';
    persistSharedSettlement(true);
  });
  document.getElementById('sh-size')?.addEventListener('change', (e) => {
    if (!sharedSettlement) return;
    sharedSettlement.size = e.target.value;
    persistSharedSettlement(true);
    renderSharedSettlement();
  });
  document.getElementById('sh-location')?.addEventListener('change', (e) => {
    if (!sharedSettlement) return;
    sharedSettlement.location = e.target.value;
    persistSharedSettlement(true);
    renderSharedSettlement();
  });
  document.getElementById('sh-notes')?.addEventListener('input', (e) => {
    if (!sharedSettlement) return;
    sharedSettlement.notes = e.target.value;
    persistSharedSettlement(true);
  });

  // Stepper buttons
  document.getElementById('view-settlement')?.addEventListener('click', (e) => {
    const stepBtn = e.target.closest('.sh-step-btn');
    if (stepBtn && sharedSettlement) {
      const field = stepBtn.dataset.field;
      const delta = Number(stepBtn.dataset.delta);
      let next = (Number(sharedSettlement[field]) || 0) + delta;
      if (field === 'sec' || field === 'moral') next = Math.max(0, Math.min(10, next));
      else next = Math.max(0, next);
      sharedSettlement[field] = next;
      persistSharedSettlement(true);
      renderSharedSettlement();
      return;
    }

    const impBtn = e.target.closest('.sh-impr-toggle');
    if (impBtn && sharedSettlement) {
      const id = impBtn.dataset.id;
      const mode = impBtn.dataset.mode;
      const imp = SETTLEMENT_IMPROVEMENTS.find((x) => x.id === id);
      if (!imp) return;
      if (!Array.isArray(sharedSettlement.improvements)) sharedSettlement.improvements = [];
      if (mode === 'remove') {
        sharedSettlement.improvements = sharedSettlement.improvements.filter((x) => x !== id);
      } else {
        const cost = mode === 'buy' ? imp.cost : mode === 'buy50' ? Math.ceil(imp.cost / 2) : 0;
        if (cost > 0 && (Number(sharedSettlement.mat) || 0) < cost) {
          showToast(`Materiais insuficientes! Precisa de ${cost} Materiais.`);
          return;
        }
        if (cost > 0) sharedSettlement.mat = (Number(sharedSettlement.mat) || 0) - cost;
        if (!sharedSettlement.improvements.includes(id)) sharedSettlement.improvements.push(id);
        showToast(`Melhoria "${imp.name}" construída!`);
      }
      persistSharedSettlement(true);
      renderSharedSettlement();
      return;
    }

    const pvBtn = e.target.closest('.sh-veh-pv');
    if (pvBtn && sharedSettlement) {
      const idx = Number(pvBtn.dataset.idx);
      const delta = Number(pvBtn.dataset.delta);
      const v = sharedSettlement.vehicles?.[idx];
      if (!v) return;
      v.pv = Math.max(0, Math.min(v.maxPv, (Number(v.pv) || 0) + delta));
      persistSharedSettlement(true);
      renderSharedSettlement();
      return;
    }

    const repBtn = e.target.closest('.sh-veh-repair');
    if (repBtn && sharedSettlement) {
      const idx = Number(repBtn.dataset.idx);
      const v = sharedSettlement.vehicles?.[idx];
      if (!v) return;
      if ((Number(sharedSettlement.mat) || 0) < 2) {
        showToast('Precisa de 2 Materiais para reparar um veículo Quebrado.');
        return;
      }
      sharedSettlement.mat -= 2;
      v.pv = Math.ceil(v.maxPv / 2);
      persistSharedSettlement(true);
      renderSharedSettlement();
      showToast(`${v.name} reparado (${v.pv}/${v.maxPv} PV)!`);
      return;
    }

    const delVeh = e.target.closest('.sh-veh-del');
    if (delVeh && sharedSettlement) {
      sharedSettlement.vehicles.splice(Number(delVeh.dataset.idx), 1);
      persistSharedSettlement(true);
      renderSharedSettlement();
      return;
    }

    const stashQty = e.target.closest('.sh-stash-qty');
    if (stashQty && sharedSettlement) {
      const idx = Number(stashQty.dataset.idx);
      const item = sharedSettlement.stash?.[idx];
      if (!item) return;
      item.qty = Math.max(1, (Number(item.qty) || 1) + Number(stashQty.dataset.delta));
      persistSharedSettlement(true);
      renderSharedSettlement();
      return;
    }

    const stashDel = e.target.closest('.sh-stash-del');
    if (stashDel && sharedSettlement) {
      sharedSettlement.stash.splice(Number(stashDel.dataset.idx), 1);
      persistSharedSettlement(true);
      renderSharedSettlement();
      return;
    }
  });

  // Add Vehicle
  document.getElementById('btn-sh-add-vehicle')?.addEventListener('click', () => {
    if (!sharedSettlement) return;
    const vid = document.getElementById('sh-vehicle-select')?.value;
    const tmpl = VEHICLES_DATA.find((x) => x.id === vid);
    if (!tmpl) return;
    if (!Array.isArray(sharedSettlement.vehicles)) sharedSettlement.vehicles = [];
    sharedSettlement.vehicles.push({ ...tmpl, pv: tmpl.maxPv });
    persistSharedSettlement(true);
    renderSharedSettlement();
    showToast(`${tmpl.name} adicionado à garagem!`);
  });

  // Add Stash Item (Catalog / Custom)
  document.getElementById('btn-sh-add-catalog-item')?.addEventListener('click', () => {
    if (!sharedSettlement) return;
    const cid = document.getElementById('sh-stash-catalog')?.value;
    const tmpl = CATALOG_ITEMS.find((x) => x.id === cid);
    if (!tmpl) return;
    if (!Array.isArray(sharedSettlement.stash)) sharedSettlement.stash = [];
    const ex = sharedSettlement.stash.find((x) => x.name === tmpl.name);
    if (ex) ex.qty = (Number(ex.qty) || 1) + 1;
    else sharedSettlement.stash.push({ name: tmpl.name, qty: 1, note: tmpl.category });
    persistSharedSettlement(true);
    renderSharedSettlement();
  });

  document.getElementById('btn-sh-add-custom-item')?.addEventListener('click', () => {
    if (!sharedSettlement) return;
    const inp = document.getElementById('sh-stash-custom-name');
    const name = inp?.value?.trim();
    if (!name) return;
    if (!Array.isArray(sharedSettlement.stash)) sharedSettlement.stash = [];
    sharedSettlement.stash.push({ name, qty: 1, note: 'Personalizado' });
    inp.value = '';
    persistSharedSettlement(true);
    renderSharedSettlement();
  });

  // Run Cycle & Roll Events
  document.getElementById('btn-sh-run-cycle')?.addEventListener('click', () => {
    if (!sharedSettlement) return;
    const imprs = sharedSettlement.improvements || [];
    let prod = sharedSettlement.location === 'rural' ? 2 : 0;
    if (imprs.includes('horta')) prod += 2;
    if (imprs.includes('purificador')) prod += 2;
    const cons = Math.max(1, Math.ceil((Number(sharedSettlement.pop) || 0) / 5));
    const after = (Number(sharedSettlement.sup) || 0) + prod - cons;
    if (after < 0) {
      sharedSettlement.sup = 0;
      sharedSettlement.moral = Math.max(0, (Number(sharedSettlement.moral) || 0) - 2);
      sharedSettlement.lastEvent = `Ciclo fechado com escassez! Suprimentos zeraram e Moral caiu -2 (moradores sofrem Fome/Sede).`;
      showToast('Escassez no ciclo! Moral -2.');
    } else {
      sharedSettlement.sup = after;
      sharedSettlement.lastEvent = `Ciclo fechado: +${prod} produzidos, -${cons} consumidos. Estoque atual: ${after} Suprimentos.`;
      showToast(`Ciclo fechado! Suprimentos: ${after}.`);
    }
    persistSharedSettlement(true);
    renderSharedSettlement();
  });

  document.getElementById('btn-sh-roll-event')?.addEventListener('click', () => {
    if (!sharedSettlement) return;
    const r = rollDie(10);
    const ev = SETTLEMENT_EVENTS[r - 1] || SETTLEMENT_EVENTS[0];
    sharedSettlement.lastEvent = `Evento do Assentamento (1d10 = ${r}): ${ev.name} — ${ev.desc}`;
    persistSharedSettlement(true);
    renderSharedSettlement();
  });

  document.getElementById('btn-sh-roll-road')?.addEventListener('click', () => {
    if (!sharedSettlement) return;
    const r = rollDie(12);
    const txt = ROAD_EVENTS[r - 1] || ROAD_EVENTS[0];
    sharedSettlement.lastEvent = `Evento de Estrada (1d12 = ${r}): ${txt}`;
    persistSharedSettlement(true);
    renderSharedSettlement();
  });
}

initV24Features();
