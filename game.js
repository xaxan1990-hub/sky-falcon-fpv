const ADSGRAM_REWARDED_BLOCK_ID = "65244";
const ADSGRAM_INTERSTITIAL_BLOCK_ID = "int-65245";
const ADSGRAM_DEBUG = false; // true — только для тестового режима AdsGram
const BOT_APP_URL = "https://t.me/sky_falcon_fpv_bot/play";

(() => {
  'use strict';

  /* ==========================================================================
     Config
     ========================================================================== */

  const TAU = Math.PI * 2;
  const WORLD = { w: 3000, h: 3000 };
  const FALL_TIME = 0.8;
  const BOMB_DRIFT = 0.55;
  const BOMB_VELOCITY_DRIFT = 0.12;
  const INTERSTITIAL_COOLDOWN = 180 * 1000;
  const SAVE_KEY = 'skyfalcon.save.v1';
  const CLOUD_KEY = 'skyfalcon_save_v1';
  const MAX_LEVEL = 10;
  const TARGET_LOCK_RANGE = 560;
  const JOY_RADIUS = 58;

  const TYPES = {
    fuel: { r: 34, credits: 130, ru: 'Топливный склад', en: 'Fuel depot' },
    armor: { r: 25, credits: 190, ru: 'Бронемашина', en: 'Armor' },
    radar: { r: 24, credits: 220, ru: 'РЛС', en: 'Radar' },
    aa: { r: 23, credits: 260, ru: 'ПВО', en: 'AA turret' },
    ew: { r: 27, credits: 240, ru: 'РЭБ', en: 'EW tower' },
    boss: { r: 58, credits: 1400, ru: 'Командный пункт', en: 'Command post' }
  };

  const UPGRADE_DEFS = [
    {
      key: 'battery',
      ru: 'Батарея',
      en: 'Battery',
      base: 120,
      growth: 1.38,
      descRu: (lvl) => `Время полёта: ${Math.round(batterySeconds(lvl))} сек`,
      descEn: (lvl) => `Flight time: ${Math.round(batterySeconds(lvl))} sec`
    },
    {
      key: 'engines',
      ru: 'Двигатели',
      en: 'Engines',
      base: 130,
      growth: 1.38,
      descRu: (lvl) => `Скорость: ${Math.round(maxSpeed(lvl))} · сопротивление ветру ${Math.round((1 - windResist(lvl)) * 100)}%`,
      descEn: (lvl) => `Speed: ${Math.round(maxSpeed(lvl))} · wind resistance ${Math.round((1 - windResist(lvl)) * 100)}%`
    },
    {
      key: 'ammo',
      ru: 'Боекомплект',
      en: 'Ammo',
      base: 150,
      growth: 1.4,
      descRu: (lvl) => `Заряды: ${bombCharges(lvl)} · радиус взрыва ${Math.round(blastRadius(lvl))}`,
      descEn: (lvl) => `Charges: ${bombCharges(lvl)} · blast radius ${Math.round(blastRadius(lvl))}`
    },
    {
      key: 'ew',
      ru: 'Защита от РЭБ',
      en: 'EW resistance',
      base: 140,
      growth: 1.38,
      descRu: (lvl) => `Помехи −${Math.round(lvl * 8)}% · захват ПВО ${(aaLockTime(lvl)).toFixed(1)} сек`,
      descEn: (lvl) => `Jamming −${Math.round(lvl * 8)}% · AA lock ${(aaLockTime(lvl)).toFixed(1)} sec`
    },
    {
      key: 'optics',
      ru: 'Оптика и баллистика',
      en: 'Optics & ballistics',
      base: 160,
      growth: 1.4,
      descRu: (lvl) => `${lvl >= 1 ? 'Маркер падения включён' : 'Маркер падения с 1 уровня'} · обзор +${Math.round(lvl * 2)}%`,
      descEn: (lvl) => `${lvl >= 1 ? 'Impact marker enabled' : 'Impact marker at level 1'} · view +${Math.round(lvl * 2)}%`
    },
    {
      key: 'armor',
      ru: 'Броня',
      en: 'Armor',
      base: 170,
      growth: 1.4,
      descRu: (lvl) => `Урон ПВО по корпусу −${Math.round((1 - armorReduction(lvl)) * 100)}%`,
      descEn: (lvl) => `AA hull damage −${Math.round((1 - armorReduction(lvl)) * 100)}%`
    },
    {
      key: 'boost',
      ru: 'Форсаж',
      en: 'Afterburner',
      base: 180,
      growth: 1.4,
      descRu: (lvl) => `Радиус FPV-пике +${Math.round(lvl * 4)}%`,
      descEn: (lvl) => `FPV dive radius +${Math.round(lvl * 4)}%`
    }
  ];

  const STRINGS = {
    ru: {
      kicker: 'ТАКТИЧЕСКИЙ СИМУЛЯТОР ОПЕРАТОРА БПЛА',
      lead: 'Автономный разведывательно-ударный дрон. Зачистите сектор, вернитесь на базу и прокачайте машину в ангаре.',
      start: 'ВЛЕТЕТЬ',
      controlsHint: 'Джойстик — в любом месте экрана. WASD / стрелки на ПК. Сброс — заряды, FPV-пике — финальный удар.',
      sector: 'Сектор',
      credits: 'Кредиты',
      targets: 'Цели',
      best: 'Рекорд',
      hangarKicker: 'АНГАР · ПОДГОТОВКА К ВЫЛЕТУ',
      hangar: 'Ангар',
      fly: 'В ВЫЛЕТ',
      warhead: 'Прототип боеголовки',
      warheadDesc: 'Двойной радиус взрыва на следующий вылет',
      warheadActive: 'Боеголовка активна на следующий вылет',
      max: 'МАКС',
      buy: 'Купить',
      resultKicker: 'ОТЧЁТ О ВЫЛЕТЕ',
      resultTitle: 'Вылет завершён',
      reasonBattery: 'Батарея разряжена, дрон возвращён на базу.',
      reasonDive: 'FPV-пике выполнено. Дрон потерян, цели поражены.',
      reasonReturn: 'Дрон возвращён на базу по команде оператора.',
      reasonShotDown: 'Дрон сбит ПВО. Вылет завершён.',
      hull: 'КОРПУС',
      hullCritical: 'КРИТИЧЕСКИЕ ПОВРЕЖДЕНИЯ',
      missileWarning: 'ПУСК РАКЕТЫ',
      kills: 'Целей уничтожено',
      earned: 'Заработано',
      x2: 'Награда ×2',
      x2Desc: 'Удвоить кредиты за вылет',
      x2Done: 'Награда ×2 получена',
      share: 'Поделиться рекордом',
      toHangar: 'В АНГАР',
      sectorClearedKicker: 'ЗОНА КОНТРОЛЯ',
      sectorCleared: 'Сектор зачищен',
      bonus: 'Бонус',
      nextSector: 'Следующий сектор',
      sectorClearedText: 'Все цели сектора уничтожены. Получен бонус за зачистку.',
      emergencyTitle: 'Батарея разряжена',
      emergencyText: 'Дрон теряет высоту. Экстренная батарея даст +45% заряда, чтобы дотянуть до цели.',
      emergencyBtn: 'Экстренная батарея (+45%)',
      emergencySub: 'За просмотр рекламы',
      endFlight: 'Завершить вылет',
      advertisement: 'РЕКЛАМА',
      adLoading: 'Загрузка…',
      adLoadingText: 'Подготовка рекламного блока.',
      testAd: 'Тестовая реклама',
      testAdText: 'Награда будет выдана через 1 секунду…',
      testAdChip: 'ТЕСТОВЫЙ РЕЖИМ',
      adError: 'Реклама недоступна. Попробуйте позже.',
      adNoReward: 'Награда не получена',
      drop: 'СБРОС',
      dive: 'FPV-ПИКЕ',
      diveSub: 'финальная атака',
      bat: 'БАТ',
      spd: 'СКР',
      sig: 'СИГ',
      wind: 'ВЕТЕР',
      tgt: 'ЦЕЛИ',
      modeTac: 'Тактический',
      modeThermal: 'Тепловизор',
      modeNvg: 'Ночное видение',
      aaWarning: 'ПВО ОБСТРЕЛ',
      jamWarning: 'РЭБ · ПОМЕХИ',
      lowBattery: 'НИЗКИЙ ЗАРЯД',
      lockOn: 'ЗАХВАТ',
      noTarget: 'Нет цели для пике',
      bombEmpty: 'Боеприпасы израсходованы',
      sortieStart: 'Вылет в сектор {sector}. Целей: {targets}',
      sectorClearedToast: 'Сектор зачищен! Бонус +{bonus}',
      warheadOn: 'Прототип боеголовки активен',
      warheadReady: 'Боеголовка установлена',
      shareText: 'Я заработал {credits} кредитов и дошёл до сектора {sector} в Sky Falcon: FPV Strike! Сможешь лучше?',
      challengeToast: 'Друг заработал {credits} кредитов в секторе {sector}. Побей его рекорд!',
      emptySector: 'Цели не найдены',
      loading: 'Синхронизация…',
      saved: 'Прогресс сохранён',
      batteryLabel: 'Батарея',
      enginesLabel: 'Двигатели',
      ammoLabel: 'Боекомплект',
      ewLabel: 'Защита от РЭБ',
      opticsLabel: 'Оптика и баллистика',
      armorLabel: 'Броня',
      boostLabel: 'Форсаж',
      dailyBonus: 'Ежедневный бонус: +{credits} кредитов',
      bombRefill: '0 · за рекламу',
      extraBomb: 'Дополнительный заряд получен',
      sectorBonus: 'Бонус сектора'
    },
    en: {
      kicker: 'TACTICAL DRONE OPERATOR SIMULATOR',
      lead: 'An autonomous strike drone. Clear the sector, return to base and upgrade the machine in the hangar.',
      start: 'LAUNCH',
      controlsHint: 'Joystick anywhere on screen. WASD / arrows on desktop. Drop — charges, FPV dive — final strike.',
      sector: 'Sector',
      credits: 'Credits',
      targets: 'Targets',
      best: 'Best',
      hangarKicker: 'HANGAR · PRE-FLIGHT',
      hangar: 'Hangar',
      fly: 'LAUNCH',
      warhead: 'Warhead prototype',
      warheadDesc: 'Double blast radius for the next flight',
      warheadActive: 'Warhead armed for the next flight',
      max: 'MAX',
      buy: 'Buy',
      resultKicker: 'FLIGHT REPORT',
      resultTitle: 'Flight complete',
      reasonBattery: 'Battery depleted, drone returned to base.',
      reasonDive: 'FPV dive complete. Drone lost, targets hit.',
      reasonReturn: 'Drone recalled by the operator.',
      reasonShotDown: 'The drone was shot down by AA. Flight over.',
      hull: 'HULL',
      hullCritical: 'HULL CRITICAL',
      missileWarning: 'MISSILE LAUNCH',
      kills: 'Targets destroyed',
      earned: 'Earned',
      x2: 'Reward ×2',
      x2Desc: 'Double credits for this flight',
      x2Done: '×2 reward claimed',
      share: 'Share my record',
      toHangar: 'TO HANGAR',
      sectorClearedKicker: 'CONTROL ZONE',
      sectorCleared: 'Sector cleared',
      bonus: 'Bonus',
      nextSector: 'Next sector',
      sectorClearedText: 'All targets in the sector are destroyed. Clean-up bonus received.',
      emergencyTitle: 'Battery depleted',
      emergencyText: 'The drone is losing altitude. An emergency battery adds +45% to reach the target.',
      emergencyBtn: 'Emergency battery (+45%)',
      emergencySub: 'Watch an ad',
      endFlight: 'End flight',
      advertisement: 'ADVERTISEMENT',
      adLoading: 'Loading…',
      adLoadingText: 'Preparing the ad unit.',
      testAd: 'Test advertisement',
      testAdText: 'Reward in 1 second…',
      testAdChip: 'TEST MODE',
      adError: 'The ad is unavailable. Try again later.',
      adNoReward: 'No reward received',
      drop: 'DROP',
      dive: 'FPV DIVE',
      diveSub: 'final strike',
      bat: 'BAT',
      spd: 'SPD',
      sig: 'SIG',
      wind: 'WIND',
      tgt: 'TGT',
      modeTac: 'Tactical',
      modeThermal: 'Thermal',
      modeNvg: 'Night vision',
      aaWarning: 'AA FIRE',
      jamWarning: 'EW · JAMMING',
      lowBattery: 'LOW BATTERY',
      lockOn: 'LOCK',
      noTarget: 'No target for dive',
      bombEmpty: 'Out of bombs',
      sortieStart: 'Sector {sector} sortie. Targets: {targets}',
      sectorClearedToast: 'Sector cleared! Bonus +{bonus}',
      warheadOn: 'Warhead prototype active',
      warheadReady: 'Warhead armed',
      shareText: 'I earned {credits} credits and reached sector {sector} in Sky Falcon: FPV Strike! Can you do better?',
      challengeToast: 'Your friend earned {credits} credits in sector {sector}. Beat that record!',
      emptySector: 'No targets found',
      loading: 'Syncing…',
      saved: 'Progress saved',
      batteryLabel: 'Battery',
      enginesLabel: 'Engines',
      ammoLabel: 'Ammo',
      ewLabel: 'EW resistance',
      opticsLabel: 'Optics & ballistics',
      armorLabel: 'Armor',
      boostLabel: 'Afterburner',
      dailyBonus: 'Daily bonus: +{credits} credits',
      bombRefill: '0 · watch an ad',
      extraBomb: 'Extra bomb received',
      sectorBonus: 'Sector bonus'
    }
  };

  /* ==========================================================================
     Helpers
     ========================================================================== */

  const $ = (id) => document.getElementById(id);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const format = (value) => {
    const n = Math.round(Number(value) || 0);
    try {
      return n.toLocaleString(state.lang === 'ru' ? 'ru-RU' : 'en-US');
    } catch (error) {
      return String(n);
    }
  };
  const angleLerp = (a, b, t) => {
    let diff = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
    return a + diff * t;
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normalizeLanguage(code) {
    const value = String(code || '').toLowerCase();
    if (/^(ru|uk|be|kk|ky|uz|tg)/.test(value)) return 'ru';
    return 'en';
  }

  function batterySeconds(lvl = state.upgrades.battery) {
    return 55 + lvl * 8;
  }
  function maxSpeed(lvl = state.upgrades.engines) {
    return 205 + lvl * 9;
  }
  function accelPower(lvl = state.upgrades.engines) {
    return 430 + lvl * 20;
  }
  function windResist(lvl = state.upgrades.engines) {
    return 1 - lvl * 0.055;
  }
  function bombCharges(lvl = state.upgrades.ammo) {
    return Math.min(5, 2 + Math.floor(lvl / 3));
  }
  function blastRadius(lvl = state.upgrades.ammo) {
    return 58 + lvl * 4.2;
  }
  function jamResist(lvl = state.upgrades.ew) {
    return 1 - lvl * 0.08;
  }
  function aaLockTime(lvl = state.upgrades.ew) {
    return 2.0 + lvl * 0.16;
  }
  function viewScale(lvl = state.upgrades.optics) {
    return 0.62 - lvl * 0.012;
  }
  function hasImpactMarker() {
    return state.upgrades.optics >= 1;
  }
  function armorReduction(lvl = state.upgrades.armor) {
    return 1 - lvl * 0.07;
  }
  function diveRadius(lvl = state.upgrades.boost) {
    return 165 * (1 + lvl * 0.04);
  }
  function sectorCreditMultiplier() {
    return 1 + Math.min(0.5, Math.max(0, state.sector - 1) * 0.02);
  }

  /* ==========================================================================
     DOM
     ========================================================================== */

  const dom = {
    game: $('gameCanvas'),
    hud: $('hudCanvas'),
    topBar: $('topBar'),
    bottomBar: $('bottomBar'),
    cameraBtn: $('cameraBtn'),
    modeTag: $('modeTag'),
    soundBtn: $('soundBtn'),
    returnBtn: $('returnBtn'),
    bombBtn: $('bombBtn'),
    bombCount: $('bombCount'),
    diveBtn: $('diveBtn'),
    startScreen: $('startScreen'),
    startBtn: $('startBtn'),
    startBrief: $('startBrief'),
    hangarScreen: $('hangarScreen'),
    hangarCredits: $('hangarCredits'),
    hangarSector: $('hangarSector'),
    upgradeList: $('upgradeList'),
    warheadBtn: $('warheadBtn'),
    flyBtn: $('flyBtn'),
    resultScreen: $('resultScreen'),
    resultTitle: $('resultTitle'),
    resultReason: $('resultReason'),
    resultKills: $('resultKills'),
    resultEarned: $('resultEarned'),
    resultSector: $('resultSector'),
    x2Btn: $('x2Btn'),
    shareBtn: $('shareBtn'),
    toHangarBtn: $('toHangarBtn'),
    sectorScreen: $('sectorScreen'),
    sectorReason: $('sectorReason'),
    sectorBonus: $('sectorBonus'),
    nextSectorNum: $('nextSectorNum'),
    nextSectorBtn: $('nextSectorBtn'),
    emergencyScreen: $('emergencyScreen'),
    emergencyAdBtn: $('emergencyAdBtn'),
    emergencyEndBtn: $('emergencyEndBtn'),
    adOverlay: $('adOverlay'),
    adTitle: $('adTitle'),
    adText: $('adText'),
    adProgress: $('adProgress'),
    adProgressFill: $('adProgressFill'),
    adChip: $('adChip'),
    toast: $('toast')
  };

  const gameCtx = dom.game.getContext('2d');
  const hudCtx = dom.hud.getContext('2d');

  /* ==========================================================================
     State
     ========================================================================== */

  const state = {
    lang: normalizeLanguage(navigator.language),
    screen: 'start',
    credits: 0,
    best: 0,
    sector: 1,
    upgrades: { battery: 0, engines: 0, ammo: 0, ew: 0, optics: 0, armor: 0, boost: 0 },
    destroyed: [],
    warhead: false,
    sorties: 0,
    lastInterstitial: 0,
    lastDailyBonus: '',
    sound: true,
    sectorCleared: false,
    sectorBonus: 0,
    safeTop: 0,
    safeBottom: 0,
    jam: 0,
    damageFlash: 0,
    paused: false,
    visible: true,
    claimedX2: false,
    adBusy: false
  };

  let world = null;
  let targets = [];
  let drone = null;
  let bombs = [];
  let missiles = [];
  let particles = [];
  let rings = [];
  let tracers = [];
  let chainQueue = [];
  let wind = { dir: 0, speed: 0, x: 0, y: 0, timer: 9 };
  let camera = { x: 0, y: 0, scale: 0.62, targetScale: 0.62, shake: 0, shakeTime: 0 };
  let input = { x: 0, y: 0 };
  let joystick = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  let mode = 0;
  let running = false;
  let paused = false;
  let lastTime = 0;
  let dive = null;
  let pendingEnd = null;
  let toastTimer = 0;
  let lowBatteryTimer = 0;
  let diveBeepTimer = 0;
  let hudTime = 0;

  let sortie = {
    active: false,
    bombs: 2,
    earned: 0,
    kills: 0,
    emergencyUsed: false,
    warhead: false,
    x2: false,
    reason: null
  };

  let rewardedController = null;
  let interstitialController = null;
  let adsInitialized = false;
  let cloudState = { supported: false, timer: 0, saving: false };

  /* ==========================================================================
     Telegram
     ========================================================================== */

  function getTelegramWebApp() {
    return window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  }

  function isTelegramRuntime() {
    const tg = getTelegramWebApp();
    if (!tg) return false;
    if (typeof tg.initData === 'string' && tg.initData.length > 0) return true;
    return Boolean(tg.platform && tg.platform !== 'unknown');
  }

  function applyTelegramInsets() {
    const tg = getTelegramWebApp();
    let top = 0;
    let bottom = 0;
    if (tg) {
      const safeTop = Number(tg.safeAreaInset && tg.safeAreaInset.top) || 0;
      const contentTop = Number(tg.contentSafeAreaInset && tg.contentSafeAreaInset.top) || 0;
      const safeBottom = Number(tg.safeAreaInset && tg.safeAreaInset.bottom) || 0;
      const contentBottom = Number(tg.contentSafeAreaInset && tg.contentSafeAreaInset.bottom) || 0;
      top = Math.max(safeTop, contentTop);
      bottom = Math.max(safeBottom, contentBottom);
    }
    const mobile = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (mobile) top = Math.max(top, 48);
    state.safeTop = top;
    state.safeBottom = bottom;
    document.documentElement.style.setProperty('--safe-top', `${top}px`);
    document.documentElement.style.setProperty('--safe-bottom', `${bottom}px`);
  }

  function setupTelegram() {
    const tg = getTelegramWebApp();
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
      if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor('#05090a');
      if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor('#05090a');
    } catch (error) {
      /* Telegram methods are optional. */
    }

    const code = tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.language_code;
    if (code) state.lang = normalizeLanguage(code);

    const listen = (name, handler) => {
      try {
        tg.onEvent(name, handler);
      } catch (error) {
        /* Skip unsupported events. */
      }
    };

    listen('viewportChanged', applyTelegramInsets);
    listen('safeAreaChanged', applyTelegramInsets);
    listen('contentSafeAreaChanged', applyTelegramInsets);
    listen('deactivated', () => {
      if (running) {
        paused = true;
        sound.suspend();
      }
    });
    listen('activated', () => {
      if (running && state.visible) {
        paused = false;
        sound.resume();
      }
    });

    applyTelegramInsets();
  }

  function getCloudStorage() {
    const tg = getTelegramWebApp();
    if (!tg || !isTelegramRuntime()) return null;
    const version = String(tg.version || '6.0');
    const [major, minor] = version.split('.').map(Number);
    if (major < 6 || (major === 6 && minor < 9)) return null;
    return tg.CloudStorage && typeof tg.CloudStorage.getItem === 'function' ? tg.CloudStorage : null;
  }

  function cloudLoad() {
    const storage = getCloudStorage();
    if (!storage) return;
    cloudState.supported = true;
    try {
      storage.getItem(CLOUD_KEY, (error, value) => {
        if (error || !value) return;
        try {
          const cloud = JSON.parse(value);
          const localScore = progressScore(state);
          const cloudScore = progressScore(cloud);
          if (cloudScore > localScore) {
            applySave(cloud);
            sound.setEnabled(state.sound);
            if (!running) {
              generateSector(state.sector);
              if (state.sectorCleared) {
                state.sector += 1;
                state.destroyed = [];
                state.sectorCleared = false;
                generateSector(state.sector);
              }
            }
            refreshStaticUI();
            renderHangar();
          }
        } catch (parseError) {
          /* Ignore malformed cloud data. */
        }
      });
    } catch (error) {
      /* CloudStorage is optional. */
    }
  }

  function cloudSave() {
    const storage = getCloudStorage();
    if (!storage || cloudState.saving) return;
    cloudState.saving = true;
    try {
      storage.setItem(CLOUD_KEY, JSON.stringify(collectSave()), () => {
        cloudState.saving = false;
      });
    } catch (error) {
      cloudState.saving = false;
    }
  }

  function scheduleCloudSave(delay) {
    window.clearTimeout(cloudState.timer);
    cloudState.timer = window.setTimeout(cloudSave, delay);
  }

  /* ==========================================================================
     Audio
     ========================================================================== */

  class SoundEngine {
    constructor() {
      this.enabled = true;
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.hum = null;
      this.wind = null;
      this.jam = null;
      this.flight = false;
      this.suspended = false;
    }

    init() {
      if (this.ctx) return;
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.55 : 0;
        this.master.connect(this.ctx.destination);
        const length = Math.floor(this.ctx.sampleRate * 1.6);
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buffer;
      } catch (error) {
        this.ctx = null;
      }
    }

    unlock() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended' && !this.suspended) {
        this.ctx.resume().catch(() => {});
      }
    }

    setEnabled(value) {
      this.enabled = Boolean(value);
      if (this.master) {
        this.master.gain.setTargetAtTime(this.enabled ? 0.55 : 0, this.ctx.currentTime, 0.05);
      }
      document.body.classList.toggle('sound-muted', !this.enabled);
    }

    toggle() {
      this.setEnabled(!this.enabled);
    }

    suspend() {
      this.suspended = true;
      if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    }

    resume() {
      this.suspended = false;
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }

    startFlight() {
      this.init();
      if (!this.ctx || this.flight) return;
      this.flight = true;
      const now = this.ctx.currentTime;

      try {
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc2.type = 'sine';
        osc.frequency.value = 74;
        osc2.frequency.value = 52;
        filter.type = 'lowpass';
        filter.frequency.value = 340;
        filter.Q.value = 1.2;
        gain.gain.value = 0.05;
        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc2.start(now);
        this.hum = { osc, osc2, gain, filter };
      } catch (error) {
        this.hum = null;
      }

      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 700;
        filter.Q.value = 0.6;
        const gain = this.ctx.createGain();
        gain.gain.value = 0.008;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        src.start(now);
        this.wind = { src, gain, filter };
      } catch (error) {
        this.wind = null;
      }

      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 1400;
        const gain = this.ctx.createGain();
        gain.gain.value = 0;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        src.start(now);
        this.jam = { src, gain, filter };
      } catch (error) {
        this.jam = null;
      }
    }

    stopFlight() {
      if (!this.flight) return;
      this.flight = false;
      const stop = (node) => {
        try {
          node.stop();
        } catch (error) {
          /* Node may be stopped already. */
        }
      };
      if (this.hum) {
        stop(this.hum.osc);
        stop(this.hum.osc2);
        this.hum = null;
      }
      if (this.wind) {
        stop(this.wind.src);
        this.wind = null;
      }
      if (this.jam) {
        stop(this.jam.src);
        this.jam = null;
      }
    }

    update(speed, jamLevel) {
      if (!this.ctx || !this.flight) return;
      const now = this.ctx.currentTime;
      if (this.hum) {
        const freq = 62 + Math.min(120, speed * 0.28);
        this.hum.osc.frequency.setTargetAtTime(freq, now, 0.12);
        this.hum.osc2.frequency.setTargetAtTime(freq * 0.7, now, 0.12);
        this.hum.gain.gain.setTargetAtTime(0.035 + Math.min(0.03, speed * 0.00018), now, 0.15);
      }
      if (this.wind) {
        this.wind.gain.gain.setTargetAtTime(0.006 + Math.min(0.02, wind.speed * 0.00028), now, 0.3);
        this.wind.filter.frequency.setTargetAtTime(520 + wind.speed * 4, now, 0.3);
      }
      if (this.jam) {
        this.jam.gain.gain.setTargetAtTime(jamLevel * 0.09, now, 0.08);
      }
    }

    tone(freq, duration, type = 'sine', volume = 0.12, slideTo = null) {
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + duration + 0.03);
      } catch (error) {
        /* Sound is decorative. */
      }
    }

    click() {
      this.tone(720, 0.05, 'square', 0.05);
    }

    beep() {
      this.tone(1500, 0.08, 'square', 0.08);
    }

    lockBeep() {
      this.tone(1900, 0.06, 'square', 0.07);
    }

    warn() {
      this.tone(420, 0.16, 'sawtooth', 0.08, 320);
    }

    whistle() {
      this.tone(1500, FALL_TIME, 'sine', 0.09, 260);
    }

    explosion(scale = 1) {
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1800, now);
        filter.frequency.exponentialRampToValueAtTime(90, now + 0.9);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.38 * scale, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        src.start(now);
        src.stop(now + 1.2);

        const osc = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(64, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.7);
        og.gain.setValueAtTime(0.32 * scale, now);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.connect(og);
        og.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.95);
      } catch (error) {
        /* Sound is decorative. */
      }
    }

    tracer() {
      this.tone(rand(800, 1200), 0.035, 'square', 0.025);
    }

    win() {
      this.tone(660, 0.14, 'sine', 0.09);
      window.setTimeout(() => this.tone(880, 0.18, 'sine', 0.09), 130);
    }
  }

  const sound = new SoundEngine();

  /* ==========================================================================
     Ads
     ========================================================================== */

  function isConfiguredBlockId(value) {
    return typeof value === 'string' && value.trim().length > 0 && !/REPLACE_WITH_/i.test(value);
  }

  function hasAdsgramSdk() {
    return Boolean(window.Adsgram && typeof window.Adsgram.init === 'function');
  }

  function shouldUseTestAds() {
    return !isTelegramRuntime() || !isConfiguredBlockId(ADSGRAM_REWARDED_BLOCK_ID);
  }

  function initAds() {
    if (adsInitialized) return;
    adsInitialized = true;
    if (!isTelegramRuntime() || !hasAdsgramSdk()) return;
    if (isConfiguredBlockId(ADSGRAM_REWARDED_BLOCK_ID)) {
      try {
        rewardedController = window.Adsgram.init({
          blockId: ADSGRAM_REWARDED_BLOCK_ID,
          debug: ADSGRAM_DEBUG
        });
      } catch (error) {
        rewardedController = null;
      }
    }
    if (isConfiguredBlockId(ADSGRAM_INTERSTITIAL_BLOCK_ID)) {
      try {
        interstitialController = window.Adsgram.init({
          blockId: ADSGRAM_INTERSTITIAL_BLOCK_ID,
          debug: ADSGRAM_DEBUG
        });
      } catch (error) {
        interstitialController = null;
      }
    }
  }

  function pauseForAd() {
    state.adBusy = true;
    paused = true;
    sound.suspend();
  }

  function resumeFromAd() {
    state.adBusy = false;
    if (!state.paused) paused = false;
    sound.resume();
  }

  function showAdOverlay(title, text, chip, progress) {
    dom.adOverlay.hidden = false;
    dom.adTitle.textContent = title;
    dom.adText.textContent = text;
    dom.adChip.textContent = chip;
    dom.adProgress.hidden = !progress;
    dom.adProgressFill.style.transition = 'none';
    dom.adProgressFill.style.width = '0%';
    if (progress) {
      requestAnimationFrame(() => {
        dom.adProgressFill.style.transition = 'width 1s linear';
        dom.adProgressFill.style.width = '100%';
      });
    }
  }

  function hideAdOverlay() {
    dom.adOverlay.hidden = true;
  }

  function playTestAd(title, text, onDone) {
    showAdOverlay(title, text, t('testAdChip'), true);
    window.setTimeout(() => {
      hideAdOverlay();
      onDone();
    }, 1000);
  }

  function showRewarded(onDone) {
    if (state.adBusy) return;
    pauseForAd();

    const finish = (rewarded) => {
      hideAdOverlay();
      resumeFromAd();
      onDone(rewarded);
    };

    if (shouldUseTestAds() || !rewardedController) {
      playTestAd(t('testAd'), t('testAdText'), () => finish(true));
      return;
    }

    showAdOverlay(t('adLoading'), t('adLoadingText'), 'ADSGRAM', false);
    let settled = false;
    try {
      rewardedController.show()
        .then(() => {
          if (settled) return;
          settled = true;
          finish(true);
        })
        .catch((result) => {
          if (settled) return;
          settled = true;
          if (result && /not active|moderation/i.test(String(result.message || result.description || ''))) {
            rewardedController = null;
          }
          finish(false);
        });
    } catch (error) {
      finish(false);
    }
  }

  function showInterstitial(onDone) {
    if (state.adBusy) {
      onDone();
      return;
    }
    pauseForAd();
    const finish = () => {
      hideAdOverlay();
      resumeFromAd();
      onDone();
    };

    if (!interstitialController || !isConfiguredBlockId(ADSGRAM_INTERSTITIAL_BLOCK_ID)) {
      playTestAd(t('testAd'), t('testAdText'), finish);
      return;
    }

    showAdOverlay(t('adLoading'), t('adLoadingText'), 'ADSGRAM', false);
    let settled = false;
    try {
      interstitialController.show()
        .then(() => {
          if (settled) return;
          settled = true;
          finish();
        })
        .catch(() => {
          if (settled) return;
          settled = true;
          finish();
        });
    } catch (error) {
      finish();
    }
  }

  function maybeInterstitial(onDone) {
    if (state.sorties === 0 || state.sorties % 3 !== 0) {
      onDone();
      return;
    }
    const now = Date.now();
    if (now - state.lastInterstitial < INTERSTITIAL_COOLDOWN) {
      onDone();
      return;
    }
    state.lastInterstitial = now;
    saveGame();
    showInterstitial(onDone);
  }

  /* ==========================================================================
     Persistence
     ========================================================================== */

  function collectSave() {
    return {
      v: 1,
      credits: state.credits,
      best: state.best,
      sector: state.sector,
      upgrades: state.upgrades,
      destroyed: state.destroyed,
      warhead: state.warhead,
      sorties: state.sorties,
      lastInterstitial: state.lastInterstitial,
      lastDailyBonus: state.lastDailyBonus,
      sound: state.sound
    };
  }

  function progressScore(data) {
    if (!data) return 0;
    const credits = Number(data.credits) || 0;
    const sector = Number(data.sector) || 1;
    const best = Number(data.best) || 0;
    return credits + best + sector * 1000;
  }

  function applySave(data) {
    if (!data || typeof data !== 'object') return;
    state.credits = Math.max(0, Number(data.credits) || 0);
    state.best = Math.max(0, Number(data.best) || 0);
    state.sector = Math.max(1, Math.floor(Number(data.sector) || 1));
    state.warhead = Boolean(data.warhead);
    state.sorties = Math.max(0, Math.floor(Number(data.sorties) || 0));
    state.lastInterstitial = Math.max(0, Number(data.lastInterstitial) || 0);
    state.lastDailyBonus = typeof data.lastDailyBonus === 'string' ? data.lastDailyBonus : '';
    state.sound = data.sound !== false;
    if (data.upgrades && typeof data.upgrades === 'object') {
      Object.keys(state.upgrades).forEach((key) => {
        const value = Number(data.upgrades[key]);
        state.upgrades[key] = clamp(Math.floor(Number.isFinite(value) ? value : 0), 0, MAX_LEVEL);
      });
    }
    state.destroyed = Array.isArray(data.destroyed)
      ? data.destroyed.filter((id) => typeof id === 'string').slice(0, 200)
      : [];
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) applySave(JSON.parse(raw));
    } catch (error) {
      /* Ignore corrupted local data. */
    }
  }

  function saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(collectSave()));
    } catch (error) {
      /* Storage can be full or blocked. */
    }
    scheduleCloudSave(600);
  }

  function grantDailyBonus() {
    const today = new Date().toISOString().slice(0, 10);
    if (state.lastDailyBonus === today) return;
    state.lastDailyBonus = today;
    state.credits += 150;
    state.best = Math.max(state.best, state.credits);
    saveGame();
    if (state.screen === 'hangar') renderHangar();
    if (state.screen === 'start') renderStartBrief();
    showToast(t('dailyBonus', { credits: format(150) }), 'gold');
  }

  /* ==========================================================================
     World generation
     ========================================================================== */

  function makeTerrain(rng, palette) {
    const canvas = document.createElement('canvas');
    canvas.width = WORLD.w;
    canvas.height = WORLD.h;
    const g = canvas.getContext('2d');

    g.fillStyle = palette.ground;
    g.fillRect(0, 0, WORLD.w, WORLD.h);

    for (let i = 0; i < 90; i += 1) {
      const x = rng() * WORLD.w;
      const y = rng() * WORLD.h;
      const radius = 120 + rng() * 420;
      const color = rng() > 0.45 ? palette.forest : palette.sand;
      const grad = g.createRadialGradient(x, y, 0, x, y, radius);
      grad.addColorStop(0, color + '55');
      grad.addColorStop(1, color + '00');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, radius, 0, TAU);
      g.fill();
    }

    for (let i = 0; i < 7000; i += 1) {
      const x = rng() * WORLD.w;
      const y = rng() * WORLD.h;
      const size = rng() * 2.2 + 0.4;
      g.fillStyle = rng() > 0.5 ? palette.detailA : palette.detailB;
      g.globalAlpha = 0.16 + rng() * 0.24;
      g.fillRect(x, y, size, size);
    }
    g.globalAlpha = 1;

    // River
    const river = [];
    let rx = -80;
    let ry = WORLD.h * (0.3 + rng() * 0.4);
    for (let i = 0; i <= 8; i += 1) {
      river.push({ x: rx, y: ry });
      rx += WORLD.w / 8;
      ry += (rng() - 0.5) * 220;
    }
    drawPath(g, river, 54, '#2b5f70', 1);
    drawPath(g, river, 40, '#3d8ea0', 1);
    drawPath(g, river, 18, '#57b4c2', 0.5);

    // Roads
    const roads = [];
    roads.push(buildRoad(rng, true));
    roads.push(buildRoad(rng, false));
    roads.push(buildRoad(rng, true));
    roads.forEach((road) => {
      drawPath(g, road, 30, palette.roadEdge, 1);
      drawPath(g, road, 22, palette.road, 1);
      drawPath(g, road, 2, '#d8d2a8', 0.5, [14, 20]);
    });

    // Bases
    const bases = [
      { x: WORLD.w * 0.5, y: WORLD.h * 0.86, size: 210 },
      { x: WORLD.w * (0.2 + rng() * 0.16), y: WORLD.h * (0.2 + rng() * 0.16), size: 180 },
      { x: WORLD.w * (0.66 + rng() * 0.18), y: WORLD.h * (0.24 + rng() * 0.2), size: 200 }
    ];
    bases.forEach((base, index) => drawBase(g, rng, base, index === 0, palette));

    // Cover: trees and rocks
    for (let i = 0; i < 260; i += 1) {
      const x = 40 + rng() * (WORLD.w - 80);
      const y = 40 + rng() * (WORLD.h - 80);
      if (nearAny(baseListPoints(bases), x, y, 150)) continue;
      if (nearPath(river, x, y, 46)) continue;
      if (roads.some((road) => nearPath(road, x, y, 24))) continue;
      if (rng() > 0.42) {
        drawTree(g, rng, x, y);
      } else {
        drawRock(g, rng, x, y, palette);
      }
    }

    // Coordinate grid
    g.strokeStyle = 'rgba(220, 255, 235, 0.045)';
    g.lineWidth = 1;
    for (let x = 0; x < WORLD.w; x += 250) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, WORLD.h);
      g.stroke();
    }
    for (let y = 0; y < WORLD.h; y += 250) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(WORLD.w, y);
      g.stroke();
    }

    return { terrain: canvas, roads, bases, spawn: { x: bases[0].x, y: bases[0].y + 40 } };
  }

  function baseListPoints(bases) {
    return bases.map((base) => ({ x: base.x, y: base.y }));
  }

  function buildRoad(rng, horizontal) {
    const points = [];
    if (horizontal) {
      const y = WORLD.h * (0.22 + rng() * 0.56);
      for (let i = 0; i <= 5; i += 1) {
        points.push({
          x: WORLD.w * (i / 5),
          y: y + Math.sin(i * 1.4 + rng() * 3) * 130 + (rng() - 0.5) * 80
        });
      }
    } else {
      const x = WORLD.w * (0.22 + rng() * 0.56);
      for (let i = 0; i <= 5; i += 1) {
        points.push({
          x: x + Math.sin(i * 1.4 + rng() * 3) * 130 + (rng() - 0.5) * 80,
          y: WORLD.h * (i / 5)
        });
      }
    }
    return points;
  }

  function drawPath(g, points, width, color, alpha = 1, dash = null) {
    if (!points.length) return;
    g.save();
    g.globalAlpha = alpha;
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath();
    g.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i += 1) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      g.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    const last = points[points.length - 1];
    g.lineTo(last.x, last.y);
    g.stroke();
    g.restore();
  }

  function nearPath(points, x, y, threshold) {
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = dx * dx + dy * dy;
      if (len === 0) continue;
      let t = ((x - a.x) * dx + (y - a.y) * dy) / len;
      t = clamp(t, 0, 1);
      const px = a.x + dx * t;
      const py = a.y + dy * t;
      if (dist(x, y, px, py) < threshold) return true;
    }
    return false;
  }

  function nearAny(points, x, y, threshold) {
    return points.some((p) => dist(x, y, p.x, p.y) < threshold);
  }

  function drawBase(g, rng, base, isSpawn, palette) {
    g.save();
    g.translate(base.x, base.y);
    g.fillStyle = palette.pad;
    roundRect(g, -base.size / 2, -base.size / 2, base.size, base.size, 18);
    g.fill();
    g.strokeStyle = 'rgba(230, 245, 220, 0.25)';
    g.lineWidth = 2;
    g.stroke();

    g.strokeStyle = 'rgba(240, 245, 210, 0.16)';
    g.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      g.beginPath();
      g.moveTo(-base.size / 2 + 12, -base.size / 2 + 24 + i * 16);
      g.lineTo(-base.size / 2 + 60, -base.size / 2 + 24 + i * 16);
      g.stroke();
    }

    if (isSpawn) {
      g.strokeStyle = 'rgba(157, 245, 182, 0.5)';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 20, 46, 0, TAU);
      g.stroke();
      g.setLineDash([6, 8]);
      g.beginPath();
      g.arc(0, 20, 34, 0, TAU);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = 'rgba(157, 245, 182, 0.65)';
      g.font = '600 12px monospace';
      g.textAlign = 'center';
      g.fillText('H', 0, 25);
    }

    for (let i = 0; i < 4; i += 1) {
      const cx = (rng() - 0.5) * base.size * 0.7;
      const cy = (rng() - 0.5) * base.size * 0.7;
      if (Math.abs(cx) < 34 && Math.abs(cy - 20) < 34) continue;
      g.fillStyle = 'rgba(45, 50, 40, 0.85)';
      roundRect(g, cx - 14, cy - 9, 28, 18, 3);
      g.fill();
      g.fillStyle = 'rgba(120, 130, 100, 0.5)';
      g.fillRect(cx - 10, cy - 5, 20, 3);
    }

    g.fillStyle = 'rgba(80, 90, 66, 0.7)';
    roundRect(g, base.size * 0.22, -base.size * 0.36, 26, 54, 4);
    g.fill();
    g.restore();
  }

  function drawTree(g, rng, x, y) {
    const r = 8 + rng() * 9;
    g.fillStyle = 'rgba(10, 24, 14, 0.3)';
    g.beginPath();
    g.ellipse(x + 5, y + 7, r * 1.15, r * 0.8, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#274a2c';
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.fillStyle = '#3a6b3d';
    g.beginPath();
    g.arc(x - r * 0.22, y - r * 0.25, r * 0.66, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(150, 220, 150, 0.18)';
    g.beginPath();
    g.arc(x - r * 0.35, y - r * 0.4, r * 0.3, 0, TAU);
    g.fill();
  }

  function drawRock(g, rng, x, y, palette) {
    const r = 6 + rng() * 12;
    g.fillStyle = 'rgba(8, 14, 12, 0.28)';
    g.beginPath();
    g.ellipse(x + 4, y + 5, r * 1.25, r * 0.85, 0, 0, TAU);
    g.fill();
    g.fillStyle = palette.rock;
    g.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU + rng() * 0.4;
      const rr = r * (0.7 + rng() * 0.5);
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr * 0.8;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(220, 235, 220, 0.12)';
    g.beginPath();
    g.arc(x - r * 0.25, y - r * 0.3, r * 0.42, 0, TAU);
    g.fill();
  }

  function roundRect(g, x, y, w, h, r) {
    const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    g.beginPath();
    g.moveTo(x + radius, y);
    g.arcTo(x + w, y, x + w, y + h, radius);
    g.arcTo(x + w, y + h, x, y + h, radius);
    g.arcTo(x, y + h, x, y, radius);
    g.arcTo(x, y, x + w, y, radius);
    g.closePath();
  }

  function sectorPalette(sector) {
    const palettes = [
      {
        ground: '#5b6342',
        forest: '#3b5636',
        sand: '#8a7c51',
        detailA: '#d9d0a6',
        detailB: '#2d3a26',
        road: '#6d6a5d',
        roadEdge: '#4e4c43',
        pad: '#6f7166',
        rock: '#7c7d72'
      },
      {
        ground: '#6a5f40',
        forest: '#42562f',
        sand: '#9a8758',
        detailA: '#e2d3a0',
        detailB: '#3a3323',
        road: '#77705f',
        roadEdge: '#554f41',
        pad: '#79786a',
        rock: '#8b8574'
      },
      {
        ground: '#4f5a40',
        forest: '#34492f',
        sand: '#776b47',
        detailA: '#cfc79c',
        detailB: '#293326',
        road: '#67675a',
        roadEdge: '#494a3f',
        pad: '#6a6f64',
        rock: '#767b6d'
      }
    ];
    return palettes[(sector - 1) % palettes.length];
  }

  /* ==========================================================================
     Targets
     ========================================================================== */

  function makeTarget(type, x, y, index, sector, extra = {}) {
    const def = TYPES[type];
    return {
      id: `s${sector}_${index}`,
      type,
      x,
      y,
      cx: x,
      cy: y,
      angle: extra.angle || 0,
      r: def.r,
      hp: type === 'boss' ? 3 : 1,
      maxHp: type === 'boss' ? 3 : 1,
      alive: true,
      credits: def.credits,
      range: type === 'aa' ? 235 : type === 'ew' ? 300 : 0,
      lock: 0,
      firing: false,
      fireTimer: 0,
      missileTimer: 3.2,
      spin: Math.random() * TAU,
      path: extra.path || null,
      pi: extra.pi || 0,
      speed: extra.speed || 0,
      patrolAngle: Math.random() * TAU,
      flash: 0
    };
  }

  function safeSpot(rng, spawn, minDist) {
    for (let i = 0; i < 40; i += 1) {
      const x = 220 + rng() * (WORLD.w - 440);
      const y = 200 + rng() * (WORLD.h - 420);
      if (dist(x, y, spawn.x, spawn.y) >= minDist) return { x, y };
    }
    return { x: WORLD.w * 0.3, y: WORLD.h * 0.3 };
  }

  function buildTargets(rng, sector, worldData) {
    const list = [];
    let index = 0;
    const spawn = worldData.spawn;
    const add = (type, x, y, extra = {}) => {
      list.push(makeTarget(type, x, y, index, sector, extra));
      index += 1;
    };

    const bases = worldData.bases;
    const baseA = bases[1];
    const baseB = bases[2];

    // Fuel depots near remote bases.
    add('fuel', baseA.x + 90, baseA.y - 40);
    add('fuel', baseB.x - 80, baseB.y + 60);
    if (sector >= 2) add('fuel', baseA.x - 80, baseA.y + 80);

    // Armored column on a road.
    const road = worldData.roads[0];
    const columnSize = 3 + Math.min(2, Math.floor(sector / 2));
    for (let i = 0; i < columnSize; i += 1) {
      const pi = Math.floor(rng() * road.length);
      add('armor', road[pi].x, road[pi].y, {
        path: road,
        pi,
        speed: 26 + sector * 2
      });
      road[pi] = road[pi];
    }

    // Radar vehicles near roads.
    const road2 = worldData.roads[1];
    for (let i = 0; i < Math.min(2, 1 + Math.floor(sector / 3)); i += 1) {
      const p = road2[1 + ((i + 1) % (road2.length - 2))];
      add('radar', p.x + 50, p.y - 50);
    }

    // AA turrets guard fuel and bases.
    add('aa', baseA.x - 110, baseA.y + 60);
    add('aa', baseB.x + 100, baseB.y - 90);
    if (sector >= 3) add('aa', baseB.x - 60, baseB.y + 120);

    // EW towers.
    const ewSpot = safeSpot(rng, spawn, 700);
    add('ew', ewSpot.x, ewSpot.y);
    if (sector >= 2) {
      const ewSpot2 = safeSpot(rng, spawn, 800);
      add('ew', ewSpot2.x, ewSpot2.y);
    }

    // Boss every third sector.
    if (sector % 3 === 0) {
      const bx = WORLD.w * 0.5;
      const by = WORLD.h * 0.28;
      add('boss', bx, by);
      add('aa', bx - 150, by + 60);
      add('aa', bx + 150, by + 60);
    }

    return list;
  }

  function generateSector(sectorNumber) {
    const rng = mulberry32(sectorNumber * 9176 + 4711);
    const palette = sectorPalette(sectorNumber);
    const built = makeTerrain(rng, palette);
    world = built;
    targets = buildTargets(rng, sectorNumber, built);

    const dead = new Set(state.destroyed);
    targets.forEach((target) => {
      if (dead.has(target.id)) target.alive = false;
    });

    state.sectorCleared = targets.length > 0 && targets.every((target) => !target.alive);
    state.sectorBonus = 0;

    if (!drone) {
      drone = {
        x: built.spawn.x,
        y: built.spawn.y,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        tilt: 0,
        battery: 100,
        maxBattery: 100,
        hp: 100,
        maxHp: 100,
        signal: 100
      };
    }
    drone.x = built.spawn.x;
    drone.y = built.spawn.y;
    drone.vx = 0;
    drone.vy = 0;
    drone.angle = -Math.PI / 2;
    drone.battery = 100;
    drone.hp = 100;
    drone.signal = 100;

    camera.x = drone.x;
    camera.y = drone.y;
    camera.scale = viewScale();
    camera.targetScale = viewScale();
    camera.shake = 0;
    camera.shakeTime = 0;

    bombs = [];
    missiles = [];
    particles = [];
    rings = [];
    tracers = [];
    chainQueue = [];
    dive = null;
    pendingEnd = null;
    wind = { dir: Math.random() * TAU, speed: 12, x: 0, y: 0, timer: 7 };
    updateWindVector();
  }

  function updateWindVector() {
    wind.x = Math.cos(wind.dir) * wind.speed;
    wind.y = Math.sin(wind.dir) * wind.speed;
  }

  /* ==========================================================================
     Sortie lifecycle
     ========================================================================== */

  function renderStartBrief() {
    const alive = targets.filter((target) => target.alive).length;
    dom.startBrief.innerHTML = `
      <div class="brief-item"><span>${t('sector')}</span><strong>${state.sector}</strong></div>
      <div class="brief-item"><span>${t('targets')}</span><strong>${alive}</strong></div>
      <div class="brief-item"><span>${t('credits')}</span><strong>${format(state.credits)}</strong></div>
    `;
  }

  function beginSortie() {
    if (state.sectorCleared) {
      advanceSector();
    }
    sortie = {
      active: true,
      bombs: bombCharges(),
      earned: 0,
      kills: 0,
      emergencyUsed: false,
      warhead: state.warhead,
      x2: false,
      reason: null
    };
    state.warhead = false;
    state.claimedX2 = false;
    state.damageFlash = 0;
    state.paused = false;
    paused = false;
    running = true;

    drone.x = world.spawn.x;
    drone.y = world.spawn.y;
    drone.vx = 0;
    drone.vy = 0;
    drone.angle = -Math.PI / 2;
    drone.battery = 100;
    drone.signal = 100;

    bombs = [];
    missiles = [];
    particles = [];
    rings = [];
    tracers = [];
    chainQueue = [];
    dive = null;
    pendingEnd = null;
    lastTime = performance.now();
    lowBatteryTimer = 0;
    diveBeepTimer = 0;

    dom.startScreen.hidden = true;
    dom.hangarScreen.hidden = true;
    dom.resultScreen.hidden = true;
    dom.sectorScreen.hidden = true;
    dom.emergencyScreen.hidden = true;
    state.screen = 'flight';

    updateBombButton();
    sound.startFlight();
    showToast(t('sortieStart', {
      sector: state.sector,
      targets: targets.filter((target) => target.alive).length
    }), 'gold');
    saveGame();
  }

  function endSortie(reason) {
    if (!sortie.active) return;
    sortie.active = false;
    sortie.reason = reason;
    running = false;
    paused = false;
    dive = null;
    pendingEnd = null;
    sound.stopFlight();
    sound.resume();

    const earned = Math.max(0, Math.round(sortie.earned));
    sortie.baseEarned = earned;
    state.credits += earned;
    state.best = Math.max(state.best, state.credits);
    state.sorties += 1;
    state.screen = 'result';
    saveGame();
    showResults();
  }

  function advanceSector() {
    state.sector += 1;
    state.destroyed = [];
    state.sectorCleared = false;
    state.sectorBonus = 0;
    generateSector(state.sector);
    saveGame();
  }

  /* ==========================================================================
     Battery / emergency
     ========================================================================== */

  function triggerEmergency() {
    if (!sortie.active) return;
    sortie.emergencyUsed = true;
    drone.battery = 0;
    running = false;
    paused = true;
    state.screen = 'emergency';
    sound.stopFlight();
    dom.emergencyScreen.hidden = false;
  }

  function emergencyBatteryReward() {
    showRewarded((rewarded) => {
      dom.emergencyScreen.hidden = true;
      if (!rewarded) {
        showToast(t('adError'), 'danger');
        endSortie('battery');
        return;
      }
      drone.battery = 45;
      running = true;
      paused = false;
      state.screen = 'flight';
      sound.startFlight();
      showToast('+45%', 'gold');
    });
  }

  function emergencyEnd() {
    dom.emergencyScreen.hidden = true;
    endSortie('battery');
  }

  /* ==========================================================================
     Input
     ========================================================================== */

  const keys = new Set();

  function keyboardVector() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    return { x, y };
  }

  function combinedInput() {
    let x = input.x + joystick.x;
    let y = input.y + joystick.y;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  function setupInput() {
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        if (state.screen === 'flight') event.preventDefault();
      }
      if (event.code === 'Space' && state.screen === 'flight') {
        dropBomb();
        return;
      }
      if (event.code === 'KeyF' && state.screen === 'flight') {
        startDive();
        return;
      }
      if (event.code === 'KeyC' && state.screen === 'flight') {
        cycleCamera();
        return;
      }
      if (event.code === 'KeyM') {
        toggleSound();
        return;
      }
      keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => keys.delete(event.code));
    window.addEventListener('blur', () => keys.clear());

    dom.hud.addEventListener('pointerdown', (event) => {
      sound.unlock();
      if (paused || state.screen !== 'flight' || !running) return;
      if (event.button != null && event.button !== 0) return;
      const x = event.clientX;
      const y = event.clientY;
      if (y < state.safeTop + 70) return;
      joystick.active = true;
      joystick.id = event.pointerId;
      joystick.ox = x;
      joystick.oy = y;
      joystick.x = 0;
      joystick.y = 0;
      try {
        dom.hud.setPointerCapture(event.pointerId);
      } catch (error) {
        /* Pointer capture is optional. */
      }
      event.preventDefault();
    });

    dom.hud.addEventListener('pointermove', (event) => {
      if (!joystick.active || event.pointerId !== joystick.id) return;
      const dx = event.clientX - joystick.ox;
      const dy = event.clientY - joystick.oy;
      const len = Math.hypot(dx, dy);
      const cap = JOY_RADIUS;
      const scale = len > cap ? cap / len : 1;
      joystick.x = (dx * scale) / cap;
      joystick.y = (dy * scale) / cap;
      event.preventDefault();
    });

    const release = (event) => {
      if (!joystick.active || (event && event.pointerId !== joystick.id)) return;
      joystick.active = false;
      joystick.id = null;
      joystick.x = 0;
      joystick.y = 0;
    };
    dom.hud.addEventListener('pointerup', release);
    dom.hud.addEventListener('pointercancel', release);
    dom.hud.addEventListener('pointerleave', (event) => {
      if (joystick.active && event.pointerType === 'mouse') release(event);
    });

    window.addEventListener('pointerdown', () => sound.unlock(), { capture: true, passive: true });
  }

  /* ==========================================================================
     Attacks
     ========================================================================== */

  function bombImpactPoint() {
    return {
      x: drone.x + wind.x * FALL_TIME * BOMB_DRIFT + drone.vx * BOMB_VELOCITY_DRIFT,
      y: drone.y + wind.y * FALL_TIME * BOMB_DRIFT + drone.vy * BOMB_VELOCITY_DRIFT
    };
  }

  function dropBomb() {
    if (!sortie.active || paused || dive) return;
    if (sortie.bombs <= 0) {
      requestExtraBomb();
      return;
    }
    const point = bombImpactPoint();
    sortie.bombs -= 1;
    bombs.push({
      t: 0,
      sx: drone.x,
      sy: drone.y,
      x: point.x,
      y: point.y,
      acc: 0
    });
    sound.whistle();
    updateBombButton();
  }

  function requestExtraBomb() {
    if (!sortie.active || paused || dive || state.adBusy) return;
    showRewarded((rewarded) => {
      if (!rewarded) {
        showToast(t('adError'), 'danger');
        return;
      }
      if (!sortie.active) return;
      sortie.bombs += 1;
      updateBombButton();
      showToast(t('extraBomb'), 'gold');
    });
  }

  function updateBombs(dt) {
    for (let i = bombs.length - 1; i >= 0; i -= 1) {
      const bomb = bombs[i];
      bomb.t += dt;
      if (bomb.t >= FALL_TIME) {
        bombs.splice(i, 1);
        const radius = blastRadius() * (sortie.warhead ? 2 : 1);
        explodeAt(bomb.x, bomb.y, radius, { mult: sortie.x2 ? 2 : 1 });
      }
    }
  }

  function findDiveTarget() {
    let best = null;
    let bestDist = TARGET_LOCK_RANGE;
    targets.forEach((target) => {
      if (!target.alive) return;
      const d = dist(target.x, target.y, drone.x, drone.y);
      if (d < bestDist) {
        best = target;
        bestDist = d;
      }
    });
    return best;
  }

  function startDive() {
    if (!sortie.active || paused || dive) return;
    const target = findDiveTarget();
    if (!target) {
      showToast(t('noTarget'), 'danger');
      return;
    }
    dive = {
      target,
      t: 0,
      dur: 0.85,
      sx: drone.x,
      sy: drone.y,
      tx: target.x,
      ty: target.y,
      beep: 0
    };
    sound.lockBeep();
    selectedTargetId = target.id;
  }

  function updateDive(dt) {
    if (!dive) return;
    dive.t += dt;
    const k = Math.min(1, dive.t / dive.dur);
    const ease = k * k;
    drone.x = lerp(dive.sx, dive.tx, ease);
    drone.y = lerp(dive.sy, dive.ty, ease);
    drone.vx = 0;
    drone.vy = 0;
    camera.targetScale = viewScale() * (1 + k * 0.9);
    diveBeepTimer -= dt;
    if (diveBeepTimer <= 0 && k < 1) {
      diveBeepTimer = 0.1;
      sound.lockBeep();
    }
    if (k >= 1) {
      const target = dive.target;
      dive = null;
      const radius = diveRadius() * (sortie.warhead ? 2 : 1);
      explodeAt(target.x, target.y, radius, { mult: 2 });
      addShake(18, 0.7);
      pendingEnd = { t: 1.35, reason: 'dive' };
    }
  }

  function explodeAt(x, y, radius, options = {}) {
    const mult = options.mult || 1;
    addShake(8 + radius * 0.06, 0.45);
    sound.explosion(clamp(radius / 90, 0.7, 1.8));
    rings.push({ x, y, r: radius * 0.2, maxR: radius * 1.35, life: 0, maxLife: 0.55, color: 'rgba(255, 196, 96, 0.9)', width: 3 });
    rings.push({ x, y, r: radius * 0.1, maxR: radius * 0.9, life: 0, maxLife: 0.4, color: 'rgba(255, 245, 210, 0.8)', width: 2 });

    const smoke = 16 + Math.round(radius * 0.16);
    for (let i = 0; i < smoke; i += 1) {
      const a = Math.random() * TAU;
      const speed = rand(20, radius * 1.4);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0,
        maxLife: rand(0.5, 1.3),
        size: rand(2, 8),
        color: Math.random() > 0.5 ? '#ffcf6a' : '#ff7a3c',
        type: 'spark'
      });
    }

    targets.forEach((target) => {
      if (!target.alive) return;
      if (dist(x, y, target.x, target.y) <= radius + target.r * 0.6) {
        damageTarget(target, 1, mult);
      }
    });
  }

  function damageTarget(target, amount, mult) {
    target.hp -= amount;
    target.flash = 0.25;
    if (target.hp > 0) {
      sound.warn();
      return;
    }
    if (!target.alive) return;
    target.alive = false;
    sortie.kills += 1;
    const credits = Math.round(target.credits * mult * sectorCreditMultiplier());
    sortie.earned += credits;
    state.destroyed.push(target.id);
    addKillParticles(target);
    if (target.type === 'fuel') {
      chainQueue.push({ x: target.x, y: target.y, radius: target.r * 3.4, timer: 0.18, mult });
      sound.warn();
    }
    if (target.type === 'boss') {
      addShake(20, 0.9);
      for (let i = 0; i < 3; i += 1) {
        window.setTimeout(() => {
          explodeAt(target.x + rand(-40, 40), target.y + rand(-40, 40), 70, { mult });
        }, i * 160);
      }
    }
    checkSectorClear();
    saveGame();
    showToast(`+${format(credits)}`, 'gold');
  }

  function addKillParticles(target) {
    for (let i = 0; i < 14; i += 1) {
      const a = Math.random() * TAU;
      const speed = rand(30, 120);
      particles.push({
        x: target.x,
        y: target.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0,
        maxLife: rand(0.4, 0.9),
        size: rand(1.5, 5),
        color: Math.random() > 0.5 ? '#ffb35c' : '#ffe9b0',
        type: 'spark'
      });
    }
  }

  function checkSectorClear() {
    if (state.sectorCleared) return;
    if (!targets.length) return;
    if (!targets.every((target) => !target.alive)) return;
    state.sectorCleared = true;
    const bonus = Math.round((280 + state.sector * 140) * sectorCreditMultiplier());
    state.sectorBonus = bonus;
    sortie.earned += bonus;
    showToast(t('sectorClearedToast', { bonus: format(bonus) }), 'gold');
    sound.win();
    saveGame();
  }

  /* ==========================================================================
     Update
     ========================================================================== */

  function updateWind(dt) {
    wind.timer -= dt;
    if (wind.timer <= 0) {
      wind.timer = rand(7, 14);
      wind.dir = Math.random() * TAU;
      wind.speed = rand(2, 62);
      updateWindVector();
      showToast(`${t('wind')} ${Math.round(wind.speed)}`, '');
    }
  }

  function updateDrone(dt) {
    const vec = combinedInput();
    const jam = state.jam;
    let ix = vec.x;
    let iy = vec.y;
    if (jam > 0.02) {
      ix += (Math.random() - 0.5) * jam * 0.9;
      iy += (Math.random() - 0.5) * jam * 0.9;
    }
    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    const acc = accelPower();
    drone.vx += ix * acc * dt;
    drone.vy += iy * acc * dt;

    const resist = windResist();
    drone.vx += wind.x * resist * 0.55 * dt;
    drone.vy += wind.y * resist * 0.55 * dt;

    const drag = Math.pow(0.16, dt);
    drone.vx *= drag;
    drone.vy *= drag;

    const speed = Math.hypot(drone.vx, drone.vy);
    const limit = maxSpeed();
    if (speed > limit) {
      const k = limit / speed;
      drone.vx *= k;
      drone.vy *= k;
    }

    drone.x += drone.vx * dt;
    drone.y += drone.vy * dt;
    drone.x = clamp(drone.x, 70, WORLD.w - 70);
    drone.y = clamp(drone.y, 70, WORLD.h - 70);

    if (speed > 8) {
      drone.angle = angleLerp(drone.angle, Math.atan2(drone.vy, drone.vx), 1 - Math.pow(0.0015, dt));
    }
    const targetTilt = clamp(ix * 0.42 + (drone.vx / limit) * 0.2, -0.5, 0.5);
    drone.tilt = lerp(drone.tilt, targetTilt, 1 - Math.pow(0.002, dt));

    if (!dive) {
      const drain = (100 / batterySeconds()) * (0.72 + 0.55 * (speed / limit));
      drone.battery = Math.max(0, drone.battery - drain * dt);
    }

    if (drone.battery <= 0 && !sortie.emergencyUsed) {
      triggerEmergency();
      return;
    }

    // AA fire damages the hull and drains battery.
    let underFire = false;
    targets.forEach((target) => {
      if (target.type !== 'aa' || !target.alive) return;
      const d = dist(target.x, target.y, drone.x, drone.y);
      target.playerInside = d < target.range;
      if (!target.playerInside) {
        target.lock = Math.max(0, target.lock - dt * 1.5);
        target.firing = false;
        return;
      }
      target.lock += dt;
      if (target.lock >= aaLockTime()) {
        target.firing = true;
        underFire = true;
        target.fireTimer -= dt;
        if (target.fireTimer <= 0) {
          target.fireTimer = 0.11;
          tracers.push({
            x1: target.x,
            y1: target.y,
            x2: drone.x + rand(-8, 8),
            y2: drone.y + rand(-8, 8),
            life: 0,
            maxLife: 0.12,
            color: '#ff7a5c'
          });
          drone.battery = Math.max(0, drone.battery - 0.35 * armorReduction());
          damageDrone(2.6 * armorReduction());
          sound.tracer();
          addShake(1.6, 0.08);
        }
        target.missileTimer = (target.missileTimer ?? 3.2) - dt;
        if (target.missileTimer <= 0) {
          target.missileTimer = 3.8;
          spawnMissile(target);
        }
      }
    });

    if (underFire && drone.battery <= 0 && !sortie.emergencyUsed) {
      triggerEmergency();
      return;
    }

    if (drone.battery <= 0 && sortie.emergencyUsed) {
      endSortie('battery');
      return;
    }

    state.jam = computeJam();

    const signal = clamp(100 - dist(drone.x, drone.y, world.spawn.x, world.spawn.y) / 32 - state.jam * 45, 4, 100);
    drone.signal = lerp(drone.signal, signal, 1 - Math.pow(0.2, dt));

    if (drone.battery < 20) {
      lowBatteryTimer -= dt;
      if (lowBatteryTimer <= 0) {
        lowBatteryTimer = 2.2;
        sound.warn();
      }
    }

    if (pendingEnd) {
      pendingEnd.t -= dt;
      if (pendingEnd.t <= 0) {
        const reason = pendingEnd.reason;
        pendingEnd = null;
        endSortie(reason);
      }
    }

    sound.update(Math.hypot(drone.vx, drone.vy), state.jam);
  }

  function damageDrone(amount) {
    if (!sortie.active || paused) return;
    drone.hp = Math.max(0, drone.hp - amount);
    state.damageFlash = Math.min(1, state.damageFlash + 0.4);
    addShake(2.6, 0.12);
    if (drone.hp <= 0) {
      explodeAt(drone.x, drone.y, 46, { mult: 1 });
      endSortie('shotDown');
    }
  }

  function spawnMissile(target) {
    if (!sortie.active) return;
    const angle = Math.atan2(drone.y - target.y, drone.x - target.x);
    missiles.push({
      x: target.x,
      y: target.y,
      vx: Math.cos(angle) * 240,
      vy: Math.sin(angle) * 240,
      life: 0,
      maxLife: 6
    });
    showToast(t('missileWarning'), 'danger');
    sound.warn();
    addShake(3, 0.2);
  }

  function updateMissiles(dt) {
    for (let i = missiles.length - 1; i >= 0; i -= 1) {
      const m = missiles[i];
      m.life += dt;
      const dx = drone.x - m.x;
      const dy = drone.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      const desired = Math.atan2(dy, dx);
      const current = Math.atan2(m.vy, m.vx);
      const angle = angleLerp(current, desired, Math.min(1, 2.6 * dt));
      const speed = 250;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      if (Math.random() < dt * 30) {
        particles.push({
          x: m.x,
          y: m.y,
          vx: rand(-10, 10),
          vy: rand(-10, 10),
          life: 0,
          maxLife: rand(0.3, 0.7),
          size: rand(2, 5),
          color: 'rgba(220, 220, 220, 0.5)',
          type: 'smoke'
        });
      }

      if (d < 22) {
        missiles.splice(i, 1);
        damageDrone(26 * armorReduction());
        rings.push({ x: m.x, y: m.y, r: 8, maxR: 40, life: 0, maxLife: 0.35, color: 'rgba(255, 180, 90, 0.9)', width: 2 });
        addShake(6, 0.25);
        sound.explosion(0.5);
        continue;
      }
      if (m.life > m.maxLife || m.x < 0 || m.y < 0 || m.x > WORLD.w || m.y > WORLD.h) {
        missiles.splice(i, 1);
      }
    }
  }

  function computeJam() {
    let jam = 0;
    targets.forEach((target) => {
      if (target.type !== 'ew' || !target.alive) return;
      const d = dist(target.x, target.y, drone.x, drone.y);
      if (d < target.range) {
        jam = Math.max(jam, 1 - d / target.range);
      }
    });
    return clamp(jam * jamResist(), 0, 1);
  }

  function updateTargets(dt) {
    targets.forEach((target) => {
      if (!target.alive) return;
      target.spin += dt * (target.type === 'radar' || target.type === 'boss' ? 1.4 : 0.6);
      if (target.flash > 0) target.flash = Math.max(0, target.flash - dt);

      if (target.type === 'armor' && target.path) {
        const path = target.path;
        const nextPoint = path[(target.pi + 1) % path.length];
        const dx = nextPoint.x - target.x;
        const dy = nextPoint.y - target.y;
        const d = Math.hypot(dx, dy);
        if (d < 6) {
          target.pi = (target.pi + 1) % path.length;
        } else {
          target.x += (dx / d) * target.speed * dt;
          target.y += (dy / d) * target.speed * dt;
          target.angle = Math.atan2(dy, dx);
          if (Math.random() < dt * 3) {
            particles.push({
              x: target.x - Math.cos(target.angle) * 16,
              y: target.y - Math.sin(target.angle) * 16,
              vx: rand(-8, 8),
              vy: rand(-8, 8),
              life: 0,
              maxLife: rand(0.3, 0.7),
              size: rand(3, 7),
              color: 'rgba(190, 170, 120, 0.5)',
              type: 'smoke'
            });
          }
        }
      }

      if (target.type === 'radar') {
        target.patrolAngle += dt * 0.35;
        target.x = target.cx + Math.cos(target.patrolAngle) * 55;
        target.y = target.cy + Math.sin(target.patrolAngle) * 55;
        target.angle = target.patrolAngle;
      }
    });

    for (let i = chainQueue.length - 1; i >= 0; i -= 1) {
      const chain = chainQueue[i];
      chain.timer -= dt;
      if (chain.timer <= 0) {
        chainQueue.splice(i, 1);
        explodeAt(chain.x, chain.y, chain.radius, { mult: chain.mult });
      }
    }
  }

  function updateEffects(dt) {
    if (state.damageFlash > 0) {
      state.damageFlash = Math.max(0, state.damageFlash - dt * 1.4);
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.35, dt);
      p.vy *= Math.pow(0.35, dt);
      if (p.life >= p.maxLife) particles.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const ring = rings[i];
      ring.life += dt;
      if (ring.life >= ring.maxLife) rings.splice(i, 1);
    }
    for (let i = tracers.length - 1; i >= 0; i -= 1) {
      tracers[i].life += dt;
      if (tracers[i].life >= tracers[i].maxLife) tracers.splice(i, 1);
    }
    if (camera.shakeTime > 0) {
      camera.shakeTime = Math.max(0, camera.shakeTime - dt);
      if (camera.shakeTime === 0) camera.shake = 0;
    }
  }

  function addShake(amount, duration) {
    camera.shake = Math.max(camera.shake, amount);
    camera.shakeTime = Math.max(camera.shakeTime, duration);
  }

  /* ==========================================================================
     Render world
     ========================================================================== */

  function renderWorld(now) {
    const w = dom.game.clientWidth;
    const h = dom.game.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    gameCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gameCtx.clearRect(0, 0, w, h);

    const baseScale = viewScale();
    const targetScale = dive ? camera.targetScale : baseScale;
    camera.scale = lerp(camera.scale, targetScale, 0.08);

    const followX = drone.x + drone.vx * 0.28;
    const followY = drone.y + drone.vy * 0.28;
    camera.x = lerp(camera.x, followX, 0.12);
    camera.y = lerp(camera.y, followY, 0.12);

    const halfW = w / 2 / camera.scale;
    const halfH = h / 2 / camera.scale;
    if (WORLD.w > halfW * 2) camera.x = clamp(camera.x, halfW, WORLD.w - halfW);
    else camera.x = WORLD.w / 2;
    if (WORLD.h > halfH * 2) camera.y = clamp(camera.y, halfH, WORLD.h - halfH);
    else camera.y = WORLD.h / 2;

    let shakeX = 0;
    let shakeY = 0;
    if (camera.shakeTime > 0) {
      shakeX = rand(-1, 1) * camera.shake;
      shakeY = rand(-1, 1) * camera.shake;
    }

    gameCtx.save();
    gameCtx.translate(w / 2 + shakeX, h / 2 + shakeY);
    gameCtx.scale(camera.scale, camera.scale);
    gameCtx.translate(-camera.x, -camera.y);

    if (world && world.terrain) {
      gameCtx.drawImage(world.terrain, 0, 0);
    }

    const thermal = mode === 1;

    // Threat rings
    targets.forEach((target) => {
      if (!target.alive) return;
      if (target.type === 'aa') {
        const active = target.playerInside;
        gameCtx.save();
        gameCtx.strokeStyle = active ? 'rgba(255, 95, 87, 0.65)' : 'rgba(255, 95, 87, 0.2)';
        gameCtx.lineWidth = active ? 2 : 1.2;
        gameCtx.setLineDash([9, 9]);
        gameCtx.beginPath();
        gameCtx.arc(target.x, target.y, target.range, 0, TAU);
        gameCtx.stroke();
        gameCtx.setLineDash([]);
        if (target.playerInside) {
          gameCtx.fillStyle = 'rgba(255, 95, 87, 0.06)';
          gameCtx.beginPath();
          gameCtx.arc(target.x, target.y, target.range, 0, TAU);
          gameCtx.fill();
          gameCtx.strokeStyle = 'rgba(255, 95, 87, 0.9)';
          gameCtx.lineWidth = 3;
          gameCtx.beginPath();
          gameCtx.arc(target.x, target.y, 30, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(target.lock / aaLockTime(), 0, 1));
          gameCtx.stroke();
        }
        gameCtx.restore();
      }
      if (target.type === 'ew') {
        gameCtx.save();
        gameCtx.strokeStyle = 'rgba(184, 138, 255, 0.28)';
        gameCtx.lineWidth = 1.4;
        gameCtx.setLineDash([4, 10]);
        gameCtx.beginPath();
        gameCtx.arc(target.x, target.y, target.range, 0, TAU);
        gameCtx.stroke();
        gameCtx.setLineDash([]);
        gameCtx.restore();
      }
    });

    // Impact marker
    if (hasImpactMarker() && sortie.active && sortie.bombs > 0 && !dive) {
      const point = bombImpactPoint();
      const radius = blastRadius() * (sortie.warhead ? 2 : 1);
      gameCtx.save();
      gameCtx.strokeStyle = 'rgba(255, 207, 106, 0.7)';
      gameCtx.fillStyle = 'rgba(255, 207, 106, 0.08)';
      gameCtx.lineWidth = 1.6;
      gameCtx.setLineDash([6, 8]);
      gameCtx.beginPath();
      gameCtx.arc(point.x, point.y, radius, 0, TAU);
      gameCtx.fill();
      gameCtx.stroke();
      gameCtx.setLineDash([]);
      gameCtx.beginPath();
      gameCtx.moveTo(point.x - 10, point.y);
      gameCtx.lineTo(point.x + 10, point.y);
      gameCtx.moveTo(point.x, point.y - 10);
      gameCtx.lineTo(point.x, point.y + 10);
      gameCtx.stroke();
      gameCtx.restore();
    }

    // Targets
    targets.forEach((target) => {
      if (!target.alive) return;
      if (Math.abs(target.x - camera.x) > w / camera.scale) return;
      if (Math.abs(target.y - camera.y) > h / camera.scale) return;
      drawTarget(gameCtx, target, thermal, now);
    });

    // Bomb shadows and bombs
    bombs.forEach((bomb) => {
      const k = clamp(bomb.t / FALL_TIME, 0, 1);
      const shadowR = lerp(18, 5, k);
      gameCtx.save();
      gameCtx.fillStyle = `rgba(0, 0, 0, ${lerp(0.12, 0.42, k)})`;
      gameCtx.beginPath();
      gameCtx.ellipse(bomb.x, bomb.y, shadowR, shadowR * 0.6, 0, 0, TAU);
      gameCtx.fill();
      gameCtx.restore();

      const drawX = lerp(bomb.sx, bomb.x, k);
      const drawY = lerp(bomb.sy, bomb.y, k);
      gameCtx.save();
      gameCtx.translate(drawX, drawY);
      gameCtx.rotate(Math.atan2(bomb.y - bomb.sy, bomb.x - bomb.sx) + Math.PI / 2);
      gameCtx.fillStyle = '#d7d2b8';
      gameCtx.fillRect(-2, -7, 4, 14);
      gameCtx.fillStyle = '#ffcf6a';
      gameCtx.fillRect(-2, 4, 4, 3);
      gameCtx.restore();
    });

    // Tracers
    tracers.forEach((tracer) => {
      const alpha = 1 - tracer.life / tracer.maxLife;
      gameCtx.save();
      gameCtx.strokeStyle = tracer.color;
      gameCtx.globalAlpha = Math.max(0, alpha);
      gameCtx.lineWidth = 1.6;
      gameCtx.beginPath();
      gameCtx.moveTo(tracer.x1, tracer.y1);
      gameCtx.lineTo(tracer.x2, tracer.y2);
      gameCtx.stroke();
      gameCtx.restore();
    });

    // Missiles
    missiles.forEach((missile) => {
      gameCtx.save();
      gameCtx.strokeStyle = 'rgba(255, 210, 140, 0.8)';
      gameCtx.lineWidth = 2;
      gameCtx.beginPath();
      gameCtx.moveTo(missile.x, missile.y);
      gameCtx.lineTo(missile.x - missile.vx * 0.08, missile.y - missile.vy * 0.08);
      gameCtx.stroke();
      gameCtx.translate(missile.x, missile.y);
      gameCtx.rotate(Math.atan2(missile.vy, missile.vx));
      gameCtx.fillStyle = '#ffcf6a';
      gameCtx.beginPath();
      gameCtx.moveTo(7, 0);
      gameCtx.lineTo(-5, -3.5);
      gameCtx.lineTo(-5, 3.5);
      gameCtx.closePath();
      gameCtx.fill();
      gameCtx.restore();
    });

    // Particles
    particles.forEach((p) => {
      const alpha = 1 - p.life / p.maxLife;
      gameCtx.globalAlpha = Math.max(0, alpha) * (p.type === 'smoke' ? 0.6 : 1);
      gameCtx.fillStyle = p.color;
      const size = p.type === 'smoke' ? p.size * (1 + p.life * 1.6) : p.size;
      gameCtx.beginPath();
      gameCtx.arc(p.x, p.y, size, 0, TAU);
      gameCtx.fill();
    });
    gameCtx.globalAlpha = 1;

    // Rings
    rings.forEach((ring) => {
      const k = ring.life / ring.maxLife;
      const radius = lerp(ring.r, ring.maxR, k);
      gameCtx.globalAlpha = 1 - k;
      gameCtx.strokeStyle = ring.color;
      gameCtx.lineWidth = ring.width * (1 - k * 0.6);
      gameCtx.beginPath();
      gameCtx.arc(ring.x, ring.y, radius, 0, TAU);
      gameCtx.stroke();
    });
    gameCtx.globalAlpha = 1;

    // Drone
    drawDrone(gameCtx, thermal, now);

    // Dive target bracket
    if (dive) {
      const target = dive.target;
      gameCtx.save();
      gameCtx.strokeStyle = '#ff5f57';
      gameCtx.lineWidth = 2.4;
      const size = target.r + 16;
      gameCtx.strokeRect(target.x - size, target.y - size, size * 2, size * 2);
      gameCtx.restore();
    }

    gameCtx.restore();
  }

  function drawTarget(g, target, thermal, now) {
    const flash = target.flash > 0;
    if (thermal) {
      g.save();
      g.shadowColor = 'rgba(255,255,255,0.9)';
      g.shadowBlur = 18;
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#ffffff';
    }

    if (target.type === 'fuel') {
      drawFuel(g, target, thermal, flash);
    } else if (target.type === 'armor') {
      drawArmor(g, target, thermal, flash);
    } else if (target.type === 'radar') {
      drawRadar(g, target, thermal, flash, now);
    } else if (target.type === 'aa') {
      drawAA(g, target, thermal, flash, now);
    } else if (target.type === 'ew') {
      drawEW(g, target, thermal, flash, now);
    } else if (target.type === 'boss') {
      drawBoss(g, target, thermal, flash, now);
    }

    if (thermal) g.restore();

    // Boss health
    if (target.type === 'boss' && target.hp > 0) {
      const width = 90;
      g.save();
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(target.x - width / 2, target.y - target.r - 26, width, 6);
      g.fillStyle = '#ff5f57';
      g.fillRect(target.x - width / 2, target.y - target.r - 26, width * (target.hp / target.maxHp), 6);
      g.restore();
    }
  }

  function drawFuel(g, target, thermal, flash) {
    g.save();
    g.translate(target.x, target.y);
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.beginPath();
    g.ellipse(4, 8, 46, 24, 0, 0, TAU);
    g.fill();

    for (let i = 0; i < 3; i += 1) {
      const y = -22 + i * 18;
      g.fillStyle = thermal ? '#fff' : '#8a8e7c';
      roundRect(g, -38, y, 76, 16, 7);
      g.fill();
      g.strokeStyle = thermal ? '#fff' : 'rgba(30, 34, 26, 0.8)';
      g.lineWidth = 1.5;
      g.stroke();
      g.fillStyle = thermal ? '#fff' : '#d9d7be';
      g.fillRect(-30, y + 3, 22, 3);
      g.fillStyle = thermal ? '#fff' : '#b9543d';
      g.fillRect(20, y + 4, 10, 8);
    }

    g.strokeStyle = thermal ? '#fff' : 'rgba(60, 64, 48, 0.9)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-38, 4);
    g.lineTo(-48, 20);
    g.moveTo(38, 4);
    g.lineTo(48, 20);
    g.stroke();
    if (flash) {
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath();
      g.arc(0, 0, 44, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function drawArmor(g, target, thermal, flash) {
    g.save();
    g.translate(target.x, target.y);
    g.rotate(target.angle);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(g, -20, -13, 44, 30, 6);
    g.fill();

    g.fillStyle = thermal ? '#fff' : '#4a5444';
    roundRect(g, -20, -14, 40, 28, 5);
    g.fill();
    g.strokeStyle = thermal ? '#fff' : 'rgba(20, 26, 18, 0.9)';
    g.lineWidth = 1.4;
    g.stroke();

    g.fillStyle = thermal ? '#fff' : '#2f382d';
    g.fillRect(-18, -17, 36, 5);
    g.fillRect(-18, 12, 36, 5);

    g.fillStyle = thermal ? '#fff' : '#66735b';
    g.beginPath();
    g.arc(2, 0, 8, 0, TAU);
    g.fill();
    g.strokeStyle = thermal ? '#fff' : '#222a1e';
    g.stroke();

    g.strokeStyle = thermal ? '#fff' : '#cfd8b8';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(8, 0);
    g.lineTo(26, 0);
    g.stroke();

    g.strokeStyle = thermal ? '#fff' : 'rgba(200, 215, 180, 0.7)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-14, -10);
    g.lineTo(-20, -22);
    g.stroke();

    if (flash) {
      g.fillStyle = 'rgba(255,255,255,0.3)';
      g.beginPath();
      g.arc(0, 0, 24, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function drawRadar(g, target, thermal, flash, now) {
    g.save();
    g.translate(target.x, target.y);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.ellipse(4, 9, 26, 15, 0, 0, TAU);
    g.fill();

    g.fillStyle = thermal ? '#fff' : '#4d5748';
    roundRect(g, -18, -11, 36, 22, 4);
    g.fill();
    g.strokeStyle = thermal ? '#fff' : '#20261c';
    g.lineWidth = 1.4;
    g.stroke();

    g.save();
    g.rotate(target.spin);
    g.fillStyle = thermal ? '#fff' : '#c7d3b4';
    g.beginPath();
    g.ellipse(0, 0, 18, 6, 0, 0, TAU);
    g.fill();
    g.strokeStyle = thermal ? '#fff' : '#8d9a7c';
    g.lineWidth = 1;
    g.stroke();
    g.strokeStyle = 'rgba(127, 231, 255, 0.5)';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(18, 0);
    g.stroke();
    g.restore();

    g.fillStyle = '#7fe7ff';
    g.beginPath();
    g.arc(-12, -12, 2, 0, TAU);
    g.fill();

    if (flash) {
      g.fillStyle = 'rgba(255,255,255,0.3)';
      g.beginPath();
      g.arc(0, 0, 24, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function drawAA(g, target, thermal, flash, now) {
    g.save();
    g.translate(target.x, target.y);
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.beginPath();
    g.ellipse(3, 8, 28, 16, 0, 0, TAU);
    g.fill();

    g.fillStyle = thermal ? '#fff' : '#3f4738';
    g.beginPath();
    g.arc(0, 0, 22, 0, TAU);
    g.fill();
    g.strokeStyle = thermal ? '#fff' : '#1d2318';
    g.lineWidth = 1.6;
    g.stroke();

    const aimAngle = target.playerInside ? Math.atan2(drone.y - target.y, drone.x - target.x) : now * 0.3;
    g.save();
    g.rotate(aimAngle);
    g.fillStyle = thermal ? '#fff' : '#6d7a5f';
    g.beginPath();
    g.arc(0, 0, 13, 0, TAU);
    g.fill();
    g.strokeStyle = thermal ? '#fff' : '#232b1d';
    g.stroke();

    g.strokeStyle = thermal ? '#fff' : '#c9d3b8';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(8, -5);
    g.lineTo(30, -5);
    g.moveTo(8, 5);
    g.lineTo(30, 5);
    g.stroke();
    g.restore();

    g.fillStyle = target.firing ? '#ff5f57' : 'rgba(255, 95, 87, 0.6)';
    g.beginPath();
    g.arc(0, -16, 2.4, 0, TAU);
    g.fill();

    if (flash) {
      g.fillStyle = 'rgba(255,255,255,0.3)';
      g.beginPath();
      g.arc(0, 0, 26, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function drawEW(g, target, thermal, flash, now) {
    g.save();
    g.translate(target.x, target.y);
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.beginPath();
    g.ellipse(4, 9, 30, 17, 0, 0, TAU);
    g.fill();

    g.fillStyle = thermal ? '#fff' : '#4a4a55';
    roundRect(g, -20, -12, 40, 24, 4);
    g.fill();
    g.strokeStyle = thermal ? '#fff' : '#1e1e26';
    g.lineWidth = 1.4;
    g.stroke();

    g.strokeStyle = thermal ? '#fff' : '#8e8ea8';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, -10);
    g.lineTo(0, -42);
    g.stroke();

    g.save();
    g.translate(0, -44);
    g.rotate(Math.sin(now * 1.4) * 0.5);
    g.fillStyle = thermal ? '#fff' : '#b8b8d0';
    g.beginPath();
    g.ellipse(0, 0, 16, 5, 0, 0, TAU);
    g.fill();
    g.restore();

    g.strokeStyle = 'rgba(184, 138, 255, 0.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(0, -44, 20, 0, TAU);
    g.stroke();

    g.fillStyle = '#b88aff';
    g.beginPath();
    g.arc(0, -52, 2.2, 0, TAU);
    g.fill();

    if (flash) {
      g.fillStyle = 'rgba(255,255,255,0.3)';
      g.beginPath();
      g.arc(0, 0, 28, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function drawBoss(g, target, thermal, flash, now) {
    g.save();
    g.translate(target.x, target.y);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(8, 14, 70, 38, 0, 0, TAU);
    g.fill();

    g.fillStyle = thermal ? '#fff' : '#3d4438';
    roundRect(g, -56, -38, 112, 76, 10);
    g.fill();
    g.strokeStyle = thermal ? '#fff' : '#1a1f16';
    g.lineWidth = 2;
    g.stroke();

    g.fillStyle = thermal ? '#fff' : '#2b3126';
    roundRect(g, -40, -24, 80, 48, 6);
    g.fill();
    g.strokeStyle = thermal ? '#fff' : 'rgba(120, 140, 100, 0.5)';
    g.stroke();

    g.save();
    g.translate(0, 0);
    g.rotate(now * 0.6);
    g.strokeStyle = thermal ? '#fff' : 'rgba(182, 206, 160, 0.7)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(0, 0, 60, 0, TAU);
    g.stroke();
    g.restore();

    g.strokeStyle = thermal ? '#fff' : '#8b9a76';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-44, -34);
    g.lineTo(-44, -62);
    g.moveTo(44, -34);
    g.lineTo(44, -62);
    g.stroke();

    g.fillStyle = '#ffcf6a';
    g.beginPath();
    g.arc(0, -44, 3, 0, TAU);
    g.fill();

    g.fillStyle = thermal ? '#fff' : '#5d6a4c';
    roundRect(g, -20, 26, 40, 12, 4);
    g.fill();

    if (flash) {
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.beginPath();
      g.arc(0, 0, 70, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function drawDrone(g, thermal, now) {
    if (!drone) return;
    const tilt = drone.tilt;
    const scale = 1;

    g.save();
    g.translate(drone.x, drone.y);

    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.beginPath();
    g.ellipse(7, 11, 20, 13, 0, 0, TAU);
    g.fill();

    g.rotate(drone.angle + tilt * 0.6);
    g.scale(scale, scale);

    const bodyColor = thermal ? '#ffffff' : '#2c3a34';
    const armColor = thermal ? '#ffffff' : '#4a5c50';
    const rotorColor = thermal ? '#ffffff' : 'rgba(200, 235, 220, 0.7)';

    g.fillStyle = armColor;
    g.fillRect(-18, -3, 36, 6);
    g.fillRect(-3, -18, 6, 36);
    g.fillStyle = thermal ? '#fff' : '#1a2420';
    g.beginPath();
    g.arc(0, 0, 7, 0, TAU);
    g.fill();

    const rotorPositions = [
      [-18, -18], [18, -18], [-18, 18], [18, 18]
    ];
    rotorPositions.forEach(([rx, ry], index) => {
      g.save();
      g.translate(rx, ry);
      g.fillStyle = thermal ? '#fff' : '#141c18';
      g.beginPath();
      g.arc(0, 0, 6, 0, TAU);
      g.fill();
      g.strokeStyle = rotorColor;
      g.lineWidth = 2;
      const spin = now * 22 + index * 1.7 + Math.hypot(drone.vx, drone.vy) * 0.01;
      g.beginPath();
      g.arc(0, 0, 9, spin, spin + 1.9);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, 9, spin + Math.PI, spin + Math.PI + 1.9);
      g.stroke();
      g.fillStyle = thermal ? '#fff' : 'rgba(157, 245, 182, 0.85)';
      g.beginPath();
      g.arc(0, -9, 1.6, 0, TAU);
      g.fill();
      g.restore();
    });

    g.fillStyle = thermal ? '#fff' : '#6ff0b0';
    g.beginPath();
    g.arc(0, 10, 2.4, 0, TAU);
    g.fill();
    g.fillStyle = thermal ? '#fff' : '#ff5f57';
    g.beginPath();
    g.arc(0, -10, 2, 0, TAU);
    g.fill();

    g.strokeStyle = thermal ? '#fff' : 'rgba(127, 231, 255, 0.7)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, 7);
    g.lineTo(0, 13);
    g.stroke();

    g.restore();
  }

  /* ==========================================================================
     HUD
     ========================================================================== */

  function renderHud(now) {
    const w = dom.hud.clientWidth;
    const h = dom.hud.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hudCtx.clearRect(0, 0, w, h);
    hudTime = now;

    const safeTop = state.safeTop;
    const safeBottom = state.safeBottom;
    const centerX = w / 2;
    const centerY = h / 2;

    if (state.screen === 'flight') {
      drawFrame(hudCtx, w, h, safeTop, safeBottom);
      drawCrosshair(hudCtx, centerX, centerY, w, h);
      drawTelemetry(hudCtx, w, h, safeTop);
      drawMiniRadar(hudCtx, w, h, safeBottom);
      drawWarnings(hudCtx, w, h, safeTop);
      drawLock(hudCtx, w, h);
      drawJoystick(hudCtx, w, h);
      drawJamNoise(hudCtx, w, h);
      drawDamageFlash(hudCtx, w, h);
      drawDiveOverlay(hudCtx, w, h);
    }
  }

  function drawFrame(g, w, h, safeTop, safeBottom) {
    const inset = 14;
    const top = safeTop + 50;
    const bottom = h - safeBottom - 92;
    g.save();
    g.strokeStyle = 'rgba(157, 245, 182, 0.34)';
    g.lineWidth = 1.5;
    const len = 26;
    g.beginPath();
    g.moveTo(inset, top + len);
    g.lineTo(inset, top);
    g.lineTo(inset + len, top);

    g.moveTo(w - inset - len, top);
    g.lineTo(w - inset, top);
    g.lineTo(w - inset, top + len);

    g.moveTo(inset, bottom - len);
    g.lineTo(inset, bottom);
    g.lineTo(inset + len, bottom);

    g.moveTo(w - inset - len, bottom);
    g.lineTo(w - inset, bottom);
    g.lineTo(w - inset, bottom - len);
    g.stroke();

    g.strokeStyle = 'rgba(127, 231, 255, 0.14)';
    g.setLineDash([2, 8]);
    g.beginPath();
    g.moveTo(inset, top + 34);
    g.lineTo(inset, bottom - 34);
    g.moveTo(w - inset, top + 34);
    g.lineTo(w - inset, bottom - 34);
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  function drawCrosshair(g, cx, cy, w, h) {
    g.save();
    g.strokeStyle = 'rgba(157, 245, 182, 0.75)';
    g.lineWidth = 1.2;
    const gap = 12;
    const len = 22;
    g.beginPath();
    g.moveTo(cx - gap - len, cy);
    g.lineTo(cx - gap, cy);
    g.moveTo(cx + gap, cy);
    g.lineTo(cx + gap + len, cy);
    g.moveTo(cx, cy - gap - len);
    g.lineTo(cx, cy - gap);
    g.moveTo(cx, cy + gap);
    g.lineTo(cx, cy + gap + len);
    g.stroke();

    g.strokeStyle = 'rgba(127, 231, 255, 0.5)';
    g.beginPath();
    g.arc(cx, cy, 3, 0, TAU);
    g.stroke();

    g.fillStyle = 'rgba(157, 245, 182, 0.55)';
    g.font = '9px monospace';
    g.textAlign = 'left';
    g.fillText(`${Math.round(camera.scale * 100)}%`, cx + 30, cy - 8);
    g.textAlign = 'right';
    g.fillText(`${Math.round(drone.y)}`, cx - 30, cy - 8);
    g.restore();
  }

  function drawTelemetry(g, w, h, safeTop) {
    const panelW = 148;
    const panelH = 84;
    const top = safeTop + 60;
    drawPanel(g, 12, top, panelW, panelH);
    drawPanel(g, w - 12 - 128, top, 128, panelH);

    // Battery
    const battery = clamp(drone.battery, 0, 100);
    g.save();
    g.font = '9px monospace';
    g.fillStyle = 'rgba(157, 245, 182, 0.7)';
    g.textAlign = 'left';
    g.fillText(t('bat'), 22, top + 15);
    g.fillStyle = battery < 20 ? '#ff5f57' : '#9df5b6';
    g.textAlign = 'right';
    g.fillText(`${Math.round(battery)}%`, 12 + panelW - 12, top + 15);

    g.fillStyle = 'rgba(157, 245, 182, 0.14)';
    g.fillRect(22, top + 21, panelW - 22, 5);
    g.fillStyle = battery < 20 ? '#ff5f57' : battery < 45 ? '#ffcf6a' : '#9df5b6';
    g.fillRect(22, top + 21, (panelW - 22) * (battery / 100), 5);

    // Hull
    const hull = clamp(drone.hp, 0, 100);
    g.fillStyle = 'rgba(157, 245, 182, 0.7)';
    g.textAlign = 'left';
    g.fillText(t('hull'), 22, top + 34);
    g.fillStyle = hull < 30 ? '#ff5f57' : '#e8f5ee';
    g.textAlign = 'right';
    g.fillText(`${Math.round(hull)}%`, 12 + panelW - 12, top + 34);

    g.fillStyle = 'rgba(157, 245, 182, 0.14)';
    g.fillRect(22, top + 40, panelW - 22, 5);
    g.fillStyle = hull < 30 ? '#ff5f57' : hull < 60 ? '#ffcf6a' : '#7fe7ff';
    g.fillRect(22, top + 40, (panelW - 22) * (hull / 100), 5);

    // Speed
    const speed = Math.round(Math.hypot(drone.vx, drone.vy) * 0.42);
    g.fillStyle = 'rgba(157, 245, 182, 0.7)';
    g.textAlign = 'left';
    g.fillText(t('spd'), 22, top + 58);
    g.fillStyle = '#e8f5ee';
    g.textAlign = 'right';
    g.fillText(`${speed}`, 12 + panelW - 12, top + 58);

    // Signal bars
    g.textAlign = 'left';
    g.fillStyle = 'rgba(157, 245, 182, 0.7)';
    g.fillText(t('sig'), 22, top + 74);
    const bars = clamp(Math.round(drone.signal / 20), 0, 5);
    for (let i = 0; i < 5; i += 1) {
      const bh = 3 + i * 2.2;
      g.fillStyle = i < bars ? (bars <= 2 ? '#ff5f57' : '#7fe7ff') : 'rgba(127, 231, 255, 0.16)';
      g.fillRect(46 + i * 7, top + 76 - bh, 4, bh);
    }

    // Wind panel
    const wx = w - 12 - 128;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(127, 231, 255, 0.75)';
    g.fillText(t('wind'), wx + 10, top + 16);

    const arrowX = wx + 92;
    const arrowY = top + 50;
    g.save();
    g.translate(arrowX, arrowY);
    g.rotate(wind.dir);
    g.strokeStyle = wind.speed > 40 ? '#ffcf6a' : '#7fe7ff';
    g.fillStyle = wind.speed > 40 ? '#ffcf6a' : '#7fe7ff';
    g.lineWidth = 1.6;
    const len = 8 + Math.min(16, wind.speed * 0.22);
    g.beginPath();
    g.moveTo(-len, 0);
    g.lineTo(len, 0);
    g.stroke();
    g.beginPath();
    g.moveTo(len, 0);
    g.lineTo(len - 5, -3.4);
    g.lineTo(len - 5, 3.4);
    g.closePath();
    g.fill();
    g.restore();

    g.fillStyle = 'rgba(232, 245, 238, 0.8)';
    g.textAlign = 'left';
    g.font = '12px monospace';
    g.fillText(`${Math.round(wind.speed)}`, wx + 10, top + 50);
    g.font = '9px monospace';
    g.fillStyle = 'rgba(138, 162, 154, 0.8)';
    g.fillText('km/h', wx + 30, top + 50);

    // Sector / targets
    g.textAlign = 'center';
    g.font = '10px monospace';
    g.fillStyle = 'rgba(157, 245, 182, 0.7)';
    g.fillText(`${t('sector')} ${state.sector}`, w / 2, safeTop + 26);
    const alive = targets.filter((target) => target.alive).length;
    g.fillStyle = 'rgba(127, 231, 255, 0.75)';
    g.fillText(`${t('tgt')} ${alive}`, w / 2, safeTop + 40);
    g.restore();
  }

  function drawPanel(g, x, y, w, h) {
    g.save();
    g.fillStyle = 'rgba(4, 12, 12, 0.62)';
    g.strokeStyle = 'rgba(128, 236, 190, 0.2)';
    g.lineWidth = 1;
    roundRect(g, x, y, w, h, 8);
    g.fill();
    g.stroke();
    g.restore();
  }

  function drawMiniRadar(g, w, h, safeBottom) {
    const radius = 54;
    const cx = w - 12 - radius;
    const cy = h - safeBottom - 96 - radius;
    g.save();
    g.fillStyle = 'rgba(4, 14, 13, 0.62)';
    g.strokeStyle = 'rgba(127, 231, 255, 0.3)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(cx, cy, radius, 0, TAU);
    g.fill();
    g.stroke();

    g.strokeStyle = 'rgba(127, 231, 255, 0.12)';
    g.beginPath();
    g.arc(cx, cy, radius * 0.66, 0, TAU);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, radius * 0.33, 0, TAU);
    g.stroke();
    g.beginPath();
    g.moveTo(cx - radius, cy);
    g.lineTo(cx + radius, cy);
    g.moveTo(cx, cy - radius);
    g.lineTo(cx, cy + radius);
    g.stroke();

    const sweep = (hudTime * 0.0018) % TAU;
    const grad = g.createLinearGradient(cx, cy, cx + Math.cos(sweep) * radius, cy + Math.sin(sweep) * radius);
    grad.addColorStop(0, 'rgba(157, 245, 182, 0.5)');
    grad.addColorStop(1, 'rgba(157, 245, 182, 0)');
    g.strokeStyle = grad;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(sweep) * radius, cy + Math.sin(sweep) * radius);
    g.stroke();

    const range = 1100;
    targets.forEach((target) => {
      if (!target.alive) return;
      const dx = (target.x - drone.x) / range * radius;
      const dy = (target.y - drone.y) / range * radius;
      if (Math.hypot(dx, dy) > radius - 4) return;
      const color = target.type === 'ew' ? '#b88aff'
        : target.type === 'fuel' ? '#ffcf6a'
        : target.type === 'boss' ? '#ff5f57'
        : '#ff8a7f';
      g.fillStyle = color;
      const size = target.type === 'boss' ? 3.4 : 2.4;
      g.beginPath();
      g.arc(cx + dx, cy + dy, size, 0, TAU);
      g.fill();
    });

    const heading = drone.angle + Math.PI / 2;
    g.save();
    g.translate(cx, cy);
    g.rotate(heading);
    g.fillStyle = '#9df5b6';
    g.beginPath();
    g.moveTo(0, -7);
    g.lineTo(4.5, 5);
    g.lineTo(0, 2.4);
    g.lineTo(-4.5, 5);
    g.closePath();
    g.fill();
    g.restore();

    g.fillStyle = 'rgba(157, 245, 182, 0.6)';
    g.font = '8px monospace';
    g.textAlign = 'center';
    g.fillText('N', cx, cy - radius + 10);
    g.restore();
  }

  function drawWarnings(g, w, h, safeTop) {
    const messages = [];
    let danger = false;
    if (targets.some((target) => target.alive && target.type === 'aa' && target.firing && target.playerInside)) {
      messages.push(t('aaWarning'));
      danger = true;
    }
    if (state.jam > 0.08) {
      messages.push(t('jamWarning'));
      danger = true;
    }
    if (drone.battery < 20 && drone.battery > 0) {
      messages.push(t('lowBattery'));
      danger = true;
    }
    if (drone.hp < 30 && drone.hp > 0) {
      messages.push(t('hullCritical'));
      danger = true;
    }
    if (!messages.length) return;
    g.save();
    g.textAlign = 'center';
    g.font = '600 12px monospace';
    const y = safeTop + 92;
    messages.forEach((message, index) => {
      const textWidth = g.measureText(message).width + 22;
      const x = w / 2 - textWidth / 2;
      g.fillStyle = danger ? 'rgba(60, 12, 10, 0.72)' : 'rgba(6, 18, 16, 0.7)';
      g.strokeStyle = danger ? 'rgba(255, 95, 87, 0.6)' : 'rgba(157, 245, 182, 0.4)';
      roundRect(g, x, y + index * 24, textWidth, 20, 5);
      g.fill();
      g.stroke();
      g.fillStyle = danger ? '#ffb0aa' : '#9df5b6';
      g.fillText(message, w / 2, y + 14 + index * 24);
    });
    g.restore();
  }

  function drawLock(g, w, h) {
    if (!running || !sortie.active) return;
    const target = dive ? dive.target : findDiveTarget();
    if (!target) return;
    const sx = w / 2 + (target.x - camera.x) * camera.scale;
    const sy = h / 2 + (target.y - camera.y) * camera.scale;
    const size = Math.max(18, target.r * camera.scale + 10);
    const color = dive ? '#ff5f57' : 'rgba(127, 231, 255, 0.8)';
    g.save();
    g.strokeStyle = color;
    g.lineWidth = 1.6;
    const corner = 8;
    g.beginPath();
    g.moveTo(sx - size, sy - size + corner);
    g.lineTo(sx - size, sy - size);
    g.lineTo(sx - size + corner, sy - size);
    g.moveTo(sx + size - corner, sy - size);
    g.lineTo(sx + size, sy - size);
    g.lineTo(sx + size, sy - size + corner);
    g.moveTo(sx - size, sy + size - corner);
    g.lineTo(sx - size, sy + size);
    g.lineTo(sx - size + corner, sy + size);
    g.moveTo(sx + size - corner, sy + size);
    g.lineTo(sx + size, sy + size);
    g.lineTo(sx + size, sy + size - corner);
    g.stroke();

    g.font = '9px monospace';
    g.fillStyle = color;
    g.textAlign = 'center';
    g.fillText(t('lockOn'), sx, sy - size - 8);
    g.restore();
  }

  function drawJoystick(g, w, h) {
    if (!joystick.active) return;
    const ox = joystick.ox;
    const oy = joystick.oy;
    g.save();
    g.strokeStyle = 'rgba(157, 245, 182, 0.35)';
    g.fillStyle = 'rgba(4, 14, 13, 0.28)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(ox, oy, JOY_RADIUS, 0, TAU);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(ox, oy, JOY_RADIUS * 0.4, 0, TAU);
    g.stroke();

    const px = ox + joystick.x * JOY_RADIUS;
    const py = oy + joystick.y * JOY_RADIUS;
    g.fillStyle = 'rgba(157, 245, 182, 0.55)';
    g.beginPath();
    g.arc(px, py, 15, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(157, 245, 182, 0.9)';
    g.beginPath();
    g.arc(px, py, 15, 0, TAU);
    g.stroke();
    g.restore();
  }

  function drawJamNoise(g, w, h) {
    const jam = state.jam;
    if (jam < 0.03) return;
    g.save();
    g.globalAlpha = jam * 0.5;
    for (let i = 0; i < 26; i += 1) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const length = rand(6, 42);
      g.strokeStyle = Math.random() > 0.5 ? 'rgba(184, 138, 255, 0.5)' : 'rgba(127, 231, 255, 0.35)';
      g.lineWidth = Math.random() > 0.8 ? 2 : 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + length, y + rand(-3, 3));
      g.stroke();
    }
    g.globalAlpha = jam * 0.14;
    g.fillStyle = '#b88aff';
    g.fillRect(0, 0, w, h);
    g.restore();
  }

  function drawDamageFlash(g, w, h) {
    if (state.damageFlash <= 0) return;
    const alpha = Math.min(1, state.damageFlash);
    const gradient = g.createRadialGradient(
      w / 2, h / 2, Math.min(w, h) * 0.22,
      w / 2, h / 2, Math.max(w, h) * 0.72
    );
    gradient.addColorStop(0, 'rgba(255, 40, 30, 0)');
    gradient.addColorStop(1, `rgba(255, 40, 30, ${0.45 * alpha})`);
    g.save();
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
    g.restore();
  }

  function drawDiveOverlay(g, w, h) {
    if (!dive) return;
    g.save();
    g.strokeStyle = 'rgba(255, 95, 87, 0.35)';
    g.lineWidth = 2;
    const inset = 8;
    g.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    g.fillStyle = 'rgba(255, 95, 87, 0.06)';
    g.fillRect(0, 0, w, h);
    g.restore();
  }

  /* ==========================================================================
     UI: results / hangar / sector
     ========================================================================== */

  function showResults() {
    const reasonKey = sortie.reason === 'dive' ? 'reasonDive'
      : sortie.reason === 'return' ? 'reasonReturn'
      : sortie.reason === 'shotDown' ? 'reasonShotDown'
      : 'reasonBattery';
    dom.resultTitle.textContent = t('resultTitle');
    dom.resultReason.textContent = t(reasonKey);
    dom.resultKills.textContent = String(sortie.kills);
    dom.resultEarned.textContent = format(sortie.baseEarned);
    dom.resultSector.textContent = String(state.sector);
    dom.x2Btn.classList.toggle('is-done', state.claimedX2);
    dom.x2Btn.disabled = state.claimedX2;
    dom.resultScreen.hidden = false;
    state.screen = 'result';
  }

  function showHangar() {
    renderHangar();
    dom.hangarScreen.hidden = false;
    state.screen = 'hangar';
  }

  function renderHangar() {
    dom.hangarCredits.textContent = format(state.credits);
    const alive = targets.filter((target) => target.alive).length;
    dom.hangarSector.innerHTML = `
      <span>${t('sector')} <b>${state.sector}</b></span>
      <span>${t('targets')} <b>${alive}</b></span>
      <span>${t('best')} <b>${format(state.best)}</b></span>
      <span>${t('sectorBonus')} <b>+${Math.round((sectorCreditMultiplier() - 1) * 100)}%</b></span>
    `;

    dom.upgradeList.innerHTML = '';
    UPGRADE_DEFS.forEach((def) => {
      const level = state.upgrades[def.key];
      const cost = Math.round(def.base * Math.pow(def.growth, level));
      const maxed = level >= MAX_LEVEL;
      const card = document.createElement('div');
      card.className = 'upgrade-card';

      const top = document.createElement('div');
      top.className = 'upgrade-top';
      const name = document.createElement('span');
      name.className = 'upgrade-name';
      const labelKeys = {
        battery: 'batteryLabel',
        engines: 'enginesLabel',
        ammo: 'ammoLabel',
        ew: 'ewLabel',
        optics: 'opticsLabel',
        armor: 'armorLabel',
        boost: 'boostLabel'
      };
      name.textContent = t(labelKeys[def.key] || 'batteryLabel');
      const lvl = document.createElement('span');
      lvl.className = 'upgrade-level';
      lvl.textContent = `${level} / ${MAX_LEVEL}`;
      top.appendChild(name);
      top.appendChild(lvl);

      const desc = document.createElement('p');
      desc.className = 'upgrade-desc';
      desc.textContent = state.lang === 'ru' ? def.descRu(level) : def.descEn(level);

      const bottom = document.createElement('div');
      bottom.className = 'upgrade-bottom';
      const bar = document.createElement('div');
      bar.className = 'level-bar';
      for (let i = 0; i < MAX_LEVEL; i += 1) {
        const seg = document.createElement('span');
        seg.className = 'level-seg' + (i < level ? ' on' : '');
        bar.appendChild(seg);
      }
      const buy = document.createElement('button');
      buy.type = 'button';
      buy.className = 'buy-btn';
      buy.textContent = maxed ? t('max') : `${t('buy')} · ${format(cost)}`;
      buy.disabled = maxed || state.credits < cost;
      buy.addEventListener('click', () => buyUpgrade(def));
      bottom.appendChild(bar);
      bottom.appendChild(buy);

      card.appendChild(top);
      card.appendChild(desc);
      card.appendChild(bottom);
      dom.upgradeList.appendChild(card);
    });

    dom.warheadBtn.classList.toggle('is-done', state.warhead);
    dom.warheadBtn.disabled = state.warhead;
    dom.warheadBtn.querySelector('strong').textContent = state.warhead
      ? t('warheadActive')
      : t('warhead');
  }

  function buyUpgrade(def) {
    const level = state.upgrades[def.key];
    if (level >= MAX_LEVEL) return;
    const cost = Math.round(def.base * Math.pow(def.growth, level));
    if (state.credits < cost) {
      sound.warn();
      return;
    }
    state.credits -= cost;
    state.upgrades[def.key] = level + 1;
    sound.click();
    saveGame();
    renderHangar();
    renderStartBrief();
  }

  function showSectorScreen() {
    dom.sectorReason.textContent = t('sectorClearedText');
    dom.sectorBonus.textContent = format(state.sectorBonus);
    dom.nextSectorNum.textContent = String(state.sector + 1);
    dom.sectorScreen.hidden = false;
    state.screen = 'sector';
  }

  function nextSectorFlow() {
    dom.sectorScreen.hidden = true;
    advanceSector();
    maybeInterstitial(() => showHangar());
  }

  function shareResult() {
    const text = t('shareText', {
      credits: format(state.credits),
      sector: state.sector
    });
    const shareUrl = `${BOT_APP_URL}?startapp=c${Math.max(0, Math.floor(state.credits))}s${state.sector}`;
    const href = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`;
    const tg = getTelegramWebApp();
    try {
      if (tg && isTelegramRuntime() && typeof tg.openTelegramLink === 'function') {
        tg.openTelegramLink(href);
        return;
      }
    } catch (error) {
      /* Fall back to a browser tab. */
    }
    try {
      window.open(href, '_blank', 'noopener');
    } catch (error) {
      /* Sharing is optional. */
    }
  }

  function readChallenge() {
    let param = '';
    const tg = getTelegramWebApp();
    if (tg && tg.initDataUnsafe && typeof tg.initDataUnsafe.start_param === 'string') {
      param = tg.initDataUnsafe.start_param;
    }
    if (!param) {
      try {
        param = new URLSearchParams(window.location.search).get('startapp') || '';
      } catch (error) {
        param = '';
      }
    }
    const match = /^c(\d{1,7})s(\d{1,3})$/.exec(param);
    if (!match) return null;
    return {
      credits: Math.max(0, Number(match[1]) || 0),
      sector: Math.max(1, Number(match[2]) || 1)
    };
  }

  function announceChallenge() {
    const challenge = readChallenge();
    if (!challenge || !challenge.credits) return;
    showToast(t('challengeToast', {
      credits: format(challenge.credits),
      sector: challenge.sector
    }), 'gold');
  }

  function claimX2() {
    if (state.claimedX2 || !sortie.baseEarned) return;
    showRewarded((rewarded) => {
      if (!rewarded) {
        showToast(t('adError'), 'danger');
        return;
      }
      state.claimedX2 = true;
      state.credits += sortie.baseEarned;
      state.best = Math.max(state.best, state.credits);
      dom.resultEarned.textContent = format(sortie.baseEarned * 2);
      dom.x2Btn.classList.add('is-done');
      dom.x2Btn.disabled = true;
      sound.win();
      saveGame();
    });
  }

  function rewardWarhead() {
    if (state.warhead) return;
    showRewarded((rewarded) => {
      if (!rewarded) {
        showToast(t('adError'), 'danger');
        return;
      }
      state.warhead = true;
      saveGame();
      renderHangar();
      showToast(t('warheadReady'), 'gold');
    });
  }

  /* ==========================================================================
     Buttons & input bindings
     ========================================================================== */

  function updateBombButton() {
    if (!dom.bombBtn) return;
    dom.bombCount.textContent = sortie.bombs > 0 ? String(sortie.bombs) : t('bombRefill');
    dom.bombBtn.disabled = !sortie.active || Boolean(dive);
  }

  function cycleCamera() {
    mode = (mode + 1) % 3;
    document.body.classList.toggle('mode-thermal', mode === 1);
    document.body.classList.toggle('mode-nvg', mode === 2);
    dom.modeTag.textContent = mode === 0 ? 'TAC' : mode === 1 ? 'THR' : 'NVG';
    const label = mode === 0 ? 'modeTac' : mode === 1 ? 'modeThermal' : 'modeNvg';
    showToast(t(label), '');
    sound.click();
  }

  function toggleSound() {
    sound.setEnabled(!sound.enabled);
    state.sound = sound.enabled;
    saveGame();
    sound.click();
  }

  function setupUi() {
    dom.startBtn.addEventListener('click', () => {
      sound.unlock();
      beginSortie();
    });
    dom.cameraBtn.addEventListener('click', () => {
      if (state.screen === 'flight') cycleCamera();
    });
    dom.soundBtn.addEventListener('click', toggleSound);
    dom.returnBtn.addEventListener('click', () => {
      if (running && sortie.active) endSortie('return');
    });
    dom.bombBtn.addEventListener('click', () => {
      sound.unlock();
      dropBomb();
    });
    dom.diveBtn.addEventListener('click', () => {
      sound.unlock();
      startDive();
    });

    dom.flyBtn.addEventListener('click', () => {
      sound.unlock();
      beginSortie();
    });

    dom.warheadBtn.addEventListener('click', () => {
      sound.unlock();
      rewardWarhead();
    });

    dom.x2Btn.addEventListener('click', () => {
      sound.unlock();
      claimX2();
    });

    dom.shareBtn.addEventListener('click', () => {
      sound.unlock();
      shareResult();
    });

    dom.toHangarBtn.addEventListener('click', () => {
      dom.resultScreen.hidden = true;
      if (state.sectorCleared) {
        showSectorScreen();
      } else {
        maybeInterstitial(() => showHangar());
      }
    });

    dom.nextSectorBtn.addEventListener('click', nextSectorFlow);

    dom.emergencyAdBtn.addEventListener('click', () => {
      sound.unlock();
      emergencyBatteryReward();
    });
    dom.emergencyEndBtn.addEventListener('click', emergencyEnd);
  }

  /* ==========================================================================
     Misc UI helpers
     ========================================================================== */

  function t(key, vars) {
    const dict = STRINGS[state.lang] || STRINGS.en;
    let value = dict[key] || STRINGS.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach((name) => {
        value = value.replace(new RegExp(`\\{${name}\\}`, 'g'), String(vars[name]));
      });
    }
    return value;
  }

  function showToast(message, tone) {
    dom.toast.textContent = message;
    dom.toast.classList.remove('danger', 'gold');
    if (tone) dom.toast.classList.add(tone);
    dom.toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => dom.toast.classList.remove('show'), 2600);
  }

  function refreshStaticUI() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const key = element.getAttribute('data-i18n');
      if (key) element.textContent = t(key);
    });
    document.title = state.lang === 'ru' ? 'Sky Falcon: FPV Strike' : 'Sky Falcon: FPV Strike';
    dom.soundBtn.setAttribute('aria-pressed', String(sound.enabled));
    document.body.classList.toggle('sound-muted', !sound.enabled);
    dom.modeTag.textContent = mode === 0 ? 'TAC' : mode === 1 ? 'THR' : 'NVG';
    dom.cameraBtn.setAttribute('aria-label', t(mode === 0 ? 'modeTac' : mode === 1 ? 'modeThermal' : 'modeNvg'));
    dom.soundBtn.setAttribute('aria-label', state.lang === 'ru' ? 'Звук' : 'Sound');
    dom.returnBtn.setAttribute('aria-label', t('endFlight'));
    renderStartBrief();
  }

  /* ==========================================================================
     Resize & lifecycle
     ========================================================================== */

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    [dom.game, dom.hud].forEach((canvas) => {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    });
    camera.targetScale = viewScale();
  }

  function setupLifecycle() {
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => window.setTimeout(resize, 150));
    document.addEventListener('visibilitychange', () => {
      state.visible = !document.hidden;
      if (document.hidden) {
        if (running) {
          paused = true;
          sound.suspend();
        }
      } else if (running && !state.adBusy && state.screen === 'flight') {
        paused = false;
        sound.resume();
      }
    });
  }

  /* ==========================================================================
     Main loop
     ========================================================================== */

  let selectedTargetId = null;

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;

    if (running && !paused && sortie.active) {
      updateWind(dt);
      if (!dive) updateDrone(dt);
      updateTargets(dt);
      updateBombs(dt);
      updateMissiles(dt);
      updateDive(dt);
      updateEffects(dt);
      updateBombButton();
      if (!state.sectorCleared) {
        // Sector clear is checked on kill.
      }
    }

    // Camera smoothing even while paused.
    renderWorld(now);
    renderHud(now);
    requestAnimationFrame(loop);
  }

  /* ==========================================================================
     Init
     ========================================================================== */

  function init() {
    setupTelegram();
    applyTelegramInsets();
    loadSave();
    state.sound = state.sound !== false;
    sound.enabled = state.sound;
    document.body.classList.toggle('sound-muted', !sound.enabled);

    initAds();

    if (state.sectorCleared) {
      state.sector += 1;
      state.destroyed = [];
      state.sectorCleared = false;
    }

    generateSector(state.sector);
    resize();
    setupInput();
    setupUi();
    setupLifecycle();
    refreshStaticUI();
    cloudLoad();

    dom.hangarScreen.hidden = true;
    dom.resultScreen.hidden = true;
    dom.sectorScreen.hidden = true;
    dom.emergencyScreen.hidden = true;
    dom.adOverlay.hidden = true;
    state.screen = 'start';
    dom.startScreen.hidden = false;

    lastTime = performance.now();
    requestAnimationFrame(loop);
    saveGame();
    window.setTimeout(announceChallenge, 700);
    window.setTimeout(grantDailyBonus, readChallenge() ? 6800 : 1800);
  }

  
  
init();

  
})();
