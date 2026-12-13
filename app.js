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
  BESTIARY_PRESETS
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
      ? 'border-red-500 bg-red-950/95 text-red-100'
      : type === 'warn'
      ? 'border-amber-500 bg-amber-950/95 text-amber-100'
      : 'border-emerald-600 bg-zinc-900/95 text-zinc-100';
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
  let char = library.find((c) => c.id === activeId);
  if (!char) {
    if (library.length === 0) {
      char = createDefaultSurvivor();
      library.push(char);
    } else {
      char = library[0];
    }
    activeId = char.id;
  }
  return char;
}

function hasTrait(char, traitId) {
  return Array.isArray(char.traits) && char.traits.includes(traitId);
}

function getMaxCondition(char) {
  return hasTrait(char, 'corpo_debilitado') ? 8 : 10;
}

function getMaxPanic(char) {
  return hasTrait(char, 'mente_atormentada') ? 6 : 8;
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
  try {
    const rawLib = localStorage.getItem(STORAGE_KEYS.LIBRARY);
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
  if (!Array.isArray(library) || library.length === 0) {
    const starter = createDefaultSurvivor();
    library = [starter];
    activeId = starter.id;
  }
}

function saveToStorage(syncCloud = true) {
  const char = getActiveSurvivor();
  char.updatedTimestamp = Date.now();
  try {
    localStorage.setItem(STORAGE_KEYS.LIBRARY, JSON.stringify(library));
    localStorage.setItem(STORAGE_KEYS.DELETED, JSON.stringify(deletedIds));
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, activeId);
    localStorage.setItem(STORAGE_KEYS.MASTER, JSON.stringify(masterState));
  } catch (e) {
    console.error('Erro ao salvar localStorage:', e);
  }
  if (syncCloud && currentUser && cloudAPI) {
    cloudAPI.saveSurvivor(currentUser.uid, char);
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
function performSkillRoll(label, attrId, skillId, extraSteps = 0, extraFlat = 0) {
  const char = getActiveSurvivor();
  const stepMod = Number(document.getElementById('roll-step-mod')?.value || 0) + extraSteps;
  const flatMod = Number(document.getElementById('roll-flat-mod')?.value || 0) + extraFlat;
  const dt = Number(document.getElementById('roll-dt')?.value || 10);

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
  const isCrit = finalSkillDie ? r1 === s1 && r2 === s2 : r1 === s1;
  const isFumble = finalSkillDie ? r1 === 1 && r2 === 1 : r1 === 1;
  const success = total >= dt;

  const out = document.getElementById('live-roll-output');
  if (out) {
    const diceDesc = finalSkillDie ? `${finalAttrDie}(${r1}) + ${finalSkillDie}(${r2})` : `${finalAttrDie}(${r1})`;
    const modDesc = flatMod !== 0 ? ` ${flatMod > 0 ? '+' : ''}${flatMod}` : '';
    const statusBadge = isCrit
      ? '<span class="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold">CRÍTICO!</span>'
      : isFumble
      ? '<span class="px-2 py-0.5 rounded bg-red-700 text-white font-bold">FALHA CRÍTICA!</span>'
      : success
      ? `<span class="px-2 py-0.5 rounded bg-emerald-800/80 text-emerald-200 font-bold">SUCESSO (DT ${dt})</span>`
      : `<span class="px-2 py-0.5 rounded bg-red-900/80 text-red-200 font-bold">FALHA (DT ${dt}) · Fluxo Reativo!</span>`;

    out.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-xs font-semibold text-amber-300">${escapeHtml(label)}</div>
          <div class="text-[11px] font-mono text-zinc-400 mt-0.5">${diceDesc}${modDesc} · RA: <strong class="text-white">${ra}</strong> · RB: <strong class="text-white">${rb}</strong></div>
        </div>
        <div class="flex items-center gap-2">
          <span class="font-mono text-2xl font-extrabold text-white">${total}</span>
          ${statusBadge}
        </div>
      </div>
    `;
  }

  rollHistory.unshift({ label, total, ra, rb, success, isCrit, isFumble });
  if (rollHistory.length > 5) rollHistory.pop();
  const histBar = document.getElementById('roll-history-bar');
  if (histBar) {
    histBar.innerHTML =
      '<span class="text-zinc-500">Recentes:</span>' +
      rollHistory
        .map((h) => {
          const cls = h.isCrit
            ? 'border-emerald-500 text-emerald-300'
            : h.isFumble
            ? 'border-red-500 text-red-300'
            : h.success
            ? 'border-zinc-700 text-zinc-200'
            : 'border-red-900/70 text-red-400';
          return `<span class="px-2 py-0.5 rounded bg-zinc-900 border ${cls}">${escapeHtml(h.label.split(':')[0])}: <strong>${h.total}</strong></span>`;
        })
        .join('');
  }

  return { total, ra, rb, r1, r2, isCrit, isFumble, success };
}

// =============================================================================
// RENDERIZAÇÃO — FICHA (PAGE 1)
// =============================================================================
function renderPage1() {
  const char = getActiveSurvivor();

  document.getElementById('char-name').value = char.name || '';
  document.getElementById('char-player').value = char.player || '';
  document.getElementById('char-archetype').value = char.archetype || 'artista_marcial';
  document.getElementById('stat-guard').textContent = getGuard(char);
  document.getElementById('stat-move').textContent = getMovement(char);

  // Economia de Turno
  const turnCont = document.getElementById('turn-actions-container');
  const actions = char.turn?.actions || [true, true, true];
  const reaction = char.turn?.reaction ?? true;
  turnCont.innerHTML =
    actions
      .map(
        (ready, idx) => `
      <button class="pip-box ${ready ? 'action-ready' : 'action-spent'} toggle-action-btn" data-idx="${idx}">
        Ação ${idx + 1}
      </button>`
      )
      .join('') +
    `<button id="toggle-reaction-btn" class="pip-box ${reaction ? 'action-ready' : 'action-spent'}">
      Reação
    </button>`;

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
    panicAlert.className = 'rounded p-2 text-xs font-mono bg-red-950/70 border border-red-600 text-red-200';
    panicAlert.textContent = '⚠ COLAPSO MENTAL! Faça teste de Espírito + Resiliência!';
    panicAlert.classList.remove('hidden');
  } else if (char.panic >= crisisMark) {
    panicAlert.className = 'rounded p-2 text-xs font-mono bg-amber-950/70 border border-amber-600 text-amber-200';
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
    <div class="pd-card rounded px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs border-zinc-800/80">
      <div class="truncate">
        <span class="font-semibold text-zinc-200">Ataque Desarmado</span>
        <span class="text-[10px] font-mono text-zinc-400 ml-1">1 ação · Dano = RB</span>
      </div>
      <button id="btn-unarmed-atk" class="pd-btn px-2 py-0.5 rounded text-[11px]">👊 Soco/Briga</button>
    </div>`;

  quickWep.innerHTML =
    weapons
      .map((w) => {
        const calib = Number(w.calib || 0);
        const ammoBadge = w.cap ? `<span class="font-mono text-[10px] text-amber-300">${w.ammo ?? w.cap}/${w.cap}</span>` : '';
        return `
          <div class="pd-card rounded px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs">
            <div class="truncate">
              <span class="font-semibold text-white">${escapeHtml(w.name)}</span>
              ${calib > 0 ? `<span class="text-emerald-400 font-mono text-[10px]">+${calib}</span>` : ''}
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

function renderAttributesAndSkills() {
  const char = getActiveSurvivor();
  const filter = (document.getElementById('skill-search')?.value || '').trim().toLowerCase();
  const grid = document.getElementById('attributes-skills-grid');

  grid.innerHTML = ATTRIBUTES.map((attr) => {
    const val = char.attributes[attr.id] || 'd6';
    const skills = SKILLS_DATA.filter((s) => s.attr === attr.id && (!filter || s.name.toLowerCase().includes(filter)));

    const skillRows = skills
      .map((s) => {
        const sDie = char.skills[s.id] || 'd4';
        const isTrained = sDie !== 'd4';
        return `
          <div class="flex items-center justify-between gap-1 py-1 border-b border-zinc-800/60 last:border-0 text-xs">
            <button class="text-left flex-1 truncate hover:text-amber-400 transition roll-skill-btn ${isTrained ? 'text-white font-medium' : 'text-zinc-400'}" data-attr="${attr.id}" data-skill="${s.id}" data-name="${escapeHtml(s.name)}">
              🎲 ${escapeHtml(s.name)}
            </button>
            <select class="pd-input px-1.5 py-0.5 rounded font-mono text-[11px] skill-die-select ${isTrained ? 'text-amber-300 border-amber-800/60' : 'text-zinc-500'}" data-skill="${s.id}">
              ${DICE_STEPS.map((d) => `<option value="${d}" ${sDie === d ? 'selected' : ''}>${d === 'd4' ? 'd4' : d}</option>`).join('')}
            </select>
          </div>`;
      })
      .join('');

    return `
      <div class="pd-card rounded-lg p-3 flex flex-col gap-2">
        <div class="flex items-center justify-between border-b border-zinc-700/70 pb-2">
          <button class="text-left roll-attr-btn group" data-attr="${attr.id}" data-name="${escapeHtml(attr.name)}">
            <div class="font-display text-base font-bold uppercase tracking-wider text-white group-hover:text-amber-400">${attr.name}</div>
            <div class="text-[10px] font-mono text-zinc-500">${attr.short} · Clique p/ rolar</div>
          </button>
          <select class="pd-input px-2 py-1 rounded font-mono text-xs font-bold text-amber-400 attr-die-select" data-attr="${attr.id}">
            ${DICE_STEPS.map((d) => `<option value="${d}" ${val === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div class="space-y-0.5">${skillRows || '<p class="text-[11px] text-zinc-600 italic">Nenhuma perícia</p>'}</div>
      </div>`;
  }).join('');
}

// =============================================================================
// RENDERIZAÇÃO — TRAÇOS, ARSENAL & EVOLUÇÃO (PAGE 2)
// =============================================================================
function renderPage2() {
  const char = getActiveSurvivor();
  const arch = ARQUETIPOS[char.archetype] || Object.values(ARQUETIPOS)[0];

  document.getElementById('archetype-ability-box').innerHTML = `
    <div class="font-bold text-amber-300 mb-1">${escapeHtml(arch.name)} — ${escapeHtml(arch.abilityName)}</div>
    <p>${escapeHtml(arch.abilityDesc)}</p>
  `;
  document.getElementById('evo-points-val').textContent = char.evoPoints || 0;

  // Condições
  const condCheck = document.getElementById('conditions-checklist');
  condCheck.innerHTML = CONDITIONS_DATA.map((c) => {
    const active = (char.activeConditions || []).includes(c.id);
    return `
      <label class="pd-card rounded p-2 flex items-start gap-2 cursor-pointer text-xs ${active ? 'border-red-500 bg-red-950/30' : ''}" title="${escapeHtml(c.desc)}">
        <input type="checkbox" class="mt-0.5 accent-red-500 cond-checkbox" data-cond="${c.id}" ${active ? 'checked' : ''} />
        <div>
          <div class="font-semibold ${active ? 'text-red-300' : 'text-zinc-200'}">${escapeHtml(c.name)}</div>
          <div class="text-[10px] text-zinc-400 leading-tight">${escapeHtml(c.desc)}</div>
        </div>
      </label>`;
  }).join('');

  // Ferimentos Severos
  const sevList = document.getElementById('severe-injuries-list');
  const injuries = char.severeInjuries || [];
  if (injuries.length === 0) {
    sevList.innerHTML = `<div class="text-zinc-500 italic">Nenhum ferimento severo ativo.</div>`;
  } else {
    sevList.innerHTML = injuries
      .map(
        (inj, i) => `
      <div class="pd-card rounded px-2.5 py-1.5 flex items-center justify-between gap-2 border-red-900/50">
        <div>
          <span class="font-semibold text-red-300">${escapeHtml(inj.name)}</span>
          <span class="text-zinc-400 ml-1">${escapeHtml(inj.desc)}</span>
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
  badge.className = `font-mono text-xs px-2 py-1 rounded bg-zinc-900 border ${
    balance < 0 ? 'border-red-500 text-red-400' : 'border-zinc-700 text-amber-400'
  }`;

  const traitsList = document.getElementById('creation-traits-list');
  traitsList.innerHTML =
    (char.traits || []).length === 0
      ? `<div class="text-xs text-zinc-500 italic">Nenhum traço selecionado.</div>`
      : (char.traits || [])
          .map((tid) => {
            const t = ALL_TRAITS.find((x) => x.id === tid);
            if (!t) return '';
            const badgeColor = t.type === 'positive' ? 'text-emerald-400' : 'text-red-400';
            return `
            <div class="pd-card rounded p-2 flex items-start justify-between gap-2 text-xs">
              <div>
                <span class="font-semibold text-white">${escapeHtml(t.name)}</span>
                <span class="font-mono text-[11px] ${badgeColor} ml-1">(${t.cost > 0 ? `+${t.cost}` : t.cost} pts)</span>
                <div class="text-[11px] text-zinc-400 mt-0.5">${escapeHtml(t.desc)}</div>
              </div>
              <button class="pd-btn px-2 py-0.5 rounded text-[11px] remove-trait-btn" data-id="${t.id}">✕</button>
            </div>`;
          })
          .join('');

  // Traços Narrativos
  const narrList = document.getElementById('narrative-traits-list');
  narrList.innerHTML =
    (char.narrativeTraits || []).length === 0
      ? `<div class="text-xs text-zinc-500 italic">Nenhum traço narrativo registrado.</div>`
      : (char.narrativeTraits || [])
          .map(
            (nt, idx) => `
          <div class="pd-card rounded p-2 flex items-start justify-between gap-2 text-xs border-emerald-900/50">
            <div>
              <div class="font-semibold text-emerald-300">${escapeHtml(nt.name)}</div>
              <div class="text-[11px] text-zinc-400">${escapeHtml(nt.desc)}</div>
            </div>
            <button class="pd-btn px-2 py-0.5 rounded text-[11px] remove-narr-trait-btn" data-idx="${idx}">✕</button>
          </div>`
          )
          .join('');

  // Inventário
  renderInventory();
  document.getElementById('char-notes').value = char.notes || '';
}

function renderInventory() {
  const char = getActiveSurvivor();
  const slotStats = getSlotStats(char);
  const label = document.getElementById('slots-usage-label');
  label.textContent = `${slotStats.used} / ${slotStats.max} Slots`;
  const pct = Math.min(100, Math.round((slotStats.used / slotStats.max) * 100));
  const bar = document.getElementById('slots-progress-bar');
  if (slotStats.used > slotStats.max) {
    label.className = 'font-mono text-xs font-bold text-red-400';
    if (bar) {
      bar.style.width = '100%';
      bar.className = 'h-full bg-red-500 transition-all duration-200';
    }
  } else if (pct >= 80) {
    label.className = 'font-mono text-xs font-bold text-amber-400';
    if (bar) {
      bar.style.width = `${pct}%`;
      bar.className = 'h-full bg-amber-500 transition-all duration-200';
    }
  } else {
    label.className = 'font-mono text-xs font-bold text-emerald-400';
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
      eqGrid.innerHTML = `<div class="col-span-full pd-card rounded p-3 text-xs text-zinc-500 italic text-center">Nenhum item equipado. Equipe armas, explosivos ou proteções da mochila abaixo.</div>`;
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
            <div class="pd-card pd-card-hover rounded-lg p-3 space-y-2.5 border-amber-500/50 bg-[#181b22] flex flex-col justify-between">
              <div class="space-y-1.5">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="font-display text-base font-bold text-white leading-tight">${escapeHtml(item.name)}</div>
                    <div class="text-[10px] font-mono uppercase tracking-wide ${isArmor ? 'text-cyan-400' : 'text-amber-400'}">${escapeHtml(item.category)}</div>
                  </div>
                  <button class="pd-btn px-2 py-0.5 rounded text-[10px] text-zinc-300 item-equip-btn" data-uid="${item.uid}" title="Guardar na Mochila">Desequipar</button>
                </div>

                ${
                  isArmor
                    ? `<div class="flex flex-wrap gap-1.5 text-[11px] font-mono">
                        ${item.thresholdBonus ? `<span class="px-1.5 py-0.5 rounded bg-zinc-900 text-emerald-300">+${item.thresholdBonus} Limiares</span>` : ''}
                        ${item.severoExtra ? `<span class="px-1.5 py-0.5 rounded bg-zinc-900 text-amber-300">+${item.severoExtra} Severo</span>` : ''}
                        ${item.guardBonus ? `<span class="px-1.5 py-0.5 rounded bg-zinc-900 text-cyan-300">+${item.guardBonus} Guarda</span>` : ''}
                      </div>`
                    : `<div class="flex flex-wrap gap-1.5 text-[11px] font-mono">
                        <span class="px-1.5 py-0.5 rounded bg-zinc-900 text-red-300">Dano: RB${dmgTotal > 0 ? `+${dmgTotal}` : ''}</span>
                        <span class="px-1.5 py-0.5 rounded bg-zinc-900 text-zinc-300">Saque ${item.drawCost ?? 1} · Atq ${item.attackCost ?? 1}${item.reloadCost ? ` · Rec ${item.reloadCost}` : ''}</span>
                      </div>`
                }

                <div class="text-[11px] text-zinc-400 leading-snug">${escapeHtml(item.prop || '')}</div>
              </div>

              ${
                isWeapon
                  ? `<div class="space-y-2 pt-2 border-t border-zinc-800/80">
                      ${
                        item.cap
                          ? `<div>
                              <div class="flex items-center justify-between text-[11px] font-mono mb-1">
                                <span class="text-zinc-400">Munição</span>
                                <span class="text-amber-300 font-bold">${ammoCur} / ${item.cap}</span>
                              </div>
                              <div class="mini-bar-track"><div class="mini-bar-fill-panic" style="width:${ammoPct}%"></div></div>
                            </div>`
                          : ''
                      }
                      <div class="flex flex-wrap items-center justify-between gap-1.5">
                        ${
                          item.category !== 'Explosivo'
                            ? `<label class="flex items-center gap-1 text-[11px] text-zinc-400 font-mono">
                                Calib:
                                <select class="pd-input px-1.5 py-0.5 rounded text-[11px] item-calib-select" data-uid="${item.uid}">
                                  ${[0, 1, 2, 3, 4].map((v) => `<option value="${v}" ${calib === v ? 'selected' : ''}>+${v}</option>`).join('')}
                                </select>
                              </label>`
                            : '<span></span>'
                        }
                        <div class="flex gap-1">
                          <button class="pd-btn-primary px-2.5 py-1 rounded text-[11px] quick-atk-btn" data-uid="${item.uid}">🎲 Atacar</button>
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
    list.innerHTML = `<div class="col-span-full text-xs text-zinc-500 italic text-center py-4">Nenhum item nesta categoria.</div>`;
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
              <div class="font-semibold text-white">${escapeHtml(item.name)}</div>
              <span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zinc-900 text-amber-400 shrink-0">${totalSlots} slot(s)</span>
            </div>
            <div class="flex items-center gap-1.5 mt-0.5">
              <span class="font-mono text-[10px] text-zinc-400">${escapeHtml(item.category)}</span>
              ${item.equipped ? '<span class="font-mono text-[10px] text-emerald-400">· Equipado</span>' : ''}
            </div>
            <div class="text-[11px] text-zinc-400 mt-1 leading-snug">${escapeHtml(item.prop || '')}</div>
          </div>

          <div class="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
            <div class="flex items-center gap-1 bg-zinc-900 rounded px-2 py-0.5">
              <button class="text-zinc-400 hover:text-white px-1 item-qty-btn" data-uid="${item.uid}" data-delta="-1">-</button>
              <span class="font-mono text-[11px] px-1 text-white">${qty}</span>
              <button class="text-zinc-400 hover:text-white px-1 item-qty-btn" data-uid="${item.uid}" data-delta="1">+</button>
            </div>

            <div class="flex items-center gap-1.5">
              ${
                isEquippable
                  ? `<button class="pd-btn px-2.5 py-1 rounded text-[11px] ${item.equipped ? 'border-amber-500 text-amber-300' : ''} item-equip-btn" data-uid="${item.uid}">
                      ${item.equipped ? '✔ Equipado' : 'Equipar'}
                    </button>`
                  : ''
              }
              <button class="pd-btn px-2 py-1 rounded text-[11px] text-red-400 item-remove-btn" data-uid="${item.uid}" title="Remover">🗑</button>
            </div>
          </div>
        </div>`;
    })
    .join('');
}

// =============================================================================
// RENDERIZAÇÃO — EXPLORAÇÃO & SUBSISTEMAS (PAGE 3)
// =============================================================================
function renderPage3() {
  const char = getActiveSurvivor();
  const sub = char.subsystems || { balanceDice: 2, balanceLosses: 0, lockAttempts: 0, stealthCoords: 0, hackLevel: 1, hackKeys: [] };

  document.getElementById('sub-balance-dice').textContent = sub.balanceDice ?? 2;
  document.getElementById('sub-balance-losses').textContent = sub.balanceLosses ?? 0;
  document.getElementById('sub-lock-attempts').textContent = sub.lockAttempts ?? 0;
  document.getElementById('sub-stealth-coords').textContent = sub.stealthCoords ?? 0;
  document.getElementById('hacking-level-select').value = String(sub.hackLevel || 1);

  const board = document.getElementById('hacking-keys-board');
  const keys = sub.hackKeys || [];
  if (keys.length === 0) {
    board.innerHTML = `<div class="text-zinc-500 italic">Clique em "Gerar Chaves do Sistema" para iniciar uma invasão.</div>`;
  } else {
    board.innerHTML = keys
      .map(
        (k, idx) => `
      <div class="pd-card rounded p-2 flex items-center justify-between gap-2 ${k.cracked ? 'border-emerald-600/70 bg-emerald-950/20' : ''}">
        <div>
          <span class="font-semibold text-white">Chave ${idx + 1}</span>
          <span class="font-mono text-amber-300 ml-1">[${k.dice.join(', ')}]</span>
          ${k.anti ? `<span class="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-red-900/80 text-red-200 font-mono">ANTIHACKING</span>` : ''}
        </div>
        <button class="pd-btn px-2 py-0.5 rounded text-[11px] toggle-hack-key-btn" data-idx="${idx}">
          ${k.cracked ? '✔ Quebrada' : 'Marcar Quebra'}
        </button>
      </div>`
      )
      .join('');
  }
}

// =============================================================================
// RENDERIZAÇÃO — CAMPANHA & MESTRE (PAGE 4)
// =============================================================================
function renderPage4() {
  // Campanha
  const campBox = document.getElementById('active-campaign-box');
  if (activeCampaignCode) {
    campBox.innerHTML = `
      <div class="flex items-center justify-between">
        <div>
          <div class="font-semibold text-emerald-400">Campanha Ativa: ${escapeHtml(activeCampaignData?.name || activeCampaignCode)}</div>
          <div class="font-mono text-[11px] text-zinc-400">Código: <strong class="text-white">${activeCampaignCode}</strong></div>
        </div>
        <button id="btn-leave-campaign" class="pd-btn px-2.5 py-1 rounded text-[11px]">Desconectar</button>
      </div>`;
    document.getElementById('btn-leave-campaign')?.addEventListener('click', () => {
      if (cloudAPI) cloudAPI.unsubscribeCampaign();
      activeCampaignCode = null;
      activeCampaignData = null;
      renderPage4();
      showToast('Campanha desconectada.');
    });
  } else {
    campBox.textContent = 'Nenhuma campanha conectada (usando estado local da mesa).';
  }

  // Estilo de Apocalipse
  const styleSelect = document.getElementById('apocalypse-style-select');
  styleSelect.value = masterState.apocalypseStyle || 'tlou';
  const styleObj = APOCALYPSE_STYLES.find((s) => s.id === styleSelect.value) || APOCALYPSE_STYLES[0];
  document.getElementById('apocalypse-style-desc').textContent = styleObj.summary;

  // Assentamento
  const s = masterState.settlement;
  document.getElementById('settle-name').value = s.name || '';
  document.getElementById('settle-size').value = s.size || 'abrigo';
  document.getElementById('settle-location').value = s.location || 'urbano';
  document.getElementById('settle-pop').value = s.pop ?? 8;
  document.getElementById('settle-sec').value = s.sec ?? 3;
  document.getElementById('settle-moral').value = s.moral ?? 3;
  document.getElementById('settle-sup').value = s.sup ?? 6;
  document.getElementById('settle-mat').value = s.mat ?? 4;
  document.getElementById('settle-fuel').value = s.fuel ?? 2;

  const impCont = document.getElementById('settle-improvements-list');
  impCont.innerHTML = SETTLEMENT_IMPROVEMENTS.map((imp) => {
    const built = (s.improvements || []).includes(imp.id);
    return `
      <label class="pd-card rounded p-2 flex items-start gap-2 cursor-pointer text-xs ${built ? 'border-emerald-600/70 bg-emerald-950/20' : ''}">
        <input type="checkbox" class="mt-0.5 accent-emerald-500 settle-imp-check" data-id="${imp.id}" ${built ? 'checked' : ''} />
        <div>
          <div class="font-semibold text-white">${escapeHtml(imp.name)} <span class="font-mono text-[10px] text-amber-400">(${imp.cost} Mat)</span></div>
          <div class="text-[10px] text-zinc-400">${escapeHtml(imp.effect)}</div>
        </div>
      </label>`;
  }).join('');

  // NPCs
  const npcList = document.getElementById('npc-relations-list');
  npcList.innerHTML =
    (masterState.npcs || []).length === 0
      ? `<div class="text-xs text-zinc-500 italic">Nenhum NPC/Facção registrado.</div>`
      : (masterState.npcs || [])
          .map(
            (n, idx) => `
        <div class="pd-card rounded p-2 flex items-center justify-between gap-2 text-xs">
          <div class="font-semibold text-white truncate">${escapeHtml(n.name)}</div>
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
      ? `<div class="text-xs text-zinc-500 italic col-span-full">Nenhuma ameaça ativa na cena.</div>`
      : (masterState.threats || [])
          .map((t, idx) => {
            const traitObjs = (t.traits || []).map((tid) => THREAT_TRAITS.find((x) => x.id === tid)).filter(Boolean);
            return `
            <div class="pd-card rounded-lg p-3 space-y-2 border-red-900/50">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <div class="font-display text-base font-bold text-white uppercase">${escapeHtml(t.name)}</div>
                  <div class="text-[11px] font-mono text-zinc-400">Guarda ${t.guard} · Mov ${t.move || '6m (4q)'} · Atq ${escapeHtml(t.atk)}</div>
                </div>
                <button class="pd-btn px-2 py-0.5 rounded text-[11px] text-red-400 remove-threat-btn" data-idx="${idx}">✕</button>
              </div>
              <div class="flex items-center gap-3 text-xs">
                <div class="flex items-center gap-1.5 bg-zinc-900 px-2 py-1 rounded">
                  <span class="font-mono text-red-400 font-bold">PV:</span>
                  <button class="pd-btn px-1.5 rounded threat-pv-btn" data-idx="${idx}" data-delta="-1">-</button>
                  <span class="font-mono font-bold text-white">${t.pv} / ${t.maxPv}</span>
                  <button class="pd-btn px-1.5 rounded threat-pv-btn" data-idx="${idx}" data-delta="1">+</button>
                </div>
                <div class="flex items-center gap-1.5 bg-zinc-900 px-2 py-1 rounded">
                  <span class="font-mono text-amber-400 font-bold">PP:</span>
                  <button class="pd-btn px-1.5 rounded threat-pp-btn" data-idx="${idx}" data-delta="-1">-</button>
                  <span class="font-mono font-bold text-white">${t.pp}</span>
                  <button class="pd-btn px-1.5 rounded threat-pp-btn" data-idx="${idx}" data-delta="1">+</button>
                </div>
              </div>
              ${
                traitObjs.length > 0
                  ? `<div class="text-[11px] text-zinc-300 space-y-0.5 pt-1 border-t border-zinc-800">
                      ${traitObjs.map((tr) => `<div><strong class="text-amber-300">${escapeHtml(tr.name)}:</strong> ${escapeHtml(tr.desc)}</div>`).join('')}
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
    const arch = ARQUETIPOS[creatorDraft.archetype];
    body.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label class="block text-zinc-400 mb-1">Nome do Sobrevivente</label>
          <input id="cr-name" type="text" class="pd-input w-full px-3 py-2 rounded" value="${escapeHtml(creatorDraft.name)}" placeholder="Ex: Mariana Costa" />
        </div>
        <div>
          <label class="block text-zinc-400 mb-1">Jogador</label>
          <input id="cr-player" type="text" class="pd-input w-full px-3 py-2 rounded" value="${escapeHtml(creatorDraft.player)}" placeholder="Seu nome" />
        </div>
      </div>
      <div class="text-xs">
        <label class="block text-zinc-400 mb-1">Arquétipo (25 disponíveis)</label>
        <select id="cr-arch" class="pd-input w-full px-3 py-2 rounded">
          ${Object.values(ARQUETIPOS).map((a) => `<option value="${a.id}" ${a.id === creatorDraft.archetype ? 'selected' : ''}>${escapeHtml(a.name)}</option>`).join('')}
        </select>
      </div>
      <div class="pd-card rounded p-3 text-xs space-y-1">
        <div class="font-semibold text-amber-400">${escapeHtml(arch.abilityName)}</div>
        <p class="text-zinc-300">${escapeHtml(arch.abilityDesc)}</p>
        <div class="text-[11px] font-mono text-zinc-400 pt-1">
          Perícias do Arquétipo: ${Object.entries(arch.skills).map(([k, v]) => `${SKILLS_DATA.find((s) => s.id === k)?.name || k} (${v})`).join(' · ')}
        </div>
      </div>
    `;
    document.getElementById('cr-name').addEventListener('input', (e) => (creatorDraft.name = e.target.value));
    document.getElementById('cr-player').addEventListener('input', (e) => (creatorDraft.player = e.target.value));
    document.getElementById('cr-arch').addEventListener('change', (e) => {
      creatorDraft.archetype = e.target.value;
      creatorDraft.freeSkills = [];
      creatorDraft.promoteSkill = '';
      renderCreatorStep();
    });
  } else if (creatorStep === 2) {
    body.innerHTML = `
      <p class="text-xs text-zinc-300">Distribua o array padrão <strong class="font-mono text-amber-400">d10, d8, d6, d6, d4</strong> entre os 5 Atributos:</p>
      <div class="grid grid-cols-1 sm:grid-cols-5 gap-2">
        ${ATTRIBUTES.map((a) => `
          <div class="pd-card rounded p-3 text-center space-y-2">
            <div class="font-display text-sm font-bold uppercase text-white">${a.name}</div>
            <select class="pd-input w-full px-2 py-1.5 rounded font-mono text-xs text-center cr-attr-sel" data-attr="${a.id}">
              ${['d10', 'd8', 'd6', 'd4'].map((d) => `<option value="${d}" ${creatorDraft.attributes[a.id] === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>`).join('')}
      </div>
      <p class="text-[11px] text-zinc-400">Dica: verifique se tem exatamente 1× d10, 1× d8, 2× d6 e 1× d4.</p>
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
      <div class="text-xs text-zinc-300 space-y-1">
        <p>Escolha até <strong class="text-amber-400">${maxFree} Perícias Livres (d6)</strong>. Você pode trocar 2 escolhas livres para promover 1 perícia treinada de d6 para d8.</p>
        <div class="flex items-center gap-2 pt-1">
          <span class="text-zinc-400">Promover 1 perícia d6 → d8 (custa 2 escolhas):</span>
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
            <label class="pd-card rounded p-2 flex items-center gap-2 text-xs cursor-pointer ${checked ? 'border-amber-500 bg-amber-950/20' : ''}">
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
        <span class="text-zinc-300">Saldo inicial: <strong>+2 pts</strong> · Máximo <strong>4 traços</strong> · Saldo final ≥ 0.</span>
        <span class="font-mono font-bold ${bal < 0 ? 'text-red-400' : 'text-amber-400'}">Saldo: ${bal >= 0 ? '+' : ''}${bal} (${creatorDraft.traits.length}/4)</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto scroll-thin">
        ${ALL_TRAITS.map((t) => {
          const checked = creatorDraft.traits.includes(t.id);
          return `
          <label class="pd-card rounded p-2 flex items-start gap-2 text-xs cursor-pointer ${checked ? 'border-amber-500 bg-amber-950/20' : ''}">
            <input type="checkbox" class="mt-0.5 accent-amber-500 cr-trait-chk" value="${t.id}" ${checked ? 'checked' : ''} />
            <div>
              <span class="font-semibold text-white">${escapeHtml(t.name)}</span>
              <span class="font-mono text-[10px] ${t.type === 'positive' ? 'text-emerald-400' : 'text-red-400'}">(${t.cost > 0 ? `+${t.cost}` : t.cost})</span>
              <div class="text-[10px] text-zinc-400">${escapeHtml(t.desc)}</div>
            </div>
          </label>`;
        }).join('')}
      </div>
      ${
        bal > 0
          ? `<div class="pd-card rounded p-2.5 text-xs text-zinc-300">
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
    evoPoints
  });

  library.unshift(newChar);
  activeId = newChar.id;
  saveToStorage();
  document.getElementById('modal-creator').classList.add('hidden');
  renderAll();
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

  document.getElementById('lock-durability-select').innerHTML = LOCK_DURABILITIES.map(
    (l) => `<option value="${l.id}">${escapeHtml(l.name)}</option>`
  ).join('');

  document.getElementById('hacking-level-select').innerHTML = Object.entries(HACKING_LEVELS)
    .map(([k, v]) => `<option value="${k}">${escapeHtml(v.name)}</option>`)
    .join('');

  document.getElementById('apocalypse-style-select').innerHTML = APOCALYPSE_STYLES.map(
    (s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`
  ).join('');

  document.getElementById('settle-size').innerHTML = Object.entries(SETTLEMENT_SIZES)
    .map(([k, v]) => `<option value="${k}">${escapeHtml(v.name)}</option>`)
    .join('');

  document.getElementById('settle-location').innerHTML = Object.entries(SETTLEMENT_LOCATIONS)
    .map(([k, v]) => `<option value="${k}">${escapeHtml(v.name)}</option>`)
    .join('');

  document.getElementById('npc-stage-input').innerHTML = NPC_RELATION_STAGES.map(
    (st) => `<option value="${st.id}">${escapeHtml(st.name)}</option>`
  ).join('');

  document.getElementById('bestiary-preset-select').innerHTML = BESTIARY_PRESETS.map(
    (b, idx) => `<option value="${idx}">${escapeHtml(b.name)} (${b.pv} PV)</option>`
  ).join('');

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

function refreshCatalogSelect() {
  const cat = document.getElementById('catalog-category-filter').value;
  const items = cat === 'all' ? CATALOG_ITEMS : CATALOG_ITEMS.filter((i) => i.category === cat);
  document.getElementById('catalog-item-select').innerHTML = items
    .map((i) => `<option value="${i.id}">${escapeHtml(i.name)} (${i.slots} slot)</option>`)
    .join('');
}

function renderAll() {
  document.getElementById('library-count').textContent = library.length;
  renderPage1();
  renderPage2();
  renderPage3();
  renderPage4();
}

function bindEvents() {
  // Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-page').forEach((p) => p.classList.add('hidden'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.remove('hidden');
    });
  });

  // Fechar modais
  document.querySelectorAll('.modal-close').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.closest('.fixed').classList.add('hidden');
    });
  });

  // Top buttons
  document.getElementById('btn-open-creator').addEventListener('click', openCreator);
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

  function renderLibraryModal() {
    const list = document.getElementById('library-list');
    const query = (document.getElementById('lib-search')?.value || '').trim().toLowerCase();
    const archFilter = document.getElementById('lib-filter-arch')?.value || 'all';
    const sortBy = document.getElementById('lib-sort')?.value || 'recent';

    let items = [...library].filter((c) => {
      const archName = (ARQUETIPOS[c.archetype]?.name || '').toLowerCase();
      const matchQuery =
        !query ||
        (c.name || '').toLowerCase().includes(query) ||
        (c.player || '').toLowerCase().includes(query) ||
        archName.includes(query);
      const matchArch = archFilter === 'all' || c.archetype === archFilter;
      return matchQuery && matchArch;
    });

    if (sortBy === 'name') {
      items.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (sortBy === 'evo') {
      items.sort((a, b) => (b.evoPoints || 0) - (a.evoPoints || 0));
    } else {
      items.sort((a, b) => (b.updatedTimestamp || 0) - (a.updatedTimestamp || 0));
    }

    if (items.length === 0) {
      list.innerHTML = `<div class="col-span-full text-center text-xs text-zinc-500 py-8">Nenhum sobrevivente encontrado com esse filtro.</div>`;
      return;
    }

    list.innerHTML = items
      .map((c) => {
        const isCurrent = c.id === activeId;
        const maxCond = getMaxCondition(c);
        const maxPanic = getMaxPanic(c);
        const condPct = Math.min(100, Math.round(((c.condition || 0) / maxCond) * 100));
        const panicPct = Math.min(100, Math.round(((c.panic || 0) / maxPanic) * 100));
        const slots = getSlotStats(c);
        const guard = getGuard(c);
        const move = getMovement(c);
        const initials = (c.name || 'S')
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0].toUpperCase())
          .join('');
        const archName = ARQUETIPOS[c.archetype]?.name || 'Sobrevivente';
        const statusBadge =
          (c.condition || 0) >= maxCond
            ? '<span class="px-1.5 py-0.5 rounded bg-red-900/90 text-red-200 font-mono text-[10px]">MORRENDO</span>'
            : (c.panic || 0) >= (maxPanic === 6 ? 3 : 4)
            ? '<span class="px-1.5 py-0.5 rounded bg-amber-900/90 text-amber-200 font-mono text-[10px]">CRISE</span>'
            : isCurrent
            ? '<span class="px-1.5 py-0.5 rounded bg-emerald-900/80 text-emerald-300 font-mono text-[10px]">ATIVO</span>'
            : '';

        return `
          <div class="pd-card pd-card-hover rounded-lg p-3.5 space-y-3 flex flex-col justify-between ${isCurrent ? 'border-amber-500/80 bg-[#1a1d24]' : ''}">
            <div class="space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-10 h-10 rounded-md bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700 flex items-center justify-center font-display font-bold text-base text-amber-400 shrink-0">
                    ${escapeHtml(initials)}
                  </div>
                  <div class="min-w-0">
                    <div class="font-semibold text-white text-sm truncate">${escapeHtml(c.name || 'Sem Nome')}</div>
                    <div class="text-[11px] font-mono text-zinc-400 truncate">
                      ${escapeHtml(archName)}${c.player ? ` · ${escapeHtml(c.player)}` : ''}
                    </div>
                  </div>
                </div>
                ${statusBadge}
              </div>

              <div class="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div>
                  <div class="flex justify-between text-zinc-400 mb-0.5">
                    <span>Condição</span><span class="text-red-400">${c.condition || 0}/${maxCond}</span>
                  </div>
                  <div class="mini-bar-track"><div class="mini-bar-fill-cond" style="width:${condPct}%"></div></div>
                </div>
                <div>
                  <div class="flex justify-between text-zinc-400 mb-0.5">
                    <span>Pânico</span><span class="text-amber-400">${c.panic || 0}/${maxPanic}</span>
                  </div>
                  <div class="mini-bar-track"><div class="mini-bar-fill-panic" style="width:${panicPct}%"></div></div>
                </div>
              </div>

              <div class="flex flex-wrap gap-1 text-[10px] font-mono text-zinc-300">
                ${ATTRIBUTES.map((a) => `<span class="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">${a.short} <strong class="text-amber-300">${c.attributes?.[a.id] || 'd6'}</strong></span>`).join('')}
              </div>

              <div class="flex flex-wrap items-center justify-between text-[11px] font-mono text-zinc-400 pt-1 border-t border-zinc-800/70">
                <span>Guarda <strong class="text-white">${guard}</strong> · ${move}</span>
                <span>Slots <strong class="text-white">${slots.used}/${slots.max}</strong> · Evo <strong class="text-emerald-400">${c.evoPoints || 0}</strong></span>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-zinc-800/70">
              <button class="pd-btn-amber px-3 py-1 rounded text-xs flex-1 select-char-btn" data-id="${c.id}">
                ${isCurrent ? '✔ Em Uso' : 'Abrir Ficha'}
              </button>
              <button class="pd-btn px-2.5 py-1 rounded text-xs duplicate-char-btn" data-id="${c.id}" title="Duplicar Sobrevivente">📋</button>
              <button class="pd-btn px-2.5 py-1 rounded text-xs export-char-btn" data-id="${c.id}" title="Exportar JSON">📥</button>
              <button class="pd-btn px-2.5 py-1 rounded text-xs text-red-400 delete-char-btn" data-id="${c.id}" title="Excluir">🗑</button>
            </div>
          </div>`;
      })
      .join('');
  }

  document.getElementById('btn-open-library').addEventListener('click', () => {
    renderLibraryModal();
    document.getElementById('modal-library').classList.remove('hidden');
  });
  document.getElementById('lib-search')?.addEventListener('input', renderLibraryModal);
  document.getElementById('lib-filter-arch')?.addEventListener('change', renderLibraryModal);
  document.getElementById('lib-sort')?.addEventListener('change', renderLibraryModal);
  document.getElementById('lib-btn-new')?.addEventListener('click', () => {
    document.getElementById('modal-library').classList.add('hidden');
    openCreator();
  });
  document.getElementById('lib-btn-export-all')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(library, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ProjetoDeclinio_Backup_${library.length}_fichas.json`;
    a.click();
    showToast(`Backup de ${library.length} ficha(s) exportado!`);
  });

  document.getElementById('library-list').addEventListener('click', (e) => {
    const sel = e.target.closest('.select-char-btn');
    const dup = e.target.closest('.duplicate-char-btn');
    const exp = e.target.closest('.export-char-btn');
    const del = e.target.closest('.delete-char-btn');
    if (sel) {
      activeId = sel.dataset.id;
      saveToStorage(false);
      document.getElementById('modal-library').classList.add('hidden');
      renderAll();
    } else if (dup) {
      const orig = library.find((c) => c.id === dup.dataset.id);
      if (!orig) return;
      const copy = {
        ...JSON.parse(JSON.stringify(orig)),
        id: uid(),
        name: `${orig.name} (Cópia)`,
        updatedTimestamp: Date.now()
      };
      library.unshift(copy);
      saveToStorage(false);
      if (currentUser && cloudAPI) cloudAPI.saveSurvivor(currentUser.uid, copy);
      renderLibraryModal();
      renderAll();
      showToast(`"${orig.name}" duplicado!`);
    } else if (exp) {
      const target = library.find((c) => c.id === exp.dataset.id);
      if (!target) return;
      const blob = new Blob([JSON.stringify(target, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${(target.name || 'sobrevivente').replace(/\s+/g, '_')}.json`;
      a.click();
    } else if (del) {
      const id = del.dataset.id;
      if (library.length <= 1) return showToast('Mantenha pelo menos 1 sobrevivente.', 'warn');
      library = library.filter((c) => c.id !== id);
      if (!deletedIds.includes(id)) deletedIds.push(id);
      if (activeId === id) activeId = library[0].id;
      saveToStorage(false);
      if (currentUser && cloudAPI) cloudAPI.deleteSurvivor(currentUser.uid, id);
      renderLibraryModal();
      renderAll();
      showToast('Sobrevivente removido.');
    }
  });

  document.getElementById('btn-open-roller').addEventListener('click', () => {
    document.getElementById('modal-roller').classList.remove('hidden');
  });
  document.querySelectorAll('.quick-die').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = Number(btn.dataset.die);
      const r = rollDie(s);
      document.getElementById('quick-die-result').textContent = `1d${s} → ${r}`;
    });
  });

  document.getElementById('btn-print').addEventListener('click', () => window.print());

  document.getElementById('btn-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(getActiveSurvivor(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(getActiveSurvivor().name || 'sobrevivente').replace(/\s+/g, '_')}.json`;
    a.click();
  });

  document.getElementById('input-import-json').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (Array.isArray(parsed)) {
          const importedList = parsed.map((p) => createDefaultSurvivor({ ...p, id: uid(), updatedTimestamp: Date.now() }));
          library = [...importedList, ...library];
          if (importedList[0]) activeId = importedList[0].id;
          saveToStorage();
          renderAll();
          showToast(`${importedList.length} ficha(s) importada(s) do backup!`);
        } else {
          const imported = createDefaultSurvivor({ ...parsed, id: uid(), updatedTimestamp: Date.now() });
          library.unshift(imported);
          activeId = imported.id;
          saveToStorage();
          renderAll();
          showToast(`Ficha "${imported.name}" importada!`);
        }
      } catch {
        showToast('Arquivo JSON inválido.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Page 1 — Identidade
  document.getElementById('char-name').addEventListener('input', (e) => {
    getActiveSurvivor().name = e.target.value;
    saveToStorage();
  });
  document.getElementById('char-player').addEventListener('input', (e) => {
    getActiveSurvivor().player = e.target.value;
    saveToStorage();
  });
  document.getElementById('char-archetype').addEventListener('change', (e) => {
    getActiveSurvivor().archetype = e.target.value;
    saveToStorage();
    renderAll();
  });

  // Turno
  document.getElementById('turn-actions-container').addEventListener('click', (e) => {
    const char = getActiveSurvivor();
    const actBtn = e.target.closest('.toggle-action-btn');
    if (actBtn) {
      const idx = Number(actBtn.dataset.idx);
      char.turn.actions[idx] = !char.turn.actions[idx];
      saveToStorage();
      renderPage1();
    } else if (e.target.closest('#toggle-reaction-btn')) {
      char.turn.reaction = !char.turn.reaction;
      saveToStorage();
      renderPage1();
    }
  });
  document.getElementById('btn-reset-turn').addEventListener('click', () => {
    const char = getActiveSurvivor();
    char.turn = { actions: [true, true, true], reaction: true, attacks: 0 };
    saveToStorage();
    renderPage1();
  });
  document.getElementById('btn-atk-plus').addEventListener('click', () => {
    const char = getActiveSurvivor();
    char.turn.attacks = (char.turn.attacks || 0) + 1;
    saveToStorage();
    renderPage1();
  });
  document.getElementById('btn-atk-minus').addEventListener('click', () => {
    const char = getActiveSurvivor();
    char.turn.attacks = Math.max(0, (char.turn.attacks || 0) - 1);
    saveToStorage();
    renderPage1();
  });

  // Condição & Pânico Pips
  document.getElementById('condition-pips').addEventListener('click', (e) => {
    const btn = e.target.closest('.cond-pip-btn');
    if (!btn) return;
    const char = getActiveSurvivor();
    const val = Number(btn.dataset.val);
    char.condition = char.condition === val ? val - 1 : val;
    saveToStorage();
    renderPage1();
  });
  document.getElementById('panic-pips').addEventListener('click', (e) => {
    const btn = e.target.closest('.panic-pip-btn');
    if (!btn) return;
    const char = getActiveSurvivor();
    const val = Number(btn.dataset.val);
    char.panic = char.panic === val ? val - 1 : val;
    saveToStorage();
    renderPage1();
  });

  document.getElementById('btn-dying-next-round').addEventListener('click', () => {
    const char = getActiveSurvivor();
    char.dyingRounds = (char.dyingRounds || 0) + 1;
    saveToStorage();
    renderPage1();
  });
  document.getElementById('btn-stabilize-roll').addEventListener('click', () => {
    const lastDmg = Number(document.getElementById('dmg-incoming-input').value || 0);
    const dt = 10 + lastDmg;
    document.getElementById('roll-dt').value = dt;
    const res = performSkillRoll(`Estabilizar Morrendo (Primeiros Socorros DT ${dt})`, 'intelecto', 'primeiros_socorros');
    if (res.success) {
      const char = getActiveSurvivor();
      char.condition = Math.max(0, getMaxCondition(char) - 1);
      char.dyingRounds = 0;
      saveToStorage();
      renderPage1();
      showToast('Sobrevivente estabilizado!');
    }
  });

  document.getElementById('btn-apply-dmg').addEventListener('click', () => {
    const char = getActiveSurvivor();
    const dmg = Number(document.getElementById('dmg-incoming-input').value || 0);
    const [m, mod, sev] = getThresholds(char);
    let boxes = 0;
    let tier = 'Absorvido';
    if (dmg >= sev) {
      boxes = 3;
      tier = `Limiar Severo (3 quad.)! Role Físico + Vigor DT ${4 + dmg} e 1d6 Ferimento Severo.`;
    } else if (dmg >= mod) {
      boxes = 2;
      tier = 'Limiar Moderado (2 quad.)';
    } else if (dmg >= m) {
      boxes = 1;
      tier = 'Limiar Menor (1 quad.)';
    }
    char.condition = Math.min(getMaxCondition(char), (char.condition || 0) + boxes);
    document.getElementById('dmg-feedback').textContent = tier;
    saveToStorage();
    renderPage1();
  });

  document.getElementById('btn-roll-resilience').addEventListener('click', () => {
    performSkillRoll('Teste de Pânico (Espírito + Resiliência)', 'espirito', 'resiliencia');
  });

  // Armas rápidas
  document.getElementById('quick-weapons-list').addEventListener('click', (e) => {
    const char = getActiveSurvivor();
    if (e.target.closest('#btn-unarmed-atk')) {
      const penaltySteps = -(char.turn?.attacks || 0);
      const res = performSkillRoll('Ataque Desarmado (Físico + Briga)', 'fisico', 'briga', penaltySteps);
      char.turn.attacks = (char.turn.attacks || 0) + 1;
      saveToStorage();
      renderPage1();
      showToast(`Dano desarmado: ${res.rb} (RB)`);
      return;
    }
    const atkBtn = e.target.closest('.quick-atk-btn');
    const relBtn = e.target.closest('.quick-reload-btn');
    if (atkBtn) {
      const w = char.inventory.find((i) => i.uid === atkBtn.dataset.uid);
      if (!w) return;
      if (w.cap && (w.ammo ?? w.cap) <= 0) return showToast('Arma sem munição! Recarregue primeiro.', 'warn');
      const penaltySteps = -(char.turn?.attacks || 0);
      const res = performSkillRoll(`Ataque: ${w.name}`, w.attr || 'fisico', w.skill || 'briga', penaltySteps);
      const totalDmg = res.rb + Number(w.dmgBonus || 0) + Number(w.calib || 0);
      if (w.cap) w.ammo = Math.max(0, (w.ammo ?? w.cap) - 1);
      char.turn.attacks = (char.turn.attacks || 0) + 1;
      saveToStorage();
      renderPage1();
      if (res.isFumble && (w.prop || '').includes('Defeito')) {
        showToast(`⚠ FALHA CRÍTICA com ${w.name}! Arma travou/quebrou (Defeito)!`, 'error');
      } else {
        showToast(`Dano calculado de ${w.name}: ${totalDmg} (RB ${res.rb} + ${w.dmgBonus || 0} + calib ${w.calib || 0})`);
      }
    } else if (relBtn) {
      const w = char.inventory.find((i) => i.uid === relBtn.dataset.uid);
      if (!w || !w.cap) return;
      w.ammo = w.cap;
      saveToStorage();
      renderPage1();
      showToast(`${w.name} recarregada (${w.cap}/${w.cap}).`);
    }
  });

  // Atributos & Perícias
  document.getElementById('skill-search').addEventListener('input', renderAttributesAndSkills);
  document.getElementById('attributes-skills-grid').addEventListener('change', (e) => {
    const char = getActiveSurvivor();
    if (e.target.classList.contains('attr-die-select')) {
      char.attributes[e.target.dataset.attr] = e.target.value;
      saveToStorage();
      renderPage1();
    } else if (e.target.classList.contains('skill-die-select')) {
      char.skills[e.target.dataset.skill] = e.target.value;
      saveToStorage();
    }
  });
  document.getElementById('attributes-skills-grid').addEventListener('click', (e) => {
    const sBtn = e.target.closest('.roll-skill-btn');
    const aBtn = e.target.closest('.roll-attr-btn');
    if (sBtn) {
      performSkillRoll(sBtn.dataset.name, sBtn.dataset.attr, sBtn.dataset.skill);
    } else if (aBtn) {
      performSkillRoll(`Atributo: ${aBtn.dataset.name}`, aBtn.dataset.attr, null);
    }
  });

  // Page 2 — Evolução & Descanso
  document.getElementById('btn-evo-plus').addEventListener('click', () => {
    const char = getActiveSurvivor();
    char.evoPoints = (char.evoPoints || 0) + 1;
    saveToStorage();
    renderPage2();
  });
  document.getElementById('btn-evo-minus').addEventListener('click', () => {
    const char = getActiveSurvivor();
    char.evoPoints = Math.max(0, (char.evoPoints || 0) - 1);
    saveToStorage();
    renderPage2();
  });

  document.getElementById('btn-open-evo').addEventListener('click', () => {
    const char = getActiveSurvivor();
    if ((char.evoPoints || 0) < 3) return showToast('São necessários 3 Pontos de Evolução.', 'warn');
    document.getElementById('modal-evo').classList.remove('hidden');
    refreshEvoTargets();
  });
  document.getElementById('evo-type-select').addEventListener('change', refreshEvoTargets);
  document.getElementById('btn-confirm-evo').addEventListener('click', () => {
    const char = getActiveSurvivor();
    if ((char.evoPoints || 0) < 3) return;
    const type = document.getElementById('evo-type-select').value;
    const target = document.getElementById('evo-target-select').value;
    if (type === 'attr') {
      char.attributes[target] = shiftDie(char.attributes[target], 1);
    } else if (type === 'skill') {
      const cur = char.skills[target] || 'd4';
      char.skills[target] = cur === 'd4' ? 'd6' : shiftDie(cur, 1);
    } else if (type === 'trait') {
      if (!char.traits.includes(target)) char.traits.push(target);
    }
    char.evoPoints -= 3;
    saveToStorage();
    document.getElementById('modal-evo').classList.add('hidden');
    renderAll();
    showToast('Evolução aplicada (-3 pontos)!');
  });

  document.getElementById('btn-rest-alerta-cond').addEventListener('click', () => {
    const char = getActiveSurvivor();
    let rec = 2 + (hasTrait(char, 'cicatrizador_rapido') ? 1 : 0) - (hasTrait(char, 'cicatrizacao_lenta') ? 1 : 0);
    rec = Math.max(0, rec);
    char.condition = Math.max(0, (char.condition || 0) - rec);
    saveToStorage();
    renderAll();
    showToast(`Descanso Alerta: -${rec} quadrado(s) de Condição.`);
  });
  document.getElementById('btn-rest-alerta-panic').addEventListener('click', () => {
    const char = getActiveSurvivor();
    char.panic = Math.max(0, (char.panic || 0) - 1);
    saveToStorage();
    renderAll();
    showToast('Descanso Alerta: -1 quadrado de Pânico.');
  });
  document.getElementById('btn-rest-seguro').addEventListener('click', () => {
    const char = getActiveSurvivor();
    let recCond = 4 + (hasTrait(char, 'cicatrizador_rapido') ? 1 : 0) - (hasTrait(char, 'cicatrizacao_lenta') ? 1 : 0);
    char.condition = Math.max(0, (char.condition || 0) - Math.max(1, recCond));
    const hasCapela = (masterState.settlement.improvements || []).includes('capela');
    const recPanic = 4 + (hasCapela ? 1 : 0);
    char.panic = Math.max(0, (char.panic || 0) - recPanic);
    char.activeConditions = (char.activeConditions || []).filter((c) => c !== 'exausto');
    saveToStorage();
    renderAll();
    showToast(`Descanso Seguro: -${recCond} Condição, -${recPanic} Pânico e removeu Exausto!`);
  });

  // Condições & Ferimentos
  document.getElementById('conditions-checklist').addEventListener('change', (e) => {
    if (!e.target.classList.contains('cond-checkbox')) return;
    const char = getActiveSurvivor();
    const id = e.target.dataset.cond;
    if (e.target.checked) {
      if (!char.activeConditions.includes(id)) char.activeConditions.push(id);
    } else {
      char.activeConditions = char.activeConditions.filter((x) => x !== id);
    }
    saveToStorage();
    renderPage1();
    renderPage2();
  });

  document.getElementById('btn-roll-severe-injury').addEventListener('click', () => {
    const r = rollDie(6);
    const inj = SEVERE_INJURIES_TABLE.find((x) => x.roll === r);
    const char = getActiveSurvivor();
    char.severeInjuries.push({ ...inj });
    if (r === 6) char.evoPoints = (char.evoPoints || 0) + 1;
    saveToStorage();
    renderAll();
    showToast(`Ferimento Severo (1d6 = ${r}): ${inj.name}`, 'warn');
  });

  document.getElementById('severe-injuries-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.remove-injury-btn');
    if (!btn) return;
    getActiveSurvivor().severeInjuries.splice(Number(btn.dataset.idx), 1);
    saveToStorage();
    renderAll();
  });

  // Traços
  document.getElementById('btn-add-creation-trait').addEventListener('click', () => {
    const char = getActiveSurvivor();
    const id = document.getElementById('select-creation-trait').value;
    if (char.traits.includes(id)) return showToast('Traço já adicionado.', 'warn');
    if (char.traits.length >= 4) return showToast('Máximo de 4 traços de criação.', 'warn');
    char.traits.push(id);
    saveToStorage();
    renderAll();
  });
  document.getElementById('creation-traits-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.remove-trait-btn');
    if (!btn) return;
    const char = getActiveSurvivor();
    char.traits = char.traits.filter((x) => x !== btn.dataset.id);
    saveToStorage();
    renderAll();
  });
  document.getElementById('btn-add-narrative-trait').addEventListener('click', () => {
    const name = document.getElementById('narrative-trait-name').value.trim();
    const desc = document.getElementById('narrative-trait-desc').value.trim();
    if (!name) return;
    getActiveSurvivor().narrativeTraits.push({ name, desc });
    document.getElementById('narrative-trait-name').value = '';
    document.getElementById('narrative-trait-desc').value = '';
    saveToStorage();
    renderPage2();
  });
  document.getElementById('narrative-traits-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.remove-narr-trait-btn');
    if (!btn) return;
    getActiveSurvivor().narrativeTraits.splice(Number(btn.dataset.idx), 1);
    saveToStorage();
    renderPage2();
  });

  // Inventário
  document.getElementById('catalog-category-filter').addEventListener('change', refreshCatalogSelect);
  document.getElementById('btn-add-catalog-item').addEventListener('click', () => {
    const id = document.getElementById('catalog-item-select').value;
    const catItem = CATALOG_ITEMS.find((i) => i.id === id);
    if (!catItem) return;
    getActiveSurvivor().inventory.push({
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
  });
  document.getElementById('btn-add-custom-item').addEventListener('click', () => {
    const name = document.getElementById('custom-item-name').value.trim();
    const slots = Number(document.getElementById('custom-item-slots').value || 1);
    const prop = document.getElementById('custom-item-prop').value.trim();
    if (!name) return;
    getActiveSurvivor().inventory.push({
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
  });

  document.getElementById('inventory-list').addEventListener('click', (e) => {
    const char = getActiveSurvivor();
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
      p.classList.remove('active', 'border-amber-500', 'text-amber-300');
    });
    pill.classList.add('active', 'border-amber-500', 'text-amber-300');
    renderInventory();
  });

  document.getElementById('equipped-arsenal-grid')?.addEventListener('click', (e) => {
    const char = getActiveSurvivor();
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
        showToast(`⚠ FALHA CRÍTICA com ${w.name}! Arma travou/quebrou (Defeito)!`, 'error');
      } else {
        showToast(`Dano calculado de ${w.name}: ${totalDmg} (RB ${res.rb} + ${w.dmgBonus || 0} + calib ${w.calib || 0})`);
      }
    } else if (relBtn) {
      const w = char.inventory.find((i) => i.uid === relBtn.dataset.uid);
      if (!w || !w.cap) return;
      w.ammo = w.cap;
      saveToStorage();
      renderAll();
      showToast(`${w.name} recarregada (${w.cap}/${w.cap}).`);
    }
  });

  document.getElementById('equipped-arsenal-grid')?.addEventListener('change', (e) => {
    const char = getActiveSurvivor();
    if (e.target.classList.contains('item-calib-select')) {
      const it = char.inventory.find((i) => i.uid === e.target.dataset.uid);
      if (it) it.calib = Number(e.target.value);
      saveToStorage();
      renderAll();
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

  // Page 3 — Subsistemas
  document.querySelectorAll('.sub-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const char = getActiveSurvivor();
      const key = btn.dataset.sub;
      char.subsystems[key] = Math.max(0, (char.subsystems[key] || 0) + Number(btn.dataset.delta));
      saveToStorage();
      renderPage3();
    });
  });

  document.getElementById('btn-roll-balance').addEventListener('click', () => {
    performSkillRoll('Equilíbrio (Destreza + Acrobacia)', 'destreza', 'acrobacia');
  });
  document.getElementById('btn-roll-lock-attempts').addEventListener('click', () => {
    const durId = document.getElementById('lock-durability-select').value;
    const dur = LOCK_DURABILITIES.find((l) => l.id === durId) || LOCK_DURABILITIES[0];
    const r = Math.floor(Math.random() * (dur.max - dur.min + 1)) + dur.min;
    const char = getActiveSurvivor();
    const bonus = hasTrait(char, 'dedos_ageis') ? 1 : 0;
    char.subsystems.lockAttempts = r + bonus;
    saveToStorage();
    renderPage3();
    showToast(`Fechadura (${dur.name}): ${r + bonus} tentativa(s).`);
  });
  document.getElementById('btn-roll-lockpick').addEventListener('click', () => {
    const char = getActiveSurvivor();
    const res = performSkillRoll('Destrancar (Acuidade + Gazuas)', 'acuidade', 'gazuas');
    if (!res.success && char.subsystems.lockAttempts > 0) {
      char.subsystems.lockAttempts -= 1;
      saveToStorage();
      renderPage3();
    }
  });
  document.getElementById('hacking-level-select').addEventListener('change', (e) => {
    getActiveSurvivor().subsystems.hackLevel = Number(e.target.value);
    saveToStorage();
  });
  document.getElementById('btn-gen-hack-keys').addEventListener('click', () => {
    const char = getActiveSurvivor();
    const lvl = Number(document.getElementById('hacking-level-select').value);
    const cfg = HACKING_LEVELS[lvl] || HACKING_LEVELS[1];
    const keys = [];
    for (let i = 0; i < cfg.keys; i++) {
      const dice = Array.from({ length: cfg.maxDice }, () => cfg.pool[Math.floor(Math.random() * cfg.pool.length)]);
      const anti = cfg.antiCount > 0 && i + 1 >= (cfg.antiFrom || 3);
      keys.push({ dice, anti, cracked: false });
    }
    char.subsystems.hackKeys = keys;
    saveToStorage();
    renderPage3();
  });
  document.getElementById('hacking-keys-board').addEventListener('click', (e) => {
    const btn = e.target.closest('.toggle-hack-key-btn');
    if (!btn) return;
    const char = getActiveSurvivor();
    const k = char.subsystems.hackKeys[Number(btn.dataset.idx)];
    if (k) k.cracked = !k.cracked;
    saveToStorage();
    renderPage3();
  });
  document.getElementById('btn-roll-tech').addEventListener('click', () => {
    performSkillRoll('Hacking (Intelecto + Tecnologia)', 'intelecto', 'tecnologia');
  });
  document.getElementById('btn-roll-explosives').addEventListener('click', () => {
    performSkillRoll('Desarmar/Explosivos (Acuidade + Explosivos)', 'acuidade', 'explosivos');
  });
  document.getElementById('btn-roll-stealth').addEventListener('click', () => {
    performSkillRoll('Furtividade (Destreza + Furtividade)', 'destreza', 'furtividade');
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
        ? `${r} — Silencioso (sem atenção)`
        : r <= 4
        ? `${r} — Chama atenção próxima`
        : `${r} — BARULHO ALTO! Atrai infectados/horda!`;
    document.getElementById('noise-roll-result').textContent = msg;
  });

  ['settle-name', 'settle-size', 'settle-location', 'settle-pop', 'settle-sec', 'settle-moral', 'settle-sup', 'settle-mat', 'settle-fuel'].forEach((id) => {
    document.getElementById(id).addEventListener('change', () => {
      const s = masterState.settlement;
      s.name = document.getElementById('settle-name').value;
      s.size = document.getElementById('settle-size').value;
      s.location = document.getElementById('settle-location').value;
      s.pop = Number(document.getElementById('settle-pop').value);
      s.sec = Number(document.getElementById('settle-sec').value);
      s.moral = Number(document.getElementById('settle-moral').value);
      s.sup = Number(document.getElementById('settle-sup').value);
      s.mat = Number(document.getElementById('settle-mat').value);
      s.fuel = Number(document.getElementById('settle-fuel').value);
      saveToStorage();
    });
  });

  document.getElementById('settle-improvements-list').addEventListener('change', (e) => {
    if (!e.target.classList.contains('settle-imp-check')) return;
    const id = e.target.dataset.id;
    const imps = masterState.settlement.improvements || [];
    if (e.target.checked) {
      if (!imps.includes(id)) imps.push(id);
    } else {
      masterState.settlement.improvements = imps.filter((x) => x !== id);
    }
    saveToStorage();
    renderPage4();
  });

  document.getElementById('btn-roll-settlement-event').addEventListener('click', () => {
    const r = rollDie(10);
    const ev = SETTLEMENT_EVENTS.find((x) => x.roll === r);
    const out = document.getElementById('settlement-event-output');
    out.classList.remove('hidden');
    out.innerHTML = `<strong>1d10 = ${r} — ${escapeHtml(ev.name)}:</strong> ${escapeHtml(ev.desc)}`;
  });

  document.getElementById('btn-roll-road-event').addEventListener('click', () => {
    const r = rollDie(12);
    document.getElementById('road-event-output').textContent = ROAD_EVENTS[r - 1];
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

  // Cloud Campaigns
  document.getElementById('btn-create-campaign').addEventListener('click', async () => {
    if (!currentUser || !cloudAPI) return showToast('Entre com sua conta Google primeiro.', 'warn');
    const name = document.getElementById('camp-create-name').value.trim() || 'Mesa Projeto: Declínio';
    const code = 'PD' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const payload = {
      code,
      name,
      ownerUid: currentUser.uid,
      apocalypseStyle: masterState.apocalypseStyle,
      settlement: masterState.settlement,
      npcs: masterState.npcs,
      threats: masterState.threats,
      updatedAt: Date.now()
    };
    const ok = await cloudAPI.saveCampaignImmediate(payload);
    if (ok) {
      await cloudAPI.registerUserCampaign(currentUser.uid, { code, name, role: 'master' });
      connectToCampaign(code);
      showToast(`Campanha criada! Código: ${code}`);
    }
  });

  document.getElementById('btn-join-campaign').addEventListener('click', async () => {
    if (!currentUser || !cloudAPI) return showToast('Entre com sua conta Google primeiro.', 'warn');
    const code = document.getElementById('camp-join-code').value.trim().toUpperCase();
    if (!code) return;
    const data = await cloudAPI.getCampaignByCode(code);
    if (!data) return showToast('Campanha não encontrada.', 'error');
    await cloudAPI.registerUserCampaign(currentUser.uid, { code, name: data.name, role: 'player' });
    connectToCampaign(code);
    showToast(`Conectado à campanha ${data.name}!`);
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
        if (library.length === 0) library.push(createDefaultSurvivor());
        if (!library.some((c) => c.id === activeId)) activeId = library[0].id;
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
        if (!library.some((c) => c.id === activeId)) activeId = library[0].id;
        saveToStorage(false);
        renderAll();
      }
    },
    onToast: (msg) => showToast(msg)
  });

  document.getElementById('btn-google-login').addEventListener('click', () => cloudAPI?.login());
  document.getElementById('btn-google-logout').addEventListener('click', () => cloudAPI?.logout());
});
